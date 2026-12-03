# AEUN — School & Coaching Management System

AEUN is a management system for schools and coaching centres in Bangladesh:
students, attendance, marks/results, fees, expenses, notices and reports —
Bengali-first (বাংলা) with an English toggle. One codebase, one institution
per installation.

## What it does (features by module)

- **Students & teachers** — admission with auto student ID, promotion,
  CSV/Excel import, teacher profiles and photos.
- **Batches, subjects & routines** — batches by subject/class/shift, weekly
  routine grid, teacher double-booking protection.
- **Attendance** — one-click daily marking (phone-friendly), monthly
  registers, absent list with guardian phones, CSV/XLSX export.
- **Fees & payments** — fee heads and structures, discounts/scholarships,
  monthly charge generation, cash/bKash/Nagad/bank collection, printable
  Bengali receipts (PDF), due list and report, full audit trail on every
  payment (void instead of delete — money is never silently removed).
- **Exams & results** — exam types, marks-entry grid, Bangladeshi grading
  (A+ 5.00 … F 0.00), merit lists with tie ranking, printable Bengali
  report cards (screen + PDF).
- **Expenses & accounts** — expense categories, expenses with receipts,
  salaries (recorded once as an expense, never double-counted), monthly
  income–expense report with print and Excel export.
- **Notices & SMS** — targeted notice board (all / class / batch), SMS
  fee-due reminders and notice SMS via a Bangladeshi gateway (log driver
  by default, so nothing is ever sent by accident).
- **Guardian portal** — guardians (and students) log in to see only their
  own child's profile, attendance, published results, fee status and
  notices. No public registration: the office creates each login.
- **First-run setup checklist** — the super-admin sees exactly what is
  left to configure, with a link to each step.

## Requirements

- PHP 8.2+ (developed on PHP 8.3.6) with extensions: `mbstring`, `xml`,
  `curl`, `zip`, `gd`, `intl`, `bcmath`, `mysql` (or `sqlite3` for tests only)
- MySQL 8 / MariaDB — **production must use MySQL, not SQLite**
- Composer 2.x
- A web server (Apache with `mod_rewrite` or Nginx) pointing at `public/`
- For Bengali PDFs: the Noto Sans Bengali font on the server (see below)

## Install — local development

```bash
git clone <repo-url> aeun-school-management
cd aeun-school-management

cp .env.example .env
composer install
php artisan key:generate

# Create the database first, then point .env at it:
#   DB_CONNECTION=mysql, DB_HOST=127.0.0.1, DB_PORT=3306,
#   DB_DATABASE=aeun, DB_USERNAME=aeun, DB_PASSWORD=<your password>

php artisan migrate --seed
php artisan storage:link   # enables logo uploads under public/storage
php artisan serve          # http://127.0.0.1:8000
```

To try the app with realistic data instead of an empty school:

```bash
php artisan migrate:fresh --seeder=DemoDataSeeder
# or: php artisan db:seed --class=DemoDataSeeder   (after a normal migrate)
```

Tests use SQLite in-memory (see `phpunit.xml`) — the app itself stays on MySQL:

```bash
php artisan test
```

## Install — cPanel shared hosting

1. **Upload the code:** in cPanel File Manager, upload the project ZIP and
   extract it *outside* `public_html` (e.g. `/home/username/aeun`), so only
   `public/` is web-visible. Or use Git Version Control to clone it there.
2. **Point the domain at `public/`:** in cPanel → Domains (or Addon Domains),
   set the document root to `/home/username/aeun/public`. (If your host does
   not allow changing the document root, move the contents of `public/` into
   `public_html` and edit `public_html/index.php` so the two `require`
   paths point at `/home/username/aeun/vendor/autoload.php` and
   `/home/username/aeun/bootstrap/app.php`.)
3. **Create the database:** cPanel → MySQL Databases: create database `aeun`,
   create a user, add the user to the database with all privileges.
4. **PHP version:** cPanel → Select PHP Version: choose PHP 8.2 or 8.3 and
   enable `mbstring`, `xml`, `curl`, `zip`, `gd`, `intl`, `bcmath`, `mysqli`.
5. **Composer:** in Terminal (or SSH) run, from the project folder:
   `composer install --no-dev --optimize-autoloader`. If Composer is not
   installed on the host, install dependencies locally and upload the
   `vendor/` folder instead.
6. **Configure:** copy `.env.example` to `.env` and set `APP_URL` to your
   domain, `APP_ENV=production`, `APP_DEBUG=false`, and the `DB_*` values
   from step 3. Then run:
   ```bash
   php artisan key:generate
   php artisan migrate --seed
   php artisan storage:link
   php artisan config:cache
   ```
   The `storage:link` step makes the institution logo visible; on hosts
   without symlink support, copy `storage/app/public` into `public/storage`
   instead.
7. **Log in** with the super-admin below and **change the password
   immediately** (the app forces this on first login). Then work through
   **Setup → Setup checklist** (`/admin/setup`).

## Install — VPS (Ubuntu 24.04, Apache)

```bash
sudo apt update
sudo apt install -y apache2 mysql-server php8.3 php8.3-cli php8.3-common \
  php8.3-mbstring php8.3-xml php8.3-curl php8.3-zip php8.3-gd php8.3-intl \
  php8.3-bcmath php8.3-mysql composer fonts-noto-core
sudo mysql -e "CREATE DATABASE aeun CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
sudo mysql -e "CREATE USER 'aeun'@'localhost' IDENTIFIED BY '<strong password>';"
sudo mysql -e "GRANT ALL ON aeun.* TO 'aeun'@'localhost';"

cd /var/www
sudo git clone <repo-url> aeun && cd aeun
sudo chown -R www-data:www-data storage bootstrap/cache
cp .env.example .env
composer install --no-dev --optimize-autoloader
php artisan key:generate
# edit .env: APP_URL, DB_* (aeun / <strong password>), APP_ENV=production, APP_DEBUG=false
php artisan migrate --seed
php artisan storage:link
php artisan config:cache
```

Apache virtual host (enable `rewrite` and point at `public/`):

```apache
<VirtualHost *:80>
    ServerName aeun.example.com
    DocumentRoot /var/www/aeun/public
    <Directory /var/www/aeun/public>
        AllowOverride All
        Require all granted
    </Directory>
</VirtualHost>
```

```bash
sudo a2enmod rewrite
sudo systemctl reload apache2
```

For HTTPS, put the site behind `certbot --apache` once the domain resolves.

## Demo logins

> ⚠️ **Change the super-admin password on first login** — the app forces
> this; until it is changed, every page redirects to the change-password
> screen. The demo guardian's password is for trying the demo only.

| Login | Email | Password | Role |
|---|---|---|---|
| Super Admin | `admin@aeun.test` | `password123` | Super Admin (everything) |
| Demo guardian | `guardian@aeun.test` | `guardian123` | Guardian (demo data only) |

The demo guardian is created only by `DemoDataSeeder` and is linked to two
sibling students, so the child switcher can be tried. In production there
is **no demo guardian** — the office creates each guardian login from the
student's profile (see Phase 8 below).

Demo institution seeded: **AEUN Demo Coaching, Rajshahi, Bangladesh**,
academic year 2026, student ID format `{year}-{number}` (e.g. `2026-0001`).

