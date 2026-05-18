/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              NOW PLAYING COMMAND                              ║
 * ║  Show current playing track                                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('nowplaying')
        .setDescription('Show current playing track'),

    cooldown: 3,

    async execute(interaction, client) {
        const player = client.kazagumo.players.get(interaction.guild.id);

        if (!player || !player.queue.current) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Not Playing', 'There is no music playing.')],
                ephemeral: true,
            });
        }

        const track = player.queue.current;
        const position = player.position;
        const duration = track.length;

        const progress = duration > 0 ? Math.floor((position / duration) * 20) : 0;
        const progressBar = '█'.repeat(progress) + '░'.repeat(20 - progress);

        const embed = EmbedUtil.music(
            'Now Playing',
            `**[${track.title}](${track.uri})**`
        ).addFields(
            { name: 'Artist', value: track.author, inline: true },
            { name: 'Duration', value: `${formatDuration(position)} / ${formatDuration(duration)}`, inline: true },
            { name: 'Volume', value: `${player.volume}%`, inline: true },
            { name: 'Progress', value: `${progressBar} ${Math.floor((position / duration) * 100)}%`, inline: false },
        );

        if (track.thumbnail) {
            embed.setThumbnail(track.thumbnail);
        }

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
