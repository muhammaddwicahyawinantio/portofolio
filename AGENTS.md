# AGENTS.md — portofoliodwi

Project rules for AI coding agents working in this repository.

## 1. Workflow & Session Protocol
- **Read `docs/` first** before coding: start with `docs/progress.md`, then read only the relevant docs (`docs/prd.md`, `docs/erd.md`, `docs/database.md`, `docs/backend.md`, `docs/api.md`) and relevant `designstitch/*` folders.
- **Update `docs/progress.md`** after every completed task or phase (done items, decisions, known gaps, next step).
- **Keep docs in sync:** if implementation diverges from a doc (`api.md`, `database.md`, `backend.md`, `prd.md`), update the doc in the same commit.
- **Never touch `designstitch/`** — it is read-only visual reference. Do not paste Stitch HTML directly into the app or hot-link its remote URLs.
- **Hard stops:** finish the requested stage/phase, run all quality gates, report concisely in casual Bahasa Indonesia, and stop for user approval.
- **Never fabricate content:** no invented client names, metrics, testimonials, or credentials.

## 2. Stack & Environment
- **OS/Shell:** Windows PowerShell. All npm scripts must be cross-platform (no bash-only syntax).
- **Language:** **TypeScript (ES Modules)** on both `client/` (`.tsx` / `.ts`) and `server/` (`.ts`). Use `strict: true`.
- **Monorepo:** npm workspaces (`client`, `server`).
- **Frontend:** React (Vite), React Router, Tailwind CSS v4 (from design tokens), TanStack Query, React Hook Form + Zod, GSAP + ScrollTrigger, Lenis, Three.js (`@react-three/fiber`, `@react-three/drei`), vanilla JS `<canvas>` for `/creative/game`.
- **Backend:** Node.js, Express, Mongoose (MongoDB), Zod, `bcryptjs`, JWT (`httpOnly` cookie), `helmet`, `cors`, `express-rate-limit`, `multer` + `sharp` (WebP), `nodemailer` + `ics`, `luxon`, `pino`.

## 3. Folder Conventions
- `client/src/app/` — router, providers, layouts.
- `client/src/components/ui/` — shared monochrome UI primitives.
- `client/src/features/<feature>/` — feature-scoped components, hooks, and API calls (`landing`, `about`, `works`, `contact`, `creative`, `chat`, `admin`).
- `client/src/lib/` — shared utilities (API client, single `motion.js` for Lenis + GSAP, reduced-motion helper, SEO).
- `server/src/` — strict layering: `routes/` → `controllers/` → `services/` → `models/`, plus `config/`, `middleware/`, `validators/`, `utils/`.

## 4. Design System Guardrails (Swiss Monochrome Editorial)
- Strict monochrome tokens only (`#FAFAFA`, `#FFFFFF`, `#E6E6E6`, `#CFCFCF`, `#8A8A8A`, `#4A4A4A`, `#0A0A0A`, `#141414`, `#262626`).
- Zero accent hues, zero gradients, zero neon glows, zero glassmorphism (`backdrop-blur`), no heavy drop shadows.
- Fonts: `Inter Tight` (display/headline), `Inter` (body/label), `JetBrains Mono` (metadata/counters).
- Animate only `transform` and `opacity`; always honor `prefers-reduced-motion`; always dispose GSAP ScrollTriggers, event listeners, and Three.js/WebGL resources on unmount.
- Lazy-load 3D and game routes; provide static fallbacks when WebGL is unavailable or on low-power devices.

## 5. Clean-Code & Security Rules
- Small, single-purpose components and functions; no duplicated logic; no dead code; no magic numbers.
- No business logic inside Express routes or React view components (delegate to services/hooks).
- Validate all inputs with Zod; return consistent `{ data, error }` JSON envelopes.
- **Never commit secrets** (`.env*`, API keys, credentials) and never print secrets in logs or chat.
- Accessibility from the start: semantic landmarks, visible focus rings, full keyboard navigation, WCAG AA contrast, proper ARIA attributes.
- Write meaningful tests for every feature (Vitest + Supertest + `mongodb-memory-server` on server; Vitest/RTL + Playwright + axe on client).
- Conventional commits (`feat:`, `fix:`, `chore:`, `docs:`, `refactor:`, `test:`), small logical commits.

## 6. Standard Commands (available after Stage 2)
- `npm run dev` — run client + server concurrently
- `npm run build` — production build (client + server)
- `npm run typecheck` — TypeScript check (`tsc --noEmit`) across workspaces
- `npm run lint` — ESLint across workspaces
- `npm run format` — Prettier
- `npm run test` — unit & integration tests (Vitest)
- `npm run test:e2e` — Playwright smoke + axe a11y checks
- `npm run seed` — idempotent MongoDB seed
