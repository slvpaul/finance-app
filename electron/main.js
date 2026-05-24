const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { runMigrations, resetAllData } = require('./db/database');
const {
  createTransaction,
  listTransactions,
  deleteTransaction,
  updateTransaction,
} = require('./db/transactions');
const {
  createAccount,
  listAccounts,
  listAccountsWithBalances,
  deleteAccount,
} = require('./db/accounts');
const {
  getCurrentMonthSummary,
  getRecentTransactions,
  getSpendingByCategoryCurrentMonth,
  getDebtSummary,
} = require('./db/dashboard');
const { createCategory, listCategories } = require('./db/categories');
const {
  createBill,
  listBills,
  getUpcomingBillsForCurrentMonth,
  markBillPaid,
  deleteBill,
} = require('./db/bills');
const {
  createDebt,
  listDebts,
  listDebtPayments,
  createDebtPayment,
} = require('./db/debts');

const isDev = !!process.env.VITE_DEV_SERVER_URL;

process.on('unhandledRejection', (reason) => {
  console.error('UNHANDLED REJECTION:', reason);
});

process.on('uncaughtException', (error) => {
  console.error('UNCAUGHT EXCEPTION:', error);
});

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  win.webContents.openDevTools();

  if (isDev) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  try {
    console.log('App ready');
    console.log('Running migrations...');
    runMigrations();
    console.log('Migrations complete');

    createWindow();
    console.log('Window created');

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  } catch (error) {
    console.error('Startup error:', error);
  }
});

ipcMain.handle('transactions:create', async (_event, transaction) => {
  try {
    return createTransaction(transaction);
  } catch (error) {
    console.error('transactions:create failed:', error);
    throw error;
  }
});

ipcMain.handle('transactions:list', async () => {
  try {
    return listTransactions();
  } catch (error) {
    console.error('transactions:list failed:', error);
    throw error;
  }
});

ipcMain.handle('transactions:delete', async (_event, transactionId) => {
  try {
    return deleteTransaction(transactionId);
  } catch (error) {
    console.error('transactions:delete failed:', error);
    throw error;
  }
});

ipcMain.handle('transactions:update', async (_event, transaction) => {
  try {
    return updateTransaction(transaction);
  } catch (error) {
    console.error('transactions:update failed:', error);
    throw error;
  }
});

ipcMain.handle('accounts:create', async (_event, account) => {
  try {
    return createAccount(account);
  } catch (error) {
    console.error('accounts:create failed:', error);
    throw error;
  }
});

ipcMain.handle('accounts:list', async () => {
  try {
    return listAccounts();
  } catch (error) {
    console.error('accounts:list failed:', error);
    throw error;
  }
});

ipcMain.handle('accounts:list-with-balances', async () => {
  try {
    return listAccountsWithBalances();
  } catch (error) {
    console.error('accounts:list-with-balances failed:', error);
    throw error;
  }
});

ipcMain.handle('accounts:delete', async (_event, accountId) => {
  try {
    return deleteAccount(accountId);
  } catch (error) {
    console.error('accounts:delete failed:', error);
    throw error;
  }
});

ipcMain.handle('dashboard:get-summary', async () => {
  try {
    return getCurrentMonthSummary();
  } catch (error) {
    console.error('dashboard:get-summary failed:', error);
    throw error;
  }
});

ipcMain.handle('dashboard:get-recent-transactions', async () => {
  try {
    return getRecentTransactions(10);
  } catch (error) {
    console.error('dashboard:get-recent-transactions failed:', error);
    throw error;
  }
});

ipcMain.handle('dashboard:get-spending-by-category', async () => {
  try {
    return getSpendingByCategoryCurrentMonth();
  } catch (error) {
    console.error('dashboard:get-spending-by-category failed:', error);
    throw error;
  }
});

ipcMain.handle('categories:create', async (_event, category) => {
  try {
    return createCategory(category);
  } catch (error) {
    console.error('categories:create failed:', error);
    throw error;
  }
});

ipcMain.handle('categories:list', async () => {
  try {
    return listCategories();
  } catch (error) {
    console.error('categories:list failed:', error);
    throw error;
  }
});

ipcMain.handle('bills:create', async (_event, bill) => {
  try {
    return createBill(bill);
  } catch (error) {
    console.error('bills:create failed:', error);
    throw error;
  }
});

ipcMain.handle('bills:list', async () => {
  try {
    return listBills();
  } catch (error) {
    console.error('bills:list failed:', error);
    throw error;
  }
});

ipcMain.handle('bills:get-upcoming', async () => {
  try {
    return getUpcomingBillsForCurrentMonth();
  } catch (error) {
    console.error('bills:get-upcoming failed:', error);
    throw error;
  }
});

ipcMain.handle('bills:mark-paid', async (_event, payload) => {
  try {
    return markBillPaid(payload);
  } catch (error) {
    console.error('bills:mark-paid failed:', error);
    throw error;
  }
});

ipcMain.handle('bills:delete', async (_event, billId) => {
  try {
    return deleteBill(billId);
  } catch (error) {
    console.error('bills:delete failed:', error);
    throw error;
  }
});

ipcMain.handle('debts:create', async (_event, debt) => {
  try {
    return createDebt(debt);
  } catch (error) {
    console.error('debts:create failed:', error);
    throw error;
  }
});

ipcMain.handle('debts:list', async () => {
  try {
    return listDebts();
  } catch (error) {
    console.error('debts:list failed:', error);
    throw error;
  }
});

ipcMain.handle('debts:list-payments', async (_event, debtId) => {
  try {
    return listDebtPayments(debtId);
  } catch (error) {
    console.error('debts:list-payments failed:', error);
    throw error;
  }
});

ipcMain.handle('debts:create-payment', async (_event, payment) => {
  try {
    return createDebtPayment(payment);
  } catch (error) {
    console.error('debts:create-payment failed:', error);
    throw error;
  }
});

ipcMain.handle('dashboard:get-debt-summary', async () => {
  try {
    return getDebtSummary();
  } catch (error) {
    console.error('dashboard:get-debt-summary failed:', error);
    throw error;
  }
});

ipcMain.handle('app:reset-all-data', async () => {
  try {
    return resetAllData();
  } catch (error) {
    console.error('app:reset-all-data failed:', error);
    throw error;
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});