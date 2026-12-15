# QA & Release Readiness Report — `dwiscript.my.id`

**Tanggal Audit:** 15 Desember 2026  
**Target Deploy:** Production (Shared Hosting cPanel + Node.js + MongoDB)  
**Auditor:** Senior QA Engineer + Release Engineer  

---

## 1. Ringkasan Eksekutif

- **Keputusan:** **CONDITIONAL NO-GO** (Semua blocker teknis di kode sudah diperbaiki; deploy ke production dapat **GO** setelah owner mengisi env production yang valid, mengganti/memutuskan nasib data dummy, dan melakukan verifikasi manual GA4 Realtime + Groq live + device iOS Safari).
- **Alasan:**
  1. Seluruh gate kode (`typecheck`, `lint`, `build`, `npm audit --omit=dev`, Playwright multi-viewport & leak test, serta perbaikan blocker backend/a11y/SEO/ErrorBoundary) telah lulus.
  2. Build lokal saat ini masih membungkus `VITE_API_URL=http://localhost:5000` dari `client/.env` — build production wajib memakai `.env.production` / env production tanpa `localhost`.
  3. Verifikasi end-to-end dengan kredensial live (GA4 Realtime/DebugView, Groq API live key, MongoDB Atlas production, SMTP production, dan device iOS Safari fisik) belum dapat dijalankan di sandbox dan berstatus **TIDAK TERVERIFIKASI**.

---

## 2. Stack & Baseline (Hasil Fase 0)

