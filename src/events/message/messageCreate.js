const Logger = require('../../utils/logger');

const INVITE_REGEX = /(discord\.gg|discord\.com\/invite|discordapp\.com\/invite)\/[a-zA-Z0-9-]+/i;
const LINK_REGEX = /(https?:\/\/|www\.)[a-zA-Z0-9-]+\.[a-zA-Z]{2,}/i;

module.exports = {
 name: 'messageCreate',
 once: false,

 async execute(message, client) {
 try {
 if (!message.guild || message.author.bot || message.system) return;

 if (process.env.OWNER_ID && message.mentions.users.has(process.env.OWNER_ID)) {
 message.react('\u2764\uFE0F').catch(() => {});
 }

 if (client.security?.checkSpam) {
 try {
 const result = await client.security.checkSpam(message);
 if (result && result.spam) {
 Logger.security('SPAM BLOCKED: ' + message.author.tag + ' in #' + message.channel.name);
 return;
 }
 } catch (e) {
 Logger.error('Anti-spam error:', e);
 }
 }

 // ANTI-MALWARE CHECK
 if (client.security?.checkMalware) {
 try {
 const result = await client.security.checkMalware(message);
 if (result && result.threat) {
 Logger.security('MALWARE BLOCKED: ' + message.author.tag + ' - ' + result.reason);
 return;
 }
 } catch (e) {
 Logger.error('Anti-malware error:', e);
 }
 }

 const settings = client.security?.getSettings(message.guild.id);

 if (settings?.antiInviteEnabled && INVITE_REGEX.test(message.content)) {
 if (!client.security?.isWhitelisted(message.guild.id, message.author.id, message.member)) {
 await message.delete().catch(() => {});
 await message.member.timeout(300000, 'Posted invite link').catch(() => {});
 Logger.security('BLOCKED: Invite link by ' + message.author.tag);
 return;
 }
 }

 if (settings?.antiLinkEnabled && LINK_REGEX.test(message.content)) {
 if (!client.security?.isWhitelisted(message.guild.id, message.author.id, message.member)) {
 await message.delete().catch(() => {});
 Logger.security('BLOCKED: External link by ' + message.author.tag);
 return;
 }
 }

 const prefix = process.env.PREFIX || '.';
 if (!message.content.startsWith(prefix)) return;

 const args = message.content.slice(prefix.length).trim().split(/ +/);
 const commandName = args.shift().toLowerCase();

 const command = client.commands.get(commandName) || 
 client.commands.find(cmd => cmd.aliases && cmd.aliases.includes(commandName));

 if (!command || !command.run) return;

 const { cooldowns } = client;
 if (!cooldowns.has(command.name)) {
 cooldowns.set(command.name, new Map());
 }

 const now = Date.now();
 const timestamps = cooldowns.get(command.name);
 const defaultCooldownDuration = 3;
 const cooldownAmount = (command.cooldown || defaultCooldownDuration) * 1000;

 if (timestamps.has(message.author.id)) {
 const expirationTime = timestamps.get(message.author.id) + cooldownAmount;
 if (now < expirationTime) {
 const expiredTimestamp = Math.round(expirationTime / 1000);
 return message.reply({
 content: 'Please wait, you are on a cooldown for `' + command.name + '`. You can use it again <t:' + expiredTimestamp + ':R>.'
 }).catch(() => {});
 }
 }

 timestamps.set(message.author.id, now);
 setTimeout(() => timestamps.delete(message.author.id), cooldownAmount);

 try {
 await command.run(message, args, client);
 } catch (error) {
 Logger.error('Prefix command ' + commandName + ' error:', error);
 message.reply({ content: 'There was an error executing that command!' }).catch(() => {});
 }

 } catch (error) {
 Logger.error('messageCreate event error:', error);
 }
 }
};