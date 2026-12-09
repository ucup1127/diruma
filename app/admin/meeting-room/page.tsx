"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Trash2,
  MessageCircle,
  FileDown,
  FileSpreadsheet,
  CalendarClock,
  X,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import {
  BOOKING_STATUSES,
  CLOSING_HOUR,
  OPERATING_HOURS,
  calculateMeetingRoomPrice,
  formatDisplayDate,
  formatHour,
  formatIDR,
  getJakartaDateString,
  normalizeIndonesianPhone,
} from "@/lib/utils";
import { exportToPdf } from "@/lib/exportPdf";
import { exportToExcel } from "@/lib/exportExcel";

interface BookingRecord {
  id: string;
  bookingCode: string;
  customerName: string;
  phoneNumber: string;
  bookingDate: string;
  startHour: number;
  endHour: number;
  durationHours: number;
  totalPrice: number;
  status: string;
  notes: string | null;
  createdAt: string;
}

const STATUS_STYLE: Record<string, string> = {
  PENDING: "bg-amber-50 text-amber-800 border border-amber-200",
  CONFIRMED: "bg-[#EAF4EE] text-[#1E6B43] border border-[#C6E1D0]",
  COMPLETED: "bg-[#F1F5F2] text-[#142D20] border border-[#DCE5DF]",
  CANCELLED: "bg-red-50 text-red-700 border border-red-200",
};

