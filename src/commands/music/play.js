/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              PLAY COMMAND                                     ║
 * ║  Play music from YouTube, Spotify, SoundCloud                 ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Logger = require('../../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('play')
        .setDescription('Play a song or add to queue')
        .addStringOption(option =>
            option.setName('query')
                .setDescription('Song name, URL, or playlist')
                .setRequired(true)),

    permissions: [],
    botPermissions: ['CONNECT', 'SPEAK'],
    cooldown: 3,

    async execute(interaction, client) {
        const query = interaction.options.getString('query');

        // Check if user is in a voice channel
        const memberVoice = interaction.member.voice.channel;
        if (!memberVoice) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Not in Voice Channel', 'You must be in a voice channel to use this command.')],
                ephemeral: true,
            });
        }

        // Check bot permissions
        const botMember = interaction.guild.members.me;
        if (!botMember.permissions.has(PermissionFlagsBits.Connect) || !botMember.permissions.has(PermissionFlagsBits.Speak)) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Missing Permissions', 'I need **Connect** and **Speak** permissions.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            // Search for tracks
            const result = await client.kazagumo.search(query, {
                requester: interaction.user,
                engine: 'youtube',
            });

            if (!result.tracks.length) {
                return interaction.editReply({
                    embeds: [EmbedUtil.error('No Results', `No results found for: **${query}**`)],
                });
            }

            // Get or create player
            let player = client.kazagumo.players.get(interaction.guild.id);

            if (!player) {
                player = await client.kazagumo.createPlayer({
                    guildId: interaction.guild.id,
                    voiceId: memberVoice.id,
                    textId: interaction.channel.id,
                    deaf: true,
                });
            } else if (player.voiceId !== memberVoice.id) {
                // Move to new voice channel
                await player.setVoiceChannel(memberVoice.id);
            }

            // Handle playlists
            if (result.type === 'PLAYLIST') {
                for (const track of result.tracks) {
                    player.queue.add(track);
                }

                const embed = EmbedUtil.music(
                    'Playlist Added',
                    `**${result.playlistName || 'Playlist'}** has been added to the queue.`
                ).addFields(
                    { name: 'Tracks', value: `${result.tracks.length}`, inline: true },
                    { name: 'Requested by', value: interaction.user.tag, inline: true },
                );

                await interaction.editReply({ embeds: [embed] });

            } else {
                // Single track
                const track = result.tracks[0];
                player.queue.add(track);

                const embed = EmbedUtil.music(
                    'Added to Queue',
                    `**[${track.title}](${track.uri})**`
                ).addFields(
                    { name: 'Artist', value: track.author, inline: true },
                    { name: 'Duration', value: formatDuration(track.length), inline: true },
                    { name: 'Position', value: `${player.queue.length}`, inline: true },
                );

                await interaction.editReply({ embeds: [embed] });
            }

            // Start playing if not already
            if (!player.playing && !player.paused) {
                await player.play();
            }

        } catch (error) {
            Logger.error('Play command error:', error);
            await interaction.editReply({
                embeds: [EmbedUtil.error('Error', `Failed to play: ${error.message}`)],
            });
        }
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
