const { AuditLogEvent, ChannelType, PermissionFlagsBits } = require('discord.js');
const Logger = require('../utils/logger');

let monitorInstance = null;
const auditCache = new Map();
const AUDIT_TTL = 100;

const DANGEROUS_PERMS = [
 PermissionFlagsBits.Administrator,
 PermissionFlagsBits.ManageGuild,
 PermissionFlagsBits.ManageChannels,
 PermissionFlagsBits.ManageRoles,
 PermissionFlagsBits.BanMembers,
 PermissionFlagsBits.KickMembers,
 PermissionFlagsBits.ManageWebhooks,
 PermissionFlagsBits.MentionEveryone,
 PermissionFlagsBits.ManageMessages,
 PermissionFlagsBits.ModerateMembers,
];

class EventMonitor {
 constructor(client) {
 this.client = client;
 }

 static getInstance(client) {
 if (!monitorInstance) monitorInstance = new EventMonitor(client);
 return monitorInstance;
 }

 async getAuditLog(guild, actionType, targetId = null, maxAge = 500) {
 const key = guild.id + ':' + actionType + ':' + (targetId || 'any');
 const cached = auditCache.get(key);
 if (cached && Date.now() - cached.ts < AUDIT_TTL) {
 if (targetId && cached.entry.target?.id !== targetId) return null;
 if (Date.now() - cached.entry.createdTimestamp > maxAge) {
 auditCache.delete(key);
 return null;
 }
 return cached.entry;
 }
 try {
 const logs = await guild.fetchAuditLogs({ type: actionType, limit: 3 });
 let entry = null;
 for (const [, log] of logs.entries) {
 if (Date.now() - log.createdTimestamp > maxAge) continue;
 if (targetId && log.target?.id !== targetId) continue;
 entry = log;
 break;
 }
 if (entry) auditCache.set(key, { entry, ts: Date.now() });
 return entry;
 } catch (e) { return null; }
 }

 async onChannelCreate(channel) {
 if (!channel.guild) return;
 const entry = await this.getAuditLog(channel.guild, AuditLogEvent.ChannelCreate, channel.id, 500);
 const executorId = entry?.executor?.id || 'unknown';
 if (this.client.security?.protectChannel) {
 await this.client.security.protectChannel(channel, 'channelCreate', executorId);
 }
 }

 async onChannelDelete(channel) {
 if (!channel.guild) return;

 const entry = await this.getAuditLog(channel.guild, AuditLogEvent.ChannelDelete, channel.id, 500);
 if (!entry?.executor) return;

 const executor = entry.executor;
 const member = await channel.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(channel.guild.id, executor.id, member)) return;

 const settings = this.client.security.getSettings(channel.guild.id);
 if (!settings?.antiNukeEnabled) {
 if (this.client.security?.createBackupAdminRole) {
 await this.client.security.createBackupAdminRole(channel.guild);
 }
 return;
 }

 await this.client.security.punish(channel.guild.id, executor.id, 'channelDelete', settings, member).catch(() => {});

 const data = {
 name: channel.name,
 type: channel.type,
 parentId: channel.parentId,
 position: channel.position,
 permissionOverwrites: channel.permissionOverwrites?.cache.map(p => ({
 id: p.id,
 type: p.type,
 allow: p.allow.bitfield.toString(),
 deny: p.deny.bitfield.toString()
 })) || [],
 topic: channel.topic,
 nsfw: channel.nsfw,
 bitrate: channel.bitrate,
 userLimit: channel.userLimit,
 rateLimitPerUser: channel.rateLimitPerUser,
 };

 setTimeout(async () => {
 try {
 const restored = await this.client.security.restoreChannel(channel.guild, data);
 if (restored) {
 Logger.security('RESTORED: Channel "' + channel.name + '"');
 }
 } catch (e) {
 Logger.error('Failed to restore channel:', e.message);
 }
 }, 500);

