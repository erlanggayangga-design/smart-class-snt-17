"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Radio, Lock } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

export default function LoginPage() {
  const router = useRouter();
  const [checkingSetup, setCheckingSetup] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let mounted = true;
    fetch("/api/auth/setup", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!mounted) return;
        if (json.ok && json.data?.needsSetup) {
          router.replace("/setup");
          return;
        }
        setCheckingSetup(false);
      })
      .catch(() => {
        if (mounted) setCheckingSetup(false);
      });
    return () => {
      mounted = false;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Email atau kata sandi tidak sesuai.");
        return;
      }
      router.replace("/");
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setLoading(false);
    }
  }

  if (checkingSetup) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5]">
        <div className="flex items-center gap-2.5 rounded-[6px] border border-[#E4E4DF] bg-white px-4 py-3 text-[13px] text-[#575651]">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#161614] border-t-transparent" />
          Memeriksa status sistem...
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#F7F7F5] px-4 py-8">
      <div className="mx-auto flex w-full max-w-[400px] items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-[5px] border border-[#18181B] bg-[#18181B] text-white">
            <Radio className="h-3.5 w-3.5" />
          </div>
          <span className="text-[14px] font-semibold tracking-tight text-[#161614]">
            Presensi
          </span>
        </div>
        <span className="rounded-[4px] border border-[#E4E4DF] bg-white px-2 py-0.5 font-mono text-[11px] text-[#575651]">
          ESP32 · RC522
        </span>
      </div>

      <main className="mx-auto w-full max-w-[400px]">
        <div className="rounded-[6px] border border-[#E4E4DF] bg-white p-6">
          <div className="mb-5 border-b border-[#E4E4DF] pb-4">
            <h1 className="text-[18px] font-semibold tracking-tight text-[#161614]">
              Masuk ke Panel Sekolah
            </h1>
            <p className="mt-1 text-[13px] text-[#575651]">
              Gunakan akun administrator atau operator untuk mengelola absensi RFID.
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

          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Email"
              name="email"
              type="email"
              required
              autoComplete="email"
              placeholder="admin@sekolah.sch.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />

            <Input
              label="Kata Sandi"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />

            <div className="pt-1">
              <Button
                type="submit"
                loading={loading}
                className="w-full justify-center"
              >
                <Lock className="h-3.5 w-3.5" />
                Masuk Dashboard
              </Button>
            </div>
          </form>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[400px] text-center text-[11px] text-[#87857E]">
        Sistem Manajemen Kehadiran Siswa Berbasis RFID & PostgreSQL
      </footer>
    </div>
  );
}
