"use client";

import React, { useEffect, useState } from "react";
import { Radio, Send } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";

interface DeviceOption {
  id: string;
  deviceCode: string;
  name: string;
  apiKey: string;
  isActive: boolean;
}

interface StudentPreset {
  id: string;
  fullName: string;
  nis: string;
  className: string;
  uid: string;
  cardStatus: string;
}

export function TapSimulatorModal({
  open,
  onClose,
  onSuccess,
}: {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}) {
  const [devices, setDevices] = useState<DeviceOption[]>([]);
  const [students, setStudents] = useState<StudentPreset[]>([]);
  const [selectedDeviceCode, setSelectedDeviceCode] = useState("");
  const [uid, setUid] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{
    status: number;
    body: unknown;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setResult(null);

    Promise.all([
      fetch("/api/devices", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/students?page=1&pageSize=30", { cache: "no-store" }).then((r) =>
        r.json()
      ),
    ])
      .then(([devJson, stuJson]) => {
        if (devJson.ok && Array.isArray(devJson.data)) {
          const activeDevs = devJson.data.filter(
            (d: DeviceOption) => d.isActive
          );
          setDevices(activeDevs);
          if (activeDevs.length > 0) {
            setSelectedDeviceCode((prev) => prev || activeDevs[0].deviceCode);
          }
        }
        if (stuJson.ok && Array.isArray(stuJson.data)) {
          const list: StudentPreset[] = stuJson.data
            .filter((s: { card?: { uid?: string } }) => s.card?.uid)
            .map(
              (s: {
                id: string;
                fullName: string;
                nis: string;
                schoolClass?: { name: string };
                card: { uid: string; status: string };
              }) => ({
                id: s.id,
                fullName: s.fullName,
                nis: s.nis,
                className: s.schoolClass?.name || "-",
                uid: s.card.uid,
                cardStatus: s.card.status,
              })
            );
          setStudents(list);
          if (list.length > 0) {
            setUid((prev) => prev || list[0].uid);
          }
        }
      })
      .catch(() => {});
  }, [open]);

  async function handleSimulateTap(e: React.FormEvent) {
    e.preventDefault();
    const device = devices.find((d) => d.deviceCode === selectedDeviceCode);
    if (!device) return;

    setSubmitting(true);
    setResult(null);
    try {
      const res = await fetch("/api/rfid/tap", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Device-Key": device.apiKey,
        },
        body: JSON.stringify({
          deviceId: device.deviceCode,
          uid: uid.trim(),
        }),
      });
      const json = await res.json();
      setResult({ status: res.status, body: json });
      onSuccess?.();
    } catch {
      setResult({
        status: 0,
        body: { ok: false, error: { message: "Gagal menghubungi endpoint /api/rfid/tap" } },
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Simulasi Tap Kartu ESP32"
      description="Mengirim payload HTTP POST langsung ke /api/rfid/tap menggunakan header X-Device-Key layaknya perangkat fisik."
    >
      <form onSubmit={handleSimulateTap} className="space-y-4">
        <Select
          label="Perangkat Reader (ESP32)"
          value={selectedDeviceCode}
          onChange={(e) => setSelectedDeviceCode(e.target.value)}
        >
          {devices.length === 0 ? (
            <option value="">Tidak ada perangkat aktif</option>
          ) : (
            devices.map((dev) => (
              <option key={dev.id} value={dev.deviceCode}>
                {dev.deviceCode} — {dev.name}
              </option>
            ))
          )}
        </Select>

        <Select
          label="Pilih Kartu Siswa Terdaftar (Opsional)"
          value={students.some((s) => s.uid === uid) ? uid : ""}
          onChange={(e) => {
            if (e.target.value) setUid(e.target.value);
          }}
        >
          <option value="">-- Pilih preset siswa atau ketik UID manual --</option>
          {students.map((s) => (
            <option key={s.id} value={s.uid}>
              {s.uid} · {s.fullName} ({s.className}) [{s.cardStatus}]
            </option>
          ))}
        </Select>

        <Input
          label="UID Kartu RFID"
          placeholder="Contoh: A4:1F:90:2B atau FF:00:11:22"
          className="font-mono uppercase"
          value={uid}
          onChange={(e) => setUid(e.target.value.toUpperCase())}
          required
          hint="Coba masukkan UID acak seperti DE:AD:BE:EF untuk menguji penolakan kartu tidak terdaftar."
        />

        <div className="flex justify-end gap-2 pt-1">
          <Button variant="secondary" onClick={onClose}>
            Tutup
          </Button>
          <Button
            type="submit"
            loading={submitting}
            disabled={!selectedDeviceCode || !uid.trim()}
          >
            <Send className="h-3.5 w-3.5" />
            Kirim Tap ke API
          </Button>
        </div>
      </form>

      {result && (
        <div className="mt-4 rounded-[6px] border border-[#E4E4DF] bg-[#161614] p-3 text-[#F7F7F5]">
          <div className="mb-1.5 flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 font-mono text-[#D0CFC7]">
              <Radio className="h-3 w-3" />
              Serial / HTTP Response
            </span>
            <span
              className={`rounded px-1.5 py-0.5 font-mono font-semibold ${
                result.status === 201
                  ? "bg-[#15623B] text-white"
                  : result.status === 409
                  ? "bg-[#8A5300] text-white"
                  : "bg-[#9B2226] text-white"
              }`}
            >
              HTTP {result.status}
            </span>
          </div>
          <pre className="max-h-52 overflow-auto font-mono text-[11px] leading-relaxed text-[#E4E4DF]">
            {JSON.stringify(result.body, null, 2)}
          </pre>
        </div>
      )}
    </Modal>
  );
}
