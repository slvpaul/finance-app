import { useEffect, useMemo, useState } from 'react';
import { createId } from '../lib/createId';
import { dollarsToCents, centsToDollars } from '../lib/money';

const initialForm = {
  date: '',
  type: 'expense',
  amount: '',
  category_id: '',
  account_id: '',
  note: '',
};

export default function TransactionsPage() {
  const [form, setForm] = useState(initialForm);
  const [rows, setRows] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [status, setStatus] = useState('');
  const [editingId, setEditingId] = useState(null);

  async function loadTransactions() {
    try {
      const data = await window.desktop.transactions.list();
      setRows(data);
    } catch (error) {
      console.error(error);
      setStatus(`Load failed: ${error.message}`);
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

  async function handleDeleteTransaction(row) {
  const confirmed = window.confirm(`Delete transaction for ${row.date} (${row.type})?`);

  if (!confirmed) return;

  setStatus('');

  try {
    await window.desktop.transactions.delete(row.id);
    setStatus('Transaction deleted');
    loadTransactions();
  } catch (error) {
    console.error(error);
    setStatus(`Delete failed: ${error.message}`);
  }
}

  useEffect(() => {
    loadTransactions();
    loadAccounts();
    loadCategories();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };

      if (name === 'type') {
        next.category_id = '';
      }

      return next;
    });
  }

  const filteredCategories = useMemo(() => {
    return categories.filter((category) => category.kind === form.type);
  }, [categories, form.type]);

  async function handleSubmit(event) {
  event.preventDefault();
  setStatus('');

  try {
    const now = new Date().toISOString();

    const payload = {
      id: editingId || createId('txn'),
      date: form.date,
      type: form.type,
      amount_cents: dollarsToCents(form.amount),
      category_id: form.category_id || null,
      account_id: form.account_id || null,
      note: form.note || null,
      created_at: now,
      updated_at: now,
    };

    if (editingId) {
      await window.desktop.transactions.update(payload);
      setStatus('Transaction updated');
    } else {
      await window.desktop.transactions.create(payload);
      setStatus('Transaction saved');
    }

    setForm(initialForm);
    setEditingId(null);
    loadTransactions();
  } catch (error) {
    console.error(error);
    setStatus(`Save failed: ${error.message}`);
  }
}

function handleEdit(row) {
  setEditingId(row.id);

  setForm({
    date: row.date,
    type: row.type,
    amount: (row.amount_cents / 100).toString(),
    category_id: row.category_id || '',
    account_id: row.account_id || '',
    note: row.note || '',
  });
}

  function accountNameById(id) {
    const found = accounts.find((account) => account.id === id);
    return found ? found.name : '-';
  }

  function categoryNameById(id) {
    const found = categories.find((category) => category.id === id);
    return found ? found.name : '-';
  }

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <div
        style={{
          background: '#fff',
          padding: '24px',
          border: '1px solid #e4e4e7',
          borderRadius: '16px',
        }}
      >
        <h2 style={{ marginTop: 0 }}>Transactions</h2>
        <p>Add income or expenses and attach them to real accounts and categories.</p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px', maxWidth: '420px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Date</div>
            <input
              type="date"
              name="date"
              value={form.date}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Type</div>
            <select
              name="type"
              value={form.type}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Amount</div>
            <input
              type="number"
              step="0.01"
              name="amount"
              value={form.amount}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              placeholder="0.00"
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Account</div>
            <select
              name="account_id"
              value={form.account_id}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              required
            >
              <option value="">Select an account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name} ({account.type})
                </option>
              ))}
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Category</div>
            <select
              name="category_id"
              value={form.category_id}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              required
            >
              <option value="">Select a category</option>
              {filteredCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Note</div>
            <textarea
              name="note"
              value={form.note}
              onChange={updateField}
              style={{ width: '100%', padding: '10px', minHeight: '90px' }}
            />
          </label>

          <button type="submit">
  {editingId ? 'Update Transaction' : 'Save Transaction'}
</button>
{editingId && (
  <button
    type="button"
    onClick={() => {
      setEditingId(null);
      setForm(initialForm);
    }}
    style={{ marginLeft: '10px' }}
  >
    Cancel
  </button>
)}
        </form>

        {status ? <p style={{ marginTop: '16px' }}>{status}</p> : null}
      </div>

      <div
        style={{
          background: '#fff',
          padding: '24px',
          border: '1px solid #e4e4e7',
          borderRadius: '16px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ margin: 0 }}>Saved Transactions</h3>
          <button onClick={loadTransactions} style={{ padding: '8px 12px' }}>
            Refresh
          </button>
        </div>

        {rows.length === 0 ? (
          <p style={{ marginTop: '16px' }}>No transactions yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Date</th>
                  <th style={cellHead}>Type</th>
                  <th style={cellHead}>Amount</th>
                  <th style={cellHead}>Account</th>
                  <th style={cellHead}>Category</th>
                  <th style={cellHead}>Note</th>
                  <th style={cellHead}>Action</th>
                  <th style={cellHead}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.date}</td>
                    <td style={cellBody}>{row.type}</td>
                    <td style={cellBody}>${centsToDollars(row.amount_cents)}</td>
                    <td style={cellBody}>{accountNameById(row.account_id)}</td>
                    <td style={cellBody}>{categoryNameById(row.category_id)}</td>
                    <td style={cellBody}>{row.note || '-'}</td>
                    <td style={cellBody}>
  <button onClick={() => handleDeleteTransaction(row)} style={{ padding: '6px 10px' }}>
    Delete
  </button>
</td>
<td style={cellBody}>
  <button onClick={() => handleEdit(row)} style={{ marginRight: '8px' }}>
    Edit
  </button>

  <button onClick={() => handleDeleteTransaction(row)}>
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

const cellHead = {
  textAlign: 'left',
  borderBottom: '1px solid #e4e4e7',
  padding: '10px',
};

const cellBody = {
  borderBottom: '1px solid #f1f5f9',
  padding: '10px',
};