export default function AdminMeetingRoomPage() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("Semua");

  const [modalOpen, setModalOpen] = useState(false);
  const [walkInDate, setWalkInDate] = useState("");
  const [walkInStart, setWalkInStart] = useState(9);
  const [walkInDuration, setWalkInDuration] = useState(3);
  const [walkInName, setWalkInName] = useState("");
  const [walkInPhone, setWalkInPhone] = useState("");
  const [walkInNotes, setWalkInNotes] = useState("");
  const [walkInStatus, setWalkInStatus] = useState<"CONFIRMED" | "PENDING">(
    "CONFIRMED"
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fetchBookings = useCallback(async () => {
    try {
      const res = await fetch("/api/bookings", { cache: "no-store" });
      const json = await res.json();
      if (Array.isArray(json.data)) setBookings(json.data);
    } catch (err) {
      console.error("Failed to fetch bookings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/bookings", { cache: "no-store" });
        const json = await res.json();
        if (active && Array.isArray(json.data)) setBookings(json.data);
      } catch (err) {
        console.error("Failed to fetch bookings:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const filteredBookings = useMemo(() => {
    if (statusFilter === "Semua") return bookings;
    return bookings.filter((b) => b.status === statusFilter);
  }, [bookings, statusFilter]);

  const totalActiveRevenue = useMemo(
    () =>
      filteredBookings
        .filter((b) => b.status !== "CANCELLED")
        .reduce((sum, b) => sum + b.totalPrice, 0),
    [filteredBookings]
  );

  const handleStatusChange = async (id: string, nextStatus: string) => {
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) {
        const json = await res.json();
        window.alert(json.error || "Gagal mengubah status.");
        return;
      }
      await fetchBookings();
    } catch (err) {
      console.error("Update booking status failed:", err);
    }
  };

  const handleDelete = async (booking: BookingRecord) => {
    if (
      !window.confirm(
        `Hapus booking ${booking.bookingCode} (${booking.customerName})?`
      )
    ) {
      return;
    }
    try {
      await fetch(`/api/bookings/${booking.id}`, { method: "DELETE" });
      await fetchBookings();
    } catch (err) {
      console.error("Delete booking failed:", err);
    }
  };

  const handleCreateWalkIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg(null);

    const endHour = walkInStart + walkInDuration;
    if (endHour > CLOSING_HOUR) {
      setErrorMsg("Jam selesai melebihi jam tutup (21:00 WIB).");
      setSaving(false);
      return;
    }

    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: walkInName.trim(),
          phoneNumber: walkInPhone.trim(),
          bookingDate: walkInDate,
          startHour: walkInStart,
          endHour,
          notes: walkInNotes.trim() || "Walk-in / Manual Admin",
          status: walkInStatus,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal menambah booking.");
        return;
      }
      setModalOpen(false);
      setWalkInName("");
      setWalkInPhone("");
      setWalkInNotes("");
      await fetchBookings();
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan.");
    } finally {
      setSaving(false);
    }
  };

  const buildCustomerFollowUpUrl = (b: BookingRecord) => {
    const phone = normalizeIndonesianPhone(b.phoneNumber);
    const msg = [
      `Halo Kak *${b.customerName}*, kami dari *Diruma Coffee and Living* ☕`,
      `Mengonfirmasi jadwal *Meeting Room* Anda:`,
      `• Kode: ${b.bookingCode}`,
      `• Tanggal: ${formatDisplayDate(b.bookingDate)}`,
      `• Jam: ${formatHour(b.startHour)} - ${formatHour(b.endHour)} WIB (${b.durationHours} Jam)`,
      `• Minimal Order (Bayar di Tempat): ${formatIDR(b.totalPrice)}`,
      `• Status: *${b.status}*`,
      ``,
      `Sampai jumpa di Diruma!`,
    ].join("\n");
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  const handleExportPdf = () => {
    exportToPdf({
      title: "Laporan Booking & Minimal Order Meeting Room",
      subtitle: `Filter: ${statusFilter} • ${filteredBookings.length} reservasi`,
      filename: "diruma-meeting-room-report.pdf",
      orientation: "landscape",
      headers: [
        "Kode Booking",
        "Nama Pemesan",
        "No. WhatsApp",
        "Tanggal",
        "Jam",
        "Durasi",
        "Min. Order (IDR)",
        "Status",
      ],
      rows: filteredBookings.map((b) => [
        b.bookingCode,
        b.customerName,
        b.phoneNumber,
        b.bookingDate,
        `${formatHour(b.startHour)} - ${formatHour(b.endHour)}`,
        `${b.durationHours} Jam`,
        formatIDR(b.totalPrice),
        b.status,
      ]),
      summaryLines: [
        `Total Nilai Minimal Order Aktif (Non-Cancelled): ${formatIDR(totalActiveRevenue)}`,
      ],
    });
  };

  const handleExportExcel = () => {
    exportToExcel({
      title: "Laporan Booking & Minimal Order Meeting Room",
      sheetName: "Meeting Room",
      filename: "diruma-meeting-room-report.xlsx",
      headers: [
        "Kode Booking",
        "Nama Pemesan",
        "No. WhatsApp",
        "Tanggal",
        "Jam Mulai",
        "Jam Selesai",
        "Durasi (Jam)",
        "Minimal Order (IDR)",
        "Status",
        "Catatan",
      ],
      rows: filteredBookings.map((b) => [
        b.bookingCode,
        b.customerName,
        b.phoneNumber,
        b.bookingDate,
        formatHour(b.startHour),
        formatHour(b.endHour),
        b.durationHours,
        b.totalPrice,
        b.status,
        b.notes ?? "",
      ]),
      summaryRows: [
        ["TOTAL MINIMAL ORDER AKTIF", "", "", "", "", "", "", totalActiveRevenue],
      ],
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142D20] sm:text-3xl">
            Manajemen Meeting Room
          </h1>
          <p className="mt-0.5 text-xs text-[#68776E] sm:text-sm">
            Konfirmasi jadwal, kelola status (Cancel otomatis membuka slot jam),
            dan tambah walk-in.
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
            onClick={() => {
              setWalkInDate(getJakartaDateString());
              setErrorMsg(null);
              setModalOpen(true);
            }}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-[#1E6B43] px-5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#165334]"
          >
            <Plus className="h-4 w-4" />
            <span>Walk-in Booking</span>
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="no-scrollbar flex snap-x gap-2 overflow-x-auto pb-1">
        {["Semua", ...BOOKING_STATUSES].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[42px] shrink-0 snap-start rounded-full px-4 text-xs font-semibold transition ${
              statusFilter === st
                ? "bg-[#1E6B43] text-white shadow-xs"
                : "border border-[#DCE5DF] bg-white text-[#5C6D63] hover:text-[#142D20]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA]" />
      ) : filteredBookings.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[#D3DFD6] bg-white p-10 text-center">
          <CalendarClock className="mx-auto h-10 w-10 text-[#1E6B43]" />
          <p className="mt-3 text-sm font-bold text-[#142D20]">
            Belum ada data booking untuk filter ini
          </p>
        </div>
      ) : (
        <>
          {/* Mobile & Tablet Portrait Cards */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {filteredBookings.map((b) => (
              <div
                key={b.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-mono text-[11px] font-bold text-[#1E6B43]">
                        {b.bookingCode}
                      </p>
                      <h3 className="truncate text-sm font-bold text-[#142D20]">
                        {b.customerName}
                      </h3>
                      <p className="text-xs text-[#68776E]">{b.phoneNumber}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        STATUS_STYLE[b.status] ?? "bg-gray-100 text-gray-700"
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>

                  <div className="mt-3 rounded-2xl bg-[#F6F8F6] p-3 text-xs">
                    <p className="font-semibold text-[#142D20]">
                      {formatDisplayDate(b.bookingDate)}
                    </p>
                    <p className="mt-0.5 text-[#5C6D63]">
                      {formatHour(b.startHour)} – {formatHour(b.endHour)} WIB (
                      {b.durationHours} Jam) •{" "}
                      <strong className="text-[#1E6B43]">
                        {formatIDR(b.totalPrice)}
                      </strong>
                    </p>
                    {b.notes && (
                      <p className="mt-1 text-[11px] text-[#68776E]">
                        Catatan: {b.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <select
                    value={b.status}
                    onChange={(e) => handleStatusChange(b.id, e.target.value)}
                    aria-label="Ubah status booking"
                    className="min-h-[44px] flex-1 rounded-xl border border-[#DCE5DF] bg-white px-3 text-base font-semibold text-[#142D20] sm:text-xs"
                  >
                    {BOOKING_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        Status: {s}
                      </option>
                    ))}
                  </select>

                  <a
                    href={buildCustomerFollowUpUrl(b)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#25D366] px-3.5 text-xs font-bold text-white"
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>WA</span>
                  </a>

                  <button
                    type="button"
                    onClick={() => handleDelete(b)}
                    aria-label="Hapus booking"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-red-200 text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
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
                    <th className="px-5 py-3.5">Kode &amp; Pemesan</th>
                    <th className="px-4 py-3.5">Tanggal &amp; Jam</th>
                    <th className="px-4 py-3.5">Min. Order</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-[#F8FAF8]/80">
                      <td className="px-5 py-3.5">
                        <p className="font-mono text-xs font-bold text-[#1E6B43]">
                          {b.bookingCode}
                        </p>
                        <p className="font-bold text-[#142D20]">
                          {b.customerName}
                        </p>
                        <p className="text-xs text-[#68776E]">
                          {b.phoneNumber}
                          {b.notes ? ` • ${b.notes}` : ""}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-[#142D20]">
                          {b.bookingDate}
                        </p>
                        <p className="text-xs text-[#5C6D63]">
                          {formatHour(b.startHour)} – {formatHour(b.endHour)} WIB
                          ({b.durationHours} Jam)
                        </p>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#142D20]">
                        {formatIDR(b.totalPrice)}
                      </td>
                      <td className="px-4 py-3.5">
                        <select
                          value={b.status}
                          onChange={(e) =>
                            handleStatusChange(b.id, e.target.value)
                          }
                          className={`min-h-[36px] rounded-full px-3 text-xs font-bold outline-none ${
                            STATUS_STYLE[b.status] ?? "bg-gray-100"
                          }`}
                        >
                          {BOOKING_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          {b.status === "PENDING" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(b.id, "CONFIRMED")
                              }
                              title="Konfirmasi Booking"
                              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#1E6B43] px-3 text-xs font-semibold text-white"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Confirm</span>
                            </button>
                          )}
                          {b.status === "CONFIRMED" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(b.id, "COMPLETED")
                              }
                              title="Tandai Selesai"
                              className="inline-flex h-9 items-center gap-1 rounded-full bg-[#142D20] px-3 text-xs font-semibold text-white"
                            >
                              <Clock className="h-3.5 w-3.5" />
                              <span>Selesai</span>
                            </button>
                          )}
                          {b.status !== "CANCELLED" &&
                            b.status !== "COMPLETED" && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleStatusChange(b.id, "CANCELLED")
                                }
                                title="Batalkan (bebaskan slot)"
                                className="inline-flex h-9 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-3 text-xs font-semibold text-amber-800"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Cancel</span>
                              </button>
                            )}
                          <a
                            href={buildCustomerFollowUpUrl(b)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex h-9 items-center gap-1 rounded-full bg-[#25D366] px-3 text-xs font-bold text-white"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                            <span>WA</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDelete(b)}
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

      {/* Walk-in Booking Modal (iOS & Android Bottom-Sheet Safe) */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="no-scrollbar max-h-[90dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-6">
            <div className="flex items-center justify-between border-b border-[#E6ECE7] pb-3">
              <h2 className="text-lg font-bold text-[#142D20]">
                Tambah Walk-in Booking
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-full text-[#5C6D63] hover:bg-[#F3F6F4]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreateWalkIn} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                  Nama Pemesan *
                </label>
                <input
                  type="text"
                  required
                  value={walkInName}
                  onChange={(e) => setWalkInName(e.target.value)}
                  placeholder="Contoh: Tim Marketing"
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                  No. Telepon / WhatsApp *
                </label>
                <input
                  type="tel"
                  required
                  value={walkInPhone}
                  onChange={(e) => setWalkInPhone(e.target.value)}
                  placeholder="0812..."
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Tanggal *
                  </label>
                  <input
                    type="date"
                    required
                    value={walkInDate}
                    onChange={(e) => setWalkInDate(e.target.value)}
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none [color-scheme:light] focus:border-[#1E6B43] sm:text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Status Awal
                  </label>
                  <select
                    value={walkInStatus}
                    onChange={(e) =>
                      setWalkInStatus(
                        e.target.value as "CONFIRMED" | "PENDING"
                      )
                    }
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] sm:text-sm"
                  >
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="PENDING">PENDING</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Jam Mulai
                  </label>
                  <select
                    value={walkInStart}
                    onChange={(e) => setWalkInStart(Number(e.target.value))}
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] sm:text-sm"
                  >
                    {OPERATING_HOURS.filter((h) => h <= CLOSING_HOUR - 3).map(
                      (h) => (
                        <option key={h} value={h}>
                          {formatHour(h)} WIB
                        </option>
                      )
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                    Durasi (Min. 3 Jam)
                  </label>
                  <select
                    value={walkInDuration}
                    onChange={(e) => setWalkInDuration(Number(e.target.value))}
                    className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] sm:text-sm"
                  >
                    {[3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
                      .filter((d) => walkInStart + d <= CLOSING_HOUR)
                      .map((d) => (
                        <option key={d} value={d}>
                          {d} Jam ({formatIDR(calculateMeetingRoomPrice(d))})
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-[#142D20]">
                  Catatan
                </label>
                <input
                  type="text"
                  value={walkInNotes}
                  onChange={(e) => setWalkInNotes(e.target.value)}
                  placeholder="Opsional..."
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                />
              </div>

              <div className="rounded-xl bg-[#F3F8F5] px-3.5 py-2.5 text-xs font-semibold text-[#142D20]">
                Ketentuan Minimal Order (Bayar di Tempat):{" "}
                <span className="font-bold text-[#1E6B43]">
                  {formatIDR(calculateMeetingRoomPrice(walkInDuration))}
                </span>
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
                  {saving ? "Menyimpan..." : "Simpan Booking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
