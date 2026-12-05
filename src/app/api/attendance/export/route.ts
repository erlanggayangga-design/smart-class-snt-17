import { getDb } from "@/lib/db";
import { queryAttendanceRecords } from "@/lib/attendance-query";
import { escapeCsvCell } from "@/lib/rfid";
import { requireApiAuth, handleApiError } from "@/lib/api-response";

const STATUS_ID_LABEL: Record<string, string> = {
  PRESENT: "Hadir",
  LATE: "Terlambat",
  ABSENT: "Belum Hadir",
};

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const url = new URL(req.url);
    const prisma = await getDb();

    const result = await queryAttendanceRecords(prisma, {
      date: url.searchParams.get("date"),
      startDate: url.searchParams.get("startDate"),
      endDate: url.searchParams.get("endDate"),
      classId: url.searchParams.get("classId"),
      status: url.searchParams.get("status"),
      search: url.searchParams.get("search"),
      paginate: false,
    });

    const headers = [
      "Tanggal",
      "Waktu Tap",
      "NIS",
      "Nama Siswa",
      "Kelas",
      "UID RFID",
      "Perangkat",
      "Status",
      "Keterlambatan (Menit)",
    ];

    const csvLines = [
      headers.map(escapeCsvCell).join(","),
      ...result.rows.map((row) =>
        [
          row.attendanceDate,
          row.checkInTimeFormatted,
          row.student.nis,
          row.student.fullName,
          row.student.className,
          row.cardUidSnapshot,
          row.device?.deviceCode || "-",
          STATUS_ID_LABEL[row.status] || row.status,
          row.lateMinutes,
        ]
          .map(escapeCsvCell)
          .join(",")
      ),
    ];

    const bom = "\uFEFF";
    const filename = `absensi-${result.effectiveDate}.csv`;

    return new Response(bom + csvLines.join("\r\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
