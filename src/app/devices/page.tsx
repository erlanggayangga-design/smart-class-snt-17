"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Plus,
  RefreshCw,
  Copy,
  KeyRound,
  Activity,
  Trash2,
  HeartPulse,
  X,
  BookOpen,
} from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorBanner } from "@/components/ui/EmptyState";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";

interface DeviceItem {
  id: string;
  deviceCode: string;
  name: string;
  location: string;
  apiKey: string;
  firmwareVersion: string;
  ipAddress: string | null;
  isActive: boolean;
  isOnline: boolean;
  lastSeenAt: string | null;
  lastSeenRelative: string;
  todayScans: number;
}

interface DeviceLogItem {
  id: string;
  eventType:
    | "TAP_SUCCESS"
    | "TAP_DUPLICATE"
    | "TAP_UNKNOWN_CARD"
    | "TAP_INACTIVE_CARD"
    | "HEARTBEAT"
    | "ERROR";
  cardUid: string | null;
  message: string;
  createdAt: string;
  timeFormatted: string;
}

const LOG_BADGE: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" | "neutral" }
> = {
  TAP_SUCCESS: { label: "Tap Berhasil", variant: "success" },
  TAP_DUPLICATE: { label: "Duplikat", variant: "warning" },
  TAP_UNKNOWN_CARD: { label: "Tak Terdaftar", variant: "danger" },
  TAP_INACTIVE_CARD: { label: "Kartu Nonaktif", variant: "danger" },
  HEARTBEAT: { label: "Heartbeat", variant: "neutral" },
  ERROR: { label: "Error", variant: "danger" },
};

