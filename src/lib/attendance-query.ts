import type { PrismaClient } from "@/generated/prisma/client";
import { normalizeUid } from "@/lib/rfid";
import { formatDateInTz, formatTimeInTz } from "@/lib/time";

export interface AttendanceQueryRow {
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

export async function queryAttendanceRecords(
  prisma: PrismaClient,
  params: {
    date?: string | null;
    startDate?: string | null;
    endDate?: string | null;
    classId?: string | null;
    status?: string | null;
    search?: string | null;
    page?: number;
    pageSize?: number;
    paginate?: boolean;
  }
): Promise<{
  rows: AttendanceQueryRow[];
  total: number;
  effectiveDate: string;
}> {
  const setting = await prisma.setting.findUnique({ where: { id: "default" } });
  const tz = setting?.timezone || "Asia/Jakarta";
  const todayStr = formatDateInTz(new Date(), tz);

  const isRange = Boolean(params.startDate || params.endDate);
  const effectiveDate =
    params.date && /^\d{4}-\d{2}-\d{2}$/.test(params.date)
      ? params.date
      : todayStr;

  const search = (params.search || "").trim();
  const classId = params.classId && params.classId !== "ALL" ? params.classId : undefined;
  const status = params.status || "ALL";
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(1, params.pageSize || 15));

  // Mode khusus ABSENT (hanya untuk tanggal tunggal)
  if (!isRange && status === "ABSENT") {
    const attended = await prisma.attendance.findMany({
      where: { attendanceDate: effectiveDate },
      select: { studentId: true },
    });
    const attendedIds = attended.map((a) => a.studentId);

    const normalized = search ? normalizeUid(search) : null;
    const whereStudent: Record<string, unknown> = {
      isActive: true,
      ...(attendedIds.length > 0 ? { id: { notIn: attendedIds } } : {}),
      ...(classId ? { classId } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: "insensitive" } },
              { nis: { contains: search, mode: "insensitive" } },
              {
                cards: {
                  some: {
                    uid: {
                      contains: normalized ?? search.toUpperCase(),
                      mode: "insensitive",
                    },
                  },
                },
              },
            ],
          }
        : {}),
    };

    const [total, absentStudents] = await Promise.all([
      prisma.student.count({ where: whereStudent }),
      prisma.student.findMany({
        where: whereStudent,
        include: {
          schoolClass: { select: { name: true } },
          cards: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: [{ schoolClass: { name: "asc" } }, { fullName: "asc" }],
        ...(params.paginate
          ? { skip: (page - 1) * pageSize, take: pageSize }
          : {}),
      }),
    ]);

    return {
      rows: absentStudents.map((s) => ({
        id: `absent-${s.id}-${effectiveDate}`,
        attendanceDate: effectiveDate,
        checkInTime: null,
        checkInTimeFormatted: "—",
        status: "ABSENT",
        lateMinutes: 0,
        cardUidSnapshot: s.cards[0]?.uid || "-",
        student: {
          id: s.id,
          nis: s.nis,
          fullName: s.fullName,
          className: s.schoolClass.name,
        },
        device: null,
      })),
      total,
      effectiveDate,
    };
  }

  // Mode standar (PRESENT / LATE / ALL)
  const whereAtt: Record<string, unknown> = {};
  if (isRange) {
    const rangeFilter: Record<string, string> = {};
    if (params.startDate && /^\d{4}-\d{2}-\d{2}$/.test(params.startDate)) {
      rangeFilter.gte = params.startDate;
    }
    if (params.endDate && /^\d{4}-\d{2}-\d{2}$/.test(params.endDate)) {
      rangeFilter.lte = params.endDate;
    }
    if (Object.keys(rangeFilter).length > 0) {
      whereAtt.attendanceDate = rangeFilter;
    }
  } else {
    whereAtt.attendanceDate = effectiveDate;
  }

  if (status === "PRESENT" || status === "LATE") {
    whereAtt.status = status;
  }

  const studentFilter: Record<string, unknown> = {};
  if (classId) {
    studentFilter.classId = classId;
  }
  if (search) {
    const normalized = normalizeUid(search);
    whereAtt.OR = [
      { student: { fullName: { contains: search, mode: "insensitive" } } },
      { student: { nis: { contains: search, mode: "insensitive" } } },
      {
        cardUidSnapshot: {
          contains: normalized ?? search.toUpperCase(),
          mode: "insensitive",
        },
      },
    ];
  }
  if (Object.keys(studentFilter).length > 0) {
    whereAtt.student = studentFilter;
  }

  const [total, records] = await Promise.all([
    prisma.attendance.count({ where: whereAtt }),
    prisma.attendance.findMany({
      where: whereAtt,
      include: {
        student: {
          select: {
            id: true,
            nis: true,
            fullName: true,
            schoolClass: { select: { name: true } },
          },
        },
        device: {
          select: { deviceCode: true, name: true },
        },
      },
      orderBy: [{ attendanceDate: "desc" }, { checkInTime: "desc" }],
      ...(params.paginate
        ? { skip: (page - 1) * pageSize, take: pageSize }
        : {}),
    }),
  ]);

  return {
    rows: records.map((r) => ({
      id: r.id,
      attendanceDate: r.attendanceDate,
      checkInTime: r.checkInTime.toISOString(),
      checkInTimeFormatted: formatTimeInTz(r.checkInTime, tz),
      status: r.status,
      lateMinutes: r.lateMinutes,
      cardUidSnapshot: r.cardUidSnapshot,
      student: {
        id: r.student.id,
        nis: r.student.nis,
        fullName: r.student.fullName,
        className: r.student.schoolClass.name,
      },
      device: r.device,
    })),
    total,
    effectiveDate,
  };
}
