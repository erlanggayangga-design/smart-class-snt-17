"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Plus, Search, Pencil, Trash2, ChevronLeft, ChevronRight, FolderPlus } from "lucide-react";
import { AppShell } from "@/components/layout/AppShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Select } from "@/components/ui/Select";
import { Badge } from "@/components/ui/Badge";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, ErrorBanner } from "@/components/ui/EmptyState";
import { TableSkeleton } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";

interface SchoolClassItem {
  id: string;
  name: string;
  grade: string;
  homeroomTeacher?: string | null;
  studentCount?: number;
}

interface StudentRow {
  id: string;
  nis: string;
  fullName: string;
  classId: string;
  isActive: boolean;
  schoolClass: { id: string; name: string; grade: string };
  card: { id: string; uid: string; status: "ACTIVE" | "INACTIVE" | "LOST" | "BLOCKED"; notes?: string | null } | null;
}

const CARD_STATUS_LABEL: Record<string, { label: string; variant: "success" | "warning" | "danger" | "neutral" }> = {
  ACTIVE: { label: "Aktif", variant: "success" },
  INACTIVE: { label: "Nonaktif", variant: "neutral" },
  LOST: { label: "Hilang", variant: "warning" },
  BLOCKED: { label: "Diblokir", variant: "danger" },
};

