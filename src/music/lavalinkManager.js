/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ LAVALINK MUSIC MANAGER v2.0                                    ║
 * ║ Fixed initialization error handling                            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { Connectors, Kazagumo } = require('kazagumo');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const Logger = require('../utils/logger');
const { EmbedUtil } = require('../utils/embedBuilder');
const GuildSettings = require('../models/GuildSettings');

// Node configuration
function getNodes() {
  const nodes = [];

  // Primary node
  if (process.env.LAVALINK_HOST) {
    nodes.push({
      name: process.env.LAVALINK_NAME || 'Primary',
      host: process.env.LAVALINK_HOST,
      port: parseInt(process.env.LAVALINK_PORT) || 2333,
      password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
      secure: process.env.LAVALINK_SECURE === 'true',
    });
  }

  // Secondary node
  if (process.env.LAVALINK_HOST_2) {
    nodes.push({
      name: process.env.LAVALINK_NAME_2 || 'Secondary',
      host: process.env.LAVALINK_HOST_2,
      port: parseInt(process.env.LAVALINK_PORT_2) || 443,
      password: process.env.LAVALINK_PASSWORD_2 || 'backup-password',
      secure: process.env.LAVALINK_SECURE_2 === 'true',
    });
  }

  return nodes;
}

async function initializeMusic(client) {
  const nodes = getNodes();

  if (nodes.length === 0) {
    Logger.warn('No Lavalink nodes configured. Music system disabled.');
    return;
  }

  try {
    // Check if Kazagumo is properly installed
    if (!Kazagumo || !Connectors || !Connectors.DiscordJS) {
      Logger.warn('Kazagumo not properly installed. Music system disabled.');
      return;
    }

    // Initialize Kazagumo with Shoukaku
    client.kazagumo = new Kazagumo({
      defaultSearchEngine: 'youtube',
      plugins: [],
    }, new Connectors.DiscordJS(client), nodes);

    // Handle Shoukaku events
    client.kazagumo.shoukaku.on('ready', (name) => {
      Logger.music(`Lavalink node "${name}" ready`);
    });

    client.kazagumo.shoukaku.on('error', (name, error) => {
      Logger.error(`Lavalink node "${name}" error:`, error);
    });

    client.kazagumo.shoukaku.on('close', (name, code, reason) => {
      Logger.warn(`Lavalink node "${name}" closed: ${code} - ${reason}`);
    });

    client.kazagumo.shoukaku.on('disconnect', (name) => {
      Logger.warn(`Lavalink node "${name}" disconnected`);
    });

    // Kazagumo player events
    client.kazagumo.on('playerStart', async (player, track) => {
      const guild = client.guilds.cache.get(player.guildId);
      if (!guild) return;

      const channel = guild.channels.cache.get(player.textId);
      if (!channel) return;

      const embed = EmbedUtil.music(
        'Now Playing',
        `**[${track.title}](${track.uri})**\n` +
        `By: ${track.author}\n` +
        `Duration: ${formatDuration(track.length)}\n` +
        `Requested by: ${track.requester || 'Unknown'}`
      )
      .setThumbnail(track.thumbnail || null);

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId('music_pause')
          .setLabel('Pause/Play')
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId('music_skip')
          .setLabel('Skip')
          .setStyle(ButtonStyle.Secondary),
        new ButtonBuilder()
          .setCustomId('music_stop')
          .setLabel('Stop')
          .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
          .setCustomId('music_loop')
          .setLabel('Loop')
          .setStyle(ButtonStyle.Secondary),
      );

      try {
        const msg = await channel.send({ embeds: [embed], components: [row] });
        player.nowPlayingMessage = msg;
      } catch (e) {}
    });

    client.kazagumo.on('playerEnd', async (player) => {
      if (player.nowPlayingMessage) {
        try {
          await player.nowPlayingMessage.delete();
        } catch (e) {}
        player.nowPlayingMessage = null;
      }

      const settings = await GuildSettings.findOne({ guildId: player.guildId });
      if (settings?.mode24_7 && settings.voiceChannelId) {
        return;
      }

      if (!player.queue.length) {
        player.destroy();
      }
    });

    client.kazagumo.on('playerEmpty', async (player) => {
      const settings = await GuildSettings.findOne({ guildId: player.guildId });

      if (settings?.mode24_7) {
        return;
      }

      const guild = client.guilds.cache.get(player.guildId);
      if (guild) {
        const channel = guild.channels.cache.get(player.textId);
        if (channel) {
          const embed = EmbedUtil.music(
            'Queue Ended',
            'The queue has ended. Use `/play` to add more songs!'
          );
          channel.send({ embeds: [embed] }).catch(() => {});
        }
      }

      setTimeout(() => {
        if (!player.queue.length) {
          player.destroy();
        }
      }, 300000);
    });

    client.kazagumo.on('queueEmpty', (player) => {
      Logger.music(`Queue empty in guild ${player.guildId}`);
    });

    Logger.success('Music system initialized');

  } catch (error) {
    Logger.error('Failed to initialize music system:', error.message);
    Logger.warn('Music commands will not work. Check Lavalink configuration.');
  }
}

function formatDuration(ms) {
  if (!ms || ms === 0) return 'Live';

  const seconds = Math.floor((ms / 1000) % 60);
  const minutes = Math.floor((ms / (1000 * 60)) % 60);
  const hours = Math.floor((ms / (1000 * 60 * 60)) % 24);

  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

async function searchTracks(query, requester, engine = 'youtube') {
  try {
    const result = await client.kazagumo.search(query, {
      engine,
      requester,
    });
    return result;
  } catch (error) {
    Logger.error('Search error:', error);
    return { type: 'error', tracks: [] };
  }
}

module.exports = { initializeMusic, formatDuration, searchTracks, getNodes };