## SMS — how to enable

Settings → SMS Settings (Super Admin only): enable SMS, pick a gateway, set
the API URL, sender ID and API key, and the cost per message. The key is
stored encrypted and only its last 4 characters are ever shown back. Until
a real gateway is configured the `log` driver is used: messages are written
to `storage/logs/laravel.log` and counted as sent, so reminders can be
practised safely. See "SMS gateway contract" under Phase 7 below — the named
Bangladeshi vendors are labels for the generic form-POST contract until a
vendor-specific adapter is written; confirm your gateway's real field names
with the vendor before going live.

## Backup & restore

Back up two things, regularly (weekly at least, daily if fees are collected
daily):

```bash
# 1. Database (run on the server or any machine that can reach MySQL)
mysqldump -u aeun -p aeun > aeun-backup-YYYY-MM-DD.sql

# 2. Uploaded files (logos, student/teacher photos, expense receipts)
tar -czf aeun-storage-YYYY-MM-DD.tar.gz storage/app/public
```

Keep the `.env` file backed up separately and safely — it holds the
`APP_KEY` (needed to decrypt the stored SMS key) and the database password.
**Never commit `.env` or a backup to git.**

Restore:

```bash
mysql -u aeun -p aeun < aeun-backup-YYYY-MM-DD.sql
tar -xzf aeun-storage-YYYY-MM-DD.tar.gz -C /path/to/project
php artisan storage:link   # if the public/storage link is missing
```

Test the restore on a spare copy before you need it for real.

## Money decision (final, do not change)

All money is stored as `decimal(10,2)` BDT in every fee, expense and salary
table, and all arithmetic uses bcmath on strings (scale 2). Floats are never
used for money. See "Phase 4 status" below for the full fee rules.

## Bengali PDF font note

Receipts and report-card PDFs render Bengali through the **system Noto Sans
Bengali font** (`/usr/share/fonts/truetype/noto/NotoSansBengali-*.ttf`). On a
server without it, Bengali text renders as boxes. Install before deploying:

```bash
# Ubuntu/Debian VPS
sudo apt install -y fonts-noto-core
# cPanel: ask the host to install the Noto Bengali fonts, or upload the
# .ttf files to /usr/share/fonts (needs host support)
```

## সংক্ষেপে (Bengali summary)

AEUN একটি স্কুল ও কোচিং ম্যানেজমেন্ট সিস্টেম — শিক্ষার্থী, উপস্থিতি,
পরীক্ষার ফলাফল, ফি, খরচ, নোটিশ ও রিপোর্ট — সম্পূর্ণ বাংলায় (ইংরেজি
টগলসহ)। অভিভাবকরা নিজের সন্তানের উপস্থিতি, ফলাফল ও ফি দেখতে পারবেন।
ইনস্টল করতে PHP 8.2+, MySQL 8 ও Composer লাগবে; উপরে cPanel ও VPS
দুটোরই ধাপ দেওয়া আছে। ডেমো দেখতে `php artisan migrate:fresh
--seeder=DemoDataSeeder` চালান, তারপর `admin@aeun.test` / `password123`
দিয়ে লগইন করুন (প্রথম লগইনে পাসওয়ার্ড বদলাতে হবে)।

## Phase 8 status — Guardian Portal, Demo Data & Delivery Polish ✅

Phase 8 is complete. The project is deliverable as it stands.