export default function StudentsPage() {
  const { showToast } = useToast();

  const [students, setStudents] = useState<StudentRow[]>([]);
  const [classes, setClasses] = useState<SchoolClassItem[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [classId, setClassId] = useState("ALL");
  const [cardStatus, setCardStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal tambah/edit siswa
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<StudentRow | null>(null);
  const [formFullName, setFormFullName] = useState("");
  const [formNis, setFormNis] = useState("");
  const [formClassId, setFormClassId] = useState("");
  const [formUid, setFormUid] = useState("");
  const [formCardStatus, setFormCardStatus] = useState("ACTIVE");
  const [formNotes, setFormNotes] = useState("");
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [formBannerError, setFormBannerError] = useState<string | null>(null);
  const [savingStudent, setSavingStudent] = useState(false);

  // Modal hapus siswa
  const [deletingStudent, setDeletingStudent] = useState<StudentRow | null>(null);
  const [deletingLoading, setDeletingLoading] = useState(false);

  // Modal tambah kelas
  const [classModalOpen, setClassModalOpen] = useState(false);
  const [newClassName, setNewClassName] = useState("");
  const [newClassGrade, setNewClassGrade] = useState("10");
  const [newClassTeacher, setNewClassTeacher] = useState("");
  const [savingClass, setSavingClass] = useState(false);
  const [classError, setClassError] = useState<string | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const loadClasses = useCallback(async () => {
    try {
      const res = await fetch("/api/classes", { cache: "no-store" });
      const json = await res.json();
      if (json.ok && Array.isArray(json.data)) {
        setClasses(json.data);
      }
    } catch {
      // Abaikan error kelas jika request utama menangani
    }
  }, []);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: String(page),
        pageSize: "10",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (classId !== "ALL") params.set("classId", classId);
      if (cardStatus !== "ALL") params.set("cardStatus", cardStatus);

      const res = await fetch(`/api/students?${params.toString()}`, {
        cache: "no-store",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setError(json?.error?.message || "Gagal memuat data siswa.");
        return;
      }
      setStudents(json.data);
      setTotalPages(json.meta?.totalPages ?? 1);
      setTotalCount(json.meta?.total ?? 0);
    } catch {
      setError("Terjadi gangguan jaringan saat memuat daftar siswa.");
    } finally {
      setLoading(false);
    }
  }, [page, debouncedSearch, classId, cardStatus]);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  useEffect(() => {
    loadStudents();
  }, [loadStudents]);

  function openCreateModal() {
    setEditingStudent(null);
    setFormFullName("");
    setFormNis("");
    setFormClassId(classes[0]?.id || "");
    setFormUid("");
    setFormCardStatus("ACTIVE");
    setFormNotes("");
    setFormErrors({});
    setFormBannerError(null);
    setFormOpen(true);
  }

  function openEditModal(student: StudentRow) {
    setEditingStudent(student);
    setFormFullName(student.fullName);
    setFormNis(student.nis);
    setFormClassId(student.classId);
    setFormUid(student.card?.uid || "");
    setFormCardStatus(student.card?.status || "ACTIVE");
    setFormNotes(student.card?.notes || "");
    setFormErrors({});
    setFormBannerError(null);
    setFormOpen(true);
  }

  async function handleSaveStudent(e: React.FormEvent) {
    e.preventDefault();
    setFormErrors({});
    setFormBannerError(null);
    setSavingStudent(true);

    const payload = {
      fullName: formFullName.trim(),
      nis: formNis.trim(),
      classId: formClassId,
      uid: formUid.trim(),
      cardStatus: formCardStatus,
      notes: formNotes.trim() || undefined,
    };

    try {
      const url = editingStudent
        ? `/api/students/${editingStudent.id}`
        : "/api/students";
      const method = editingStudent ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        if (json?.error?.fields) {
          setFormErrors(json.error.fields);
        }
        setFormBannerError(
          json?.error?.message || "Gagal menyimpan data siswa."
        );
        return;
      }

      setFormOpen(false);
      showToast(
        "success",
        editingStudent
          ? `Data siswa ${payload.fullName} berhasil diperbarui.`
          : `Siswa ${payload.fullName} berhasil ditambahkan.`
      );
      await loadStudents();
    } catch {
      setFormBannerError("Gagal terhubung ke server.");
    } finally {
      setSavingStudent(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingStudent) return;
    setDeletingLoading(true);
    try {
      const res = await fetch(`/api/students/${deletingStudent.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        showToast("error", json?.error?.message || "Gagal menghapus siswa.");
        return;
      }
      showToast("success", `Siswa ${deletingStudent.fullName} dihapus.`);
      setDeletingStudent(null);
      await loadStudents();
    } catch {
      showToast("error", "Gangguan jaringan saat menghapus siswa.");
    } finally {
      setDeletingLoading(false);
    }
  }

  async function handleCreateClass(e: React.FormEvent) {
    e.preventDefault();
    setClassError(null);
    setSavingClass(true);
    try {
      const res = await fetch("/api/classes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newClassName.trim(),
          grade: newClassGrade.trim(),
          homeroomTeacher: newClassTeacher.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setClassError(json?.error?.message || "Gagal membuat kelas baru.");
        return;
      }
      showToast("success", `Kelas ${json.data.name} ditambahkan.`);
      setClassModalOpen(false);
      setNewClassName("");
      setNewClassTeacher("");
      await loadClasses();
    } catch {
      setClassError("Gangguan jaringan.");
    } finally {
      setSavingClass(false);
    }
  }

  return (
    <AppShell
      title="Data Siswa"
      subtitle="Kelola identitas siswa, kelas, dan registrasi UID kartu RFID."
      actions={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              setClassError(null);
              setClassModalOpen(true);
            }}
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Tambah Kelas
          </Button>
          <Button onClick={openCreateModal}>
            <Plus className="h-3.5 w-3.5" />
            Tambah Siswa
          </Button>
        </>
      }
    >
      {/* Toolbar Filter */}
      <div className="mb-4 grid grid-cols-1 gap-2.5 rounded-[6px] border border-[#E4E4DF] bg-white p-3 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#87857E]" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Cari nama siswa, NIS, atau UID RFID..."
            className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-[#F7F7F5] pl-8 pr-3 text-[13px] text-[#161614] placeholder:text-[#87857E] focus:border-[#161614] focus:bg-white focus:outline-none"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter kelas"
            value={classId}
            onChange={(e) => {
              setClassId(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter status kartu"
            value={cardStatus}
            onChange={(e) => {
              setCardStatus(e.target.value);
              setPage(1);
            }}
            className="h-9 w-full rounded-[6px] border border-[#E4E4DF] bg-white px-2.5 text-[13px] text-[#161614] focus:border-[#161614] focus:outline-none"
          >
            <option value="ALL">Semua Status Kartu</option>
            <option value="ACTIVE">Aktif</option>
            <option value="INACTIVE">Nonaktif</option>
            <option value="LOST">Hilang</option>
            <option value="BLOCKED">Diblokir</option>
          </select>
        </div>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} onRetry={loadStudents} />
        </div>
      )}

      {loading ? (
        <TableSkeleton rows={6} cols={6} />
      ) : students.length === 0 ? (
        <EmptyState
          title="Tidak ada data siswa yang cocok"
          description="Ubah kata kunci pencarian/filter atau tambahkan data siswa baru beserta UID kartu RFID-nya."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-3.5 w-3.5" />
              Tambah Siswa Baru
            </Button>
          }
        />
      ) : (
        <>
          {/* Tabel Desktop / Tablet */}
          <div className="hidden overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#E4E4DF] bg-[#F2F2EF] text-[11px] font-medium uppercase tracking-wider text-[#575651]">
                  <tr>
                    <th className="px-4 py-2.5">Nama Siswa</th>
                    <th className="px-4 py-2.5">NIS</th>
                    <th className="px-4 py-2.5">Kelas</th>
                    <th className="px-4 py-2.5">UID RFID</th>
                    <th className="px-4 py-2.5">Status Kartu</th>
                    <th className="px-4 py-2.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E4E4DF]">
                  {students.map((stu) => {
                    const statusCfg =
                      CARD_STATUS_LABEL[stu.card?.status || "INACTIVE"] ||
                      CARD_STATUS_LABEL.INACTIVE;

                    return (
                      <tr key={stu.id} className="hover:bg-[#F7F7F5]">
                        <td className="px-4 py-3 font-medium text-[#161614]">
                          {stu.fullName}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] tabular-nums text-[#575651]">
                          {stu.nis}
                        </td>
                        <td className="px-4 py-3 text-[#161614]">
                          {stu.schoolClass.name}
                        </td>
                        <td className="px-4 py-3 font-mono text-[12px] text-[#161614]">
                          {stu.card?.uid || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <Badge variant={statusCfg.variant}>
                            {statusCfg.label}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(stu)}
                              aria-label={`Edit ${stu.fullName}`}
                              className="rounded-[4px] p-1.5 text-[#575651] hover:bg-[#F2F2EF] hover:text-[#161614]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingStudent(stu)}
                              aria-label={`Hapus ${stu.fullName}`}
                              className="rounded-[4px] p-1.5 text-[#575651] hover:bg-[#FDF0F0] hover:text-[#9B2226]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Daftar Kartu Mobile */}
          <div className="divide-y divide-[#E4E4DF] overflow-hidden rounded-[6px] border border-[#E4E4DF] bg-white md:hidden">
            {students.map((stu) => {
              const statusCfg =
                CARD_STATUS_LABEL[stu.card?.status || "INACTIVE"] ||
                CARD_STATUS_LABEL.INACTIVE;
              return (
                <div key={stu.id} className="space-y-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-medium text-[#161614]">
                        {stu.fullName}
                      </p>
                      <p className="text-[12px] text-[#575651]">
                        {stu.schoolClass.name} · NIS{" "}
                        <span className="font-mono">{stu.nis}</span>
                      </p>
                    </div>
                    <Badge variant={statusCfg.variant}>{statusCfg.label}</Badge>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="rounded bg-[#F7F7F5] px-2 py-0.5 font-mono text-[11px] text-[#161614]">
                      UID {stu.card?.uid || "-"}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openEditModal(stu)}
                      >
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => setDeletingStudent(stu)}
                      >
                        Hapus
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#575651]">
            <span className="tabular-nums">
              Menampilkan {students.length} dari {totalCount} siswa (Halaman{" "}
              {page} dari {totalPages})
            </span>
            <div className="flex items-center gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Sebelumnya
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Berikutnya
                <ChevronRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}

      {/* Modal Tambah / Edit Siswa */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? "Edit Data Siswa" : "Tambah Siswa Baru"}
        description="Pastikan NIS dan UID kartu RFID tidak bentrok dengan siswa lain."
      >
        {classes.length === 0 && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-[6px] border border-[#F0D9A8] bg-[#FDF5E6] px-3 py-2.5 text-[12px] text-[#8A5300]">
            <span>Belum ada kelas terdaftar. Buat kelas terlebih dahulu sebelum menambahkan siswa.</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                setFormOpen(false);
                setClassError(null);
                setClassModalOpen(true);
              }}
            >
              Buat Kelas
            </Button>
          </div>
        )}
        {formBannerError && (
          <div className="mb-4 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-3 py-2 text-[12px] text-[#9B2226]">
            {formBannerError}
          </div>
        )}
        <form onSubmit={handleSaveStudent} className="space-y-3.5">
          <Input
            label="Nama Lengkap Siswa"
            required
            placeholder="Contoh: Aditya Pratama"
            value={formFullName}
            onChange={(e) => setFormFullName(e.target.value)}
            error={formErrors.fullName}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="NIS"
              required
              placeholder="20261001"
              className="font-mono"
              value={formNis}
              onChange={(e) => setFormNis(e.target.value)}
              error={formErrors.nis}
            />
            <Select
              label="Kelas"
              required
              value={formClassId}
              onChange={(e) => setFormClassId(e.target.value)}
              error={formErrors.classId}
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="UID Kartu RFID"
              required
              placeholder="A4:1F:90:2B"
              className="font-mono uppercase"
              value={formUid}
              onChange={(e) => setFormUid(e.target.value.toUpperCase())}
              error={formErrors.uid}
              hint="Format hex 4–10 byte (dengan atau tanpa titik dua)."
            />
            <Select
              label="Status Kartu"
              value={formCardStatus}
              onChange={(e) => setFormCardStatus(e.target.value)}
              error={formErrors.cardStatus}
            >
              <option value="ACTIVE">Aktif</option>
              <option value="INACTIVE">Nonaktif</option>
              <option value="LOST">Hilang</option>
              <option value="BLOCKED">Diblokir</option>
            </Select>
          </div>
          <Input
            label="Catatan Kartu (Opsional)"
            placeholder="Contoh: Kartu pengganti semester genap"
            value={formNotes}
            onChange={(e) => setFormNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" onClick={() => setFormOpen(false)}>
              Batal
            </Button>
            <Button type="submit" loading={savingStudent}>
              {editingStudent ? "Simpan Perubahan" : "Simpan Siswa"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Konfirmasi Hapus */}
      <Modal
        open={Boolean(deletingStudent)}
        onClose={() => setDeletingStudent(null)}
        title="Hapus Data Siswa"
        description="Data kartu RFID dan riwayat absensi siswa ini juga akan dihapus permanen."
        maxWidthClass="max-w-md"
      >
        <p className="text-[13px] text-[#161614]">
          Anda yakin ingin menghapus{" "}
          <span className="font-semibold">{deletingStudent?.fullName}</span>{" "}
          (NIS <span className="font-mono">{deletingStudent?.nis}</span>)?
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Button variant="secondary" onClick={() => setDeletingStudent(null)}>
            Batal
          </Button>
          <Button
            variant="danger"
            loading={deletingLoading}
            onClick={handleConfirmDelete}
          >
            Ya, Hapus Siswa
          </Button>
        </div>
      </Modal>

      {/* Modal Tambah Kelas */}
      <Modal
        open={classModalOpen}
        onClose={() => setClassModalOpen(false)}
        title="Tambah Kelas Baru"
        maxWidthClass="max-w-md"
      >
        {classError && (
          <div className="mb-3 rounded-[6px] border border-[#F0C6C7] bg-[#FDF0F0] px-3 py-2 text-[12px] text-[#9B2226]">
            {classError}
          </div>
        )}
        <form onSubmit={handleCreateClass} className="space-y-3.5">
          <Input
            label="Nama Kelas"
            required
            placeholder="Contoh: XI-IPS-2"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
          />
          <Input
            label="Tingkat"
            required
            placeholder="Contoh: 11"
            value={newClassGrade}
            onChange={(e) => setNewClassGrade(e.target.value)}
          />
          <Input
            label="Wali Kelas (Opsional)"
            placeholder="Contoh: Dra. Ratna Sari"
            value={newClassTeacher}
            onChange={(e) => setNewClassTeacher(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setClassModalOpen(false)}
            >
              Batal
            </Button>
            <Button type="submit" loading={savingClass}>
              Simpan Kelas
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
