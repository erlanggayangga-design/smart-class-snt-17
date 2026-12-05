import { getDb, getActiveDbDriver } from "../src/lib/db";
import { seedInitialData } from "../src/lib/seed-data";

async function main() {
  const prisma = await getDb();
  const seeded = await seedInitialData(prisma);
  const [users, classes, students, cards, devices, attendance] =
    await Promise.all([
      prisma.user.count(),
      prisma.schoolClass.count(),
      prisma.student.count(),
      prisma.rfidCard.count(),
      prisma.device.count(),
      prisma.attendance.count(),
    ]);

  console.log(
    JSON.stringify(
      {
        ok: true,
        seeded,
        driver: getActiveDbDriver(),
        counts: { users, classes, students, cards, devices, attendance },
      },
      null,
      2
    )
  );
  process.exit(0);
}

main().catch((err) => {
  console.error("Demo seed error:", err);
  process.exit(1);
});
