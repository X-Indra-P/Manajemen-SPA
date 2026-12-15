import type { DatabaseSync } from "node:sqlite";
import { hashPassword } from "./password";
import { addDays, addMonths, monthStr, nowStr, todayStr } from "./format";

export function seedUsers(db: DatabaseSync) {
  const ins = db.prepare(
    "INSERT INTO users (username, password_hash, full_name, role, is_active, created_at) VALUES (?,?,?,?,1,?)",
  );
  ins.run("admin", hashPassword("admin123"), "Owner Spa", "admin", nowStr());
  ins.run("kasir", hashPassword("kasir123"), "Dewi Kasir", "kasir", nowStr());
}

export function clearData(db: DatabaseSync, mode: "all" | "operational") {
  const tables =
    mode === "all"
      ? [
          "therapist_bonuses", "transaction_items", "transactions", "vouchers",
          "expenses", "customers", "therapists", "packages", "addons",
        ]
      : ["therapist_bonuses", "transaction_items", "transactions", "vouchers", "expenses", "customers"];
  for (const t of tables) db.exec(`DELETE FROM ${t}`);
  db.exec(`DELETE FROM sqlite_sequence WHERE name IN (${tables.map((t) => `'${t}'`).join(",")})`);
  if (mode === "operational") db.exec("UPDATE therapists SET status='available' WHERE status='busy'");
}

