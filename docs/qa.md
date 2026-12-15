## ROLE

Kamu adalah **Senior QA Engineer + Release Engineer**. Tugasmu: audit menyeluruh project **dwiscript.my.id** (monorepo `client` + `server`, React/Vite + Node/TypeScript, MongoDB, GSAP/Three.js, chatbot Groq, GA4) sebelum deploy ke **production (shared hosting cPanel)**.

Output akhir: **QA report + fix untuk semua blocker + keputusan GO / NO-GO**.

## ATURAN KERJA

1. **Jangan ubah desain, copywriting, atau logic bisnis** kecuali itu bug. Perubahan di luar bug → catat sebagai saran, jangan langsung dikerjakan.
2. Kerjakan **berurutan per fase**. Setiap fase: temuan → fix → bukti verifikasi (output command / screenshot).
3. Setiap temuan wajib punya **severity**: `BLOCKER` (wajib fix sebelum deploy), `HIGH`, `MEDIUM`, `LOW`.
4. Jangan pernah menulis secret (API key, password, URI database) ke file yang ikut commit. Jangan print secret di log/laporan.
5. Jangan `git commit` / `git push` / drop database / hapus data tanpa konfirmasi saya.
6. Kalau ada hal yang tidak bisa dites (butuh akun/credential/device asli), tulis jelas **"TIDAK TERVERIFIKASI"** + cara tes manualnya. Jangan mengarang hasil.
7. Semua laporan simpan di `docs/QA_REPORT.md` (buat folder kalau belum ada).
---

## FASE 0 — RECON (jangan skip)

- Baca struktur repo, `package.json` (root, client, server), `vite.config`, `tsconfig`, `.env*`, `.gitignore`.
- Catat: framework server (Express/dll), cara start prod, entry point build, lokasi uploads, library animasi, state store yang dipakai, library i18n.
- Jalankan baseline dan catat hasilnya:

```bash
npm ci
npm run typecheck --workspace=client
npm run lint
npx --workspace=client vitest run
npm run build            # client + server
npm audit --omit=dev
```

- Tulis ringkasan stack + hasil baseline di awal `QA_REPORT.md`.

---

## FASE 1 — BACKEND

- [ ] Server start bersih dengan `NODE_ENV=production`, listen ke `process.env.PORT` (wajib, hosting yang menentukan port).
- [ ] Build server (TS → JS) berhasil, start dari hasil build (bukan `tsx`/`ts-node`).
- [ ] Graceful error: unhandled rejection / uncaught exception tidak membuat proses mati diam-diam; ada logging yang jelas.
- [ ] Error handler global: response error **tidak membocorkan stack trace** di production.
- [ ] Security middleware: `helmet`, CORS **allowlist** (bukan `*`), body size limit, `trust proxy` diset benar (penting untuk IP user di Chat Logs di belakang proxy hosting).
- [ ] Rate limit aktif untuk: login, chatbot, form contact/booking.
- [ ] Validasi input di semua endpoint (body, query, params) — cek NoSQL injection (`$ne`, `$gt`, dll).
- [ ] Upload file (thumbnail, mp3, GLB): validasi tipe (MIME + ekstensi), batas ukuran, nama file di-sanitize, folder upload persisten & tidak ikut terhapus saat redeploy.
- [ ] Health check endpoint (`/api/health`) ada dan tidak membocorkan info sensitif.
- [ ] Tidak ada `console.log` berisi data sensitif; log level production wajar.
- [ ] Tidak ada dependency dev yang dibutuhkan saat runtime production.

## FASE 2 — DATABASE (MongoDB)

- [ ] Koneksi memakai `MONGODB_URI` dari env; DB production **terpisah** dari dev/local.
- [ ] Koneksi punya timeout, retry, dan error message jelas kalau gagal (cek skenario URI salah & IP belum di-whitelist Atlas).
- [ ] Semua schema/model: field required, tipe, default, validasi, timestamps.
- [ ] **Index**: unique (email/username/slug), index untuk query yang sering (works, chat logs by IP/tanggal).
- [ ] Chat Logs: mekanisme **auto-reset tanpa backup** benar-benar jalan (TTL index atau cron) — verifikasi dengan data uji.
- [ ] Tidak ada query tanpa limit/pagination pada koleksi yang bisa membesar (chat logs, works).
- [ ] Rencana backup sebelum deploy (mongodump / snapshot Atlas) — tulis di report.

