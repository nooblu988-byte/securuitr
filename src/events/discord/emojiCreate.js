/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              EMOJI CREATE EVENT                               ║
 * ║  Detects unauthorized emoji creations                         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'emojiCreate',
    once: false,
    async execute(emoji, client) {
        if (!client.security) return;

        const monitor = new EventMonitor(client);
        await monitor.onEmojiCreate(emoji);
    },
};
