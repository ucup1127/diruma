"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarClock,
  Coffee,
  Plus,
  RefreshCw,
  ShoppingBag,
  Boxes,
  TrendingUp,
} from "lucide-react";
import { formatHour, formatIDR } from "@/lib/utils";

interface DashboardData {
  kpis: {
    totalRevenue: number;
    posRevenue: number;
    meetingRevenue: number;
    totalTransactions: number;
    posOrderCount: number;
    activeBookingsCount: number;
    lowStockCount: number;
    inventoryTotalCount: number;
    todayBookingsCount: number;
    pendingBookingsCount: number;
    availableMenuCount: number;
    totalMenuCount: number;
  };
  categorySales: Array<{ name: string; revenue: number; qty: number }>;
  bookingStatusChart: Array<{ name: string; value: number; revenue: number }>;
  paymentMethodChart: Array<{ name: string; count: number; value: number }>;
  dailyTrends: Array<{
    date: string;
    label: string;
    posRevenue: number;
    meetingRevenue: number;
    totalRevenue: number;
    ordersCount: number;
  }>;
  topMenus: Array<{
    name: string;
    category: string;
    qty: number;
    revenue: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderCode: string;
    customerName: string;
    tableNumber: string;
    paymentMethod: string;
    totalAmount: number;
    createdAt: string;
  }>;
  lowStockItems: Array<{
    id: string;
    name: string;
    category: string;
    currentStock: number;
    unit: string;
    minStock: number;
  }>;
  todayBookings: Array<{
    id: string;
    bookingCode: string;
    customerName: string;
    startHour: number;
    endHour: number;
    totalPrice: number;
    status: string;
  }>;
}

const AVATAR_TONES = [
  "bg-[#E3F1E8] text-[#144D30]",
  "bg-[#FCECD9] text-[#8F5319]",
  "bg-[#E4ECFA] text-[#224782]",
  "bg-[#F4E6F6] text-[#6B2E75]",
];

