"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  FileDown,
  FileSpreadsheet,
  AlertTriangle,
  CheckCircle2,
  PackagePlus,
  X,
} from "lucide-react";
import {
  INVENTORY_CATEGORIES,
  INVENTORY_UNITS,
  formatShortDateTime,
} from "@/lib/utils";
import { exportToPdf } from "@/lib/exportPdf";
import { exportToExcel } from "@/lib/exportExcel";

interface InventoryRecord {
  id: string;
  name: string;
  category: string;
  currentStock: number;
  unit: string;
  minStock: number;
  lastRestock: string;
}

const DEFAULT_FORM = {
  name: "",
  category: INVENTORY_CATEGORIES[0] as string,
  currentStock: "10",
  unit: INVENTORY_UNITS[0] as string,
  minStock: "3",
};

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterLowOnly, setFilterLowOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchInventory = useCallback(async () => {
    try {
      const res = await fetch("/api/inventory", { cache: "no-store" });
      const json = await res.json();
      if (Array.isArray(json.data)) setItems(json.data);
    } catch (err) {
      console.error("Failed to fetch inventory:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/inventory", { cache: "no-store" });
        const json = await res.json();
        if (active && Array.isArray(json.data)) setItems(json.data);
      } catch (err) {
        console.error("Failed to fetch inventory:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const lowStockCount = useMemo(
    () => items.filter((i) => i.currentStock <= i.minStock).length,
    [items]
  );

  const visibleItems = useMemo(
    () =>
      filterLowOnly
        ? items.filter((i) => i.currentStock <= i.minStock)
        : items,
    [items, filterLowOnly]
  );

  const openCreateModal = () => {
    setEditingId(null);
    setForm(DEFAULT_FORM);
    setErrorMsg(null);
    setModalOpen(true);
  };

  const openEditModal = (item: InventoryRecord) => {
    setEditingId(item.id);
    setForm({
      name: item.name,
      category: item.category,
      currentStock: String(item.currentStock),
      unit: item.unit,
      minStock: String(item.minStock),
    });
    setErrorMsg(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        currentStock: Number(form.currentStock),
        unit: form.unit,
        minStock: Number(form.minStock),
        ...(editingId ? {} : { lastRestock: new Date().toISOString() }),
      };

      const res = await fetch(
        editingId ? `/api/inventory/${editingId}` : "/api/inventory",
        {
          method: editingId ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menyimpan data bahan baku.");
        return;
      }
      setModalOpen(false);
      await fetchInventory();
    } catch {
      setErrorMsg("Kesalahan jaringan saat menyimpan.");
    } finally {
      setSaving(false);
    }
  };

  const handleQuickRestock = async (item: InventoryRecord) => {
    const addStr = window.prompt(
      `Tambah stok "${item.name}" (dalam ${item.unit}):`,
      String(Math.max(5, item.minStock * 2))
    );
    if (!addStr) return;
    const addAmount = Number(addStr);
    if (!Number.isFinite(addAmount) || addAmount <= 0) return;

    try {
      await fetch(`/api/inventory/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentStock: Number((item.currentStock + addAmount).toFixed(2)),
          lastRestock: new Date().toISOString(),
        }),
      });
      await fetchInventory();
    } catch (err) {
      console.error("Quick restock failed:", err);
    }
  };

  const handleDelete = async (item: InventoryRecord) => {
    if (!window.confirm(`Hapus item "${item.name}" dari inventory?`)) return;
    try {
      await fetch(`/api/inventory/${item.id}`, { method: "DELETE" });
      await fetchInventory();
    } catch (err) {
      console.error("Delete inventory failed:", err);
    }
  };

  const handleExportPdf = () => {
    exportToPdf({
      title: "Laporan Stok Inventory Bahan Baku",
      subtitle: `Total ${visibleItems.length} bahan baku • ${lowStockCount} item stok menipis`,
      filename: "diruma-inventory-stok.pdf",
      headers: [
        "No",
        "Nama Bahan",
        "Kategori",
        "Stok Saat Ini",
        "Min. Stok",
        "Status",
        "Restock Terakhir",
      ],
      rows: visibleItems.map((i, idx) => [
        idx + 1,
        i.name,
        i.category,
        `${i.currentStock} ${i.unit}`,
        `${i.minStock} ${i.unit}`,
        i.currentStock <= i.minStock ? "MENIPIS" : "Aman",
        formatShortDateTime(i.lastRestock),
      ]),
    });
  };

  const handleExportExcel = () => {
    exportToExcel({
      title: "Laporan Stok Inventory Bahan Baku",
      sheetName: "Inventory Stok",
      filename: "diruma-inventory-stok.xlsx",
      headers: [
        "No",
        "Nama Bahan",
        "Kategori",
        "Stok Saat Ini",
        "Satuan",
        "Min. Stok Alert",
        "Status",
        "Restock Terakhir",
      ],
      rows: visibleItems.map((i, idx) => [
        idx + 1,
        i.name,
        i.category,
        i.currentStock,
        i.unit,
        i.minStock,
        i.currentStock <= i.minStock ? "MENIPIS" : "Aman",
        formatShortDateTime(i.lastRestock),
      ]),
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142D20] sm:text-3xl">
            Inventory Bahan Baku
          </h1>
          <p className="mt-0.5 text-xs text-[#68776E] sm:text-sm">
            Pantau stok biji kopi, susu, sirup, kemasan, dan peringatan batas
            minimum.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportPdf}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] hover:border-[#1E6B43]/50"
          >
            <FileDown className="h-4 w-4 text-[#1E6B43]" />
            <span>PDF</span>
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] hover:border-[#1E6B43]/50"
          >
            <FileSpreadsheet className="h-4 w-4 text-[#1E6B43]" />
            <span>Excel</span>
          </button>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1E6B43] px-5 text-xs font-semibold text-white shadow-xs hover:bg-[#165334]"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Bahan</span>
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setFilterLowOnly(false)}
          className={`min-h-[42px] rounded-full px-4 text-xs font-semibold transition ${
            !filterLowOnly
              ? "bg-[#1E6B43] text-white shadow-xs"
              : "border border-[#DCE5DF] bg-white text-[#5C6D63]"
          }`}
        >
          Semua Bahan ({items.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterLowOnly(true)}
          className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition ${
            filterLowOnly
              ? "bg-amber-600 text-white shadow-xs"
              : "border border-amber-300 bg-amber-50 text-amber-800"
          }`}
        >
          <AlertTriangle className="h-3.5 w-3.5" />
          <span>Stok Menipis ({lowStockCount})</span>
        </button>
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA]" />
      ) : (
        <>
          {/* Mobile & Tablet Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {visibleItems.map((item) => {
              const isLow = item.currentStock <= item.minStock;
              return (
                <div
                  key={item.id}
                  className={`flex flex-col justify-between rounded-3xl border p-4 shadow-xs ${
                    isLow
                      ? "border-amber-300 bg-amber-50/60"
                      : "border-[#E6ECE7] bg-white"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-bold text-[#142D20]">
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#68776E]">{item.category}</p>
                      </div>
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-2.5 py-1 text-[10px] font-bold text-white">
                          <AlertTriangle className="h-3 w-3" />
                          Menipis
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EE] px-2.5 py-1 text-[10px] font-bold text-[#1E6B43]">
                          <CheckCircle2 className="h-3 w-3" />
                          Aman
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span>
                        Stok:{" "}
                        <strong className="text-sm text-[#142D20]">
                          {item.currentStock} {item.unit}
                        </strong>
                      </span>
                      <span className="text-[#68776E]">
                        Min: {item.minStock} {item.unit}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#68776E]">
                      Restock: {formatShortDateTime(item.lastRestock)}
                    </p>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleQuickRestock(item)}
                      className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-full bg-[#1E6B43] px-3 text-xs font-semibold text-white"
                    >
                      <PackagePlus className="h-3.5 w-3.5" />
                      <span>+ Restock</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      aria-label="Edit bahan"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5DF] bg-white text-[#142D20]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item)}
                      aria-label="Hapus bahan"
                      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-200 bg-white text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-3xl border border-[#E6ECE7] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6ECE7] bg-[#F8FAF8] text-xs font-bold text-[#5C6D63] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Nama Bahan</th>
                    <th className="px-4 py-3.5">Kategori</th>
                    <th className="px-4 py-3.5">Stok Tersedia</th>
                    <th className="px-4 py-3.5">Batas Min.</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Restock Terakhir</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {visibleItems.map((item) => {
                    const isLow = item.currentStock <= item.minStock;
                    return (
                      <tr
                        key={item.id}
                        className={
                          isLow ? "bg-amber-50/45" : "hover:bg-[#F8FAF8]/80"
                        }
                      >
                        <td className="px-5 py-3.5 font-bold text-[#142D20]">
                          {item.name}
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold text-[#5C6D63]">
                          {item.category}
                        </td>
                        <td className="px-4 py-3.5 font-bold text-[#142D20]">
                          {item.currentStock} {item.unit}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#68776E]">
                          {item.minStock} {item.unit}
                        </td>
                        <td className="px-4 py-3.5">
                          {isLow ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-3 py-1 text-xs font-bold text-white">
                              <AlertTriangle className="h-3.5 w-3.5" />
                              Stok Menipis
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF4EE] px-3 py-1 text-xs font-semibold text-[#1E6B43]">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Aman
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[#5C6D63]">
                          {formatShortDateTime(item.lastRestock)}
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleQuickRestock(item)}
                              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1E6B43] px-3.5 text-xs font-semibold text-white hover:bg-[#165334]"
                            >
                              <PackagePlus className="h-3.5 w-3.5" />
                              <span>Restock</span>
                            </button>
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
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Modal Create / Edit (iOS & Android Bottom-Sheet Safe) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="no-scrollbar max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-6">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3">
              <h2 className="text-lg font-bold text-[#142D20]">
                {editingId ? "Edit Bahan Baku" : "Tambah Bahan Baku"}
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
                  Nama Bahan *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Contoh: Biji Kopi Arabica"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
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
                    {INVENTORY_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Satuan *
                  </label>
                  <select
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] sm:text-sm"
                  >
                    {INVENTORY_UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Stok Saat Ini *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    required
                    value={form.currentStock}
                    onChange={(e) =>
                      setForm({ ...form, currentStock: e.target.value })
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Min. Stok Alert *
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min={0}
                    required
                    value={form.minStock}
                    onChange={(e) =>
                      setForm({ ...form, minStock: e.target.value })
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                  />
                </div>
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
                  disabled={saving}
                  className="min-h-[46px] rounded-full bg-[#1E6B43] px-6 text-xs font-semibold text-white hover:bg-[#165334] disabled:opacity-50"
                >
                  {saving ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
