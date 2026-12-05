import { z } from "zod";
import { getDb } from "@/lib/db";
import { normalizeUid } from "@/lib/rfid";
import { ok, fail, requireApiAuth, handleApiError } from "@/lib/api-response";

const updateStudentSchema = z.object({
  fullName: z.string().trim().min(2, "Nama siswa minimal 2 karakter.").max(100),
  nis: z.string().trim().min(4, "NIS minimal 4 karakter.").max(30),
  classId: z.string().trim().min(1, "Kelas wajib dipilih."),
  uid: z.string().trim().min(8, "UID kartu RFID tidak valid."),
  cardStatus: z.enum(["ACTIVE", "INACTIVE", "LOST", "BLOCKED"]),
  notes: z.string().trim().max(200).optional(),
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
    const input = updateStudentSchema.parse(body);

    const normalizedUid = normalizeUid(input.uid);
    if (!normalizedUid) {
      return fail(
        "INVALID_UID",
        "Format UID RFID tidak valid. Gunakan 4–10 byte hex.",
        400,
        { uid: "Format UID harus hex 4–10 byte." }
      );
    }

    const prisma = await getDb();
    const existingStudent = await prisma.student.findUnique({
      where: { id },
      include: { cards: { orderBy: { createdAt: "desc" }, take: 1 } },
    });

    if (!existingStudent) {
      return fail("NOT_FOUND", "Data siswa tidak ditemukan.", 404);
    }

    const [nisConflict, uidConflict, schoolClass] = await Promise.all([
      prisma.student.findFirst({
        where: { nis: input.nis, NOT: { id } },
      }),
      prisma.rfidCard.findFirst({
        where: { uid: normalizedUid, NOT: { studentId: id } },
        include: { student: { select: { fullName: true } } },
      }),
      prisma.schoolClass.findUnique({ where: { id: input.classId } }),
    ]);

    if (!schoolClass) {
      return fail("CLASS_NOT_FOUND", "Kelas tidak ditemukan.", 400, {
        classId: "Kelas tidak valid.",
      });
    }

    if (nisConflict) {
      return fail(
        "DUPLICATE_NIS",
        `NIS ${input.nis} sudah dipakai siswa lain (${nisConflict.fullName}).`,
        409,
        { nis: "NIS sudah terdaftar." }
      );
    }

    if (uidConflict) {
      return fail(
        "DUPLICATE_UID",
        `UID ${normalizedUid} sudah terdaftar pada siswa ${uidConflict.student.fullName}.`,
        409,
        { uid: "UID kartu ini sudah dipakai siswa lain." }
      );
    }

    const updated = await prisma.$transaction(async (tx) => {
      const student = await tx.student.update({
        where: { id },
        data: {
          fullName: input.fullName,
          nis: input.nis,
          classId: input.classId,
        },
      });

      const currentCard = existingStudent.cards[0];
      let card;
      if (currentCard) {
        card = await tx.rfidCard.update({
          where: { id: currentCard.id },
          data: {
            uid: normalizedUid,
            status: input.cardStatus,
            notes: input.notes ?? null,
            deactivatedAt:
              input.cardStatus !== "ACTIVE"
                ? currentCard.deactivatedAt ?? new Date()
                : null,
          },
        });
      } else {
        card = await tx.rfidCard.create({
          data: {
            uid: normalizedUid,
            studentId: id,
            status: input.cardStatus,
            notes: input.notes ?? null,
            deactivatedAt: input.cardStatus !== "ACTIVE" ? new Date() : null,
          },
        });
      }

      return { student, card };
    });

    return ok({
      ...updated.student,
      schoolClass,
      card: updated.card,
    });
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

    const existing = await prisma.student.findUnique({ where: { id } });
    if (!existing) {
      return fail("NOT_FOUND", "Data siswa tidak ditemukan.", 404);
    }

    await prisma.student.delete({ where: { id } });
    return ok({ deletedId: id });
  } catch (err) {
    return handleApiError(err);
  }
}
