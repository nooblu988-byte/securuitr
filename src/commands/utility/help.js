/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              HELP COMMAND                                     ║
 * ║  Display all available commands                               ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('help')
        .setDescription('Display all available commands')
        .addStringOption(option =>
            option.setName('category')
                .setDescription('Command category')
                .addChoices(
                    { name: 'Moderation', value: 'moderation' },
                    { name: 'Security', value: 'security' },
                    { name: 'Music', value: 'music' },
                    { name: 'Utility', value: 'utility' },
                )
                .setRequired(false)),

    cooldown: 5,

    async execute(interaction, client) {
        const category = interaction.options.getString('category');

        if (category) {
            const commands = client.commands.filter(cmd => cmd.category === category);

            const embed = EmbedUtil.info(
                `${category.charAt(0).toUpperCase() + category.slice(1)} Commands`,
                `Found **${commands.size}** command(s)`
            );

            commands.forEach(cmd => {
                embed.addFields({
                    name: `/${cmd.data.name}`,
                    value: cmd.data.description,
                    inline: false,
                });
            });

            return interaction.reply({ embeds: [embed] });
        }

        // Main help embed
        const embed = EmbedUtil.info(
            '🛡️ Security Bot Help',
            'Advanced Discord Anti-Nuke & Security Bot with Music System'
        ).addFields(
            { name: '🔨 Moderation', value: '`/ban`, `/kick`, `/timeout`, `/purge`, `/slowmode`, `/lock`, `/warn`, `/warnings`', inline: false },
            { name: '🛡️ Security', value: '`/security`, `/whitelist`, `/backup`, `/logs`', inline: false },
            { name: '🎵 Music', value: '`/play`, `/skip`, `/stop`, `/queue`, `/loop`, `/volume`, `/nowplaying`', inline: false },
            { name: '⚙️ Utility', value: '`/help`, `/ping`, `/stats`, `/owner`', inline: false },
        );

        await interaction.reply({ embeds: [embed] });
    },
};
