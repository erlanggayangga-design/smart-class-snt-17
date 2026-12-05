import type { PrismaClient, Device } from "@/generated/prisma/client";
import { safeEqualString } from "@/lib/auth";
import { fail } from "@/lib/api-response";
import type { NextResponse } from "next/server";

export async function authenticateDeviceRequest(
  prisma: PrismaClient,
  req: Request,
  deviceCode: string
): Promise<{ device: Device } | { response: NextResponse }> {
  const providedKey = (req.headers.get("x-device-key") || "").trim();
  if (!providedKey) {
    return {
      response: fail(
        "MISSING_DEVICE_KEY",
        "Header X-Device-Key wajib disertakan oleh perangkat ESP32.",
        401
      ),
    };
  }

  const device = await prisma.device.findUnique({
    where: { deviceCode: deviceCode.trim().toUpperCase() },
  });

  if (!device) {
    return {
      response: fail(
        "INVALID_DEVICE",
        `Device ID '${deviceCode}' tidak terdaftar di sistem.`,
        401
      ),
    };
  }

  if (!safeEqualString(providedKey, device.apiKey)) {
    return {
      response: fail(
        "INVALID_DEVICE_KEY",
        "API key perangkat tidak cocok.",
        401
      ),
    };
  }

  if (!device.isActive) {
    return {
      response: fail(
        "DEVICE_DISABLED",
        `Perangkat ${device.deviceCode} sedang dinonaktifkan oleh administrator.`,
        403
      ),
    };
  }

  return { device };
}
