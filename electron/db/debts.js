const { getDb } = require('./database');

function createDebt(debt) {
  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO debts (
      id,
      name,
      lender,
      original_balance_cents,
      current_balance_cents,
      interest_rate_bps,
      minimum_payment_cents,
      due_day,
      is_active,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @name,
      @lender,
      @original_balance_cents,
      @current_balance_cents,
      @interest_rate_bps,
      @minimum_payment_cents,
      @due_day,
      @is_active,
      @created_at,
      @updated_at
    )
  `);

  stmt.run(debt);

  return { success: true };
}

function listDebts() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      id,
      name,
      lender,
      original_balance_cents,
      current_balance_cents,
      interest_rate_bps,
      minimum_payment_cents,
      due_day,
      is_active,
      created_at,
      updated_at
    FROM debts
    ORDER BY created_at DESC
  `);

  return stmt.all();
}

function listDebtPayments(debtId) {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      id,
      debt_id,
      transaction_id,
      payment_date,
      total_amount_cents,
      principal_cents,
      interest_cents,
      remaining_balance_cents,
      note,
      created_at
    FROM debt_payments
    WHERE debt_id = ?
    ORDER BY payment_date DESC, created_at DESC
  `);

  return stmt.all(debtId);
}

function createDebtPayment(payment) {
  const db = getDb();

  const debt = db
    .prepare(`
      SELECT
        id,
        name,
        current_balance_cents
      FROM debts
      WHERE id = ?
      LIMIT 1
    `)
    .get(payment.debt_id);

  if (!debt) {
    throw new Error('Debt not found');
  }

  if (payment.total_amount_cents <= 0) {
    throw new Error('Payment must be greater than zero');
  }

  if (payment.principal_cents < 0 || payment.interest_cents < 0) {
    throw new Error('Principal and interest must be non-negative');
  }

  if (payment.principal_cents + payment.interest_cents !== payment.total_amount_cents) {
    throw new Error('Principal plus interest must equal total payment');
  }

  const newBalance = Math.max(0, debt.current_balance_cents - payment.principal_cents);
  const now = new Date().toISOString();

  const insertPayment = db.prepare(`
    INSERT INTO debt_payments (
      id,
      debt_id,
      transaction_id,
      payment_date,
      total_amount_cents,
      principal_cents,
      interest_cents,
      remaining_balance_cents,
      note,
      created_at
    ) VALUES (
      @id,
      @debt_id,
      @transaction_id,
      @payment_date,
      @total_amount_cents,
      @principal_cents,
      @interest_cents,
      @remaining_balance_cents,
      @note,
      @created_at
    )
  `);

  const updateDebt = db.prepare(`
    UPDATE debts
    SET
      current_balance_cents = @current_balance_cents,
      updated_at = @updated_at
    WHERE id = @id
  `);

  const tx = db.transaction(() => {
    insertPayment.run({
      id: payment.id,
      debt_id: payment.debt_id,
      transaction_id: payment.transaction_id || null,
      payment_date: payment.payment_date,
      total_amount_cents: payment.total_amount_cents,
      principal_cents: payment.principal_cents,
      interest_cents: payment.interest_cents,
      remaining_balance_cents: newBalance,
      note: payment.note || null,
      created_at: now,
    });

    updateDebt.run({
      id: payment.debt_id,
      current_balance_cents: newBalance,
      updated_at: now,
    });
  });

  tx();

  return {
    success: true,
    remaining_balance_cents: newBalance,
  };
}

module.exports = {
  createDebt,
  listDebts,
  listDebtPayments,
  createDebtPayment,
};