import Link from "next/link";
import { Bell, Search } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { one } from "@/lib/db";
import { logoutAction } from "@/actions/auth";
import Sidebar from "@/components/sidebar";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  const open = one<{ c: number }>("SELECT COUNT(*) AS c FROM transactions WHERE status='draft'")!.c;
  return (
    <div className="min-h-screen">
      <Sidebar role={user.role} fullName={user.full_name} username={user.username} logoutAction={logoutAction} />
      <div className="lg:pl-64 print:pl-0">
        <header className="sticky top-0 z-20 flex items-center justify-end gap-3 border-b border-spa-border bg-spa-surface/95 px-4 py-3 pl-16 backdrop-blur lg:pl-6 print:hidden">
          <form action="/customers" className="relative mr-auto w-full max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-spa-muted" />
            <input
              name="q" placeholder="Cari customer (nama / telepon)"
              className="w-full rounded-lg border border-spa-border bg-white py-2 pl-9 pr-3 text-sm focus:border-spa-accent focus:outline-none focus:ring-1 focus:ring-spa-accent"
            />
          </form>
          <Link
            href="/pos" title="Sesi terapi berjalan"
            className="relative grid h-10 w-10 place-items-center rounded-lg border border-spa-border bg-white text-spa-primary hover:border-spa-primary"
          >
            <Bell className="h-5 w-5" />
            {open > 0 && (
              <span className="absolute -right-1.5 -top-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-spa-accent px-1 text-[10px] font-extrabold text-spa-primary">
                {open}
              </span>
            )}
          </Link>
          <div className="hidden text-right sm:block">
            <p className="text-sm font-bold leading-tight text-spa-text">{user.full_name}</p>
            <p className="text-[11px] text-spa-muted">{user.role === "admin" ? "Super Admin" : "Kasir"}</p>
          </div>
        </header>
        <main className="mx-auto max-w-[1400px] p-4 pt-6 sm:p-6 print:p-0">{children}</main>
      </div>
    </div>
  );
}