## FASE 3 — SEEDERS

- [ ] `npm run seed` **idempotent**: jalankan 2–3 kali berturut-turut, tidak ada duplikasi, tidak ada error (bukti: output `seeded: 0` di run berikutnya).
- [ ] Seeder bisa jalan dari **build production** (tanpa `tsx`), sebutkan command-nya.
- [ ] Seeder admin: **tidak memakai password default lemah / hardcoded**. Credential admin dari env, di-hash (bcrypt/argon2).
- [ ] Knowledge Base chatbot: dual language (EN + ID) lengkap, tidak ada typo, tidak ada kata yang seharusnya difilter, tidak ada data pribadi yang tidak boleh publik.
- [ ] Data dummy (musik dummy, game dummy, placeholder GLB/image, works dummy): **daftar semuanya** dan tandai mana yang aman tampil di production vs harus diganti data asli. Jangan hapus otomatis, laporkan ke saya.
- [ ] Seeder tidak menimpa data asli yang sudah diedit lewat Admin.

## FASE 4 — AUTH

- [ ] Login admin berfungsi; password salah → pesan generik (tidak membocorkan user ada/tidak).
- [ ] Token/session: expire wajar; kalau cookie → `httpOnly`, `secure` (production), `sameSite` sesuai arsitektur deploy (lihat catatan frontend & API beda subdomain).
- [ ] **Semua** route admin API diproteksi middleware (tes tanpa token → 401, token palsu/expired → 401, role salah → 403).
- [ ] Route admin di frontend diproteksi (redirect ke login), tidak ada flash konten admin sebelum redirect.
- [ ] Logout benar-benar invalidate sesi di sisi client (dan server kalau ada blacklist/refresh token).
- [ ] Brute-force login dibatasi (rate limit / lockout).
- [ ] `JWT_SECRET` / `SESSION_SECRET` panjang, random, dari env, berbeda antara dev dan production.
- [ ] Tidak ada endpoint debug / seed / test yang terbuka publik di production.

## FASE 5 — CONFIG & ENV

- [ ] Ada `.env.example` (client + server) lengkap **tanpa nilai rahasia**; semua variabel terdokumentasi.
- [ ] `.env` & file credential **tidak ada di git** (cek `.gitignore` dan `git log` untuk secret yang pernah ke-commit; kalau ada → BLOCKER + rekomendasi rotate key).
- [ ] Server **fail-fast** dengan pesan jelas kalau env wajib kosong.
- [ ] Variabel client (`VITE_*`) hanya berisi data publik. Cari di folder `dist/` : tidak boleh ada `GROQ_API_KEY`, `gsk_`, `mongodb+srv://`, `JWT_SECRET`, service account.
- [ ] URL API di client memakai env (`VITE_API_URL`), tidak ada `localhost` / `127.0.0.1` / `http://` hardcoded di source maupun `dist/`.
- [ ] CORS origin production = domain asli (`https://dwiscript.my.id`, + `www` / subdomain bila dipakai).
- [ ] Meta/SEO dasar: `<title>`, description, OG image, favicon, `robots.txt`, `sitemap.xml`, canonical.
- [ ] Source map production: tidak diekspos publik (atau sengaja dimatikan).
- [ ] SPA routing: refresh di `/about`, `/works`, `/creative/3d`, `/admin` tidak 404 (siapkan aturan rewrite).

---

## FASE 6 — ANIMASI (PRIORITAS TINGGI)

Inventarisasi dulu semua animasi: GSAP, ScrollTrigger, Three.js, motion/react (admin), CSS animation, dan library scroll (kalau ada). Lalu cek satu per satu.

### 6.1 Lifecycle & memory leak
- [ ] Semua GSAP dibungkus `gsap.context()` / `useGSAP` dan di-`revert()` saat unmount. Tidak ada `ScrollTrigger` yatim.
- [ ] Aman di **React StrictMode** (efek jalan 2x tidak menggandakan trigger/timeline/listener).
- [ ] **Tes navigasi bolak-balik**: Landing → About → Works → Landing (minimal 10x). `ScrollTrigger.getAll().length` harus stabil, tidak bertambah terus.
- [ ] Three.js: `renderer.dispose()`, dispose geometry/material/texture, cancel `requestAnimationFrame`, remove event listener, handle `webglcontextlost` / `contextrestored`.
- [ ] Animasi pause saat tab tidak aktif atau canvas di luar viewport (hemat CPU/GPU/baterai).

