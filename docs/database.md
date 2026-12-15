# Database Design (MongoDB / Mongoose) — portofoliodwi

Dokumen ini menjadi acuan tunggal struktur koleksi MongoDB, validasi schema, index, seed data, serta operasional koneksi & backup.

---

## 1. Konvensi Penamaan & Umum

- **Nama koleksi MongoDB:** `snake_case` jamak eksplisit via opsi Mongoose `collection` (mis. `users`, `profiles`, `projects`, `experiences`, `education`, `skills`, `creative_items`, `messages`, `availability`, `bookings`, `knowledge_docs`, `chat_logs`, `media`).
- **Field dokumen:** `camelCase` (konsisten dengan JavaScript & JSON API).
- **Timestamps:** Semua koleksi mengaktifkan `{ timestamps: true }` (`createdAt`, `updatedAt`) kecuali `chat_logs` dan `media` yang cukup `createdAt`.
- **Soft-publish status:** Koleksi konten publik (`projects`, `experiences`, `education`, `creative_items`) memakai enum `status: 'draft' | 'published'` (default `'draft'` untuk `projects`, `'published'` untuk lainnya) agar admin dapat menyiapkan konten sebelum tayang.
- **Slug:** Lowercase alphanumeric + hyphen (`/^[a-z0-9]+(?:-[a-z0-9]+)*$/`), unik, di-generate otomatis dari `title` bila kosong.

---

## 2. Spesifikasi Koleksi

### 2.1 `users` (`User`)
Akun admin (single owner pada v1.0).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `email` | String | Ya | — | `lowercase`, `trim`, format email valid |
| `passwordHash` | String | Ya | — | Bcrypt hash (cost 12), `select: false` |
| `name` | String | Ya | — | `trim`, max 100 |
| `role` | String | Ya | `'owner'` | Enum: `['owner']` |
| `lastLoginAt` | Date | Tidak | `null` | Diperbarui saat login sukses |

- **Indexes:** `{ email: 1 }` (unique).

---

### 2.2 `profiles` (`Profile`)
Dokumen singleton identitas & biografi Dwi.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `singletonKey` | String | Ya | `'default'` | Enum `['default']` |
| `fullName` | String | Ya | — | Contoh: `M. Dwi Cahya Winantio` |
| `headline` | String | Ya | — | Contoh: `Full Stack Developer` |
| `subheadline` | String | Tidak | `''` | Kalimat pendukung hero |
| `bioShort` | String | Tidak | `''` | Ringkasan 1–2 kalimat |
| `bioParagraphs` | `[String]` | Tidak | `[]` | Paragraf biografi untuk `/about` |
| `location` | String | Ya | `'Banjarmasin, ID'` | — |
| `timezone` | String | Ya | `'Asia/Makassar'` | IANA timezone |
| `openForWork` | Boolean | Ya | `true` | Status ketersediaan |
| `availabilityLabel` | String | Tidak | `'Available for freelance'` | Label badge di hero/about/contact |
| `email` | String | Ya | — | Email kontak publik |
| `avatarMediaId` | ObjectId (`Media`) | Tidak | `null` | Foto portrait Self Card |
| `heroImageMediaId` | ObjectId (`Media`) | Tidak | `null` | Foto portrait Hero 2 (`MinimalistHero`), dapat diubah di Admin Settings |
| `socials` | `[{ label, url, icon }]` | Tidak | `[]` | Link GitHub, LinkedIn, X, dll. |

- **Indexes:** `{ singletonKey: 1 }` (unique).

---

### 2.3 `projects` (`Project`)
Karya portfolio untuk Landing horizontal track, `/works`, dan `/works/:slug`.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `title` | String | Ya | — | `trim`, max 120 |
| `slug` | String | Ya | — | Lowercase slug, unik |
| `summary` | String | Ya | — | Max 300 karakter (kartu & meta description) |
| `content` | String | Tidak | `''` | Markdown/rich text case study untuk halaman detail |
| `category` | String | Ya | `'web-app'` | Enum: `['web-app', 'landing', '3d', 'dashboard', 'other']` |
| `coverMediaId` | ObjectId (`Media`) | Tidak | `null` | Gambar cover utama |
| `galleryMediaIds` | `[ObjectId]` (`Media`) | Tidak | `[]` | Max 12 gambar galeri |
| `tags` | `[String]` | Tidak | `[]` | Label kategori/topik tambahan |
| `stack` | `[String]` | Tidak | `[]` | Teknologi (mis. `React`, `Laravel`, `Three.js`) |
| `year` | Number | Ya | — | Min 2015, max 2100 |
| `role` | String | Tidak | `''` | Contoh: `Full Stack Developer` |
| `links` | `{ live: String, repo: String }` | Tidak | `{ live: '', repo: '' }` | Validasi URL bila diisi |
| `order` | Number | Ya | `0` | Urutan tampil (ascending) |
| `featured` | Boolean | Ya | `false` | Tampil di Landing horizontal track |
| `status` | String | Ya | `'draft'` | Enum: `['draft', 'published']` |

