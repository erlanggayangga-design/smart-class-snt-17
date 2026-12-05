"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Radio, ArrowRight, Check } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function SetupPage() {
  const router = useRouter();
  const [checking, setChecking] = useState(true);

  const [schoolName, setSchoolName] = useState("");
  const [schoolAddress, setSchoolAddress] = useState("");
  const [academicYear, setAcademicYear] = useState("2026/2027");
  const [checkInStartTime, setCheckInStartTime] = useState("06:30");
  const [onTimeDeadline, setOnTimeDeadline] = useState("07:15");

  const [adminName, setAdminName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/setup", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!mounted) return;
        if (json.ok && json.data?.needsSetup === false) {
          router.replace("/login");
          return;
        }
        setChecking(false);
      })
      .catch(() => {
        if (mounted) setChecking(false);
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: "Konfirmasi kata sandi tidak cocok." });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolName: schoolName.trim(),
          schoolAddress: schoolAddress.trim(),
          academicYear: academicYear.trim(),
          checkInStartTime,
          onTimeDeadline,
          adminName: adminName.trim(),
          email: email.trim(),
          password,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json?.error?.fields) {
          setFieldErrors(json.error.fields);
        }
        setError(json?.error?.message || "Gagal menyelesaikan setup awal.");
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5]">
        <div className="flex items-center gap-2.5 rounded-[6px] border border-[#E4E4DF] bg-white px-4 py-3 text-[13px] text-[#575651]">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#161614] border-t-transparent" />
          Memeriksa status instalasi...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] px-4 py-8 sm:py-12">
      <div className="mx-auto max-w-[540px]">
        {/* Header Ringkas */}
        <div className="mb-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-[5px] bg-[#18181B] text-white">
              <Radio className="h-3.5 w-3.5" />
            </div>
            <span className="text-[14px] font-semibold tracking-tight text-[#161614]">
              Presensi
            </span>
          </div>
          <span className="rounded-[4px] border border-[#E4E4DF] bg-white px-2 py-0.5 font-mono text-[11px] text-[#575651]">
            Instalasi Awal
          </span>
        </div>

        <div className="rounded-[6px] border border-[#E4E4DF] bg-white p-5 sm:p-6">
          <div className="mb-5 border-b border-[#E4E4DF] pb-4">
            <h1 className="text-[19px] font-semibold tracking-tight text-[#161614]">
              Konfigurasi Awal Sistem
            </h1>
            <p className="mt-1 text-[13px] text-[#575651]">
              Database masih kosong. Lengkapi profil sekolah dan buat akun administrator pertama untuk mulai menggunakan sistem absensi RFID.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="mb-4 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-3 py-2.5 text-[12px] text-[#9B2226]"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Bagian 1: Sekolah & Jam Masuk */}
            <div className="space-y-3.5">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#575651]">
                1. Profil Sekolah & Jadwal Masuk
              </h2>
              <Input
                label="Nama Sekolah / Institusi"
                required
                placeholder="Contoh: SMA Negeri 1 Harapan"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                error={fieldErrors.schoolName}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Alamat Sekolah (Opsional)"
                  placeholder="Jl. Merdeka No. 10"
                  value={schoolAddress}
                  onChange={(e) => setSchoolAddress(e.target.value)}
                  error={fieldErrors.schoolAddress}
                />
                <Input
                  label="Tahun Ajaran"
                  required
                  placeholder="2026/2027"
                  value={academicYear}
                  onChange={(e) => setAcademicYear(e.target.value)}
                  error={fieldErrors.academicYear}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input
                  label="Jam Mulai Absensi"
                  type="time"
                  required
                  value={checkInStartTime}
                  onChange={(e) => setCheckInStartTime(e.target.value)}
                  error={fieldErrors.checkInStartTime}
                />
                <Input
                  label="Batas Jam Tepat Waktu"
                  type="time"
                  required
                  value={onTimeDeadline}
                  onChange={(e) => setOnTimeDeadline(e.target.value)}
                  error={fieldErrors.onTimeDeadline}
                />
              </div>
            </div>

            {/* Bagian 2: Akun Administrator */}
            <div className="space-y-3.5 border-t border-[#E4E4DF] pt-5">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[#575651]">
                2. Akun Administrator Utama
              </h2>
              <Input
                label="Nama Lengkap Administrator"
                required
                placeholder="Contoh: Drs. Ahmad Subarjo"
                value={adminName}
                onChange={(e) => setAdminName(e.target.value)}
                error={fieldErrors.adminName}
              />
              <Input
                label="Email Login"
                type="email"
                required
                autoComplete="email"
                placeholder="admin@sekolah.sch.id"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Kata Sandi"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Minimal 6 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                />
                <Input
                  label="Konfirmasi Kata Sandi"
                  type="password"
                  required
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  error={fieldErrors.confirmPassword}
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#E4E4DF] pt-4">
              <span className="flex items-center gap-1.5 text-[11px] text-[#87857E]">
                <Check className="h-3.5 w-3.5 text-[#15623B]" />
                Halaman ini otomatis terkunci setelah selesai
              </span>
              <Button type="submit" loading={submitting}>
                Simpan & Buka Dashboard
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
