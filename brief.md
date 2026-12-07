# portofoliodwi — Project Brief

**Owner:** M. Dwi Cahya Winantio · **Versi:** 1.0 · **Tanggal:** 7 Desember 2026
**Target kualitas:** sekelas Awwwards (Honorable Mention minimal, bidik Site of the Day + Developer Award)

---

## 1. Ringkasan

Portfolio personal full-stack developer: minimalis, clean, animatif, responsif. Dominan putih, hitam, abu-abu. Pembeda utama: **AI chatbot** yang menjawab soal Dwi dan karyanya, plus **booking meeting** dan **admin dashboard (full CRUD)** supaya semua konten bisa diubah tanpa deploy ulang.

| Item | Keputusan |
|---|---|
| Frontend | React (Vite) + React Router, GSAP (+ScrollTrigger), Lenis, Three.js (via @react-three/fiber), vanilla JS untuk modul game/canvas |
| Backend | Node.js + Express, Zod validation, JWT (httpOnly cookie) |
| Database | MongoDB (Mongoose) |
| UI primitives | 21st.dev via MCP (di-restyle ke design tokens sendiri) |
| Deploy | VPS atau Railway (client static + API) |

## 2. Tujuan & ukuran sukses

1. Kesan pertama "wow" dalam 5 detik: hero 3D MacBook + zoom ke layar.
2. Rekruter/klien paham siapa Dwi, apa keahliannya, dan cara menghubungi/booking dalam < 1 menit.
3. Konten 100% dikelola dari admin.
4. Skor teknis: Lighthouse Performance ≥ 90 (mobile), Accessibility ≥ 95, SEO ≥ 95; LCP < 2.5s, CLS < 0.1, INP < 200ms.

**Cara Awwwards menilai** (jadi kompas prioritas): Design 40%, Usability 30%, Creativity 20%, Content 10%. Developer Award menilai terpisah (aksesibilitas, responsive, performa, semantics/SEO, animasi/transisi). Artinya: **fundamental desain + usability = 70%** — efek WebGL tanpa kontrol justru menurunkan skor. Hindari lorem ipsum/stok foto, abaikan reduced-motion, dan first load yang berat.

## 3. Referensi Awwwards

Dari kategori **Portfolio Honors** & Site of the Day (2026) yang muncul di awwwards.com — **buka langsung dan pelajari**, aku hanya bisa melihat daftar judulnya, bukan visualnya:

| Situs | Yang dipelajari |
|---|---|
| Jesper Landberg | Struktur portfolio + Portfolio Honors, hierarki tipografi |
| Pacôme Pertant Portfolio | Portfolio Honors, ritme layout & transisi |
| Ravi Klaassens | SOTD + dipakai di filter transitions/parallax |
| Huy Phan Vol.2 | Portfolio personal developer-leaning |
| Mina Massoud, Juan Mora, Artem Shcherban | Pola halaman project & navigasi |
| Studio X / MoMoney (Jordan Gilroy) | Minimalisme + micro-interaction |
| Trionn, Studio375, Detroit Paris | Parallax, scroll storytelling, page transitions |
| Lusion / Oryzo AI | Standar WebGL halus (referensi kualitas 3D, bukan untuk ditiru mentah) |

**Checklist saat menganalisis tiap situs (isi sendiri):** grid & spacing, skala tipografi, easing/durasi animasi, kapan motion dipakai vs diam, cara loading/preloader, perilaku mobile, cursor, page transition.

## 4. Prinsip desain

1. **Satu ide visual, diulang dengan disiplin** (monokrom, grid ketat, tipografi besar).
2. **Motion punya makna**: setiap animasi menjelaskan hierarki/arah, bukan dekorasi.
3. **Whitespace adalah fitur.**
4. **Progressive enhancement**: tanpa JS/WebGL pun konten terbaca; `prefers-reduced-motion` dihormati.
5. **Konten nyata**, bukan placeholder.

## 5. Design system

**Warna (token):**

| Token | Hex | Pakai untuk |
|---|---|---|
| `--bg` | `#FAFAFA` | background utama |
| `--surface` | `#FFFFFF` | kartu, panel |
| `--line` | `#E6E6E6` | border/divider |
| `--gray-300` | `#CFCFCF` | border aktif, disabled |
| `--gray-500` | `#8A8A8A` | teks sekunder |
| `--gray-700` | `#4A4A4A` | teks body |
| `--ink` | `#0A0A0A` | teks utama, section gelap |
| `--ink-soft` | `#141414` | surface pada section gelap |

Tanpa warna aksen; fokus & state dibedakan lewat kontras, outline, dan inversi hitam/putih. Section gelap dipakai selektif (mis. projects, footer) untuk ritme.

**Tipografi:** Display `Inter Tight` (600–700, tracking −0.03em, uppercase untuk nama) · Body `Inter` · Label/angka `JetBrains Mono` (mis. `01 / 06`). Skala fluid pakai `clamp()`.

**Grid & spacing:** 12 kolom desktop / 4 kolom mobile, gutter 24/16px, skala spasi 4-pt.