- **Indexes:**
  - `{ slug: 1 }` (unique)
  - `{ status: 1, featured: 1, order: 1, year: -1 }` (query publik & landing)
  - `{ status: 1, category: 1, order: 1 }` (filter `/works`)
  - **Text index** `{ title: 'text', summary: 'text', content: 'text', tags: 'text', stack: 'text' }` dengan weights `{ title: 5, tags: 3, stack: 3, summary: 2, content: 1 }` (retrieval chatbot).

---

### 2.4 `experiences` (`Experience`)
Riwayat kerja untuk timeline `/about`.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `role` | String | Ya | — | Max 120 |
| `company` | String | Ya | — | Max 120 |
| `location` | String | Tidak | `''` | — |
| `periodLabel` | String | Ya | — | Contoh: `2023 — PRESENT` |
| `startDate` | Date | Tidak | `null` | Untuk sorting kronologis |
| `endDate` | Date | Tidak | `null` | `null` jika `isCurrent: true` |
| `isCurrent` | Boolean | Ya | `false` | — |
| `summary` | String | Ya | — | 1 baris ringkas pada header accordion |
| `description` | String | Tidak | `''` | Detail yang terbuka saat accordion expanded |
| `stack` | `[String]` | Tidak | `[]` | Stack utama di posisi tersebut |
| `order` | Number | Ya | `0` | Urutan manual (ascending) |
| `status` | String | Ya | `'published'` | Enum: `['draft', 'published']` |

- **Indexes:**
  - `{ status: 1, order: 1 }`
  - **Text index** `{ role: 'text', company: 'text', summary: 'text', description: 'text', stack: 'text' }`.

---

### 2.5 `education` (`Education`)
Pendidikan formal & organisasi untuk `/about`.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `institution` | String | Ya | — | Contoh: `UNISKA`, `Politeknik Hasnur` |
| `title` | String | Ya | — | Contoh: `S1 Teknik Informatika` |
| `kind` | String | Ya | `'degree'` | Enum: `['degree', 'organization', 'certification']` |
| `periodLabel` | String | Ya | — | Contoh: `2020 — 2024` |
| `description` | String | Tidak | `''` | Max 500 |
| `order` | Number | Ya | `0` | Ascending |
| `status` | String | Ya | `'published'` | Enum: `['draft', 'published']` |

- **Indexes:** `{ status: 1, order: 1 }`.

---

### 2.6 `skills` (`Skill`)
Tech stack terkelompok di `/about` & marquee di Landing.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `name` | String | Ya | — | Max 60 |
| `group` | String | Ya | `'frontend'` | Enum: `['frontend', 'backend', 'database', 'tools']` |
| `level` | String | Tidak | `'proficient'` | Enum: `['core', 'proficient', 'familiar']` |
| `icon` | String | Tidak | `''` | Nama icon identifier (mis. `react`, `laravel`) |
| `order` | Number | Ya | `0` | Ascending |
| `showInMarquee` | Boolean | Ya | `false` | Tampil di marquee landing |

- **Indexes:** `{ group: 1, order: 1 }`, `{ name: 1, group: 1 }` (unique).

---

### 2.7 `creative_items` (`CreativeItem`)
Metadata eksperimen kreatif (`/creative/game`, `/creative/3d`, dll.).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `title` | String | Ya | — | Contoh: `Sniper Scope`, `Studio Run`, `The Brave Knight`, `Orbit Field` |
| `slug` | String | Ya | — | Unik |
| `kind` | String | Ya | — | Enum: `['game', '3d', 'experiment']` |
| `summary` | String | Ya | — | Max 240 |
| `routePath` | String | Ya | — | Contoh: `/game?play=sniper-scope`, `/3d` |
| `thumbnailUrl` | String | Tidak | `''` | Path aset thumbnail statis, mis. `/game-thumbs/thumbnail-snipergame.png` |
| `coverMediaId` | ObjectId (`Media`) | Tidak | `null` | — |
| `order` | Number | Ya | `0` | Ascending |
| `status` | String | Ya | `'published'` | Enum: `['draft', 'published']` |

