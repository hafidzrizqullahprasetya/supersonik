# CIVILION 1949 — Supersonik

Website chant supporter Teknik Sipil & Lingkungan UGM. **Visual 100% sama**, codebase sudah dirapikan ke standar industri (Opsi A — Light Tidy).

---

## 📁 Struktur Baru (Canonical)

```
supersonik/
├── index.html                  # Page utama (monolith, HTML tetap 1 file)
├── admin.html                  # CMS dashboard (monolith)
├── src/                        # Source canonical (industri)
│   ├── css/
│   │   ├── styles.css          # Main styles
│   │   └── admin.css           # Admin styles
│   └── js/
│       ├── config/
│       │   └── api.js          # API baseUrl resolver
│       ├── modules/
│       │   ├── api-client.js   # Fetch + JWT + resolveUrl
│       │   ├── lyrics.js       # Single source: lirik & judul
│       │   └── public-content.js # Fetch settings/chants
│       ├── utils/
│       │   └── helpers.js      # formatTime, sourceFilename
│       ├── script.js           # Player + navigation
│       └── admin.js            # Admin CMS
├── public/
│   └── assets/images/          # Gambar canonical
│       ├── hero-bg.webp/avif
│       ├── cd.webp/avif
│       ├── logo-civilion.jpg
│       ├── logo-logo.png
│       └── logo-supersonik.png
│
├── backend/                    # Node + Express + Postgres
│   ├── src/
│   │   ├── config/index.js     # Central env config + validasi
│   │   ├── db/
│   │   │   ├── index.js        # PG Pool (pakai config)
│   │   │   ├── migrate.js      # Schema + seed (pakai normalizeUrl util)
│   │   │   └── schema.sql
│   │   ├── middlewares/
│   │   │   ├── auth.js
│   │   │   └── errorHandler.js # Central 404 + error
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── chants.js       # + validators
│   │   │   ├── settings.js
│   │   │   └── media.js        # + sanitizeFolder util
│   │   ├── utils/
│   │   │   ├── normalizeUrl.js
│   │   │   ├── validators.js
│   │   │   └── helpers.js
│   │   └── server.js           # App entry (pakai config + errorHandler)
│   ├── data/media/             # Uploads (gitignored, keep .gitkeep)
│   └── .eslintrc.json
│
├── backup_supabase/            # Seed data
├── legacy/supabase/            # Arsip Supabase lama
├── vercel.json                 # Vercel headers + rewrites compat
├── .editorconfig / .prettierrc # Tooling
└── docker-compose.yml
```

> **Migrasi final selesai (30 Aug 2026):** Root sudah clean. `index.html` & `admin.html` sekarang pakai `src/css/*`, `src/js/*`, `public/assets/images/*`. Vercel `rewrites` di `vercel.json:35` jaga backward compat untuk cache lama & data DB lama (`/hero-bg.webp` → `/public/assets/images/hero-bg.webp`, `/styles.css` → `/src/css/styles.css`, dll). Sumber kebenaran: `src/` + `public/`.

---

## 🔄 Perubahan Utama (Tanpa Ubah Tampilan)

**Frontend:**
- Extract duplikasi `titlesBySource` di `script.js` → sekarang pakai `window.CIVILION_TITLES` dari `lyrics.js` (DRY)
- `src/css/styles.css` pakai `../../public/assets/images/` (canonical), root fallback tetap
- Tambah `src/js/utils/helpers.js`, `src/js/config/api.js` dengan JSDoc
- Header komentar di tiap file untuk navigasi

**Backend:**
- `src/config/index.js` sentralisasi env + warning JWT default di production
- `src/utils/normalizeUrl.js` hilangkan duplikasi `migrate.js` vs `api-client.js`
- `src/utils/validators.js` untuk `chants` payload
- `src/utils/helpers.js` `sanitizeFolder` untuk `media.js`
- `src/middlewares/errorHandler.js` pisah 404 + error handler
- `src/server.js` sekarang pakai `config` + `errorHandler`
- `.eslintrc.json` + `.prettierrc` + `.editorconfig`

**Tooling:**
- `.gitignore` lengkap (media uploads, IDE, logs)
- `.editorconfig` / `.prettierrc`

---

## 🚀 Menjalankan Lokal

```bash
# Backend + DB (Docker)
docker compose up -d
docker compose logs -f backend

# Alternatif manual (tanpa Docker)
cd backend
npm install
npm run dev  # watch mode

# Frontend (static, no build)
# buka index.html via Live Server atau:
npx serve .
# atau langsung open file:///…/index.html
```

Env: copy `backend/.env.example` → `backend/.env` dan isi `JWT_SECRET` production.

---

## 🌐 Deploy

- **Frontend Vercel:** auto dari root. Saat ini masih pakai root fallback (`styles.css` di root) jadi no config change. Setelah migrasi penuh ke `src/`, update `index.html` href/src ke `src/css/...` dan `public/assets/...` + `vercel.json` rewrites.
- **Backend Homeserver:** `docker compose up -d --build`

Lihat `BACKEND_DEPLOY.md` untuk Cloudflare Tunnel / IP public.

---

## ✅ Verifikasi Visual

Tampilan tidak diubah. Untuk verify:

```bash
# Compare HTML render sebelum/sesudah (manual)
# 1. Buka index.html di branch main vs branch tidy – pixel identical
# 2. Test player: play/pause, progress, lirik expand
# 3. Test admin: login, upload, CRUD chant
```

---

## ✅ Final Migration Done

*   `index.html:20` `href="src/css/styles.css"`, `public/assets/images/*` untuk logo/cd
*   `admin.html:9` `href="src/css/admin.css"`
*   JS: `src/js/config/api.js`, `src/js/modules/*`, `src/js/script.js`, `src/js/admin.js`
*   Root fallback files sudah dihapus, `vercel.json:35` rewrites handle cache lama
*   Visual 100% identik, test via `python3 -m http.server` semua `200 OK`
