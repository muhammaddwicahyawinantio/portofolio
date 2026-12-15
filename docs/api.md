# REST & SSE API Contract — portofoliodwi

**Base URL (Dev):** `http://localhost:5000/api`  
**Base URL (Prod):** `https://<domain>/api`  
**Format:** JSON (`Content-Type: application/json`), kecuali upload (`multipart/form-data`) dan chatbot stream (`text/event-stream`).

---

## 1. Konvensi Umum

### 1.1 Response Envelope
Semua endpoint JSON mengembalikan struktur seragam:

```json
// Sukses (Single / List)
{
  "data": { "...": "..." },
  "meta": { "page": 1, "limit": 10, "total": 24, "totalPages": 3 },
  "error": null
}

// Error
{
  "data": null,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request payload",
    "details": [{ "path": "email", "message": "Invalid email address" }]
  }
}
```
*Field `meta` hanya disertakan pada endpoint list yang dipaginasi.*

### 1.2 Pagination, Filtering & Sorting (Standar List Admin & Publik)
- `page` (default `1`, min `1`)
- `limit` (default `10`, max `50`)
- `q` (search string opsional)
- `status` (mis. `published | draft | all`)
- `sort` (mis. `order:asc`, `createdAt:desc`, `year:desc`)

### 1.3 Status Codes & Error Codes
| HTTP | Error Code | Kapan Dipakai |
|---|---|---|
| `200` | — | GET / PATCH / PUT / DELETE sukses |
| `201` | — | POST membuat resource baru |
| `400` | `VALIDATION_ERROR` / `INVALID_ID` / `INVALID_UPLOAD` | Input gagal validasi Zod / ObjectId / file |
| `401` | `UNAUTHORIZED` | Belum login atau cookie JWT invalid/expired |
| `403` | `FORBIDDEN` | Origin tidak sah / akses ditolak |
| `404` | `NOT_FOUND` | Resource / slug tidak ditemukan |
| `409` | `CONFLICT` / `SLOT_UNAVAILABLE` | Slug duplikat atau slot booking sudah terambil |
| `429` | `RATE_LIMITED` | Melebihi batas rate limit |
| `500` | `INTERNAL_ERROR` | Kesalahan server tak terduga |

### 1.4 Autentikasi & Rate Limits
- **Auth:** Cookie `pdwi_session` (`httpOnly`, `SameSite=Lax`). Semua endpoint `/api/admin/*` dan `GET /api/auth/me` memerlukan cookie valid.
- **Rate Limits (per IP):**
  - Global `/api/*`: `120 req / menit`
  - `POST /api/auth/login`: `5 req / 15 menit`
  - `POST /api/contact` & `POST /api/bookings`: `5 req / 15 menit`
  - `POST /api/chat`: `15 req / 10 menit`

---

## 2. Health Check

### `GET /api/health`
- **Auth:** Public
- **Response `200`:**
  ```json
  { "data": { "status": "ok", "db": "connected", "uptime": 142.5 }, "error": null }
  ```

---

## 3. Public Endpoints

### 3.1 `GET /api/profile`
Mengambil profil publik Dwi (singleton).
- **Auth:** Public
- **Response `200`:** `{ "data": { "fullName": "...", "headline": "...", "subheadline": "...", "bioShort": "...", "bioParagraphs": [...], "location": "Banjarmasin, ID", "timezone": "Asia/Makassar", "openForWork": true, "availabilityLabel": "...", "email": "...", "avatar": { "url": "...", "alt": "..." }, "socials": [...] }, "error": null }`
- **Errors:** `404 NOT_FOUND` (jika seed belum dijalankan).

### 3.2 `GET /api/projects`
Daftar proyek `status: "published"`.
- **Auth:** Public
- **Query:** `category` (`web-app | landing | 3d | dashboard | other`), `featured` (`true | false`), `q` (search), `page`, `limit`, `sort` (default `order:asc`).
- **Response `200`:** `{ "data": [{ "_id": "...", "title": "...", "slug": "...", "summary": "...", "category": "web-app", "cover": { "url": "...", "alt": "..." }, "tags": [...], "stack": [...], "year": 2026, "role": "...", "featured": true, "order": 1 }], "meta": { "page": 1, "limit": 20, "total": 6, "totalPages": 1 }, "error": null }`