- **Indexes:** `{ slug: 1 }` (unique), `{ status: 1, order: 1 }`.

---

### 2.8 `messages` (`Message`)
Inbox pesan dari form `/contact`.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `name` | String | Ya | — | `trim`, min 2, max 100 |
| `email` | String | Ya | — | `lowercase`, format email |
| `subject` | String | Ya | — | `trim`, min 2, max 160 |
| `body` | String | Ya | — | `trim`, min 10, max 3000 |
| `isRead` | Boolean | Ya | `false` | Untuk badge unread di sidebar admin |
| `status` | String | Ya | `'new'` | Enum: `['new', 'replied', 'archived']` |
| `ipHash` | String | Tidak | `''` | SHA-256 salted hash IP (anti-spam, bukan IP mentah) |

- **Indexes:** `{ createdAt: -1 }`, `{ isRead: 1, status: 1, createdAt: -1 }`.

---

### 2.9 `availability` (`Availability`)
Dokumen singleton aturan jadwal booking meeting (zona acuan: `Asia/Makassar` / WITA).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `singletonKey` | String | Ya | `'default'` | Enum `['default']` |
| `timezone` | String | Ya | `'Asia/Makassar'` | IANA timezone |
| `slotDurationMin` | Number | Ya | `30` | Enum/range: 15–120 |
| `bufferMin` | Number | Ya | `0` | Jeda antar slot (menit) |
| `maxDaysAhead` | Number | Ya | `30` | Batas hari ke depan yang bisa di-booking |
| `weeklyRules` | `[WeeklyRule]` | Ya | Mon–Fri 09:00–17:00 | `{ dayOfWeek: 0..6, enabled: Boolean, startTime: 'HH:mm', endTime: 'HH:mm' }` |
| `blockedDates` | `[String]` | Tidak | `[]` | Array tanggal `YYYY-MM-DD` (WITA) yang diblokir |

- **Indexes:** `{ singletonKey: 1 }` (unique).

---

### 2.10 `bookings` (`Booking`)
Jadwal meeting dari pengunjung `/contact`.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `start` | Date | Ya | — | UTC timestamp awal slot |
| `end` | Date | Ya | — | UTC timestamp akhir slot (`start + 30 min`) |
| `visitorTimezone` | String | Ya | `'Asia/Makassar'` | IANA timezone pengunjung (mis. `Asia/Singapore`) |
| `name` | String | Ya | — | `trim`, min 2, max 100 |
| `email` | String | Ya | — | `lowercase`, format email |
| `topic` | String | Ya | — | `trim`, min 3, max 240 |
| `status` | String | Ya | `'pending'` | Enum: `['pending', 'approved', 'declined', 'cancelled']` |
| `meetingUrl` | String | Tidak | `''` | Diisi admin saat approve (mis. Google Meet / Zoom) |
| `adminNote` | String | Tidak | `''` | Catatan opsional saat approve/decline |

- **Indexes:**
  - **Unique Partial Index (anti double-booking):**
    ```js
    bookingSchema.index(
      { start: 1 },
      { unique: true, partialFilterExpression: { status: { $in: ['pending', 'approved'] } } }
    );
    ```
    *Catatan:* Partial filter menjamin dua booking aktif (`pending`/`approved`) tidak pernah menempati `start` yang sama secara atomik di level database, sekaligus memungkinkan slot dibuka kembali jika booking sebelumnya di-`declined` atau `cancelled`.
  - `{ status: 1, start: 1 }` (filter & daftar admin).

---

### 2.11 `knowledge_docs` (`KnowledgeDoc`)
Basis pengetahuan tambahan buatan admin untuk AI Chatbot (FAQ, proses kerja, ketersediaan, layanan).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `title` | String | Ya | — | Max 140 |
| `category` | String | Ya | `'general'` | Enum: `['general', 'services', 'availability', 'faq', 'technical']` |
| `content` | String | Ya | — | Max 4000 karakter |
| `tags` | `[String]` | Tidak | `[]` | — |
| `isActive` | Boolean | Ya | `true` | Hanya dokumen aktif yang ikut retrieval |

