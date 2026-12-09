import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { BOOKING_STATUSES } from "@/lib/utils";
import {
  isAdminAuthenticated,
  isTrustedSameOrigin,
  sanitizePlainText,
} from "@/lib/security";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOrigin(request)) {
    return NextResponse.json(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    const body = await request.json();

    const updateData: { status?: string; notes?: string | null } = {};

    if (body.status !== undefined) {
      const nextStatus = String(body.status);
      if (
        !BOOKING_STATUSES.includes(
          nextStatus as (typeof BOOKING_STATUSES)[number]
        )
      ) {
        return NextResponse.json(
          { error: "Status booking tidak valid." },
          { status: 400 }
        );
      }

      const existing = await prisma.meetingBooking.findUnique({ where: { id } });
      if (!existing) {
        return NextResponse.json(
          { error: "Booking tidak ditemukan." },
          { status: 404 }
        );
      }

      if (existing.status === "CANCELLED" && nextStatus !== "CANCELLED") {
        const conflict = await prisma.meetingBooking.findFirst({
          where: {
            id: { not: id },
            bookingDate: existing.bookingDate,
            status: { not: "CANCELLED" },
            startHour: { lt: existing.endHour },
            endHour: { gt: existing.startHour },
          },
        });
        if (conflict) {
          return NextResponse.json(
            {
              error:
                "Slot jam sudah terpakai booking lain sehingga tidak bisa diaktifkan kembali.",
            },
            { status: 409 }
          );
        }
      }

      updateData.status = nextStatus;
    }

    if (body.notes !== undefined) {
      updateData.notes = sanitizePlainText(body.notes, 200) || null;
    }

    const updated = await prisma.meetingBooking.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui status booking." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!isTrustedSameOrigin(request)) {
    return NextResponse.json(
      { error: "Origin permintaan tidak diizinkan." },
      { status: 403 }
    );
  }

  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const { id } = await params;
    await prisma.meetingBooking.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/bookings/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus data booking." },
      { status: 500 }
    );
  }
}
