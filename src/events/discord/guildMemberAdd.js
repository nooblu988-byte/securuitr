/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ GUILD MEMBER ADD — SIMPLIFIED (No Error)                      ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

module.exports = {
    name: 'guildMemberAdd',
    once: false,
    async execute(member, client) {
        // Bot add protection only
        if (member.user.bot && client.security) {
            try {
                const { EventMonitor } = require('../../security/eventMonitor');
                const monitor = EventMonitor.getInstance(client);
                if (monitor.onGuildMemberAddBot) {
                    await monitor.onGuildMemberAddBot(member);
                }
            } catch (e) {}
        }
    },
};
