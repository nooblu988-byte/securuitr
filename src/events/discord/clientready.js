/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              READY EVENT                                       ║
 * ║  Triggered when bot successfully connects to Discord           ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { ActivityType } = require('discord.js');

module.exports = {
    name: 'ready',
    once: true,
    async execute(client) {
        Logger.success(`🤖 ${client.user.tag} is online!`);
        Logger.info(`📊 Serving ${client.guilds.cache.size} guilds with ${client.users.cache.size} users`);

        // Set presence
        client.user.setPresence({
            status: 'online',
            activities: [
                {
                    name: `/help | Protecting ${client.guilds.cache.size} servers`,
                    type: ActivityType.Playing,
                },
            ],
        });

        // Update presence every 5 minutes
        setInterval(() => {
            const guilds = client.guilds.cache.size;
            const users = client.guilds.cache.reduce((a, g) => a + g.memberCount, 0);

            const activities = [
                { name: `/help | ${guilds} servers`, type: ActivityType.Playing },
                { name: `${users} users protected`, type: ActivityType.Watching },
                { name: 'Anti-Nuke Active 🛡️', type: ActivityType.Custom },
            ];

            const random = activities[Math.floor(Math.random() * activities.length)];
            client.user.setActivity(random);
        }, 300000);
    },
};