- **Indexes:**
  - `{ isActive: 1, category: 1 }`
  - **Text index** `{ title: 'text', content: 'text', tags: 'text' }` dengan weights `{ title: 4, tags: 3, content: 1 }`.

---

### 2.12 `chat_logs` (`ChatLog`)
Log percakapan chatbot anonim (tanpa PII / tanpa IP mentah).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `sessionId` | String | Ya | — | Random UUID per sesi browser |
| `visitorLang` | String | Tidak | `'en'` | `'id' \| 'en' \| 'other'` |
| `userMessage` | String | Ya | — | Max 500 |
| `assistantReply` | String | Ya | — | Max 2000 |
| `retrievedSources` | `[String]` | Tidak | `[]` | Contoh: `['profile', 'project:karta', 'knowledge:faq-1']` |
| `flaggedGuardrail` | Boolean | Ya | `false` | `true` jika terdeteksi off-topic / prompt injection |
| `latencyMs` | Number | Tidak | `0` | Lama respons LLM |
| `createdAt` | Date | Ya | `Date.now` | Dipakai untuk TTL index |

- **Indexes:**
  - **TTL Index (retensi otomatis 90 hari):** `{ createdAt: 1 }` dengan `{ expireAfterSeconds: 7776000 }` (90 × 86400 detik).
  - `{ sessionId: 1, createdAt: 1 }` (urutkan log per sesi di admin).

---

### 2.13 `media` (`Media`)
Metadata file gambar yang diunggah lewat Admin.

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `filename` | String | Ya | — | Nama file hasil konversi WebP |
| `originalName` | String | Ya | — | Nama file asli |
| `mimeType` | String | Ya | `'image/webp'` | — |
| `sizeBytes` | Number | Ya | — | Ukuran file akhir (bytes) |
| `width` | Number | Tidak | `0` | Lebar pixel |
| `height` | Number | Tidak | `0` | Tinggi pixel |
| `url` | String | Ya | — | URL publik (mis. `/uploads/2026/12/uuid.webp` atau URL Cloudinary) |
| `storageKey` | String | Ya | — | Path relatif / public_id untuk operasi delete |
| `provider` | String | Ya | `'local'` | Enum: `['local', 'cloudinary']` |
| `alt` | String | Tidak | `''` | Alt text aksesibilitas |
| `uploadedBy` | ObjectId (`User`) | Tidak | `null` | — |

- **Indexes:** `{ storageKey: 1 }` (unique), `{ createdAt: -1 }`.

---

### 2.14 `works` (`Work`)
Koleksi utama karya untuk halaman `/works` (Infinite Vertical Slider + Minimap), detail `/works/:slug`, dan section **Latest Works** di Landing (`featured`, sort `order`, maks 5).

| Field | Tipe | Required | Default | Validasi / Catatan |
|---|---|---|---|---|
| `title` | String | Ya | — | `trim`, max 80 karakter |
| `slug` | String | Ya | — | Lowercase slug, unik (auto dari `title`, dapat diedit) |
| `category` | String | Ya | — | `trim` (mis. `E-commerce`, `AI Chatbot`, `Dashboard`) |
| `year` | String | Ya | — | `trim` (menerima string/number tahun, mis. `'2026'`) |
| `shortDescription` | String | Tidak | `''` | `trim`, max 80 karakter (tampil di minimap) |
| `description` | String | Tidak | `''` | `trim` (tampil di detail overlay) |
| `image` | `{ url, publicId?, width, height, alt }` | Ya | `{ url: '', width: 1920, height: 1200, alt: '' }` | Rasio ideal 16:10, min 1920px |
| `tone` | String | Tidak | `'#cfcfcf'` | Hex placeholder saat gambar loading |
| `stack` | `[String]` | Tidak | `[]` | Teknologi yang digunakan |
| `liveUrl` | String | Tidak | `''` | Opsional; tombol disembunyikan jika kosong |
| `repoUrl` | String | Tidak | `''` | Opsional; tombol disembunyikan jika kosong |
| `featured` | Boolean | Ya | `false` | Dipakai section **Latest Works** di landing (maks 5) |
| `published` | Boolean | Ya | `true` | Status tayang publik |
| `order` | Number | Ya | `0` | Urutan tampil di slider & landing (ascending) |

