"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { all, one, run, tx } from "@/lib/db";
import { fail, genVoucherCode, int, str, succeed } from "@/lib/domain";
import { addDays, nowStr, todayStr } from "@/lib/format";
import { getDb } from "@/lib/db";
import { clearData, seedSampleData } from "@/lib/seed";
import { hashPassword } from "@/lib/password";

/* ---------------- Bonus ---------------- */

export async function approveBonuses(formData: FormData) {
  await requireAdmin();
  const th = int(formData.get("therapist_id"));
  const month = str(formData.get("month"));
  const r = run(
    "UPDATE therapist_bonuses SET approval_status='approved' WHERE therapist_id=? AND period_month=? AND approval_status='pending'",
    th, month,
  );
  revalidatePath("/bonuses");
  succeed(`/bonuses?month=${month}`, `${r.changes} catatan bonus disetujui.`);
}

export async function payBonuses(formData: FormData) {
  const admin = await requireAdmin();
  const th = int(formData.get("therapist_id"));
  const month = str(formData.get("month"));
  const t = one<{ name: string }>("SELECT name FROM therapists WHERE id=?", th);
  const sum = one<{ s: number }>(
    "SELECT COALESCE(SUM(amount),0) AS s FROM therapist_bonuses WHERE therapist_id=? AND period_month=? AND approval_status='approved'",
    th, month,
  )!.s;
  if (!t || sum <= 0) fail(`/bonuses?month=${month}`, "Tidak ada bonus berstatus disetujui untuk dicairkan.");
  tx(() => {
    run(
      "UPDATE therapist_bonuses SET approval_status='paid', paid_at=? WHERE therapist_id=? AND period_month=? AND approval_status='approved'",
      nowStr(), th, month,
    );
    run(
      "INSERT INTO expenses (category, description, amount, expense_date, recorded_by, created_at) VALUES ('Bonus Terapis',?,?,?,?,?)",
      `Pencairan bonus ${t.name} periode ${month}`, sum, todayStr(), admin.id, nowStr(),
    );
  });
  revalidatePath("/bonuses");
  succeed(`/bonuses?month=${month}`, `Bonus ${t.name} dicairkan dan tercatat sebagai pengeluaran.`);
}

/* ---------------- Voucher ---------------- */

export async function createVoucher(formData: FormData) {
  await requireAdmin();
  const nominal = int(formData.get("nominal_value"));
  const sellPrice = int(formData.get("sell_price"));
  const days = int(formData.get("validity_days")) || 30;
  const qty = Math.min(Math.max(int(formData.get("quantity")) || 1, 1), 50);
  if (nominal <= 0) fail("/vouchers", "Nominal voucher harus lebih dari 0.");
  const customerId = int(formData.get("customer_id")) || null;
  const custom = str(formData.get("voucher_code")).toUpperCase();
  if (custom && qty === 1 && one("SELECT 1 AS x FROM vouchers WHERE voucher_code=?", custom))
    fail("/vouchers", "Kode voucher sudah digunakan.");
  tx(() => {
    for (let i = 0; i < qty; i++) {
      run(
        `INSERT INTO vouchers (voucher_code, source_type, nominal_value, sell_price, status, expired_at, customer_id, created_at)
         VALUES (?, 'sold', ?, ?, 'active', ?, ?, ?)`,
        custom && qty === 1 ? custom : genVoucherCode("VCR"), nominal, sellPrice, addDays(todayStr(), days), customerId, nowStr(),
      );
    }
  });
  revalidatePath("/vouchers");
  succeed("/vouchers", `${qty} voucher berhasil diterbitkan.`);
}

export async function saveLoyalty(formData: FormData) {
  await requireAdmin();
  run(
    "UPDATE loyalty_settings SET is_enabled=?, min_transaction_amount=?, reward_nominal=?, validity_days=? WHERE id=1",
    formData.get("is_enabled") === "1" ? 1 : 0,
    Math.max(0, int(formData.get("min_transaction_amount"))),
    Math.max(0, int(formData.get("reward_nominal"))),
    Math.max(1, int(formData.get("validity_days"))),
  );
  revalidatePath("/vouchers");
  succeed("/vouchers", "Aturan program voucher gratis disimpan.");
}

/* ---------------- Keuangan ---------------- */

export async function addExpense(formData: FormData) {
  const admin = await requireAdmin();
  const amount = int(formData.get("amount"));
  const category = str(formData.get("category"));
  const description = str(formData.get("description"));
  if (!category || !description || amount <= 0) fail("/finance", "Kategori, keterangan, dan nominal pengeluaran wajib diisi.");
  run(
    "INSERT INTO expenses (category, description, amount, expense_date, recorded_by, created_at) VALUES (?,?,?,?,?,?)",
    category, description, amount, str(formData.get("expense_date")) || todayStr(), admin.id, nowStr(),
  );
  revalidatePath("/finance");
  succeed("/finance", "Pengeluaran dicatat.");
}

export async function deleteExpense(formData: FormData) {
  await requireAdmin();
  run("DELETE FROM expenses WHERE id=? AND category <> 'Bonus Terapis'", int(formData.get("id")));
  revalidatePath("/finance");
  succeed("/finance", "Pengeluaran dihapus.");
}

/* ---------------- Pengguna & data ---------------- */

export async function addUser(formData: FormData) {
  await requireAdmin();
  const username = str(formData.get("username")).toLowerCase();
  const fullName = str(formData.get("full_name"));
  const password = str(formData.get("password"));
  const role = str(formData.get("role")) === "admin" ? "admin" : "kasir";
  if (!username || !fullName || password.length < 6) fail("/users", "Username, nama, dan password (minimal 6 karakter) wajib diisi.");
  if (one("SELECT 1 AS x FROM users WHERE lower(username)=?", username)) fail("/users", "Username sudah digunakan.");
  run(
    "INSERT INTO users (username, password_hash, full_name, role, is_active, created_at) VALUES (?,?,?,?,1,?)",
    username, hashPassword(password), fullName, role, nowStr(),
  );
  revalidatePath("/users");
  succeed("/users", `Pengguna ${username} ditambahkan.`);
}

export async function toggleUser(formData: FormData) {
  const admin = await requireAdmin();
  const id = int(formData.get("id"));
  if (id === admin.id) fail("/users", "Anda tidak dapat menonaktifkan akun sendiri.");
  run("UPDATE users SET is_active = 1 - is_active WHERE id=?", id);
  revalidatePath("/users");
  succeed("/users", "Status pengguna diperbarui.");
}

export async function resetPassword(formData: FormData) {
  await requireAdmin();
  const password = str(formData.get("password"));
  if (password.length < 6) fail("/users", "Password baru minimal 6 karakter.");
  run("UPDATE users SET password_hash=? WHERE id=?", hashPassword(password), int(formData.get("id")));
  succeed("/users", "Password berhasil diubah.");
}

export async function resetData(formData: FormData) {
  await requireAdmin();
  if (str(formData.get("confirm")) !== "RESET") fail("/users", 'Ketik "RESET" untuk mengonfirmasi.');
  const mode = str(formData.get("mode"));
  const db = getDb();
  db.exec("BEGIN IMMEDIATE");
  try {
    if (mode === "sample") {
      clearData(db, "all");
      seedSampleData(db);
    } else if (mode === "operational") {
      clearData(db, "operational");
    } else {
      clearData(db, "all");
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    throw e;
  }
  revalidatePath("/", "layout");
  const msg =
    mode === "sample" ? "Data contoh dimuat ulang." : mode === "operational" ? "Data transaksi & customer dikosongkan." : "Seluruh data dikosongkan.";
  succeed("/users", msg);
}
