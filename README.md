# Asher-Save
Downloader video multi-platform untuk TikTok, Instagram, Facebook, dan X. Antarmuka web + backend Node (nol dependensi) yang memanggil `resolveMedia()` dari `Asher-Save.js`.

## Struktur berkas

| Berkas | Peran |
|--------|-------|
| `Asher-Save.js` | Modul backend asli: scraping/resolusi media dari MediaSave (TikTok, Instagram, Facebook, X) |
| `server.js` | Server Node: menyajikan frontend statis + endpoint `POST/GET /api/resolve` dan `/api/health` |
| `index.html` | Frontend UI (single-page, responsif, tema gelap/terang) |
| `styles.css` | Gaya sesuai `design-system/asher-save/MASTER.md` (rose + blue, Inter) |
| `app.js` | Logika frontend: validasi, panggil API, render hasil, salin, tema |
| `favicon.svg` | Ikon situs |
| `assets/platforms/*.svg` | Logo resmi platform (Simple Icons) |
| `package.json` | Definisi paket & skrip `npm start` |
| `start.sh` | Skrip pemulai nyaman |
| `design-system/asher-save/MASTER.md` | Design system yang di-generate & di-persistenkan via ui-ux-pro-max |

## Endpoint API

- `GET /api/health` — cek kondisi server
- `POST /api/resolve` — body JSON `{ "url": "..." }` → hasil media + daftar format unduhan
- `GET /api/resolve?url=...` — sama melalui parameter query

Contoh respons (ringkas):

```json
{
  "status": true,
  "platform": "tiktok",
  "mediaType": "video",
  "title": "...",
  "author": "...",
  "duration": 24,
  "thumbnail": "https://...",
  "formats": [
    { "quality": "1080p", "format": "mp4", "filesize": 3360445, "has_audio": true, "download_url": "..." },
    { "quality": "Audio", "format": "mp3", "download_url": "..." }
  ]
}
```

## Cara menjalankan (deploy lokal)

### 1. Prasyarat
- Node.js >= 20 (sudah terpasang di lingkungan ini: `node v26.15.0`)
- Tidak perlu `npm install` (nol dependensi pihak ketiga)

### 2. Jalankan server
```bash
# Opsi A: via npm
npm start

# Opsi B: langsung dengan node
node server.js

# Opsi C: via skrip (port default 3000)
./start.sh
# atau dengan port lain
PORT=8080 ./start.sh
```

Server akan mencetak alamat lokal dan jaringan (LAN), mis.:

```
  Lokal   : http://localhost:3000
  Jaringan: http://10.122.3.59:3000
  Endpoint: POST /api/resolve -> Asher-Save.js resolveMedia()
```

Buka `http://localhost:3000` di browser. Untuk akses dari perangkat lain di jaringan yang sama, gunakan alamat jaringan yang tercetak.

### 3. Variabel lingkungan (opsional)
| Variabel | Default | Keterangan |
|----------|---------|------------|
| `PORT` | `3000` | Port HTTP server |
| `HOST` | `0.0.0.0` | Antarmuka jaringan yang di-bind |

## Tes yang telah divalidasi
- 30 skenario uji frontend (jsdom): deteksi platform, validasi URL, loading state, panggil `/api/resolve`, render hasil/format, penyalon alias error upstream, coba lagi, reset, jaringan mati, toggle tema, dan kosongan format — **30 lolos, 0 gagal**.
- Sintaks `server.js` dan `app.js` divalidasi dengan `node --check`.
- Kontras teks (WCAG 4.5:1) diverifikasi untuk palet terang & gelap.
- Endpoint diuji langsung dengan tautan TikTok publik: mengembalikan `title`, `platform`, `formats`, dan `download_url`.

## Catatan hukum & penggunaan
Asher-Save membungkus endpoint eksternal (`mediasave.site`) melalui `Asher-Save.js`. Pengguna bertanggung jawab untuk:
- Hanya mengunduh konten yang berhak atau memiliki izin untuk mengakses/mengunduhnya.
- Ketentuan layanan platform sumber (TikTok, Instagram, Facebook, X).
- Batas rate-limit server (25 permintaan per menit per IP) yang diterapkan di `server.js`.
