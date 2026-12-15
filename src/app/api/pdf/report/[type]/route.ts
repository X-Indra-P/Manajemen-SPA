import { getCurrentUser } from "@/lib/auth";
import { fmtDate, fmtDateTime, monthLabel, rupiah } from "@/lib/format";
import { reportPdf, type Section } from "@/lib/pdf";
import { bonusReport, cashbook, defaultRange, financeSummary, transactionReport, voucherReport } from "@/lib/reports";

const STATUS_V: Record<string, string> = { active: "Aktif", used: "Terpakai", expired: "Kedaluwarsa" };

export async function GET(req: Request, ctx: { params: Promise<{ type: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  if (user.role !== "admin") return new Response("Khusus Super Admin", { status: 403 });

  const { type } = await ctx.params;
  const url = new URL(req.url);
  const { from, to } = defaultRange(url.searchParams.get("from") ?? undefined, url.searchParams.get("to") ?? undefined);
  const period = `${fmtDate(from)} s/d ${fmtDate(to)}`;
  let title = "";
  let sections: Section[] = [];
  let notes: [string, string][] = [];

  if (type === "summary") {
    title = "Laporan Ringkasan Keuangan & Buku Kas";
    const s = financeSummary(from, to);
    notes = [
      ["Pemasukan transaksi POS", rupiah(s.incomeTx.s)],
      ["Pemasukan penjualan voucher", rupiah(s.incomeVoucher.s)],
      ["Total pemasukan", rupiah(s.income)],
      ["Total pengeluaran", rupiah(s.expenses.s)],
      ["Laba bersih (kas)", rupiah(s.net)],
    ];
    const rows = cashbook(from, to);
    sections = [
      {
        heading: "Pengeluaran per Kategori",
        head: ["Kategori", "Total"],
        body: s.byCategory.map((c) => [c.category, rupiah(c.s)]),
        rightCols: [1],
      },
      {
        heading: "Buku Kas",
        head: ["Tanggal", "Jenis", "Kategori", "Keterangan", "Nominal"],
        body: rows.map((r) => [fmtDate(r.date), r.kind === "in" ? "Masuk" : "Keluar", r.category, r.description, (r.kind === "in" ? "+ " : "- ") + rupiah(r.amount)]),
        rightCols: [4],
      },
    ];
  } else if (type === "transactions") {
    title = "Laporan Transaksi POS";
    const rows = transactionReport(from, to);
    sections = [{
      heading: `${rows.length} transaksi lunas`,
      head: ["Invoice", "Waktu", "Customer", "Kasir", "Subtotal", "Voucher", "Total"],
      body: rows.map((r) => [r.invoice_no, fmtDateTime(r.paid_at), r.customer, r.cashier, rupiah(r.subtotal), rupiah(r.voucher_discount), rupiah(r.total_amount)]),
      foot: ["", "", "", "Jumlah", rupiah(rows.reduce((a, r) => a + r.subtotal, 0)), rupiah(rows.reduce((a, r) => a + r.voucher_discount, 0)), rupiah(rows.reduce((a, r) => a + r.total_amount, 0))],
      rightCols: [4, 5, 6],
    }];
  } else if (type === "vouchers") {
    title = "Laporan Penggunaan Voucher";
    const rows = voucherReport(from, to);
    sections = [{
      heading: `${rows.length} voucher`,
      head: ["Kode", "Jenis", "Nominal", "Harga Jual", "Status", "Dibuat", "Dipakai", "Berlaku s/d", "Customer"],
      body: rows.map((r) => [r.voucher_code, r.source_type === "sold" ? "Dijual" : "Reward", rupiah(r.nominal_value), rupiah(r.sell_price), STATUS_V[r.status], fmtDate(r.created_at), fmtDate(r.used_at), fmtDate(r.expired_at), r.customer ?? "-"]),
      rightCols: [2, 3],
    }];
  } else if (type === "bonuses") {
    title = "Rekap Bonus Terapis";
    const rows = bonusReport(from, to);
    sections = [{
      heading: "Rekap per terapis & periode",
      head: ["Periode", "Terapis", "Item", "Total", "Menunggu", "Disetujui", "Dibayarkan"],
      body: rows.map((r) => [monthLabel(r.period_month), r.therapist, r.items, rupiah(r.total), rupiah(r.pending), rupiah(r.approved), rupiah(r.paid)]),
      foot: ["", "Jumlah", rows.reduce((a, r) => a + r.items, 0), rupiah(rows.reduce((a, r) => a + r.total, 0)), rupiah(rows.reduce((a, r) => a + r.pending, 0)), rupiah(rows.reduce((a, r) => a + r.approved, 0)), rupiah(rows.reduce((a, r) => a + r.paid, 0))],
      rightCols: [2, 3, 4, 5, 6],
    }];
  } else {
    return new Response("Jenis laporan tidak dikenal", { status: 404 });
  }

  return new Response(reportPdf(title, period, sections, notes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="laporan-${type}-${from}_${to}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
