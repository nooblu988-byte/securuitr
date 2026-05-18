/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              GUILD MEMBER REMOVE EVENT                         ║
 * ║  Detects unauthorized kicks                                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'guildMemberRemove',
    once: false,
    async execute(member, client) {
        if (!client.security) return;

        const monitor = new EventMonitor(client);
        await monitor.onGuildMemberRemove(member);
    },
};
