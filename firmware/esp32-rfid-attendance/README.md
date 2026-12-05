# Firmware ESP32 + RFID RC522 — Presensi

Firmware Arduino C++ untuk perangkat pembaca kartu absensi berbasis **ESP32** dan modul **RFID RC522 (13.56 MHz)**.

## Wiring Pin (WAJIB Logika 3.3V)

> **PERINGATAN KERAS:** Modul RFID RC522 bekerja pada tegangan **3.3V**. **Jangan pernah menghubungkan pin VCC RC522 ke pin 5V / VIN ESP32** karena dapat merusak chip MFRC522 secara permanen.

| Pin RC522 | Pin ESP32 (VSPI) | Fungsi |
| :--- | :--- | :--- |
| `3.3V` | `3V3` | Catu daya 3.3V |
| `GND` | `GND` | Ground |
| `RST` | `GPIO 22` | Reset modul |
| `SDA (SS)` | `GPIO 5` | SPI Chip Select |
| `SCK` | `GPIO 18` | SPI Clock |
| `MISO` | `GPIO 19` | SPI Master In Slave Out |
| `MOSI` | `GPIO 23` | SPI Master Out Slave In |
| `IRQ` | *Tidak dihubungkan* | Opsional |

Indikator opsional:
- `GPIO 2` -> LED Hijau / Built-in LED (berhasil)
- `GPIO 4` -> LED Merah (ditolak / error)
- `GPIO 15` -> Buzzer aktif 3.3V

## Library yang Dibutuhkan (Arduino IDE / PlatformIO)
1. **MFRC522** oleh GithubCommunity / Miguel Balboa
2. **ArduinoJson** oleh Benoit Blanchon (versi 7.x atau 6.21+)
3. **WiFi** & **HTTPClient** (bawaan ESP32 Arduino Core)

## Langkah Konfigurasi & Flashing
1. Buka dashboard **RFID Devices**, daftarkan perangkat (atau gunakan perangkat bawaan seperti `ESP32-GATE-01`), lalu salin **Device ID** dan **API Key**.
2. Salin `config.example.h` menjadi `config.h` di folder yang sama dengan `.ino`.
3. Isi `WIFI_SSID`, `WIFI_PASSWORD`, `API_BASE_URL` (contoh `https://presensi-anda.vercel.app` atau `http://192.168.1.50:3000` untuk LAN), `DEVICE_ID`, dan `DEVICE_API_KEY`.
4. Firmware mendukung otomatis **`https://`** (Vercel/Cloud) dan **`http://`** (LAN), dengan interval heartbeat 3 menit (`180000UL`) agar hemat kuota serverless.
5. Pilih board **ESP32 Dev Module** di Arduino IDE, baud rate Serial Monitor `115200`, lalu Upload.

## Contoh Output Serial Monitor
```text
================================================
  PRESENSI — ESP32 RFID ATTENDANCE READER
  Device ID: ESP32-GATE-01 | Firmware: 1.3.0
================================================
[RFID] RC522 siap (Firmware chip: 0x92, level logika 3.3V)
[WIFI] Terhubung! IP: 192.168.1.114 | RSSI: -54 dBm
[HEARTBEAT] HTTP 200 | RSSI: -54 dBm
[RFID] Kartu terbaca: A4:1F:90:2B
[API] Mengirim UID A4:1F:90:2B ke https://presensi-anda.vercel.app/api/rfid/tap...
[OK 201] Aditya Pratama (X-IPA-1) | Status: PRESENT | Jam: 06:58:14
```
