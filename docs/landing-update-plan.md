# Landing Page Update Plan (Level Awwwards) — Fase 0 Analysis

**Project:** `portofoliodwi` (`dwiscript.my.id`)  
**Stack:** React 19 + TypeScript (ESM, `strict: true`) + Vite 8 + Tailwind CSS v4 + GSAP 3.15 + Lenis 1.3 + Three.js (R3F) + Node.js/Express 5 + MongoDB  
**Design System:** Swiss Monochrome Editorial (`#FAFAFA`, `#FFFFFF`, `#E6E6E6`, `#CFCFCF`, `#8A8A8A`, `#4A4A4A`, `#0A0A0A`, `#141414`, `#262626` — zero accent hues)

---

## 1. Temuan Stack & Environment (`package.json` + Lockfile)

| Komponen | Versi Terpasang | Catatan |
|---|---|---|
| **Node.js / npm** | Node `v24.13.0` / npm `11.6.2` | Monorepo npm workspaces (`client`, `server`), lockfile v3 |
| **Bundler** | `vite@^8.4.1` (`@vitejs/plugin-react@^6.3.1`) | ESM native, TypeScript `^6.0.3` (`strict: true`) |
| **React & Router** | `react@^19.3.1`, `react-dom@^19.3.1`, `react-router-dom@^7.18.7` | Client SPA dengan lazy routes untuk `/creative/*` dan `/admin/*` |
| **Styling** | `tailwindcss@^4.3.5` + `@tailwindcss/vite@^4.3.5` | Token Swiss Monochrome di `client/src/styles/tokens.css` & `base.css` |
| **Fonts** | `Inter Tight` (display), `Inter` (body), `JetBrains Mono` (mono) | Dimuat via Google Fonts di `client/index.html` |
| **GSAP Ecosystem** | `gsap@3.15.1` + `@gsap/react@2.1.2` | **Semua plugin sudah tersedia gratis di `node_modules/gsap/`**: `ScrollTrigger`, `Draggable`, `Observer`, `SplitText`, `Flip`, `CustomEase` |
| **Smooth Scroll** | `lenis@1.3.30` | Sudah disinkronkan ke `gsap.ticker` di `client/src/lib/motion.ts` |
| **3D / WebGL** | `three@0.187.0`, `@react-three/fiber@9.8.2`, `@react-three/drei@10.7.9` | Dipakai khusus pada `MacBookScene.tsx` (lazy-loaded) dan `/creative/3d` |
| **Lainnya di Client** | `@tanstack/react-query@^5.108.6`, `framer-motion@^15.0.1`, `lucide-react@^1.88.0`, `clsx` | `framer-motion` saat ini hanya dipakai di `MinimalistHero.tsx`; untuk animasi landing baru kita gunakan **murni GSAP** (1 library animasi per fungsi, zero Svelte) |

---

## 2. Pemetaan Struktur `client/src/` Saat Ini

- **Shell & Layout (`client/src/app/`):**
  - `PublicLayout.tsx` — membungkus `<Navbar />`, `<Outlet />`, `<Footer />`, `<ChatWidget />`, serta `ChromeContext` (`chromeVisible`, `setChromeVisible`) dan lifecycle smooth scroll.
  - `Navbar.tsx` — header `fixed` di `/` dan `sticky` di route lain, memiliki dropdown `CREATIVE` (`/creative/game`, `/creative/3d`) dan mobile drawer. Saat ini memakai CSS transition sederhana (`opacity` + `-translate-y-4`), belum GSAP `yPercent: -100 → 0` dengan stagger item menu.
  - `Footer.tsx` — Dark 4-column editorial footer (`#0A0A0A`) dengan Sitemap, Social, Contact, live WITA clock (`Asia/Makassar`), dan wordmark besar `DWI` terpotong di bawah (sesuai `designstitch/landing_bottom_marquee_ai_footer`). Saat ini belum memiliki CTA besar `"Let's work together"` + tombol `BOOK A CALL` + tombol `Back to top` (`lenis.scrollTo(0)`).
