"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ErrorBanner } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";

export default function SettingsPage() {
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Jadwal & aturan absensi
  const [checkInStartTime, setCheckInStartTime] = useState("06:30");
  const [onTimeDeadline, setOnTimeDeadline] = useState("07:15");
  const [lateGraceMinutes, setLateGraceMinutes] = useState("0");
  const [duplicateCooldownSeconds, setDuplicateCooldownSeconds] = useState("60");
  const [deviceOfflineTimeoutSeconds, setDeviceOfflineTimeoutSeconds] =
    useState("120");
  const [savingSchedule, setSavingSchedule] = useState(false);

  // Pengaturan sekolah
  const [schoolName, setSchoolName] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [academicYear, setAcademicYear] = useState("");
  const [timezone, setTimezone] = useState("Asia/Jakarta");
  const [savingSchool, setSavingSchool] = useState(false);

  // Pengaturan akun
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [savingAccount, setSavingAccount] = useState(false);
  const [accountError, setAccountError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [setRes, meRes] = await Promise.all([
        fetch("/api/settings", { cache: "no-store" }),
        fetch("/api/auth/me", { cache: "no-store" }),
      ]);
      const setJson = await setRes.json();
      const meJson = await meRes.json();

      if (!setRes.ok || !setJson.ok) {
        setError(setJson?.error?.message || "Gagal memuat pengaturan.");
        return;
      }

      const s = setJson.data;
      setCheckInStartTime(s.checkInStartTime);
      setOnTimeDeadline(s.onTimeDeadline);
      setLateGraceMinutes(String(s.lateGraceMinutes));
      setDuplicateCooldownSeconds(String(s.duplicateCooldownSeconds));
      setDeviceOfflineTimeoutSeconds(String(s.deviceOfflineTimeoutSeconds));
      setSchoolName(s.schoolName);
      setSchoolAddress(s.schoolAddress);
      setAcademicYear(s.academicYear);
      setTimezone(s.timezone);

      if (meJson.ok && meJson.data?.user) {
        setAccountName(meJson.data.user.name);
        setAccountEmail(meJson.data.user.email);
      }
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  async function handleSaveSchedule(e: React.FormEvent) {
    e.preventDefault();
    setSavingSchedule(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          checkInStartTime,
          onTimeDeadline,
          lateGraceMinutes: Number(lateGraceMinutes),
          duplicateCooldownSeconds: Number(duplicateCooldownSeconds),
          deviceOfflineTimeoutSeconds: Number(deviceOfflineTimeoutSeconds),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal menyimpan jadwal.");
        return;
      }
      showToast("success", "Pengaturan jam masuk & keterlambatan disimpan.");
    } catch {
      showToast("error", "Gangguan jaringan saat menyimpan jadwal.");
    } finally {
      setSavingSchedule(false);
    }
  }

  async function handleSaveSchool(e: React.FormEvent) {
    e.preventDefault();
    setSavingSchool(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: schoolName.trim(),
          schoolAddress: schoolAddress.trim(),
          academicYear: academicYear.trim(),
          timezone: timezone.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal menyimpan profil sekolah.");
        return;
      }
      showToast("success", "Profil sekolah berhasil diperbarui.");
    } catch {
      showToast("error", "Gangguan jaringan saat menyimpan profil sekolah.");
    } finally {
      setSavingSchool(false);
    }
  }

  async function handleSaveAccount(e: React.FormEvent) {
    e.preventDefault();
    setAccountError(null);
    setSavingAccount(true);
    try {
      const payload: Record<string, string> = {
        name: accountName.trim(),
        email: accountEmail.trim(),
      };
      if (newPassword.trim()) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      const res = await fetch("/api/settings/account", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setAccountError(json?.error?.message || "Gagal memperbarui akun.");
        return;
      }
      setCurrentPassword("");
      setNewPassword("");
      showToast("success", "Pengaturan akun berhasil diperbarui.");
    } catch {
      setAccountError("Gagal terhubung ke server.");
    } finally {
      setSavingAccount(false);
    }
  }

  return (
    <AppShell
      title="Settings"
      subtitle="Atur jam masuk, batas keterlambatan, profil sekolah, dan akun administrator."
    >
      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={loadSettings} />
        </div>
      )}

      {loading ? (
        <div className="space-y-5">
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : (
        <div className="space-y-6">
          {/* Bagian 1: Jam Masuk & Batas Keterlambatan */}
          <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <div className="mb-4 border-b border-[#E4E4DF] pb-3">
              <h2 className="text-[15px] font-semibold text-[#161614]">
                Jam Masuk & Batas Keterlambatan
              </h2>
              <p className="mt-0.5 text-[12px] text-[#575651]">
                Menentukan perhitungan status Hadir vs Terlambat saat kartu RFID dipindai.
              </p>
            </div>

            <form onSubmit={handleSaveSchedule} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <Input
                  label="Jam Mulai Absensi"
                  type="time"
                  required
                  value={checkInStartTime}
                  onChange={(e) => setCheckInStartTime(e.target.value)}
                />
                <Input
                  label="Batas Jam Tepat Waktu"
                  type="time"
                  required
                  value={onTimeDeadline}
                  onChange={(e) => setOnTimeDeadline(e.target.value)}
                  hint="Tap setelah jam ini + toleransi dicatat Terlambat."
                />
                <Input
                  label="Toleransi Keterlambatan (menit)"
                  type="number"
                  min={0}
                  max={120}
                  required
                  value={lateGraceMinutes}
                  onChange={(e) => setLateGraceMinutes(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Cooldown Anti-Duplikat (detik)"
                  type="number"
                  min={5}
                  max={600}
                  required
                  value={duplicateCooldownSeconds}
                  onChange={(e) => setDuplicateCooldownSeconds(e.target.value)}
                  hint="Jeda pengamanan selain validasi satu kali absen per hari."
                />
                <Input
                  label="Batas Timeout Offline Perangkat (detik)"
                  type="number"
                  min={30}
                  max={3600}
                  required
                  value={deviceOfflineTimeoutSeconds}
                  onChange={(e) =>
                    setDeviceOfflineTimeoutSeconds(e.target.value)
                  }
                  hint="Perangkat ESP32 dianggap Offline jika tidak mengirim heartbeat melewati batas ini."
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" loading={savingSchedule}>
                  <Save className="h-3.5 w-3.5" />
                  Simpan Jadwal
                </Button>
              </div>
            </form>
          </section>

          {/* Bagian 2: Pengaturan Sekolah */}
          <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <div className="mb-4 border-b border-[#E4E4DF] pb-3">
              <h2 className="text-[15px] font-semibold text-[#161614]">
                Pengaturan Sekolah
              </h2>
              <p className="mt-0.5 text-[12px] text-[#575651]">
                Identitas sekolah dan zona waktu yang digunakan untuk laporan absensi dan CSV.
              </p>
            </div>

            <form onSubmit={handleSaveSchool} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nama Sekolah"
                  required
                  value={schoolName}
                  onChange={(e) => setSchoolName(e.target.value)}
                />
                <Input
                  label="Tahun Ajaran"
                  required
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <Input
                    label="Alamat Sekolah"
                    required
                    value={schoolAddress}
                    onChange={(e) => setSchoolAddress(e.target.value)}
                  />
                </div>
                <Input
                  label="Zona Waktu (IANA)"
                  required
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  hint="Contoh: Asia/Jakarta, Asia/Makassar, Asia/Jayapura"
                />
              </div>
              <div className="flex justify-end pt-1">
                <Button type="submit" loading={savingSchool}>
                  <Save className="h-3.5 w-3.5" />
                  Simpan Profil Sekolah
                </Button>
              </div>
            </form>
          </section>

          {/* Bagian 3: Pengaturan Akun */}
          <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <div className="mb-4 border-b border-[#E4E4DF] pb-3">
              <h2 className="text-[15px] font-semibold text-[#161614]">
                Pengaturan Akun
              </h2>
              <p className="mt-0.5 text-[12px] text-[#575651]">
                Perbarui informasi profil atau ganti kata sandi akun yang sedang masuk.
              </p>
            </div>

            {accountError && (
              <div className="mb-4 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-3 py-2 text-[12px] text-[#9B2226]">
                {accountError}
              </div>
            )}

            <form onSubmit={handleSaveAccount} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Nama Lengkap"
                  required
                  value={accountName}
                  onChange={(e) => setAccountName(e.target.value)}
                />
                <Input
                  label="Email Login"
                  type="email"
                  required
                  value={accountEmail}
                  onChange={(e) => setAccountEmail(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[#E4E4DF] pt-4 sm:grid-cols-2">
                <Input
                  label="Kata Sandi Saat Ini"
                  type="password"
                  placeholder="Wajib diisi jika mengganti kata sandi"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
                <Input
                  label="Kata Sandi Baru (Opsional)"
                  type="password"
                  placeholder="Minimal 6 karakter"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>

              <div className="flex justify-end pt-1">
                <Button type="submit" loading={savingAccount}>
                  <Save className="h-3.5 w-3.5" />
                  Simpan Akun
                </Button>
              </div>
            </form>
          </section>
        </div>
      )}
    </AppShell>
  );
}
