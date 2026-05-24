import { useEffect, useState } from 'react';
import { createId } from '../lib/createId';

const initialForm = {
  name: '',
  kind: 'expense',
};

export default function CategoriesPage() {
  const [form, setForm] = useState(initialForm);
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');

  async function loadCategories() {
    try {
      const data = await window.desktop.categories.list();
      setRows(data);
    } catch (error) {
      console.error(error);
      setStatus(`Load failed: ${error.message}`);
    }
  }

  useEffect(() => {
    loadCategories();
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
        id: createId('cat'),
        name: form.name,
        kind: form.kind,
        created_at: now,
        updated_at: now,
      };

      await window.desktop.categories.create(payload);

      setForm(initialForm);
      setStatus('Category saved');
      loadCategories();
    } catch (error) {
      console.error(error);
      setStatus(`Save failed: ${error.message}`);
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
        <h2 style={{ marginTop: 0 }}>Categories</h2>
        <p>Create reusable income and expense categories.</p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '14px', maxWidth: '420px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Category Name</div>
            <input
              type="text"
              name="name"
              value={form.name}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
              placeholder="Rent, Food, Salary, Gas..."
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Kind</div>
            <select
              name="kind"
              value={form.kind}
              onChange={updateField}
              style={{ width: '100%', padding: '10px' }}
            >
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>

          <button type="submit" style={{ padding: '12px 16px', width: 'fit-content' }}>
            Save Category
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
          <h3 style={{ margin: 0 }}>Saved Categories</h3>
          <button onClick={loadCategories} style={{ padding: '8px 12px' }}>
            Refresh
          </button>
        </div>

        {rows.length === 0 ? (
          <p style={{ marginTop: '16px' }}>No categories yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Name</th>
                  <th style={cellHead}>Kind</th>
                  <th style={cellHead}>ID</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.name}</td>
                    <td style={cellBody}>{row.kind}</td>
                    <td style={cellBody}>{row.id}</td>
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