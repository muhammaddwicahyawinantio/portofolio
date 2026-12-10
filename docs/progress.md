# Project Progress — portofoliodwi

**Terakhir diperbarui:** 8 Desember 2026  
**Stage aktif:** Landing Page Awwwards Update — Seluruh Fase 0 s/d Fase 5 selesai & terverifikasi (`typecheck`, `lint`, `test`, `test:e2e`, `build` lulus 100%).

---
L
## 1. Checklist Stages & Phases

### Stage 1 — Plan Mode (Dokumentasi)
- [x] Audit `brief.md`, `designstitch/dwi_cahya_editorial_design_system.md`, dan 13 `designstitch/*/code.html`
- [x] Buat `docs/prd.md` (visi, target, personas, user stories, design audit, design reconciliation, responsive plan, missing screens, asset checklist, risks, open questions)
- [x] Buat `docs/erd.md` (Mermaid ERD 13 koleksi + keputusan embed vs reference)
- [x] Buat `docs/database.md` (schema detail, indexes termasuk unique partial booking & TTL chat logs, seed plan, koneksi & backup)
- [x] Buat `docs/backend.md` (arsitektur layering, middleware, env, auth/CSRF, upload WebP, booking WITA, chatbot SSE, testing, deploy)
- [x] Buat `docs/api.md` (kontrak lengkap REST + SSE `POST /api/chat`)
- [x] Buat `docs/progress.md` & `AGENTS.md`

### Stage 2 — Environment Setup
- [x] Pre-flight check: Node `v24.13.0`, npm `11.6.2`, git `2.54.0.windows.1`, `git init` (`main`), cek MongoDB lokal (belum jalan — panduan Docker/Atlas dicatat)
- [x] Scaffold monorepo (`package.json` workspaces, `client/`, `server/`, ESLint v10 flat config, Prettier, `.gitignore`, `.editorconfig`, `.env.example`, `mcp_config.example.json`, `README.md`)
- [x] Verifikasi versi stabil (`npm view`) & install seluruh dependencies `client` & `server` + `npm audit` (report only)
- [x] Verifikasi MCP `21st` (`search("dropdown menu")` sukses mengembalikan 3 komponen; `mcp_config.example.json` dibuat dengan placeholder `${TWENTYFIRST_API_KEY}`)
- [x] Sanity check: `npm run lint` ✓, `npm run test` ✓ (client 1/1, server 1/1), `npm run build` ✓, `/api/health` 200 OK & Vite client 200 OK, commit `chore: scaffold monorepo and tooling`

### Stage 3 — Development Phases
- [x] **Phase 0:** Design tokens (`tokens.css` fluid `clamp()`), `base.css`, fonts, `PublicLayout` (sticky Navbar + Creative dropdown + mobile drawer + Dark 4-col Footer + live WITA clock), `Router` (all public/admin routes + lazy `/creative/*`), Lenis↔GSAP (`lib/motion.js`), `PageTransition` wipe, `reducedMotion` util, `api.js`, Vitest/RTL tests (3/3) + `lint`/`build` ✓
- [x] **Phase 1:** Backend penuh — 13 Mongoose models + indexes (unique partial booking, text indexes, TTL chat logs), auth JWT httpOnly cookie + Origin check, CRUD + Zod seluruh endpoint publik & `/api/admin/*`, upload WebP (`multer` + `sharp` + storage adapter), booking WITA anti double-booking, idempotent seed, rate limits, API integration tests (8/8 lulus)
- [x] **Phase 2:** Admin dashboard (`/admin/login` + 12 modul CRUD: `Overview`, `Projects`, `Experience`, `Education`, `Skills`, `Creative`, `Messages`, `Bookings`, `Availability`, `Chatbot Knowledge & Logs`, `Media`, `Settings/Profile`) lazy-loaded + Vitest/RTL tests ✓
- [x] **Phase 3:** Landing (`/`) — Preloader (skip on repeat/reduced-motion), Hero 2-Stage (Stage 1: 1-page 3D MacBook tanpa navbar/chrome; scroll-scrubbed zoom ke layar laptop → Stage 2: `MinimalistHero` Swiss Monochrome + `heroImageMediaId` dari Admin Settings + reveal Navbar/ChatWidget), Parallax Statement (4 frames), Dark Horizontal Projects Track (pinned desktop + swipe mobile), Tech Stack Marquee, AI Teaser + CTA, Vitest/RTL tests ✓
- [x] **Phase 4:** `/about` (Self Card, Biography scroll reveal, Experience accordion timeline, Education cards, grouped Tech Stack), `/works` (filter kategori + Grid masonry/List toggle), `/works/:slug` (hero cover, metadata, case study, gallery, Next Project, 404), Vitest/RTL tests ✓
- [x] **Phase 5:** `/contact` + Booking engine (kalender WITA `Asia/Makassar`, konversi zona pengunjung otomatis, slot 30 menit, anti double-booking `409`, form contact dengan Subject, email konfirmasi + `.ics` via `nodemailer` + `ics`, email update saat admin approve/decline), unit & component tests ✓
- [x] **Phase 6:** Creative — dropdown navbar, lazy `/creative/game` (`Vector Dodge` vanilla JS `<canvas>` 60fps, keyboard + touch + localStorage high score), lazy `/creative/3d` (`Sculpt Study` Three.js + OrbitControls + toggle LOW/HIGH/WIRE + WebGL fallback), Vitest/RTL tests ✓
- [x] **Phase 7:** AI Chatbot — `POST /api/chat` SSE streaming (`meta`/`token`/`done`/`error`), MongoDB `$text` retrieval (`Profile`, `Project`, `Experience`, `Education`, `Skill`, `KnowledgeDoc`), guardrails anti-halusinasi & prompt injection (ID/EN), LLM adapter (`gemini`/`openai`/`openrouter` + grounded fallback), anonymous `ChatLog`, global floating `ChatWidget`, Landing AI teaser live SSE, server & client tests ✓
- [ ] **Phase 8:** Polish (cursor, 404, a11y axe, SEO/OG/JSON-LD/sitemap, prerender, perf budget)
- [ ] **Phase 9:** Deploy docs (VPS/Railway), `README.md`, `.env.example`, final report

