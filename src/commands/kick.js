const { PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'kick',
    async execute(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.KickMembers)) {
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

        const reason = args.slice(1).join(' ') || 'NO REASON PROVIDED';

        try {
            const member = await message.guild.members.fetch(targetUser.id);
            
            // Send DM
            try {
                const dmEmbed = createEmbed('SANCTION NOTICE', `YOU HAVE BEEN KICKED FROM ${message.guild.name.toUpperCase()}.\nREASON: ${reason.toUpperCase()}.`);
                await targetUser.send({ embeds: [dmEmbed] });
            } catch (e) {
                console.log('Could not send DM to user.');
            }

            await member.kick(`${reason} - Kicked by PERSN Bot`);
            message.reply({ embeds: [createEmbed('SUCCESS', `${targetUser.username.toUpperCase()} HAS BEEN KICKED.`)] });
        } catch (e) {
            message.reply({ embeds: [createEmbed('ERROR', `FAILED TO KICK ${targetUser.username.toUpperCase()}.`)] });
        }
    },
};
