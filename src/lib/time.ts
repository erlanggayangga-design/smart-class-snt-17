/**
 * Utilitas tanggal & jam berbasis zona waktu sekolah (default Asia/Jakarta).
 */

export function formatDateInTz(date: Date, timeZone = "Asia/Jakarta"): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function formatTimeInTz(date: Date, timeZone = "Asia/Jakarta"): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(date);
}

export function getMinutesSinceMidnightInTz(date: Date, timeZone = "Asia/Jakarta"): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);

  const hour = Number(parts.find((p) => p.type === "hour")?.value ?? "0");
  const minute = Number(parts.find((p) => p.type === "minute")?.value ?? "0");
  return hour * 60 + minute;
}

export function parseHHmm(value: string): number {
  const match = /^(\d{2}):(\d{2})$/.exec(value.trim());
  if (!match) return 0;
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  return hour * 60 + minute;
}

export function evaluateAttendanceStatus(
  now: Date,
  onTimeDeadline: string,
  lateGraceMinutes: number,
  timeZone = "Asia/Jakarta"
): { status: "PRESENT" | "LATE"; lateMinutes: number } {
  const nowMinutes = getMinutesSinceMidnightInTz(now, timeZone);
  const deadlineMinutes = parseHHmm(onTimeDeadline);
  const effectiveDeadline = deadlineMinutes + Math.max(0, lateGraceMinutes);

  if (nowMinutes <= effectiveDeadline) {
    return { status: "PRESENT", lateMinutes: 0 };
  }

  return {
    status: "LATE",
    lateMinutes: Math.max(1, nowMinutes - deadlineMinutes),
  };
}

/**
 * Mengembalikan daftar N tanggal berturut-turut (YYYY-MM-DD) yang berakhir pada endDateStr.
 */
export function getLastNDates(endDateStr: string, count: number): string[] {
  const [y, m, d] = endDateStr.split("-").map(Number);
  const anchor = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  const dates: string[] = [];

  for (let i = count - 1; i >= 0; i--) {
    const cur = new Date(anchor.getTime() - i * 86_400_000);
    const yy = cur.getUTCFullYear();
    const mm = String(cur.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(cur.getUTCDate()).padStart(2, "0");
    dates.push(`${yy}-${mm}-${dd}`);
  }
  return dates;
}

export function formatShortDateId(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "UTC",
    day: "2-digit",
    month: "short",
  }).format(date);
}

export function formatRelativeTimeId(date: Date | null): string {
  if (!date) return "Belum pernah terhubung";
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (diffSec < 15) return "Baru saja";
  if (diffSec < 60) return `${diffSec} dtk lalu`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} mnt lalu`;
  const diffHour = Math.floor(diffMin / 60);
  if (diffHour < 24) return `${diffHour} jam lalu`;
  const diffDay = Math.floor(diffHour / 24);
  return `${diffDay} hari lalu`;
}
