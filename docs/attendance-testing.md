# Alur Pengujian Absensi Anti-Fraud BIRONA

Dokumen ini dipakai untuk pengujian manual bersama tim. Jangan memakai data karyawan asli sebagai akun test.

## Alur Cepat

1. Jalankan backend `5002`, frontend `5174`, buka `http://localhost:5174`.
2. Login manager, buat satu karyawan test yang punya email dan password.
3. Login karyawan, daftarkan passkey, lalu setujui perangkatnya dari akun manager.
4. Di lokasi kantor, lakukan absen masuk dengan selfie dan passkey.
5. Lakukan absen pulang dengan selfie baru.
6. Cek hasil di halaman Absensi Manager, termasuk foto dan status review.
7. Tes negatif: absen dobel, perangkat belum disetujui, dan absen di luar radius.

Detail tiap langkah, skenario flag/review, dan cleanup ada di bagian berikut.

## 1. Prasyarat

- Gunakan Node.js 18 atau lebih baru.
- Jalankan `npm install` di folder `backend` dan `frontend` jika dependency belum terpasang.
- Backend berjalan di `http://localhost:5002`.
- Frontend berjalan di `http://localhost:5174`.
- Buka frontend lewat `http://localhost:5174`, bukan IP LAN, karena WebAuthn membutuhkan localhost atau HTTPS.
- Gunakan Chrome/Edge terbaru dengan Windows Hello, Touch ID, atau passkey perangkat aktif.
- Pastikan `backend/.env` sudah berisi:
  - `JWT_SECRET`
  - `MANAGER_EMAIL` dan `MANAGER_PASSWORD`
  - konfigurasi Firebase
  - `WEBAUTHN_RP_ID=localhost`
  - `WEBAUTHN_ORIGIN=http://localhost:5174`
  - `OFFICE_LAT` dan `OFFICE_LNG` koordinat kantor yang sebenarnya
- Pastikan `frontend/.env` berisi `VITE_API_URL=http://localhost:5002`.

Jika backend atau frontend baru diubah, restart keduanya sebelum pengujian.

## 2. Smoke Test Otomatis

Jalankan dari folder `backend`:

```powershell
npm run smoke:attendance
```

Perintah ini hanya membaca data Firebase dan tidak membuat akun/absensi baru. Yang diuji:

- health endpoint
- login manager dari `.env`
- daftar karyawan dan device
- status perangkat karyawan
- penolakan action absensi tidak valid
- endpoint legacy check-in mengembalikan 410
- daftar absensi manager
- review audit yang tidak ada mengembalikan 404

Semua langkah harus menghasilkan `PASS` dan diakhiri `Semua smoke test attendance lolos.` Stack trace `400/404/410` pada output adalah error yang memang diharapkan oleh skenario negatif.

## 3. Menyiapkan Akun Karyawan Test

1. Login sebagai manager.
2. Buka menu Karyawan.
3. Buat karyawan test, misalnya:
   - Nama: `Test Absensi`
   - Email: email test internal
   - Password: password test internal
4. Pastikan status karyawan aktif.
5. Logout manager, lalu login memakai akun karyawan test.

Karyawan tanpa `email` dan `password_hash` tidak bisa login.

## 4. Pendaftaran Perangkat

1. Login sebagai karyawan test.
2. Buka halaman Absensi.
3. Pada kartu Perangkat & Passkey, klik Daftarkan Perangkat Ini.
4. Selesaikan prompt passkey Windows Hello/Touch ID.
5. Status perangkat harus menjadi `Menunggu persetujuan manager`.
6. Login sebagai manager, buka halaman Absensi Manager.
7. Pada panel Perangkat Passkey, klik Setujui untuk karyawan test.
8. Kembali ke akun karyawan, klik Cek status perangkat sampai status menjadi `Perangkat terverifikasi`.

Yang diharapkan:

- Satu karyawan hanya memiliki satu perangkat aktif.
- Perangkat kedua tidak bisa didaftarkan selama perangkat pertama masih aktif.
- Setelah manager mencabut perangkat, karyawan dapat mendaftarkan ulang perangkat.

## 5. Uji Absen Masuk

1. Pastikan perangkat karyawan sudah aktif.
2. Berada di lokasi kantor, dengan akurasi GPS maksimal 50 meter.
3. Pilih shift yang aktif hari ini.
4. Aktifkan kamera dan ambil selfie.
5. Deteksi lokasi.
6. Klik Kirim Absensi dengan Passkey, lalu selesaikan passkey.
7. Ikuti instruksi liveness yang muncul.

Hasil yang diharapkan:

