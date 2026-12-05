import { z } from "zod";
import { getDb } from "@/lib/db";
import { generateDeviceApiKey } from "@/lib/rfid";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const patchDeviceSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  location: z.string().trim().min(2).max(100).optional(),
  isActive: z.boolean().optional(),
  rotateApiKey: z.boolean().optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const { id } = await context.params;
    const body = await req.json();
    const input = patchDeviceSchema.parse(body);

    const prisma = await getDb();
    const existing = await prisma.device.findUnique({ where: { id } });
    if (!existing) {
      return fail("NOT_FOUND", "Perangkat tidak ditemukan.", 404);
    }

    const updated = await prisma.device.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name } : {}),
        ...(input.location !== undefined ? { location: input.location } : {}),
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.rotateApiKey ? { apiKey: generateDeviceApiKey() } : {}),
      },
    });

    return ok(updated);
  } catch (err) {
    return handleApiError(err);
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const { id } = await context.params;
    const prisma = await getDb();
    const existing = await prisma.device.findUnique({ where: { id } });
    if (!existing) {
      return fail("NOT_FOUND", "Perangkat tidak ditemukan.", 404);
    }

    await prisma.device.delete({ where: { id } });
    return ok({ deletedId: id });
  } catch (err) {
    return handleApiError(err);
  }
}
