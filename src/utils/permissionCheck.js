/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              PERMISSION CHECK UTILITY                          ║
 * ║  Validates user permissions for commands                      ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { PermissionFlagsBits } = require('discord.js');

const PERMISSION_MAP = {
    'ADMINISTRATOR': PermissionFlagsBits.Administrator,
    'MANAGE_GUILD': PermissionFlagsBits.ManageGuild,
    'MANAGE_CHANNELS': PermissionFlagsBits.ManageChannels,
    'MANAGE_ROLES': PermissionFlagsBits.ManageRoles,
    'MANAGE_MESSAGES': PermissionFlagsBits.ManageMessages,
    'MANAGE_WEBHOOKS': PermissionFlagsBits.ManageWebhooks,
    'MANAGE_NICKNAMES': PermissionFlagsBits.ManageNicknames,
    'KICK_MEMBERS': PermissionFlagsBits.KickMembers,
    'BAN_MEMBERS': PermissionFlagsBits.BanMembers,
    'MODERATE_MEMBERS': PermissionFlagsBits.ModerateMembers,
    'MENTION_EVERYONE': PermissionFlagsBits.MentionEveryone,
    'VIEW_AUDIT_LOG': PermissionFlagsBits.ViewAuditLog,
    'MOVE_MEMBERS': PermissionFlagsBits.MoveMembers,
    'DEAFEN_MEMBERS': PermissionFlagsBits.DeafenMembers,
    'MUTE_MEMBERS': PermissionFlagsBits.MuteMembers,
};

class PermissionUtil {
    /**
     * Check if a member has required permissions
     * @param {GuildMember} member - The member to check
     * @param {string[]} permissions - Array of permission names
     * @returns {boolean}
     */
    static hasPermissions(member, permissions = []) {
        if (!member || !permissions.length) return true;

        // Bot owner bypass
        if (member.id === process.env.OWNER_ID) return true;

        // Server owner bypass
        if (member.guild.ownerId === member.id) return true;

        // Administrator bypass
        if (member.permissions.has(PermissionFlagsBits.Administrator)) return true;

        return permissions.every(perm => {
            const flag = PERMISSION_MAP[perm.toUpperCase()];
            return flag ? member.permissions.has(flag) : false;
        });
    }

    /**
     * Check if bot has required permissions in a channel
     * @param {GuildChannel} channel - The channel to check
     * @param {string[]} permissions - Array of permission names
     * @returns {boolean}
     */
    static botHasPermissions(channel, permissions = []) {
        if (!channel || !channel.guild) return false;

        const botMember = channel.guild.members.me;
        if (!botMember) return false;

        return permissions.every(perm => {
            const flag = PERMISSION_MAP[perm.toUpperCase()];
            return flag ? channel.permissionsFor(botMember).has(flag) : false;
        });
    }

    /**
     * Get missing permissions as a readable string
     * @param {GuildMember} member - The member to check
     * @param {string[]} permissions - Required permissions
     * @returns {string[]}
     */
    static getMissingPermissions(member, permissions = []) {
        const missing = [];

        for (const perm of permissions) {
            const flag = PERMISSION_MAP[perm.toUpperCase()];
            if (!flag || !member.permissions.has(flag)) {
                missing.push(perm.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, l => l.toUpperCase()));
            }
        }

        return missing;
    }

    /**
     * Check if a user is the bot owner
     * @param {string} userId - The user ID
     * @returns {boolean}
     */
    static isOwner(userId) {
        return userId === process.env.OWNER_ID;
    }

    /**
     * Check if a user is a server owner
     * @param {GuildMember} member - The member to check
     * @returns {boolean}
     */
    static isServerOwner(member) {
        return member.guild.ownerId === member.id;
    }

    /**
     * Check dangerous permissions that could be used for nuking
     * @param {PermissionResolvable} permissions - The permissions to check
     * @returns {string[]}
     */
    static getDangerousPermissions(permissions) {
        const dangerous = [];
        const dangerousPerms = [
            PermissionFlagsBits.Administrator,
            PermissionFlagsBits.ManageGuild,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageRoles,
            PermissionFlagsBits.ManageWebhooks,
            PermissionFlagsBits.BanMembers,
            PermissionFlagsBits.KickMembers,
            PermissionFlagsBits.MentionEveryone,
        ];

        for (const perm of dangerousPerms) {
            if (permissions.has(perm)) {
                dangerous.push(Object.keys(PermissionFlagsBits).find(key => PermissionFlagsBits[key] === perm));
            }
        }

        return dangerous;
    }
}

module.exports = { PermissionUtil, PERMISSION_MAP };
