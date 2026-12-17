# Hosting BIRONA: Vercel + Render

Arsitektur hosting:

- Frontend React/Vite: Vercel
- Backend Express: Render Web Service (folder `backend`)
- Database: Firebase Realtime Database
- Email OTP: SMTP dari backend (hanya untuk verifikasi email saat registrasi Customer/Member; login Manager, Karyawan, dan Member yang sudah aktif tanpa OTP)

Contoh URL akhir:

- Frontend: `https://birona.vercel.app`
- Backend: `https://birona-backend.onrender.com`

## 1. Siapkan Nilai Rahasia

Jangan commit `.env` atau file service account Firebase.

Ambil service account Firebase dalam bentuk base64 dari root repo:

```powershell
node -e "console.log(require('fs').readFileSync('firebase-keys/birona-service-account.json').toString('base64'))"
```

Simpan hasilnya untuk env `FIREBASE_SERVICE_ACCOUNT_JSON` di Render.

Siapkan juga:

- `FIREBASE_DATABASE_URL` dari `backend/.env`
- `MANAGER_EMAIL` dan `MANAGER_PASSWORD`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
- Secret JWT dan OTP bisa dibuat otomatis oleh Render Blueprint, atau manual dengan:

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Contoh Gmail: `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_USER=emailanda@gmail.com`, `SMTP_PASS=app password Gmail`, `SMTP_FROM="BIRONA <emailanda@gmail.com>"`.

## 2. Deploy Backend ke Render

### Opsi A: Blueprint (disarankan)

1. Push repo ke GitHub.
2. Buka Render Dashboard, pilih **New > Blueprint**.
3. Hubungkan repo `hackathon-pns`.
4. Render membaca `render.yaml` di root repo.
5. Isi env yang diminta (`sync: false`):
   - `FIREBASE_DATABASE_URL`
   - `FIREBASE_SERVICE_ACCOUNT_JSON`
   - `MANAGER_EMAIL`, `MANAGER_PASSWORD`
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`
   - `CORS_ORIGIN` dan `WEB_URL`: isi sementara `https://placeholder.vercel.app`, nanti diganti setelah frontend jadi
6. Sesuaikan `SMTP_PORT`/`SMTP_SECURE` jika bukan Gmail 587.
7. Deploy. Env `NODE_ENV=production`, `TRUST_PROXY=1`, `JWT_SECRET`, `OTP_SECRET`, dan OTP dev=`false` sudah diatur di blueprint.

### Opsi B: Manual Web Service

Jika tidak memakai blueprint, buat Web Service dengan pengaturan:

- Root Directory: `backend`
- Build Command: `npm install`
- Start Command: `npm start`
- Health Check Path: `/api/health`
- Node.js: `22.16.0` atau lebih baru

Lalu tambahkan env yang sama seperti Opsi A, ditambah:

- `NODE_ENV=production`
- `TRUST_PROXY=1`
- `OTP_DEV_MODE=false`
- `OTP_DEV_SHOW_CODE=false`

Setelah deploy, copy URL backend dari Render, misalnya `https://birona-backend.onrender.com`.

Tes health check:

```text
https://birona-backend.onrender.com/api/health
```

Catatan Render free: service tidur setelah idle. Request pertama bisa lambat sekitar 30-60 detik; tunggu lalu coba lagi.

## 3. Deploy Frontend ke Vercel

1. Buka Vercel Dashboard, pilih **Add New > Project**.
2. Import repo GitHub yang sama.
3. Atur:
   - Root Directory: `frontend`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Node.js Version: `22.x`
4. Tambahkan Environment Variable:
   - `VITE_API_URL=https://birona-backend.onrender.com`
   - Tanpa garis miring di akhir dan tanpa `/api`.
5. Deploy. Copy URL frontend, misalnya `https://birona.vercel.app`.
6. File `frontend/vercel.json` sudah mengatur rewrite SPA agar refresh di `/login`, `/manager`, `/employee` tidak 404.

Jika env `VITE_API_URL` diubah, frontend harus di-redeploy karena nilai env ditanam saat build.

## 4. Hubungkan CORS

Setelah URL Vercel diketahui, kembali ke Render:

1. Buka service `birona-backend` > **Environment**.
2. Ubah:
   - `CORS_ORIGIN=https://birona.vercel.app`
   - `WEB_URL=https://birona.vercel.app`
3. Simpan. Render akan restart backend otomatis.

Gunakan origin persis tanpa garis miring di akhir. Jika ada beberapa origin, pisahkan dengan koma:

```text
https://birona.vercel.app,https://www.domainanda.com
```

## 5. Checklist Production

- `https://birona-backend.onrender.com/api/health` mengembalikan status 200.
- Login manager di URL Vercel langsung berhasil dengan email + password (tanpa OTP).
- Login karyawan test juga langsung berhasil tanpa OTP.
- Registrasi member/customer di halaman `/member/register` mengirim OTP ke email; akun baru dibuat setelah OTP benar.
- OTP registrasi Member salah ditolak, OTP benar membuat akun dan langsung login; login Member berikutnya cukup email + password tanpa OTP.
- Absensi masuk/pulang berhasil dan foto tampil di halaman manager.
- Env Render: `OTP_DEV_MODE=false` dan `OTP_DEV_SHOW_CODE=false`.
- Env Render `TRUST_PROXY=1` agar rate limit membaca IP user, bukan IP proxy Render.
- Tidak ada `.env` atau service account Firebase yang ikut ter-commit.

## 6. Troubleshooting

- Error CORS di browser: `CORS_ORIGIN` harus sama persis dengan origin frontend, misalnya `https://birona.vercel.app` tanpa `/`.
- `EMAIL_NOT_CONFIGURED`: `SMTP_HOST` atau `SMTP_FROM` kosong, atau `SMTP_USER` diisi tanpa `SMTP_PASS`.
- `OTP_SEND_FAILED`: cek `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, kredensial SMTP, dan log Render.
- Refresh halaman frontend 404: pastikan Root Directory Vercel `frontend` dan `frontend/vercel.json` ikut ter-deploy.
- Frontend masih memanggil localhost: `VITE_API_URL` salah atau belum redeploy setelah env diubah.
- Backend gagal start: cek log Render; biasanya `FIREBASE_DATABASE_URL` kosong atau `FIREBASE_SERVICE_ACCOUNT_JSON` bukan base64/JSON service account yang valid.
- Semua user kena rate limit yang sama di Render: pastikan `TRUST_PROXY=1`.
- OTP registrasi Member tidak masuk di Render free: tunggu cold start selesai, cek folder spam, lalu kirim ulang setelah cooldown 60 detik.

## 7. Domain Sendiri Nanti

Jika nanti memakai domain sendiri:

1. Tambahkan domain di Vercel.
2. Update `CORS_ORIGIN` dan `WEB_URL` di Render ke domain baru (boleh gabung keduanya dengan koma selama masa transisi).
3. Jika domain backend juga diganti, update `VITE_API_URL` di Vercel lalu redeploy frontend.
