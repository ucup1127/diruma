import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const jakartaSans = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const creatoDisplay = localFont({
  variable: "--font-creato",
  src: [
    {
      path: "./fonts/CreatoDisplay-Regular.otf",
      weight: "400",
      style: "normal",
    },
    {
      path: "./fonts/CreatoDisplay-RegularItalic.otf",
      weight: "400",
      style: "italic",
    },
    {
      path: "./fonts/CreatoDisplay-Medium.otf",
      weight: "500",
      style: "normal",
    },
    {
      path: "./fonts/CreatoDisplay-MediumItalic.otf",
      weight: "500",
      style: "italic",
    },
    {
      path: "./fonts/CreatoDisplay-Bold.otf",
      weight: "700",
      style: "normal",
    },
    {
      path: "./fonts/CreatoDisplay-BoldItalic.otf",
      weight: "700",
      style: "italic",
    },
  ],
  display: "swap",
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
      className={`${jakartaSans.variable} ${creatoDisplay.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#F8FAF8] text-[#16201A] selection:bg-[#1E6B43]/15 selection:text-[#16201A]">
        {children}
      </body>
    </html>
  );
}
