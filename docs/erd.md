# Entity Relationship Diagram (ERD) — portofoliodwi

Dokumen ini memetakan seluruh 13 koleksi MongoDB untuk **portofoliodwi**, relasi antar entitas, kardinalitas, serta keputusan *embed vs reference*.

---

## 1. Mermaid ERD

```mermaid
erDiagram
    USER {
        ObjectId _id PK
        string email UK
        string passwordHash
        string name
        string role
        Date lastLoginAt
        Date createdAt
        Date updatedAt
    }

    PROFILE {
        ObjectId _id PK
        string singletonKey UK
        string fullName
        string headline
        string subheadline
        string bioShort
        string[] bioParagraphs
        string location
        string timezone
        boolean openForWork
        string availabilityLabel
        string email
        ObjectId avatarMediaId FK
        object[] socials
        Date updatedAt
    }

    MEDIA {
        ObjectId _id PK
        string filename
        string originalName
        string mimeType
        number sizeBytes
        number width
        number height
        string url
        string storageKey UK
        string provider
        string alt
        ObjectId uploadedBy FK
        Date createdAt
    }

    PROJECT {
        ObjectId _id PK
        string title
        string slug UK
        string summary
        string content
        string category
        ObjectId coverMediaId FK
        ObjectId[] galleryMediaIds FK
        string[] tags
        string[] stack
        number year
        string role
        object links
        number order
        boolean featured
        string status
        Date createdAt
        Date updatedAt
    }

    EXPERIENCE {
        ObjectId _id PK
        string role
        string company
        string location
        string periodLabel
        Date startDate
        Date endDate
        boolean isCurrent
        string summary
        string description
        string[] stack
        number order
        string status
        Date createdAt
        Date updatedAt
    }

    EDUCATION {
        ObjectId _id PK
        string institution
        string title
        string kind
        string periodLabel
        string description
        number order
        string status
        Date createdAt
        Date updatedAt
    }

    SKILL {
        ObjectId _id PK
        string name
        string group
        string level
        string icon
        number order
        boolean showInMarquee
        Date createdAt
        Date updatedAt
    }

    CREATIVE_ITEM {
        ObjectId _id PK
        string title
        string slug UK
        string kind
        string summary
        string routePath
        ObjectId coverMediaId FK
        number order
        string status
        Date createdAt
        Date updatedAt
    }

    MESSAGE {
        ObjectId _id PK
        string name
        string email
        string subject
        string body
        boolean isRead
        string status
        string ipHash
        Date createdAt
        Date updatedAt
    }

    AVAILABILITY {
        ObjectId _id PK
        string singletonKey UK
        string timezone
        number slotDurationMin
        number bufferMin
        number maxDaysAhead
        object[] weeklyRules
        string[] blockedDates
        Date updatedAt
    }

    BOOKING {
        ObjectId _id PK
        Date start UK
        Date end
        string visitorTimezone
        string name
        string email
        string topic
        string status
        string meetingUrl
        string adminNote
        Date createdAt
        Date updatedAt
    }

    KNOWLEDGE_DOC {
        ObjectId _id PK
        string title
        string category
        string content
        string[] tags
        boolean isActive
        Date createdAt
        Date updatedAt
    }

    CHAT_LOG {
        ObjectId _id PK
        string sessionId
        string visitorLang
        string userMessage
        string assistantReply
        string[] retrievedSources
        boolean flaggedGuardrail
        number latencyMs
        Date createdAt
    }

    WORK {
        ObjectId _id PK
        string title
        string slug UK
        string category
        string year
        string shortDescription
        string description
        object image
        string tone
        string[] stack
        string liveUrl
        string repoUrl
        boolean featured
        boolean published
        number order
        Date createdAt
        Date updatedAt
    }

    USER ||--o{ MEDIA : "uploads"
    MEDIA ||--o| PROFILE : "avatar"
    MEDIA ||--o{ PROJECT : "cover / gallery"
    MEDIA ||--o{ CREATIVE_ITEM : "cover"
    AVAILABILITY ||--o{ BOOKING : "governs slots for"
```

---

## 2. Ringkasan Relasi & Kardinalitas

| Relasi | Kardinalitas | Keterangan |
|---|---|---|
| `USER` → `MEDIA` | `1 : 0..N` | Owner mengunggah aset gambar ke Media Library (`uploadedBy`). |
| `MEDIA` → `PROFILE` | `1 : 0..1` | `Profile` mereferensikan 1 dokumen `Media` sebagai `avatarMediaId` (opsional). |
| `MEDIA` → `PROJECT` | `1 : 0..N` | Satu aset media dapat menjadi cover atau item galeri di `Project`. |
| `MEDIA` → `CREATIVE_ITEM` | `1 : 0..N` | Cover preview untuk item kreatif. |
| `AVAILABILITY` → `BOOKING` | `1 : 0..N` | Relasi logis (tanpa FK keras): aturan jam kerja & `blockedDates` pada singleton `Availability` memvalidasi pembuatan `Booking`. |
| Koleksi Independen | — | `EXPERIENCE`, `EDUCATION`, `SKILL`, `MESSAGE`, `KNOWLEDGE_DOC`, `CHAT_LOG` berdiri sendiri tanpa join berat. |

---

## 3. Keputusan Embed vs Reference

1. **Reference (`ObjectId`) ke `Media`:**
   - `Profile.avatarMediaId`, `Project.coverMediaId`, `Project.galleryMediaIds[]`, dan `CreativeItem.coverMediaId` menggunakan **reference** ke koleksi `media` (ditambah `populate` saat query).
   - *Alasan:* Aset bisa dikelola terpusat di Admin Media Library, alt text/URL tetap konsisten jika diperbarui, dan mencegah duplikasi metadata file.
2. **Embed untuk sub-dokumen terbatas (bounded arrays/objects):**
   - `Profile.socials[]` (`{ label, url, icon }`), `Project.links` (`{ live, repo }`), `Availability.weeklyRules[]` (`{ dayOfWeek, enabled, startTime, endTime }`), dan `Availability.blockedDates[]` (`YYYY-MM-DD`) di-**embed** langsung.
   - *Alasan:* Ukuran kecil, selalu dibaca utuh bersama parent, tidak pernah di-query secara terpisah.
3. **Singleton Document Pattern (`Profile` & `Availability`):**
   - Kedua koleksi memakai `singletonKey: "default"` dengan unique index sehingga hanya ada tepat 1 dokumen konfigurasi aktif dan bisa di-upsert secara atomik.
4. **Flat `ChatLog` (per turn, bukan array tak terbatas):**
   - Setiap pasang pesan user–assistant disimpan sebagai 1 dokumen `ChatLog` terpisah (berkelompok via `sessionId`) dengan TTL index, bukan array unbounded di 1 dokumen sesi.
   - *Alasan:* Menghindari batas 16 MB dokumen MongoDB, memudahkan pagination & penghapusan di Admin, dan memungkinkan TTL otomatis bekerja per record.
