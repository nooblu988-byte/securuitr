/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ MESSAGE CREATE EVENT v2.0 — FIXED                            ║
 * ║ Fixed: engine.checkGuildDeath → client.security.checkGuildDeath ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');

module.exports = {
  name: 'messageCreate',
  once: false,
  async execute(message, client) {
    if (message.author.bot) return;
    if (!message.guild) return;

    try {
      // Check if security is initialized
      if (!client.security) return;

      // FIXED: Use client.security instead of engine
      const result = client.security.checkGuildDeath?.(message.guild.id) || { isDead: false };

      if (result.isDead) {
        Logger.security('🚨 GUILD DEATH DETECTED: ' + message.guild.name);
        // Additional actions if needed
      }

      // Anti-spam check
      const spamResult = client.security.checkSpam?.(message.guild.id, message.author.id, message);
      if (spamResult?.isSpam) {
        const settings = client.security.getSettings?.(message.guild.id);
        const member = await message.guild.members.fetch(message.author.id).catch(() => null);
        if (member) {
          client.security.punish?.(message.guild.id, message.author.id, 'spam', settings, member);
          client.security.bulkDelete?.(spamResult.messages);
        }
      }
    } catch (error) {
      // Silently ignore errors to prevent crashes
      if (error.message?.includes('checkGuildDeath')) {
        // This error is expected if function not available
        return;
      }
      Logger.error('MessageCreate error:', error.message);
    }
  },
};
