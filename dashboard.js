const express = require('express');
const session = require('express-session');
const { EmbedBuilder } = require('discord.js');
const config = require('./config');
const { settings, saveSettings } = require('./db');

const app = express();
app.use(express.urlencoded({extended:false}));
app.use(session({secret:config.sessionSecret,resave:false,saveUninitialized:false,cookie:{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',maxAge:86400000}}));

const style = `
*{box-sizing:border-box}body{margin:0;background:#0b0b12;color:#f4f1fa;font-family:Tahoma,Arial;direction:rtl}
.wrap{max-width:980px;margin:50px auto;padding:24px}.card{background:#151520;border:1px solid #29283a;border-radius:18px;padding:22px;margin:16px 0}
h1{color:#c4a7ff}h2{margin-top:0}p{color:#b8b4c7}.btn{display:inline-block;background:#7c3aed;color:white;padding:12px 18px;border:0;border-radius:10px;text-decoration:none;cursor:pointer}
input,select{width:100%;padding:12px;margin:8px 0 16px;background:#0d0d16;border:1px solid #39364b;color:white;border-radius:9px}
label{display:block;color:#d8d3e6}small{color:#9892a8}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px}
a{color:#c4a7ff}.muted{color:#999}
`;
const page = (title, body, user='') => `<!doctype html><html lang="ar"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Torn</title><style>${style}</style><body><main class="wrap"><h1>⚡ Torn Dashboard</h1>${user?`<p>مرحباً ${escapeHtml(user)}</p>`:''}${body}<p class="muted">Torn Bot • لوحة تحكم تجريبية</p></main></body></html>`;
function escapeHtml(s=''){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function auth(req,res,next){if(!req.session.user)return res.redirect('/');next();}
async function getAccessToken(code){
  const body=new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,grant_type:'authorization_code',code,redirect_uri:config.redirectUri});
  const r=await fetch('https://discord.com/api/oauth2/token',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body});
  if(!r.ok)throw new Error('OAuth token exchange failed');return r.json();
}
async function discordGet(path,token){const r=await fetch('https://discord.com/api/v10'+path,{headers:{Authorization:`Bearer ${token}`}});if(!r.ok)throw new Error('Discord API request failed');return r.json();}
app.get('/',(req,res)=>{
 if(req.session.user)return res.redirect('/dashboard');
 const url='https://discord.com/oauth2/authorize?'+new URLSearchParams({client_id:config.clientId,redirect_uri:config.redirectUri,response_type:'code',scope:'identify guilds'});
 res.send(page('تسجيل الدخول',`<section class="card"><h2>مرحباً بك في Torn</h2><p>لوحة تحكم عربية لإدارة إعدادات بوت Torn.</p><a class="btn" href="${url}">الدخول بواسطة Discord</a></section>`));
});
app.get('/auth/callback',async(req,res)=>{
 try{
  const token=await getAccessToken(req.query.code);
  const [user,guilds]=await Promise.all([discordGet('/users/@me',token.access_token),discordGet('/users/@me/guilds',token.access_token)]);
  req.session.user={id:user.id,username:user.username,accessToken:token.access_token,guilds};
  res.redirect('/dashboard');
 }catch(e){console.error(e);res.status(500).send(page('خطأ','<section class="card">تعذر تسجيل الدخول. تحقق من إعدادات OAuth2 و Redirect URI.</section>'));}
});
app.get('/dashboard',auth,(req,res)=>{
 const manageable=req.session.user.guilds.filter(g=>(BigInt(g.permissions)&BigInt(0x8n))===BigInt(0x8n));
 const cards=manageable.map(g=>`<a class="card" style="display:block;text-decoration:none" href="/guild/${g.id}"><h2>${escapeHtml(g.name)}</h2><small>فتح إعدادات السيرفر ←</small></a>`).join('');
 res.send(page('السيرفرات',`<section class="card"><h2>سيرفراتك</h2><p>اختر سيرفراً تملك فيه صلاحية Administrator.</p><div class="grid">${cards||'<p>لم نعثر على سيرفرات بصلاحية Administrator.</p>'}</div><p><a href="/logout">تسجيل الخروج</a></p></section>`,req.session.user.username));
});
app.get('/guild/:id',auth,(req,res)=>{
 const g=req.session.user.guilds.find(x=>x.id===req.params.id && (BigInt(x.permissions)&BigInt(0x8n))===BigInt(0x8n));
 if(!g)return res.status(403).send(page('مرفوض','<section class="card">ليس لديك صلاحية إدارة هذا السيرفر.</section>'));
 const s=settings(g.id);
 const channels=(req.app.locals.client.guilds.cache.get(g.id)?.channels.cache.filter(c=>c.isTextBased()).map(c=>`<option value="${c.id}">${escapeHtml(c.name)}</option>`).join(''))||'';
 const roles=(req.app.locals.client.guilds.cache.get(g.id)?.roles.cache.map(r=>`<option value="${r.id}">${escapeHtml(r.name)}</option>`).join(''))||'';
 const body=`<section class="card"><h2>${escapeHtml(g.name)} — الإعدادات</h2>
 <form method="post" action="/guild/${g.id}">
 <label>قناة اللوق</label><select name="log_channel_id"><option value="">بدون</option>${channels}</select>
 <label>قناة الترحيب</label><select name="welcome_channel_id"><option value="">بدون</option>${channels}</select>
 <label>رتبة فريق الدعم</label><select name="staff_role_id"><option value="">بدون</option>${roles}</select>
 <label>رسالة الترحيب (استخدم {user} لذكر العضو)</label><input name="welcome_message" maxlength="180" value="${escapeHtml(s.welcome_message)}">
 <button class="btn">حفظ الإعدادات</button></form><p><a href="/dashboard">العودة للسيرفرات</a></p></section>`;
 res.send(page('إعدادات السيرفر',body,req.session.user.username));
});
app.post('/guild/:id',auth,(req,res)=>{
 const g=req.session.user.guilds.find(x=>x.id===req.params.id && (BigInt(x.permissions)&BigInt(0x8n))===BigInt(0x8n));
 if(!g)return res.status(403).send('Forbidden');
 const validChannels=new Set((req.app.locals.client.guilds.cache.get(g.id)?.channels.cache.filter(c=>c.isTextBased()).map(c=>c.id))||[]);
 const validRoles=new Set((req.app.locals.client.guilds.cache.get(g.id)?.roles.cache.map(r=>r.id))||[]);
 const log=req.body.log_channel_id||null, welcome=req.body.welcome_channel_id||null, role=req.body.staff_role_id||null;
 if((log&&!validChannels.has(log))||(welcome&&!validChannels.has(welcome))||(role&&!validRoles.has(role)))return res.status(400).send('قيمة غير صالحة');
 saveSettings(g.id,{log_channel_id:log,welcome_channel_id:welcome,staff_role_id:role,welcome_message:String(req.body.welcome_message||'').slice(0,180)});
 res.redirect('/guild/'+g.id);
});
app.get('/logout',(req,res)=>req.session.destroy(()=>res.redirect('/')));
module.exports={startDashboard(client){app.locals.client=client;app.listen(config.port,()=>console.log(`لوحة Torn تعمل على ${config.dashboardUrl}`));}};
