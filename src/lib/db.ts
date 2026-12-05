import fs from "node:fs";
import path from "node:path";
import type { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as {
  __presensiPrisma?: PrismaClient;
  __presensiPglite?: PGlite;
  __presensiPool?: Pool;
  __presensiInitPromise?: Promise<PrismaClient>;
  __presensiDriver?: "pglite" | "pg";
};

function resolveDriver(): "pglite" | "pg" {
  if (process.env.DATABASE_DRIVER === "pg") return "pg";
  if (process.env.DATABASE_DRIVER === "pglite") return "pglite";
  if (process.env.VERCEL === "1" && Boolean(process.env.DATABASE_URL)) {
    return "pg";
  }
  return "pglite";
}

async function ensurePgliteSchema(pglite: PGlite): Promise<void> {
  const check = await pglite.query<{ exists: string | null }>(
    `SELECT to_regclass('public.users') AS exists;`
  );

  if (!check.rows[0]?.exists) {
    const migrationPath = path.join(
      process.cwd(),
      "prisma",
      "migrations",
      "0001_init",
      "migration.sql"
    );
    const sql = fs.readFileSync(migrationPath, "utf8");
    await pglite.exec(sql);
  }
}

async function initDatabase(): Promise<PrismaClient> {
  const driver = resolveDriver();
  globalForDb.__presensiDriver = driver;

  if (driver === "pg") {
    if (!process.env.DATABASE_URL) {
      throw new Error(
        "DATABASE_URL wajib diisi ketika DATABASE_DRIVER='pg' atau berjalan di Vercel."
      );
    }

    const pool =
      globalForDb.__presensiPool ??
      new Pool({
        connectionString: process.env.DATABASE_URL,
        max: 5,
        idleTimeoutMillis: 20_000,
        connectionTimeoutMillis: 10_000,
      });

    globalForDb.__presensiPool = pool;
    const adapter = new PrismaPg(pool);
    const prisma = new PrismaClient({ adapter });
    globalForDb.__presensiPrisma = prisma;
    return prisma;
  }

  const [{ PGlite: PGliteClass }, { PrismaPGlite }] = await Promise.all([
    import("@electric-sql/pglite"),
    import("pglite-prisma-adapter"),
  ]);

  const dataDir = path.join(process.cwd(), "data", "pgdata");
  fs.mkdirSync(dataDir, { recursive: true });

  const pglite = new PGliteClass(dataDir);
  await pglite.waitReady;

  const adapter = new PrismaPGlite(pglite);
  const prisma = new PrismaClient({ adapter });

  await ensurePgliteSchema(pglite);

  globalForDb.__presensiPglite = pglite;
  globalForDb.__presensiPrisma = prisma;
  return prisma;
}

export async function getDb(): Promise<PrismaClient> {
  if (globalForDb.__presensiPrisma) {
    return globalForDb.__presensiPrisma;
  }
  if (!globalForDb.__presensiInitPromise) {
    globalForDb.__presensiInitPromise = initDatabase().catch((err) => {
      globalForDb.__presensiInitPromise = undefined;
      throw err;
    });
  }
  return globalForDb.__presensiInitPromise;
}

export function getActiveDbDriver(): "pglite" | "pg" {
  return globalForDb.__presensiDriver ?? resolveDriver();
}
