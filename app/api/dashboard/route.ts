import { NextResponse, connection } from "next/server";
import { prisma } from "@/lib/prisma";
import { MENU_CATEGORIES, getJakartaDateString } from "@/lib/utils";
import { isAdminAuthenticated } from "@/lib/security";

export async function GET() {
  await connection();
  const isAdmin = await isAdminAuthenticated();
  if (!isAdmin) {
    return NextResponse.json(
      { error: "Akses ditolak. Login admin diperlukan." },
      { status: 401 }
    );
  }
  try {
    const todayStr = getJakartaDateString();

    const [menus, inventory, orders, bookings] = await Promise.all([
      prisma.menu.findMany(),
      prisma.inventory.findMany(),
      prisma.order.findMany({
        include: { items: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.meetingBooking.findMany({
        orderBy: { bookingDate: "asc" },
      }),
    ]);

    const posRevenue = orders.reduce((acc, o) => acc + o.totalAmount, 0);
    const activeBookings = bookings.filter((b) => b.status !== "CANCELLED");
    const meetingRevenue = activeBookings.reduce(
      (acc, b) => acc + b.totalPrice,
      0
    );
    const totalRevenue = posRevenue + meetingRevenue;
    const totalTransactions = orders.length + activeBookings.length;

    const lowStockItems = inventory.filter(
      (item) => item.currentStock <= item.minStock
    );
    const todayBookings = bookings.filter(
      (b) => b.bookingDate === todayStr && b.status !== "CANCELLED"
    );
    const pendingBookingsCount = bookings.filter(
      (b) => b.status === "PENDING"
    ).length;

    const recentOrders = [...orders]
      .reverse()
      .slice(0, 5)
      .map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        customerName: o.customerName,
        tableNumber: o.tableNumber,
        paymentMethod: o.paymentMethod,
        totalAmount: o.totalAmount,
        createdAt: o.createdAt,
      }));

    // 1. Pie Chart: Category Sales Distribution
    const categoryStats: Record<
      string,
      { name: string; revenue: number; qty: number }
    > = {};
    for (const cat of MENU_CATEGORIES) {
      categoryStats[cat] = { name: cat, revenue: 0, qty: 0 };
    }

    const menuSalesMap: Record<
      string,
      { name: string; category: string; qty: number; revenue: number }
    > = {};

    for (const order of orders) {
      for (const item of order.items) {
        if (!categoryStats[item.category]) {
          categoryStats[item.category] = {
            name: item.category,
            revenue: 0,
            qty: 0,
          };
        }
        categoryStats[item.category].revenue += item.subtotal;
        categoryStats[item.category].qty += item.quantity;

        if (!menuSalesMap[item.menuName]) {
          menuSalesMap[item.menuName] = {
            name: item.menuName,
            category: item.category,
            qty: 0,
            revenue: 0,
          };
        }
        menuSalesMap[item.menuName].qty += item.quantity;
        menuSalesMap[item.menuName].revenue += item.subtotal;
      }
    }

    const categorySales = Object.values(categoryStats).filter(
      (c) => c.revenue > 0 || c.qty > 0
    );

    // 2. Donut Chart: Booking Status & Payment Method Distribution
    const statusCounts: Record<string, { name: string; value: number; revenue: number }> = {
      CONFIRMED: { name: "Confirmed", value: 0, revenue: 0 },
      PENDING: { name: "Pending", value: 0, revenue: 0 },
      COMPLETED: { name: "Completed", value: 0, revenue: 0 },
      CANCELLED: { name: "Cancelled", value: 0, revenue: 0 },
    };

    for (const b of bookings) {
      if (!statusCounts[b.status]) {
        statusCounts[b.status] = { name: b.status, value: 0, revenue: 0 };
      }
      statusCounts[b.status].value += 1;
      statusCounts[b.status].revenue += b.totalPrice;
    }

    const bookingStatusChart = Object.values(statusCounts).filter(
      (s) => s.value > 0
    );

    const paymentStats: Record<string, { name: string; count: number; value: number }> = {
      QRIS: { name: "QRIS", count: 0, value: 0 },
      Cash: { name: "Cash", count: 0, value: 0 },
      Debit: { name: "Debit", count: 0, value: 0 },
    };

    for (const o of orders) {
      if (!paymentStats[o.paymentMethod]) {
        paymentStats[o.paymentMethod] = {
          name: o.paymentMethod,
          count: 0,
          value: 0,
        };
      }
      paymentStats[o.paymentMethod].count += 1;
      paymentStats[o.paymentMethod].value += o.totalAmount;
    }

    const paymentMethodChart = Object.values(paymentStats);

    // 3. Bar / Composed Chart: Last 7 Days Revenue Trend (POS vs Meeting Room)
    const dailyMap: Record<
      string,
      {
        date: string;
        label: string;
        posRevenue: number;
        meetingRevenue: number;
        totalRevenue: number;
        ordersCount: number;
      }
    > = {};

    const now = new Date();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = getJakartaDateString(d);
      const label = new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "2-digit",
        month: "short",
      }).format(d);
      dailyMap[dateStr] = {
        date: dateStr,
        label,
        posRevenue: 0,
        meetingRevenue: 0,
        totalRevenue: 0,
        ordersCount: 0,
      };
    }

    for (const o of orders) {
      const dateStr = getJakartaDateString(new Date(o.createdAt));
      if (dailyMap[dateStr]) {
        dailyMap[dateStr].posRevenue += o.totalAmount;
        dailyMap[dateStr].totalRevenue += o.totalAmount;
        dailyMap[dateStr].ordersCount += 1;
      }
    }

    for (const b of activeBookings) {
      if (dailyMap[b.bookingDate]) {
        dailyMap[b.bookingDate].meetingRevenue += b.totalPrice;
        dailyMap[b.bookingDate].totalRevenue += b.totalPrice;
      }
    }

    const dailyTrends = Object.values(dailyMap);

    // Top 5 Menu Items + Module Summary for Cross-Report Comparison
    const topMenus = Object.values(menuSalesMap)
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    const healthyStockCount = inventory.length - lowStockItems.length;
    const availableMenuCount = menus.filter((m) => m.isAvailable).length;

    const modulePerformance = [
      {
        module: "Kasir POS",
        revenue: posRevenue,
        records: orders.length,
      },
      {
        module: "Meeting Room",
        revenue: meetingRevenue,
        records: activeBookings.length,
      },
    ];

    return NextResponse.json({
      kpis: {
        totalRevenue,
        posRevenue,
        meetingRevenue,
        totalTransactions,
        posOrderCount: orders.length,
        activeBookingsCount: activeBookings.length,
        lowStockCount: lowStockItems.length,
        inventoryTotalCount: inventory.length,
        todayBookingsCount: todayBookings.length,
        pendingBookingsCount,
        availableMenuCount,
        totalMenuCount: menus.length,
      },
      categorySales,
      bookingStatusChart,
      paymentMethodChart,
      dailyTrends,
      topMenus,
      recentOrders,
      lowStockItems,
      todayBookings,
      modulePerformance,
      inventoryHealth: {
        healthy: healthyStockCount,
        low: lowStockItems.length,
      },
    });
  } catch (error) {
    console.error("GET /api/dashboard error:", error);
    return NextResponse.json(
      { error: "Gagal memuat ringkasan dashboard." },
      { status: 500 }
    );
  }
}