- **Halaman Landing (`client/src/features/landing/`):**
  - `LandingPage.tsx` — saat ini merender: `Preloader` → `HeroSection` (MacBook + Hero digabung dalam 1 pin) → `ParallaxComponent` → `LatestWorksSection` → `FrontendSkillsShowcase` → `AboutSection` → `CreativeSection` → `LandingBottom` (Marquee + AI Teaser + CTA) → `Footer` (dari `PublicLayout`).
  - **Perbedaan dengan target Master Prompt:** Urutan di `LandingPage.tsx` masih menyisipkan `ParallaxComponent`, `FrontendSkillsShowcase`, dan `LandingBottom`, serta menggabungkan MacBook & Hero dalam satu section. Pada Fase 1–5 urutan landing akan diselaraskan **persis** menjadi:
    **`MacBookIntro → HeroSection → LatestWorks → AboutSection → CreativeSection → Footer`** (tanpa merusak komponen MacBook 3D `MacBookScene.tsx`).
  - `components/MacBookScene.tsx` — rig MacBook Pro 3D prosedural R3F dengan canvas texture `portofoliodwi.app`, pointer tilt, dan scroll-scrubbed camera zoom (`z: 4.4 → 1.05`). Sudah lazy-loaded (`React.lazy` + `Suspense` + `HeroFallbackPoster.tsx`) dan memutus render loop (`frameloop="never"`) saat di luar viewport.
  - `components/LatestWorksSection.tsx` — sudah punya embrio coverflow & title shift, namun masih memakai hardcoded `vw/vh` (`28vw`, `34vh`), CSS `transition` untuk pindah kartu (bukan `gsap.to` ~0.9s `power3.out`), loop modulo (bukan clamp `01–05`), belum memakai `getBoundingClientRect()` + `invalidateOnRefresh: true`, belum ada angka roll-up vertikal `01 / 05`, belum ada `Observer`/`Draggable` velocity snap, dan belum ada transisi scrub warna latar `#FAFAFA → #0A0A0A`.
  - `components/AboutSection.tsx` — sudah memiliki grid 4 layanan (`01`–`04`) dan blok profil 2 kolom (`DESIGN-MINDED. DEVELOPER-HEARTED.`), namun belum memiliki masking reveal per baris pada headline profil, clip-path reveal + scrub parallax (`yPercent: ±8`) pada foto, serta `onLeaveBack` untuk menyembunyikan kembali Navbar saat scroll balik ke atas.
- **Data Fetching (`client/src/features/landing/api.ts` & `server/src/routes/public.routes.ts`):**
  - Mengambil data nyata melalui TanStack Query dari Express API:
    - `GET /api/profile` (`useLandingProfile`, dengan `FALLBACK_PROFILE`)
    - `GET /api/projects?featured=true&limit=5` (`useFeaturedProjects` — saat ini `limit=6`, akan disesuaikan/di-slice 5 item dengan typed fallback seed di `client/src/data/fallbackProjects.ts` berpenanda `TODO` jika DB kosong / sedang loading, plus fixed-height skeleton agar tinggi pin `ScrollTrigger` tidak bergeser).
- **Aset:** Tidak ada file `.glb` eksternal berat; MacBook dibangun dari geometri Three.js ringan + `CanvasTexture`, dan gambar project/avatar disajikan dari `/uploads/*` (WebP dari `multer` + `sharp`) atau fallback SVG monokrom tajam.

---

## 3. Rekonsiliasi `designstitch/` vs Master Prompt

Aturan rekonsiliasi: **Desain Stitch menang untuk visual (tipografi, warna, border, radius, proporsi Swiss grid), Master Prompt menang untuk perilaku animasi & urutan section.**

