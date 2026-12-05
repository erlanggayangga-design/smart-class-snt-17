"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, Check, Cpu } from "lucide-react";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/ToastProvider";

interface DeviceItem {
  id: string;
  deviceCode: string;
  name: string;
  apiKey: string;
}

export function ConfigSnippetCard() {
  const { showToast } = useToast();
  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [origin, setOrigin] = useState("http://IP_SERVER_ANDA:3000");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location?.origin) {
      const orig = window.location.origin;
      setOrigin(
        orig.includes("localhost") || orig.includes("127.0.0.1")
          ? "http://192.168.1.50:3000"
          : orig
      );
    }

    fetch("/api/devices", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && Array.isArray(json.data) && json.data.length > 0) {
          setDevices(json.data);
          setSelectedId(json.data[0].id);
        }
      })
      .catch(() => {});
  }, []);

  const selectedDevice = devices.find((d) => d.id === selectedId);
  const deviceIdValue = selectedDevice?.deviceCode || "ESP32-GATE-01";
  const apiKeyValue =
    selectedDevice?.apiKey || "SALIN_API_KEY_DARI_HALAMAN_RFID_DEVICES";

  const configText = `#pragma once

#define WIFI_SSID               "NAMA_WIFI_SEKOLAH"
#define WIFI_PASSWORD           "PASSWORD_WIFI_SEKOLAH"

// Alamat domain Vercel (HTTPS) atau IP LAN server lokal (HTTP)
#define API_BASE_URL            "${origin}"

#define DEVICE_ID               "${deviceIdValue}"
#define DEVICE_API_KEY          "${apiKeyValue}"
#define FIRMWARE_VERSION        "1.3.0"

// Pin SPI ESP32 <-> MFRC522 (Logika 3.3V)
#define RFID_SS_PIN             5
#define RFID_RST_PIN            22
#define RFID_SCK_PIN            18
#define RFID_MISO_PIN           19
#define RFID_MOSI_PIN           23

#define LED_SUCCESS_PIN         2
#define LED_ERROR_PIN           4
#define BUZZER_PIN              15

#define CARD_COOLDOWN_MS        5000UL
#define HEARTBEAT_INTERVAL_MS   180000UL
#define WIFI_RECONNECT_MS       5000UL
#define HTTP_TIMEOUT_MS         10000`;

  function handleCopy() {
    navigator.clipboard?.writeText(configText);
    setCopied(true);
    showToast("success", "Isi config.h disalin ke clipboard.");
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="space-y-3 rounded-[6px] border border-[#E4E4DF] bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-[220px] flex-1">
          {devices.length > 0 ? (
            <Select
              label="Pilih Perangkat Terdaftar untuk Isi Otomatis"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {devices.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.deviceCode} — {d.name}
                </option>
              ))}
            </Select>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] px-3 py-2 text-[12px] text-[#575651]">
              <span className="flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 text-[#87857E]" />
                Belum ada perangkat terdaftar — contoh di bawah memakai nilai placeholder.
              </span>
              <Link
                href="/devices"
                className="font-medium text-[#161614] underline underline-offset-2"
              >
                Daftarkan Perangkat
              </Link>
            </div>
          )}
        </div>

        <Button variant="secondary" size="sm" onClick={handleCopy}>
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#15623B]" />
              Tersalin
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              Salin config.h
            </>
          )}
        </Button>
      </div>

      <pre className="max-h-72 overflow-auto rounded-[6px] bg-[#161614] p-3.5 font-mono text-[11.5px] leading-relaxed text-[#E4E4DF]">
        {configText}
      </pre>
    </div>
  );
}
