/**
 * Firmware Presensi — RFID Attendance Management System
 * Target  : ESP32 DevKit v1 + MFRC522 (3.3V Logic)
 * Library : MFRC522 (miguelbalboa), ArduinoJson (>= 6.x / 7.x),
 *           WiFi, WiFiClientSecure, HTTPClient
 * Mendukung server Cloud HTTPS (Vercel) maupun Server LAN HTTP.
 */

#include <SPI.h>
#include <WiFi.h>
#include <WiFiClient.h>
#include <WiFiClientSecure.h>
#include <HTTPClient.h>
#include <MFRC522.h>
#include <ArduinoJson.h>

#if __has_include("config.h")
  #include "config.h"
#else
  #include "config.example.h"
#endif

MFRC522 mfrc522(RFID_SS_PIN, RFID_RST_PIN);

// Ring buffer sederhana untuk mencegah kartu yang sama terbaca berkali-kali
struct RecentTap {
  String uid;
  unsigned long timestamp;
};

constexpr size_t TAP_CACHE_SIZE = 8;
RecentTap recentTaps[TAP_CACHE_SIZE];
size_t tapCacheCursor = 0;

unsigned long lastHeartbeatMs = 0;
unsigned long lastWifiAttemptMs = 0;
bool wasWifiConnected = false;

// ----------------------------------------------------------------------------
// Indikator Buzzer & LED
// ----------------------------------------------------------------------------
void beepPattern(uint8_t count, uint16_t onMs, uint16_t offMs, uint8_t ledPin) {
  for (uint8_t i = 0; i < count; i++) {
    digitalWrite(ledPin, HIGH);
    digitalWrite(BUZZER_PIN, HIGH);
    delay(onMs);
    digitalWrite(ledPin, LOW);
    digitalWrite(BUZZER_PIN, LOW);
    if (i + 1 < count) {
      delay(offMs);
    }
  }
}

void signalSuccess() {
  beepPattern(1, 140, 0, LED_SUCCESS_PIN);
}

void signalWarning() {
  beepPattern(2, 90, 90, LED_SUCCESS_PIN);
}

void signalError() {
  beepPattern(3, 120, 80, LED_ERROR_PIN);
}

// ----------------------------------------------------------------------------
// Utilitas WiFi & Reconnect Non-Blocking
// ----------------------------------------------------------------------------
void connectWiFiInitial() {
  WiFi.mode(WIFI_STA);
  WiFi.setAutoReconnect(true);
  WiFi.persistent(false);

  Serial.printf("[WIFI] Menghubungkan ke SSID: %s\n", WIFI_SSID);
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);

  unsigned long startWait = millis();
  while (WiFi.status() != WL_CONNECTED && millis() - startWait < 12000UL) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();

  if (WiFi.status() == WL_CONNECTED) {
    wasWifiConnected = true;
    Serial.printf("[WIFI] Terhubung! IP: %s | RSSI: %d dBm\n",
                  WiFi.localIP().toString().c_str(), WiFi.RSSI());
  } else {
    wasWifiConnected = false;
    Serial.println("[WIFI] Belum terhubung saat boot. Akan mencoba ulang otomatis.");
  }
}

void maintainWiFi() {
  wl_status_t status = WiFi.status();
  if (status == WL_CONNECTED) {
    if (!wasWifiConnected) {
      wasWifiConnected = true;
      Serial.printf("[WIFI] Koneksi pulih! IP: %s | RSSI: %d dBm\n",
                    WiFi.localIP().toString().c_str(), WiFi.RSSI());
      lastHeartbeatMs = 0; // Segera kirim heartbeat setelah pulih
    }
    return;
  }

  if (wasWifiConnected) {
    wasWifiConnected = false;
    Serial.println("[WIFI] Koneksi terputus! Memulai mekanisme reconnect...");
  }

  unsigned long now = millis();
  if (now - lastWifiAttemptMs >= WIFI_RECONNECT_MS) {
    lastWifiAttemptMs = now;
    Serial.println("[WIFI] Mencoba menghubungkan ulang ke WiFi...");
    WiFi.disconnect(false);
    WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  }
}

