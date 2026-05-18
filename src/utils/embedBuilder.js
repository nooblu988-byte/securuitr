/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              EMBED BUILDER UTILITY                            ║
 * ║  Creates beautiful, consistent embeds across the bot          ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { EmbedBuilder } = require('discord.js');
const moment = require('moment');

const COLORS = {
    PRIMARY: 0x5865F2,      // Discord Blurple
    SUCCESS: 0x57F287,      // Green
    WARNING: 0xFEE75C,      // Yellow
    ERROR: 0xED4245,       // Red
    INFO: 0x5865F2,        // Blue
    SECURITY: 0xEB459E,     // Pink
    MUSIC: 0x9B59B6,       // Purple
    MODERATION: 0xE67E22,   // Orange
};

class EmbedUtil {
    static base() {
        return new EmbedBuilder()
            .setTimestamp()
            .setFooter({ 
                text: '🛡️ Security Bot • Protecting your server', 
                iconURL: 'https://cdn.discordapp.com/embed/avatars/0.png' 
            });
    }

    static success(title, description) {
        return this.base()
            .setColor(COLORS.SUCCESS)
            .setTitle(`✅ ${title}`)
            .setDescription(description);
    }

    static error(title, description) {
        return this.base()
            .setColor(COLORS.ERROR)
            .setTitle(`❌ ${title}`)
            .setDescription(description);
    }

    static warning(title, description) {
        return this.base()
            .setColor(COLORS.WARNING)
            .setTitle(`⚠️ ${title}`)
            .setDescription(description);
    }

    static info(title, description) {
        return this.base()
            .setColor(COLORS.INFO)
            .setTitle(`ℹ️ ${title}`)
            .setDescription(description);
    }

    static security(title, description, fields = []) {
        const embed = this.base()
            .setColor(COLORS.SECURITY)
            .setTitle(`🛡️ ${title}`)
            .setDescription(description);

        if (fields.length > 0) embed.addFields(fields);
        return embed;
    }

    static music(title, description) {
        return this.base()
            .setColor(COLORS.MUSIC)
            .setTitle(`🎵 ${title}`)
            .setDescription(description);
    }

    static moderation(title, description, moderator = null, target = null) {
        const embed = this.base()
            .setColor(COLORS.MODERATION)
            .setTitle(`🔨 ${title}`)
            .setDescription(description);

        if (moderator) embed.addFields({ name: 'Moderator', value: `${moderator} (${moderator.id})`, inline: true });
        if (target) embed.addFields({ name: 'Target', value: `${target} (${target.id})`, inline: true });

        return embed;
    }

    static log(title, description, color = COLORS.PRIMARY) {
        return this.base()
            .setColor(color)
            .setTitle(title)
            .setDescription(description)
            .setTimestamp();
    }
}

module.exports = { EmbedUtil, COLORS };
