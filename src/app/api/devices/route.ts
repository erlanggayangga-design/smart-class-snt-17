import { z } from "zod";
import { getDb } from "@/lib/db";
import { generateDeviceApiKey } from "@/lib/rfid";
import { formatDateInTz, formatRelativeTimeId } from "@/lib/time";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const createDeviceSchema = z.object({
  deviceCode: z
    .string()
    .trim()
    .min(3, "Device ID minimal 3 karakter.")
    .max(40)
    .regex(/^[A-Z0-9_-]+$/, "Device ID hanya boleh huruf besar, angka, - dan _."),
  name: z.string().trim().min(2, "Nama perangkat minimal 2 karakter.").max(80),
  location: z.string().trim().min(2, "Lokasi wajib diisi.").max(100),
  firmwareVersion: z.string().trim().max(20).optional(),
});

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const prisma = await getDb();
    const setting = await prisma.setting.findUnique({ where: { id: "default" } });
    const tz = setting?.timezone || "Asia/Jakarta";
    const offlineTimeoutMs =
      (setting?.deviceOfflineTimeoutSeconds ?? 120) * 1000;
    const todayStr = formatDateInTz(new Date(), tz);

    const [devices, todayCounts] = await Promise.all([
      prisma.device.findMany({ orderBy: { createdAt: "asc" } }),
      prisma.attendance.groupBy({
        by: ["deviceId"],
        where: { attendanceDate: todayStr, deviceId: { not: null } },
        _count: { _all: true },
      }),
    ]);

    const scanCountMap = new Map<string, number>();
    for (const row of todayCounts) {
      if (row.deviceId) {
        scanCountMap.set(row.deviceId, row._count._all);
      }
    }

    const nowMs = Date.now();
    return ok(
      devices.map((d) => ({
        id: d.id,
        deviceCode: d.deviceCode,
        name: d.name,
        location: d.location,
        apiKey: d.apiKey,
        firmwareVersion: d.firmwareVersion,
        ipAddress: d.ipAddress,
        isActive: d.isActive,
        isOnline:
          d.isActive &&
          Boolean(d.lastSeenAt) &&
          nowMs - (d.lastSeenAt?.getTime() ?? 0) <= offlineTimeoutMs,
        lastSeenAt: d.lastSeenAt ? d.lastSeenAt.toISOString() : null,
        lastSeenRelative: formatRelativeTimeId(d.lastSeenAt),
        todayScans: scanCountMap.get(d.id) ?? 0,
      }))
    );
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const body = await req.json();
    const input = createDeviceSchema.parse({
      ...body,
      deviceCode: String(body?.deviceCode || "").trim().toUpperCase(),
    });

    const prisma = await getDb();
    const existing = await prisma.device.findUnique({
      where: { deviceCode: input.deviceCode },
    });
    if (existing) {
      return fail(
        "DEVICE_EXISTS",
        `Device ID ${input.deviceCode} sudah terdaftar.`,
        409
      );
    }

    const created = await prisma.device.create({
      data: {
        deviceCode: input.deviceCode,
        name: input.name,
        location: input.location,
        firmwareVersion: input.firmwareVersion || "1.2.0",
        apiKey: generateDeviceApiKey(),
        isActive: true,
      },
    });

    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
