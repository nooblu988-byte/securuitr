/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ CATEGORY DELETE EVENT v2.0 — INSTANT PROTECTION             ║
 * ║ Restores category + all channels inside                     ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { AuditLogEvent, ChannelType } = require('discord.js');
const Logger = require('../../utils/logger');

module.exports = {
  name: 'channelDelete',
  once: false,
  async execute(channel, client) {
    if (!channel.guild) return;
    if (!client.security) return;
    if (channel.type !== ChannelType.GuildCategory) return;

    const guild = channel.guild;
    const guildId = guild.id;

    try {
      const settings = client.security.getSettings?.(guildId);
      if (!settings) return;

      // If anti-nuke OFF, create backup admin role
      if (!settings.antiNukeEnabled) {
        Logger.warn('Anti-Nuke OFF — Creating backup admin role');
        if (client.security.createBackupAdminRole) {
          await client.security.createBackupAdminRole(guild);
        }
        return;
      }

      // Get executor
      let executor = null;
      let retries = 3;

      while (retries > 0 && !executor) {
        try {
          const logs = await guild.fetchAuditLogs({ 
            type: AuditLogEvent.ChannelDelete, 
            limit: 5 
          });

          const entry = logs.entries.find(e => 
            e.target?.id === channel.id && 
            Date.now() - e.createdTimestamp < 5000
          );

          if (entry?.executor) {
            executor = entry.executor;
            break;
          }
        } catch (e) {}

        retries--;
        if (retries > 0) await new Promise(r => setTimeout(r, 500));
      }

      if (!executor) return;

      const execMember = await guild.members.fetch(executor.id).catch(() => null);
      if (client.security.isWhitelisted?.(guildId, executor.id, execMember)) return;

      // Get all channels in category BEFORE delete
      const channelsInCategory = [];
      for (const [, ch] of guild.channels.cache) {
        if (ch.parentId === channel.id) {
          channelsInCategory.push({
            name: ch.name,
            type: ch.type,
            position: ch.position,
            permissionOverwrites: ch.permissionOverwrites?.cache.map(p => ({
              id: p.id,
              type: p.type,
              allow: p.allow.bitfield.toString(),
              deny: p.deny.bitfield.toString()
            })) || [],
            topic: ch.topic,
            nsfw: ch.nsfw,
            bitrate: ch.bitrate,
            userLimit: ch.userLimit,
            rateLimitPerUser: ch.rateLimitPerUser,
          });
        }
      }

      Logger.security('⚡ CATEGORY DELETE: "' + channel.name + '" by ' + executor.tag);

      // INSTANT PUNISH
      const punishResult = await client.security.punish?.(
        guildId, executor.id, 'categoryDelete', settings, execMember
      );

      if (punishResult?.success) {
        Logger.security('⚡ PUNISHED: ' + executor.tag);
      }

      // INSTANT RESTORE CATEGORY + ALL CHANNELS
      setTimeout(async () => {
        try {
          // Restore category first
          const restoredCategory = await guild.channels.create({
            name: channel.name,
            type: ChannelType.GuildCategory,
            position: channel.position,
            permissionOverwrites: channel.permissionOverwrites?.cache.map(p => ({
              id: p.id,
              type: p.type,
              allow: p.allow.bitfield.toString(),
              deny: p.deny.bitfield.toString()
            })) || [],
            reason: '⚡ AUTO-RESTORED'
          });

          // Restore all channels
          for (const chData of channelsInCategory) {
            await guild.channels.create({
              name: chData.name,
              type: chData.type,
              parent: restoredCategory,
              position: chData.position,
              permissionOverwrites: chData.permissionOverwrites || [],
              topic: chData.topic,
              nsfw: chData.nsfw,
              bitrate: chData.bitrate,
              userLimit: chData.userLimit,
              rateLimitPerUser: chData.rateLimitPerUser,
              reason: '⚡ AUTO-RESTORED'
            });
          }

          Logger.security('🔄 RESTORED: Category "' + channel.name + '" + ' + channelsInCategory.length + ' channels');
        } catch (e) {
          Logger.error('Failed to restore category:', e.message);
        }
      }, 500);

    } catch (error) {
      Logger.error('CategoryDelete event error:', error.message);
    }
  },
};
