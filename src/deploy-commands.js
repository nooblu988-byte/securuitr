require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');
const Logger = require('./utils/logger');

const commands = [];
const foldersPath = path.join(__dirname, 'commands');
const commandFolders = fs.readdirSync(foldersPath);

for (const folder of commandFolders) {
 const commandsPath = path.join(foldersPath, folder);
 if (!fs.statSync(commandsPath).isDirectory()) continue;

 const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

 for (const file of commandFiles) {
 const filePath = path.join(commandsPath, file);

 try {
 delete require.cache[require.resolve(filePath)];
 const command = require(filePath);

 if ('data' in command && 'execute' in command) {
 const jsonData = command.data.toJSON();
 if (jsonData && jsonData.name) {
 commands.push(jsonData);
 Logger.info('Loaded command for deployment: ' + jsonData.name);
 } else {
 Logger.warn('Command ' + file + ' has invalid data (no name)');
 }
 } else {
 Logger.warn('Command ' + file + ' missing required data or execute');
 }
 } catch (error) {
 Logger.error('Failed to load ' + file + ':', error.message);
 console.error(error);
 }
 }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
 try {
 Logger.info('Started refreshing ' + commands.length + ' application (/) commands.');

 const data = await rest.put(
 Routes.applicationCommands(process.env.CLIENT_ID),
 { body: commands },
 );

 Logger.success('Successfully deployed ' + data.length + ' slash commands globally');

 } catch (error) {
 Logger.error('Error deploying commands:', error);
 console.error(error);
 }
})();