# Presensi — Catatan Proyek
- Jalankan dev server melalui PolyDev preview pada `127.0.0.1:3000` (`npm run dev`), uji tipe dengan `npm run typecheck`, dan build dengan `npm run build`.
- Database PostgreSQL memakai dual-mode: default `DATABASE_DRIVER="pglite"` (embedded PostgreSQL terpersistensi di `/workspace/data/pgdata`), atau ubah ke `DATABASE_DRIVER="pg"` + `DATABASE_URL` untuk server PostgreSQL eksternal.
- Secara default sistem memulai dengan database bersih tanpa data dummy; saat belum ada akun user, aplikasi otomatis mengarahkan ke `/setup`. Untuk mengisi data contoh demo secara manual, jalankan `npm run db:seed:demo`.
