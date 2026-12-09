"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import {
  LayoutDashboard,
  UtensilsCrossed,
  Boxes,
  ShoppingBag,
  CalendarClock,
  Coffee,
  LogOut,
  ExternalLink,
  Lock,
  Sparkles,
  Eye,
  EyeOff,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  Search,
  Bell,
  Mail,
  ArrowUpRight,
} from "lucide-react";

interface BadgeCounts {
  lowStockCount: number;
  pendingBookingsCount: number;
}

const ADMIN_NAV = [
  {
    href: "/admin",
    label: "Dashboard",
    shortLabel: "Home",
    icon: LayoutDashboard,
    badgeKey: null,
  },
  {
    href: "/admin/pos",
    label: "Kasir / POS",
    shortLabel: "Kasir",
    icon: ShoppingBag,
    badgeKey: null,
  },
  {
    href: "/admin/menu",
    label: "Produk & Menu",
    shortLabel: "Menu",
    icon: UtensilsCrossed,
    badgeKey: null,
  },
  {
    href: "/admin/inventory",
    label: "Inventory Stok",
    shortLabel: "Stok",
    icon: Boxes,
    badgeKey: "lowStockCount" as const,
  },
  {
    href: "/admin/meeting-room",
    label: "Meeting Room",
    shortLabel: "Room",
    icon: CalendarClock,
    badgeKey: "pendingBookingsCount" as const,
  },
];

