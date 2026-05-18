/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              OWNER COMMAND                                    ║
 * ║  Owner-only commands for bot management                       ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');
const { PermissionUtil } = require('../../utils/permissionCheck');
const Logger = require('../../utils/logger');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('owner')
        .setDescription('Owner-only bot management commands')
        .addSubcommand(subcommand =>
            subcommand.setName('eval')
                .setDescription('Evaluate JavaScript code')
                .addStringOption(option =>
                    option.setName('code')
                        .setDescription('Code to evaluate')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('reload')
                .setDescription('Reload a command')
                .addStringOption(option =>
                    option.setName('command')
                        .setDescription('Command name to reload')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('servers')
                .setDescription('List all servers the bot is in'))
        .addSubcommand(subcommand =>
            subcommand.setName('leave')
                .setDescription('Leave a server')
                .addStringOption(option =>
                    option.setName('guild_id')
                        .setDescription('Guild ID to leave')
                        .setRequired(true)))
        .addSubcommand(subcommand =>
            subcommand.setName('broadcast')
                .setDescription('Broadcast a message to all servers')
                .addStringOption(option =>
                    option.setName('message')
                        .setDescription('Message to broadcast')
                        .setRequired(true))),

    ownerOnly: true,
    cooldown: 0,

    async execute(interaction, client) {
        // Double-check owner
        if (!PermissionUtil.isOwner(interaction.user.id)) {
            return interaction.reply({
                embeds: [EmbedUtil.error('Unauthorized', 'This command is restricted to the bot owner.')],
                ephemeral: true,
            });
        }

        const subcommand = interaction.options.getSubcommand();

        if (subcommand === 'eval') {
            await interaction.deferReply({ ephemeral: true });

            const code = interaction.options.getString('code');

            try {
                // Create safe eval context
                const result = await eval(`(async () => { ${code} })()`);

                const output = typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result);

                const embed = EmbedUtil.success('Eval Result', `
\`\`\`js
${output.slice(0, 4000)}
\`\`\`
                `);

                await interaction.editReply({ embeds: [embed] });

            } catch (error) {
                const embed = EmbedUtil.error('Eval Error', `
\`\`\`js
${error.message}
\`\`\`
                `);

                await interaction.editReply({ embeds: [embed] });
            }

        } else if (subcommand === 'reload') {
            const commandName = interaction.options.getString('command');

            const command = client.commands.get(commandName);
            if (!command) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Not Found', `Command \`${commandName}\` not found.`)],
                    ephemeral: true,
                });
            }

            try {
                delete require.cache[require.resolve(`../${command.category}/${command.fileName}`)];
                const newCommand = require(`../${command.category}/${command.fileName}`);

                client.commands.set(newCommand.data.name, {
                    ...newCommand,
                    category: command.category,
                    fileName: command.fileName,
                });

                await interaction.reply({
                    embeds: [EmbedUtil.success('Reloaded', `Command \`/${commandName}\` has been reloaded.`)],
                });

            } catch (error) {
                await interaction.reply({
                    embeds: [EmbedUtil.error('Reload Failed', error.message)],
                    ephemeral: true,
                });
            }

        } else if (subcommand === 'servers') {
            await interaction.deferReply({ ephemeral: true });

            const guilds = client.guilds.cache.map(g => ({
                name: g.name,
                id: g.id,
                members: g.memberCount,
                owner: g.ownerId,
            }));

            const embed = EmbedUtil.info(
                'Server List',
                `Bot is in **${guilds.length}** servers`
            );

            guilds.slice(0, 25).forEach(guild => {
                embed.addFields({
                    name: guild.name,
                    value: `ID: \`${guild.id}\` | Members: ${guild.members}`,
                    inline: false,
                });
            });

            await interaction.editReply({ embeds: [embed] });

        } else if (subcommand === 'leave') {
            const guildId = interaction.options.getString('guild_id');

            const guild = client.guilds.cache.get(guildId);
            if (!guild) {
                return interaction.reply({
                    embeds: [EmbedUtil.error('Not Found', 'Guild not found.')],
                    ephemeral: true,
                });
            }

            await guild.leave();

            await interaction.reply({
                embeds: [EmbedUtil.success('Left Server', `Left **${guild.name}** (${guildId}).`)],
            });

        } else if (subcommand === 'broadcast') {
            await interaction.deferReply({ ephemeral: true });

            const message = interaction.options.getString('message');
            let sent = 0;
            let failed = 0;

            for (const guild of client.guilds.cache.values()) {
                try {
                    const channel = guild.systemChannel || 
                        guild.channels.cache.find(c => c.type === 0 && c.permissionsFor(guild.members.me).has('SendMessages'));

                    if (channel) {
                        const embed = EmbedUtil.info('Bot Announcement', message)
                            .setFooter({ text: `From: ${interaction.user.tag}` });

                        await channel.send({ embeds: [embed] });
                        sent++;
                    } else {
                        failed++;
                    }
                } catch (e) {
                    failed++;
                }
            }

            await interaction.editReply({
                embeds: [EmbedUtil.success('Broadcast Complete', `Sent to **${sent}** servers. Failed: **${failed}**.`)],
            });
        }
    },
};