const PAYMENT_BADGE: Record<string, string> = {
  QRIS: "bg-[#E7F4EC] text-[#175B38]",
  Cash: "bg-[#FDF3E3] text-[#9A5D17]",
  Debit: "bg-[#E9EFFB] text-[#244E8F]",
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null);
  const [nowTimeStr, setNowTimeStr] = useState<string>("09:00:00");

  const loadDashboard = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const json = await res.json();
      if (res.ok) {
        setData(json);
      }
    } catch (err) {
      console.error("Failed to fetch dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        const json = await res.json();
        if (active && res.ok) {
          setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch dashboard:", err);
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Live Jakarta clock for the bottom-right dark emerald shift card
  useEffect(() => {
    const tick = () => {
      setNowTimeStr(
        new Intl.DateTimeFormat("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          hour12: false,
        })
          .format(new Date())
          .replaceAll(".", ":")
      );
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const maxDailyRevenue = useMemo(() => {
    if (!data?.dailyTrends?.length) return 1;
    return Math.max(1, ...data.dailyTrends.map((d) => d.totalRevenue));
  }, [data]);

  const peakDayIndex = useMemo(() => {
    if (!data?.dailyTrends?.length) return -1;
    let bestIdx = 0;
    data.dailyTrends.forEach((d, idx) => {
      if (d.totalRevenue >= data.dailyTrends[bestIdx].totalRevenue) {
        bestIdx = idx;
      }
    });
    return bestIdx;
  }, [data]);

  // Calculate top category share for the semicircular arch gauge
  const archStats = useMemo(() => {
    const cats = data?.categorySales ?? [];
    const total = cats.reduce((s, c) => s + c.revenue, 0);
    if (total <= 0) {
      return { primaryLabel: "Signature Coffee", primaryPct: 0, breakdown: [] };
    }
    const sorted = [...cats].sort((a, b) => b.revenue - a.revenue);
    const top = sorted[0];
    const primaryPct = Math.round((top.revenue / total) * 100);
    return {
      primaryLabel: top.name,
      primaryPct,
      breakdown: sorted.slice(0, 3).map((c) => ({
        name: c.name,
        pct: Math.round((c.revenue / total) * 100),
      })),
    };
  }, [data]);

  if (loading && !data) {
    return (
      <div className="space-y-5">
        <div className="h-12 w-64 animate-pulse rounded-2xl bg-[#E4EBE6]" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-36 animate-pulse rounded-3xl bg-[#EAEFEA]"
            />
          ))}
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA] lg:col-span-6" />
          <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA] lg:col-span-3" />
          <div className="h-64 animate-pulse rounded-3xl bg-[#EAEFEA] lg:col-span-3" />
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="rounded-3xl border border-[#E3EAE5] bg-white p-8 text-center">
        <p className="font-bold text-[#142D20]">
          Data dashboard belum dapat dimuat.
        </p>
        <p className="mt-1 text-sm text-[#5C6D63]">
          Pastikan koneksi database aktif dan sudah dijalankan seed.
        </p>
        <button
          type="button"
          onClick={loadDashboard}
          className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#1E6B43] px-5 text-xs font-bold text-white"
        >
          <RefreshCw className="h-4 w-4" />
          <span>Muat Ulang</span>
        </button>
      </div>
    );
  }

  const nextBooking = data.todayBookings[0] ?? null;
  const activeDayIdx =
    hoveredDayIdx !== null ? hoveredDayIdx : peakDayIndex;
  const activeDay =
    activeDayIdx >= 0 ? data.dailyTrends[activeDayIdx] : null;

  // Semicircle SVG arch math (radius 76, circumference half = PI * 76 ≈ 238.76)
  const archLength = Math.PI * 76;
  const filledArch = (Math.min(100, Math.max(0, archStats.primaryPct)) / 100) * archLength;

  return (
    <div className="space-y-5">
      {/* Page Title & Quick Action Pills (Donezo Header) */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142D20] sm:text-3xl">
            Dashboard
          </h1>
          <p className="mt-0.5 text-xs text-[#68776E] sm:text-sm">
            Pantau omzet kasir, stok bahan baku, dan jadwal Meeting Room Diruma.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/pos"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-gradient-to-r from-[#1A633D] to-[#134D2F] px-5 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(20,77,48,0.22)] transition hover:brightness-105 active:scale-95"
          >
            <Plus className="h-4 w-4" />
            <span>Transaksi Kasir</span>
          </Link>

          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43]/40 active:scale-95"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Refresh Data</span>
          </button>
        </div>
      </div>

      {/* ROW 1: 4 Bento KPI Cards (1 Featured Green Gradient + 3 Clean White Cards) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Card 1: Featured Dark Emerald Gradient Card */}
        <div className="flex flex-col justify-between rounded-3xl bg-gradient-to-br from-[#144D30] via-[#1C6A42] to-[#0E3923] p-5 text-white shadow-[0_12px_28px_rgba(20,77,48,0.18)]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-white/90">
              Total Pendapatan
            </span>
            <Link
              href="/admin/pos"
              aria-label="Lihat Kasir POS"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#142D20] transition hover:scale-105"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-3 text-2xl font-bold tracking-tight sm:text-[28px]">
            {formatIDR(data.kpis.totalRevenue)}
          </p>
          <div className="mt-3 flex items-center gap-2 text-[11px] text-[#C6EBD3]">
            <span className="inline-flex items-center gap-1 rounded-md border border-white/20 bg-white/10 px-1.5 py-0.5 font-semibold">
              <TrendingUp className="h-3 w-3" />
              POS
            </span>
            <span className="truncate">
              {formatIDR(data.kpis.posRevenue)} • Room{" "}
              {formatIDR(data.kpis.meetingRevenue)}
            </span>
          </div>
        </div>

        {/* Card 2: Total Transaksi */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#142D20]">
              Total Transaksi
            </span>
            <Link
              href="/admin/pos"
              aria-label="Detail Transaksi"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5DF] text-[#142D20] transition hover:border-[#1E6B43]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#142D20]">
            {data.kpis.totalTransactions}
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#2E7D54]">
            <span className="rounded bg-[#EBF5EE] px-1.5 py-0.5 font-bold">
              {data.kpis.posOrderCount}
            </span>
            <span>Order Kasir • {data.kpis.activeBookingsCount} Booking Room</span>
          </p>
        </div>

        {/* Card 3: Booking Meeting Room */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#142D20]">
              Booking Hari Ini
            </span>
            <Link
              href="/admin/meeting-room"
              aria-label="Kelola Meeting Room"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5DF] text-[#142D20] transition hover:border-[#1E6B43]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#142D20]">
            {data.kpis.todayBookingsCount}
          </p>
          <p className="mt-3 flex items-center gap-1.5 text-[11px] font-medium text-[#2E7D54]">
            <span className="rounded bg-[#EBF5EE] px-1.5 py-0.5 font-bold">
              {data.kpis.pendingBookingsCount}
            </span>
            <span>
              {data.kpis.pendingBookingsCount > 0
                ? "Menunggu konfirmasi admin"
                : "Semua jadwal terkelola"}
            </span>
          </p>
        </div>

        {/* Card 4: Stok Menipis */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-medium text-[#142D20]">
              Stok Menipis
            </span>
            <Link
              href="/admin/inventory"
              aria-label="Kelola Inventory"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#DCE5DF] text-[#142D20] transition hover:border-[#1E6B43]"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#142D20]">
            {data.kpis.lowStockCount}
            <span className="ml-1.5 text-sm font-medium text-[#7A8780]">
              / {data.kpis.inventoryTotalCount} item
            </span>
          </p>
          <p
            className={`mt-3 text-[11px] font-medium ${
              data.kpis.lowStockCount > 0
                ? "text-amber-700"
                : "text-[#2E7D54]"
            }`}
          >
            {data.kpis.lowStockCount > 0
              ? "Perlu restock bahan baku segera"
              : "Semua bahan baku aman"}
          </p>
        </div>
      </div>

      {/* ROW 2: 3 Bento Cards (6-col Pill Bar Analytics, 3-col Reminders/Next Meeting, 3-col Top Menu) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 6 cols: Pill-Shaped 7-Day Revenue Analytics (Donezo style) */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[#142D20]">
                Analitik Pendapatan 7 Hari
              </h2>
              <p className="mt-0.5 text-xs text-[#68776E]">
                Arahkan atau ketuk batang untuk melihat detail harian
              </p>
            </div>
            {activeDay && (
              <div className="rounded-xl border border-[#DCE5DF] bg-[#F6F8F6] px-3 py-1.5 text-right">
                <span className="block text-[10px] font-semibold text-[#68776E]">
                  {activeDay.label} ({activeDay.ordersCount} order)
                </span>
                <span className="block text-xs font-bold text-[#1E6B43]">
                  {formatIDR(activeDay.totalRevenue)}
                </span>
              </div>
            )}
          </div>

          {/* Custom Pill Bars with Diagonal Stripe for Zero/Low Days */}
          <div className="mt-6 flex h-44 items-end justify-between gap-2.5 px-1 sm:gap-4">
            {data.dailyTrends.map((day, idx) => {
              const ratio = day.totalRevenue / maxDailyRevenue;
              const heightPct =
                day.totalRevenue === 0 ? 36 : Math.max(24, Math.round(ratio * 100));
              const isPeak = idx === peakDayIndex && day.totalRevenue > 0;
              const isActive = idx === activeDayIdx;
              const isEmpty = day.totalRevenue === 0;

              return (
                <button
                  key={day.date}
                  type="button"
                  onMouseEnter={() => setHoveredDayIdx(idx)}
                  onFocus={() => setHoveredDayIdx(idx)}
                  onClick={() => setHoveredDayIdx(idx)}
                  className="group flex h-full flex-1 flex-col items-center justify-end gap-2 focus:outline-none"
                >
                  <div className="relative flex w-full max-w-[44px] flex-1 items-end justify-center">
                    {isActive && day.totalRevenue > 0 && (
                      <span className="absolute -top-7 rounded-md bg-[#142D20] px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-white shadow-xs">
                        {Math.round(day.totalRevenue / 1000)}k
                      </span>
                    )}
                    <div
                      style={{
                        height: `${heightPct}%`,
                        backgroundImage: isEmpty
                          ? "repeating-linear-gradient(135deg, #DDE5DF 0px, #DDE5DF 3px, #F4F7F5 3px, #F4F7F5 7px)"
                          : undefined,
                      }}
                      className={`w-full rounded-full transition-all duration-300 ${
                        isEmpty
                          ? "border border-[#DCE5DF]"
                          : isPeak
                            ? "bg-[#144D30]"
                            : isActive
                              ? "bg-[#1E6B43]"
                              : "bg-[#43966A] group-hover:bg-[#1E6B43]"
                      }`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-semibold ${
                      isActive ? "text-[#142D20]" : "text-[#7A8780]"
                    }`}
                  >
                    {day.label.split(" ")[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3 cols: Next Meeting Room Card (Donezo "Reminders" style) */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5 sm:p-6 lg:col-span-3">
          <div>
            <h2 className="text-base font-bold text-[#142D20]">
              Meeting Room
            </h2>

            {nextBooking ? (
              <div className="mt-4">
                <span className="inline-block rounded-full bg-[#EAF4EE] px-2.5 py-0.5 text-[10px] font-bold text-[#1E6B43]">
                  {nextBooking.status}
                </span>
                <p className="mt-2.5 text-lg font-bold leading-snug text-[#142D20]">
                  {nextBooking.customerName}
                </p>
                <p className="mt-1.5 text-xs text-[#68776E]">
                  Jam: {formatHour(nextBooking.startHour)} –{" "}
                  {formatHour(nextBooking.endHour)} WIB
                </p>
                <p className="mt-0.5 text-xs font-medium text-[#1E6B43]">
                  Min. Order: {formatIDR(nextBooking.totalPrice)}
                </p>
              </div>
            ) : (
              <div className="mt-4">
                <p className="text-sm font-semibold text-[#142D20]">
                  Belum ada jadwal hari ini
                </p>
                <p className="mt-1 text-xs text-[#68776E]">
                  Ruang rapat masih kosong dan siap menerima reservasi tamu.
                </p>
              </div>
            )}
          </div>

          <Link
            href="/admin/meeting-room"
            className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#1E6B43] px-4 text-xs font-semibold text-white transition hover:bg-[#165334]"
          >
            <CalendarClock className="h-4 w-4" />
            <span>Kelola Jadwal</span>
          </Link>
        </div>

        {/* 3 cols: Top Menu List (Donezo "Project" right list style) */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5 sm:p-6 lg:col-span-3">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#142D20]">
                Menu Terlaris
              </h2>
              <Link
                href="/admin/menu"
                className="inline-flex h-7 items-center gap-1 rounded-full border border-[#DCE5DF] px-2.5 text-[11px] font-semibold text-[#142D20] transition hover:border-[#1E6B43]"
              >
                <Plus className="h-3 w-3" />
                <span>Menu</span>
              </Link>
            </div>

            <div className="mt-4 space-y-3">
              {data.topMenus.slice(0, 5).map((item, idx) => (
                <div
                  key={item.name}
                  className="flex items-center justify-between gap-2.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${
                        AVATAR_TONES[idx % AVATAR_TONES.length]
                      }`}
                    >
                      <Coffee className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#142D20]">
                        {item.name}
                      </p>
                      <p className="truncate text-[10px] text-[#68776E]">
                        {item.qty} terjual • {formatIDR(item.revenue)}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ROW 3: 3 Bento Cards (5-col Recent Orders, 4-col Category Progress Arch, 3-col Dark Emerald Live Shift Card) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* 5 cols: Transaksi Terbaru (Donezo "Team Collaboration" style) */}
        <div className="rounded-3xl border border-[#E6ECE7] bg-white p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-[#142D20]">
              Transaksi Terbaru
            </h2>
            <Link
              href="/admin/pos"
              className="inline-flex h-8 items-center gap-1 rounded-full border border-[#DCE5DF] px-3 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Order Baru</span>
            </Link>
          </div>

          <div className="mt-4 space-y-3">
            {data.recentOrders.length === 0 ? (
              <p className="text-xs text-[#68776E]">
                Belum ada transaksi tercatat.
              </p>
            ) : (
              data.recentOrders.slice(0, 4).map((order, idx) => {
                const initials = order.customerName
                  .split(" ")
                  .map((p) => p[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={order.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                          AVATAR_TONES[idx % AVATAR_TONES.length]
                        }`}
                      >
                        {initials || "TM"}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#142D20]">
                          {order.customerName}
                        </p>
                        <p className="truncate text-[11px] text-[#68776E]">
                          {order.orderCode} • {formatIDR(order.totalAmount)}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                        PAYMENT_BADGE[order.paymentMethod] ??
                        "bg-[#F1F5F2] text-[#142D20]"
                      }`}
                    >
                      {order.paymentMethod}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* 4 cols: Semicircular Arch Gauge (Donezo "Project Progress 41%" style) */}
        <div className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-5 sm:p-6 lg:col-span-4">
          <h2 className="text-base font-bold text-[#142D20]">
            Dominasi Kategori Menu
          </h2>

          <div className="relative mx-auto mt-2 flex flex-col items-center justify-center">
            <svg
              viewBox="0 0 200 118"
              className="w-full max-w-[230px] overflow-visible"
              aria-hidden="true"
            >
              <defs>
                <pattern
                  id="archHatch"
                  width="6"
                  height="6"
                  patternTransform="rotate(45)"
                  patternUnits="userSpaceOnUse"
                >
                  <line
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="6"
                    stroke="#CFDAD3"
                    strokeWidth="2.5"
                  />
                </pattern>
              </defs>

              {/* Background hatched arch */}
              <path
                d="M 24 100 A 76 76 0 0 1 176 100"
                fill="none"
                stroke="url(#archHatch)"
                strokeWidth="22"
                strokeLinecap="round"
              />

              {/* Primary filled emerald arch */}
              <path
                d="M 24 100 A 76 76 0 0 1 176 100"
                fill="none"
                stroke="#1E6B43"
                strokeWidth="22"
                strokeLinecap="round"
                strokeDasharray={`${filledArch} ${archLength}`}
              />
            </svg>

            <div className="-mt-11 text-center">
              <span className="block text-3xl font-bold tracking-tight text-[#142D20]">
                {archStats.primaryPct}%
              </span>
              <span className="mt-0.5 block text-[11px] font-medium text-[#68776E]">
                {archStats.primaryLabel}
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] font-medium text-[#5C6D63]">
            {archStats.breakdown.map((cat, idx) => (
              <span key={cat.name} className="inline-flex items-center gap-1.5">
                <span
                  className={`h-2 w-2 rounded-full ${
                    idx === 0
                      ? "bg-[#1E6B43]"
                      : idx === 1
                        ? "bg-[#142D20]"
                        : "bg-[#B9C8BE]"
                  }`}
                />
                <span>
                  {cat.name.replace(" & Snacks", "")} ({cat.pct}%)
                </span>
              </span>
            ))}
          </div>
        </div>

        {/* 3 cols: Dark Textured Emerald Shift & Shortcut Card (Donezo "Time Tracker" style) */}
        <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#0A2517] via-[#134229] to-[#071A10] p-5 text-white shadow-sm sm:p-6 lg:col-span-3">
          {/* Subtle decorative wave glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 h-44 w-44 rounded-full bg-[#2E8B57]/25 blur-2xl"
          />

          <div className="relative z-10">
            <p className="text-xs font-medium text-[#9FE0B3]">
              Waktu Operasional (WIB)
            </p>
            <p className="mt-3 font-mono text-3xl font-bold tracking-wider">
              {nowTimeStr}
            </p>
            <p className="mt-1 text-[11px] text-white/65">
              Jam Buka: 09.00 – 21.00 WIB
            </p>
          </div>

          <div className="relative z-10 mt-6 flex items-center gap-2.5">
            <Link
              href="/admin/pos"
              title="Buka Kasir POS"
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-white text-xs font-bold text-[#142D20] transition hover:bg-[#EAF2EC]"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>POS</span>
            </Link>
            <Link
              href="/admin/inventory"
              title="Cek Stok Bahan"
              className="flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#E14D3B] text-xs font-bold text-white transition hover:brightness-110"
            >
              <Boxes className="h-3.5 w-3.5" />
              <span>Stok ({data.kpis.lowStockCount})</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
