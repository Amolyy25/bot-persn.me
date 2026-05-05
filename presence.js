import { ActivityType } from 'discord.js';

/**
 * Normalizes Discord presence data into a format expected by the persn.me backend.
 * 
 * @param {import('discord.js').Presence} presence - The raw Discord presence object.
 * @returns {Object} The normalized presence data.
 */
export function normalizePresence(presence) {
  const user = presence.user;
  const member = presence.member;

  // Detect Spotify activity
  const spotify = presence.activities.find(a => a.type === ActivityType.Listening && a.name === 'Spotify');
  const spotifyData = spotify ? {
    song: spotify.details,
    artist: spotify.state,
    album: spotify.assets?.largeText,
    albumArt: spotify.assets?.largeImageURL(),
    trackUrl: `https://open.spotify.com/track/${spotify.syncId}`
  } : null;

  // Other activities (game, custom status, etc.)
  const activities = presence.activities
    .filter(a => a.name !== 'Spotify')
    .map(a => ({
      name: a.name,
      type: a.type,        // 0=Playing, 1=Streaming, 2=Listening, 4=Custom
      details: a.details,
      state: a.state,
      largeImage: a.assets?.largeImageURL() ?? null,
      smallImage: a.assets?.smallImageURL() ?? null,
    }));

  return {
    discordId: user.id,
    username: user.username,
    display_name: member?.displayName ?? user.globalName ?? user.username,
    avatar: member?.displayAvatarURL({ size: 256 }) ?? user.displayAvatarURL({ size: 256 }),
    status: presence.status,           // 'online' | 'idle' | 'dnd' | 'offline'
    activities,
    spotify: spotifyData,
    active_on_discord_desktop: presence.clientStatus?.desktop != null,
    active_on_discord_mobile: presence.clientStatus?.mobile != null,
  };
}

let shouldStopPushing = false;

/**
 * Pushes normalized presence data to the persn.me backend API.
 * 
 * @param {import('discord.js').Presence} presence - The Discord presence object to push.
 * @returns {Promise<void>}
 */
export async function pushPresence(presence) {
  if (shouldStopPushing) return;

  const payload = normalizePresence(presence);
  try {
    const response = await fetch(`${process.env.BACKEND_URL}/api/internal/presence`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-bot-secret': process.env.BOT_SECRET
      },
      body: JSON.stringify(payload)
    });

    if (response.status === 401) {
      console.error('[presence] CRITICAL: 401 Unauthorized from backend. Wrong BOT_SECRET? Stopping all pushes to avoid spam.');
      shouldStopPushing = true;
      return;
    }

    if (!response.ok) {
      console.error(`[presence] Backend returned ${response.status} for ${payload.discordId}`);
    }
  } catch (err) {
    console.error(`[presence] Failed to push for ${payload.discordId}:`, err.message);
  }
}
