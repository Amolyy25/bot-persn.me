# persn.me Discord Presence Bot

Standalone Node.js service. Connects to Discord Gateway, keeps an in-memory map of every guild member's presence, and exposes a pull HTTP API consumed by the persn.me backend.

Architecture: **pull model**. Backend hits `GET /presence/:id` — bot answers from RAM instantly. No database, no push.

---

## Environment variables

| Variable | Required | Description |
|---|---|---|
| `DISCORD_BOT_TOKEN` | Yes | Bot token from Discord Developer Portal |
| `DISCORD_SERVER_ID` | Yes | Guild ID (snowflake) to watch |
| `BOT_SECRET` | Yes | Shared secret — sent by backend as `x-bot-secret` header |
| `PORT` | No | HTTP port (default `8787`) |

Copy `.env.example` to `.env` and fill in the values.

---

## Discord Developer Portal setup

### 1. Create application & bot

1. Go to [discord.com/developers/applications](https://discord.com/developers/applications) → **New Application**.
2. **Bot** tab → **Add Bot** → copy the token into `DISCORD_BOT_TOKEN`.

### 2. Enable privileged intents

On the **Bot** tab, scroll to **Privileged Gateway Intents** and enable:

- **Server Members Intent** — required for `GuildMembers` intent (member join/leave/update)
- **Presence Intent** — required for `GuildPresences` intent (status/activity updates)

Save changes. Without these, the bot silently receives no presence data.

### 3. Invite the bot

Use the OAuth2 URL Generator (**OAuth2 → URL Generator**):

- Scope: `bot`
- Bot permissions: `View Channels`, `Read Message History`

No message sending or administrative permissions needed. The bot is read-only.

Add the guild ID to `DISCORD_SERVER_ID` after inviting.

---

## Running locally

```bash
npm install
cp .env.example .env
# fill in .env
npm run dev      # nodemon, auto-restarts
npm start        # production
```

Health check (no auth required):

```bash
curl http://localhost:8787/health
# {"ok":true,"ready":true,"members":42}
```

Presence lookup:

```bash
curl -H "x-bot-secret: YOUR_SECRET" http://localhost:8787/presence/123456789012345678
```

Returns `404` if user not in guild, `200` + Presence JSON otherwise.

---

## HTTP API

### `GET /health`

No auth required.

```json
{ "ok": true, "ready": true, "members": 42 }
```

- `ready` — false while bot is still seeding on startup
- `members` — current in-memory map size

### `GET /presence/:discordId`

Requires header `x-bot-secret: <BOT_SECRET>`.

| Status | Condition |
|---|---|
| 401 | Missing or wrong `x-bot-secret` |
| 400 | `discordId` not a valid snowflake |
| 404 | User not in guild |
| 200 | Presence JSON |

Response shape:

```ts
{
  status: 'online' | 'idle' | 'dnd' | 'offline',
  activities: Array<{
    type: number,
    name?: string,
    details?: string,
    state?: string,
    timestamps?: { start?: number, end?: number },
    application_id?: string,
    assets?: { large_image?: string, small_image?: string }
  }>,
  spotify: null | {
    track_id: string,
    song: string,
    artist: string,
    album_art_url: string,
    timestamps: { start: number, end: number }
  },
  avatar: string,       // CDN URL, size=128
  username: string,
  display_name: string  // server nickname when set, else global name
}
```

---

## Deploy on Railway alongside persn.me

1. Push this repo to GitHub.
2. Railway: **New Project → Deploy from GitHub repo** → select repo.
3. Railway auto-detects `Dockerfile` and builds it.
4. Set env vars in Railway's **Variables** tab:
   - `DISCORD_BOT_TOKEN`
   - `DISCORD_SERVER_ID`
   - `BOT_SECRET` — generate with `openssl rand -hex 32`
   - `PORT` — Railway injects this automatically; omit it.
5. In the persn.me backend service set:
   - `DISCORD_BOT_URL=https://<railway-internal-domain>`
   - `BOT_SECRET` — same value

Use Railway's private networking (`discord-bot.railway.internal`) to avoid public egress. Configure `/health` as the health check path with a 10s timeout — bot is ready within ~5s of startup.