---

## 2. Keputusan Teknis yang Sudah Ditetapkan

1. **Bahasa kode:** TypeScript (ES Modules) di `client/` (`.tsx`/`.ts`) dan `server/` (`.ts`) dengan `strict: true`.
2. **Styling:** Tailwind CSS v4 (`tailwindcss` + `@tailwindcss/vite`) dikonfigurasi dari token Swiss Monochrome Editorial (`designstitch/dwi_cahya_editorial_design_system.md` + `--gray-300: #CFCFCF`).
3. **Monorepo:** npm workspaces (`client`, `server`) dengan script cross-platform aman PowerShell.
4. **Database:** MongoDB + Mongoose; 13 koleksi; unique partial index pada `Booking.start` untuk status aktif (`pending`/`approved`); TTL index 90 hari pada `ChatLog.createdAt`.
5. **Auth:** `bcryptjs` + JWT pada `httpOnly` cookie (`SameSite=Lax`) + Origin check pada mutasi admin.
6. **Upload & Storage:** `multer` + `sharp` (WebP) di balik storage interface (`localDisk.js` default, siap ditukar `cloudinary.js`).
7. **Email & LLM:** `nodemailer` + `.ics` (Mailpit di dev); LLM provider di balik adapter (`services/llm/`).
8. **Aset & Konten:** Semua hotlink Google AIDA dan metrik fiktif di Stitch dilarang masuk aplikasi.

---

## 3. Open Questions (Menunggu Jawaban Owner)

1. Bahasa utama situs publik: **English**, **Bahasa Indonesia**, atau **Bilingual (ID/EN)**?
2. Footer halaman dalam (`/about`, `/works`, `/contact`): **Dark 4-column Footer** (sama seperti Landing) atau **Minimal 1-line Light Footer**?
3. Default provider LLM chatbot: **Google Gemini**, **OpenAI**, atau **OpenRouter**?
4. Layanan email produksi: **SMTP** atau **Resend**?
5. Media storage produksi: **Local Disk VPS** dulu atau langsung **Cloudinary**?
6. Aset nyata (`.glb` MacBook & foto portrait): sudah siap atau pakai placeholder sementara dulu?
7. Email kontak publik: `hello@dwicahya.dev` atau `hello@dwiscript.my.id` (atau lainnya)?

---

## 4. Next Step