- **Guardian portal** (`/guardian`, `GuardianController`): guardian-role
  users — and any user linked via `students.user_id`, so a student login
  shares the same portal with the same view-only rules — see their own
  child's profile, attendance % (overall + per month, via
  `AttendanceService`), results (**published exams only**, via
  `ExamService`/`GradingService`, report card view + PDF through the
  existing Phase 5 routes), fee status (total charged / paid / outstanding
  via `FeeService::summaryForStudent`, open dues, payment history) and
  notices targeted at them (Phase 7 targeting). A guardian with several
  children gets a **child switcher**; a guardian with **no linked student
  sees a "no student linked — contact the office" page, not an error**.
  **Strict isolation, tested:** a guardian requesting another guardian's
  child (`?child=` on any portal page, or another child's report card)
  gets a 403. Guardians land on the portal right after login; a "Guardian
  Portal" link is in the sidebar.
- **Guardian account creation** (`GuardianAccountController`, from the
  student profile, admin/super-admin only): "Create guardian login" creates
  a `guardian`-role user, links `students.user_id`, and shows a random
  **temporary password ONCE** (flash session — the next visit no longer
  shows it). Giving the **same email as an existing guardian login links
  the student to that login instead** — that is how siblings share one
  login. A student that already has a login cannot get a second one, and
  a staff account's email cannot be reused as a guardian login. No public
  self-registration exists anywhere.
- **Must-change-password** (`users.must_change_password` +
  `EnsurePasswordChanged` middleware): any user with a temporary password
  is redirected to the change-password page until they set their own
  password. This applies to guardian logins **and to the seeded
  super-admin** (`admin@aeun.test` / `password123`). The change-password
  page, logout and the setup checklist are exempt so the user can never
  be locked out of the only pages that clear the flag.
- **Demo-data seeder** (`DemoDataSeeder`, deterministic — fixed names and
  patterns, no random data): run `php artisan migrate:fresh
  --seeder=DemoDataSeeder` (or `db:seed --class=DemoDataSeeder` after a
  normal migrate). It runs the base seeder first, then creates a small
  coaching centre: **40 students, 5 teachers, 4 batches, subjects,
  routines, 2 months of fees** (80 charges, 48 payments, some dues left
  open) **and 2 months of attendance** (2,756 rows, present/absent/late
  mix), **2 published exams with marks**, 3 expenses + 2 salaries,
  3 notices, and the demo guardian `guardian@aeun.test` / `guardian123`
  linked to two siblings. Running it twice is a no-op (it stops when
  students already exist). **It never runs by default** — `migrate --seed`
  still seeds an empty school.
- **First-run setup checklist** (`/admin/setup`, Super Admin only,
  `SetupController`): items computed from real data, each linking to the
  page that completes it — institution name set (not the demo default),
  logo uploaded, academic year set, at least one teacher, at least one
  batch, at least one fee structure, super-admin password changed from
  default, SMS configured (optional, marked as such).
- **Tests:** 307 passing (274 Phase 0–7 + 33 Phase 8: 12 guardian-portal
  feature tests — own-child dashboard, child switcher, 403 isolation on
  all four portal pages + report card, no-linked-student page, published
  only, fee totals, attendance %, targeted notices — 7 guardian-account
  tests — temp password shown once, sibling linking, duplicate blocked,
  staff email blocked, roles, login → forced change — 5 must-change
  tests — seeded admin forced, change clears flag, wrong current password
  rejected, logout still works — 4 setup-checklist tests and 5 demo-seeder
  tests — expected counts, determinism, second-run no-op, demo guardian
  login, dues + payments present).
- **Docs:** this README (install for cPanel + VPS, demo logins, backup
  guide, Bengali summary), `FEATURES.md` (one-page customer-facing
  features sheet, Bengali + English), `CHANGELOG.md` (Phase 0–8).
- **Verified from scratch:** the README install flow was followed on a
  fresh copy in `/tmp/aeun-test` (clone, `composer install`, `.env`,
  `migrate --seed`, `migrate:fresh --seeder=DemoDataSeeder`, full test
  suite, `php artisan serve` smoke check — login page 200, guardian login
  works, dashboard loads).

## Phase 8 design decisions (recorded, owner to confirm)

- **Student login = guardian role:** a student who needs their own login
  is given one through the same "Create guardian login" button, and the
  portal treats any `students.user_id` link the same way. Should students
  instead get a separate `student` role (same pages, different label)?
- **Guardian merit list:** guardians reach published merit lists through
  the existing Phase 5 routes (all students' totals/GPAs). Should they see
  only their own child's position instead?
- **Setup checklist exemptions:** a flagged super-admin can open the
  checklist (its job is to lead them to change the password) but nothing
  else until the password is changed. Is that the right exemption, or
  should the checklist be blocked too?
- **Demo data months:** the demo seeder uses the two months before "now"
  (October–November 2026 when run in December 2026). Should the demo use
  fixed months instead, so the data looks the same whenever it is run?

## Phase 7 status — Notices & SMS ✅

Phase 7 is complete. What exists now:

- **Notices:** `notices` (title, body, notice_date, target_type
  all/class/batch, class_level, batch_id, created_by, is_active). CRUD
  at `/notices` (searchable, target filter, paginated) + detail page.
  `NoticePolicy` — super-admin/admin create/edit/delete any notice;
  **teachers can create/edit notices for batches they teach only**
  (class notices and other teachers' batches are a 403); accountants
  view only; guardians see only notices targeted at them — `all` +
  their child's class level / batches (linked via `students.user_id`),
  inactive notices hidden from guardians. Only super-admin/admin see
  inactive notices at all.
- **Notice board on every dashboard:** the Phase 6 placeholder is gone —
  the dashboard shows the latest 5 active notices targeted at the
  viewer, with a link to the full board.
- **SMS settings:** settings table extended (Phase 0) with
  `sms_enabled`, `sms_gateway` (log / generic / SSL Wireless /
  GreenWeb / Bulk SMS BD / Alpha SMS), `sms_api_url`, `sms_sender_id`,
  `sms_api_key`, `sms_cost_per_message` (default ৳0.50, configurable).
  Settings page (Super Admin only) has an SMS section. **The API key
  is stored encrypted** with Laravel `Crypt` (`SettingService::
  setSecret/getSecret`); a value that cannot be decrypted is treated
  as legacy plaintext so old rows keep working. **The full key is
  never shown back** — the page shows bullets + last 4 chars only,
  and leaving the field blank keeps the existing key.
- **SmsService** (`App\Services\SmsService`): gateway-agnostic, one
  `send(to, message)` method. It **never throws and never breaks the
  page**: when SMS is not enabled or the key/sender ID is missing it
  returns `not_configured` and logs the attempt; HTTP failures are
  caught and logged as `failed`. Every attempt is logged in
  `sms_logs`. **Log driver:** when `sms_gateway` is `log` or no
  `sms_api_url` is set, the message is written to the Laravel log
  instead of being sent — this is the driver used in tests, so tests
  never send a real SMS and never make an HTTP call. Configured
  gateways get a generic HTTP POST (form fields `api_key`,
  `sender_id`, `to`, `message`); any 2xx response counts as sent.
  See "SMS gateway contract" below — the named Bangladeshi vendors
  are labels for now and share the generic contract until a
  vendor-specific adapter is written.
- **SMS logs:** `sms_logs` (to_phone, message, type fee_due/notice/
  other, status sent/failed/not_configured, cost decimal(10,2),
  response, sent_by, student_id/notice_id). List at `/sms-logs`
  (super-admin/admin/accountant only), filterable by type/status/
  date, searchable, paginated, with the **total cost of the filtered
  set** shown on the page.
- **Fee-due reminders:** `/sms/due-reminders` (admin/accountant)
  lists students with outstanding charges (reuses `FeeService` open
  charges via `DueReminderService`), grouped by guardian phone —
  **siblings sharing a phone get ONE SMS** listing each child and the
  total. The reminder is Bengali with Bengali digits, e.g. "প্রিয়
  অভিভাবক, রহিম এর ১,২৫০.০০ টাকা বকেয়া আছে। অনুগ্রহ করে জমা দিন। —
  [institution]". Sending shows a summary (sent X, failed Y, not
  configured, total cost). **When SMS is not configured the button
  is absent and the page explains how to configure it** (link to
  Settings for the super-admin); no sends are attempted and no logs
  are written.
- **Notice SMS:** on the create-notice form, admins get an "Also send
  as SMS" checkbox (hidden when SMS is not configured, with an
  explanation instead). It sends the notice text to the guardians of
  the notice's audience (all / class / batch), one SMS per guardian
  phone, with the same logging and summary. Teachers never get the
  checkbox. A crafted request with the checkbox set while SMS is
  unconfigured still creates the notice normally and sends nothing.
- **Navigation:** Notices (everyone) + SMS Logs (manage-sms roles)
  in the sidebar, desktop and mobile, permission-gated. All UI
  strings via `__()`, `lang/bn` + `lang/en` (`notices.php`,
  `sms.php`, plus settings/dashboard/common additions).
- **Tests:** 274 passing (249 Phase 0–6 + 25 Phase 7: 9 Notice
  feature tests — admin CRUD, target validation, accountant
  view-only, teacher own-batch vs other-batch/class 403s, guardian
  targeting incl. inactive hidden + dashboard targeting — 11 SMS
  feature tests — encrypted + masked key, blank-key keeps existing
  key, log driver (no HTTP call), not-configured send, due reminders
  not configured (0 logs) vs log driver (one SMS per phone, siblings
  combined, total cost ৳1.00), role restrictions, log filters +
  total cost, notice SMS audience + not-configured safety + teacher
  cannot send notice SMS — and 5 SmsService unit tests — Bengali
  message with Bengali digits, group message, digit conversion,
  cost default/override, isConfigured rules).

## SMS gateway contract (Phase 7 — read before enabling real SMS)

- Configure in **Settings → SMS Settings** (Super Admin only):
  enable SMS, pick a gateway, set the API URL, sender ID and API key,
  and set the cost per message to what the gateway actually charges.
- When configured with an API URL, `SmsService` sends a form POST to
  that URL with fields `api_key`, `sender_id`, `to` (e.g.
  `017XXXXXXXX`) and `message` (Bengali UTF-8). Any HTTP 2xx response
  is recorded as `sent`; anything else (or a transport error) is
  recorded as `failed` with the response/exception text in the log.
- The named options (SSL Wireless, GreenWeb, Bulk SMS BD, Alpha SMS)
  are **labels only** — they currently all use the generic contract
  above. Most Bangladeshi vendors differ (different field names,
  GET vs POST, JSON vs form, auth headers, success responses), so
  **a vendor-specific adapter is very likely needed** before real
  sending works with a given vendor. That adapter is a small class
  behind `SmsService::send()`; the settings already carry the URL,
  key and sender ID it will need.
- Until a real gateway is configured and verified, leave
  `sms_gateway` on `log` (the seeded default): reminders and notice
  SMS are written to `storage/logs/laravel.log` and counted as sent
  at the configured cost, so the flow can be practised safely.

## Phase 7 design decisions (recorded, owner to confirm)

- **Teacher notice scope:** teachers create notices only for batches
  they teach, never for a whole class. Should a class teacher be
  able to post to their class too (needs class-teacher assignment,
  which does not exist yet)?
- **Staff see all notices:** super-admin/admin/accountant see every
  notice on the board; only guardians (and teachers, for batches they
  do not teach) are target-filtered. Should accountants/teachers also
  be target-filtered, or is seeing everything right for staff?
- **Guardian SMS audience:** notice SMS goes to guardians of the
  audience's students. There is no SMS to teachers or to the students
  themselves (no student phone field exists). Should teachers get
  notice SMS too?
- **One SMS per phone:** siblings sharing a guardian phone get a
  single combined SMS. Should each child instead get its own SMS
  (costs more, clearer per child)?
- **Log cost:** log-driver SMS are counted as `sent` at the
  configured cost, so practising reminders inflates the total-cost
  figure on the SMS log page. Should log-driver messages cost ৳0
  instead (they cost nothing, but then the total understates what
  real sending would cost)?
- **Generic gateway contract:** the form-POST contract above is
  assumed, not verified against any vendor. The owner must confirm
  which gateway they actually use, its real field names / method /
  success response, the sender ID approval, and the true cost per SMS
  — see open questions below.

## Phase 6 status — Expenses & Accounts ✅

Phase 6 is complete. What exists now:

- **Expense categories:** `expense_categories` (Bengali/English name, active
  flag). CRUD at `/expense-categories` (super-admin/admin/accountant manage;
  teachers/guardians get a 403). Seeded defaults: Rent, Salary, Printing,
  Utilities, Other. A category with expenses cannot be deleted.
- **Expenses:** `expenses` (category, title, amount decimal(10,2),
  expense_date, payment method Cash/bKash/Nagad/Bank, reference — required
  for non-cash, same rule as fee collection — paid_to, remarks, created_by,
  optional receipt/attachment upload ≤ 2 MB, image/PDF). CRUD at `/expenses`,
  searchable, filterable by category/month/method, paginated, with a
  filtered total. `ExpensePolicy` — super-admin/admin/accountant only;
  teachers and guardians get a 403 on every expense page and see no
  expense links in the sidebar.
- **Salaries:** `salaries` (teacher_id, staff_type teacher/staff, staff_name,
  period `YYYY-MM`, amount decimal(10,2), payment method, reference,
  paid_date, remarks, expense_id, created_by). CRUD at `/salaries`.
  **Design — a salary IS an expense, recorded once:** paying a salary
  creates BOTH the salary row AND an expense row in the Salary category
  in ONE transaction, linked by `salaries.expense_id`
  (`App\Services\SalaryService`). The monthly report sums the `expenses`
  table only, so a salary is counted exactly once, never twice. Editing
  a salary updates its linked expense in the same transaction; deleting
  a salary deletes its linked expense in the same transaction. A
  salary-linked expense cannot be edited or deleted on its own (the
  expense screens redirect back with a message). One salary per teacher
  per period (unique index) — re-paying the same month is rejected.
  Non-teacher staff have no separate table: a `staff` salary stores
  `teacher_id` NULL and the person's name in `staff_name`.
- **Monthly account report:** `App\Services\AccountService` computes, for
  a year/month — total income = fee payments received in that month by
  payment date (voided payments excluded; a payment on 31 January counts
  in January, not February), total expense = expenses dated in that month
  (salaries included once, via their expense rows), balance = income −
  expense. `/accounts` (defaults to the current month) shows the three
  totals, breakdowns by fee head (from payment allocations, so they add
  up to the income total) and by expense category, and a merged,
  paginated list of the month's transactions (payments + expenses,
  newest first). Printable view at `/accounts/print` and Excel/CSV
  export via maatwebsite/excel (`MonthlyReportExport`). Cash basis: a
  January salary paid on 5 February counts as a February expense, and a
  fee payment counts in the month it was actually received, whatever
  period its charge belongs to.
