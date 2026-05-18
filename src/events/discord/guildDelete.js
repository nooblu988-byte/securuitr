/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              GUILD DELETE EVENT                               ║
 * ║  Cleanup when bot leaves a server                            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');

module.exports = {
    name: 'guildDelete',
    once: false,
    async execute(guild, client) {
        Logger.info(`➖ Left guild: ${guild.name} (${guild.id})`);

        // Clean up caches
        if (client.securityCache) {
            client.securityCache.delete(guild.id);
        }
        if (client.whitelistCache) {
            client.whitelistCache.delete(guild.id);
        }

        // Destroy music player if exists
        if (client.kazagumo) {
            const player = client.kazagumo.players.get(guild.id);
            if (player) {
                player.destroy();
            }
        }
    },
};
