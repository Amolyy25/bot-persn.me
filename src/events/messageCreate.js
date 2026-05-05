const { PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

// ─── Config ───────────────────────────────────────────────────────────────────
const MUTE_DURATION_MS = 24 * 60 * 60 * 1000; // 1 day

// Anti-spam: max N messages in TIME_WINDOW_MS
const SPAM_THRESHOLD = 6;       // messages
const SPAM_WINDOW_MS = 5000;    // 5 seconds

// Regex: detect any Discord invite link
const INVITE_REGEX = /(?:https?:\/\/)?(?:www\.)?(?:discord(?:app)?\.(?:com\/invite|gg)|discord\.gg)\/[\w-]{2,}/i;

// ─── In-memory tracking ───────────────────────────────────────────────────────
// Map<userId, { timestamps: number[], warned: boolean }>
const spamTracker = new Map();

// Set<userId> — users currently being muted (avoid double-mute)
const mutingNow = new Set();

// ─── Helper: apply timeout + notify ──────────────────────────────────────────
async function applyMute(member, channel, reason) {
    if (mutingNow.has(member.id)) return;
    mutingNow.add(member.id);

    try {
        // Bot cannot mute admins or members with higher roles
        if (
            member.permissions.has(PermissionFlagsBits.Administrator) ||
            member.permissions.has(PermissionFlagsBits.ManageMessages)
        ) {
            mutingNow.delete(member.id);
            return;
        }

        await member.timeout(MUTE_DURATION_MS, reason);

        // Notify in channel
        await channel.send({
            embeds: [
                createEmbed(
                    '🔇 SANCTION AUTOMATIQUE',
                    `<@${member.id}> a été **mute pendant 24 heures**.\n> **Raison :** ${reason}`
                ),
            ],
        });

        // DM the member
        try {
            await member.send({
                embeds: [
                    createEmbed(
                        'SANCTION NOTICE',
                        `Tu as été **mute pendant 24 heures** sur **${member.guild.name}**.\n> **Raison :** ${reason}`
                    ),
                ],
            });
        } catch (_) { /* DMs closed */ }
    } catch (e) {
        console.error('[AutoMod] Failed to timeout member:', e.message);
    } finally {
        mutingNow.delete(member.id);
        spamTracker.delete(member.id);
    }
}

// ─── Event ───────────────────────────────────────────────────────────────────
module.exports = {
    name: 'messageCreate',
    once: false,
    async execute(message) {
        // Ignore bots, DMs, and staff with ManageMessages permission
        if (message.author.bot || !message.guild) return;
        if (!message.member) return;
        if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return;

        const { author, member, channel, content } = message;

        // ── Anti-Invite ───────────────────────────────────────────────────────
        if (INVITE_REGEX.test(content)) {
            try {
                await message.delete();
            } catch (_) { /* Already deleted */ }

            return applyMute(
                member,
                channel,
                'Envoi de lien d\'invitation Discord non autorisé.'
            );
        }

        // ── Anti-Spam ─────────────────────────────────────────────────────────
        const now = Date.now();
        const userData = spamTracker.get(author.id) || { timestamps: [], warned: false };

        // Keep only timestamps within the window
        userData.timestamps = userData.timestamps.filter(t => now - t < SPAM_WINDOW_MS);
        userData.timestamps.push(now);
        spamTracker.set(author.id, userData);

        if (userData.timestamps.length >= SPAM_THRESHOLD) {
            // Delete the spammy messages (best-effort: last few messages in channel)
            try {
                const msgs = await channel.messages.fetch({ limit: 10 });
                const spamMsgs = msgs.filter(m => m.author.id === author.id);
                for (const m of spamMsgs.values()) {
                    await m.delete().catch(() => {});
                }
            } catch (_) { /* Bulk delete unavailable */ }

            return applyMute(
                member,
                channel,
                `Spam détecté (${userData.timestamps.length} messages en ${SPAM_WINDOW_MS / 1000}s).`
            );
        }

        // Clean up tracker for users who are idle
        if (userData.timestamps.length === 0) {
            spamTracker.delete(author.id);
        }
    },
};
