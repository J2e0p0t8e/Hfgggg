import { Hono } from 'hono';
import { getAuth } from '@hono/clerk-auth';
import { eq } from 'drizzle-orm';
import { db } from '../db/index';
import { users } from '../db/schema';
import { requireAuth } from '../middleware/auth';

const LNBITS_URL = process.env.LNBITS_URL ?? 'https://culturedlollies2.lnbits.com';
const LNBITS_ADMIN_KEY = process.env.LNBITS_ADMIN_KEY ?? '';

const app = new Hono();

/**
 * POST /api/users
 * Crée un user dans Neon après signup Clerk.
 * Body: { clerkId, email, name, phone }
 * Appelle LNbits pour créer le wallet principal.
 */
app.post('/', async (c) => {
  const { clerkId, email, name, phone } = await c.req.json<{
    clerkId: string;
    email: string;
    name: string;
    phone: string;
  }>();

  if (!clerkId || !email) {
    return c.json({ error: 'clerkId et email sont requis' }, 400);
  }

  // Vérifier si l'user existe déjà (idempotent)
  const existing = await db
    .select()
    .from(users)
    .where(eq(users.id, clerkId))
    .limit(1);

  if (existing.length > 0) {
    return c.json(existing[0], 200);
  }

  // Créer le wallet LNbits via l'API User Manager
  let lnbitsWalletId = '';
  let lnbitsVaultKey = '';
  let lnurlAddress = '';

  try {
    const lnbitsRes = await fetch(
      `${LNBITS_URL}/usermanager/api/v1/users`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Api-Key': LNBITS_ADMIN_KEY,
        },
        body: JSON.stringify({
          user_name: clerkId,
          wallet_name: `${name}'s wallet`,
          email,
        }),
      },
    );

    if (lnbitsRes.ok) {
      const lnbitsData = (await lnbitsRes.json()) as {
        id: string;
        wallets?: Array<{ id: string; inkey: string; lnurlp?: string }>;
      };
      const wallet = lnbitsData.wallets?.[0];
      if (wallet) {
        lnbitsWalletId = wallet.id;
        lnbitsVaultKey = wallet.inkey;
        lnurlAddress = wallet.lnurlp ?? `${name.toLowerCase()}@matrust.app`;
      }
    }
  } catch {
    // LNbits indisponible — on crée l'user quand même, le wallet sera rattaché plus tard
  }

  const [newUser] = await db
    .insert(users)
    .values({
      id: clerkId,
      email,
      name: name ?? '',
      phone: phone ?? '',
      lnbitsWalletId,
      lnbitsVaultKey,
      lnurlAddress,
    })
    .returning();

  return c.json(newUser, 201);
});

/**
 * GET /api/users/me
 * Récupère le profil complet de l'user connecté depuis Neon.
 */
app.get('/me', requireAuth, async (c) => {
  const auth = getAuth(c);
  const userId = auth!.userId!;

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    return c.json({ error: 'Utilisateur introuvable' }, 404);
  }

  return c.json(user);
});

export default app;
