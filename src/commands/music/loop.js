/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              LOOP COMMAND                                     ║
 * ║  Toggle loop mode for queue or track                          ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('loop')
        .setDescription('Toggle loop mode')
        .addStringOption(option =>
            option.setName('mode')
                .setDescription('Loop mode')
                .addChoices(
                    { name: 'Off', value: 'none' },
                    { name: 'Track', value: 'track' },
                    { name: 'Queue', value: 'queue' },
                )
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

        const mode = interaction.options.getString('mode');

        // Kazagumo loop modes: 0 = none, 1 = track, 2 = queue
        const loopModes = {
            none: 0,
            track: 1,
            queue: 2,
        };

        player.setLoop(loopModes[mode]);

        const modeNames = {
            none: 'Disabled',
            track: 'Track',
            queue: 'Queue',
        };

        const embed = EmbedUtil.music(
            'Loop Mode',
            `Loop mode set to **${modeNames[mode]}**`
        );

        await interaction.reply({ embeds: [embed] });
    },
};
