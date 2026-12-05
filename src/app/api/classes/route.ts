import { z } from "zod";
import { getDb } from "@/lib/db";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const createClassSchema = z.object({
  name: z.string().trim().min(2, "Nama kelas minimal 2 karakter.").max(30),
  grade: z.string().trim().min(1, "Tingkat wajib diisi.").max(10),
  homeroomTeacher: z.string().trim().max(80).optional(),
});

export async function GET() {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const prisma = await getDb();
    const classes = await prisma.schoolClass.findMany({
      orderBy: [{ grade: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { students: true } },
      },
    });

    return ok(
      classes.map((c) => ({
        id: c.id,
        name: c.name,
        grade: c.grade,
        homeroomTeacher: c.homeroomTeacher,
        studentCount: c._count.students,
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
    const input = createClassSchema.parse(body);

    const prisma = await getDb();
    const existing = await prisma.schoolClass.findUnique({
      where: { name: input.name },
    });
    if (existing) {
      return fail("CLASS_EXISTS", `Kelas ${input.name} sudah terdaftar.`, 409);
    }

    const created = await prisma.schoolClass.create({
      data: {
        name: input.name,
        grade: input.grade,
        homeroomTeacher: input.homeroomTeacher || null,
      },
    });

    return ok(created, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
