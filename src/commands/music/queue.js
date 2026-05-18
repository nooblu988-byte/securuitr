/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              QUEUE COMMAND                                    ║
 * ║  View the current music queue                                 ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('queue')
        .setDescription('View the music queue')
        .addIntegerOption(option =>
            option.setName('page')
                .setDescription('Page number')
                .setMinValue(1)
                .setRequired(false)),

    cooldown: 5,

    async execute(interaction, client) {
        const player = client.kazagumo.players.get(interaction.guild.id);

        if (!player || (!player.queue.current && player.queue.length === 0)) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Empty Queue', 'The queue is empty. Use `/play` to add songs.')],
                ephemeral: true,
            });
        }

        const page = interaction.options.getInteger('page') || 1;
        const pageSize = 10;
        const totalPages = Math.ceil(player.queue.length / pageSize);
        const currentPage = Math.min(page, totalPages || 1);

        const embed = EmbedUtil.music(
            'Music Queue',
            `**Now Playing:** ${player.queue.current ? `[${player.queue.current.title}](${player.queue.current.uri})` : 'Nothing'}\n` +
            `**Queue Size:** ${player.queue.length} tracks\n` +
            `**Page:** ${currentPage}/${totalPages || 1}`
        );

        const start = (currentPage - 1) * pageSize;
        const tracks = player.queue.slice(start, start + pageSize);

        tracks.forEach((track, index) => {
            embed.addFields({
                name: `${start + index + 1}. ${track.title.slice(0, 50)}`,
                value: `By: ${track.author} | Duration: ${formatDuration(track.length)}`,
                inline: false,
            });
        });

        await interaction.reply({ embeds: [embed] });
    },
};

function formatDuration(ms) {
    if (!ms || ms === 0) return 'Live';
    const seconds = Math.floor((ms / 1000) % 60);
    const minutes = Math.floor((ms / (1000 * 60)) % 60);
    const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);

    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
