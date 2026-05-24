const { getDb } = require('./database');

function createBill(bill) {
  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO bills (
      id,
      name,
      default_amount_cents,
      due_day,
      frequency,
      account_id,
      category_id,
      autopay,
      is_active,
      notes,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @name,
      @default_amount_cents,
      @due_day,
      @frequency,
      @account_id,
      @category_id,
      @autopay,
      @is_active,
      @notes,
      @created_at,
      @updated_at
    )
  `);

  stmt.run(bill);

  return { success: true };
}

function listBills() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      b.id,
      b.name,
      b.default_amount_cents,
      b.due_day,
      b.frequency,
      b.account_id,
      b.category_id,
      b.autopay,
      b.is_active,
      b.notes,
      b.created_at,
      b.updated_at,
      a.name AS account_name,
      c.name AS category_name
    FROM bills b
    LEFT JOIN accounts a ON a.id = b.account_id
    LEFT JOIN categories c ON c.id = b.category_id
    ORDER BY b.due_day ASC, b.name ASC
  `);

  return stmt.all();
}

function getUpcomingBillsForCurrentMonth() {
  const db = getDb();

  const now = new Date();
  const year = now.getFullYear();
  const monthIndex = now.getMonth();
  const todayDay = now.getDate();

  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const month = String(monthIndex + 1).padStart(2, '0');

  const rows = db
    .prepare(`
      SELECT
        b.id,
        b.name,
        b.default_amount_cents,
        b.due_day,
        b.frequency,
        b.account_id,
        b.category_id,
        b.autopay,
        b.is_active,
        b.notes,
        a.name AS account_name,
        c.name AS category_name
      FROM bills b
      LEFT JOIN accounts a ON a.id = b.account_id
      LEFT JOIN categories c ON c.id = b.category_id
      WHERE b.is_active = 1
      ORDER BY b.due_day ASC, b.name ASC
    `)
    .all();

  const mapped = rows
    .filter((row) => {
      if (row.frequency === 'monthly') return true;
      if (row.frequency === 'yearly') return true;
      if (row.frequency === 'weekly') return true;
      return false;
    })
    .map((row) => {
      const normalizedDueDay = Math.min(row.due_day, daysInMonth);
      const due_date = `${year}-${month}-${String(normalizedDueDay).padStart(2, '0')}`;

      let status = 'upcoming';
      if (normalizedDueDay < todayDay) status = 'overdue';
      if (normalizedDueDay === todayDay) status = 'due_today';

      const alreadyPaid = db
        .prepare(`
          SELECT id
          FROM bill_payments
          WHERE bill_id = ?
            AND due_date = ?
          LIMIT 1
        `)
        .get(row.id, due_date);

      return {
        ...row,
        due_date,
        status,
        is_paid: !!alreadyPaid,
      };
    });

  return mapped.filter((row) => !row.is_paid);
}

function deleteBill(billId) {
  const db = getDb();

  const linkedPayment = db
    .prepare(`
      SELECT id
      FROM bill_payments
      WHERE bill_id = ?
      LIMIT 1
    `)
    .get(billId);

  if (linkedPayment) {
    throw new Error('Cannot delete a bill that has payment history');
  }

  const stmt = db.prepare(`
    DELETE FROM bills
    WHERE id = ?
  `);

  const result = stmt.run(billId);

  if (result.changes === 0) {
    throw new Error('Bill not found');
  }

  return { success: true };
}

function markBillPaid({ bill_id, due_date, payment_date }) {
  const db = getDb();

  const bill = db
    .prepare(`
      SELECT
        id,
        name,
        default_amount_cents,
        account_id,
        category_id
      FROM bills
      WHERE id = ?
      LIMIT 1
    `)
    .get(bill_id);

  if (!bill) {
    throw new Error('Bill not found');
  }

  if (!bill.account_id) {
    throw new Error('Bill must have an account before it can be marked paid');
  }

  const existingPayment = db
    .prepare(`
      SELECT id
      FROM bill_payments
      WHERE bill_id = ?
        AND due_date = ?
      LIMIT 1
    `)
    .get(bill_id, due_date);

  if (existingPayment) {
    throw new Error('Bill is already marked paid for this due date');
  }

  const now = new Date().toISOString();
  const transactionId = `txn_${crypto.randomUUID()}`;
  const billPaymentId = `billpay_${crypto.randomUUID()}`;

  const insertTransaction = db.prepare(`
    INSERT INTO transactions (
      id,
      date,
      type,
      amount_cents,
      category_id,
      account_id,
      note,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @date,
      @type,
      @amount_cents,
      @category_id,
      @account_id,
      @note,
      @created_at,
      @updated_at
    )
  `);

  const insertBillPayment = db.prepare(`
    INSERT INTO bill_payments (
      id,
      bill_id,
      due_date,
      transaction_id,
      paid_at,
      created_at
    ) VALUES (
      @id,
      @bill_id,
      @due_date,
      @transaction_id,
      @paid_at,
      @created_at
    )
  `);

  const tx = db.transaction(() => {
    insertTransaction.run({
      id: transactionId,
      date: payment_date,
      type: 'expense',
      amount_cents: bill.default_amount_cents,
      category_id: bill.category_id || null,
      account_id: bill.account_id,
      note: `Bill payment: ${bill.name}`,
      created_at: now,
      updated_at: now,
    });

    insertBillPayment.run({
      id: billPaymentId,
      bill_id,
      due_date,
      transaction_id: transactionId,
      paid_at: payment_date,
      created_at: now,
    });
  });

  tx();

  return {
    success: true,
    transaction_id: transactionId,
    bill_payment_id: billPaymentId,
  };
}

module.exports = {
  createBill,
  listBills,
  getUpcomingBillsForCurrentMonth,
  markBillPaid,
  deleteBill,
};