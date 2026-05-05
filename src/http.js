import express from 'express';
import { presenceStore, isReady } from './discord.js';

const DISCORD_ID_RE = /^\d{15,22}$/;

function auth(req, res, next) {
  if (req.headers['x-bot-secret'] !== process.env.BOT_SECRET) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/health', (_req, res) => {
    res.json({ ok: true, ready: isReady(), members: presenceStore.size });
  });

  app.get('/presence/:discordId', auth, (req, res) => {
    const { discordId } = req.params;
    if (!DISCORD_ID_RE.test(discordId)) {
      return res.status(400).json({ error: 'Invalid discordId' });
    }
    const entry = presenceStore.get(discordId);
    if (!entry) {
      return res.status(404).json({ error: 'Not found' });
    }
    res.json(entry);
  });

  return app;
}