1. **Visual & Token (`designstitch/dwi_cahya_editorial_design_system.md`):**
   - Latar terang `#FAFAFA` (`--color-bg`), kartu terang `#FFFFFF` (`--color-surface`), garis `#E6E6E6` (`--color-line`).
   - Latar gelap `#0A0A0A` (`--color-ink`), kartu gelap `#141414` (`--color-ink-soft`), garis gelap `#262626` (`--color-dark-outline`).
   - Radius tajam `4px` (`rounded`) untuk frame kartu/gambar, `9999px` (`rounded-full`) khusus tombol pill, badge nomor (`01`), dan kontrol navigasi.
   - Hover state berupa inversi hitam-putih tegas tanpa warna aksen.
   - Efek cahaya di bawah kartu tengah `LatestWorks`: elips radial-gradient monokrom putih/abu lembut (`rgba(250,250,250,0.18)` → transparan dengan blur halus) + refleksi lembut monokrom di permukaan `#0A0A0A` (tetap 100% dalam spektrum putih-hitam-abu).
2. **Hero Visual (`hero_macbook_3d_depth` & `hero_zoomed_desktop`):**
   - `MacBookIntro` mempertahankan panggung 3D MacBook (`MacBookScene.tsx`) bersih tanpa navbar, zoom masuk ke layar saat di-scroll.
   - `HeroSection` menampilkan komposisi editorial Swiss (`Inter Tight` display headline besar, subjudul mono `FULL-STACK DEVELOPER`, lokasi `BANJARMASIN, ID · (2026)`, serta CTA pill `SEE THE WORK` dan `BOOK A CALL`), lalu keluar secara berlapis mengikuti scroll (`scrub: 0.6`, `ease: 'none'`).
3. **Latest Works Cards (`editorial_statement_horizontal_track`):**
   - Visual tiap kartu mengacu pada kartu Stitch: rasio potret tegas (`4:5` / `3:4`), badge pill monokrom `01` di kiri atas gambar, border `1px solid #262626`, permukaan `#141414`. Perilaku mengikuti Master Prompt: pinned section (`+=350%` desktop, `+=250%` tablet), Title-to-Header morph dari tengah layar ke kiri atas, `01 / 05` vertical roll-up + pill `VIEW ALL` di kanan, 3D coverflow (`perspective: 1400px`), masking text reveal kiri→kanan setiap ganti kartu, dan geser horizontal (`Draggable`/`Observer` + keyboard + klik kartu samping).
4. **About, Creative & Footer (`about_m._dwi_cahya_winantio`, `landing_bottom_marquee_ai_footer`):**
   - `AboutSection`: unpinned, latar `#FAFAFA`, grid 4 kartu layanan bernomor (`01`–`04`) bergaris `1px #E6E6E6`, diikuti blok profil (foto grayscale 4:5 di kiri dengan clip-path reveal + parallax `yPercent ±8`, headline `DESIGN-MINDED. / DEVELOPER-HEARTED.` 2 baris bermasker di kanan). Trigger reveal Navbar penuh tepat saat masuk ke blok profil (`onEnter` muncul, `onLeaveBack` sembunyi).
   - `CreativeSection`: 2 kartu besar minimalis (`/creative/game` — *Vector Dodge* & `/creative/3d` — *Sculpt Study*) dengan hover inversi/perpindahan tipografi presisi.
   - `Footer`: menggabungkan CTA besar `"Let's work together."` + tombol pill `BOOK A CALL`, email, tautan sosial, live WITA clock, tombol `BACK TO TOP ↑` (`lenis.scrollTo(0)`), hak cipta, dan wordmark besar `DWI` di atas permukaan gelap `#0A0A0A`.

---

## 4. Audit MCP Server di Sesi Ini

Pemeriksaan tool & katalog plugin Antigravity pada sesi ini menunjukkan:

