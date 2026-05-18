const Logger = require('../../utils/logger');

module.exports = {
 name: 'ready',
 once: true,

 async execute(client) {
 Logger.success('Bot ready as ' + client.user.tag);

 await new Promise(r => setTimeout(r, 3000));

 const guilds = client.guilds.cache;
 Logger.info('Checking ' + guilds.size + ' guilds for backup admin roles...');

 for (const [, guild] of guilds) {
 try {
 if (client.security?.ensureBotRoleTop) {
 await client.security.ensureBotRoleTop(guild);
 }
 } catch (e) {
 Logger.error('Failed to check guild ' + guild.name + ':', e.message);
 }
 }

 Logger.success('Backup role check complete');

 setInterval(async () => {
 for (const [, guild] of client.guilds.cache) {
 try {
 if (client.security?.ensureBotRoleTop) {
 await client.security.ensureBotRoleTop(guild);
 }
 } catch (e) {}
 }
 }, 5 * 60 * 1000);
 }
};