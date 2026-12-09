"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  Armchair,
  Coffee,
  Calendar,
  MapPin,
} from "lucide-react";

const NAV_LINKS = [
  { label: "Beranda", href: "/#beranda" },
  { label: "Tentang", href: "/#tentang" },
  { label: "Menu", href: "/menu" },
  { label: "Meeting Room", href: "/booking" },
  { label: "Lokasi", href: "/#lokasi" },
];

interface NavbarProps {
  forceLight?: boolean;
}

export function Navbar({ forceLight = false }: NavbarProps) {
  const pathname = usePathname();
  const [scrollState, setScrollState] = useState<"top" | "hero" | "light">(
    "top"
  );
  const [activeTab, setActiveTab] = useState<string>("beranda");

  useEffect(() => {
    if (forceLight) {
      return;
    }

    const onScroll = () => {
      const y = window.scrollY;
      const heroEl = document.getElementById("beranda");
      const heroBottom = heroEl ? heroEl.offsetHeight - 72 : 580;

      if (y < 24) {
        setScrollState("top");
      } else if (y < heroBottom) {
        setScrollState("hero");
      } else {
        setScrollState("light");
      }

      // Sync active floating dock indicator with scroll section on homepage
      if (pathname === "/") {
        const tentang = document.getElementById("tentang");
        const meeting = document.getElementById("meeting-room");
        const lokasi = document.getElementById("lokasi");
        const offset = y + 240;

        if (lokasi && offset >= lokasi.offsetTop) {
          setActiveTab("lokasi");
        } else if (meeting && offset >= meeting.offsetTop) {
          setActiveTab("booking");
        } else if (tentang && offset >= tentang.offsetTop) {
          setActiveTab("ruang");
        } else {
          setActiveTab("beranda");
        }
      }
    };

    const rafId = window.requestAnimationFrame(onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
    };
  }, [forceLight, pathname]);

  const currentTab =
    pathname === "/menu"
      ? "menu"
      : pathname === "/booking"
        ? "booking"
        : activeTab;
  const isLight = forceLight || scrollState === "light";

  const headerSurfaceClass = isLight
    ? "border-[#E3EAE5] bg-white/92 text-[#16201A] shadow-xs backdrop-blur-md"
    : scrollState === "hero"
      ? "border-white/10 bg-[#140C08]/80 text-[#FAF8F5] backdrop-blur-md"
      : "border-transparent bg-transparent text-[#FAF8F5]";

  return (
    <>
      <header
        className={`fixed inset-x-0 top-0 z-40 border-b transition-all duration-300 ${headerSurfaceClass}`}
      >
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:h-16 sm:px-8 lg:px-12">
          {/* Editorial Brand Mark */}
          <Link
            href="/#beranda"
            className="flex min-h-[44px] items-baseline gap-2"
          >
            <span
              className={`text-2xl font-medium tracking-tight sm:text-[26px] ${
                isLight ? "text-[#142D20]" : "text-[#FAF8F5]"
              }`}
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
            >
              Diruma
            </span>
            <span
              className={`hidden text-[10px] font-medium tracking-[0.22em] uppercase sm:inline-block ${
                isLight ? "text-[#5C6E63]" : "text-white/55"
              }`}
            >
              Coffee &amp; Living
            </span>
          </Link>

          {/* Desktop Minimal Navigation */}
          <nav className="hidden items-center gap-1 md:flex lg:gap-2">
            {NAV_LINKS.map((item) => {
              const isRouteActive =
                (item.href === "/menu" && pathname === "/menu") ||
                (item.href === "/booking" && pathname === "/booking");
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`inline-flex min-h-[40px] items-center rounded-full px-3.5 text-[13px] font-medium tracking-wide transition-colors ${
                    isRouteActive
                      ? "bg-[#1E6B43] text-white"
                      : isLight
                        ? "text-[#4D5E53] hover:bg-[#EDF3EE] hover:text-[#142D20]"
                        : "text-white/75 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Android / Mobile Floating Pill Navigation Dock */}
      <nav
        aria-label="Navigasi cepat mobile"
        className="fixed bottom-4 left-1/2 z-50 w-[calc(100%-2rem)] max-w-[332px] -translate-x-1/2 pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <div className="flex items-center justify-between rounded-full border border-white/85 bg-white/88 px-2 py-1.5 shadow-[0_14px_38px_rgba(16,38,25,0.18)] backdrop-blur-xl">
          {/* 1. Beranda */}
          <Link
            href="/#beranda"
            aria-label="Beranda"
            onClick={() => setActiveTab("beranda")}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${
              currentTab === "beranda"
                ? "bg-white text-[#142D20] shadow-[0_2px_10px_rgba(16,38,25,0.1)]"
                : "text-[#58675E] hover:text-[#142D20]"
            }`}
          >
            <Home
              className="h-5 w-5"
              strokeWidth={currentTab === "beranda" ? 2.3 : 1.8}
            />
          </Link>

          {/* 2. Ruang */}
          <Link
            href="/#tentang"
            aria-label="Tentang & Ruang"
            onClick={() => setActiveTab("ruang")}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${
              currentTab === "ruang"
                ? "bg-white text-[#142D20] shadow-[0_2px_10px_rgba(16,38,25,0.1)]"
                : "text-[#58675E] hover:text-[#142D20]"
            }`}
          >
            <Armchair
              className="h-5 w-5"
              strokeWidth={currentTab === "ruang" ? 2.3 : 1.8}
            />
          </Link>

          {/* 3. Center Prominent Green Action Circle -> Menu Page */}
          <Link
            href="/menu"
            aria-label="Halaman Menu"
            onClick={() => setActiveTab("menu")}
            className="flex h-12 w-12 items-center justify-center rounded-full bg-gradient-to-b from-[#257B4E] to-[#185A37] text-white shadow-[0_8px_20px_rgba(24,90,55,0.38)] transition-transform active:scale-90"
          >
            <Coffee className="h-5 w-5" strokeWidth={2.2} />
          </Link>

          {/* 4. Booking Meeting Room Page */}
          <Link
            href="/booking"
            aria-label="Booking Meeting Room"
            onClick={() => setActiveTab("booking")}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${
              currentTab === "booking"
                ? "bg-white text-[#142D20] shadow-[0_2px_10px_rgba(16,38,25,0.1)]"
                : "text-[#58675E] hover:text-[#142D20]"
            }`}
          >
            <Calendar
              className="h-5 w-5"
              strokeWidth={currentTab === "booking" ? 2.3 : 1.8}
            />
          </Link>

          {/* 5. Lokasi */}
          <Link
            href="/#lokasi"
            aria-label="Lokasi Diruma"
            onClick={() => setActiveTab("lokasi")}
            className={`flex h-11 w-11 items-center justify-center rounded-full transition-all active:scale-90 ${
              currentTab === "lokasi"
                ? "bg-white text-[#142D20] shadow-[0_2px_10px_rgba(16,38,25,0.1)]"
                : "text-[#58675E] hover:text-[#142D20]"
            }`}
          >
            <MapPin
              className="h-5 w-5"
              strokeWidth={currentTab === "lokasi" ? 2.3 : 1.8}
            />
          </Link>
        </div>
      </nav>
    </>
  );
}
