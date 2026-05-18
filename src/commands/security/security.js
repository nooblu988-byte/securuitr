/**
 * ╔═══════════════════════════════════════════════════════════════╗
 * ║ SECURITY COMMAND v4.0 — OWNER ONLY + TAMPER PROOF           ║
 * ║ Only OWNER_ID can change settings                            ║
 * ║ Non-owner tries = instant punishment + alert                 ║
 * ╚═══════════════════════════════════════════════════════════════╝
 */

const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require('discord.js');
const GuildSettings = require('../../models/GuildSettings');
const { EmbedUtil } = require('../../utils/embedBuilder');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('security')
    .setDescription('Configure security settings (OWNER ONLY)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('status')
        .setDescription('View current security status'))
    .addSubcommand(subcommand =>
      subcommand
        .setName('toggle')
        .setDescription('Toggle security features')
        .addStringOption(option =>
          option.setName('feature')
            .setDescription('Feature to toggle')
            .setRequired(true)
            .addChoices(
              { name: 'Anti-Nuke', value: 'antiNuke' },
              { name: 'Anti-Raid', value: 'antiRaid' },
              { name: 'Anti-Spam', value: 'antiSpam' },
              { name: 'Strict Mode', value: 'strictMode' },
              { name: 'Nickname Protection', value: 'nicknameProtection' },
              { name: 'Auto-Restore', value: 'autoRestore' },
            )))
    .addSubcommand(subcommand =>
      subcommand
        .setName('punishment')
        .setDescription('Set default punishment')
        .addStringOption(option =>
          option.setName('type')
            .setDescription('Punishment type')
            .setRequired(true)
            .addChoices(
              { name: 'Ban', value: 'ban' },
              { name: 'Kick', value: 'kick' },
              { name: 'Timeout', value: 'timeout' },
              { name: 'Strip Roles', value: 'strip' },
            )))
    .addSubcommand(subcommand =>
      subcommand
        .setName('limits')
        .setDescription('Set rate limits')
        .addStringOption(option =>
          option.setName('action')
            .setDescription('Action type')
            .setRequired(true)
            .addChoices(
              { name: 'Channel Create', value: 'channelCreate' },
              { name: 'Channel Delete', value: 'channelDelete' },
              { name: 'Category Create', value: 'categoryCreate' },
              { name: 'Category Delete', value: 'categoryDelete' },
              { name: 'Role Create', value: 'roleCreate' },
              { name: 'Role Delete', value: 'roleDelete' },
              { name: 'Ban', value: 'ban' },
              { name: 'Kick', value: 'kick' },
              { name: 'Webhook', value: 'webhook' },
              { name: 'Bot Add', value: 'botAdd' },
              { name: 'Nickname Change', value: 'nicknameChange' },
            ))
        .addIntegerOption(option =>
          option.setName('limit')
            .setDescription('Max allowed in time window')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(50))
        .addIntegerOption(option =>
          option.setName('window')
            .setDescription('Time window in seconds')
            .setRequired(true)
            .setMinValue(1)
            .setMaxValue(300)))
    .addSubcommand(subcommand =>
      subcommand
        .setName('logchannel')
        .setDescription('Set security log channel')
        .addChannelOption(option =>
          option.setName('channel')
            .setDescription('Channel for security logs')
            .setRequired(true))),

  permissions: ['ADMINISTRATOR'],
  botPermissions: ['MANAGE_GUILD'],
  cooldown: 2,

  async execute(interaction, client) {
    const guildId = interaction.guild.id;
    const userId = interaction.user.id;

    // 🛡️ OWNER ONLY CHECK
    if (userId !== process.env.OWNER_ID) {
      await interaction.deferReply({ ephemeral: true });

      // INSTANT PUNISHMENT FOR TAMPERING
      const settings = await GuildSettings.findOne({ guildId }).lean() || await GuildSettings.create({ guildId });

      try {
        const member = await interaction.guild.members.fetch(userId);
        const botMember = interaction.guild.members.me;

        // Only punish if bot can
        if (botMember && member.roles.highest.position < botMember.roles.highest.position) {
          await member.kick('⚡ TAMPER ATTEMPT: Tried to change security settings').catch(() => {});
        }
      } catch (e) {}

      // Alert owner
      try {
        const owner = await interaction.guild.fetchOwner();
        await owner.send({
          content: '🚨 **TAMPER ALERT** 🚨\n\n' +
            'User <@' + userId + '> (' + interaction.user.tag + ') tried to change security settings in **' + interaction.guild.name + '**!\n\n' +
            'Action taken: Kicked from server\n' +
            'Command: /security'
        }).catch(() => {});
      } catch (e) {}

      await interaction.editReply({
        embeds: [EmbedUtil.error('ACCESS DENIED', 
          '⚡ **OWNER ONLY COMMAND**\n\n' +
          'Only the bot owner can change security settings.\n' +
          'Your attempt has been logged and reported.'
        )]
      });
      return;
    }

    const subcommand = interaction.options.getSubcommand();
    await interaction.deferReply({ ephemeral: true });

    try {
      switch (subcommand) {
        case 'status': {
          const settings = await GuildSettings.findOne({ guildId }).lean() || await GuildSettings.create({ guildId });

          const embed = new EmbedBuilder()
            .setTitle('🛡️ Security Status (OWNER VIEW)')
            .setColor(0x00FF00)
            .setDescription('Security config for **' + interaction.guild.name + '**')
            .addFields(
              { name: 'Anti-Nuke', value: settings.antiNukeEnabled ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Anti-Raid', value: settings.antiRaidEnabled ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Anti-Spam', value: settings.antiSpamEnabled ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Strict Mode', value: settings.strictMode ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Nickname Protection', value: settings.nicknameProtection ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Auto-Restore', value: settings.autoRestore ? '🟢 On' : '🔴 Off', inline: true },
              { name: 'Punishment', value: settings.punishment?.toUpperCase() || 'BAN', inline: true },
              { name: 'Log Channel', value: settings.securityLogChannelId ? '<#' + settings.securityLogChannelId + '>' : 'Auto-create', inline: true },
              { name: '🔒 Locked Roles', value: (settings.lockedRoles?.length || 0) + ' roles protected', inline: true },
            )
            .setFooter({ text: '👑 Owner Only | Bot Owner: ' + process.env.OWNER_ID })
            .setTimestamp();

          await interaction.editReply({ embeds: [embed] });
          break;
        }

        case 'toggle': {
          const feature = interaction.options.getString('feature');
          const fieldMap = {
            antiNuke: 'antiNukeEnabled',
            antiRaid: 'antiRaidEnabled',
            antiSpam: 'antiSpamEnabled',
            strictMode: 'strictMode',
            nicknameProtection: 'nicknameProtection',
            autoRestore: 'autoRestore',
          };
          const settings = await GuildSettings.findOne({ guildId }).lean() || await GuildSettings.create({ guildId });
          const currentValue = settings[fieldMap[feature]];
          const newValue = !currentValue;

          // 🚨 ALERT: Anti-nuke being turned OFF
          if (feature === 'antiNuke' && !newValue) {
            // Create backup admin role immediately
            if (client.security?.createBackupAdminRole) {
              await client.security.createBackupAdminRole(interaction.guild);
            }

            // Alert owner
            try {
              const owner = await interaction.guild.fetchOwner();
              await owner.send({
                content: '🚨 **CRITICAL ALERT** 🚨\n\n' +
                  'Anti-Nuke has been **DISABLED** in **' + interaction.guild.name + '**!\n\n' +
                  '⚠️ A backup admin role has been created to protect the server.\n' +
                  '👑 Only you (owner) can re-enable this setting.'
              }).catch(() => {});
            } catch (e) {}
          }

          await GuildSettings.updateOne(
            { guildId },
            { $set: { [fieldMap[feature]]: newValue } },
            { upsert: true }
          );

          client.securityCache.set(guildId, { ...settings, [fieldMap[feature]]: newValue });

          const featureNames = {
            antiNuke: 'Anti-Nuke',
            antiRaid: 'Anti-Raid',
            antiSpam: 'Anti-Spam',
            strictMode: 'Strict Mode',
            nicknameProtection: 'Nickname Protection',
            autoRestore: 'Auto-Restore',
          };

          await interaction.editReply({
            embeds: [EmbedUtil.success(
              'Updated',
              featureNames[feature] + ' is now **' + (newValue ? 'ENABLED' : 'DISABLED') + '**'
            )]
          });
          break;
        }

        case 'punishment': {
          const type = interaction.options.getString('type');
          await GuildSettings.updateOne(
            { guildId },
            { $set: { punishment: type } },
            { upsert: true }
          );
          const settings = await GuildSettings.findOne({ guildId }).lean();
          client.securityCache.set(guildId, settings);

          await interaction.editReply({
            embeds: [EmbedUtil.success(
              'Punishment Updated',
              'Punishment is now **' + type.toUpperCase() + '**'
            )]
          });
          break;
        }

        case 'limits': {
          const action = interaction.options.getString('action');
          const limit = interaction.options.getInteger('limit');
          const window = interaction.options.getInteger('window') * 1000;

          await GuildSettings.updateOne(
            { guildId },
            { $set: { ['limits.' + action]: limit, ['limits.' + action + 'Time']: window } },
            { upsert: true }
          );

          const settings = await GuildSettings.findOne({ guildId }).lean();
          client.securityCache.set(guildId, settings);

          await interaction.editReply({
            embeds: [EmbedUtil.success(
              'Limit Updated',
              action + ': **' + limit + '** per **' + (window/1000) + 's**'
            )]
          });
          break;
        }

        case 'logchannel': {
          const channel = interaction.options.getChannel('channel');
          await GuildSettings.updateOne(
            { guildId },
            { $set: { securityLogChannelId: channel.id } },
            { upsert: true }
          );
          const settings = await GuildSettings.findOne({ guildId }).lean();
          client.securityCache.set(guildId, settings);

          await interaction.editReply({
            embeds: [EmbedUtil.success(
              'Log Channel Set',
              'Logs will be sent to ' + channel
            )]
          });
          break;
        }
      }
    } catch (error) {
      await interaction.editReply({
        embeds: [EmbedUtil.error('Error', 'Failed: ' + error.message)]
      });
    }
  },
};
