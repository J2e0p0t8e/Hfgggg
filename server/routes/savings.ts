import { Hono } from "hono";
import { getAuth } from "@hono/clerk-auth";
import { eq, and } from "drizzle-orm";
import { db } from "../db/index";
import { users, savings } from "../../db/schema";
import { requireAuth } from "../middleware/auth";

const LNBITS_URL = process.env.LNBITS_URL ?? "https://legend.lnbits.com";
const LNBITS_ADMIN_KEY = process.env.LNBITS_ADMIN_KEY ?? "";

const app = new Hono();

app.use("*", requireAuth);

/** Transfère des sats entre deux wallets LNbits (via invoice interne). */
async function internalTransfer(
  fromKey: string,
  toKey: string,
  amountSats: number,
  memo: string,
): Promise<void> {
  // 1. Créer une invoice sur le wallet destinataire
  const invoiceRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Api-Key": toKey },
    body: JSON.stringify({ out: false, amount: amountSats, memo }),
  });
  if (!invoiceRes.ok)
    throw new Error("Impossible de créer invoice de transfert");
  const { payment_request } = (await invoiceRes.json()) as {
    payment_request: string;
  };

  // 2. Payer l'invoice depuis le wallet source
  const payRes = await fetch(`${LNBITS_URL}/api/v1/payments`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Api-Key": fromKey },
    body: JSON.stringify({ out: true, bolt11: payment_request }),
  });
  if (!payRes.ok) throw new Error("Paiement du transfert échoué");
}

/**
 * GET /api/savings
 * Liste tous les objectifs de l'user.
 */
app.get("/", async (c) => {
  const auth = getAuth(c);
  const goals = await db
    .select()
    .from(savings)
    .where(eq(savings.userId, auth!.userId!));

  return c.json(goals);
});

/**
 * POST /api/savings
 * Crée un objectif d'épargne et un wallet LNbits secondaire.
 * Body: { name, emoji, targetAmountSats, lockedUntil }
 */
app.post("/", async (c) => {
  const auth = getAuth(c);
  const userId = auth!.userId!;

  const { name, emoji, targetAmountSats, lockedUntil } = await c.req.json<{
    name: string;
    emoji: string;
    targetAmountSats: number;
    lockedUntil: string; // ISO date string
  }>();

  if (!name || !targetAmountSats || !lockedUntil) {
    return c.json(
      { error: "name, targetAmountSats et lockedUntil sont requis" },
      400,
    );
  }

  // Créer un wallet LNbits secondaire pour cet objectif
  let lnbitsWalletId = "";
  let lnbitsVaultKey = "";

  try {
    const res = await fetch(`${LNBITS_URL}/usermanager/api/v1/wallets`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Api-Key": LNBITS_ADMIN_KEY,
      },
      body: JSON.stringify({
        user_id: userId,
        wallet_name: `${name} (épargne)`,
      }),
    });

    if (res.ok) {
      const wallet = (await res.json()) as { id: string; inkey: string };
      lnbitsWalletId = wallet.id;
      lnbitsVaultKey = wallet.inkey;
    }
  } catch {
    // Wallet secondaire créé plus tard si LNbits indisponible
  }

  const [goal] = await db
    .insert(savings)
    .values({
      userId,
      name,
      emoji: emoji ?? "🎯",
      targetAmountSats,
      lockedUntil: new Date(lockedUntil),
      lnbitsWalletId,
      lnbitsVaultKey,
    })
    .returning();

  return c.json(goal, 201);
});

/**
 * POST /api/savings/:id/deposit
 * Dépose des sats vers un objectif.
 * Body: { amountSats }
 * Transfert : wallet principal → wallet épargne.
 */
app.post("/:id/deposit", async (c) => {
  const auth = getAuth(c);
  const userId = auth!.userId!;
  const goalId = c.req.param("id");

  const { amountSats } = await c.req.json<{ amountSats: number }>();
  if (!amountSats || amountSats <= 0) {
    return c.json({ error: "amountSats doit être > 0" }, 400);
  }

  const [goal] = await db
    .select()
    .from(savings)
    .where(and(eq(savings.id, goalId), eq(savings.userId, userId)))
    .limit(1);

  if (!goal) return c.json({ error: "Objectif introuvable" }, 404);
  if (!goal.lnbitsVaultKey)
    return c.json({ error: "Wallet épargne non configuré" }, 422);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: "Wallet principal non configuré" }, 422);
  }

  try {
    await internalTransfer(
      user.lnbitsVaultKey,
      goal.lnbitsVaultKey,
      amountSats,
      `Dépôt vers ${goal.name}`,
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Transfert échoué";
    return c.json({ error: msg }, 502);
  }

  const [updated] = await db
    .update(savings)
    .set({ currentAmountSats: (goal.currentAmountSats ?? 0) + amountSats })
    .where(eq(savings.id, goalId))
    .returning();

  return c.json(updated);
});

/**
 * POST /api/savings/:id/unlock
 * Retire les fonds d'un objectif vers le wallet principal.
 * Vérifie que locked_until <= NOW(). Sinon : 403.
 */
app.post("/:id/unlock", async (c) => {
  const auth = getAuth(c);
  const userId = auth!.userId!;
  const goalId = c.req.param("id");

  const [goal] = await db
    .select()
    .from(savings)
    .where(and(eq(savings.id, goalId), eq(savings.userId, userId)))
    .limit(1);

  if (!goal) return c.json({ error: "Objectif introuvable" }, 404);

  // Vérifier la date de déverrouillage
  if (goal.lockedUntil > new Date()) {
    return c.json(
      {
        error: "Objectif toujours verrouillé",
        unlocksAt: goal.lockedUntil.toISOString(),
      },
      403,
    );
  }

  if (!goal.lnbitsVaultKey)
    return c.json({ error: "Wallet épargne non configuré" }, 422);

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user?.lnbitsVaultKey) {
    return c.json({ error: "Wallet principal non configuré" }, 422);
  }

  if ((goal.currentAmountSats ?? 0) > 0) {
    try {
      await internalTransfer(
        goal.lnbitsVaultKey,
        user.lnbitsVaultKey,
        goal.currentAmountSats ?? 0,
        `Retrait depuis ${goal.name}`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Transfert échoué";
      return c.json({ error: msg }, 502);
    }
  }

  const [updated] = await db
    .update(savings)
    .set({ status: "UNLOCKED", currentAmountSats: 0 })
    .where(eq(savings.id, goalId))
    .returning();

  return c.json(updated);
});

export default app;
