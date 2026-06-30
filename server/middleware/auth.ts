import { clerkMiddleware, getAuth } from '@hono/clerk-auth';
import { createMiddleware } from 'hono/factory';
import { HTTPException } from 'hono/http-exception';

// Exporter le middleware Clerk (à monter globalement dans index.ts)
export { clerkMiddleware };

// Middleware qui vérifie que l'user est authentifié
export const requireAuth = createMiddleware(async (c, next) => {
  const auth = getAuth(c);
  if (!auth?.userId) {
    throw new HTTPException(401, { message: 'Non authentifié' });
  }
  await next();
});
