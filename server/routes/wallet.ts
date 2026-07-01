import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users, transactions } from '../db/schema';
import { requireAuth } from '../middleware/auth';
import { TransactionType, TransactionStatus } from '../types/index';
import { LNBITS_URL } from '../lib/config';

const app = new Hono();

// Toutes les routes wallet nécessitent d'être authentifié
app.use('*', requireAuth);

/** Récupère le user + sa clé LNbits depuis Neon */
async function getUserWithKey(userId: string) {
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);
  return user ?? null;
}

/**
 * GET /api/wallet/balance
 * Récupère le solde LNbits de l'user.
 */
app.get('/balance', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré — appelez /api/users/provision' }, 404);
  }

  const res = await fetch(`${LNBITS_URL}/api/v1/wallet`, {
    headers: { 'X-Api-Key': user.lnbitsVaultKey },
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { detail?: string };
    return c.json({ error: `Impossible de récupérer le solde LNbits : ${errBody.detail ?? res.status}` }, 502);
  }

  const data = (await res.json()) as { balance: number; name: string };
  // LNbits renvoie le solde en millisats
  return c.json({ balanceSats: Math.floor(data.balance / 1000) });
});

/**
 * GET /api/wallet/transactions
 * Historique des transactions LNbits.
 * Paramètres optionnels : ?limit=50&offset=0
 */
app.get('/transactions', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  // ERR-025 : pagination pour éviter les timeouts sur wallets actifs
  const limit  = Math.min(200, Math.max(1, Number(c.req.query('limit')  ?? 50)));
  const offset = Math.max(0, Number(c.req.query('offset') ?? 0));

  const res = await fetch(`${LNBITS_URL}/api/v1/payments?limit=${limit}&offset=${offset}`, {
    headers: { 'X-Api-Key': user.lnbitsVaultKey },
  });

  if (!res.ok) {
    return c.json({ error: 'Impossible de récupérer les transactions' }, 502);
  }

  const payments = (await res.json()) as Array<{
    checking_id: string;
    amount: number;
    memo: string;
    bolt11: string;
    status: string;
    time: number;
  }>;

  const mapped = payments.map((p) => ({
    id: p.checking_id,
    user_id: user.id,
    type: p.amount < 0 ? TransactionType.SEND : TransactionType.RECEIVE,
    amount_sats: Math.abs(Math.floor(p.amount / 1000)),
    memo: p.memo,
    bolt11: p.bolt11,
    status:
      p.status === 'complete'
        ? TransactionStatus.COMPLETED
        : p.status === 'pending'
          ? TransactionStatus.PENDING
          : TransactionStatus.FAILED,
    created_at: new Date(p.time * 1000).toISOString(),
  }));

  return c.json(mapped);
});

/**
 * POST /api/wallet/invoice
 * Crée une invoice pour recevoir des sats.
 * Body: { amountSats, memo }
 */
app.post('/invoice', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  const { amountSats, memo } = await c.req.json<{
    amountSats: number;
    memo?: string;
  }>();

  if (!amountSats || amountSats <= 0) {
    return c.json({ error: 'amountSats doit être > 0' }, 400);
  }

  const res = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': user.lnbitsVaultKey,
    },
    body: JSON.stringify({ out: false, amount: amountSats, memo: memo ?? '' }),
  });

  if (!res.ok) {
    const errBody = (await res.json().catch(() => ({}))) as { detail?: string };
    return c.json({ error: `Impossible de créer l'invoice : ${errBody.detail ?? res.status}` }, 502);
  }

  const data = (await res.json()) as {
    payment_hash: string;
    payment_request: string;
    checking_id?: string;
  };

  return c.json({
    paymentHash:    data.payment_hash,
    paymentRequest: data.payment_request,
    checkingId:     data.checking_id ?? data.payment_hash,
  });
});

/**
 * POST /api/wallet/pay
 * Paye une invoice bolt11.
 * Body: { bolt11 }
 */
app.post('/pay', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  const { bolt11 } = await c.req.json<{ bolt11: string }>();

  if (!bolt11) {
    return c.json({ error: 'bolt11 est requis' }, 400);
  }

  const res = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': user.lnbitsVaultKey,
    },
    body: JSON.stringify({ out: true, bolt11 }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    return c.json(
      { error: err.detail ?? 'Paiement échoué' },
      res.status as 400 | 402 | 502,
    );
  }

  const data = (await res.json()) as { payment_hash: string };

  // Récupérer le montant réel depuis LNbits après paiement
  let amountSats = 0;
  try {
    const detailRes = await fetch(
      `${LNBITS_URL}/api/v1/payments/${data.payment_hash}`,
      { headers: { 'X-Api-Key': user.lnbitsVaultKey } },
    );
    if (detailRes.ok) {
      const detail = (await detailRes.json()) as { amount?: number };
      amountSats = Math.abs(Math.floor((detail.amount ?? 0) / 1000));
    }
  } catch {
    // montant inconnu — on enregistre 0 plutôt que de bloquer
  }

  // Enregistrer la transaction dans Neon
  await db.insert(transactions).values({
    userId: user.id,
    type: TransactionType.SEND,
    amountSats,
    bolt11,
    status: TransactionStatus.COMPLETED,
  });

  return c.json({ paymentHash: data.payment_hash, amountSats });
});

