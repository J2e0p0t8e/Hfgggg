import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users, transactions } from '../db/schema';
import { requireAuth } from '../middleware/auth';
import { TransactionType, TransactionStatus } from '../types/index';

const app = new Hono();
app.use('*', requireAuth);

const LNBITS_URL    = process.env.LNBITS_URL        ?? 'https://culturedlollies2.lnbits.com';
const IZICHANGE_URL = process.env.IZICHANGE_URL     ?? 'https://api.izichangepay.com';
const IZICHANGE_KEY = process.env.IZICHANGE_API_KEY ?? '';

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/payments/withdraw
// Retire des sats → XOF via IziChangePay.
//
// Flux :
//  1. Client envoie { amountSats, phone, provider }
//  2. IziChangePay retourne une invoice bolt11 à payer
//  3. On paie l'invoice depuis le wallet LNbits de l'user
//  4. IziChangePay envoie le MoMo au numéro indiqué
// ─────────────────────────────────────────────────────────────────────────────
app.post('/withdraw', async (c) => {
  const auth = getAuth(c);
  const userId = auth!.userId!;

  const { amountSats, phone, provider } = await c.req.json<{
    amountSats: number;
    phone: string;
    provider: 'wave' | 'orange' | 'mtn' | 'moov';
  }>();

  if (!amountSats || amountSats <= 0 || !phone || !provider) {
    return c.json({ error: 'amountSats, phone et provider sont requis' }, 400);
  }

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  // ── Étape 1 : demander un ordre de retrait à IziChangePay ─────────────────
  const iziRes = await fetch(`${IZICHANGE_URL}/v1/withdraw`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${IZICHANGE_KEY}`,
    },
    body: JSON.stringify({
      amount_sats: amountSats,
      phone,
      operator: provider,
    }),
  });

  if (!iziRes.ok) {
    const err = (await iziRes.json()) as { message?: string };
    return c.json({ error: err.message ?? 'Erreur IziChangePay' }, 502);
  }

  const iziData = (await iziRes.json()) as {
    order_id: string;
    bolt11: string;      // invoice Lightning à payer depuis notre wallet
    amount_xof: number;  // montant XOF que le user va recevoir
    fee_sats?: number;   // frais de conversion
  };

  // ── Étape 2 : payer l'invoice depuis le wallet LNbits de l'user ───────────
  const payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': user.lnbitsVaultKey,
    },
    body: JSON.stringify({ out: true, bolt11: iziData.bolt11 }),
  });

  if (!payRes.ok) {
    const err = (await payRes.json()) as { detail?: string };
    return c.json({ error: err.detail ?? 'Paiement du retrait échoué' }, 502);
  }

  const payData = (await payRes.json()) as { payment_hash: string };

  // Enregistrer la transaction
  await db.insert(transactions).values({
    userId,
    type:      TransactionType.SEND,
    amountSats,
    memo:      `Retrait MoMo ${iziData.amount_xof} XOF → ${phone} (${provider})`,
    bolt11:    iziData.bolt11,
    status:    TransactionStatus.COMPLETED,
  });

  return c.json({
    orderId:     iziData.order_id,
    amountXof:   iziData.amount_xof,
    amountSats,
    feeSats:     iziData.fee_sats ?? 0,
    paymentHash: payData.payment_hash,
    phone,
    provider,
  });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/payments/providers
// Liste des opérateurs MoMo disponibles
// ─────────────────────────────────────────────────────────────────────────────
app.get('/providers', (c) => {
  return c.json({
    providers: [
      { id: 'wave',   name: 'Wave',         countries: ['SN', 'CI', 'ML', 'BF'] },
      { id: 'orange', name: 'Orange Money',  countries: ['SN', 'CI', 'ML', 'GN', 'CM'] },
      { id: 'mtn',    name: 'MTN MoMo',      countries: ['CI', 'GH', 'CM', 'BJ', 'TG'] },
      { id: 'moov',   name: 'Moov Money',    countries: ['CI', 'BJ', 'TG', 'BF', 'NE'] },
    ],
  });
});

export default app;
