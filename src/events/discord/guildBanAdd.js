/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              GUILD BAN ADD EVENT                              ║
 * ║  Detects unauthorized bans                                    ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'guildBanAdd',
    once: false,
    async execute(ban, client) {
        if (!client.security) return;

        const monitor = new EventMonitor(client);
        await monitor.onGuildBanAdd(ban);
    },
};