export default function DevicesPage() {
  const { showToast } = useToast();

  const [devices, setDevices] = useState<DeviceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal tambah perangkat
  const [createOpen, setCreateOpen] = useState(false);
  const [newCode, setNewCode] = useState("");
  const [newName, setNewName] = useState("");
  const [newLocation, setNewLocation] = useState("");
  const [createError, setCreateError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  // Panel riwayat aktivitas perangkat
  const [selectedDevice, setSelectedDevice] = useState<DeviceItem | null>(null);
  const [logs, setLogs] = useState<DeviceLogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [busyDeviceId, setBusyDeviceId] = useState<string | null>(null);

  const loadDevices = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/devices", { cache: "no-store" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Gagal memuat daftar perangkat.");
        return;
      }
      setDevices(json.data);
    } catch {
      setError("Gagal menghubungi server untuk daftar perangkat.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDevices();
  }, [loadDevices]);

  const loadLogs = useCallback(async (device: DeviceItem) => {
    setSelectedDevice(device);
    setLogsLoading(true);
    try {
      const res = await fetch(`/api/devices/${device.id}/logs`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (json.ok) {
        setLogs(json.data);
      }
    } catch {
      showToast("error", "Gagal memuat riwayat perangkat.");
    } finally {
      setLogsLoading(false);
    }
  }, [showToast]);

  async function handleCreateDevice(e: React.FormEvent) {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/devices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceCode: newCode.trim().toUpperCase(),
          name: newName.trim(),
          location: newLocation.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setCreateError(json?.error?.message || "Gagal mendaftarkan perangkat.");
        return;
      }
      showToast("success", `Perangkat ${json.data.deviceCode} berhasil ditambahkan.`);
      setCreateOpen(false);
      setNewCode("");
      setNewName("");
      setNewLocation("");
      await loadDevices();
    } catch {
      setCreateError("Gagal terhubung ke server.");
    } finally {
      setCreating(false);
    }
  }

  async function handleSendHeartbeat(dev: DeviceItem) {
    setBusyDeviceId(dev.id);
    try {
      const res = await fetch("/api/devices/heartbeat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Device-Key": dev.apiKey,
        },
        body: JSON.stringify({
          deviceId: dev.deviceCode,
          firmwareVersion: dev.firmwareVersion || "1.2.0",
          ipAddress: dev.ipAddress || "127.0.0.1",
          rssi: -52,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal mengirim heartbeat.");
        return;
      }
      showToast("success", `${dev.deviceCode} kini berstatus Online.`);
      await loadDevices();
      if (selectedDevice?.id === dev.id) {
        await loadLogs(dev);
      }
    } catch {
      showToast("error", "Gagal mengirim heartbeat.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  async function handleRotateKey(dev: DeviceItem) {
    setBusyDeviceId(dev.id);
    try {
      const res = await fetch(`/api/devices/${dev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rotateApiKey: true }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal merotasi API key.");
        return;
      }
      showToast("warning", `API Key ${dev.deviceCode} diperbarui. Perbarui config.h ESP32.`);
      await loadDevices();
    } catch {
      showToast("error", "Gagal merotasi API key.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  async function handleToggleActive(dev: DeviceItem) {
    setBusyDeviceId(dev.id);
    try {
      const res = await fetch(`/api/devices/${dev.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !dev.isActive }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal memperbarui perangkat.");
        return;
      }
      showToast(
        "success",
        `${dev.deviceCode} ${!dev.isActive ? "diaktifkan" : "dinonaktifkan"}.`
      );
      await loadDevices();
    } catch {
      showToast("error", "Gagal mengubah status perangkat.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  async function handleDeleteDevice(dev: DeviceItem) {
    setBusyDeviceId(dev.id);
    try {
      const res = await fetch(`/api/devices/${dev.id}`, { method: "DELETE" });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal menghapus perangkat.");
        return;
      }
      showToast("success", `Perangkat ${dev.deviceCode} dihapus.`);
      if (selectedDevice?.id === dev.id) setSelectedDevice(null);
      await loadDevices();
    } catch {
      showToast("error", "Gagal menghapus perangkat.");
    } finally {
      setBusyDeviceId(null);
    }
  }

  function copyApiKey(apiKey: string) {
    navigator.clipboard?.writeText(apiKey);
    showToast("success", "API key disalin ke clipboard.");
  }

  const onlineCount = devices.filter((d) => d.isOnline).length;
  const offlineCount = devices.length - onlineCount;

  return (
    <AppShell
      title="RFID Devices"
      subtitle="Pantau status online/offline pembaca ESP32 + RC522, API key, dan riwayat aktivitasnya."
      onTapRecorded={() => {
        loadDevices();
        if (selectedDevice) loadLogs(selectedDevice);
      }}
      actions={
        <>
          <Button variant="secondary" onClick={loadDevices} loading={loading}>
            <RefreshCw className="h-3.5 w-3.5" />
            Segarkan
          </Button>
          <Button
            onClick={() => {
              setCreateError(null);
              setCreateOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Daftarkan Perangkat
          </Button>
        </>
      }
    >
      {/* Ringkasan Status Singkat */}
      <div className="mb-5 grid grid-cols-3 divide-x divide-[#E4E4DF] rounded-[6px] border border-[#E4E4DF] bg-white">
        <div className="px-4 py-3">
          <span className="text-[11px] font-medium text-[#575651]">
            Total Perangkat
          </span>
          <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-[#161614]">
            {devices.length}
          </p>
        </div>
        <div className="px-4 py-3">
          <span className="text-[11px] font-medium text-[#575651]">Online</span>
          <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-[#15623B]">
            {onlineCount}
          </p>
        </div>
        <div className="px-4 py-3">
          <span className="text-[11px] font-medium text-[#575651]">
            Offline
          </span>
          <p className="mt-0.5 text-[20px] font-semibold tabular-nums text-[#9B2226]">
            {offlineCount}
          </p>
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadDevices} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className={selectedDevice ? "lg:col-span-7" : "lg:col-span-12"}>
          {loading ? (
            <TableSkeleton rows={4} cols={5} />
          ) : devices.length === 0 ? (
            <EmptyState
              title="Belum ada perangkat ESP32 terdaftar"
              description="Daftarkan perangkat reader ESP32 + RC522 pertama Anda untuk mendapatkan Device ID dan API Key."
              action={
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button onClick={() => setCreateOpen(true)}>
                    <Plus className="h-3.5 w-3.5" />
                    Daftarkan Perangkat
                  </Button>
                  <Link
                    href="/guide?tab=hardware"
                    className="inline-flex h-9 items-center gap-1.5 rounded-[6px] border border-[#E4E4DF] bg-white px-3.5 text-[13px] font-medium text-[#161614] hover:bg-[#F7F7F5]"
                  >
                    <BookOpen className="h-3.5 w-3.5 text-[#575651]" />
                    Panduan Pemasangan Alat
                  </Link>
                </div>
              }
            />
          ) : (
            <div className="divide-y divide-[#E4E4DF] overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white">
              {devices.map((dev) => (
                <div
                  key={dev.id}
                  className={`p-4 transition-colors ${
                    selectedDevice?.id === dev.id ? "bg-[#F7F7F5]" : "bg-white"
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[13px] font-semibold text-[#161614]">
                          {dev.deviceCode}
                        </span>
                        <Badge variant={dev.isOnline ? "success" : "danger"}>
                          {dev.isOnline ? "Online" : "Offline"}
                        </Badge>
                        {!dev.isActive && (
                          <Badge variant="neutral">Dinonaktifkan</Badge>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] font-medium text-[#161614]">
                        {dev.name}
                      </p>
                      <p className="text-[12px] text-[#575651]">
                        {dev.location} · Firmware{" "}
                        <span className="font-mono">v{dev.firmwareVersion}</span>
                        {dev.ipAddress && (
                          <>
                            {" "}
                            · IP <span className="font-mono">{dev.ipAddress}</span>
                          </>
                        )}
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-[12px] font-medium tabular-nums text-[#161614]">
                        {dev.todayScans} scan hari ini
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#87857E]">
                        Terakhir terhubung: {dev.lastSeenRelative}
                      </p>
                    </div>
                  </div>

                  {/* Baris API Key & Aksi */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E4E4DF] pt-3">
                    <div className="flex items-center gap-1.5 rounded-[4px] border border-[#E4E4DF] bg-[#F7F7F5] px-2 py-1">
                      <span className="text-[11px] text-[#87857E]">API Key:</span>
                      <code className="font-mono text-[11px] text-[#161614]">
                        {dev.apiKey.slice(0, 12)}••••{dev.apiKey.slice(-4)}
                      </code>
                      <button
                        type="button"
                        onClick={() => copyApiKey(dev.apiKey)}
                        title="Salin API Key"
                        className="rounded p-0.5 text-[#575651] hover:text-[#161614]"
                      >
                        <Copy className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button
                        size="sm"
                        variant="secondary"
                        loading={busyDeviceId === dev.id}
                        onClick={() => handleSendHeartbeat(dev)}
                      >
                        <HeartPulse className="h-3.5 w-3.5" />
                        Uji Heartbeat
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => loadLogs(dev)}
                      >
                        <Activity className="h-3.5 w-3.5" />
                        Riwayat
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleRotateKey(dev)}
                        title="Buat ulang API key"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleToggleActive(dev)}
                      >
                        {dev.isActive ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteDevice(dev)}
                        aria-label={`Hapus ${dev.deviceCode}`}
                        className="text-[#9B2226] hover:bg-[#FDF0F0]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Panel Riwayat Aktivitas Perangkat */}
        {selectedDevice && (
          <section className="overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E4E4DF] px-4 py-3">
              <div className="min-w-0">
                <h2 className="truncate text-[14px] font-semibold text-[#161614]">
                  Riwayat: {selectedDevice.deviceCode}
                </h2>
                <p className="truncate text-[11px] text-[#575651]">
                  {selectedDevice.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDevice(null)}
                aria-label="Tutup panel riwayat"
                className="rounded p-1 text-[#87857E] hover:bg-[#F2F2EF] hover:text-[#161614]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {logsLoading ? (
              <div className="p-4">
                <TableSkeleton rows={5} cols={2} />
              </div>
            ) : logs.length === 0 ? (
              <div className="p-6 text-center text-[13px] text-[#87857E]">
                Belum ada riwayat aktivitas untuk perangkat ini.
              </div>
            ) : (
              <ul className="max-h-[540px] divide-y divide-[#E4E4DF] overflow-y-auto">
                {logs.map((log) => {
                  const cfg = LOG_BADGE[log.eventType] || LOG_BADGE.HEARTBEAT;
                  return (
                    <li key={log.id} className="space-y-1 px-4 py-3">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant={cfg.variant}>{cfg.label}</Badge>
                        <span className="font-mono text-[11px] tabular-nums text-[#87857E]">
                          {log.timeFormatted}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#161614]">{log.message}</p>
                      {log.cardUid && (
                        <p className="font-mono text-[11px] text-[#575651]">
                          UID {log.cardUid}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        )}
      </div>

      {/* Modal Daftarkan Perangkat */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Daftarkan Perangkat ESP32"
        description="API Key akan dibuat otomatis setelah perangkat disimpan."
        maxWidthClass="max-w-md"
      >
        {createError && (
          <div className="mb-3 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-3 py-2 text-[12px] text-[#9B2226]">
            {createError}
          </div>
        )}
        <form onSubmit={handleCreateDevice} className="space-y-3.5">
          <Input
            label="Device ID"
            required
            placeholder="ESP32-KANTIN-04"
            className="font-mono uppercase"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value.toUpperCase())}
            hint="Gunakan huruf besar, angka, dan tanda hubung (-)."
          />
          <Input
            label="Nama Perangkat"
            required
            placeholder="Gerbang Timur"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
          />
          <Input
            label="Lokasi Pemasangan"
            required
            placeholder="Koridor Sayap Timur"
            value={newLocation}
            onChange={(e) => setNewLocation(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setCreateOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={creating}>
              Simpan Perangkat
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
