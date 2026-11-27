# КафедраПрофи (KafedraProfi) — Universitet Kafedrasini Boshqarish Tizimi Loyiha Rejasi

## 1. Loyiha Haqida Umumiy Ma'lumot

**KafedraProfi** — oliy ta'lim muassasalari kafedralarining o'quv, ilmiy, metodik, tashkiliy va ma'naviy-ma'rifiy jarayonlarini yagona raqamli platformada boshqarishga mo'ljallangan **Telegram Mini App (TMA) + Web boshqaruv tizimi**.

Loyiha **monolit ("hammasi bittada")** arxitekturasida **Laravel 13 + React + Inertia.js** yordamida quriladi va alohida **Webdock VDS** da **FastPanel** orqali (Docker'siz) ishga tushiriladi.

### Tasdiqlangan Texnik Parametrlar
- **Arxitektura:** **Laravel 13 + Inertia.js + React (TypeScript)** — bitta loyihada ham backend, ham frontend (alohida API/CORS muammolarisiz, tezkor SSR/SPA tajribasi).
- **Platforma:** **Telegram Mini App (TMA)** + oddiy brauzerdan (Desktop/Mobile Web) to'liq ishlovchi moslashuvchan interfeys.
- **Ma'lumotlar bazasi:** **MySQL 8.0** (FastPanel bilan integratsiyalashgan).
- **Interfeys tillari (3 ta variant):** **O'zbek (Lotin)**, **O'zbek (Kirill)** va **Rus tili** (`uz`, `uz_Cyrl`, `ru`).
- **Hosting / Deploy:** **Webdock VDS + FastPanel** (Nginx + PHP-FPM + MySQL + Let's Encrypt SSL + Cron + Supervisor).
- **Xavfsizlik:** Rolga asoslangan kirish nazorati (RBAC) ham **React/Inertia interfeysida**, ham **Laravel Backend (Middleware, Policies, FormRequests, Eloquent Scopes) + MySQL cheklovlarida** majburiy tekshiriladi.

---

## 2. Texnologik Stek (Laravel + React + Inertia.js + MySQL)

| Qatlam | Texnologiya | Vazifasi va Asoslash |
| :--- | :--- | :--- |
| **Backend Framework** | **Laravel 13 (PHP 8.3+)** | Routing, Auth, RBAC Policies, Validation, Queue, Scheduler, Storage |
| **Frontend Bridge** | **Inertia.js (`inertia-laravel` + `@inertiajs/react`)** | Backend va React'ni REST API yozmasdan to'g'ridan-to'g'ri bog'laydi (bitta repoda) |
| **Frontend UI** | **React 18+ (TypeScript) + Vite** | Tezkor TMA/Web interfeys (`@vitejs/plugin-react`) |
| **Telegram SDK** | `telegram-web-app.js` + `@telegram-apps/sdk-react` | `initData` orqali avtorizatsiya, `BackButton`, `MainButton`, `ThemeParams`, `viewport` |
| **UI & Dizayn Tizimi** | **Tailwind CSS + shadcn/ui + Lucide Icons** | Zamonaviy universitet boshqaruv tizimi dizayni, Light/Dark tema |
| **Lokalizatsiya (i18n)** | `react-i18next` + Laravel `lang/` (`uz`, `uz_Cyrl`, `ru`) | 3 ta til/alifboni ham UI'da, ham PDF/Telegram xabarlarda qo'llab-quvvatlash |
| **Kalendar & Grafiklar** | **FullCalendar** (`@fullcalendar/react`) + **Recharts** | Oylik/haftalik/kunlik reja kalendari va Dashboard diagrammalari |
| **Ma'lumotlar Bazasi** | **MySQL 8.0** | 19+ jadval, `FOREIGN KEY`, `UNIQUE`, `CHECK` cheklovlari va tranzaksiyalar |
| **PDF Generatsiya** | `mpdf/mpdf` yoki `barryvdh/laravel-dompdf` | Kirill va O'zbek lotin shriftlari (`DejaVu Sans`/`Noto Sans`) + TTJ rasmli PDF hisobotlar |
| **Excel Import/Eksport** | **Maatwebsite Laravel Excel (`maatwebsite/excel`)** | `.xlsx` eksport (8 ta hisobot + fan tanlov) va talabalar ro'yxatini import qilish |
| **Telegram Bot & Cron** | `nutgram/nutgram` (yoki Telegram Bot API) + **Laravel Scheduler** | Mini App tugmasi, Telegram shaxsiy bildirishnomalar, muddatlarni tekshirish |
| **Server & Panel** | **Webdock VDS + FastPanel** | PHP 8.3+, Nginx, MySQL 8, Let's Encrypt HTTPS, Cron, Queue Supervisor |

---

## 3. Foydalanuvchi Rollari, Telegram Auth va Backend Xavfsizligi

### 3.1. Rollar Tavsifi
1. **Администратор (`admin`)** — Tizim egasi: kafedralar, o'quv yillari/semestrlar, guruhlar, foydalanuvchilar va rollarni yaratadi/sozlaydi, barcha bo'limlarga to'liq kirishga ega.
2. **Кафедра мудири (`department_head`)** — O'z kafedrasi doirasida: o'qituvchilar, yillik reja, vazifa berish va qabul qilish/qaytarish, yig'ilishlar, TTJ tekshiruvlari, mustaqil ta'lim hisobotlari va tahlillarni boshqaradi.
3. **Кафедра котиби (`secretary`)** — O'z kafedrasi doirasida: hujjatlar, yig'ilish bayonnomalari, jadvallar, ro'yxatlar va avtomatik hisobotlarni shakllantiradi va yuritadi.
4. **Ўқитувчи (`teacher`)** — Shaxsiy kabinet: o'z profili, biriktirilgan fanlar, o'z vazifalari (natija/dalil yuklash), TTJ tekshiruvlari (o'ziga biriktirilgan), mustaqil ta'lim rejasi/hisoboti va ilmiy-metodik faoliyatini kiritadi.
5. **Талаба (`student`)** — Cheklangan kabinet: faqat o'z guruhi va semestriga tegishli **Fan tanlash** va **O'z natijalari** (hamda majburiy fanlar ro'yxati) bo'limiga kiradi.

### 3.2. Autentifikatsiya (Telegram Mini App + Web Login)
- **Telegram Mini App orqali kirish:**
  - Mini App ochilganda `window.Telegram.WebApp.initData` Laravel backendga yuboriladi (`POST /auth/telegram`).
  - Laravel `BOT_TOKEN` yordamida `initData` ning HMAC-SHA256 imzosini tekshiradi -> `users.telegram_id` bo'yicha foydalanuvchini topadi -> **Laravel Session (`Auth::login`)** ochadi (Inertia so'rovlari avtomatik himoyalangan cookie sessiya bilan ishlaydi).
- **Web / Birinchi ulanish:**
  - Kompyuter brauzeridan kirish uchun oddiy **Login/Parol** sahifasi mavjud.
  - Admin yangi foydalanuvchi yaratganda unga login/parol yoki bir martalik Telegram bog'lash havolasi/kodi beradi (birinchi kirishda `telegram_id` avtomatik bog'lanadi).

### 3.3. Backend Xavfsizlik Qoidalari (Laravel RBAC + MySQL Constraints)
MySQL'da native RLS yo'qligi sababli xavfsizlik **Laravel Backend darajasida 4 qatlamli himoya** bilan qat'iy ta'minlanadi:
1. **Route Middleware (`role:...`):** Har bir marshrut guruhi faqat ruxsat etilgan rollarga ochiq (masalan, `student` faqat `/student/subject-selection` ga kira oladi, qolgan barcha routelar `403 Forbidden` qaytaradi).
2. **Laravel Policy (`app/Policies/*`):** Har bir model (`TaskPolicy`, `AnnualPlanPolicy`, `DormitoryInspectionPolicy`, `MeetingPolicy`, `SubjectChoicePolicy`, `DocumentPolicy`) har bir `view`, `create`, `update`, `delete`, `approve` amalini serverda tekshiradi.
3. **Kafedra va Talaba Izolyatsiyasi (Eloquent Scopes + Controllers):**
   - `department_head`, `secretary`, `teacher` faqat o'z `department_id` siga tegishli ma'lumotlarni ko'radi/tahrirlaydi.
   - `teacher` vazifani `completed` (Bajarildi) qilib belgilay olmaydi — faqat `in_review` (Tekshiruvda) ga yuboradi; faqat `department_head`/`admin` qabul qiladi yoki qaytaradi.
   - `student` faqat o'z `student_id`, `course` va `group_name` ga mos tanlov juftliklarini ko'radi; boshqa guruh yoki umumiy natijalar endpointiga kirsa `403` oladi.
4. **Himoyalangan Fayl Saqlash (`storage/app/private`):**
   - Hech qanday hujjat yoki TTJ rasmi `public/` papkada ochiq turmaydi. Barcha fayllar `DocumentController@download` orqali Policy tekshiruvidan o'tgandan keyingina beriladi.
5. **MySQL 8.0 Darajasidagi Cheklovlar:**
   - `UNIQUE(choice_group_id, student_id)` — bir juftlikda takroriy ovoz berishni DB darajasida bloklaydi.
   - `DB::transaction` + `lockForUpdate()` — bir vaqtdagi so'rovlarda poyga (race condition) holatini oldini oladi.
   - `CHECK` cheklovlari (`teacher_1_id <> teacher_2_id`, `subject_a_id <> subject_b_id`).

---

## 4. Tizim Arxitekturasi va Modullar Rejasi

### Modul 1: Boshqaruv Paneli (Dashboard)
Rolga moslashtirilgan bosh sahifa (TMA'da mobilga qulay kartalar, Desktop Web'da yon menyu + keng grid):
- **KPI kartalar:**
  - Kafedradagi faol o'qituvchilar soni
  - Jami vazifalar / Bajarilgan vazifalar / Muddati o'tgan vazifalar
  - Yillik reja bajarilish foizi (`%`)
  - TTJ tekshiruvlari holati (joriy oy va yillik progress)
  - Mustaqil ta'lim kuni hisobotlari holati
  - Talabalarning fan tanlash faolligi (`tanlaganlar / jami talabalar`)
- **Vidjetlar:**
  - Yaqinlashib kelayotgan tadbirlar (yig'ilishlar, TTJ sanalari, deadline'lar)
  - Oxirgi faoliyatlar lentasi (`activity_logs`) va o'qilmagan bildirishnomalar (`notifications`)

### Modul 2: O'qituvchilar Boshqaruvi (`teachers`)
- **Profil tarkibi:** F.I.Sh., lavozimi, ilmiy unvoni/darajasi, email, telefon, kafedrasi, mutaxassisligi, biriktirilgan fanlar, biriktirilgan vazifalar, bajarilgan ishlar tarixi, hisobotlar va ilmiy-metodik faoliyat natijalari.
- **Funksiyalar:** Qo'shish, tahrirlash, qidirish, lavozim/ilmiy unvon/holat bo'yicha filtrlash, faolligini o'zgartirish (`is_active` — arxivlash/faollashtirish).

### Modul 3: Kafedraning Yillik Ish Rejasi (`annual_plans`)
- **Maydonlar:** Ish nomi, mas'ul shaxs, boshlanish va tugash sanasi, ish turi, kutilayotgan natija, status, izoh va biriktirilgan hujjatlar.
- **Ko'rinishlar:** Jadval/Ro'yxat + **Kalendar (Oylik, Haftalik, Kunlik)** ko'rinishlari (`FullCalendar`).
- **Filtrlar:** Muddat (sana oralig'i), mas'ul o'qituvchi, status, ish turi.

### Modul 4: Vazifalar Boshqaruvi (`tasks`)
- **Yaratish:** Kafedra mudiri yoki Admin 1 ta yoki bir nechta ijrochi o'qituvchiga vazifa beradi (`task_assignees`).
- **Maydonlar:** Sarlavha, tavsif, ijrochi(lar), belgilangan muddat (`due_date`), muhimlik darajasi, biriktirilgan fayllar, status, izoh va bajarilgan ish dalillari.
- **Hayot sikli (Workflow):**
  ```text
  [Bajarilmoqda] --(O'qituvchi natija/dalil yuklaydi)--> [Tekshiruvda]
        ^                                                    |
        |---(Mudir tuzatishga qaytaradi + izoh)--------------|
                                                             v
                                                       [Bajarildi]
  (due_date o'tsa va status != Bajarildi --> [Muddati o'tgan] alohida bo'limda)
  ```

### Modul 5: TTJ (Talabalar Turar Joyi) Tekshiruvlari (`dormitory_inspections`)
- **Biznes qoida:** 1 yil davomida har oyda **2 ta ustoz** TTJga boradi (yiliga 12 oylik jadval).
- **Funksiyalar:**
  - Yillik tekshiruv rejasini yaratish.
  - Har bir tekshiruvga **2 ta mas'ul o'qituvchini** belgilash (`teacher_1_id <> teacher_2_id`).
  - Tekshiruv sanasi, joyi va TTJ haqida ma'lumotlarni kiritish.
  - Tekshiruv natijalari, muammolar va takliflarni qayd etish.
  - Tekshiruv vaqtida olingan **fotosuratlarni yuklash** (TMA'da telefon kamerasi/galereyasidan yuklash) va tekshiruv bilan saqlash.
  - Tekshiruv holatini kuzatish (`planned`, `in_progress`, `completed`, `overdue`).
  - Yakuniy hisobotni **PDF** shaklida (rasmlar va xulosalar bilan) chiqarish.

### Modul 6: Mustaqil Ta'lim Kuni (`independent_study_reports`)
- **Funksiyalar:**
  - Mustaqil ta'lim kuni sanasini belgilash.
  - O'qituvchilarning rejalarini kiritish.
  - Talabalar uchun mustaqil topshiriqlarni biriktirish (fayl/tavsif).
  - O'qituvchi faoliyati haqida qisqa hisobot + tasdiqlovchi fayl yuklash.
  - Kafedra mudirining hisobotlarni ko'rib chiqishi (`pending`, `approved`, `rejected`).
  - Haftalik va oylik statistika + **PDF va Excel** hisobotlar.

### Modul 7: Talabalarning Fan Tanlash Tizimi (Google Forms O'rniga)
(`academic_years`, `semesters`, `subjects`, `subject_choice_groups`, `subject_selections`)
- **Admin / Vakolatli xodim imkoniyatlari:**
  - O'quv yili va semestrni belgilash.
  - Kurs va guruhni tanlash.
  - **Majburiy fanlar** (`is_elective = false`) va **Tanlov fanlarini** (`is_elective = true`) yaratish, qisqa ma'lumot (annotatsiya, kredit, soat) kiritish.
  - **2 ta muqobil fanni 1 juftlik (`subject_choice_groups`)** sifatida belgilash.
  - Tanlov boshlanish (`starts_at`) va tugash (`ends_at`) sanasini, o'zgartirish ruxsatini (`allow_change`) sozlash.
  - Talabalar ro'yxatini boshqarish (qo'lda va Excel/CSV import).
  - Natijalarni ko'rish va **Excel (.xlsx)** formatida eksport qilish.
- **Talaba imkoniyatlari (Telegram Mini App ichida):**
  - Faqat o'z guruhi va semestriga tegishli fanlarni ko'rish.
  - Majburiy fanlarni alohida ro'yxatda ko'rish (tanlash talab qilinmaydi).
  - Har bir tanlov juftligida 2 ta muqobil fandan 1 tasini tanlash va tasdiqlash.
  - Belgilangan muddat ichida ruxsat berilgan bo'lsa, tanlovini o'zgartirish.
  - O'z tanlov natijasini ko'rish.
- **Qat'iy Qoidalar:**
  - Har bir juftlikda faqat 1 ta tanlov (`UNIQUE(choice_group_id, student_id)`).
  - Takroriy ovoz berish taqiqlangan; o'zgartirishda eski tanlov `subject_selection_history` ga yoziladi.
  - Muddat tugagach tanlov yopiladi.
  - Boshqa guruh talabasi tanlay olmaydi; umumiy natijalar faqat ruxsat berilgan xodimlarga ko'rinadi.

### Modul 8: Ilmiy, O'quv va Metodik Faoliyat (`academic_activities`)
- **8 ta yo'nalish:** Ochiq darslar, Ilmiy maqolalar, Konferensiyalar, Metodik ishlanmalar, O'quv qo'llanmalari, Talabalar bilan ilmiy ishlar, Malaka oshirish, Boshqa kafedra faoliyatlari.
- **Maydonlar:** Sana, ish turi, mas'ul o'qituvchi, qisqacha ma'lumot, tasdiqlovchi fayl.

### Modul 9: Kafedra Yig'ilishlari (`meetings`, `meeting_minutes`)
- **Funksiyalar:**
  - Yig'ilish sanasi, vaqti, kun tartibi, qatnashuvchilar.
  - Bayonnoma matni, qabul qilingan qarorlar, qarorlar bo'yicha mas'ul shaxslar va bajarish muddatlari.
  - **Bayonnomani PDF formatda saqlash.**
  - **Yig'ilish qarorlaridan to'g'ridan-to'g'ri Vazifa (`tasks`) yaratish** (`source_meeting_id` bog'lanishi bilan).

### Modul 10: Avtomatik Hisobotlar Moduli (PDF & Excel)
Haqiqiy MySQL ma'lumotlari asosida sana, kafedra, o'qituvchi va status filtrlari bilan **8 ta hisobot**:
1. O'qituvchilar faoliyati
2. Vazifalar bajarilishi
3. Yillik reja ijrosi
4. TTJ tekshiruvlari
5. Mustaqil ta'lim kuni
6. Talabalarning fan tanlovi
7. Ilmiy va metodik faoliyat
8. Yig'ilish qarorlarining ijrosi

Har biri **PDF** va **Excel (.xlsx)** formatida yuklab olinadi (yoki Telegram bot orqali chatga yuboriladi).

### Modul 11: Bildirishnomalar (`notifications`) va Global Qidiruv
- **Ikki kanalli bildirishnoma:** Ilova ichidagi bildirishnomalar markazi **+ Telegram Bot orqali shaxsiy xabar**.
- **7 ta hodisa:**
  1. Yangi vazifa berilganda
  2. Vazifa muddati yaqinlashganda
  3. Vazifa muddati o'tganda
  4. Vazifa natijasi qabul qilinganda yoki qaytarilganda
  5. Yig'ilish belgilanganda
  6. TTJ tekshiruvi yaqinlashganda
  7. Fan tanlash boshlanganda yoki tugaganda
- **Global Qidiruv va Filtrlar:** O'qituvchi, Talaba, Vazifa, Fan, Hujjat, Yig'ilish, Tekshiruv bo'yicha qidiruv + sana, status, kurs, guruh, mas'ul shaxs filtrlari.

---

## 5. Ma'lumotlar Bazasi Strukturasi (MySQL 8.0 Schema)

Talab qilingan barcha **19 ta asosiy jadval** va zarur bog'lovchi jadvallar (`InnoDB`, `utf8mb4_unicode_ci` — Kirill va Lotin matnlar uchun):

```mermaid
erDiagram
    departments ||--o{ users : has
    departments ||--o{ teachers : employs
    departments ||--o{ students : contains
    departments ||--o{ annual_plans : plans
    departments ||--o{ tasks : assigns
    departments ||--o{ meetings : holds
    departments ||--o{ dormitory_inspections : schedules
    departments ||--o{ subjects : teaches

    users ||--o| teachers : profile
    users ||--o| students : profile
    users ||--o{ notifications : receives
    users ||--o{ activity_logs : performs

    academic_years ||--o{ semesters : contains
    semesters ||--o{ subjects : offers
    semesters ||--o{ subject_choice_groups : defines

    subject_choice_groups ||--|{ subjects : pairs
    subject_choice_groups ||--o{ subject_selections : records
    students ||--o{ subject_selections : makes

    meetings ||--|| meeting_minutes : has
    meetings ||--o{ tasks : generates
    teachers ||--o{ academic_activities : logs
    teachers ||--o{ independent_study_reports : submits
```

### Jadvallar Ro'yxati

| № | Jadval nomi | Asosiy ustunlar va MySQL cheklovlari |
| :- | :--- | :--- |
| 1 | `users` | `id (BIGINT PK)`, `telegram_id (BIGINT UNIQUE nullable)`, `username`, `password`, `full_name`, `email`, `phone`, `role` (`ENUM`), `department_id (FK)`, `preferred_lang` (`uz`/`uz_Cyrl`/`ru`), `is_active`, `timestamps` |
| 2 | `departments` | `id`, `name_uz`, `name_uz_cyrl`, `name_ru`, `code (UNIQUE)`, `faculty_name`, `head_user_id (FK nullable)`, `timestamps` |
| 3 | `teachers` | `id`, `user_id (FK UNIQUE)`, `department_id (FK)`, `position`, `academic_degree`, `academic_title`, `specialization`, `is_active`, `hired_at`, `timestamps` |
| 4 | `students` | `id`, `user_id (FK UNIQUE)`, `department_id (FK)`, `student_code (UNIQUE)`, `course` (`TINYINT`), `group_name`, `enrollment_year`, `is_active`, `timestamps` |
| 5 | `academic_years` | `id`, `name` (`2026-2027`), `start_date`, `end_date`, `is_current`, `timestamps` |
| 6 | `semesters` | `id`, `academic_year_id (FK)`, `number` (1/2), `name_uz`, `name_uz_cyrl`, `name_ru`, `start_date`, `end_date`, `is_active`, `timestamps` |
| 7 | `subjects` | `id`, `department_id (FK)`, `semester_id (FK)`, `course`, `group_name`, `name_uz`, `name_uz_cyrl`, `name_ru`, `description`, `credits`, `hours`, `teacher_id (FK)`, `is_elective (BOOLEAN)`, `timestamps` |
| 8 | `subject_choice_groups` | `id`, `semester_id (FK)`, `department_id (FK)`, `course`, `group_name`, `title`, `subject_a_id (FK)`, `subject_b_id (FK)`, `starts_at`, `ends_at`, `allow_change (BOOLEAN)`, `CHECK (subject_a_id <> subject_b_id)`, `timestamps` |
| 9 | `subject_selections` | `id`, `choice_group_id (FK)`, `student_id (FK)`, `selected_subject_id (FK)`, `selected_at`, `updated_at`, `UNIQUE(choice_group_id, student_id)` *(+ tarix uchun `subject_selection_history`)* |
| 10 | `annual_plans` | `id`, `department_id (FK)`, `title`, `responsible_teacher_id (FK)`, `start_date`, `end_date`, `work_type`, `expected_result`, `status`, `notes`, `timestamps` |
| 11 | `tasks` | `id`, `department_id (FK)`, `created_by (FK)`, `title`, `description`, `due_date`, `priority`, `status` (`in_progress`, `in_review`, `completed`, `overdue`, `returned`), `submission_note`, `review_comment`, `source_meeting_id (FK nullable)`, `timestamps` *(+ `task_assignees`, `task_attachments`)* |
| 12 | `dormitory_inspections` | `id`, `department_id (FK)`, `academic_year_id (FK)`, `month_number` (1-12), `teacher_1_id (FK)`, `teacher_2_id (FK)`, `inspection_date`, `dormitory_name`, `room_info`, `dormitory_details`, `results`, `problems`, `proposals`, `photo_urls (JSON)`, `status`, `CHECK (teacher_1_id <> teacher_2_id)`, `timestamps` |
| 13 | `independent_study_reports` | `id`, `department_id (FK)`, `teacher_id (FK)`, `study_date`, `teacher_plan`, `student_assignments`, `assignment_file_path`, `activity_report`, `proof_file_path`, `status`, `head_comment`, `timestamps` |
| 14 | `academic_activities` | `id`, `department_id (FK)`, `teacher_id (FK)`, `activity_date`, `activity_type`, `title`, `summary`, `proof_file_path`, `timestamps` |
| 15 | `meetings` | `id`, `department_id (FK)`, `title`, `meeting_datetime`, `location`, `agenda (JSON)`, `participants (JSON)`, `status`, `created_by`, `timestamps` |
| 16 | `meeting_minutes` | `id`, `meeting_id (FK UNIQUE)`, `minutes_text`, `decisions (JSON)`, `pdf_path`, `signed_by`, `timestamps` |
| 17 | `documents` | `id`, `department_id (FK)`, `uploaded_by (FK)`, `title`, `category`, `file_path`, `file_size`, `mime_type`, `related_entity_type`, `related_entity_id`, `timestamps` |
| 18 | `notifications` | `id`, `user_id (FK)`, `type`, `title`, `body`, `entity_type`, `entity_id`, `is_read`, `sent_via_telegram (BOOLEAN)`, `timestamps` |
| 19 | `activity_logs` | `id`, `user_id (FK)`, `department_id (FK)`, `action`, `entity_type`, `entity_id`, `old_data (JSON)`, `new_data (JSON)`, `created_at` |

---

## 6. Loyiha Papkalar Tuzilmasi (Yagona Laravel + Inertia + React Repo)

```text
KafedraProfi1/
├── app/
│   ├── Console/Commands/              # Scheduler: muddat tekshiruvlari, TTJ eslatmalari
│   ├── Http/
│   │   ├── Controllers/               # Dashboard, Teacher, Task, Meeting, SubjectSelection, Report...
│   │   ├── Middleware/                # RoleMiddleware, HandleInertiaRequests, LocaleMiddleware
│   │   └── Requests/                  # FormRequest validatsiyalar
│   ├── Models/                        # 19+ Eloquent modellar va Scopes
│   ├── Policies/                      # Backend RBAC: TaskPolicy, StudentSelectionPolicy...
│   ├── Services/
│   │   ├── TelegramAuthService.php    # initData HMAC-SHA256 tekshiruvi
│   │   ├── TelegramBotService.php     # Bot xabarlar va webhook
│   │   ├── PdfReportService.php       # TTJ, Bayonnoma, 8 ta hisobot PDF
│   │   └── ExcelReportService.php     # Fan tanlov va hisobotlar .xlsx eksport/import
│   └── Exports/ & Imports/            # Maatwebsite Excel klasslari
├── database/
│   ├── migrations/                    # Barcha 19+ jadval MySQL migratsiyalari
│   └── seeders/                       # Demo kafedra, admin, test rollar
├── lang/                              # uz/, uz_Cyrl/, ru/ (backend xabarlar & PDF)
├── resources/
│   ├── views/
│   │   ├── app.blade.php              # Root HTML + telegram-web-app.js script
│   │   └── pdf/                       # Blade shablonlar (Bayonnoma, TTJ, Hisobotlar)
│   └── js/
│       ├── app.tsx                    # Inertia + React + i18n entry
│       ├── i18n/                      # uz.json, uz_Cyrl.json, ru.json
│       ├── telegram/                  # TMA hook (initData, BackButton, ThemeParams)
│       ├── layouts/                   # AppShell (TMA BottomNav + Desktop Sidebar)
│       ├── components/                # UI komponentlar (shadcn/ui, KPI, FileUpload, Calendar)
│       └── Pages/                     # Inertia React sahifalari:
│           ├── Auth/                  # Telegram Auto-Login + Web Login
│           ├── Dashboard/
│           ├── Admin/                 # Kafedralar, foydalanuvchilar, o'quv yili/semestr
│           ├── Teachers/              # Ro'yxat va to'liq profil
│           ├── AnnualPlans/           # Reja + FullCalendar (oy/hafta/kun)
│           ├── Tasks/                 # Vazifalar workflow + muddati o'tganlar
│           ├── DormitoryInspections/  # TTJ 12 oylik 2-ustozli tekshiruv + rasm + PDF
│           ├── IndependentStudy/      # Mustaqil ta'lim kuni
│           ├── SubjectSelection/      # Admin sozlash + Talaba tanlovi + Excel
│           ├── AcademicActivities/    # 8 turdagi ilmiy/metodik faoliyat
│           ├── Meetings/              # Yig'ilishlar, bayonnoma, qarordan vazifa, PDF
│           ├── Reports/               # 8 ta avtomatik hisobot (PDF/Excel)
│           ├── Documents/             # Hujjatlar arxivi
│           ├── Notifications/         # Bildirishnomalar
│           └── Search/                # Global qidiruv
├── routes/
│   ├── web.php                        # Inertia sahifa routelari + Telegram auth + File download
│   └── console.php                    # Laravel Scheduler jadvali
├── storage/app/private/               # Himoyalangan hujjatlar va TTJ rasmlari
├── vite.config.ts
├── tailwind.config.js
├── composer.json
└── package.json
```

---

## 7. Webdock VDS + FastPanel Deployment Arxitekturasi

Docker ishlatilmaydi — hammasi **FastPanel** boshqaruv paneli orqali to'g'ridan-to'g'ri serverda sozlanadi:

```text
[Telegram Ilovasi / Brauzer]
            |
      (HTTPS 443 — Let's Encrypt SSL via FastPanel)
            v
     [Nginx (FastPanel)]
     ├── /build/*      --> Vite React static assets (resources/js -> public/build)
     └── /*            --> PHP-FPM 8.3+ (Laravel 13 public/index.php)
                                 |
                    +------------+------------+
                    |                         |
              [MySQL 8.0]          [FastPanel Cron & Supervisor]
           (19+ jadval, backup)    - `php artisan schedule:run` (har daqiqa)
                                   - `php artisan queue:work` (Telegram & PDF)
```

### FastPanel'da O'rnatish Qadamlari:
1. FastPanel'da domen qo'shish -> PHP 8.3+ va **Let's Encrypt SSL** yoqish (Telegram Mini App uchun majburiy).
2. Nginx root katalogini loyihaning `/public` papkasiga yo'naltirish (`try_files $uri $uri/ /index.php?$query_string;`).
3. FastPanel orqali **MySQL 8.0** bazasi va foydalanuvchisini yaratish (`.env` ga ulash).
4. Serverda `composer install --no-dev`, `npm ci && npm run build`, `php artisan migrate`, `php artisan storage:link` bajarish.
5. FastPanel **Cron** bo'limiga `* * * * * php /var/www/.../artisan schedule:run` qo'shish.
6. Queue worker (`php artisan queue:work`) uchun Supervisor / systemd servisi sozlash.
7. BotFather'da Web App URL (`https://domain.uz`) va Telegram Bot webhook (`https://domain.uz/telegram/webhook`) ulash.

---

## 8. Bosqichma-Bosqich Amalga Oshirish Rejasi (Roadmap)

### 1-Bosqich: Loyiha Poydevori, MySQL Sxema va Telegram Auth
- Laravel + Inertia.js + React (TypeScript) + Tailwind CSS + shadcn/ui loyihasini yaratish.
- Barcha **19+ jadval** uchun MySQL migratsiyalari (`InnoDB`, `utf8mb4_unicode_ci`, indekslar, `UNIQUE` va `CHECK` cheklovlari) + demo seederni yozish.
- Telegram `initData` HMAC-SHA256 autentifikatsiyasi + Web login + `RoleMiddleware` va `Policies`.
- 3 tilli lokalizatsiya (`uz` Lotin, `uz_Cyrl` Kirill, `ru`) va TMA/Desktop moslashuvchan `AppShell`.

### 2-Bosqich: Asosiy Ma'lumotnomalar va Profillar
- Admin paneli: Kafedralar, o'quv yillari, semestrlar, guruhlar, foydalanuvchilar (va Telegram ID bog'lash).
- O'qituvchilar moduli: to'liq profil, qidiruv, filtrlash, faolligini o'zgartirish.
- Himoyalangan hujjatlar arxivi (`storage/app/private`) va fayl yuklash/yuklab olish.

### 3-Bosqich: Rejalashtirish, Vazifalar va Yig'ilishlar
- Yillik reja moduli + Oylik/Haftalik/Kunlik interaktiv kalendar (`FullCalendar`).
- Vazifalar moduli: ko'p ijrochi, dalil yuklash, Mudir qabul qilishi/qaytarishi, "Muddati o'tgan" bo'limi.
- Kafedra yig'ilishlari: bayonnoma, **qarordan 1 klikda vazifa yaratish**, bayonnomani **PDF** qilish.

### 4-Bosqich: Maxsus Kafedra Modullari
- **TTJ tekshiruvlari:** 12 oylik 2-ustozli reja, rasm yuklash, muammo/takliflar, **rasmli PDF hisobot**.
- **Mustaqil ta'lim kuni:** reja, talabalar uchun topshiriq, tasdiqlovchi fayl, mudir tasdig'i, haftalik/oylik statistika (PDF/Excel).
- **Ilmiy, o'quv va metodik faoliyat:** 8 ta kategoriya + tasdiqlovchi fayllar.

### 5-Bosqich: Talabalar Fan Tanlash Tizimi
- Admin/Vakolatli xodim: o'quv yili/semestr/kurs/guruh bo'yicha majburiy va 2 talik muqobil tanlov juftliklarini yaratish, talabalarni Excel'dan import qilish, natijalarni **Excel** ga chiqarish.
- Talaba (Telegram Mini App'da): o'z guruhi fanlarini ko'rish, majburiy fanlar ro'yxati, juftlikdan 1 ta fan tanlash, ruxsat bo'lsa muddat ichida o'zgartirish, o'z natijasini ko'rish.
- Backend tranzaksiya cheklovlari va o'zgarishlar tarixi.

### 6-Bosqich: Dashboard, 8 ta Hisobot, Bildirishnomalar va Qidiruv
- Boshqaruv paneli KPI va diagrammalari (`Recharts`).
- 8 turdagi avtomatik **PDF va Excel** hisobotlar (brauzerdan yuklash yoki Telegram bot orqali yuborish).
- **Telegram Bot + In-App bildirishnomalar** (7 ta hodisa + Laravel Scheduler).
- 7 ta obyekt bo'yicha global qidiruv va filtrlar.

### 7-Bosqich: Testlash va FastPanel'da Deploy
- Laravel Feature/Unit testlar (RBAC Policies, `student` izolyatsiyasi, fan tanlash takroriy ovoz cheklovi, vazifa status o'tishlari, TTJ 2-ustoz qoidasi).
- Webdock VDS'dagi FastPanel'ga yuklash, SSL, Cron, Queue va BotFather ulash.