| MCP Server | Status di Sesi Ini | Tindakan / Cara Pasang |
|---|---|---|
| **Context7** (`antigravity-plugins-partners/plugin/context7`) | **Belum terpasang / tidak aktif** di tool sesi ini (tersedia di Agent Marketplace). *Catatan:* Type definitions & source resmi `gsap@3.15.1` (`ScrollTrigger`, `Draggable`, `Observer`, `SplitText`), `@gsap/react@2.1.2`, dan `lenis@1.3.30` sudah terpasang lokal di `node_modules/` dan telah diverifikasi langsung. | Bisa dipasang langsung lewat kartu plugin Context7 di chat Antigravity (Plugins Manager → *Context7* → **Install / Enable**). |
| **21st.dev Magic MCP** | Tercatat di `mcp_config.example.json` (`https://21st.dev/api/mcp`), **tidak terekspos sebagai active MCP tool** di sesi ini. | Tambahkan entri `21st` dari `mcp_config.example.json` ke konfigurasi MCP aktif Antigravity (`mcp_config.json`) dengan `TWENTYFIRST_API_KEY` valid, lalu reload MCP server. (Hanya opsional untuk UI mikro; primitif Swiss Monochrome sudah tersedia di `components/ui/`). |
| **Stitch MCP** | **Tidak aktif** sebagai MCP server, namun **seluruh 13 screen export HTML + Design System MD sudah ada secara lokal** di folder `designstitch/` dan telah diaudit penuh. | Tidak menghambat kerja karena export Stitch lengkap sudah tersedia lokal di `designstitch/*` (read-only). Jika ingin live Stitch MCP, hubungkan server MCP Stitch di pengaturan MCP Antigravity. |

---

## 5. Riset Referensi Awwwards (SOTD / Developer Award) & Pola Teknik

Analisis teknik dari 6 portfolio/studio pemenang Awwwards Site of the Day & Developer Award:

1. **Dennis Snellenberg (`dennissnellenberg.com` — SOTD & Developer Award):**
   - *Teknik:* Transisi tema terang↔gelap berbasis scroll, garis pembatas Swiss `1px` dengan proporsi grid ketat, tombol/navigasi muncul kontekstual melewati fold hero menggunakan ScrollTrigger `onEnter`/`onLeaveBack`, dan easing `expo.out` / `power3.out` yang memiliki bobot inersia jelas.
2. **Aristide Benoist (`aristidebenoist.com` — SOTD & Developer Award):**
   - *Teknik:* Pinned showcase minimalis dengan coverflow/depth spatial, di mana pergantian proyek memicu **directional clip-path / overflow mask text reveal** (judul lama bergeser keluar, judul baru terungkap progresif dengan translasi `x` halus) serta counter indeks numerik bergaya roll-up vertikal.
3. **Studio Freight / Darkroom (`studiofreight.com` / `darkroom.engineering` — SOTD & Dev Award, pembuat Lenis):**
   - *Teknik:* Sinkronisasi tunggal `Lenis` ke `gsap.ticker` dengan `gsap.ticker.lagSmoothing(0)` (satu sumber waktu, tanpa `requestAnimationFrame` ganda), ditambah `scrub: 0.6` dan `ease: 'none'` untuk elemen yang terikat langsung pada posisi scrollbar.
4. **Locomotive (`locomotive.ca` — Agency of the Year / SOTD):**
   - *Teknik:* **Title-to-Header FLIP/Morph** berbasis kalkulasi `getBoundingClientRect()` di dalam function-based tween GSAP dengan `invalidateOnRefresh: true` — headline raksasa masuk di tengah viewport lalu menyusut ke sudut kiri atas header section tanpa patah saat jendela di-resize.
5. **Cyd Stumpel (`cydstumpel.nl` — SOTD & Developer Award):**
   - *Teknik:* Isolasi ketat WebGL/Three.js hanya pada hero utama (`frameloop` dihentikan saat di luar layar, fallback poster pada perangkat rendah/tanpa WebGL), sementara section di bawahnya kembali ke DOM/CSS 3D transforms murni agar mencapai 60fps stabil dan skor Lighthouse ≥ 90.
