# Product Requirements Document (PRD) — portofoliodwi

**Owner:** M. Dwi Cahya Winantio  
**Versi:** 1.0  
**Tanggal:** 7 Desember 2026  
**Status:** Draft Stage 1 (Menunggu Approval)

---

## 1. Visi Produk

**portofoliodwi** adalah portfolio personal full-stack developer untuk **M. Dwi Cahya Winantio** (Banjarmasin, Indonesia) dengan estetika **Swiss Monochrome Editorial** — minimalis, bersih, animatif, dan responsif. Pembeda utamanya adalah **AI Chatbot** berbasis konteks nyata dari database (menjawab pertanyaan tentang profil, karya, dan ketersediaan Dwi tanpa halusinasi), **sistem booking meeting timezone-aware (WITA)** anti double-booking, serta **Admin Dashboard full CRUD** agar seluruh konten dapat diperbarui tanpa deploy ulang.

---

## 2. Tujuan & Ukuran Sukses

### 2.1 Target Bisnis & Pengalaman
1. **First impression "wow" dalam 5 detik:** Hero 3D MacBook interaktif + transisi scroll-scrubbed zoom masuk ke layar.
2. **Time-to-clarity < 1 menit:** Rekruter/klien langsung paham siapa Dwi, keahlian inti, karya terbaik, dan cara menghubungi/booking meeting.
3. **100% CMS-driven:** Seluruh konten publik (profil, projects, experience, education, skills, creative items, availability, chatbot knowledge) dikelola lewat `/admin`.

### 2.2 Target Kualitas Awwwards & Teknis
Kompas penilaian Awwwards: **Design 40% · Usability 30% · Creativity 20% · Content 10%** (fundamental design + usability = 70%), ditambah kriteria **Developer Award** (a11y, responsive, perf, semantics/SEO, transitions).

| Metrik | Target Minimum |
|---|---|
| Lighthouse Performance (Mobile) | ≥ 90 |
| Lighthouse Accessibility | ≥ 95 |
| Lighthouse SEO | ≥ 95 |
| LCP (Largest Contentful Paint) | < 2.5s |
| CLS (Cumulative Layout Shift) | < 0.1 |
| INP (Interaction to Next Paint) | < 200ms |
| Browser & Viewport | 360px / 390px / 768px / 1440px / 1920px+ tanpa horizontal overflow |
| Console & Runtime | 0 console error, 0 unhandled rejection |
| A11y Audit (`@axe-core/playwright`) | 0 serious / critical violations |
| Chatbot Grounding | 0 halusinasi pada 20 pertanyaan uji (fakta, harga, klien, prompt injection) |

---

## 3. Personas

1. **Tech Recruiter / Hiring Manager**
   - *Tujuan:* Memverifikasi pengalaman kerja, tech stack, kualitas kode/UI, dan ketersediaan kerja dalam < 60 detik.
   - *Kebutuhan:* Navigasi cepat ke `/about` dan `/works`, case study proyek yang jelas, atau bertanya langsung ke AI chatbot.
2. **Prospective Client (Lokal ID / Internasional mis. Singapura)**
   - *Tujuan:* Menilai kualitas craft visual & engineering, lalu menjadwalkan diskusi proyek.
   - *Kebutuhan:* Booking slot 30 menit dengan konversi zona waktu otomatis (WITA ↔ zona pengunjung), konfirmasi email + file `.ics`.
3. **Admin / Owner (M. Dwi Cahya Winantio)**
   - *Tujuan:* Memperbarui konten portfolio, mengelola pesan & jadwal meeting, serta memelihara knowledge base & memantau log AI chatbot tanpa menyentuh kode.
   - *Kebutuhan:* Dashboard `/admin` cepat, aman, form jelas, upload media otomatis teroptimasi WebP.

---

## 4. Scope & Out-of-Scope