**Motion tokens:** ease utama `expo.out` / `cubic-bezier(0.16, 1, 0.3, 1)`; durasi 0.4 / 0.8 / 1.2s; stagger 0.06s. Smooth scroll Lenis disinkronkan ke ScrollTrigger. Hanya animasikan `transform` & `opacity`.

## 6. Sitemap & spesifikasi halaman

```
/                  Landing
/about             About
/works             Works
/works/:slug       Detail project
/contact           Contact + Booking
/creative/game     Mini game (vanilla JS canvas)
/creative/3d       3D playground (Three.js)
/admin             Dashboard (login required)
```

### 6.1 Landing `/`

1. **Preloader** singkat (counter 0–100, skip di kunjungan ulang).
2. **Hero (pinned, scroll-scrubbed):**
   - Scene 3D MacBook di background putih bersih, ada gerak idle halus + respons kursor (tilt ringan).
   - Layar menampilkan **gambar** (portrait/wallpaper + cuplikan project).
   - Headline: **M. DWI CAHYA WINANTIO** · Subheadline: **Full Stack Developer**.
   - Kalimat pendukung (pilih/ubah): *"Membangun web yang cepat, rapi, dan terasa hidup — dari Banjarmasin untuk klien di mana saja."* / *"Laravel sampai Three.js: interface bersih, performa kencang, detail yang diperhatikan."*
   - Saat scroll: teks memudar, kamera **zoom masuk ke layar** sampai layar memenuhi viewport, lalu crossfade menjadi section berikutnya.
3. **Parallax statement** (setelah hero): kalimat besar muncul per-baris + 3–4 layer gambar dengan kecepatan scroll berbeda.
4. **Projects — horizontal parallax:** section pinned, track kartu bergerak horizontal; gambar di dalam kartu bergeser berlawanan (parallax internal); counter `01 / 06` + progress bar; CTA "Lihat semua works".
5. **Tech stack marquee** + teaser AI chatbot ("Tanya apa saja tentang Dwi").
6. **CTA contact** + footer.

### 6.2 About `/about`

- **Self card**: foto dengan hover tilt/reveal, nama, role, lokasi, status (open for work).
- **Biografi**: reveal per-baris saat scroll.
- **Pengalaman kerja**: timeline vertikal, item terbuka/tertutup (data dari admin).
- **Pendidikan**: kartu sederhana.
- **Tech stack**: grid berkelompok (Frontend / Backend / Database / Tools) dengan hover state.
- *Seed awal (verifikasi & lengkapi tahun/deskripsi):* IT Staff di PT Solusi Intira Sejahtera / KSPPS Intira · Freelance Full Stack Developer · S1 Teknik Informatika UNISKA · HIMATI Politeknik Hasnur · stack: Laravel, Livewire, Next.js, React, Tailwind, GSAP, Three.js, Alpine.js, Prisma/MySQL, MongoDB.

### 6.3 Works `/works`

Grid kartu gambar project, filter kategori (All / Web App / Landing / 3D / dll.), hover: gambar scale-in + judul bergeser + cursor "View". Klik → transisi halaman ke detail (hero gambar, role, stack, tahun, link live/repo, galeri, project berikutnya).

### 6.4 Contact `/contact`

- Info + form kontak (nama, email, subjek, pesan) dengan validasi & state sukses/gagal.
- **Booking meet**: pilih tanggal → slot (30 menit) → form singkat → konfirmasi. Tampilkan zona waktu **WITA (Asia/Makassar)** dan otomatis konversi ke zona pengunjung (relevan untuk klien Singapura). Email konfirmasi + file `.ics`. Admin bisa approve/decline & isi link meeting.

### 6.5 Creative `/creative`

Nav punya **dropdown "Creative"** → `/creative/game` dan `/creative/3d`.
- **Game**: mini game ringan (vanilla JS canvas, 60fps, kontrol keyboard + touch, skor lokal).
- **3D**: playground Three.js (objek interaktif, orbit terbatas, toggle kualitas).
- Keduanya lazy-loaded, ada tombol keluar & fallback bila WebGL tidak tersedia.

### 6.6 Global

Navbar minimal (logo, links, dropdown Creative, tombol Contact) · page transition (wipe hitam/putih) · custom cursor (hanya desktop/pointer fine) · 404 · **widget AI chatbot** di semua halaman publik.

## 7. AI Chatbot (pembeda utama)

- **Fungsi:** menjawab tentang profil, pengalaman, stack, project, ketersediaan; mengarahkan ke booking.
- **Arsitektur:** frontend → `POST /api/chat` (SSE streaming) → server memanggil LLM (provider & model via env, API key hanya di server) → konteks diambil dari MongoDB (profile, projects, experiences, skills, `knowledge` buatan admin) lewat text-search/retrieval ringan.
- **Guardrail:** hanya topik portfolio Dwi; jangan mengarang fakta/klien/harga; kalau tidak tahu → arahkan ke contact/booking; tolak prompt injection; rate limit per IP; panjang input dibatasi.
- **UX:** tombol mengambang, panel slide-up, suggested prompts, indikator mengetik, bisa dikontrol keyboard, bahasa mengikuti pengguna (ID/EN).
- **Admin:** kelola knowledge, lihat log percakapan (anonim), tombol hapus.

