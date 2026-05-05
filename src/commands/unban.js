const { PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'unban',
    async execute(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.BanMembers)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        if (args.length === 0) {
            return message.reply({ embeds: [createEmbed('ERROR', 'PLEASE PROVIDE THE USER ID TO UNBAN.')] });
        }

        const userId = args[0].replace(/[<@!>]/g, '');

        try {
            await message.guild.members.unban(userId);
            message.reply({ embeds: [createEmbed('SUCCESS', `USER ${userId} HAS BEEN UNBANNED.`)] });
        } catch (e) {
            message.reply({ embeds: [createEmbed('ERROR', 'FAILED TO UNBAN USER. MAKE SURE THE ID IS CORRECT AND THE USER IS BANNED.')] });
        }
    },
};