### In-Scope (v1.0)
- **Public routes:** `/`, `/about`, `/works`, `/works/:slug`, `/contact`, `/creative/game`, `/creative/3d`, `*` (404).
- **Global UX:** Sticky navbar dengan dropdown `Creative`, page transition wipe monokrom, Lenis smooth scroll tersinkronisasi dengan GSAP ScrollTrigger, custom cursor (desktop pointer fine), floating AI chatbot widget di semua halaman publik, dukungan `prefers-reduced-motion`.
- **Interactive features:** 3D MacBook hero + scroll zoom, horizontal parallax projects track, filter & infinite slider di `/works`, contact form, booking meeting (WITA, anti double-booking, email + `.ics`), 3 interactive games di `/game` (`Sniper Scope` 2D canvas + `Studio Run` & `The Brave Knight` berbasis Rive WebGL2 dengan download progress & fullscreen), 3D Three.js playground (`/3d`), AI chatbot SSE streaming.
- **Admin Dashboard (`/admin`):** Auth JWT httpOnly cookie + full CRUD untuk 12 modul (`Overview`, `Projects`, `Experience`, `Education`, `Skills`, `Profile/Settings`, `Creative`, `Messages`, `Bookings`, `Availability`, `Chatbot Knowledge & Logs`, `Media Library`).
- **SEO & Perf:** Meta/OG per halaman, JSON-LD `Person`, `sitemap.xml`, prerender route publik di Phase 8, lazy-load 3D & game.

### Out-of-Scope (v1.0)
- Multi-user / role-based access control (hanya 1 akun Owner/Admin).
- Payment gateway / invoicing untuk booking.
- Blog / artikel panjang dengan komentar publik.
- Real-time Google Calendar 2-way sync (cukup `.ics` + manual approval & meeting link dari admin pada v1.0).
- Light/Dark theme switcher manual (polaritas light/dark ditentukan per section editorial sesuai design system).

---

## 5. User Stories & Acceptance Criteria

### 5.1 Landing (`/`)
- **US-01 Preloader:** Sebagai pengunjung pertama kali, saya melihat preloader counter `00`–`100` singkat yang halus, dan di-skip pada kunjungan ulang dalam sesi yang sama (`sessionStorage`).
  - *AC:* Durasi < 1.2s; tidak memblokir LCP secara berlebihan; langsung skip jika `prefers-reduced-motion` aktif atau sudah pernah tampil di sesi tersebut.
- **US-02 Hero 3D MacBook + Scroll Zoom:** Sebagai pengunjung, saya melihat headline `M. DWI CAHYA` (di belakang layar) & `WINANTIO` (di depan base) mengapit 3D MacBook Pro di canvas `#FAFAFA`. Saat kursor bergerak, MacBook tilt halus; saat scroll, teks memudar dan kamera zoom masuk ke layar MacBook hingga memenuhi viewport, lalu transisi mulus ke section berikutnya.
  - *AC:* 60fps di desktop; DPR dibatasi ≤ 2; render dijeda saat di luar viewport; fallback gambar statis aktif pada mobile low-power / WebGL gagal / `prefers-reduced-motion`.
- **US-03 Editorial Parallax Statement:** Setelah hero, saya melihat pernyataan editorial besar (96px desktop) dengan efek reveal per-baris + 3–4 frame gambar proyek dengan kecepatan parallax berbeda.
  - *AC:* Hanya animasikan `transform` & `opacity`; rapi di mobile (stack vertikal tanpa overlap teks).
- **US-04 Horizontal Projects Track:** Pada section gelap (`#0A0A0A`), section ter-pin dan track kartu proyek bergerak horizontal saat scroll, disertai internal parallax pada gambar kartu, counter `01 / N`, dan progress bar tipis di bawah.
  - *AC:* Data proyek diambil dari `GET /api/projects?featured=true`; klik kartu menavigasi ke `/works/:slug`; tersedia tombol/tautan ke `/works`; di mobile/reduced-motion menjadi horizontal swipe/scroll natural tanpa scroll-jacking.
- **US-05 Tech Stack Marquee, AI Teaser, CTA & Footer:** Saya melihat marquee tech stack stroke-text, section `Ask my AI.` dengan kartu chat interaktif + 3 suggested-prompt pills, CTA `Book a call`, dan dark footer 4 kolom + jam WITA live + wordmark `DWI`.
  - *AC:* Marquee berhenti jika `prefers-reduced-motion`; submit di kartu AI teaser langsung terhubung ke `POST /api/chat` (atau membuka widget chat dengan prompt terpilih).

### 5.2 About (`/about`)
- **US-06 Profil & Biografi:** Saya melihat Self Card (foto rasio 4:5 grayscale, lokasi WITA, nama, role, status ketersediaan, tautan sosial) dan biografi yang muncul per-baris saat scroll.
  - *AC:* Semua teks, status, dan foto berasal dari `GET /api/profile`.
- **US-07 Experience Timeline, Education & Tech Stack:** Saya dapat membuka/menutup detail tiap pengalaman kerja (accordion aksesibel `aria-expanded`), membaca kartu pendidikan/organisasi, dan melihat tech stack terkelompok (Frontend / Backend / Database / Tools).
  - *AC:* Data dari `GET /api/experiences`, `GET /api/education`, `GET /api/skills`; mendukung navigasi keyboard penuh.

