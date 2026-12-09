export const MENU_CATEGORIES = [
  "Signature Coffee",
  "Non-Coffee",
  "Main Course",
  "Pastry & Snacks",
] as const;

export const INVENTORY_CATEGORIES = [
  "Coffee Beans",
  "Dairy & Milk",
  "Syrup & Powder",
  "Packaging",
  "Kitchen",
] as const;

export const INVENTORY_UNITS = ["kg", "liter", "pcs"] as const;

export const PAYMENT_METHODS = ["Cash", "QRIS", "Debit"] as const;

export const BOOKING_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
] as const;

export const OPERATING_HOURS = [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20] as const;
export const CLOSING_HOUR = 21;
export const BASE_MEETING_PRICE = 200000;
export const BASE_MEETING_HOURS = 3;
export const EXTRA_HOUR_PRICE = 50000;
export const BOOKING_DP_AMOUNT = 100000;

const envWhatsApp = process.env.NEXT_PUBLIC_ADMIN_WHATSAPP;
export const DIRUMA_SOCIALS = {
  instagram:
    "https://www.instagram.com/dirumacoffeeliving?evlk=enMzNm13ZTR2aWpo",
  tiktok:
    "https://vt.tiktok.com/ZS95PCRq8frG4-VVzWI/?poisharing=Diruma-Coffee-Living",
  whatsappNumber:
    envWhatsApp && envWhatsApp !== "6281234567890"
      ? envWhatsApp
      : "628214340233",
  whatsappDisplay: "0821-4340-233",
};

export function formatIDR(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function calculateMeetingRoomPrice(durationHours: number): number {
  if (durationHours <= 0) return 0;
  const billedHours = Math.max(BASE_MEETING_HOURS, durationHours);
  const extraHours = Math.max(0, billedHours - BASE_MEETING_HOURS);
  return BASE_MEETING_PRICE + extraHours * EXTRA_HOUR_PRICE;
}

export function getJakartaDateString(date: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

export function getJakartaCurrentHour(date: Date = new Date()): number {
  const formatted = new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    hour12: false,
  }).format(date);
  return Number(formatted) % 24;
}

export function addDaysToJakartaDate(days: number): string {
  return getJakartaDateString(new Date(Date.now() + days * 24 * 60 * 60 * 1000));
}

export function formatDisplayDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const date = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatShortDateTime(dateInput: string | Date): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function normalizeIndonesianPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.startsWith("0")) {
    return `62${digits.slice(1)}`;
  }
  if (digits.startsWith("62")) {
    return digits;
  }
  return `62${digits}`;
}

export function buildBookingWhatsAppUrl(params: {
  bookingCode: string;
  customerName: string;
  phoneNumber: string;
  bookingDate: string;
  startHour: number;
  endHour: number;
  durationHours: number;
  totalPrice: number;
  targetPhone?: string;
}): string {
  const target = params.targetPhone || DIRUMA_SOCIALS.whatsappNumber;
  const message = [
    `Halo Admin *Diruma Coffee and Living* ☕`,
    `Saya ingin konfirmasi booking *Meeting Room* & pembayaran *DP ${formatIDR(BOOKING_DP_AMOUNT)}*:`,
    ``,
    `• *Kode Booking:* ${params.bookingCode}`,
    `• *Nama Lengkap:* ${params.customerName}`,
    `• *No. WhatsApp:* ${params.phoneNumber}`,
    `• *Tanggal:* ${formatDisplayDate(params.bookingDate)} (${params.bookingDate})`,
    `• *Jam:* ${formatHour(params.startHour)} - ${formatHour(params.endHour)} WIB`,
    `• *Durasi:* ${params.durationHours} Jam`,
    `• *DP Booking:* ${formatIDR(BOOKING_DP_AMOUNT)}`,
    `• *Minimal Order:* ${formatIDR(params.totalPrice)}`,
    ``,
    `Mohon info pembayaran DP Rp 100.000 & konfirmasi jadwalnya ya Admin, terima kasih! 🙏`,
  ].join("\n");

  return `https://wa.me/${target}?text=${encodeURIComponent(message)}`;
}
