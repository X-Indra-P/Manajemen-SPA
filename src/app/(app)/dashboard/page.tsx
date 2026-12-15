import Link from "next/link";
import {
  ReceiptText, UserPlus, Ticket, Landmark, Users, Package, TrendingUp, Wallet, Clock, ArrowRight,
  CheckCircle2, UserRound, Coins, Hourglass, Download, TriangleAlert, Sparkles,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getDashboard } from "@/lib/data";
import { fmtDateTime, longToday, monthLabel, monthShort, rupiah, rupiahShort, timeAgo } from "@/lib/format";
import { Card, Flash, readSP, type SP, btn } from "@/components/ui";

const growthBadge = (v: number) => (
  <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold ${v >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"}`}>
    {v >= 0 ? "+" : ""}{v}%
  </span>
);

export default async function DashboardPage({ searchParams }: { searchParams: SP }) {
  const user = await requireUser();
  const isAdmin = user.role === "admin";
  const { error, ok } = await readSP(searchParams);
  const d = getDashboard();

  const activityIcon = { paid: CheckCircle2, open: Hourglass, customer: UserPlus, voucher: Ticket } as const;
  const activityTone = {
    paid: "bg-emerald-50 text-emerald-700", open: "bg-spa-accent/15 text-[#8a5f0a]",
    customer: "bg-sky-50 text-sky-700", voucher: "bg-violet-50 text-violet-700",
  } as const;

  return (
    <div className="space-y-6">
      <Flash error={error} ok={ok} />

      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-spa-primary to-spa-primary-soft p-6 text-white sm:p-8">
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-spa-accent/15" />
        <div className="absolute -bottom-20 right-40 h-56 w-56 rounded-full bg-white/5" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold sm:text-3xl">Selamat datang, {user.full_name}</h1>
            <p className="mt-1 text-sm text-white/70">Ringkasan operasional Terapi &amp; Spa hari ini.</p>
            <span className="mt-3 inline-block rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-semibold">
              {longToday()}
            </span>
          </div>
          {isAdmin && (
            <a href="/api/pdf/report/summary" className={`${btn.gold} ${btn.sm}`}>
              <Download className="h-4 w-4" /> Laporan Bulan Ini
            </a>
          )}
        </div>
        <div className="relative mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { icon: ReceiptText, label: "Transaksi Hari Ini", value: String(d.paidToday.c), note: `${d.yesterday.c} kemarin` },
            { icon: Hourglass, label: "Sesi Berjalan (Open Bill)", value: String(d.openBills), note: `${d.therapistStats.busy} terapis bertugas` },
            { icon: Wallet, label: "Pendapatan Hari Ini", value: rupiahShort(d.paidToday.s), note: `${rupiahShort(d.yesterday.s)} kemarin` },
            { icon: UserPlus, label: "Customer Baru Hari Ini", value: String(d.newCustToday), note: `${d.totalCustomers} total customer` },
          ].map((m) => (
            <div key={m.label} className="rounded-xl border border-white/20 bg-white/10 p-4 backdrop-blur">
              <m.icon className="mb-3 h-5 w-5 text-spa-accent" />
              <p className="text-xs font-semibold text-white/70">{m.label}</p>
              <p className="mt-1 text-2xl font-extrabold">{m.value}</p>
              <p className="mt-0.5 text-[11px] text-white/55">{m.note}</p>
            </div>
          ))}
        </div>
      </section>

      {/* KPI */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { icon: Users, label: "Total Customer", value: String(d.totalCustomers), sub: "terdaftar", pct: null as number | null, bar: Math.min(100, d.totalCustomers * 5) },
          { icon: Package, label: "Layanan Aktif", value: String(d.services), sub: "paket & add-on", pct: null, bar: Math.min(100, d.services * 8) },
          { icon: ReceiptText, label: "Transaksi Bulan Ini", value: String(d.cur.c), sub: `${d.last.c} bulan lalu`, pct: d.orderGrowth, bar: d.last.c ? Math.min(100, (d.cur.c / d.last.c) * 100) : 100 },
          { icon: Wallet, label: "Pendapatan Bulan Ini", value: rupiahShort(d.cur.s), sub: `${rupiahShort(d.last.s)} bulan lalu`, pct: d.monthGrowth, bar: d.last.s ? Math.min(100, (d.cur.s / d.last.s) * 100) : 100 },
        ].map((k) => (
          <div key={k.label} className="rounded-xl border border-spa-border bg-spa-surface p-5">
            <div className="flex items-start justify-between">
              <div className="grid h-10 w-10 place-items-center rounded-lg bg-spa-canvas text-spa-primary"><k.icon className="h-5 w-5" /></div>
              {k.pct !== null && growthBadge(k.pct)}
            </div>
            <p className="mt-3 text-2xl font-extrabold text-spa-text">{k.value}</p>
            <p className="text-sm font-semibold text-spa-text">{k.label}</p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-spa-canvas">
              <div className="h-full rounded-full bg-spa-accent" style={{ width: `${Math.max(4, k.bar)}%` }} />
            </div>
            <p className="mt-1.5 text-[11px] text-spa-muted">{k.sub}</p>
          </div>
        ))}
      </section>

      {/* Analitik & aktivitas */}
      <section className="grid gap-6 xl:grid-cols-3">
        {isAdmin ? (
          <Card className="xl:col-span-2" title="Analitik Pendapatan" subtitle="Performa pendapatan 3 bulan terakhir">
            <div className="space-y-4">
              {d.months.map((m, i) => {
                const prevS = i > 0 ? d.months[i - 1].s : 0;
                const pct = prevS ? Math.round(((m.s - prevS) / prevS) * 1000) / 10 : null;
                return (
                  <div key={m.month}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-bold text-spa-text">{monthShort(m.month)} <span className="text-xs font-normal text-spa-muted">• {m.c} transaksi</span></span>
                      <span className="flex items-center gap-2">{pct !== null && growthBadge(pct)}<b>{rupiahShort(m.s)}</b></span>
                    </div>
                    <div className="h-8 overflow-hidden rounded-lg bg-spa-canvas">
                      <div
                        className="flex h-full items-center justify-end rounded-lg bg-spa-primary pr-3 text-xs font-bold text-white"
                        style={{ width: `${Math.max(8, (m.s / d.maxRev) * 100)}%` }}
                      >
                        {Math.round((m.s / d.maxRev) * 100)}%
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-spa-border pt-5 lg:grid-cols-4">
              {[
                { l: "Total Pendapatan", v: rupiahShort(d.revenue3), i: Wallet },
                { l: "Pertumbuhan", v: `${d.monthGrowth >= 0 ? "+" : ""}${d.monthGrowth}%`, i: TrendingUp },
                { l: "Rata-rata / Bulan", v: rupiahShort(d.revenue3 / 3), i: Sparkles },
                { l: "Total Transaksi", v: String(d.orders3), i: ReceiptText },
              ].map((b) => (
                <div key={b.l} className="rounded-lg border border-spa-border bg-spa-canvas p-3 text-center">
                  <b.i className="mx-auto mb-1 h-4 w-4 text-spa-accent" />
                  <p className="text-lg font-extrabold text-spa-text">{b.v}</p>
                  <p className="text-[11px] text-spa-muted">{b.l}</p>
                </div>
              ))}
            </div>
          </Card>
        ) : (
          <Card className="xl:col-span-2" title="Status Terapis Hari Ini" subtitle="Ketersediaan terapis aktif">
            <div className="grid grid-cols-3 gap-3 text-center">
              {[
                { l: "Tersedia", v: d.therapistStats.avail ?? 0 },
                { l: "Sedang Bertugas", v: d.therapistStats.busy ?? 0 },
                { l: "Total Aktif", v: d.therapistStats.total ?? 0 },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-spa-border bg-spa-canvas p-5">
                  <p className="text-3xl font-extrabold">{s.v}</p>
                  <p className="text-xs text-spa-muted">{s.l}</p>
                </div>
              ))}
            </div>
            <Link href="/therapists" className={`${btn.outline} mt-4`}>Lihat terapis <ArrowRight className="h-4 w-4" /></Link>
          </Card>
        )}

        <Card title="Aktivitas Terbaru" subtitle="Pembaruan terkini" action={<span className="flex items-center gap-1.5 text-xs font-bold text-emerald-700"><span className="h-2 w-2 rounded-full bg-emerald-500" />Live</span>}>
          <ul className="space-y-4">
            {d.activity.map((a, i) => {
              const Icon = activityIcon[a.kind as keyof typeof activityIcon];
              return (
                <li key={i} className="flex gap-3">
                  <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${activityTone[a.kind as keyof typeof activityTone]}`}>
                    <Icon className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 text-sm">
                    <p className="font-semibold leading-snug text-spa-text">{a.title}</p>
                    {(a.kind === "paid" || a.kind === "voucher") && <p className="font-bold text-emerald-700">{rupiah(Number(a.detail))}</p>}
                    <p className="text-[11px] text-spa-muted">{timeAgo(a.at)} • {fmtDateTime(a.at)}</p>
                  </div>
                </li>
              );
            })}
          </ul>
          <Link href="/transactions" className="mt-5 inline-flex items-center gap-1 text-sm font-bold text-spa-primary hover:underline">
            Lihat semua transaksi <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>
      </section>

      {/* Aksi cepat & top terapis */}
      <section className="grid gap-6 xl:grid-cols-2">
        <Card title="Aksi Cepat" subtitle="Tugas yang sering dilakukan">
          <div className="grid grid-cols-2 gap-3">
            {[
              { href: "/pos", label: "Transaksi Baru", sub: "Buat invoice sementara", icon: ReceiptText, cls: "bg-spa-primary text-white" },
              { href: "/customers", label: "Daftar Customer", sub: "Tambah & cari customer", icon: UserPlus, cls: "bg-spa-primary-soft text-white" },
              ...(isAdmin
                ? [
                    { href: "/vouchers", label: "Terbitkan Voucher", sub: "Jual atau program loyalty", icon: Ticket, cls: "bg-spa-accent text-spa-text" },
                    { href: "/finance", label: "Keuangan & Laporan", sub: "Kas dan ekspor PDF", icon: Landmark, cls: "bg-[#8a5f0a] text-white" },
                  ]
                : [
                    { href: "/transactions", label: "Riwayat Transaksi", sub: "Cetak ulang invoice", icon: Landmark, cls: "bg-spa-accent text-spa-text" },
                    { href: "/therapists", label: "Status Terapis", sub: "Cek ketersediaan", icon: UserRound, cls: "bg-[#8a5f0a] text-white" },
                  ]),
            ].map((a) => (
              <Link key={a.href} href={a.href} className={`group rounded-xl p-4 transition hover:-translate-y-0.5 ${a.cls}`}>
                <a.icon className="mb-6 h-6 w-6" />
                <p className="text-sm font-extrabold">{a.label}</p>
                <p className="text-[11px] opacity-75">{a.sub}</p>
              </Link>
            ))}
          </div>
        </Card>

        <Card title="Terapis Terbaik" subtitle={`Pendapatan layanan ${monthLabel(d.cur.month)}`} action={<Link href="/therapists" className="text-sm font-bold text-spa-primary hover:underline">Lihat semua</Link>}>
          {d.topTherapists.length === 0 ? (
            <p className="py-6 text-center text-sm text-spa-muted">Belum ada transaksi bulan ini.</p>
          ) : (
            <ul className="space-y-3">
              {d.topTherapists.map((t, i) => (
                <li key={t.code} className="flex items-center gap-4 rounded-lg border border-spa-border bg-white p-3">
                  <span className={`grid h-10 w-10 place-items-center rounded-lg text-sm font-extrabold ${i === 0 ? "bg-spa-accent text-spa-primary" : "bg-spa-canvas text-spa-primary"}`}>
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{t.name}</p>
                    <p className="text-[11px] text-spa-muted">{t.sessions} layanan • {t.code}</p>
                  </div>
                  <p className="text-sm font-extrabold">{rupiahShort(t.revenue)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>

      {/* Perlu tindakan */}
      <Card
        title="Perlu Tindakan"
        subtitle="Hal yang membutuhkan perhatian Anda"
        action={
          <span className="rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-700">
            {d.openBills + (isAdmin ? d.pendingBonus.c + d.expiringVouchers : 0)} item
          </span>
        }
      >
        <div className="grid gap-4 md:grid-cols-3">
          <Link href="/pos" className="rounded-xl border border-spa-accent/50 bg-spa-accent/10 p-5 transition hover:border-spa-accent">
            <div className="mb-4 flex items-center justify-between">
              <span className="grid h-10 w-10 place-items-center rounded-lg bg-spa-accent text-spa-primary"><Clock className="h-5 w-5" /></span>
              <span className="text-2xl font-extrabold">{d.openBills}</span>
            </div>
            <p className="font-extrabold">Sesi Terapi Berjalan</p>
            <p className="mb-4 text-xs text-spa-muted">Invoice sementara yang belum dilunasi</p>
            <span className="inline-flex items-center gap-1 text-sm font-bold text-spa-primary">Buka kasir <ArrowRight className="h-4 w-4" /></span>
          </Link>
          {isAdmin ? (
            <>
              <Link href="/bonuses" className="rounded-xl border border-spa-primary/25 bg-spa-primary/5 p-5 transition hover:border-spa-primary">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-spa-primary text-white"><Coins className="h-5 w-5" /></span>
                  <span className="text-2xl font-extrabold">{d.pendingBonus.c}</span>
                </div>
                <p className="font-extrabold">Bonus Menunggu Proses</p>
                <p className="mb-4 text-xs text-spa-muted">Total {rupiah(d.pendingBonus.s)} belum dicairkan</p>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-spa-primary">Tinjau bonus <ArrowRight className="h-4 w-4" /></span>
              </Link>
              <Link href="/vouchers" className="rounded-xl border border-red-200 bg-red-50 p-5 transition hover:border-red-400">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-red-600 text-white"><TriangleAlert className="h-5 w-5" /></span>
                  <span className="text-2xl font-extrabold">{d.expiringVouchers}</span>
                </div>
                <p className="font-extrabold">Voucher Segera Kedaluwarsa</p>
                <p className="mb-4 text-xs text-spa-muted">Berakhir dalam 7 hari ke depan</p>
                <span className="inline-flex items-center gap-1 text-sm font-bold text-red-700">Cek voucher <ArrowRight className="h-4 w-4" /></span>
              </Link>
            </>
          ) : (
            <>
              <Link href="/therapists" className="rounded-xl border border-spa-primary/25 bg-spa-primary/5 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-spa-primary text-white"><UserRound className="h-5 w-5" /></span>
                  <span className="text-2xl font-extrabold">{d.therapistStats.avail ?? 0}</span>
                </div>
                <p className="font-extrabold">Terapis Tersedia</p>
                <p className="text-xs text-spa-muted">Siap menerima sesi baru</p>
              </Link>
              <Link href="/customers" className="rounded-xl border border-sky-200 bg-sky-50 p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-600 text-white"><Users className="h-5 w-5" /></span>
                  <span className="text-2xl font-extrabold">{d.newCustToday}</span>
                </div>
                <p className="font-extrabold">Customer Baru Hari Ini</p>
                <p className="text-xs text-spa-muted">Terdaftar hari ini</p>
              </Link>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
