const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  platform: process.platform,
  transactions: {
  create: (transaction) => ipcRenderer.invoke('transactions:create', transaction),
  list: () => ipcRenderer.invoke('transactions:list'),
  delete: (transactionId) => ipcRenderer.invoke('transactions:delete', transactionId),
  update: (transaction) => ipcRenderer.invoke('transactions:update', transaction),
},
  accounts: {
  create: (account) => ipcRenderer.invoke('accounts:create', account),
  list: () => ipcRenderer.invoke('accounts:list'),
  listWithBalances: () => ipcRenderer.invoke('accounts:list-with-balances'),
  delete: (accountId) => ipcRenderer.invoke('accounts:delete', accountId),
},
  categories: {
    create: (category) => ipcRenderer.invoke('categories:create', category),
    list: () => ipcRenderer.invoke('categories:list'),
  },
  bills: {
  create: (bill) => ipcRenderer.invoke('bills:create', bill),
  list: () => ipcRenderer.invoke('bills:list'),
  getUpcoming: () => ipcRenderer.invoke('bills:get-upcoming'),
  markPaid: (payload) => ipcRenderer.invoke('bills:mark-paid', payload),
  delete: (billId) => ipcRenderer.invoke('bills:delete', billId),
},
 dashboard: {
  getSummary: () => ipcRenderer.invoke('dashboard:get-summary'),
  getRecentTransactions: () => ipcRenderer.invoke('dashboard:get-recent-transactions'),
  getSpendingByCategory: () => ipcRenderer.invoke('dashboard:get-spending-by-category'),
  getDebtSummary: () => ipcRenderer.invoke('dashboard:get-debt-summary'),
},
  debts: {
  create: (debt) => ipcRenderer.invoke('debts:create', debt),
  list: () => ipcRenderer.invoke('debts:list'),
  listPayments: (debtId) => ipcRenderer.invoke('debts:list-payments', debtId),
  createPayment: (payment) => ipcRenderer.invoke('debts:create-payment', payment),
},
appActions: {
  resetAllData: () => ipcRenderer.invoke('app:reset-all-data'),
},
});