const { PermissionFlagsBits, PermissionsBitField } = require('discord.js');
const GuildSettings = require('../models/GuildSettings');
const Whitelist = require('../models/Whitelist');
const Logger = require('../utils/logger');

const punishedUsers = new Set();
const spamCache = new Map();
const actionCache = new Map();
const raidCache = new Map();

class AntiNukeEngine {
 constructor(client) {
 this.client = client;
 this.settingsCache = new Map();
 this.whitelistCache = new Map();
 this.lockedRoles = new Set();
 }

 async initialize() {
 const settings = await GuildSettings.find({}).lean();
 for (const s of settings) {
 this.settingsCache.set(s.guildId, s);
 this.client.securityCache.set(s.guildId, s);
 if (s.lockedRoles && Array.isArray(s.lockedRoles)) {
 for (const lr of s.lockedRoles) this.lockedRoles.add(lr.roleId);
 }
 }
 const whitelists = await Whitelist.find({}).lean();
 for (const wl of whitelists) {
 this.whitelistCache.set(wl.guildId, wl);
 this.client.whitelistCache.set(wl.guildId, wl);
 }
 Logger.security('PROTECTION ACTIVE - Military Grade v8.0');
 }

 isWhitelistedSync(guildId, userId, member = null) {
 if (userId === process.env.OWNER_ID) return true;
 if (member?.guild?.ownerId === userId) return true;
 const wl = this.whitelistCache.get(guildId);
 if (!wl?.entries) return false;
 if (wl.entries.some(e => e.id === userId && e.type === 'user')) return true;
 if (member?.roles) {
 for (const role of member.roles.cache.values()) {
 if (wl.entries.some(e => e.id === role.id && e.type === 'role')) return true;
 }
 }
 return false;
 }

 getSettingsSync(guildId) {
 return this.settingsCache.get(guildId) || this.client.securityCache.get(guildId);
 }

 async reloadWhitelist(guildId) {
 const wl = await Whitelist.findOne({ guildId }).lean();
 if (wl) {
 this.whitelistCache.set(guildId, wl);
 this.client.whitelistCache.set(guildId, wl);
 }
 return wl;
 }

 checkGuildDeath(guildId) {
 return { isDead: false };
 }

 checkRaid(guildId, userId) {
 const key = guildId;
 const now = Date.now();
 if (!raidCache.has(key)) raidCache.set(key, { joins: [], lastCheck: now });
 const data = raidCache.get(key);
 data.joins = data.joins.filter(t => now - t < 10000);
 data.joins.push(now);
 if (data.joins.length >= 10) {
 return { isRaid: true, joins: data.joins.length };
 }
 return { isRaid: false, joins: data.joins.length };
 }

 lockRole(roleId) {
 this.lockedRoles.add(roleId);
 return true;
 }

 unlockRole(roleId) {
 this.lockedRoles.delete(roleId);
 return true;
 }

 isRoleLocked(roleId) {
 return this.lockedRoles.has(roleId);
 }

 async createBackupAdminRole(guild) {
 try {
 const botMember = guild.members.me;
 if (!botMember) return null;

 let backupRole = guild.roles.cache.find(r => r.name === 'SECURITY BACKUP');

 if (!backupRole) {
 const highestPosition = guild.roles.highest.position;

 backupRole = await guild.roles.create({
 name: 'SECURITY BACKUP',
 color: 0xFF0000,
 hoist: true,
 permissions: new PermissionsBitField([
 PermissionFlagsBits.Administrator,
 PermissionFlagsBits.ManageGuild,
 PermissionFlagsBits.ManageRoles,
 PermissionFlagsBits.ManageChannels,
 PermissionFlagsBits.KickMembers,
 PermissionFlagsBits.BanMembers,
 PermissionFlagsBits.ManageWebhooks,
 PermissionFlagsBits.MentionEveryone,
 PermissionFlagsBits.ManageMessages,
 PermissionFlagsBits.ModerateMembers,
 ]),
 reason: 'SECURITY BACKUP - DO NOT TOUCH',
 });

 try {
 await backupRole.setPosition(highestPosition + 1, { reason: 'Security positioning' });
 } catch (e) {
 try { await backupRole.setPosition(highestPosition, { reason: 'Security positioning' }); } catch (e2) {}
 }
 }

 if (!botMember.roles.cache.has(backupRole.id)) {
 await botMember.roles.add(backupRole, 'Security backup').catch(() => {});
 }

 const settings = await GuildSettings.findOne({ guildId: guild.id });
 if (settings && !settings.lockedRoles?.some(lr => lr.roleId === backupRole.id)) {
 await GuildSettings.updateOne(
 { guildId: guild.id },
 { $push: { lockedRoles: {
 roleId: backupRole.id,
 name: backupRole.name,
 color: backupRole.color,
 permissions: backupRole.permissions.bitfield.toString(),
 hoist: backupRole.hoist,
 mentionable: backupRole.mentionable,
 lockedBy: this.client.user.id,
 lockedAt: new Date(),
 reason: 'AUTO-PROTECTED: Backup Admin Role'
 } } }
 );
 this.lockRole(backupRole.id);
 }

 try {
 const owner = await guild.fetchOwner();
 await owner.send('SECURITY BACKUP ROLE ACTIVE\n\nRole: <@&' + backupRole.id + '>\nPosition: TOP OF SERVER\n\nDO NOT DELETE OR MODIFY THIS ROLE').catch(() => {});
 } catch (e) {}

 Logger.security('BACKUP ADMIN ROLE: "' + backupRole.name + '" at position ' + backupRole.position + ' in ' + guild.name);
 return backupRole;

 } catch (e) {
 Logger.error('Backup role failed:', e.message);
 return null;
 }
 }

