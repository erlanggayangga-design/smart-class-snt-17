import type { PrismaClient } from "@/generated/prisma/client";
import { hashPassword } from "@/lib/auth";
import { formatDateInTz, getLastNDates } from "@/lib/time";

export async function seedInitialData(prisma: PrismaClient): Promise<boolean> {
  const existingUsers = await prisma.user.count();
  if (existingUsers > 0) {
    return false;
  }

  // 1. Akun Administrator Default
  await prisma.user.create({
    data: {
      name: "Budi Santoso, S.Kom.",
      email: "admin@sman1nusantara.sch.id",
      passwordHash: hashPassword("Admin123!"),
      role: "ADMIN",
      isActive: true,
    },
  });

  // 2. Pengaturan Sekolah & Jadwal Default
  const setting = await prisma.setting.upsert({
    where: { id: "default" },
    update: {},
    create: {
      id: "default",
      schoolName: "SMAN 1 Nusantara",
      schoolAddress: "Jl. Pendidikan No. 42, Jakarta Pusat",
      academicYear: "2026/2027",
      timezone: "Asia/Jakarta",
      checkInStartTime: "06:30",
      onTimeDeadline: "07:15",
      lateGraceMinutes: 0,
      duplicateCooldownSeconds: 60,
      deviceOfflineTimeoutSeconds: 120,
    },
  });

  // 3. Data Kelas
  const classInputs = [
    { name: "X-IPA-1", grade: "10", homeroomTeacher: "Dra. Sri Wahyuni" },
    { name: "X-IPA-2", grade: "10", homeroomTeacher: "Ahmad Fauzi, M.Pd." },
    { name: "XI-IPA-1", grade: "11", homeroomTeacher: "Rina Kartika, S.Pd." },
    { name: "XII-IPA-1", grade: "12", homeroomTeacher: "Hendra Wijaya, M.Si." },
  ];

  const createdClasses = [];
  for (const item of classInputs) {
    createdClasses.push(await prisma.schoolClass.create({ data: item }));
  }

  // 4. Perangkat ESP32
  const now = new Date();
  const device1 = await prisma.device.create({
    data: {
      deviceCode: "ESP32-GATE-01",
      name: "Gerbang Utama Sekolah",
      location: "Pos Satpam Depan",
      apiKey: "esp_gate_01_dev_key_2026_presensi",
      firmwareVersion: "1.2.0",
      ipAddress: "192.168.1.114",
      isActive: true,
      lastSeenAt: new Date(now.getTime() - 25 * 1000),
    },
  });

  const device2 = await prisma.device.create({
    data: {
      deviceCode: "ESP32-LOBBY-02",
      name: "Lobi Gedung A",
      location: "Pintu Masuk Lantai 1",
      apiKey: "esp_lobby_02_dev_key_2026_presensi",
      firmwareVersion: "1.2.0",
      ipAddress: "192.168.1.118",
      isActive: true,
      lastSeenAt: new Date(now.getTime() - 48 * 1000),
    },
  });

  const device3 = await prisma.device.create({
    data: {
      deviceCode: "ESP32-LAB-03",
      name: "Lab Komputer & Sains",
      location: "Gedung B Lantai 2",
      apiKey: "esp_lab_03_dev_key_2026_presensi",
      firmwareVersion: "1.1.4",
      ipAddress: "192.168.1.129",
      isActive: true,
      lastSeenAt: new Date(now.getTime() - 2 * 86_400_000),
    },
  });

  // 5. 24 Siswa + Kartu RFID
  const studentSeeds: Array<{
    nis: string;
    fullName: string;
    classIndex: number;
    uid: string;
    cardStatus: "ACTIVE" | "INACTIVE" | "LOST";
    notes?: string;
  }> = [
    { nis: "20261001", fullName: "Aditya Pratama", classIndex: 0, uid: "A4:1F:90:2B", cardStatus: "ACTIVE" },
    { nis: "20261002", fullName: "Nadia Putri Maharani", classIndex: 0, uid: "B2:4C:18:7E", cardStatus: "ACTIVE" },
    { nis: "20261003", fullName: "Rizky Ramadhan", classIndex: 0, uid: "C8:91:33:0F", cardStatus: "ACTIVE" },
    { nis: "20261004", fullName: "Siti Rahmawati", classIndex: 0, uid: "D1:7A:44:52", cardStatus: "ACTIVE" },
    { nis: "20261005", fullName: "Fajar Nugroho", classIndex: 0, uid: "E3:09:6D:8A", cardStatus: "ACTIVE" },
    { nis: "20261006", fullName: "Aulia Zahra", classIndex: 0, uid: "F5:22:BC:11", cardStatus: "ACTIVE" },

    { nis: "20261007", fullName: "Bagas Setiawan", classIndex: 1, uid: "1A:84:C9:3E", cardStatus: "ACTIVE" },
    { nis: "20261008", fullName: "Dewi Lestari", classIndex: 1, uid: "2B:73:D1:4F", cardStatus: "ACTIVE" },
    { nis: "20261009", fullName: "Ilham Maulana", classIndex: 1, uid: "3C:62:E2:5A", cardStatus: "ACTIVE" },
    { nis: "20261010", fullName: "Karina Permatasari", classIndex: 1, uid: "4D:51:F3:6B", cardStatus: "ACTIVE" },
    { nis: "20261011", fullName: "Muhammad Farhan", classIndex: 1, uid: "5E:40:04:7C", cardStatus: "LOST", notes: "Dilaporkan hilang, menunggu penggantian" },
    { nis: "20261012", fullName: "Tiara Anjani", classIndex: 1, uid: "6F:39:15:8D", cardStatus: "ACTIVE" },

    { nis: "20252001", fullName: "Alvin Kurniawan", classIndex: 2, uid: "70:28:26:9E", cardStatus: "ACTIVE" },
    { nis: "20252002", fullName: "Clarissa Wijaya", classIndex: 2, uid: "81:17:37:AF", cardStatus: "ACTIVE" },
    { nis: "20252003", fullName: "Dimas Saputra", classIndex: 2, uid: "92:06:48:B0", cardStatus: "ACTIVE" },
    { nis: "20252004", fullName: "Fitri Handayani", classIndex: 2, uid: "A3:F5:59:C1", cardStatus: "ACTIVE" },
    { nis: "20252005", fullName: "Gilang Perkasa", classIndex: 2, uid: "B4:E4:6A:D2", cardStatus: "INACTIVE", notes: "Kartu lama dinonaktifkan" },
    { nis: "20252006", fullName: "Hana Salsabila", classIndex: 2, uid: "C5:D3:7B:E3", cardStatus: "ACTIVE" },

    { nis: "20243001", fullName: "Kevin Hartono", classIndex: 3, uid: "D6:C2:8C:F4", cardStatus: "ACTIVE" },
    { nis: "20243002", fullName: "Melati Kusuma", classIndex: 3, uid: "E7:B1:9D:05", cardStatus: "ACTIVE" },
    { nis: "20243003", fullName: "Naufal Hakim", classIndex: 3, uid: "F8:A0:AE:16", cardStatus: "ACTIVE" },
    { nis: "20243004", fullName: "Putri Oktaviani", classIndex: 3, uid: "09:9F:BF:27", cardStatus: "ACTIVE" },
    { nis: "20243005", fullName: "Raka Yudhistira", classIndex: 3, uid: "1B:8E:C0:38", cardStatus: "ACTIVE" },
    { nis: "20243006", fullName: "Zahra Amalia", classIndex: 3, uid: "2C:7D:D1:49", cardStatus: "ACTIVE" },
  ];

  const createdStudents: Array<{
    id: string;
    fullName: string;
    className: string;
    cardId: string;
    uid: string;
    cardStatus: string;
  }> = [];

  for (const s of studentSeeds) {
    const cls = createdClasses[s.classIndex];
    const student = await prisma.student.create({
      data: {
        nis: s.nis,
        fullName: s.fullName,
        classId: cls.id,
        isActive: true,
      },
    });
    const card = await prisma.rfidCard.create({
      data: {
        uid: s.uid,
        studentId: student.id,
        status: s.cardStatus,
        notes: s.notes ?? null,
        deactivatedAt: s.cardStatus !== "ACTIVE" ? now : null,
      },
    });
    createdStudents.push({
      id: student.id,
      fullName: student.fullName,
      className: cls.name,
      cardId: card.id,
      uid: card.uid,
      cardStatus: card.status,
    });
  }

  // 6. Riwayat Absensi 7 Hari Terakhir (termasuk hari ini)
  const todayStr = formatDateInTz(now, setting.timezone);
  const last7Dates = getLastNDates(todayStr, 7);

  for (let dayIdx = 0; dayIdx < last7Dates.length; dayIdx++) {
    const dateStr = last7Dates[dayIdx];
    const isToday = dayIdx === last7Dates.length - 1;

    for (let stuIdx = 0; stuIdx < createdStudents.length; stuIdx++) {
      const stu = createdStudents[stuIdx];
      if (stu.cardStatus !== "ACTIVE") continue;

      // Sisakan beberapa siswa yang belum absen hari ini agar status ABSENT & uji tap realistis
      if (isToday && stuIdx % 6 === 5) continue;
      if (!isToday && (stuIdx + dayIdx) % 11 === 0) continue;

      const isLate = (stuIdx + dayIdx) % 5 === 0;
      const lateMinutes = isLate ? 6 + ((stuIdx * 3 + dayIdx) % 18) : 0;
      const minuteOfDay = isLate ? 7 * 60 + 15 + lateMinutes : 6 * 60 + 42 + ((stuIdx * 4 + dayIdx) % 30);
      const hh = String(Math.floor(minuteOfDay / 60)).padStart(2, "0");
      const mm = String(minuteOfDay % 60).padStart(2, "0");
      const ss = String((stuIdx * 7 + dayIdx * 11) % 60).padStart(2, "0");

      // Konversi waktu WIB (+07:00) ke Date UTC akurat
      const checkInTime = new Date(`${dateStr}T${hh}:${mm}:${ss}+07:00`);
      const device = stuIdx % 2 === 0 ? device1 : device2;

      await prisma.attendance.create({
        data: {
          studentId: stu.id,
          cardId: stu.cardId,
          deviceId: device.id,
          attendanceDate: dateStr,
          checkInTime,
          status: isLate ? "LATE" : "PRESENT",
          lateMinutes,
          cardUidSnapshot: stu.uid,
        },
      });
    }
  }

  // 7. Log Aktivitas Perangkat Awal
  const logSeeds = [
    {
      deviceId: device1.id,
      eventType: "TAP_SUCCESS" as const,
      cardUid: createdStudents[0].uid,
      message: `${createdStudents[0].fullName} (${createdStudents[0].className}) tercatat hadir tepat waktu.`,
      createdAt: new Date(now.getTime() - 18 * 60 * 1000),
    },
    {
      deviceId: device2.id,
      eventType: "TAP_SUCCESS" as const,
      cardUid: createdStudents[1].uid,
      message: `${createdStudents[1].fullName} (${createdStudents[1].className}) tercatat hadir tepat waktu.`,
      createdAt: new Date(now.getTime() - 14 * 60 * 1000),
    },
    {
      deviceId: device1.id,
      eventType: "TAP_INACTIVE_CARD" as const,
      cardUid: "5E:40:04:7C",
      message: "Kartu ditolak: status kartu LOST (Muhammad Farhan).",
      createdAt: new Date(now.getTime() - 9 * 60 * 1000),
    },
    {
      deviceId: device1.id,
      eventType: "TAP_UNKNOWN_CARD" as const,
      cardUid: "99:AA:BB:CC",
      message: "Kartu tidak terdaftar dipindai di Gerbang Utama Sekolah.",
      createdAt: new Date(now.getTime() - 4 * 60 * 1000),
    },
    {
      deviceId: device1.id,
      eventType: "HEARTBEAT" as const,
      cardUid: null,
      message: "Heartbeat perangkat diterima (IP 192.168.1.114, RSSI -54 dBm).",
      createdAt: new Date(now.getTime() - 25 * 1000),
    },
    {
      deviceId: device2.id,
      eventType: "HEARTBEAT" as const,
      cardUid: null,
      message: "Heartbeat perangkat diterima (IP 192.168.1.118, RSSI -61 dBm).",
      createdAt: new Date(now.getTime() - 48 * 1000),
    },
    {
      deviceId: device3.id,
      eventType: "HEARTBEAT" as const,
      cardUid: null,
      message: "Heartbeat perangkat terakhir sebelum offline.",
      createdAt: new Date(now.getTime() - 2 * 86_400_000),
    },
  ];

  for (const log of logSeeds) {
    await prisma.deviceLog.create({ data: log });
  }

  return true;
}
