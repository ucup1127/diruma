"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  Heart,
  ArrowRight,
  Coffee,
  CupSoda,
  UtensilsCrossed,
  Croissant,
  LayoutGrid,
} from "lucide-react";
import { MENU_CATEGORIES, formatIDR } from "@/lib/utils";

export interface MenuItemDTO {
  id: string;
  name: string;
  category: string;
  price: number;
  description: string;
  imageUrl: string;
  isAvailable: boolean;
  stock: number;
}

const FILTER_TABS = ["Semua", ...MENU_CATEGORIES] as const;

const CATEGORY_ICONS: Record<string, typeof Coffee> = {
  Semua: LayoutGrid,
  "Signature Coffee": Coffee,
  "Non-Coffee": CupSoda,
  "Main Course": UtensilsCrossed,
  "Pastry & Snacks": Croissant,
};

const MAX_HOME_ITEMS = 4;

export function MenuShowcase() {
  const [menus, setMenus] = useState<MenuItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    async function loadMenus() {
      try {
        const res = await fetch("/api/menu", { cache: "no-store" });
        const json = await res.json();
        if (!cancelled && Array.isArray(json.data)) {
          setMenus(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch menus:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadMenus();
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredMenus = useMemo(() => {
    return menus.filter((item) => {
      return activeCategory === "Semua" || item.category === activeCategory;
    });
  }, [menus, activeCategory]);

  const previewMenus = useMemo(
    () => filteredMenus.slice(0, MAX_HOME_ITEMS),
    [filteredMenus]
  );

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="menu"
      className="scroll-mt-16 border-t border-[#E5ECE7] bg-[#F6F8F6] py-12 text-[#16201A] sm:scroll-mt-20 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        {/* Top Title + "Lihat Semua" Action Link */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="flex items-end justify-between gap-4"
        >
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-[#1E6B43] uppercase">
              Menu Pilihan
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#16201A] sm:text-3xl">
              Menu Populer
            </h2>
          </div>

          <Link
            href="/menu"
            className="inline-flex min-h-[40px] items-center gap-1 text-sm font-medium text-[#66766D] transition hover:text-[#1E6B43]"
          >
            <span>Lihat semua</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </motion.div>

        {/* Category Filter Pills (Reference 2 style with icons & active indicator) */}
        <div className="no-scrollbar mt-5 flex snap-x gap-2.5 overflow-x-auto pb-2">
          {FILTER_TABS.map((category) => {
            const active = activeCategory === category;
            const Icon = CATEGORY_ICONS[category] ?? Coffee;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`relative inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full px-4 text-xs font-semibold transition-all active:scale-95 sm:text-sm ${
                  active
                    ? "bg-[#1E6B43] text-white shadow-[0_6px_16px_rgba(30,107,67,0.22)]"
                    : "border border-[#E3EAE5] bg-white text-[#46564C] hover:border-[#1E6B43]/40 hover:text-[#16201A]"
                }`}
              >
                <span
                  className={`flex h-6 w-6 items-center justify-center rounded-full ${
                    active
                      ? "bg-white/20 text-white"
                      : "bg-[#EDF3EE] text-[#1E6B43]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                </span>
                <span>{category}</span>
              </button>
            );
          })}
        </div>

        {/* Featured Dark Promo Banner (Inspired by Reference 2) */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.08 }}
          transition={{ duration: 0.45, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
        >
          <Link
            href="/menu"
            className="group relative mt-4 flex items-center justify-between overflow-hidden rounded-3xl bg-gradient-to-r from-[#102218] via-[#152E21] to-[#0D1A13] px-5 py-4 text-white shadow-[0_10px_28px_rgba(16,38,25,0.14)] transition hover:brightness-105 sm:px-8 sm:py-6"
          >
            <div className="flex items-center gap-4 sm:gap-6">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl bg-white/5 p-1 sm:h-20 sm:w-20">
                <Image
                  src="/images/diruma-tetangga.png"
                  alt="Signature Coffee Diruma"
                  width={760}
                  height={920}
                  className="h-full w-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#2E7D54]/40 px-2.5 py-0.5 text-[10px] font-semibold tracking-wider text-[#B6ECCB] uppercase">
                  Curated Daily
                </span>
                <h3 className="mt-1 text-base font-semibold tracking-tight text-white sm:text-xl">
                  Jelajahi Semua Racikan Diruma
                </h3>
                <p className="mt-0.5 text-xs text-white/65 sm:text-sm">
                  Kopi susu signature, matcha otentik, pasta, hingga pastry hangat.
                </p>
              </div>
            </div>

            <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition group-hover:bg-[#1E6B43] sm:inline-flex">
              <ArrowRight className="h-4 w-4" />
            </span>
          </Link>
        </motion.div>

        {/* 2-Column Mobile / 4-Column Desktop Preview Grid (Max 4 items on Homepage) */}
        {loading ? (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-3xl border border-[#E3EAE5] bg-white sm:h-64"
              />
            ))}
          </div>
        ) : previewMenus.length === 0 ? (
          <div className="mt-6 rounded-3xl border border-dashed border-[#D3DFD6] bg-white p-10 text-center">
            <Coffee className="mx-auto h-10 w-10 text-[#1E6B43]" />
            <p className="mt-3 text-base font-semibold text-[#16201A]">
              Menu kategori ini belum tersedia
            </p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            {previewMenus.map((item, idx) => {
              const isFav = Boolean(favorites[item.id]);
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.1 }}
                  transition={{ duration: 0.25, delay: idx * 0.04 }}
                  className="group flex flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-3 shadow-[0_4px_18px_rgba(16,38,25,0.04)] transition hover:-translate-y-0.5 hover:border-[#1E6B43]/35 hover:shadow-[0_10px_28px_rgba(16,38,25,0.08)] sm:p-4"
                >
                  <div>
                    {/* Card Top Action Bar */}
                    <div className="mb-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => toggleFavorite(item.id)}
                        aria-label={
                          isFav
                            ? `Hapus ${item.name} dari favorit`
                            : `Simpan ${item.name} ke favorit`
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#7C8B82] transition hover:bg-[#F1F5F2] active:scale-90"
                      >
                        <Heart
                          className={`h-4 w-4 transition-colors ${
                            isFav
                              ? "fill-[#1E6B43] text-[#1E6B43]"
                              : "text-[#7C8B82]"
                          }`}
                        />
                      </button>

                      {!item.isAvailable && (
                        <span className="rounded-full bg-[#F1F3F2] px-2 py-0.5 text-[10px] font-semibold text-[#6B7770]">
                          Habis
                        </span>
                      )}
                    </div>

                    {/* Clean Product Image */}
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#F4F7F4]">
                      <Image
                        src={item.imageUrl}
                        alt={item.name}
                        width={600}
                        height={450}
                        className={`h-full w-full object-cover transition duration-500 group-hover:scale-105 ${
                          !item.isAvailable ? "grayscale opacity-65" : ""
                        }`}
                      />
                    </div>

                    <h3 className="mt-3 line-clamp-1 text-sm font-semibold text-[#16201A] sm:text-[15px]">
                      {item.name}
                    </h3>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#1E6B43] sm:text-base">
                      {formatIDR(item.price)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#6B7B72]">
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          item.isAvailable ? "bg-[#228B54]" : "bg-[#9CA7A0]"
                        }`}
                      />
                      <span>{item.isAvailable ? "Tersedia" : "Habis"}</span>
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}

        {/* Primary Action Button -> Dedicated /menu Page */}
        <div className="mt-8 flex justify-center">
          <Link
            href="/menu"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1E6B43] px-7 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(30,107,67,0.24)] transition hover:bg-[#175635] active:scale-[0.98]"
          >
            <span>
              Lihat Semua Menu{menus.length > 0 ? ` (${menus.length})` : ""}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