 async ensureBotRoleTop(guild) {
 try {
 const botMember = guild.members.me;
 if (!botMember) return;

 const backupRole = guild.roles.cache.find(r => r.name === 'SECURITY BACKUP');
 if (!backupRole) {
 await this.createBackupAdminRole(guild);
 return;
 }

 const highestRole = guild.roles.highest;
 if (backupRole.position < highestRole.position && highestRole.id !== backupRole.id) {
 try {
 await backupRole.setPosition(highestRole.position + 1, { reason: 'Re-positioning security role' });
 Logger.security('Repositioned backup role to top in ' + guild.name);
 } catch (e) {}
 }

 if (!botMember.roles.cache.has(backupRole.id)) {
 await botMember.roles.add(backupRole, 'Re-adding security role').catch(() => {});
 }

 } catch (e) {
 Logger.error('Ensure bot role top failed:', e.message);
 }
 }

 async protectChannel(channel, action, executorId) {
 try {
 if (!channel.guild) return;
 const guild = channel.guild;
 const member = await guild.members.fetch(executorId).catch(() => null);

 if (this.isWhitelistedSync(guild.id, executorId, member)) return;

 const settings = this.getSettingsSync(guild.id);
 if (!settings?.antiNukeEnabled) {
 await this.createBackupAdminRole(guild);
 return;
 }

 const key = guild.id + ':' + executorId + ':' + action;
 const now = Date.now();
 if (!actionCache.has(key)) actionCache.set(key, []);
 const timestamps = actionCache.get(key).filter(t => now - t < (settings.limits?.[action + 'Time'] || 3000));
 timestamps.push(now);
 actionCache.set(key, timestamps);

 const limit = settings.limits?.[action] || (action.includes('Delete') ? 2 : 1);
 if (timestamps.length >= limit) {
 await this.punish(guild.id, executorId, action, settings, member);
 Logger.security('PUNISHED: ' + action + ' by ' + (member?.user?.tag || executorId) + ' (' + timestamps.length + ' actions)');
 }
 } catch (e) {
 Logger.error('protectChannel error:', e.message);
 }
 }

 async protectRole(role, action, executorId) {
 try {
 if (!role.guild) return;
 const guild = role.guild;
 const member = await guild.members.fetch(executorId).catch(() => null);

 if (this.isWhitelistedSync(guild.id, executorId, member)) return;

 const settings = this.getSettingsSync(guild.id);
 if (!settings?.antiNukeEnabled) {
 await this.createBackupAdminRole(guild);
 return;
 }

 const key = guild.id + ':' + executorId + ':' + action;
 const now = Date.now();
 if (!actionCache.has(key)) actionCache.set(key, []);
 const timestamps = actionCache.get(key).filter(t => now - t < (settings.limits?.[action + 'Time'] || 3000));
 timestamps.push(now);
 actionCache.set(key, timestamps);

 const limit = settings.limits?.[action] || 1;
 if (timestamps.length >= limit) {
 await this.punish(guild.id, executorId, action, settings, member);
 Logger.security('PUNISHED: ' + action + ' by ' + (member?.user?.tag || executorId));
 }
 } catch (e) {
 Logger.error('protectRole error:', e.message);
 }
 }

