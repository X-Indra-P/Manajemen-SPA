"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center justify-center gap-2 rounded-lg border border-spa-border bg-white px-4 py-2 text-sm font-semibold text-spa-text transition hover:border-spa-primary"
    >
      <Printer className="h-4 w-4" /> Cetak
    </button>
  );
}
