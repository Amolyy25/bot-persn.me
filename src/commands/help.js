const { createEmbed } = require('../utils/embed');

module.exports = {
    name: 'help',
    async execute(message, args) {
        const embed = createEmbed('COMMAND LIST', 'HERE ARE THE AVAILABLE COMMANDS FOR THE PERSN BOT.')
            .addFields(
                { name: 'MODERATION', value: '`-ban`, `-mute`, `-kick`, `-unban`, `-clear`' },
                { name: 'UTILITY', value: '`-pic`, `-banner`, `-setupserver`' },
                { name: 'INFO', value: 'ALL COMMANDS ACCEPT ID, @USER OR REPLYING TO A MESSAGE.' }
            );

        await message.reply({ embeds: [embed] });
    },
};