- **Dashboard widgets (real data now):** today's collection, this
  month's collection, total due (all via `FeeService` — new
  `collectedBetween()` / `totalOutstanding()` helpers), total active
  students, today's attendance % (`AttendanceService::todayAttendancePercentage()`,
  present + late ÷ marked today; "—" when nothing was marked). The
  money widgets are hidden from teachers/guardians (Phase 4 hides all
  fee data from them). The fake "Total Guardians" 0 and the "coming
  soon" line are gone — there is no guardian table yet (Phase 8).
- **Date-storage fix (found by Phase 6 tests):** Laravel's `date` cast
  stores `Y-m-d H:i:s`; MySQL coerces that into a DATE column, but
  SQLite keeps the full string, so a payment on the last day of a month
  fell outside a `whereBetween` ending that day. `FeePayment::paid_on`,
  `Expense::expense_date` and `Salary::paid_date` now have the same
  plain-`Y-m-d` mutator as `Attendance::$date`, and all month-range
  queries use `whereDate` (same pattern as `FeeController`).
- **Tests:** 249 passing (200 Phase 0–5 + 49 Phase 6: 10 AccountService
  unit tests — report math with Bangladeshi examples, 31-January month
  boundary, voided payments excluded, income-by-head / expense-by-category
  breakdowns, salary counted once, transaction merging, month bounds
  incl. leap-year February — and 39 feature tests — category CRUD +
  roles, expense CRUD + filters + non-cash reference rule, salary
  creates exactly one expense + duplicate-month rejection + edit syncs
  expense + delete removes expense + staff salaries + salary-category
  recreation, report page/print/XLSX/CSV + teacher 403s, dashboard
  widgets incl. late-counts-as-present and the "—" state).

## Salary & expense design decisions (Phase 6 — recorded, owner to confirm)

- **Salary = one expense row (linked, not summed twice):** the report
  sums expenses only. Should salaries instead be a separate report
  line (income − expenses − salaries), or is the single-expense
  treatment right?
- **Cash basis:** a salary counts in the month it was *paid*, not the
  month it is *for*. Should the report instead use the salary period
  (accrual basis), so January salaries always land in January even
  when paid in February?
- **Non-teacher staff:** paid via `staff_name` with no staff record.
  Should there be a proper staff table (peon, guard, cleaner…) with
  profiles, or is a free-form name enough?
- **No expense approval flow:** any accountant can record any expense
  immediately. Should expenses above an amount (e.g. ৳10,000) need a
  super-admin/admin approval before they count?
- **No expense edit history:** unlike fee payments (Phase 4 audit
  trail), editing or deleting an expense leaves no record. Should
  expense edits/deletes be audited the same way?
- **One salary per teacher per month:** a second payment for the same
  month is rejected. Should corrections be an edit (current) or a
  second, separate payment (e.g. advance + balance)?

## Phase 5 status — Exams & Results ✅

Phase 5 is complete. What exists now:

- **Exam types:** `exam_types` (Bengali/English name, active flag). CRUD at
  `/exam-types` (super-admin/admin manage; teachers/accountants view only;
  guardians no access). Seeded defaults: Class Test, Monthly, Term, Model
  Test. A type used by exams cannot be deleted.
