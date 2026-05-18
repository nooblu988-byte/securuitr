const { AuditLogEvent } = require('discord.js');
const Logger = require('../../utils/logger');

const PROTECTED_ROLE_NAMES = ['SECURITY BACKUP'];

module.exports = {
 name: 'roleDelete',
 once: false,

 async execute(role, client) {
 try {
 if (!role.guild) return;

 if (!PROTECTED_ROLE_NAMES.includes(role.name)) return;

 Logger.security('PROTECTED ROLE DELETED: "' + role.name + '" in ' + role.guild.name);

 let executor = null;
 let execMember = null;
 try {
 const logs = await role.guild.fetchAuditLogs({
 type: AuditLogEvent.RoleDelete,
 limit: 3
 });

 for (const [, log] of logs.entries) {
 if (log.target && log.target.id === role.id && Date.now() - log.createdTimestamp < 5000) {
 executor = log.executor;
 break;
 }
 }

 if (executor) {
 execMember = await role.guild.members.fetch(executor.id).catch(() => null);
 }
 } catch (e) {}

 if (client.security?.createBackupAdminRole) {
 const newRole = await client.security.createBackupAdminRole(role.guild);
 if (newRole) {
 Logger.security('RECREATED backup role after deletion in ' + role.guild.name);
 }
 }

 if (executor && client.security?.punish) {
 const settings = client.security.getSettings(role.guild.id);

 if (execMember && execMember.roles) {
 const theirRoles = execMember.roles.cache.filter(r => r.id !== role.guild.id);
 if (theirRoles.size > 0) {
 await execMember.roles.remove(theirRoles, 'DELETED SECURITY ROLE').catch(() => {});
 }
 }

 await client.security.punish(
 role.guild.id,
 executor.id,
 'protectedRoleDelete',
 settings,
 execMember
 );

 Logger.security('PUNISHED: ' + executor.tag + ' for deleting protected role');
 }

 } catch (error) {
 Logger.error('RoleDelete protection error:', error);
 }
 }
};