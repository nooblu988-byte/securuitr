/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              BACKUP COMMAND                                   ║
 * ║  Create and restore server backups                           ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Backup = require('../../models/Backup');
const { SecurityUtils } = require('../../utils/securityUtils');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('backup')
        .setDescription('Server backup management')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand.setName('create')
                .setDescription('Create a new server backup')
                .addStringOption(option =>
                    option.setName('name')
                        .setDescription('Backup name')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('list')
                .setDescription('List all backups'))
        .addSubcommand(subcommand =>
            subcommand.setName('restore')
                .setDescription('Restore from a backup')
                .addStringOption(option =>
                    option.setName('backup_id')
                        .setDescription('Backup ID to restore from')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('delete')
                .setDescription('Delete a backup')
                .addStringOption(option =>
                    option.setName('backup_id')
                        .setDescription('Backup ID to delete')
                        .setRequired(true))),

    permissions: ['ADMINISTRATOR'],
    botPermissions: ['MANAGE_CHANNELS', 'MANAGE_ROLES'],
    cooldown: 60,

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'create') {
            await interaction.deferReply();

            const name = interaction.options.getString('name') || `Backup ${new Date().toLocaleString()}`;

            // Fetch all roles
            const roles = await interaction.guild.roles.fetch();
            const roleData = roles
                .filter(r => !r.managed && r.id !== interaction.guild.id) // Exclude @everyone
                .map(r => ({
                    id: r.id,
                    name: r.name,
                    color: r.color,
                    hoist: r.hoist,
                    icon: r.icon,
                    unicodeEmoji: r.unicodeEmoji,
                    position: r.position,
                    permissions: r.permissions.bitfield.toString(),
                    mentionable: r.mentionable,
                    managed: r.managed,
                }));

            // Fetch all channels
            const channels = await interaction.guild.channels.fetch();
            const channelData = channels.map(c => ({
                id: c.id,
                name: c.name,
                type: c.type.toString(),
                parentId: c.parentId,
                position: c.position,
                permissionOverwrites: c.permissionOverwrites?.cache.map(p => ({
                    id: p.id,
                    type: p.type,
                    allow: p.allow.bitfield.toString(),
                    deny: p.deny.bitfield.toString(),
                })) || [],
                topic: c.topic || null,
                nsfw: c.nsfw || false,
                rateLimitPerUser: c.rateLimitPerUser || 0,
                bitrate: c.bitrate || null,
                userLimit: c.userLimit || null,
            }));

            const backup = await Backup.createBackup(interaction.guild.id, {
                backupId: SecurityUtils.randomString(8),
                name,
                createdBy: interaction.user.id,
                guildName: interaction.guild.name,
                guildIcon: interaction.guild.iconURL(),
                guildBanner: interaction.guild.bannerURL(),
                roles: roleData,
                channels: channelData,
                afkChannelId: interaction.guild.afkChannelId,
                afkTimeout: interaction.guild.afkTimeout,
                systemChannelId: interaction.guild.systemChannelId,
                verificationLevel: interaction.guild.verificationLevel,
                defaultMessageNotifications: interaction.guild.defaultMessageNotifications,
                explicitContentFilter: interaction.guild.explicitContentFilter,
                roleCount: roleData.length,
                channelCount: channelData.length,
            });

            const embed = EmbedUtil.success(
                'Backup Created',
                `Server backup **${name}** has been created.`
            ).addFields(
                { name: 'Backup ID', value: `\`${backup.backupId}\``, inline: true },
                { name: 'Roles', value: `${roleData.length}`, inline: true },
                { name: 'Channels', value: `${channelData.length}`, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'list') {
            await interaction.deferReply();

            const backups = await Backup.getBackups(interaction.guild.id, 10);

            if (backups.length === 0) {
                return interaction.editReply({
                    embeds: [EmbedUtil.info('No Backups', 'No backups found. Use `/backup create` to create one.')],
                });
            }

            const embed = EmbedUtil.info(
                'Server Backups',
                `Found **${backups.length}** backup(s) for this server.`
            );

            backups.forEach((backup, index) => {
                embed.addFields({
                    name: `${index + 1}. ${backup.name}`,
                    value: `**ID:** \`${backup.backupId}\`\n` +
                           `**Roles:** ${backup.roleCount} | **Channels:** ${backup.channelCount}\n` +
                           `**Created:** <t:${Math.floor(backup.createdAt.getTime() / 1000)}:F>`,
                    inline: false,
                });
            });

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'restore') {
            const backupId = interaction.options.getString('backup_id');

            await interaction.deferReply();

            const backup = await Backup.findOne({ guildId: interaction.guild.id, backupId });

            if (!backup) {
                return interaction.editReply({
                    embeds: [EmbedUtil.error('Not Found', `Backup \`${backupId}\` not found.`)],
                });
            }

            // Restore roles
            for (const roleData of backup.roles) {
                try {
                    const existingRole = interaction.guild.roles.cache.get(roleData.id);
                    if (!existingRole) {
                        await interaction.guild.roles.create({
                            name: roleData.name,
                            color: roleData.color,
                            hoist: roleData.hoist,
                            permissions: BigInt(roleData.permissions),
                            mentionable: roleData.mentionable,
                            position: roleData.position,
                            reason: `Restore from backup ${backupId}`,
                        });
                    }
                } catch (e) {}
            }

            // Restore channels
            for (const channelData of backup.channels) {
                try {
                    const existingChannel = interaction.guild.channels.cache.get(channelData.id);
                    if (!existingChannel) {
                        await interaction.guild.channels.create({
                            name: channelData.name,
                            type: parseInt(channelData.type),
                            topic: channelData.topic,
                            nsfw: channelData.nsfw,
                            rateLimitPerUser: channelData.rateLimitPerUser,
                            bitrate: channelData.bitrate,
                            userLimit: channelData.userLimit,
                            permissionOverwrites: channelData.permissionOverwrites.map(p => ({
                                id: p.id,
                                type: p.type,
                                allow: BigInt(p.allow),
                                deny: BigInt(p.deny),
                            })),
                            reason: `Restore from backup ${backupId}`,
                        });
                    }
                } catch (e) {}
            }

            const embed = EmbedUtil.success(
                'Backup Restored',
                `Server has been restored from backup **${backup.name}**.`
            ).addFields(
                { name: 'Roles Restored', value: `${backup.roles.length}`, inline: true },
                { name: 'Channels Restored', value: `${backup.channels.length}`, inline: true },
            );

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'delete') {
            const backupId = interaction.options.getString('backup_id');

            const result = await Backup.deleteOne({ guildId: interaction.guild.id, backupId });

            if (result.deletedCount === 0) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Not Found', `Backup \`${backupId}\` not found.`)],
                    ephemeral: true,
                });
            }

            await interaction.reply({
                embeds: [EmbedUtil.success('Deleted', `Backup \`${backupId}\` has been deleted.`)],
            });
        }
    },
};
