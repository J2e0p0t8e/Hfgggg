import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth';

const app = new Hono();

app.use('*', requireAuth);

/**
 * /api/payments — Routes de paiements généraux (Mobile Money, etc.)
 * À implémenter selon les besoins (Wave, Orange Money…).
 */
app.get('/', (c) => c.json({ message: 'Payments endpoint — coming soon' }));

export default app;
