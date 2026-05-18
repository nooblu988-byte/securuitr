/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              KICK COMMAND                                     ║
 * ║  Kick a user from the server                                  ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const SecurityLog = require('../../models/SecurityLog');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('kick')
        .setDescription('Kick a user from the server')
        .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to kick')
                .setRequired(true))
        .addStringOption(option =>
            option.setName('reason')
                .setDescription('Reason for the kick')
                .setRequired(false)),

    permissions: ['KICK_MEMBERS'],
    botPermissions: ['KICK_MEMBERS'],
    cooldown: 5,

    async execute(interaction, client) {
        const target = interaction.options.getUser('user');
        const reason = interaction.options.getString('reason') || 'No reason provided';

        if (target.id === interaction.user.id) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot kick yourself.')],
                ephemeral: true,
            });
        }

        if (target.id === interaction.guild.ownerId) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Invalid Target', 'You cannot kick the server owner.')],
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
                embeds: [EmbedUtil.error('Hierarchy Error', 'I cannot kick this user due to role hierarchy.')],
                ephemeral: true,
            });
        }

        if (targetMember.roles.highest.position >= interaction.member.roles.highest.position) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Hierarchy Error', 'You cannot kick a user with a higher or equal role.')],
                ephemeral: true,
            });
        }

        await interaction.deferReply();

        try {
            await targetMember.kick(`${reason} | By: ${interaction.user.tag}`);

            await SecurityLog.logEvent({
                guildId: interaction.guild.id,
                userId: interaction.user.id,
                userTag: interaction.user.tag,
                action: 'kick',
                severity: 'medium',
                targetId: target.id,
                targetName: target.tag,
                reason,
                punishment: 'kick',
                punishmentSuccess: true,
            });

            const embed = EmbedUtil.moderation(
                'User Kicked',
                `**${target.tag}** has been kicked from the server.`,
                interaction.member,
                target
            ).addFields(
                { name: 'Reason', value: reason, inline: false },
                { name: 'Moderator', value: interaction.user.tag, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

        } catch (error) {
            await interaction.editReply({
                embeds: [EmbedUtil.error('Kick Failed', `Could not kick ${target.tag}: ${error.message}`)],
            });
        }
    },
};
