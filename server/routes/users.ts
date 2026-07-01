import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users } from '../db/schema';
import { requireAuth } from '../middleware/auth';

const LNBITS_URL      = process.env.LNBITS_URL       ?? 'https://legend.lnbits.com';
const LNBITS_ADMIN_KEY = process.env.LNBITS_ADMIN_KEY ?? '';

const app = new Hono();
// ─────────────────────────────────────────────────────────────────────────────
// Crée un wallet LNbits et retourne { walletId, adminKey, lnurlAddress }
// Utilise POST /api/v1/wallets (standard LNbits, pas User Manager)
// ─────────────────────────────────────────────────────────────────────────────
async function createLnbitsWallet(label: string): Promise<{
  walletId:    string;
  adminKey:    string;
  lnurlAddress: string;
}> {
  const res = await fetch(`${LNBITS_URL}/api/v1/wallets`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key':    LNBITS_ADMIN_KEY,
    },
    body: JSON.stringify({ name: label }),
  });

  if (!res.ok) {
    const err = (await res.json().catch(() => ({}))) as { detail?: string };
    throw new Error(err.detail ?? `LNbits wallet creation failed (${res.status})`);
  }

  const data = (await res.json()) as {
    id:       string;
    adminkey: string;
    name:     string;
    lnurlp?:  string;
  };

  return {
    walletId:     data.id,
    adminKey:     data.adminkey,          // adminkey → peut payer des invoices
    lnurlAddress: data.lnurlp ?? '',
  };
}

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/users
// Crée un user dans Neon après signup Clerk.
// Body: { clerkId, email, name, phone }
// ─────────────────────────────────────────────────────────────────────────────
app.post('/', async (c) => {
  const { clerkId, email, name, phone } = await c.req.json<{
    clerkId: string;
    email:   string;
    name:    string;
    phone:   string;
  }>();

  if (!clerkId || !email) {
    return c.json({ error: 'clerkId et email sont requis' }, 400);
  }

  // Idempotent — retourner l'user s'il existe déjà
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.id, clerkId))
    .limit(1);

  if (existing.length > 0) {
    // Si le wallet manque, le créer maintenant
    if (!existing[0].lnbitsVaultKey && LNBITS_ADMIN_KEY) {
      try {
        const { walletId, adminKey, lnurlAddress } = await createLnbitsWallet(
          `${name || email} — MaTrust`,
        );
        const [updated] = await db
          .update(users)
          .set({ lnbitsWalletId: walletId, lnbitsVaultKey: adminKey, lnurlAddress })
          .where(eq(users.id, clerkId))
          .returning();
        return c.json(updated, 200);
      } catch {
        // On renvoie quand même l'user existant
      }
    }
    return c.json(existing[0], 200);
  }

  // Créer le wallet LNbits
  let lnbitsWalletId  = '';
  let lnbitsVaultKey  = '';
  let lnurlAddress    = '';

  if (LNBITS_ADMIN_KEY) {
    try {
      const w = await createLnbitsWallet(`${name || email} — MaTrust`);
      lnbitsWalletId = w.walletId;
      lnbitsVaultKey = w.adminKey;
      lnurlAddress   = w.lnurlAddress;
    } catch {
      // Wallet créé plus tard via /provision
    }
  }

  const [newUser] = await db
    .insert(users)
    .values({
      id:             clerkId,
      email,
      name:           name  ?? '',
      phone:          phone ?? '',
      lnbitsWalletId,
      lnbitsVaultKey,
      lnurlAddress,
    })
    .returning();

  return c.json(newUser, 201);
});

// ─────────────────────────────────────────────────────────────────────────────
// POST /api/users/provision
// (Re)crée le wallet LNbits d'un user existant qui n'en a pas encore.
// Appeler depuis l'app quand GET /api/wallet/balance retourne 404.
// ─────────────────────────────────────────────────────────────────────────────
app.post('/provision', requireAuth, async (c) => {
  const auth   = getAuth(c);
  const userId = auth!.userId!;

  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user) return c.json({ error: 'Utilisateur introuvable' }, 404);

  // Déjà configuré
  if (user.lnbitsVaultKey) {
    return c.json({ ok: true, alreadyProvisioned: true });
  }

  if (!LNBITS_ADMIN_KEY) {
    return c.json({ error: 'LNBITS_ADMIN_KEY non configurée sur le serveur' }, 500);
  }

  let wallet: { walletId: string; adminKey: string; lnurlAddress: string };
  try {
    wallet = await createLnbitsWallet(`${user.name || user.email} — MaTrust`);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Création wallet LNbits échouée';
    return c.json({ error: msg }, 502);
  }

  const [updated] = await db
    .update(users)
    .set({
      lnbitsWalletId: wallet.walletId,
      lnbitsVaultKey: wallet.adminKey,
      lnurlAddress:   wallet.lnurlAddress,
    })
    .where(eq(users.id, userId))
    .returning();

  return c.json({ ok: true, user: updated });
});

// ─────────────────────────────────────────────────────────────────────────────
// GET /api/users/me
// ─────────────────────────────────────────────────────────────────────────────
app.get('/me', requireAuth, async (c) => {
  const auth   = getAuth(c);
  const userId = auth!.userId!;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) return c.json({ error: 'Utilisateur introuvable' }, 404);

  return c.json(user);
});

export default app;