- Absensi tersimpan.
- Jika semua pemeriksaan lolos, hasil `ACCEPTED`.
- Manager melihat foto masuk, lokasi, dan audit verifikasi.
- Absen masuk kedua pada tanggal yang sama ditolak.

## 6. Uji Absen Pulang

1. Setelah absen masuk berhasil, ambil selfie baru.
2. Deteksi lokasi terbaru.
3. Klik Absen Pulang dengan Passkey.
4. Selesaikan passkey.

Hasil yang diharapkan:

- `check_out` terisi.
- Foto pulang tampil terpisah dari foto masuk di halaman manager.
- Absen pulang kedua ditolak.
- Absen pulang tanpa absen masuk ditolak.

## 7. Uji Manager Review

Untuk memunculkan `FLAGGED` tanpa mengubah kode:

- Gunakan perangkat mobile dan tahan perangkat hampir tanpa gerakan saat liveness, atau
- Kosongkan `OFFICE_LAT`/`OFFICE_LNG` sementara agar geofence tidak dikonfigurasi dan sistem menandai absensi.

Langkah review:

1. Login manager.
2. Buka halaman Absensi Manager.
3. Cari badge `Perlu Tinjau`.
4. Klik Tinjau sekarang.
5. Periksa alasan flag, lokasi, liveness, dan perangkat.
6. Pilih Diterima atau Ditolak, lalu isi catatan.
7. Setelah review, badge berubah menjadi `Terverifikasi` atau `Ditolak Manager`.

## 8. Skenario Negatif yang Wajib Diuji

- Belum punya perangkat: absensi harus ditolak dengan `DEVICE_NOT_ACTIVE`.
- Perangkat masih pending: absensi harus ditolak.
- Perangkat dicabut manager saat karyawan akan absen: absensi harus ditolak.
- Nonce didiamkan lebih dari 90 detik: submit harus gagal dengan `NONCE_EXPIRED`.
- Nonce dipakai dua kali: submit kedua harus gagal.
- Di luar radius kantor: absensi harus ditolak.
- Akurasi GPS di atas 50 meter: absensi harus ditolak.
- Foto terlalu kecil, terlalu besar, atau bukan JPEG/PNG/WEBP: absensi harus ditolak.
- Foto mengandung EXIF: absensi harus ditolak.
- Absen dobel: check-in/check-out kedua harus ditolak.
- Endpoint lama `/api/attendance/check-in` dan `/api/attendance/check-out` harus mengembalikan `410 LEGACY_ATTENDANCE_DISABLED`.
- Lebih dari 30 permintaan start/submit dalam satu menit dari IP yang sama harus mengembalikan `429 RATE_LIMITED`.
- Passkey dari perangkat lain tidak boleh bisa dipakai.

## 9. Data Firebase untuk Diperiksa

Node yang dipakai alur baru:

- `attendanceChallenges/{nonce}`
- `employeeDevices/{employeeId}`
- `employeeDeviceHistory/{employeeId}/{deviceId}`
- `webauthnChallenges/{challengeId}`
- `attendanceAudit/{workDate}/{employeeId}/{nonce}`

Record absensi lama tetap di node `attendance/{workDate}/{employeeId}`.

## 10. Pembersihan Setelah Pengujian

1. Cabut perangkat test dari panel manager.
2. Hapus akun karyawan test dari menu Karyawan.
3. Hapus data absensi test dari halaman manager jika tersedia.
4. Opsional, hapus node test di Firebase Console:
   - `attendanceChallenges`
   - `employeeDevices`
   - `employeeDeviceHistory`
   - `webauthnChallenges`
   - `attendanceAudit`
   - record test di `attendance`

Jangan menghapus data karyawan asli.

## 11. Troubleshooting

- `WebAuthn origin/RP ID mismatch`: pastikan membuka `http://localhost:5174`, bukan `127.0.0.1` atau IP LAN.
- Prompt passkey tidak muncul: pastikan perangkat punya PIN/biometrik dan browser mendukung WebAuthn.
- Kamera tidak bisa dibuka: izin kamera harus diaktifkan dan halaman dibuka di localhost/HTTPS.
- GPS akurasinya besar: coba di area terbuka atau gunakan perangkat dengan GPS lebih baik.
- `ATTENDANCE_WINDOW_CLOSED`: shift sudah melewati jam mulai; gunakan shift lain atau uji sebelum jam mulai.
- `OFFICE_LAT`/`OFFICE_LNG` masih placeholder: ganti dengan koordinat kantor asli sebelum pengujian lokasi.
- Foto tidak tampil di manager: cek koneksi backend; data foto besar dimuat saat tombol foto ditekan.
- Firebase Storage tidak tersedia: foto otomatis disimpan sebagai data URL di Realtime Database dan dimuat on-demand oleh manager.
