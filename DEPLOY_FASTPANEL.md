# KafedraProfi — Webdock VDS + FastPanel Deployment Qo'llanmasi

Ushbu qo'llanma loyihani **Docker'siz**, to'g'ridan-to'g'ri **Webdock VDS** serverida **FastPanel** orqali MySQL 8.0 + PHP 8.3/8.4 + Nginx bilan ishga tushirish uchun mo'ljallangan.

## 1. FastPanel'da Sayt va Ma'lumotlar Bazasi Yaratish
1. FastPanel -> **Sites** -> **Create site** -> domeningizni kiriting (masalan `kafedra.univer.uz`).
2. **PHP version:** `8.3` yoki `8.4` ni tanlang va PHP sozlamalarida `upload_max_filesize = 20M`, `post_max_size = 64M` qo'ying *(TTJ rasmlari va hujjatlar uchun)*.
3. **Database:** Sayt yaratishda yoki **Databases** bo'limidan yangi **MySQL 8.0** baza (`kafedraprofi`) va foydalanuvchi yarating.
4. **SSL sertifikat:** **SSL** -> **Let's Encrypt** sertifikatini oling va **Force HTTPS** ni yoqing *(Telegram Mini App uchun HTTPS majburiy)*.
5. **Nginx Root Directory:** Sayt sozlamalarida `Root directory` ni loyihaning `/public` papkasiga yo'naltiring:
   - Masalan: `/var/www/user/data/www/kafedra.univer.uz/public`
   - FastPanel PHP/Laravel rewrite (`try_files $uri $uri/ /index.php?$query_string;`) yoqilganligini tekshiring.

## 2. Loyiha Fayllarini Yuklash va Yig'ish
SSH orqali serverga kirib, sayt papkasiga o'ting:
```bash
cd /var/www/user/data/www/kafedra.univer.uz

# 1. PHP paketlari (production)
composer install --no-dev -o

# 2. Frontend React + Vite build
npm ci && npm run build

# 3. Environment faylini sozlash
cp .env.production.example .env
php artisan key:generate
```
So'ng `.env` faylida quyidagilarni to'ldiring:
- `APP_URL=https://kafedra.univer.uz`
- `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`
- `TELEGRAM_BOT_TOKEN=...`
- `TELEGRAM_BOT_USERNAME=KafedraPlan_Bot`
- `TELEGRAM_WEBHOOK_SECRET=...` (ixtiyoriy xavfsiz tasodifiy satr)

## 3. Migratsiya, Seeder va Ruxsatlar
```bash
php artisan migrate --force
php artisan db:seed --force   # Faqat birinchi marta demo/admin uchun
php artisan config:cache
php artisan route:cache
php artisan view:cache
```
`storage/` va `bootstrap/cache/` papkalariga PHP foydalanuvchisi yozish huquqiga ega ekanligini tekshiring.

## 4. Cron va Queue Worker (FastPanel)
1. **FastPanel -> Cron** bo'limida har daqiqalik vazifa qo'shing:
   ```cron
   * * * * * /usr/bin/php /var/www/user/data/www/kafedra.univer.uz/artisan schedule:run >> /dev/null 2>&1
   ```
2. **Queue Worker** (fon bildirishnomalar uchun): `systemd` yoki `supervisor` orqali:
   ```bash
   php /var/www/user/data/www/kafedra.univer.uz/artisan queue:work --sleep=3 --tries=3
   ```

## 5. Telegram Bot Webhook va Mini App Tugmasini Ulash
Oxirgi qadam sifatida serverda bir marta bajaring:
```bash
php artisan telegram:set-webhook https://kafedra.univer.uz
```
Bu buyruq `@KafedraPlan_Bot` webhook manzilini va Mini App menyu tugmasini avtomatik sozlaydi.
