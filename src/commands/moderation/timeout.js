/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              TIMEOUT COMMAND                                ║
 * ║  Timeout/mute a user for a specified duration                ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const SecurityLog = require('../../models/SecurityLog');
const ms = require('ms');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('timeout')
        .setDescription('Timeout a user for a specified duration')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to timeout')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('duration')
                .setDescription('Duration (e.g., 1h, 30m, 1d)')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the timeout')
                .setRequired(false)),

    permissions: ['MODERATE_MEMBERS'],
    botPermissions: ['MODERATE_MEMBERS'],
    cooldown: 5,

    async execute(interaction, client) {
        const target = interaction.options.getUser('user');
        const durationStr = interaction.options.getString('duration');
        const reason = interaction.options.getString('reason') || 'No reason provided';

        // Parse duration
        const duration = ms(durationStr);
        if (!duration || duration < 1000 || duration > 2419200000) { // Max 28 days
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Duration', 'Please provide a valid duration (1s - 28d). Examples: 1h, 30m, 1d, 1w')],
                ephemeral: true,
            });
        }

        if (target.id === interaction.user.id) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot timeout yourself.')],
                ephemeral: true,
            });
        }

        const targetMember = await interaction.guild.members.fetch(target.id).catch(() => null);
        if (!targetMember) {
            return interaction.reply({
                embeds: [EmbedUtil.error('User Not Found', 'This user is not in the server.')],
                ephemeral: true,
            });
        }

        const botMember = interaction.guild.members.me;
        if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Hierarchy Error', 'I cannot timeout this user due to role hierarchy.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            await targetMember.timeout(duration, `${reason} | By: ${interaction.user.tag}`);

            await SecurityLog.logEvent({
                guildId: interaction.guild.id,
                userId: interaction.user.id,
                userTag: interaction.user.tag,
                action: 'timeout',
                severity: 'low',
                targetId: target.id,
                targetName: target.tag,
                reason,
                punishment: 'timeout',
                punishmentSuccess: true,
            });

            const embed = EmbedUtil.moderation(
                'User Timed Out',
                `**${target.tag}** has been timed out.`,
                interaction.member,
                target
            ).addFields(
                { name: 'Duration', value: durationStr, inline: true },
                { name: 'Expires', value: `<t:${Math.floor((Date.now() + duration) / 1000)}:R>`, inline: true },
                { name: 'Reason', value: reason, inline: false },
            );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            await interaction.editReply({
                embeds: [EmbedUtil.error('Timeout Failed', `Could not timeout ${target.tag}: ${error.message}`)],
            });
        }
    },
};
