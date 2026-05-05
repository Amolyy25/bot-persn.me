const { EmbedBuilder } = require('discord.js');

const createEmbed = (title, description) => {
    const embed = new EmbedBuilder()
        .setColor('#FFFFFF')
        .setTitle(title ? title.toUpperCase() : null)
        .setTimestamp();

    if (description) {
        embed.setDescription(description);
    }

    return embed;
};

module.exports = { createEmbed };
