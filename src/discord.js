import { Client, GatewayIntentBits, ActivityType, Events, PermissionFlagsBits } from 'discord.js';

export const presenceStore = new Map();

let _ready = false;
export const isReady = () => _ready;

function extractSpotify(activities) {
  const sp = activities.find(
    (a) => a.type === ActivityType.Listening && a.name === 'Spotify'
  );
  if (!sp) return null;
  const raw = sp.assets?.largeImage ?? '';
  return {
    track_id: sp.syncId ?? '',
    song: sp.details ?? '',
    artist: sp.state ?? '',
    album_art_url: `https://i.scdn.co/image/${raw.replace('spotify:', '')}`,
    timestamps: {
      start: sp.timestamps?.start?.getTime() ?? 0,
      end: sp.timestamps?.end?.getTime() ?? 0,
    },
  };
}

function buildActivities(activities) {
  return activities.map((a) => {
    const entry = { type: a.type };
    if (a.name != null) entry.name = a.name;
    if (a.details != null) entry.details = a.details;
    if (a.state != null) entry.state = a.state;
    if (a.applicationId != null) entry.application_id = a.applicationId;
    if (a.timestamps) {
      entry.timestamps = {};
      if (a.timestamps.start != null) entry.timestamps.start = a.timestamps.start.getTime();
      if (a.timestamps.end != null) entry.timestamps.end = a.timestamps.end.getTime();
    }
    if (a.assets) {
      entry.assets = {};
      if (a.assets.largeImage != null) entry.assets.large_image = a.assets.largeImage;
      if (a.assets.smallImage != null) entry.assets.small_image = a.assets.smallImage;
    }
    return entry;
  });
}

function buildEntry(presence, member) {
  const user = member?.user ?? presence?.user;
  return {
    status: presence?.status ?? 'offline',
    activities: buildActivities(presence?.activities ?? []),
    spotify: presence ? extractSpotify(presence.activities) : null,
    avatar: member
      ? member.displayAvatarURL({ size: 128, extension: 'png' })
      : (user?.displayAvatarURL({ size: 128 }) ?? ''),
    username: user?.username ?? '',
    display_name: member?.displayName ?? user?.globalName ?? user?.username ?? '',
  };
}

function seedFromMember(member) {
  presenceStore.set(member.user.id, buildEntry(member.presence, member));
}

export function createClient() {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildPresences,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  const GUILD_ID = process.env.DISCORD_SERVER_ID;

  client.once(Events.ClientReady, async () => {
    console.log(`[discord] Logged in as ${client.user.tag}`);
    try {
      const guild = await client.guilds.fetch(GUILD_ID);
      const members = await guild.members.fetch({ withPresences: true });
      for (const [, member] of members) seedFromMember(member);
      _ready = true;
      console.log(`[discord] Seeded ${presenceStore.size} members`);
    } catch (err) {
      console.error('[discord] Seed failed:', err.message);
    }
  });

  client.on(Events.PresenceUpdate, (_oldP, newP) => {
    if (!newP || newP.guild?.id !== GUILD_ID) return;
    const member = newP.member;
    const existing = presenceStore.get(newP.userId);
    const entry = buildEntry(newP, member);
    if (!member && existing) {
      entry.avatar = existing.avatar;
      entry.username = existing.username;
      entry.display_name = existing.display_name;
    }
    presenceStore.set(newP.userId, entry);
  });

  client.on(Events.GuildMemberUpdate, (_oldM, newM) => {
    if (newM.guild.id !== GUILD_ID) return;
    const existing = presenceStore.get(newM.user.id);
    if (!existing) return;
    presenceStore.set(newM.user.id, {
      ...existing,
      avatar: newM.displayAvatarURL({ size: 128, extension: 'png' }),
      username: newM.user.username,
      display_name: newM.displayName,
    });
  });

  client.on(Events.GuildMemberRemove, (member) => {
    if (member.guild.id !== GUILD_ID) return;
    presenceStore.delete(member.user.id);
  });

  client.on(Events.MessageCreate, (message) => {
    if (message.author.bot || !message.guild) return;
    if (message.content.trim().toLowerCase() !== '-urlsite') return;
    if (!message.member?.permissions.has(PermissionFlagsBits.Administrator)) return;

    const url =
      process.env.BOT_PUBLIC_URL ||
      (process.env.RAILWAY_PUBLIC_DOMAIN
        ? `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`
        : null);

    if (!url) {
      message.reply(
        '`BOT_PUBLIC_URL` not set. Add it to your env vars once deployed, e.g.:\n```\nBOT_PUBLIC_URL=https://your-domain.railway.app\n```'
      ).catch(() => {});
      return;
    }

    message.reply(
      `Add this to your persn.me backend \`.env\`:\n\`\`\`env\nDISCORD_BOT_URL=${url}\n\`\`\``
    ).catch(() => {});
  });

  client.on(Events.ShardDisconnect, (event, shardId) => {
    console.warn(`[discord] Shard ${shardId} disconnected: code=${event.code}`);
    if (event.code === 4004) {
      console.error('[discord] Authentication failure. Exiting.');
      process.exit(1);
    }
  });

  client.on(Events.Error, (err) => {
    console.error('[discord] Client error:', err.message);
  });

  return client;
}