- **Exams:** `exams` (type, name e.g. "Monthly Test — January 2026", class
  level *or* batch — never both, academic year, exam date, `is_published`
  default false). CRUD at `/exams`, searchable/filterable (type, year,
  published), paginated. Subjects are chosen on the exam form via
  `exam_subjects` pivot (subject, `full_marks` decimal(10,2) default 100,
  `pass_marks` default 40). Once marks exist, the exam's class/batch is
  frozen and subjects with marks cannot be removed or have their
  full/pass marks changed (otherwise entered marks would be re-graded
  against different totals).
- **Marks entry:** `marks` (exam, exam_subject, student, `marks_obtained`
  decimal(10,2) nullable, `is_absent`, `entered_by`; unique
  exam_subject+student). One screen per exam+subject
  (`/exams/{exam}/subjects/{examSubject}/marks`) lists all students in the
  exam's context (batch enrolment or class level), with a marks input
  (0 to full marks — over full marks is rejected) and an absent checkbox.
  One click saves the whole grid in one DB transaction; re-entry updates
  the existing rows instead of duplicating them; students outside the
  context are ignored even if submitted; a blank mark (not absent) leaves
  any existing row untouched. All rules live in `App\Services\ExamService`.
- **Grading:** `App\Services\GradingService` implements the Bangladeshi
  scale from `config/aeun.php` (`grading` boundaries, configurable):
  80–100 A+ 5.00, 70–79 A 4.00, 60–69 A- 3.50, 50–59 B 3.00, 40–49 C 2.00,
  33–39 D 1.00, 0–32 F 0.00. Grades come from the **percentage of the
  subject's full marks**, so a 50-mark paper grades on the same scale.
  GPA per student per exam = mean of subject grade points (rounded to 2
  decimals); **any F — including an absent subject, which counts as F —
  forces the GPA to 0.00 and the overall grade to F**. A missing mark row
  (never entered) also counts as 0 / F. Total, average (mean marks per
  subject), percentage, GPA and grade are computed automatically.
- **Merit list:** `/exams/{exam}/merit-list` — ranked by total marks
  descending, paginated, printable. **Ties share the same rank**
  (competition ranking: 1, 1, 3 — the next rank is skipped). Students with
  no marks at all in the exam are left out; a student missing marks in
  one subject is ranked with 0 for that subject.
- **Report card:** on-screen printable view (`/exams/{exam}/students/{student}/report-card`)
  and PDF via barryvdh/laravel-dompdf (`.../report-card/pdf`) — institution
  logo from settings, Bengali, student name/ID/class, subject-wise marks +
  grade + GPA, total, average, merit position, class teacher + head
  signature lines. **Bengali PDF font caveat (same as Phase 4 receipts):
  the PDF needs the system Noto Sans Bengali font
  (`/usr/share/fonts/truetype/noto/NotoSansBengali-*.ttf`); on a server
  without it, Bengali text renders as boxes. Install `fonts-noto-core` /
  the Noto Bengali fonts before deploying.**
- **Result summary:** the student profile now has a Results section — one
  row per exam with marks (exam, total, GPA, grade, merit position,
  report-card link). Staff see unpublished exams too, badged as such.
- **Publish/unpublish:** only super-admin/admin can publish
  (`POST /exams/{exam}/publish|unpublish`). Unpublished exams are excluded
  from guardian views (report card, PDF and merit list all 403 for
  guardians) and are marked as unpublished in staff views. Staff can
  preview unpublished report cards and merit lists.
- **Access:** `ExamPolicy` / `ExamTypePolicy` — super-admin/admin manage
  exams; teachers hold `manage-marks` and may enter marks **only for
  batches they teach** (same rule as attendance; teachers cannot enter
  marks for whole-class exams); accountants view only and cannot enter
  marks; guardians see only their own child's **published** report card
  (linked via `students.user_id`) and published merit lists, and get a 403
  on every exam list / marks page. Sidebar Exams links are
  permission-gated.
- **Tests:** 200 passing (155 Phase 0–4 + 45 Phase 5: 18 GradingService
  unit tests — every grade boundary both sides (79 = A 4.00, 80 = A+ 5.00;
  32 = F, 33 = D 1.00), percentage-of-full-marks, GPA averaging, F → GPA 0
  — and 27 feature tests — exam-type CRUD + roles, exam creation + subject
  requirement, marks grid save / over-full-marks rejection / absent /
  re-entry update / out-of-context ignored, teacher own-batch vs
  other-teacher's-batch 403 vs class-exam 403, accountant 403, result
  computation + F rule + absent-as-F, merit ordering + ties (1, 1, 3),
  report-card screen + PDF 200, publish gating (guardian 403 unpublished,
  200 published own child only), student profile summary).

## Exam design decisions (Phase 5 — recorded, owner to confirm)

- **F → GPA 0.00:** one failed (or absent) subject zeroes the whole exam's
  GPA, however high the other subjects are. Should a failed subject
  instead just count 0.00 in the average (so a student with A+ in five
  subjects and F in one still gets ~4.17)?
- **Merit tie rule:** equal totals share a rank and the next rank is
  skipped (1, 1, 3). Should ties instead share the rank with no skip
  (1, 1, 2), or be broken by GPA / a subject?
- **Pass marks vs grade D:** a subject's `pass_marks` defaults to 40, but
  the grade scale gives D (1.00) at 33–39. A student scoring 35 gets a D
  grade point yet is flagged "Failed" against the 40 pass mark. Should the
  pass mark follow the scale (33), or should D count as failed?
- **Missing marks count as 0 / F:** a student with no mark row in a subject
  is ranked as if they scored 0 in it. Should unentered subjects instead
  exclude the student from the merit list until entry is complete?
- **Equal subject weighting:** all subjects count equally in the GPA
  (mean of grade points), regardless of full marks. Should some subjects
  (e.g. a 200-mark paper) weigh more?
- **Accountant view-only:** accountants can view exams, merit lists and
  report cards but cannot enter marks. Is that right, or should exams be
  hidden from accountants entirely?
