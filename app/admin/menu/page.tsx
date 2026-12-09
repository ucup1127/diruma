"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import {
  Plus,
  Pencil,
  Trash2,
  FileDown,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  XCircle,
  X,
  ImagePlus,
  Upload,
} from "lucide-react";
import { MENU_CATEGORIES, formatIDR } from "@/lib/utils";
import { exportToPdf } from "@/lib/exportPdf";
import { exportToExcel } from "@/lib/exportExcel";

interface MenuRecord {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  stock: number;
}

const DEFAULT_FORM = {
  name: "",
  category: MENU_CATEGORIES[0] as string,
  price: "25000",
  stock: "50",
  description: "",
  imageUrl: "",
  isAvailable: true,
};

const MAX_RAW_FILE_BYTES = 10 * 1024 * 1024; // 10 MB max raw upload

function optimizeProductImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    const isJpg =
      file.type === "image/jpeg" || ext === "jpg" || ext === "jpeg";
    const isPng = file.type === "image/png" || ext === "png";

    if (!isJpg && !isPng) {
      reject(new Error("Format file wajib JPG, JPEG, atau PNG."));
      return;
    }
    if (file.size > MAX_RAW_FILE_BYTES) {
      reject(new Error("Ukuran file gambar maksimal 10 MB."));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();
    img.onload = () => {
      try {
        const maxDim = 900;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.max(1, Math.round(width * scale));
          height = Math.max(1, Math.round(height * scale));
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal memproses gambar di browser."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const mimeOut = isPng ? "image/png" : "image/jpeg";
        const dataUrl = isPng
          ? canvas.toDataURL(mimeOut)
          : canvas.toDataURL(mimeOut, 0.85);
        resolve(dataUrl);
      } catch {
        reject(new Error("Gagal mengonversi gambar."));
      } finally {
        URL.revokeObjectURL(objectUrl);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error("File gambar rusak atau tidak dapat dibaca."));
    };
    img.src = objectUrl;
  });
}

