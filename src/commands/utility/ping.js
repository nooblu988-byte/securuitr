/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              PING COMMAND                                     ║
 * ║  Check bot latency and API response time                      ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency'),

    cooldown: 5,

    async execute(interaction, client) {
        const sent = await interaction.reply({
            embeds: [EmbedUtil.info('Pinging...', 'Calculating latency...')],
            fetchReply: true,
        });

        const latency = sent.createdTimestamp - interaction.createdTimestamp;
        const apiLatency = Math.round(client.ws.ping);

        const status = apiLatency < 100 ? '🟢 Excellent' : apiLatency < 200 ? '🟡 Good' : '🔴 Poor';

        const embed = EmbedUtil.success(
            'Pong! 🏓',
            'Bot latency information'
        ).addFields(
            { name: 'Bot Latency', value: `${latency}ms`, inline: true },
            { name: 'API Latency', value: `${apiLatency}ms`, inline: true },
            { name: 'Status', value: status, inline: true },
        );

        await interaction.editReply({ embeds: [embed] });
    },
};
