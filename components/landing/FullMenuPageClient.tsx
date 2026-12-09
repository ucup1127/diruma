"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  Search,
  Heart,
  Coffee,
  CupSoda,
  UtensilsCrossed,
  Croissant,
  LayoutGrid,
  X,
  CheckCircle2,
  XCircle,
} from "lucide-react";
import { MENU_CATEGORIES, formatIDR } from "@/lib/utils";
import { Navbar } from "./Navbar";
import type { MenuItemDTO } from "./MenuShowcase";

const FILTER_TABS = ["Semua", ...MENU_CATEGORIES] as const;

const CATEGORY_ICONS: Record<string, typeof Coffee> = {
  Semua: LayoutGrid,
  "Signature Coffee": Coffee,
  "Non-Coffee": CupSoda,
  "Main Course": UtensilsCrossed,
  "Pastry & Snacks": Croissant,
};

export function FullMenuPageClient() {
  const [menus, setMenus] = useState<MenuItemDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [query, setQuery] = useState("");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [favorites, setFavorites] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<MenuItemDTO | null>(null);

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
    const q = query.trim().toLowerCase();
    return menus.filter((item) => {
      const matchCat =
        activeCategory === "Semua" || item.category === activeCategory;
      const matchQuery =
        !q ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q);
      const matchFav = !onlyFavorites || Boolean(favorites[item.id]);
      return matchCat && matchQuery && matchFav;
    });
  }, [menus, activeCategory, query, onlyFavorites, favorites]);

  const toggleFavorite = (id: string) => {
    setFavorites((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="min-h-screen bg-[#F6F8F6] pt-16 pb-28 text-[#16201A] sm:pt-20 md:pb-16">
      <Navbar forceLight />

      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-7xl px-4 pt-4 sm:px-8 lg:px-12"
      >
        {/* Top Back + Page Heading */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Link
              href="/"
              className="inline-flex min-h-[36px] items-center gap-1.5 text-xs font-semibold text-[#1E6B43] transition hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Kembali ke Beranda</span>
            </Link>
            <h1
              className="mt-2 text-3xl font-normal tracking-tight text-[#142D20] sm:text-4xl"
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
            >
              Semua Menu{" "}
              <span className="italic text-[#1E6B43]">Diruma</span>
            </h1>
            <p className="mt-1.5 max-w-xl text-sm text-[#58675E]">
              Racikan kopi signature Nusantara, minuman non-kopi segar,
              makanan utama, hingga pastry hangat.
            </p>
          </div>

          {/* Search & Favorite Filter */}
          <div className="flex items-center gap-2 sm:w-auto">
            <div className="relative flex-1 sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-[#6B7B72]" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari menu favorit..."
                className="min-h-[48px] w-full rounded-full border border-[#DCE5DF] bg-white pr-4 pl-11 text-base text-[#16201A] placeholder-[#829188] shadow-xs outline-none transition focus:border-[#1E6B43] sm:text-sm"
              />
            </div>
            <button
              type="button"
              onClick={() => setOnlyFavorites((prev) => !prev)}
              aria-label="Filter menu favorit"
              aria-pressed={onlyFavorites}
              className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition active:scale-95 ${
                onlyFavorites
                  ? "border-[#1E6B43] bg-[#1E6B43] text-white shadow-sm"
                  : "border-[#DCE5DF] bg-white text-[#58675E] hover:border-[#1E6B43]/40"
              }`}
            >
              <Heart
                className={`h-5 w-5 ${onlyFavorites ? "fill-white" : ""}`}
              />
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="no-scrollbar mt-5 flex snap-x gap-2.5 overflow-x-auto pb-2">
          {FILTER_TABS.map((category) => {
            const active = activeCategory === category;
            const Icon = CATEGORY_ICONS[category] ?? Coffee;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setActiveCategory(category)}
                className={`inline-flex min-h-[44px] shrink-0 snap-start items-center gap-2 rounded-full px-4 text-xs font-semibold transition-all active:scale-95 sm:text-sm ${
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

        {/* Full Menu Grid (2-col on Android, 3-4 col on larger screens) */}
        {loading ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="h-56 animate-pulse rounded-3xl border border-[#E3EAE5] bg-white sm:h-64"
              />
            ))}
          </div>
        ) : filteredMenus.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-[#D3DFD6] bg-white p-10 text-center">
            <Coffee className="mx-auto h-10 w-10 text-[#1E6B43]" />
            <p className="mt-3 text-base font-semibold text-[#16201A]">
              Menu belum ditemukan
            </p>
            <p className="mt-1 text-sm text-[#66766D]">
              Coba ubah kategori, filter favorit, atau kata kunci pencarian.
            </p>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
            {filteredMenus.map((item, idx) => {
              const isFav = Boolean(favorites[item.id]);
              return (
                <motion.article
                  key={item.id}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.06 }}
                  transition={{
                    duration: 0.35,
                    delay: Math.min(idx * 0.03, 0.18),
                    ease: [0.22, 1, 0.36, 1],
                  }}
                  onClick={() => setSelectedItem(item)}
                  className="group flex cursor-pointer flex-col justify-between rounded-3xl border border-[#E6ECE7] bg-white p-3 shadow-[0_4px_18px_rgba(16,38,25,0.04)] transition hover:-translate-y-0.5 hover:border-[#1E6B43]/35 hover:shadow-[0_10px_28px_rgba(16,38,25,0.08)] sm:p-4"
                >
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(item.id);
                        }}
                        aria-label={
                          isFav
                            ? `Hapus ${item.name} dari favorit`
                            : `Simpan ${item.name} ke favorit`
                        }
                        className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#7C8B82] transition hover:bg-[#F1F5F2] active:scale-90"
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isFav
                              ? "fill-[#1E6B43] text-[#1E6B43]"
                              : "text-[#7C8B82]"
                          }`}
                        />
                      </button>

                      <span className="rounded-full bg-[#F1F5F2] px-2 py-0.5 text-[10px] font-medium text-[#46564C]">
                        {item.category.replace(" & Snacks", "")}
                      </span>
                    </div>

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

                    <h2 className="mt-3 line-clamp-1 text-sm font-semibold text-[#16201A] sm:text-[15px]">
                      {item.name}
                    </h2>
                    <p className="mt-0.5 line-clamp-2 hidden text-xs leading-relaxed text-[#66766D] sm:block">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-2.5 flex items-center justify-between gap-2">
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
      </motion.main>

      {/* Android-Friendly Item Detail Sheet / Modal */}
      <AnimatePresence>
        {selectedItem && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedItem(null)}
            className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md overflow-hidden rounded-t-3xl bg-white p-5 pb-8 shadow-2xl sm:rounded-3xl sm:p-6"
            >
              <div className="mb-3 flex items-center justify-between">
                <span className="rounded-full bg-[#EDF3EE] px-3 py-1 text-xs font-semibold text-[#1E6B43]">
                  {selectedItem.category}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  aria-label="Tutup detail menu"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#F3F6F4] text-[#46564C]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl bg-[#F4F7F4]">
                <Image
                  src={selectedItem.imageUrl}
                  alt={selectedItem.name}
                  width={800}
                  height={500}
                  className="h-full w-full object-cover"
                />
              </div>

              <div className="mt-4 flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-[#142D20]">
                  {selectedItem.name}
                </h3>
                <span className="shrink-0 text-lg font-extrabold text-[#1E6B43]">
                  {formatIDR(selectedItem.price)}
                </span>
              </div>

              <p className="mt-2 text-sm leading-relaxed text-[#58675E]">
                {selectedItem.description}
              </p>

              <div className="mt-5 flex items-center justify-between border-t border-[#E6ECE7] pt-4">
                {selectedItem.isAvailable ? (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E6B43]">
                    <CheckCircle2 className="h-4 w-4" />
                    Tersedia di Bar &amp; Dapur Diruma
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C8B82]">
                    <XCircle className="h-4 w-4" />
                    Sedang Habis
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="inline-flex min-h-[42px] items-center rounded-full bg-[#1E6B43] px-5 text-xs font-semibold text-white"
                >
                  Tutup
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
