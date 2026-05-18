/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              BOT CONFIGURATION                                ║
 * ║  Central configuration for the bot                            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

require('dotenv').config();

module.exports = {
    // Bot Settings
    token: process.env.DISCORD_TOKEN,
    clientId: process.env.CLIENT_ID,
    ownerId: process.env.OWNER_ID,

    // Database
    mongodbUri: process.env.MONGODB_URI,

    // Lavalink Nodes
    lavalink: {
        nodes: [
            {
                name: process.env.LAVALINK_NAME || 'Primary',
                host: process.env.LAVALINK_HOST,
                port: parseInt(process.env.LAVALINK_PORT) || 2333,
                password: process.env.LAVALINK_PASSWORD || 'youshallnotpass',
                secure: process.env.LAVALINK_SECURE === 'true',
            },
            ...(process.env.LAVALINK_HOST_2 ? [{
                name: process.env.LAVALINK_NAME_2 || 'Secondary',
                host: process.env.LAVALINK_HOST_2,
                port: parseInt(process.env.LAVALINK_PORT_2) || 443,
                password: process.env.LAVALINK_PASSWORD_2 || 'backup-password',
                secure: process.env.LAVALINK_SECURE_2 === 'true',
            }] : []),
        ],
    },

    // Spotify (Optional)
    spotify: {
        clientId: process.env.SPOTIFY_CLIENT_ID,
        clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
    },

    // Express Server
    port: parseInt(process.env.PORT) || 3000,

    // Security Defaults
    defaultPunishment: process.env.DEFAULT_PUNISHMENT || 'ban',
    defaultLimits: {
        ban: parseInt(process.env.DEFAULT_BAN_LIMIT) || 3,
        kick: parseInt(process.env.DEFAULT_KICK_LIMIT) || 3,
        channelDelete: parseInt(process.env.DEFAULT_CHANNEL_DELETE_LIMIT) || 3,
        channelCreate: parseInt(process.env.DEFAULT_CHANNEL_CREATE_LIMIT) || 3,
        roleDelete: parseInt(process.env.DEFAULT_ROLE_DELETE_LIMIT) || 3,
        roleCreate: parseInt(process.env.DEFAULT_ROLE_CREATE_LIMIT) || 3,
        webhook: parseInt(process.env.DEFAULT_WEBHOOK_LIMIT) || 2,
        botAdd: parseInt(process.env.DEFAULT_BOT_ADD_LIMIT) || 1,
        emojiDelete: parseInt(process.env.DEFAULT_EMOJI_LIMIT) || 3,
        emojiCreate: parseInt(process.env.DEFAULT_EMOJI_LIMIT) || 3,
        prune: parseInt(process.env.DEFAULT_PRUNE_LIMIT) || 1,
        everyone: parseInt(process.env.DEFAULT_EVERYONE_LIMIT) || 2,
        spam: parseInt(process.env.DEFAULT_SPAM_LIMIT) || 5,
        spamTime: parseInt(process.env.DEFAULT_SPAM_TIME) || 5000,
    },

    // Music Defaults
    defaultVolume: parseInt(process.env.DEFAULT_VOLUME) || 80,
    enable24_7: process.env.ENABLE_24_7 === 'true',
};
