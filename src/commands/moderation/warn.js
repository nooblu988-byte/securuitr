/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WARN COMMAND                                     ║
 * ║  Warn a user and track warnings                               ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Warning = require('../../models/Warning');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warn')
        .setDescription('Warn a user')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to warn')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the warning')
                .setRequired(true))
        .addIntegerOption(option =>
            option.setName('points')
                .setDescription('Warning points (default: 1)')
                .setMinValue(1)
                .setMaxValue(10)
                .setRequired(false)),

    permissions: ['MODERATE_MEMBERS'],
    botPermissions: ['MODERATE_MEMBERS'],
    cooldown: 5,

    async execute(interaction, client) {
        const target = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason');
        const points = interaction.options.getInteger('points') || 1;

        if (target.id === interaction.user.id) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot warn yourself.')],
                ephemeral: true,
            });
        }

        if (target.id === interaction.guild.ownerId) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot warn the server owner.')],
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

        await interaction.deferReply();

        try {
            // Create warning
            const warning = await Warning.addWarning({
                guildId: interaction.guild.id,
                userId: target.id,
                userTag: target.tag,
                moderatorId: interaction.user.id,
                moderatorTag: interaction.user.tag,
                reason,
                points,
            });

            // Get active warning count
            const warningCount = await Warning.getWarningCount(interaction.guild.id, target.id);

            const embed = EmbedUtil.moderation(
                'User Warned',
                `**${target.tag}** has been warned.`,
                interaction.member,
                target
            ).addFields(
                { name: 'Reason', value: reason, inline: false },
                { name: 'Points', value: `${points}`, inline: true },
                { name: 'Total Warnings', value: `${warningCount}`, inline: true },
                { name: 'Warning ID', value: warning._id.toString(), inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

            // DM the user
            try {
                const dmEmbed = EmbedUtil.warning(
                    `Warning in ${interaction.guild.name}`,
                    `You have received a warning.`
                ).addFields(
                    { name: 'Reason', value: reason, inline: false },
                    { name: 'Points', value: `${points}`, inline: true },
                    { name: 'Total Warnings', value: `${warningCount}`, inline: true },
                );

                await target.send({ embeds: [dmEmbed] });
            } catch (e) {
                // User has DMs disabled
            }

        } catch (error) {
            await interaction.editReply({
                embeds: [EmbedUtil.error('Warning Failed', `Could not warn user: ${error.message}`)],
            });
        }
    },
};
