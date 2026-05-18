/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              SECURITY LOG MODEL                               ║
 * ║  Logs all security events and punishments                     ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const mongoose = require('mongoose');

const SecurityLogSchema = new mongoose.Schema({
    guildId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    userTag: { type: String, required: true },

    // Event details
    action: { 
        type: String, 
        enum: [
            'ban', 'kick', 'timeout', 'strip',
            'channel_delete', 'channel_create',
            'role_delete', 'role_create',
            'webhook_create', 'bot_add',
            'emoji_delete', 'emoji_create',
            'prune', 'everyone_spam', 'spam', 'raid'
        ],
        required: true 
    },

    // Severity level
    severity: { 
        type: String, 
        enum: ['low', 'medium', 'high', 'critical'], 
        default: 'medium' 
    },

    // Details
    targetId: { type: String, default: null },
    targetName: { type: String, default: null },
    reason: { type: String, default: 'Security violation detected' },

    // Count at time of event
    count: { type: Number, default: 1 },
    limit: { type: Number, default: 0 },

    // Punishment applied
    punishment: { 
        type: String, 
        enum: ['ban', 'kick', 'timeout', 'strip', 'warn', 'none'],
        default: 'none'
    },
    punishmentSuccess: { type: Boolean, default: false },
    punishmentReason: { type: String, default: '' },

    // Timestamp
    timestamp: { type: Date, default: Date.now },

    // Additional metadata
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
});

// Indexes for efficient querying
SecurityLogSchema.index({ guildId: 1, timestamp: -1 });
SecurityLogSchema.index({ userId: 1, action: 1, timestamp: -1 });
SecurityLogSchema.index({ timestamp: -1 });

// Static methods
SecurityLogSchema.statics.logEvent = async function(data) {
    return await this.create(data);
};

SecurityLogSchema.statics.getRecentEvents = async function(guildId, hours = 24) {
    const since = new Date(Date.now() - hours * 60 * 60 * 1000);
    return await this.find({ 
        guildId, 
        timestamp: { $gte: since } 
    }).sort({ timestamp: -1 }).limit(100);
};

SecurityLogSchema.statics.getUserHistory = async function(guildId, userId, limit = 50) {
    return await this.find({ guildId, userId })
        .sort({ timestamp: -1 })
        .limit(limit);
};

SecurityLogSchema.statics.getStats = async function(guildId, days = 7) {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    return await this.aggregate([
        { $match: { guildId, timestamp: { $gte: since } } },
        {
            $group: {
                _id: '$action',
                count: { $sum: 1 },
                punishments: { 
                    $sum: { 
                        $cond: [{ $ne: ['$punishment', 'none'] }, 1, 0] 
                    } 
                },
            },
        },
        { $sort: { count: -1 } },
    ]);
};

module.exports = mongoose.model('SecurityLog', SecurityLogSchema);