// ----------------------------------------------------------------------------
// Utilitas RFID & Anti-Double-Read Lokal
// ----------------------------------------------------------------------------
String readCardUidHex() {
  String uidStr = "";
  for (byte i = 0; i < mfrc522.uid.size; i++) {
    if (i > 0) uidStr += ":";
    if (mfrc522.uid.uidByte[i] < 0x10) {
      uidStr += "0";
    }
    uidStr += String(mfrc522.uid.uidByte[i], HEX);
  }
  uidStr.toUpperCase();
  return uidStr;
}

bool isUidInCooldown(const String& uid) {
  unsigned long now = millis();
  for (size_t i = 0; i < TAP_CACHE_SIZE; i++) {
    if (recentTaps[i].uid == uid && (now - recentTaps[i].timestamp) < CARD_COOLDOWN_MS) {
      return true;
    }
  }
  return false;
}

void rememberUidTap(const String& uid) {
  recentTaps[tapCacheCursor].uid = uid;
  recentTaps[tapCacheCursor].timestamp = millis();
  tapCacheCursor = (tapCacheCursor + 1) % TAP_CACHE_SIZE;
}

// ----------------------------------------------------------------------------
// Helper HTTP / HTTPS (otomatis memilih WiFiClientSecure untuk https://)
// ----------------------------------------------------------------------------
bool beginHttpClient(
  HTTPClient& http,
  WiFiClient& plainClient,
  WiFiClientSecure& secureClient,
  const String& url
) {
  http.setTimeout(HTTP_TIMEOUT_MS);
  http.setFollowRedirects(HTTPC_STRICT_FOLLOW_REDIRECTS);

  if (url.startsWith("https://")) {
    #ifdef API_ROOT_CA
      secureClient.setCACert(API_ROOT_CA);
    #else
      secureClient.setInsecure();
    #endif
    return http.begin(secureClient, url);
  }

  return http.begin(plainClient, url);
}

// ----------------------------------------------------------------------------
// Komunikasi REST API Backend
// ----------------------------------------------------------------------------
void sendHeartbeat() {
  if (WiFi.status() != WL_CONNECTED) return;

  WiFiClient plainClient;
  WiFiClientSecure secureClient;
  HTTPClient http;
  String url = String(API_BASE_URL) + "/api/devices/heartbeat";

  if (!beginHttpClient(http, plainClient, secureClient, url)) {
    Serial.println("[HEARTBEAT] Gagal inisialisasi HTTPClient");
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_API_KEY);

  JsonDocument payload;
  payload["deviceId"] = DEVICE_ID;
  payload["firmwareVersion"] = FIRMWARE_VERSION;
  payload["ipAddress"] = WiFi.localIP().toString();
  payload["rssi"] = WiFi.RSSI();
  payload["freeHeap"] = ESP.getFreeHeap();

  String body;
  serializeJson(payload, body);

  int httpCode = http.POST(body);
  if (httpCode > 0) {
    Serial.printf("[HEARTBEAT] HTTP %d | RSSI: %d dBm\n", httpCode, WiFi.RSSI());
  } else {
    Serial.printf("[HEARTBEAT] Gagal kirim: %s\n", http.errorToString(httpCode).c_str());
  }
  http.end();
}

