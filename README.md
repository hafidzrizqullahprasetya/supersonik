# CIVILION 1949

Website chant supporter Teknik Sipil & Lingkungan UGM — `chant-civilion.vercel.app`

Frontend static (Vercel) + Backend `Node/Express/Postgres` self-hosted di homeserver `civilion-api.hafidz.ai.id:1949`.

## Stack
- Frontend: HTML/CSS/JS vanilla (`src/`, `public/assets/images`)
- Backend: Express 4 + `pg` + `jsonwebtoken` + `multer` (`backend/src`)
- DB: Postgres 16 (Docker `civilion_postgres`)
- Deploy: Vercel (frontend) + Docker + Cloudflare Tunnel (backend)

## Struktur
```
index.html, admin.html          # monolith, di root
src/css/                        # styles.css, admin.css
src/js/config/api.js            # baseUrl: localhost:1949 / https://civilion-api.hafidz.ai.id
src/js/modules/                 # api-client, lyrics, public-content
src/js/                         # script.js (player), admin.js, utils/helpers
public/assets/images/           # hero-bg, cd, logo
backend/src/config, db, routes, middlewares, utils
docker-compose.yml              # db + backend 1949:1949
vercel.json                     # cleanUrls + outputDirectory: "."
```

## Jalankan Lokal
```bash
docker compose up -d --build
docker compose logs -f backend
# health
curl http://localhost:1949/api/health
curl http://localhost:1949/api/chants

# frontend
npx serve .  # buka http://localhost:3000
```

Env: `backend/.env` (copy dari `backend/.env.example`) — `PORT=1949`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`.

## Deploy
- **Frontend:** push ke `main` → Vercel `chant-civilion.vercel.app` (Output `"."`, Framework `Other`)
- **Backend:** Dokploy (`Projects / Civilion`) di homeserver `192.168.18.115` — tunnel `civilion-api.hafidz.ai.id` → `localhost:1949` (`cloudflared` systemd)

## Admin
`https://chant-civilion.vercel.app/admin.html`
`admin@gmail.com` / `admin12345` — kelola chant (judul, audio upload `/media/audio`, lirik, urutan, publish).

Seed 18 chant ada di DB (migrasi `backend/src/db/migrate.js` dari `backup_supabase/chants.json`). `index.html` tanpa fallback — kalau DB kosong tampil "Belum ada chant".
