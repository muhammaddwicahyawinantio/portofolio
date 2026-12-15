# Panduan Konfigurasi Supabase & Deploy di DomaiNesia Nimbus Go (cPanel)

Dokumen ini menjelaskan langkah-langkah setup **Supabase PostgreSQL** dan deployment backend **DwiScript (`dwiscript.my.id`)** pada **DomaiNesia Nimbus Go (cPanel, Node.js 26)**.

---

## 1. Setup Supabase Project & Schema

1. Login ke [Supabase Dashboard](https://supabase.com/dashboard) dan buat project baru (pilih region terdekat dengan Indonesia/Singapura, misalnya **Singapore `ap-southeast-1`**).
2. Buka **SQL Editor** → **New query**, lalu jalankan secara berurutan:
   - Isi file `server/supabase/migrations/001_initial_schema.sql` (membuat 16 tabel, foreign key, unique partial index `bookings_active_slot_uidx`, dan trigger `updated_at`).
   - Isi file `server/supabase/migrations/002_rls_and_functions.sql` (mengaktifkan **Row Level Security** di semua tabel dan membuat fungsi SQL `remove_gallery_media_ref`, `get_chat_session_stats`, `get_chat_session_countries`).
3. Verifikasi di **Table Editor** bahwa semua 16 tabel sudah terbuat dan badge **RLS enabled** aktif.
4. Buka **Project Settings → API** dan salin:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

> **Keamanan:** Jangan pernah menaruh `SUPABASE_SERVICE_ROLE_KEY` di `client/.env` atau kode frontend. Key ini hanya boleh ada di `server/.env` / environment cPanel Node.js App.

---

## 2. Migrasi Data dari MongoDB (Opsional jika ada data produksi lama)

Jika database MongoDB lama memiliki data yang ingin dipindahkan tanpa menghapus/mengubah MongoDB asli:

1. Pastikan `server/.env` memiliki:
   - `SUPABASE_URL=...`
   - `SUPABASE_SERVICE_ROLE_KEY=...`
   - `MONGODB_URI=mongodb+srv://...` (read-only source)
2. Jika `mongoose` sudah dihapus dari `package.json`, install sementara untuk skrip migrasi (`npm install --no-save mongoose`), lalu jalankan:
   ```powershell
   npx --workspace=server tsx src/scripts/migrateMongoToSupabase.ts
   ```
3. Periksa log `report` di terminal untuk memastikan `mongoCount === migrated` di setiap koleksi.
4. Jika memulai dari database kosong, jalankan seeder idempotent:
   ```powershell
   npm run seed
   npm run seed:knowledge
   ```

---

## 3. Environment Variables Production (Nimbus Go cPanel)

Atur environment variables berikut pada **Setup Node.js App** di cPanel (atau `server/.env` di luar `public_html`):

```env
NODE_ENV=production
PORT=5000
CLIENT_ORIGIN=https://dwiscript.my.id,https://www.dwiscript.my.id

SUPABASE_URL=https://<project-ref>.supabase.co
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>

JWT_SECRET=<random-minimal-32-karakter>
JWT_EXPIRES_IN=7d
COOKIE_SECURE=true
TRUST_PROXY=1

STORAGE_DRIVER=local
UPLOAD_DIR=./uploads

SMTP_HOST=<smtp-host>
SMTP_PORT=465
SMTP_USER=<smtp-user>
SMTP_PASS=<smtp-pass>
MAIL_FROM=noreply@dwiscript.my.id

GROQ_API_KEY=<groq-api-key>
GROQ_MODEL=openai/gpt-oss-120b
GROQ_BASE_URL=https://api.groq.com/openai/v1
CHAT_LOG_RETENTION_DAYS=30
IP_HASH_SALT=<random-minimal-16-karakter>
```

---

## 4. Build & Deploy di Nimbus Go (cPanel, Node.js 26)

1. **Build di lokal / CI:**
   - Pastikan `client/.env.production` memakai `VITE_API_URL=` (kosong untuk same-origin `/api`) atau `https://dwiscript.my.id` tanpa `localhost`.
   - Jalankan `npm run build` (`client/dist/` dan `server/dist/`).
2. **Upload ke cPanel:**
   - Upload isi `client/dist/` ke `public_html/` (pastikan `.htaccess` ikut ter-upload untuk SPA routing).
   - Upload `server/dist/`, `server/package.json`, `server/uploads/` ke folder aplikasi Node.js (misalnya `/home/<user>/dwiscript-api`).
3. **Install & Restart di cPanel:**
   - Di **Setup Node.js App**: pilih **Node.js 26**, Application startup file `dist/server.js`, klik **Run NPM Install** (`--omit=dev`), lalu **Restart**.
4. **Verifikasi Koneksi Outbound:**
   - Karena `@supabase/supabase-js` berkomunikasi via **HTTPS port 443**, koneksi ke Supabase kompatibel dengan shared hosting Nimbus Go yang memblokir port TCP PostgreSQL langsung (5432).
   - Buka `https://dwiscript.my.id/api/health` dan pastikan mengembalikan `{"data":{"status":"ok","db":"connected",...},"error":null}`.
