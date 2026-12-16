# Alur Pengujian Absensi BIRONA

Dokumen ini dipakai untuk pengujian manual bersama tim. Jangan memakai data karyawan atau member asli sebagai akun test. Untuk deploy ke Vercel + Render, lihat `docs/deployment.md`; jika sudah hosting, ganti `http://localhost:5174` dengan URL frontend Vercel.

## Alur Cepat

1. Jalankan backend pada port `5002` dan frontend pada port `5174`, lalu buka `http://localhost:5174`.
2. Login manager dengan email + password (tanpa OTP).
3. Buat satu karyawan test yang memiliki email dan password.
4. Logout manager, lalu login memakai akun karyawan test dengan email + password (tanpa OTP).
5. Di lokasi kantor, lakukan absen masuk dengan selfie, GPS, dan instruksi liveness.
6. Lakukan absen pulang dengan selfie dan lokasi terbaru.
7. Periksa foto dan status review pada halaman Kehadiran Manager.
8. Di halaman Absen karyawan, periksa Riwayat & Rekap Absensi dan navigasikan bulan.

## 1. Prasyarat

- Gunakan Node.js 20.19 atau lebih baru.
- Jalankan `npm install` di folder `backend` dan `frontend` jika dependency belum terpasang.
- Backend berjalan di `http://localhost:5002`.
- Frontend berjalan di `http://localhost:5174`.
- Buka frontend lewat localhost atau HTTPS agar akses kamera dan geolokasi diizinkan browser.
- Pastikan `backend/.env` berisi `JWT_SECRET`, `MANAGER_EMAIL`, `MANAGER_PASSWORD`, dan konfigurasi Firebase.
- Manager dan Karyawan login langsung dengan email + password tanpa OTP.
- Customer/Member login memakai email + password lalu OTP 6 digit yang dikirim ke email. Isi `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, dan `SMTP_FROM` di `backend/.env`. Untuk Gmail gunakan app password, bukan password akun biasa.
- Jika belum ada SMTP untuk uji lokal login Member, set `OTP_DEV_MODE=true` dan `OTP_DEV_SHOW_CODE=true`. Kode OTP akan tampil di log backend dan di layar login Member. Jangan aktifkan keduanya di production.
- Opsional: `OTP_SECRET` (fallback ke `JWT_SECRET`), `OTP_TTL_SECONDS=300`, `OTP_RESEND_COOLDOWN_SECONDS=60`, `OTP_MAX_ATTEMPTS=5`, `OTP_MAX_RESENDS=3`.
- GPS wajib untuk absensi dan selalu dicatat. Secara default geofence kantor tidak dibatasi (`ATTENDANCE_ENFORCE_GEOFENCE=false`) sehingga karyawan bisa absen di mana saja. Jika ingin membatasi radius kantor, set `ATTENDANCE_ENFORCE_GEOFENCE=true` dan isi `OFFICE_LAT`/`OFFICE_LNG` dengan koordinat kantor yang benar.
- Akurasi GPS rendah (mis. 159 m) tidak menolak absensi secara default (`ATTENDANCE_ENFORCE_GPS_ACCURACY=false`). Nilai akurasi tetap disimpan di audit. Set `ATTENDANCE_ENFORCE_GPS_ACCURACY=true` jika ingin menolak akurasi di atas `ATTENDANCE_MAX_GPS_ACCURACY_M`.
- Pastikan `frontend/.env` berisi `VITE_API_URL=http://localhost:5002`.

Jika backend atau frontend baru diubah, restart keduanya sebelum pengujian.

## 2. Smoke Test Otomatis

Jalankan dari folder `backend`:

```powershell
npm run smoke:attendance
```

Smoke test tidak meninggalkan akun atau absensi baru: smoke test membuat satu karyawan sementara dan satu member sementara di Firebase, lalu menghapusnya kembali pada bagian cleanup. Untuk pengujian OTP Member, smoke test berjalan dalam mode OTP dev tanpa SMTP, membuat challenge OTP sementara di Firebase, lalu menghapus/mengonsumsinya kembali.

Pengujian mencakup health check, login manager tanpa OTP, login karyawan sementara tanpa OTP, akses data karyawan, penolakan endpoint passkey lama, validasi action absensi, endpoint legacy, riwayat bulanan karyawan (termasuk penyaringan data sensitif), daftar absensi manager, review audit yang tidak ditemukan, penolakan password member salah tanpa OTP, permintaan OTP login member, cooldown kirim ulang, penolakan OTP salah, verifikasi OTP, OTP sekali pakai, dan akses profil member memakai token hasil verifikasi.

