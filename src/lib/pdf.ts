import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import type { Invoice } from "./invoice";
import { fmtDate, fmtDateTime, nowStr, rupiah } from "./format";

const BROWN: [number, number, number] = [62, 39, 35];
const TEXT: [number, number, number] = [44, 30, 22];
const GOLD: [number, number, number] = [212, 155, 39];
const CREAM: [number, number, number] = [247, 239, 226];

const finalY = (doc: jsPDF) => (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;

export function invoicePdf(inv: Invoice): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a5" });
  const W = doc.internal.pageSize.getWidth();
  const m = 12;

  doc.setTextColor(...BROWN).setFont("helvetica", "bold").setFontSize(18).text("TERAPI & SPA", m, 18);
  doc.setFontSize(8).setFont("helvetica", "normal").setTextColor(120, 100, 85).text("Invoice Pembayaran", m, 23);
  doc.setTextColor(...TEXT).setFont("helvetica", "bold").setFontSize(11).text(inv.invoice_no, W - m, 17, { align: "right" });
  doc.setFont("helvetica", "normal").setFontSize(8).text(fmtDateTime(inv.paid_at), W - m, 22, { align: "right" });
  doc.setFillColor(...(inv.status === "paid" ? ([22, 128, 61] as [number, number, number]) : GOLD));
  doc.roundedRect(W - m - 18, 25, 18, 6, 1, 1, "F");
  doc.setTextColor(255, 255, 255).setFont("helvetica", "bold").setFontSize(8).text(inv.status === "paid" ? "LUNAS" : "DRAFT", W - m - 9, 29.2, { align: "center" });
  doc.setDrawColor(...BROWN).setLineWidth(0.6).line(m, 34, W - m, 34);

  doc.setTextColor(120, 100, 85).setFont("helvetica", "normal").setFontSize(8).text("Customer", m, 41);
  doc.setTextColor(...TEXT).setFont("helvetica", "bold").setFontSize(10).text(inv.customer, m, 46);
  if (inv.phone) doc.setFont("helvetica", "normal").setFontSize(8).text(inv.phone, m, 50);
  doc.setTextColor(120, 100, 85).setFont("helvetica", "normal").setFontSize(8).text("Kasir", W - m, 41, { align: "right" });
  doc.setTextColor(...TEXT).setFont("helvetica", "bold").setFontSize(10).text(inv.cashier, W - m, 46, { align: "right" });

  autoTable(doc, {
    startY: 55,
    margin: { left: m, right: m },
    head: [["Layanan", "Terapis", "Harga"]],
    body: inv.items.map((i) => [
      `${i.item_name}\n${i.item_type === "package" ? `Paket - ${i.duration_minutes} menit` : "Add-on"}`,
      i.therapist,
      rupiah(i.price),
    ]),
    headStyles: { fillColor: BROWN, textColor: 255, fontSize: 8 },
    bodyStyles: { fontSize: 8, textColor: TEXT, lineColor: [223, 205, 174], lineWidth: 0.1 },
    alternateRowStyles: { fillColor: CREAM },
    columnStyles: { 2: { halign: "right" } },
  });

  let y = finalY(doc) + 8;
  const line = (label: string, value: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal").setFontSize(bold ? 11 : 9).setTextColor(...TEXT);
    doc.text(label, W - m - 62, y);
    doc.text(value, W - m, y, { align: "right" });
    y += bold ? 7 : 5.5;
  };
  line("Subtotal", rupiah(inv.subtotal));
  if (inv.voucher_discount > 0) line(`Voucher (${inv.voucher_code})`, `- ${rupiah(inv.voucher_discount)}`);
  doc.setDrawColor(...BROWN).setLineWidth(0.4).line(W - m - 62, y - 3, W - m, y - 3);
  line("Total Bayar", rupiah(inv.total_amount), true);
  line("Dibayar tunai", rupiah(inv.cash_paid));

  doc.setFont("helvetica", "italic").setFontSize(8).setTextColor(120, 100, 85);
  doc.text("Terima kasih atas kunjungan Anda.", W / 2, doc.internal.pageSize.getHeight() - 12, { align: "center" });
  return doc.output("arraybuffer");
}

export type Section = {
  heading: string;
  head: string[];
  body: (string | number)[][];
  foot?: (string | number)[];
  rightCols?: number[];
};

export function reportPdf(title: string, period: string, sections: Section[], notes: [string, string][] = []): ArrayBuffer {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  const m = 14;
  doc.setTextColor(...BROWN).setFont("helvetica", "bold").setFontSize(16).text("TERAPI & SPA", m, 18);
  doc.setFontSize(13).setTextColor(...TEXT).text(title, m, 26);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(120, 100, 85).text(`Periode: ${period}`, m, 31);
  doc.text(`Dicetak: ${fmtDateTime(nowStr())}`, W - m, 31, { align: "right" });
  doc.setDrawColor(...BROWN).setLineWidth(0.6).line(m, 34, W - m, 34);

  let y = 40;
  if (notes.length) {
    autoTable(doc, {
      startY: y, margin: { left: m, right: m },
      body: notes, theme: "plain",
      styles: { fontSize: 10, textColor: TEXT },
      columnStyles: { 0: { fontStyle: "bold", cellWidth: 70 }, 1: { halign: "right", fontStyle: "bold" } },
    });
    y = finalY(doc) + 8;
  }
  for (const s of sections) {
    doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...BROWN).text(s.heading, m, y);
    const colStyles: Record<number, { halign: "right" }> = {};
    (s.rightCols ?? []).forEach((c) => (colStyles[c] = { halign: "right" }));
    autoTable(doc, {
      startY: y + 3, margin: { left: m, right: m },
      head: [s.head], body: s.body.length ? s.body : [[{ content: "Tidak ada data pada periode ini.", colSpan: s.head.length, styles: { halign: "center" } } as never]],
      foot: s.foot ? [s.foot] : undefined,
      headStyles: { fillColor: BROWN, textColor: 255, fontSize: 8 },
      footStyles: { fillColor: GOLD, textColor: TEXT, fontStyle: "bold", fontSize: 8 },
      bodyStyles: { fontSize: 8, textColor: TEXT, lineColor: [223, 205, 174], lineWidth: 0.1 },
      alternateRowStyles: { fillColor: CREAM },
      columnStyles: colStyles,
    });
    y = finalY(doc) + 10;
    if (y > 260) { doc.addPage(); y = 20; }
  }
  const pages = doc.getNumberOfPages();
  for (let p = 1; p <= pages; p++) {
    doc.setPage(p);
    doc.setFont("helvetica", "normal").setFontSize(8).setTextColor(150, 130, 115);
    doc.text(`Halaman ${p} dari ${pages}`, W - m, 290, { align: "right" });
  }
  return doc.output("arraybuffer");
}

export { fmtDate };
