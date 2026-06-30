import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users, transactions } from '../../db/schema';
import { requireAuth } from '../middleware/auth';
import { TransactionType, TransactionStatus } from '../../types/index';

const LNBITS_URL = process.env.LNBITS_URL ?? 'https://legend.lnbits.com';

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
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  const res = await fetch(`${LNBITS_URL}/api/v1/wallet`, {
    headers: { 'X-Api-Key': user.lnbitsVaultKey },
  });

  if (!res.ok) {
    return c.json({ error: 'Impossible de récupérer le solde' }, 502);
  }

  const data = (await res.json()) as { balance: number; name: string };
  // LNbits renvoie le solde en millisats
  return c.json({ balanceSats: Math.floor(data.balance / 1000) });
});

/**
 * GET /api/wallet/transactions
 * Historique des transactions LNbits.
 */
app.get('/transactions', async (c) => {
  const auth = getAuth(c);
  const user = await getUserWithKey(auth!.userId!);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: 'Wallet non configuré' }, 404);
  }

  const res = await fetch(`${LNBITS_URL}/api/v1/payments`, {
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
    type: p.amount < 0 ? TransactionType.SEND : TransactionType.RECEIVE,
    amountSats: Math.abs(Math.floor(p.amount / 1000)),
    memo: p.memo,
    bolt11: p.bolt11,
    status:
      p.status === 'complete'
        ? TransactionStatus.COMPLETED
        : p.status === 'pending'
          ? TransactionStatus.PENDING
          : TransactionStatus.FAILED,
    createdAt: new Date(p.time * 1000).toISOString(),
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
    return c.json({ error: "Impossible de créer l'invoice" }, 502);
  }

  const data = (await res.json()) as {
    payment_hash: string;
    payment_request: string;
    checking_id?: string;
  };

  return c.json({
    paymentHash: data.payment_hash,
    paymentRequest: data.payment_request,
    checkingId: data.checking_id ?? data.payment_hash,
  });
});

/**
 * POST /api/wallet/pay
 * Paye une invoice bolt11.
 * Body: { bolt11 }
 * Note : la validation biométrique doit être faite côté mobile AVANT d'appeler cette route.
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
    const err = (await res.json()) as { detail?: string };
    return c.json(
      { error: err.detail ?? 'Paiement échoué' },
      res.status as 400 | 402 | 502,
    );
  }

  const data = (await res.json()) as { payment_hash: string };

  // Enregistrer la transaction dans Neon
  await db.insert(transactions).values({
    userId: user.id,
    type: TransactionType.SEND,
    amountSats: 0, // montant réel non connu ici sans décoder le bolt11
    bolt11,
    status: TransactionStatus.COMPLETED,
  });

  return c.json({ paymentHash: data.payment_hash });
});

export default app;
