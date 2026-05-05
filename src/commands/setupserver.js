const { ChannelType, PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'setupserver',
    async execute(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        const guild = message.guild;

        const setupMsg = await message.reply({ embeds: [createEmbed('SETUP', 'STARTING SERVER SETUP... THIS MAY TAKE A MOMENT.')] });

        try {
            // 1. INFORMATION
            const infoCategory = await guild.channels.create({
                name: 'INFORMATION',
                type: ChannelType.GuildCategory,
            });

            await guild.channels.create({ name: '│📜・règles', type: ChannelType.GuildText, parent: infoCategory });
            await guild.channels.create({ name: '│📢・annonce', type: ChannelType.GuildText, parent: infoCategory });
            await guild.channels.create({ name: '│🚀・devlog', type: ChannelType.GuildText, parent: infoCategory });
            await guild.channels.create({ name: '│👋・bienvenue', type: ChannelType.GuildText, parent: infoCategory });
            await guild.channels.create({ name: '│🔗・liens-utiles', type: ChannelType.GuildText, parent: infoCategory });

            // 2. COMMUNAUTÉ
            const communityCategory = await guild.channels.create({
                name: 'COMMUNAUTÉ',
                type: ChannelType.GuildCategory,
            });

            await guild.channels.create({ name: '│💬・chat', type: ChannelType.GuildText, parent: communityCategory });
            await guild.channels.create({ name: '│🖼・média', type: ChannelType.GuildText, parent: communityCategory });
            await guild.channels.create({ name: '│❓・aide', type: ChannelType.GuildText, parent: communityCategory });
            await guild.channels.create({ name: '│🤖・cmd-bot', type: ChannelType.GuildText, parent: communityCategory });
            await guild.channels.create({ name: '│💡・suggestions', type: ChannelType.GuildText, parent: communityCategory });
            await guild.channels.create({ name: '│🎟・support', type: ChannelType.GuildText, parent: communityCategory });

            // 3. STAFF
            const staffCategory = await guild.channels.create({
                name: 'ADMINISTRATION',
                type: ChannelType.GuildCategory,
                permissionOverwrites: [
                    {
                        id: guild.id,
                        deny: [PermissionFlagsBits.ViewChannel],
                    },
                ],
            });

            await guild.channels.create({ name: '│🚨・logs-mod', type: ChannelType.GuildText, parent: staffCategory });
            await guild.channels.create({ name: '│🛡・staff-chat', type: ChannelType.GuildText, parent: staffCategory });

            // 4. VOCAL
            const voiceCategory = await guild.channels.create({
                name: 'VOCAL',
                type: ChannelType.GuildCategory,
            });

            await guild.channels.create({ name: '│🔊・Général', type: ChannelType.GuildVoice, parent: voiceCategory });
            await guild.channels.create({ name: '│🎮・Gaming', type: ChannelType.GuildVoice, parent: voiceCategory });
            await guild.channels.create({ name: '│🎧・Musique', type: ChannelType.GuildVoice, parent: voiceCategory });

            await setupMsg.edit({ embeds: [createEmbed('SUCCESS', 'SERVER SETUP COMPLETED SUCCESSFULLY.')] });
        } catch (error) {
            console.error(error);
            await setupMsg.edit({ embeds: [createEmbed('ERROR', 'FAILED TO COMPLETE SERVER SETUP.')] });
        }
    },
};
