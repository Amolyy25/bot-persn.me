const { PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'clear',
    async execute(message, args) {
        if (!message.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        const amount = parseInt(args[0]);
        if (isNaN(amount) || amount < 1 || amount > 100) {
            return message.reply({ embeds: [createEmbed('ERROR', 'PLEASE SPECIFY A NUMBER BETWEEN 1 AND 100.')] });
        }

        try {
            await message.channel.bulkDelete(amount + 1, true);
            const msg = await message.channel.send({ embeds: [createEmbed('SUCCESS', `${amount} MESSAGES HAVE BEEN DELETED.`)] });
            setTimeout(() => msg.delete(), 5000);
        } catch (e) {
            message.reply({ embeds: [createEmbed('ERROR', 'FAILED TO DELETE MESSAGES. THEY MIGHT BE OLDER THAN 14 DAYS.')] });
        }
    },
};
