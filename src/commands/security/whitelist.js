/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              WHITELIST COMMAND                                ║
 * ║  Manage trusted users exempt from security checks            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const Whitelist = require('../../models/Whitelist');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('whitelist')
        .setDescription('Manage security whitelist')
        .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
        .addSubcommand(subcommand =>
            subcommand.setName('add')
                .setDescription('Add a user/role to the whitelist')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to whitelist')
                        .setRequired(false))
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('Role to whitelist')
                        .setRequired(false))
                .addStringOption(option =>
                    option.setName('reason')
                        .setDescription('Reason for whitelisting')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('remove')
                .setDescription('Remove a user/role from the whitelist')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to remove')
                        .setRequired(false))
                .addRoleOption(option =>
                    option.setName('role')
                        .setDescription('Role to remove')
                        .setRequired(false)))
        .addSubcommand(subcommand =>
            subcommand.setName('list')
                .setDescription('View current whitelist'))
        .addSubcommand(subcommand =>
            subcommand.setName('check')
                .setDescription('Check if a user is whitelisted')
                .addUserOption(option =>
                    option.setName('user')
                        .setDescription('User to check')
                        .setRequired(true))),

    permissions: ['ADMINISTRATOR'],
    botPermissions: ['MANAGE_GUILD'],
    cooldown: 5,

    async execute(interaction, client) {
        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'add') {
            const user = interaction.options.getUser('user');
            const role = interaction.options.getRole('role');
            const reason = interaction.options.getString('reason') || 'No reason provided';

            if (!user && !role) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Invalid Input', 'Please specify a user or role to whitelist.')],
                    ephemeral: true,
                });
            }

            const whitelist = await Whitelist.getWhitelist(interaction.guild.id);

            if (user) {
                await whitelist.addEntry('user', user.id, interaction.user.id, reason);
                await client.security.reloadWhitelist(interaction.guild.id);

                return interaction.reply({
                    embeds: [EmbedUtil.success('Whitelisted', `**${user.tag}** has been added to the whitelist.`)],
                });
            }

            if (role) {
                await whitelist.addEntry('role', role.id, interaction.user.id, reason);
                await client.security.reloadWhitelist(interaction.guild.id);

                return interaction.reply({
                    embeds: [EmbedUtil.success('Whitelisted', `**${role.name}** has been added to the whitelist.`)],
                });
            }

        } else if (subcommand === 'remove') {
            const user = interaction.options.getUser('user');
            const role = interaction.options.getRole('role');

            if (!user && !role) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Invalid Input', 'Please specify a user or role to remove.')],
                    ephemeral: true,
                });
            }

            const whitelist = await Whitelist.getWhitelist(interaction.guild.id);

            if (user) {
                await whitelist.removeEntry(user.id, 'user');
                await client.security.reloadWhitelist(interaction.guild.id);

                return interaction.reply({
                    embeds: [EmbedUtil.success('Removed', `**${user.tag}** has been removed from the whitelist.`)],
                });
            }

            if (role) {
                await whitelist.removeEntry(role.id, 'role');
                await client.security.reloadWhitelist(interaction.guild.id);

                return interaction.reply({
                    embeds: [EmbedUtil.success('Removed', `**${role.name}** has been removed from the whitelist.`)],
                });
            }

        } else if (subcommand === 'list') {
            const whitelist = await Whitelist.getWhitelist(interaction.guild.id);

            const users = whitelist.entries.filter(e => e.type === 'user');
            const roles = whitelist.entries.filter(e => e.type === 'role');

            const embed = EmbedUtil.info(
                'Security Whitelist',
                `Trusted users and roles for **${interaction.guild.name}**`
            );

            if (users.length > 0) {
                embed.addFields({
                    name: `Users (${users.length})`,
                    value: users.map(u => `<@${u.id}> - ${u.reason}`).join('\n') || 'None',
                    inline: false,
                });
            }

            if (roles.length > 0) {
                embed.addFields({
                    name: `Roles (${roles.length})`,
                    value: roles.map(r => `<@&${r.id}> - ${r.reason}`).join('\n') || 'None',
                    inline: false,
                });
            }

            if (users.length === 0 && roles.length === 0) {
                embed.setDescription('No entries in the whitelist. Use `/whitelist add` to add trusted users.');
            }

            await interaction.reply({ embeds: [embed] });

        } else if (subcommand === 'check') {
            const user = interaction.options.getUser('user');

            const isWhitelisted = await client.security.isWhitelisted(
                interaction.guild.id,
                user.id,
                await interaction.guild.members.fetch(user.id).catch(() => null)
            );

            const status = isWhitelisted ? '✅ Whitelisted' : '❌ Not Whitelisted';

            await interaction.reply({
                embeds: [EmbedUtil.info('Whitelist Check', `**${user.tag}** is ${status}`)],
            });
        }
    },
};
