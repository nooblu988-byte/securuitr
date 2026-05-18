/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ GUILD-SPECIFIC DEPLOY — INSTANT COMMAND UPDATE              ║
 * ║ Run: node deploy-guild.js                                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('fs');
const path = require('path');

const commands = [];
const foldersPath = path.join(__dirname, 'src', 'commands');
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
        commands.push(command.data.toJSON());
        console.log('Loaded: ' + command.data.name);
      }
    } catch(e) {
      console.log('Error: ' + file + ' - ' + e.message);
    }
  }
}

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
  try {
    console.log('');
    console.log('========================================');
    console.log('  DEPLOYING TO YOUR SERVER...');
    console.log('========================================');
    console.log('');
    console.log('Total commands: ' + commands.length);
    console.log('');

    // Get guilds bot is in
    const guildsRes = await rest.get(Routes.userGuilds());
    console.log('Bot is in ' + guildsRes.length + ' server(s):');
    for (const g of guildsRes) {
      console.log('  - ' + g.name + ' (ID: ' + g.id + ')');
    }
    console.log('');

    // Deploy to first guild (your server)
    const targetGuild = guildsRes[0].id;
    console.log('Deploying to: ' + guildsRes[0].name);
    console.log('');

    const data = await rest.put(
      Routes.applicationGuildCommands(process.env.CLIENT_ID, targetGuild),
      { body: commands }
    );

    console.log('========================================');
    console.log('  ✅ SUCCESS! Commands deployed.');
    console.log('========================================');
    console.log('');
    console.log('Commands now live in ' + guildsRes[0].name + ':');
    for (const cmd of data) {
      console.log('  /' + cmd.name);
    }
    console.log('');
    console.log('⏳ Wait 10-30 seconds, then type / in Discord.');
    console.log('');

  } catch (error) {
    console.error('ERROR:', error.message);
    if (error.rawError) console.error(JSON.stringify(error.rawError, null, 2));
  }
})();
