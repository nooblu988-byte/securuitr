/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WHITELIST MODEL                                  ║
 * ║  Stores trusted users/roles/bots exempt from security         ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');

const WhitelistEntrySchema = new mongoose.Schema({
    type: { 
        type: String, 
        enum: ['user', 'role', 'bot', 'channel'], 
        required: true 
    },
    id: { type: String, required: true },
    addedBy: { type: String, required: true },
    addedAt: { type: Date, default: Date.now },
    reason: { type: String, default: 'No reason provided' },
    expiresAt: { type: Date, default: null }, // Optional expiration
});

const WhitelistSchema = new mongoose.Schema({
    guildId: { 
        type: String, 
        required: true, 
        unique: true,
        index: true 
    },
    entries: [WhitelistEntrySchema],

    // Auto-whitelist server owner
    ownerBypass: { type: Boolean, default: true },

    // Auto-whitelist bots with specific roles
    autoWhitelistBots: { type: Boolean, default: false },

    createdAt: { type: Date, default: Date.now },
    updatedAt: { type: Date, default: Date.now },
});

WhitelistSchema.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

// Instance methods
WhitelistSchema.methods.isWhitelisted = function(id, type = 'user') {
    const entry = this.entries.find(e => e.id === id && e.type === type);
    if (!entry) return false;

    // Check expiration
    if (entry.expiresAt && new Date() > entry.expiresAt) {
        return false;
    }

    return true;
};

WhitelistSchema.methods.addEntry = function(type, id, addedBy, reason = '', expiresAt = null) {
    // Remove existing entry if present
    this.entries = this.entries.filter(e => !(e.id === id && e.type === type));

    this.entries.push({
        type,
        id,
        addedBy,
        reason,
        expiresAt,
        addedAt: new Date(),
    });

    return this.save();
};

WhitelistSchema.methods.removeEntry = function(id, type) {
    this.entries = this.entries.filter(e => !(e.id === id && e.type === type));
    return this.save();
};

// Static methods
WhitelistSchema.statics.getWhitelist = async function(guildId) {
    let whitelist = await this.findOne({ guildId });
    if (!whitelist) {
        whitelist = await this.create({ guildId });
    }
    return whitelist;
};

module.exports = mongoose.model('Whitelist', WhitelistSchema);
