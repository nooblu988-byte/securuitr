/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WARNINGS COMMAND                                 ║
 * ║  View or clear user warnings                                  ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Warning = require('../../models/Warning');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('warnings')
        .setDescription('View or manage user warnings')
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addSubcommand(subcommand =>
            subcommand.setName('view')
                .setDescription('View warnings for a user')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The user to view warnings for')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('clear')
                .setDescription('Clear all warnings for a user')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('The user to clear warnings for')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for clearing warnings')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('remove')
                .setDescription('Remove a specific warning')
                .addStringOption(option =>
                    option.setName('warning_id')
                        .setDescription('The warning ID to remove')
                        .setRequired(true))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for removing')
                        .setRequired(false))),

    permissions: ['MODERATE_MEMBERS'],
    botPermissions: ['MODERATE_MEMBERS'],
    cooldown: 5,

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'view') {
            const target = interaction.options.getUser('user');

            await interaction.deferReply();

            const warnings = await Warning.getActiveWarnings(interaction.guild.id, target.id);
            const warningCount = await Warning.getWarningCount(interaction.guild.id, target.id);

            if (warnings.length === 0) {
                return interaction.editReply({
                    embeds: [EmbedUtil.info('No Warnings', `${target.tag} has no active warnings.`)],
                });
            }

            const embed = EmbedUtil.info(
                `Warnings for ${target.tag}`,
                `Total active warnings: **${warningCount}**`
            );

            warnings.slice(0, 10).forEach((warn, index) => {
                embed.addFields({
                    name: `Warning #${index + 1} (${warn.points} pts)`,
                    value: `**Reason:** ${warn.reason}\n` +
                           `**By:** ${warn.moderatorTag}\n` +
                           `**Date:** <t:${Math.floor(warn.createdAt.getTime() / 1000)}:F>\n` +
                           `**ID:** \`${warn._id}\``,
                    inline: false,
                });
            });

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'clear') {
            const target = interaction.options.getUser('user');
            const reason = interaction.options.getString('reason') || 'No reason provided';

            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Permission Denied', 'Only administrators can clear all warnings.')],
                    ephemeral: true,
                });
            }

            await interaction.deferReply();

            const result = await Warning.clearWarnings(
                interaction.guild.id,
                target.id,
                interaction.user.id
            );

            const embed = EmbedUtil.success(
                'Warnings Cleared',
                `Cleared **${result.modifiedCount}** warnings for ${target.tag}.`
            ).addFields(
                { name: 'Reason', value: reason, inline: false },
                { name: 'Cleared By', value: interaction.user.tag, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'remove') {
            const warningId = interaction.options.getString('warning_id');
            const reason = interaction.options.getString('reason') || 'No reason provided';

            await interaction.deferReply();

            const result = await Warning.removeWarning(warningId, interaction.user.id);

            if (!result) {
                return interaction.editReply({
                    embeds: [EmbedUtil.error('Not Found', 'Warning ID not found or already removed.')],
                });
            }

            const embed = EmbedUtil.success(
                'Warning Removed',
                `Warning \`${warningId}\` has been removed.`
            ).addFields(
                { name: 'Reason', value: reason, inline: false },
                { name: 'Removed By', value: interaction.user.tag, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });
        }
    },
};
