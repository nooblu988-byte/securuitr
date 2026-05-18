/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              STATS COMMAND                                    ║
 * ║  Display bot statistics and server info                       ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, version: djsVersion } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const os = require('os');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stats')
        .setDescription('Display bot statistics'),

    cooldown: 10,

    async execute(interaction, client) {
        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor((uptime % 86400) / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const seconds = Math.floor(uptime % 60);

        const memory = process.memoryUsage();
        const totalMemory = Math.round(os.totalmem() / 1024 / 1024);
        const freeMemory = Math.round(os.freemem() / 1024 / 1024);

        const embed = EmbedUtil.info(
            '📊 Bot Statistics',
            `**${client.user.tag}** - Advanced Security Bot`
        ).addFields(
            { name: 'Servers', value: `${client.guilds.cache.size}`, inline: true },
            { name: 'Users', value: `${client.guilds.cache.reduce((a, g) => a + g.memberCount, 0)}`, inline: true },
            { name: 'Channels', value: `${client.channels.cache.size}`, inline: true },
            { name: 'Commands', value: `${client.commands.size}`, inline: true },
            { name: 'Uptime', value: `${days}d ${hours}h ${minutes}m ${seconds}s`, inline: true },
            { name: 'Ping', value: `${client.ws.ping}ms`, inline: true },
            { name: 'Memory', value: `${Math.round(memory.heapUsed / 1024 / 1024)}MB / ${Math.round(memory.heapTotal / 1024 / 1024)}MB`, inline: true },
            { name: 'System', value: `${os.platform()} ${os.arch()}`, inline: true },
            { name: 'Node.js', value: `${process.version}`, inline: true },
            { name: 'Discord.js', value: `v${djsVersion}`, inline: true },
        );

        await interaction.reply({ embeds: [embed] });
    },
};
