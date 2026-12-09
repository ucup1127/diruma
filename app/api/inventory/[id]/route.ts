import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const body = await request.json();

    const updateData: {
      name?: string;
      category?: string;
      currentStock?: number;
      unit?: string;
      minStock?: number;
      lastRestock?: Date;
    } = {};

    if (body.name !== undefined) updateData.name = String(body.name).trim();
    if (body.category !== undefined) updateData.category = String(body.category).trim();
    if (body.unit !== undefined) updateData.unit = String(body.unit).trim();
    if (body.currentStock !== undefined) {
      const stock = Number(body.currentStock);
      if (!Number.isFinite(stock) || stock < 0) {
        return NextResponse.json({ error: "Stok tidak valid." }, { status: 400 });
      }
      updateData.currentStock = stock;
    }
    if (body.minStock !== undefined) {
      const min = Number(body.minStock);
      if (!Number.isFinite(min) || min < 0) {
        return NextResponse.json({ error: "Minimum stok tidak valid." }, { status: 400 });
      }
      updateData.minStock = min;
    }
    if (body.lastRestock !== undefined) {
      updateData.lastRestock = new Date(body.lastRestock);
    }

    const updated = await prisma.inventory.update({
      where: { id },
      data: updateData,
    });

    return NextResponse.json({ data: updated });
  } catch (error) {
    console.error("PATCH /api/inventory/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui inventory." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    await prisma.inventory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("DELETE /api/inventory/[id] error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus item inventory." },
      { status: 500 }
    );
  }
}
