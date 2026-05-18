/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ ROLE DELETE EVENT v2.0 — WITH LOCKED ROLE AUTO-RESTORE      ║
 * ║ Detects unauthorized role deletions + restores locked roles   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const Logger = require('../../utils/logger');
const { EventMonitor } = require('../../security/eventMonitor');
const GuildSettings = require('../../models/GuildSettings');

module.exports = {
  name: 'roleDelete',
  once: false,
  async execute(role, client) {
    if (!client.security) return;

    const monitor = new EventMonitor(client);
    await monitor.onRoleDelete(role);

    // 🔒 LOCKED ROLE AUTO-RESTORE — Check if this was a locked role
    try {
      const settings = await GuildSettings.findOne({ guildId: role.guild.id }).lean();
      if (settings?.lockedRoles) {
        const lockData = settings.lockedRoles.find(lr => lr.roleId === role.id);

        if (lockData) {
          Logger.security(`🔒 LOCKED ROLE DELETED: "${lockData.name}" — Initiating auto-restore...`);

          try {
            // Restore the locked role with exact snapshot
            const restoredRole = await role.guild.roles.create({
              name: lockData.name,
              color: lockData.color,
              permissions: BigInt(lockData.permissions),
              hoist: lockData.hoist,
              mentionable: lockData.mentionable,
              reason: '🔒 Auto-restore: Locked role was deleted by unauthorized user'
            });

            // Update DB with new role ID
            await GuildSettings.updateOne(
              { guildId: role.guild.id, 'lockedRoles.roleId': role.id },
              { 
                $set: { 
                  'lockedRoles.$.roleId': restoredRole.id,
                  'lockedRoles.$.name': restoredRole.name // update name if changed during restore
                } 
              }
            );

            // Update in-memory lock
            if (client.security?.unlockRole && client.security?.lockRole) {
              client.security.unlockRole(role.id);
              client.security.lockRole(restoredRole.id);
            }

            // Log to security channel
            if (settings.securityLogChannelId) {
              const logChannel = await role.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
              if (logChannel) {
                const { EmbedUtil } = require('../../utils/embedBuilder');
                const embed = EmbedUtil.security(
                  '🔒 Locked Role Auto-Restored',
                  `A protected role was deleted and has been automatically restored.`
                ).addFields(
                  { name: 'Original Role', value: `${lockData.name} (ID: ${role.id})`, inline: true },
                  { name: 'Restored Role', value: `<@&${restoredRole.id}> (ID: ${restoredRole.id})`, inline: true },
                  { name: 'Locked By', value: `<@${lockData.lockedBy}>`, inline: true },
                  { name: 'Action', value: 'Role was deleted → Auto-restored with original permissions', inline: false }
                );
                await logChannel.send({ embeds: [embed] }).catch(() => {});
              }
            }

            Logger.security(`🔒 AUTO-RESTORED LOCKED ROLE: "${lockData.name}" -> new ID ${restoredRole.id}`);
          } catch (restoreError) {
            Logger.error(`Failed to auto-restore locked role ${role.id}:`, restoreError);
          }

          return; // Skip normal auto-restore since we handled locked role
        }
      }

      // Normal auto-restore for non-locked roles (if enabled)
      if (settings?.autoRestore) {
        const Backup = require('../../models/Backup');
        const latestBackup = await Backup.getLatestBackup(role.guild.id);
        if (latestBackup) {
          const backupRole = latestBackup.roles.find(r => r.id === role.id);
          if (backupRole && !backupRole.managed) {
            await role.guild.roles.create({
              name: backupRole.name,
              color: backupRole.color,
              hoist: backupRole.hoist,
              permissions: BigInt(backupRole.permissions),
              mentionable: backupRole.mentionable,
              position: backupRole.position,
              reason: 'Auto-restore: Role was deleted',
            });
            Logger.info(`🔄 Auto-restored role ${backupRole.name} in ${role.guild.name}`);
          }
        }
      }
    } catch (error) {
      Logger.error('Failed in roleDelete event:', error);
    }
  },
};
