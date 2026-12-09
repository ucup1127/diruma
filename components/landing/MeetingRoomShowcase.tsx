"use client";

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Users,
  Tv,
  Wifi,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import {
  BASE_MEETING_PRICE,
  BOOKING_DP_AMOUNT,
  EXTRA_HOUR_PRICE,
  formatIDR,
} from "@/lib/utils";

const REVEAL_EASE = [0.22, 1, 0.36, 1] as const;

export function MeetingRoomShowcase() {
  return (
    <section
      id="meeting-room"
      className="scroll-mt-16 border-t border-[#E5ECE7] bg-white py-14 text-[#16201A] sm:scroll-mt-20 sm:py-20"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left: Clean Editorial Photo Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.5, ease: REVEAL_EASE }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-[#E3EAE5] bg-[#F6F8F6] shadow-xs">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <Image
                  src="https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1200&q=85"
                  alt="Private Meeting Room Diruma Coffee and Living"
                  width={1200}
                  height={750}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
                <span className="rounded-full bg-[#142D20]/90 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  Kapasitas 10 Orang
                </span>
                <span className="rounded-full bg-[#1E6B43]/95 px-3 py-1 text-xs font-semibold text-white backdrop-blur-xs">
                  DP {formatIDR(BOOKING_DP_AMOUNT)}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Right: Summary + Action Button to /booking */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.08 }}
            transition={{ duration: 0.5, delay: 0.08, ease: REVEAL_EASE }}
            className="lg:col-span-6"
          >
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#1E6B43] uppercase">
              Ruang Privat • Reservasi Online
            </p>
            <h2
              className="mt-2.5 text-3xl leading-[1.12] font-normal tracking-tight text-[#142D20] sm:text-4xl"
              style={{ fontFamily: "var(--font-editorial), Georgia, serif" }}
            >
              Private{" "}
              <span className="italic text-[#1E6B43]">Meeting Room</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#58675E] sm:text-[15px]">
              Ruang rapat privat nyaman dan tenang untuk meeting tim, presentasi
              klien, maupun diskusi komunitas. Pilih jadwal dan konfirmasi
              booking langsung ke WhatsApp Admin.
            </p>

            {/* Concise Facility Chips */}
            <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <div className="flex items-center gap-2 rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] px-3.5 py-2.5 text-xs font-medium text-[#142D20]">
                <Users className="h-4 w-4 shrink-0 text-[#1E6B43]" />
                <span>Maks. 10 Kursi</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] px-3.5 py-2.5 text-xs font-medium text-[#142D20]">
                <Tv className="h-4 w-4 shrink-0 text-[#1E6B43]" />
                <span>Smart TV 55&quot;</span>
              </div>
              <div className="flex items-center gap-2 rounded-2xl border border-[#E3EAE5] bg-[#F6F8F6] px-3.5 py-2.5 text-xs font-medium text-[#142D20]">
                <Wifi className="h-4 w-4 shrink-0 text-[#1E6B43]" />
                <span>Wi-Fi 150 Mbps</span>
              </div>
            </div>

            {/* DP & Minimal Order Notice */}
            <div className="mt-5 rounded-2xl border border-amber-300/70 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <p>
                  <strong>Ketentuan DP &amp; Minimal Order:</strong> Booking
                  memerlukan <strong>DP {formatIDR(BOOKING_DP_AMOUNT)}</strong>{" "}
                  (konfirmasi via WhatsApp Admin) serta minimal order mulai{" "}
                  <strong>{formatIDR(BASE_MEETING_PRICE)} / 3 jam</strong> (+
                  {formatIDR(EXTRA_HOUR_PRICE)}/jam tambahan) di lokasi.
                </p>
              </div>
            </div>

            {/* Primary Action Button -> Dedicated /booking Page */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/booking"
                className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-full bg-[#1E6B43] px-7 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(30,107,67,0.24)] transition hover:bg-[#175535] active:scale-[0.98]"
              >
                <span>Booking Meeting Room</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6D63]">
                <ShieldCheck className="h-4 w-4 text-[#1E6B43]" />
                Cek jadwal &amp; reservasi langsung
              </span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
