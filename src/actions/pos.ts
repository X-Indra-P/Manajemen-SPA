"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { all, one, run, tx } from "@/lib/db";
import {
  UserError, createCustomer, expireVouchers, fail, genVoucherCode, int, nextInvoiceNo,
  recalcSubtotal, releaseTherapist, str, succeed,
} from "@/lib/domain";
import { addDays, monthStr, nowStr, todayStr } from "@/lib/format";
import { redirect } from "next/navigation";

function newBill(customerId: number, cashierId: number) {
  return tx(() => {
    const active = one<{ id: number; invoice_no: string }>(
      "SELECT id, invoice_no FROM transactions WHERE customer_id=? AND status='draft' LIMIT 1",
      customerId,
    );
    if (active) {
      const cust = one<{ name: string }>("SELECT name FROM customers WHERE id=?", customerId);
      throw new UserError(
        `Customer ${cust?.name ?? ""} sedang dalam sesi aktif (${active.invoice_no}). Selesaikan atau batalkan sesi tersebut terlebih dahulu.`,
      );
    }
    return run(
      `INSERT INTO transactions (invoice_no, customer_id, cashier_id, status, subtotal, voucher_discount, cash_paid, total_amount, created_at)
       VALUES (?,?,?,'draft',0,0,0,0,?)`,
      nextInvoiceNo(), customerId, cashierId, nowStr(),
    ).id;
  });
}

export async function createBill(formData: FormData) {
  const user = await requireUser();
  const customerId = int(formData.get("customer_id"));
  if (!one("SELECT 1 AS x FROM customers WHERE id=?", customerId)) fail("/pos", "Customer tidak ditemukan.");
  let id = 0;
  try {
    id = newBill(customerId, user.id);
  } catch (e) {
    if (e instanceof UserError) fail("/pos", e.message);
    throw e;
  }
  revalidatePath("/pos");
  redirect(`/pos/${id}`);
}

export async function registerCustomerFromPos(formData: FormData) {
  await requireUser();
  const name = str(formData.get("name"));
  const phone = str(formData.get("phone"));
  const notes = str(formData.get("notes"));
  if (!name) fail("/pos?tab=add", "Nama lengkap customer baru wajib diisi.");
  if (phone) {
    const existing = one<{ name: string }>("SELECT name FROM customers WHERE phone=?", phone);
    if (existing) {
      fail(
        `/pos?q=${encodeURIComponent(phone)}`,
        `Nomor telepon ${phone} sudah terdaftar atas nama ${existing.name}. Silakan pilih dari hasil pencarian.`,
      );
    }
  }
  const customerId = createCustomer(name, phone, notes);
  revalidatePath("/pos");
  revalidatePath("/customers");
  succeed(`/pos?selected=${customerId}`, `Customer ${name} berhasil disimpan ke daftar pelanggan.`);
}

export async function quickRegisterBill(formData: FormData) {
  const user = await requireUser();
  const name = str(formData.get("name"));
  const phone = str(formData.get("phone"));
  const notes = str(formData.get("notes"));
  if (!name) fail("/pos?tab=add", "Nama lengkap customer baru wajib diisi.");
  if (phone) {
    const existing = one<{ name: string }>("SELECT name FROM customers WHERE phone=?", phone);
    if (existing) {
      fail(
        `/pos?q=${encodeURIComponent(phone)}`,
        `Nomor telepon ${phone} sudah terdaftar atas nama ${existing.name}. Silakan mulai transaksi dari daftar Cari Customer.`,
      );
    }
  }
  const customerId = createCustomer(name, phone, notes);
  const id = newBill(customerId, user.id);
  revalidatePath("/pos");
  revalidatePath("/customers");
  redirect(`/pos/${id}`);
}

function getDraft(id: number) {
  return one<{ id: number }>("SELECT id FROM transactions WHERE id=? AND status='draft'", id);
}