const QUICK_SEARCH_ITEMS = [
  { label: "Dashboard & Analitik", href: "/admin", tag: "Ringkasan" },
  { label: "Kasir / POS Transaksi", href: "/admin/pos", tag: "Operasional" },
  { label: "Kelola Menu & Harga", href: "/admin/menu", tag: "Katalog" },
  { label: "Stok Bahan Baku & Restock", href: "/admin/inventory", tag: "Gudang" },
  { label: "Jadwal Meeting Room", href: "/admin/meeting-room", tag: "Reservasi" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [authStatus, setAuthStatus] = useState<
    "loading" | "authenticated" | "unauthenticated"
  >("loading");

  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("diruma2026");
  const [showPass, setShowPass] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  const [collapsed, setCollapsed] = useState(false);
  const [storeMenuOpen, setStoreMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [badges, setBadges] = useState<BadgeCounts>({
    lowStockCount: 0,
    pendingBookingsCount: 0,
  });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/auth/admin", { cache: "no-store" });
        const json = await res.json();
        if (!active) return;
        setAuthStatus(json.authenticated ? "authenticated" : "unauthenticated");
      } catch {
        if (active) setAuthStatus("unauthenticated");
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Fetch badge counts when authenticated
  useEffect(() => {
    if (authStatus !== "authenticated") return;
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/dashboard", { cache: "no-store" });
        if (!res.ok) return;
        const json = await res.json();
        if (!active || !json.kpis) return;
        setBadges({
          lowStockCount: Number(json.kpis.lowStockCount ?? 0),
          pendingBookingsCount: Number(json.kpis.pendingBookingsCount ?? 0),
        });
      } catch {
        // ignore badge fetch errors
      }
    })();
    return () => {
      active = false;
    };
  }, [authStatus, pathname]);

  // Keyboard shortcut Cmd/Ctrl + K or Cmd/Ctrl + F focus search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const hydrated = authStatus !== "loading";
  const authenticated = authStatus === "authenticated";

  const authenticate = async (user: string, pass: string) => {
    setSubmittingLogin(true);
    setLoginError(null);
    try {
      const res = await fetch("/api/auth/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: user, password: pass }),
      });
      const json = await res.json();
      if (res.ok && json.authenticated) {
        setAuthStatus("authenticated");
      } else {
        setLoginError(
          json.error ||
            "Username atau password tidak sesuai. Gunakan kredensial demo di bawah."
        );
      }
    } catch {
      setLoginError("Gagal menghubungi server autentikasi.");
    } finally {
      setSubmittingLogin(false);
    }
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    void authenticate(username.trim(), password);
  };

  const handleQuickDemo = () => {
    void authenticate("admin", "diruma2026");
  };

  const handleLogout = async () => {
    const result = await Swal.fire({
      title: "Keluar dari Panel Admin?",
      text: "Sesi admin Anda akan diakhiri dan Anda perlu login kembali untuk mengakses panel.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Ya, Keluar",
      cancelButtonText: "Batal",
      confirmButtonColor: "#1E6B43",
      cancelButtonColor: "#68776E",
      reverseButtons: true,
      customClass: {
        popup: "rounded-3xl",
        confirmButton: "rounded-full px-5 py-2.5 text-sm font-semibold",
        cancelButton: "rounded-full px-5 py-2.5 text-sm font-semibold",
      },
    });

    if (!result.isConfirmed) return;

    try {
      await fetch("/api/auth/admin", { method: "DELETE" });
    } catch {
      // ignore network error on logout
    }
    setAuthStatus("unauthenticated");

    await Swal.fire({
      title: "Berhasil Keluar",
      text: "Anda telah keluar dari Panel Admin Diruma.",
      icon: "success",
      timer: 1500,
      showConfirmButton: false,
      customClass: {
        popup: "rounded-3xl",
      },
    });
  };

  const filteredSearch = QUICK_SEARCH_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const totalAlerts = badges.lowStockCount + badges.pendingBookingsCount;

  if (!hydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7F5]">
        <div className="flex items-center gap-3 text-sm font-semibold text-[#46564C]">
          <Coffee className="h-5 w-5 animate-pulse text-[#1E6B43]" />
          <span>Memuat Panel Admin Diruma...</span>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7F5] px-4 py-10 text-[#142D20]">
        <div className="w-full max-w-md rounded-3xl border border-[#E3EAE5] bg-white p-6 shadow-md sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1E6B43] text-white">
              <Coffee className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#142D20]">
                Admin Panel Diruma
              </h1>
              <p className="text-xs text-[#5C6D63]">
                Diruma Coffee and Living • Management System
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-2xl border border-[#D4E4DA] bg-[#F3F8F5] p-3.5 text-xs text-[#46564C]">
            <p className="flex items-center gap-1.5 font-bold text-[#142D20]">
              <Lock className="h-3.5 w-3.5 text-[#1E6B43]" />
              Kredensial Demo Testing:
            </p>
            <p className="mt-1">
              Username:{" "}
              <code className="rounded bg-[#E2ECE5] px-1.5 py-0.5 font-bold text-[#142D20]">
                admin
              </code>{" "}
              • Password:{" "}
              <code className="rounded bg-[#E2ECE5] px-1.5 py-0.5 font-bold text-[#142D20]">
                diruma2026
              </code>
            </p>
          </div>

          <form onSubmit={handleLogin} className="mt-5 space-y-3.5">
            <div>
              <label
                htmlFor="admin-user"
                className="mb-1.5 block text-xs font-bold text-[#142D20]"
              >
                Username
              </label>
              <input
                id="admin-user"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] px-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                required
              />
            </div>

            <div>
              <label
                htmlFor="admin-pass"
                className="mb-1.5 block text-xs font-bold text-[#142D20]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="admin-pass"
                  type={showPass ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[48px] w-full rounded-xl border border-[#DCE5DF] bg-[#F8FAF8] pr-12 pl-3.5 text-base outline-none focus:border-[#1E6B43] focus:bg-white sm:text-sm"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass((p) => !p)}
                  aria-label="Toggle password"
                  className="absolute top-1/2 right-2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#5C6D63]"
                >
                  {showPass ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {loginError && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingLogin}
              className="flex min-h-[48px] w-full items-center justify-center rounded-full bg-[#1E6B43] text-sm font-bold text-white transition hover:bg-[#165334] disabled:opacity-60"
            >
              {submittingLogin ? "Memverifikasi..." : "Masuk ke Admin Panel"}
            </button>
          </form>

          <div className="mt-4 flex flex-col gap-2 border-t border-[#E6ECE7] pt-4">
            <button
              type="button"
              disabled={submittingLogin}
              onClick={handleQuickDemo}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-[#1E6B43]/30 bg-[#EDF5F0] text-xs font-bold text-[#1E6B43] transition hover:bg-[#DFECE4] disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              <span>Quick Access: Masuk Mode Demo Langsung</span>
            </button>

            <Link
              href="/"
              className="flex min-h-[44px] items-center justify-center gap-1.5 text-xs font-semibold text-[#5C6D63] hover:text-[#142D20]"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Kembali ke Halaman Utama</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F5F7F5] pb-[calc(5.75rem+env(safe-area-inset-bottom))] text-[#142D20] lg:flex lg:pb-0">
      {/* Desktop Collapsible Light Sidebar (Reference 1 + Reference 2) */}
      <aside
        className={`no-print hidden shrink-0 flex-col justify-between border-r border-[#E6ECE7] bg-white transition-all duration-300 lg:sticky lg:top-0 lg:flex lg:h-screen ${
          collapsed ? "w-[82px] px-3 py-5" : "w-[264px] px-4 py-5"
        }`}
      >
        <div className="flex flex-col">
          {/* Brand Row + Collapse Toggle (« / ») */}
          <div
            className={`flex items-center ${
              collapsed ? "flex-col gap-3" : "justify-between"
            } pb-5`}
          >
            <Link
              href="/admin"
              className="flex items-center gap-2.5 overflow-hidden"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#237A4B] to-[#134B2F] text-white shadow-xs">
                <Coffee className="h-5 w-5" />
              </span>
              {!collapsed && (
                <span className="truncate text-xl font-bold tracking-tight text-[#142D20]">
                  Diruma
                </span>
              )}
            </Link>

            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              title={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#E6ECE7] bg-[#F8FAF9] text-[#5C6D63] transition hover:border-[#1E6B43]/40 hover:text-[#142D20]"
            >
              {collapsed ? (
                <ChevronsRight className="h-4 w-4" />
              ) : (
                <ChevronsLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Outlet Switcher Box (Reference 1 "Stores / Capstore") */}
          <div className="relative border-y border-[#EEF2EF] py-3.5">
            <p
              className={`mb-2 text-[11px] font-medium text-[#7A8780] ${
                collapsed ? "text-center" : "px-1"
              }`}
            >
              Outlet
            </p>
            <button
              type="button"
              onClick={() => setStoreMenuOpen((o) => !o)}
              className={`flex w-full items-center rounded-2xl border border-[#E6ECE7] bg-[#FAFBFB] p-2 transition hover:border-[#1E6B43]/40 ${
                collapsed ? "justify-center gap-1" : "justify-between gap-2.5"
              }`}
            >
              <div className="flex items-center gap-2.5 overflow-hidden">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#247E4E] to-[#154F31] text-sm font-bold text-white shadow-xs">
                  D
                </span>
                {!collapsed && (
                  <div className="min-w-0 text-left">
                    <span className="block truncate text-xs font-bold text-[#142D20]">
                      Diruma Living
                    </span>
                    <span className="block truncate text-[10px] text-[#68776E]">
                      Purwokerto Timur
                    </span>
                  </div>
                )}
              </div>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#7A8780]" />
            </button>

            {storeMenuOpen && !collapsed && (
              <div className="mt-2 rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-3 text-[11px] text-[#46564C]">
                <p className="font-semibold text-[#142D20]">
                  Outlet Utama Aktif
                </p>
                <p className="mt-0.5">Jl. Kemuning Raya No. 18</p>
                <p className="mt-1 inline-flex items-center gap-1 font-medium text-[#1E6B43]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#1E6B43]" />
                  Buka • 09.00 – 21.00 WIB
                </p>
              </div>
            )}
          </div>

          {/* Section 1: General */}
          <div className="pt-4">
            {!collapsed && (
              <p className="mb-2 px-2.5 text-[11px] font-medium tracking-wider text-[#85928A] uppercase">
                Menu
              </p>
            )}
            <nav className="space-y-1">
              {ADMIN_NAV.map((item) => {
                const Icon = item.icon;
                const active =
                  item.href === "/admin"
                    ? pathname === "/admin"
                    : pathname.startsWith(item.href);
                const count = item.badgeKey ? badges[item.badgeKey] : 0;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className={`group relative flex min-h-[44px] items-center rounded-xl transition ${
                      collapsed
                        ? "justify-center px-2"
                        : "justify-between px-3"
                    } ${
                      active
                        ? "bg-[#EFF6F1] font-semibold text-[#142D20]"
                        : "font-medium text-[#5C6D63] hover:bg-[#F6F8F7] hover:text-[#142D20]"
                    }`}
                  >
                    {/* Left green active indicator bar (Donezo style) */}
                    {active && (
                      <span
                        aria-hidden="true"
                        className="absolute top-2 bottom-2 left-0 w-1 rounded-r-full bg-[#1E6B43]"
                      />
                    )}

                    <div className="flex items-center gap-3">
                      <Icon
                        className={`h-[18px] w-[18px] shrink-0 ${
                          active
                            ? "text-[#1E6B43]"
                            : "text-[#6D7C73] group-hover:text-[#142D20]"
                        }`}
                      />
                      {!collapsed && (
                        <span className="truncate text-[13px]">
                          {item.label}
                        </span>
                      )}
                    </div>

                    {/* Count Badge (Expanded: rounded square badge; Collapsed: dot) */}
                    {count > 0 &&
                      (collapsed ? (
                        <span
                          aria-label={`${count} notifikasi`}
                          className="absolute top-2.5 right-2 h-2 w-2 rounded-full bg-[#1E6B43]"
                        />
                      ) : (
                        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-[#DCE5DF] bg-white px-1.5 text-[11px] font-bold text-[#1E6B43]">
                          {count}
                        </span>
                      ))}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Section 2: General / Tools */}
          <div className="mt-4 border-t border-[#EEF2EF] pt-4">
            {!collapsed && (
              <p className="mb-2 px-2.5 text-[11px] font-medium tracking-wider text-[#85928A] uppercase">
                General
              </p>
            )}
            <div className="space-y-1">
              <Link
                href="/"
                title={collapsed ? "Website Tamu" : undefined}
                className={`flex min-h-[42px] items-center gap-3 rounded-xl text-[13px] font-medium text-[#5C6D63] transition hover:bg-[#F6F8F7] hover:text-[#142D20] ${
                  collapsed ? "justify-center px-2" : "px-3"
                }`}
              >
                <ExternalLink className="h-[18px] w-[18px] shrink-0 text-[#6D7C73]" />
                {!collapsed && <span>Website Tamu</span>}
              </Link>
              <button
                type="button"
                onClick={handleLogout}
                title={collapsed ? "Keluar" : undefined}
                className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl text-[13px] font-medium text-[#B84A39] transition hover:bg-red-50 ${
                  collapsed ? "justify-center px-2" : "px-3"
                }`}
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                {!collapsed && <span>Keluar</span>}
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Dark Emerald Quick-Action Card (Donezo style) */}
        {!collapsed && (
          <div className="mt-4 overflow-hidden rounded-2xl bg-gradient-to-br from-[#0B2618] via-[#134029] to-[#081C11] p-4 text-white shadow-sm">
            <p className="text-xs font-semibold text-[#9FE0B3]">
              Operasional Harian
            </p>
            <p className="mt-1 text-sm font-bold leading-snug">
              Mode Kasir POS Cepat
            </p>
            <Link
              href="/admin/pos"
              className="mt-3 inline-flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full bg-[#1E6B43] px-3 text-xs font-semibold text-white transition hover:bg-[#257F50]"
            >
              <span>Buka Kasir</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Desktop Top Utility Bar (Donezo style: Search + Notifications + Profile) */}
        <header className="no-print sticky top-0 z-30 hidden h-[72px] items-center justify-between border-b border-[#E6ECE7] bg-[#F5F7F5]/90 px-6 backdrop-blur-md lg:flex lg:px-8">
          {/* Quick Search Bar */}
          <div className="relative w-80">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#7A8780]" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && filteredSearch[0]) {
                  router.push(filteredSearch[0].href);
                  setSearchFocused(false);
                }
              }}
              placeholder="Cari fitur admin..."
              className="h-11 w-full rounded-full border border-[#E3EAE5] bg-white pr-14 pl-10 text-sm text-[#142D20] placeholder-[#8A978F] outline-none transition focus:border-[#1E6B43]"
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 rounded-md border border-[#E3EAE5] bg-[#F6F8F6] px-1.5 py-0.5 text-[10px] font-semibold text-[#68776E]">
              ⌘K
            </span>

            {searchFocused && (
              <div className="absolute top-13 left-0 z-50 w-full rounded-2xl border border-[#E3EAE5] bg-white p-2 shadow-xl">
                {filteredSearch.length === 0 ? (
                  <p className="px-3 py-2 text-xs text-[#7A8780]">
                    Tidak ditemukan
                  </p>
                ) : (
                  filteredSearch.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      className="flex items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[#142D20] hover:bg-[#EFF6F1]"
                    >
                      <span>{item.label}</span>
                      <span className="text-[10px] font-semibold text-[#1E6B43]">
                        {item.tag}
                      </span>
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Right Utility Actions & Admin Profile */}
          <div className="flex items-center gap-3">
            <Link
              href="/admin/meeting-room"
              aria-label="Jadwal Meeting Room"
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E3EAE5] bg-white text-[#46564C] transition hover:border-[#1E6B43]/40 hover:text-[#142D20]"
            >
              <Mail className="h-4 w-4" />
              {badges.pendingBookingsCount > 0 && (
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#1E6B43]" />
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifikasi sistem"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#E3EAE5] bg-white text-[#46564C] transition hover:border-[#1E6B43]/40 hover:text-[#142D20]"
              >
                <Bell className="h-4 w-4" />
                {totalAlerts > 0 && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-50 mt-2 w-72 rounded-2xl border border-[#E3EAE5] bg-white p-3.5 shadow-xl">
                  <p className="text-xs font-bold text-[#142D20]">
                    Ringkasan Perhatian
                  </p>
                  <div className="mt-2.5 space-y-2 text-xs">
                    <Link
                      href="/admin/inventory"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between rounded-xl bg-[#F6F8F6] px-3 py-2 hover:bg-[#EAF2EC]"
                    >
                      <span className="text-[#46564C]">Stok Menipis</span>
                      <span className="font-bold text-[#1E6B43]">
                        {badges.lowStockCount} item
                      </span>
                    </Link>
                    <Link
                      href="/admin/meeting-room"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between rounded-xl bg-[#F6F8F6] px-3 py-2 hover:bg-[#EAF2EC]"
                    >
                      <span className="text-[#46564C]">Booking Pending</span>
                      <span className="font-bold text-[#1E6B43]">
                        {badges.pendingBookingsCount} jadwal
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5 rounded-full border border-[#E3EAE5] bg-white py-1.5 pr-4 pl-1.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#237A4B] to-[#134B2F] text-xs font-bold text-white">
                AD
              </span>
              <div className="leading-tight">
                <span className="block text-xs font-bold text-[#142D20]">
                  Admin Diruma
                </span>
                <span className="block text-[10px] text-[#68776E]">
                  Purwokerto Timur
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile & Tablet Top Bar (iOS / Android / iPad) */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-[#E3EAE5] bg-white/95 px-4 pt-[env(safe-area-inset-top)] backdrop-blur-md lg:hidden">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#237A4B] to-[#134B2F] text-white">
              <Coffee className="h-4 w-4" />
            </span>
            <div>
              <span className="block text-base font-bold text-[#142D20]">
                Diruma Admin
              </span>
              <span className="block text-[10px] text-[#5C6D63]">
                Coffee &amp; Living POS
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                aria-label="Notifikasi sistem"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5DF] bg-[#F8FAF8] text-[#142D20]"
              >
                <Bell className="h-4 w-4" />
                {totalAlerts > 0 && (
                  <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-amber-500" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border border-[#E3EAE5] bg-white p-3.5 shadow-xl">
                  <p className="text-xs font-bold text-[#142D20]">
                    Ringkasan Perhatian
                  </p>
                  <div className="mt-2.5 space-y-2 text-xs">
                    <Link
                      href="/admin/inventory"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between rounded-xl bg-[#F6F8F6] px-3 py-2.5 hover:bg-[#EAF2EC]"
                    >
                      <span className="text-[#46564C]">Stok Menipis</span>
                      <span className="font-bold text-[#1E6B43]">
                        {badges.lowStockCount} item
                      </span>
                    </Link>
                    <Link
                      href="/admin/meeting-room"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-center justify-between rounded-xl bg-[#F6F8F6] px-3 py-2.5 hover:bg-[#EAF2EC]"
                    >
                      <span className="text-[#46564C]">Booking Pending</span>
                      <span className="font-bold text-[#1E6B43]">
                        {badges.pendingBookingsCount} jadwal
                      </span>
                    </Link>
                  </div>
                </div>
              )}
            </div>
            <Link
              href="/"
              className="inline-flex h-10 items-center gap-1 rounded-full border border-[#DCE5DF] bg-[#F8FAF8] px-3 text-xs font-semibold text-[#142D20]"
            >
              <ExternalLink className="h-3.5 w-3.5 text-[#1E6B43]" />
              <span>Web</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              aria-label="Keluar"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#DCE5DF] bg-[#F8FAF8] text-[#B84A39]"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1380px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile & Tablet Bottom Navigation Bar (iOS Safe-Area Ready) */}
      <nav
        aria-label="Navigasi Admin Mobile"
        className="no-print fixed inset-x-0 bottom-0 z-40 border-t border-[#E3EAE5] bg-white/95 px-2 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/admin"
                ? pathname === "/admin"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-2xl text-[10px] font-bold transition ${
                  active
                    ? "bg-[#1E6B43] text-white"
                    : "text-[#5C6D63] active:bg-[#EDF3EE]"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${active ? "text-white" : "text-[#5C6D63]"}`}
                />
                <span>{item.shortLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
