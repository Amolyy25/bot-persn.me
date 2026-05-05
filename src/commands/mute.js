const { ActionRowBuilder, StringSelectMenuBuilder, ComponentType, PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'mute',
    async execute(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ModerateMembers)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        let targetUser;
        if (message.reference) {
            const repliedMessage = await message.channel.messages.fetch(message.reference.messageId);
            targetUser = repliedMessage.author;
        } else if (args.length > 0) {
            const userId = args[0].replace(/[<@!>]/g, '');
            try {
                targetUser = await message.client.users.fetch(userId);
            } catch (e) {
                return message.reply({ embeds: [createEmbed('ERROR', 'USER NOT FOUND.')] });
            }
        } else {
            return message.reply({ embeds: [createEmbed('ERROR', 'PLEASE SPECIFY A USER OR REPLY TO A MESSAGE.')] });
        }

        const categoryMenu = new StringSelectMenuBuilder()
            .setCustomId('mute_category')
            .setPlaceholder('SELECT MUTE CATEGORY')
            .addOptions([
                { label: 'SPAM', value: 'SPAM' },
                { label: 'TOXICITY', value: 'TOXICITY' },
                { label: 'OTHER', value: 'OTHER' },
            ]);

        const durationMenu = new StringSelectMenuBuilder()
            .setCustomId('mute_duration')
            .setPlaceholder('SELECT MUTE DURATION')
            .addOptions([
                { label: '10 MINUTES', value: '600000' },
                { label: '1 HOUR', value: '3600000' },
                { label: '24 HOURS', value: '86400000' },
                { label: '7 DAYS', value: '604800000' },
            ]);

        const row1 = new ActionRowBuilder().addComponents(categoryMenu);
        const initialReply = await message.reply({
            embeds: [createEmbed('MUTE SYSTEM', `CONFIGURING MUTE FOR ${targetUser.username.toUpperCase()}. FIRST, SELECT A CATEGORY.`)],
            components: [row1],
        });

        const collector = initialReply.createMessageComponentCollector({
            componentType: ComponentType.StringSelect,
            time: 60000,
        });

        let selectedCategory = '';

        collector.on('collect', async (interaction) => {
            if (interaction.user.id !== message.author.id) {
                return interaction.reply({ content: 'NOT YOUR MENU.', ephemeral: true });
            }

            if (interaction.customId === 'mute_category') {
                selectedCategory = interaction.values[0];
                const row2 = new ActionRowBuilder().addComponents(durationMenu);
                await interaction.update({
                    embeds: [createEmbed('MUTE SYSTEM', `CATEGORY: ${selectedCategory}. NOW SELECT A DURATION.`)],
                    components: [row2],
                });
            } else if (interaction.customId === 'mute_duration') {
                const durationMs = parseInt(interaction.values[0]);
                const durationLabel = interaction.component.options.find(o => o.value === interaction.values[0]).label;

                await interaction.update({
                    embeds: [createEmbed('MUTE SYSTEM', `MUTING ${targetUser.username.toUpperCase()} FOR ${selectedCategory} (${durationLabel}).`)],
                    components: [],
                });

                // Send DM
                try {
                    const dmEmbed = createEmbed('SANCTION NOTICE', `YOU HAVE BEEN MUTED IN ${message.guild.name.toUpperCase()}.\nREASON: ${selectedCategory}.\nDURATION: ${durationLabel}.`);
                    await targetUser.send({ embeds: [dmEmbed] });
                } catch (e) {
                    console.log('Could not send DM to user.');
                }

                // Execute Mute (Timeout)
                try {
                    const member = await message.guild.members.fetch(targetUser.id);
                    await member.timeout(durationMs, `${selectedCategory} - Muted by PERSN Bot`);
                    message.channel.send({ embeds: [createEmbed('SUCCESS', `${targetUser.username.toUpperCase()} HAS BEEN MUTED.`)] });
                } catch (e) {
                    message.channel.send({ embeds: [createEmbed('ERROR', `FAILED TO MUTE ${targetUser.username.toUpperCase()}.`) ] });
                }
                collector.stop();
            }
        });
    },
};
