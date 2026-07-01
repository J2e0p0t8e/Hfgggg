import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { logger } from 'hono/logger';
import { clerkMiddleware } from './middleware/auth';
import usersRoutes from './routes/users';
import walletRoutes from './routes/wallet';
import savingsRoutes from './routes/savings';
import paymentsRoutes from './routes/payments';
import exchangeRoutes from './routes/exchange';
import kpayRoutes from './routes/kpay';

const app = new Hono();

// ── Global middleware ─────────────────────────────────────────────────────────
app.use('*', logger());
app.use(
  '*',
  cors({
    origin: '*',
    allowHeaders: ['Content-Type', 'Authorization', 'X-K-PAY-Signature', 'X-KPAY-Signature'],
    allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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

// ── Webhooks K-Pay (routes séparées, pas le même objet routeur) ───────────────
// Le webhook URL configuré dans K-Pay pointe vers /api/webhooks/deposits
app.post('/api/webhooks/deposits', (c) => {
  // déléguer au handler kpay sans re-monter tout le routeur
  const req = new Request(
    c.req.url.replace('/api/webhooks/', '/api/kpay/'),
    { method: c.req.method, headers: c.req.raw.headers, body: c.req.raw.body },
  );
  return app.fetch(req, c.env);
});
app.post('/api/webhooks/payouts',  (c) => {
  const req = new Request(
    c.req.url.replace('/api/webhooks/', '/api/kpay/'),
    { method: c.req.method, headers: c.req.raw.headers, body: c.req.raw.body },
  );
  return app.fetch(req, c.env);
});
app.post('/api/webhooks/refunds', (c) => {
  const req = new Request(
    c.req.url.replace('/api/webhooks/', '/api/kpay/'),
    { method: c.req.method, headers: c.req.raw.headers, body: c.req.raw.body },
  );
  return app.fetch(req, c.env);
});

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (c) => c.json({ status: 'ok', ts: new Date().toISOString() }));

// ── Export pour Vercel ────────────────────────────────────────────────────────
export default app;
