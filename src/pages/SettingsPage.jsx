import { useState } from 'react';

export default function SettingsPage() {
  const [confirmationText, setConfirmationText] = useState('');
  const [status, setStatus] = useState('');

  async function handleReset() {
    setStatus('');

    if (confirmationText !== 'RESET') {
      setStatus('You must type RESET exactly to continue.');
      return;
    }

    const confirmed = window.confirm(
      'This will permanently erase all local app data. Continue?'
    );

    if (!confirmed) return;

    try {
      await window.desktop.appActions.resetAllData();
      setStatus('All local data has been reset. You can now start fresh.');
      setConfirmationText('');
    } catch (error) {
      console.error(error);
      setStatus(`Reset failed: ${error.message}`);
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
        <h2 style={{ marginTop: 0 }}>Settings</h2>
        <p>Use this page for dangerous maintenance actions.</p>
      </div>

      <div
        style={{
          background: '#fff',
          padding: '24px',
          border: '1px solid #fca5a5',
          borderRadius: '16px',
        }}
      >
        <h3 style={{ marginTop: 0 }}>Reset All Local Data</h3>
        <p>
          This will permanently delete all accounts, categories, transactions,
          bills, bill payments, debts, and debt payments stored in this local app.
        </p>

        <p style={{ marginTop: '16px', marginBottom: '8px' }}>
          Type <strong>RESET</strong> to confirm:
        </p>

        <input
          value={confirmationText}
          onChange={(event) => setConfirmationText(event.target.value)}
          style={{
            width: '100%',
            maxWidth: '320px',
            padding: '10px',
            marginBottom: '16px',
          }}
          placeholder="Type RESET"
        />

        <div>
          <button
            onClick={handleReset}
            style={{
              padding: '10px 14px',
              border: '1px solid #dc2626',
            }}
          >
            Reset All Data
          </button>
        </div>

        {status ? <p style={{ marginTop: '16px' }}>{status}</p> : null}
      </div>
    </div>
  );
}