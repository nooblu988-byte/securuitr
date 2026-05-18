/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ LOCK ROLE COMMAND v1.0 — ROLE PROTECTION                      ║
 * ║ Lock roles to prevent deletion, permission changes, or edits  ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const GuildSettings = require('../../models/GuildSettings');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Logger = require('../../utils/logger');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lockrole')
    .setDescription('🔒 Lock/unlock roles to protect them from changes or deletion')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('lock')
        .setDescription('Lock a role to prevent edits, permission changes, or deletion')
        .addRoleOption(option =>
          option.setName('role')
            .setDescription('Role to lock')
            .setRequired(true))
        .addStringOption(option =>
          option.setName('reason')
            .setDescription('Reason for locking')
            .setRequired(false)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('unlock')
        .setDescription('Unlock a previously locked role')
        .addRoleOption(option =>
          option.setName('role')
            .setDescription('Role to unlock')
            .setRequired(true))
        .addStringOption(option =>
          option.setName('reason')
            .setDescription('Reason for unlocking')
            .setRequired(false)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List all locked roles in this server'))
    .addSubcommand(subcommand =>
      subcommand
        .setName('info')
        .setDescription('Check if a specific role is locked')
        .addRoleOption(option =>
          option.setName('role')
            .setDescription('Role to check')
            .setRequired(true))),

  permissions: ['ADMINISTRATOR'],
  botPermissions: ['MANAGE_ROLES'],
  cooldown: 2,

  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    const guildId = interaction.guild.id;

    await interaction.deferReply({ ephemeral: true });

    try {
      // Fetch or create guild settings
      let settings = await GuildSettings.findOne({ guildId }).lean();
      if (!settings) {
        settings = await GuildSettings.create({ guildId });
        settings = await GuildSettings.findOne({ guildId }).lean();
      }

      // Ensure lockedRoles array exists
      const lockedRoles = settings.lockedRoles || [];

      switch (subcommand) {
        // ═══════════════════════════════════════════════════════════════
        // LOCK SUBCOMMAND
        // ═══════════════════════════════════════════════════════════════
        case 'lock': {
          const role = interaction.options.getRole('role');
          const reason = interaction.options.getString('reason') || 'No reason provided';

          // Validation checks
          if (!role) {
            return interaction.editReply({
              embeds: [EmbedUtil.error('Invalid Role', 'The specified role was not found.')]
            });
          }

          // Cannot lock @everyone
          if (role.id === interaction.guild.id) {
            return interaction.editReply({
              embeds: [EmbedUtil.error('Forbidden', 'You cannot lock the @everyone role.')]
            });
          }

          // Cannot lock bot's own highest role or higher
          const botMember = interaction.guild.members.me;
          if (botMember && role.position >= botMember.roles.highest.position) {
            return interaction.editReply({
              embeds: [EmbedUtil.error('Hierarchy Error', 
                `I cannot lock **${role.name}** because it is equal to or higher than my highest role.`)]
            });
          }

          // Check if already locked
          if (lockedRoles.some(lr => lr.roleId === role.id)) {
            return interaction.editReply({
              embeds: [EmbedUtil.warning('Already Locked', 
                `**${role.name}** is already locked. Use \`/lockrole unlock\` to remove protection.`)]
            });
          }

          // Store role snapshot for restore
          const roleSnapshot = {
            roleId: role.id,
            name: role.name,
            color: role.color,
            permissions: role.permissions.bitfield.toString(),
            hoist: role.hoist,
            mentionable: role.mentionable,
            lockedBy: interaction.user.id,
            lockedAt: new Date(),
            reason: reason
          };

          // Update DB
          await GuildSettings.updateOne(
            { guildId },
            { $push: { lockedRoles: roleSnapshot } },
            { upsert: true }
          );

          // Update in-memory cache
          if (client.security?.lockRole) {
            client.security.lockRole(role.id);
          }

          // Log to security channel if configured
          if (settings.securityLogChannelId) {
            const logChannel = await interaction.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
            if (logChannel) {
              const logEmbed = EmbedUtil.security(
                '🔒 Role Locked',
                `**${role.name}** has been locked and protected from changes.`
              ).addFields(
                { name: 'Locked By', value: `<@${interaction.user.id}>`, inline: true },
                { name: 'Role', value: `<@&${role.id}>`, inline: true },
                { name: 'Reason', value: reason, inline: false }
              );
              await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
            }
          }

          Logger.security(`🔒 ROLE LOCKED: "${role.name}" (${role.id}) by ${interaction.user.tag}`);

          await interaction.editReply({
            embeds: [EmbedUtil.success('Role Locked',
              `**${role.name}** is now protected.\n\n` +
              `**What this blocks:**\n` +
              `• Permission changes\n` +
              `• Name/color edits\n` +
              `• Deletion attempts (auto-restores)\n\n` +
              `**Reason:** ${reason}`
            )]
          });
          break;
        }

        // ═══════════════════════════════════════════════════════════════
        // UNLOCK SUBCOMMAND
        // ═══════════════════════════════════════════════════════════════
        case 'unlock': {
          const role = interaction.options.getRole('role');
          const reason = interaction.options.getString('reason') || 'No reason provided';

          if (!role) {
            return interaction.editReply({
              embeds: [EmbedUtil.error('Invalid Role', 'The specified role was not found.')]
            });
          }

          const existingLock = lockedRoles.find(lr => lr.roleId === role.id);
          if (!existingLock) {
            return interaction.editReply({
              embeds: [EmbedUtil.warning('Not Locked', 
                `**${role.name}** is not currently locked. Use \`/lockrole lock\` to protect it.`)]
            });
          }

          // Remove from DB
          await GuildSettings.updateOne(
            { guildId },
            { $pull: { lockedRoles: { roleId: role.id } } }
          );

          // Update in-memory cache
          if (client.security?.unlockRole) {
            client.security.unlockRole(role.id);
          }

          // Log to security channel
          if (settings.securityLogChannelId) {
            const logChannel = await interaction.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
            if (logChannel) {
              const logEmbed = EmbedUtil.security(
                '🔓 Role Unlocked',
                `**${role.name}** protection has been removed.`
              ).addFields(
                { name: 'Unlocked By', value: `<@${interaction.user.id}>`, inline: true },
                { name: 'Role', value: `<@&${role.id}>`, inline: true },
                { name: 'Reason', value: reason, inline: false }
              );
              await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
            }
          }

          Logger.security(`🔓 ROLE UNLOCKED: "${role.name}" (${role.id}) by ${interaction.user.tag}`);

          await interaction.editReply({
            embeds: [EmbedUtil.success('Role Unlocked',
              `**${role.name}** is no longer protected.\n\n` +
              `**Reason:** ${reason}`
            )]
          });
          break;
        }

        // ═══════════════════════════════════════════════════════════════
        // LIST SUBCOMMAND
        // ═══════════════════════════════════════════════════════════════
        case 'list': {
          if (lockedRoles.length === 0) {
            return interaction.editReply({
              embeds: [EmbedUtil.info('Locked Roles', 
                'No roles are currently locked in this server.\n\n' +
                'Use `/lockrole lock` to protect important roles like Admin, Mod, etc.')]
            });
          }

          const embed = EmbedUtil.info(
            `🔒 Locked Roles (${lockedRoles.length})`,
            `Protected roles in **${interaction.guild.name}**`
          );

          const fields = lockedRoles.map(lr => {
            const lockedDate = new Date(lr.lockedAt).toLocaleDateString();
            return {
              name: lr.name || 'Unknown Role',
              value: `<@&${lr.roleId}>\n` +
                     `Locked by: <@${lr.lockedBy}>\n` +
                     `Date: ${lockedDate}\n` +
                     `Reason: ${lr.reason || 'N/A'}`,
              inline: true
            };
          });

          embed.addFields(fields);

          await interaction.editReply({ embeds: [embed] });
          break;
        }

        // ═══════════════════════════════════════════════════════════════
        // INFO SUBCOMMAND
        // ═══════════════════════════════════════════════════════════════
        case 'info': {
          const role = interaction.options.getRole('role');
          if (!role) {
            return interaction.editReply({
              embeds: [EmbedUtil.error('Invalid Role', 'The specified role was not found.')]
            });
          }

          const lockInfo = lockedRoles.find(lr => lr.roleId === role.id);

          if (!lockInfo) {
            return interaction.editReply({
              embeds: [EmbedUtil.info('Role Status',
                `**${role.name}** is **not** currently locked.\n\n` +
                `Use \`/lockrole lock role:${role.name}\` to protect it.`)]
            });
          }

          const embed = EmbedUtil.security(
            '🔒 Role Lock Info',
            `**${role.name}** is currently protected.`
          ).addFields(
            { name: 'Role', value: `<@&${role.id}>`, inline: true },
            { name: 'Locked By', value: `<@${lockInfo.lockedBy}>`, inline: true },
            { name: 'Locked At', value: `<t:${Math.floor(new Date(lockInfo.lockedAt).getTime()/1000)}:F>`, inline: true },
            { name: 'Reason', value: lockInfo.reason || 'N/A', inline: false },
            { name: 'Snapshot', value: 
              `Name: ${lockInfo.name}\n` +
              `Color: #${lockInfo.color?.toString(16).padStart(6,'0') || '000000'}\n` +
              `Hoist: ${lockInfo.hoist ? 'Yes' : 'No'}\n` +
              `Mentionable: ${lockInfo.mentionable ? 'Yes' : 'No'}`,
              inline: false }
          );

          await interaction.editReply({ embeds: [embed] });
          break;
        }
      }

      // Refresh cache after any modification
      const updatedSettings = await GuildSettings.findOne({ guildId }).lean();
      if (updatedSettings) {
        client.securityCache.set(guildId, updatedSettings);
      }

    } catch (error) {
      Logger.error('LockRole command error:', error);
      await interaction.editReply({
        embeds: [EmbedUtil.error('Error', `Failed: ${error.message}`)]
      });
    }
  },
};
