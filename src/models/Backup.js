/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              BACKUP MODEL                                     ║
 * ║  Stores server backups for auto-restore functionality         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');

const ChannelBackupSchema = new mongoose.Schema({
    id: String,
    name: String,
    type: String,
    parentId: String,
    position: Number,
    permissionOverwrites: [mongoose.Schema.Types.Mixed],
    topic: String,
    nsfw: Boolean,
    rateLimitPerUser: Number,
    bitrate: Number,
    userLimit: Number,
});

const RoleBackupSchema = new mongoose.Schema({
    id: String,
    name: String,
    color: Number,
    hoist: Boolean,
    icon: String,
    unicodeEmoji: String,
    position: Number,
    permissions: String,
    mentionable: Boolean,
    managed: Boolean,
});

const BackupSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    backupId: { type: String, required: true, unique: true },

    // Backup metadata
    name: { type: String, default: 'Automatic Backup' },
    createdBy: { type: String, required: true },
    createdAt: { type: Date, default: Date.now },

    // Server data
    guildName: String,
    guildIcon: String,
    guildBanner: String,

    // Backup data
    roles: [RoleBackupSchema],
    channels: [ChannelBackupSchema],

    // Settings
    afkChannelId: String,
    afkTimeout: Number,
    systemChannelId: String,
    verificationLevel: Number,
    defaultMessageNotifications: Number,
    explicitContentFilter: Number,

    // Size info
    roleCount: Number,
    channelCount: Number,

    // Auto-restore settings
    autoRestore: { type: Boolean, default: false },
});

BackupSchema.index({ guildId: 1, createdAt: -1 });

// Static methods
BackupSchema.statics.createBackup = async function(guildId, data) {
    return await this.create({ guildId, ...data });
};

BackupSchema.statics.getLatestBackup = async function(guildId) {
    return await this.findOne({ guildId }).sort({ createdAt: -1 });
};

BackupSchema.statics.getBackups = async function(guildId, limit = 10) {
    return await this.find({ guildId })
        .sort({ createdAt: -1 })
        .limit(limit);
};

module.exports = mongoose.model('Backup', BackupSchema);
