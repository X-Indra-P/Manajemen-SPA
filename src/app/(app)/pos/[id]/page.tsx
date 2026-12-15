import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Hourglass } from "lucide-react";
import { requireUser } from "@/lib/auth";
import { all, one } from "@/lib/db";
import { expireVouchers } from "@/lib/domain";
import { fmtDateTime } from "@/lib/format";
import { addAddonItem, addPackageItem, cancelBill, payBill, removeItem } from "@/actions/pos";
import PosWorkspace, {
  type AddonOption,
  type BillItemRow,
  type PackageOption,
  type TherapistChoice,
  type VoucherChoice,
} from "@/components/pos-workspace";
import { Badge, Flash, PageHeader, btn, readSP, type SP } from "@/components/ui";

export default async function BillPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: SP;
}) {
  await requireUser();
  const { id } = await params;
  const { error, ok } = await readSP(searchParams);
  const bill = one<{
    id: number;
    invoice_no: string;
    status: string;
    subtotal: number;
    created_at: string;
    customer_id: number;
    customer: string;
    customer_code: string;
    phone: string | null;
    notes: string | null;
  }>(
    `SELECT t.id, t.invoice_no, t.status, t.subtotal, t.created_at, t.customer_id,
        c.name AS customer, c.customer_code, c.phone, c.notes
     FROM transactions t
     JOIN customers c ON c.id = t.customer_id
     WHERE t.id = ?`,
    Number(id),
  );
  if (!bill) notFound();
  if (bill.status === "paid") redirect(`/transactions/${bill.id}`);
  expireVouchers();

  const items = all<BillItemRow>(
    `SELECT ti.id, ti.item_type, ti.item_name, ti.duration_minutes, ti.price,
        ti.therapist_id, th.name AS therapist
     FROM transaction_items ti
     JOIN therapists th ON th.id = ti.therapist_id
     WHERE ti.transaction_id = ?
     ORDER BY ti.id`,
    bill.id,
  );

  const packages = all<PackageOption>(
    "SELECT id, package_name, description, duration_minutes, price FROM packages WHERE is_active=1 ORDER BY duration_minutes, package_name",
  );
  const addons = all<AddonOption>(
    "SELECT id, addon_name, price FROM addons WHERE is_active=1 ORDER BY addon_name",
  );
  const freeTherapists = all<TherapistChoice>(
    "SELECT id, name FROM therapists WHERE is_active=1 AND status='available' ORDER BY name",
  );
  const billTherapists = all<{ id: number; name: string }>(
    `SELECT DISTINCT th.id, th.name
     FROM transaction_items ti
     JOIN therapists th ON th.id = ti.therapist_id
     WHERE ti.transaction_id = ? AND th.is_active = 1
     ORDER BY th.name`,
    bill.id,
  );
  const addonTherapists: TherapistChoice[] = [
    ...billTherapists.map((t) => ({ ...t, own: true })),
    ...freeTherapists
      .filter((f) => !billTherapists.some((b) => b.id === f.id))
      .map((t) => ({ ...t, own: false })),
  ];

  const rawVouchers = all<{
    voucher_code: string;
    nominal_value: number;
    expired_at: string | null;
    customer_id: number | null;
  }>(
    `SELECT voucher_code, nominal_value, expired_at, customer_id
     FROM vouchers
     WHERE status='active' AND (customer_id IS NULL OR customer_id=?)
     ORDER BY CASE WHEN customer_id=? THEN 0 ELSE 1 END, expired_at
     LIMIT 10`,
    bill.customer_id,
    bill.customer_id,
  );
  const vouchers: VoucherChoice[] = rawVouchers.map((v) => ({
    voucher_code: v.voucher_code,
    nominal_value: v.nominal_value,
    expired_at: v.expired_at,
    is_personal: v.customer_id === bill.customer_id,
  }));

  return (
    <div className="space-y-5">
      <PageHeader
        title={`Kasir • ${bill.invoice_no}`}
        subtitle={`Tamu: ${bill.customer} (${bill.customer_code}) • Sesi dibuka ${fmtDateTime(bill.created_at)}`}
      >
        <Badge tone="gold">
          <Hourglass className="mr-1 h-3 w-3" /> Sesi Terapi Berjalan
        </Badge>
        <Link href="/pos" className={btn.outline}>
          <ArrowLeft className="h-4 w-4" /> Lobi Kasir
        </Link>
      </PageHeader>

      <Flash error={error} ok={ok} />

      <PosWorkspace
        bill={{
          id: bill.id,
          invoice_no: bill.invoice_no,
          subtotal: bill.subtotal,
          created_at_label: fmtDateTime(bill.created_at),
          customer: bill.customer,
          customer_code: bill.customer_code,
          phone: bill.phone,
          notes: bill.notes,
        }}
        items={items}
        packages={packages}
        addons={addons}
        freeTherapists={freeTherapists}
        addonTherapists={addonTherapists}
        vouchers={vouchers}
        addPackageAction={addPackageItem}
        addAddonAction={addAddonItem}
        removeItemAction={removeItem}
        payBillAction={payBill}
        cancelBillAction={cancelBill}
      />
    </div>
  );
}
