/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ AUTO ROLE COMMAND                                             ║
 * ║ /autorole setup @role — Set auto role for new members        ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('autorole')
        .setDescription('Setup auto role for new members')
        .addSubcommand(sub =>
            sub.setName('setup')
                .setDescription('Set auto role')
                .addRoleOption(opt =>
                    opt.setName('role')
                        .setDescription('Role to give new members')
                        .setRequired(true)
                )
        )
        .addSubcommand(sub =>
            sub.setName('remove')
                .setDescription('Remove auto role')
        )
        .addSubcommand(sub =>
            sub.setName('view')
                .setDescription('View current auto role')
        ),

    cooldown: 5,

    async execute(interaction, client) {
        await interaction.deferReply({ ephemeral: true });

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'setup') {
            const role = interaction.options.getRole('role');

            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
                return interaction.editReply({ content: '❌ You need Manage Roles permission!' });
            }

            if (role.position >= interaction.guild.members.me.roles.highest.position) {
                return interaction.editReply({ content: '❌ I cannot assign this role (too high)!' });
            }

            if (client.security?.setAutoRole) {
                client.security.setAutoRole(interaction.guild.id, role.id);
                return interaction.editReply({ 
                    content: `✅ Auto role set to ${role.name}! New members will get this role.` 
                });
            }

            return interaction.editReply({ content: '❌ Security system not loaded!' });
        }

        if (subcommand === 'remove') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles)) {
                return interaction.editReply({ content: '❌ You need Manage Roles permission!' });
            }

            if (client.security?.setAutoRole) {
                client.security.setAutoRole(interaction.guild.id, null);
                return interaction.editReply({ content: '✅ Auto role removed!' });
            }

            return interaction.editReply({ content: '❌ Security system not loaded!' });
        }

        if (subcommand === 'view') {
            const autoRoleId = client.security?.getAutoRole?.(interaction.guild.id);
            if (!autoRoleId) {
                return interaction.editReply({ content: 'ℹ️ No auto role set!' });
            }

            const role = interaction.guild.roles.cache.get(autoRoleId);
            if (!role) {
                return interaction.editReply({ content: '❌ Auto role not found (may be deleted)!' });
            }

            return interaction.editReply({ content: `ℹ️ Current auto role: ${role.name}` });
        }
    },
};
