"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard, ReceiptText, History, Users, UserRound, Package, Coins, Ticket, Landmark,
  ShieldCheck, LogOut, Menu, X, Flower2,
} from "lucide-react";

type Item = { href: string; label: string; icon: React.ComponentType<{ className?: string }>; admin?: boolean };

const ITEMS: Item[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pos", label: "Kasir (POS)", icon: ReceiptText },
  { href: "/transactions", label: "Riwayat Transaksi", icon: History },
  { href: "/customers", label: "Customer", icon: Users },
  { href: "/therapists", label: "Terapis", icon: UserRound },
  { href: "/packages", label: "Paket & Add-On", icon: Package, admin: true },
  { href: "/bonuses", label: "Bonus Terapis", icon: Coins, admin: true },
  { href: "/vouchers", label: "Voucher & Loyalty", icon: Ticket, admin: true },
  { href: "/finance", label: "Keuangan & Laporan", icon: Landmark, admin: true },
  { href: "/users", label: "Pengguna & Data", icon: ShieldCheck, admin: true },
];

export default function Sidebar({
  role, fullName, username, logoutAction,
}: {
  role: "admin" | "kasir"; fullName: string; username: string; logoutAction: () => Promise<void>;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = ITEMS.filter((i) => !i.admin || role === "admin");

  const nav = (
    <>
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-spa-accent text-spa-primary">
          <Flower2 className="h-6 w-6" />
        </div>
        <div>
          <p className="text-sm font-extrabold leading-tight text-white">Terapi &amp; Spa</p>
          <p className="text-[11px] text-white/60">{role === "admin" ? "Panel Super Admin" : "Panel Kasir"}</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {items.map((i) => {
          const active = pathname === i.href || pathname.startsWith(i.href + "/");
          const Icon = i.icon;
          return (
            <Link
              key={i.href}
              href={i.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition ${
                active
                  ? "bg-spa-accent text-spa-primary"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-[18px] w-[18px]" />
              {i.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/15 p-4">
        <div className="mb-3 flex items-center gap-3">
          <div className="grid h-9 w-9 place-items-center rounded-full bg-spa-accent text-sm font-extrabold text-spa-primary">
            {fullName.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-white">{fullName}</p>
            <p className="truncate text-[11px] text-white/60">@{username}</p>
          </div>
        </div>
        <form action={logoutAction}>
          <button className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/25 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/10">
            <LogOut className="h-4 w-4" /> Keluar
          </button>
        </form>
      </div>
    </>
  );

  return (
    <>
      <button
        aria-label="Buka menu"
        onClick={() => setOpen(true)}
        className="fixed left-3 top-3 z-30 grid h-10 w-10 place-items-center rounded-lg bg-spa-primary text-white lg:hidden print:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={() => setOpen(false)} />}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-spa-primary transition-transform print:hidden lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <button
          aria-label="Tutup menu"
          onClick={() => setOpen(false)}
          className="absolute right-3 top-4 text-white/70 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
        {nav}
      </aside>
    </>
  );
}