export async function addPackageItem(formData: FormData) {
  await requireUser();
  const txId = int(formData.get("transaction_id"));
  const back = `/pos/${txId}`;
  if (!getDraft(txId)) fail("/pos", "Invoice sementara tidak ditemukan atau sudah lunas.");
  const pkg = one<{ id: number; package_name: string; duration_minutes: number; price: number; base_bonus: number }>(
    "SELECT * FROM packages WHERE id=? AND is_active=1", int(formData.get("package_id")),
  );
  if (!pkg) fail(back, "Pilih paket terapi yang valid.");
  const thId = int(formData.get("therapist_id"));
  const th = one<{ status: string }>("SELECT status FROM therapists WHERE id=? AND is_active=1", thId);
  if (!th || th.status !== "available") fail(back, "Terapis tidak tersedia. Pilih terapis dengan status tersedia.");
  tx(() => {
    run(
      `INSERT INTO transaction_items (transaction_id, item_type, item_id, item_name, duration_minutes, therapist_id, price, bonus_amount)
       VALUES (?,?,?,?,?,?,?,?)`,
      txId, "package", pkg.id, pkg.package_name, pkg.duration_minutes, thId, pkg.price, pkg.base_bonus,
    );
    run("UPDATE therapists SET status='busy' WHERE id=?", thId);
    recalcSubtotal(txId);
  });
  revalidatePath("/pos");
  succeed(back, `${pkg.package_name} ditambahkan.`);
}

export async function addAddonItem(formData: FormData) {
  await requireUser();
  const txId = int(formData.get("transaction_id"));
  const back = `/pos/${txId}`;
  if (!getDraft(txId)) fail("/pos", "Invoice sementara tidak ditemukan atau sudah lunas.");
  const addon = one<{ id: number; addon_name: string; price: number; addon_bonus: number }>(
    "SELECT * FROM addons WHERE id=? AND is_active=1", int(formData.get("addon_id")),
  );
  if (!addon) fail(back, "Pilih layanan add-on yang valid.");
  const thId = int(formData.get("therapist_id"));
  const th = one<{ status: string }>("SELECT status FROM therapists WHERE id=? AND is_active=1", thId);
  const onBill = one("SELECT 1 AS x FROM transaction_items WHERE transaction_id=? AND therapist_id=?", txId, thId);
  if (!th || (th.status !== "available" && !onBill)) fail(back, "Terapis tidak tersedia untuk add-on ini.");
  tx(() => {
    run(
      `INSERT INTO transaction_items (transaction_id, item_type, item_id, item_name, duration_minutes, therapist_id, price, bonus_amount)
       VALUES (?,?,?,?,NULL,?,?,?)`,
      txId, "addon", addon.id, addon.addon_name, thId, addon.price, addon.addon_bonus,
    );
    run("UPDATE therapists SET status='busy' WHERE id=?", thId);
    recalcSubtotal(txId);
  });
  revalidatePath("/pos");
  succeed(back, `Add-on ${addon.addon_name} ditambahkan.`);
}

export async function removeItem(formData: FormData) {
  await requireUser();
  const itemId = int(formData.get("item_id"));
  const item = one<{ transaction_id: number; therapist_id: number }>(
    `SELECT ti.transaction_id, ti.therapist_id FROM transaction_items ti
     JOIN transactions t ON t.id = ti.transaction_id WHERE ti.id=? AND t.status='draft'`, itemId,
  );
  if (!item) fail("/pos", "Item tidak ditemukan.");
  tx(() => {
    run("DELETE FROM transaction_items WHERE id=?", itemId);
    recalcSubtotal(item.transaction_id);
    releaseTherapist(item.therapist_id);
  });
  revalidatePath("/pos");
  succeed(`/pos/${item.transaction_id}`, "Item dihapus dari invoice sementara.");
}

export async function cancelBill(formData: FormData) {
  await requireUser();
  const txId = int(formData.get("transaction_id"));
  if (!getDraft(txId)) fail("/pos", "Invoice sementara tidak ditemukan.");
  tx(() => {
    const ths = all<{ therapist_id: number }>("SELECT DISTINCT therapist_id FROM transaction_items WHERE transaction_id=?", txId);
    run("DELETE FROM transaction_items WHERE transaction_id=?", txId);
    run("DELETE FROM transactions WHERE id=? AND status='draft'", txId);
    ths.forEach((t) => releaseTherapist(t.therapist_id));
  });
  revalidatePath("/pos");
  succeed("/pos", "Invoice sementara dibatalkan.");
}

