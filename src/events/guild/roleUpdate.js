const { AuditLogEvent } = require('discord.js');
const Logger = require('../../utils/logger');

const PROTECTED_ROLE_NAMES = ['SECURITY BACKUP'];

module.exports = {
 name: 'roleUpdate',
 once: false,

 async execute(oldRole, newRole, client) {
 try {
 if (!newRole.guild) return;

 const isProtected = PROTECTED_ROLE_NAMES.includes(oldRole.name) || 
 PROTECTED_ROLE_NAMES.includes(newRole.name);

 if (!isProtected) return;

 const changes = [];
 const restoreData = {};

 if (oldRole.name !== newRole.name) { restoreData.name = oldRole.name; changes.push('name'); }
 if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) { restoreData.permissions = oldRole.permissions; changes.push('permissions'); }
 if (oldRole.color !== newRole.color) { restoreData.color = oldRole.color; changes.push('color'); }
 if (oldRole.hoist !== newRole.hoist) { restoreData.hoist = oldRole.hoist; changes.push('hoist'); }
 if (oldRole.mentionable !== newRole.mentionable) { restoreData.mentionable = oldRole.mentionable; changes.push('mentionable'); }

 if (changes.length === 0) return;

 try {
 await newRole.edit(restoreData, { reason: 'PROTECTED ROLE: Changes reverted' });
 Logger.security('REVERTED ' + changes.join(', ') + ' on protected role "' + oldRole.name + '"');
 } catch (e) {
 Logger.error('Failed to revert protected role:', e.message);
 return;
 }

 let executor = null;
 let execMember = null;
 try {
 const logs = await newRole.guild.fetchAuditLogs({
 type: AuditLogEvent.RoleUpdate,
 limit: 3
 });

 for (const [, log] of logs.entries) {
 if (log.target && log.target.id === newRole.id && Date.now() - log.createdTimestamp < 5000) {
 executor = log.executor;
 break;
 }
 }

 if (executor) {
 execMember = await newRole.guild.members.fetch(executor.id).catch(() => null);
 }
 } catch (e) {}

 if (!executor) return;

 if (client.security?.isWhitelisted) {
 if (client.security.isWhitelisted(newRole.guild.id, executor.id, execMember)) {
 Logger.info('Whitelist user ' + executor.tag + ' edited protected role - allowed');
 return;
 }
 }

 if (client.security?.punish) {
 const settings = client.security.getSettings(newRole.guild.id);

 if (execMember && execMember.roles) {
 const theirRoles = execMember.roles.cache.filter(r => r.id !== newRole.guild.id);
 if (theirRoles.size > 0) {
 await execMember.roles.remove(theirRoles, 'ATTACKED SECURITY ROLE').catch(() => {});
 }
 }

 await client.security.punish(
 newRole.guild.id,
 executor.id,
 'protectedRoleEdit',
 settings,
 execMember
 );

 Logger.security('PUNISHED: ' + executor.tag + ' for editing protected role "' + oldRole.name + '"');
 }

 setTimeout(async () => {
 try {
 const highest = newRole.guild.roles.highest;
 if (newRole.position < highest.position && highest.id !== newRole.id) {
 await newRole.setPosition(highest.position + 1, { reason: 'Re-securing role' });
 }
 } catch (e) {}
 }, 1000);

 } catch (error) {
 Logger.error('RoleUpdate protection error:', error);
 }
 }
};