# Project Progress — portofoliodwi

**Terakhir diperbarui:** 7 Desember 2026  
**Stage aktif:** Stage 3 — Phase 7 selesai; menunggu instruksi Owner ("Lanjut Phase 8").

---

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
- [x] **Phase 3:** Landing (`/`) — Preloader (skip on repeat/reduced-motion), Hero 3D MacBook R3F (lazy-loaded + scroll-scrubbed zoom + static fallback poster), Parallax Statement (4 frames), Dark Horizontal Projects Track (pinned desktop + swipe mobile), Tech Stack Marquee, AI Teaser + CTA, Vitest/RTL tests ✓
- [x] **Phase 4:** `/about` (Self Card, Biography scroll reveal, Experience accordion timeline, Education cards, grouped Tech Stack), `/works` (filter kategori + Grid masonry/List toggle), `/works/:slug` (hero cover, metadata, case study, gallery, Next Project, 404), Vitest/RTL tests ✓
- [x] **Phase 5:** `/contact` + Booking engine (kalender WITA `Asia/Makassar`, konversi zona pengunjung otomatis, slot 30 menit, anti double-booking `409`, form contact dengan Subject, email konfirmasi + `.ics` via `nodemailer` + `ics`, email update saat admin approve/decline), unit & component tests ✓
- [x] **Phase 6:** Creative — dropdown navbar, lazy `/creative/game` (`Vector Dodge` vanilla JS `<canvas>` 60fps, keyboard + touch + localStorage high score), lazy `/creative/3d` (`Sculpt Study` Three.js + OrbitControls + toggle LOW/HIGH/WIRE + WebGL fallback), Vitest/RTL tests ✓
- [x] **Phase 7:** AI Chatbot — `POST /api/chat` SSE streaming (`meta`/`token`/`done`/`error`), MongoDB `$text` retrieval (`Profile`, `Project`, `Experience`, `Education`, `Skill`, `KnowledgeDoc`), guardrails anti-halusinasi & prompt injection (ID/EN), LLM adapter (`gemini`/`openai`/`openrouter` + grounded fallback), anonymous `ChatLog`, global floating `ChatWidget`, Landing AI teaser live SSE, server & client tests ✓
- [ ] **Phase 8:** Polish (cursor, 404, a11y axe, SEO/OG/JSON-LD/sitemap, prerender, perf budget)
- [ ] **Phase 9:** Deploy docs (VPS/Railway), `README.md`, `.env.example`, final report

---

## 2. Keputusan Teknis yang Sudah Ditetapkan

1. **Bahasa kode:** Plain JavaScript (ES Modules) di `client/` dan `server/`, tanpa TypeScript.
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

Phase 7 selesai. Menunggu Owner menulis **"Lanjut Phase 8"** untuk memulai **Phase 8 (Polish: custom cursor, 404, a11y audit, SEO/OG/JSON-LD/sitemap, prerender, perf budget)**.