6. **Camille Mormal (`camillemormal.com` — SOTD & Developer Award):**
   - *Teknik:* Pemisahan input vertikal vs horizontal pada galeri karya: scroll vertikal menggerakkan narasi utama, sedangkan interaksi drag/swipe horizontal (`Observer` / pointer delta dengan velocity threshold + keyboard ← → + klik item samping) menggeser fokus kartu aktif tanpa membajak scroll halaman.

### 5 Pola Inti yang Dipilih untuk `portofoliodwi`:
1. **Single Clock Architecture (`Lenis` ↔ `gsap.ticker`):** Satu loop waktu terpusat + `document.fonts.ready` & image-load `ScrollTrigger.refresh()` agar kalkulasi pin 100% presisi.
2. **Layered Scroll-Scrubbed Hero Exit:** Staggered timeline (`ease: 'none'`, `scrub: 0.6`) yang memudarkan headline → subjudul → CTA secara berlapis dan mematikan `pointer-events` saat hampir transparan.
3. **Responsive Bounding-Box Title Morph (`invalidateOnRefresh: true`):** Mengukur selisih posisi tengah viewport vs slot header kiri atas secara dinamis untuk `"LATEST WORKS"`, membuka ruang bagi counter roll-up `01 / 05` dan tombol `VIEW ALL`.
4. **GPU-Pure 3D Coverflow + Directional Clip-Path Title Swap:** Transformasi `perspective(1400px)` (`x`, `z`, `rotateY`, `scale`, `opacity`) menggunakan `gsap.to` (`0.9s`, `power3.out`), floor glow radial monokrom di bawah kartu aktif, plus `Observer`/`Draggable` horizontal yang terpisah dari scroll vertikal.
5. **Choreographed Pacing & Contextual Chrome Reveal:** Kontras ritme antara section pinned gelap (`LatestWorks`) ke section unpinned terang (`AboutSection`) dengan clip-path portrait parallax dan kemunculan Navbar penuh (`yPercent: -100 → 0`) tepat di sub-bagian profil.

---

## 6. Daftar Paket (Dependencies Audit)

| Paket | Status Saat Ini | Perlu Ditambah? | Alasan Teknis |
|---|---|---|---|
| `gsap` (`3.15.1`) | **Sudah terpasang** | Tidak | Sejak GSAP 3.13+ seluruh plugin (`ScrollTrigger`, `Draggable`, `Observer`, `SplitText`) sudah bundel gratis dan diverifikasi ada di `node_modules/gsap/`. |
| `@gsap/react` (`2.1.2`) | **Sudah terpasang** | Tidak | Menyediakan `useGSAP` dengan automatic `gsap.context` cleanup (`revert()`) yang aman terhadap React 19 `StrictMode` & route unmount. |
| `lenis` (`1.3.30`) | **Sudah terpasang** | Tidak | Smooth scroll ringan untuk disinkronkan dengan `ScrollTrigger.update` dan `gsap.ticker`. |
| `three` (`0.187.0`), `@react-three/fiber` (`9.8.2`), `@react-three/drei` (`10.7.9`) | **Sudah terpasang** | Tidak | Hanya digunakan pada `MacBookIntro` (`MacBookScene.tsx`, lazy-loaded) dan halaman `/creative/3d`. |
| `lucide-react`, `clsx`, `@tanstack/react-query` | **Sudah terpasang** | Tidak | Ikon panah tipis, komposisi class, dan fetching `/api/projects` & `/api/profile`. |
| `svelte` / `@sveltejs/*` / `swiper` | Tidak ada | **DILARANG** | Sesuai Aturan Keras #1 & Fase 0.6: 0% Svelte, dan tidak menambah Swiper/library duplikat karena GSAP sudah menangani semuanya. |

