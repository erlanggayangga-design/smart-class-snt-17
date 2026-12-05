# Panduan Deploy ke Vercel + Neon PostgreSQL

Ikuti langkah berikut agar sistem **Presensi** berjalan online di domain Anda sendiri (`https://...vercel.app` atau domain sekolah `.sch.id`).

---

## 1. Upload Proyek ke GitHub Anda
1. Unduh seluruh folder proyek ini ke PC/HP Anda (folder `node_modules`, `.next`, dan `data/pgdata` otomatis diabaikan oleh `.gitignore`).
2. Buat repositori baru (bisa **Private**) di akun GitHub Anda, lalu push kode proyek ke sana.

---

## 2. Buat Database PostgreSQL Gratis di Neon
1. Daftar atau masuk ke [neon.tech](https://neon.tech).
2. Klik **Create Project**:
   - Nama project: `presensi-rfid`
   - Region: pilih **AWS Asia Pacific (Singapore) / ap-southeast-1** agar latensi rendah dari Indonesia.
3. Setelah project jadi, salin **Connection String** (`DATABASE_URL`), pastikan menggunakan URL dengan `?sslmode=require` (disarankan yang berakhiran `-pooler...` untuk Vercel).
4. **Buat Tabel Database**:
   - Buka menu **SQL Editor** di dashboard Neon.
   - Salin seluruh isi file `prisma/migrations/0001_init/migration.sql` dari proyek ini, tempel ke SQL Editor Neon, lalu klik **Run**.
   *(Alternatif dari terminal lokal: set `DATABASE_URL` lalu jalankan `npm run db:deploy`)*

---

## 3. Deploy Aplikasi ke Vercel
1. Masuk ke [vercel.com](https://vercel.com) menggunakan akun GitHub Anda.
2. Klik **Add New → Project**, lalu pilih repositori `presensi-rfid` Anda.
3. Di bagian **Environment Variables**, tambahkan 3 variabel berikut:

| Name | Value |
| :--- | :--- |
| `DATABASE_DRIVER` | `pg` |
| `DATABASE_URL` | *(paste Connection String dari Neon)* |
| `AUTH_SECRET` | *(buat string acak rahasia minimal 32 karakter)* |

4. Build Command sudah otomatis diatur di `package.json` (`prisma generate && next build`), dan region Singapore sudah diatur di `vercel.json` (`sin1`).
5. Klik **Deploy** dan tunggu proses build selesai (~1–2 menit).

---

## 4. Konfigurasi Awal & Hubungkan ESP32
1. Buka URL hasil deploy (misal `https://presensi-sekolah.vercel.app`).
2. Anda akan otomatis diarahkan ke halaman **Konfigurasi Awal Sistem (`/setup`)** untuk mengisi nama sekolah, jam masuk, dan akun administrator Anda.
3. Masuk ke menu **RFID Devices** dan daftarkan perangkat ESP32 pertama Anda.
4. Buka menu **Panduan → Pemasangan Alat (ESP32 + RC522)**, lalu salin blok **`config.h`** yang otomatis sudah terisi URL `https://...vercel.app`, `DEVICE_ID`, dan `DEVICE_API_KEY`.
5. Upload firmware `firmware/esp32-rfid-attendance/esp32-rfid-attendance.ino` ke ESP32 Anda.

---

## 5. Pasang Domain Sendiri (Opsional)
Di dashboard project Vercel, buka **Settings → Domains**, lalu tambahkan domain Anda (misal `absensi.sekolahanda.sch.id`) dan ikuti petunjuk DNS CNAME dari Vercel. Setelah aktif, perbarui `API_BASE_URL` di `config.h` ESP32 ke domain baru tersebut.
