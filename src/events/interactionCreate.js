const {
    ChannelType,
    PermissionFlagsBits,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
} = require('discord.js');
const { createEmbed } = require('../utils/embed');
const { tickets } = require('../utils/ticketStore');

// ID de la catégorie existante — tous les tickets sont créés ici
const TICKET_CATEGORY_ID = '1499878019416723746';

// Anti-race-condition : utilisateurs dont le ticket est en cours de création
const pendingUsers = new Set();

// ─── Helpers ─────────────────────────────────────────────────────────────────

async function safeReply(interaction, options) {
    try {
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ ...options, flags: MessageFlags.Ephemeral });
        } else {
            await interaction.reply({ ...options, flags: MessageFlags.Ephemeral });
        }
    } catch (e) {
        if (e.code !== 10062) console.error('[Ticket] safeReply error:', e.message);
    }
}

async function safeUpdate(interaction, options) {
    try {
        await interaction.update(options);
    } catch (e) {
        if (e.code !== 10062) console.error('[Ticket] safeUpdate error:', e.message);
    }
}

// ─── Event ───────────────────────────────────────────────────────────────────
module.exports = {
    name: 'interactionCreate',
    once: false,
    async execute(interaction) {
        if (!interaction.isButton()) return;

        const { customId, user, guild, member } = interaction;

        // ─────────────────────────────────────────────────────────────────────
        // OPEN TICKET
        // ─────────────────────────────────────────────────────────────────────
        if (customId === 'ticket_open') {
            // Anti-race-condition : bloquer si une création est déjà en cours pour cet user
            if (pendingUsers.has(user.id)) {
                return safeReply(interaction, {
                    embeds: [createEmbed('PATIENCE', 'Ton ticket est en cours de création...')],
                });
            }

            const ticketCategory = guild.channels.cache.get(TICKET_CATEGORY_ID);
            if (!ticketCategory) {
                return safeReply(interaction, {
                    embeds: [createEmbed('ERREUR', `Catégorie de tickets introuvable (ID: ${TICKET_CATEGORY_ID}).`)],
                });
            }

            const safeUsername = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || user.id;
            const channelName = `ticket-${safeUsername}`;

            // Vérifier si l'utilisateur a déjà un ticket ouvert dans la catégorie
            const existing = guild.channels.cache.find(
                ch => ch.name === channelName && ch.parentId === TICKET_CATEGORY_ID
            );
            if (existing) {
                return safeReply(interaction, {
                    embeds: [createEmbed('TICKET EXISTANT', `Tu as déjà un ticket ouvert : <#${existing.id}>`)],
                });
            }

            // Marquer l'utilisateur comme "en cours de création" AVANT la création async
            pendingUsers.add(user.id);

            let ticketChannel;
            try {
                ticketChannel = await guild.channels.create({
                    name: channelName,
                    type: ChannelType.GuildText,
                    parent: TICKET_CATEGORY_ID,
                    permissionOverwrites: [
                        {
                            id: guild.id,
                            deny: [PermissionFlagsBits.ViewChannel],
                        },
                        {
                            id: user.id,
                            allow: [
                                PermissionFlagsBits.ViewChannel,
                                PermissionFlagsBits.SendMessages,
                                PermissionFlagsBits.ReadMessageHistory,
                                PermissionFlagsBits.AttachFiles,
                            ],
                        },
                    ],
                });
            } catch (e) {
                console.error('[Ticket] Failed to create channel:', e.message);
                pendingUsers.delete(user.id);
                return safeReply(interaction, {
                    embeds: [createEmbed('ERREUR', 'Impossible de créer le salon. Vérifie les permissions du bot sur cette catégorie.')],
                });
            } finally {
                // Toujours libérer le verrou, même en cas d'erreur
                pendingUsers.delete(user.id);
            }

            // Stocker le ticket avec l'ID du owner ET le nom du channel pour retrouver après restart
            tickets.set(ticketChannel.id, { ownerId: user.id, claimedBy: null, ownerTag: user.username });

            const claimBtn = new ButtonBuilder()
                .setCustomId('ticket_claim')
                .setLabel('CLAIM')
                .setEmoji('🙋')
                .setStyle(ButtonStyle.Success);

            const closeBtn = new ButtonBuilder()
                .setCustomId('ticket_close')
                .setLabel('FERMER LE TICKET')
                .setEmoji('🔒')
                .setStyle(ButtonStyle.Danger);

            await ticketChannel.send({
                content: `<@${user.id}>`,
                embeds: [
                    createEmbed(
                        `🎟 TICKET — ${user.username.toUpperCase()}`,
                        [
                            `Bienvenue <@${user.id}> !`,
                            '',
                            'Décris ton problème ou ta demande avec **un maximum de détails**.',
                            'Un membre du staff va prendre en charge ton ticket.',
                            '',
                            '> 🙋 **Claim** — Un staff prend en charge ce ticket',
                            '> 🔒 **Fermer** — Fermer et supprimer ce ticket',
                        ].join('\n')
                    ),
                ],
                components: [new ActionRowBuilder().addComponents(claimBtn, closeBtn)],
            });

            return safeReply(interaction, {
                embeds: [createEmbed('TICKET CRÉÉ', `Ton ticket a été ouvert : <#${ticketChannel.id}>`)],
            });
        }

        // ─────────────────────────────────────────────────────────────────────
        // CLAIM TICKET
        // ─────────────────────────────────────────────────────────────────────
        if (customId === 'ticket_claim') {
            if (!member.permissions.has(PermissionFlagsBits.ManageChannels)) {
                return safeReply(interaction, {
                    embeds: [createEmbed('ACCÈS REFUSÉ', 'Seul le staff peut claim un ticket.')],
                });
            }

            const data = tickets.get(interaction.channel.id);

            if (data && data.claimedBy) {
                return safeReply(interaction, {
                    embeds: [createEmbed('DÉJÀ CLAIM', `Ce ticket est déjà pris en charge par <@${data.claimedBy}>.`)],
                });
            }

            // Mettre à jour le store (créer l'entrée si redémarrage)
            const updated = data || { ownerId: null, claimedBy: null };
            updated.claimedBy = user.id;
            tickets.set(interaction.channel.id, updated);

            // Donner l'accès explicite au staff qui claim
            try {
                await interaction.channel.permissionOverwrites.edit(user.id, {
                    ViewChannel: true,
                    SendMessages: true,
                    ReadMessageHistory: true,
                });
            } catch (e) {
                console.error('[Ticket] Failed to update permissions:', e.message);
            }

            const claimedBtn = new ButtonBuilder()
                .setCustomId('ticket_claim')
                .setLabel(`CLAIM — ${user.username.toUpperCase()}`)
                .setEmoji('🙋')
                .setStyle(ButtonStyle.Success)
                .setDisabled(true);

            const closeBtn = new ButtonBuilder()
                .setCustomId('ticket_close')
                .setLabel('FERMER LE TICKET')
                .setEmoji('🔒')
                .setStyle(ButtonStyle.Danger);

            return safeUpdate(interaction, {
                embeds: [
                    createEmbed(
                        '🙋 TICKET PRIS EN CHARGE',
                        `Ce ticket a été claim par <@${user.id}>.\n\nIl répondra à ta demande dès que possible.`
                    ),
                ],
                components: [new ActionRowBuilder().addComponents(claimedBtn, closeBtn)],
            });
        }

        // ─────────────────────────────────────────────────────────────────────
        // CLOSE TICKET
        // ─────────────────────────────────────────────────────────────────────
        if (customId === 'ticket_close') {
            const data = tickets.get(interaction.channel.id);
            const isStaff = member.permissions.has(PermissionFlagsBits.ManageChannels);

            // Après un redémarrage du bot, le store est vide : data peut être null.
            // On vérifie via le nom du salon si l'utilisateur est le propriétaire.
            const safeUsername = user.username.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 20) || user.id;
            const isOwnerByName = interaction.channel.name === `ticket-${safeUsername}`
                || interaction.channel.name === `ticket-claimed-${safeUsername}`;
            const isOwnerByStore = data && data.ownerId === user.id;
            const isOwner = isOwnerByStore || isOwnerByName;

            if (!isOwner && !isStaff) {
                return safeReply(interaction, {
                    embeds: [createEmbed('ACCÈS REFUSÉ', 'Seul l\'auteur du ticket ou le staff peut le fermer.')],
                });
            }

            // Supprimer l'entrée du store
            tickets.delete(interaction.channel.id);

            // Mettre à jour le message (désactiver les boutons, afficher fermeture)
            await safeUpdate(interaction, {
                embeds: [
                    createEmbed(
                        '🔒 TICKET FERMÉ',
                        `Ticket fermé par <@${user.id}>.\n\nCe salon sera supprimé dans **5 secondes**.`
                    ),
                ],
                components: [],
            });

            // Supprimer le salon après 5s
            setTimeout(async () => {
                try {
                    await interaction.channel.delete();
                } catch (e) {
                    console.error('[Ticket] Failed to delete channel:', e.message);
                }
            }, 5000);
        }
    },
};
