/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║              MUSIC BUTTON HANDLER                             ║
 * ║  Handles button interactions for music controls               ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { EmbedUtil } = require('../utils/embedBuilder');

async function handleMusicButton(interaction, client) {
    const player = client.kazagumo.players.get(interaction.guild.id);

    if (!player) {
        return interaction.reply({
            embeds: [EmbedUtil.error('Not Playing', 'No music is currently playing.')],
            ephemeral: true,
        });
    }

    // Check voice channel
    if (interaction.member.voice.channel?.id !== player.voiceId) {
        return interaction.reply({
            embeds: [EmbedUtil.error('Wrong Channel', 'You must be in the same voice channel.')],
            ephemeral: true,
        });
    }

    switch (interaction.customId) {
        case 'music_pause':
            if (player.paused) {
                await player.pause(false);
                await interaction.reply({ content: '▶️ Resumed', ephemeral: true });
            } else {
                await player.pause(true);
                await interaction.reply({ content: '⏸️ Paused', ephemeral: true });
            }
            break;

        case 'music_skip':
            await player.skip();
            await interaction.reply({ content: '⏭️ Skipped', ephemeral: true });
            break;

        case 'music_stop':
            player.queue.clear();
            await player.destroy();
            await interaction.reply({ content: '⏹️ Stopped', ephemeral: true });
            break;

        case 'music_loop':
            const currentLoop = player.loop;
            const newLoop = currentLoop === 0 ? 1 : currentLoop === 1 ? 2 : 0;
            player.setLoop(newLoop);

            const loopNames = ['Disabled', 'Track', 'Queue'];
            await interaction.reply({ content: `🔁 Loop: ${loopNames[newLoop]}`, ephemeral: true });
            break;

        default:
            await interaction.reply({ content: 'Unknown button', ephemeral: true });
    }
}

module.exports = { handleMusicButton };
