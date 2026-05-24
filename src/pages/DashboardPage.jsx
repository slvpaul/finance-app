import { useEffect, useState } from 'react';
import { formatCurrency } from '../lib/money';

export default function DashboardPage() {
  const [summary, setSummary] = useState({});
  const [recent, setRecent] = useState([]);
  const [spending, setSpending] = useState([]);
  const [bills, setBills] = useState([]);
  const [debtSummary, setDebtSummary] = useState({
    debt_count: 0,
    total_debt_cents: 0,
    total_minimum_payments_cents: 0,
    top_debt: null,
  });

  async function loadAll() {
    const [summaryData, recentData, spendingData, billsData, debtData] = await Promise.all([
      window.desktop.dashboard.getSummary(),
      window.desktop.dashboard.getRecentTransactions(),
      window.desktop.dashboard.getSpendingByCategory(),
      window.desktop.bills.getUpcoming(),
      window.desktop.dashboard.getDebtSummary(),
    ]);

    setSummary(summaryData);
    setRecent(recentData);
    setSpending(spendingData);
    setBills(billsData);
    setDebtSummary(debtData);
  }

  useEffect(() => {
    loadAll();
  }, []);

  function sortBills(rows) {
    const order = {
      overdue: 0,
      due_today: 1,
      upcoming: 2,
    };

    return [...rows].sort((a, b) => {
      if (order[a.status] !== order[b.status]) {
        return order[a.status] - order[b.status];
      }
      return a.due_date.localeCompare(b.due_date);
    });
  }

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <StatCard title="Income" value={formatCurrency(summary.income_cents)} />
        <StatCard title="Expenses" value={formatCurrency(summary.expense_cents)} />
        <StatCard title="Net" value={formatCurrency(summary.net_cents)} />
        <StatCard title="Accounts" value={String(summary.account_count || 0)} />
      </div>

      <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
        <StatCard title="Total Debt" value={formatCurrency(debtSummary.total_debt_cents)} />
        <StatCard title="Debt Accounts" value={String(debtSummary.debt_count || 0)} />
        <StatCard title="Minimum Payments" value={formatCurrency(debtSummary.total_minimum_payments_cents)} />
        <StatCard
  title="Smallest Debt"
  value={
    debtSummary.top_debt
      ? `${debtSummary.top_debt.name} — ${formatCurrency(debtSummary.top_debt.current_balance_cents)}`
      : '-'
  }
/>
      </div>

      <div style={card}>
        <h3>Spending by Category (This Month)</h3>

        {spending.length === 0 ? (
          <p>No spending yet.</p>
        ) : (
          <div style={{ marginTop: '12px' }}>
            {spending.map((row) => (
              <div key={row.category_id || 'uncategorized'} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0' }}>
                <span>{row.category_name || 'Uncategorized'}</span>
                <strong>{formatCurrency(row.total_cents)}</strong>
              </div>
            ))}
          </div>
        )}
      </div>

      <div style={card}>
        <h3>Upcoming Bills</h3>

        {bills.length === 0 ? (
          <p>No upcoming bills.</p>
        ) : (
          <table style={{ width: '100%', marginTop: '12px' }}>
            <thead>
              <tr>
                <th style={cellHead}>Due</th>
                <th style={cellHead}>Status</th>
                <th style={cellHead}>Name</th>
                <th style={cellHead}>Amount</th>
                <th style={cellHead}>Account</th>
              </tr>
            </thead>
            <tbody>
              {sortBills(bills).slice(0, 8).map((row) => (
                <tr key={`${row.id}-${row.due_date}`}>
                  <td style={cellBody}>{row.due_date}</td>
                  <td style={cellBody}>{formatStatus(row.status)}</td>
                  <td style={cellBody}>{row.name}</td>
                  <td style={cellBody}>{formatCurrency(row.default_amount_cents)}</td>
                  <td style={cellBody}>{row.account_name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <div style={card}>
        <h3>Recent Transactions</h3>

        {recent.length === 0 ? (
          <p>No transactions yet.</p>
        ) : (
          <table style={{ width: '100%', marginTop: '12px' }}>
            <thead>
              <tr>
                <th style={cellHead}>Date</th>
                <th style={cellHead}>Type</th>
                <th style={cellHead}>Amount</th>
                <th style={cellHead}>Account</th>
                <th style={cellHead}>Category</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((row) => (
                <tr key={row.id}>
                  <td style={cellBody}>{row.date}</td>
                  <td style={cellBody}>{row.type}</td>
                  <td style={cellBody}>{formatCurrency(row.amount_cents)}</td>
                  <td style={cellBody}>{row.account_name || '-'}</td>
                  <td style={cellBody}>{row.category_name || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

function formatStatus(status) {
  if (status === 'overdue') return 'Overdue';
  if (status === 'due_today') return 'Due today';
  return 'Upcoming';
}

function StatCard({ title, value }) {
  return (
    <div style={card}>
      <div style={{ fontSize: '14px', color: '#71717a' }}>{title}</div>
      <div style={{ fontSize: '28px', fontWeight: 600 }}>{value}</div>
    </div>
  );
}

const card = {
  background: '#fff',
  padding: '20px',
  border: '1px solid #e4e4e7',
  borderRadius: '16px',
};

const cellHead = {
  textAlign: 'left',
  borderBottom: '1px solid #e4e4e7',
  padding: '8px',
};

const cellBody = {
  borderBottom: '1px solid #f1f5f9',
  padding: '8px',
};