Semua langkah harus menghasilkan `PASS` dan diakhiri `Semua smoke test attendance lolos.` Stack trace `400/401/404/410/429` pada output adalah error yang memang diharapkan oleh skenario negatif.

## 3. Menyiapkan Akun Karyawan Test

1. Login sebagai manager: masukkan email + password, lalu klik **Masuk** (langsung masuk tanpa OTP).
2. Buka menu Karyawan dan buat karyawan test dengan email serta password internal.
3. Pastikan status karyawan aktif.
4. Logout manager, lalu login memakai akun karyawan test dengan email + password (langsung masuk tanpa OTP).

Karyawan tanpa email dan password tidak bisa login. Manager dan Karyawan tidak memakai OTP email.

## 4. Uji Login Customer/Member dengan OTP

1. Siapkan akun member/customer test yang sudah terdaftar. Jangan gunakan akun member asli.
2. Buka halaman login member di `/member/login`.
3. Masukkan email dan password member, centang verifikasi keamanan, lalu klik **Kirim Kode OTP**.
4. Buka email member, masukkan 6 digit OTP, lalu klik **Verifikasi & Masuk**.
5. Jika email belum masuk, tunggu cooldown 60 detik lalu klik **Kirim ulang kode**. Kode berlaku 5 menit.
6. Klik **Gunakan akun lain** untuk kembali ke form email + password.

Hanya Customer/Member yang melewati OTP email saat login. Jika `OTP_DEV_MODE=true` dan `OTP_DEV_SHOW_CODE=true`, kode OTP tampil di kotak `Mode pengembangan` pada langkah OTP dan di log backend.

## 5. Uji Absen Masuk

1. Pastikan sesi login karyawan masih aktif.
2. Pastikan GPS perangkat aktif (absensi bisa dilakukan di mana saja; lokasi GPS wajib terdeteksi, akurasi rendah tetap diterima dan dicatat).
3. Pilih shift yang aktif hari ini.
4. Aktifkan kamera dan ambil selfie.
5. Deteksi lokasi.
6. Klik **Kirim Absensi** dan ikuti instruksi liveness sampai verifikasi selesai.

Hasil yang diharapkan:

- Absensi tersimpan; bila seluruh pemeriksaan lolos hasilnya `ACCEPTED`.
- Bila pemeriksaan tertentu memerlukan pengecekan manager, hasil ditandai `FLAGGED`.
- Manager dapat melihat foto masuk, lokasi, dan audit verifikasi.
- Absen masuk kedua pada tanggal yang sama ditolak.

## 6. Uji Absen Pulang

1. Setelah absen masuk berhasil, ambil selfie baru.
2. Deteksi lokasi terbaru.
3. Klik **Kirim Absen Pulang** dan ikuti liveness.

Hasil yang diharapkan: `check_out` terisi, foto pulang tampil terpisah di halaman manager, absen pulang kedua ditolak, dan absen pulang tanpa absen masuk ditolak.

## 7. Uji Manager Review

Untuk memunculkan `FLAGGED` pada pengujian, gunakan perangkat mobile dan ikuti instruksi liveness dengan kondisi gerakan sensor terbatas, atau gunakan konfigurasi geofence test yang memang belum diisi. Jangan mengubah koordinat produksi.

1. Login manager dan buka halaman Kehadiran.
2. Cari badge `Perlu Tinjau`, lalu klik **Tinjau sekarang**.
3. Periksa alasan flag, lokasi, dan liveness.
4. Pilih Diterima atau Ditolak dan isi catatan.
5. Pastikan status berubah menjadi `Terverifikasi` atau `Ditolak Manager`.

## 8. Skenario Negatif yang Wajib Diuji

