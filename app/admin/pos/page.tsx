"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  Receipt,
  Printer,
  FileDown,
  FileSpreadsheet,
  Search,
  CheckCircle2,
  X,
  History,
  CreditCard,
  Banknote,
  QrCode,
  ArrowDown,
} from "lucide-react";
import {
  MENU_CATEGORIES,
  PAYMENT_METHODS,
  formatIDR,
  formatShortDateTime,
} from "@/lib/utils";
import { exportToPdf } from "@/lib/exportPdf";
import { exportToExcel } from "@/lib/exportExcel";

interface MenuItem {
  id: string;
  name: string;
  category: string;
  price: number;
  imageUrl: string;
  isAvailable: boolean;
  stock: number;
}

interface OrderItemRecord {
  id: string;
  menuName: string;
  category: string;
  quantity: number;
  price: number;
  subtotal: number;
}

interface OrderRecord {
  id: string;
  orderCode: string;
  customerName: string;
  tableNumber: string;
  paymentMethod: string;
  totalAmount: number;
  createdAt: string;
  items: OrderItemRecord[];
}

interface CartItem {
  menu: MenuItem;
  quantity: number;
}

export default function AdminPosPage() {
  const [activeTab, setActiveTab] = useState<"pos" | "history">("pos");
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerName, setCustomerName] = useState("");
  const [tableNumber, setTableNumber] = useState("Meja 01");
  const [paymentMethod, setPaymentMethod] = useState<string>("QRIS");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [receiptOrder, setReceiptOrder] = useState<OrderRecord | null>(null);

  const fetchPosData = useCallback(async () => {
    try {
      const [menuRes, orderRes] = await Promise.all([
        fetch("/api/menu", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
      ]);
      const menuJson = await menuRes.json();
      const orderJson = await orderRes.json();
      if (Array.isArray(menuJson.data)) setMenus(menuJson.data);
      if (Array.isArray(orderJson.data)) setOrders(orderJson.data);
    } catch (err) {
      console.error("POS fetch error:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const [menuRes, orderRes] = await Promise.all([
          fetch("/api/menu", { cache: "no-store" }),
          fetch("/api/orders", { cache: "no-store" }),
        ]);
        const menuJson = await menuRes.json();
        const orderJson = await orderRes.json();
        if (active && Array.isArray(menuJson.data)) setMenus(menuJson.data);
        if (active && Array.isArray(orderJson.data)) setOrders(orderJson.data);
      } catch (err) {
        console.error("POS fetch error:", err);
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
      const matchCat =
        categoryFilter === "Semua" || m.category === categoryFilter;
      const matchQ = !q || m.name.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [menus, categoryFilter, search]);

  const cartQtyMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of cart) map.set(c.menu.id, c.quantity);
    return map;
  }, [cart]);

  const addToCart = (menu: MenuItem) => {
    if (!menu.isAvailable) return;
    setErrorMsg(null);
    setCart((prev) => {
      const existing = prev.find((c) => c.menu.id === menu.id);
      if (existing) {
        return prev.map((c) =>
          c.menu.id === menu.id ? { ...c, quantity: c.quantity + 1 } : c
        );
      }
      return [...prev, { menu, quantity: 1 }];
    });
  };

  const updateCartQty = (menuId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((c) =>
          c.menu.id === menuId ? { ...c, quantity: c.quantity + delta } : c
        )
        .filter((c) => c.quantity > 0)
    );
  };

  const cartTotal = useMemo(
    () => cart.reduce((sum, c) => sum + c.menu.price * c.quantity, 0),
    [cart]
  );

  const cartCount = useMemo(
    () => cart.reduce((sum, c) => sum + c.quantity, 0),
    [cart]
  );

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) {
      setErrorMsg("Pilih minimal 1 menu terlebih dahulu.");
      return;
    }
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: customerName.trim() || "Tamu Diruma",
          tableNumber: tableNumber.trim() || "Takeaway",
          paymentMethod,
          items: cart.map((c) => ({
            menuId: c.menu.id,
            quantity: c.quantity,
          })),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Gagal memproses transaksi.");
        return;
      }

      setCart([]);
      setCustomerName("");
      setReceiptOrder(json.data);
      await fetchPosData();
    } catch {
      setErrorMsg("Kesalahan jaringan saat checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  const totalSalesHistory = useMemo(
    () => orders.reduce((sum, o) => sum + o.totalAmount, 0),
    [orders]
  );

  const handleExportPdf = () => {
    exportToPdf({
      title: "Laporan Penjualan Kasir (POS)",
      subtitle: `Total ${orders.length} transaksi • Omzet ${formatIDR(totalSalesHistory)}`,
      filename: "diruma-laporan-penjualan-pos.pdf",
      orientation: "landscape",
      headers: [
        "Kode Order",
        "Waktu (WIB)",
        "Pelanggan",
        "Meja",
        "Pembayaran",
        "Item Pesanan",
        "Total (IDR)",
      ],
      rows: orders.map((o) => [
        o.orderCode,
        formatShortDateTime(o.createdAt),
        o.customerName,
        o.tableNumber,
        o.paymentMethod,
        o.items.map((i) => `${i.menuName} x${i.quantity}`).join(", "),
        formatIDR(o.totalAmount),
      ]),
      summaryLines: [
        `Total Transaksi POS: ${orders.length}`,
        `Total Pendapatan POS: ${formatIDR(totalSalesHistory)}`,
      ],
    });
  };

  const handleExportExcel = () => {
    exportToExcel({
      title: "Laporan Penjualan Kasir (POS)",
      sheetName: "Penjualan POS",
      filename: "diruma-laporan-penjualan-pos.xlsx",
      headers: [
        "Kode Order",
        "Waktu (WIB)",
        "Pelanggan",
        "Meja",
        "Metode Bayar",
        "Detail Item",
        "Total (IDR)",
      ],
      rows: orders.map((o) => [
        o.orderCode,
        formatShortDateTime(o.createdAt),
        o.customerName,
        o.tableNumber,
        o.paymentMethod,
        o.items.map((i) => `${i.menuName} (${i.quantity})`).join("; "),
        o.totalAmount,
      ]),
      summaryRows: [["TOTAL PENDAPATAN", "", "", "", "", "", totalSalesHistory]],
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & Tab Switcher */}
      <div className="no-print flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[#142D20] sm:text-3xl">
            Kasir / Point of Sale
          </h1>
          <p className="mt-0.5 text-xs text-[#68776E] sm:text-sm">
            Catat pesanan cepat, cetak struk digital, dan kelola riwayat
            penjualan.
          </p>
        </div>

        <div className="inline-flex self-start rounded-full border border-[#DCE5DF] bg-white p-1">
          <button
            type="button"
            onClick={() => setActiveTab("pos")}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
              activeTab === "pos"
                ? "bg-[#1E6B43] text-white shadow-xs"
                : "text-[#5C6D63]"
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            <span>Kasir POS</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("history")}
            className={`inline-flex min-h-[42px] items-center gap-2 rounded-full px-4 text-xs font-semibold transition ${
              activeTab === "history"
                ? "bg-[#1E6B43] text-white shadow-xs"
                : "text-[#5C6D63]"
            }`}
          >
            <History className="h-4 w-4" />
            <span>Riwayat ({orders.length})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: POS TERMINAL */}
      {activeTab === "pos" ? (
        <div className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Menu Picker */}
          <div className="space-y-4 lg:col-span-7">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#68776E]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari menu untuk ditambahkan..."
                className="min-h-[48px] w-full rounded-full border border-[#DCE5DF] bg-white pr-4 pl-11 text-base text-[#142D20] outline-none focus:border-[#1E6B43] sm:text-sm"
              />
            </div>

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

            {loading ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-44 animate-pulse rounded-3xl bg-[#EAEFEA]"
                  />
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                {filteredMenus.map((menu) => {
                  const qtyInCart = cartQtyMap.get(menu.id) ?? 0;
                  return (
                    <button
                      key={menu.id}
                      type="button"
                      disabled={!menu.isAvailable}
                      onClick={() => addToCart(menu)}
                      className={`group relative flex flex-col overflow-hidden rounded-3xl border text-left transition active:scale-[0.98] ${
                        !menu.isAvailable
                          ? "cursor-not-allowed border-[#E3EAE5] bg-[#EFF3F0] opacity-60"
                          : qtyInCart > 0
                            ? "border-[#1E6B43] bg-white ring-2 ring-[#1E6B43]/25"
                            : "border-[#E6ECE7] bg-white hover:border-[#1E6B43]/50"
                      }`}
                    >
                      <div className="relative h-24 w-full bg-[#F4F7F4] sm:h-28">
                        <Image
                          src={menu.imageUrl}
                          alt={menu.name}
                          width={400}
                          height={280}
                          className="h-full w-full object-cover"
                        />
                        {qtyInCart > 0 && (
                          <span className="absolute top-2 right-2 flex h-7 min-w-[28px] items-center justify-center rounded-full bg-[#1E6B43] px-2 text-xs font-bold text-white shadow-xs">
                            {qtyInCart}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-1 flex-col justify-between p-3">
                        <p className="line-clamp-2 text-xs font-semibold text-[#142D20] sm:text-sm">
                          {menu.name}
                        </p>
                        <div className="mt-2 flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-[#1E6B43]">
                            {formatIDR(menu.price)}
                          </span>
                          <span className="text-[10px] font-medium text-[#68776E]">
                            {menu.isAvailable ? `Stok ${menu.stock}` : "Habis"}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Cart & Checkout */}
          <div id="pos-cart" className="scroll-mt-20 lg:col-span-5">
            <form
              onSubmit={handleCheckout}
              className="rounded-3xl border border-[#E6ECE7] bg-white p-5 shadow-xs lg:sticky lg:top-24"
            >
              <div className="flex items-center justify-between border-b border-[#EEF2EF] pb-3">
                <h2 className="flex items-center gap-2 text-base font-bold text-[#142D20]">
                  <ShoppingBag className="h-4 w-4 text-[#1E6B43]" />
                  <span>Keranjang Pesanan ({cartCount})</span>
                </h2>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-red-600"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Kosongkan</span>
                  </button>
                )}
              </div>

              {cart.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#68776E]">
                  Tap menu untuk menambahkan pesanan ke kasir.
                </div>
              ) : (
                <div className="no-scrollbar mt-3 max-h-64 space-y-2.5 overflow-y-auto pr-1">
                  {cart.map((c) => (
                    <div
                      key={c.menu.id}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-[#F6F8F6] p-3"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold text-[#142D20]">
                          {c.menu.name}
                        </p>
                        <p className="text-[11px] font-bold text-[#1E6B43]">
                          {formatIDR(c.menu.price * c.quantity)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.menu.id, -1)}
                          aria-label="Kurangi jumlah"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DF] bg-white text-[#142D20]"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold">
                          {c.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateCartQty(c.menu.id, 1)}
                          aria-label="Tambah jumlah"
                          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DCE5DF] bg-white text-[#142D20]"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Customer Info & Payment Method */}
              <div className="mt-4 space-y-3 border-t border-[#EEF2EF] pt-4">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#142D20]">
                      Nama Pelanggan
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Tamu Diruma"
                      className="min-h-[46px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-semibold text-[#142D20]">
                      Meja / Tipe
                    </label>
                    <select
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      className="min-h-[46px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-2.5 text-base outline-none focus:border-[#1E6B43] sm:text-xs"
                    >
                      <option value="Meja 01">Meja 01</option>
                      <option value="Meja 02">Meja 02</option>
                      <option value="Meja 03">Meja 03</option>
                      <option value="Meja 04">Meja 04</option>
                      <option value="Teras 01">Teras 01</option>
                      <option value="Ruang Kerja">Ruang Kerja</option>
                      <option value="Meeting Room">Meeting Room</option>
                      <option value="Takeaway">Takeaway</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold text-[#142D20]">
                    Metode Pembayaran
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {PAYMENT_METHODS.map((method) => {
                      const active = paymentMethod === method;
                      const Icon =
                        method === "QRIS"
                          ? QrCode
                          : method === "Cash"
                            ? Banknote
                            : CreditCard;
                      return (
                        <button
                          key={method}
                          type="button"
                          onClick={() => setPaymentMethod(method)}
                          className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-xs font-semibold transition ${
                            active
                              ? "border-[#1E6B43] bg-[#1E6B43] text-white"
                              : "border-[#DCE5DF] bg-[#F8FAF8] text-[#5C6D63]"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{method}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-2xl bg-[#142D20] px-4 py-3 text-white">
                  <span className="text-xs font-medium text-white/75">
                    Total Tagihan
                  </span>
                  <span className="text-lg font-bold text-[#9FE0B3]">
                    {formatIDR(cartTotal)}
                  </span>
                </div>

                {errorMsg && (
                  <p className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting || cart.length === 0}
                  className="flex min-h-[50px] w-full items-center justify-center gap-2 rounded-full bg-[#1E6B43] text-sm font-semibold text-white shadow-sm transition hover:bg-[#165334] disabled:opacity-45"
                >
                  <Receipt className="h-4 w-4" />
                  <span>
                    {submitting ? "Memproses..." : "Bayar & Cetak Struk"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : (
        /* TAB 2: TRANSACTION HISTORY & EXPORTS */
        <div className="no-print space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#E6ECE7] bg-white p-4">
            <div>
              <p className="text-xs font-medium text-[#68776E]">
                Total Omzet Tercatat ({orders.length} transaksi)
              </p>
              <p className="text-xl font-bold text-[#142D20]">
                {formatIDR(totalSalesHistory)}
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
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:hidden">
            {orders.map((o) => (
              <div
                key={o.id}
                className="flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-4 shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs font-bold text-[#1E6B43]">
                        {o.orderCode}
                      </p>
                      <p className="text-sm font-bold text-[#142D20]">
                        {o.customerName} ({o.tableNumber})
                      </p>
                      <p className="text-[11px] text-[#68776E]">
                        {formatShortDateTime(o.createdAt)} • {o.paymentMethod}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-[#142D20]">
                      {formatIDR(o.totalAmount)}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#5C6D63]">
                    {o.items
                      .map((i) => `${i.menuName} x${i.quantity}`)
                      .join(", ")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setReceiptOrder(o)}
                  className="mt-3 inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-full border border-[#DCE5DF] bg-[#F8FAF8] px-4 text-xs font-semibold text-[#142D20]"
                >
                  <Receipt className="h-3.5 w-3.5 text-[#1E6B43]" />
                  <span>Lihat Struk</span>
                </button>
              </div>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-3xl border border-[#E6ECE7] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E6ECE7] bg-[#F8FAF8] text-xs font-bold text-[#5C6D63] uppercase">
                  <tr>
                    <th className="px-5 py-3.5">Kode</th>
                    <th className="px-4 py-3.5">Waktu</th>
                    <th className="px-4 py-3.5">Pelanggan &amp; Meja</th>
                    <th className="px-4 py-3.5">Pesanan</th>
                    <th className="px-4 py-3.5">Bayar</th>
                    <th className="px-4 py-3.5">Total</th>
                    <th className="px-5 py-3.5 text-right">Struk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EEF2EF]">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-[#F8FAF8]/80">
                      <td className="px-5 py-3.5 font-mono text-xs font-bold text-[#1E6B43]">
                        {o.orderCode}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[#5C6D63]">
                        {formatShortDateTime(o.createdAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-bold text-[#142D20]">
                          {o.customerName}
                        </p>
                        <p className="text-xs text-[#68776E]">{o.tableNumber}</p>
                      </td>
                      <td className="max-w-xs px-4 py-3.5 text-xs text-[#5C6D63]">
                        {o.items
                          .map((i) => `${i.menuName} x${i.quantity}`)
                          .join(", ")}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="rounded-full bg-[#EAF4EE] px-2.5 py-1 text-xs font-bold text-[#1E6B43]">
                          {o.paymentMethod}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-bold text-[#142D20]">
                        {formatIDR(o.totalAmount)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => setReceiptOrder(o)}
                          className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#DCE5DF] px-3.5 text-xs font-semibold text-[#142D20] hover:border-[#1E6B43]"
                        >
                          <Receipt className="h-3.5 w-3.5 text-[#1E6B43]" />
                          <span>Struk</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Mobile & Tablet Floating Cart Jump Pill */}
      {activeTab === "pos" && cartCount > 0 && (
        <a
          href="#pos-cart"
          className="no-print fixed right-4 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-30 inline-flex min-h-[46px] items-center gap-2 rounded-full bg-[#142D20] px-4 text-xs font-bold text-white shadow-lg lg:hidden"
        >
          <ShoppingBag className="h-4 w-4 text-[#9FE0B3]" />
          <span>
            {cartCount} item • {formatIDR(cartTotal)}
          </span>
          <ArrowDown className="h-3.5 w-3.5 text-[#9FE0B3]" />
        </a>
      )}

      {/* Digital / Printable Receipt Modal (iOS & Android Bottom-Sheet Safe) */}
      {receiptOrder && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-xs sm:items-center sm:p-4">
          <div className="no-scrollbar max-h-[90dvh] w-full max-w-sm overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-xl sm:rounded-3xl sm:pb-6">
            <div className="no-print flex items-center justify-between border-b border-[#E6ECE7] pb-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E6B43]">
                <CheckCircle2 className="h-4 w-4" />
                Transaksi Berhasil
              </span>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#5C6D63] hover:bg-[#F3F6F4]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="py-4 text-center">
              <h3 className="text-lg font-bold text-[#142D20]">
                DIRUMA COFFEE AND LIVING
              </h3>
              <p className="text-[11px] text-[#68776E]">
                Jl. Kemuning Raya No. 18, Purwokerto Timur
              </p>
              <p className="mt-2 font-mono text-xs font-bold text-[#1E6B43]">
                {receiptOrder.orderCode}
              </p>
              <p className="text-[11px] text-[#68776E]">
                {formatShortDateTime(receiptOrder.createdAt)} WIB
              </p>
            </div>

            <div className="space-y-1 border-y border-dashed border-[#D3DFD6] py-3 text-xs">
              <div className="flex justify-between">
                <span className="text-[#68776E]">Pelanggan</span>
                <span className="font-bold text-[#142D20]">
                  {receiptOrder.customerName}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#68776E]">Meja / Tipe</span>
                <span className="font-semibold text-[#142D20]">
                  {receiptOrder.tableNumber}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#68776E]">Pembayaran</span>
                <span className="font-semibold text-[#142D20]">
                  {receiptOrder.paymentMethod}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-b border-dashed border-[#D3DFD6] py-3 text-xs">
              {receiptOrder.items.map((item) => (
                <div key={item.id} className="flex justify-between gap-2">
                  <span>
                    {item.menuName}{" "}
                    <span className="text-[#68776E]">x{item.quantity}</span>
                  </span>
                  <span className="font-semibold text-[#142D20]">
                    {formatIDR(item.subtotal)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between py-3 text-sm font-bold text-[#142D20]">
              <span>TOTAL</span>
              <span className="text-base text-[#1E6B43]">
                {formatIDR(receiptOrder.totalAmount)}
              </span>
            </div>

            <p className="text-center text-[11px] text-[#68776E]">
              Terima kasih telah singgah di Diruma. Feel at home! ☕
            </p>

            <div className="no-print mt-5 flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-full bg-[#1E6B43] text-xs font-semibold text-white"
              >
                <Printer className="h-4 w-4" />
                <span>Cetak Struk</span>
              </button>
              <button
                type="button"
                onClick={() => setReceiptOrder(null)}
                className="min-h-[46px] rounded-full border border-[#DCE5DF] px-5 text-xs font-semibold text-[#5C6D63]"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
