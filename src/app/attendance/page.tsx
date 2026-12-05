"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Download, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { EmptyState, ErrorBanner } from "@/components/ui/EmptyState";
import { TableSkeleton } from "@/components/ui/Skeleton";

interface AttendanceRow {
  id: string;
  attendanceDate: string;
  checkInTime: string | null;
  checkInTimeFormatted: string;
  status: "PRESENT" | "LATE" | "ABSENT";
  lateMinutes: number;
  cardUidSnapshot: string;
  student: {
    id: string;
    nis: string;
    fullName: string;
    className: string;
  };
  device: {
    deviceCode: string;
    name: string;
  } | null;
}

interface ClassOption {
  id: string;
  name: string;
}

const STATUS_MAP: Record<
  string,
  { label: string; variant: "success" | "warning" | "danger" }
> = {
  PRESENT: { label: "Hadir", variant: "success" },
  LATE: { label: "Terlambat", variant: "warning" },
  ABSENT: { label: "Belum Hadir", variant: "danger" },
};

export default function AttendancePage() {
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);

  const [dateMode, setDateMode] = useState<"single" | "range">("single");
  const [date, setDate] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [classId, setClassId] = useState("ALL");
  const [status, setStatus] = useState("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    fetch("/api/classes", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.ok && Array.isArray(json.data)) setClasses(json.data);
      })
      .catch(() => {});
  }, []);

  const buildFilterQuery = useCallback(
    (includePage = true) => {
      const params = new URLSearchParams();
      if (dateMode === "single" && date) {
        params.set("date", date);
      } else if (dateMode === "range") {
        if (startDate) params.set("startDate", startDate);
        if (endDate) params.set("endDate", endDate);
      }
      if (classId !== "ALL") params.set("classId", classId);
      if (status !== "ALL") params.set("status", status);
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (includePage) {
        params.set("page", String(page));
        params.set("pageSize", "15");
      }
      return params.toString();
    },
    [dateMode, date, startDate, endDate, classId, status, debouncedSearch, page]
  );

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const query = buildFilterQuery(true);
      const res = await fetch(`/api/attendance?${query}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Gagal memuat riwayat absensi.");
        return;
      }
      setRows(json.data);
      setTotalPages(json.meta?.totalPages ?? 1);
      setTotalCount(json.meta?.total ?? 0);
      if (!date && json.meta?.effectiveDate) {
        setDate(json.meta.effectiveDate);
        setStartDate(json.meta.effectiveDate);
        setEndDate(json.meta.effectiveDate);
      }
    } catch {
      setError("Gagal terhubung ke server saat memuat riwayat absensi.");
    } finally {
      setLoading(false);
    }
  }, [buildFilterQuery, date]);

  useEffect(() => {
    loadAttendance();
  }, [loadAttendance]);

  function handleExportCsv() {
    const query = buildFilterQuery(false);
    window.location.href = `/api/attendance/export?${query}`;
  }

  return (
    <AppShell
      title="Attendance"
      subtitle="Riwayat absensi harian siswa, rincian jam tap kartu, dan ekspor laporan CSV."
      onTapRecorded={loadAttendance}
      actions={
        <Button variant="secondary" onClick={handleExportCsv}>
          <Download className="h-3.5 w-3.5" />
          Export CSV
        </Button>
      }
    >
      {/* Bar Filter */}
      <div className="mb-4 space-y-3 rounded-[6px] border border-[#E4E4DF] bg-white p-3.5">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#87857E]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Cari nama, NIS, atau UID kartu..."
              className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] pl-8 pr-3 text-[13px] text-[#161614] placeholder:text-[#87857E] focus:border-[#161614] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <select
              aria-label="Mode tanggal"
              value={dateMode}
              onChange={(e) => {
                const mode = e.target.value as "single" | "range";
                setDateMode(mode);
                if (mode === "range" && status === "ABSENT") {
                  setStatus("ALL");
                }
                setPage(1);
              }}
              className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
            >
              <option value="single">Tanggal Tunggal</option>
              <option value="range">Rentang Tanggal</option>
            </select>
          </div>

          {dateMode === "single" ? (
            <div className="lg:col-span-2">
              <input
                type="date"
                aria-label="Tanggal"
                value={date}
                onChange={(e) => {
                  setDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
              />
            </div>
          ) : (
            <div className="flex items-center gap-1.5 lg:col-span-3">
              <input
                type="date"
                aria-label="Tanggal mulai"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2 text-[12px] text-[#161614] focus:border-[#161614] focus:outline-none"
              />
              <span className="text-[12px] text-[#87857E]">–</span>
              <input
                type="date"
                aria-label="Tanggal akhir"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2 text-[12px] text-[#161614] focus:border-[#161614] focus:outline-none"
              />
            </div>
          )}

          <div className="lg:col-span-2">
            <select
              aria-label="Filter kelas"
              value={classId}
              onChange={(e) => {
                setClassId(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
            >
              <option value="ALL">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className={dateMode === "single" ? "lg:col-span-2" : "lg:col-span-12 xl:col-span-1"}>
            <select
              aria-label="Filter status"
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="PRESENT">Hadir</option>
              <option value="LATE">Terlambat</option>
              {dateMode === "single" && (
                <option value="ABSENT">Belum Hadir</option>
              )}
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadAttendance} />
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={7} cols={7} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Belum ada data absensi pada filter ini"
          description="Coba pilih tanggal lain, ubah filter status, atau lakukan simulasi tap kartu RFID."
        />
      ) : (
        <>
          {/* Tabel Desktop */}
          <div className="hidden overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E4E4DF] bg-[#F2F2EF] text-[11px] font-medium uppercase tracking-wider text-[#575651]">
                  <tr>
                    <th className="px-4 py-2.5">Tanggal</th>
                    <th className="px-4 py-2.5">Waktu Tap</th>
                    <th className="px-4 py-2.5">Siswa</th>
                    <th className="px-4 py-2.5">Kelas</th>
                    <th className="px-4 py-2.5">UID RFID</th>
                    <th className="px-4 py-2.5">Perangkat</th>
                    <th className="px-4 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DF] tabular-nums">
                  {rows.map((row) => {
                    const st = STATUS_MAP[row.status] || STATUS_MAP.PRESENT;
                    return (
                      <tr key={row.id} className="hover:bg-[#F7F7F5]">
                        <td className="px-4 py-3 font-mono text-[12px] text-[#575651]">
                          {row.attendanceDate}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] font-medium text-[#161614]">
                          {row.checkInTimeFormatted}
                        </td>
                        <td className="px-4 py-3">
                          <p className="font-medium text-[#161614]">
                            {row.student.fullName}
                          </p>
                          <p className="font-mono text-[11px] text-[#87857E]">
                            NIS {row.student.nis}
                          </p>
                        </td>
                        <td className="px-4 py-3 text-[#161614]">
                          {row.student.className}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] text-[#575651]">
                          {row.cardUidSnapshot}
                        </td>
                        <td className="px-4 py-3 text-[12px] text-[#575651]">
                          {row.device ? (
                            <span className="font-mono">{row.device.deviceCode}</span>
                          ) : (
                            "—"
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Badge variant={st.variant}>{st.label}</Badge>
                            {row.status === "LATE" && row.lateMinutes > 0 && (
                              <span className="font-mono text-[11px] text-[#8A5300]">
                                +{row.lateMinutes} mnt
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Kartu Mobile */}
          <div className="divide-y divide-[#E4E4DF] overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white md:hidden">
            {rows.map((row) => {
              const st = STATUS_MAP[row.status] || STATUS_MAP.PRESENT;
              return (
                <div key={row.id} className="space-y-1.5 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[#161614]">
                        {row.student.fullName}
                      </p>
                      <p className="text-[12px] text-[#575651]">
                        {row.student.className} · NIS{" "}
                        <span className="font-mono">{row.student.nis}</span>
                      </p>
                    </div>
                    <Badge variant={st.variant}>
                      {st.label}
                      {row.status === "LATE" && row.lateMinutes > 0
                        ? ` (+${row.lateMinutes}m)`
                        : ""}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-[11px] text-[#87857E]">
                    <span>
                      {row.attendanceDate} · {row.checkInTimeFormatted}
                    </span>
                    <span>
                      {row.cardUidSnapshot}
                      {row.device ? ` · ${row.device.deviceCode}` : ""}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#575651]">
            <span className="tabular-nums">
              Menampilkan {rows.length} dari {totalCount} catatan (Halaman{" "}
              {page} dari {totalPages})
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
