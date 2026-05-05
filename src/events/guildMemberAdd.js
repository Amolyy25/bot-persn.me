const { createEmbed } = require('../utils/embed');

const WELCOME_CHANNEL_ID = '1499378352178597888';
const MEMBER_ROLE_ID = '1499374340175827144';

module.exports = {
    name: 'guildMemberAdd',
    async execute(member) {
        // ── Auto-assign member role ───────────────────────────────────────────
        try {
            const role = member.guild.roles.cache.get(MEMBER_ROLE_ID);
            if (role) await member.roles.add(role);
        } catch (e) {
            console.error('Failed to assign member role:', e);
        }

        // ── Welcome message ───────────────────────────────────────────────────
        const channel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID);
        if (!channel) return;

        const avatarUrl = member.user.displayAvatarURL({ size: 256 });
        const memberCount = member.guild.memberCount;

        const embed = createEmbed(
            `👋 BIENVENUE SUR PERSN.ME`,
            [
                `Hey <@${member.id}>, bienvenue sur le serveur officiel de **[persn.me](https://persn.me)** !`,
                '',
                '**persn.me** te permet de créer un profil unique et ultra-personnalisé.',
                'Widgets, animations, intégrations Spotify, Discord, Twitch... tout est possible.',
                '',
                '> 📜 Lis le règlement avant de commencer',
                '> 🎟 Ouvre un ticket si tu as besoin d\'aide',
                '> 🚀 Crée ton profil sur [persn.me](https://persn.me)',
                '',
                `Tu es notre **${memberCount}ème membre** — on est ravis de t'avoir !`,
            ].join('\n')
        )
        .setThumbnail(avatarUrl)
        .setFooter({ text: 'persn.me — Craft your profile' });

        await channel.send({ content: `<@${member.id}>`, embeds: [embed] });
    },
};
