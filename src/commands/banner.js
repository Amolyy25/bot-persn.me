const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'banner',
    async execute(message, args) {
        let user;

        if (message.reference) {
            const repliedMessage = await message.channel.messages.fetch(message.reference.messageId);
            user = await message.client.users.fetch(repliedMessage.author.id, { force: true });
        } else if (args.length > 0) {
            const userId = args[0].replace(/[<@!>]/g, '');
            try {
                user = await message.client.users.fetch(userId, { force: true });
            } catch (e) {
                return message.reply({ embeds: [createEmbed('ERROR', 'USER NOT FOUND.')] });
            }
        } else {
            user = await message.client.users.fetch(message.author.id, { force: true });
        }

        const bannerUrl = user.bannerURL({ dynamic: true, size: 4096 });
        if (!bannerUrl) {
            return message.reply({ embeds: [createEmbed('INFO', `${user.username.toUpperCase()} HAS NO BANNER.`)] });
        }

        const embed = createEmbed(`BANNER DE ${user.username}`)
            .setImage(bannerUrl);

        await message.reply({ embeds: [embed] });
    },
};
