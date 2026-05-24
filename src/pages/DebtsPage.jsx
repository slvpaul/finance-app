import { useEffect, useState } from 'react';
import { createId } from '../lib/createId';
import { dollarsToCents, formatCurrency } from '../lib/money';

const initialDebtForm = {
  name: '',
  lender: '',
  original_balance: '',
  interest_rate: '',
  minimum_payment: '',
  due_day: '',
};

const initialPaymentForm = {
  debt_id: '',
  payment_date: '',
  total_amount: '',
  principal_amount: '',
  interest_amount: '',
  note: '',
};

export default function DebtsPage() {
  const [debtForm, setDebtForm] = useState(initialDebtForm);
  const [paymentForm, setPaymentForm] = useState(initialPaymentForm);
  const [debts, setDebts] = useState([]);
  const [selectedDebtId, setSelectedDebtId] = useState('');
  const [payments, setPayments] = useState([]);
  const [status, setStatus] = useState('');

  async function loadDebts() {
    try {
      const data = await window.desktop.debts.list();
      setDebts(data);
    } catch (error) {
      console.error(error);
      setStatus(`Debts load failed: ${error.message}`);
    }
  }

  async function loadPayments(debtId) {
    if (!debtId) {
      setPayments([]);
      return;
    }

    try {
      const data = await window.desktop.debts.listPayments(debtId);
      setPayments(data);
    } catch (error) {
      console.error(error);
      setStatus(`Debt payments load failed: ${error.message}`);
    }
  }

  useEffect(() => {
    loadDebts();
  }, []);

  useEffect(() => {
    loadPayments(selectedDebtId);
  }, [selectedDebtId]);

  function updateDebtField(event) {
    const { name, value } = event.target;
    setDebtForm((prev) => ({ ...prev, [name]: value }));
  }

  function updatePaymentField(event) {
    const { name, value } = event.target;
    setPaymentForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleCreateDebt(event) {
    event.preventDefault();
    setStatus('');

    try {
      const now = new Date().toISOString();

      const payload = {
        id: createId('debt'),
        name: debtForm.name,
        lender: debtForm.lender || null,
        original_balance_cents: dollarsToCents(debtForm.original_balance),
        current_balance_cents: dollarsToCents(debtForm.original_balance),
        interest_rate_bps: Math.round(Number(debtForm.interest_rate || 0) * 100),
        minimum_payment_cents: dollarsToCents(debtForm.minimum_payment),
        due_day: debtForm.due_day ? Number(debtForm.due_day) : null,
        is_active: 1,
        created_at: now,
        updated_at: now,
      };

      await window.desktop.debts.create(payload);

      setDebtForm(initialDebtForm);
      setStatus('Debt saved');
      loadDebts();
    } catch (error) {
      console.error(error);
      setStatus(`Save failed: ${error.message}`);
    }
  }

  async function handleCreatePayment(event) {
    event.preventDefault();
    setStatus('');

    try {
      const payload = {
        id: createId('debtpay'),
        debt_id: paymentForm.debt_id,
        transaction_id: null,
        payment_date: paymentForm.payment_date,
        total_amount_cents: dollarsToCents(paymentForm.total_amount),
        principal_cents: dollarsToCents(paymentForm.principal_amount),
        interest_cents: dollarsToCents(paymentForm.interest_amount),
        note: paymentForm.note || null,
      };

      await window.desktop.debts.createPayment(payload);

      setPaymentForm(initialPaymentForm);
      setStatus('Debt payment saved');
      loadDebts();
      if (selectedDebtId) {
        loadPayments(selectedDebtId);
      }
    } catch (error) {
      console.error(error);
      setStatus(`Payment failed: ${error.message}`);
    }
  }

  return (
    <div style={{ display: 'grid', gap: '24px' }}>
      <div style={card}>
        <h2 style={{ marginTop: 0 }}>Debts</h2>
        <p>Create debts and track balance reduction over time.</p>

        <form onSubmit={handleCreateDebt} style={{ display: 'grid', gap: '14px', maxWidth: '480px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Debt Name</div>
            <input
              name="name"
              value={debtForm.name}
              onChange={updateDebtField}
              style={input}
              placeholder="Chase Card, Student Loan..."
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Lender</div>
            <input
              name="lender"
              value={debtForm.lender}
              onChange={updateDebtField}
              style={input}
              placeholder="Chase, Discover, Sallie Mae..."
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Original Balance</div>
            <input
              type="number"
              step="0.01"
              name="original_balance"
              value={debtForm.original_balance}
              onChange={updateDebtField}
              style={input}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Interest Rate (%)</div>
            <input
              type="number"
              step="0.01"
              name="interest_rate"
              value={debtForm.interest_rate}
              onChange={updateDebtField}
              style={input}
              placeholder="24.99"
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Minimum Payment</div>
            <input
              type="number"
              step="0.01"
              name="minimum_payment"
              value={debtForm.minimum_payment}
              onChange={updateDebtField}
              style={input}
              placeholder="50.00"
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Due Day</div>
            <input
              type="number"
              min="1"
              max="31"
              name="due_day"
              value={debtForm.due_day}
              onChange={updateDebtField}
              style={input}
              placeholder="1 to 31"
            />
          </label>

          <button type="submit" style={{ padding: '12px 16px', width: 'fit-content' }}>
            Save Debt
          </button>
        </form>
      </div>

      <div style={card}>
        <h3 style={{ marginTop: 0 }}>Record Debt Payment</h3>

        <form onSubmit={handleCreatePayment} style={{ display: 'grid', gap: '14px', maxWidth: '480px', marginTop: '20px' }}>
          <label>
            <div style={{ marginBottom: '6px' }}>Debt</div>
            <select
              name="debt_id"
              value={paymentForm.debt_id}
              onChange={updatePaymentField}
              style={input}
              required
            >
              <option value="">Select a debt</option>
              {debts.map((debt) => (
                <option key={debt.id} value={debt.id}>
                  {debt.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Payment Date</div>
            <input
              type="date"
              name="payment_date"
              value={paymentForm.payment_date}
              onChange={updatePaymentField}
              style={input}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Total Payment</div>
            <input
              type="number"
              step="0.01"
              name="total_amount"
              value={paymentForm.total_amount}
              onChange={updatePaymentField}
              style={input}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Principal Portion</div>
            <input
              type="number"
              step="0.01"
              name="principal_amount"
              value={paymentForm.principal_amount}
              onChange={updatePaymentField}
              style={input}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Interest Portion</div>
            <input
              type="number"
              step="0.01"
              name="interest_amount"
              value={paymentForm.interest_amount}
              onChange={updatePaymentField}
              style={input}
              required
            />
          </label>

          <label>
            <div style={{ marginBottom: '6px' }}>Note</div>
            <textarea
              name="note"
              value={paymentForm.note}
              onChange={updatePaymentField}
              style={{ ...input, minHeight: '90px' }}
            />
          </label>

          <button type="submit" style={{ padding: '12px 16px', width: 'fit-content' }}>
            Save Payment
          </button>
        </form>
      </div>

      {status ? <div style={card}>{status}</div> : null}

      <div style={card}>
        <h3 style={{ marginTop: 0 }}>Saved Debts</h3>

        {debts.length === 0 ? (
          <p>No debts yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Name</th>
                  <th style={cellHead}>Lender</th>
                  <th style={cellHead}>Original</th>
                  <th style={cellHead}>Current</th>
                  <th style={cellHead}>APR</th>
                  <th style={cellHead}>Minimum</th>
                  <th style={cellHead}>Due Day</th>
                  <th style={cellHead}>History</th>
                </tr>
              </thead>
              <tbody>
                {debts.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.name}</td>
                    <td style={cellBody}>{row.lender || '-'}</td>
                    <td style={cellBody}>{formatCurrency(row.original_balance_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.current_balance_cents)}</td>
                    <td style={cellBody}>{(row.interest_rate_bps / 100).toFixed(2)}%</td>
                    <td style={cellBody}>{formatCurrency(row.minimum_payment_cents)}</td>
                    <td style={cellBody}>{row.due_day || '-'}</td>
                    <td style={cellBody}>
                      <button
                        onClick={() => setSelectedDebtId(row.id)}
                        style={{ padding: '6px 10px' }}
                      >
                        View Payments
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
        <h3 style={{ marginTop: 0 }}>Payment History</h3>

        {!selectedDebtId ? (
          <p>Select a debt to view payments.</p>
        ) : payments.length === 0 ? (
          <p>No payments yet.</p>
        ) : (
          <div style={{ marginTop: '16px', overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={cellHead}>Date</th>
                  <th style={cellHead}>Total</th>
                  <th style={cellHead}>Principal</th>
                  <th style={cellHead}>Interest</th>
                  <th style={cellHead}>Remaining</th>
                  <th style={cellHead}>Note</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((row) => (
                  <tr key={row.id}>
                    <td style={cellBody}>{row.payment_date}</td>
                    <td style={cellBody}>{formatCurrency(row.total_amount_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.principal_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.interest_cents)}</td>
                    <td style={cellBody}>{formatCurrency(row.remaining_balance_cents)}</td>
                    <td style={cellBody}>{row.note || '-'}</td>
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