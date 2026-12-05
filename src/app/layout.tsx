import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "Presensi — Sistem Absensi RFID Sekolah",
  description:
    "Platform manajemen absensi siswa berbasis ESP32 dan kartu RFID RC522.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className="min-h-screen bg-[#F7F7F5] text-[#161614] antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