> **Kesimpulan Paket:** **0 paket baru perlu di-install.** Seluruh kebutuhan animasi level Awwwards sudah terpenuhi secara native oleh `gsap@3.15.1`, `@gsap/react@2.1.2`, dan `lenis@1.3.30` yang sudah terpasang.

---

## 7. Rencana Struktur File (TypeScript + Konvensi Monorepo `client/src/`)

Mengikuti konvensi TypeScript project (`strict: true`, `.ts` / `.tsx` di dalam `client/src/`) serta modularitas *1 section = 1 komponen, logika animasi di custom hook, konstanta terpusat*:

```text
client/src/
  constants/
    motion.ts                         # BARU: Semua durasi, ease, jarak, sudut coverflow, panjang pin, breakpoints
  lib/
    gsap.ts                           # BARU: Single registration point (gsap, ScrollTrigger, Draggable, Observer, SplitText, useGSAP)
    useLenis.ts                       # BARU: Hook lifecycle Lenis <-> ScrollTrigger + pause/resume saat modal/menu buka
    motion.ts                         # UPDATE: Re-export bersih ke gsap.ts & useLenis.ts agar kompatibel dengan halaman lain (/about, /works, PageTransition)
  data/
    fallbackProjects.ts               # BARU: 5 seed project statis sesuai interface ProjectItem (dipakai hanya saat DB kosong, ditandai TODO)
  app/
    PublicLayout.tsx                  # UPDATE: Integrasi useLenis(menuOpen) & kontrol visibilitas Navbar di route '/'
    Navbar.tsx                        # UPDATE: Integrasi useNavbarReveal (GSAP yPercent -100 -> 0 + stagger menu items, pause Lenis saat mobile drawer buka)
    useNavbarReveal.ts                # BARU: Custom hook animasi reveal/hide Navbar berbasis state trigger section profil About
    Footer.tsx                        # UPDATE: Tambah CTA besar "Let's work together", BOOK A CALL, social dari profile, Back-to-top lenis.scrollTo(0)
  features/landing/
    LandingPage.tsx                   # UPDATE: Urutan persis: MacbookIntro -> HeroSection -> LatestWorks -> AboutSection -> CreativeSection (diikuti Footer PublicLayout)
    api.ts                            # UPDATE: Query 5 project terbaru + status isLoading untuk skeleton anti-layout-shift
    Landing.test.tsx                  # UPDATE: Unit/integration tests Vitest + RTL sesuai urutan & fitur baru
    sections/
      MacbookIntro/
        index.tsx                     # BARU (wrapper): Memisahkan Stage 1 MacBook 3D zoom dari HeroSection tanpa merombak MacBookScene.tsx
      HeroSection/
        index.tsx                     # BARU: Editorial Hero + tombol SEE THE WORK & BOOK A CALL
        useHeroScrollExit.ts          # BARU: Scroll-linked staggered exit timeline (scrub: 0.6, ease: 'none', pointer-events guard)
      LatestWorks/
        index.tsx                     # BARU: Section container pinned, scrub background putih->hitam, ARIA carousel region
        WorkCard.tsx                  # BARU: Kartu 3D coverflow + elips radial floor glow & soft reflection di kartu aktif
        ProjectTitleReveal.tsx        # BARU: Masking clip-path + x shift reveal setiap ganti activeIndex + vertical roll-up counter 01 / 05
        useWorksTimeline.ts           # BARU: Pin timeline (+=350% desktop / +=250% tablet), Title-to-Header bounding-box morph (invalidateOnRefresh)
        useCoverflow.ts               # BARU: Kalkulasi 3D coverflow (gsap.to 0.9s power3.out) + Draggable/Observer horizontal snap + keyboard <- ->
      AboutSection/
        index.tsx                     # BARU: Unpinned light section, grid 01-04 layanan + blok profil 2 kolom
        useAboutAnimations.ts         # BARU: Stagger kartu layanan, clip-path + scrub parallax foto (±8%), 2-line masked headline, trigger Navbar reveal
      CreativeSection/
        index.tsx                     # BARU: 2 kartu besar (/creative/game & /creative/3d) dengan kinetic typography hover & scroll fade-up
```

