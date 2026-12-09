import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

function getJakartaDateOffset(daysOffset: number): string {
  const now = new Date();
  const target = new Date(now.getTime() + daysOffset * 24 * 60 * 60 * 1000);
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(target);
}

function getDateAtJakartaHour(daysOffset: number, hour: number, minute: number): Date {
  const dateStr = getJakartaDateOffset(daysOffset);
  return new Date(
    `${dateStr}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+07:00`
  );
}

async function main() {
  console.log("Seeding Diruma Coffee and Living database...");

  // Clear existing data in dependency order
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.meetingBooking.deleteMany();
  await prisma.inventory.deleteMany();
  await prisma.menu.deleteMany();

  // 1. Seed Menus (16 items across 4 categories)
  const menuSeed = [
    // Signature Coffee
    {
      name: "Diruma Aren Cream Latte",
      category: "Signature Coffee",
      price: 26000,
      description:
        "Espresso house-blend berpadu susu creamy dan gula aren organik yang lembut.",
      imageUrl:
        "https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 85,
    },
    {
      name: "Caramel Sea Salt Macchiato",
      category: "Signature Coffee",
      price: 29000,
      description:
        "Double shot espresso dengan saus karamel gurih, milk foam, dan sejumput sea salt.",
      imageUrl:
        "https://images.unsplash.com/photo-1572442388796-11668a67e53d?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 60,
    },
    {
      name: "Butterscotch Oat Latte",
      category: "Signature Coffee",
      price: 32000,
      description:
        "Espresso Arabica Gayo berpadu oat milk lembut dan sirup butterscotch hangat.",
      imageUrl:
        "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 42,
    },
    {
      name: "Manual Brew V60 Single Origin",
      category: "Signature Coffee",
      price: 28000,
      description:
        "Seduhan manual filter kopi pilihan Nusantara (Gayo / Flores / Ciwidey) clean & fruity.",
      imageUrl:
        "https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 35,
    },
    {
      name: "Iced Americano House Blend",
      category: "Signature Coffee",
      price: 22000,
      description:
        "Espresso double shot dengan air mineral dingin, menyegarkan dan bold.",
      imageUrl:
        "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 100,
    },

    // Non-Coffee
    {
      name: "Uji Matcha Cream Latte",
      category: "Non-Coffee",
      price: 30000,
      description:
        "Ceremonial grade matcha asal Uji Jepang dikocok segar dengan susu pilihan.",
      imageUrl:
        "https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 48,
    },
    {
      name: "Belgian Dark Chocolate",
      category: "Non-Coffee",
      price: 28000,
      description:
        "Cokelat hitam Belgia rich & velvety, nikmat disajikan hangat maupun dingin.",
      imageUrl:
        "https://images.unsplash.com/photo-1542990253-0d0f5be5f0ed?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 54,
    },
    {
      name: "Yuzu Peach Sparkling Tea",
      category: "Non-Coffee",
      price: 26000,
      description:
        "Teh melati seduh dingin dengan perasan jeruk yuzu, peach, dan soda segar.",
      imageUrl:
        "https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 40,
    },
    {
      name: "Klepon Velvet Milk",
      category: "Non-Coffee",
      price: 27000,
      description:
        "Minuman susu pandan wangi dengan hint kelapa sangrai dan gula merah.",
      imageUrl:
        "https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=800&q=80",
      isAvailable: false,
      stock: 0,
    },

    // Main Course
    {
      name: "Nasi Goreng Kampung Diruma",
      category: "Main Course",
      price: 38000,
      description:
        "Nasi goreng bumbu rempah rumahan, ayam suwir, telur mata sapi, dan kerupuk udang.",
      imageUrl:
        "https://images.unsplash.com/photo-1603133872878-684f208fb84b?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 30,
    },
    {
      name: "Chicken Katsu Curry Rice",
      category: "Main Course",
      price: 44000,
      description:
        "Nasi hangat dengan chicken katsu renyah dan saus kari Jepang gurih.",
      imageUrl:
        "https://images.unsplash.com/photo-1574484284002-952d92456975?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 25,
    },
    {
      name: "Spaghetti Beef Carbonara",
      category: "Main Course",
      price: 42000,
      description:
        "Pasta al dente dengan saus krim parmesan lembut, smoked beef, dan lada hitam.",
      imageUrl:
        "https://images.unsplash.com/photo-1612874742237-6526221588e3?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 28,
    },
    {
      name: "Rice Bowl Sambal Matah",
      category: "Main Course",
      price: 36000,
      description:
        "Ayam crispy fillet disiram sambal matah Bali segar dan telur orak-arik.",
      imageUrl:
        "https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 32,
    },

    // Pastry & Snacks
    {
      name: "French Butter Croissant",
      category: "Pastry & Snacks",
      price: 25000,
      description:
        "Croissant renyah berlapis dengan aroma butter Prancis yang harum, dipanggang tiap pagi.",
      imageUrl:
        "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 24,
    },
    {
      name: "Truffle Parmesan Fries",
      category: "Pastry & Snacks",
      price: 28000,
      description:
        "Kentang goreng shoestring dengan truffle oil, taburan keju parmesan, dan parsley.",
      imageUrl:
        "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 40,
    },
    {
      name: "Burnt Basque Cheesecake",
      category: "Pastry & Snacks",
      price: 34000,
      description:
        "Cheesecake lembut creamy dengan permukaan karamel panggang khas San Sebastian.",
      imageUrl:
        "https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=800&q=80",
      isAvailable: true,
      stock: 16,
    },
  ];

  const createdMenus = [];
  for (const item of menuSeed) {
    const m = await prisma.menu.create({ data: item });
    createdMenus.push(m);
  }

  const menuByName = Object.fromEntries(createdMenus.map((m) => [m.name, m]));

  // 2. Seed Inventory (10 raw materials & supplies, with 3 low-stock items)
  const inventorySeed = [
    {
      name: "Biji Kopi Arabica House Blend",
      category: "Coffee Beans",
      currentStock: 14.5,
      unit: "kg",
      minStock: 5,
      lastRestock: getDateAtJakartaHour(-2, 9, 0),
    },
    {
      name: "Biji Kopi Single Origin Gayo",
      category: "Coffee Beans",
      currentStock: 2.2,
      unit: "kg",
      minStock: 3, // Low stock!
      lastRestock: getDateAtJakartaHour(-6, 10, 30),
    },
    {
      name: "Susu Fresh Milk UHT",
      category: "Dairy & Milk",
      currentStock: 36,
      unit: "liter",
      minStock: 15,
      lastRestock: getDateAtJakartaHour(-1, 8, 15),
    },
    {
      name: "Oat Milk Barista Edition",
      category: "Dairy & Milk",
      currentStock: 4.5,
      unit: "liter",
      minStock: 8, // Low stock!
      lastRestock: getDateAtJakartaHour(-4, 11, 0),
    },
    {
      name: "Gula Aren Cair Organik",
      category: "Syrup & Powder",
      currentStock: 11,
      unit: "liter",
      minStock: 4,
      lastRestock: getDateAtJakartaHour(-3, 9, 45),
    },
    {
      name: "Sirup Caramel & Butterscotch",
      category: "Syrup & Powder",
      currentStock: 6.5,
      unit: "liter",
      minStock: 3,
      lastRestock: getDateAtJakartaHour(-3, 14, 0),
    },
    {
      name: "Uji Matcha Powder Grade A",
      category: "Syrup & Powder",
      currentStock: 0.8,
      unit: "kg",
      minStock: 1.5, // Low stock!
      lastRestock: getDateAtJakartaHour(-7, 13, 0),
    },
    {
      name: "Cup Plastik PET 12oz + Lid",
      category: "Packaging",
      currentStock: 420,
      unit: "pcs",
      minStock: 150,
      lastRestock: getDateAtJakartaHour(-2, 16, 0),
    },
    {
      name: "Paper Cup Hot 8oz + Sleeve",
      category: "Packaging",
      currentStock: 260,
      unit: "pcs",
      minStock: 100,
      lastRestock: getDateAtJakartaHour(-2, 16, 10),
    },
    {
      name: "Fillet Dada Ayam Segar",
      category: "Kitchen",
      currentStock: 8.5,
      unit: "kg",
      minStock: 4,
      lastRestock: getDateAtJakartaHour(0, 7, 30),
    },
  ];

  await prisma.inventory.createMany({ data: inventorySeed });

  // 3. Seed 18 POS Orders over the last 7 days
  const ordersTemplate: Array<{
    daysOffset: number;
    hour: number;
    minute: number;
    customerName: string;
    tableNumber: string;
    paymentMethod: "Cash" | "QRIS" | "Debit";
    items: Array<{ name: string; qty: number }>;
  }> = [
    {
      daysOffset: -6,
      hour: 10,
      minute: 15,
      customerName: "Raka Pratama",
      tableNumber: "Meja 02",
      paymentMethod: "QRIS",
      items: [
        { name: "Diruma Aren Cream Latte", qty: 2 },
        { name: "French Butter Croissant", qty: 2 },
      ],
    },
    {
      daysOffset: -6,
      hour: 15,
      minute: 40,
      customerName: "Nadia Kusuma",
      tableNumber: "Teras 01",
      paymentMethod: "Cash",
      items: [
        { name: "Uji Matcha Cream Latte", qty: 1 },
        { name: "Burnt Basque Cheesecake", qty: 1 },
      ],
    },
    {
      daysOffset: -5,
      hour: 12,
      minute: 20,
      customerName: "Dimas Wijaya",
      tableNumber: "Meja 05",
      paymentMethod: "Debit",
      items: [
        { name: "Nasi Goreng Kampung Diruma", qty: 2 },
        { name: "Iced Americano House Blend", qty: 2 },
      ],
    },
    {
      daysOffset: -5,
      hour: 19,
      minute: 10,
      customerName: "Sinta Maharani",
      tableNumber: "Takeaway",
      paymentMethod: "QRIS",
      items: [
        { name: "Caramel Sea Salt Macchiato", qty: 3 },
        { name: "Truffle Parmesan Fries", qty: 1 },
      ],
    },
    {
      daysOffset: -4,
      hour: 11,
      minute: 5,
      customerName: "Budi Santoso",
      tableNumber: "Ruang Kerja 03",
      paymentMethod: "QRIS",
      items: [
        { name: "Manual Brew V60 Single Origin", qty: 1 },
        { name: "Chicken Katsu Curry Rice", qty: 1 },
        { name: "French Butter Croissant", qty: 1 },
      ],
    },
    {
      daysOffset: -4,
      hour: 16,
      minute: 50,
      customerName: "Aulia Rahman",
      tableNumber: "Meja 04",
      paymentMethod: "Cash",
      items: [
        { name: "Belgian Dark Chocolate", qty: 2 },
        { name: "Spaghetti Beef Carbonara", qty: 1 },
      ],
    },
    {
      daysOffset: -3,
      hour: 13,
      minute: 15,
      customerName: "Fajar Nugroho",
      tableNumber: "Meja 01",
      paymentMethod: "Debit",
      items: [
        { name: "Rice Bowl Sambal Matah", qty: 2 },
        { name: "Yuzu Peach Sparkling Tea", qty: 2 },
        { name: "Burnt Basque Cheesecake", qty: 1 },
      ],
    },
    {
      daysOffset: -3,
      hour: 20,
      minute: 5,
      customerName: "Tara Oktaviani",
      tableNumber: "Taman 04",
      paymentMethod: "QRIS",
      items: [
        { name: "Butterscotch Oat Latte", qty: 2 },
        { name: "Truffle Parmesan Fries", qty: 2 },
      ],
    },
    {
      daysOffset: -2,
      hour: 9,
      minute: 45,
      customerName: "Hendra Gunawan",
      tableNumber: "Ruang Kerja 01",
      paymentMethod: "QRIS",
      items: [
        { name: "Diruma Aren Cream Latte", qty: 3 },
        { name: "French Butter Croissant", qty: 3 },
      ],
    },
    {
      daysOffset: -2,
      hour: 14,
      minute: 30,
      customerName: "Clara Wijaya",
      tableNumber: "Meja 06",
      paymentMethod: "Debit",
      items: [
        { name: "Spaghetti Beef Carbonara", qty: 2 },
        { name: "Uji Matcha Cream Latte", qty: 2 },
      ],
    },
    {
      daysOffset: -2,
      hour: 18,
      minute: 20,
      customerName: "Yusuf Hidayat",
      tableNumber: "Taman 02",
      paymentMethod: "Cash",
      items: [
        { name: "Nasi Goreng Kampung Diruma", qty: 1 },
        { name: "Iced Americano House Blend", qty: 1 },
      ],
    },
    {
      daysOffset: -1,
      hour: 10,
      minute: 30,
      customerName: "Melati Putri",
      tableNumber: "Meja 03",
      paymentMethod: "QRIS",
      items: [
        { name: "Diruma Aren Cream Latte", qty: 2 },
        { name: "Burnt Basque Cheesecake", qty: 2 },
      ],
    },
    {
      daysOffset: -1,
      hour: 13,
      minute: 45,
      customerName: "Kevin Halim",
      tableNumber: "Meeting Room",
      paymentMethod: "Debit",
      items: [
        { name: "Chicken Katsu Curry Rice", qty: 3 },
        { name: "Caramel Sea Salt Macchiato", qty: 3 },
        { name: "Truffle Parmesan Fries", qty: 2 },
      ],
    },
    {
      daysOffset: -1,
      hour: 17,
      minute: 10,
      customerName: "Rina Permata",
      tableNumber: "Takeaway",
      paymentMethod: "QRIS",
      items: [
        { name: "Butterscotch Oat Latte", qty: 2 },
        { name: "Belgian Dark Chocolate", qty: 1 },
      ],
    },
    {
      daysOffset: 0,
      hour: 9,
      minute: 20,
      customerName: "Bagas Adi",
      tableNumber: "Ruang Kerja 02",
      paymentMethod: "QRIS",
      items: [
        { name: "Diruma Aren Cream Latte", qty: 2 },
        { name: "French Butter Croissant", qty: 2 },
      ],
    },
    {
      daysOffset: 0,
      hour: 10,
      minute: 10,
      customerName: "Dewi Lestari",
      tableNumber: "Meja 02",
      paymentMethod: "Cash",
      items: [
        { name: "Manual Brew V60 Single Origin", qty: 1 },
        { name: "Uji Matcha Cream Latte", qty: 1 },
        { name: "Burnt Basque Cheesecake", qty: 1 },
      ],
    },
    {
      daysOffset: 0,
      hour: 11,
      minute: 5,
      customerName: "Arif Budiman",
      tableNumber: "Meja 07",
      paymentMethod: "QRIS",
      items: [
        { name: "Rice Bowl Sambal Matah", qty: 2 },
        { name: "Yuzu Peach Sparkling Tea", qty: 2 },
      ],
    },
    {
      daysOffset: 0,
      hour: 11,
      minute: 35,
      customerName: "Nisa Azzahra",
      tableNumber: "Takeaway",
      paymentMethod: "Debit",
      items: [
        { name: "Caramel Sea Salt Macchiato", qty: 2 },
        { name: "Truffle Parmesan Fries", qty: 1 },
      ],
    },
  ];

  for (let i = 0; i < ordersTemplate.length; i++) {
    const o = ordersTemplate[i];
    const dateStr = getJakartaDateOffset(o.daysOffset).replace(/-/g, "");
    const orderCode = `DRM-${dateStr}-${String(i + 1).padStart(3, "0")}`;

    const orderItems = o.items.map((item) => {
      const menu = menuByName[item.name];
      const price = menu?.price ?? 25000;
      return {
        menuId: menu?.id ?? null,
        menuName: item.name,
        category: menu?.category ?? "Signature Coffee",
        quantity: item.qty,
        price,
        subtotal: price * item.qty,
      };
    });

    const totalAmount = orderItems.reduce((sum, item) => sum + item.subtotal, 0);

    await prisma.order.create({
      data: {
        orderCode,
        customerName: o.customerName,
        tableNumber: o.tableNumber,
        paymentMethod: o.paymentMethod,
        totalAmount,
        createdAt: getDateAtJakartaHour(o.daysOffset, o.hour, o.minute),
        items: {
          create: orderItems,
        },
      },
    });
  }

  // 4. Seed 6 Meeting Room Bookings (yesterday, today, tomorrow)
  const today = getJakartaDateOffset(0);
  const tomorrow = getJakartaDateOffset(1);
  const yesterday = getJakartaDateOffset(-1);

  const bookingsSeed = [
    {
      bookingCode: `MR-${yesterday.replace(/-/g, "")}-001`,
      customerName: "PT Karya Kreatif Nusantara",
      phoneNumber: "081298765432",
      bookingDate: yesterday,
      startHour: 10,
      endHour: 14,
      durationHours: 4,
      totalPrice: 250000,
      status: "COMPLETED",
      notes: "Weekly sprint review tim produk (8 orang)",
      createdAt: getDateAtJakartaHour(-2, 14, 0),
    },
    {
      bookingCode: `MR-${yesterday.replace(/-/g, "")}-002`,
      customerName: "Komunitas Desain Purwokerto",
      phoneNumber: "085712349876",
      bookingDate: yesterday,
      startHour: 16,
      endHour: 19,
      durationHours: 3,
      totalPrice: 200000,
      status: "COMPLETED",
      notes: "Diskusi UI/UX & sharing session",
      createdAt: getDateAtJakartaHour(-2, 18, 30),
    },
    {
      bookingCode: `MR-${today.replace(/-/g, "")}-001`,
      customerName: "Reza Mahendra",
      phoneNumber: "081345678901",
      bookingDate: today,
      startHour: 10,
      endHour: 13,
      durationHours: 3,
      totalPrice: 200000,
      status: "CONFIRMED",
      notes: "Presentasi klien arsitektur",
      createdAt: getDateAtJakartaHour(-1, 15, 0),
    },
    {
      bookingCode: `MR-${today.replace(/-/g, "")}-002`,
      customerName: "Anisa Fitriani",
      phoneNumber: "082112233445",
      bookingDate: today,
      startHour: 15,
      endHour: 18,
      durationHours: 3,
      totalPrice: 200000,
      status: "PENDING",
      notes: "Rapat persiapan event kampus",
      createdAt: getDateAtJakartaHour(0, 8, 45),
    },
    {
      bookingCode: `MR-${tomorrow.replace(/-/g, "")}-001`,
      customerName: "Studio Ruang Teduh",
      phoneNumber: "081987654321",
      bookingDate: tomorrow,
      startHour: 9,
      endHour: 13,
      durationHours: 4,
      totalPrice: 250000,
      status: "CONFIRMED",
      notes: "Brainstorming campaign Q1",
      createdAt: getDateAtJakartaHour(0, 9, 30),
    },
    {
      bookingCode: `MR-${tomorrow.replace(/-/g, "")}-002`,
      customerName: "Bima Sakti",
      phoneNumber: "087855667788",
      bookingDate: tomorrow,
      startHour: 18,
      endHour: 21,
      durationHours: 3,
      totalPrice: 200000,
      status: "CANCELLED",
      notes: "Reschedule minggu depan",
      createdAt: getDateAtJakartaHour(0, 10, 15),
    },
  ];

  await prisma.meetingBooking.createMany({ data: bookingsSeed });

  console.log("Seed complete!");
  console.log(`- Menus: ${createdMenus.length}`);
  console.log(`- Inventory: ${inventorySeed.length}`);
  console.log(`- Orders: ${ordersTemplate.length}`);
  console.log(`- Meeting Bookings: ${bookingsSeed.length}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