/**
 * POST /api/wallet/lnurl-pay
 * Résout une adresse Lightning (LNURL ou user@domain) et paie.
 * Body: { address: string, amountSats: number, comment?: string }
 */
app.post('/lnurl-pay', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  const { address, amountSats, comment } = await c.req.json<{
    address: string;
    amountSats: number;
    comment?: string;
  }>();

  if (!address || !amountSats || amountSats <= 0) {
    return c.json({ error: 'address et amountSats sont requis' }, 400);
  }

  // ── Étape 1 : résoudre l'adresse Lightning ─────────────────────────────────
  let lnurlEndpoint: string;

  if (address.includes('@')) {
    const [name, domain] = address.split('@');
    lnurlEndpoint = `https://${domain}/.well-known/lnurlp/${name}`;
  } else if (address.toLowerCase().startsWith('lnurl')) {
    const decodeRes = await fetch(
      `${LNBITS_URL}/api/v1/lnurlscan/${address}`,
      { headers: { 'X-Api-Key': user.lnbitsVaultKey } },
    );
    if (!decodeRes.ok) {
      return c.json({ error: 'LNURL invalide ou indécodable' }, 400);
    }
    const decoded = (await decodeRes.json()) as { callback?: string };
    lnurlEndpoint = decoded.callback ?? '';
  } else {
    return c.json({ error: "Format d'adresse non reconnu (attendu: user@domain ou lnurl1...)" }, 400);
  }

  if (!lnurlEndpoint) {
    return c.json({ error: 'Impossible de résoudre le endpoint LNURL' }, 400);
  }

  // ── Étape 2 : récupérer les métadonnées LNURL-pay ─────────────────────────
  const metaRes = await fetch(lnurlEndpoint);
  if (!metaRes.ok) {
    return c.json({ error: 'Endpoint LNURL inaccessible' }, 502);
  }

  const meta = (await metaRes.json()) as {
    tag?: string;
    callback: string;
    minSendable: number;
    maxSendable: number;
    metadata: string;
    commentAllowed?: number;
  };

  if (meta.tag !== 'payRequest') {
    return c.json({ error: "Ce LNURL n'est pas un endpoint de paiement" }, 400);
  }

  const amountMsats = amountSats * 1000;
  if (amountMsats < meta.minSendable || amountMsats > meta.maxSendable) {
    return c.json({
      error: `Montant hors limites : min ${Math.ceil(meta.minSendable / 1000)} sats, max ${Math.floor(meta.maxSendable / 1000)} sats`,
    }, 400);
  }

  // ── Étape 3 : obtenir l'invoice ────────────────────────────────────────────
  const callbackUrl = new URL(meta.callback);
  callbackUrl.searchParams.set('amount', String(amountMsats));
  if (comment && meta.commentAllowed && comment.length <= meta.commentAllowed) {
    callbackUrl.searchParams.set('comment', comment);
  }

  const invoiceRes = await fetch(callbackUrl.toString());
  if (!invoiceRes.ok) {
    return c.json({ error: "Impossible d'obtenir l'invoice LNURL" }, 502);
  }

  const invoiceData = (await invoiceRes.json()) as { pr: string; routes?: unknown[] };

  if (!invoiceData.pr) {
    return c.json({ error: "L'invoice LNURL est vide" }, 502);
  }

  // ── Étape 4 : payer l'invoice via LNbits ──────────────────────────────────
  const payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': user.lnbitsVaultKey,
    },
    body: JSON.stringify({ out: true, bolt11: invoiceData.pr }),
  });

  if (!payRes.ok) {
    const err = (await payRes.json().catch(() => ({}))) as { detail?: string };
    return c.json({ error: err.detail ?? 'Paiement LNURL échoué' }, 502);
  }

  const payData = (await payRes.json()) as { payment_hash: string };

  // Enregistrer dans Neon
  await db.insert(transactions).values({
    userId: user.id,
    type: TransactionType.SEND,
    amountSats,
    memo: `LNURL → ${address}`,
    bolt11: invoiceData.pr,
    status: TransactionStatus.COMPLETED,
  });

  return c.json({ paymentHash: payData.payment_hash, address, amountSats });
});

export default app;
