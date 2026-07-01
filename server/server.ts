/**
 * Point d'entrée local — Node.js + @hono/node-server
 * Usage : npm run dev:local
 */
import { serve } from '@hono/node-server';
import app from './index';

const PORT = Number(process.env.PORT ?? 3000);

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log('');
  console.log('  ⚡ MaTrust API démarrée');
  console.log(`  → http://localhost:${info.port}`);
  console.log(`  → http://localhost:${info.port}/health`);
  console.log('');
});
