import { getDb } from "@/lib/db";
import { queryAttendanceRecords } from "@/lib/attendance-query";
import { ok, requireApiAuth, handleApiError } from "@/lib/api-response";

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const url = new URL(req.url);
    const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number(url.searchParams.get("pageSize") || "15") || 15)
    );

    const prisma = await getDb();
    const result = await queryAttendanceRecords(prisma, {
      date: url.searchParams.get("date"),
      startDate: url.searchParams.get("startDate"),
      endDate: url.searchParams.get("endDate"),
      classId: url.searchParams.get("classId"),
      status: url.searchParams.get("status"),
      search: url.searchParams.get("search"),
      page,
      pageSize,
      paginate: true,
    });

    return ok(result.rows, 200, {
      page,
      pageSize,
      total: result.total,
      totalPages: Math.max(1, Math.ceil(result.total / pageSize)),
      effectiveDate: result.effectiveDate,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
