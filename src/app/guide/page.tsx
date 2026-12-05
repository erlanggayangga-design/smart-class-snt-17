"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, BookOpen, Cpu } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { WiringDiagramSvg } from "@/components/guide/WiringDiagramSvg";
import { ConfigSnippetCard } from "@/components/guide/ConfigSnippetCard";
import { Badge } from "@/components/ui/Badge";

type GuideTab = "usage" | "hardware";

function GuideContent() {
  const searchParams = useSearchParams();
  const initialTab: GuideTab =
    searchParams.get("tab") === "hardware" ? "hardware" : "usage";
  const [tab, setTab] = useState<GuideTab>(initialTab);

  useEffect(() => {
    if (searchParams.get("tab") === "hardware") {
      setTab("hardware");
    } else if (searchParams.get("tab") === "usage") {
      setTab("usage");
    }
  }, [searchParams]);

  return (
    <AppShell
      title="Panduan Sistem & Pemasangan Alat"
      subtitle="Langkah penggunaan aplikasi dashboard dan panduan merangkai ESP32 + RFID RC522 dari awal."
    >
      {/* Tab Switcher Editorial */}
      <div
        role="tablist"
        aria-label="Kategori panduan"
        className="mb-6 inline-flex rounded-[6px] border border-[#E4E4DF] bg-white p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "usage"}
          onClick={() => setTab("usage")}
          className={`inline-flex items-center gap-2 rounded-[4px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
            tab === "usage"
              ? "bg-[#18181B] text-white"
              : "text-[#575651] hover:text-[#161614]"
          }`}
        >
          <BookOpen className="h-3.5 w-3.5" />
          Cara Penggunaan Aplikasi
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "hardware"}
          onClick={() => setTab("hardware")}
          className={`inline-flex items-center gap-2 rounded-[4px] px-3.5 py-1.5 text-[13px] font-medium transition-colors ${
            tab === "hardware"
              ? "bg-[#18181B] text-white"
              : "text-[#575651] hover:text-[#161614]"
          }`}
        >
          <Cpu className="h-3.5 w-3.5" />
          Pemasangan Alat (ESP32 + RC522)
        </button>
      </div>

      {tab === "usage" ? (
        <div className="space-y-5">
          {/* Alur Mulai dari Nol */}
          <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#161614]">
              1. Alur Persiapan Awal (Mulai dari Nol)
            </h2>
            <p className="mt-1 text-[13px] text-[#575651]">
              Ikuti urutan ini setelah Anda menyelesaikan konfigurasi akun administrator pertama kali.
            </p>

            <ol className="mt-4 space-y-3">
              {[
                {
                  step: "01",
                  title: "Periksa Jadwal Masuk di Settings",
                  body: "Buka menu Settings untuk memastikan Jam Mulai Absensi, Batas Jam Tepat Waktu (misal 07:15), Toleransi Keterlambatan (menit), dan Zona Waktu (Asia/Jakarta, Asia/Makassar, atau Asia/Jayapura) sesuai aturan sekolah.",
                  href: "/settings",
                  linkText: "Buka Settings",
                },
                {
                  step: "02",
                  title: "Buat Kelas Terlebih Dahulu",
                  body: "Masuk ke halaman Data Siswa lalu klik tombol Tambah Kelas (contoh: X-IPA-1, XI-IPS-2). Kelas harus dibuat sebelum menambahkan siswa.",
                  href: "/students",
                  linkText: "Buka Data Siswa",
                },
                {
                  step: "03",
                  title: "Daftarkan Perangkat Reader ESP32",
                  body: "Buka halaman RFID Devices lalu klik Daftarkan Perangkat. Isi Device ID unik (misal ESP32-GERBANG-01), nama, dan lokasi. Sistem akan membuat API Key rahasia secara otomatis untuk dimasukkan ke firmware ESP32.",
                  href: "/devices",
                  linkText: "Buka RFID Devices",
                },
                {
                  step: "04",
                  title: "Baca & Daftarkan UID Kartu RFID Siswa",
                  body: "Tempelkan kartu RFID kosong ke alat ESP32, lalu catat UID hex (misal A4:1F:90:2B) yang muncul di Serial Monitor atau di log Kartu Tidak Terdaftar pada halaman RFID Devices. Masukkan UID tersebut saat menambah data siswa.",
                  href: "/students",
                  linkText: "Tambah Siswa",
                },
              ].map((item) => (
                <li
                  key={item.step}
                  className="flex flex-col justify-between gap-3 rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5]/60 p-3.5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 rounded-[4px] border border-[#D0CFC7] bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#161614]">
                      {item.step}
                    </span>
                    <div>
                      <h3 className="text-[13px] font-semibold text-[#161614]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] leading-relaxed text-[#575651]">
                        {item.body}
                      </p>
                    </div>
                  </div>
                  <Link
                    href={item.href}
                    className="shrink-0 self-start rounded-[5px] border border-[#D0CFC7] bg-white px-3 py-1.5 text-[12px] font-medium text-[#161614] hover:bg-[#F2F2EF] sm:self-center"
                  >
                    {item.linkText}
                  </Link>
                </li>
              ))}
            </ol>
          </section>

          {/* Operasional Harian & Status Kartu */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
              <h2 className="text-[15px] font-semibold text-[#161614]">
                2. Operasional Harian & Laporan CSV
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13px] leading-relaxed text-[#575651]">
                <li>
                  <strong className="text-[#161614]">Pemantauan Real-Time:</strong>{" "}
                  Halaman Overview menampilkan persentase kehadiran, jumlah Hadir, Terlambat, Belum Hadir, grafik 7 hari terakhir, dan aktivitas tap terbaru.
                </li>
                <li>
                  <strong className="text-[#161614]">Cek Siswa Belum Hadir:</strong>{" "}
                  Buka menu Attendance, pilih mode <em>Tanggal Tunggal</em> dan ubah filter status ke{" "}
                  <span className="font-medium text-[#9B2226]">Belum Hadir</span>{" "}
                  untuk melihat daftar siswa yang belum melakukan tap pada hari tersebut.
                </li>
                <li>
                  <strong className="text-[#161614]">Ekspor Laporan:</strong>{" "}
                  Klik tombol <strong>Export CSV</strong> di halaman Attendance untuk mengunduh rekap sesuai filter tanggal, kelas, dan status yang sedang aktif.
                </li>
                <li>
                  <strong className="text-[#161614]">Simulasi Tanpa Alat Fisik:</strong>{" "}
                  Gunakan tombol <strong>Simulasi Tap RFID</strong> di sidebar untuk menguji pencatatan absensi langsung ke endpoint API.
                </li>
              </ul>
            </section>

            <section className="rounded-[6px] border border-[#E4E4DF] bg-white p-5">
              <h2 className="text-[15px] font-semibold text-[#161614]">
                3. Arti Status Kartu & Penanganan Kartu Hilang
              </h2>
              <p className="mt-1 text-[12.5px] text-[#575651]">
                Satu UID aktif hanya dapat dimiliki oleh satu siswa, dan satu siswa hanya tercatat absen satu kali per hari.
              </p>
              <div className="mt-3.5 space-y-2.5">
                <div className="flex items-start gap-2.5">
                  <Badge variant="success">Aktif</Badge>
                  <p className="text-[12.5px] text-[#575651]">
                    Kartu sah digunakan untuk absensi harian di seluruh reader ESP32 aktif.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Badge variant="neutral">Nonaktif</Badge>
                  <p className="text-[12.5px] text-[#575651]">
                    Kartu dinonaktifkan sementara; tap kartu akan ditolak dengan HTTP 403.
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Badge variant="warning">Hilang</Badge>
                  <p className="text-[12.5px] text-[#575651]">
                    Gunakan saat kartu siswa hilang agar kartu lama tidak bisa disalahgunakan. Saat siswa mendapat kartu baru, cukup Edit data siswa tersebut dan ganti UID-nya ke UID baru serta kembalikan status ke Aktif (riwayat absensi lama tetap aman).
                  </p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Badge variant="danger">Diblokir</Badge>
                  <p className="text-[12.5px] text-[#575651]">
                    Pemblokiran permanen untuk kartu bermasalah; tercatat di log perangkat bila dipindai.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Peringatan Keras 3.3V */}
          <div
            role="alert"
            className="flex items-start gap-3 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] p-4 text-[#9B2226]"
          >
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-[#C9353A]" />
            <div>
              <h2 className="text-[13px] font-semibold">
                PERINGATAN TEGANGAN: Gunakan Pin 3.3V (DILARANG 5V / VIN)
              </h2>
              <p className="mt-0.5 text-[12.5px] leading-relaxed">
                Modul RFID RC522 bekerja murni pada logika dan catu daya{" "}
                <strong>3.3V</strong>. Menghubungkan pin VCC RC522 ke pin 5V atau VIN pada ESP32 dapat merusak chip MFRC522 secara permanen.
              </p>
            </div>
          </div>

          {/* Daftar Komponen & Diagram Wiring */}
          <section className="space-y-4 rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#161614]">
                1. Komponen & Skema Rangkaian Kabel (ESP32 ↔ RC522)
              </h2>
              <p className="mt-1 text-[12.5px] text-[#575651]">
                Siapkan ESP32 DevKit v1, modul RFID RC522 (13.56 MHz), kartu/tag RFID Mifare 13.56 MHz, kabel jumper female-to-female, serta LED/buzzer aktif 3.3V (opsional).
              </p>
            </div>

            <WiringDiagramSvg />

            <div className="overflow-x-auto rounded-[6px] border border-[#E4E4DF]">
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-b border-[#E4E4DF] bg-[#F2F2EF] text-[11px] font-medium uppercase tracking-wider text-[#575651]">
                  <tr>
                    <th className="px-4 py-2">Pin Modul RC522</th>
                    <th className="px-4 py-2">Pin ESP32 (VSPI)</th>
                    <th className="px-4 py-2">Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DF] font-mono">
                  <tr>
                    <td className="px-4 py-2 font-semibold text-[#9B2226]">3.3V</td>
                    <td className="px-4 py-2 font-semibold text-[#9B2226]">3V3</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">Catu daya 3.3V (wajib)</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">GND</td>
                    <td className="px-4 py-2">GND</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">Ground</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">RST</td>
                    <td className="px-4 py-2">GPIO 22</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">Reset modul RC522</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">SDA (SS)</td>
                    <td className="px-4 py-2">GPIO 5</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">SPI Chip Select</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">SCK</td>
                    <td className="px-4 py-2">GPIO 18</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">SPI Clock</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">MISO</td>
                    <td className="px-4 py-2">GPIO 19</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">Master In Slave Out</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2">MOSI</td>
                    <td className="px-4 py-2">GPIO 23</td>
                    <td className="px-4 py-2 font-sans text-[#575651]">Master Out Slave In</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <p className="text-[12px] text-[#575651]">
              Indikator opsional: <span className="font-mono text-[#161614]">GPIO 2</span> (LED hijau / built-in),{" "}
              <span className="font-mono text-[#161614]">GPIO 4</span> (LED merah),{" "}
              <span className="font-mono text-[#161614]">GPIO 15</span> (Buzzer aktif 3.3V). Pin <span className="font-mono">IRQ</span> pada RC522 dibiarkan kosong.
            </p>
          </section>

          {/* Langkah Flash Firmware */}
          <section className="space-y-4 rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <div>
              <h2 className="text-[15px] font-semibold text-[#161614]">
                2. Instalasi Library & Upload Firmware
              </h2>
              <p className="mt-1 text-[12.5px] text-[#575651]">
                File firmware tersedia di folder{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  firmware/esp32-rfid-attendance/
                </code>
                .
              </p>
            </div>

            <ol className="list-decimal space-y-2 pl-5 text-[13px] leading-relaxed text-[#575651]">
              <li>
                Buka <strong>Arduino IDE</strong> (atau PlatformIO) dan pastikan paket board{" "}
                <strong>esp32 by Espressif Systems</strong> sudah terinstal di Boards Manager.
              </li>
              <li>
                Buka <strong>Library Manager</strong>, lalu instal dua library:{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  MFRC522
                </code>{" "}
                (GithubCommunity) dan{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  ArduinoJson
                </code>{" "}
                (Benoit Blanchon).
              </li>
              <li>
                Buat file{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  config.h
                </code>{" "}
                di dalam folder{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  firmware/esp32-rfid-attendance/
                </code>{" "}
                menggunakan template di bawah (pastikan ESP32 dan server berada di jaringan WiFi/LAN yang sama).
              </li>
              <li>
                Pilih board <strong>ESP32 Dev Module</strong>, hubungkan kabel USB data, klik <strong>Upload</strong>, lalu buka <strong>Serial Monitor</strong> pada baud rate{" "}
                <code className="rounded bg-[#F2F2EF] px-1.5 py-0.5 font-mono text-[11.5px] text-[#161614]">
                  115200
                </code>
                .
              </li>
            </ol>

            <ConfigSnippetCard />
          </section>

          {/* Uji & Troubleshooting */}
          <section className="space-y-3 rounded-[6px] border border-[#E4E4DF] bg-white p-5">
            <h2 className="text-[15px] font-semibold text-[#161614]">
              3. Verifikasi Serial Monitor & Pemecahan Masalah
            </h2>
            <p className="text-[12.5px] text-[#575651]">
              Saat booting normal, Serial Monitor harus menampilkan status chip RC522, koneksi WiFi, serta respon <span className="font-mono">[HEARTBEAT] HTTP 200</span>.
            </p>

            <div className="overflow-x-auto rounded-[6px] border border-[#E4E4DF]">
              <table className="w-full text-left text-[12.5px]">
                <thead className="border-b border-[#E4E4DF] bg-[#F2F2EF] text-[11px] font-medium uppercase tracking-wider text-[#575651]">
                  <tr>
                    <th className="px-4 py-2">Gejala / Kode HTTP</th>
                    <th className="px-4 py-2">Penyebab Umum</th>
                    <th className="px-4 py-2">Solusi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DF] text-[#575651]">
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#9B2226]">
                      VersionReg 0x00 / 0xFF
                    </td>
                    <td className="px-4 py-2.5">Kabel SPI longgar atau solderan pin RC522 kurang baik.</td>
                    <td className="px-4 py-2.5">Periksa kembali kabel SDA, SCK, MISO, MOSI, RST, serta pastikan VCC terhubung ke 3V3.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#161614]">HTTP -1 / Timeout</td>
                    <td className="px-4 py-2.5">ESP32 tidak dapat menjangkau <span className="font-mono">API_BASE_URL</span>.</td>
                    <td className="px-4 py-2.5">Jangan gunakan <span className="font-mono">localhost</span> di ESP32; pakai IP LAN komputer server (misal <span className="font-mono">192.168.1.50:3000</span>) dan pastikan WiFi 2.4 GHz aktif.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#9B2226]">HTTP 401</td>
                    <td className="px-4 py-2.5"><span className="font-mono">DEVICE_ID</span> atau <span className="font-mono">DEVICE_API_KEY</span> tidak cocok.</td>
                    <td className="px-4 py-2.5">Samakan nilai di <span className="font-mono">config.h</span> dengan yang tertera di halaman RFID Devices.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#8A5300]">HTTP 403 / 404</td>
                    <td className="px-4 py-2.5">Kartu belum didaftarkan (404) atau berstatus Nonaktif/Hilang (403).</td>
                    <td className="px-4 py-2.5">Salin UID dari Serial Monitor / log perangkat lalu daftarkan pada halaman Data Siswa.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#8A5300]">HTTP 409</td>
                    <td className="px-4 py-2.5">Siswa sudah tercatat absen pada tanggal hari ini.</td>
                    <td className="px-4 py-2.5">Normal — sistem mencegah absensi ganda di hari yang sama.</td>
                  </tr>
                  <tr>
                    <td className="px-4 py-2.5 font-mono text-[#15623B]">HTTP 201</td>
                    <td className="px-4 py-2.5">Absensi berhasil dicatat sebagai Hadir atau Terlambat.</td>
                    <td className="px-4 py-2.5">Data langsung muncul di Overview dan Attendance.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </AppShell>
  );
}

export default function GuidePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F7F7F5] text-[13px] text-[#575651]">
          Memuat panduan sistem...
        </div>
      }
    >
      <GuideContent />
    </Suspense>
  );
}
