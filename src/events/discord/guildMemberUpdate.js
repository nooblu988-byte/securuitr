/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ GUILD MEMBER UPDATE EVENT v3.0 - FIXED                         ║
 * ║ Detects: Role assignments + Dangerous perms + Nickname        ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { AuditLogEvent, PermissionFlagsBits } = require('discord.js');
const Logger = require('../../utils/logger');
const { PermissionUtil } = require('../../utils/permissionCheck');
const { EmbedUtil } = require('../../utils/embedBuilder');
const { EventMonitor } = require('../../security/eventMonitor');

module.exports = {
  name: 'guildMemberUpdate',
  once: false,
  async execute(oldMember, newMember, client) {
    if (!client.security) return;

    const monitor = EventMonitor.getInstance(client);

    // ===== ROLE ASSIGN PROTECTION =====
    // Check if roles were added (someone gave a role to this user)
    if (newMember.roles.cache.size > oldMember.roles.cache.size) {
      await monitor.onGuildMemberUpdateRole(oldMember, newMember);
    }

    // ===== NICKNAME CHANGE PROTECTION =====
    if (oldMember.nickname !== newMember.nickname) {
      await monitor.onGuildMemberUpdate(oldMember, newMember);
    }

    // ===== DANGEROUS PERMISSION DETECTION (Log only, action in roleUpdate) =====
    if (oldMember.roles.cache.size === newMember.roles.cache.size) return;

    const newRoles = newMember.roles.cache.filter(role => !oldMember.roles.cache.has(role.id));

    for (const role of newRoles.values()) {
      const dangerous = PermissionUtil.getDangerousPermissions(role.permissions);

      if (dangerous.length > 0) {
        try {
          const settings = await client.security.getSettings(newMember.guild.id);
          if (settings.securityLogChannelId) {
            const channel = await newMember.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
            if (channel) {
              const embed = EmbedUtil.security(
                'Dangerous Permission Granted',
                `**User:** ${newMember.user.tag} (${newMember.id})\n` +
                `**Role:** ${role.name}\n` +
                `**Dangerous Permissions:** ${dangerous.join(', ')}`,
                [
                  { name: 'Action Required', value: 'Review if intentional', inline: true },
                  { name: 'Severity', value: dangerous.includes('Administrator') ? 'CRITICAL' : 'HIGH', inline: true },
                ]
              );
              await channel.send({ embeds: [embed] }).catch(() => {});
            }
          }
        } catch (e) {}
      }
    }
  },
};
