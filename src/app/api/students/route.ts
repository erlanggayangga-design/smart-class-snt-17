import { z } from "zod";
import { getDb } from "@/lib/db";
import { normalizeUid } from "@/lib/rfid";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const createStudentSchema = z.object({
  fullName: z.string().trim().min(2, "Nama siswa minimal 2 karakter.").max(100),
  nis: z.string().trim().min(4, "NIS minimal 4 karakter.").max(30),
  classId: z.string().trim().min(1, "Kelas wajib dipilih."),
  uid: z.string().trim().min(8, "UID kartu RFID tidak valid."),
  cardStatus: z.enum(["ACTIVE", "INACTIVE", "LOST", "BLOCKED"]).default("ACTIVE"),
  notes: z.string().trim().max(200).optional(),
});

export async function GET(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const url = new URL(req.url);
    const search = (url.searchParams.get("search") || "").trim();
    const classId = url.searchParams.get("classId");
    const cardStatus = url.searchParams.get("cardStatus");
    const page = Math.max(1, Number(url.searchParams.get("page") || "1") || 1);
    const pageSize = Math.min(
      50,
      Math.max(1, Number(url.searchParams.get("pageSize") || "10") || 10)
    );

    const prisma = await getDb();

    const where: Record<string, unknown> = {};
    if (classId && classId !== "ALL") {
      where.classId = classId;
    }
    if (cardStatus && cardStatus !== "ALL") {
      where.cards = { some: { status: cardStatus } };
    }
    if (search) {
      const normalized = normalizeUid(search);
      where.OR = [
        { fullName: { contains: search, mode: "insensitive" } },
        { nis: { contains: search, mode: "insensitive" } },
        {
          cards: {
            some: {
              uid: {
                contains: normalized ?? search.toUpperCase(),
                mode: "insensitive",
              },
            },
          },
        },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.student.count({ where }),
      prisma.student.findMany({
        where,
        include: {
          schoolClass: { select: { id: true, name: true, grade: true } },
          cards: { orderBy: { createdAt: "desc" }, take: 1 },
        },
        orderBy: [{ schoolClass: { name: "asc" } }, { fullName: "asc" }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
    ]);

    const mapped = items.map((s) => ({
      id: s.id,
      nis: s.nis,
      fullName: s.fullName,
      classId: s.classId,
      isActive: s.isActive,
      schoolClass: s.schoolClass,
      card: s.cards[0]
        ? {
            id: s.cards[0].id,
            uid: s.cards[0].uid,
            status: s.cards[0].status,
            notes: s.cards[0].notes,
          }
        : null,
    }));

    return ok(mapped, 200, {
      page,
      pageSize,
      total,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
    });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireApiAuth();
    if ("response" in auth) return auth.response;

    const body = await req.json();
    const input = createStudentSchema.parse(body);

    const normalizedUid = normalizeUid(input.uid);
    if (!normalizedUid) {
      return fail(
        "INVALID_UID",
        "Format UID RFID tidak valid. Gunakan 4–10 byte hex (misal A4:1F:90:2B).",
        400,
        { uid: "Format UID harus hex 4–10 byte." }
      );
    }

    const prisma = await getDb();

    const [existingNis, existingCard, schoolClass] = await Promise.all([
      prisma.student.findUnique({ where: { nis: input.nis } }),
      prisma.rfidCard.findUnique({
        where: { uid: normalizedUid },
        include: { student: { select: { fullName: true, nis: true } } },
      }),
      prisma.schoolClass.findUnique({ where: { id: input.classId } }),
    ]);

    if (!schoolClass) {
      return fail("CLASS_NOT_FOUND", "Kelas yang dipilih tidak ditemukan.", 400, {
        classId: "Kelas tidak valid.",
      });
    }

    if (existingNis) {
      return fail(
        "DUPLICATE_NIS",
        `NIS ${input.nis} sudah digunakan oleh siswa ${existingNis.fullName}.`,
        409,
        { nis: "NIS sudah terdaftar." }
      );
    }

    if (existingCard) {
      return fail(
        "DUPLICATE_UID",
        `UID ${normalizedUid} sudah terdaftar atas nama ${existingCard.student.fullName} (${existingCard.student.nis}).`,
        409,
        { uid: "UID kartu ini sudah dipakai siswa lain." }
      );
    }

    const created = await prisma.$transaction(async (tx) => {
      const student = await tx.student.create({
        data: {
          fullName: input.fullName,
          nis: input.nis,
          classId: input.classId,
          isActive: true,
        },
      });
      const card = await tx.rfidCard.create({
        data: {
          uid: normalizedUid,
          studentId: student.id,
          status: input.cardStatus,
          notes: input.notes || null,
          deactivatedAt: input.cardStatus !== "ACTIVE" ? new Date() : null,
        },
      });
      return { student, card };
    });

    return ok(
      {
        id: created.student.id,
        nis: created.student.nis,
        fullName: created.student.fullName,
        classId: created.student.classId,
        schoolClass,
        card: created.card,
      },
      201
    );
  } catch (err) {
    return handleApiError(err);
  }
}
