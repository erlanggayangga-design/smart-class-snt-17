import crypto from "node:crypto";

/**
 * Normalisasi UID kartu RFID menjadi format hex huruf besar dipisah titik dua (contoh: "A4:1F:90:2B").
 * Mengembalikan null apabila format tidak valid (bukan hex atau panjang bukan 4..10 byte).
 */
export function normalizeUid(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s:-]+/g, "").toUpperCase();
  if (!/^[0-9A-F]+$/.test(cleaned)) {
    return null;
  }
  if (cleaned.length < 8 || cleaned.length > 20 || cleaned.length % 2 !== 0) {
    return null;
  }
  const pairs = cleaned.match(/.{2}/g);
  return pairs ? pairs.join(":") : null;
}

/**
 * Buat API key acak untuk autentikasi perangkat ESP32.
 */
export function generateDeviceApiKey(): string {
  return `esp_${crypto.randomBytes(24).toString("hex")}`;
}

/**
 * Escape nilai sel CSV secara aman (RFC 4180 + mitigasi CSV formula injection).
 */
export function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  const needsFormulaGuard = /^[=+\-@\t\r]/.test(str);
  const safe = needsFormulaGuard ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
