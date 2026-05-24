const { getDb } = require('./database');

function createAccount(account) {
  const db = getDb();

  const stmt = db.prepare(`
    INSERT INTO accounts (
      id,
      name,
      type,
      opening_balance_cents,
      created_at,
      updated_at
    ) VALUES (
      @id,
      @name,
      @type,
      @opening_balance_cents,
      @created_at,
      @updated_at
    )
  `);

  stmt.run(account);

  return { success: true };
}

function listAccounts() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      id,
      name,
      type,
      opening_balance_cents,
      created_at,
      updated_at
    FROM accounts
    ORDER BY created_at DESC
  `);

  return stmt.all();
}

function deleteAccount(accountId) {
  const db = getDb();

  // Check transactions
  const txn = db
    .prepare(`
      SELECT id
      FROM transactions
      WHERE account_id = ?
      LIMIT 1
    `)
    .get(accountId);

  if (txn) {
    throw new Error('Cannot delete account with existing transactions');
  }

  // Check bills
  const bill = db
    .prepare(`
      SELECT id
      FROM bills
      WHERE account_id = ?
      LIMIT 1
    `)
    .get(accountId);

  if (bill) {
    throw new Error('Cannot delete account used by bills');
  }

  const result = db
    .prepare(`
      DELETE FROM accounts
      WHERE id = ?
    `)
    .run(accountId);

  if (result.changes === 0) {
    throw new Error('Account not found');
  }

  return { success: true };
}

function listAccountsWithBalances() {
  const db = getDb();

  const stmt = db.prepare(`
    SELECT
      a.id,
      a.name,
      a.type,
      a.opening_balance_cents,
      a.created_at,
      a.updated_at,
      COALESCE(SUM(
        CASE
          WHEN t.type = 'income' THEN t.amount_cents
          WHEN t.type = 'expense' THEN -t.amount_cents
          ELSE 0
        END
      ), 0) AS transaction_net_cents,
      a.opening_balance_cents + COALESCE(SUM(
        CASE
          WHEN t.type = 'income' THEN t.amount_cents
          WHEN t.type = 'expense' THEN -t.amount_cents
          ELSE 0
        END
      ), 0) AS current_balance_cents
    FROM accounts a
    LEFT JOIN transactions t
      ON t.account_id = a.id
    GROUP BY
      a.id,
      a.name,
      a.type,
      a.opening_balance_cents,
      a.created_at,
      a.updated_at
    ORDER BY a.created_at DESC
  `);

  return stmt.all();
}

module.exports = {
  createAccount,
  listAccounts,
  listAccountsWithBalances,
  deleteAccount,
};