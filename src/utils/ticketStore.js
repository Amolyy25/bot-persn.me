/**
 * ticketStore.js
 * Shared in-memory store for the ticket system.
 * Persists only for the lifetime of the bot process.
 */

// Map<ticketChannelId, { ownerId, claimedBy, guildId }>
const tickets = new Map();

// Map<guildId, categoryId> — stores the ticket category per guild
const ticketCategories = new Map();

module.exports = { tickets, ticketCategories };
