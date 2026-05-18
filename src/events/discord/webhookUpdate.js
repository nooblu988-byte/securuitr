/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WEBHOOK UPDATE EVENT                             ║
 * ║  Detects unauthorized webhook creations                     ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
    name: 'webhookUpdate',
    once: false,
    async execute(channel, client) {
        if (!client.security || !channel.guild) return;

        // Fetch webhooks and check for new ones
        try {
            const webhooks = await channel.fetchWebhooks();
            const monitor = new EventMonitor(client);

            for (const webhook of webhooks.values()) {
                // Only check recently created webhooks (within 10 seconds)
                if (Date.now() - webhook.createdTimestamp < 10000) {
                    await monitor.onWebhookCreate(webhook);
                }
            }
        } catch (error) {
            // Ignore permission errors
        }
    },
};
