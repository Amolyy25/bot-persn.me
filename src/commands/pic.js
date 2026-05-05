const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'pic',
    async execute(message, args) {
        let user;

        if (message.reference) {
            const repliedMessage = await message.channel.messages.fetch(message.reference.messageId);
            user = repliedMessage.author;
        } else if (args.length > 0) {
            const userId = args[0].replace(/[<@!>]/g, '');
            try {
                user = await message.client.users.fetch(userId);
            } catch (e) {
                return message.reply({ embeds: [createEmbed('ERROR', 'USER NOT FOUND.')] });
            }
        } else {
            user = message.author;
        }

        const avatarUrl = user.displayAvatarURL({ dynamic: true, size: 4096 });
        const embed = createEmbed(`AVATAR DE ${user.username}`)
            .setImage(avatarUrl);

        await message.reply({ embeds: [embed] });
    },
};
