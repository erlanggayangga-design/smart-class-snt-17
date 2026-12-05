import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSessionUser, type SessionPayload } from "@/lib/auth";

export function ok<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>
) {
  return NextResponse.json(
    meta ? { ok: true, data, meta } : { ok: true, data },
    { status }
  );
}

export function fail(
  code: string,
  message: string,
  status = 400,
  fields?: Record<string, string>
) {
  return NextResponse.json(
    {
      ok: false,
      error: {
        code,
        message,
        ...(fields ? { fields } : {}),
      },
    },
    { status }
  );
}

export async function requireApiAuth(): Promise<
  { user: SessionPayload } | { response: NextResponse }
> {
  const user = await getSessionUser();
  if (!user) {
    return {
      response: fail(
        "UNAUTHORIZED",
        "Sesi login tidak valid atau telah berakhir. Silakan masuk kembali.",
        401
      ),
    };
  }
  return { user };
}

export function handleApiError(err: unknown) {
  if (err instanceof ZodError) {
    const fields: Record<string, string> = {};
    for (const issue of err.issues) {
      const key = issue.path.join(".") || "body";
      if (!fields[key]) {
        fields[key] = issue.message;
      }
    }
    const firstMsg = err.issues[0]?.message || "Data permintaan tidak valid.";
    return fail("VALIDATION_ERROR", firstMsg, 400, fields);
  }

  if (typeof err === "object" && err !== null && "code" in err) {
    const code = String((err as { code?: unknown }).code);
    if (code === "P2002") {
      return fail(
        "CONFLICT",
        "Data dengan identitas unik tersebut sudah terdaftar di sistem.",
        409
      );
    }
    if (code === "P2025") {
      return fail("NOT_FOUND", "Data yang diminta tidak ditemukan.", 404);
    }
    if (code === "P2003") {
      return fail(
        "INVALID_REFERENCE",
        "Referensi data terkait tidak valid atau masih digunakan.",
        400
      );
    }
  }

  console.error("[API Error]", err);
  return fail(
    "INTERNAL_ERROR",
    "Terjadi kesalahan internal pada server.",
    500
  );
}
