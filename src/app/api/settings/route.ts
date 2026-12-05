import { z } from "zod";
import { getDb } from "@/lib/db";
import { parseHHmm } from "@/lib/time";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const patchSettingsSchema = z.object({
  schoolName: z.string().trim().min(2).max(120).optional(),
  schoolAddress: z.string().trim().min(3).max(200).optional(),
  academicYear: z.string().trim().min(4).max(30).optional(),
  timezone: z.string().trim().min(3).max(60).optional(),
  checkInStartTime: z
    .string()
    .regex(hhmmRegex, "Format jam harus HH:mm.")
    .optional(),
  onTimeDeadline: z
    .string()
    .regex(hhmmRegex, "Format jam harus HH:mm.")
    .optional(),
  lateGraceMinutes: z.number().int().min(0).max(120).optional(),
  duplicateCooldownSeconds: z.number().int().min(5).max(600).optional(),
  deviceOfflineTimeoutSeconds: z.number().int().min(30).max(3600).optional(),
});

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const prisma = await getDb();
    const setting = await prisma.setting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    return ok(setting);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const body = await req.json();
    const input = patchSettingsSchema.parse(body);

    const prisma = await getDb();
    const current = await prisma.setting.upsert({
      where: { id: "default" },
      update: {},
      create: { id: "default" },
    });

    const nextStart = input.checkInStartTime ?? current.checkInStartTime;
    const nextDeadline = input.onTimeDeadline ?? current.onTimeDeadline;
    if (parseHHmm(nextDeadline) < parseHHmm(nextStart)) {
      return fail(
        "INVALID_TIME_RANGE",
        "Batas jam tepat waktu tidak boleh lebih awal dari jam mulai absensi.",
        400
      );
    }

    const updated = await prisma.setting.update({
      where: { id: "default" },
      data: input,
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}