- Password salah saat login Manager/Karyawan: harus `401` dan langsung ditolak tanpa OTP.
- Password salah saat login Customer/Member: harus `401 INVALID_CREDENTIALS`, OTP tidak dikirim.
- OTP salah: `401 INVALID_OTP` dan sisa percobaan berkurang. Setelah 5 kali salah: `429 OTP_LOCKED`.
- OTP kedaluwarsa lebih dari 5 menit: `401 OTP_EXPIRED`.
- Kirim ulang sebelum cooldown 60 detik: `429 OTP_RESEND_COOLDOWN`. Maksimal 3 kali kirim ulang: `429 OTP_RESEND_LIMIT`.
- OTP sudah dipakai: verifikasi ulang harus `401 OTP_EXPIRED`.
- Lebih dari 20 permintaan login (Manager/Karyawan/Member) atau verifikasi OTP per menit dari IP yang sama: `429 RATE_LIMITED`. Kirim ulang OTP dibatasi 10 permintaan per menit.
- OTP hanya untuk login Customer/Member; login Manager dan Karyawan tidak boleh membuat challenge di `loginChallenges`.
- Tanpa JWT atau memakai akun bukan karyawan: endpoint absensi harus ditolak.
- Nonce didiamkan lebih dari masa berlaku: submit harus gagal dengan `NONCE_EXPIRED`.
- Nonce dipakai dua kali: submit kedua harus gagal.
- Akurasi GPS di atas batas: secara default tetap diterima dan dicatat. Hanya ditolak jika `ATTENDANCE_ENFORCE_GPS_ACCURACY=true`.
- Lokasi/GPS tidak dikirim: absensi harus ditolak.
- Jika `ATTENDANCE_ENFORCE_GEOFENCE=true`, lokasi di luar radius kantor harus ditolak. Jika `false` (default), absensi dari lokasi mana pun tetap diterima selama GPS valid.
- Foto terlalu kecil, terlalu besar, atau bukan JPEG/PNG/WEBP: absensi harus ditolak.
- Foto mengandung EXIF: absensi harus ditolak.
- Absen dobel: check-in/check-out kedua harus ditolak.
- Endpoint lama `/api/attendance/check-in` dan `/api/attendance/check-out` tetap mengembalikan `410 LEGACY_ATTENDANCE_DISABLED`.
- Lebih dari 30 permintaan start/submit dalam satu menit dari IP yang sama harus mengembalikan `429 RATE_LIMITED`.

## 9. Data Firebase untuk Diperiksa

- `loginChallenges/{challenge_id}`: challenge OTP login Customer/Member (kode disimpan sebagai hash, bukan teks asli; dihapus setelah OTP berhasil dipakai).
- `attendanceChallenges/{nonce}`
- `attendanceAudit/{workDate}/{employeeId}/{nonce}`
- Record absensi: `attendance/{workDate}/{employeeId}`

## 10. Pembersihan Setelah Pengujian

1. Hapus akun karyawan test dari menu Karyawan.
2. Hapus data absensi test dari halaman manager jika tersedia.
3. Hapus akun member test jika dibuat khusus untuk pengujian.
4. Bila perlu, hapus node `loginChallenges`, challenge/audit test dari Firebase Console.

Jangan menghapus data karyawan atau member asli.

## 11. Troubleshooting

- OTP tidak masuk ke email (login Member): periksa folder spam, pastikan `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS`, dan `SMTP_FROM` benar, lalu cek log backend untuk `OTP EMAIL ERROR`.
- `EMAIL_NOT_CONFIGURED`: SMTP belum lengkap. Isi env SMTP atau set `OTP_DEV_MODE=true` dan `OTP_DEV_SHOW_CODE=true` untuk uji lokal.
- `OTP_SEND_FAILED`: kredensial SMTP, port, atau koneksi server ke SMTP bermasalah.
- `OTP_RESEND_COOLDOWN` atau `OTP_RESEND_LIMIT`: tunggu cooldown atau login ulang untuk challenge baru.
- `OTP_LOCKED` atau `OTP_EXPIRED`: challenge OTP sudah tidak berlaku; login ulang dari awal.
- Kotak `Mode pengembangan` hanya muncul di langkah OTP login Member jika `OTP_DEV_MODE=true` dan `OTP_DEV_SHOW_CODE=true`; jangan aktifkan di production.
- Manager/Karyawan masih diminta OTP atau gagal login setelah update: pastikan backend terbaru sudah dijalankan/restart dan frontend sudah di-reload.
- Kamera tidak bisa dibuka: izinkan akses kamera dan buka halaman lewat localhost/HTTPS.
- GPS tidak akurat: coba di area terbuka atau gunakan perangkat dengan GPS lebih baik.
- `ATTENDANCE_WINDOW_CLOSED`: shift sudah melewati waktu mulai; gunakan shift lain atau uji sebelum waktu mulai.
- `OFFICE_LAT`/`OFFICE_LNG` masih placeholder: hanya masalah jika `ATTENDANCE_ENFORCE_GEOFENCE=true`. Untuk mode absen di mana saja, biarkan `ATTENDANCE_ENFORCE_GEOFENCE=false`.
- Foto tidak tampil di manager: cek koneksi backend; foto besar dimuat saat diminta.
- Firebase Storage tidak tersedia: foto otomatis disimpan di Realtime Database dan dimuat on-demand oleh manager.
