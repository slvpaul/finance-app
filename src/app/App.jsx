import { NavLink, Route, Routes } from 'react-router-dom';
import DashboardPage from '../pages/DashboardPage';
import TransactionsPage from '../pages/TransactionsPage';
import BillsPage from '../pages/BillsPage';
import DebtsPage from '../pages/DebtsPage';
import AccountsPage from '../pages/AccountsPage';
import ReportsPage from '../pages/ReportsPage';
import CategoriesPage from '../pages/CategoriesPage';
import SettingsPage from '../pages/SettingsPage';

const navItems = [
  { to: '/', label: 'Dashboard' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/accounts', label: 'Accounts' },
  { to: '/categories', label: 'Categories' },
  { to: '/bills', label: 'Bills' },
  { to: '/debts', label: 'Debts' },
  { to: '/reports', label: 'Reports' },
  { to: '/settings', label: 'Settings' },
];

function App() {
  return (
    <div className="flex h-full bg-zinc-100">
      <aside className="w-64 border-r border-zinc-200 bg-white p-4">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight">Finance App</h1>
          <p className="mt-1 text-sm text-zinc-500">Local desktop tracker</p>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `block rounded-xl px-3 py-2 text-sm font-medium transition ${
                  isActive ? 'bg-zinc-900 text-white' : 'text-zinc-700 hover:bg-zinc-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="flex-1 overflow-y-auto p-6">
        <Routes>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/transactions" element={<TransactionsPage />} />
          <Route path="/bills" element={<BillsPage />} />
          <Route path="/debts" element={<DebtsPage />} />
          <Route path="/accounts" element={<AccountsPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

export default App;