## 8. Admin dashboard `/admin`

Login (email + password, bcrypt, JWT httpOnly, rate-limited). Modul **full CRUD**: Projects (+ upload gambar, urutan, publish/draft) · Experience · Education · Skills · Profile/Bio · Creative items · Messages (inbox) · Bookings (approve/decline) · Availability (aturan jam kerja & blokir tanggal) · Chatbot knowledge & logs · Media library. Tabel dengan search, sort, pagination, konfirmasi hapus, toast, dan UI mengikuti design system (versi sederhana, tanpa animasi berat).

## 9. Data model (MongoDB)

`User` · `Profile` · `Project` (title, slug, summary, content, cover, gallery[], tags[], stack[], year, role, links, order, status) · `Experience` · `Education` · `Skill` (name, group, level, icon) · `Message` · `Booking` (start, end, tz, name, email, topic, status, meetingUrl; **unique index pada start**) · `Availability` · `KnowledgeDoc` · `ChatLog` · `Media` · `CreativeItem`.

## 10. API (ringkas)

Publik: `GET /api/projects`, `/api/projects/:slug`, `/api/profile`, `/api/experiences`, `/api/education`, `/api/skills`, `/api/creative`, `GET /api/availability?date=`, `POST /api/bookings`, `POST /api/contact`, `POST /api/chat`.
Admin (auth): `POST /api/auth/login|logout`, `GET /api/auth/me`, serta CRUD `/api/admin/{projects,experiences,education,skills,profile,creative,messages,bookings,availability,knowledge,chatlogs,media}`.

## 11. Non-functional

- **Performa:** 3D & game di-lazy-load; GLB terkompresi (Draco/meshopt) < 2 MB; DPR dibatasi 2; render dijeda saat tidak terlihat; gambar WebP/AVIF + `srcset`; font di-preload & subset; code-splitting per route.
- **Fallback:** poster statis untuk mobile low-power, WebGL gagal, atau `prefers-reduced-motion`.
- **Aksesibilitas:** landmark semantik, fokus terlihat, navigasi keyboard penuh, kontras ≥ AA, alt text, aria untuk dropdown/chat/modal.
- **SEO:** meta + Open Graph per halaman, JSON-LD `Person`, sitemap, prerender untuk route publik (karena React CSR).
- **Keamanan:** helmet, CORS ketat, rate limit, sanitasi input, validasi Zod, password bcrypt, secret hanya di `.env`, validasi upload (tipe & ukuran).
- **Kode bersih:** struktur modular, ESLint + Prettier, komponen kecil, tanpa duplikasi, commit konvensional, README lengkap.

## 12. Roadmap

| Fase | Isi | Selesai bila |
|---|---|---|
| 0 | Setup monorepo, lint, env, design tokens, layout, Lenis+GSAP | `npm run dev` jalan, tokens terpakai |
| 1 | Backend: auth, model, CRUD API, seed | semua endpoint teruji |
| 2 | Admin dashboard | seluruh modul CRUD berfungsi |
| 3 | Landing: hero 3D + parallax + horizontal projects | animasi mulus 60fps, fallback jalan |
| 4 | About, Works, detail project | konten tampil dari API |
| 5 | Contact + booking + email | booking end-to-end, anti double-booking |
| 6 | Creative game & 3D | lazy-load, fallback ada |
| 7 | AI chatbot | streaming, guardrail, log di admin |
| 8 | Polish: transisi, cursor, a11y, SEO, perf | semua quality gate lulus |
| 9 | Deploy + monitoring + README | live, Lighthouse sesuai target |

## 13. Definition of Done

Semua halaman responsif (360px → 1920px+) · tidak ada console error · Lighthouse sesuai target · navigasi keyboard & reduced-motion lolos · semua CRUD diuji · booking tanpa bentrok · chatbot tidak berhalusinasi di 20 pertanyaan uji · tanpa secret di repo · README + `.env.example` lengkap.

## 14. Asumsi & pertanyaan terbuka

1. "+ image" di hero kuanggap **gambar yang tampil di layar MacBook** (portrait/wallpaper). Jika maksudmu foto terpisah di luar laptop, tinggal tambahkan di layer parallax.
2. Model 3D MacBook: pakai file `.glb` berlisensi jelas (beli/CC) atau hasil modelmu sendiri — **cek lisensi**.
3. Rute creative kutulis `/creative/game` dan `/creative/3d`; kalau mau persis `/game` dan `/3d`, cukup ubah router.
4. Penyedia LLM untuk chatbot, layanan email (SMTP/Resend), dan penyimpanan gambar (disk VPS vs Cloudinary) belum ditentukan.
5. Bahasa konten: ID, EN, atau dua-duanya?
6. **Keamanan:** API key 21st yang kamu tempel di chat sebaiknya dianggap bocor — revoke & buat baru, simpan di `.env` saja (jangan di-commit).
