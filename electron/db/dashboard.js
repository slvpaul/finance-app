const { getDb } = require('./database');

function getCurrentMonthSummary() {
  const db = getDb();

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const start = `${year}-${month}-01`;
  const nextMonthDate = new Date(year, now.getMonth() + 1, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = String(nextMonthDate.getMonth() + 1).padStart(2, '0');
  const end = `${nextYear}-${nextMonth}-01`;

  const incomeRow = db
    .prepare(
      `
      SELECT COALESCE(SUM(amount_cents), 0) AS total
      FROM transactions
      WHERE type = 'income'
        AND date >= ?
        AND date < ?
    `
    )
    .get(start, end);

  const expenseRow = db
    .prepare(
      `
      SELECT COALESCE(SUM(amount_cents), 0) AS total
      FROM transactions
      WHERE type = 'expense'
        AND date >= ?
        AND date < ?
    `
    )
    .get(start, end);

  const accountRow = db
    .prepare(
      `
      SELECT COUNT(*) AS total
      FROM accounts
    `
    )
    .get();

  const income_cents = incomeRow.total || 0;
  const expense_cents = expenseRow.total || 0;

  return {
    month_start: start,
    next_month_start: end,
    income_cents,
    expense_cents,
    net_cents: income_cents - expense_cents,
    account_count: accountRow.total || 0,
  };
}

function getRecentTransactions(limit = 10) {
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
      c.name AS category_name,
      a.name AS account_name
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    LEFT JOIN accounts a ON a.id = t.account_id
    ORDER BY t.date DESC, t.created_at DESC
    LIMIT ?
  `);

  return stmt.all(limit);
}

function getSpendingByCategoryCurrentMonth() {
  const db = getDb();

  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');

  const start = `${year}-${month}-01`;
  const nextMonthDate = new Date(year, now.getMonth() + 1, 1);
  const nextYear = nextMonthDate.getFullYear();
  const nextMonth = String(nextMonthDate.getMonth() + 1).padStart(2, '0');
  const end = `${nextYear}-${nextMonth}-01`;

  const stmt = db.prepare(`
    SELECT
      t.category_id,
      c.name AS category_name,
      SUM(t.amount_cents) AS total_cents
    FROM transactions t
    LEFT JOIN categories c ON c.id = t.category_id
    WHERE t.type = 'expense'
      AND t.date >= ?
      AND t.date < ?
    GROUP BY t.category_id, c.name
    ORDER BY total_cents DESC
  `);

  return stmt.all(start, end);
}

function getDebtSummary() {
  const db = getDb();

  const totals = db
    .prepare(`
      SELECT
        COUNT(*) AS debt_count,
        COALESCE(SUM(current_balance_cents), 0) AS total_debt_cents,
        COALESCE(SUM(minimum_payment_cents), 0) AS total_minimum_payments_cents
      FROM debts
      WHERE is_active = 1
    `)
    .get();

  const topDebt = db
    .prepare(`
      SELECT
        id,
        name,
        lender,
        current_balance_cents,
        minimum_payment_cents,
        interest_rate_bps
      FROM debts
      WHERE is_active = 1
      ORDER BY current_balance_cents ASC, created_at ASC
      LIMIT 1
    `)
    .get();

  return {
    debt_count: totals.debt_count || 0,
    total_debt_cents: totals.total_debt_cents || 0,
    total_minimum_payments_cents: totals.total_minimum_payments_cents || 0,
    top_debt: topDebt || null,
  };
}

module.exports = {
  getCurrentMonthSummary,
  getRecentTransactions,
  getSpendingByCategoryCurrentMonth,
  getDebtSummary,
};