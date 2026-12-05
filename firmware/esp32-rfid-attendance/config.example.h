#pragma once

// ============================================================================
// KONFIGURASI PERANGKAT ESP32 + RC522 — PRESENSI RFID ATTENDANCE
// Salin file ini menjadi `config.h` sebelum melakukan upload ke ESP32.
// ============================================================================

// Kredensial WiFi (2.4 GHz)
#define WIFI_SSID               "NAMA_WIFI_SEKOLAH"
#define WIFI_PASSWORD           "PASSWORD_WIFI_SEKOLAH"

// Alamat Backend Next.js (gunakan IP LAN server yang dapat diakses ESP32)
// Contoh: "http://192.168.1.50:3000" atau domain HTTPS produksi
#define API_BASE_URL            "http://192.168.1.50:3000"

// Identitas Perangkat (harus sama dengan yang terdaftar di halaman RFID Devices)
#define DEVICE_ID               "ESP32-GATE-01"
#define DEVICE_API_KEY          "esp_gate_01_dev_key_2026_presensi"
#define FIRMWARE_VERSION        "1.2.0"

// Konfigurasi Pin SPI ESP32 <-> MFRC522
// PENTING: Hubungkan VCC RC522 ke pin 3.3V ESP32 (JANGAN 5V!)
#define RFID_SS_PIN             5     // SDA / SS -> GPIO 5
#define RFID_RST_PIN            22    // RST      -> GPIO 22
#define RFID_SCK_PIN            18    // SCK      -> GPIO 18
#define RFID_MISO_PIN           19    // MISO     -> GPIO 19
#define RFID_MOSI_PIN           23    // MOSI     -> GPIO 23

// Pin Indikator Opsional (Active HIGH)
#define LED_SUCCESS_PIN         2     // LED builtin ESP32
#define LED_ERROR_PIN           4     // LED merah eksternal (opsional)
#define BUZZER_PIN              15    // Buzzer aktif 3.3V (opsional)

// Pengaturan Waktu & Anti-Double-Tap (dalam milidetik)
#define CARD_COOLDOWN_MS        5000UL    // Cegah kartu sama dibaca ulang < 5 detik
#define HEARTBEAT_INTERVAL_MS   30000UL   // Kirim status online setiap 30 detik
#define WIFI_RECONNECT_MS       5000UL    // Interval coba ulang WiFi saat putus
#define HTTP_TIMEOUT_MS         8000      // Batas timeout HTTPClient
