const { REST, Routes } = require('discord.js');
const config = require('./config');
const { commands } = require('./commands');

(async () => {
  const rest = new REST({version:'10'}).setToken(config.token);
  await rest.put(Routes.applicationCommands(config.clientId), {body:commands});
  console.log(`تم تسجيل ${commands.length} أمر سلاش بنجاح.`);
})().catch(err=>{ console.error(err); process.exit(1); });
