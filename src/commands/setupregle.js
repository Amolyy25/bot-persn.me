const { PermissionFlagsBits } = require('discord.js');
const { createEmbed } = require('../utils/embed');

// ID du channel où envoyer le règlement
const RULES_CHANNEL_ID = '1499378348617371920';

module.exports = {
    name: 'setupregle',
    async execute(message, args, client) {
        if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            return message.reply({ embeds: [createEmbed('ERROR', 'YOU DO NOT HAVE PERMISSION TO USE THIS COMMAND.')] });
        }

        const channel = message.guild.channels.cache.get(RULES_CHANNEL_ID);
        if (!channel) {
            return message.reply({ embeds: [createEmbed('ERROR', `CHANNEL <#${RULES_CHANNEL_ID}> INTROUVABLE. VÉRIFIE L'ID.`)] });
        }

        const rulesEmbed = createEmbed(
            '📜 RÈGLEMENT — PERSN.ME',
            null
        )
        .setDescription(
            [
                '**Bienvenue sur le serveur officiel de [persn.me](https://persn.me) !**',
                'Persn.me est une plateforme de profil personnalisable — construis ton identité digitale unique.',
                '',
                '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
                '',
                '**§1 — RESPECT & BIENVEILLANCE**',
                '> • Traite chaque membre avec respect, quelles que soient ses opinions, son origine ou son niveau.',
                '> • Aucune insulte, moquerie ou discrimination ne sera tolérée.',
                '> • Les conflits se règlent en privé ou via un ticket — pas dans les salons publics.',
                '',
                '**§2 — CONTENU APPROPRIÉ**',
                '> • Aucun contenu NSFW, choquant ou illégal.',
                '> • Les images/vidéos partagées dans `│🖼・média` doivent rester safe for work.',
                '> • Aucun spoiler de contenu sans balise appropriée.',
                '',
                '**§3 — PAS DE SPAM**',
                '> • Interdit d\'envoyer des messages répétitifs, des emojis en masse, ou du flood.',
                '> • Les copier-coller de publicités ou de liens externes non sollicités sont bannis.',
                '> • Les demandes de follow/like/boost sont interdites dans les salons généraux.',
                '',
                '**§4 — PAS DE PUBLICITÉ**',
                '> • Partager des serveurs Discord, réseaux sociaux, ou produits sans accord du staff est interdit.',
                '> • Les profils persn.me peuvent être partagés dans les salons dédiés uniquement.',
                '',
                '**§5 — UTILISATION DU BOT**',
                '> • Les commandes bot sont à utiliser dans `│🤖・cmd-bot` uniquement.',
                '> • Tout abus des commandes (spam, contournement) entraîne une sanction immédiate.',
                '',
                '**§6 — TICKETS & SUPPORT**',
                '> • Pour toute aide technique sur persn.me, ouvre un ticket dans `│🎟・ouvrir-un-ticket`.',
                '> • N\'envoie pas de DM au staff pour des demandes de support — utilise les tickets.',
                '',
                '**§7 — COMPTES & IDENTITÉ**',
                '> • Un seul compte par personne. Les comptes multiples seront bannis.',
                '> • Ton pseudo Discord doit rester lisible et ne pas impersonner le staff.',
                '',
                '**§8 — SANCTIONS**',
                '> Les infractions sont sanctionnées progressivement :',
                '> `Avertissement` → `Mute temporaire` → `Kick` → `Ban permanent`',
                '> Le staff se réserve le droit d\'agir immédiatement en cas de violation grave.',
                '',
                '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
                '',
                '✅ **En rejoignant ce serveur, tu acceptes l\'intégralité de ce règlement.**',
                '> Site officiel : [persn.me](https://persn.me) · Support : ouvre un ticket',
            ].join('\n')
        )
        .setFooter({ text: 'persn.me — Craft your profile · Dernière mise à jour' })
        .setTimestamp();

        try {
            await channel.send({ embeds: [rulesEmbed] });
            await message.reply({ embeds: [createEmbed('SUCCESS', `RÈGLEMENT ENVOYÉ DANS <#${RULES_CHANNEL_ID}>.`)] });
        } catch (error) {
            console.error(error);
            await message.reply({ embeds: [createEmbed('ERROR', 'IMPOSSIBLE D\'ENVOYER LE RÈGLEMENT.')] });
        }
    },
};
