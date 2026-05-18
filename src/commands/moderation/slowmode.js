/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              SLOWMODE COMMAND                                 ║
 * ║  Set slowmode for a channel                                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('slowmode')
        .setDescription('Set slowmode for a channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addIntegerOption(option =>
            option.setName('seconds')
                .setDescription('Slowmode duration in seconds (0 to disable)')
                .setMinValue(0)
                .setMaxValue(21600)
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Target channel (default: current)')
                .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)
                .setRequired(false)),

    permissions: ['MANAGE_CHANNELS'],
    botPermissions: ['MANAGE_CHANNELS'],
    cooldown: 5,

    async execute(interaction, client) {
        const seconds = interaction.options.getInteger('seconds');
        const channel = interaction.options.getChannel('channel') || interaction.channel;

        try {
            await channel.setRateLimitPerUser(seconds, `By: ${interaction.user.tag}`);

            const embed = seconds === 0 
                ? EmbedUtil.success('Slowmode Disabled', `Slowmode has been disabled in ${channel}.`)
                : EmbedUtil.success('Slowmode Set', `Slowmode set to **${seconds} seconds** in ${channel}.`);

            await interaction.reply({ embeds: [embed] });

        } catch (error) {
            await interaction.reply({
                embeds: [EmbedUtil.error('Failed', `Could not set slowmode: ${error.message}`)],
                ephemeral: true,
            });
        }
    },
};
