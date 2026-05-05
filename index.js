import 'dotenv/config';
import { createServer } from 'node:http';
import { createClient } from './src/discord.js';
import { createApp } from './src/http.js';

const REQUIRED = ['DISCORD_BOT_TOKEN', 'DISCORD_SERVER_ID', 'BOT_SECRET'];
const missing = REQUIRED.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`[boot] Missing required env vars: ${missing.join(', ')}`);
  process.exit(1);
}

const PORT = Number(process.env.PORT) || 8787;

const client = createClient();
const server = createServer(createApp());

server.listen(PORT, () => {
  console.log(`[http] Listening on port ${PORT}`);
});

await client.login(process.env.DISCORD_BOT_TOKEN);

function shutdown() {
  console.log('[boot] Shutting down...');
  client.destroy();
  server.close(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('unhandledRejection', (err) => {
  console.error('[boot] Unhandled rejection:', err);
});
