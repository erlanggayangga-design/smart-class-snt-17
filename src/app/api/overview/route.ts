import { getDb } from "@/lib/db";
import { ok, requireApiAuth, handleApiError } from "@/lib/api-response";
import {
  formatDateInTz,
  formatShortDateId,
  formatTimeInTz,
  getLastNDates,
} from "@/lib/time";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const prisma = await getDb();
    const setting = await prisma.setting.findUnique({ where: { id: "default" } });
    const tz = setting?.timezone || "Asia/Jakarta";
    const offlineTimeoutMs =
      (setting?.deviceOfflineTimeoutSeconds ?? 120) * 1000;

    const url = new URL(req.url);
    const dateParam = url.searchParams.get("date");
    const classIdParam = url.searchParams.get("classId");

    const effectiveDate =
      dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
        ? dateParam
        : formatDateInTz(new Date(), tz);

    const classes = await prisma.schoolClass.findMany({
      orderBy: [{ grade: "asc" }, { name: "asc" }],
      select: { id: true, name: true },
    });

    const studentWhere = {
      isActive: true,
      ...(classIdParam && classIdParam !== "ALL" ? { classId: classIdParam } : {}),
    };

    const students = await prisma.student.findMany({
      where: studentWhere,
      select: {
        id: true,
        classId: true,
        schoolClass: { select: { id: true, name: true } },
      },
    });

    const totalStudents = students.length;
    const studentIds = students.map((s) => s.id);

    const todayAttendances =
      studentIds.length > 0
        ? await prisma.attendance.findMany({
            where: {
              attendanceDate: effectiveDate,
              studentId: { in: studentIds },
            },
            select: {
              studentId: true,
              status: true,
            },
          })
        : [];

    const presentCount = todayAttendances.filter(
      (a) => a.status === "PRESENT"
    ).length;
    const lateCount = todayAttendances.filter((a) => a.status === "LATE").length;
    const attendedCount = presentCount + lateCount;
    const absentCount = Math.max(0, totalStudents - attendedCount);
    const attendanceRate =
      totalStudents > 0 ? Math.round((attendedCount / totalStudents) * 100) : 0;

    // Tren 7 hari terakhir yang berakhir pada effectiveDate
    const last7Dates = getLastNDates(effectiveDate, 7);
    const trendRecords =
      studentIds.length > 0
        ? await prisma.attendance.findMany({
            where: {
              attendanceDate: { in: last7Dates },
              studentId: { in: studentIds },
            },
            select: {
              attendanceDate: true,
              status: true,
            },
          })
        : [];

    const dailyTrend = last7Dates.map((d) => {
      const dayRows = trendRecords.filter((r) => r.attendanceDate === d);
      const present = dayRows.filter((r) => r.status === "PRESENT").length;
      const late = dayRows.filter((r) => r.status === "LATE").length;
      const absent = Math.max(0, totalStudents - present - late);
      const rate =
        totalStudents > 0
          ? Math.round(((present + late) / totalStudents) * 100)
          : 0;

      return {
        date: d,
        label: formatShortDateId(d),
        present,
        late,
        absent,
        total: totalStudents,
        rate,
      };
    });

    // Breakdown per kelas
    const attendanceByStudent = new Map<string, "PRESENT" | "LATE">();
    for (const row of todayAttendances) {
      attendanceByStudent.set(row.studentId, row.status);
    }

    const classBreakdownMap = new Map<
      string,
      { classId: string; className: string; total: number; present: number; late: number }
    >();

    for (const stu of students) {
      let entry = classBreakdownMap.get(stu.classId);
      if (!entry) {
        entry = {
          classId: stu.classId,
          className: stu.schoolClass.name,
          total: 0,
          present: 0,
          late: 0,
        };
        classBreakdownMap.set(stu.classId, entry);
      }
      entry.total += 1;
      const st = attendanceByStudent.get(stu.id);
      if (st === "PRESENT") entry.present += 1;
      else if (st === "LATE") entry.late += 1;
    }

    const classBreakdown = Array.from(classBreakdownMap.values()).map((c) => {
      const absent = Math.max(0, c.total - c.present - c.late);
      const rate =
        c.total > 0 ? Math.round(((c.present + c.late) / c.total) * 100) : 0;
      return { ...c, absent, rate };
    });

    // Aktivitas terbaru: gabungan absensi tanggal terpilih + log perangkat penting
    const [recentAttendances, recentLogs, devices, totalAllStudents, totalAllAttendances] = await Promise.all([
      prisma.attendance.findMany({
        where: {
          attendanceDate: effectiveDate,
          ...(classIdParam && classIdParam !== "ALL"
            ? { student: { classId: classIdParam } }
            : {}),
        },
        include: {
          student: {
            select: {
              fullName: true,
              nis: true,
              schoolClass: { select: { name: true } },
            },
          },
          device: { select: { deviceCode: true, name: true } },
        },
        orderBy: { checkInTime: "desc" },
        take: 10,
      }),
      prisma.deviceLog.findMany({
        where: {
          eventType: {
            in: ["TAP_DUPLICATE", "TAP_UNKNOWN_CARD", "TAP_INACTIVE_CARD", "ERROR"],
          },
        },
        include: { device: { select: { deviceCode: true } } },
        orderBy: { createdAt: "desc" },
        take: 6,
      }),
      prisma.device.findMany({ select: { isActive: true, lastSeenAt: true } }),
      prisma.student.count(),
      prisma.attendance.count(),
    ]);

    const nowMs = Date.now();
    const onlineDevices = devices.filter(
      (d) =>
        d.isActive &&
        d.lastSeenAt &&
        nowMs - d.lastSeenAt.getTime() <= offlineTimeoutMs
    ).length;

    const activityItems = [
      ...recentAttendances.map((a) => ({
        id: `att-${a.id}`,
        sortAt: a.checkInTime.getTime(),
        type: "ATTENDANCE" as const,
        title: a.student.fullName,
        subtitle: `${a.student.schoolClass.name} · ${
          a.device?.deviceCode || "Manual"
        }`,
        timeLabel: formatTimeInTz(a.checkInTime, tz),
        badgeText:
          a.status === "LATE"
            ? `Terlambat +${a.lateMinutes}m`
            : "Hadir",
        badgeVariant: (a.status === "LATE" ? "warning" : "success") as
          | "warning"
          | "success",
        uid: a.cardUidSnapshot,
      })),
      ...recentLogs.map((l) => ({
        id: `log-${l.id}`,
        sortAt: l.createdAt.getTime(),
        type: "DEVICE_EVENT" as const,
        title:
          l.eventType === "TAP_UNKNOWN_CARD"
            ? "Kartu Tidak Terdaftar"
            : l.eventType === "TAP_INACTIVE_CARD"
            ? "Kartu Nonaktif / Diblokir"
            : l.eventType === "TAP_DUPLICATE"
            ? "Tap Ulang Diabaikan"
            : "Peringatan Perangkat",
        subtitle: `${l.device.deviceCode} · ${l.message}`,
        timeLabel: formatTimeInTz(l.createdAt, tz),
        badgeText: l.eventType === "TAP_DUPLICATE" ? "Duplikat" : "Ditolak",
        badgeVariant: (l.eventType === "TAP_DUPLICATE"
          ? "warning"
          : "danger") as "warning" | "danger",
        uid: l.cardUid,
      })),
    ]
      .sort((a, b) => b.sortAt - a.sortAt)
      .slice(0, 12)
      .map(({ sortAt: _sortAt, ...rest }) => rest);

    return ok({
      date: effectiveDate,
      classes,
      summary: {
        totalStudents,
        presentCount,
        lateCount,
        absentCount,
        attendanceRate,
      },
      dailyTrend,
      classBreakdown,
      recentActivity: activityItems,
      deviceSummary: {
        total: devices.length,
        online: onlineDevices,
        offline: Math.max(0, devices.length - onlineDevices),
      },
      setupStatus: {
        hasSchoolConfigured: Boolean(setting?.schoolName?.trim()),
        classCount: classes.length,
        studentCount: totalAllStudents,
        deviceCount: devices.length,
        attendanceCount: totalAllAttendances,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