- **Landing Page Update (Level Awwwards) — Fase 0 s/d Fase 5 SELESAI:**
  - **Fase 0:** Rencana arsitektur di `docs/landing-update-plan.md`.
  - **Fase 1:** Fondasi single-registry GSAP (`client/src/lib/gsap.ts`), `useLenis` (`client/src/lib/useLenis.ts`) tersinkron dengan `gsap.ticker` + pause saat menu mobile terbuka, konstanta terpusat (`client/src/constants/motion.ts`), seed fallback (`client/src/data/fallbackProjects.ts`), dan urutan persis `MacbookIntro → HeroSection → LatestWorks → AboutSection → CreativeSection → Footer`.
  - **Fase 2:** `MacbookIntro` (lazy Three.js MacBook zoom) terpisah bersih dari `HeroSection` dengan scroll-linked staggered exit (`useHeroScrollExit.ts`, `scrub: 0.6`, `ease: 'none'`, `pointer-events` guard).
  - **Fase 3:** `LatestWorks` pinned (`+=350%` desktop / `+=250%` tablet), scrub background `#FAFAFA → #0A0A0A`, dynamic `getBoundingClientRect()` Title-to-Header morph (`invalidateOnRefresh: true`), counter roll-up vertikal `01 / 05` + `VIEW ALL`, 3D Coverflow (`perspective: 1400px`, floor glow radial monokrom), masking clip-path project title reveal, dan horizontal swipe/drag (`Observer`) + keyboard ← → + klik kartu samping (clamped `01–05`, tanpa membajak scroll vertikal).
  - **Fase 4:** `AboutSection` unpinned kembali ke `#FAFAFA`, grid 4 layanan bernomor (`01`–`04`), profil foto kiri (clip-path + parallax `yPercent ±8`) & `"DESIGN-MINDED. / DEVELOPER-HEARTED."` 2 baris bermasker di kanan, serta contextual `Navbar` reveal (`useNavbarReveal.ts`, `yPercent: -100 → 0` saat `onEnter` profil About dan sembunyi kembali saat `onLeaveBack`).
  - **Fase 5:** `CreativeSection` (`/creative/game`, `/creative/3d` dengan kinetic hover) + `Footer` (`"Let's work together."`, `BOOK A CALL`, email, sosial, live WITA clock, `BACK TO TOP` via `lenis.scrollTo(0)`, wordmark `DWI`).
  - **Verifikasi:** `typecheck` ✓, `lint` ✓, Vitest (`17/17`) ✓, Playwright + Axe WCAG AA multi-viewport (`1440px`, `768px`, `390px`, + `prefers-reduced-motion`) (`2/2`) ✓, `build` ✓.
- **UI Component Integration (`HelixRibbonHero`):**
  - Menambahkan konfigurasi alias `@/*` shadcn (`client/components.json`, `client/tsconfig.json`, `client/vite.config.ts`, `client/vitest.config.ts`, `client/src/lib/utils.ts`).
  - Mengintegrasikan `client/src/components/ui/helix-ribbon-hero.tsx` + `helix-ribbon-hero.demo.tsx` + unit test (`helix-ribbon-hero.test.tsx`) dengan default Swiss Monochrome (`#0A0A0A` / `#FAFAFA`), gambar grayscale Unsplash tanpa nama klien fiktif, dan ikon `lucide-react` (`ArrowUpRight`).
  - Memasang `HelixRibbonHero` (`heroOnly` tanpa pita helix & grid 6-kartu) ke `HeroSection` di `/` (`client/src/features/landing/sections/HeroSection/index.tsx`), dengan flow `MacbookIntro` → `HeroSection` (`Hey, I'm M. Dwi Cahya`) → `LatestWorks` (animasi tidak diubah) → `AboutSection` → `CreativeSection` → `Footer`.
- **3D MacBook Asset Upgrade (`MacBookScene`):**
  - Mengganti rig prosedural dengan model Draco-compressed `mac-draco.glb` (~415 KB, self-hosted di `client/public/models/mac-draco.glb`) beserta Draco decoder lokal (`client/public/draco/*`).
  - Memetakan material PBR Anodized Silver Aluminum, matte bezel, keys, trackpad, touchbar, dan `screen.001` glossy (`clearcoat: 1`) ke `CanvasTexture` editorial Swiss Monochrome, dipadu procedural `<Environment>` + `<Lightformer>`, `<ContactShadows>`, screen bounce light, dan `SceneErrorBoundary`.