| Komponen | Teknologi / Konfigurasi |
|---|---|
| **Monorepo** | npm workspaces (`client`, `server`), TypeScript ESM (`strict: true`) |
| **Frontend** | React 19, Vite 8, React Router 7, Tailwind CSS v4, TanStack Query v5, React Hook Form + Zod 4 |
| **Animasi & 3D** | GSAP 3.15 (`ScrollTrigger`, `Draggable`, `Observer`, `SplitText`, `useGSAP`), Lenis 1.3, Three.js 0.187 (`@react-three/fiber`, `@react-three/drei`), `@rive-app/react-webgl2`, `framer-motion` 15 |
| **i18n** | `i18next` + `react-i18next` (`en` default, `id`) |
| **Backend** | Express 5, Mongoose 9, Zod 4, `helmet`, `cors`, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`, `multer` + `sharp`, `nodemailer` + `ics`, `node-cron`, `pino`, `@google-analytics/data` |
| **Entry Point Build** | Client: `client/dist/index.html` (`vite build`); Server: `server/dist/server.js` (`tsc -p tsconfig.json`) |
| **Lokasi Uploads** | `UPLOAD_DIR=./uploads` (default relatif terhadap `process.cwd()`) |

### Hasil Baseline & Verifikasi Akhir
- `npm run typecheck` (client & server): **PASS**
- `npm run lint`: **PASS** (0 errors)
- `npm run build` (client & server): **PASS** (client built in 24.38s; server `tsc` exit 0)
- `npm audit --omit=dev`: **PASS** (0 vulnerabilities)
- `npx --workspace=client vitest run`: **PASS** (15 files, 45/45 tests)
- `npx --workspace=server vitest run`: **PASS** (10 files, 37/37 tests — catatan: 1 run paralel awal sempat timeout `MongoMemoryServer` 10s, lulus penuh saat dijalankan terpisah)
- `npx --workspace=client playwright test -g "home page renders without serious"`: **PASS** (0 serious/critical Axe violations, 0 overflow across 1440/1024/768/390)

---

## 3. Tabel Temuan

| ID | Fase | Severity | Deskripsi | Lokasi File | Status | Bukti |
|---|---|---|---|---|---|---|
| F1-01 | 1, 5 | **BLOCKER** | Server tidak fail-fast saat `NODE_ENV=production` jika `JWT_SECRET`, `IP_HASH_SALT`, `MONGODB_URI`, atau `CLIENT_ORIGIN` kosong/masih dev default; `COOKIE_SECURE` default `false`. | `server/src/config/env.ts` | **Fixed** | `NODE_ENV=production node server/dist/server.js` langsung exit 1 dengan daftar error jelas. |
| F1-02 | 1 | **HIGH** | Unvalidated `req.query` (`category`, `status`, `q`, `from`, `to`) pada list endpoints membuka vektor NoSQL operator injection (`?category[$ne]=x`) & runtime TypeError 500. | `server/src/services/project.service.ts`, `booking.service.ts`, `media.service.ts` | **Fixed** | Type guard `typeof ... === 'string'` & validasi Date ditambahkan; server build & tests lulus. |
| F1-03 | 1 | **HIGH** | Tidak ada handler `unhandledRejection` dan `uncaughtException` di entrypoint server. | `server/src/server.ts` | **Fixed** | Handler logging + graceful shutdown ditambahkan di `server/src/server.ts`. |
| F1-04 | 1, 5 | **MEDIUM** | `CLIENT_ORIGIN` hanya mendukung 1 string origin (tidak mendukung multiple origin seperti `dwiscript.my.id` + `www.dwiscript.my.id`). | `server/src/config/env.ts`, `app.ts`, `middleware/auth.ts` | **Fixed** | Diubah menjadi `allowedOrigins` (comma-separated allowlist). |
| F2-01 | 2 | **MEDIUM** | `autoIndex: false` di production membutuhkan `syncIndexes()` atau `npm run seed:prod` sebelum trafik pertama agar unique/TTL/text index terbentuk. | `server/src/config/db.ts` | **Open (Ops)** | Terverifikasi di kode (`autoIndex: env.NODE_ENV !== 'production'`). Jalankan `syncIndexes` / `seed:prod` saat deploy awal. |
| F2-02 | 2 | **LOW** | Auto-reset Chat Logs mengandalkan `node-cron` (`0 3 * * *`) + startup cleanup; di shared hosting cPanel yang sleep saat idle, cron 03:00 mungkin tertunda hingga request berikutnya membangunkan proses. | `server/src/services/chatRetention.service.ts` | **Open (Info)** | Terverifikasi unit test `cleanupExpiredChatLogs` lulus. Pertimbangkan TTL index MongoDB bila retention hari fixed. |
| F3-01 | 3 | **HIGH** | `CreativeItem` pada `seed.ts` memakai `$set` alih-alih `$setOnInsert`, sehingga berpotensi menimpa editan Admin saat `seed` dijalankan ulang. | `server/src/scripts/seed.ts` | **Fixed** | Diubah ke `$setOnInsert`. |
| F3-02 | 3 | **MEDIUM** | Tidak ada script `seed:prod` di `server/package.json` untuk menjalankan seeder dari hasil build JS tanpa `tsx`. | `server/package.json` | **Fixed** | Ditambahkan `"seed:prod": "node dist/scripts/seed.js"`. |
| F4-01 | 4 | **LOW** | `admin.routes.ts` memverifikasi JWT (`requireAuth`) tetapi belum memverifikasi `req.user.role === 'owner'`. | `server/src/middleware/auth.ts`, `routes/admin.routes.ts` | **Fixed** | Middleware `requireOwner` ditambahkan untuk mengembalikan `403 FORBIDDEN` jika role bukan `owner`. |
| F5-01 | 5 | **BLOCKER** | Build lokal dari `client/.env` membungkus `http://localhost:5000` ke `client/dist/assets/index-*.js`. | `client/.env`, `client/dist/` | **Open (Build Env)** | Terdeteksi via `Select-String` pada `client/dist/assets/*.js`. Wajib build production dengan `VITE_API_URL` production (atau kosong untuk same-origin `/api`). |
| F5-02 | 5 | **HIGH** | Tidak ada `robots.txt`, `sitemap.xml`, dan `.htaccess` (SPA rewrite & cache header cPanel Apache) sehingga refresh sub-route (`/about`, `/works`, `/admin`) akan 404 di cPanel. | `client/public/` | **Fixed** | Dibuat `client/public/robots.txt`, `sitemap.xml`, dan `.htaccess`. |
| F5-03 | 5 | **MEDIUM** | `client/index.html` belum memiliki `viewport-fit=cover` serta fallback `<meta name="description">`, OG tags, dan canonical URL. | `client/index.html` | **Fixed** | Ditambahkan di `client/index.html`. |
| F6-01 | 6 | **MEDIUM** | `MacBookScene` dan `Asset3DViewer` belum menangani event `webglcontextlost` / `webglcontextrestored`. | `client/src/features/landing/components/MacBookScene.tsx`, `Asset3DViewer.tsx` | **Fixed** | Listener `webglcontextlost` (`e.preventDefault()`) & `webglcontextrestored` ditambahkan. |
| F6-02 | 6 | **MEDIUM** | Pergantian bahasa (EN ⇄ ID) tidak memicu `ScrollTrigger.refresh()`. | `client/src/app/PublicLayout.tsx` | **Fixed** | `useEffect` memanggil `requestScrollTriggerRefresh(120)` saat `i18n.language` berubah. |
| F6-03 | 7/6 | **HIGH** | Axe-core mendeteksi pelanggaran serius `aria-prohibited-attr` (`aria-label` pada elemen `<p class="hrh-bio">`). | `client/src/components/ui/helix-ribbon-hero.tsx` | **Fixed** | `aria-label` dihapus, diganti `<span className="sr-only">` + `aria-hidden` pada span typewriter. Verifikasi Playwright Axe: PASS. |
| F8-01 | 8 | **MEDIUM** | `apiRequest` tidak memiliki default timeout (`AbortController`), berisiko spinner menggantung jika jaringan/server hang. | `client/src/lib/api.ts` | **Fixed** | Ditambahkan default `timeoutMs = 15_000`. |
| F9-01 | 9 | **HIGH** | Analytics GA4 tidak memfilter `localhost`/dev mode, belum mendukung `VITE_GA_MEASUREMENT_ID`, dan belum mengekspor `trackEvent` untuk event kunci. | `client/src/lib/analytics.ts` | **Fixed (Partial)** | Ditambahkan `isLocalhostRuntime()` guard, fallback `VITE_GA_MEASUREMENT_ID`, dan helper `trackEvent()`. Pemasangan `trackEvent` di tiap tombol/aksi + verifikasi **GA4 Realtime/DebugView: TIDAK TERVERIFIKASI**. |
| F10-01 | 10 | **MEDIUM** | UI Chatbot belum mencantumkan pemberitahuan bahwa percakapan dicatat secara anonim. | `client/src/features/chat/ChatWidget.tsx`, `locales/*/common.json` | **Fixed** | Ditambahkan `chatbot.privacyNote` di footer widget (EN & ID). |
| F10-02 | 10 | **HIGH** | Pengujian live **Groq API** (`openai/gpt-oss-120b`, 10 pertanyaan EN + 10 ID, rate limit 429) dengan API key production belum dijalankan di sandbox. | `server/src/services/groqClient.ts` | **TIDAK TERVERIFIKASI** | Hanya terverifikasi via unit/integration test mock (`chatbotServices.test.ts`, `chat.test.ts`). |
| F11-01 | 11 | **HIGH** | Aplikasi client belum memiliki global React `ErrorBoundary` di root (crash render berisiko menyebabkan layar putih). | `client/src/app/AppErrorBoundary.tsx`, `client/src/App.tsx` | **Fixed** | Dibuat `AppErrorBoundary` Swiss Monochrome dan dipasang membungkus `<Providers>`. |
| F11-02 | 11 | **MEDIUM** | Chunk utama `index-*.js` berukuran `1,084 kB` (gzip `357 kB`) karena GSAP/React/Recharts/router; Three.js, Rive, dan Admin sudah di-lazy-load dengan baik. | `client/vite.config.ts` | **Open (Saran)** | Pertimbangkan `manualChunks` untuk memisahkan `gsap` & `vendor` bila ingin mengecilkan chunk awal. |