### 3.3 `GET /api/projects/:slug`
Detail 1 proyek `published` beserta referensi proyek berikutnya (`nextProject`).
- **Auth:** Public
- **Response `200`:** `{ "data": { "project": { "...full project + gallery[]" }, "nextProject": { "title": "...", "slug": "...", "year": 2025 } }, "error": null }`
- **Errors:** `404 NOT_FOUND`.

### 3.3a `GET /api/works`
Daftar karya `published: true` urut `order:asc` untuk `/works` (Infinite Vertical Slider) dan section `Latest Works` di Landing.
- **Auth:** Public
- **Query:** `featured` (`true` opsional), `limit` (opsional, mis. `5` untuk Landing).
- **Response `200`:** `{ "data": [{ "_id": "...", "title": "MOSH MADNESS", "slug": "mosh-madness", "category": "E-commerce", "year": "2026", "shortDescription": "...", "description": "...", "image": { "url": "...", "width": 1800, "height": 1125, "alt": "..." }, "tone": "#cfcfcf", "stack": ["Next.js", "Tailwind CSS"], "liveUrl": "...", "repoUrl": "", "featured": true, "published": true, "order": 0 }], "error": null }`

### 3.3b `GET /api/works/:slug`
Detail 1 karya `published: true` untuk deep-link overlay `/works/:slug`.
- **Auth:** Public
- **Response `200`:** `{ "data": { "...full work document" }, "error": null }`
- **Errors:** `404 NOT_FOUND`.

### 3.4 `GET /api/experiences`
Daftar pengalaman kerja `published` urut `order:asc`.
- **Auth:** Public
- **Response `200`:** `{ "data": [{ "_id": "...", "role": "...", "company": "...", "periodLabel": "...", "summary": "...", "description": "...", "stack": [...] }], "error": null }`

### 3.5 `GET /api/education`
Daftar pendidikan & organisasi `published` urut `order:asc`.
- **Auth:** Public
- **Response `200`:** `{ "data": [{ "_id": "...", "institution": "...", "title": "...", "kind": "degree", "periodLabel": "...", "description": "..." }], "error": null }`

### 3.6 `GET /api/skills`
Daftar skill urut `group:asc, order:asc`.
- **Auth:** Public
- **Query:** `marquee` (`true` opsional untuk marquee landing).
- **Response `200`:** `{ "data": [{ "_id": "...", "name": "React", "group": "frontend", "level": "core", "icon": "react", "showInMarquee": true }], "error": null }`

### 3.7 `GET /api/creative`
Daftar item kreatif `published` urut `order:asc` (dengan in-memory TTL cache 60s & `Cache-Control: public, max-age=60, stale-while-revalidate=300`, otomatis diinvalidasi saat mutasi `/api/admin/creative`).
- **Auth:** Public
- **Response `200`:** `{ "data": [{ "_id": "...", "title": "Sniper Scope", "slug": "sniper-scope", "kind": "game", "summary": "Interactive rifle scope simulation", "routePath": "/game?play=sniper-scope", "thumbnailUrl": "/game-thumbs/thumbnail-snipergame.png", "coverMediaId": null }], "error": null }`

### 3.7a `GET /api/games`
Katalog metadata 3 game interaktif (`Sniper Scope`, `Studio Run`, `The Brave Knight`) beserta path thumbnail & endpoint bundle terenkripsi (`Cache-Control: public, max-age=300, stale-while-revalidate=600`).
- **Auth:** Public
- **Response `200`:** `{ "data": [{ "id": "sniper-scope", "title": "Sniper Scope", "slug": "sniper-scope", "category": "Shooter", "runtime": "sniper-canvas", "thumbnailUrl": "/game-thumbs/thumbnail-snipergame.png", "routePath": "/game?play=sniper-scope", "order": 1 }, ...], "error": null }`

### 3.7b `GET /api/games/:slug/bundle`
Endpoint streaming binary terenkripsi XOR (`X-Payload-Seed`, `Cache-Control: private, no-store`) untuk aset game WebGL2. Menolak akses langsung dari browser (`Sec-Fetch-Dest: document`) dan mewajibkan header `X-Game-Client: dwiscript-stage`.