### 6.2 Alur scroll landing (cek tiap titik sambungan)
Urutan: **MacBook mockup (zoom ke layar) → Hero 2 (fade + naik) → Latest Works (pinned, coverflow 3D, indikator 01–05, VIEW ALL) → About → Creative → Footer.**
- [ ] Transisi antar section mulus: tidak ada loncatan, celah kosong, flicker, atau section menumpuk.
- [ ] **Scroll ke atas (reverse)** sama mulusnya dengan scroll ke bawah.
- [ ] **Scroll cepat / flick / klik scrollbar / tombol End & Home** tidak merusak state (opacity, visibility, pointer-events).
- [ ] **Reload di tengah halaman** (scrollY sudah jauh): state section benar, tidak ada layar kosong/hero tertinggal.
- [ ] Tombol Back/Forward browser mengembalikan posisi scroll & state animasi dengan benar.
- [ ] Pin spacing benar (tidak ada ruang kosong berlebihan setelah section pinned).
- [ ] Navbar: tersembunyi di hero MacBook, muncul sebagai pill, menyusut jadi lingkaran saat scroll, kembali penuh di About. Tes scroll naik/turun berulang — tidak glitch.
- [ ] Coverflow Latest Works: indikator sinkron, swipe/drag/arrow bekerja, tidak ada konflik dengan scroll halaman di mobile.
- [ ] Text reveal / masking tidak menampilkan flash teks mentah sebelum animasi mulai (FOUC).

### 6.3 Refresh & layout shift
- [ ] `ScrollTrigger.refresh()` dipanggil setelah font, gambar, dan model selesai dimuat.
- [ ] **Ganti bahasa (EN ⇄ ID) tidak merusak animasi** — panjang teks berubah, trigger harus di-refresh, tidak ada split-text yang rusak.
- [ ] Resize window & rotasi layar tidak menyebabkan posisi trigger meleset.
- [ ] Mobile Safari/Chrome: address bar naik-turun tidak membuat animasi lompat (cek `ignoreMobileResize`/`normalizeScroll`, unit `svh/dvh`, bukan `100vh` mentah).
- [ ] CLS rendah: gambar/canvas punya dimensi/aspect-ratio tetap.

### 6.4 Performa animasi
- [ ] Hanya animasi `transform` & `opacity` (hindari animasi `top/left/width/height/box-shadow` berat). `will-change` dipakai seperlunya.
- [ ] Target: **60 fps desktop**, **minimal 30 fps stabil di mobile mid-range**. Cek lewat Chrome Performance panel (CPU throttle 4x) — catat long task > 50ms.
- [ ] Three.js: DPR di-cap (mis. `Math.min(devicePixelRatio, 2)` desktop, ≤ 1.5 mobile), tidak render loop kalau tidak terlihat, ukuran GLB/texture wajar (kompres / Draco / lazy load).
- [ ] Tidak ada animasi yang memblok main thread saat first load; ada loader/preloader yang rapi kalau asset 3D besar.

### 6.5 Fallback & aksesibilitas
- [ ] `prefers-reduced-motion`: animasi besar dimatikan/disederhanakan, konten tetap tampil utuh.
- [ ] Jika WebGL tidak tersedia / perangkat lemah (`canUse3D` = false): fallback statis (gambar) tampil dan layout tidak rusak.
- [ ] Konten tetap terbaca & bisa diklik kalau JS animasi gagal/terlambat (tidak ada elemen `opacity:0` permanen).
- [ ] Focus state & navigasi keyboard tetap jalan di elemen beranimasi.

### 6.6 Animasi bagian lain
- [ ] Section Creative (carousel WebGL long-exposure), halaman `/creative/3d` & `/creative/game`, Works infinite slider + minimap, popup musik ala Spotify, background section (GhostFibers/grid/dll), animasi Admin (motion/react): tidak patah, tidak bocor, ada exit animation yang benar.

---

## FASE 7 — VIEWPORT (DESKTOP & MOBILE)

Gunakan Playwright (atau Chrome DevTools) → screenshot **setiap halaman** di tiap ukuran, simpan di `docs/qa/screenshots/`.

| Kategori | Ukuran |
|---|---|
| Mobile kecil | 360 × 640 |
| Mobile | 390 × 844 · 414 × 896 |
| Tablet | 768 × 1024 · 1024 × 768 |
| Laptop | 1280 × 720 · 1366 × 768 |
| Desktop | 1440 × 900 · 1920 × 1080 |

