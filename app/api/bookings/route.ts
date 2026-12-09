import { randomInt } from "node:crypto";
import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  BASE_MEETING_HOURS,
  CLOSING_HOUR,
  OPERATING_HOURS,
  addDaysToJakartaDate,
  calculateMeetingRoomPrice,
  getJakartaCurrentHour,
  getJakartaDateString,
  normalizeIndonesianPhone,
} from "@/lib/utils";
import {
  checkBookingRateLimit,
  getClientIp,
  isAdminAuthenticated,
  isTrustedSameOrigin,
  isValidIndonesianWhatsApp,
  sanitizePlainText,
  verifyAndConsumeBookingChallenge,
} from "@/lib/security";

const MAX_ACTIVE_BOOKINGS_PER_PHONE = 2;
const MAX_ADVANCE_DAYS = 60;

export async function GET(request: Request) {
  await connection();
  try {
    const isAdmin = await isAdminAuthenticated();
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date");

    if (date !== null) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return NextResponse.json(
          { error: "Format tanggal tidak valid (gunakan YYYY-MM-DD)." },
          { status: 400 }
        );
      }

      if (isAdmin) {
        const bookings = await prisma.meetingBooking.findMany({
          where: { bookingDate: date },
          orderBy: { startHour: "asc" },
        });
        const bookedHoursSet = new Set<number>();
        for (const b of bookings) {
          if (b.status !== "CANCELLED") {
            for (let h = b.startHour; h < b.endHour; h++) {
              bookedHoursSet.add(h);
            }
          }
        }
        return NextResponse.json({
          data: bookings,
          bookedHours: Array.from(bookedHoursSet).sort((a, b) => a - b),
        });
      }

      // Public response: ONLY return occupied hours (never expose guest PII)
      const slots = await prisma.meetingBooking.findMany({
        where: {
          bookingDate: date,
          status: { not: "CANCELLED" },
        },
        select: {
          startHour: true,
          endHour: true,
        },
        orderBy: { startHour: "asc" },
      });

      const bookedHoursSet = new Set<number>();
      for (const s of slots) {
        for (let h = s.startHour; h < s.endHour; h++) {
          bookedHoursSet.add(h);
        }
      }

      return NextResponse.json({
        bookedHours: Array.from(bookedHoursSet).sort((a, b) => a - b),
      });
    }

    // Full booking list requires authenticated admin session
    if (!isAdmin) {
      return NextResponse.json(
        { error: "Akses ditolak. Login admin diperlukan." },
        { status: 401 }
      );
    }

    const bookings = await prisma.meetingBooking.findMany({
      orderBy: [{ bookingDate: "desc" }, { startHour: "asc" }],
      take: 200,
    });

    return NextResponse.json({ data: bookings });
  } catch (error) {
    console.error("GET /api/bookings error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data booking Meeting Room." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isTrustedSameOrigin(request)) {
    return NextResponse.json(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Format permintaan tidak valid." },
      { status: 400 }
    );
  }

  try {
    const isAdmin = await isAdminAuthenticated();

    // Public anti-bot & anti-spam layers (bypassed only for authenticated admin walk-ins)
    if (!isAdmin) {
      const honeypot = sanitizePlainText(body.website ?? body.companyUrl, 100);
      if (honeypot.length > 0) {
        return NextResponse.json(
          { error: "Permintaan ditolak oleh sistem keamanan." },
          { status: 400 }
        );
      }

      const challengeCheck = verifyAndConsumeBookingChallenge(
        body.challengeToken
      );
      if (!challengeCheck.ok) {
        return NextResponse.json(
          { error: challengeCheck.reason },
          { status: 403 }
        );
      }
    }

    const customerName = sanitizePlainText(body.customerName, 80);
    const rawPhone = sanitizePlainText(body.phoneNumber, 24);
    const bookingDate = sanitizePlainText(body.bookingDate, 10);
    const startHour = Number(body.startHour);
    const endHour = Number(body.endHour);
    const notes = sanitizePlainText(body.notes, 200) || null;

    // Public bookings MUST always start as PENDING; only admin can create CONFIRMED
    const requestedStatus =
      isAdmin && body.status === "CONFIRMED" ? "CONFIRMED" : "PENDING";

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: "Nama lengkap minimal 2 karakter." },
        { status: 400 }
      );
    }

    if (!isValidIndonesianWhatsApp(rawPhone)) {
      return NextResponse.json(
        {
          error:
            "Nomor WhatsApp tidak valid. Gunakan nomor Indonesia aktif (contoh: 081234567890).",
        },
        { status: 400 }
      );
    }

    const normalized62 = normalizeIndonesianPhone(rawPhone);
    const canonicalLocalPhone = `0${normalized62.slice(2)}`;

    const todayStr = getJakartaDateString();
    const maxDateStr = addDaysToJakartaDate(MAX_ADVANCE_DAYS);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(bookingDate)) {
      return NextResponse.json(
        { error: "Format tanggal booking tidak valid." },
        { status: 400 }
      );
    }

    if (bookingDate < todayStr) {
      return NextResponse.json(
        { error: "Tanggal booking tidak boleh di masa lalu." },
        { status: 400 }
      );
    }

    if (bookingDate > maxDateStr) {
      return NextResponse.json(
        {
          error: `Booking maksimal dapat dilakukan hingga ${MAX_ADVANCE_DAYS} hari ke depan.`,
        },
        { status: 400 }
      );
    }

    const minHour = OPERATING_HOURS[0];
    if (
      !Number.isInteger(startHour) ||
      !Number.isInteger(endHour) ||
      startHour < minHour ||
      endHour > CLOSING_HOUR ||
      endHour <= startHour
    ) {
      return NextResponse.json(
        { error: "Rentang jam booking harus di antara 09:00 - 21:00 WIB." },
        { status: 400 }
      );
    }

    if (!isAdmin && bookingDate === todayStr) {
      const currentHour = getJakartaCurrentHour();
      if (startHour <= currentHour) {
        return NextResponse.json(
          {
            error:
              "Jam mulai yang dipilih sudah terlewat untuk hari ini. Silakan pilih jam berikutnya.",
          },
          { status: 400 }
        );
      }
    }

    const durationHours = endHour - startHour;
    if (durationHours < BASE_MEETING_HOURS) {
      return NextResponse.json(
        { error: "Minimal durasi booking Meeting Room adalah 3 jam berurutan." },
        { status: 400 }
      );
    }

    if (!isAdmin) {
      const clientIp = getClientIp(request);
      const rateCheck = checkBookingRateLimit(clientIp, normalized62);
      if (!rateCheck.allowed) {
        return NextResponse.json(
          { error: rateCheck.reason },
          {
            status: 429,
            headers: { "Retry-After": String(rateCheck.retryAfterSec) },
          }
        );
      }

      const activeForPhone = await prisma.meetingBooking.count({
        where: {
          bookingDate: { gte: todayStr },
          status: { in: ["PENDING", "CONFIRMED"] },
          phoneNumber: { in: [canonicalLocalPhone, normalized62] },
        },
      });

      if (activeForPhone >= MAX_ACTIVE_BOOKINGS_PER_PHONE) {
        return NextResponse.json(
          {
            error:
              "Nomor WhatsApp ini sudah memiliki 2 reservasi aktif. Hubungi admin via WhatsApp jika ingin mengubah jadwal.",
          },
          { status: 429 }
        );
      }
    }

    const totalPrice = calculateMeetingRoomPrice(durationHours);

    const created = await prisma.$transaction(async (tx) => {
      const conflict = await tx.meetingBooking.findFirst({
        where: {
          bookingDate,
          status: { not: "CANCELLED" },
          startHour: { lt: endHour },
          endHour: { gt: startHour },
        },
      });

      if (conflict) {
        throw new Error("SLOT_CONFLICT");
      }

      const dateTag = bookingDate.replace(/-/g, "");
      const randSuffix = randomInt(1000, 10000);
      const bookingCode = `MR-${dateTag}-${randSuffix}`;

      return tx.meetingBooking.create({
        data: {
          bookingCode,
          customerName,
          phoneNumber: canonicalLocalPhone,
          bookingDate,
          startHour,
          endHour,
          durationHours,
          totalPrice,
          status: requestedStatus,
          notes,
        },
      });
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_CONFLICT") {
      return NextResponse.json(
        {
          error:
            "Maaf, salah satu slot jam yang Anda pilih sudah terisi. Silakan pilih jam lain.",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/bookings error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan booking Meeting Room." },
      { status: 500 }
    );
  }
}