- **Guardian merit list:** a guardian may view a published merit list (all
  students' totals/GPAs). Should guardians see only their own child's
  position instead?
- **Frozen exam context:** once marks exist, the exam's class/batch and the
  full/pass marks of subjects with marks cannot change. Should an admin be
  able to override this (with the marks re-graded)?

## Phase 4 status — Fees & Payments ✅

Phase 4 is complete. What exists now:

- **Money decision (final, do not change): all money is stored as
  `decimal(10,2)` BDT** in every fee table (`fee_structures.amount`,
  `fee_charges.amount_due/discount_amount/amount_paid`,
  `fee_payments.amount`, `fee_payment_allocations.amount`,
  `student_discounts.value`). All arithmetic uses bcmath on strings
  (scale 2); floats are never used for money. The batch `fee_amount`
  from Phase 2 was already `decimal(10,2)` and is unchanged.
- **Fee heads:** `fee_heads` (Bengali/English name, monthly vs one-off,
  active flag). CRUD at `/fee-heads`. Seeded defaults: Admission,
  Monthly Tuition, Exam, Session, Other.
- **Fee structures:** `fee_structures` (head, class level *or* batch,
  amount, academic year, effective_from). CRUD at `/fee-structures`.
  Precedence for one head — **batch-specific structure beats
  class-level structure, which beats the batch's own `fee_amount`
  fallback (Monthly Tuition head only)**. A student gets either batch
  charges or a class charge for the same head in the same period, never
  both. All rules live in `App\Services\FeeService`.
- **Discounts/scholarships:** `student_discounts` (student, optional
  head — NULL means all heads, percent or fixed, reason, active).
  Managed on the student profile. Percent discounts apply to the gross
  first, then fixed discounts; the total discount is capped at the
  gross. The discount is snapshotted onto each charge when the charge is
  generated — later discount changes do not rewrite old charges.
- **Charges / dues:** `fee_charges` (student, head, batch or class,
  period `YYYY-MM` or a label, gross, discount, paid, status
  unpaid/partial/paid). "Generate monthly charges" (`/fees/generate`)
  creates charges for all active students and is **idempotent** —
  re-running the same period creates nothing new (unique index +
  firstOrCreate; verified by test).
- **Collection:** `/fees/collect` — pick a student, see the total due
  broken down by head/month, pay full or partial per charge (method
  Cash/bKash/Nagad/Bank, transaction reference required for non-cash,
  received_by, date, remarks). Payment + charge updates happen in **one
  DB transaction**; overpaying a charge is rejected.
- **Receipts:** unique sequential numbers `RCP-2026-0001` from a
  per-year counter row locked inside the collection transaction, so
  concurrent collections can never repeat a number. On-screen printable
  receipt (no sidebar, clean A4) at `/fees/receipt/{payment}` and PDF via
  barryvdh/laravel-dompdf at `/fees/receipt/{payment}/pdf` (institution
  logo from settings, Bengali via the system Noto Sans Bengali font;
  `storage/fonts/` must exist — the controller creates it if missing).
- **Due list & report:** `/fees` — who owes how much, filterable by
  class/batch/month/head/status, searchable, paginated, with total due.
  One-click due report (`/fees/due-report`): printable view + XLSX/CSV
  export via maatwebsite/excel (`DueReportExport`).
- **Payment history:** `/fees/payments` (paginated, filterable by
  method/date/voided) and per-student on the student profile, with
  allocations and the audit trail on each payment page.
- **Audit trail:** `payment_audits` (payment, user, action
  created/updated/voided, old → new JSON). **Every** payment edit writes
  an audit row. **No silent deletion:** payments are never hard-deleted
  — voiding is the only "delete": it restores the charge amounts/status
  and writes a `voided` audit row (verified by test).
- **Access:** `FeePolicy` (one policy for all five fee models) —
  super-admin/admin/accountant (`manage-fees`) have full fee access;
  **teachers and guardians get a 403 on every fee page** and see no fee
  data on student profiles. Accountants can collect/view/report but
  cannot delete students (verified by test). Sidebar Fees links are
  permission-gated.
- **Tests:** 155 passing (117 Phase 0–3 + 38 Phase 4: 14 FeeService unit
  tests — discount math, batch-vs-class fallback, idempotent generation,
  partial/full/overpay, receipt sequence — and 24 feature tests —
  CRUD, collect full/partial, receipt uniqueness, PDF 200 + PDF
  content-type, due filters + XLSX export, edit audit, void restores
  due, teacher/guardian 403s, accountant cannot delete student).

## Fee design decisions (Phase 4 — recorded, owner to confirm)

- **Batch fee vs class fee:** batch-specific structure wins over
  class-level structure; if neither exists, the batch `fee_amount`
  (Phase 2) is used as the fallback for the Monthly Tuition head only.
  A student in a batch therefore does **not** also get a class-level
  charge for the same head in the same period. Is that right, or should
  batch fees be *added on top of* class fees?
- **Batch fee_amount maps to Monthly Tuition only:** the Phase 2 batch
  `fee_amount` is read as the fallback for the head named "Monthly
  Tuition" (English) / "মাসিক টিউশন ফি" (Bengali). If the institution
  renames that head, the fallback silently stops applying — should the
  fallback instead be an explicit per-head setting?
- **Discount snapshot:** the discount is frozen onto a charge when the
  charge is generated. Changing a student's discount later does not
  change charges already raised. Should it instead recalculate open
  charges?
- **Receipt counter:** one sequence per calendar year (`RCP-2026-0001`
  restarts as `RCP-2027-0001`). Is the receipt year the calendar year,
  or should it follow the academic/session year?
- **Audit actions:** `created | updated | voided` — voiding is the
  deletion path, so there is no `deleted` action. The void reason is
  free text; should voiding require a reason?
- **No late fines / due dates yet:** charges have a period but no due
  date and no late-fine rule. See open questions below.

## Phase 3 status — Attendance ✅

Phase 3 is complete. What exists now:

- **Attendance records:** `attendances` table (student, batch *or* class level,
  date, status present/absent/late, marked_by, remarks). One row per student
  per day per context, enforced by two unique indexes
  (`student+batch+date`, `student+class_level+date`). All rules live in
  `App\Services\AttendanceService`; `AttendancePolicy` enforces access.
- **Daily marking:** one screen per batch/class + date (`/attendance/mark`) —
  all enrolled/active students listed, all default Present, big
  Present/Absent/Late buttons per student (large touch targets, sticky save
  button, "all present / all absent" shortcuts for phones). One form submit
  saves the whole day in one DB transaction; students left out of the form
  default to Present (never silently absent); re-marking a day updates the
  existing rows instead of duplicating them. Future dates are rejected.
- **Registers:** per-date register (`/attendance/register`, paginated),
  monthly register (`/attendance/monthly`) as a student × dates grid with
  per-student present/absent/late counts and %, and a per-student page
  (`/attendance/students/{student}`) with monthly + overall % and history.
  Monthly views are bounded to one month and paginate students (15/page).
- **Absent list & export:** `/attendance/absent` — printable list with guardian
  name + phone for follow-up calls; CSV and XLSX export via maatwebsite/excel
  (`AbsentStudentsExport`, absent students only). "Absent Today" list on the
  dashboard (deduplicated per student across contexts).
- **Access:** super-admin/admin mark any batch or class; a teacher marks only
  batches they teach (linked via `teachers.user_id` → `User::teacher()`),
  and cannot mark whole-class attendance; accountant views registers but
  cannot mark; guardian has no access. Sidebar link is permission-gated.
- **Tests:** 117 passing (95 Phase 0–2 + 22 Phase 3: marking defaults,
  one-click save, idempotent re-marking, teacher own-batch 403s, accountant
  403, % calculation incl. late handling, monthly summary, absent CSV export,
  dashboard absent-today, class-level marking).

Fixes bundled with Phase 3 (both verified before new work started):

- **BatchTest flake (test bug, not a code bug):** `batch list is searchable
  and filterable` failed ~25% of runs (3/12) because the physics batch was
  created with a random factory `class_level` that sometimes *was* Class 10,
  so the `?class_level=Class+10` filter legitimately returned it. The
  controller filter was correct; the test now pins the physics batch to
  Class 11. 12/12 green after the fix.
- **Admin had `manage-users`:** removed from the admin role in `RoleSeeder`
  (super-admin keeps it), per the brief (Admin: no user management, no
  system settings). New tests assert admin lacks `manage-users` /
  `manage-settings` and cannot open `/settings`; super-admin keeps both.

## Attendance design decisions (Phase 3 — recorded, owner to confirm)

- **Per batch OR per class:** a marking stores `batch_id` (class_level NULL)
  or `class_level` (batch_id NULL), never both. A student can therefore hold
  one batch row *and* one class row on the same day — different contexts, both
  kept. Should a class row be blocked when the student already has a batch
  row that day (or vice versa)?
- **Late counts as present for the %** (present + late ÷ total), but is always
  counted and shown separately. If the owner wants late to count as absent
  (or half), change `Attendance::PRESENT_STATUSES` and the service follows.
- **Teachers and whole-class marking:** teachers can only mark batches they
  teach. A class has no owning teacher, so teachers cannot mark whole-class
  attendance at all — only super-admin/admin can. Should class teachers be
  assignable per class/section so they can mark their own class?
- **Re-marking overwrites:** marking the same day again replaces the earlier
  statuses (with `marked_by` updated). There is no edit history for
  attendance changes — unlike fees (Phase 4), which must keep an audit trail.
  Should attendance edits be logged too?
- **"Absent today" on the dashboard** shows every absent row for today,
  deduplicated per student. A student absent in two contexts still shows once.

## Phase 2 status — Batches, Subjects & Routines ✅

Phase 2 is complete. What exists now:

- **Subjects:** CRUD (Bengali/English name, unique uppercase code e.g. `PHY`,
  optional class level — empty means the subject applies to all levels,
  active flag), searchable/filterable list (15/page), detail page with batch count
- **Batches:** CRUD (name e.g. "Physics – HSC 2026", subject, teacher,
  class level / section / shift, class days Sat–Fri, start/end time, room,
  monthly `fee_amount` decimal(10,2) nullable — used by the fees module in
  Phase 4, status), searchable/filterable list (15/page)
- **Student–batch assignment:** `batch_student` pivot (`joined_at`, status
  active/inactive, unique pair). A student can be in many batches; a batch can
  have many students. On the batch page: enrolled list (paginated) with remove,
  and a searchable, paginated checkbox list of available students to assign.
  Re-assigning a removed student re-activates the pivot row; assigning an
  already-enrolled student is rejected. The student profile shows their batches.
- **Weekly routine:** `routines` table (batch, day Sat–Fri, start/end time,
  optional subject/teacher/room). Grid view with Sat–Fri columns, plus a
  combined "All batches" grid filterable by batch / teacher / class level,
  and a per-batch grid on the batch page. Teacher overlap is validated
  (`RoutineOverlapChecker` + `NoTeacherOverlap` rule): same teacher, same day,
  intersecting times are rejected; back-to-back classes are allowed.
- **Access:** `manage-subjects` / `manage-batches` / `manage-routines`
  permissions (super-admin + admin manage; teacher and accountant view only;
  guardian no access), matching the Phase 1 policy pattern
- **Tests:** 93 passing (56 Phase 0–1 + 37 Phase 2: subject CRUD + roles,
  batch CRUD + assignment, routine grid + overlap validation, overlap unit tests)

## Routine design decision (Phase 2)

A routine entry is the batch's weekly schedule, stored explicitly — it is
**not** derived from the batch's `days` / `start_time` / `end_time`. Those
fields are the batch's headline schedule (shown on the batch list and used
for the fee), while routine entries are the individual class sessions
(which subject, which teacher, which room, which day/time). This keeps the
grid honest: what you see is what was entered, and a batch with no routine
entries shows an empty grid rather than a guessed one. The trade-off is
that the two can drift (e.g. batch says Sat/Mon/Wed but routines only list
Sat) — a future phase could warn about the mismatch or auto-generate
routine entries from the batch schedule. The owner should confirm which
behaviour they want.

