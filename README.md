# EventKita — Aplikasi Pendaftaran Event Kampus

Tugas 11 mata kuliah **CAK3EAB3 Komputasi Awan dan Terdistribusi**
Kelompok **Cumulonimbus** — Kelas **IF-47-01**
Program Studi S1 PJJ Informatika, Fakultas Informatika, Universitas Telkom.

Repositori kode: **https://github.com/najibrobbani74/eventkita**

Aplikasi ini adalah purwarupa platform pendaftaran event kampus. Mahasiswa dapat
mencari event, mendaftar, dan menyimpan e-ticket berisi QR code. Panitia dapat
memantau pendaftar, melakukan check-in, serta mengelola event.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Front-end | HTML, CSS, JavaScript (vanilla), `fetch()` |
| Back-end | Python 3, Flask, Flask-CORS |
| Penyimpanan | File `data.json` (tanpa database, sesuai scope tugas) |
| E-ticket | QR code dibuat oleh back-end (`qrcode`) |
| Deployment | Front-end statis + REST API (disiapkan untuk EC2) |

## Struktur folder

```
tugas-11/
├── backend/
│   ├── app.py            # REST API Flask
│   ├── seed.py           # pembuat data contoh
│   ├── data.json         # data contoh (event, mahasiswa, panitia, pendaftaran)
│   └── requirements.txt
├── frontend/
│   ├── index.html        # daftar event
│   ├── event.html        # detail + pendaftaran
│   ├── tickets.html      # tiket saya
│   ├── login.html         # masuk / daftar akun
│   ├── organizer.html    # dashboard panitia
│   ├── css/style.css
│   └── js/
├── infra/
│   └── sysinfo.sh        # script bash untuk EC2 (nomor 3)
├── docs/                 # screenshot wireframe & implementasi
└── PANDUAN-AWS.md        # langkah menjalankan EC2
```

## Menjalankan aplikasi

Butuh Python 3.10+.

**1. Jalankan back-end (port 5000)**

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python seed.py                   # membuat data.json (cukup sekali)
python app.py
```

Cek API: <http://localhost:5000/api/health>

**2. Jalankan front-end (port 8080)**

Buka terminal lain:

```bash
cd frontend
python3 -m http.server 8080
```

Buka <http://localhost:8080>.

> Front-end dan back-end sengaja dijalankan pada port berbeda supaya terlihat
> komunikasi HTTP melalui `fetch()` dari `http://localhost:8080` ke
> `http://localhost:5000/api`. Alamat API diatur di `frontend/js/config.js`.

## Akun demo

| Peran | Email | Password |
|---|---|---|
| Mahasiswa | `mahasiswa@telkomuniversity.ac.id` | `password123` |
| Panitia | `panitia@telkomuniversity.ac.id` | `panitia123` |
| Admin | `admin@telkomuniversity.ac.id` | `admin123` |

## Fitur yang sudah berjalan

- [x] Daftar event + pencarian + filter kategori
- [x] Detail event + kuota real-time
- [x] Login mahasiswa dan panitia
- [x] Pendaftaran event + pembuatan kode tiket otomatis
- [x] Halaman Tiket Saya (semua, aktif, check-in, dibatalkan)
- [x] Pembatalan pendaftaran
- [x] QR code e-ticket
- [x] Dashboard panitia: statistik, grafik 7 hari, daftar peserta
- [x] Check-in peserta berdasarkan kode tiket
- [x] CRUD event (buat, edit, hapus)
- [x] Export daftar peserta ke CSV
- [x] Registrasi akun mahasiswa baru

Fitur yang belum dikerjakan (rencana sampai minggu 13): halaman admin untuk
mengelola seluruh pengguna, upload banner event, notifikasi email, dan
pembayaran online.

## Ringkasan REST API

| Method | Endpoint | Keterangan |
|---|---|---|
| POST | `/api/login` | Login mahasiswa / panitia |
| GET | `/api/events` | Daftar event (`?q=`, `?category=`) |
| GET | `/api/events/{id}` | Detail event |
| POST | `/api/events` | Buat event (panitia) |
| PUT | `/api/events/{id}` | Ubah event |
| DELETE | `/api/events/{id}` | Hapus event |
| GET | `/api/events/{id}/report` | Statistik event |
| GET | `/api/registrations` | Daftar pendaftaran (`?attendee_id=`, `?event_id=`) |
| POST | `/api/registrations` | Daftar event |
| PATCH | `/api/registrations/{id}/cancel` | Batalkan pendaftaran |
| PATCH | `/api/registrations/{id}/checkin` | Check-in peserta |
| GET | `/api/attendees` | Daftar mahasiswa |
| POST | `/api/attendees` | Registrasi akun |
| GET | `/api/qr/{kode}` | Gambar QR tiket |
| GET | `/api/health` | Health check |

Contoh komunikasi HTTP:

```js
// frontend/js/api.js
const response = await fetch("http://localhost:5000/api/events");
const { data } = await response.json();
```

## Catatan keamanan

Autentikasi pada purwarupa ini disederhanakan: password disimpan apa adanya di
`data.json` dan token hanya disimpan di memori. Untuk produksi, gunakan hash
password (bcrypt/argon2), HTTPS, token JWT, dan database sungguhan. Catatan ini
juga ditulis di laporan agar tidak menimbulkan kesan aplikasi sudah siap
produksi.

## Menjalankan di AWS EC2

Lihat [PANDUAN-AWS.md](PANDUAN-AWS.md). Ringkasnya: buat instance `t3.micro`
Ubuntu 24.04 LTS dengan storage 8 GiB gp3, salin `infra/sysinfo.sh`, jalankan,
ambil screenshot, lalu **terminate** instance dan hapus volume agar tidak
ditagih.
