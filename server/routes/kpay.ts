import { createHmac } from 'crypto';
import { Hono } from 'hono';
import type { Context } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users, transactions } from '../db/schema';
import { requireAuth } from '../middleware/auth';
import { TransactionStatus, TransactionType } from '../types/index';
import { getSatToXofRate } from '../lib/exchange';
import { getTreasuryKey, internalTransfer } from '../lib/lnbits';
import { KPAY_API_KEY, KPAY_SECRET_KEY, KPAY_WEBHOOK_SECRET, API_BASE_URL } from '../lib/config';

const KPAY_BASE_URL = 'https://admin.kpay.site';

/**
 * ERR-011 : Lien K-Pay statique centralisé depuis la variable d'environnement.
 * Défini dans server/.env : KPAY_STATIC_LINK=https://kpay.site/pay/link/sat-payment-8428c8
 */
const KPAY_STATIC_LINK =
  process.env.KPAY_STATIC_LINK ?? 'https://kpay.site/pay/link/sat-payment-8428c8';

const app = new Hono();

type NormalizedKPayPayload = {
  status: string;
  reference: string;
  amountXof: number;
  userId: string;
  phone?: string;
  transactionId?: string;
};

export type WebhookKind = 'generic' | 'deposit' | 'payout' | 'refund';

function extractUserIdFromReference(reference: string) {
  const parts = reference.split('-');
  if (parts.length >= 3 && (parts[0].toUpperCase() === 'KPAY' || parts[0].toLowerCase() === 'kpay')) {
    return parts.slice(1, -1).join('-');
  }
  return '';
}

function normalizePayload(raw: Record<string, unknown>): NormalizedKPayPayload | null {
  const data = (raw.data ?? raw.event_data ?? raw.payload) as Record<string, unknown> | undefined;
  const source = data ?? raw;

  const status = String(
    source.status ?? raw.status ?? raw.event_status ?? raw.payment_status ?? '',
  ).toLowerCase();
  const reference = String(
    source.reference ?? source.externalId ?? source.transaction_id ?? raw.reference ?? raw.externalId ?? raw.transaction_id ?? '',
  ).trim();
  const amountXofRaw = source.amount_xof ?? source.amount ?? raw.amount_xof ?? raw.amount;
  const userId = String(
    source.userId ?? source.user_id ?? source.clerkId ?? raw.userId ?? raw.user_id ?? extractUserIdFromReference(reference),
  ).trim();
  const phone = String(source.phone ?? raw.phone ?? '').trim();
  const transactionId = String(
    source.transactionId ?? source.transaction_id ?? raw.transactionId ?? raw.transaction_id ?? '',
  ).trim();

  const amountXof = Number(amountXofRaw);

  if (!status || !reference || !Number.isFinite(amountXof) || amountXof <= 0 || !userId) {
    return null;
  }

  return {
    status,
    reference,
    amountXof,
    userId,
    phone: phone || undefined,
    transactionId: transactionId || undefined,
  };
}

function isSuccessfulStatus(status: string) {
  return ['paid', 'success', 'completed', 'confirmed', 'succeeded'].includes(status);
}

function verifyWebhookSignature(rawBody: string, signature: string | null | undefined) {
  if (!KPAY_WEBHOOK_SECRET) {
    // En développement sans secret configuré, on laisse passer (log d'avertissement)
    console.warn('[kpay webhook] KPAY_WEBHOOK_SECRET non configurée — signature non vérifiée');
    return true;
  }

  if (!signature) {
    return false;
  }

  const normalizedSignature = signature.replace(/^sha256=/i, '').trim();
  if (
    normalizedSignature === KPAY_WEBHOOK_SECRET ||
    normalizedSignature === `Bearer ${KPAY_WEBHOOK_SECRET}`
  ) {
    return true;
  }

  const expected = createHmac('sha256', KPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
  return expected === normalizedSignature;
}

/**
 * GET /api/kpay/checkout
 * Appelle l'API K-Pay pour créer dynamiquement un lien de paiement
 * avec le montant indiqué par l'utilisateur.
 *
 * ERR-009 : Devise corrigée XAF → XOF (pays UEMOA).
 */
app.get('/checkout', requireAuth, async (c) => {
  const amountXof = Number(c.req.query('amountXof') ?? c.req.query('amount') ?? 0);

  if (!amountXof || amountXof <= 0) {
    return c.json({ error: 'amountXof est requis' }, 400);
  }

  if (!KPAY_API_KEY || !KPAY_SECRET_KEY) {
    // Retourner le lien statique plutôt qu'une erreur bloquante
    return c.json({
      checkoutUrl:  KPAY_STATIC_LINK,
      reference:    `static-${Date.now()}`,
      externalId:   '',
      webhookUrl:   '',
      amountXof,
      static:       true,
    });
  }

  const auth   = getAuth(c);
  const userId = auth!.userId!;
  // La référence encode l'userId pour le retrouver dans le webhook
  const externalId  = `kpay-${userId}-${Date.now()}`;
  const webhookUrl  = `${API_BASE_URL}/api/webhooks/deposits`;
  const redirectUrl = `${API_BASE_URL}/api/kpay/success`;

  // ── Appel API K-Pay — créer le paiement ───────────────────────────────────
  let kpayRes: Response;
  try {
    kpayRes = await fetch(`${KPAY_BASE_URL}/api/v1/payments/init`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key':    KPAY_API_KEY,
        'X-Secret-Key': KPAY_SECRET_KEY,
      },
      body: JSON.stringify({
        amount:      amountXof,
        currency:    'XOF',   // ERR-009 : corrigé XAF → XOF (UEMOA)
        externalId,
        webhookUrl,
        redirectUrl,
        metadata:    { userId },
      }),
    });
  } catch {
    return c.json({ error: 'Impossible de joindre K-Pay. Vérifiez votre connexion.' }, 502);
  }

  if (!kpayRes.ok) {
    const err = (await kpayRes.json()) as { message?: string };
    return c.json(
      { error: err.message ?? `Erreur K-Pay (${kpayRes.status})` },
      kpayRes.status as 400 | 401 | 422 | 500,
    );
  }

  const kpayData = (await kpayRes.json()) as {
    id?: string;
    reference?: string;
    paymentUrl?: string;
    payment_url?: string;
    checkoutUrl?: string;
    checkout_url?: string;
  };

  // K-Pay peut nommer le champ différemment selon leur version
  const checkoutUrl =
    kpayData.paymentUrl ??
    kpayData.payment_url ??
    kpayData.checkoutUrl ??
    kpayData.checkout_url;

  if (!checkoutUrl) {
    return c.json({ error: "K-Pay n'a pas retourné d'URL de paiement", raw: kpayData }, 502);
  }

  return c.json({
    checkoutUrl,
    reference:  kpayData.reference ?? externalId,
    externalId,
    webhookUrl,
    amountXof,
  });
});