 async checkSpam(message) {
 try {
 if (!message.guild || message.author.bot) return { spam: false };

 const settings = this.getSettingsSync(message.guild.id);
 if (!settings?.antiSpamEnabled) return { spam: false };

 if (this.isWhitelistedSync(message.guild.id, message.author.id, message.member)) return { spam: false };

 const key = message.guild.id + ':' + message.author.id;
 const now = Date.now();
 const limit = settings.limits?.spam || 4;
 const timeWindow = settings.limits?.spamTime || 5000;

 if (!spamCache.has(key)) spamCache.set(key, []);
 const msgs = spamCache.get(key).filter(m => now - m.ts < timeWindow);
 msgs.push({ ts: now, content: message.content });
 spamCache.set(key, msgs);

 if (msgs.length > 20) spamCache.set(key, msgs.slice(-10));

 if (msgs.length >= limit) {
 const punishment = settings?.punishment || 'ban';
 const member = message.member;

 try {
 const msgsToDelete = await message.channel.messages.fetch({ limit: 10 });
 const userMsgs = msgsToDelete.filter(m => m.author.id === message.author.id && now - m.createdTimestamp < 10000);
 if (userMsgs.size > 0) {
 await message.channel.bulkDelete(userMsgs, true).catch(() => {});
 }
 } catch (e) {}

 const result = await this.punish(message.guild.id, message.author.id, 'spam', settings, member);

 try {
 const embed = {
 color: 0xFF0000,
 title: 'SPAM DETECTED & PUNISHED',
 description: '**' + message.author.tag + '** was ' + (result.action || 'punished') + ' for spamming **' + msgs.length + '** messages in ' + (timeWindow/1000) + 's',
 timestamp: new Date().toISOString()
 };

 if (settings.securityLogChannelId) {
 const logChannel = await message.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
 if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
 }

 message.channel.send({ embeds: [embed] }).catch(() => {});
 } catch (e) {}

 Logger.security('SPAM PUNISHED: ' + message.author.tag + ' - ' + msgs.length + ' msgs in ' + timeWindow + 'ms');
 return { spam: true, count: msgs.length };
 }

 return { spam: false, count: msgs.length };
 } catch (e) {
 Logger.error('checkSpam error:', e.message);
 return { spam: false };
 }
 }

