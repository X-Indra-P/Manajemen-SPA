# Sistem Manajemen Terapi & Spa

Aplikasi web operasional terpadu berbasis **Next.js (App Router + TypeScript + Tailwind CSS)** dan **Database Lokal SQLite** untuk mengelola kasir (Point of Sale / Open Bill), pelanggan, penugasan terapis, perhitungan bonus otomatis, voucher & loyalty, hingga buku kas dan ekspor laporan keuangan PDF.

## Fitur Utama (8 Modul)

1. **Dashboard & Manajemen Pengguna (RBAC)**: Pemisahan hak akses **Super Admin (Owner)** dan **Kasir (Front Desk)** disertai ringkasan metrik harian & analitik pendapatan.
2. **Manajemen Customer**: Pendaftaran cepat, pencarian instan, catatan preferensi tamu, serta riwayat kunjungan.
3. **Manajemen Terapis**: Pengaturan status ketersediaan (*Tersedia*, *Sedang Bertugas*, *Libur*), log penugasan, dan rekap bonus.
4. **Master Paket & Add-On**: Konfigurasi paket terapi berdurasi menit, layanan tambahan (*add-on*), harga jual, dan skema komisi terapis.
5. **Terminal Kasir POS & Invoice PDF**:
   - Pemisahan mode **Cari Customer** (*live search*) dan **+ Customer Baru**.
   - Penguncian otomatis **1 Customer = Maksimal 1 Sesi Aktif (Open Bill)**.
   - Katalog layanan visual (multi-paket & multi-terapis, tambah *add-on* di tengah sesi).
   - Kalkulator pembayaran *real-time* (tunai, voucher, atau kombinasi) beserta cetak & unduh **Invoice PDF**.
6. **Bonus Terapis**: Kalkulasi otomatis dari transaksi lunas, alur persetujuan (*Approve*) & pencairan (*Cairkan*) yang otomatis tercatat ke pengeluaran usaha.
7. **Voucher & Loyalty**: Penerbitan voucher jual serta aturan voucher *reward* otomatis berdasarkan minimal transaksi.
8. **Keuangan & Pusat Laporan PDF**: Buku kas pemasukan/pengeluaran operasional serta ekspor 4 laporan PDF berfilter tanggal.

## Persyaratan Sistem

- **Node.js** `v22.5+` (menggunakan modul bawaan `node:sqlite`)
- **npm** `v10+`

## Cara Menjalankan

```bash
# 1. Instal dependensi
npm install

# 2. Jalankan server pengembangan
npm run dev
```

Buka http://localhost:3000 di browser. Saat pertama kali dijalankan, aplikasi otomatis menginisialisasi database SQLite lokal pada `data/spa-management.sqlite` beserta akun contoh awal:

- **Super Admin**: `admin` / `admin123`
- **Kasir**: `kasir` / `kasir123`
