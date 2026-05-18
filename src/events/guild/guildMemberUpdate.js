const { AuditLogEvent } = require('discord.js');
const { EventMonitor } = require('../../security/eventMonitor');
const Logger = require('../../utils/logger');

module.exports = {
 name: 'guildMemberUpdate',
 once: false,

 async execute(oldMember, newMember, client) {
 try {
 if (newMember.id === newMember.guild.members.me?.id) {
 const removedRoles = oldMember.roles.cache.filter(r => !newMember.roles.cache.has(r.id));

 if (removedRoles.size > 0) {
 Logger.security('ROLE REMOVED FROM BOT in ' + newMember.guild.name + ': ' + removedRoles.map(r => r.name).join(', '));

 let executor = null;
 let execMember = null;
 try {
 const logs = await newMember.guild.fetchAuditLogs({
 type: AuditLogEvent.MemberRoleUpdate,
 limit: 5
 });

 for (const [, log] of logs.entries) {
 if (log.target && log.target.id === newMember.id && Date.now() - log.createdTimestamp < 5000) {
 executor = log.executor;
 break;
 }
 }

 if (executor) {
 execMember = await newMember.guild.members.fetch(executor.id).catch(() => null);
 }
 } catch (e) {}

 if (executor && client.security?.isWhitelisted) {
 if (client.security.isWhitelisted(newMember.guild.id, executor.id, execMember)) {
 Logger.info('Whitelist user ' + executor.tag + ' removed role from bot - allowed');
 } else {
 const settings = client.security.getSettings(newMember.guild.id);

 if (execMember && execMember.roles) {
 const theirRoles = execMember.roles.cache.filter(r => r.id !== newMember.guild.id);
 if (theirRoles.size > 0) {
 await execMember.roles.remove(theirRoles, 'ATTACKED BOT').catch(() => {});
 }
 }

 await client.security.punish(
 newMember.guild.id,
 executor.id,
 'botRoleRemove',
 settings,
 execMember
 );

 Logger.security('PUNISHED: ' + executor.tag + ' for removing bot roles');
 }
 }

 const rolesToReAdd = removedRoles.filter(r => r.id !== newMember.guild.id);
 for (const [, role] of rolesToReAdd) {
 try {
 await newMember.roles.add(role, 'AUTO-RESTORE: Bot role protection').catch(() => {});
 Logger.security('RESTORED role "' + role.name + '" to bot');
 } catch (e) {
 Logger.error('Failed to restore role ' + role.name + ':', e.message);
 }
 }

 if (client.security?.ensureBotRoleTop) {
 setTimeout(() => {
 client.security.ensureBotRoleTop(newMember.guild).catch(() => {});
 }, 1000);
 }
 }
 }

 const monitor = EventMonitor.getInstance(client);
 await monitor.onGuildMemberUpdate(oldMember, newMember);

 } catch (error) {
 Logger.error('GuildMemberUpdate event error:', error);
 }
 }
};