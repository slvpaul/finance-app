const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');

let db;

function getDb() {
  if (!db) {
    const dbPath = path.join(app.getPath('userData'), 'finance-app.db');
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
  }

  return db;
}

function runMigrations() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      type TEXT NOT NULL,
      opening_balance_cents INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS categories (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE,
      kind TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY,
      date TEXT NOT NULL,
      type TEXT NOT NULL,
      amount_cents INTEGER NOT NULL,
      category_id TEXT,
      account_id TEXT,
      note TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      default_amount_cents INTEGER NOT NULL,
      due_day INTEGER NOT NULL,
      frequency TEXT NOT NULL,
      account_id TEXT,
      category_id TEXT,
      autopay INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bill_payments (
  id TEXT PRIMARY KEY,
  bill_id TEXT NOT NULL,
  due_date TEXT NOT NULL,
  transaction_id TEXT NOT NULL,
  paid_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  UNIQUE (bill_id, due_date)
);

CREATE TABLE IF NOT EXISTS debts (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  lender TEXT,
  original_balance_cents INTEGER NOT NULL,
  current_balance_cents INTEGER NOT NULL,
  interest_rate_bps INTEGER NOT NULL DEFAULT 0,
  minimum_payment_cents INTEGER NOT NULL DEFAULT 0,
  due_day INTEGER,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS debt_payments (
  id TEXT PRIMARY KEY,
  debt_id TEXT NOT NULL,
  transaction_id TEXT,
  payment_date TEXT NOT NULL,
  total_amount_cents INTEGER NOT NULL,
  principal_cents INTEGER NOT NULL,
  interest_cents INTEGER NOT NULL DEFAULT 0,
  remaining_balance_cents INTEGER NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL
);
  `);
}

function resetAllData() {
  const db = getDb();

  db.exec(`
    DELETE FROM debt_payments;
    DELETE FROM debts;
    DELETE FROM bill_payments;
    DELETE FROM bills;
    DELETE FROM transactions;
    DELETE FROM categories;
    DELETE FROM accounts;
  `);

  return { success: true };
}

module.exports = {
  getDb,
  runMigrations,
  resetAllData,
};