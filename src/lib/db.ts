import fs from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { PrismaPGlite } from "pglite-prisma-adapter";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

const globalForDb = globalThis as unknown as {
  __presensiPrisma?: PrismaClient;
  __presensiPglite?: PGlite;
  __presensiInitPromise?: Promise<PrismaClient>;
  __presensiDriver?: "pglite" | "pg";
};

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
  const driver = process.env.DATABASE_DRIVER === "pg" ? "pg" : "pglite";
  globalForDb.__presensiDriver = driver;

  if (driver === "pg" && process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const adapter = new PrismaPg(pool);
    const prisma = new PrismaClient({ adapter });
    globalForDb.__presensiPrisma = prisma;
    return prisma;
  }

  const dataDir = path.join(process.cwd(), "data", "pgdata");
  fs.mkdirSync(dataDir, { recursive: true });

  const pglite = new PGlite(dataDir);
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
  return globalForDb.__presensiDriver ??
    (process.env.DATABASE_DRIVER === "pg" ? "pg" : "pglite");
}
