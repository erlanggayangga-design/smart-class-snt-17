# Panduan Penggunaan & Pemasangan Alat — Presensi (RFID Attendance Management System)

Dokumen ini menjelaskan cara memulai sistem **Presensi** dari kondisi kosong (fresh install), operasional harian di dashboard web, serta pemasangan perangkat keras **ESP32 + RFID RC522**.

---

## Bagian 1: Persiapan Awal Aplikasi (Dari Nol)

### 1.1 Instalasi Awal (`/setup`)
Saat pertama kali dijalankan dengan database kosong, sistem otomatis mengarahkan Anda ke halaman **Konfigurasi Awal Sistem (`/setup`)**:
1. Isi **Nama Sekolah**, **Alamat** (opsional), **Tahun Ajaran**, **Jam Mulai Absensi** (default `06:30`), dan **Batas Jam Tepat Waktu** (default `07:15`).
2. Buat **Akun Administrator Utama** (nama, email login, kata sandi minimal 6 karakter).
3. Klik **Simpan & Buka Dashboard**. Setelah selesai, halaman `/setup` terkunci otomatis dan tidak dapat diakses ulang.

### 1.2 Mengatur Kelas & Data Siswa
1. Buka menu **Data Siswa** (`/students`), klik **Tambah Kelas** untuk membuat kelas (misal `X-IPA-1`, `XI-IPS-2`).
2. Siapkan UID kartu RFID setiap siswa (4–10 byte hex, contoh `A4:1F:90:2B`).
   - *Tips mendapatkan UID:* Hubungkan alat ESP32 + RC522, lalu tempelkan kartu siswa. UID akan tampil di Serial Monitor Arduino (`[RFID] Kartu terbaca: ...`) dan tercatat pada log perangkat sebagai **Kartu Tidak Terdaftar**.
3. Klik **Tambah Siswa**, isi Nama Lengkap, NIS unik, pilih Kelas, dan masukkan UID RFID dengan status kartu **Aktif**.

### 1.3 Mendaftarkan Perangkat Reader ESP32
1. Buka menu **RFID Devices** (`/devices`) dan klik **Daftarkan Perangkat**.
2. Isi **Device ID** (huruf besar tanpa spasi, misal `ESP32-GATE-01`), **Nama Perangkat**, dan **Lokasi Pemasangan**.
3. Setelah tersimpan, salin **Device ID** dan **API Key** perangkat tersebut untuk dimasukkan ke firmware ESP32.

---

## Bagian 2: Operasional Harian & Pelaporan

- **Overview (`/`)**: Memantau persentase kehadiran, jumlah Hadir, Terlambat, Belum Hadir, grafik tren 7 hari, rekap per kelas, serta aktivitas pembacaan kartu terbaru.
- **Attendance (`/attendance`)**:
  - Gunakan mode **Tanggal Tunggal** atau **Rentang Tanggal**.
  - Filter berdasarkan **Kelas**, **Status** (`Hadir`, `Terlambat`, `Belum Hadir`), atau pencarian nama/NIS/UID.
  - Klik **Export CSV** untuk mengunduh laporan sesuai filter aktif dalam format CSV UTF-8 siap buka di Microsoft Excel / Google Sheets.
- **Penanganan Kartu Hilang / Rusak**:
  - Jika kartu siswa hilang, ubah status kartunya menjadi **Hilang** di menu **Data Siswa** agar kartu lama ditolak oleh reader (`HTTP 403`).
  - Saat siswa menerima kartu baru, edit siswa yang sama dan ganti UID dengan UID kartu baru lalu kembalikan status ke **Aktif** (riwayat absensi lama tetap utuh).
- **Settings (`/settings`)**: Mengubah jam masuk, toleransi keterlambatan (menit), cooldown anti-duplikat (detik), batas timeout offline perangkat, profil sekolah, dan kata sandi akun.

---

## Bagian 3: Pemasangan Alat (ESP32 + RFID RC522)

### 3.1 Komponen yang Dibutuhkan
- 1x **ESP32 DevKit v1** (30-pin atau 38-pin)
- 1x **Modul RFID RC522 (13.56 MHz)**
- Kartu / gantungan kunci RFID Mifare Classic 13.56 MHz
- Kabel jumper *female-to-female* (minimal 7 helai)
- Kabel USB micro/Type-C (pastikan kabel data, bukan kabel charger saja)
- *Opsional:* LED Hijau (`GPIO 2`), LED Merah (`GPIO 4`), Buzzer aktif 3.3V (`GPIO 15`)

### 3.2 Wiring Pin (WAJIB Logika 3.3V)

> **PERINGATAN:** Modul RC522 bekerja pada tegangan **3.3V**. **Jangan hubungkan pin VCC RC522 ke 5V / VIN ESP32** karena dapat merusak modul secara permanen.

| Pin RC522 | Pin ESP32 (VSPI) | Fungsi |
| :--- | :--- | :--- |
| `3.3V` | `3V3` | Catu daya 3.3V |
| `GND` | `GND` | Ground |
| `RST` | `GPIO 22` | Reset modul |
| `SDA (SS)` | `GPIO 5` | SPI Chip Select |
| `SCK` | `GPIO 18` | SPI Clock |
| `MISO` | `GPIO 19` | Master In Slave Out |
| `MOSI` | `GPIO 23` | Master Out Slave In |

### 3.3 Upload Firmware
1. Instal **Arduino IDE** dan tambahkan board **esp32 by Espressif Systems** melalui Boards Manager.
2. Instal library **MFRC522** dan **ArduinoJson** melalui Library Manager.
3. Buka folder `firmware/esp32-rfid-attendance/`, salin `config.example.h` menjadi `config.h`.
4. Isi `WIFI_SSID`, `WIFI_PASSWORD` (jaringan 2.4 GHz), `API_BASE_URL` (IP LAN server, misal `http://192.168.1.50:3000`), `DEVICE_ID`, dan `DEVICE_API_KEY` dari halaman **RFID Devices**. (Anda juga bisa menyalin `config.h` otomatis dari menu **Panduan** di dashboard).
5. Pilih board **ESP32 Dev Module**, upload `esp32-rfid-attendance.ino`, lalu buka Serial Monitor pada **115200 baud**.

### 3.4 Arti Kode Respons API pada Serial Monitor
- `HTTP 201`: Absensi berhasil dicatat (`PRESENT` atau `LATE`).
- `HTTP 409`: Siswa sudah melakukan absensi hari ini (duplikat dicegah).
- `HTTP 404`: UID kartu belum terdaftar di menu Data Siswa.
- `HTTP 403`: Kartu berstatus `INACTIVE`, `LOST`, atau `BLOCKED`, atau perangkat dinonaktifkan.
- `HTTP 401`: `DEVICE_ID` atau `X-Device-Key` tidak valid.

---

## Bagian 4: Mode Database Produksi (PostgreSQL Eksternal)

Secara default lokal, sistem berjalan menggunakan PostgreSQL embedded (`@electric-sql/pglite`) di direktori `data/pgdata`. Untuk menghubungkan ke server PostgreSQL eksternal (VPS, Docker, RDS, atau Supabase):
1. Ubah `.env`:
   ```env
   DATABASE_DRIVER="pg"
   DATABASE_URL="postgresql://user:password@host:5432/presensi"
   ```
2. Jalankan migrasi skema ke database PostgreSQL tujuan (atau impor `prisma/migrations/0001_init/migration.sql`).
3. Mulai ulang server aplikasi dan buka `/setup` untuk inisialisasi awal.
