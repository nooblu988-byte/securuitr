/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              SLASH COMMAND HANDLER                            ║
 * ║  Loads, validates, and manages all slash commands            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const fs = require('fs');
const path = require('path');
const { Collection } = require('discord.js');
const Logger = require('../utils/logger');

async function loadCommands(client) {
    client.commands = new Collection();
    client.cooldowns = new Collection();

    const foldersPath = path.join(__dirname, '..', 'commands');
    const commandFolders = fs.readdirSync(foldersPath);

    let totalCommands = 0;

    for (const folder of commandFolders) {
        const commandsPath = path.join(foldersPath, folder);
        if (!fs.statSync(commandsPath).isDirectory()) continue;

        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);

            try {
                // Clear require cache for hot reload support
                delete require.cache[require.resolve(filePath)];
                const command = require(filePath);

                // Validate command structure
                if (!command.data || !command.execute) {
                    Logger.warn(`⚠️ Command ${file} missing 'data' or 'execute' property`);
                    continue;
                }

                // Check for duplicate names
                if (client.commands.has(command.data.name)) {
                    Logger.warn(`⚠️ Duplicate command name: ${command.data.name}`);
                    continue;
                }

                // Set command with metadata
                client.commands.set(command.data.name, {
                    ...command,
                    category: folder,
                    fileName: file,
                });

                // Initialize cooldown collection for this command
                client.cooldowns.set(command.data.name, new Collection());

                totalCommands++;
                Logger.info(`📦 Loaded command: ${command.data.name} [${folder}]`);

            } catch (error) {
                Logger.error(`❌ Error loading command ${file}:`, error);
            }
        }
    }

    Logger.success(`✅ Loaded ${totalCommands} commands across ${commandFolders.length} categories`);
    return totalCommands;
}

module.exports = { loadCommands };
