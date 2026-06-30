import { Hono } from 'hono';

const app = new Hono();

// Cache en mémoire — valide 60 secondes
let cachedRate: number | null = null;
let cacheExpiresAt = 0;

const FLASH_SANDBOX_URL =
  process.env.FLASH_SANDBOX_URL ?? 'https://api.flashapp.me/v1/price';

/**
 * GET /api/exchange/rate
 * Retourne le taux BTC/XOF.
 * Source primaire : Flash Sandbox. Fallback : CoinGecko.
 * Résultat mis en cache 60 secondes.
 */
app.get('/rate', async (c) => {
  const now = Date.now();

  if (cachedRate !== null && now < cacheExpiresAt) {
    return c.json({ btcXof: cachedRate, cached: true });
  }

  let rate: number | null = null;

  // ── Source primaire : Flash ──────────────────────────────────────────────────
  try {
    const res = await fetch(FLASH_SANDBOX_URL, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = (await res.json()) as { price?: number; btc_xof?: number };
      rate = data.price ?? data.btc_xof ?? null;
    }
  } catch {
    // Flash indisponible — on passe au fallback
  }

  // ── Fallback : CoinGecko (BTC → XOF via USD × taux BCEAO) ──────────────────
  if (rate === null) {
    try {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=xof',
        { signal: AbortSignal.timeout(8000) },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          bitcoin?: { xof?: number };
        };
        rate = data.bitcoin?.xof ?? null;
      }
    } catch {
      // CoinGecko aussi indisponible
    }
  }

  if (rate === null) {
    return c.json({ error: 'Taux indisponible' }, 503);
  }

  cachedRate = rate;
  cacheExpiresAt = now + 60_000; // 60 secondes

  return c.json({ btcXof: rate, cached: false });
});

export default app;
