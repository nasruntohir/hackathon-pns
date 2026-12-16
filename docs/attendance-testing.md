# Alur Pengujian Absensi BIRONA

Dokumen ini dipakai untuk pengujian manual bersama tim. Jangan memakai data karyawan asli sebagai akun test.

## Alur Cepat

1. Jalankan backend pada port `5002` dan frontend pada port `5174`, lalu buka `http://localhost:5174`.
2. Login manager dan buat satu karyawan test yang memiliki email dan password.
3. Login menggunakan akun karyawan test.
4. Di lokasi kantor, lakukan absen masuk dengan selfie, GPS, dan instruksi liveness.
5. Lakukan absen pulang dengan selfie dan lokasi terbaru.
6. Periksa foto dan status review pada halaman Kehadiran Manager.
7. Di halaman Absen karyawan, periksa Riwayat & Rekap Absensi dan navigasikan bulan.

## 1. Prasyarat

- Gunakan Node.js 18 atau lebih baru.
- Jalankan `npm install` di folder `backend` dan `frontend` jika dependency belum terpasang.
- Backend berjalan di `http://localhost:5002`.
- Frontend berjalan di `http://localhost:5174`.
- Buka frontend lewat localhost atau HTTPS agar akses kamera dan geolokasi diizinkan browser.
- Pastikan `backend/.env` berisi `JWT_SECRET`, `MANAGER_EMAIL`, `MANAGER_PASSWORD`, dan konfigurasi Firebase.
- GPS wajib untuk absensi dan selalu dicatat. Secara default geofence kantor tidak dibatasi (`ATTENDANCE_ENFORCE_GEOFENCE=false`) sehingga karyawan bisa absen di mana saja. Jika ingin membatasi radius kantor, set `ATTENDANCE_ENFORCE_GEOFENCE=true` dan isi `OFFICE_LAT`/`OFFICE_LNG` dengan koordinat kantor yang benar.
- Akurasi GPS rendah (mis. ±159 m) tidak menolak absensi secara default (`ATTENDANCE_ENFORCE_GPS_ACCURACY=false`). Nilai akurasi tetap disimpan di audit. Set `ATTENDANCE_ENFORCE_GPS_ACCURACY=true` jika ingin menolak akurasi di atas `ATTENDANCE_MAX_GPS_ACCURACY_M`.
- Pastikan `frontend/.env` berisi `VITE_API_URL=http://localhost:5002`.

Jika backend atau frontend baru diubah, restart keduanya sebelum pengujian.

## 2. Smoke Test Otomatis

Jalankan dari folder `backend`:

```powershell
npm run smoke:attendance
```

Smoke test membaca Firebase dan tidak membuat akun/absensi baru. Pengujian mencakup health check, login manager, akses data karyawan, penolakan endpoint passkey lama, validasi action absensi, endpoint legacy, riwayat bulanan karyawan (termasuk penyaringan data sensitif), daftar absensi manager, dan review audit yang tidak ditemukan.

Semua langkah harus menghasilkan `PASS` dan diakhiri `Semua smoke test attendance lolos.` Stack trace `400/404/410` pada output adalah error yang memang diharapkan oleh skenario negatif.

## 3. Menyiapkan Akun Karyawan Test

1. Login sebagai manager.
2. Buka menu Karyawan dan buat karyawan test dengan email serta password internal.
3. Pastikan status karyawan aktif.
4. Logout manager, lalu login memakai akun karyawan test.

Karyawan tanpa email dan password tidak bisa login.

## 4. Uji Absen Masuk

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

## 5. Uji Absen Pulang

1. Setelah absen masuk berhasil, ambil selfie baru.
2. Deteksi lokasi terbaru.
3. Klik **Kirim Absen Pulang** dan ikuti liveness.

Hasil yang diharapkan: `check_out` terisi, foto pulang tampil terpisah di halaman manager, absen pulang kedua ditolak, dan absen pulang tanpa absen masuk ditolak.

## 6. Uji Manager Review

Untuk memunculkan `FLAGGED` pada pengujian, gunakan perangkat mobile dan ikuti instruksi liveness dengan kondisi gerakan sensor terbatas, atau gunakan konfigurasi geofence test yang memang belum diisi. Jangan mengubah koordinat produksi.

1. Login manager dan buka halaman Kehadiran.
2. Cari badge `Perlu Tinjau`, lalu klik **Tinjau sekarang**.
3. Periksa alasan flag, lokasi, dan liveness.
4. Pilih Diterima atau Ditolak dan isi catatan.
5. Pastikan status berubah menjadi `Terverifikasi` atau `Ditolak Manager`.

## 7. Skenario Negatif yang Wajib Diuji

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

## 8. Data Firebase untuk Diperiksa

- `attendanceChallenges/{nonce}`
- `attendanceAudit/{workDate}/{employeeId}/{nonce}`
- Record absensi: `attendance/{workDate}/{employeeId}`

## 9. Pembersihan Setelah Pengujian

1. Hapus akun karyawan test dari menu Karyawan.
2. Hapus data absensi test dari halaman manager jika tersedia.
3. Bila perlu, hapus node challenge/audit test dari Firebase Console.

Jangan menghapus data karyawan asli.

## 10. Troubleshooting

- Kamera tidak bisa dibuka: izinkan akses kamera dan buka halaman lewat localhost/HTTPS.
- GPS tidak akurat: coba di area terbuka atau gunakan perangkat dengan GPS lebih baik.
- `ATTENDANCE_WINDOW_CLOSED`: shift sudah melewati waktu mulai; gunakan shift lain atau uji sebelum waktu mulai.
- `OFFICE_LAT`/`OFFICE_LNG` masih placeholder: hanya masalah jika `ATTENDANCE_ENFORCE_GEOFENCE=true`. Untuk mode absen di mana saja, biarkan `ATTENDANCE_ENFORCE_GEOFENCE=false`.
- Foto tidak tampil di manager: cek koneksi backend; foto besar dimuat saat diminta.
- Firebase Storage tidak tersedia: foto otomatis disimpan di Realtime Database dan dimuat on-demand oleh manager.
