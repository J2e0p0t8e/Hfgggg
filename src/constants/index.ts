// URL du backend Hono (Vercel) — utilisée par src/lib/api.ts via EXPO_PUBLIC_API_URL
export const APP_NAME = 'MaTrust';

// Taux fallback uniquement si /api/exchange/rate est inaccessible
// La vraie valeur vient de Flash Sandbox via le backend
export const SATS_TO_XOF_RATE = 0.33;
