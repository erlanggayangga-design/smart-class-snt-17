import { getDb, getActiveDbDriver } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";

export async function GET() {
  try {
    const prisma = await getDb();
    await prisma.setting.findFirst();
    return ok({
      status: "healthy",
      driver: getActiveDbDriver(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error("[HealthCheck Error]", err);
    return fail("DB_UNAVAILABLE", "Database PostgreSQL tidak dapat diakses.", 503);
  }
}