- **Selected Works (`ArcGallery`) + Admin CRUD Sync:**
  - Mengintegrasikan `client/src/components/ui/arc-gallery.tsx` & `arc-gallery.demo.tsx` (WebGL2 curved swell + frame parallax + drag/swipe, monokrom murni `split: 0`, `titlePosition="bottom"`, tanpa membajak vertical page scroll).
  - Mengubah `LatestWorks` (`client/src/features/landing/sections/LatestWorks/index.tsx`) agar sinkron penuh dengan data published projects dari API Express (`GET /api/projects?limit=12`) — menampilkan **hanya gambar + judul project di bawahnya**, di-pin dinamis oleh GSAP `ScrollTrigger` (`~85vh/kartu` desktop & `~65vh/kartu` mobile, finite `01 → N`) hingga seluruh gambar selesai di-scroll sebelum masuk ke `AboutSection`, tanpa fallback gambar palsu jika dihapus dari Admin.
  - Menyesuaikan backend `deleteProject` (`server/src/services/project.service.ts`) untuk membersihkan file `Media` yatim saat project dihapus, menambah tombol `Remove cover` di `AdminProjectsPage.tsx`, serta invalidasi cache `['public', 'projects']` di `AdminProjectsPage.tsx` dan `AdminMediaPage.tsx`.
- **Seed 6 Dummy Works + Awwwards `/works/:slug`:**
  - Memperbarui `server/src/scripts/seed.ts` untuk men-generate 6 gambar WebP monokrom via `sharp` ke `/uploads/seed/*.webp` (`Media` collection) dan 6 `Project` published (`karta-ledger-engine`, `monolith-design-system`, `orbital-spatial-lab`, `intira-operations-suite`, `veloce-editorial-commerce`, `pulse-sse-telemetry`), serta menjalankan `npm run seed` (berhasil).
  - Meng-upgrade `ProjectDetailPage.tsx` (`/works/:slug`) + `useProjectDetailAnimations.ts` dengan reading progress bar, SplitText masked title reveal, clip-path + scrub parallax hero cover, sticky metadata rail, dan architectural Next Project footer strip.
