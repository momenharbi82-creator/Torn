const fs = require('node:fs');
const path = require('node:path');
const Database = require('better-sqlite3');

const dir = path.join(process.cwd(), 'data');
fs.mkdirSync(dir, { recursive: true });
const db = new Database(path.join(dir, 'torn.sqlite'));
db.pragma('journal_mode = WAL');

db.exec(`
CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id TEXT PRIMARY KEY,
  log_channel_id TEXT,
  welcome_channel_id TEXT,
  staff_role_id TEXT,
  welcome_message TEXT DEFAULT 'ياهلا {user} نورت السيرفر! 🎉'
);
CREATE TABLE IF NOT EXISTS warnings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  moderator_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE TABLE IF NOT EXISTS suggestions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  guild_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
`);

const getSettings = db.prepare('SELECT * FROM guild_settings WHERE guild_id = ?');
const upsert = db.prepare(`
INSERT INTO guild_settings (guild_id, log_channel_id, welcome_channel_id, staff_role_id, welcome_message)
VALUES (@guild_id, @log_channel_id, @welcome_channel_id, @staff_role_id, @welcome_message)
ON CONFLICT(guild_id) DO UPDATE SET
 log_channel_id=excluded.log_channel_id,
 welcome_channel_id=excluded.welcome_channel_id,
 staff_role_id=excluded.staff_role_id,
 welcome_message=excluded.welcome_message
`);
function settings(guildId) {
  return getSettings.get(guildId) || {
    guild_id: guildId, log_channel_id: null, welcome_channel_id: null,
    staff_role_id: null, welcome_message: 'ياهلا {user} نورت السيرفر! 🎉'
  };
}
function saveSettings(guildId, patch) {
  const current = settings(guildId);
  upsert.run({ ...current, ...patch, guild_id: guildId });
}
module.exports = {
  db, settings, saveSettings,
  addWarning: db.prepare('INSERT INTO warnings (guild_id,user_id,moderator_id,reason) VALUES (?,?,?,?)'),
  getWarnings: db.prepare('SELECT * FROM warnings WHERE guild_id=? AND user_id=? ORDER BY id DESC LIMIT 20'),
  addSuggestion: db.prepare('INSERT INTO suggestions (guild_id,user_id,content) VALUES (?,?,?)')
};
