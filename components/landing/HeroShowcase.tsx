"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ChevronLeft, ChevronRight, Music2 } from "lucide-react";
import { DIRUMA_SOCIALS } from "@/lib/utils";

interface SignatureDrink {
  id: string;
  name: string;
  subtitle: string;
  shortLabel: string;
  cardSubLabel: string;
  watermark: string;
  tagline: string;
  subcopy: string;
  description: string;
  price: string;
  image: string;
  garnish: "beans" | "leaves" | "glow";
  bgGradient: string;
  glowColor: string;
  accentHex: string;
  watermarkColor: string;
}

const SIGNATURE_DRINKS: SignatureDrink[] = [
  {
    id: "tetangga",
    name: "Diruma Tetangga",
    subtitle: "Kopi Susu Gula Aren",
    shortLabel: "Tetangga",
    cardSubLabel: "Gula Aren",
    watermark: "Diruma Tetangga",
    tagline: "Seduh Pelan, Saji Dingin",
    subcopy:
      "Racikan biji kopi Nusantara pilihan di atas es kristal. Lembut, seimbang, dan dibuat saat dipesan.",
    description:
      "Espresso house-blend berpadu susu segar creamy dan gula aren organik Nusantara dengan sentuhan karamel alami.",
    price: "Rp 26.000",
    image: "/images/diruma-tetangga.png",
    garnish: "beans",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #2E1A10 0%, #190E08 50%, #0E0704 100%)",
    glowColor: "rgba(214, 146, 94, 0.28)",
    accentHex: "#E5B67C",
    watermarkColor: "rgba(255, 236, 214, 0.065)",
  },
  {
    id: "mertua",
    name: "Diruma Mertua",
    subtitle: "Kopi Susu Klepon",
    shortLabel: "Mertua",
    cardSubLabel: "Klepon",
    watermark: "Diruma Mertua",
    tagline: "Aroma Pandan, Rasa Nusantara",
    subcopy:
      "Susu pandan wangi, gula merah karamel, dan taburan kelapa sangrai berpadu espresso segar.",
    description:
      "Perpaduan unik susu pandan alami, gula aren karamel, double shot espresso, dan krem lembut kelapa panggang.",
    price: "Rp 28.000",
    image: "/images/diruma-mertua.png",
    garnish: "leaves",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #153622 0%, #0D2216 50%, #07140C 100%)",
    glowColor: "rgba(104, 184, 126, 0.25)",
    accentHex: "#9FD6A7",
    watermarkColor: "rgba(218, 248, 224, 0.065)",
  },
  {
    id: "mantan",
    name: "Diruma Mantan",
    subtitle: "Kopi Susu Vanilla Hazelnut",
    shortLabel: "Mantan",
    cardSubLabel: "Vanilla Hazelnut",
    watermark: "Diruma Mantan",
    tagline: "Manis Lembut, Susah Dilupa",
    subcopy:
      "Dua shot espresso house-blend dengan vanilla hangat dan kacang hazelnut panggang di atas es kristal.",
    description:
      "Kopi susu creamy beraroma vanilla madagaskar dan hazelnut panggang, dimahkotai whipped cream dan remahan kacang.",
    price: "Rp 28.000",
    image: "/images/diruma-mantan.png",
    garnish: "beans",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #311E16 0%, #1C110D 50%, #100906 100%)",
    glowColor: "rgba(224, 178, 124, 0.26)",
    accentHex: "#E8C191",
    watermarkColor: "rgba(255, 240, 224, 0.065)",
  },
  {
    id: "strawberry",
    name: "Creamy Strawberry",
    subtitle: "Susu Strawberry dengan Es Krim di Atasnya",
    shortLabel: "Strawberry",
    cardSubLabel: "Susu & Es Krim",
    watermark: "Creamy Strawberry",
    tagline: "Segar Manis, Lembut Berlapis",
    subcopy:
      "Susu strawberry creamy dengan selai buah segar, disempurnakan satu scoop es krim lembut di atasnya.",
    description:
      "Perpaduan susu dingin creamy dan saus strawberry manis-asam segar, ditutup scoop es krim strawberry dan buah segar.",
    price: "Rp 29.000",
    image: "/images/creamy-strawberry.png",
    garnish: "glow",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #3A131E 0%, #220A11 50%, #110408 100%)",
    glowColor: "rgba(235, 118, 146, 0.26)",
    accentHex: "#F5A9BA",
    watermarkColor: "rgba(255, 218, 228, 0.065)",
  },
  {
    id: "nutty",
    name: "Creamy Nutty",
    subtitle: "Susu Selai Kacang",
    shortLabel: "Nutty",
    cardSubLabel: "Selai Kacang",
    watermark: "Creamy Nutty",
    tagline: "Gurih Kacang, Creamy Pekat",
    subcopy:
      "Susu segar lembut berpadu selai kacang panggang gurih-manis dengan taburan kacang renyah.",
    description:
      "Racikan susu creamy dan selai kacang panggang pilihan yang kaya rasa, diberi whipped cream dan saus karamel kacang.",
    price: "Rp 29.000",
    image: "/images/creamy-nutty.png",
    garnish: "glow",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #342010 0%, #1F1309 50%, #110904 100%)",
    glowColor: "rgba(226, 168, 98, 0.26)",
    accentHex: "#EBC18B",
    watermarkColor: "rgba(255, 236, 210, 0.065)",
  },
  {
    id: "banana",
    name: "Banana Licious",
    subtitle: "Jus Pisang dan Susu dengan Ice Cream di Atasnya",
    shortLabel: "Banana",
    cardSubLabel: "Pisang & Es Krim",
    watermark: "Banana Licious",
    tagline: "Halus Creamy, Penuh Energi",
    subcopy:
      "Jus pisang segar berpadu susu dingin lembut dan satu scoop es krim vanilla di atasnya.",
    description:
      "Kombinasi pisang matang manis alami yang diblender halus bersama susu segar, dimahkotai ice cream vanilla dan irisan pisang karamel.",
    price: "Rp 29.000",
    image: "/images/banana-licious.png",
    garnish: "glow",
    bgGradient:
      "radial-gradient(circle at 50% 48%, #2E2712 0%, #1B170B 50%, #0F0D06 100%)",
    glowColor: "rgba(235, 206, 122, 0.24)",
    accentHex: "#EFE0A3",
    watermarkColor: "rgba(255, 246, 214, 0.065)",
  },
];

