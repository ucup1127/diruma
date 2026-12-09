import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated, isTrustedSameOrigin, sanitizePlainText } from "@/lib/security";

const MAX_DATA_IMAGE_CHARS = 2_000_000;

function isAllowedMenuImage(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/images/")) return true;
  if (/^https?:\/\//i.test(value)) return true;
  return (
    value.length <= MAX_DATA_IMAGE_CHARS &&
    /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/i.test(value)
  );
}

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

    const updateData: {
      name?: string;
      category?: string;
      price?: number;
      description?: string;
      imageUrl?: string;
      isAvailable?: boolean;
      stock?: number;
    } = {};

    if (body.name !== undefined) {
      updateData.name = sanitizePlainText(body.name, 100);
    }
    if (body.category !== undefined) {
      updateData.category = sanitizePlainText(body.category, 50);
    }
    if (body.price !== undefined) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json({ error: "Harga tidak valid." }, { status: 400 });
      }
      updateData.price = Math.round(price);
    }
    if (body.description !== undefined) {
      updateData.description = sanitizePlainText(body.description, 300);
    }
    if (body.imageUrl !== undefined) {
      const rawImage = String(body.imageUrl).trim();
      if (!isAllowedMenuImage(rawImage)) {
        return NextResponse.json(
          { error: "Format gambar tidak valid. Gunakan file JPG atau PNG." },
          { status: 400 }
        );
      }
      if (rawImage) {
        updateData.imageUrl = rawImage;
      }
    }
    if (body.isAvailable !== undefined) {
      updateData.isAvailable = Boolean(body.isAvailable);
    }
    if (body.stock !== undefined) {
      updateData.stock = Math.max(0, Math.round(Number(body.stock) || 0));
    }

    const updated = await prisma.menu.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/menu/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui data menu." },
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
    await prisma.menu.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/menu/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus menu." },
      { status: 500 }
    );
  }
}