---

## 4. Daftar Fix yang Sudah Dikerjakan

1. `server/src/config/env.ts` — Fail-fast validation saat `NODE_ENV=production` (wajib non-default `JWT_SECRET` ≥32 char, `IP_HASH_SALT` ≥16 char, `MONGODB_URI`, `CLIENT_ORIGIN`), `COOKIE_SECURE` otomatis `true` di production, dan export `allowedOrigins` (comma-separated).
2. `server/src/server.ts` — Penambahan handler `unhandledRejection` dan `uncaughtException` dengan logging Pino & graceful shutdown.
3. `server/src/app.ts` & `server/src/middleware/auth.ts` & `server/src/routes/admin.routes.ts` — CORS & Origin check mendukung `allowedOrigins` array, serta penambahan middleware `requireOwner` (`403` jika role ≠ `owner`).
4. `server/src/services/project.service.ts`, `booking.service.ts`, `media.service.ts` — Sanitasi `typeof === 'string'` pada parameter `req.query` untuk mencegah NoSQL operator injection dan crash 500.
5. `server/src/scripts/seed.ts` & `server/package.json` — Mengubah `CreativeItem` ke `$setOnInsert` agar tidak menimpa editan Admin; menambah script `"seed:prod": "node dist/scripts/seed.js"`.
6. `client/public/robots.txt`, `client/public/sitemap.xml`, `client/public/.htaccess`, `client/index.html` — Menambahkan aturan rewrite SPA cPanel, cache headers, SEO crawl files, `viewport-fit=cover`, dan fallback meta/OG tags.
7. `client/src/components/ui/helix-ribbon-hero.tsx` — Memperbaiki pelanggaran Axe `aria-prohibited-attr` pada `<p className="hrh-bio">`.
8. `client/src/features/landing/components/MacBookScene.tsx`, `client/src/features/three-d/components/Asset3DViewer.tsx`, `client/src/app/PublicLayout.tsx` — Penanganan `webglcontextlost`/`contextrestored` dan `requestScrollTriggerRefresh` saat bahasa berubah.
9. `client/src/lib/api.ts`, `client/src/lib/analytics.ts`, `client/src/app/AppErrorBoundary.tsx`, `client/src/App.tsx`, `client/src/features/chat/ChatWidget.tsx`, `client/src/locales/*/common.json` — Default fetch timeout 15s, GA4 localhost guard + `trackEvent`, global `AppErrorBoundary`, dan privacy notice di footer ChatWidget.

