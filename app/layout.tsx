import type { Metadata, Viewport } from "next";
import {
  Plus_Jakarta_Sans,
  Fraunces,
  Playfair_Display,
} from "next/font/google";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const playfair = Playfair_Display({
  variable: "--font-editorial",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  title: "Diruma Coffee and Living — Specialty Coffee, Living Space & Meeting Room",
  description:
    "Feel at home di Diruma Coffee and Living. Nikmati kopi spesialti Nusantara, hidangan hangat, ruang kerja nyaman, dan reservasi Meeting Room interaktif.",
  keywords: [
    "Diruma Coffee and Living",
    "Coffee Shop",
    "Meeting Room",
    "Coworking Space",
    "Specialty Coffee",
  ],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#142D20",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${jakartaSans.variable} ${fraunces.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAF8] text-[#16201A] selection:bg-[#1E6B43]/15 selection:text-[#16201A]">
        {children}
      </body>
    </html>
  );
}
