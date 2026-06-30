/**
 * Drizzle ORM client — SERVER SIDE ONLY.
 * Ne jamais importer ce fichier dans l'app Expo (app/, store/, hooks/, lib/).
 * Il utilise DATABASE_URL qui n'a pas de préfixe EXPO_PUBLIC_.
 */
import { neon } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';
import * as schema from './schema';

const sql = neon(process.env.DATABASE_URL!);

export const db = drizzle(sql, { schema });

export * from './schema';
