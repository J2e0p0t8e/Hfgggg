// Taux BTC/XOF de secours (mis à jour manuellement si CoinGecko est indisponible)
// 1 BTC ≈ 65 000 000 XOF (à vérifier)
const FALLBACK_BTC_XOF = 65_000_000;

let cachedBtcXof: number | null = null;
let cacheExpiresAt = 0;

/** Récupère le prix d'1 BTC en XOF (CoinGecko). Cache 60 s. Retourne le fallback si indisponible. */
export async function fetchBtcXofRate(): Promise<number> {
  const now = Date.now();
  if (cachedBtcXof !== null && now < cacheExpiresAt) {
    return cachedBtcXof;
  }

  try {
    const res = await fetch(
      'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=xof',
      { signal: AbortSignal.timeout(6000) },
    );

    if (res.ok) {
      const data = (await res.json()) as { bitcoin?: { xof?: number } };
      const btcXof = data.bitcoin?.xof;
      if (btcXof && btcXof > 0) {
        cachedBtcXof  = btcXof;
        cacheExpiresAt = now + 60_000;
        return btcXof;
      }
    }
  } catch {
    // CoinGecko indisponible — on continue avec le fallback
  }

  // Si le cache précédent existe (même expiré), il vaut mieux que le fallback fixe
  if (cachedBtcXof !== null) {
    return cachedBtcXof;
  }

  // Fallback statique
  return FALLBACK_BTC_XOF;
}

/** Retourne le taux sat → XOF (1 sat vaut X XOF). Ne lève jamais d'exception. */
export async function getSatToXofRate(): Promise<number> {
  const btcXof = await fetchBtcXofRate();
  return btcXof / 100_000_000;
}
