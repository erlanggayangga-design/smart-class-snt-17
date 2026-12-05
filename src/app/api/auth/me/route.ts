import { getDb } from "@/lib/db";
import { ok, requireApiAuth, handleApiError } from "@/lib/api-response";

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const prisma = await getDb();
    const [dbUser, setting] = await Promise.all([
      prisma.user.findUnique({
        where: { id: auth.user.userId },
        select: { id: true, name: true, email: true, role: true, isActive: true },
      }),
      prisma.setting.findUnique({ where: { id: "default" } }),
    ]);

    return ok({
      user: dbUser
        ? {
            userId: dbUser.id,
            name: dbUser.name,
            email: dbUser.email,
            role: dbUser.role,
          }
        : auth.user,
      schoolName: setting?.schoolName || "Presensi",
    });
  } catch (err) {
    return handleApiError(err);
  }
}
