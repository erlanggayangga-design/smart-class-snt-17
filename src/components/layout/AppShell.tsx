"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  CalendarCheck,
  Cpu,
  Settings,
  LogOut,
  Radio,
  ScanLine,
  BookOpen,
} from "lucide-react";
import { TapSimulatorModal } from "@/components/rfid/TapSimulatorModal";

interface AuthUser {
  userId: string;
  name: string;
  email: string;
  role: string;
}

interface NavItem {
  href: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", shortLabel: "Overview", icon: LayoutDashboard },
  { href: "/students", label: "Data Siswa", shortLabel: "Siswa", icon: Users },
  {
    href: "/attendance",
    label: "Attendance",
    shortLabel: "Absensi",
    icon: CalendarCheck,
  },
  {
    href: "/devices",
    label: "RFID Devices",
    shortLabel: "Perangkat",
    icon: Cpu,
  },
  { href: "/settings", label: "Settings", shortLabel: "Setelan", icon: Settings },
  { href: "/guide", label: "Panduan", shortLabel: "Panduan", icon: BookOpen },
];

const MOBILE_BOTTOM_NAV = NAV_ITEMS.slice(0, 5);

export function AppShell({
  title,
  subtitle,
  actions,
  onTapRecorded,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  onTapRecorded?: () => void;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [schoolName, setSchoolName] = useState("Presensi");
  const [deviceStats, setDeviceStats] = useState<{
    online: number;
    total: number;
  }>({ online: 0, total: 0 });
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [simOpen, setSimOpen] = useState(false);

  const loadShellStatus = useCallback(async () => {
    try {
      const meRes = await fetch("/api/auth/me", { cache: "no-store" });
      if (meRes.status === 401) {
        try {
          const setupRes = await fetch("/api/auth/setup", { cache: "no-store" });
          const setupJson = await setupRes.json();
          if (setupJson.ok && setupJson.data?.needsSetup) {
            router.replace("/setup");
            return;
          }
        } catch {
          // Lanjut ke /login bila pemeriksaan setup gagal
        }
        router.replace("/login");
        return;
      }
      const meJson = await meRes.json();
      if (!meJson.ok) {
        router.replace("/login");
        return;
      }
      setUser(meJson.data.user);
      if (meJson.data.schoolName) {
        setSchoolName(meJson.data.schoolName);
      }

      const devRes = await fetch("/api/devices", { cache: "no-store" });
      if (devRes.ok) {
        const devJson = await devRes.json();
        if (devJson.ok && Array.isArray(devJson.data)) {
          const online = devJson.data.filter(
            (d: { isOnline?: boolean }) => d.isOnline
          ).length;
          setDeviceStats({ online, total: devJson.data.length });
        }
      }
    } catch {
      // Abaikan error jaringan sesaat saat memeriksa status shell
    } finally {
      setCheckingAuth(false);
    }
  }, [router]);

  useEffect(() => {
    loadShellStatus();
  }, [loadShellStatus]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5]">
        <div className="flex items-center gap-2.5 rounded-[6px] border border-[#E4E4DF] bg-white px-4 py-3 text-[13px] text-[#575651]">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-[#161614] border-t-transparent" />
          Memuat sesi dashboard...
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#161614]">
      {/* Sidebar Desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[232px] flex-col border-r border-[#E4E4DF] bg-white lg:flex">
        <div className="flex h-14 items-center gap-2.5 border-b border-[#E4E4DF] px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-[5px] bg-[#18181B] text-white">
            <Radio className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold tracking-tight text-[#161614]">
              Presensi
            </p>
            <p className="truncate text-[11px] text-[#87857E]">{schoolName}</p>
          </div>
        </div>

        <nav aria-label="Navigasi utama" className="flex-1 space-y-0.5 p-2.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 rounded-[6px] px-3 py-2 text-[13px] font-medium transition-colors ${
                  active
                    ? "bg-[#F2F2EF] text-[#161614]"
                    : "text-[#575651] hover:bg-[#F7F7F5] hover:text-[#161614]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-[#161614]" : "text-[#87857E]"
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="space-y-2.5 border-t border-[#E4E4DF] p-3">
          <button
            type="button"
            onClick={() => setSimOpen(true)}
            className="flex w-full items-center justify-between rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] px-3 py-2 text-left text-[12px] font-medium text-[#161614] transition-colors hover:border-[#D0CFC7] hover:bg-[#F2F2EF]"
          >
            <span className="flex items-center gap-2">
              <ScanLine className="h-3.5 w-3.5 text-[#575651]" />
              Simulasi Tap RFID
            </span>
          </button>

          <div className="flex items-center justify-between rounded-[6px] border border-[#E4E4DF] px-3 py-2">
            <span className="text-[11px] text-[#575651]">Reader ESP32</span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium tabular-nums text-[#161614]">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  deviceStats.online > 0 ? "bg-[#1D8A52]" : "bg-[#C9353A]"
                }`}
              />
              {deviceStats.online}/{deviceStats.total}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="min-w-0">
              <p className="truncate text-[12px] font-medium text-[#161614]">
                {user.name}
              </p>
              <p className="truncate text-[11px] text-[#87857E]">{user.role}</p>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title="Keluar"
              aria-label="Keluar dari akun"
              className="rounded-[6px] p-1.5 text-[#87857E] transition-colors hover:bg-[#F2F2EF] hover:text-[#9B2226]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Top Bar Mobile */}
      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#E4E4DF] bg-white px-4 lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[5px] bg-[#18181B] text-white">
            <Radio className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-[#161614]">
              Presensi
            </p>
            <p className="truncate text-[11px] text-[#87857E]">{schoolName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/guide"
            aria-label="Panduan"
            className={`flex h-8 w-8 items-center justify-center rounded-[6px] border ${
              pathname.startsWith("/guide")
                ? "border-[#161614] bg-[#F2F2EF] text-[#161614]"
                : "border-[#E4E4DF] text-[#575651]"
            }`}
          >
            <BookOpen className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setSimOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] px-2.5 text-[12px] font-medium text-[#161614]"
          >
            <ScanLine className="h-3.5 w-3.5" />
            <span>Tap</span>
          </button>
          <button
            type="button"
            onClick={handleLogout}
            aria-label="Keluar"
            className="flex h-8 w-8 items-center justify-center rounded-[6px] border border-[#E4E4DF] text-[#575651]"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="pb-20 lg:pb-10 lg:pl-[232px]">
        <div className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 lg:py-7">
          <div className="mb-5 flex flex-col gap-3 border-b border-[#E4E4DF] pb-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[19px] font-semibold tracking-tight text-[#161614] sm:text-[20px]">
                {title}
              </h1>
              {subtitle && (
                <p className="mt-0.5 text-[13px] text-[#575651]">{subtitle}</p>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2">{actions}</div>
            )}
          </div>

          {children}
        </div>
      </div>

      {/* Navigasi Bawah Mobile */}
      <nav
        aria-label="Navigasi mobile"
        className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-[#E4E4DF] bg-white lg:hidden"
      >
        {MOBILE_BOTTOM_NAV.map((item) => {
          const Icon = item.icon;
          const active =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
                active ? "text-[#161614]" : "text-[#87857E]"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span className="truncate">{item.shortLabel}</span>
            </Link>
          );
        })}
      </nav>

      <TapSimulatorModal
        open={simOpen}
        onClose={() => setSimOpen(false)}
        onSuccess={() => {
          loadShellStatus();
          onTapRecorded?.();
        }}
      />
    </div>
  );
}
