import type { Metadata } from "next";
import { FullMenuPageClient } from "@/components/landing/FullMenuPageClient";

export const metadata: Metadata = {
  title: "Semua Menu — Diruma Coffee and Living",
  description:
    "Jelajahi seluruh menu kopi spesialti Nusantara, non-coffee, makanan utama, dan pastry hangat di Diruma Coffee and Living.",
};

export default function MenuPage() {
  return <FullMenuPageClient />;
}