const FLOATING_POSITIONS = [
  {
    className:
      "top-[14%] -left-5 w-16 sm:w-24 lg:left-[1%] lg:w-28 blur-[2px] opacity-85",
    rotate: -28,
    floatY: [-7, 7, -7],
    duration: 5.5,
  },
  {
    className:
      "top-[7%] left-[44%] w-10 sm:w-12 opacity-75 hidden sm:block blur-[0.5px]",
    rotate: 35,
    floatY: [5, -6, 5],
    duration: 6.2,
  },
  {
    className:
      "top-[30%] left-[28%] w-11 sm:w-14 opacity-90 hidden lg:block",
    rotate: -18,
    floatY: [-5, 6, -5],
    duration: 4.8,
  },
  {
    className:
      "top-[27%] right-[25%] w-12 sm:w-16 opacity-90 hidden lg:block",
    rotate: 42,
    floatY: [6, -6, 6],
    duration: 5.2,
  },
  {
    className:
      "top-[11%] -right-4 w-16 sm:w-24 lg:right-[1%] lg:w-28 blur-[2.5px] opacity-85",
    rotate: 22,
    floatY: [-8, 6, -8],
    duration: 6.0,
  },
  {
    className:
      "bottom-[12%] left-[6%] w-14 sm:w-20 lg:bottom-[6%] lg:left-[12%] lg:w-24 blur-[2px] opacity-75",
    rotate: 48,
    floatY: [5, -7, 5],
    duration: 5.8,
  },
];

