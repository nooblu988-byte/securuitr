const { ChannelType } = require('discord.js');
const { EventMonitor } = require('../../security/eventMonitor');
const Logger = require('../../utils/logger');

module.exports = {
 name: 'channelDelete',
 once: false,

 async execute(channel, client) {
 try {
 if (!channel.guild) return;

 const monitor = EventMonitor.getInstance(client);

 if (channel.type === ChannelType.GuildCategory) {
 await monitor.onChannelDeleteCategory(channel);
 } else {
 await monitor.onChannelDelete(channel);
 }
 } catch (error) {
 Logger.error('channelDelete event error:', error);
 }
 }
};