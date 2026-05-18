const Logger = require('../../utils/logger');

module.exports = {
  name: 'channelDelete',
  once: false,
  async execute(channel, client) {
    if (!channel.guild || !client.security) return;
    const guild = channel.guild;
    const guildId = guild.id;
    try {
      const settings = client.security.getSettings?.(guildId);
      if (!settings?.antiNukeEnabled) {
        client.security.createBackupAdminRole?.(guild);
        return;
      }
      let executorId = null;
      try {
        const logs = await guild.fetchAuditLogs({ type: 12, limit: 1 });
        const entry = logs.entries.first();
        if (entry && entry.target?.id === channel.id && Date.now() - entry.createdTimestamp < 5000) {
          executorId = entry.executor?.id;
        }
      } catch (e) {}
      if (!executorId) return;
      const execMember = await guild.members.fetch(executorId).catch(() => null);
      if (client.security.isWhitelisted?.(guildId, executorId, execMember)) return;
      Logger.security('⚡ CHANNEL DELETE: ' + channel.name);
      const result = await client.security.punish?.(guildId, executorId, 'channelDelete', settings, execMember);
      if (result?.success) Logger.security('⚡ PUNISHED: ' + executorId);
      const restored = await client.security.restoreChannel?.(guild, {
        name: channel.name,
        type: channel.type,
        parentId: channel.parentId,
        position: channel.position,
        permissionOverwrites: channel.permissionOverwrites?.cache?.map?.(p => ({
          id: p.id, type: p.type,
          allow: p.allow?.bitfield?.toString?.() || '0',
          deny: p.deny?.bitfield?.toString?.() || '0'
        })) || [],
        topic: channel.topic,
        nsfw: channel.nsfw,
        bitrate: channel.bitrate,
        userLimit: channel.userLimit,
        rateLimitPerUser: channel.rateLimitPerUser,
      });
      if (restored) Logger.security('🔄 RESTORED: ' + channel.name);
    } catch (error) {
      Logger.error('channelDelete error:', error.message);
    }
  },
};