### 3.8 `GET /api/availability`
Mengambil slot 30 menit yang tersedia pada tanggal tertentu (WITA).
- **Auth:** Public
- **Query (wajib):** `date=YYYY-MM-DD` (tanggal dalam WITA `Asia/Makassar`).
- **Response `200`:**
  ```json
  {
    "data": {
      "date": "2026-12-10",
      "timezone": "Asia/Makassar",
      "slotDurationMin": 30,
      "slots": [
        { "start": "2026-12-10T01:00:00.000Z", "end": "2026-12-10T01:30:00.000Z", "labelWita": "09:00", "available": true },
        { "start": "2026-12-10T01:30:00.000Z", "end": "2026-12-10T02:00:00.000Z", "labelWita": "09:30", "available": false }
      ]
    },
    "error": null
  }
  ```
- **Errors:** `400 VALIDATION_ERROR` (format tanggal salah atau di luar `maxDaysAhead`).

### 3.9 `POST /api/bookings`
Membuat booking meeting 30 menit + mengirim email konfirmasi & `.ics`.
- **Auth:** Public (Rate limited: 5 / 15m)
- **Body Schema:**
  ```json
  {
    "start": "2026-12-10T02:00:00.000Z",
    "visitorTimezone": "Asia/Singapore",
    "name": "Raka Pratama",
    "email": "raka@company.co",
    "topic": "Diskusi arsitektur web app"
  }
  ```
- **Response `201`:**
  ```json
  {
    "data": {
      "_id": "...",
      "start": "2026-12-10T02:00:00.000Z",
      "end": "2026-12-10T02:30:00.000Z",
      "visitorTimezone": "Asia/Singapore",
      "status": "pending"
    },
    "error": null
  }
  ```
- **Errors:** `400 VALIDATION_ERROR`, `409 SLOT_UNAVAILABLE` (slot sudah terambil / diblokir), `429 RATE_LIMITED`.

### 3.10 `POST /api/contact`
Mengirim pesan dari form Contact.
- **Auth:** Public (Rate limited: 5 / 15m)
- **Body Schema:**
  ```json
  {
    "name": "Raka Pratama",
    "email": "raka@company.co",
    "subject": "Project Inquiry",
    "body": "Halo Dwi, kami sedang mencari full-stack developer untuk proyek Q2."
  }
  ```
- **Response `201`:** `{ "data": { "_id": "...", "status": "new", "createdAt": "..." }, "error": null }`
- **Errors:** `400 VALIDATION_ERROR`, `429 RATE_LIMITED`.

### 3.11 `POST /api/chat` (SSE Streaming)
AI Chatbot mengenai portfolio M. Dwi Cahya Winantio.
- **Auth:** Public (Rate limited: 15 / 10m)
- **Request Headers:** `Content-Type: application/json`, `Accept: text/event-stream`
- **Body Schema:**
  ```json
  {
    "sessionId": "550e8400-e29b-41d4-a716-446655440000",
    "message": "Stack apa saja yang dikuasai Dwi?",
    "history": [
      { "role": "user", "content": "..." },
      { "role": "assistant", "content": "..." }
    ]
  }
  ```
  *Batasan:* `message` 1–500 karakter; `history` opsional, max 6 pesan terakhir (masing-masing max 1000 karakter).
- **Response Headers (`200`):**
  - `Content-Type: text/event-stream; charset=utf-8`
  - `Cache-Control: no-cache, no-transform`
  - `Connection: keep-alive`
- **SSE Event Contract:**
  ```text
  event: meta
  data: {"sessionId":"550e8400-...","sources":["profile","skills"]}

  event: token
  data: {"text":"Dwi "}

  event: token
  data: {"text":"berfokus pada React, Laravel, dan Node.js..."}

  event: done
  data: {"latencyMs":842,"flaggedGuardrail":false}
  ```
  Jika terjadi error di tengah stream:
  ```text
  event: error
  data: {"code":"LLM_UNAVAILABLE","message":"Asisten sedang sibuk. Silakan hubungi via halaman Contact."}
  ```
- **Errors sebelum stream dimulai:** `400 VALIDATION_ERROR`, `429 RATE_LIMITED`.

---

## 4. Auth Endpoints

