"use client";

import Image from "next/image";
import { motion } from "framer-motion";
import {
  MapPin,
  Clock,
  Wifi,
  PlugZap,
  Car,
  Armchair,
  Trees,
  Laptop,
  Users,
  Music2,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { HeroShowcase } from "./HeroShowcase";
import { PromoBannerCarousel } from "./PromoBannerCarousel";
import { MenuShowcase } from "./MenuShowcase";
import { MeetingRoomShowcase } from "./MeetingRoomShowcase";
import { DIRUMA_SOCIALS } from "@/lib/utils";

const SPACES = [
  {
    title: "Living Room Indoor",
    capacity: "24 Kursi",
    desc: "Sofa empuk, pencahayaan hangat, dan musik akustik lembut serasa ruang keluarga sendiri.",
    tag: "AC • Colokan Tiap Meja",
    icon: Armchair,
    image:
      "https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Teras & Taman Teduh",
    capacity: "32 Kursi",
    desc: "Area semi-outdoor rindang dikelilingi tanaman hijau, cocok untuk ngobrol santai sore hari.",
    tag: "Smoking Friendly • Asri",
    icon: Trees,
    image:
      "https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Quiet Work Corner",
    capacity: "12 Kursi",
    desc: "Meja kerja ergonomis dengan Wi-Fi 150 Mbps stabil untuk WFC, nugas, atau remote work.",
    tag: "Dedicated Wi-Fi • Tenang",
    icon: Laptop,
    image:
      "https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=800&q=80",
  },
  {
    title: "Private Meeting Room",
    capacity: "10 Kursi",
    desc: "Ruang rapat privat dengan Smart TV 55\", Whiteboard, dan paket minimum order mulai Rp 200rb/3 jam.",
    tag: "Reservasi Online",
    icon: Users,
    image:
      "https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=800&q=80",
  },
];

const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

export function LandingPageClient() {
  return (
    <div className="min-h-screen bg-[#F8FAF8] pb-28 text-[#16201A] md:pb-0">
      <Navbar />

      {/* 1. HERO SECTION (Kept Dark Editorial as requested) */}
      <HeroShowcase />

      {/* 1.5. 5-SLOT HORIZONTAL AUTO-SLIDING & SCROLLABLE PROMO BANNER */}
      <PromoBannerCarousel />

      {/* 2. TENTANG DIRUMA & RUANG / DENAH AREA (White & Green) */}
      <section
        id="tentang"
        className="relative scroll-mt-16 bg-white py-14 sm:scroll-mt-20 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.5, ease: REVEAL_EASE }}
              className="lg:col-span-5"
            >
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#1E6B43] uppercase">
                Tentang &amp; Ruang
              </p>
              <h2
                className="mt-2.5 text-3xl leading-[1.12] font-normal tracking-tight text-[#142D20] sm:text-4xl"
                style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
              >
                Lebih dari Sekadar Kedai Kopi,{" "}
                <span className="italic text-[#1E6B43]">
                  Ini Ruang Pulangmu.
                </span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#58675E] sm:text-[15px]">
                Terinspirasi dari kehangatan ruang tamu,{" "}
                <strong className="font-semibold text-[#142D20]">
                  Diruma Coffee and Living
                </strong>{" "}
                hadir dengan tanaman hijau asri, pencahayaan alami, serta pilihan
                area duduk yang menyesuaikan mood Anda — dari ngobrol santai
                hingga rapat tim.
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.45, delay: 0.08, ease: REVEAL_EASE }}
                  className="rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-4"
                >
                  <Wifi className="h-5 w-5 text-[#1E6B43]" />
                  <p className="mt-2.5 text-xs font-semibold text-[#142D20] sm:text-sm">
                    Wi-Fi Stabil 150 Mbps
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5C6D63]">
                    Nyaman buat video call &amp; kerja
                  </p>
                </motion.div>
                <motion.div
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.08 }}
                  transition={{ duration: 0.45, delay: 0.16, ease: REVEAL_EASE }}
                  className="rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] p-4"
                >
                  <PlugZap className="h-5 w-5 text-[#1E6B43]" />
                  <p className="mt-2.5 text-xs font-semibold text-[#142D20] sm:text-sm">
                    Colokan Setiap Meja
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug text-[#5C6D63]">
                    Anti low-bat seharian
                  </p>
                </motion.div>
              </div>
            </motion.div>

            {/* Area / Denah Cards (Android Swipe Carousel + Desktop 2x2 Grid) */}
            <div id="ruang" className="scroll-mt-20 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between sm:hidden">
                <span className="text-[11px] font-semibold tracking-wider text-[#66766D] uppercase">
                  Pilihan Area Duduk
                </span>
                <span className="text-[11px] font-semibold text-[#1E6B43]">
                  Geser →
                </span>
              </div>

              <div className="no-scrollbar flex snap-x snap-mandatory gap-3.5 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:gap-4 sm:overflow-visible sm:pb-0">
                {SPACES.map((space, idx) => {
                  const Icon = space.icon;
                  return (
                    <motion.article
                      key={space.title}
                      initial={{ opacity: 0, y: 20 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true, amount: 0.08 }}
                      transition={{
                        duration: 0.45,
                        delay: Math.min(idx * 0.07, 0.21),
                        ease: REVEAL_EASE,
                      }}
                      className="group w-[78vw] max-w-[300px] shrink-0 snap-start overflow-hidden rounded-3xl border border-[#E3EAE5] bg-[#F7F9F7] transition hover:border-[#1E6B43]/40 hover:shadow-sm sm:w-auto sm:max-w-none"
                    >
                      <div className="relative h-36 w-full overflow-hidden bg-[#E7EEE9] sm:h-40">
                        <Image
                          src={space.image}
                          alt={space.title}
                          width={800}
                          height={500}
                          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        <span className="absolute right-3 bottom-3 rounded-full bg-[#142D20]/85 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                          {space.capacity}
                        </span>
                      </div>
                      <div className="p-4">
                        <div className="flex items-center gap-2">
                          <Icon className="h-4 w-4 text-[#1E6B43]" />
                          <h3 className="text-sm font-semibold text-[#142D20]">
                            {space.title}
                          </h3>
                        </div>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#58675E]">
                          {space.desc}
                        </p>
                        <p className="mt-2.5 text-[11px] font-semibold text-[#1E6B43]">
                          {space.tag}
                        </p>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. MENU SHOWCASE (White & Green Reference 2 Style, Preview + Action to /menu) */}
      <MenuShowcase />

      {/* 4. MEETING ROOM PREVIEW (Action links to /booking) */}
      <MeetingRoomShowcase />

      {/* 5. LOKASI & FOOTER (White & Green) */}
      <section
        id="lokasi"
        className="scroll-mt-16 border-t border-[#E3EAE5] bg-[#F6F8F6] py-14 text-[#16201A] sm:scroll-mt-20 sm:py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.5, ease: REVEAL_EASE }}
              className="lg:col-span-5"
            >
              <p className="text-[11px] font-semibold tracking-[0.22em] text-[#1E6B43] uppercase">
                Kunjungi Kami
              </p>
              <h2
                className="mt-2.5 text-3xl leading-[1.12] font-normal tracking-tight text-[#142D20] sm:text-4xl"
                style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
              >
                Diruma{" "}
                <span className="italic text-[#1E6B43]">Coffee &amp; Living</span>
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#58675E]">
                Jl. Kemuning Raya No. 18, Purwokerto Timur, Banyumas, Jawa
                Tengah 53114 (Area Parkir Luas &amp; Akses Mudah).
              </p>

              <div className="mt-6 space-y-3 text-sm">
                <div className="flex items-start gap-3 rounded-2xl border border-[#E3EAE5] bg-white p-3.5">
                  <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B43]" />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[#142D20]">
                      Jam Operasional
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C6D63]">
                      Setiap Hari: 09.00 – 21.00 WIB
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-[#E3EAE5] bg-white p-3.5">
                  <Wifi className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B43]" />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[#142D20]">
                      Fasilitas Lengkap
                    </p>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#5C6D63]">
                      High-Speed Wi-Fi, Stopkontak Tiap Meja, AC Indoor, Garden
                      Outdoor, Mushola, &amp; Private Meeting Room
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-[#E3EAE5] bg-white p-3.5">
                  <Car className="mt-0.5 h-4 w-4 shrink-0 text-[#1E6B43]" />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-[#142D20]">
                      Parkir Luas
                    </p>
                    <p className="mt-0.5 text-xs text-[#5C6D63]">
                      Tersedia parkir motor &amp; mobil aman tanpa biaya
                      tambahan
                    </p>
                  </div>
                </div>
              </div>

              {/* Social Links */}
              <div className="mt-6 flex flex-wrap gap-2.5">
                <a
                  href={DIRUMA_SOCIALS.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43] active:scale-95"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4 text-[#1E6B43]"
                    aria-hidden="true"
                  >
                    <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                    <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
                  </svg>
                  <span>Instagram</span>
                </a>
                <a
                  href={DIRUMA_SOCIALS.tiktok}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[46px] items-center gap-2 rounded-full border border-[#DCE5DF] bg-white px-4 text-xs font-semibold text-[#142D20] transition hover:border-[#1E6B43] active:scale-95"
                >
                  <Music2 className="h-4 w-4 text-[#1E6B43]" />
                  <span>TikTok</span>
                </a>
              </div>
            </motion.div>

            {/* Embedded Responsive Google Maps Card */}
            <motion.div
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              whileInView={{ opacity: 1, y: 0, scale: 1 }}
              viewport={{ once: true, amount: 0.08 }}
              transition={{ duration: 0.55, delay: 0.1, ease: REVEAL_EASE }}
              className="lg:col-span-7"
            >
              <div className="overflow-hidden rounded-3xl border border-[#DCE5DF] bg-white shadow-sm">
                <iframe
                  title="Lokasi Diruma Coffee and Living"
                  src="https://maps.google.com/maps?q=Purwokerto%20Timur%20Banyumas&t=&z=14&ie=UTF8&iwloc=&output=embed"
                  className="h-64 w-full border-0 sm:h-96"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                />
              </div>
              <div className="mt-3 flex items-center gap-2 text-xs text-[#66766D] sm:justify-end">
                <MapPin className="h-3.5 w-3.5 text-[#1E6B43]" />
                <span>Purwokerto Timur, Banyumas • Buka setiap hari</span>
              </div>
            </motion.div>
          </div>

          <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#E0E7E2] pt-6 text-center text-xs text-[#66766D] sm:flex-row sm:text-left">
            <p>© 2026 Diruma Coffee and Living. All rights reserved.</p>
            <p>
              Dibangun untuk kenyamanan ngopi, bekerja, &amp; bertemu di satu
              tempat.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
