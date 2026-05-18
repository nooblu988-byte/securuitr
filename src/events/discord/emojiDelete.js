/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              EMOJI DELETE EVENT                               ║
 * ║  Detects unauthorized emoji deletions                         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'emojiDelete',
    once: false,
    async execute(emoji, client) {
        if (!client.security) return;

        const monitor = new EventMonitor(client);
        await monitor.onEmojiDelete(emoji);
    },
};
