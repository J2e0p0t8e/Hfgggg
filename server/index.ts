import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { clerkMiddleware } from './middleware/auth';
import usersRoutes from './routes/users';
import walletRoutes from './routes/wallet';
import savingsRoutes from './routes/savings';
import paymentsRoutes from './routes/payments';
import exchangeRoutes from './routes/exchange';
import kpayRoutes, { handleKPayWebhook } from './routes/kpay';
import { API_BASE_URL } from './lib/config';

const app = new Hono();

// ── Global middleware ─────────────────────────────────────────────────────────
app.use('*', logger());

// ERR-001 : CORS restreint en production — seuls les domaines autorisés peuvent appeler l'API
const allowedOrigins = process.env.NODE_ENV === 'production'
  ? [API_BASE_URL, 'https://matrust.vercel.app']
  : ['*'];

app.use(
  '*',
  cors({
    origin: allowedOrigins.length === 1 && allowedOrigins[0] === '*'
      ? '*'
      : (origin) => (allowedOrigins.includes(origin) ? origin : ''),
    allowHeaders: ['Content-Type', 'Authorization', 'X-K-PAY-Signature', 'X-KPAY-Signature'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    credentials: true,
  }),
);

// Clerk JWT verification — doit être avant les routes protégées
app.use('*', clerkMiddleware());

// ── Routes ────────────────────────────────────────────────────────────────────
app.route('/api/users',    usersRoutes);
app.route('/api/wallet',   walletRoutes);
app.route('/api/savings',  savingsRoutes);
app.route('/api/payments', paymentsRoutes);
app.route('/api/exchange', exchangeRoutes);
app.route('/api/kpay',     kpayRoutes);

// ── Webhooks K-Pay (ERR-010 : montés directement sans redirection interne) ────
// Le payload est lu une seule fois, la signature est vérifiée correctement.
app.post('/api/webhooks/deposits', (c) => handleKPayWebhook(c, 'deposit'));
app.post('/api/webhooks/payouts',  (c) => handleKPayWebhook(c, 'payout'));
app.post('/api/webhooks/refunds',  (c) => handleKPayWebhook(c, 'refund'));

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Export pour Vercel ────────────────────────────────────────────────────────
export default app;
