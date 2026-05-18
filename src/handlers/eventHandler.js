const fs = require('fs');
const path = require('path');
const Logger = require('../utils/logger');

async function loadEvents(client) {
 const eventsPath = path.join(__dirname, '..', 'events');
 const eventFolders = fs.readdirSync(eventsPath);

 let totalEvents = 0;

 for (const folder of eventFolders) {
 const folderPath = path.join(eventsPath, folder);
 if (!fs.statSync(folderPath).isDirectory()) continue;

 const eventFiles = fs.readdirSync(folderPath).filter(file => file.endsWith('.js'));

 for (const file of eventFiles) {
 const filePath = path.join(folderPath, file);

 try {
 console.log('Loading event file:', filePath);
 delete require.cache[require.resolve(filePath)];
 const event = require(filePath);

 if (!event.name || !event.execute) {
 Logger.warn('Event ' + file + ' missing name or execute property');
 continue;
 }

 if (event.once) {
 client.once(event.name, (...args) => event.execute(...args, client));
 } else {
 client.on(event.name, (...args) => event.execute(...args, client));
 }

 totalEvents++;
 Logger.info('Registered event: ' + event.name + ' [' + folder + ']');

 } catch (error) {
 console.error('FAILED TO LOAD:', filePath);
 console.error('Error:', error.message);
 Logger.error('Error loading event ' + file + ':', error);
 }
 }
 }

 Logger.success('Registered ' + totalEvents + ' events');
 return totalEvents;
}

module.exports = { loadEvents };