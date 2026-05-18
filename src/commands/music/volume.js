/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              VOLUME COMMAND                                   ║
 * ║  Adjust playback volume                                       ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('volume')
        .setDescription('Set playback volume')
        .addIntegerOption(option =>
            option.setName('level')
                .setDescription('Volume level (0-100)')
                .setMinValue(0)
                .setMaxValue(100)
                .setRequired(true)),

    cooldown: 3,

    async execute(interaction, client) {
        const player = client.kazagumo.players.get(interaction.guild.id);

        if (!player) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Not Playing', 'There is no music playing.')],
                ephemeral: true,
            });
        }

        const volume = interaction.options.getInteger('level');

        await player.setVolume(volume);

        const volumeBar = '█'.repeat(Math.floor(volume / 10)) + '░'.repeat(10 - Math.floor(volume / 10));

        const embed = EmbedUtil.music(
            'Volume Changed',
            `Volume set to **${volume}%**\n${volumeBar}`
        );

        await interaction.reply({ embeds: [embed] });
    },
};
