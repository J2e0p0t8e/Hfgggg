/**
 * Point d'entrée Vercel Serverless Function.
 *
 * Vercel Node.js runtime appelle `(req, res)`.
 * Hono expose un handler `fetch(Request) → Response` (Web Standard API).
 * Ce fichier fait le pont entre les deux.
 */
import type { IncomingMessage, ServerResponse } from 'node:http';
import app from '../index';

export const config = { api: { bodyParser: false } };

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse,
) {
  // ── Construire une Web API Request depuis la requête Node.js ───────────────
  const chunks: Buffer[] = [];
  await new Promise<void>((resolve, reject) => {
    req.on('data', (chunk: Buffer) => chunks.push(chunk));
    req.on('end', resolve);
    req.on('error', reject);
  });

  const body = chunks.length > 0 ? Buffer.concat(chunks) : undefined;

  const protocol = (req.socket as any)?.encrypted ? 'https' : 'http';
  const host = req.headers['x-forwarded-host'] ?? req.headers['host'] ?? 'localhost';
  const url = `${protocol}://${host}${req.url ?? '/'}`;

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => headers.append(key, v));
    } else {
      headers.set(key, value);
    }
  }

  const webRequest = new Request(url, {
    method: req.method ?? 'GET',
    headers,
    body: body?.length ? body : undefined,
  });

  // ── Appeler Hono ────────────────────────────────────────────────────────────
  const webResponse = await app.fetch(webRequest);

  // ── Retranscrire la Response Web API vers Node.js ServerResponse ────────────
  res.statusCode = webResponse.status;
  webResponse.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });

  const buffer = Buffer.from(await webResponse.arrayBuffer());
  res.end(buffer);
}
