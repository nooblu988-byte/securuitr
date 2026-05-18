/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              LOGS COMMAND                                     ║
 * ║  View security logs and configure log channels                ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits, ChannelType } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const SecurityLog = require('../../models/SecurityLog');
const GuildSettings = require('../../models/GuildSettings');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('logs')
        .setDescription('Security logs management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand.setName('view')
                .setDescription('View recent security events')
                .addIntegerOption(option =>
                    option.setName('hours')
                        .setDescription('Hours to look back (default: 24)')
                        .setMinValue(1)
                        .setMaxValue(168)
                        .setRequired(false))
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('Filter by user')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('set')
                .setDescription('Set log channels')
                .addChannelOption(option =>
                    option.setName('security')
                        .setDescription('Security log channel')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(false))
                .addChannelOption(option =>
                    option.setName('moderation')
                        .setDescription('Moderation log channel')
                        .addChannelTypes(ChannelType.GuildText)
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('stats')
                .setDescription('View security statistics')
                .addIntegerOption(option =>
                    option.setName('days')
                        .setDescription('Days to analyze (default: 7)')
                        .setMinValue(1)
                        .setMaxValue(30)
                        .setRequired(false))),

    permissions: ['ADMINISTRATOR'],
    botPermissions: ['MANAGE_GUILD'],
    cooldown: 10,

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'view') {
            await interaction.deferReply();

            const hours = interaction.options.getInteger('hours') || 24;
            const targetUser = interaction.options.getUser('user');

            let events;
            if (targetUser) {
                events = await SecurityLog.getUserHistory(interaction.guild.id, targetUser.id, 50);
            } else {
                events = await SecurityLog.getRecentEvents(interaction.guild.id, hours);
            }

            if (events.length === 0) {
                return interaction.editReply({
                    embeds: [EmbedUtil.info('No Events', `No security events found in the last ${hours} hours.`)],
                });
            }

            const embed = EmbedUtil.info(
                'Security Events',
                `Showing **${events.length}** event(s)${targetUser ? ` for ${targetUser.tag}` : ''}`
            );

            events.slice(0, 10).forEach((event, index) => {
                const severityEmoji = {
                    low: '🟢',
                    medium: '🟡',
                    high: '🟠',
                    critical: '🔴',
                };

                embed.addFields({
                    name: `${severityEmoji[event.severity]} ${event.action.toUpperCase()}`,
                    value: `**User:** ${event.userTag}\n` +
                           `**Target:** ${event.targetName || 'N/A'}\n` +
                           `**Count:** ${event.count}/${event.limit}\n` +
                           `**Punishment:** ${event.punishment} ${event.punishmentSuccess ? '✅' : '❌'}\n` +
                           `**Time:** <t:${Math.floor(event.timestamp.getTime() / 1000)}:R>`,
                    inline: false,
                });
            });

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'set') {
            const securityChannel = interaction.options.getChannel('security');
            const modChannel = interaction.options.getChannel('moderation');

            const updates = {};
            if (securityChannel) updates.securityLogChannelId = securityChannel.id;
            if (modChannel) updates.modLogChannelId = modChannel.id;

            if (Object.keys(updates).length === 0) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('No Changes', 'Please specify at least one channel.')],
                    ephemeral: true,
                });
            }

            await GuildSettings.updateSettings(interaction.guild.id, updates);
            await client.security.reloadSettings(interaction.guild.id);

            const embed = EmbedUtil.success(
                'Log Channels Updated',
                'Log channels have been configured.'
            );

            if (securityChannel) embed.addFields({ name: 'Security Logs', value: `<#${securityChannel.id}>`, inline: true });
            if (modChannel) embed.addFields({ name: 'Moderation Logs', value: `<#${modChannel.id}>`, inline: true });

            await interaction.reply({ embeds: [embed] });

        } else if (subcommand === 'stats') {
            await interaction.deferReply();

            const days = interaction.options.getInteger('days') || 7;
            const stats = await SecurityLog.getStats(interaction.guild.id, days);

            const embed = EmbedUtil.info(
                'Security Statistics',
                `Analysis for the last **${days}** days`
            );

            if (stats.length === 0) {
                embed.setDescription('No security events recorded in this period.');
            } else {
                let totalEvents = 0;
                let totalPunishments = 0;

                stats.forEach(stat => {
                    totalEvents += stat.count;
                    totalPunishments += stat.punishments;
                    embed.addFields({
                        name: stat._id.toUpperCase(),
                        value: `Events: **${stat.count}** | Punishments: **${stat.punishments}**`,
                        inline: true,
                    });
                });

                embed.addFields({
                    name: 'Total',
                    value: `Events: **${totalEvents}** | Punishments: **${totalPunishments}**`,
                    inline: false,
                });
            }

            await interaction.editReply({ embeds: [embed] });
        }
    },
};
