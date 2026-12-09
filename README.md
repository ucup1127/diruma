# Diruma Coffee and Living

Aplikasi web fullstack modern dan mobile-first (Android-optimized) untuk **Diruma Coffee and Living**, mencakup halaman publik pelanggan, sistem reservasi **Meeting Room** interaktif berbasis slot waktu dengan konfirmasi WhatsApp otomatis, serta **Admin Panel** lengkap (Dashboard Analitik, CRUD Menu, Inventory Bahan Baku, Kasir/POS dengan struk digital, dan Manajemen Meeting Room + Export PDF & Excel).

---

## Tech Stack

- **Framework:** Next.js App Router (TypeScript)
- **Styling & Animasi:** Tailwind CSS v4 + Lucide React + Framer Motion
- **Database & ORM:** PostgreSQL (**Neon**) + **Prisma ORM**
- **Charts & Visualisasi:** Recharts (Pie Chart, Donut Chart, Composed Bar/Line Chart)
- **Export Laporan:** `jspdf` + `jspdf-autotable` (PDF) & `xlsx` (Excel `.xlsx`)
- **Deployment Target:** Vercel

---

## Fitur Utama

### 1. Halaman Publik (`/` — Mobile / Android First)
- **Hero & Tentang Diruma:** Pengenalan konsep *feel at home* beserta highlight area & denah (*Living Room Indoor*, *Teras & Taman Teduh*, *Quiet Work Corner*, *Private Meeting Room*).
- **Menu Showcase:** Filter per kategori (*Signature Coffee*, *Non-Coffee*, *Main Course*, *Pastry & Snacks*), pencarian cepat, harga format IDR, dan status ketersediaan real-time dari database.
- **Booking Meeting Room Interaktif:**
  - Tarif dasar **Rp 200.000** untuk **3 jam pertama** (minimum order), tambahan **+Rp 50.000/jam**.
  - Grid slot jam operasional **09:00 – 21:00 WIB** yang membaca status terbooking dari Neon PostgreSQL (slot terisi otomatis terkunci `"Booked"` & non-clickable).
  - Pemilihan minimal 3 jam berurutan dengan kalkulator harga live.
  - Submit form langsung mengunci slot di database (`PENDING`) dan membuka **WhatsApp (`https://wa.me/...`)** dengan format pesan reservasi otomatis.
- **Lokasi, Maps & Sosial Media:** Peta Google Maps interaktif, fasilitas lengkap, tautan resmi Instagram & TikTok Diruma, serta navigasi bawah ramah jempol untuk pengguna mobile.

### 2. Panel Admin (`/admin`)
Dilindungi demo login (kredensial tersedia di layar login + tombol **Quick Access Mode Demo**):
- **Username:** `admin`
- **Password:** `diruma2026`

Modul Admin meliputi:
1. **Dashboard Utama (`/admin`):** 4 KPI Cards (Total Pendapatan, Total Transaksi, Stok Menipis, Booking Hari Ini) + 3 tipe grafik Recharts (Pie Chart kategori menu, Donut Chart status Meeting Room & metode bayar POS, Composed Bar/Line Chart tren 7 hari & Top Menu).
2. **CRUD Menu (`/admin/menu`):** Tambah, ubah, hapus, toggle ketersediaan menu, serta **Export PDF** & **Export Excel**.
3. **Inventory (`/admin/inventory`):** Manajemen bahan baku (`kg`, `liter`, `pcs`), peringatan stok menipis, tombol quick `+ Restock`, serta **Export PDF** & **Export Excel**.
4. **Kasir / POS (`/admin/pos`):** Layar kasir ramah sentuh, keranjang pesanan, pilihan metode bayar (`QRIS`, `Cash`, `Debit`), cetak/modal struk digital, pengurangan stok otomatis, riwayat transaksi, serta **Export PDF** & **Export Excel**.
5. **Manajemen Meeting Room (`/admin/meeting-room`):** Ubah status (`PENDING` → `CONFIRMED` → `COMPLETED` / `CANCELLED` yang otomatis membebaskan slot), tambah walk-in booking manual, tombol follow-up WhatsApp pelanggan, serta **Export PDF** & **Export Excel**.

---

## Setup Lokal & Koneksi Neon Database

### 1. Salin Environment Variables
Buat file `.env` di root proyek berdasarkan `.env.example`:

```env
DATABASE_URL="postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require"
NEXT_PUBLIC_ADMIN_WHATSAPP="6281234567890"
```

> **Tips Neon:** Salin *Connection String* dari dashboard [Neon Console](https://console.neon.tech) (pastikan menyertakan `?sslmode=require`).

### 2. Install Dependencies, Push Schema & Seed Data

```bash
npm install
npx prisma generate
npx prisma db push
npx prisma db seed
```

Perintah `npx prisma db seed` akan mengisi database dengan data dummy realistis:
- **16 item Menu** di 4 kategori
- **10 item Inventory** (termasuk beberapa bahan yang sengaja berada di bawah batas minimum untuk mendemonstrasikan alert stok menipis)
- **18 transaksi Kasir POS** selama 7 hari terakhir agar seluruh grafik Dashboard terisi penuh
- **6 reservasi Meeting Room** (kemarin, hari ini, dan besok)

### 3. Jalankan Server Pengembangan

```bash
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser atau mobile emulator.

---

## Deploy ke Vercel

1. Push repository ini ke GitHub/GitLab/Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com/new) dan impor repository.
3. Pada bagian **Environment Variables**, tambahkan:
   - `DATABASE_URL` = Connection String PostgreSQL dari Neon (`?sslmode=require`)
   - `NEXT_PUBLIC_ADMIN_WHATSAPP` = Nomor WhatsApp admin format `628xxxxxxxxxx` (opsional)
4. Klik **Deploy**. Script `postinstall` (`prisma generate`) dan `build` (`prisma generate && next build`) sudah dikonfigurasi di `package.json`.
5. Setelah schema ter-push (`npx prisma db push`) dan ter-seed (`npx prisma db seed`) ke database Neon production Anda, aplikasi siap digunakan secara penuh.
