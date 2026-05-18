/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              SKIP COMMAND                                     ║
 * ║  Skip the current song                                        ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('skip')
        .setDescription('Skip the current song'),

    cooldown: 3,

    async execute(interaction, client) {
        const player = client.kazagumo.players.get(interaction.guild.id);

        if (!player) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Not Playing', 'There is no music playing.')],
                ephemeral: true,
            });
        }

        // Check if user is in same voice channel
        if (interaction.member.voice.channel?.id !== player.voiceId) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Wrong Channel', 'You must be in the same voice channel.')],
                ephemeral: true,
            });
        }

        const currentTrack = player.queue.current;
        await player.skip();

        const embed = EmbedUtil.music(
            'Skipped',
            currentTrack ? `Skipped **${currentTrack.title}**` : 'Skipped the current song.'
        );

        await interaction.reply({ embeds: [embed] });
    },
};