const SLIDE_EASE = [0.22, 1, 0.36, 1] as const;

export function HeroShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const carouselRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeDrink = SIGNATURE_DRINKS[activeIndex];

  // Auto-center active card inside the horizontal selector carousel
  useEffect(() => {
    const track = carouselRef.current;
    const card = cardRefs.current[activeIndex];
    if (!track || !card) return;
    const targetLeft =
      card.offsetLeft - track.clientWidth / 2 + card.clientWidth / 2;
    track.scrollTo({
      left: Math.max(0, targetLeft),
      behavior: "smooth",
    });
  }, [activeIndex]);

  const selectDrink = (nextIndex: number) => {
    if (nextIndex === activeIndex) return;
    const total = SIGNATURE_DRINKS.length;
    const forwardDist = (nextIndex - activeIndex + total) % total;
    const backwardDist = (activeIndex - nextIndex + total) % total;
    setDirection(forwardDist <= backwardDist ? 1 : -1);
    setActiveIndex(nextIndex);
  };

  const stepDrink = (step: 1 | -1) => {
    const total = SIGNATURE_DRINKS.length;
    setDirection(step);
    setActiveIndex((prev) => (prev + step + total) % total);
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x < -50 || info.velocity.x < -280) {
      stepDrink(1);
    } else if (info.offset.x > 50 || info.velocity.x > 280) {
      stepDrink(-1);
    }
  };

  return (
    <section
      id="beranda"
      className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#120A06] pt-16 pb-6 text-[#FAF8F5] sm:pt-20 sm:pb-8 lg:min-h-[760px] lg:pt-24 lg:pb-0"
    >
      {/* 1. Crossfading Theme Gradients */}
      {SIGNATURE_DRINKS.map((drink, idx) => (
        <div
          key={drink.id}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-700 ease-out"
          style={{
            background: drink.bgGradient,
            opacity: idx === activeIndex ? 1 : 0,
          }}
        />
      ))}

      {/* 2. Subtle Fine Ribbed Texture Overlay */}
      <div
        aria-hidden="true"
        className="hero-ribbed-bg pointer-events-none absolute inset-0 opacity-90"
      />

      {/* 3. Ambient Spotlight Glow Behind Center Cup */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[48%] left-1/2 h-[300px] w-[300px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[95px] transition-colors duration-700 sm:h-[460px] sm:w-[460px] lg:top-[55%] lg:h-[520px] lg:w-[520px]"
        style={{ backgroundColor: activeDrink.glowColor }}
      />

      {/* 4. Giant Background Watermark Typography */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[30%] z-0 flex justify-center overflow-hidden select-none sm:top-[25%] lg:top-[20%]"
      >
        <AnimatePresence mode="popLayout" custom={direction}>
          <motion.p
            key={activeDrink.id}
            custom={direction}
            initial={{ x: direction * 140, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: direction * -140, opacity: 0 }}
            transition={{ duration: 0.65, ease: SLIDE_EASE }}
            className="whitespace-nowrap text-center text-[15vw] leading-none font-bold tracking-tight sm:text-[13vw] lg:text-[11rem] xl:text-[12.5rem]"
            style={{
              fontFamily: "var(--font-editorial), sans-serif",
              color: activeDrink.watermarkColor,
            }}
          >
            {activeDrink.watermark}
          </motion.p>
        </AnimatePresence>
      </div>

      {/* 5. Floating Coffee Beans / Pandan Leaves / Soft Ambient Glow Orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 overflow-hidden"
      >
        <AnimatePresence mode="sync">
          <motion.div
            key={activeDrink.garnish}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.55 }}
            className="absolute inset-0"
          >
            {FLOATING_POSITIONS.map((pos, idx) => (
              <motion.div
                key={`${activeDrink.garnish}-${idx}`}
                animate={{
                  y: pos.floatY,
                  x: direction * (idx % 2 === 0 ? -10 : 10),
                  rotate: [pos.rotate, pos.rotate + 6, pos.rotate],
                }}
                transition={{
                  y: {
                    repeat: Infinity,
                    duration: pos.duration,
                    ease: "easeInOut",
                  },
                  rotate: {
                    repeat: Infinity,
                    duration: pos.duration + 1.5,
                    ease: "easeInOut",
                  },
                  x: { duration: 0.6, ease: SLIDE_EASE },
                }}
                className={`absolute ${pos.className}`}
              >
                {activeDrink.garnish === "glow" ? (
                  <div
                    className="aspect-square w-full rounded-full blur-md"
                    style={{
                      background: `radial-gradient(circle, ${activeDrink.accentHex}55 0%, transparent 72%)`,
                    }}
                  />
                ) : (
                  <Image
                    src={
                      activeDrink.garnish === "leaves"
                        ? "/images/float-leaf.png"
                        : "/images/float-bean.png"
                    }
                    alt=""
                    width={271}
                    height={300}
                    className="h-auto w-full object-contain drop-shadow-[0_14px_24px_rgba(0,0,0,0.45)]"
                  />
                )}
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* 6. Main Foreground Editorial Stage */}
      <div className="relative z-20 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between px-4 sm:px-8 lg:px-12">
        <div className="grid flex-1 grid-cols-1 items-center gap-3 sm:gap-5 lg:grid-cols-12 lg:gap-4">
          {/* LEFT COLUMN: Creato Display Headline + Smaller Drink Subtitle + Price + Description */}
          <div className="order-1 pt-2 lg:col-span-4 lg:pt-0 lg:pb-12">
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={activeDrink.id}
                custom={direction}
                initial={{ opacity: 0, x: direction * 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: direction * -28 }}
                transition={{ duration: 0.42, ease: SLIDE_EASE }}
              >
                <div className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-3 py-1 text-[11px] font-medium tracking-wider text-white/80 backdrop-blur-xs">
                  <span
                    className="h-1.5 w-1.5 rounded-full transition-colors duration-500"
                    style={{ backgroundColor: activeDrink.accentHex }}
                  />
                  <span>Signature Series • {activeDrink.price}</span>
                </div>

                <h1
                  className="text-[34px] leading-[1.05] font-bold tracking-tight text-[#FAF8F5] sm:text-5xl xl:text-[54px]"
                  style={{ fontFamily: "var(--font-editorial), sans-serif" }}
                >
                  {activeDrink.name}
                </h1>

                <p
                  className="mt-1.5 text-base font-medium tracking-normal text-white/80 sm:text-lg"
                  style={{ fontFamily: "var(--font-editorial), sans-serif" }}
                >
                  {activeDrink.subtitle}
                </p>

                <p className="mt-3 max-w-sm text-[13px] leading-relaxed text-white/65 sm:mt-4 sm:text-sm">
                  {activeDrink.description}
                </p>
              </motion.div>
            </AnimatePresence>

            {/* Desktop CTA Button */}
            <div className="mt-7 hidden items-center lg:flex">
              <a
                href="#menu"
                className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-white/25 bg-black/25 px-7 text-sm font-medium tracking-wide text-[#FAF8F5] backdrop-blur-xs transition hover:border-[#E5B67C] hover:bg-white/10 active:scale-[0.98]"
              >
                Lihat Menu
              </a>
            </div>
          </div>

          {/* CENTER COLUMN: Interactive Sliding Cup */}
          <div className="order-2 relative flex h-[270px] items-end justify-center sm:h-[360px] lg:col-span-4 lg:h-[560px] lg:self-end xl:h-[600px]">
            <button
              type="button"
              onClick={() => stepDrink(-1)}
              aria-label="Minuman sebelumnya"
              className="absolute top-1/2 left-0 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white/80 backdrop-blur-xs transition active:scale-90 lg:hidden"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => stepDrink(1)}
              aria-label="Minuman berikutnya"
              className="absolute top-1/2 right-0 z-30 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/30 text-white/80 backdrop-blur-xs transition active:scale-90 lg:hidden"
            >
              <ChevronRight className="h-5 w-5" />
            </button>

            <div className="relative flex h-full w-full items-end justify-center overflow-visible touch-pan-y">
              <AnimatePresence mode="popLayout" custom={direction}>
                <motion.div
                  key={activeDrink.id}
                  custom={direction}
                  variants={{
                    enter: (dir: number) => ({
                      x: dir * 190,
                      opacity: 0,
                      scale: 0.86,
                      rotate: dir * 6,
                    }),
                    center: {
                      x: 0,
                      opacity: 1,
                      scale: 1,
                      rotate: 0,
                    },
                    exit: (dir: number) => ({
                      x: dir * -190,
                      opacity: 0,
                      scale: 0.86,
                      rotate: dir * -6,
                    }),
                  }}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.56, ease: SLIDE_EASE }}
                  drag="x"
                  dragConstraints={{ left: 0, right: 0 }}
                  dragElastic={0.22}
                  onDragEnd={handleDragEnd}
                  whileTap={{ cursor: "grabbing" }}
                  className="relative flex h-full w-full cursor-grab items-end justify-center select-none touch-pan-y"
                >
                  <Image
                    src={activeDrink.image}
                    alt={`${activeDrink.name} — ${activeDrink.subtitle}`}
                    width={760}
                    height={920}
                    priority
                    draggable={false}
                    className="h-[95%] w-auto max-w-none object-contain object-bottom drop-shadow-[0_24px_45px_rgba(0,0,0,0.65)] sm:h-[98%]"
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          {/* RIGHT COLUMN: Tagline + Horizontal Carousel of 6 Drinks + Socials */}
          <div className="order-3 flex flex-col justify-center lg:col-span-4 lg:pb-10 lg:pl-4">
            {/* Desktop Tagline & Subcopy */}
            <div className="hidden lg:block">
              <AnimatePresence mode="wait" custom={direction}>
                <motion.div
                  key={`right-${activeDrink.id}`}
                  custom={direction}
                  initial={{ opacity: 0, x: direction * 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direction * -20 }}
                  transition={{ duration: 0.38, ease: SLIDE_EASE }}
                >
                  <h2
                    className="text-2xl italic font-medium tracking-tight text-[#FAF8F5] sm:text-[26px]"
                    style={{
                      fontFamily: "var(--font-editorial), sans-serif",
                    }}
                  >
                    {activeDrink.tagline}
                  </h2>
                  <p className="mt-2 max-w-xs text-[13px] leading-relaxed text-white/62">
                    {activeDrink.subcopy}
                  </p>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Carousel Controls + Counter */}
            <div className="mx-auto mt-1 flex w-full max-w-[380px] items-center justify-between lg:mx-0 lg:mt-5">
              <span className="text-[11px] font-medium tracking-wider text-white/55 uppercase">
                Pilihan Menu ({activeIndex + 1}/{SIGNATURE_DRINKS.length})
              </span>
              <div className="hidden items-center gap-1.5 lg:flex">
                <button
                  type="button"
                  onClick={() => stepDrink(-1)}
                  aria-label="Geser menu ke kiri"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/35 hover:text-white"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepDrink(1)}
                  aria-label="Geser menu ke kanan"
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition hover:border-white/35 hover:text-white"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* 6-Drink Horizontal Scrollable Carousel Selector (3 cards visible at a time) */}
            <div
              ref={carouselRef}
              role="tablist"
              aria-label="Pilih menu minuman signature Diruma"
              className="no-scrollbar mx-auto mt-2.5 flex w-full max-w-[380px] snap-x snap-mandatory gap-2.5 overflow-x-auto scroll-smooth pb-1 lg:mx-0"
            >
              {SIGNATURE_DRINKS.map((drink, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={drink.id}
                    ref={(el) => {
                      cardRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => selectDrink(idx)}
                    className={`group relative flex min-h-[110px] w-[31%] min-w-[104px] shrink-0 snap-center flex-col items-center justify-between overflow-hidden rounded-2xl border px-1.5 pt-2 pb-2 text-center transition-colors active:scale-[0.97] sm:min-h-[122px] sm:px-2 sm:pt-2.5 ${
                      isActive
                        ? "border-transparent bg-white/[0.09]"
                        : "border-white/15 bg-white/[0.03] hover:border-white/30 hover:bg-white/[0.06]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="hero-active-coffee-ring"
                        transition={{
                          type: "spring",
                          stiffness: 360,
                          damping: 30,
                        }}
                        className="pointer-events-none absolute inset-0 rounded-2xl border-[1.5px]"
                        style={{
                          borderColor: drink.accentHex,
                          boxShadow: `0 0 22px ${drink.glowColor}`,
                        }}
                      />
                    )}

                    <div className="relative z-10 flex h-12 w-full items-center justify-center sm:h-16">
                      <Image
                        src={drink.image}
                        alt={drink.name}
                        width={760}
                        height={920}
                        priority
                        className={`h-full w-auto object-contain transition-transform duration-300 ${
                          isActive
                            ? "scale-105"
                            : "opacity-85 group-hover:scale-105 group-hover:opacity-100"
                        }`}
                      />
                    </div>

                    <div className="relative z-10 mt-1 w-full">
                      <span
                        className={`block truncate text-[11px] font-semibold tracking-wide transition-colors ${
                          isActive ? "text-[#FAF8F5]" : "text-white/70"
                        }`}
                      >
                        {drink.shortLabel}
                      </span>
                      <span className="block truncate text-[9px] text-white/48">
                        {drink.cardSubLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Carousel Dots Indicator */}
            <div className="mx-auto mt-2.5 flex w-full max-w-[380px] items-center justify-center gap-1.5 lg:mx-0 lg:justify-start">
              {SIGNATURE_DRINKS.map((drink, idx) => {
                const active = idx === activeIndex;
                return (
                  <button
                    key={drink.id}
                    type="button"
                    aria-label={`Pilih ${drink.name}`}
                    onClick={() => selectDrink(idx)}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      active ? "w-5" : "w-1.5 bg-white/25 hover:bg-white/45"
                    }`}
                    style={
                      active ? { backgroundColor: drink.accentHex } : undefined
                    }
                  />
                );
              })}
            </div>

            {/* Android / Mobile Primary CTA right below the carousel */}
            <div className="mx-auto mt-4 flex w-full max-w-sm justify-center lg:hidden">
              <a
                href="#menu"
                className="inline-flex min-h-[46px] w-full items-center justify-center rounded-full border border-white/25 bg-black/30 px-6 text-xs font-semibold tracking-wide text-[#FAF8F5] backdrop-blur-xs transition active:scale-[0.98]"
              >
                Lihat Menu
              </a>
            </div>

            {/* Social Icons (Desktop Bottom-Right Editorial Placement) */}
            <div className="mt-6 hidden items-center justify-end gap-2.5 lg:mt-8 lg:flex">
              <a
                href={DIRUMA_SOCIALS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Diruma Coffee & Living"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-white/65 transition hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                  aria-hidden="true"
                >
                  <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                </svg>
              </a>
              <a
                href={DIRUMA_SOCIALS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok Diruma Coffee & Living"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-white/[0.03] text-white/65 transition hover:border-white/35 hover:bg-white/10 hover:text-white"
              >
                <Music2 className="h-4 w-4" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
