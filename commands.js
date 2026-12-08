const {
  SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle
} = require('discord.js');
const { addWarning, getWarnings, addSuggestion, settings } = require('./db');

const commands = [
  new SlashCommandBuilder().setName('ping').setDescription('يعرض سرعة استجابة البوت'),
  new SlashCommandBuilder().setName('help').setDescription('يعرض قائمة أوامر Torn'),
  new SlashCommandBuilder().setName('warn').setDescription('إعطاء تحذير لعضو')
    .addUserOption(o=>o.setName('العضو').setDescription('العضو المستهدف').setRequired(true))
    .addStringOption(o=>o.setName('السبب').setDescription('سبب التحذير').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('warnings').setDescription('عرض تحذيرات عضو')
    .addUserOption(o=>o.setName('العضو').setDescription('العضو').setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('kick').setDescription('طرد عضو')
    .addUserOption(o=>o.setName('العضو').setDescription('العضو').setRequired(true))
    .addStringOption(o=>o.setName('السبب').setDescription('السبب').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder().setName('ban').setDescription('حظر عضو')
    .addUserOption(o=>o.setName('العضو').setDescription('العضو').setRequired(true))
    .addStringOption(o=>o.setName('السبب').setDescription('السبب').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName('timeout').setDescription('إسكات عضو لمدة بالدقائق')
    .addUserOption(o=>o.setName('العضو').setDescription('العضو').setRequired(true))
    .addIntegerOption(o=>o.setName('الدقائق').setDescription('من 1 إلى 40320').setMinValue(1).setMaxValue(40320).setRequired(true))
    .addStringOption(o=>o.setName('السبب').setDescription('السبب').setRequired(false))
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('clear').setDescription('حذف عدد من الرسائل')
    .addIntegerOption(o=>o.setName('العدد').setDescription('من 1 إلى 100').setMinValue(1).setMaxValue(100).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName('lock').setDescription('قفل القناة الحالية')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('unlock').setDescription('فتح القناة الحالية')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('set-log').setDescription('تحديد قناة اللوق')
    .addChannelOption(o=>o.setName('القناة').setDescription('قناة اللوق').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('set-welcome').setDescription('تحديد قناة الترحيب')
    .addChannelOption(o=>o.setName('القناة').setDescription('قناة الترحيب').addChannelTypes(ChannelType.GuildText).setRequired(true))
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ticket-panel').setDescription('إرسال لوحة فتح التذاكر')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('suggest').setDescription('إرسال اقتراح')
    .addStringOption(o=>o.setName('الاقتراح').setDescription('اكتب اقتراحك').setMaxLength(1000).setRequired(true)),
  new SlashCommandBuilder().setName('server').setDescription('معلومات السيرفر')
].map(c=>c.toJSON());

async function logAction(guild, title, description, color = 0x7c3aed) {
  const cfg = settings(guild.id);
  if (!cfg.log_channel_id) return;
  const channel = await guild.channels.fetch(cfg.log_channel_id).catch(()=>null);
  if (!channel || !channel.isTextBased()) return;
  const embed = new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setTimestamp();
  await channel.send({ embeds:[embed] }).catch(()=>{});
}

async function handleCommand(interaction) {
  const { commandName, guild, member } = interaction;
  if (!guild) return interaction.reply({content:'هذا الأمر يعمل داخل السيرفر فقط.', ephemeral:true});
  const target = interaction.options.getUser('العضو');
  const reason = interaction.options.getString('السبب') || 'لم يتم تحديد سبب';
  if (commandName === 'ping') return interaction.reply(`🏓 Pong! ${interaction.client.ws.ping}ms`);
  if (commandName === 'help') {
    const embed = new EmbedBuilder().setColor(0x7c3aed).setTitle('Torn | قائمة الأوامر')
      .setDescription('**الإدارة:** /warn /warnings /kick /ban /timeout /clear /lock /unlock\n**الإعدادات:** /set-log /set-welcome /ticket-panel\n**عام:** /ping /server /suggest');
    return interaction.reply({embeds:[embed], ephemeral:true});
  }
  if (commandName === 'warn') {
    addWarning.run(guild.id, target.id, interaction.user.id, reason);
    await logAction(guild, '⚠️ تحذير جديد', `العضو: ${target}\nالمشرف: ${interaction.user}\nالسبب: ${reason}`, 0xf59e0b);
    return interaction.reply({content:`تم تحذير ${target} بنجاح.`, ephemeral:true});
  }
  if (commandName === 'warnings') {
    const rows = getWarnings.all(guild.id, target.id);
    return interaction.reply({content: rows.length ? rows.map(w=>`#${w.id} — ${w.reason} (${w.created_at})`).join('\n') : 'لا توجد تحذيرات مسجلة.', ephemeral:true});
  }
  if (commandName === 'kick' || commandName === 'ban' || commandName === 'timeout') {
    const m = await guild.members.fetch(target.id).catch(()=>null);
    if (!m) return interaction.reply({content:'لم أجد العضو داخل السيرفر.',ephemeral:true});
    if (target.id === interaction.user.id) return interaction.reply({content:'لا يمكنك تطبيق هذا الإجراء على نفسك.',ephemeral:true});
    if (!m.manageable) return interaction.reply({content:'رتبة البوت يجب أن تكون أعلى من رتبة العضو.',ephemeral:true});
    if (commandName === 'kick') await m.kick(reason);
    if (commandName === 'ban') await m.ban({reason});
    if (commandName === 'timeout') await m.timeout(interaction.options.getInteger('الدقائق')*60000, reason);
    await logAction(guild, `إجراء إداري: ${commandName}`, `العضو: ${target}\nبواسطة: ${interaction.user}\nالسبب: ${reason}`, 0xef4444);
    return interaction.reply({content:`تم تنفيذ الأمر على ${target}.`,ephemeral:true});
  }
  if (commandName === 'clear') {
    const count = interaction.options.getInteger('العدد');
    const deleted = await interaction.channel.bulkDelete(count, true);
    return interaction.reply({content:`تم حذف ${deleted.size} رسالة.`,ephemeral:true});
  }
  if (commandName === 'lock' || commandName === 'unlock') {
    const everyone = guild.roles.everyone;
    await interaction.channel.permissionOverwrites.edit(everyone, {SendMessages: commandName === 'unlock' ? null : false});
    return interaction.reply({content: commandName === 'lock' ? '🔒 تم قفل القناة.' : '🔓 تم فتح القناة.'});
  }
  if (commandName === 'set-log' || commandName === 'set-welcome') {
    const channel = interaction.options.getChannel('القناة');
    const field = commandName === 'set-log' ? 'log_channel_id' : 'welcome_channel_id';
    const { saveSettings } = require('./db');
    saveSettings(guild.id, {[field]:channel.id});
    return interaction.reply({content:`تم حفظ القناة: ${channel}`,ephemeral:true});
  }
  if (commandName === 'ticket-panel') {
    const embed = new EmbedBuilder().setColor(0x7c3aed).setTitle('Torn Support')
      .setDescription('تحتاج مساعدة؟ اضغط الزر بالأسفل لفتح تذكرة خاصة مع فريق الدعم.');
    const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('torn_open_ticket').setLabel('فتح تذكرة').setEmoji('🎫').setStyle(ButtonStyle.Primary));
    return interaction.reply({embeds:[embed],components:[row]});
  }
  if (commandName === 'suggest') {
    const content = interaction.options.getString('الاقتراح');
    addSuggestion.run(guild.id, interaction.user.id, content);
    const embed = new EmbedBuilder().setColor(0x22c55e).setTitle('💡 اقتراح جديد').setDescription(content).setFooter({text:`بواسطة ${interaction.user.tag}`});
    const msg = await interaction.channel.send({embeds:[embed]});
    await msg.react('👍'); await msg.react('👎');
    return interaction.reply({content:'تم إرسال اقتراحك بنجاح.',ephemeral:true});
  }
  if (commandName === 'server') {
    const embed = new EmbedBuilder().setColor(0x7c3aed).setTitle(guild.name)
      .addFields({name:'الأعضاء',value:String(guild.memberCount),inline:true},{name:'القنوات',value:String(guild.channels.cache.size),inline:true},{name:'تاريخ الإنشاء',value:`<t:${Math.floor(guild.createdTimestamp/1000)}:D>`,inline:true});
    return interaction.reply({embeds:[embed]});
  }
}

module.exports = { commands, handleCommand, logAction };
