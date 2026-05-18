const Logger = require('../../utils/logger');

module.exports = {
 name: 'guildMemberAdd',
 once: false,

 async execute(member, client) {
 try {
 const accountAge = Date.now() - member.user.createdTimestamp;
 const minAge = 7 * 24 * 60 * 60 * 1000;

 if (accountAge < minAge) {
 Logger.security('NEW ACCOUNT JOIN: ' + member.user.tag + ' (' + Math.round(accountAge / 1000 / 60 / 60) + ' hours old)');

 const raidResult = await client.security?.checkRaid(member.guild.id, member.id);
 if (raidResult?.isRaid) {
 await member.kick('RAID PROTECTION - New account').catch(() => {});
 return;
 }

 try {
 await member.timeout(3600000, 'New account - auto moderation');
 } catch (e) {}
 }

 if (member.user.bot) {
 const entry = await member.guild.fetchAuditLogs({
 type: require('discord.js').AuditLogEvent.BotAdd,
 limit: 1
 }).catch(() => null);

 const adder = entry?.entries?.first()?.executor;

 if (adder && adder.id !== member.guild.ownerId && adder.id !== process.env.OWNER_ID) {
 await member.kick('UNAUTHORIZED BOT ADD').catch(() => {});

 const settings = client.security?.getSettings(member.guild.id);
 if (settings) {
 const adderMember = await member.guild.members.fetch(adder.id).catch(() => null);
 await client.security?.punish(member.guild.id, adder.id, 'unauthorizedBotAdd', settings, adderMember);
 }

 Logger.security('BLOCKED: Unauthorized bot add by ' + adder.tag);
 return;
 }
 }

 if (client.security?.giveAutoRole) {
 client.security.giveAutoRole(member);
 }

 } catch (error) {
 Logger.error('guildMemberAdd error:', error);
 }
 }
};