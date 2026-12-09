import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { getJakartaDateString, PAYMENT_METHODS } from "@/lib/utils";

export async function GET() {
  await connection();
  try {
    const orders = await prisma.order.findMany({
      include: {
        items: true,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return NextResponse.json({ data: orders });
  } catch (error) {
    console.error("GET /api/orders error:", error);
    return NextResponse.json(
      { error: "Gagal mengambil riwayat transaksi." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const customerName = String(body.customerName ?? "").trim() || "Tamu Diruma";
    const tableNumber = String(body.tableNumber ?? "").trim() || "Takeaway";
    const paymentMethod = String(body.paymentMethod ?? "QRIS").trim();
    const rawItems: Array<{ menuId: string; quantity: number }> = Array.isArray(
      body.items
    )
      ? body.items
      : [];

    if (!PAYMENT_METHODS.includes(paymentMethod as (typeof PAYMENT_METHODS)[number])) {
      return NextResponse.json(
        { error: "Metode pembayaran tidak valid." },
        { status: 400 }
      );
    }

    if (rawItems.length === 0) {
      return NextResponse.json(
        { error: "Keranjang pesanan masih kosong." },
        { status: 400 }
      );
    }

    const normalizedItems = rawItems
      .map((i) => ({
        menuId: String(i.menuId),
        quantity: Math.max(1, Math.round(Number(i.quantity) || 1)),
      }))
      .filter((i) => i.menuId);

    const createdOrder = await prisma.$transaction(async (tx) => {
      const menuIds = normalizedItems.map((i) => i.menuId);
      const menus = await tx.menu.findMany({
        where: { id: { in: menuIds } },
      });

      const menuMap = new Map(menus.map((m) => [m.id, m]));
      const orderItemsData: Array<{
        menuId: string;
        menuName: string;
        category: string;
        quantity: number;
        price: number;
        subtotal: number;
      }> = [];

      let totalAmount = 0;
      let totalBeverages = 0;

      for (const reqItem of normalizedItems) {
        const menu = menuMap.get(reqItem.menuId);
        if (!menu) {
          throw new Error("MENU_NOT_FOUND");
        }
        if (!menu.isAvailable) {
          throw new Error(`MENU_UNAVAILABLE:${menu.name}`);
        }

        const subtotal = menu.price * reqItem.quantity;
        totalAmount += subtotal;

        if (
          menu.category === "Signature Coffee" ||
          menu.category === "Non-Coffee"
        ) {
          totalBeverages += reqItem.quantity;
        }

        orderItemsData.push({
          menuId: menu.id,
          menuName: menu.name,
          category: menu.category,
          quantity: reqItem.quantity,
          price: menu.price,
          subtotal,
        });

        const nextStock = Math.max(0, menu.stock - reqItem.quantity);
        await tx.menu.update({
          where: { id: menu.id },
          data: {
            stock: nextStock,
            ...(nextStock === 0 ? { isAvailable: false } : {}),
          },
        });
      }

      // Safely deduct cup packaging inventory for beverage orders if available
      if (totalBeverages > 0) {
        const cupItem = await tx.inventory.findFirst({
          where: {
            category: "Packaging",
            currentStock: { gt: 0 },
          },
          orderBy: { currentStock: "desc" },
        });
        if (cupItem) {
          await tx.inventory.update({
            where: { id: cupItem.id },
            data: {
              currentStock: Math.max(0, cupItem.currentStock - totalBeverages),
            },
          });
        }
      }

      const dateTag = getJakartaDateString().replace(/-/g, "");
      const randSuffix = Math.floor(1000 + Math.random() * 9000);
      const orderCode = `DRM-${dateTag}-${randSuffix}`;

      return tx.order.create({
        data: {
          orderCode,
          customerName,
          tableNumber,
          paymentMethod,
          totalAmount,
          items: {
            create: orderItemsData,
          },
        },
        include: {
          items: true,
        },
      });
    });

    return NextResponse.json({ data: createdOrder }, { status: 201 });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg === "MENU_NOT_FOUND") {
      return NextResponse.json(
        { error: "Salah satu menu tidak ditemukan." },
        { status: 404 }
      );
    }
    if (msg.startsWith("MENU_UNAVAILABLE:")) {
      const name = msg.split(":")[1] ?? "Menu";
      return NextResponse.json(
        { error: `${name} sedang tidak tersedia.` },
        { status: 409 }
      );
    }
    console.error("POST /api/orders error:", error);
    return NextResponse.json(
      { error: "Gagal memproses transaksi kasir." },
      { status: 500 }
    );
  }
}