export async function payBill(formData: FormData) {
  await requireUser();
  const txId = int(formData.get("transaction_id"));
  const back = `/pos/${txId}`;
  const voucherCode = str(formData.get("voucher_code")).toUpperCase();
  const cashReceived = int(formData.get("cash_received"));
  expireVouchers();

  try {
    tx(() => {
      const bill = one<{ id: number; customer_id: number; subtotal: number }>(
        "SELECT id, customer_id, subtotal FROM transactions WHERE id=? AND status='draft'", txId,
      );
      if (!bill) throw new UserError("Invoice sementara tidak ditemukan atau sudah lunas.");
      const items = all<{ id: number; therapist_id: number; bonus_amount: number }>(
        "SELECT id, therapist_id, bonus_amount FROM transaction_items WHERE transaction_id=?", txId,
      );
      if (items.length === 0) throw new UserError("Tambahkan minimal satu paket sebelum pembayaran.");

      let discount = 0;
      if (voucherCode) {
        const v = one<{ id: number; nominal_value: number; status: string; expired_at: string | null; customer_id: number | null }>(
          "SELECT * FROM vouchers WHERE voucher_code=?", voucherCode,
        );
        if (!v) throw new UserError(`Kode voucher ${voucherCode} tidak ditemukan.`);
        if (v.status === "used") throw new UserError("Voucher sudah pernah digunakan.");
        if (v.status === "expired" || (v.expired_at && v.expired_at < todayStr()))
          throw new UserError("Voucher sudah kedaluwarsa.");
        if (v.customer_id && v.customer_id !== bill.customer_id)
          throw new UserError("Voucher ini terdaftar untuk customer lain.");
        discount = Math.min(v.nominal_value, bill.subtotal);
        run("UPDATE vouchers SET status='used', used_at=? WHERE id=?", nowStr(), v.id);
      }
      const total = bill.subtotal - discount;
      if (cashReceived < total)
        throw new UserError(`Uang tunai kurang. Total yang harus dibayar tunai adalah ${total.toLocaleString("id-ID")}.`);

      const paidAt = nowStr();
      run(
        `UPDATE transactions SET status='paid', voucher_code=?, voucher_discount=?, cash_paid=?, total_amount=?, paid_at=? WHERE id=?`,
        voucherCode || null, discount, total, total, paidAt, txId,
      );
      const period = monthStr();
      for (const it of items) {
        run(
          "INSERT INTO therapist_bonuses (therapist_id, transaction_item_id, period_month, amount, approval_status) VALUES (?,?,?,?, 'pending')",
          it.therapist_id, it.id, period, it.bonus_amount,
        );
      }
      new Set(items.map((i) => i.therapist_id)).forEach((id) => releaseTherapist(id));

      const loyalty = one<{ is_enabled: number; min_transaction_amount: number; reward_nominal: number; validity_days: number }>(
        "SELECT * FROM loyalty_settings WHERE id=1",
      );
      if (loyalty && loyalty.is_enabled && total >= loyalty.min_transaction_amount && loyalty.reward_nominal > 0) {
        run(
          `INSERT INTO vouchers (voucher_code, source_type, nominal_value, sell_price, status, expired_at, customer_id, created_at)
           VALUES (?, 'reward', ?, 0, 'active', ?, ?, ?)`,
          genVoucherCode("RWD"), loyalty.reward_nominal, addDays(todayStr(), loyalty.validity_days), bill.customer_id, paidAt,
        );
      }
    });
  } catch (e) {
    if (e instanceof UserError) fail(back, e.message);
    throw e;
  }
  revalidatePath("/", "layout");
  succeed(`/transactions/${txId}`, "Pembayaran berhasil. Invoice berstatus LUNAS.");
}
