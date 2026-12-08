# Torn — بوت ديسكورد شامل

بوت عربي مبني باستخدام **Node.js + discord.js v14** مع لوحة تحكم ويب.

## الموجود في النسخة الأولى
- أوامر سلاش: `/ping`، `/help`، `/warn`، `/warnings`، `/kick`، `/ban`، `/timeout`، `/clear`، `/lock`، `/unlock`، `/set-log`، `/set-welcome`، `/ticket-panel`، `/suggest`، `/server`.
- تذاكر خاصة بزر فتح وزر إغلاق.
- سجل حذف/تعديل الرسائل ومغادرة الأعضاء.
- ترحيب تلقائي.
- لوحة ويب لتحديد قنوات اللوق والترحيب ورتبة الدعم ورسالة الترحيب.
- حفظ التحذيرات والإعدادات في SQLite.

> هذه نقطة بداية عملية قابلة للتطوير، وليست نظام حماية متقدم ضد raid أو anti-nuke. لا تمنح البوت صلاحيات Administrator إلا إذا كنت تفهم المخاطر؛ امنحه أقل الصلاحيات اللازمة.

## المتطلبات
- Node.js 20 أو أحدث.
- تطبيق وبوت من Discord Developer Portal.
- تفعيل **Server Members Intent** و **Message Content Intent** من صفحة Bot > Privileged Gateway Intents.
- صلاحيات البوت: View Channels, Send Messages, Embed Links, Read Message History, Manage Messages, Kick Members, Ban Members, Moderate Members, Manage Channels, Manage Roles (عند الحاجة).

## الإعداد
1. نزّل Node.js 20+.
2. فك ضغط المشروع وافتح الطرفية داخل مجلد `Torn_Discord_Bot`.
3. نفّذ:
   ```bash
   npm install
   ```
4. انسخ `.env.example` إلى ملف اسمه `.env` واملأ:
   - `DISCORD_TOKEN`: توكن البوت (لا تشاركه مع أحد).
   - `CLIENT_ID`: Application ID.
   - `CLIENT_SECRET`: OAuth2 Client Secret.
   - `REDIRECT_URI`: مثال `http://localhost:3000/auth/callback`.
   - `SESSION_SECRET`: نص عشوائي طويل.
5. في Discord Developer Portal > OAuth2 > Redirects أضف نفس `REDIRECT_URI` حرفياً.
6. في OAuth2 URL Generator اختر scopes: `bot` و `applications.commands`، ثم أضف البوت لسيرفرك بالصلاحيات المطلوبة.
7. سجّل أوامر السلاش:
   ```bash
   npm run deploy
   ```
8. شغّل البوت ولوحة التحكم:
   ```bash
   npm start
   ```
9. افتح `http://localhost:3000` وسجّل الدخول بديسكورد.

## استضافة 24/7
شغّل المشروع على VPS أو خدمة استضافة Node.js تدعم تطبيقات طويلة التشغيل. عيّن متغيرات `.env` في لوحة الاستضافة، ولا ترفع ملف `.env` إلى GitHub. تأكد أن `REDIRECT_URI` يستخدم HTTPS في الإنتاج، وأن إعداد Discord OAuth2 يطابقه تماماً.

## ملاحظات مهمة
- الأوامر المقيدة تظهر وفق صلاحيات Discord الافتراضية، ويجب أيضاً أن يمتلك البوت صلاحيات Discord اللازمة.
- `/clear` لا يحذف الرسائل الأقدم من 14 يوماً بسبب قيود Discord.
- لوحة التحكم في هذه النسخة تتطلب صلاحية Administrator في السيرفر.
- SQLite مناسب لبداية بوت صغير/متوسط؛ استخدم PostgreSQL عند التوسع.
- لا يوجد نظام نسخ احتياطي تلقائي لقاعدة البيانات حتى الآن.