---

## 5. Data Dummy yang Masih Ada (Wajib Direview Owner)

Seluruh data berikut berasal dari `server/src/scripts/seed.ts` & `seedMusic.ts` (belum dihapus):
1. **Profile & Experience & Education (`[VERIFY]`)**:
   - `Profile.bioParagraphs[1]`: berisi tag `[VERIFY] Update your full biography paragraphs...` -> **Wajib diganti via Admin**.
   - `Experience`: `periodLabel: '[VERIFY] Present'`, `periodLabel: '[VERIFY] Years'`, dan `description: '[VERIFY] ...'` -> **Wajib diganti via Admin**.
   - `Education`: `periodLabel: '[VERIFY] Years'` -> **Wajib diganti via Admin**.
2. **6 Dummy Projects (`/works` & Landing Latest Works)**:
   - `karta-ledger-engine`, `monolith-design-system`, `orbital-spatial-lab`, `intira-operations-suite`, `veloce-editorial-commerce`, `pulse-sse-telemetry` beserta 6 gambar WebP placeholder di `uploads/seed/*.webp` -> **Ganti/hapus dengan proyek asli sebelum go-live** (atau tandai sementara jika memang portofolio demo).
3. **3 Dummy 3D Creative Items (`CreativeItem`)**:
   - `orbit-field`, `glass-cube`, `light-study` (gambar SVG-to-WebP placeholder `uploads/seed/creative-*.webp`) -> **Ganti/publish sesuai aset 3D asli** (3 game `/game`: `Sniper Scope`, `Studio Run`, `The Brave Knight` sudah aset asli).
4. **6 Dummy 3D Assets (`Asset3D`)**:
   - `monolith-automaton`, `courier-drone-02`, `tactile-synth-console`, `brutalist-desk-lamp`, `swiss-grid-atrium`, `orbital-relay-dock` (`glbUrl: null`, menampilkan geometri prosedural placeholder dengan badge `PLACEHOLDER · UPLOAD .GLB DI ADMIN`) -> **Upload `.glb` asli atau unpublish di Admin**.
5. **4 Dummy Music Tracks (`seedMusic.ts`)**:
   - `Midnight Compile` (Neon Static), `Soft Reboot` (Paper Moons), `Merge Conflict Blues` (The Debounce), `Coffee & Console` (Lo-Fi Lanterns) -> **Ganti audio/thumbnail asli atau unpublish di Admin**.

---

## 6. Hasil Tes Viewport & Animasi

### 6.1 Leak Test Navigasi (Fase 6.1)
- Skenario: `/` → `/about` → `/works` → `/` diulang **10x** di Chromium headless.
- Hasil DOM Node Count tiap akhir siklus: `[425, 425, 425, 425, 425, 425, 425, 425, 425, 425]` (stabil 100%, 0 leak, 0 `pageerror`).

### 6.2 Viewport & Overflow Matrix (Fase 7)
- Diuji di **9 ukuran viewport** (`360×640`, `390×844`, `414×896`, `768×1024`, `1024×768`, `1280×720`, `1366×768`, `1440×900`, `1920×1080`) × **8 route** (`/`, `/about`, `/works`, `/contact`, `/3d`, `/game`, `/404`, `/admin/login`):
  - **Horizontal overflow (`scrollWidth > innerWidth`):** **0 kegagalan** di seluruh 72 kombinasi.
  - **Page JS errors:** **0**.
  - **Screenshot tersimpan di:** `docs/qa/screenshots/` (`landing-*.png`, `about-*.png`, `works-*.png`, `contact-*.png`, `3d-*.png`, `game-*.png`, `404-*.png`, `admin-login-*.png`).
