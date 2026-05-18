/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ GUILD CREATE EVENT v2.0                                        ║
 * ║ Auto-setup when bot joins a new server                         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const GuildSettings = require('../../models/GuildSettings');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
  name: 'guildCreate',
  once: false,
  async execute(guild, client) {
    Logger.info(`Joined new guild: ${guild.name} (${guild.id})`);

    // Create default settings
    await GuildSettings.getSettings(guild.id);

    // Send welcome message to system channel or first text channel
    try {
      const embed = EmbedUtil.info(
        'Thanks for adding Security Bot!',
        '**Your server is now protected with advanced anti-nuke security.**\n\n' +
        '**Quick Setup:**\n' +
        '• Use `/security setup` to configure security settings\n' +
        '• Use `/whitelist add` to add trusted users\n' +
        '• Use `/logs set` to set log channels\n\n' +
        '**Default Protection Active:**\n' +
        '🛡️ Anti-Ban/Kick | 🛡️ Anti-Channel Delete/Create\n' +
        '🛡️ Anti-Role Delete/Create | 🛡️ Anti-Webhook\n' +
        '🛡️ Anti-Bot Add | 🛡️ Anti-Spam\n\n' +
        'Use `/help` for all commands.'
      );

      const channel = guild.systemChannel ||
        guild.channels.cache.find(c => c.type === 0 && c.permissionsFor(guild.members.me).has('SendMessages'));

      if (channel) {
        await channel.send({ embeds: [embed] }).catch(() => {});
      }
    } catch (e) {}
  },
};
