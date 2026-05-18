/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              BAN COMMAND                                      ║
 * ║  Ban a user from the server with optional reason             ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const { PermissionUtil } = require('../../utils/permissionCheck');
const SecurityLog = require('../../models/SecurityLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ban')
        .setDescription('Ban a user from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to ban')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the ban')
                .setRequired(false))
        .addIntegerOption(option =>
            option.setName('days')
                .setDescription('Days of messages to delete (0-7)')
                .setMinValue(0)
                .setMaxValue(7)
                .setRequired(false)),

    permissions: ['BAN_MEMBERS'],
    botPermissions: ['BAN_MEMBERS'],
    cooldown: 5,

    async execute(interaction, client) {
        const target = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';
        const days = interaction.options.getInteger('days') || 0;

        // Check if user is trying to ban themselves
        if (target.id === interaction.user.id) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot ban yourself.')],
                ephemeral: true,
            });
        }

        // Check if target is the server owner
        if (target.id === interaction.guild.ownerId) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot ban the server owner.')],
                ephemeral: true,
            });
        }

        // Check if bot can ban the target
        const targetMember = await interaction.guild.members.fetch(target.id).catch(() => null);
        if (targetMember) {
            const botMember = interaction.guild.members.me;
            if (targetMember.roles.highest.position >= botMember.roles.highest.position) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Hierarchy Error', 'I cannot ban this user due to role hierarchy.')],
                    ephemeral: true,
                });
            }

            if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Hierarchy Error', 'You cannot ban a user with a higher or equal role.')],
                    ephemeral: true,
                });
            }
        }

        await interaction.deferReply();

        try {
            await interaction.guild.members.ban(target.id, {
                reason: `${reason} | By: ${interaction.user.tag}`,
                deleteMessageSeconds: days * 86400,
            });

            // Log to database
            await SecurityLog.logEvent({
                guildId: interaction.guild.id,
                userId: interaction.user.id,
                userTag: interaction.user.tag,
                action: 'ban',
                severity: 'medium',
                targetId: target.id,
                targetName: target.tag,
                reason,
                punishment: 'ban',
                punishmentSuccess: true,
            });

            const embed = EmbedUtil.moderation(
                'User Banned',
                `**${target.tag}** has been banned from the server.`,
                interaction.member,
                target
            ).addFields(
                { name: 'Reason', value: reason, inline: false },
                { name: 'Message Deletion', value: `${days} days`, inline: true },
                { name: 'Moderator', value: interaction.user.tag, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            await interaction.editReply({
                embeds: [EmbedUtil.error('Ban Failed', `Could not ban ${target.tag}: ${error.message}`)],
            });
        }
    },
};
