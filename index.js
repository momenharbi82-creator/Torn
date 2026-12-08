const {
  Client, GatewayIntentBits, Partials, ChannelType, PermissionFlagsBits,
  EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle
} = require('discord.js');
const config = require('./config');
const { handleCommand, logAction } = require('./commands');
const { settings } = require('./db');
const { startDashboard } = require('./dashboard');

const client = new Client({
  intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages,GatewayIntentBits.MessageContent],
  partials:[Partials.Channel,Partials.Message,Partials.GuildMember]
});

client.once('ready',()=>{
 console.log(`Torn is online as ${client.user.tag}`);
 client.user.setActivity('إدارة السيرفرات | /help');
 startDashboard(client);
});

client.on('interactionCreate',async interaction=>{
 try{
  if(interaction.isChatInputCommand()) return await handleCommand(interaction);
  if(interaction.isButton() && interaction.customId==='torn_open_ticket'){
   const existing=interaction.guild.channels.cache.find(c=>c.name===`ticket-${interaction.user.id}` && c.type===ChannelType.GuildText);
   if(existing)return interaction.reply({content:`لديك تذكرة مفتوحة بالفعل: ${existing}`,ephemeral:true});
   const cfg=settings(interaction.guild.id);
   const overwrites=[
    {id:interaction.guild.roles.everyone.id,deny:[PermissionFlagsBits.ViewChannel]},
    {id:interaction.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]},
    {id:client.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ManageChannels]}
   ];
   if(cfg.staff_role_id)overwrites.push({id:cfg.staff_role_id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory]});
   const ch=await interaction.guild.channels.create({name:`ticket-${interaction.user.id}`,type:ChannelType.GuildText,permissionOverwrites:overwrites});
   const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('torn_close_ticket').setLabel('إغلاق التذكرة').setStyle(ButtonStyle.Danger));
   await ch.send({content:`مرحباً ${interaction.user}، اشرح لنا كيف نقدر نساعدك.`,components:[row]});
   return interaction.reply({content:`تم فتح تذكرتك: ${ch}`,ephemeral:true});
  }
  if(interaction.isButton() && interaction.customId==='torn_close_ticket'){
   const isStaff=interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels);
   if(!isStaff && !interaction.channel.name.includes(interaction.user.id))return interaction.reply({content:'هذه التذكرة ليست لك.',ephemeral:true});
   await interaction.reply({content:'سيتم إغلاق التذكرة خلال ثوانٍ.'});
   setTimeout(()=>interaction.channel.delete().catch(()=>{}),3000);
  }
 }catch(err){
  console.error(err);
  const msg={content:'حدث خطأ أثناء تنفيذ العملية. تأكد من صلاحيات البوت وحاول مجدداً.',ephemeral:true};
  if(interaction.replied||interaction.deferred)await interaction.followUp(msg).catch(()=>{});
  else await interaction.reply(msg).catch(()=>{});
 }
});

client.on('guildMemberAdd',async member=>{
 const cfg=settings(member.guild.id);
 if(!cfg.welcome_channel_id)return;
 const channel=await member.guild.channels.fetch(cfg.welcome_channel_id).catch(()=>null);
 if(channel?.isTextBased()){
  const content=(cfg.welcome_message||'ياهلا {user} نورت السيرفر! 🎉').replaceAll('{user}',`${member}`);
  await channel.send({content}).catch(()=>{});
 }
});
client.on('guildMemberRemove',member=>logAction(member.guild,'👋 مغادرة عضو',`العضو: ${member.user?.tag||member.id}`,0xef4444));
client.on('messageDelete',message=>{
 if(!message.guild||message.author?.bot)return;
 logAction(message.guild,'🗑️ حذف رسالة',`الكاتب: ${message.author}\nالقناة: ${message.channel}\nالمحتوى: ${(message.content||'مرفق/محتوى غير نصي').slice(0,900)}`,0xef4444);
});
client.on('messageUpdate',(oldMsg,newMsg)=>{
 if(!newMsg.guild||newMsg.author?.bot||oldMsg.content===newMsg.content)return;
 logAction(newMsg.guild,'✏️ تعديل رسالة',`الكاتب: ${newMsg.author}\nالقناة: ${newMsg.channel}\nقبل: ${(oldMsg.content||'').slice(0,400)}\nبعد: ${(newMsg.content||'').slice(0,400)}`,0xf59e0b);
});

client.login(config.token);