- **Indexes:**
  - `{ slug: 1 }` (unique)
  - `{ published: 1, order: 1 }` (query slider `/works`)
  - `{ published: 1, featured: 1, order: 1 }` (query `Latest Works` di landing)

---

## 3. Rencana Seed Data (`npm run seed`)

Script `server/src/scripts/seed.js` bersifat **idempotent** (aman dijalankan berulang via upsert, tidak menimpa data yang sudah diedit admin kecuali flag `--reset` diberikan):
1. **Admin User:** Dibuat dari env `ADMIN_EMAIL` & `ADMIN_PASSWORD` (wajib ada di `.env` saat seed; tidak pernah di-hardcode).
2. **Profile:** Nama `M. Dwi Cahya Winantio`, role `Full Stack Developer`, lokasi `Banjarmasin, ID`, timezone `Asia/Makassar`, status `openForWork: true`.
3. **Experiences (dari `brief.md` §6.2):**
   - Freelance Full Stack Developer
   - IT Staff — PT Solusi Intira Sejahtera / KSPPS Intira
   *(Tahun & deskripsi diberi tanda `[VERIFY]` agar Owner melengkapi di `/admin`.)*
4. **Education (dari `brief.md` §6.2):**
   - S1 Teknik Informatika — UNISKA (`degree`)
   - HIMATI — Politeknik Hasnur (`organization`)
5. **Skills (dari `brief.md` §6.2):**
   - Frontend: React, Next.js, Tailwind CSS, GSAP, Three.js, Alpine.js
   - Backend: Laravel, Livewire, Node.js, Express
   - Database: MySQL, Prisma, MongoDB
   - Tools: Git, Docker, Vite
6. **Creative Items:** `Sniper Scope` (`/game?play=sniper-scope`), `Studio Run` (`/game?play=studio-run`), `The Brave Knight` (`/game?play=the-brave-knight`), serta 3 item `3d` (`/3d`).
7. **Availability:** Mon–Fri `09:00`–`17:00` WITA (`Asia/Makassar`), 30 menit, `maxDaysAhead: 30`.
8. **Projects & KnowledgeDocs:** 2–3 contoh draft/template bertanda `[SAMPLE]` agar UI langsung bisa diuji dan mudah diganti oleh Owner dari Admin.
9. **Projects & Works (Unified 6 data):** `karta-ledger-engine`, `monolith-design-system`, `orbital-spatial-lab`, `intira-operations-suite`, `veloce-editorial-commerce`, dan `pulse-sse-telemetry` beserta gambar WebP monokrom lokal (`/uploads/seed/*.webp`), dipakai bersama oleh `/works`, `/works/:slug`, `LatestWorks`, `HeroSection`, dan AI Chatbot.

---

## 4. Konfigurasi Koneksi & Backup/Restore

### 4.1 Koneksi (`MONGODB_URI`)
- **Opsi A — Lokal via Docker (rekomendasi dev):**
  ```powershell
  docker run -d --name portofoliodwi-mongo -p 27017:27017 -v portofoliodwi_mongo_data:/data/db mongo:7
  ```
  `MONGODB_URI=mongodb://127.0.0.1:27017/portofoliodwi` (bisa diinspeksi dengan MongoDB Compass).
- **Opsi B — MongoDB Atlas (rekomendasi produksi/Railway):**
  Cluster M0/M10 region Singapore (`ap-southeast-1`, rendah latensi ke Banjarmasin & klien SG).  
  `MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/portofoliodwi?retryWrites=true&w=majority`
- **Mongoose Connection Settings:** `maxPoolSize: 10`, `serverSelectionTimeoutMS: 5000`, `autoIndex: process.env.NODE_ENV !== 'production'` (di produksi, index dibuat lewat script migrasi/sync eksplisit saat deploy).

### 4.2 Backup & Restore
- **VPS / Lokal:** Cron harian `mongodump --uri="$MONGODB_URI" --archive=backup-$(date +%F).gz --gzip` (retensi 14 hari + sync ke object storage) + backup folder `server/uploads/`.
- **Restore:** `mongorestore --uri="$MONGODB_URI" --archive=backup-YYYY-MM-DD.gz --gzip --drop`.
- **Atlas:** Aktifkan automated daily snapshots pada dashboard Atlas.
