# Panduan Setup Google Analytics 4 (GA4) — portofoliodwi

Panduan ini menjelaskan langkah-langkah menghubungkan **GA4 Tracking** di frontend publik dan **Google Analytics Data API** di halaman **Admin Overview**.

---

## 1. Aktifkan Google Analytics Data API

1. Buka [Google Cloud Console](https://console.cloud.google.com/).
2. Pilih atau buat project baru (mis. `portofoliodwi-analytics`).
3. Masuk ke **APIs & Services → Library**.
4. Cari **Google Analytics Data API** dan klik **Enable**.

---

## 2. Buat Service Account & Key JSON

1. Masuk ke **IAM & Admin → Service Accounts**.
2. Klik **+ Create Service Account**:
   - **Name:** `ga4-admin-reader`
   - Klik **Create and Continue** → **Done** (tidak perlu role project-level).
3. Klik service account yang baru dibuat, lalu masuk ke tab **Keys**.
4. Klik **Add Key → Create new key → JSON** dan simpan file `.json` secara lokal (**jangan pernah commit file ini ke Git**).
5. Salin nilai `client_email` (contoh: `ga4-admin-reader@project-id.iam.gserviceaccount.com`) untuk langkah berikutnya.

---

## 3. Tambahkan Service Account sebagai Viewer di GA4

1. Buka [Google Analytics](https://analytics.google.com/) dan pilih **Property** GA4 Anda.
2. Buka **Admin** (ikon gear di kiri bawah) → bagian **Property** → **Property details** untuk menyalin **Property ID** (angka saja, mis. `123456789`).
3. Masih di menu **Admin** → **Property access management**.
4. Klik **+ (Add users)**:
   - Masukkan `client_email` service account tadi.
   - Pilih role **Viewer**.
   - Klik **Add**.

---

## 4. Isi Environment Variables (Lokal & Hosting)

### A. Lokal (`client/.env` & `server/.env`)

**1) `client/.env`:**
```env
VITE_GA_ID=G-NX883WR35D
```

**2) `server/.env`:**
Ubah seluruh isi file key JSON menjadi **1 baris string JSON** (minify) lalu tempel ke `GA_CREDENTIALS`:
```env
GA_PROPERTY_ID=123456789
GA_CREDENTIALS={"type":"service_account","project_id":"...","private_key_id":"...","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n","client_email":"...","client_id":"..."}
```

> [!TIP]
> Di PowerShell, Anda bisa mengubah file key JSON menjadi 1 baris siap tempel dengan:
> `(Get-Content path\to\key.json -Raw | ConvertFrom-Json | ConvertTo-Json -Compress)`

### B. Hosting (VPS / Railway / Render / Vercel)
- **Frontend (`client`):** Tambahkan `VITE_GA_ID=G-NX883WR35D` pada build environment variables.
- **Backend (`server`):** Tambahkan `GA_PROPERTY_ID` dan `GA_CREDENTIALS` (paste string JSON 1 baris) pada runtime environment variables.
- Pastikan tidak pernah menaruh kredensial service account di `client/.env` atau kode frontend.

---

## 5. Cara Verifikasi

1. Jalankan aplikasi (`npm run dev`), lalu buka halaman publik (mis. `/`, `/works`, `/game`) — **jangan** hanya membuka `/admin` karena `/admin/*` sengaja dikecualikan dari tracking.
2. Buka **Google Analytics → Reports → Realtime** dan pastikan kunjungan Anda terdeteksi dalam 10–30 detik.
3. Login ke `/admin`, buka **Overview**, dan cek section **ANALYTICS**:
   - Badge **LIVE NOW** menampilkan jumlah active user realtime (auto-refresh setiap 30 detik).
   - Stat cards, grafik harian, **TOP PAGES**, dan **TOP COUNTRIES** terisi sesuai rentang `7D` / `28D` / `90D`.