/**
 * GET /api/kpay/success
 * Page de retour après paiement K-Pay (redirectUrl).
 */
app.get('/success', (c) => {
  return c.json({
    ok:         true,
    message:    "Paiement reçu — retournez dans l'app MaTrust.",
    staticLink: KPAY_STATIC_LINK,
  });
});

/**
 * GET /api/kpay/static-link
 * Retourne le lien de paiement statique K-Pay.
 * ERR-011 : centralisé ici, lu depuis env.
 */
app.get('/static-link', (c) => {
  return c.json({ url: KPAY_STATIC_LINK });
});

/**
 * ERR-010 : handleKPayWebhook est EXPORTÉ pour être monté directement dans index.ts
 * sans redirection interne (qui consommait le body avant la vérification HMAC).
 *
 * POST /api/webhooks/deposits (via index.ts)
 * POST /api/webhooks/payouts  (via index.ts)
 * POST /api/webhooks/refunds  (via index.ts)
 * POST /api/kpay/webhook      (route de compatibilité)
 */
export async function handleKPayWebhook(c: Context, kind: WebhookKind) {
  const rawBody = await c.req.text();
  const signature = c.req.header('x-kpay-signature') ?? c.req.header('authorization');

  if (!verifyWebhookSignature(rawBody, signature)) {
    return c.json({ error: 'Signature webhook invalide' }, 401);
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    return c.json({ error: 'Payload JSON invalide' }, 400);
  }

  const payload = normalizePayload(parsed);
  if (!payload) {
    return c.json({ error: 'Payload K-PAY incomplet' }, 400);
  }

  if (kind === 'payout' || kind === 'refund') {
    return c.json({ ok: true, ignored: true, kind, reference: payload.reference });
  }

  if (!isSuccessfulStatus(payload.status)) {
    return c.json({ ok: true, ignored: true, status: payload.status });
  }

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, payload.userId))
    .limit(1);

  if (!user) {
    return c.json({ error: 'Utilisateur introuvable' }, 404);
  }

  if (!user.lnbitsVaultKey) {
    return c.json({ error: 'Wallet utilisateur non configuré' }, 422);
  }

  const treasuryKey = getTreasuryKey();
  if (!treasuryKey) {
    return c.json({ error: 'LNBITS_TREASURY_KEY non configurée' }, 500);
  }

  const existing = await db
    .select()
    .from(transactions)
    .where(eq(transactions.memo, `KPAY:${payload.reference}`))
    .limit(1);

  if (existing.length > 0) {
    return c.json({ ok: true, duplicate: true, reference: payload.reference });
  }

  let satToXof: number;
  let amountSats: number;
  try {
    satToXof = await getSatToXofRate();
    amountSats = Math.max(1, Math.floor(payload.amountXof / satToXof));
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Taux indisponible';
    return c.json({ error: msg }, 503);
  }

  const memo = `KPAY:${payload.reference}`;

  try {
    await internalTransfer(
      treasuryKey,
      user.lnbitsVaultKey,
      amountSats,
      `Dépôt MoMo ${payload.amountXof} XOF`,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Transfert trésor échoué';
    await db.insert(transactions).values({
      userId: user.id,
      type: TransactionType.RECEIVE,
      amountSats,
      memo,
      bolt11: payload.transactionId ?? '',
      status: TransactionStatus.FAILED,
    });
    return c.json({ error: msg }, 502);
  }

  await db.insert(transactions).values({
    userId: user.id,
    type: TransactionType.RECEIVE,
    amountSats,
    memo,
    bolt11: payload.transactionId ?? '',
    status: TransactionStatus.COMPLETED,
  });

  return c.json({
    ok: true,
    kind,
    userId: user.id,
    reference: payload.reference,
    transactionId: payload.transactionId ?? null,
    amountXof: payload.amountXof,
    amountSats,
    payoutStatus: 'completed',
  });
}

// Routes internes (compatibilité)
app.post('/webhook', (c) => handleKPayWebhook(c, 'generic'));
app.post('/deposits', (c) => handleKPayWebhook(c, 'deposit'));
app.post('/payouts',  (c) => handleKPayWebhook(c, 'payout'));
app.post('/refunds',  (c) => handleKPayWebhook(c, 'refund'));

export default app;
