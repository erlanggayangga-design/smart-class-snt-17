import { z } from "zod";
import { getDb } from "@/lib/db";
import { authenticateDeviceRequest } from "@/lib/device-auth";
import { normalizeUid } from "@/lib/rfid";
import {
  evaluateAttendanceStatus,
  formatDateInTz,
  formatTimeInTz,
} from "@/lib/time";
import { ok, fail, handleApiError } from "@/lib/api-response";

const tapSchema = z.object({
  deviceId: z.string().trim().min(1, "deviceId wajib diisi."),
  uid: z.string().trim().min(4, "uid wajib diisi."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = tapSchema.parse(body);

    const normalizedUid = normalizeUid(input.uid);
    if (!normalizedUid) {
      return fail(
        "INVALID_UID",
        "Format UID RFID tidak valid. Harus berupa 4–10 byte hex.",
        400
      );
    }

    const prisma = await getDb();
    const auth = await authenticateDeviceRequest(prisma, req, input.deviceId);
    if ("response" in auth) return auth.response;

    const now = new Date();
    const device = await prisma.device.update({
      where: { id: auth.device.id },
      data: { lastSeenAt: now },
    });

    const card = await prisma.rfidCard.findUnique({
      where: { uid: normalizedUid },
      include: {
        student: {
          include: {
            schoolClass: { select: { id: true, name: true } },
          },
        },
      },
    });

    // 1. Kartu belum terdaftar di database
    if (!card) {
      await prisma.deviceLog.create({
        data: {
          deviceId: device.id,
          eventType: "TAP_UNKNOWN_CARD",
          cardUid: normalizedUid,
          message: `Kartu tidak terdaftar (${normalizedUid}) dipindai di ${device.name}.`,
        },
      });
      return fail(
        "UNREGISTERED_CARD",
        `Kartu dengan UID ${normalizedUid} belum terdaftar di sistem.`,
        404
      );
    }

    // 2. Kartu nonaktif/hilang/diblokir atau siswa nonaktif
    if (card.status !== "ACTIVE" || !card.student.isActive) {
      await prisma.deviceLog.create({
        data: {
          deviceId: device.id,
          eventType: "TAP_INACTIVE_CARD",
          cardUid: normalizedUid,
          message: `Kartu ditolak: status ${card.status} (${card.student.fullName}).`,
        },
      });
      return fail(
        "CARD_INACTIVE",
        `Kartu atas nama ${card.student.fullName} berstatus ${card.status} dan tidak dapat digunakan.`,
        403
      );
    }

    const setting = await prisma.setting.findUnique({ where: { id: "default" } });
    const tz = setting?.timezone || "Asia/Jakarta";
    const onTimeDeadline = setting?.onTimeDeadline || "07:15";
    const lateGraceMinutes = setting?.lateGraceMinutes ?? 0;

    const attendanceDate = formatDateInTz(now, tz);

    // 3. Cek absensi duplikat di hari yang sama
    const existingAttendance = await prisma.attendance.findUnique({
      where: {
        studentId_attendanceDate: {
          studentId: card.student.id,
          attendanceDate,
        },
      },
    });

    if (existingAttendance) {
      const prevTime = formatTimeInTz(existingAttendance.checkInTime, tz);
      await prisma.deviceLog.create({
        data: {
          deviceId: device.id,
          eventType: "TAP_DUPLICATE",
          cardUid: normalizedUid,
          message: `Tap ulang ${card.student.fullName} (${card.student.schoolClass.name}) diabaikan — sudah absen pukul ${prevTime}.`,
        },
      });
      return fail(
        "ALREADY_CHECKED_IN",
        `${card.student.fullName} sudah tercatat absen hari ini pada pukul ${prevTime}.`,
        409
      );
    }

    // 4. Hitung status PRESENT / LATE
    const { status, lateMinutes } = evaluateAttendanceStatus(
      now,
      onTimeDeadline,
      lateGraceMinutes,
      tz
    );

    let createdAttendance;
    try {
      createdAttendance = await prisma.attendance.create({
        data: {
          studentId: card.student.id,
          cardId: card.id,
          deviceId: device.id,
          attendanceDate,
          checkInTime: now,
          status,
          lateMinutes,
          cardUidSnapshot: normalizedUid,
        },
      });
    } catch (err) {
      // Tangani race-condition constraint unik (studentId, attendanceDate)
      if (
        typeof err === "object" &&
        err !== null &&
        "code" in err &&
        (err as { code?: string }).code === "P2002"
      ) {
        await prisma.deviceLog.create({
          data: {
            deviceId: device.id,
            eventType: "TAP_DUPLICATE",
            cardUid: normalizedUid,
            message: `Tap konkuren ${card.student.fullName} dicegah.`,
          },
        });
        return fail(
          "ALREADY_CHECKED_IN",
          `${card.student.fullName} sudah tercatat absen hari ini.`,
          409
        );
      }
      throw err;
    }

    const checkInTimeFormatted = formatTimeInTz(createdAttendance.checkInTime, tz);

    await prisma.deviceLog.create({
      data: {
        deviceId: device.id,
        eventType: "TAP_SUCCESS",
        cardUid: normalizedUid,
        message:
          status === "LATE"
            ? `${card.student.fullName} (${card.student.schoolClass.name}) tercatat terlambat (+${lateMinutes} mnt).`
            : `${card.student.fullName} (${card.student.schoolClass.name}) tercatat hadir tepat waktu.`,
      },
    });

    return ok(
      {
        code: "ATTENDANCE_RECORDED",
        student: {
          id: card.student.id,
          nis: card.student.nis,
          fullName: card.student.fullName,
          className: card.student.schoolClass.name,
        },
        attendance: {
          id: createdAttendance.id,
          attendanceDate: createdAttendance.attendanceDate,
          checkInTime: createdAttendance.checkInTime.toISOString(),
          checkInTimeFormatted,
          status: createdAttendance.status,
          lateMinutes: createdAttendance.lateMinutes,
        },
        device: {
          deviceCode: device.deviceCode,
          name: device.name,
        },
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
