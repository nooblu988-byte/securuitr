/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ STATUS COMMAND                                                ║
 * ║ Shows full bot system status                                  ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, EmbedBuilder, version: djsVersion } = require('discord.js');
const os = require('os');
const moment = require('moment');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('status')
        .setDescription('Shows full bot system status'),

    cooldown: 5,

    async execute(interaction, client) {
        await interaction.deferReply();

        // Uptime
        const uptime = moment.duration(client.uptime).humanize();

        // Memory usage
        const usedMemory = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const totalMemory = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);

        // CPU
        const cpuUsage = os.loadavg()[0].toFixed(2);

        // Ping
        const wsPing = client.ws.ping;

        // Guilds/Users
        const guilds = client.guilds.cache.size;
        const users = client.users.cache.size;
        const channels = client.channels.cache.size;

        const embed = new EmbedBuilder()
            .setColor(0x00FF00)
            .setTitle('🤖 Bot System Status')
            .setThumbnail(client.user.displayAvatarURL())
            .addFields(
                { name: '⏱️ Uptime', value: `\`${uptime}\``, inline: true },
                { name: '📡 WebSocket Ping', value: `\`${wsPing}ms\``, inline: true },
                { name: '🧠 Memory Usage', value: `\`${usedMemory} MB / ${totalMemory} GB\``, inline: true },
                { name: '💻 CPU Load', value: `\`${cpuUsage}%\``, inline: true },
                { name: '📊 Node.js', value: `\`${process.version}\``, inline: true },
                { name: '📦 Discord.js', value: `\`v${djsVersion}\``, inline: true },
                { name: '🏘️ Servers', value: `\`${guilds}\``, inline: true },
                { name: '👥 Users Cached', value: `\`${users}\``, inline: true },
                { name: '💬 Channels', value: `\`${channels}\``, inline: true },
            )
            .setFooter({ text: `Requested by ${interaction.user.tag}`, iconURL: interaction.user.displayAvatarURL() })
            .setTimestamp();

        await interaction.editReply({ embeds: [embed] });
    },
};
