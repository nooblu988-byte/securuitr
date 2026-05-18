/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ DISCORD SECURITY BOT v6.1 — ULTIMATE + LOCKED ROLES         ║
 * ║ MAX SPEED + MAX STRICTNESS + INSTANT RESTORE + ROLE LOCK    ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

require('dotenv').config();
const { Client, GatewayIntentBits, Partials, Collection } = require('discord.js');
const { connectDatabase } = require('./database/mongoose');
const { loadCommands } = require('./handlers/commandHandler');
const { loadEvents } = require('./handlers/eventHandler');
const { initializeSecurity } = require('./security/antiNuke');
const { startUptimeServer } = require('./utils/uptimeServer');
const { antiCrash } = require('./utils/antiCrash');
const Logger = require('./utils/logger');
const GuildSettings = require('./models/GuildSettings');

// MAXIMUM PERFORMANCE: Disable all delays
process.env.UV_THREADPOOL_SIZE = '128';

// Initialize Anti-Crash
antiCrash();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.GuildIntegrations,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessageTyping,
    GatewayIntentBits.DirectMessages,
    GatewayIntentBits.DirectMessageReactions,
    GatewayIntentBits.DirectMessageTyping,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.AutoModerationConfiguration,
    GatewayIntentBits.AutoModerationExecution,
  ],
  partials: [
    Partials.Channel,
    Partials.Message,
    Partials.User,
    Partials.GuildMember,
    Partials.Reaction,
    Partials.GuildScheduledEvent,
    Partials.ThreadMember,
  ],
  allowedMentions: { parse: ['users', 'roles'], repliedUser: true },
  presence: {
    status: 'dnd',
    activities: [{ name: 'PROTECTING', type: 4, state: 'MAXIMUM SECURITY MODE' }],
  },
});

// Global collections - MAX SPEED
client.commands = new Collection();
client.cooldowns = new Collection();
client.aliases = new Collection();
client.categories = new Collection();

// Security caches
client.securityCache = new Map();
client.whitelistCache = new Map();

// CHANNEL BACKUP STORAGE - For instant restore
client.channelBackup = new Map();

/**
 * AUTO-MIGRATION v6.1 — Added lockedRoles field support
 */
async function autoMigrate() {
  Logger.info('Running auto-migration v6.1...');

  try {
    const allSettings = await GuildSettings.find({});
    let updated = 0;

    for (const settings of allSettings) {
      let needsUpdate = false;
      const updates = {};

      // v6.0 migrations
      if (settings.strictMode === undefined) { updates.strictMode = true; needsUpdate = true; }
      if (settings.nicknameProtection === undefined) { updates.nicknameProtection = true; needsUpdate = true; }
      if (settings.autoRestore === undefined) { updates.autoRestore = true; needsUpdate = true; }

      if (!settings.limits) settings.limits = {};

      const newLimits = {
        'limits.categoryCreate': 1, 'limits.categoryCreateTime': 1000,
        'limits.categoryDelete': 1, 'limits.categoryDeleteTime': 1000,
        'limits.nicknameChange': 1, 'limits.nicknameChangeTime': 1000,
        'limits.roleGive': 1, 'limits.roleGiveTime': 1000,
        'limits.rolePermission': 1, 'limits.rolePermissionTime': 1000,
        'limits.channelCreate': 1, 'limits.channelCreateTime': 1000,
        'limits.channelDelete': 1, 'limits.channelDeleteTime': 1000,
        'limits.roleCreate': 1, 'limits.roleCreateTime': 1000,
        'limits.roleDelete': 1, 'limits.roleDeleteTime': 1000,
        'limits.webhook': 1, 'limits.webhookTime': 1000,
        'limits.botAdd': 1, 'limits.botAddTime': 1000,
        'limits.ban': 1, 'limits.banTime': 1000,
        'limits.kick': 1, 'limits.kickTime': 1000,
      };

      for (const [key, value] of Object.entries(newLimits)) {
        const field = key.split('.')[1];
        if (settings.limits[field] === undefined || settings.limits[field] > value) {
          updates[key] = value;
          needsUpdate = true;
        }
      }

      // 🔒 v6.1: Ensure lockedRoles array exists
      if (!settings.lockedRoles) {
        updates.lockedRoles = [];
        needsUpdate = true;
      }

      if (needsUpdate) {
        await GuildSettings.updateOne({ _id: settings._id }, { $set: updates });
        updated++;
      }
    }

    Logger.success(`Auto-migration v6.1 complete! Updated: ${updated} guilds`);
  } catch (error) {
    Logger.error('Auto-migration failed:', error);
  }
}

// Initialize bot
async function initializeBot() {
  try {
    Logger.info('Starting Discord Security Bot v6.1 — ULTIMATE MODE + LOCKED ROLES');

    await connectDatabase();
    Logger.success('Database connected');

    await autoMigrate();

    await loadCommands(client);
    await loadEvents(client);
    Logger.success('Commands and events loaded');

    await initializeSecurity(client);
    Logger.success('Anti-Nuke v13.1 initialized — MAXIMUM SECURITY + LOCKED ROLES');

    startUptimeServer(client);
    Logger.success('Uptime server started');

    await client.login(process.env.DISCORD_TOKEN);
    Logger.success(`Bot logged in as ${client.user.tag}`);

  } catch (error) {
    Logger.error('Fatal error:', error);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  Logger.warn('Shutting down...');
  await client.destroy();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  Logger.warn('Shutting down...');
  await client.destroy();
  process.exit(0);
});

initializeBot();
module.exports = client;