export default function AdminMenuPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [menus, setMenus] = useState<MenuRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("Semua");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [processingImg, setProcessingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchMenus = useCallback(async () => {
    try {
      const res = await fetch("/api/menu", { cache: "no-store" });
      const json = await res.json();
      if (Array.isArray(json.data)) setMenus(json.data);
    } catch (err) {
      console.error("Load menus error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/menu", { cache: "no-store" });
        const json = await res.json();
        if (active && Array.isArray(json.data)) setMenus(json.data);
      } catch (err) {
        console.error("Load menus error:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredMenus = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menus.filter((m) => {
      const matchCat = categoryFilter === "Semua" || m.category === categoryFilter;
      const matchSearch =
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.description.toLowerCase().includes(q);
      return matchCat && matchSearch;
    });
  }, [menus, categoryFilter, search]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setSelectedFileName(null);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (item: MenuRecord) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      price: String(item.price),
      stock: String(item.stock),
      description: item.description,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
    });
    setSelectedFileName(null);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setErrorMsg(null);
    setProcessingImg(true);
    try {
      const dataUrl = await optimizeProductImage(file);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      setSelectedFileName(file.name);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat file gambar."
      );
    } finally {
      setProcessingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const payload = {
      name: form.name.trim(),
      category: form.category,
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description.trim(),
      imageUrl: form.imageUrl.trim(),
      isAvailable: form.isAvailable,
    };

    try {
      const res = await fetch(
        editingId ? `/api/menu/${editingId}` : "/api/menu",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan menu.");
        return;
      }
      setModalOpen(false);
      await fetchMenus();
    } catch {
      setErrorMsg("Kesalahan jaringan saat menyimpan menu.");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item: MenuRecord) => {
    try {
      await fetch(`/api/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: !item.isAvailable }),
      });
      await fetchMenus();
    } catch (err) {
      console.error("Toggle availability failed:", err);
    }
  };

  const handleDelete = async (item: MenuRecord) => {
    if (!window.confirm(`Hapus menu "${item.name}"?`)) return;
    try {
      await fetch(`/api/menu/${item.id}`, { method: "DELETE" });
      await fetchMenus();
    } catch (err) {
      console.error("Delete menu failed:", err);
    }
  };

  const handleExportPdf = () => {
    exportToPdf({
      title: "Katalog Menu & Harga — Diruma Coffee and Living",
      subtitle: `Total ${filteredMenus.length} item menu (${categoryFilter})`,
      filename: "diruma-katalog-menu.pdf",
      headers: ["No", "Nama Menu", "Kategori", "Harga (IDR)", "Stok", "Status"],
      rows: filteredMenus.map((m, i) => [
        i + 1,
        m.name,
        m.category,
        formatIDR(m.price),
        m.stock,
        m.isAvailable ? "Tersedia" : "Habis",
      ]),
      summaryLines: [
        `Total Menu Aktif: ${filteredMenus.filter((m) => m.isAvailable).length} dari ${filteredMenus.length} item`,
      ],
    });
  };

  const handleExportExcel = () => {
    exportToExcel({
      title: "Katalog Menu & Daftar Harga",
      sheetName: "Katalog Menu",
      filename: "diruma-katalog-menu.xlsx",
      headers: [
        "No",
        "Nama Menu",
        "Kategori",
        "Harga (IDR)",
        "Stok",
        "Status",
        "Deskripsi",
      ],
      rows: filteredMenus.map((m, i) => [
        i + 1,
        m.name,
        m.category,
        m.price,
        m.stock,
        m.isAvailable ? "Tersedia" : "Habis",
        m.description,
      ]),
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & Actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142D20] sm:text-3xl">
            Produk &amp; Menu
          </h1>
          <p className="mt-0.5 text-xs text-[#68776E] sm:text-sm">
            Tambah, ubah harga, atur ketersediaan, dan ekspor katalog menu.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43]/50"
          >
            <FileDown className="h-4 w-4 text-[#1E6B43]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43]/50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#1E6B43]" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1E6B43] px-5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#165334]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Menu</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1">
          {["Semua", ...MENU_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`min-h-[42px] shrink-0 snap-start rounded-full px-4 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? "bg-[#1E6B43] text-white shadow-xs"
                  : "border border-[#DCE5DF] bg-white text-[#5C6D63] hover:text-[#142D20]"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#68776E]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari menu..."
            className="min-h-[46px] w-full rounded-full border border-[#DCE5DF] bg-white pr-4 pl-11 text-base text-[#142D20] outline-none focus:border-[#1E6B43] sm:text-sm"
          />
        </div>
      </div>

      {/* Responsive List / Table */}
      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA]" />
      ) : (
        <>
          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredMenus.map((item) => (
              <div
                key={item.id}
                className="flex gap-3 rounded-3xl border border-[#E6ECE7] bg-white p-3.5 shadow-xs"
              >
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-[#F4F7F4]">
                  <Image
                    src={item.imageUrl}
                    alt={item.name}
                    width={240}
                    height={240}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="truncate text-sm font-bold text-[#142D20]">
                      {item.name}
                    </h3>
                    <span className="shrink-0 text-xs font-bold text-[#1E6B43]">
                      {formatIDR(item.price)}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-[#68776E]">
                    {item.category} • Stok: {item.stock}
                  </p>
                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(item)}
                      className={`inline-flex min-h-[38px] items-center gap-1 rounded-full px-3 text-[11px] font-semibold ${
                        item.isAvailable
                          ? "bg-[#EAF4EE] text-[#1E6B43]"
                          : "bg-[#EFF3F0] text-[#5C6D63]"
                      }`}
                    >
                      {item.isAvailable ? "Tersedia" : "Habis"}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label="Edit menu"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5DF] text-[#142D20]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label="Hapus menu"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-200 text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-3xl border border-[#E6ECE7] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6ECE7] bg-[#F8FAF8] text-xs font-bold text-[#5C6D63] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Menu</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Harga</th>
                    <th className="px-4 py-3.5">Stok</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filteredMenus.map((item) => (
                    <tr key={item.id} className="hover:bg-[#F8FAF8]/80">
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F4F7F4]">
                            <Image
                              src={item.imageUrl}
                              alt={item.name}
                              width={160}
                              height={160}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <p className="font-bold text-[#142D20]">
                              {item.name}
                            </p>
                            <p className="max-w-xs truncate text-xs text-[#68776E]">
                              {item.description}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs font-semibold text-[#5C6D63]">
                        {item.category}
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#1E6B43]">
                        {formatIDR(item.price)}
                      </td>
                      <td className="px-4 py-3.5 font-semibold text-[#142D20]">
                        {item.stock}
                      </td>
                      <td className="px-4 py-3.5">
                        <button
                          type="button"
                          onClick={() => handleToggleAvailability(item)}
                          className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                            item.isAvailable
                              ? "bg-[#EAF4EE] text-[#1E6B43]"
                              : "bg-[#EFF3F0] text-[#5C6D63]"
                          }`}
                        >
                          {item.isAvailable ? (
                            <CheckCircle2 className="h-3.5 w-3.5" />
                          ) : (
                            <XCircle className="h-3.5 w-3.5" />
                          )}
                          <span>{item.isAvailable ? "Tersedia" : "Habis"}</span>
                        </button>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEditModal(item)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE5DF] text-[#142D20] hover:border-[#1E6B43]"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(item)}
                            className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-red-200 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Create / Edit (iOS & Android Bottom-Sheet Safe) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="no-scrollbar max-h-[90dvh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-6">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3">
              <h2 className="text-lg font-bold text-[#142D20]">
                {editingId ? "Edit Menu" : "Tambah Menu Baru"}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C6D63] hover:bg-[#F3F6F4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                  Nama Menu *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Kategori *
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) =>
                      setForm({ ...form, category: e.target.value })
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] sm:text-sm"
                  >
                    {MENU_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Harga (IDR) *
                  </label>
                  <input
                    type="number"
                    min={1000}
                    required
                    value={form.price}
                    onChange={(e) =>
                      setForm({ ...form, price: e.target.value })
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Stok Porsi
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.stock}
                    onChange={(e) =>
                      setForm({ ...form, stock: e.target.value })
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                  />
                </div>

                <div className="flex items-end">
                  <label className="flex min-h-[48px] w-full cursor-pointer items-center gap-2.5 rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-sm font-semibold text-[#142D20]">
                    <input
                      type="checkbox"
                      checked={form.isAvailable}
                      onChange={(e) =>
                        setForm({ ...form, isAvailable: e.target.checked })
                      }
                      className="h-4 w-4 accent-[#1E6B43]"
                    />
                    <span>Menu Tersedia</span>
                  </label>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#142D20]">
                  Gambar Produk (JPG / PNG)
                </label>

                <input
                  ref={fileInputRef}
                  id="menu-image-upload"
                  type="file"
                  accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                  onChange={(e) => void handleImageFile(e.target.files?.[0])}
                  className="sr-only"
                />

                {form.imageUrl ? (
                  <div
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleImageFile(e.dataTransfer.files?.[0]);
                    }}
                    className="flex items-center gap-3.5 rounded-2xl border border-[#DCE5DF] bg-[#F8FAF8] p-3"
                  >
                    <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#E3EAE5] bg-white">
                      <Image
                        src={form.imageUrl}
                        alt="Preview gambar menu"
                        width={200}
                        height={200}
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-[#142D20]">
                        {selectedFileName
                          ? selectedFileName
                          : "Gambar produk terpasang"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#68776E]">
                        {processingImg
                          ? "Memproses gambar..."
                          : "Format JPG/PNG siap disimpan"}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <label
                          htmlFor="menu-image-upload"
                          className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#1E6B43] px-3.5 text-xs font-semibold text-white transition hover:bg-[#165334]"
                        >
                          <Upload className="h-3.5 w-3.5" />
                          <span>Ganti JPG/PNG</span>
                        </label>
                        {!editingId && (
                          <button
                            type="button"
                            onClick={() => {
                              setForm((prev) => ({ ...prev, imageUrl: "" }));
                              setSelectedFileName(null);
                            }}
                            className="inline-flex min-h-[36px] items-center rounded-full border border-[#DCE5DF] bg-white px-3 text-xs font-semibold text-[#5C6D63]"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="menu-image-upload"
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      void handleImageFile(e.dataTransfer.files?.[0]);
                    }}
                    className="flex min-h-[116px] cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#C9D8CE] bg-[#F8FAF8] px-4 py-5 text-center transition hover:border-[#1E6B43] hover:bg-[#F2F7F4]"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#EAF4EE] text-[#1E6B43]">
                      <ImagePlus className="h-5 w-5" />
                    </span>
                    <p className="mt-2 text-xs font-semibold text-[#142D20]">
                      {processingImg
                        ? "Mengoptimalkan gambar..."
                        : "Pilih atau tarik file JPG / PNG ke sini"}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#68776E]">
                      Mendukung .jpg, .jpeg, .png dari galeri HP maupun komputer
                    </p>
                  </label>
                )}
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className="w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] p-3 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              {errorMsg && (
                <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                  {errorMsg}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="min-h-[46px] rounded-full border border-[#DCE5DF] px-5 text-xs font-semibold text-[#5C6D63]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving || processingImg}
                  className="min-h-[46px] rounded-full bg-[#1E6B43] px-6 text-xs font-semibold text-white hover:bg-[#165334] disabled:opacity-50"
                >
                  {saving
                    ? "Menyimpan..."
                    : processingImg
                      ? "Memproses Gambar..."
                      : "Simpan Menu"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