### 4.1 `POST /api/auth/login`
- **Auth:** Public (Rate limited: 5 / 15m)
- **Body:** `{ "email": "admin@...", "password": "..." }`
- **Response `200`:** Set cookie `pdwi_session` (`httpOnly`), body `{ "data": { "user": { "_id": "...", "email": "...", "name": "...", "role": "owner" } }, "error": null }`.
- **Errors:** `400 VALIDATION_ERROR`, `401 INVALID_CREDENTIALS`, `429 RATE_LIMITED`.

### 4.2 `POST /api/auth/logout`
- **Auth:** Admin cookie
- **Response `200`:** Clear cookie `pdwi_session`, body `{ "data": { "loggedOut": true }, "error": null }`.

### 4.3 `GET /api/auth/me`
- **Auth:** Admin cookie
- **Response `200`:** `{ "data": { "user": { "_id": "...", "email": "...", "name": "...", "role": "owner", "lastLoginAt": "..." } }, "error": null }`.
- **Errors:** `401 UNAUTHORIZED`.

---

## 5. Admin Endpoints (`/api/admin/*`)

**Semua endpoint di bawah ini wajib memiliki cookie `pdwi_session` valid (`401 UNAUTHORIZED` jika tidak) dan melewati pemeriksaan Origin pada mutasi.**

### 5.1 Dashboard Overview
| Method | Path | Deskripsi | Response `200` |
|---|---|---|---|
| `GET` | `/api/admin/overview` | Statistik 4 kartu header admin | `{ data: { totalProjects, unreadMessages, pendingBookings, chatsThisWeek } }` |

### 5.2 Projects (`/api/admin/projects`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/projects` | `page`, `limit`, `q`, `status`, `category`, `sort` | `200` list + `meta` | `401` |
| `GET` | `/api/admin/projects/:id` | — | `200` project detail | `400`, `404` |
| `POST` | `/api/admin/projects` | `{ title, slug?, summary, content?, category, coverMediaId?, galleryMediaIds?, tags?, stack?, year, role?, links?, order?, featured?, status? }` | `201` created project | `400`, `409` (slug) |
| `PATCH` | `/api/admin/projects/:id` | Partial update fields di atas | `200` updated project | `400`, `404`, `409` |
| `DELETE` | `/api/admin/projects/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.3 Experiences (`/api/admin/experiences`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/experiences` | `page`, `limit`, `q`, `status` | `200` list + `meta` | `401` |
| `POST` | `/api/admin/experiences` | `{ role, company, location?, periodLabel, startDate?, endDate?, isCurrent?, summary, description?, stack?, order?, status? }` | `201` created | `400` |
| `PATCH` | `/api/admin/experiences/:id` | Partial update | `200` updated | `400`, `404` |
| `DELETE` | `/api/admin/experiences/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.4 Education (`/api/admin/education`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/education` | `page`, `limit`, `q` | `200` list + `meta` | `401` |
| `POST` | `/api/admin/education` | `{ institution, title, kind, periodLabel, description?, order?, status? }` | `201` created | `400` |
| `PATCH` | `/api/admin/education/:id` | Partial update | `200` updated | `400`, `404` |
| `DELETE` | `/api/admin/education/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.5 Skills (`/api/admin/skills`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/skills` | `group`, `q` | `200` list | `401` |
| `POST` | `/api/admin/skills` | `{ name, group, level?, icon?, order?, showInMarquee? }` | `201` created | `400`, `409` |
| `PATCH` | `/api/admin/skills/:id` | Partial update | `200` updated | `400`, `404`, `409` |
| `DELETE` | `/api/admin/skills/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.6 Profile (`/api/admin/profile`)
| Method | Path | Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/profile` | — | `200` profile singleton | `401` |
| `PUT` | `/api/admin/profile` | `{ fullName, headline, subheadline?, bioShort?, bioParagraphs?, location, timezone, openForWork, availabilityLabel?, email, avatarMediaId?, socials? }` | `200` updated profile | `400` |

