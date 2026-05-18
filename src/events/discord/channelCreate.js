/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ CHANNEL CREATE EVENT v2.0 - STRICT MODE                      ║
 * ║ Detects and blocks ALL unauthorized channel/category creates ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
  name: 'channelCreate',
  once: false,
  async execute(channel, client) {
    if (!client.security || !channel.guild) return;

    const monitor = EventMonitor.getInstance(client);
    await monitor.onChannelCreate(channel);
  },
};
