/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              ROLE CREATE EVENT                                ║
 * ║  Detects unauthorized role creations                        ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'roleCreate',
    once: false,
    async execute(role, client) {
        if (!client.security) return;

        const monitor = new EventMonitor(client);
        await monitor.onRoleCreate(role);
    },
};
