/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              COOLDOWN MANAGER                                 ║
 * ║  Manages command cooldowns per user to prevent spam           ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { Collection } = require('discord.js');

class CooldownManager {
    constructor() {
        this.cooldowns = new Collection();
    }

    /**
     * Check if user is on cooldown for a command
     * @param {string} commandName - The command name
     * @param {string} userId - The user ID
     * @param {number} cooldownAmount - Cooldown duration in milliseconds
     * @returns {Object} - { onCooldown: boolean, remainingTime: number }
     */
    checkCooldown(commandName, userId, cooldownAmount) {
        if (!this.cooldowns.has(commandName)) {
            this.cooldowns.set(commandName, new Collection());
        }

        const now = Date.now();
        const timestamps = this.cooldowns.get(commandName);

        if (timestamps.has(userId)) {
            const expirationTime = timestamps.get(userId) + cooldownAmount;

            if (now < expirationTime) {
                const remainingTime = expirationTime - now;
                return { onCooldown: true, remainingTime };
            }
        }

        return { onCooldown: false, remainingTime: 0 };
    }

    /**
     * Set cooldown for a user on a command
     * @param {string} commandName - The command name
     * @param {string} userId - The user ID
     */
    setCooldown(commandName, userId) {
        if (!this.cooldowns.has(commandName)) {
            this.cooldowns.set(commandName, new Collection());
        }
        this.cooldowns.get(commandName).set(userId, Date.now());
    }

    /**
     * Clear expired cooldowns to prevent memory leaks
     */
    clearExpired() {
        const now = Date.now();

        for (const [commandName, timestamps] of this.cooldowns) {
            for (const [userId, timestamp] of timestamps) {
                // Remove cooldowns older than 1 hour
                if (now - timestamp > 3600000) {
                    timestamps.delete(userId);
                }
            }

            if (timestamps.size === 0) {
                this.cooldowns.delete(commandName);
            }
        }
    }
}

// Global cooldown manager instance
const cooldownManager = new CooldownManager();

// Auto-clear expired cooldowns every 10 minutes
setInterval(() => cooldownManager.clearExpired(), 600000);

module.exports = { CooldownManager, cooldownManager };
