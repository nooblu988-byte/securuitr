/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ GUILD SETTINGS MODEL v4.1                                     ║
 * ║ Added: lockedRoles array for role protection feature          ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');

const lockedRoleSchema = new mongoose.Schema({
  roleId: { type: String, required: true },
  name: { type: String, required: true },
  color: { type: Number, default: 0 },
  permissions: { type: String, default: '0' },
  hoist: { type: Boolean, default: false },
  mentionable: { type: Boolean, default: false },
  lockedBy: { type: String, required: true },
  lockedAt: { type: Date, default: Date.now },
  reason: { type: String, default: 'No reason provided' }
}, { _id: false });

const guildSettingsSchema = new mongoose.Schema({
  guildId: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  securityEnabled: {
    type: Boolean,
    default: true,
  },
  antiNukeEnabled: {
    type: Boolean,
    default: true,
  },
  antiRaidEnabled: {
    type: Boolean,
    default: true,
  },
  antiSpamEnabled: {
    type: Boolean,
    default: true,
  },

  strictMode: {
    type: Boolean,
    default: true,
  },

  nicknameProtection: {
    type: Boolean,
    default: true,
  },

  autoRestore: {
    type: Boolean,
    default: true,
  },

  punishment: {
    type: String,
    enum: ['ban', 'kick', 'timeout', 'strip'],
    default: 'ban',
  },
  timeoutDuration: {
    type: Number,
    default: 3600000,
  },

  limits: {
    channelDelete: { type: Number, default: 2 },
    channelDeleteTime: { type: Number, default: 3000 },
    channelCreate: { type: Number, default: 1 },
    channelCreateTime: { type: Number, default: 3000 },

    categoryCreate: { type: Number, default: 1 },
    categoryCreateTime: { type: Number, default: 3000 },
    categoryDelete: { type: Number, default: 2 },
    categoryDeleteTime: { type: Number, default: 3000 },

    roleDelete: { type: Number, default: 2 },
    roleDeleteTime: { type: Number, default: 3000 },
    roleCreate: { type: Number, default: 1 },
    roleCreateTime: { type: Number, default: 3000 },

    // Role assignment protection
    roleGive: { type: Number, default: 1 },
    roleGiveTime: { type: Number, default: 3000 },

    // Permission grant protection
    rolePermission: { type: Number, default: 1 },
    rolePermissionTime: { type: Number, default: 3000 },

    ban: { type: Number, default: 2 },
    banTime: { type: Number, default: 3000 },
    kick: { type: Number, default: 2 },
    kickTime: { type: Number, default: 3000 },
    prune: { type: Number, default: 1 },
    pruneTime: { type: Number, default: 3000 },

    nicknameChange: { type: Number, default: 2 },
    nicknameChangeTime: { type: Number, default: 60000 },

    webhook: { type: Number, default: 1 },
    webhookTime: { type: Number, default: 3000 },
    emojiDelete: { type: Number, default: 3 },
    emojiDeleteTime: { type: Number, default: 3000 },
    emojiCreate: { type: Number, default: 2 },
    emojiCreateTime: { type: Number, default: 3000 },

    botAdd: { type: Number, default: 1 },
    botAddTime: { type: Number, default: 5000 },

    spam: { type: Number, default: 5 },
    spamTime: { type: Number, default: 5000 },
    everyone: { type: Number, default: 2 },
    everyoneTime: { type: Number, default: 60000 },

    raid: { type: Number, default: 5 },
    raidTime: { type: Number, default: 5000 },
  },

  securityLogChannelId: {
    type: String,
    default: null,
  },

  welcomeChannelId: {
    type: String,
    default: null,
  },
  verificationRoleId: {
    type: String,
    default: null,
  },

  // 🔒 LOCKED ROLES — NEW FIELD
  lockedRoles: {
    type: [lockedRoleSchema],
    default: []
  },

  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

guildSettingsSchema.statics.getSettings = async function(guildId) {
  let settings = await this.findOne({ guildId }).lean();

  if (!settings) {
    settings = await this.create({ guildId });
    settings = await this.findOne({ guildId }).lean();
  }

  return settings;
};

guildSettingsSchema.statics.updateSettings = async function(guildId, updates) {
  return await this.findOneAndUpdate(
    { guildId },
    { ...updates, updatedAt: new Date() },
    { new: true, upsert: true }
  ).lean();
};

guildSettingsSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('GuildSettings', guildSettingsSchema);
