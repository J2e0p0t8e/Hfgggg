import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users, transactions } from '../db/schema';
import { requireAuth } from '../middleware/auth';
import { TransactionType, TransactionStatus } from '../types/index';
import { getSatToXofRate } from '../lib/exchange';

const app = new Hono();
app.use('*', requireAuth);

const LNBITS_URL    = process.env.LNBITS_URL        ?? 'https://legend.lnbits.com';
const IZICHANGE_URL = process.env.IZICHANGE_URL     ?? 'https://api.izichangepay.com';
const IZICHANGE_KEY = process.env.IZICHANGE_API_KEY ?? '';

// Montant minimum en sats pour un retrait (frais de réseau Lightning)
const MIN_WITHDRAW_SATS = 1_000;

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/withdraw
// Retire des sats → XOF via IziChangePay.
//
// Flux :
//  1. Valider le solde LNbits de l'user
//  2. IziChangePay crée un ordre → retourne une invoice bolt11
//  3. On paie l'invoice depuis le wallet LNbits de l'user
//  4. IziChangePay envoie le MoMo au numéro indiqué
// ─────────────────────────────────────────────────────────────────────────────
app.post('/withdraw', async (c) => {
  const auth   = getAuth(c);
  const userId = auth!.userId!;

  const { amountSats, phone, provider } = await c.req.json<{
    amountSats: number;
    phone:      string;
    provider:   'wave' | 'orange' | 'mtn' | 'moov';
  }>();

  if (!amountSats || amountSats < MIN_WITHDRAW_SATS) {
    return c.json({ error: `Montant minimum : ${MIN_WITHDRAW_SATS} sats` }, 400);
  }
  if (!phone?.trim()) {
    return c.json({ error: 'Numéro de téléphone requis' }, 400);
  }
  if (!provider) {
    return c.json({ error: 'Opérateur requis (wave, orange, mtn, moov)' }, 400);
  }

  if (!IZICHANGE_KEY) {
    return c.json({ error: 'Service de retrait non configuré sur le serveur' }, 500);
  }

  // ── Charger l'user et sa clé LNbits ──────────────────────────────────────
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  // ── Vérifier le solde avant de tenter le retrait ─────────────────────────
  const balRes = await fetch(`${LNBITS_URL}/api/v1/wallet`, {
    headers: { 'X-Api-Key': user.lnbitsVaultKey },
  });
  if (!balRes.ok) {
    return c.json({ error: 'Impossible de vérifier le solde' }, 502);
  }
  const balData = (await balRes.json()) as { balance: number };
  const balanceSats = Math.floor(balData.balance / 1000);

  if (balanceSats < amountSats) {
    return c.json({
      error:       `Solde insuffisant (${balanceSats.toLocaleString()} sats disponibles)`,
      balanceSats,
    }, 402);
  }

  // ── Estimer le montant XOF que l'user va recevoir ────────────────────────
  let satToXof: number;
  try {
    satToXof = await getSatToXofRate();
  } catch {
    satToXof = 0.33; // fallback conservateur
  }
  const estimatedXof = Math.floor(amountSats * satToXof);

  // ── Étape 1 : créer l'ordre de retrait chez IziChangePay ─────────────────
  let iziRes: Response;
  try {
    iziRes = await fetch(`${IZICHANGE_URL}/v1/withdraw`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${IZICHANGE_KEY}`,
      },
      body: JSON.stringify({
        amount_sats: amountSats,
        phone:       phone.trim(),
        operator:    provider,
      }),
    });
  } catch {
    return c.json({ error: 'Impossible de joindre IziChangePay' }, 502);
  }

  if (!iziRes.ok) {
    let errMsg = 'Erreur IziChangePay';
    try {
      const err = (await iziRes.json()) as { message?: string; error?: string };
      errMsg = err.message ?? err.error ?? errMsg;
    } catch { /* ignore */ }
    return c.json({ error: errMsg }, 502);
  }

  const iziData = (await iziRes.json()) as {
    order_id:    string;
    bolt11:      string;     // invoice Lightning à payer depuis notre wallet
    amount_xof:  number;     // montant XOF que le user va recevoir
    fee_sats?:   number;     // frais de conversion
    expires_at?: string;     // expiration de l'invoice
  };

  if (!iziData.bolt11 || !iziData.order_id) {
    return c.json({ error: 'Réponse IziChangePay invalide (invoice manquante)' }, 502);
  }

  // ── Étape 2 : payer l'invoice depuis le wallet LNbits ────────────────────
  let payRes: Response;
  try {
    payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key':    user.lnbitsVaultKey,
      },
      body: JSON.stringify({ out: true, bolt11: iziData.bolt11 }),
    });
  } catch {
    // Invoice créée chez IziChangePay mais non payée — enregistrer FAILED
    await db.insert(transactions).values({
      userId,
      type:      TransactionType.SEND,
      amountSats,
      memo:      `RETRAIT:${iziData.order_id}`,
      bolt11:    iziData.bolt11,
      status:    TransactionStatus.FAILED,
    });
    return c.json({ error: 'Impossible de joindre LNbits pour payer' }, 502);
  }

  if (!payRes.ok) {
    const err = (await payRes.json()) as { detail?: string };
    await db.insert(transactions).values({
      userId,
      type:      TransactionType.SEND,
      amountSats,
      memo:      `RETRAIT:${iziData.order_id}`,
      bolt11:    iziData.bolt11,
      status:    TransactionStatus.FAILED,
    });
    return c.json({ error: err.detail ?? 'Paiement Lightning échoué' }, 502);
  }

  const payData = (await payRes.json()) as { payment_hash: string };

  // ── Enregistrer la transaction en base ───────────────────────────────────
  await db.insert(transactions).values({
    userId,
    type:      TransactionType.SEND,
    amountSats,
    memo:      `RETRAIT:${iziData.order_id} — ${iziData.amount_xof ?? estimatedXof} XOF → ${phone.trim()} (${provider})`,
    bolt11:    iziData.bolt11,
    status:    TransactionStatus.COMPLETED,
  });

  return c.json({
    orderId:     iziData.order_id,
    amountXof:   iziData.amount_xof  ?? estimatedXof,
    amountSats,
    feeSats:     iziData.fee_sats    ?? 0,
    paymentHash: payData.payment_hash,
    phone:       phone.trim(),
    provider,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/status/:orderId
// Vérifie le statut d'un retrait chez IziChangePay.
// ─────────────────────────────────────────────────────────────────────────────
app.get('/status/:orderId', async (c) => {
  const { orderId } = c.req.param();

  if (!IZICHANGE_KEY) {
    return c.json({ error: 'Service de retrait non configuré' }, 500);
  }

  let res: Response;
  try {
    res = await fetch(`${IZICHANGE_URL}/v1/withdraw/${orderId}`, {
      headers: { 'Authorization': `Bearer ${IZICHANGE_KEY}` },
    });
  } catch {
    return c.json({ error: 'Impossible de joindre IziChangePay' }, 502);
  }

  if (!res.ok) {
    return c.json({ error: `Ordre introuvable (${res.status})` }, res.status as 404 | 502);
  }

  const data = (await res.json()) as {
    order_id:   string;
    status:     string;
    amount_xof: number;
    phone:      string;
    operator:   string;
    created_at: string;
  };

  return c.json(data);
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/providers
// Liste des opérateurs MoMo disponibles avec limites et pays
// ─────────────────────────────────────────────────────────────────────────────
app.get('/providers', (c) => {
  return c.json({
    providers: [
      { id: 'wave',   name: 'Wave',         countries: ['SN', 'CI', 'ML', 'BF'], minXof: 100,  maxXof: 1_000_000 },
      { id: 'orange', name: 'Orange Money', countries: ['SN', 'CI', 'ML', 'GN', 'CM'], minXof: 100, maxXof: 500_000 },
      { id: 'mtn',    name: 'MTN MoMo',     countries: ['CI', 'GH', 'CM', 'BJ', 'TG'], minXof: 100, maxXof: 500_000 },
      { id: 'moov',   name: 'Moov Money',   countries: ['CI', 'BJ', 'TG', 'BF', 'NE'], minXof: 100, maxXof: 300_000 },
    ],
    minWithdrawSats: MIN_WITHDRAW_SATS,
  });
});

export default app;