### 5.3 Works (`/works`) & Project Detail (`/works/:slug`)
- **US-08 Infinite Vertical Slider + Minimap:** Di `/works`, saya melihat slider vertikal fullscreen infinite dengan gutter putih 20px, parallax gambar, dan minimap fixed kanan-bawah (jendela thumbnail + jendela info: nomor, judul, kategori, tahun, deskripsi singkat).
  - *AC:* Data dari `GET /api/works`; mendukung wheel, pointer drag (mouse/touch + momentum), keyboard (`↑`/`↓`/`PageUp`/`PageDown`), auto-snap idle, `prefers-reduced-motion`, dan `aria-live` `"Project X of N"`.
- **US-09 Detail Proyek Overlay (`/works/:slug`):** Saat mengklik panel aktif (atau mengakses `/works/:slug`), overlay slide-up terbuka menampilkan kategori, tahun, judul, deskripsi, stack chips, gambar, dan tautan Live/Repo (disembunyikan jika kosong).
  - *AC:* Data dari `GET /api/works/:slug` atau state slider; `Escape` / tombol Close menutup overlay dan mengembalikan fokus ke panel pemicu.

### 5.4 Contact & Booking (`/contact`)
- **US-10 Kirim Pesan:** Saya dapat memilih tab `Send message`, mengisi nama, email, subjek, dan pesan, lalu mengirimnya ke admin.
  - *AC:* Validasi client (React Hook Form + Zod) dan server (Zod); rate-limited; menampilkan state sukses/error jelas; tersimpan di koleksi `messages`.
- **US-11 Booking Meeting:** Saya dapat memilih tab `Book a meeting`, memilih tanggal tersedia di kalender, memilih slot 30 menit, melihat konversi zona waktu (WITA `Asia/Makassar` ↔ zona pengunjung otomatis terdeteksi + bisa diubah), lalu konfirmasi booking.
  - *AC:* Slot terambil real-time dari `GET /api/availability?date=YYYY-MM-DD`; double-booking ditolak dengan `409 Conflict` berkat unique index di MongoDB; email konfirmasi + lampiran `.ics` terkirim; tampilkan kartu konfirmasi sukses/error.

### 5.5 Creative (`/creative/game` & `/creative/3d`)
- **US-12 Dropdown Creative:** Klik `Creative ▾` di navbar membuka menu dengan 2 item: `Game (/creative/game)` dan `3D (/creative/3d)`.
  - *AC:* Mendukung keyboard (`Escape`, `ArrowDown/Up`, `Tab`), click-outside, dan `aria-expanded`.
- **US-13 Interactive Games (`/game`):** Memilih dan memainkan 3 game interaktif (`Sniper Scope` canvas 2D full-color + Web Audio, `Studio Run` Rive WebGL2 `/rive-game/studio-run.riv`, dan `The Brave Knight` Rive WebGL2 `/rive-game/the-brave-knight.riv`) lengkap dengan thumbnail 16:9, filter genre (`?tab=`), deep-link (`?play=`), indikator loading saat mengunduh aset `.riv`, caching multi-layer (`Memory` + `CacheStorage`), dan tombol `Fullscreen`.
  - *AC:* Lazy-loaded; animasi berhenti saat unmount atau tab tidak aktif.
- **US-14 3D Playground (`/creative/3d`):** Berinteraksi dengan objek 3D monokrom Three.js (drag to rotate / orbit terbatas), HUD sudut (FPS, toggle kualitas `LOW`/`HIGH`), tombol keluar `← Creative`.
  - *AC:* Lazy-loaded; WebGL resources di-dispose saat unmount; fallback statis + pesan informatif bila WebGL tidak tersedia.

### 5.6 AI Chatbot Widget (Global)
- **US-15 Tanya AI tentang Dwi:** Di setiap halaman publik, tersedia tombol bulat mengambang di pojok kanan bawah untuk membuka panel chat slide-up. Pengguna bisa klik suggested prompts atau mengetik pertanyaan dalam Bahasa Indonesia maupun Inggris.
  - *AC:* Streaming respons via SSE (`POST /api/chat`); konteks diambil dari MongoDB (`profile`, `projects`, `experiences`, `skills`, `knowledge_docs`); guardrail menolak topik di luar portfolio, menolak prompt injection, tidak mengarang harga/klien/fakta, dan mengarahkan ke `/contact` saat tidak tahu; rate limit per IP; keyboard accessible (`Escape` menutup panel, focus trap).

