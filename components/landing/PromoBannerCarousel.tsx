"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";

export interface PromoBannerItem {
  id: string;
  tag: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  href: string;
}

/**
 * 5 slot banner promo. Untuk mengganti gambar promo, cukup ubah `imageUrl`
 * (misalnya ke `/images/promo-1.jpg` ... `/images/promo-5.jpg`).
 */
const PROMO_BANNERS: PromoBannerItem[] = [
  {
    id: "promo-1",
    tag: "Promo 01 • Morning Pair",
    title: "Es Kopi Gula Aren + Croissant",
    subtitle: "Hemat setiap pagi pukul 09.00 – 12.00 WIB",
    imageUrl:
      "https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1600&q=85",
    href: "/menu",
  },
  {
    id: "promo-2",
    tag: "Promo 02 • Signature Series",
    title: "Coba Diruma Mertua & Mantan",
    subtitle: "Varian Es Kopi Klepon dan Vanilla Hazelnut",
    imageUrl:
      "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=1600&q=85",
    href: "/menu",
  },
  {
    id: "promo-3",
    tag: "Promo 03 • Freshly Baked",
    title: "French Butter Croissant Hangat",
    subtitle: "Dipanggang setiap pagi, renyah berlapis",
    imageUrl:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=1600&q=85",
    href: "/menu",
  },
  {
    id: "promo-4",
    tag: "Promo 04 • Ruang Rapat",
    title: "Paket Meeting Room Mulai Rp 200rb",
    subtitle: "Kapasitas 10 kursi, Smart TV 55\", & Wi-Fi 150 Mbps",
    imageUrl:
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1600&q=85",
    href: "/booking",
  },
  {
    id: "promo-5",
    tag: "Promo 05 • Nusantara Brew",
    title: "Single Origin V60 Pilihan",
    subtitle: "Gayo, Flores, & Ciwidey seduhan manual harian",
    imageUrl:
      "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1600&q=85",
    href: "/menu",
  },
];

const AUTO_SLIDE_MS = 4200;

export function PromoBannerCarousel() {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const resumeTimerRef = useRef<number | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const scrollToSlide = useCallback((index: number, instant = false) => {
    const track = trackRef.current;
    if (!track) return;
    const total = PROMO_BANNERS.length;
    const clamped = ((index % total) + total) % total;
    const targetLeft = clamped * track.clientWidth;
    track.scrollTo({
      left: targetLeft,
      behavior: instant ? "auto" : "smooth",
    });
    setActiveIndex(clamped);
  }, []);

  const pauseTemporarily = useCallback(() => {
    setIsPaused(true);
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
    }
    resumeTimerRef.current = window.setTimeout(() => {
      setIsPaused(false);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (resumeTimerRef.current !== null) {
        window.clearTimeout(resumeTimerRef.current);
      }
    };
  }, []);

  // Auto-slide timer
  useEffect(() => {
    if (isPaused) return;
    const id = window.setInterval(() => {
      scrollToSlide((activeIndex + 1) % PROMO_BANNERS.length);
    }, AUTO_SLIDE_MS);
    return () => window.clearInterval(id);
  }, [activeIndex, isPaused, scrollToSlide]);

  // Keep current slide aligned on viewport resize
  useEffect(() => {
    const onResize = () => {
      const track = trackRef.current;
      if (!track) return;
      track.scrollTo({
        left: activeIndex * track.clientWidth,
        behavior: "auto",
      });
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [activeIndex]);

  // Sync active indicator dot when user manually scrolls/swipes horizontally
  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const idx = Math.round(track.scrollLeft / track.clientWidth);
    const clamped = Math.max(0, Math.min(PROMO_BANNERS.length - 1, idx));
    if (clamped !== activeIndex) {
      setActiveIndex(clamped);
    }
  };

  return (
    <section
      aria-label="Banner Promo Diruma"
      className="border-b border-[#E5ECE7] bg-white py-6 sm:py-9"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.08 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12"
      >
        {/* Header Row */}
        <div className="mb-3.5 flex items-center justify-between gap-4 sm:mb-4">
          <div className="flex items-center gap-2.5">
            <span className="h-2 w-2 rounded-full bg-[#1E6B43]" />
            <h2 className="text-sm font-bold tracking-wide text-[#142D20] uppercase sm:text-base">
              Promo &amp; Sorotan Hari Ini
            </h2>
          </div>

          <div className="hidden items-center gap-2 sm:flex">
            <button
              type="button"
              onClick={() => {
                pauseTemporarily();
                scrollToSlide(activeIndex - 1);
              }}
              aria-label="Promo sebelumnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE5DF] bg-[#F8FAF8] text-[#142D20] transition hover:border-[#1E6B43] hover:bg-[#EAF2EC]"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                pauseTemporarily();
                scrollToSlide(activeIndex + 1);
              }}
              aria-label="Promo berikutnya"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#DCE5DF] bg-[#F8FAF8] text-[#142D20] transition hover:border-[#1E6B43] hover:bg-[#EAF2EC]"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Full-Width Single-Slide Scrollable & Auto-Sliding Container */}
        <div className="relative overflow-hidden rounded-3xl border border-[#E3EAE5] bg-[#142D20] shadow-[0_10px_28px_rgba(16,38,25,0.08)]">
          <div
            ref={trackRef}
            onScroll={handleScroll}
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={pauseTemporarily}
            onWheel={pauseTemporarily}
            className="no-scrollbar flex w-full snap-x snap-mandatory overflow-x-auto"
          >
            {PROMO_BANNERS.map((banner, idx) => (
              <Link
                key={banner.id}
                href={banner.href}
                className="group relative h-[200px] w-full min-w-full shrink-0 snap-start snap-always overflow-hidden sm:h-[300px] lg:h-[360px] xl:h-[400px]"
              >
                <Image
                  src={banner.imageUrl}
                  alt={banner.title}
                  width={1600}
                  height={720}
                  priority={idx === 0}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0D1E15]/85 via-[#0D1E15]/25 to-transparent"
                />

                <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 sm:inset-x-8 sm:bottom-7">
                  <div className="min-w-0">
                    <span className="inline-block rounded-full bg-[#1E6B43]/95 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-white uppercase backdrop-blur-xs sm:text-[11px]">
                      {banner.tag}
                    </span>
                    <h3 className="mt-1.5 truncate text-base font-bold text-white sm:text-2xl lg:text-3xl">
                      {banner.title}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-white/80 sm:text-sm lg:text-base">
                      {banner.subtitle}
                    </p>
                  </div>

                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/95 text-[#142D20] shadow-xs transition group-hover:bg-[#1E6B43] group-hover:text-white sm:h-11 sm:w-11">
                    <ArrowUpRight className="h-4 w-4 sm:h-5 sm:w-5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Interactive Indicator Dots (5 slots) */}
        <div className="mt-4 flex items-center justify-center gap-1.5">
          {PROMO_BANNERS.map((banner, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={banner.id}
                type="button"
                aria-label={`Lihat ${banner.title}`}
                onClick={() => {
                  pauseTemporarily();
                  scrollToSlide(idx);
                }}
                className={`h-2 rounded-full transition-all duration-300 ${
                  active
                    ? "w-7 bg-[#1E6B43]"
                    : "w-2 bg-[#D3DFD6] hover:bg-[#9AB5A4]"
                }`}
              />
            );
          })}
        </div>
      </motion.div>
    </section>
  );
}