Halaman: Landing (semua section), About, Works, Contact/Booking, Creative, `/creative/3d`, `/creative/game`, 404, Login Admin, semua tab Admin.

Cek per ukuran:
- [ ] Tidak ada **horizontal scroll** (`document.documentElement.scrollWidth <= innerWidth`).
- [ ] Tidak ada teks terpotong/overlap, tombol tumpang tindih, atau elemen keluar layar.
- [ ] Tap target ≥ 44×44 px di mobile; font body ≥ 16px (cegah auto-zoom iOS pada input).
- [ ] Safe area (notch) & `viewport-fit=cover` benar; tidak ada elemen tertutup address bar / home indicator.
- [ ] Chat widget: tidak menutupi tombol penting, keyboard virtual tidak merusak layout, bisa ditutup.
- [ ] Orientasi landscape mobile tidak rusak.
- [ ] Gambar responsif (`srcset`/ukuran sesuai), tidak memuat gambar 4K di mobile.
- [ ] Admin panel usable di tablet; di mobile minimal tidak rusak.
- [ ] Browser: Chrome, Firefox, Safari (iOS), Edge — catat yang tidak bisa dites.

---

## FASE 8 — API & STORE

### API
- [ ] Buat tabel semua endpoint (method, path, auth?, status code sukses/gagal) di report.
- [ ] Tiap endpoint dites: sukses, input invalid (400/422), tanpa auth (401), tidak ditemukan (404), server error (500 tanpa bocor detail).
- [ ] Format response konsisten (struktur sukses & error sama di semua endpoint).
- [ ] Client punya satu layer API terpusat; timeout, error handling, dan base URL dari env.
- [ ] Tidak ada request berulang yang tidak perlu (cek tab Network saat load & navigasi), tidak ada race condition saat request lama menimpa yang baru.
- [ ] Tidak ada panggilan ke `localhost`, domain dev, atau HTTP non-HTTPS (mixed content).
- [ ] Contract client–server cocok (tipe/field) untuk: Works, Music, GLB/3D, Game, Chatbot, Chat Logs, Knowledge Base, Contact/Booking, Auth, Settings, Analytics.

### Store (state management)
- [ ] State awal, loading, error, dan empty state ditangani di setiap halaman (tidak ada layar putih / spinner abadi).
- [ ] Persist (localStorage) hanya untuk data aman (bahasa, preferensi). **Token/secret tidak disimpan sembarangan**; data persist punya versi/migrasi supaya tidak crash setelah update.
- [ ] Bahasa terpilih tersimpan, default **English**, tidak ada hydration flicker (EN sempat tampil lalu ID).
- [ ] Logout membersihkan store admin; tidak ada data admin tersisa.
- [ ] Cache/stale data: setelah CRUD di Admin, halaman publik menampilkan data terbaru.
- [ ] Tidak ada re-render berlebihan pada komponen animasi akibat update store.

---

## FASE 9 — ANALYTICS (GA4)

- [ ] Measurement ID dari env (`VITE_GA_MEASUREMENT_ID`), bukan hardcode tersebar.
- [ ] Tag benar-benar terkirim: verifikasi lewat **GA4 → Realtime / DebugView** (saat ini property masih "belum ada data" → pastikan ini selesai sebelum go-live).
- [ ] SPA: `page_view` terkirim **di setiap pergantian route** (bukan hanya first load), tidak dobel.
- [ ] Event penting dilacak (klik contact/booking, buka project, VIEW ALL, ganti bahasa, buka chatbot, play musik) — beri nama event konsisten.
- [ ] Analytics tidak jalan di dev/localhost (atau pakai property terpisah) supaya data production bersih.
- [ ] Halaman Admin tidak dihitung sebagai trafik publik (exclude `/admin`).
- [ ] Consent/cookie notice dipertimbangkan jika target pengunjung Eropa/Singapura; catat keputusan di report.
- [ ] Script GA tidak memblok render (async) dan tidak merusak skor performa.
- [ ] **Dashboard admin (GA Data API)**: kredensial **service account** hanya di server (env), property ID dari env, service account sudah ditambahkan sebagai Viewer di property GA4, ada cache/rate-limit, error state yang jelas saat data belum ada.

## FASE 10 — CHATBOT GROQ

