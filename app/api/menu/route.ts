import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { isAdminAuthenticated, isTrustedSameOrigin, sanitizePlainText } from "@/lib/security";

const MAX_DATA_IMAGE_CHARS = 2_000_000; // ~1.5 MB base64 JPG/PNG

function isAllowedMenuImage(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/images/")) return true;
  if (/^https?:\/\//i.test(value)) return true;
  return (
    value.length <= MAX_DATA_IMAGE_CHARS &&
    /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/i.test(value)
  );
}

export async function GET(request: Request) {
  await connection();
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const availableOnly = searchParams.get("availableOnly") === "true";

    const menus = await prisma.menu.findMany({
      where: {
        ...(category && category !== "Semua" ? { category } : {}),
        ...(availableOnly ? { isAvailable: true } : {}),
      },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });

    return NextResponse.json({ data: menus });
  } catch (error) {
    console.error("GET /api/menu error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data menu." },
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

  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const name = sanitizePlainText(body.name, 100);
    const category = sanitizePlainText(body.category, 50);
    const price = Number(body.price);
    const description = sanitizePlainText(body.description, 300);
    const rawImage = String(body.imageUrl ?? "").trim();

    if (!isAllowedMenuImage(rawImage)) {
      return NextResponse.json(
        { error: "Format gambar tidak valid. Gunakan file JPG atau PNG (maks. 1.5 MB)." },
        { status: 400 }
      );
    }

    const imageUrl = rawImage || "/images/diruma-tetangga.png";
    const isAvailable =
      body.isAvailable !== undefined ? Boolean(body.isAvailable) : true;
    const stock =
      body.stock !== undefined
        ? Math.max(0, Math.round(Number(body.stock) || 0))
        : 50;

    if (!name || !category || !Number.isFinite(price) || price <= 0) {
      return NextResponse.json(
        { error: "Nama, kategori, dan harga menu wajib diisi dengan benar." },
        { status: 400 }
      );
    }

    const created = await prisma.menu.create({
      data: {
        name,
        category,
        price: Math.round(price),
        description: description || "Sajian spesial Diruma Coffee and Living.",
        imageUrl,
        isAvailable,
        stock,
      },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/menu error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan menu baru." },
      { status: 500 }
    );
  }
}
