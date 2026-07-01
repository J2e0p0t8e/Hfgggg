/**
 * Configuration centralisée du serveur.
 * Toutes les variables d'environnement sont lues ici une seule fois.
 * Les fichiers qui utilisaient leurs propres fallbacks doivent importer depuis ce module.
 */

// ── LNbits ────────────────────────────────────────────────────────────────────
export const LNBITS_URL       = process.env.LNBITS_URL       ?? 'https://demo.lnbits.com';
export const LNBITS_ADMIN_KEY = process.env.LNBITS_ADMIN_KEY ?? '';
export const LNBITS_TREASURY_KEY = process.env.LNBITS_TREASURY_KEY ?? '';

// ── Clerk ────────────────────────────────────────────────────────────────────
export const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY ?? '';

// ── Neon ─────────────────────────────────────────────────────────────────────
export const DATABASE_URL = process.env.DATABASE_URL ?? '';

// ── IziChangePay ─────────────────────────────────────────────────────────────
export const IZICHANGE_URL = process.env.IZICHANGE_URL ?? 'https://api.izichangepay.com';
export const IZICHANGE_API_KEY = process.env.IZICHANGE_API_KEY ?? '';

// ── K-Pay ────────────────────────────────────────────────────────────────────
export const KPAY_API_KEY        = process.env.KPAY_API_KEY        ?? '';
export const KPAY_SECRET_KEY     = process.env.KPAY_SECRET_KEY     ?? '';
export const KPAY_WEBHOOK_SECRET = process.env.KPAY_WEBHOOK_SECRET ?? '';
export const API_BASE_URL        = process.env.API_BASE_URL        ?? 'https://matrust.vercel.app';

// ── Guards ───────────────────────────────────────────────────────────────────
/**
 * Lance une erreur explicite si une variable critique est absente au démarrage.
 * Variables requises : DATABASE_URL, CLERK_SECRET_KEY, LNBITS_ADMIN_KEY, LNBITS_TREASURY_KEY
 * Variables optionnelles :
 *   - IZICHANGE_API_KEY  : retrait sats→MoMo désactivé si absente
 *   - KPAY_API_KEY / KPAY_SECRET_KEY : checkout dynamique K-Pay désactivé (lien statique utilisé)
 *   - KPAY_WEBHOOK_SECRET : vérification HMAC désactivée si absente (dangereux en prod)
 */
export function assertRequiredEnvVars() {
  const missing: string[] = [];
  if (!DATABASE_URL)          missing.push('DATABASE_URL');
  if (!CLERK_SECRET_KEY)      missing.push('CLERK_SECRET_KEY');
  if (!LNBITS_ADMIN_KEY)      missing.push('LNBITS_ADMIN_KEY');
  if (!LNBITS_TREASURY_KEY)   missing.push('LNBITS_TREASURY_KEY');
  if (missing.length > 0) {
    throw new Error(
      `Variables d'environnement manquantes : ${missing.join(', ')}\n` +
      'Copiez server/.env.example vers server/.env et remplissez les valeurs.',
    );
  }
}
