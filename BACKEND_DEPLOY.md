# Civilion 1949 — Self-Hosted Backend & Database

Backend REST API dan PostgreSQL Database standar industri untuk menggantikan Supabase Free Tier, dihosting langsung di Docker Linux Homeserver.

---

## 🏗️ Arsitektur Sistem

```
[ Frontend (Vercel) ]
        │
        ▼ (HTTPS / REST API)
[ Homeserver (Linux) ]
  ├── 🐳 Docker Service: civilion_backend (Node.js REST API :1949)
  │     ├── Auth (JWT + bcrypt)
  │     ├── Chants CRUD & Lyrics
  │     ├── Site Settings
  │     └── Static Media & Audio Streaming (Range Support)
  │
  ├── 🐳 Docker Service: civilion_postgres (PostgreSQL 16)
  │     └── Persistent Volume (civilion_pgdata)
  │
  └── 📁 Persistent Storage (./backend/data/media)
        ├── audio/   (File audio MP3/WAV)
        ├── hero/    (Background cover)
        └── logo/    (Branding assets)
```

---

## 🚀 Status Layanan Docker

| Layanan | Container Name | Port Internal | Port Host | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Backend API** | `civilion_backend` | `1949` | `0.0.0.0:1949` | 🟢 Running |
| **PostgreSQL DB** | `civilion_postgres` | `5432` | Internal Docker Net | 🟢 Healthy |

---

## 🔑 Kredensial Login Admin

- **URL Dashboard**: `/admin.html`
- **Email**: `admin@gmail.com`
- **Password Default**: `admin12345`
*(Password dapat diubah dari dashboard atau melalui file `.env`)*

---

## 🌐 Menghubungkan Frontend Vercel ke Homeserver Backend

Agar Frontend di Vercel dapat berkomunikasi dengan backend homeserver ini, Anda dapat menghubungkannya menggunakan salah satu opsi:

### Opsi A: Menggunakan Cloudflare Tunnel (Sangat Disarankan & Gratis)
Linux ini sudah terpasang `cloudflared`. Anda bisa mengekspos port 1949 dengan domain Anda:
```bash
cloudflared tunnel --url http://localhost:1949
```
Setelah mendapatkan URL (misal `https://api-civilion.domainanda.com`), buka [api-config.js](file:///home/hafidzprasetya/Project/supersonik/api-config.js) dan isi:
```javascript
window.API_CONFIG = {
  baseUrl: "https://api-civilion.domainanda.com"
};
```

### Opsi B: Menggunakan Public IP / DDNS Homeserver
Jika homeserver memiliki Public IP / Port Forwarding:
```javascript
window.API_CONFIG = {
  baseUrl: "http://IP_HOMESERVER_ANDA:1949"
};
```

---

## 🛠️ Perintah Manajemen Docker

```bash
# Cek status kontainer
docker compose ps

# Cek logs backend realtime
docker compose logs -f backend

# Restart layanan
docker compose restart

# Hentikan layanan
docker compose down

# Nyalakan kembali
docker compose up -d
```
