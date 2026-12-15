import { getCurrentUser } from "@/lib/auth";
import { getInvoice } from "@/lib/invoice";
import { invoicePdf } from "@/lib/pdf";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const inv = getInvoice(Number(id));
  if (!inv) return new Response("Invoice tidak ditemukan", { status: 404 });
  return new Response(invoicePdf(inv), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${inv.invoice_no}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
