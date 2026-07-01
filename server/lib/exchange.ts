let cachedBtcXof: number | null = null;
let cacheExpiresAt = 0;

/** Récupère le prix d'1 BTC en XOF (CoinGecko). Cache 60 s. */
export async function fetchBtcXofRate(): Promise<number> {
  const now = Date.now();
  if (cachedBtcXof !== null && now < cacheExpiresAt) {
    return cachedBtcXof;
  }

  const res = await fetch(
    'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=xof',
    { signal: AbortSignal.timeout(8000) },
  );

  if (!res.ok) {
    throw new Error('Taux BTC/XOF indisponible');
  }

  const data = (await res.json()) as { bitcoin?: { xof?: number } };
  const btcXof = data.bitcoin?.xof;
  if (!btcXof) {
    throw new Error('Taux BTC/XOF introuvable');
  }

  cachedBtcXof = btcXof;
  cacheExpiresAt = now + 60_000;
  return btcXof;
}

/** Retourne le taux sat → XOF (1 sat vaut X XOF). */
export async function getSatToXofRate(): Promise<number> {
  const btcXof = await fetchBtcXofRate();
  return btcXof / 100_000_000;
}