### 5.7 Admin Dashboard (`/admin`)
- **US-16 Autentikasi Admin:** Login di `/admin/login` dengan email & password. Sesi menggunakan JWT di `httpOnly` cookie.
  - *AC:* Password di-hash `bcryptjs`; rate-limited; redirect ke `/admin/login` jika belum login; tombol logout membersihkan cookie.
- **US-17 Full CRUD CMS:** Di `/admin`, owner dapat mengelola seluruh modul (`Overview`, `Projects`, `Experience`, `Education`, `Skills`, `Creative`, `Messages`, `Bookings`, `Availability`, `Chatbot Knowledge & Logs`, `Media`, `Settings/Profile`) dengan pola UI seragam: tabel dengan search, filter, sort, pagination, slide-over drawer editor, konfirmasi hapus, dan toast notifikasi.
  - *AC:* Upload gambar otomatis dikonversi ke WebP; approval/decline booking mengirim email update + meeting URL ke klien; log chat bersifat anonim dan bisa dihapus.

---

## 6. Non-Functional Requirements

- **Performa:** Code-splitting per route; lazy-load R3F/Three.js dan modul game; aset `.glb` terkompresi Draco/meshopt < 2 MB; gambar WebP/AVIF dengan `srcset` & `loading="lazy"` (kecuali LCP hero); font Google/self-hosted di-preload dengan `display=swap`.
- **Progressive Enhancement & Fallback:** Tanpa WebGL atau saat `prefers-reduced-motion: reduce`, hero dan `/creative/3d` menampilkan poster statis berkualitas tinggi; semua konten tetap terbaca.
- **Aksesibilitas:** Semantic landmarks (`header`, `nav`, `main`, `section`, `aside`, `footer`), skip-to-content link, fokus keyboard terlihat jelas (`focus-visible:outline-2`), kontras teks minimal WCAG AA (`#0A0A0A` & `#4A4A4A` pada `#FAFAFA`), `aria-expanded`/`aria-selected`/`aria-live` pada komponen interaktif.
- **SEO:** `<title>`, `<meta description>`, Open Graph & Twitter Card per route, JSON-LD `Person` di landing, `robots.txt` & `sitemap.xml`, static prerender route publik di Phase 8.
- **Keamanan:** `helmet`, CORS ketat sesuai `CLIENT_ORIGIN`, rate limiting (global, auth, contact/booking, chat), validasi input Zod di semua endpoint, sanitasi upload (MIME + magic bytes + limit ukuran), tidak ada secret di repo atau log.
- **Teknologi & Standar Kode:** Plain JavaScript (ES Modules) di `client/` dan `server/` (tanpa TypeScript), npm workspaces, Tailwind CSS v4 dikonfigurasi dari design tokens, ESLint + Prettier, conventional commits.

---

## 7. Design Audit (Ringkasan `designstitch/`)

Audit dilakukan terhadap `designstitch/dwi_cahya_editorial_design_system.md` dan seluruh 13 file `designstitch/*/code.html`.

### 7.1 Keputusan Styling
Seluruh 13 file `code.html` menggunakan **Tailwind CSS** yang dikonfigurasi langsung dari token di `dwi_cahya_editorial_design_system.md`. Sesuai aturan `master-prompt.md` §1, frontend akan menggunakan **Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`)** yang dikonfigurasi dari CSS custom properties design tokens.

### 7.2 Token yang Diekstrak
- **Warna:** 100% monokrom di seluruh 13 screen (0 warna aksen, 0 gradient, 0 glassmorphism/backdrop-blur, 0 drop-shadow berat):
  - Light: `--bg: #FAFAFA`, `--surface: #FFFFFF`, `--line: #E6E6E6`, `--text-body: #4A4A4A`, `--text-secondary: #8A8A8A`, `--ink: #0A0A0A`.
  - Dark: `--dark-bg: #0A0A0A`, `--dark-surface: #141414`, `--dark-outline: #262626`, `--dark-ink: #FAFAFA`.
