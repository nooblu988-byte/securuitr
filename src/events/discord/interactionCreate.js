/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ INTERACTION CREATE EVENT v2.0 — DEPRECATION FIXES            ║
 * ║ Fixed: ephemeral → flags, Unknown interaction handling         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { InteractionType, MessageFlags } = require('discord.js');
const Logger = require('../../utils/logger');

module.exports = {
  name: 'interactionCreate',
  once: false,
  async execute(interaction, client) {
    if (!interaction.guild) return;

    // Slash Commands
    if (interaction.type === InteractionType.ApplicationCommand) {
      const command = client.commands.get(interaction.commandName);
      if (!command) return;

      // Check cooldowns
      const { cooldowns } = client;
      if (!cooldowns.has(command.data.name)) {
        cooldowns.set(command.data.name, new Map());
      }

      const now = Date.now();
      const timestamps = cooldowns.get(command.data.name);
      const defaultCooldownDuration = 3;
      const cooldownAmount = (command.cooldown ?? defaultCooldownDuration) * 1000;

      if (timestamps.has(interaction.user.id)) {
        const expirationTime = timestamps.get(interaction.user.id) + cooldownAmount;
        if (now < expirationTime) {
          const expiredTimestamp = Math.round(expirationTime / 1000);
          return interaction.reply({
            content: `Please wait, you are on a cooldown for \`${command.data.name}\`. You can use it again <t:${expiredTimestamp}:R>.`,
            flags: MessageFlags.Ephemeral  // FIXED: ephemeral → flags
          }).catch(() => {});
        }
      }

      timestamps.set(interaction.user.id, now);
      setTimeout(() => timestamps.delete(interaction.user.id), cooldownAmount);

      // Execute command with error handling
      try {
        await command.execute(interaction, client);
      } catch (error) {
        Logger.error('Command ' + interaction.commandName + ' failed:', error);

        // FIXED: Handle Unknown interaction (10062) gracefully
        if (error.code === 10062) {
          return; // Interaction expired, ignore
        }

        try {
          if (interaction.replied || interaction.deferred) {
            await interaction.followUp({
              content: 'There was an error executing this command!',
              flags: MessageFlags.Ephemeral  // FIXED
            }).catch(() => {});
          } else {
            await interaction.reply({
              content: 'There was an error executing this command!',
              flags: MessageFlags.Ephemeral  // FIXED
            }).catch(() => {});
          }
        } catch (e) {
          // Ignore secondary errors
        }
      }
    }

    // Button Interactions
    else if (interaction.isButton()) {
      // Handle button interactions if needed
    }
  },
};
