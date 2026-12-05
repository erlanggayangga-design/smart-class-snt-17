import { getDb } from "@/lib/db";
import { formatDateInTz, formatTimeInTz } from "@/lib/time";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

export async function GET(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const { id } = await context.params;
    const url = new URL(req.url);
    const eventType = url.searchParams.get("eventType");

    const prisma = await getDb();
    const [device, setting] = await Promise.all([
      prisma.device.findUnique({ where: { id } }),
      prisma.setting.findUnique({ where: { id: "default" } }),
    ]);

    if (!device) {
      return fail("NOT_FOUND", "Perangkat tidak ditemukan.", 404);
    }

    const tz = setting?.timezone || "Asia/Jakarta";
    const logs = await prisma.deviceLog.findMany({
      where: {
        deviceId: id,
        ...(eventType && eventType !== "ALL"
          ? {
              eventType: eventType as
                | "TAP_SUCCESS"
                | "TAP_DUPLICATE"
                | "TAP_UNKNOWN_CARD"
                | "TAP_INACTIVE_CARD"
                | "HEARTBEAT"
                | "ERROR",
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
      take: 40,
    });

    return ok(
      logs.map((l) => ({
        id: l.id,
        eventType: l.eventType,
        cardUid: l.cardUid,
        message: l.message,
        createdAt: l.createdAt.toISOString(),
        timeFormatted: `${formatDateInTz(l.createdAt, tz)} ${formatTimeInTz(
          l.createdAt,
          tz
        )}`,
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}
