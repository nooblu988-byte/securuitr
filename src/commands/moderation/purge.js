/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ PURGE COMMAND v4.0 - MAXIMUM SPEED                             ║
 * ║ Parallel deletion + No delays + Optimized fetching            ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Delete messages ULTRA FAST')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(option =>
      option.setName('amount')
        .setDescription('Number of messages (1-1000)')
        .setMinValue(1)
        .setMaxValue(1000)
        .setRequired(true))
    .addUserOption(option =>
      option.setName('user')
        .setDescription('Filter by user')
        .setRequired(false))
    .addStringOption(option =>
      option.setName('reason')
        .setDescription('Reason')
        .setRequired(false)),

  permissions: ['MANAGE_MESSAGES'],
  botPermissions: ['MANAGE_MESSAGES', 'READ_MESSAGE_HISTORY'],
  cooldown: 2,

  async execute(interaction, client) {
    const amount = interaction.options.getInteger('amount');
    const targetUser = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason';

    await interaction.deferReply({ ephemeral: true });

    try {
      const channel = interaction.channel;
      const twoWeeksAgo = Date.now() - 1209600000;
      let messagesToDelete = [];
      let lastId = null;
      let fetched = 0;

      // FAST FETCH
      while (fetched < amount) {
        const options = { limit: Math.min(amount - fetched, 100) };
        if (lastId) options.before = lastId;

        const batch = await channel.messages.fetch(options);
        if (batch.size === 0) break;

        for (const [, msg] of batch) {
          if (targetUser && msg.author.id !== targetUser.id) continue;
          if (msg.createdTimestamp > twoWeeksAgo) {
            messagesToDelete.push(msg);
          }
        }

        lastId = batch.last().id;
        fetched += batch.size;
        if (batch.size < 100) break;
      }

      if (messagesToDelete.length === 0) {
        return interaction.editReply({
          embeds: [EmbedUtil.warning('No Messages', 'No deletable messages found.')],
        });
      }

      // ULTRA FAST DELETE
      let totalDeleted = 0;
      const bulkDeletable = messagesToDelete.filter(m => m.createdTimestamp > twoWeeksAgo);

      // Bulk delete in parallel chunks
      const chunks = [];
      for (let i = 0; i < bulkDeletable.length; i += 100) {
        chunks.push(bulkDeletable.slice(i, i + 100));
      }

      for (const chunk of chunks) {
        try {
          const deleted = await channel.bulkDelete(chunk, true);
          totalDeleted += deleted.size;
        } catch (err) {
          // Parallel individual delete fallback
          const deletes = chunk.map(msg => msg.delete().catch(() => {}));
          const results = await Promise.allSettled(deletes);
          totalDeleted += results.filter(r => r.status === 'fulfilled').length;
        }
      }

      const embed = EmbedUtil.success(
        'PURGED',
        `Deleted **${totalDeleted}** messages in **${Date.now() - interaction.createdTimestamp}ms**`
      ).addFields(
        { name: 'Channel', value: `<#${channel.id}>`, inline: true },
        { name: 'Filter', value: targetUser ? targetUser.tag : 'None', inline: true },
        { name: 'Speed', value: 'MAX', inline: true },
      );

      await interaction.editReply({ embeds: [embed] });
      setTimeout(() => interaction.deleteReply().catch(() => {}), 3000);

    } catch (error) {
      await interaction.editReply({
        embeds: [EmbedUtil.error('Failed', error.message)],
      });
    }
  },
};
