/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WARNING MODEL                                    ║
 * ║  Stores user warnings with moderation actions                   ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');

const WarningSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    userTag: { type: String, required: true },

    // Warning details
    moderatorId: { type: String, required: true },
    moderatorTag: { type: String, required: true },
    reason: { type: String, required: true },

    // Points system (configurable)
    points: { type: Number, default: 1 },

    // Status
    active: { type: Boolean, default: true },
    appealed: { type: Boolean, default: false },
    appealReason: { type: String, default: null },

    // Timestamps
    createdAt: { type: Date, default: Date.now },
    expiresAt: { type: Date, default: null },
    removedAt: { type: Date, default: null },
    removedBy: { type: String, default: null },
});

WarningSchema.index({ guildId: 1, userId: 1, active: 1 });

// Static methods
WarningSchema.statics.addWarning = async function(data) {
    return await this.create(data);
};

WarningSchema.statics.getActiveWarnings = async function(guildId, userId) {
    return await this.find({ 
        guildId, 
        userId, 
        active: true,
        $or: [
            { expiresAt: null },
            { expiresAt: { $gt: new Date() } }
        ]
    }).sort({ createdAt: -1 });
};

WarningSchema.statics.getWarningCount = async function(guildId, userId) {
    return await this.countDocuments({ 
        guildId, 
        userId, 
        active: true,
        $or: [
            { expiresAt: null },
            { expiresAt: { $gt: new Date() } }
        ]
    });
};

WarningSchema.statics.removeWarning = async function(warningId, removedBy) {
    return await this.findByIdAndUpdate(
        warningId,
        { 
            active: false, 
            removedAt: new Date(), 
            removedBy 
        },
        { new: true }
    );
};

WarningSchema.statics.clearWarnings = async function(guildId, userId, clearedBy) {
    return await this.updateMany(
        { guildId, userId, active: true },
        { 
            active: false, 
            removedAt: new Date(), 
            removedBy: clearedBy 
        }
    );
};

module.exports = mongoose.model('Warning', WarningSchema);
