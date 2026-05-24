const { getDb } = require('./database');

function createTransaction(transaction) {
  const db = getDb();

  const stmt = db.prepare(`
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

  stmt.run(transaction);

  return { success: true };
}

function listTransactions() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      t.id,
      t.date,
      t.type,
      t.amount_cents,
      t.category_id,
      t.account_id,
      t.note,
      t.created_at,
      t.updated_at,
      c.name AS category_name,
      a.name AS account_name
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN accounts a ON a.id = t.account_id
    ORDER BY t.date DESC, t.created_at DESC
  `);

  return stmt.all();
}

function deleteTransaction(transactionId) {
  const db = getDb();

  const linkedBillPayment = db
    .prepare(`
      SELECT id
      FROM bill_payments
      WHERE transaction_id = ?
      LIMIT 1
    `)
    .get(transactionId);

  if (linkedBillPayment) {
    throw new Error('Cannot delete a transaction created by a bill payment from here');
  }

  const stmt = db.prepare(`
    DELETE FROM transactions
    WHERE id = ?
  `);

  const result = stmt.run(transactionId);

  if (result.changes === 0) {
    throw new Error('Transaction not found');
  }

  return { success: true };
}

function updateTransaction(transaction) {
  const db = getDb();

  const stmt = db.prepare(`
    UPDATE transactions
    SET
      date = @date,
      type = @type,
      amount_cents = @amount_cents,
      category_id = @category_id,
      account_id = @account_id,
      note = @note,
      updated_at = @updated_at
    WHERE id = @id
  `);

  const result = stmt.run(transaction);

  if (result.changes === 0) {
    throw new Error('Transaction not found');
  }

  return { success: true };
}

module.exports = {
  createTransaction,
  listTransactions,
  deleteTransaction,
  updateTransaction,
};