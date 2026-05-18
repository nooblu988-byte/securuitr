/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              EXPRESS UPTIME SERVER                            ║
 * ║  Provides health check endpoint for uptime monitoring         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const express = require('express');
const Logger = require('./logger');

function startUptimeServer(client) {
    const app = express();
    const port = process.env.PORT || 3000;

    // Health check endpoint
    app.get('/', (req, res) => {
        res.json({
            status: 'online',
            bot: client.user ? client.user.tag : 'Starting...',
            uptime: process.uptime(),
            guilds: client.guilds ? client.guilds.cache.size : 0,
            users: client.guilds ? client.guilds.cache.reduce((a, g) => a + g.memberCount, 0) : 0,
            ping: client.ws ? client.ws.ping : 0,
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString(),
        });
    });

    // Bot stats endpoint
    app.get('/stats', (req, res) => {
        if (!client.user) {
            return res.status(503).json({ status: 'starting' });
        }

        res.json({
            status: 'online',
            bot: {
                tag: client.user.tag,
                id: client.user.id,
                avatar: client.user.displayAvatarURL(),
            },
            statistics: {
                guilds: client.guilds.cache.size,
                users: client.guilds.cache.reduce((a, g) => a + g.memberCount, 0),
                channels: client.channels.cache.size,
                commands: client.commands ? client.commands.size : 0,
            },
            performance: {
                uptime: process.uptime(),
                ping: client.ws.ping,
                memory: {
                    used: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
                    total: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
                    rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
                },
            },
            lavalink: client.kazagumo ? {
                nodes: client.kazagumo.shoukaku.nodes.size,
                players: client.kazagumo.shoukaku.players.size,
            } : { nodes: 0, players: 0 },
        });
    });

    // Security stats endpoint (owner only via token)
    app.get('/security', (req, res) => {
        const token = req.headers.authorization;
        if (token !== `Bearer ${process.env.DISCORD_TOKEN}`) {
            return res.status(401).json({ error: 'Unauthorized' });
        }

        res.json({
            protectedGuilds: client.guilds.cache.size,
            securityCache: client.securityCache ? client.securityCache.size : 0,
            whitelistCache: client.whitelistCache ? client.whitelistCache.size : 0,
        });
    });

    app.listen(port, () => {
        Logger.success(`✅ Uptime server running on port ${port}`);
    });

    return app;
}

module.exports = { startUptimeServer };