### 5.7 Creative Items (`/api/admin/creative`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/creative` | `page`, `limit`, `kind` | `200` list + `meta` | `401` |
| `POST` | `/api/admin/creative` | `{ title, slug?, kind, summary?, routePath, thumbnailUrl?, coverMediaId?, order?, status? }` | `201` created | `400`, `409` |
| `PATCH` | `/api/admin/creative/:id` | Partial update | `200` updated | `400`, `404`, `409` |
| `DELETE` | `/api/admin/creative/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.8 Messages Inbox (`/api/admin/messages`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/messages` | `page`, `limit`, `q`, `status`, `isRead` | `200` list + `meta` | `401` |
| `PATCH` | `/api/admin/messages/:id` | `{ isRead?, status? }` (`new \| replied \| archived`) | `200` updated | `400`, `404` |
| `DELETE` | `/api/admin/messages/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.9 Bookings (`/api/admin/bookings`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/bookings` | `page`, `limit`, `status`, `from`, `to` | `200` list + `meta` | `401` |
| `PATCH` | `/api/admin/bookings/:id` | `{ status, meetingUrl?, adminNote? }` — memicu email konfirmasi/penolakan + `.ics` | `200` updated booking | `400`, `404` |
| `DELETE` | `/api/admin/bookings/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.10 Availability (`/api/admin/availability`)
| Method | Path | Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/availability` | — | `200` availability singleton | `401` |
| `PUT` | `/api/admin/availability` | `{ timezone, slotDurationMin, bufferMin, maxDaysAhead, weeklyRules[], blockedDates[] }` | `200` updated availability | `400` |

### 5.11 Chatbot Knowledge (`/api/admin/knowledge`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/knowledge` | `page`, `limit`, `q`, `category`, `isActive` | `200` list + `meta` | `401` |
| `POST` | `/api/admin/knowledge` | `{ title, category, content, tags?, isActive? }` | `201` created | `400` |
| `PATCH` | `/api/admin/knowledge/:id` | Partial update | `200` updated | `400`, `404` |
| `DELETE` | `/api/admin/knowledge/:id` | — | `200` `{ deleted: true }` | `400`, `404` |

### 5.12 Chatbot Logs (`/api/admin/chatlogs`)
| Method | Path | Query | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/chatlogs` | `page`, `limit`, `q`, `flaggedGuardrail` | `200` list + `meta` | `401` |
| `DELETE` | `/api/admin/chatlogs/:id` | — | `200` `{ deleted: true }` | `400`, `404` |
| `DELETE` | `/api/admin/chatlogs` | `?before=ISO_DATE` (opsional, hapus bulk) | `200` `{ deletedCount }` | `400` |

### 5.13 Media Library (`/api/admin/media`)
| Method | Path | Content-Type / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/media` | `page`, `limit`, `q` | `200` list + `meta` | `401` |
| `POST` | `/api/admin/media` | `multipart/form-data`: `file` (image ≤ 5MB), `alt?` | `201` `{ _id, url, width, height, sizeBytes, alt }` | `400 INVALID_UPLOAD` |
| `PATCH` | `/api/admin/media/:id` | `{ alt }` | `200` updated | `400`, `404` |
| `DELETE` | `/api/admin/media/:id` | Hapus dari storage & DB (tolak/peringatkan jika masih dipakai? hapus file + null-kan referensi) | `200` `{ deleted: true }` | `400`, `404` |

### 5.14 Works Slider CMS (`/api/admin/works`)
| Method | Path | Query / Body | Response | Errors |
|---|---|---|---|---|
| `GET` | `/api/admin/works` | `q`, `category` | `200` list sorted `order:asc` | `401` |
| `POST` | `/api/admin/works` | `{ title, slug?, category, year, shortDescription?, description?, image, tone?, stack?, liveUrl?, repoUrl?, featured?, published?, order? }` | `201` created | `400`, `409` |
| `PUT` | `/api/admin/works/:id` | Full/partial update work; hapus file lokal lama jika `image.url` diganti | `200` updated | `400`, `404`, `409` |
| `DELETE` | `/api/admin/works/:id` | Hapus work & file gambar lokal jika ada | `200` `{ deleted: true }` | `400`, `404` |
| `PATCH` | `/api/admin/works/reorder` | `[{ id, order }]` | `200` updated list | `400` |
| `PATCH` | `/api/admin/works/:id/publish` | `{ published }` | `200` updated work | `400`, `404` |
| `POST` | `/api/admin/works/upload` | `multipart/form-data`: `file` (JPG/PNG/WebP ≤ 5MB) | `201` `{ url, publicId, width, height, alt }` | `400 INVALID_UPLOAD` |
