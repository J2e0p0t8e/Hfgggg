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
app.route('/api/users', usersRoutes);
app.route('/api/wallet', walletRoutes);
app.route('/api/savings', savingsRoutes);
app.route('/api/payments', paymentsRoutes);
app.route('/api/exchange', exchangeRoutes);
app.route('/api/kpay', kpayRoutes);
app.route('/api/webhooks', kpayRoutes);

// ── Health check ──────────────────────────────────────────────────────────────
app.get('/health', (c) => c.json({ status: 'ok' }));

// ── Export pour Vercel ────────────────────────────────────────────────────
export default app;
