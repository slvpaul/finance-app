import { useEffect, useState } from 'react';
import { createId } from '../lib/createId';
import { dollarsToCents, formatCurrency } from '../lib/money';

const initialForm = {
  name: '',
  type: 'checking',
  opening_balance: '',
};

export default function AccountsPage() {
  const [form, setForm] = useState(initialForm);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');

  async function loadAccounts() {
    try {
      const data = await window.desktop.accounts.listWithBalances();
      setRows(data);
    } catch (error) {
      console.error(error);
      setStatus(`Load failed: ${error.message}`);
    }
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('');

    try {
      const now = new Date().toISOString();

      const payload = {
        id: createId('acct'),
        name: form.name,
        type: form.type,
        opening_balance_cents: dollarsToCents(form.opening_balance),
        created_at: now,
        updated_at: now,
      };

      await window.desktop.accounts.create(payload);

      setForm(initialForm);
      setStatus('Account saved');
      loadAccounts();
    } catch (error) {
      console.error(error);
      setStatus(`Save failed: ${error.message}`);
    }
  }

  async function handleDeleteAccount(row) {
  const confirmed = window.confirm(`Delete account "${row.name}"?`);

  if (!confirmed) return;

  setStatus('');

  try {
    await window.desktop.accounts.delete(row.id);
    setStatus(`Deleted "${row.name}"`);
    loadAccounts();
  } catch (error) {
    console.error(error);
    setStatus(`Delete failed: ${error.message}`);
  }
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
        <h2 style={{ marginTop: 0 }}>Accounts</h2>
        <p>Create the real accounts you use to hold or move money.</p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px', maxWidth: '420px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Account Name</div>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              placeholder="Checking, Chase Card, Cash..."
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
              <option value="checking">Checking</option>
              <option value="savings">Savings</option>
              <option value="credit_card">Credit Card</option>
              <option value="cash">Cash</option>
              <option value="loan">Loan</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Opening Balance</div>
            <input
              type="number"
              step="0.01"
              name="opening_balance"
              value={form.opening_balance}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              placeholder="0.00"
            />
          </label>

          <button type="submit" style={{ padding: '12px 16px', width: 'fit-content' }}>
            Save Account
          </button>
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
          <h3 style={{ margin: 0 }}>Saved Accounts</h3>
          <button onClick={loadAccounts} style={{ padding: '8px 12px' }}>
            Refresh
          </button>
        </div>

        {rows.length === 0 ? (
          <p style={{ marginTop: '16px' }}>No accounts yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Name</th>
                  <th style={cellHead}>Type</th>
                  <th style={cellHead}>Opening Balance</th>
                  <th style={cellHead}>Transaction Net</th>
                  <th style={cellHead}>Current Balance</th>
                  <th style={cellHead}>Action</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.name}</td>
                    <td style={cellBody}>{row.type}</td>
                    <td style={cellBody}>{formatCurrency(row.opening_balance_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.transaction_net_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.current_balance_cents)}</td>
                    <td style={cellBody}>
  <button onClick={() => handleDeleteAccount(row)} style={{ padding: '6px 10px' }}>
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