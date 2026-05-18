const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');
const { EmbedUtil } = require('../../utils/embedBuilder');

const data = new SlashCommandBuilder()
 .setName('nick')
 .setDescription('Change a member nickname')
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
 .addUserOption(option =>
 option.setName('user')
 .setDescription('User to change nickname')
 .setRequired(true))
 .addStringOption(option =>
 option.setName('nickname')
 .setDescription('New nickname (leave empty to reset)')
 .setRequired(false));

async function execute(interaction, client) {
 try {
 await interaction.deferReply({ ephemeral: false });

 const targetUser = interaction.options.getUser('user');
 const newNickname = interaction.options.getString('nickname');

 await changeNickname(interaction, targetUser, newNickname, false);
 } catch (error) {
 console.error('Nick slash error:', error);
 try {
 if (interaction.deferred || interaction.replied) {
 await interaction.editReply({
 embeds: [EmbedUtil.error('Error', 'Failed: ' + error.message)]
 });
 } else {
 await interaction.reply({
 embeds: [EmbedUtil.error('Error', 'Failed: ' + error.message)],
 ephemeral: true
 });
 }
 } catch (e) {}
 }
}

async function run(message, args, client) {
 try {
 if (!message.member.permissions.has(PermissionFlagsBits.ManageNicknames)) {
 return message.reply({
 embeds: [EmbedUtil.error('No Permission', 'You need Manage Nicknames permission.')]
 });
 }

 if (!message.guild.members.me.permissions.has(PermissionFlagsBits.ManageNicknames)) {
 return message.reply({
 embeds: [EmbedUtil.error('Bot Permission', 'I need Manage Nicknames permission.')]
 });
 }

 const target = message.mentions.members.first() || message.guild.members.cache.get(args[0]);

 if (!target) {
 return message.reply({
 embeds: [EmbedUtil.error('Usage', '.nick @user <newname>\nExample: .nick @nooblu pro_player')]
 });
 }

 let newNickname = args.slice(1).join(' ');

 if (!newNickname || newNickname.toLowerCase() === 'reset') {
 newNickname = null;
 }

 await changeNickname(message, target.user, newNickname, true);
 } catch (error) {
 console.error('Nick prefix error:', error);
 message.reply({
 embeds: [EmbedUtil.error('Error', 'Failed: ' + error.message)]
 }).catch(() => {});
 }
}

async function changeNickname(context, targetUser, newNickname, isPrefix) {
 const guild = context.guild;
 const member = await guild.members.fetch(targetUser.id).catch(() => null);

 if (!member) {
 const reply = { embeds: [EmbedUtil.error('Error', 'User not found in this server.')] };
 if (isPrefix) return context.reply(reply);
 return context.editReply(reply);
 }

 if (member.id === guild.ownerId) {
 const reply = { embeds: [EmbedUtil.error('Owner', 'Cannot change the server owner nickname.')] };
 if (isPrefix) return context.reply(reply);
 return context.editReply(reply);
 }

 const botMember = guild.members.me;
 const botHighestForCheck = botMember.roles.highest;

 if (member.roles.highest.position >= botHighestForCheck.position) {
 const reply = {
 embeds: [EmbedUtil.error('Hierarchy', 'I cannot change the nickname of this user (they have a higher or equal role).')]
 };
 if (isPrefix) return context.reply(reply);
 return context.editReply(reply);
 }

 if (isPrefix && context.member) {
 if (member.roles.highest.position >= context.member.roles.highest.position) {
 return context.reply({
 embeds: [EmbedUtil.error('Hierarchy', 'You cannot change the nickname of this user (they have a higher or equal role).')]
 });
 }
 }

 try {
 const oldNick = member.nickname || member.user.username;
 await member.setNickname(newNickname || null, 'Changed by ' + (isPrefix ? context.author.tag : context.user.tag));

 const embed = EmbedUtil.success(
 'Nickname Changed',
 '**User:** ' + targetUser.tag + ' (' + targetUser.id + ')\n' +
 '**Old:** ' + oldNick + '\n' +
 '**New:** ' + (newNickname || member.user.username)
 ).addFields(
 { name: 'Changed By', value: isPrefix ? context.author.tag : context.user.tag, inline: true },
 { name: 'Channel', value: '<#' + context.channel.id + '>', inline: true }
 );

 const reply = { embeds: [embed] };

 if (isPrefix) {
 await context.reply(reply);
 } else {
 await context.editReply(reply);
 }

 try {
 const settings = await context.client.security.getSettings(guild.id);
 if (settings?.securityLogChannelId) {
 const logChannel = await guild.channels.fetch(settings.securityLogChannelId).catch(() => null);
 if (logChannel) {
 const logEmbed = EmbedUtil.info(
 'Nickname Changed',
 '**Target:** ' + targetUser.tag + '\n' +
 '**Old:** ' + oldNick + '\n' +
 '**New:** ' + (newNickname || member.user.username) + '\n' +
 '**By:** ' + (isPrefix ? context.author.tag : context.user.tag)
 );
 await logChannel.send({ embeds: [logEmbed] }).catch(() => {});
 }
 }
 } catch (e) {}

 } catch (error) {
 console.error('Nick change error:', error);
 const reply = {
 embeds: [EmbedUtil.error('Failed', 'Could not change nickname: ' + error.message)]
 };
 if (isPrefix) return context.reply(reply);
 return context.editReply(reply);
 }
}

module.exports = {
 data,
 execute,
 name: 'nick',
 description: "Change a member's nickname",
 aliases: ['nickname', 'setnick', 'setname'],
 permissions: ['MANAGE_NICKNAMES'],
 botPermissions: ['MANAGE_NICKNAMES'],
 cooldown: 3,
 usage: '.nick @user <newname>',
 category: 'moderation',
 run
};