import { z } from "zod";
import { getDb } from "@/lib/db";
import {
  verifyPassword,
  createSessionToken,
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
} from "@/lib/auth";
import { ok, fail, handleApiError } from "@/lib/api-response";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid."),
  password: z.string().min(1, "Kata sandi wajib diisi."),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = loginSchema.parse(body);

    const prisma = await getDb();
    const user = await prisma.user.findUnique({
      where: { email: input.email.trim().toLowerCase() },
    });

    if (!user || !user.isActive || !verifyPassword(input.password, user.passwordHash)) {
      return fail(
        "INVALID_CREDENTIALS",
        "Email atau kata sandi tidak sesuai.",
        401
      );
    }

    const token = createSessionToken({
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = ok({
      user: {
        userId: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });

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
