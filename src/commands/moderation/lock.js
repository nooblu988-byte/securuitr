/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              LOCK COMMAND                                     ║
 * ║  Lock or unlock a channel                                     ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, PermissionFlagsBits: Perms } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('lock')
        .setDescription('Lock or unlock a channel')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
        .addBooleanOption(option =>
            option.setName('locked')
                .setDescription('Lock (true) or unlock (false) the channel')
                .setRequired(true))
        .addChannelOption(option =>
            option.setName('channel')
                .setDescription('Target channel (default: current)')
                .addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildForum)
                .setRequired(false))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for locking/unlocking')
                .setRequired(false)),

    permissions: ['MANAGE_CHANNELS'],
    botPermissions: ['MANAGE_CHANNELS'],
    cooldown: 5,

    async execute(interaction, client) {
        const locked = interaction.options.getBoolean('locked');
        const channel = interaction.options.getChannel('channel') || interaction.channel;
        const reason = interaction.options.getString('reason') || `By: ${interaction.user.tag}`;

        try {
            const everyoneRole = interaction.guild.roles.everyone;

            if (locked) {
                await channel.permissionOverwrites.edit(everyoneRole, {
                    SendMessages: false,
                    AddReactions: false,
                    CreatePublicThreads: false,
                    CreatePrivateThreads: false,
                    SendMessagesInThreads: false,
                }, { reason });

                const embed = EmbedUtil.warning(
                    'Channel Locked 🔒',
                    `${channel} has been locked. Members can no longer send messages.`
                ).addFields(
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Locked By', value: interaction.user.tag, inline: true },
                );

                await interaction.reply({ embeds: [embed] });

            } else {
                await channel.permissionOverwrites.edit(everyoneRole, {
                    SendMessages: null,
                    AddReactions: null,
                    CreatePublicThreads: null,
                    CreatePrivateThreads: null,
                    SendMessagesInThreads: null,
                }, { reason });

                const embed = EmbedUtil.success(
                    'Channel Unlocked 🔓',
                    `${channel} has been unlocked. Members can now send messages.`
                ).addFields(
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Unlocked By', value: interaction.user.tag, inline: true },
                );

                await interaction.reply({ embeds: [embed] });
            }

        } catch (error) {
            await interaction.reply({
                embeds: [EmbedUtil.error('Failed', `Could not ${locked ? 'lock' : 'unlock'} channel: ${error.message}`)],
                ephemeral: true,
            });
        }
    },
};