// Generator angka acak deterministik agar data contoh selalu konsisten.
function lcg(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

export function seedSampleData(db: DatabaseSync) {
  const now = new Date();
  const rand = lcg(20261213);
  const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];
  const at = (daysAgo: number, hour: number, min: number) => {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - daysAgo, hour, min, 0);
    return nowStr(d);
  };

  const created = at(90, 9, 0);

  // Terapis
  const therapistRows: [string, string, string, string][] = [
    ["TRP-001", "Ayu Lestari", "081234500011", "available"],
    ["TRP-002", "Made Sari", "081234500012", "available"],
    ["TRP-003", "Komang Putri", "081234500013", "available"],
    ["TRP-004", "Wayan Dewi", "081234500014", "available"],
    ["TRP-005", "Ketut Rina", "081234500015", "off"],
  ];
  const insT = db.prepare(
    "INSERT INTO therapists (therapist_code, name, phone, status, is_active, created_at) VALUES (?,?,?,?,1,?)",
  );
  for (const t of therapistRows) insT.run(t[0], t[1], t[2], t[3], created);

  // Paket
  const packageRows: [string, string, number, number, number][] = [
    ["Balinese Massage 60", "Pijat tradisional Bali dengan tekanan sedang.", 60, 150000, 30000],
    ["Balinese Massage 90", "Pijat tradisional Bali durasi panjang.", 90, 210000, 45000],
    ["Aromatherapy Massage", "Pijat relaksasi dengan minyak esensial pilihan.", 60, 170000, 35000],
    ["Deep Tissue Massage", "Pijat tekanan kuat untuk otot tegang.", 90, 250000, 55000],
    ["Reflexology", "Pijat refleksi kaki dan betis.", 45, 110000, 22000],
    ["Royal Spa Ritual", "Paket lengkap pijat, lulur, dan berendam.", 120, 380000, 80000],
  ];
  const insP = db.prepare(
    "INSERT INTO packages (package_name, description, duration_minutes, price, base_bonus, is_active) VALUES (?,?,?,?,?,1)",
  );
  for (const p of packageRows) insP.run(...p);

  // Add-on
  const addonRows: [string, number, number][] = [
    ["Body Scrub", 60000, 12000],
    ["Hot Stone", 75000, 15000],
    ["Totok Wajah", 50000, 10000],
    ["Kerik", 40000, 8000],
    ["Ear Candle", 45000, 9000],
    ["Tambah Durasi 30 Menit", 80000, 20000],
  ];
  const insA = db.prepare("INSERT INTO addons (addon_name, price, addon_bonus, is_active) VALUES (?,?,?,1)");
  for (const a of addonRows) insA.run(...a);

  // Customer
  const customerRows: [string, string, string | null][] = [
    ["Budi Santoso", "081311110001", "Suka tekanan keras."],
    ["Siti Rahmawati", "081311110002", "Alergi minyak lavender."],
    ["Agus Prasetyo", "081311110003", null],
    ["Maya Anggraini", "081311110004", "Lebih nyaman dengan terapis perempuan."],
    ["Rizky Pratama", "081311110005", null],
    ["Linda Wijaya", "081311110006", "Pelanggan rutin tiap akhir pekan."],
    ["Hendra Gunawan", "081311110007", null],
    ["Putri Ayu", "081311110008", "Punya keluhan punggung bawah."],
    ["Dian Kusuma", "081311110009", null],
    ["Fajar Nugroho", "081311110010", null],
  ];
  const insC = db.prepare(
    "INSERT INTO customers (customer_code, name, phone, notes, created_at) VALUES (?,?,?,?,?)",
  );
  customerRows.forEach((c, i) => {
    const daysAgo = i < 7 ? 80 - i * 8 : i === 9 ? 0 : 2;
    insC.run(`CST-${String(i + 1).padStart(4, "0")}`, c[0], c[1], c[2], at(daysAgo, 10, i));
  });

  // Voucher
  const insV = db.prepare(
    "INSERT INTO vouchers (voucher_code, source_type, nominal_value, sell_price, status, expired_at, customer_id, created_at, used_at) VALUES (?,?,?,?,?,?,?,?,?)",
  );
  insV.run("VCR-A1B2C3", "sold", 100000, 90000, "used", addDays(todayStr(), 20), 1, at(60, 11, 0), at(40, 14, 0));
  insV.run("VCR-D4E5F6", "sold", 50000, 45000, "used", addDays(todayStr(), 20), 2, at(50, 11, 0), at(30, 15, 0));
  insV.run("RWD-G7H8J9", "reward", 50000, 0, "used", addDays(todayStr(), 10), 6, at(35, 16, 0), at(12, 13, 0));
  insV.run("VCR-K1L2M3", "sold", 100000, 90000, "active", addDays(todayStr(), 45), null, at(10, 10, 0), null);
  insV.run("VCR-N4P5Q6", "sold", 200000, 175000, "active", addDays(todayStr(), 60), 4, at(8, 10, 0), null);
  insV.run("RWD-R7S8T9", "reward", 50000, 0, "active", addDays(todayStr(), 5), 6, at(25, 12, 0), null);
  insV.run("VCR-U1V2W3", "sold", 50000, 45000, "expired", addDays(todayStr(), -10), null, at(70, 10, 0), null);

  // Transaksi lunas
  const insTx = db.prepare(
    "INSERT INTO transactions (invoice_no, customer_id, cashier_id, status, subtotal, voucher_code, voucher_discount, cash_paid, total_amount, created_at, paid_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
  );
  const insItem = db.prepare(
    "INSERT INTO transaction_items (transaction_id, item_type, item_id, item_name, duration_minutes, therapist_id, price, bonus_amount) VALUES (?,?,?,?,?,?,?,?)",
  );
  const insBonus = db.prepare(
    "INSERT INTO therapist_bonuses (therapist_id, transaction_item_id, period_month, amount, approval_status, paid_at) VALUES (?,?,?,?,?,?)",
  );

  const activeTherapistIds = [1, 2, 3, 4];
  const voucherUse: Record<number, [string, number]> = {
    10: ["VCR-A1B2C3", 100000],
    16: ["VCR-D4E5F6", 50000],
    24: ["RWD-G7H8J9", 50000],
  };
  const seqByDate: Record<string, number> = {};
  const curMonth = monthStr(now);
  const prevMonth = addMonths(curMonth, -1);

  // Jadwal hari mundur: 28 transaksi lunas tersebar ~75 hari, 3 di antaranya hari ini.
  const days = [
    0, 0, 0, 1, 2, 3, 4, 6, 7, 9, 11, 13, 15, 18, 20, 23, 25, 28, 31, 34, 38, 42, 46, 51, 56, 61, 66, 72,
  ];
  const bonusAgg: Record<string, number> = {};

  days.forEach((daysAgo, idx) => {
    const hour = 9 + Math.floor(rand() * 11);
    const paidAt = at(daysAgo, hour, Math.floor(rand() * 59));
    if (daysAgo === 0 && new Date(paidAt.replace(" ", "T")) > now) {
      // jaga agar transaksi hari ini tidak berada di masa depan
    }
    const dateKey = paidAt.slice(0, 10).replaceAll("-", "");
    seqByDate[dateKey] = (seqByDate[dateKey] ?? 0) + 1;
    const invoice = `INV-${dateKey}-${String(seqByDate[dateKey]).padStart(3, "0")}`;
    const customerId = 1 + Math.floor(rand() * 10);
    const createdAt = paidAt.slice(0, 11) + String(Math.max(8, hour - 1)).padStart(2, "0") + paidAt.slice(13);

    const items: { type: "package" | "addon"; id: number; name: string; dur: number | null; price: number; bonus: number; th: number }[] = [];
    const pkgCount = rand() < 0.2 ? 2 : 1;
    for (let k = 0; k < pkgCount; k++) {
      const pi = Math.floor(rand() * packageRows.length);
      const p = packageRows[pi];
      items.push({ type: "package", id: pi + 1, name: p[0], dur: p[2], price: p[3], bonus: p[4], th: pick(activeTherapistIds) });
    }
    const addonCount = Math.floor(rand() * 3);
    for (let k = 0; k < addonCount; k++) {
      const ai = Math.floor(rand() * addonRows.length);
      const a = addonRows[ai];
      items.push({ type: "addon", id: ai + 1, name: a[0], dur: null, price: a[1], bonus: a[2], th: items[0].th });
    }
    const subtotal = items.reduce((s, i) => s + i.price, 0);
    const v = voucherUse[idx];
    const discount = v ? Math.min(v[1], subtotal) : 0;
    const total = subtotal - discount;
    const txId = Number(
      insTx.run(invoice, customerId, idx % 3 === 0 ? 1 : 2, "paid", subtotal, v ? v[0] : null, discount, total, total, createdAt, paidAt)
        .lastInsertRowid,
    );
    const month = paidAt.slice(0, 7);
    for (const it of items) {
      const itemId = Number(
        insItem.run(txId, it.type, it.id, it.name, it.dur, it.th, it.price, it.bonus).lastInsertRowid,
      );
      const isPaid = month < prevMonth;
      insBonus.run(it.th, itemId, month, it.bonus, isPaid ? "paid" : "pending", isPaid ? `${addMonths(month, 1)}-05 10:00:00` : null);
      if (isPaid) {
        const key = `${it.th}|${month}`;
        bonusAgg[key] = (bonusAgg[key] ?? 0) + it.bonus;
      }
    }
  });

  // Sesi berjalan (open bill) hari ini
  const openBills: [number, number, number, number, number][] = [
    // customerId, therapistId, packageIndex, addonIndex(-1=tidak ada), jam
    [5, 1, 1, 0, 1],
    [7, 3, 3, -1, 0],
  ];
  openBills.forEach((b, i) => {
    const created2 = at(0, Math.max(8, now.getHours() - 1 - i), 10 + i * 5);
    const dateKey = created2.slice(0, 10).replaceAll("-", "");
    seqByDate[dateKey] = (seqByDate[dateKey] ?? 0) + 1;
    const invoice = `INV-${dateKey}-${String(seqByDate[dateKey]).padStart(3, "0")}`;
    const p = packageRows[b[2]];
    let subtotal = p[3];
    const txId = Number(insTx.run(invoice, b[0], 2, "draft", 0, null, 0, 0, 0, created2, null).lastInsertRowid);
    insItem.run(txId, "package", b[2] + 1, p[0], p[2], b[1], p[3], p[4]);
    if (b[3] >= 0) {
      const a = addonRows[b[3]];
      subtotal += a[1];
      insItem.run(txId, "addon", b[3] + 1, a[0], null, b[1], a[1], a[2]);
    }
    db.prepare("UPDATE transactions SET subtotal=?, total_amount=? WHERE id=?").run(subtotal, subtotal, txId);
    db.prepare("UPDATE therapists SET status='busy' WHERE id=?").run(b[1]);
  });

  // Pengeluaran
  const insE = db.prepare(
    "INSERT INTO expenses (category, description, amount, expense_date, recorded_by, created_at) VALUES (?,?,?,?,?,?)",
  );
  const expenseRows: [string, string, number, number][] = [
    ["Listrik & Air", "Tagihan listrik dan air bulan lalu", 850000, 40],
    ["Perlengkapan", "Minyak pijat, lulur, dan handuk", 1250000, 33],
    ["Kebersihan", "Laundry linen dan handuk", 400000, 20],
    ["Perlengkapan", "Stok minyak esensial aromaterapi", 680000, 12],
    ["Listrik & Air", "Tagihan listrik dan air", 870000, 8],
    ["Pemasaran", "Cetak brosur dan spanduk promosi", 300000, 4],
  ];
  for (const e of expenseRows) {
    const d = at(e[3], 15, 0);
    insE.run(e[0], e[1], e[2], d.slice(0, 10), 1, d);
  }
  // Pengeluaran dari bonus yang sudah dibayarkan
  for (const [key, amount] of Object.entries(bonusAgg)) {
    const [th, month] = key.split("|");
    const name = therapistRows[Number(th) - 1][1];
    const date = `${addMonths(month, 1)}-05`;
    insE.run("Bonus Terapis", `Pencairan bonus ${name} periode ${month}`, amount, date, 1, `${date} 10:00:00`);
  }
}