- **Tipografi:** `Inter Tight` (600, 700 — display/headline, tracking `-0.03em` / `-0.02em`), `Inter` (400, 500 — body/label), `JetBrains Mono` (500 — metadata 12px uppercase, `tabular-nums`, tracking `0.06em`).
- **Spacing & Radius:** 12-col grid, `page-margin` 120px desktop / 24px mobile, `section` 160px / 80px mobile, gutter 8/16/24/48/80px; radius `0px`, `2px`, `4px` untuk kartu/frame, `9999px` khusus pill button & chip.
- **Komponen Berulang:** Sticky Header (`h-20`), Primary/Secondary/Icon Pill Buttons (inversi hitam↔putih), Editorial Index Header (`01 / LABEL · (2026)`), Interactive Image-First Card (`rounded`, `1px` border), Mono Chips, Accordion Timeline, Data Table + Slide-Over Drawer.

### 7.3 Ringkasan Per Folder
| Folder Stitch | Layout & Pola Utama | Catatan Audit |
|---|---|---|
| `hero_macbook_3d_depth` | Sticky nav, split display `M. DWI CAHYA` (z-10) + MacBook (z-20) + `WINANTIO` (z-30), bottom bar + `SCROLL ↓` | Menggunakan base64 PNG besar (~995KB) untuk mockup MacBook → diganti R3F 3D `.glb` + poster WebP. |
| `hero_zoomed_desktop` | Frame bezel gelap + macOS menubar + window `portofoliodwi.app` berisi `Selected work →` & 3 thumbnail | Menjadi target visual akhir saat kamera 3D zoom masuk ke layar. |
| `editorial_statement_horizontal_track` | Section light (statement 96px + `text-stroke-dark` + 4 floating grayscale parallax frames) + Section dark (horizontal track kartu 480×640 + cursor `DRAG / SCROLL` + progress bar) | Menggunakan 5 hotlink `lh3.googleusercontent.com/aida/...` → wajib diganti aset lokal/CMS. |
| `landing_bottom_marquee_ai_footer` | Stroke-text marquee + 2-col `Ask my AI.` (120px + chat card + 3 pills) + CTA `Let's build something sharp.` + dark 4-col footer + wordmark `DWI` + floating chat button | Referensi utama bottom landing & footer. |
| `portfolio_m._dwi_cahya_winantio` | Composite landing (versi tanpa 3D MacBook) | Dipakai untuk melihat ritme keseluruhan; berisi teks placeholder yang salah kota (`JAKARTA, ID`) & klaim fiktif (`Eight years`). |
| `about_m._dwi_cahya_winantio` | 2-col Self Card (4:5 grayscale) + Biography, accordion Career Timeline, 2-card Education, 4-group Tech Stack chips | Terdapat 1 pengalaman fiktif (`Studio Karya Borneo`) & stack placeholder (`Go`, `PostgreSQL`) → diganti seed nyata dari `brief.md`. |
| `works_m._dwi_cahya_winantio` | Header `Works (12)`, category text-tabs, Grid/List toggle, asymmetric 2-col masonry (kolom kanan `lg:mt-16`), hover state `VIEW` circle, CTA strip | Jumlah `(12)` dan 6 nama proyek fiktif → diganti data DB. |
| `contact_m._dwi_cahya_winantio` | 2-col: kiri `Let's talk.`, WITA chip, email, social chips, contoh success card; kanan card dengan tab `Send message` & `Book a meeting` (kalender, slot 30 menit, timezone dropdown, form) | Tab `Send message` belum punya field `Subject`. |
| `creative_navbar_dropdown_open` | Navbar dengan dropdown `Creative ▾` terbuka menampilkan `Game (/creative/game)` & `3D (/creative/3d)` | Referensi kanonis untuk struktur dropdown Creative. |
| `creative_3d_sculpt_study` | Full-viewport light canvas + HUD sudut (`← Creative`, `FPS 60`, toggle `LOW`/`HIGH`, `DRAG TO ROTATE`) | Menggunakan base64 PNG ~1.3MB → diganti scene Three.js real-time. |
| `creative_game_vector_dodge` | Frame game `16:10` dengan score bar (`SCORE`/`HIGH`/`READY`), canvas 1-bit grid, overlay `PRESS SPACE TO START`, control hints | Sudah ada prototipe logika canvas dasar → refactor menjadi modul vanilla JS bersih dengan collision, game-over, dan kontrol touch mobile. |
| `admin_login` | Centered 400px card (`DC` / `ADMIN`), `Welcome back`, email, password + toggle `SHOW`/`HIDE`, `Sign in`, footer `Restricted area` | Hapus hardcoded default value email/password pada implementasi produksi. |
| `admin_projects_editor` | Sidebar 240px (12 menu + user chip), 4 stat cards, toolbar search/filter/`+ New project`, data table + pagination, slide-over right drawer editor | Pola standar yang direplikasi untuk seluruh modul admin lainnya. |

