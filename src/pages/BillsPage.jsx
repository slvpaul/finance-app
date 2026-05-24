import { useEffect, useMemo, useState } from 'react';
import { createId } from '../lib/createId';
import { dollarsToCents, formatCurrency } from '../lib/money';

const initialForm = {
  name: '',
  default_amount: '',
  due_day: '',
  frequency: 'monthly',
  account_id: '',
  category_id: '',
  autopay: false,
  notes: '',
};

export default function BillsPage() {
  const [form, setForm] = useState(initialForm);
  const [rows, setRows] = useState([]);
  const [upcomingRows, setUpcomingRows] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('');

  async function loadBills() {
    try {
      const data = await window.desktop.bills.list();
      setRows(data);
    } catch (error) {
      console.error(error);
      setStatus(`Bills load failed: ${error.message}`);
    }
  }

  async function loadUpcomingBills() {
    try {
      const data = await window.desktop.bills.getUpcoming();
      setUpcomingRows(data);
    } catch (error) {
      console.error(error);
      setStatus(`Upcoming bills load failed: ${error.message}`);
    }
  }

  async function loadAccounts() {
    try {
      const data = await window.desktop.accounts.list();
      setAccounts(data);
    } catch (error) {
      console.error(error);
      setStatus(`Accounts load failed: ${error.message}`);
    }
  }

  async function loadCategories() {
    try {
      const data = await window.desktop.categories.list();
      setCategories(data);
    } catch (error) {
      console.error(error);
      setStatus(`Categories load failed: ${error.message}`);
    }
  }

  async function handleMarkPaid(row) {
  setStatus('');

  try {
    const today = new Date().toISOString().slice(0, 10);

    await window.desktop.bills.markPaid({
      bill_id: row.id,
      due_date: row.due_date,
      payment_date: today,
    });

    setStatus(`Marked "${row.name}" paid`);
    loadBills();
    loadUpcomingBills();
  } catch (error) {
    console.error(error);
    setStatus(`Mark paid failed: ${error.message}`);
  }
}

  useEffect(() => {
    loadBills();
    loadUpcomingBills();
    loadAccounts();
    loadCategories();
  }, []);

  const expenseCategories = useMemo(() => {
    return categories.filter((category) => category.kind === 'expense');
  }, [categories]);

  function updateField(event) {
    const { name, value, type, checked } = event.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('');

    try {
      const now = new Date().toISOString();

      const payload = {
        id: createId('bill'),
        name: form.name,
        default_amount_cents: dollarsToCents(form.default_amount),
        due_day: Number(form.due_day),
        frequency: form.frequency,
        account_id: form.account_id || null,
        category_id: form.category_id || null,
        autopay: form.autopay ? 1 : 0,
        is_active: 1,
        notes: form.notes || null,
        created_at: now,
        updated_at: now,
      };

      await window.desktop.bills.create(payload);

      setForm(initialForm);
      setStatus('Bill saved');
      loadBills();
      loadUpcomingBills();
    } catch (error) {
      console.error(error);
      setStatus(`Save failed: ${error.message}`);
    }
  }

  async function handleDeleteBill(row) {
  const confirmed = window.confirm(`Delete bill "${row.name}"?`);

  if (!confirmed) return;

  setStatus('');

  try {
    await window.desktop.bills.delete(row.id);
    setStatus(`Deleted "${row.name}"`);
    loadBills();
    loadUpcomingBills();
  } catch (error) {
    console.error(error);
    setStatus(`Delete failed: ${error.message}`);
  }
}

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <div style={card}>
        <h2 style={{ marginTop: 0 }}>Bills</h2>
        <p>Create recurring bill templates like rent, internet, phone, or insurance.</p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px', maxWidth: '480px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Bill Name</div>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={updateField}
              style={input}
              placeholder="Rent, Internet, Phone..."
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Default Amount</div>
            <input
              type="number"
              step="0.01"
              name="default_amount"
              value={form.default_amount}
              onChange={updateField}
              style={input}
              placeholder="0.00"
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Due Day</div>
            <input
              type="number"
              min="1"
              max="31"
              name="due_day"
              value={form.due_day}
              onChange={updateField}
              style={input}
              placeholder="1 to 31"
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Frequency</div>
            <select name="frequency" value={form.frequency} onChange={updateField} style={input}>
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Paying Account</div>
            <select name="account_id" value={form.account_id} onChange={updateField} style={input}>
              <option value="">Select an account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.type})
                </option>
              ))}
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Expense Category</div>
            <select name="category_id" value={form.category_id} onChange={updateField} style={input}>
              <option value="">Select a category</option>
              {expenseCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <input
              type="checkbox"
              name="autopay"
              checked={form.autopay}
              onChange={updateField}
            />
            <span>Autopay enabled</span>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Notes</div>
            <textarea
              name="notes"
              value={form.notes}
              onChange={updateField}
              style={{ ...input, minHeight: '90px' }}
            />
          </label>

          <button type="submit" style={{ padding: '12px 16px', width: 'fit-content' }}>
            Save Bill
          </button>
        </form>

        {status ? <p style={{ marginTop: '16px' }}>{status}</p> : null}
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Upcoming This Month</h3>
          <button onClick={loadUpcomingBills} style={{ padding: '8px 12px' }}>
            Refresh
          </button>
        </div>

        {upcomingRows.length === 0 ? (
          <p style={{ marginTop: '16px' }}>No upcoming bills.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
  <th style={cellHead}>Due Date</th>
  <th style={cellHead}>Status</th>
  <th style={cellHead}>Name</th>
  <th style={cellHead}>Amount</th>
  <th style={cellHead}>Account</th>
  <th style={cellHead}>Category</th>
  <th style={cellHead}>Autopay</th>
  <th style={cellHead}>Action</th>
</tr>
              </thead>
              <tbody>
                {upcomingRows.map((row) => (
                  <tr key={`${row.id}-${row.due_date}`}>
  <td style={cellBody}>{row.due_date}</td>
  <td style={cellBody}>{formatStatus(row.status)}</td>
  <td style={cellBody}>{row.name}</td>
  <td style={cellBody}>{formatCurrency(row.default_amount_cents)}</td>
  <td style={cellBody}>{row.account_name || '-'}</td>
  <td style={cellBody}>{row.category_name || '-'}</td>
  <td style={cellBody}>{row.autopay ? 'Yes' : 'No'}</td>
  <td style={cellBody}>
    <button onClick={() => handleMarkPaid(row)} style={{ padding: '6px 10px' }}>
      Mark Paid
    </button>
  </td>
</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div style={card}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Saved Bills</h3>
          <button onClick={loadBills} style={{ padding: '8px 12px' }}>
            Refresh
          </button>
        </div>

        {rows.length === 0 ? (
          <p style={{ marginTop: '16px' }}>No bills yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Name</th>
                  <th style={cellHead}>Amount</th>
                  <th style={cellHead}>Due Day</th>
                  <th style={cellHead}>Frequency</th>
                  <th style={cellHead}>Account</th>
                  <th style={cellHead}>Category</th>
                  <th style={cellHead}>Autopay</th>
                  <th style={cellHead}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.name}</td>
                    <td style={cellBody}>{formatCurrency(row.default_amount_cents)}</td>
                    <td style={cellBody}>{row.due_day}</td>
                    <td style={cellBody}>{row.frequency}</td>
                    <td style={cellBody}>{row.account_name || '-'}</td>
                    <td style={cellBody}>{row.category_name || '-'}</td>
                    <td style={cellBody}>{row.autopay ? 'Yes' : 'No'}</td>
                    <td style={cellBody}>
  <button onClick={() => handleDeleteBill(row)} style={{ padding: '6px 10px' }}>
    Delete
  </button>
</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function formatStatus(status) {
  if (status === 'due_today') return 'Due today';
  if (status === 'overdue') return 'Overdue';
  return 'Upcoming';
}

const card = {
  background: '#fff',
  padding: '24px',
  border: '1px solid #e4e4e7',
  borderRadius: '16px',
};

const input = {
  width: '100%',
  padding: '10px',
};

const cellHead = {
  textAlign: 'left',
  borderBottom: '1px solid #e4e4e7',
  padding: '10px',
};

const cellBody = {
  borderBottom: '1px solid #f1f5f9',
  padding: '10px',
};