 Logger.security('PUNISHED + RESTORING: Channel delete by ' + executor.tag);
 }

 async onChannelDeleteCategory(category) {
 if (!category.guild) return;
 if (category.type !== ChannelType.GuildCategory) return;

 const entry = await this.getAuditLog(category.guild, AuditLogEvent.ChannelDelete, category.id, 500);
 if (!entry?.executor) return;

 const executor = entry.executor;
 const member = await category.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(category.guild.id, executor.id, member)) return;

 const settings = this.client.security.getSettings(category.guild.id);
 if (!settings?.antiNukeEnabled) {
 if (this.client.security?.createBackupAdminRole) {
 await this.client.security.createBackupAdminRole(category.guild);
 }
 return;
 }

 const channelsInCategory = category.guild.channels.cache.filter(c => c.parentId === category.id);

 await this.client.security.punish(category.guild.id, executor.id, 'categoryDelete', settings, member).catch(() => {});

 setTimeout(async () => {
 try {
 const restoredCategory = await category.guild.channels.create({
 name: category.name,
 type: ChannelType.GuildCategory,
 position: category.position,
 permissionOverwrites: category.permissionOverwrites?.cache.map(p => ({
 id: p.id,
 type: p.type,
 allow: p.allow.bitfield.toString(),
 deny: p.deny.bitfield.toString()
 })) || [],
 reason: 'CATEGORY RESTORED'
 });

 for (const [, ch] of channelsInCategory) {
 await category.guild.channels.create({
 name: ch.name,
 type: ch.type,
 parent: restoredCategory,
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
 reason: 'CHANNEL RESTORED'
 });
 }

 Logger.security('RESTORED: Category "' + category.name + '" + ' + channelsInCategory.size + ' channels');
 } catch (e) {
 Logger.error('Failed to restore category:', e.message);
 }
 }, 500);

 Logger.security('PUNISHED + RESTORING: Category delete by ' + executor.tag);
 }

 async onRoleCreate(role) {
 if (!role.guild) return;
 const entry = await this.getAuditLog(role.guild, AuditLogEvent.RoleCreate, role.id, 500);
 const executorId = entry?.executor?.id || 'unknown';
 if (this.client.security?.protectRole) {
 await this.client.security.protectRole(role, 'roleCreate', executorId);
 }
 }

 async onRoleDelete(role) {
 const entry = await this.getAuditLog(role.guild, AuditLogEvent.RoleDelete, role.id, 500);
 if (!entry?.executor) return;
 const member = await role.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(role.guild.id, entry.executor.id, member)) return;
 const settings = this.client.security.getSettings(role.guild.id);
 await this.client.security.punish(role.guild.id, entry.executor.id, 'roleDelete', settings, member).catch(() => {});
 Logger.security('BLOCKED: Role delete by ' + entry.executor.tag);
 }

 async onRoleUpdate(oldRole, newRole) {
 if (!this.client.security) return;

 if (this.client.security.isRoleLocked?.(newRole.id)) {
 const changes = [];
 const restoreData = {};

 if (oldRole.name !== newRole.name) { restoreData.name = oldRole.name; changes.push('name'); }
 if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) { restoreData.permissions = oldRole.permissions; changes.push('permissions'); }
 if (oldRole.color !== newRole.color) { restoreData.color = oldRole.color; changes.push('color'); }
 if (oldRole.hoist !== newRole.hoist) { restoreData.hoist = oldRole.hoist; changes.push('hoist'); }
 if (oldRole.mentionable !== newRole.mentionable) { restoreData.mentionable = oldRole.mentionable; changes.push('mentionable'); }

 if (changes.length > 0) {
 try {
 await newRole.edit(restoreData, { reason: 'LOCKED ROLE: Changes reverted' });
 Logger.security('LOCKED ROLE REVERTED: "' + newRole.name + '"');
 } catch (e) {
 Logger.error('Failed to revert locked role:', e.message);
 }

 const entry = await this.getAuditLog(newRole.guild, AuditLogEvent.RoleUpdate, newRole.id, 1000);
 if (entry?.executor) {
 const execMember = await newRole.guild.members.fetch(entry.executor.id).catch(() => null);
 if (!this.client.security.isWhitelisted(newRole.guild.id, entry.executor.id, execMember)) {
 const settings = this.client.security.getSettings(newRole.guild.id);
 await this.client.security.punish(newRole.guild.id, entry.executor.id, 'roleUpdateLocked', settings, execMember).catch(() => {});
 Logger.security('PUNISHED: Locked role tamper by ' + entry.executor.tag);
 }
 }
 }
 return;
 }

 if (oldRole.permissions.bitfield === newRole.permissions.bitfield) return;
 const added = [];
 for (const perm of DANGEROUS_PERMS) {
 if (!oldRole.permissions.has(perm) && newRole.permissions.has(perm)) added.push(perm);
 }
 if (added.length === 0) return;
 const entry = await this.getAuditLog(newRole.guild, AuditLogEvent.RoleUpdate, newRole.id, 1000);
 if (!entry?.executor) return;
 const execMember = await newRole.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(newRole.guild.id, entry.executor.id, execMember)) return;
 const settings = this.client.security.getSettings(newRole.guild.id);
 const perms = newRole.permissions;
 for (const perm of added) perms.remove(perm);
 newRole.edit({ permissions: perms }, { reason: 'BLOCKED' }).catch(() => {});
 await this.client.security.punish(newRole.guild.id, entry.executor.id, 'rolePermission', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Dangerous perms on "' + newRole.name + '"');
 }

 async onGuildMemberUpdateRole(oldMember, newMember) {
 if (!this.client.security) return;
 if (oldMember.roles.cache.size >= newMember.roles.cache.size) return;
 const added = newMember.roles.cache.filter(r => !oldMember.roles.cache.has(r.id));
 if (added.size === 0) return;
 const entry = await this.getAuditLog(newMember.guild, AuditLogEvent.MemberRoleUpdate, newMember.id, 1000);
 if (!entry?.executor) return;
 const executor = entry.executor;
 const execMember = await newMember.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(newMember.guild.id, executor.id, execMember)) return;
 const settings = this.client.security.getSettings(newMember.guild.id);
 const promises = [];
 for (const [, role] of added) promises.push(newMember.roles.remove(role, 'BLOCKED'));
 Promise.allSettled(promises);
 await this.client.security.punish(newMember.guild.id, executor.id, 'roleGive', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Role assignment by ' + executor.tag);
 }

 async onGuildMemberAdd(member) {
 if (member.user.bot) {
 const entry = await this.getAuditLog(member.guild, AuditLogEvent.BotAdd, member.id, 1000);
 if (!entry?.executor) return;
 const execMember = await member.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(member.guild.id, entry.executor.id, execMember)) return;
 member.kick('BLOCKED').catch(() => {});
 const settings = this.client.security.getSettings(member.guild.id);
 await this.client.security.punish(member.guild.id, entry.executor.id, 'botAdd', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Bot ' + member.user.tag);
 return;
 }

 try {
 const result = await this.client.security.checkRaid(member.guild.id, member.id);
 if (result.isRaid) {
 await member.kick('RAID PROTECTION').catch(() => {});
 }
 } catch (e) {}

 if (this.client.security?.giveAutoRole) {
 this.client.security.giveAutoRole(member);
 }
 }

 async onGuildBanAdd(ban) {
 const entry = await this.getAuditLog(ban.guild, AuditLogEvent.MemberBanAdd, ban.user.id, 500);
 if (!entry?.executor) return;
 const executor = entry.executor;
 const execMember = await ban.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(ban.guild.id, executor.id, execMember)) return;
 const settings = this.client.security.getSettings(ban.guild.id);
 ban.guild.members.unban(ban.user.id, 'False ban').catch(() => {});
 await this.client.security.punish(ban.guild.id, executor.id, 'ban', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Ban on ' + ban.user.tag + ' by ' + executor.tag);
 }

 async onGuildMemberRemove(member) {
 const entry = await this.getAuditLog(member.guild, AuditLogEvent.MemberKick, member.id, 500);
 if (!entry?.executor) return;
 const executor = entry.executor;
 const execMember = await member.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(member.guild.id, executor.id, execMember)) return;
 const settings = this.client.security.getSettings(member.guild.id);
 await this.client.security.punish(member.guild.id, executor.id, 'kick', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Kick on ' + member.user.tag + ' by ' + executor.tag);
 }

 async onGuildMemberUpdateTimeout(oldMember, newMember) {
 if (!this.client.security) return;
 if (!oldMember.communicationDisabledUntil && newMember.communicationDisabledUntil) {
 const entry = await this.getAuditLog(newMember.guild, AuditLogEvent.MemberUpdate, newMember.id, 1000);
 if (!entry?.executor || entry.executor.id === newMember.id) return;
 const executor = entry.executor;
 const execMember = await newMember.guild.members.fetch(executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(newMember.guild.id, executor.id, execMember)) return;
 newMember.timeout(null, 'BLOCKED').catch(() => {});
 const settings = this.client.security.getSettings(newMember.guild.id);
 await this.client.security.punish(newMember.guild.id, executor.id, 'timeout', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Timeout on ' + newMember.user.tag + ' by ' + executor.tag);
 }
 }

 async onWebhookCreate(webhook) {
 const entry = await this.getAuditLog(webhook.guild, AuditLogEvent.WebhookCreate, webhook.id, 500);
 if (!entry?.executor) return;
 const member = await webhook.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(webhook.guild.id, entry.executor.id, member)) return;
 const settings = this.client.security.getSettings(webhook.guild.id);
 await this.client.security.punish(webhook.guild.id, entry.executor.id, 'webhook', settings, member).catch(() => {});
 webhook.delete('BLOCKED').catch(() => {});
 Logger.security('BLOCKED: Webhook by ' + entry.executor.tag);
 }

 async onEmojiDelete(emoji) {
 const entry = await this.getAuditLog(emoji.guild, AuditLogEvent.EmojiDelete, emoji.id, 500);
 if (!entry?.executor) return;
 const member = await emoji.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(emoji.guild.id, entry.executor.id, member)) return;
 const settings = this.client.security.getSettings(emoji.guild.id);
 await this.client.security.punish(emoji.guild.id, entry.executor.id, 'emojiDelete', settings, member).catch(() => {});
 Logger.security('BLOCKED: Emoji delete by ' + entry.executor.tag);
 }

 async onEmojiCreate(emoji) {
 const entry = await this.getAuditLog(emoji.guild, AuditLogEvent.EmojiCreate, emoji.id, 500);
 if (!entry?.executor) return;
 const member = await emoji.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(emoji.guild.id, entry.executor.id, member)) return;
 const settings = this.client.security.getSettings(emoji.guild.id);
 await this.client.security.punish(emoji.guild.id, entry.executor.id, 'emojiCreate', settings, member).catch(() => {});
 emoji.delete('BLOCKED').catch(() => {});
 Logger.security('BLOCKED: Emoji by ' + entry.executor.tag);
 }

 async onGuildMemberUpdate(oldMember, newMember) {
 if (!this.client.security) return;
 if (newMember.roles.cache.size > oldMember.roles.cache.size) {
 await this.onGuildMemberUpdateRole(oldMember, newMember);
 }
 if (oldMember.nickname !== newMember.nickname) {
 const entry = await this.getAuditLog(newMember.guild, AuditLogEvent.MemberUpdate, newMember.id, 1000);
 if (!entry?.executor || entry.executor.id === newMember.id) return;
 const execMember = await newMember.guild.members.fetch(entry.executor.id).catch(() => null);
 if (this.client.security.isWhitelisted(newMember.guild.id, entry.executor.id, execMember)) return;
 newMember.setNickname(oldMember.nickname, 'BLOCKED').catch(() => {});
 const settings = this.client.security.getSettings(newMember.guild.id);
 await this.client.security.punish(newMember.guild.id, entry.executor.id, 'nicknameChange', settings, execMember).catch(() => {});
 Logger.security('BLOCKED: Nickname change by ' + entry.executor.tag);
 }
 await this.onGuildMemberUpdateTimeout(oldMember, newMember);
 }

 async onInteractionCreate(interaction) {
 if (!interaction.guild || !this.client.security || interaction.user.bot) return;
 const setupCmds = ['security', 'whitelist', 'logs', 'backup', 'setup', 'antinuke', 'config', 'lockrole'];
 const cmd = interaction.commandName?.toLowerCase();
 if (!setupCmds.includes(cmd)) return;

 if (interaction.user.id !== process.env.OWNER_ID) {
 if (!interaction.replied && !interaction.deferred) {
 await interaction.deferReply({ ephemeral: true }).catch(() => {});
 }
 await interaction.editReply({ content: 'OWNER ONLY - You are not authorized!' }).catch(() => {});

 const settings = this.client.security.getSettings(interaction.guild.id);
 await this.client.security.punish(interaction.guild.id, interaction.user.id, 'setupTamper', settings, interaction.member).catch(() => {});
 Logger.security('TAMPER ATTEMPT: ' + interaction.user.tag + ' used /' + cmd);
 return;
 }
 }

 async restoreChannel(guild, data) {
 try {
 return await guild.channels.create({
 name: data.name,
 type: data.type,
 parent: data.parentId,
 position: data.position,
 permissionOverwrites: data.permissionOverwrites || [],
 topic: data.topic,
 nsfw: data.nsfw,
 bitrate: data.bitrate,
 userLimit: data.userLimit,
 rateLimitPerUser: data.rateLimitPerUser,
 reason: 'NUCLEAR RESTORE'
 });
 } catch (e) { return null; }
 }
}

module.exports = { EventMonitor, auditCache };