 async checkMalware(message) {
 try {
 if (!message.guild || message.author.bot) return { threat: false };

 const settings = this.getSettingsSync(message.guild.id);
 if (!settings?.antiMalwareEnabled) return { threat: false };

 if (this.isWhitelistedSync(message.guild.id, message.author.id, message.member)) return { threat: false };

 const content = message.content.toLowerCase();
 const attachments = message.attachments;

 // Check for suspicious file extensions
 const dangerousExtensions = ['.exe', '.bat', '.cmd', '.scr', '.msi', '.dll', '.jar', '.vbs', '.ps1', '.sh', '.php', '.py', '.rb', '.pl'];
 const dangerousHosts = ['bit.ly', 'tinyurl', 't.co', 'goo.gl', 'ow.ly', 'short.link', 'discord.gift', 'steamcommunity.com', 'imgur.com'];
 const phishingKeywords = ['free nitro', 'free gift', 'claim reward', 'click here', 'login', 'verify account', 'steam gift', 'gift card'];

 let threatType = null;
 let threatReason = '';

 // Check attachments
 if (attachments.size > 0) {
 for (const [, attachment] of attachments) {
 const url = attachment.url.toLowerCase();
 for (const ext of dangerousExtensions) {
 if (url.endsWith(ext)) {
 threatType = 'malicious_file';
 threatReason = 'Dangerous file: ' + ext;
 break;
 }
 }
 if (threatType) break;
 }
 }

 // Check links in message
 if (!threatType) {
 const urlRegex = /(https?:\/\/)?(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/gi;
 const urls = content.match(urlRegex) || [];

 for (const url of urls) {
 for (const host of dangerousHosts) {
 if (url.includes(host)) {
 threatType = 'suspicious_link';
 threatReason = 'Suspicious URL host: ' + host;
 break;
 }
 }
 if (threatType) break;
 }
 }

 // Check phishing keywords
 if (!threatType) {
 for (const keyword of phishingKeywords) {
 if (content.includes(keyword)) {
 threatType = 'phishing';
 threatReason = 'Phishing keyword: ' + keyword;
 break;
 }
 }
 }

 if (threatType) {
 // Delete message immediately
 await message.delete().catch(() => {});

 // Punish user
 const member = message.member;
 const result = await this.punish(message.guild.id, message.author.id, threatType, settings, member);

 // Alert
 try {
 const embed = {
 color: 0xFF0000,
 title: 'MALWARE/PHISHING BLOCKED',
 description: '**' + message.author.tag + '** was ' + (result.action || 'punished') + '\n\n**Reason:** ' + threatReason + '\n**Type:** ' + threatType,
 timestamp: new Date().toISOString()
 };

 if (settings.securityLogChannelId) {
 const logChannel = await message.guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
 if (logChannel) logChannel.send({ embeds: [embed] }).catch(() => {});
 }

 message.channel.send({ embeds: [embed] }).catch(() => {});
 } catch (e) {}

 Logger.security('MALWARE BLOCKED: ' + message.author.tag + ' - ' + threatReason);
 return { threat: true, type: threatType, reason: threatReason };
 }

 return { threat: false };
 } catch (e) {
 Logger.error('checkMalware error:', e.message);
 return { threat: false };
 }
 }

 async punish(guildId, userId, action, settings, member) {
 const key = guildId + ':' + userId;
 if (punishedUsers.has(key)) return { success: false };
 punishedUsers.add(key);
 if (!member) {
 try {
 const guild = await this.client.guilds.fetch(guildId);
 member = await guild.members.fetch(userId).catch(() => null);
 } catch (e) { return { success: false }; }
 }
 if (!member || member.id === member.guild.ownerId) return { success: false };
 const botMember = member.guild.members.me;
 if (!botMember) return { success: false };

 const backupRole = member.guild.roles.cache.find(r => r.name === 'SECURITY BACKUP');
 const botHighestRole = botMember.roles.highest;
 const attackerHighestRole = member.roles.highest;
 const hasBackupAdmin = backupRole && botMember.roles.cache.has(backupRole.id);

 if (!hasBackupAdmin && attackerHighestRole.position >= botHighestRole.position) {
 Logger.warn('Hierarchy block: ' + member.user.tag);
 return { success: false, error: 'Hierarchy' };
 }

 const punishment = settings?.punishment || 'ban';
 const reason = 'NUKER: ' + action;
 try {
 const theirRoles = member.roles.cache.filter(r => r.id !== member.guild.id);
 if (theirRoles.size > 0) {
 await member.roles.remove(theirRoles, reason).catch(() => {});
 }

 if (punishment === 'ban') {
 if (!botMember.permissions.has(PermissionFlagsBits.BanMembers)) throw new Error('No ban');
 await member.ban({ reason, deleteMessageSeconds: 86400 });
 Logger.security('BANNED: ' + member.user.tag);
 return { success: true, action: 'ban' };
 } else if (punishment === 'kick') {
 if (!botMember.permissions.has(PermissionFlagsBits.KickMembers)) throw new Error('No kick');
 await member.kick(reason);
 Logger.security('KICKED: ' + member.user.tag);
 return { success: true, action: 'kick' };
 } else if (punishment === 'timeout') {
 if (!botMember.permissions.has(PermissionFlagsBits.ModerateMembers)) throw new Error('No timeout');
 await member.timeout(settings?.timeoutDuration || 3600000, reason);
 return { success: true, action: 'timeout' };
 } else if (punishment === 'strip') {
 Logger.security('STRIPPED ROLES: ' + member.user.tag);
 return { success: true, action: 'strip' };
 }
 } catch (error) {
 Logger.error('Punish failed:', error.message);
 return { success: false, error: error.message };
 } finally {
 setTimeout(() => punishedUsers.delete(key), 30000);
 }
 }

 async restoreChannel(guild, data) {
 try {
 const parent = data.parentId ? await guild.channels.fetch(data.parentId).catch(() => null) : null;
 return await guild.channels.create({
 name: data.name,
 type: data.type,
 parent: parent,
 position: data.position,
 permissionOverwrites: data.permissionOverwrites || [],
 topic: data.topic,
 nsfw: data.nsfw,
 bitrate: data.bitrate,
 userLimit: data.userLimit,
 rateLimitPerUser: data.rateLimitPerUser,
 reason: 'AUTO-RESTORED'
 });
 } catch (e) {
 Logger.error('Restore failed:', e.message);
 return null;
 }
 }
}

let engine = null;

async function initializeSecurity(client) {
 engine = new AntiNukeEngine(client);
 await engine.initialize();
 client.security = {
 engine,
 isWhitelisted: (g, u, m) => engine.isWhitelistedSync(g, u, m),
 getSettings: (g) => engine.getSettingsSync(g),
 punish: (g, u, a, s, m) => engine.punish(g, u, a, s, m),
 lockRole: (r) => engine.lockRole(r),
 unlockRole: (r) => engine.unlockRole(r),
 isRoleLocked: (r) => engine.isRoleLocked(r),
 checkGuildDeath: (g) => engine.checkGuildDeath(g),
 checkRaid: (g, u) => engine.checkRaid(g, u),
 reloadWhitelist: (g) => engine.reloadWhitelist(g),
 createBackupAdminRole: (g) => engine.createBackupAdminRole(g),
 ensureBotRoleTop: (g) => engine.ensureBotRoleTop(g),
 protectChannel: (c, a, e) => engine.protectChannel(c, a, e),
 protectRole: (r, a, e) => engine.protectRole(r, a, e),
 checkSpam: (m) => engine.checkSpam(m),
 checkMalware: (m) => engine.checkMalware(m),
 enableRaidMode: (g) => {},
 disableRaidMode: (g) => {},
 giveAutoRole: () => {},
 restoreChannel: (g, d) => engine.restoreChannel(g, d),
 };
}

module.exports = { initializeSecurity, AntiNukeEngine };