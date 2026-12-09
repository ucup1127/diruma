"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Navbar } from "./Navbar";
import { MeetingRoomBooking } from "./MeetingRoomBooking";

export function BookingPageClient() {
  return (
    <div className="min-h-screen bg-[#F6F8F6] pt-14 pb-28 text-[#16201A] sm:pt-16 md:pb-12">
      <Navbar forceLight />

      <motion.main
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-8 lg:px-12">
          <Link
            href="/"
            className="inline-flex min-h-[38px] items-center gap-1.5 text-xs font-semibold text-[#1E6B43] transition hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
        </div>

        <MeetingRoomBooking />
      </motion.main>
    </div>
  );
}
