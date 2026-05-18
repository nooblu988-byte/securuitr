/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ ROLE UPDATE EVENT v2.0                                         ║
 * ║ Detects dangerous permission grants on roles                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
  name: 'roleUpdate',
  once: false,
  async execute(oldRole, newRole, client) {
    if (!client.security) return;

    const monitor = EventMonitor.getInstance(client);
    await monitor.onRoleUpdate(oldRole, newRole);
  },
};
