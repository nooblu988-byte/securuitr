/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              STOP COMMAND                                     ║
 * ║  Stop playing and clear the queue                             ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('stop')
        .setDescription('Stop playing and clear queue'),

    cooldown: 3,

    async execute(interaction, client) {
        const player = client.kazagumo.players.get(interaction.guild.id);

        if (!player) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Not Playing', 'There is no music playing.')],
                ephemeral: true,
            });
        }

        if (interaction.member.voice.channel?.id !== player.voiceId) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Wrong Channel', 'You must be in the same voice channel.')],
                ephemeral: true,
            });
        }

        player.queue.clear();
        await player.destroy();

        const embed = EmbedUtil.music(
            'Stopped',
            'Music stopped and queue cleared.'
        );

        await interaction.reply({ embeds: [embed] });
    },
};