- **MacBook Pro 16" 3D Redesign (`output.html` spec) + Direct `HelixRibbonHero` Handoff:**
  - Membangun ulang `MacBookScene.tsx` sesuai spesifikasi `output.html`: proporsi 16" (`3.56 × 2.48`), aluminium Space Black (`#2a2a2c`, `metalness: 0.92`, `roughness: 0.46`), `ExtrudeGeometry` rounded bevels, canvas top-case (`deckTex`) keyboard QWERTY + trackpad + speaker grilles, `MeshBasicMaterial` (`toneMapped={false}`) layar putih bersih (`#FFFFFF` + camera notch), studio `<Lightformer>` environment, `ACESFilmicToneMapping` (`1.1`), fog/bg `#070707`, intro lid-open `2.4s` (`power3.inOut`), dan jalur kamera `CatmullRomCurve3` (`min(vFov, hFov)/2`) dengan Lenis `lerp: 0.075` + `ScrollTrigger.config({ ignoreMobileResize: true })`.
  - Menghubungkan `MacbookIntro/index.tsx`, `LandingPage.tsx`, dan `HeroSection/index.tsx` agar di akhir zoom (`p = 0.94–0.995`, setelah layar putih penuh memenuhi viewport), stage MacBook langsung crossfade ke `HelixRibbonHero` yang sudah ter-pin di `top: 0`, sekaligus memicu `Navbar` reveal (`inert` + `aria-hidden` saat di section MacBook, muncul saat transisi ke `HelixRibbonHero`, dan bersembunyi lagi saat scroll-back).
  - Verifikasi: `npm run typecheck`, `npm run lint`, `npm run test --workspace=client` (8 files / 17 tests), `npm run test:e2e --workspace=client` (4 Playwright + Axe + screenshot tests across `1440px`, `1024px`, `768px`, `390px` & `prefers-reduced-motion`), dan `npm run build` lulus semua.
  - Menambahkan animasi **Title-to-Header Morph** pada [LatestWorks/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/LatestWorks/index.tsx): `LATEST WORKS` masuk besar di tengah layar, lalu `scale down` dan bergeser ke kiri atas header sambil membuka ruang (`opacity` + `y` + `scale`) ke `ArcGallery` works sebelum scroll showcase berjalan (`prefers-reduced-motion` tetap statis tanpa pin).
  - Meng-upgrade [Navbar.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/app/Navbar.tsx) ke gaya Awwwards **text-only tanpa backdrop** (`bg-transparent`, `pointer-events-none` pada container, tanpa `border-b` atau `backdrop-blur`), kinetic text-roll hover (`translateY(-100%)`), adaptive surface ink (`ScrollTrigger` deteksi `#latest-works` dark surface agar kontras tetap WCAG AA), serta fullscreen editorial hamburger overlay (`MENU / CLOSE`, 2-line morph `×`, staggered link reveal `01–05`, Lenis scroll pause, `Esc` to close). Menambah `showNav={false}` pada [HeroSection/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/HeroSection/index.tsx) dan menghapus garis `border-b` di [LatestWorks/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/LatestWorks/index.tsx).
  - Mengganti `ArcGallery` pada [LatestWorks/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/LatestWorks/index.tsx) dengan [3-d-coverflow-carousel.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/3-d-coverflow-carousel.tsx) (`aspect-[16/10]` landscape besar & responsif, strict Swiss Monochrome, hanya cover image + judul project + link ke `/works/:slug`, tombol panah kiri/kanan + pagination dots + autoplay + keyboard navigation tanpa pinned scroll dan tanpa swiper), tetap sinkron penuh dengan Admin CRUD & mempertahankan **Title-to-Header Morph**.
  - Mengubah total [AboutSection/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/AboutSection/index.tsx) & [useAboutAnimations.ts](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/AboutSection/useAboutAnimations.ts) menjadi section **"The Process"** berbasis *pinned full-screen video scroll-storytelling* (`/aboutsection.mp4`, `100vw × 100vh`, overlay gelap, auto-hide `Navbar` saat pinned via `useChromeVisibility`, GSAP `ScrollTrigger` `pin: true`, `end: "+=450%"`, `gsap.context()`): intro **"The Process"** + `SCROLL` (`0–15%`), morph scale-down ke pojok kiri atas + counter `1 — 4` (`15–25%`), transisi 4 tahap (`[ RESEARCH ]`, `[ DIRECTION ]`, `[ BUILD ]`, `[ LAUNCH ]`) dengan odometer vertical mask slide, progressive line fill (`25% → 50% → 75% → 100%`), staggered deliverables reveal (`25–95%`), dan natural exit (`95–100%`).
  - Memperbarui [CreativeSection/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/CreativeSection/index.tsx) dengan [card-deal.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/card-deal.tsx) & [card-deal.demo.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/card-deal.demo.tsx) (Swiss Monochrome `#141414` / `#FAFAFA`, judul **CREATIVE PLAYGROUND**, card interaktif **GAME** & **3D** menuju `/creative/game` dan `/creative/3d`, animasi 3D paper-deal curl saat scroll, serta fallback statis pada `prefers-reduced-motion`).
  - Mengintegrasikan [string-tie-footer.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/string-tie-footer.tsx), [string-tie-cord.ts](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/string-tie-cord.ts), dan [string-tie-footer.demo.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/components/ui/string-tie-footer.demo.tsx) ke [Footer.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/app/Footer.tsx): palet **Swiss Monochrome** (`#FAFAFA`, `#0A0A0A`, `#262626`, `#8A8A8A`, grommet baja monokrom), simulasi fisika tali interaktif, dan sinkron penuh ke data `Profile` dari backend (`/api/profile`).
  - Rebuild section Creative: menghapus `CardDeal` (`card-deal.tsx`, `card-deal.demo.tsx`, `components/CreativeSection.tsx`) dan mengganti [CreativeSection/index.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/CreativeSection/index.tsx) dengan [ExposureCarousel.tsx](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/CreativeSection/ExposureCarousel.tsx) + [creativeItems.ts](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/sections/CreativeSection/creativeItems.ts) (WebGL2 long-exposure photo carousel 1:1 referensi HTML, 6 item `GAME` & `3D` dengan canvas placeholder 4:5, custom pill cursor, radial overlay -> `useNavigate`, serta fallback scroll horizontal untuk non-WebGL2 / `prefers-reduced-motion`). Menambah 6 dummy `CreativeItem` + 6 WebP 4:5 placeholder di [seed.ts](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/server/src/scripts/seed.ts) dan hook `useCreativeItems()` di [api.ts](file:///c:/Users/ASUS/Desktop/dwiscript.my.id/client/src/features/landing/api.ts).
- Menunggu review visual Owner atau lanjut ke **Stage 3 — Phase 8 (Polish: custom cursor, SEO/OG/JSON-LD, sitemap, perf budget)**.