- **TIDAK TERVERIFIKASI:** Pengujian fisik di **iOS Safari** (address bar collapse & virtual keyboard pada ChatWidget), **Firefox**, **Edge** terpisah, dan pengukuran **Lighthouse score / FPS throttle 4x** langsung di target hosting production.

---

## 7. Checklist Env Production (Nama Variabel Saja)

### Backend (`server/.env`)
- `NODE_ENV=production`
- `PORT` (sesuai port dari cPanel Node.js Selector)
- `CLIENT_ORIGIN` (mis. `https://dwiscript.my.id,https://www.dwiscript.my.id`)
- `MONGODB_URI` (URI MongoDB Atlas **production**, terpisah dari dev)
- `JWT_SECRET` (random ≥ 32 karakter)
- `JWT_EXPIRES_IN`
- `COOKIE_SECURE=true`
- `TRUST_PROXY=1`
- `STORAGE_DRIVER` & `UPLOAD_DIR` (arahkan ke folder persisten di luar folder release agar tidak terhapus saat redeploy)
- `GLB_MAX_MB`, `MP3_MAX_MB`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`
- `GROQ_API_KEY`, `GROQ_MODEL`, `GROQ_BASE_URL`, `CHAT_LOG_RETENTION_DAYS`
- `IP_HASH_SALT` (random ≥ 16 karakter)
- `GA_PROPERTY_ID`, `GA_CREDENTIALS` (JSON service account di server saja)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD` (hanya saat menjalankan `npm run seed:prod --workspace=server` pertama kali, lalu hapus dari env runtime jika tidak dipakai)

### Frontend (`client/.env.production` saat build)
- `VITE_API_URL` (kosongkan jika API & frontend satu domain via `/api`, atau `https://api.dwiscript.my.id` — **jangan** `http://localhost:5000`)
- `VITE_GA_ID` (atau `VITE_GA_MEASUREMENT_ID`)

---

## 8. Hal yang Harus Dites Manual oleh Owner

1. **Build Production Clean:** Hapus/override `VITE_API_URL=http://localhost:5000` saat `vite build`, lalu cek `dist/assets/*.js` tidak mengandung `localhost`.
2. **GA4 Realtime & Admin Dashboard:** Buka `https://dwiscript.my.id`, navigasi ke `/about`, `/works`, `/contact`, lalu cek **GA4 → Realtime / DebugView**; pastikan juga Service Account sudah punya akses **Viewer** di property GA4 dan dashboard `/admin` menampilkan metrik.
3. **Chatbot Groq Live:** Uji 10 pertanyaan EN & 10 pertanyaan ID di widget chat, cek streaming lancar, KB badge muncul, prompt injection ditolak, dan IP asli pengunjung tercatat di Admin Chat Logs (bukan `127.0.0.1` / IP proxy).
4. **Booking & Email SMTP:** Lakukan booking test di `/contact`, pastikan email + `.ics` masuk, lalu approve/decline dari `/admin/bookings`.
5. **Device Asli (iOS Safari & Android Chrome):** Cek kelancaran scroll MacBook → Hero → Latest Works → The Process, cek virtual keyboard di ChatWidget & Contact form, dan cek orientasi landscape mobile.
6. **SPA Routing & Upload Persistence:** Refresh langsung URL `/about`, `/works`, `/3d`, `/game`, `/admin` di domain production untuk memastikan `.htaccess` bekerja tanpa 404.

---

## 9. Rekomendasi Pasca-Deploy

1. **Backup Database Sebelum Deploy:** Jalankan `mongodump --uri="<MONGODB_URI>" --out=./backup-predeploy` atau buat snapshot manual di MongoDB Atlas sebelum menjalankan `seed:prod`.
2. **Monitoring & Log:** Pantau log Pino server di cPanel untuk error `500` / `unhandledRejection` / `GROQ_RATE_LIMIT` dan pantau `/api/health` via UptimeRobot / cron external.
3. **Rotasi Key Berkala:** Rotasi `JWT_SECRET`, `IP_HASH_SALT`, `GROQ_API_KEY`, `SMTP_PASS`, dan password Admin secara berkala, serta pastikan file upload (`UPLOAD_DIR`) ikut ter-backup.
