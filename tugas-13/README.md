# EventKita — Tugas 13 (SaaS)

Studi kasus **Software as a Service** untuk mata kuliah **CAK3EAB3 Komputasi
Awan dan Terdistribusi**. Kode yang sama dengan EventKita (Tugas 9–12) dirapikan
agar tiga prinsip *Twelve-Factor App* terlihat eksplisit: **Codebase**,
**Dependencies**, dan **Config**.

Kelompok **Cumulonimbus** — Kelas **IF-47-01**
Program Studi S1 PJJ Informatika, Fakultas Informatika, Universitas Telkom.

Repositori: <https://github.com/najibrobbani74/eventkita/tree/main/tugas-13>

## Prinsip yang diterapkan

| Prinsip | Penerapan di kode | Bukti |
|---|---|---|
| **Codebase** | Satu repositori Git, satu aplikasi Flask yang melayani front-end `public/` dan REST API `/api`. Tidak ada salinan kode per-environment dan tidak ada branch khusus production. | `app.py`, `public/`, riwayat commit `tugas-13/` |
| **Dependencies** | Dependensi Python dideklarasikan di `requirements.in` lalu dikunci dengan versi dan hash di `requirements.txt`; dependensi front-end dikunci di `package.json` + `package-lock.json`. | `pip install --require-hashes`, `npm ci` |
| **Config** | Semua nilai yang berubah antar-environment dibaca dari environment variable melalui `config.py`. Front-end menerima `apiBase`/`appEnv` dari route `/js/runtime-config.js`, bukan dari nilai hardcoded. | `config.py`, `public/js/config.js`, `tests/` |

## Struktur

```
tugas-13/
├── app.py                  # satu entry point: API + penyajian front-end
├── config.py               # pembacaan & validasi environment variable
├── data.json               # data seed
├── requirements.in         # dependensi langsung (back-end)
├── requirements.txt        # lock file + hash
├── requirements-dev.in     # dependensi pengembangan
├── requirements-dev.txt    # lock file + hash
├── package.json            # dependensi front-end
├── package-lock.json       # lock file npm
├── public/                 # front-end statis
│   └── js/config.js        # membaca window.EVENTKITA_CONFIG
├── scripts/render-config.mjs
├── tests/
│   ├── test_config.py
│   └── test_api.py
├── Procfile
└── vercel.json
```

## Environment variable

| Nama | Default | Fungsi |
|---|---|---|
| `APP_ENV` | `development` | `development`, `test`, atau `production`; memengaruhi debug dan nama file data |
| `PORT` | `5000` | Port HTTP |
| `EVENTKITA_HOST` | `0.0.0.0` | Alamat bind server pengembangan |
| `EVENTKITA_DATA_FILE` | `<tmp>/eventkita-<APP_ENV>.json` | Lokasi data runtime |
| `EVENTKITA_SEED_FILE` | `data.json` | Data awal saat file runtime belum ada |
| `EVENTKITA_PUBLIC_DIR` | `public/` | Lokasi aset front-end |
| `EVENTKITA_API_BASE` | `/api` | Prefiks API yang dikirim ke front-end |
| `EVENTKITA_LOG_LEVEL` | `INFO` | Level logging |
| `EVENTKITA_TOKEN_TTL_SECONDS` | `3600` | Masa berlaku token sesi |
| `EVENTKITA_MAX_CONTENT_LENGTH` | `1000000` | Batas ukuran body request (byte) |

Tidak ada kredensial production atau alamat environment yang ditulis di source;
akun demo pada `data.json` hanyalah data contoh. Nilai di atas diisi melalui
shell, dashboard PaaS, atau secret manager — bukan lewat file yang ikut
ter-commit.

## Menjalankan lokal

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install --require-hashes -r requirements.txt
python app.py
```

Buka <http://localhost:5000>. Front-end dan API berada pada origin yang sama.

Contoh menjalankan dengan konfigurasi berbeda tanpa mengubah kode:

```bash
APP_ENV=production PORT=8081 \
EVENTKITA_DATA_FILE=/tmp/eventkita-prod.json \
EVENTKITA_API_BASE=/v2 \
python app.py
```

Cek konfigurasi yang benar-benar dipakai proses:

```bash
curl -s localhost:8081/js/runtime-config.js
# window.EVENTKITA_CONFIG = {"appEnv":"production","apiBase":"/v2"};
```

## Front-end saja (tanpa Flask)

```bash
npm ci
EVENTKITA_API_BASE=http://localhost:5000/api npm run config
npm run serve        # http://localhost:8080
```

`npm run config` menulis `public/js/runtime-config.js` (tidak di-commit) dari
environment variable. Pada deployment normal, Flask menyajikan nilai yang sama
secara dinamis sehingga file tersebut tidak diperlukan.

## Production

```bash
pip install --require-hashes -r requirements.txt
gunicorn --bind 0.0.0.0:$PORT --workers ${WEB_CONCURRENCY:-2} app:app
```

`Procfile` memakai perintah yang sama. `vercel.json` mempertahankan konfigurasi
Flask dan `cleanUrls` untuk deployment sebelumnya.

## Pengujian

```bash
pip install --require-hashes -r requirements-dev.txt
pytest
ruff check .
```

Tes mencakup validasi konfigurasi, health check, pembacaan data seed, penyajian
front-end, dan pembuktian bahwa `apiBase`/`appEnv` berasal dari environment.

## Batasan

Data masih disimpan di file JSON. Pada PaaS dengan filesystem read-only,
`EVENTKITA_DATA_FILE` harus diarahkan ke volume yang dapat ditulis atau diganti
dengan database terkelola. Autentikasi juga masih sederhana dan token disimpan
di memori proses, sehingga beberapa instance tidak berbagi sesi.
