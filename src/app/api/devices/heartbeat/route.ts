import { z } from "zod";
import { getDb } from "@/lib/db";
import { authenticateDeviceRequest } from "@/lib/device-auth";
import { ok, handleApiError } from "@/lib/api-response";

const heartbeatSchema = z.object({
  deviceId: z.string().trim().min(1, "deviceId wajib diisi."),
  firmwareVersion: z.string().trim().max(20).optional(),
  ipAddress: z.string().trim().max(64).optional(),
  rssi: z.number().optional(),
  freeHeap: z.number().optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const input = heartbeatSchema.parse(body);

    const prisma = await getDb();
    const auth = await authenticateDeviceRequest(prisma, req, input.deviceId);
    if ("response" in auth) return auth.response;

    const now = new Date();
    const updatedDevice = await prisma.device.update({
      where: { id: auth.device.id },
      data: {
        lastSeenAt: now,
        ...(input.firmwareVersion ? { firmwareVersion: input.firmwareVersion } : {}),
        ...(input.ipAddress ? { ipAddress: input.ipAddress } : {}),
      },
    });

    // Throttle log HEARTBEAT maksimal 1 kali per 5 menit per perangkat
    const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
    const recentHeartbeat = await prisma.deviceLog.findFirst({
      where: {
        deviceId: updatedDevice.id,
        eventType: "HEARTBEAT",
        createdAt: { gte: fiveMinutesAgo },
      },
      orderBy: { createdAt: "desc" },
    });

    if (!recentHeartbeat) {
      const details: string[] = [];
      if (input.ipAddress) details.push(`IP ${input.ipAddress}`);
      if (typeof input.rssi === "number") details.push(`RSSI ${input.rssi} dBm`);
      if (typeof input.freeHeap === "number") details.push(`Heap ${input.freeHeap} B`);

      await prisma.deviceLog.create({
        data: {
          deviceId: updatedDevice.id,
          eventType: "HEARTBEAT",
          message:
            details.length > 0
              ? `Heartbeat perangkat diterima (${details.join(", ")}).`
              : "Heartbeat perangkat diterima.",
          metadata: {
            ipAddress: input.ipAddress ?? null,
            rssi: input.rssi ?? null,
            freeHeap: input.freeHeap ?? null,
          },
        },
      });
    }

    const setting = await prisma.setting.findUnique({ where: { id: "default" } });

    return ok({
      deviceCode: updatedDevice.deviceCode,
      serverTime: now.toISOString(),
      settings: {
        duplicateCooldownSeconds: setting?.duplicateCooldownSeconds ?? 60,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
