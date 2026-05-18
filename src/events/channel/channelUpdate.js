const { AuditLogEvent } = require('discord.js');
const Logger = require('../../utils/logger');

module.exports = {
 name: 'channelUpdate',
 once: false,

 async execute(oldChannel, newChannel, client) {
 try {
 if (!newChannel.guild) return;

 const criticalChanges = [];

 if (oldChannel.name !== newChannel.name) criticalChanges.push('name');
 if (oldChannel.parentId !== newChannel.parentId) criticalChanges.push('category');
 if (oldChannel.permissionOverwrites?.cache?.size !== newChannel.permissionOverwrites?.cache?.size) {
 criticalChanges.push('permissions');
 }

 if (criticalChanges.length === 0) return;

 const entry = await newChannel.guild.fetchAuditLogs({
 type: AuditLogEvent.ChannelUpdate,
 limit: 3
 }).catch(() => null);

 if (!entry) return;

 const executor = entry.entries.find(e => 
 e.target?.id === newChannel.id && 
 Date.now() - e.createdTimestamp < 5000
 )?.executor;

 if (!executor) return;

 if (client.security?.isWhitelisted(newChannel.guild.id, executor.id)) return;

 const settings = client.security?.getSettings(newChannel.guild.id);
 if (!settings?.antiNukeEnabled) return;

 try {
 await newChannel.edit({
 name: oldChannel.name,
 parent: oldChannel.parentId,
 permissionOverwrites: oldChannel.permissionOverwrites?.cache?.map(p => ({
 id: p.id,
 allow: p.allow.bitfield,
 deny: p.deny.bitfield
 })) || []
 }, { reason: 'PROTECTED CHANNEL: Changes reverted' });

 Logger.security('REVERTED channel changes on "' + oldChannel.name + '"');
 } catch (e) {
 Logger.error('Failed to revert channel:', e.message);
 return;
 }

 const execMember = await newChannel.guild.members.fetch(executor.id).catch(() => null);
 await client.security?.punish(newChannel.guild.id, executor.id, 'channelEdit', settings, execMember);
 Logger.security('PUNISHED: ' + executor.tag + ' for editing protected channel');

 } catch (error) {
 Logger.error('channelUpdate protection error:', error);
 }
 }
};