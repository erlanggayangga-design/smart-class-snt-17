"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, ArrowUpRight, Filter, CheckCircle2, Circle, BookOpen } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import {
  AttendanceChart,
  type DailyTrendPoint,
} from "@/components/overview/AttendanceChart";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyState, ErrorBanner } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";

interface OverviewData {
  date: string;
  classes: { id: string; name: string }[];
  summary: {
    totalStudents: number;
    presentCount: number;
    lateCount: number;
    absentCount: number;
    attendanceRate: number;
  };
  dailyTrend: DailyTrendPoint[];
  classBreakdown: {
    classId: string;
    className: string;
    total: number;
    present: number;
    late: number;
    absent: number;
    rate: number;
  }[];
  recentActivity: {
    id: string;
    type: "ATTENDANCE" | "DEVICE_EVENT";
    title: string;
    subtitle: string;
    timeLabel: string;
    badgeText: string;
    badgeVariant: "success" | "warning" | "danger" | "neutral";
    uid?: string | null;
  }[];
  deviceSummary: {
    total: number;
    online: number;
    offline: number;
  };
  setupStatus: {
    hasSchoolConfigured: boolean;
    classCount: number;
    studentCount: number;
    deviceCount: number;
    attendanceCount: number;
  };
}

export default function OverviewPage() {
  const [date, setDate] = useState("");
  const [classId, setClassId] = useState("ALL");
  const [data, setData] = useState<OverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (date) params.set("date", date);
      if (classId && classId !== "ALL") params.set("classId", classId);

      const res = await fetch(`/api/overview?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Gagal memuat ringkasan absensi.");
        return;
      }
      setData(json.data);
      if (!date && json.data?.date) {
        setDate(json.data.date);
      }
    } catch {
      setError("Terjadi gangguan jaringan saat mengambil data overview.");
    } finally {
      setLoading(false);
    }
  }, [date, classId]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  const summary = data?.summary;
  const totalSafe = Math.max(1, summary?.totalStudents ?? 0);
  const presentPct = summary
    ? Math.round((summary.presentCount / totalSafe) * 100)
    : 0;
  const latePct = summary
    ? Math.round((summary.lateCount / totalSafe) * 100)
    : 0;

  const setupStatus = data?.setupStatus;
  const setupChecklist = setupStatus
    ? [
        {
          id: "school",
          done: setupStatus.hasSchoolConfigured,
          title: "Atur profil sekolah & jam masuk",
          desc: "Tentukan nama sekolah, jam mulai, dan batas keterlambatan.",
          href: "/settings",
          cta: "Buka Settings",
        },
        {
          id: "students",
          done: setupStatus.classCount > 0 && setupStatus.studentCount > 0,
          title: "Tambahkan kelas & data siswa beserta UID RFID",
          desc: "Buat kelas lalu daftarkan siswa dan UID kartu RFID masing-masing.",
          href: "/students",
          cta: "Kelola Siswa",
        },
        {
          id: "devices",
          done: setupStatus.deviceCount > 0,
          title: "Daftarkan perangkat reader ESP32",
          desc: "Buat Device ID dan API Key untuk pembaca kartu RFID RC522.",
          href: "/devices",
          cta: "Tambah Perangkat",
        },
        {
          id: "tap",
          done: setupStatus.attendanceCount > 0,
          title: "Hubungkan alat & uji tap kartu pertama",
          desc: "Ikuti panduan wiring 3.3V ESP32 + RC522 atau uji lewat Simulasi Tap.",
          href: "/guide?tab=hardware",
          cta: "Lihat Panduan Alat",
        },
      ]
    : [];
  const completedSteps = setupChecklist.filter((item) => item.done).length;
  const showOnboardingChecklist =
    setupChecklist.length > 0 && completedSteps < setupChecklist.length;

  return (
    <AppShell
      title="Overview"
      subtitle="Ringkasan kehadiran siswa, tren 7 hari, dan aktivitas pembacaan kartu RFID."
      onTapRecorded={loadOverview}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 h-9">
            <Filter className="h-3.5 w-3.5 text-[#87857E]" />
            <input
              type="date"
              aria-label="Filter tanggal"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="bg-transparent text-[12px] font-medium text-[#161614] focus:outline-none"
            />
          </div>
          <select
            aria-label="Filter kelas"
            value={classId}
            onChange={(e) => setClassId(e.target.value)}
            className="h-9 rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[12px] font-medium text-[#161614] focus:border-[#161614] focus:outline-none"
          >
            <option value="ALL">Semua Kelas</option>
            {data?.classes.map((cls) => (
              <option key={cls.id} value={cls.id}>
                {cls.name}
              </option>
            ))}
          </select>
          <Button
            variant="secondary"
            size="md"
            onClick={loadOverview}
            loading={loading}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Muat Ulang</span>
          </Button>
        </div>
      }
    >
      {error && (
        <div className="mb-5">
          <ErrorBanner message={error} onRetry={loadOverview} />
        </div>
      )}

      {/* Checklist Persiapan Awal (otomatis hilang setelah 4 langkah lengkap) */}
      {showOnboardingChecklist && (
        <section
          aria-label="Checklist persiapan awal"
          className="mb-6 rounded-[6px] border border-[#E4E4DF] bg-white p-4 sm:p-5"
        >
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E4DF] pb-3">
            <div>
              <h2 className="text-[14px] font-semibold text-[#161614]">
                Persiapan Awal Sistem Absensi
              </h2>
              <p className="text-[12px] text-[#575651]">
                Selesaikan langkah berikut agar sistem siap mencatat absensi siswa secara otomatis.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="rounded-[4px] border border-[#E4E4DF] bg-[#F7F7F5] px-2 py-0.5 font-mono text-[11px] font-medium tabular-nums text-[#161614]">
                {completedSteps}/4 selesai
              </span>
              <Link
                href="/guide"
                className="inline-flex items-center gap-1 rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 py-1 text-[12px] font-medium text-[#161614] hover:bg-[#F7F7F5]"
              >
                <BookOpen className="h-3.5 w-3.5 text-[#575651]" />
                Panduan Lengkap
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {setupChecklist.map((step) => (
              <div
                key={step.id}
                className={`flex items-start justify-between gap-3 rounded-[6px] border p-3 ${
                  step.done
                    ? "border-[#C5E6D2] bg-[#ECF7F0]/45"
                    : "border-[#E4E4DF] bg-[#F7F7F5]/60"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {step.done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15623B]" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-[#87857E]" />
                  )}
                  <div className="min-w-0">
                    <p
                      className={`text-[13px] font-medium ${
                        step.done ? "text-[#15623B]" : "text-[#161614]"
                      }`}
                    >
                      {step.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#575651]">
                      {step.desc}
                    </p>
                  </div>
                </div>
                {!step.done && (
                  <Link
                    href={step.href}
                    className="shrink-0 rounded-[5px] border border-[#D0CFC7] bg-white px-2.5 py-1 text-[11px] font-medium text-[#161614] hover:bg-[#F2F2EF]"
                  >
                    {step.cta}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Strip KPI Menyatu (Editorial Metric Bar) */}
      {loading && !data ? (
        <div className="mb-6 grid grid-cols-2 divide-y divide-[#E4E4DF] rounded-[6px] border border-[#E4E4DF] bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-2 p-4">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-7 w-16" />
              <Skeleton className="h-2.5 w-24" />
            </div>
          ))}
        </div>
      ) : summary ? (
        <section
          aria-label="Ringkasan metrik kehadiran"
          className="mb-6 grid grid-cols-2 divide-y divide-[#E4E4DF] rounded-[6px] border border-[#E4E4DF] bg-white lg:grid-cols-12 lg:divide-x lg:divide-y-0"
        >
          {/* Lead KPI: Persentase Kehadiran */}
          <div className="col-span-2 p-4 sm:p-5 lg:col-span-4">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-medium text-[#575651]">
                Persentase Kehadiran
              </span>
              <span className="font-mono text-[11px] text-[#87857E]">
                {data?.date}
              </span>
            </div>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <span className="text-[28px] font-semibold tracking-tight tabular-nums text-[#161614]">
                {summary.attendanceRate}%
              </span>
              <span className="text-[12px] tabular-nums text-[#575651]">
                {summary.presentCount + summary.lateCount} dari{" "}
                {summary.totalStudents} siswa
              </span>
            </div>
            <div className="mt-3 flex h-1.5 w-full overflow-hidden rounded-full bg-[#ECECE7]">
              <div
                style={{ width: `${presentPct}%` }}
                className="bg-[#1D8A52] transition-all duration-300"
              />
              <div
                style={{ width: `${latePct}%` }}
                className="bg-[#D98200] transition-all duration-300"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 lg:col-span-2">
            <span className="text-[12px] font-medium text-[#575651]">
              Total Siswa
            </span>
            <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-[#161614]">
              {summary.totalStudents}
            </p>
            <p className="mt-1 text-[11px] text-[#87857E]">Terdaftar aktif</p>
          </div>

          <div className="p-4 sm:p-5 lg:col-span-2">
            <span className="text-[12px] font-medium text-[#575651]">
              Hadir Tepat Waktu
            </span>
            <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-[#15623B]">
              {summary.presentCount}
            </p>
            <p className="mt-1 text-[11px] text-[#87857E]">Status hadir</p>
          </div>

          <div className="p-4 sm:p-5 lg:col-span-2">
            <span className="text-[12px] font-medium text-[#575651]">
              Terlambat
            </span>
            <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-[#8A5300]">
              {summary.lateCount}
            </p>
            <p className="mt-1 text-[11px] text-[#87857E]">Melewati batas jam</p>
          </div>

          <div className="p-4 sm:p-5 lg:col-span-2">
            <span className="text-[12px] font-medium text-[#575651]">
              Belum Hadir
            </span>
            <p className="mt-1.5 text-[24px] font-semibold tracking-tight tabular-nums text-[#9B2226]">
              {summary.absentCount}
            </p>
            <p className="mt-1 text-[11px] text-[#87857E]">Belum tap kartu</p>
          </div>
        </section>
      ) : null}

      {/* Grid Asimetris 7 : 5 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Kolom Kiri: Grafik & Ringkasan Kelas */}
        <div className="space-y-5 lg:col-span-7">
          <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-[14px] font-semibold text-[#161614]">
                  Grafik Kehadiran 7 Hari Terakhir
                </h2>
                <p className="text-[12px] text-[#575651]">
                  Ketuk atau arahkan kursor pada batang tanggal untuk rincian jumlah siswa.
                </p>
              </div>
            </div>
            {loading && !data ? (
              <Skeleton className="h-48 w-full" />
            ) : (
              <AttendanceChart data={data?.dailyTrend || []} />
            )}
          </section>

          <section className="overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white">
            <div className="flex items-center justify-between border-b border-[#E4E4DF] px-4 py-3.5 sm:px-5">
              <h2 className="text-[14px] font-semibold text-[#161614]">
                Rekap per Kelas
              </h2>
              <Link
                href="/attendance"
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#575651] hover:text-[#161614]"
              >
                Lihat riwayat
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {loading && !data ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-8 w-full" />
              </div>
            ) : data && data.classBreakdown.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[13px]">
                  <thead className="border-b border-[#E4E4DF] bg-[#F2F2EF] text-[11px] font-medium uppercase tracking-wider text-[#575651]">
                    <tr>
                      <th className="px-4 py-2.5">Kelas</th>
                      <th className="px-3 py-2.5 text-right">Siswa</th>
                      <th className="px-3 py-2.5 text-right">Hadir</th>
                      <th className="px-3 py-2.5 text-right">Terlambat</th>
                      <th className="px-3 py-2.5 text-right">Belum</th>
                      <th className="px-4 py-2.5 text-right">Tingkat</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E4E4DF] tabular-nums">
                    {data.classBreakdown.map((row) => (
                      <tr key={row.classId} className="hover:bg-[#F7F7F5]">
                        <td className="px-4 py-2.5 font-medium text-[#161614]">
                          {row.className}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#575651]">
                          {row.total}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#15623B]">
                          {row.present}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#8A5300]">
                          {row.late}
                        </td>
                        <td className="px-3 py-2.5 text-right text-[#9B2226]">
                          {row.absent}
                        </td>
                        <td className="px-4 py-2.5 text-right font-medium text-[#161614]">
                          {row.rate}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-6 text-center text-[13px] text-[#87857E]">
                Belum ada data kelas.
              </div>
            )}
          </section>
        </div>

        {/* Kolom Kanan: Feed Aktivitas Absensi Terbaru */}
        <section className="flex flex-col overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E4E4DF] px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-[14px] font-semibold text-[#161614]">
                Aktivitas Absensi Terbaru
              </h2>
              <p className="text-[11px] text-[#87857E]">
                Urutan kronologis pemindaian kartu di perangkat
              </p>
            </div>
            <Link
              href="/devices"
              className="text-[12px] font-medium text-[#575651] hover:text-[#161614]"
            >
              Log ESP32
            </Link>
          </div>

          {loading && !data ? (
            <div className="space-y-3 p-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <Skeleton className="h-3.5 w-36" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                  <Skeleton className="h-5 w-16" />
                </div>
              ))}
            </div>
          ) : data && data.recentActivity.length > 0 ? (
            <ul className="divide-y divide-[#E4E4DF]">
              {data.recentActivity.map((item) => (
                <li
                  key={item.id}
                  className="flex items-start justify-between gap-3 px-4 py-3 sm:px-5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-[#161614]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[12px] text-[#575651]">
                      {item.subtitle}
                    </p>
                    {item.uid && (
                      <p className="mt-0.5 font-mono text-[11px] text-[#87857E]">
                        UID {item.uid}
                      </p>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <Badge variant={item.badgeVariant}>{item.badgeText}</Badge>
                    <span className="font-mono text-[11px] tabular-nums text-[#87857E]">
                      {item.timeLabel}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <div className="p-4">
              <EmptyState
                title="Belum ada aktivitas absensi"
                description="Tap kartu RFID pada perangkat ESP32 atau gunakan tombol Simulasi Tap untuk mencatat kehadiran pertama."
              />
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
