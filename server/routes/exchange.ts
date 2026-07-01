import { Hono } from 'hono';
import { fetchBtcXofRate } from '../lib/exchange';

const app = new Hono();

/**
 * GET /api/exchange/rate
 * Retourne le taux BTC/XOF et sat/XOF (CoinGecko, cache 60 s).
 */
app.get('/rate', async (c) => {
  try {
    const btcXof = await fetchBtcXofRate();
    return c.json({
      btcXof,
      satToXof: btcXof / 100_000_000,
      source: 'coingecko',
    });
  } catch {
    return c.json({ error: 'Taux indisponible' }, 503);
  }
});

export default app;
