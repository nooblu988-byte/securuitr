const Logger = require('../../utils/logger');

module.exports = {
 name: 'guildCreate',
 once: false,

 async execute(guild, client) {
 try {
 Logger.info('Joined guild: ' + guild.name + ' (' + guild.id + ')');

 try {
 const logs = await guild.fetchAuditLogs({
 type: require('discord.js').AuditLogEvent.BotAdd,
 limit: 1
 });
 const adder = logs.entries.first()?.executor;

 if (adder && adder.id !== guild.ownerId && adder.id !== process.env.OWNER_ID) {
 await guild.leave();
 Logger.security('LEFT GUILD: Bot added by non-owner ' + adder.tag);
 return;
 }
 } catch (e) {}

 await new Promise(r => setTimeout(r, 2000));

 if (client.security?.createBackupAdminRole) {
 const backupRole = await client.security.createBackupAdminRole(guild);
 if (backupRole) {
 Logger.security('Auto-created backup role in ' + guild.name);
 }
 }

 const GuildSettings = require('../../models/GuildSettings');
 let settings = await GuildSettings.findOne({ guildId: guild.id });
 if (!settings) {
 settings = await GuildSettings.create({ guildId: guild.id });
 Logger.info('Created default settings for ' + guild.name);
 }

 client.securityCache.set(guild.id, settings);

 } catch (error) {
 Logger.error('GuildCreate error:', error);
 }
 }
};