---

## 8. Design Reconciliation (Konflik `brief.md` vs `designstitch/`)

Setiap perbedaan antara `brief.md` dan `designstitch/` dicatat di sini untuk disetujui sebelum implementasi:

| # | Area | `brief.md` | `designstitch/` | Rekomendasi |
|---|---|---|---|---|
| 1 | **Token warna abu-abu & dark outline** | Mendefinisikan `--gray-300: #CFCFCF`, tidak mencantumkan `#262626`. | Mendefinisikan `dark.outline: #262626`, tidak mencantumkan `#CFCFCF`. | **Pakai keduanya:** `--gray-300: #CFCFCF` untuk border aktif/disabled pada light mode, `--dark-outline: #262626` untuk border pada dark sections. |
| 2 | **Skala tipografi** | Fluid `clamp()`. | Fixed breakpoint mobile (`32px`) vs desktop (`144px`/`120px`/`96px`/`64px`). | **Gunakan `clamp()`** dengan batas min = nilai mobile Stitch dan batas max = nilai desktop Stitch agar tablet (768px) proporsional. |
| 3 | **Motion tokens** | GSAP `expo.out` (`cubic-bezier(0.16, 1, 0.3, 1)`), durasi `0.4 / 0.8 / 1.2s`, stagger `0.06s`. | UI state `150ms` & surface `280ms` dengan `cubic-bezier(0.2, 0, 0, 1)`. | **Kombinasikan sesuai peran:** token Stitch untuk hover/tab/dropdown UI, token `brief.md` untuk GSAP scroll/reveal/transition. |
| 4 | **Isi dropdown `Creative`** | 2 item: `/creative/game` dan `/creative/3d`. | `creative_navbar_dropdown_open` berisi 2 item (`Game`, `3D`), sedangkan header di file lain berisi 3 item placeholder. | **Ikuti `brief.md` & `creative_navbar_dropdown_open`** (2 item: `Game` & `3D`). |
| 5 | **Tombol CTA di Navbar** | "logo, links, dropdown Creative, tombol Contact". | Links `Works`, `About`, `Creative ▾`, `Contact` + tombol pill `Book a call`. | **Ikuti Stitch** (tampilkan link `Contact` + tombol pill `Book a call` yang mengarah ke `/contact?tab=booking`). |
| 6 | **Footer halaman dalam** | Satu footer konsisten. | Landing memakai Dark 4-col Footer + wordmark `DWI`; About/Works/Contact memakai 1-baris Light Footer. | **Gunakan Dark 4-col Footer secara global** di `/`, `/about`, `/works`, `/works/:slug`, `/contact` agar ritme brand konsisten (kecuali fullscreen `/creative/*`). *(Bisa diubah jika ingin minimal light footer di halaman dalam.)* |
| 7 | **Field `Subject` di Contact Form** | Ada field `Subjek` (nama, email, subjek, pesan). | Tab `Send message` hanya punya Name, Email, Project Brief. | **Tambahkan field `Subject`** di tab `Send message` agar sesuai `brief.md` dan schema `Message`. |
| 8 | **Bahasa UI & Konten** | Contoh copy Bahasa Indonesia; pertanyaan terbuka: ID, EN, atau keduanya? | Seluruh desain Stitch berbahasa Inggris. | **Tanya Owner (Open Question #1):** default EN (selaras Awwwards + Stitch), ID, atau bilingual? |

---

## 9. Responsive Strategy (Mobile 390px & Tablet 768px)

Karena Stitch hanya menghasilkan frame desktop, berikut derivasi layout untuk mobile dan tablet:

- **Mobile (`360px–767px`, 4 kolom, margin `24px`, gutter `16px`):**
  - **Navbar:** Logo `DC (2026)` di kiri, tombol `Book a call` (compact) + tombol `Menu` di kanan yang membuka full-screen monochrome navigation drawer (termasuk sub-links `Creative → Game / 3D`).
  - **Hero:** Headline `M. DWI CAHYA WINANTIO` fluid (`clamp(2.25rem, 9vw, 9rem)`), 3D MacBook diganti poster statis WebP jika device low-power atau reduced-motion; scroll zoom disederhanakan menjadi vertical reveal halus.
  - **Horizontal Projects Track:** Berubah menjadi horizontal swipe carousel (`overflow-x: auto; scroll-snap-type: x mandatory`) dengan kartu lebar `85vw` dan indikator progress, tanpa scroll-jacking.
  - **About / Works / Contact:** Grid 12-kolom collapse menjadi 1 kolom; asymmetric masonry offset (`mt-16`) dimatikan di `< lg`; kalender & slot booking tetap 7 kolom (compact) dan 3 kolom slot.
  - **Admin Dashboard:** Sidebar 240px menjadi slide-over drawer dengan top bar hamburger; tabel dibungkus `overflow-x-auto` dan slide-over editor full-width (`w-full`).
  - **Creative Game:** Tambah kontrol sentuh (`◀` / `▶` + `START/PAUSE`) di bawah canvas pada viewport touch.
- **Tablet (`768px–1023px`, 8 kolom, margin `48px`, gutter `24px`):**
  - Navbar menampilkan seluruh link secara horizontal; tipografi display menggunakan skala tengah `clamp()`; grid Works & Education 2 kolom; Contact & About 1 kolom lega atau 2 kolom proporsional.

---

## 10. Missing Screens (Belum Ada di Stitch)

Daftar screen/state yang belum ada frame Stitch-nya dan akan dibangun mengikuti design system yang sama (dapat dibuatkan frame Stitch jika Owner menginginkan):
1. **Project Detail (`/works/:slug`)** — Hero cover, metadata grid (role, year, stack, live/repo), editorial case study body, image gallery, Next Project strip.
2. **404 Not Found (`*`)** — Minimal monochrome editorial `404 / PAGE NOT FOUND` + CTA kembali ke `/` dan `/works`.
3. **Floating AI Chatbot Panel (Open State)** — Panel slide-up di pojok kanan bawah (desktop `400×560px`, mobile full-height sheet), header `DWI.AI`, streaming indicator, suggested prompts, input + send, tombol close.
4. **Booking Error / Conflict State** — Kartu notifikasi saat slot baru saja diambil orang lain (`409`) + tombol muat ulang slot.
5. **Preloader Overlay** — Layar `#FAFAFA` dengan counter mono `00`–`100` dan garis progress `1px`.
6. **Admin Modules Lainnya** — `Overview`, `Experience`, `Education`, `Skills`, `Creative`, `Messages` (inbox + detail), `Bookings` (approve/decline + meeting URL), `Availability` (weekly schedule + blocked dates), `Chatbot` (knowledge CRUD + logs viewer), `Media Library` (grid upload/hapus), `Settings/Profile` — semuanya memakai shell & komponen dari `admin_projects_editor`.
7. **Empty, Loading (Skeleton), & Error States** — Monochrome wireframe skeleton & retry button untuk semua halaman yang memuat data API.

---

## 11. Asset Checklist

Semua hotlink `lh3.googleusercontent.com/aida/...` dan base64 PNG di Stitch **dilarang** digunakan di aplikasi. Daftar aset nyata yang dibutuhkan:

| # | Aset | Lokasi Target | Status | Fallback Sementara (Dev) |
|---|---|---|---|---|
| 1 | Model 3D MacBook Pro (`.glb`, Draco/meshopt < 2 MB, cek lisensi) | `client/public/models/macbook.glb` | **Dibutuhkan dari Owner** | Procedural R3F laptop geometry / wireframe placeholder |
| 2 | Poster statis Hero MacBook (WebP, untuk mobile/fallback) | `client/public/images/hero-macbook-poster.webp` | **Dibutuhkan / render dari 3D** | Monochrome SVG placeholder |
| 3 | Foto Portrait Dwi (4:5, untuk About Self Card & layar MacBook) | `client/public/images/dwi-portrait.webp` | **Dibutuhkan dari Owner** | Monochrome silhouette/initials placeholder |
| 4 | Screenshot / Cover Proyek Nyata (min. 4–6 proyek) | Di-upload via Admin Media → `server/uploads/` | **Dibutuhkan dari Owner** | Seed SVG/WebP wireframe lokal |
| 5 | Favicon + OG Image (`1200×630`) | `client/public/og-image.webp`, `favicon.svg` | Dibuat di Phase 8 | SVG monogram `DC` |

---

## 12. Risiko & Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Model 3D `.glb` terlalu berat (> 2 MB) menurunkan Lighthouse Mobile | Performance < 90, LCP > 2.5s | Kompresi Draco/meshopt, lazy-load chunk Three.js, tampilkan poster statis di mobile low-power, pause render loop saat offscreen. |
| Halusinasi / prompt injection pada AI Chatbot | Informasi palsu (harga/klien) merusak kredibilitas | System prompt ketat, retrieval hanya dari MongoDB, instruksi menolak instruksi override, rate limit per IP, uji 20 test cases di Phase 7. |
| Double-booking akibat request bersamaan | 2 klien mendapat slot sama | Unique compound/field index pada `Booking.start` (untuk status aktif) + validasi transaksional/catch error `E11000` → `409 Conflict`. |
| Konten placeholder terbawa ke produksi | Skor Awwwards Content jatuh | Semua data dinamis via MongoDB; seed script menandai data awal dengan jelas agar Owner mudah verifikasi di `/admin`. |
| Konflik Lenis vs GSAP ScrollTrigger | Scroll patah atau pin meleset | Satu modul inisialisasi tunggal di `client/src/lib/motion.js` yang menyinkronkan `lenis.on('scroll', ScrollTrigger.update)` dan cleanup penuh saat route change. |

---

## 13. Open Questions (Untuk Owner)

1. **Bahasa utama situs publik:** Pakai **English** (selaras dengan Stitch & standar Awwwards), **Bahasa Indonesia**, atau **Bilingual (ID/EN toggle)**?
2. **Footer halaman dalam (`/about`, `/works`, `/contact`):** Gunakan **Dark 4-column Footer** yang sama dengan Landing, atau **Minimal 1-line Light Footer** seperti di mockup halaman dalam Stitch?
3. **Provider LLM untuk AI Chatbot:** Ingin default ke **Google Gemini API**, **OpenAI**, atau **OpenRouter** (keduanya tetap di balik adapter env)?
4. **Layanan email produksi (Booking & Contact):** Pakai **SMTP** (mis. Gmail App Password / Zoho / VPS) atau **Resend**? *(Dev tetap pakai Mailpit/Ethereal.)*
5. **Penyimpanan media produksi:** Mulai dengan **Local Disk VPS** (`/uploads`) dulu, atau langsung siapkan adapter **Cloudinary**?
6. **Aset nyata (MacBook `.glb` & foto portrait):** Apakah sudah punya file `.glb` dan foto portrait yang siap ditaruh di `client/public/`, atau pakai placeholder prosedural dulu sampai Phase 3?
7. **Data profil & proyek nyata:** Apakah email kontak publik `hello@dwicahya.dev` (dari Stitch) atau domain `dwiscript.my.id` (mis. `hello@dwiscript.my.id`)?

---

## 14. Milestones (Pemetaan ke Phase Development)

| Phase | Lingkup | Kriteria Selesai |
|---|---|---|
| **Stage 2** | Monorepo scaffold, packages, lint/test setup, MCP 21st.dev | `npm run dev`, `lint`, `test` jalan; `/api/health` OK |
| **Phase 0** | Design tokens, Tailwind v4, fonts, layout shell, router, Lenis↔GSAP, page transition, reduced-motion | Shell publik responsif + transisi jalan |
| **Phase 1** | Backend penuh: Mongoose models, auth JWT cookie, CRUD + Zod, uploads WebP, seed, API tests | Semua endpoint di `docs/api.md` teruji lulus |
| **Phase 2** | Admin dashboard `/admin/login` + 12 modul full CRUD | Semua konten bisa dikelola dari UI admin |
| **Phase 3** | Landing `/`: preloader, 3D MacBook + scroll zoom, parallax statement, horizontal projects, marquee, AI teaser, CTA, footer | 60fps desktop, fallback mobile & reduced-motion jalan |
| **Phase 4** | `/about`, `/works`, `/works/:slug` terhubung API | Konten 100% dinamis, filter & detail lancar |
| **Phase 5** | `/contact` + booking engine (WITA, anti double-booking, email + `.ics`, admin approve/decline) | Booking E2E teruji tanpa bentrok |
| **Phase 6** | Creative dropdown, `/creative/game` (canvas vanilla JS), `/creative/3d` (Three.js) | Lazy-load, kontrol touch/keyboard, fallback WebGL |
| **Phase 7** | AI Chatbot (SSE streaming, MongoDB retrieval, guardrails, admin knowledge & logs) | Lulus 20 pertanyaan uji tanpa halusinasi |
| **Phase 8** | Polish: custom cursor, 404, a11y audit (`axe`), SEO/OG/JSON-LD/sitemap, prerender, perf budget | Semua quality gate (Lighthouse, CWV, axe) lulus |
| **Phase 9** | Panduan deploy (VPS PM2/Nginx & Railway), `README.md`, `.env.example`, laporan akhir | Siap deploy produksi |
