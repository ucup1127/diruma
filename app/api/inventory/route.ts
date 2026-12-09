import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  await connection();
  try {
    const items = await prisma.inventory.findMany({
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    return NextResponse.json({ data: items });
  } catch (error) {
    console.error("GET /api/inventory error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil data inventory." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name ?? "").trim();
    const category = String(body.category ?? "").trim();
    const unit = String(body.unit ?? "pcs").trim();
    const currentStock = Number(body.currentStock);
    const minStock = Number(body.minStock);
    const lastRestock = body.lastRestock ? new Date(body.lastRestock) : new Date();

    if (
      !name ||
      !category ||
      !Number.isFinite(currentStock) ||
      currentStock < 0 ||
      !Number.isFinite(minStock) ||
      minStock < 0
    ) {
      return NextResponse.json(
        { error: "Data bahan baku tidak lengkap atau tidak valid." },
        { status: 400 }
      );
    }

    const created = await prisma.inventory.create({
      data: {
        name,
        category,
        currentStock,
        unit,
        minStock,
        lastRestock,
      },
    });

    return NextResponse.json({ data: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/inventory error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan item inventory." },
      { status: 500 }
    );
  }
}