*(Catatan: `MacBookScene.tsx` dan `HeroFallbackPoster.tsx` yang sudah berfungsi baik tetap dipertahankan dan di-import secara lazy oleh `MacbookIntro/index.tsx`).*

---

## 8. Urutan Kerja Bertahap & Gate Verifikasi

1. **Fase 0 — Analisis & Rencana** *(Selesai di dokumen ini — menunggu konfirmasi Owner)*.
2. **Fase 1 — Fondasi:**
   - Buat `constants/motion.ts`, `lib/gsap.ts`, `lib/useLenis.ts`, `data/fallbackProjects.ts`.
   - Susun kerangka urutan persis di `LandingPage.tsx`: `MacbookIntro → HeroSection → LatestWorks → AboutSection → CreativeSection → Footer`.
   - Pasang sinkronisasi `document.fonts.ready.then(() => ScrollTrigger.refresh())` dan image-load refresh.
3. **Fase 2 — Hero Section (Scroll-Linked Exit):**
   - Pisahkan transisi keluar `MacbookIntro` ke `HeroSection`.
   - Implementasi `useHeroScrollExit.ts` (`start: 'top top'`, `end: '+=70%'`, `scrub: 0.6`, `ease: 'none'`), stagger headline → subjudul `FULL-STACK DEVELOPER` → CTA (`SEE THE WORK`, `BOOK A CALL`), manajemen `pointer-events`, tanpa celah kosong berlebih.
4. **Fase 3 — Latest Works (Pinned, Cinematic 3D Coverflow):**
   - Scrub transisi latar `#FAFAFA → #0A0A0A`, `pin: true`, `anticipatePin: 1`, `end: '+=350%'` (desktop) / `'+=250%'` (tablet).
   - Title-to-Header morph berbasis `getBoundingClientRect()` + `invalidateOnRefresh: true`, diikuti slide-in `VIEW ALL` & vertical roll-up `01 / 05`.
   - 3D Coverflow (`perspective: 1400px`, `rotateY: -d * 42deg`, `z: -|d| * 220`, floor glow radial elips di kartu tengah), masking text reveal kiri→kanan saat ganti kartu, interaksi geser horizontal (`Observer`/`Draggable` + keyboard + tombol + klik kartu samping, clamp `01–05`), serta fallback `prefers-reduced-motion` & mobile `< 768px`.
5. **Fase 4 — About Section & Contextual Navbar Reveal:**
   - Transisi kembali ke latar terang `#FAFAFA` tanpa pin, grid layanan bernomor `01`–`04` (`once: true`), blok profil dengan foto di kiri (clip-path + parallax `yPercent ±8`) dan `"DESIGN-MINDED. / DEVELOPER-HEARTED."` bermasker per baris di kanan.
   - Hook `useNavbarReveal`: Navbar tersembunyi (`yPercent: -100`) selama MacBook, Hero, dan Latest Works; muncul penuh dari atas (`0.8s`, `power3.out`, stagger item) saat masuk bagian profil About (`onEnter`) dan sembunyi kembali saat `onLeaveBack`.
6. **Fase 5 — Creative, Footer & Verifikasi Menyeluruh:**
   - Poles `CreativeSection` (`/creative/game`, `/creative/3d`) dan `Footer` (CTA `"Let's work together"`, `BOOK A CALL`, email, sosial, `lenis.scrollTo(0)`, hak cipta).
   - Verifikasi StrictMode cleanup, `prefers-reduced-motion`, uji responsif `1440px` / `768px` / `390px`, `npm run typecheck`, `npm run lint`, `npm run test`, dan `npm run build`.
