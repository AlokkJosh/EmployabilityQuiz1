import React, { useState } from 'react';
import { ShieldCheck, Lock, ArrowLeft, AlertCircle, LogIn } from 'lucide-react';

export default function AdminLogin({ onBack, onAuthenticated, configured = true }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      setError('Please enter the administrator password.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.authenticated) {
        setError(data.error || 'Authentication failed. Check your server ADMIN_PASSWORD configuration.');
        return;
      }
      onAuthenticated();
    } catch {
      setError(
        'Could not reach the authentication endpoint (/api/admin/login). When running locally, use "npm run dev" or "npm run preview".'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="form-card glass-card anim-pop">
      <button type="button" className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 16 }}>
        <ArrowLeft size={16} /> Back
      </button>

      <div className="section-header">
        <div
          className="info-pill-icon"
          style={{
            background: 'rgba(124, 58, 237, 0.25)',
            color: '#c4b5fd',
            width: 58,
            height: 58,
            margin: '0 auto 14px',
          }}
        >
          <ShieldCheck size={30} />
        </div>
        <h2>Administrator Login</h2>
        <p>Faculty & coordinator access protected by server-side environment authentication.</p>
      </div>

      {!configured && (
        <div className="alert alert-warning">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <code>ADMIN_PASSWORD</code> is not set in the server environment. Add it to your{' '}
            <code>.env</code> file (without a <code>VITE_</code> prefix) and restart the server.
          </div>
        </div>
      )}

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <div className="field">
          <label htmlFor="admin-password">
            <Lock size={15} color="#c4b5fd" /> Administrator Password
          </label>
          <input
            id="admin-password"
            type="password"
            className="input"
            placeholder="Enter admin password from server .env"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ width: '100%' }}>
          <LogIn size={19} />
          {loading ? 'Verifying...' : 'Sign In to Dashboard'}
        </button>
      </form>

      <div
        style={{
          marginTop: 18,
          padding: 13,
          borderRadius: 12,
          background: 'rgba(9, 8, 27, 0.55)',
          fontSize: '0.8rem',
          color: '#94a3b8',
          lineHeight: 1.5,
        }}
      >
        <strong>Security note:</strong> Admin credentials are never bundled into frontend code. The
        password is verified server-side against <code>process.env.ADMIN_PASSWORD</code> using a
        timing-safe comparison and an HTTP-only signed session cookie.
      </div>
    </div>
  );
}
