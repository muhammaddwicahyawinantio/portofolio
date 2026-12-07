# portofoliodwi

Portfolio personal full-stack developer **M. Dwi Cahya Winantio** (Banjarmasin, Indonesia) dengan estetika **Swiss Monochrome Editorial**, AI Chatbot berbasis MongoDB, booking meeting timezone-aware (WITA), dan Admin Dashboard full CRUD.

## Stack

- **Frontend (`client/`):** React (Vite), React Router, Tailwind CSS v4 (design tokens), TanStack Query, React Hook Form + Zod, GSAP + ScrollTrigger, Lenis, Three.js (`@react-three/fiber`, `@react-three/drei`), Vanilla JS `<canvas>`
- **Backend (`server/`):** Node.js (ESM), Express, Mongoose (MongoDB), Zod, `bcryptjs`, JWT (`httpOnly` cookie), `helmet`, `cors`, `express-rate-limit`, `multer` + `sharp` (WebP), `nodemailer` + `ics`, `luxon`, `pino`
- **Testing:** Vitest, Supertest, `mongodb-memory-server`, React Testing Library, Playwright + `@axe-core/playwright`

## Prasyarat

- Node.js ≥ 20
- npm ≥ 10
- MongoDB (lokal via Docker/Compass atau MongoDB Atlas)

## Menjalankan Lokal

1. Salin file environment:
   ```powershell
   Copy-Item server/.env.example server/.env
   Copy-Item client/.env.example client/.env
   ```
2. Jalankan MongoDB lokal (opsi Docker):
   ```powershell
   docker run -d --name portofoliodwi-mongo -p 27017:27017 -v portofoliodwi_mongo_data:/data/db mongo:7
   ```
3. Install dependencies & jalankan dev server:
   ```powershell
   npm install
   npm run dev
   ```
   - Client: `http://localhost:5173`
   - Server API: `http://localhost:5000/api/health`

## Scripts

| Command | Keterangan |
|---|---|
| `npm run dev` | Jalankan `client` dan `server` bersamaan |
| `npm run build` | Build produksi `client` |
| `npm run lint` | Cek ESLint di seluruh workspace |
| `npm run format` | Format kode dengan Prettier |
| `npm run test` | Jalankan unit & integration tests (Vitest) |
| `npm run test:e2e` | Jalankan Playwright smoke + axe a11y checks |
| `npm run seed` | Jalankan idempotent MongoDB seed |

## Dokumentasi

- [PRD & Design Audit](docs/prd.md)
- [ERD](docs/erd.md)
- [Database Design](docs/database.md)
- [Backend Architecture](docs/backend.md)
- [API Contract](docs/api.md)
- [Project Progress](docs/progress.md)
