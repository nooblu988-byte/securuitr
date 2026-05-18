const { EventMonitor } = require('../../security/eventMonitor');
const Logger = require('../../utils/logger');

module.exports = {
 name: 'channelCreate',
 once: false,

 async execute(channel, client) {
 try {
 if (!channel.guild) return;

 const monitor = EventMonitor.getInstance(client);
 await monitor.onChannelCreate(channel);
 } catch (error) {
 Logger.error('channelCreate event error:', error);
 }
 }
};