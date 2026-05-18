const { AuditLogEvent } = require('discord.js');
const Logger = require('../../utils/logger');

module.exports = {
 name: 'guildUpdate',
 once: false,

 async execute(oldGuild, newGuild, client) {
 try {
 if (oldGuild.ownerId !== newGuild.ownerId) {
 Logger.security('OWNER CHANGE in ' + newGuild.name + ': ' + oldGuild.ownerId + ' -> ' + newGuild.ownerId);

 let executor = null;
 try {
 const logs = await newGuild.fetchAuditLogs({
 type: AuditLogEvent.GuildUpdate,
 limit: 3
 });
 const entry = logs.entries.first();
 if (entry && entry.executor && Date.now() - entry.createdTimestamp < 10000) {
 executor = entry.executor;
 }
 } catch (e) {}

 if (executor && client.security?.punish) {
 const settings = client.security.getSettings(newGuild.id);
 const execMember = await newGuild.members.fetch(executor.id).catch(() => null);

 if (execMember && !client.security.isWhitelisted(newGuild.id, executor.id, execMember)) {
 await client.security.punish(newGuild.id, executor.id, 'ownershipTransfer', settings, execMember);
 }
 }
 }

 setTimeout(async () => {
 if (client.security?.ensureBotRoleTop) {
 await client.security.ensureBotRoleTop(newGuild).catch(() => {});
 }
 }, 2000);

 } catch (error) {
 Logger.error('GuildUpdate error:', error);
 }
 }
};