void submitAttendanceTap(const String& uid) {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("[API] Gagal kirim tap: WiFi sedang terputus.");
    signalError();
    return;
  }

  WiFiClient plainClient;
  WiFiClientSecure secureClient;
  HTTPClient http;
  String url = String(API_BASE_URL) + "/api/rfid/tap";

  if (!beginHttpClient(http, plainClient, secureClient, url)) {
    Serial.println("[API] Gagal membuka koneksi ke server.");
    signalError();
    return;
  }

  http.addHeader("Content-Type", "application/json");
  http.addHeader("X-Device-Key", DEVICE_API_KEY);

  JsonDocument payload;
  payload["deviceId"] = DEVICE_ID;
  payload["uid"] = uid;

  String body;
  serializeJson(payload, body);

  Serial.printf("[API] Mengirim UID %s ke %s...\n", uid.c_str(), url.c_str());
  int httpCode = http.POST(body);
  String response = http.getString();
  http.end();

  if (httpCode <= 0) {
    Serial.printf("[API] Error jaringan (%d): %s\n", httpCode, http.errorToString(httpCode).c_str());
    signalError();
    return;
  }

  JsonDocument resDoc;
  DeserializationError jsonErr = deserializeJson(resDoc, response);

  if (httpCode == 201 && !jsonErr && resDoc["ok"] == true) {
    const char* name = resDoc["data"]["student"]["fullName"] | "Siswa";
    const char* cls = resDoc["data"]["student"]["className"] | "-";
    const char* status = resDoc["data"]["attendance"]["status"] | "PRESENT";
    const char* timeStr = resDoc["data"]["attendance"]["checkInTimeFormatted"] | "-";
    Serial.printf("[OK 201] %s (%s) | Status: %s | Jam: %s\n", name, cls, status, timeStr);
    signalSuccess();
  } else if (httpCode == 409) {
    const char* msg = !jsonErr ? (resDoc["error"]["message"] | "Sudah absen hari ini") : "Sudah absen hari ini";
    Serial.printf("[DUPLIKAT 409] %s\n", msg);
    signalWarning();
  } else if (httpCode == 404) {
    Serial.printf("[TIDAK TERDAFTAR 404] Kartu %s belum terdaftar di sistem.\n", uid.c_str());
    signalError();
  } else if (httpCode == 401 || httpCode == 403) {
    const char* msg = !jsonErr ? (resDoc["error"]["message"] | "Akses ditolak") : "Akses ditolak";
    Serial.printf("[DITOLAK %d] %s\n", httpCode, msg);
    signalError();
  } else {
    Serial.printf("[SERVER %d] Respons: %s\n", httpCode, response.c_str());
    signalError();
  }
}

// ----------------------------------------------------------------------------
// Setup & Loop Utama
// ----------------------------------------------------------------------------
void setup() {
  Serial.begin(115200);
  delay(300);
  Serial.println("\n================================================");
  Serial.println("  PRESENSI — ESP32 RFID ATTENDANCE READER");
  Serial.printf("  Device ID: %s | Firmware: %s\n", DEVICE_ID, FIRMWARE_VERSION);
  Serial.println("================================================");

  pinMode(LED_SUCCESS_PIN, OUTPUT);
  pinMode(LED_ERROR_PIN, OUTPUT);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(LED_SUCCESS_PIN, LOW);
  digitalWrite(LED_ERROR_PIN, LOW);
  digitalWrite(BUZZER_PIN, LOW);

  // Inisialisasi SPI VSPI eksplisit agar pin sesuai dokumentasi
  SPI.begin(RFID_SCK_PIN, RFID_MISO_PIN, RFID_MOSI_PIN, RFID_SS_PIN);
  mfrc522.PCD_Init();
  delay(50);

  byte version = mfrc522.PCD_ReadRegister(MFRC522::VersionReg);
  if (version == 0x00 || version == 0xFF) {
    Serial.println("[RFID] PERINGATAN: Modul RC522 tidak terdeteksi! Periksa kabel SPI dan pastikan daya 3.3V.");
  } else {
    Serial.printf("[RFID] RC522 siap (Firmware chip: 0x%02X, level logika 3.3V)\n", version);
  }

  connectWiFiInitial();
  if (WiFi.status() == WL_CONNECTED) {
    sendHeartbeat();
    lastHeartbeatMs = millis();
  }
}

void loop() {
  maintainWiFi();

  unsigned long now = millis();
  if (WiFi.status() == WL_CONNECTED && (now - lastHeartbeatMs >= HEARTBEAT_INTERVAL_MS)) {
    lastHeartbeatMs = now;
    sendHeartbeat();
  }

  // Cek apakah ada kartu RFID baru di dekat antena RC522
  if (!mfrc522.PICC_IsNewCardPresent()) {
    delay(25);
    return;
  }

  if (!mfrc522.PICC_ReadCardSerial()) {
    delay(25);
    return;
  }

  String uid = readCardUidHex();
  mfrc522.PICC_HaltA();
  mfrc522.PCD_StopCrypto1();

  if (uid.length() == 0) {
    return;
  }

  if (isUidInCooldown(uid)) {
    Serial.printf("[COOLDOWN] Kartu %s diabaikan (baru saja dipindai < %lu dtk).\n",
                  uid.c_str(), CARD_COOLDOWN_MS / 1000UL);
    return;
  }

  rememberUidTap(uid);
  Serial.printf("[RFID] Kartu terbaca: %s\n", uid.c_str());
  submitAttendanceTap(uid);
}
