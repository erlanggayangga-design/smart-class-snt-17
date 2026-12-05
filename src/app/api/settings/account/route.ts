import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  verifyPassword,
  hashPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
} from "@/lib/auth";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const patchAccountSchema = z.object({
  name: z.string().trim().min(2, "Nama minimal 2 karakter.").max(100),
  email: z.string().trim().email("Format email tidak valid.").max(120),
  currentPassword: z.string().optional(),
  newPassword: z
    .string()
    .min(6, "Kata sandi baru minimal 6 karakter.")
    .max(100)
    .optional(),
});

export async function PATCH(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const body = await req.json();
    const input = patchAccountSchema.parse(body);
    const normalizedEmail = input.email.toLowerCase();

    const prisma = await getDb();
    const user = await prisma.user.findUnique({
      where: { id: auth.user.userId },
    });
    if (!user) {
      return fail("NOT_FOUND", "Akun pengguna tidak ditemukan.", 404);
    }

    const emailConflict = await prisma.user.findFirst({
      where: { email: normalizedEmail, NOT: { id: user.id } },
    });
    if (emailConflict) {
      return fail("EMAIL_EXISTS", "Email sudah digunakan akun lain.", 409);
    }

    let nextPasswordHash = user.passwordHash;
    if (input.newPassword) {
      if (
        !input.currentPassword ||
        !verifyPassword(input.currentPassword, user.passwordHash)
      ) {
        return fail(
          "INVALID_CURRENT_PASSWORD",
          "Kata sandi saat ini tidak sesuai.",
          400
        );
      }
      nextPasswordHash = hashPassword(input.newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: input.name,
        email: normalizedEmail,
        passwordHash: nextPasswordHash,
      },
      select: { id: true, name: true, email: true, role: true },
    });

    const newToken = createSessionToken({
      userId: updated.id,
      email: updated.email,
      name: updated.name,
      role: updated.role,
    });

    const response = ok({ user: updated });
    response.cookies.set(
      SESSION_COOKIE_NAME,
      newToken,
      buildSessionCookieOptions()
    );
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
