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

// ID de la catégorie existante où créer les tickets
const TICKET_CATEGORY_ID = '1499878019416723746';

module.exports = {
    name: 'setupticket',
    async execute(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        const guild = message.guild;

        // Vérifier que la catégorie existe
        const ticketCategory = guild.channels.cache.get(TICKET_CATEGORY_ID);
        if (!ticketCategory) {
            return message.reply({
                embeds: [createEmbed('ERROR', `Catégorie introuvable (ID: ${TICKET_CATEGORY_ID}). Vérifie que le bot a bien accès à cette catégorie.`)],
            });
        }

        const setupMsg = await message.reply({
            embeds: [createEmbed('TICKET SETUP', 'CRÉATION DU PANEL DE TICKETS... VEUILLEZ PATIENTER.')],
        });

        try {
            // Créer le salon panel dans la catégorie existante
            const panelChannel = await guild.channels.create({
                name: '│🎟・ouvrir-un-ticket',
                type: ChannelType.GuildText,
                parent: TICKET_CATEGORY_ID,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory],
                        deny: [PermissionFlagsBits.SendMessages],
                    },
                ],
            });

            const panelEmbed = createEmbed(
                '🎟 SUPPORT — PERSN.ME',
                [
                    '**Besoin d\'aide ? Tu rencontres un problème sur persn.me ?**',
                    '',
                    '> Clique sur le bouton ci-dessous pour ouvrir un ticket privé.',
                    '> Un membre du staff prendra en charge ta demande dès que possible.',
                    '',
                    '**Types de demandes acceptées :**',
                    '• 🐛 Bug ou problème technique sur ton profil',
                    '• 🎨 Question sur la personnalisation de widgets',
                    '• 🔗 Problème avec ton URL persn.me',
                    '• 🔒 Signalement ou demande de modération',
                    '• 💡 Suggestion ou autre demande',
                ].join('\n')
            ).setFooter({ text: 'persn.me — Craft your profile' });

            const openButton = new ButtonBuilder()
                .setCustomId('ticket_open')
                .setLabel('OUVRIR UN TICKET')
                .setEmoji('🎟')
                .setStyle(ButtonStyle.Primary);

            await panelChannel.send({
                embeds: [panelEmbed],
                components: [new ActionRowBuilder().addComponents(openButton)],
            });

            await setupMsg.edit({
                embeds: [createEmbed('SUCCESS', `PANEL DE TICKETS CRÉÉ : <#${panelChannel.id}>\n\nLes tickets seront créés dans la catégorie **${ticketCategory.name}**.`)],
            });
        } catch (error) {
            console.error(error);
            await setupMsg.edit({ embeds: [createEmbed('ERROR', 'ÉCHEC DE LA CRÉATION DU PANEL DE TICKETS.')] });
        }
    },
};