## Single-institution install

AEUN is one codebase deployable for many institutions, with **one
institution per installation**. Batches (like students and teachers) have
no `institution_id` — the institution is the whole install, configured on
the settings page.

## Open questions for the owner (do not guess — recorded, not decided)

- **SMS gateway (Phase 7):** which SMS gateway does the institution
  actually use (SSL Wireless, GreenWeb, Bulk SMS BD, Alpha SMS, or
  another)? What is its API URL, what field names / method / success
  response does it expect, and is the sender ID already approved?
- **SMS cost (Phase 7):** what does one SMS actually cost? The
  default is ৳0.50 — confirm or correct it in Settings.
- **Notice SMS audience (Phase 7):** should teachers also receive
  notice SMS, or guardians only?
- **Salary vs expense (Phase 6):** a salary is recorded as one expense
  row and the report sums expenses only. Confirm, or show salaries as a
  separate report line?
- **Cash vs accrual (Phase 6):** a salary counts in the month it was
  paid. Should it instead count in the salary month (period)?
- **Non-teacher staff (Phase 6):** paid by free-form name, no staff
  table. Should there be a staff table with profiles?
- **Expense approval (Phase 6):** any accountant can record any expense
  immediately. Should large expenses need approval first?
- **Expense audit trail (Phase 6):** expense edits/deletes leave no
  record (unlike fee payments). Should they be audited too?
- **GPA rule for F (Phase 5):** one failed/absent subject zeroes the whole
  exam GPA (0.00). Confirm, or should the F just count 0.00 in the average?
- **Merit tie rule (Phase 5):** ties share a rank with the next rank skipped
  (1, 1, 3). Confirm, or use 1, 1, 2 / a tie-breaker?
- **Pass marks (Phase 5):** subject pass marks default to 40 while grade D
  starts at 33. Should the pass mark be 33, or should D count as failed?
- **Subject weighting (Phase 5):** all subjects weigh equally in the GPA.
  Should any subject weigh more (e.g. by full marks)?
- **Batch fee vs class fee (Phase 4):** a batch has a monthly `fee_amount`,
  but Phase 4 also plans per-class monthly fees. Which one wins when a
  student is in a batch *and* a class — batch fee, class fee, or batch fee
  added on top? Should the batch fee replace the class fee for that subject?
  (Phase 4 implements: batch wins, no double charge — confirm or change.)
- **Late fines:** should unpaid dues attract a late fine after a due date?
  If so: flat amount or percent per month, from which date, and does it
  apply per head or per student?
- **Due date:** charges currently have only a period (`2026-01`). Should
  each period have a payment due date (e.g. the 10th of the month)?
- **Receipt year:** receipt numbers restart each calendar year
  (`RCP-2027-0001`). Should they follow the academic/session year instead?
- **Void reason required?** Voiding a payment currently accepts an
  optional reason. Should a reason be mandatory?
- **Discount recalculation:** changing a student's discount does not
  rewrite charges already raised. Should open charges be recalculated?
- **Routine slot length:** routines accept any start/end time. Should
  classes be fixed-length slots (e.g. 60 or 90 minutes) with a standard
  timetable, or stay free-form?
- **Routine vs batch schedule drift:** the batch's `days`/`start_time`/`end_time`
  and its routine entries are stored separately and can disagree. Should
  saving a batch auto-create routine entries from its days/time, or should
  the batch schedule just be a label?
