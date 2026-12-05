import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  hashPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
} from "@/lib/auth";
import { parseHHmm } from "@/lib/time";
import { ok, fail, handleApiError } from "@/lib/api-response";

const hhmmRegex = /^([01]\d|2[0-3]):[0-5]\d$/;

const setupSchema = z.object({
  schoolName: z
    .string()
    .trim()
    .min(2, "Nama sekolah minimal 2 karakter.")
    .max(120),
  schoolAddress: z.string().trim().max(200).optional().default(""),
  academicYear: z
    .string()
    .trim()
    .min(4, "Tahun ajaran minimal 4 karakter.")
    .max(30)
    .default("2026/2027"),
  checkInStartTime: z
    .string()
    .regex(hhmmRegex, "Format jam harus HH:mm.")
    .default("06:30"),
  onTimeDeadline: z
    .string()
    .regex(hhmmRegex, "Format jam harus HH:mm.")
    .default("07:15"),
  adminName: z
    .string()
    .trim()
    .min(2, "Nama administrator minimal 2 karakter.")
    .max(100),
  email: z.string().trim().email("Format email tidak valid.").max(120),
  password: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter.")
    .max(100),
});

export async function GET() {
  try {
    const prisma = await getDb();
    const userCount = await prisma.user.count();
    return ok({ needsSetup: userCount === 0 });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const prisma = await getDb();
    const existingUsers = await prisma.user.count();
    if (existingUsers > 0) {
      return fail(
        "SETUP_COMPLETED",
        "Setup awal sudah selesai. Silakan masuk melalui halaman login.",
        403
      );
    }

    const body = await req.json();
    const input = setupSchema.parse(body);

    if (parseHHmm(input.onTimeDeadline) < parseHHmm(input.checkInStartTime)) {
      return fail(
        "INVALID_TIME_RANGE",
        "Batas jam tepat waktu tidak boleh lebih awal dari jam mulai absensi.",
        400,
        {
          onTimeDeadline:
            "Batas tepat waktu harus setelah atau sama dengan jam mulai.",
        }
      );
    }

    const normalizedEmail = input.email.toLowerCase();

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          name: input.adminName,
          email: normalizedEmail,
          passwordHash: hashPassword(input.password),
          role: "ADMIN",
          isActive: true,
        },
      });

      const setting = await tx.setting.upsert({
        where: { id: "default" },
        update: {
          schoolName: input.schoolName,
          schoolAddress: input.schoolAddress || "",
          academicYear: input.academicYear,
          checkInStartTime: input.checkInStartTime,
          onTimeDeadline: input.onTimeDeadline,
        },
        create: {
          id: "default",
          schoolName: input.schoolName,
          schoolAddress: input.schoolAddress || "",
          academicYear: input.academicYear,
          checkInStartTime: input.checkInStartTime,
          onTimeDeadline: input.onTimeDeadline,
        },
      });

      return { user, setting };
    });

    const token = createSessionToken({
      userId: result.user.id,
      email: result.user.email,
      name: result.user.name,
      role: result.user.role,
    });

    const response = ok(
      {
        user: {
          userId: result.user.id,
          email: result.user.email,
          name: result.user.name,
          role: result.user.role,
        },
        schoolName: result.setting.schoolName,
      },
      201
    );

    response.cookies.set(
      SESSION_COOKIE_NAME,
      token,
      buildSessionCookieOptions()
    );
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