- [ ] `GROQ_API_KEY` **hanya di server**; frontend memanggil endpoint backend, tidak pernah langsung ke Groq. (Cek `dist/` tidak ada `gsk_`.)
- [ ] Endpoint: `https://api.groq.com/openai/v1/chat/completions`, model `openai/gpt-oss-120b` — dari env/config, bukan tersebar di banyak file.
- [ ] Config **konsisten** di backend, frontend (`chatApi.ts`, `ChatWidget`), dan halaman Admin (Knowledge Base & Chat Logs).
- [ ] Timeout, retry terbatas, dan **pesan fallback ramah** saat Groq error / rate limit (429) / key salah / offline.
- [ ] Rate limit per IP + batas panjang input + batas panjang riwayat konteks (cegah penyalahgunaan & biaya).
- [ ] Prompt injection dasar: user tidak bisa membocorkan system prompt / knowledge mentah / API key.
- [ ] Bahasa jawaban mengikuti bahasa pertanyaan user (EN/ID). Tes 10 pertanyaan tiap bahasa.
- [ ] Kata/istilah yang difilter di knowledge tidak muncul di jawaban.
- [ ] Knowledge Base: CRUD admin berfungsi dan perubahan langsung dipakai chatbot; **knowledge badge** tampil benar.
- [ ] Chat Logs: tercatat per IP + lokasi, IP asli terbaca (bukan IP proxy hosting), auto-reset jalan sesuai jadwal.
- [ ] Privasi: sebutkan di UI/Privacy bahwa percakapan dicatat; tidak menyimpan data sensitif berlebih.
- [ ] Streaming/loading state di UI rapi; error tidak membuat widget crash.

---

## FASE 11 — BUILD & PERFORMA AKHIR

- [ ] `npm run build` bersih (0 error, tidak ada warning kritis). Catat ukuran bundle; lazy-load Three.js, halaman 3D/Game, dan Admin.
- [ ] Lighthouse (mobile & desktop) untuk Landing, About, Works: catat Performance, Accessibility, Best Practices, SEO. Target ≥ 90 Best Practices/SEO/Accessibility; Performance mobile sewajarnya untuk situs WebGL (jelaskan kalau < 80 dan apa penyebabnya).
- [ ] Core Web Vitals: LCP, CLS, INP — catat.
- [ ] Font: preload, `font-display: swap`, subset.
- [ ] Gambar/video/GLB/mp3: terkompres, format modern (WebP/AVIF), cache header di hosting disiapkan.
- [ ] Console browser production: **0 error**, tidak ada warning React (key, act, dll).
- [ ] 404 page ada dan rapi; error boundary React menangkap crash tanpa layar putih.
- [ ] Hapus `console.log`, kode mati, TODO penting, file test/dummy yang ikut ter-deploy.

---

## FORMAT OUTPUT (`docs/qa/QA_REPORT.md`)

1. **Ringkasan eksekutif** — status GO / NO-GO + alasan 3 baris.
2. **Stack & baseline** (hasil Fase 0).
3. **Tabel temuan**: `ID | Fase | Severity | Deskripsi | Lokasi file | Status (Fixed / Open / Tidak terverifikasi) | Bukti`.
4. **Daftar fix yang sudah dikerjakan** (file + ringkasan perubahan).
5. **Data dummy yang masih ada** + rekomendasi.
6. **Hasil tes viewport** (link ke screenshot) dan **hasil tes animasi** (leak test, fps, fallback).
7. **Checklist env production** (nama variabel saja, tanpa nilai).
8. **Hal yang harus saya tes manual** di device asli / akun asli.
9. **Rekomendasi pasca-deploy** (monitoring, backup, rotasi key).

## GATE AKHIR (semua harus terpenuhi untuk GO)

- 0 temuan `BLOCKER` yang Open
- Typecheck, lint, test, build: semua lulus
- Tidak ada secret di repo maupun `dist/`
- Seeder idempotent & aman dijalankan di production
- Semua route admin terproteksi
- Animasi: lolos leak test, fallback reduced-motion & non-WebGL berfungsi
- Tidak ada horizontal scroll & layout rusak di semua ukuran viewport
- Chatbot Groq & GA4 terbukti jalan (bukti Realtime/DebugView + tes chat)

Mulai dari **Fase 0**. Setelah selesai tiap fase, tulis ringkasan singkat dan lanjut ke fase berikutnya tanpa menunggu, **kecuali** ada hal yang butuh keputusan saya.