- **Teacher double-booking scope:** overlap is checked per teacher per day.
  Should it also block the same *room* being double-booked, or the same
  *batch* having two classes at once?
- **Friday classes:** the week runs Sat–Fri and Friday is a valid routine
  day. Is Friday a teaching day for this institution, or should it be
  excluded?
- **Promotion order:** class levels are Play → Nursery → KG → Class 1–12 in
  `config/aeun.php`. Confirm this matches the institution, including whether
  Play/Nursery/KG promote the same way.
- **Class 12 promotion:** promoting a Class 12 student currently does nothing
  (message shown). Should it instead mark the student **alumni** automatically?
- **Student ID reset:** numbers restart each academic year (`2027-0001`). Is
  the academic year the calendar year, or the session year (e.g. a session
  starting July)? Should the ID include a session prefix?
- **Class levels/sections:** confirm the section list (A–D) and shifts
  (Morning/Day/Evening); the owner can change them via settings later.
- **Guardian phone format:** currently any string up to 20 chars is accepted;
  confirm whether to enforce Bangladeshi `01XXXXXXXXX` format.

## Phase 1 status — Students & Teachers ✅

Phase 1 is complete. What exists now:

- **Students:** admission form (Bengali/English names, guardian, class/section/
  shift/group, DOB, previous institution, photo ≤ 2 MB, status), auto student
  ID (`StudentIdService`, format from `student_id_format` setting, sequential
  per academic year, e.g. `2026-0001`), searchable/filterable list (15/page),
  profile page, edit, delete, promote-to-next-class, status change
- **Teachers:** same CRUD pattern (name, subject, phone, email, address, photo,
  status), searchable list (15/page), profile page
- **Import:** CSV/XLSX student import (maatwebsite/excel) with downloadable
  sample CSV, per-row validation, invalid rows skipped and reported with row
  numbers (`imported X, failed Y`)
- **Config:** `config/aeun.php` lists class levels / sections / shifts / groups;
  `App\Services\AeunOptions` lets the institution override them from the
  settings table (JSON arrays). The class-level order is the promotion order.
- **Access:** `StudentPolicy` / `TeacherPolicy` — super-admin/admin manage;
  teacher and accountant view only; guardian list access denied until Phase 8
  (own-child view). Fee-status filter shows "N/A" — no fee data is faked
  (fees come in Phase 4). Dashboard now shows real active student/teacher counts.
- **Tests:** 56 passing (20 Phase 0 + 36 Phase 1: StudentIdService, age helper,
  admission, search/filter, promote, role restrictions, teacher CRUD, import)

## Open questions for the owner (do not guess — recorded, not decided)

- **Promotion order:** class levels are Play → Nursery → KG → Class 1–12 in
  `config/aeun.php`. Confirm this matches the institution, including whether
  Play/Nursery/KG promote the same way.
- **Class 12 promotion:** promoting a Class 12 student currently does nothing
  (message shown). Should it instead mark the student **alumni** automatically?
- **Student ID reset:** numbers restart each academic year (`2027-0001`). Is
  the academic year the calendar year, or the session year (e.g. a session
  starting July)? Should the ID include a session prefix?
- **Class levels/sections:** confirm the section list (A–D) and shifts
  (Morning/Day/Evening); the owner can change them via settings later.
- **Guardian phone format:** currently any string up to 20 chars is accepted;
  confirm whether to enforce Bangladeshi `01XXXXXXXXX` format.

## Phase 0 status — Foundation ✅

Phase 0 is complete. What exists now:

- Laravel 12 + MySQL, manual auth (login / logout / password reset, no Breeze)
- Roles & permissions (spatie/laravel-permission): `super-admin`, `admin`,
  `teacher`, `accountant`, `guardian`
- Blade + Bootstrap 5 via CDN — **no Node/Vite build step** in production
- Bengali/English localisation from day one (`lang/bn`, `lang/en`), per-user
  locale stored in `users.locale`, Bengali digits helper `bn_digits()`,
  Taka formatter `bdt()` (৳)
- Institution settings (key/value table + settings page, Super Admin only):
  name, logo upload, address, phone, email, academic year, student ID format
- Dashboard skeleton with placeholder widgets (all counts 0 for now)
- Feature + unit tests (20 passing)

What is **not** built yet: nothing from the original Phases 0–8 plan —
students, teachers, classes, attendance, marks, fees, expenses, notices,
SMS, reports and the guardian portal are all built (see the phase
sections above). Anything beyond that is a new request, not a missing phase.

## Requirements

See the top of this file (Requirements, Install — local / cPanel / VPS,
Demo logins, SMS, Backup). The short version:

- PHP 8.2+ (developed on PHP 8.3.6)
- MySQL 8 / MariaDB — **production must use MySQL, not SQLite**
- Composer 2.x

## Run locally

See "Install — local development" at the top of this file.

## Demo login

See "Demo logins" at the top of this file (`admin@aeun.test` /
`password123`, forced to change on first login; demo guardian
`guardian@aeun.test` / `guardian123` from `DemoDataSeeder`).

## Decisions recorded in Phase 0

- **Sessions:** `file` driver (chosen for cPanel simplicity; the `sessions`
  table migration still exists but is unused). Switch to `database` in `.env`
  if you prefer.
- **Mail:** `log` driver locally — password-reset links are written to
  `storage/logs/laravel.log`. Configure real SMTP before production.
- **Frontend:** Bootstrap 5 + Bootstrap Icons via CDN. No Vite/Node build.
  This keeps shared-hosting (cPanel) deploys simple; revisit only if the UI
  outgrows CDN Bootstrap.
- **Locale:** default `bn` (Bengali-first). `APP_LOCALE=bn` in `.env`.
  Language choice is stored per user (`users.locale`) and in the session
  for guests.
- **Money:** decided in Phase 4 — all money is stored as
  `decimal(10,2)` BDT, with bcmath arithmetic. See "Phase 4 status".

## Project layout

```
app/
  Http/Controllers/        one controller per module (Student, Batch,
                           Attendance, Fee, Exam, Expense, Salary,
                           Account, Notice, Sms, Guardian, Setup, …)
  Http/Controllers/Auth/   Login, ForgotPassword, ResetPassword, ChangePassword
  Http/Middleware/         SetLocale, EnsurePasswordChanged, EnsureGuardianPortalAccess
  Http/Requests/           one Form Request per form (validation lives here)
  Models/                  User (HasRoles), Student, Teacher, Batch, …
  Policies/                one policy per model (access lives here)
  Services/                business rules live here, not in controllers
                           or Blade (FeeService, AttendanceService,
                           ExamService, GradingService, AccountService,
                           SalaryService, SmsService, SettingService, …)
  helpers.php              bn_digits(), bdt(), setting()
lang/bn|en/                one file per module, all UI strings via __()
resources/views/           layouts (app/guest), one folder per module
database/seeders/          PermissionSeeder, RoleSeeder, SettingSeeder,
                           FeeHeadSeeder, ExamTypeSeeder,
                           ExpenseCategorySeeder, DemoDataSeeder
routes/web.php
tests/Feature/             one test class per module
tests/Unit/                service unit tests (grading, fees, accounts, SMS, …)
```
