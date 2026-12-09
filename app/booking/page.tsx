import type { Metadata } from "next";
import { BookingPageClient } from "@/components/landing/BookingPageClient";

export const metadata: Metadata = {
  title: "Booking Meeting Room — Diruma Coffee and Living",
  description:
    "Reservasi Private Meeting Room Diruma Coffee and Living secara online tanpa pembayaran di muka. Cukup penuhi minimal order di tempat.",
};

export default function BookingPage() {
  return <BookingPageClient />;
}
