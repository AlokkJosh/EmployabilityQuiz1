import React, { useState, useEffect } from 'react';
import { Radio, ArrowLeft, Hash, User, GraduationCap, Building2, AlertCircle, LogIn } from 'lucide-react';
import { isFirebaseConfigured } from '../config/firebase.js';
import { ENGINEERING_BRANCHES } from '../data/questions.js';
import { joinLiveSession } from '../utils/liveService.js';
import FirebaseSetupNotice from './FirebaseSetupNotice.jsx';

export default function LiveJoinScreen({ onBack, onJoined }) {
  const [pin, setPin] = useState('');
  const [form, setForm] = useState({
    name: '',
    enrollmentNo: '',
    branch: '',
    college: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Pre-fill PIN if opened via QR code link (?pin=123456)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlPin = params.get('pin');
    if (urlPin && /^\d{6}$/.test(urlPin)) {
      setPin(urlPin);
    }
  }, []);

  if (!isFirebaseConfigured) {
    return (
      <div className="anim-pop" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Back to Home
          </button>
        </div>
        <FirebaseSetupNotice />
      </div>
    );
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!/^\d{6}$/.test(pin.trim())) {
      setError('Enter the 6-digit Game PIN shown on your faculty screen.');
      return;
    }
    if (!form.name.trim() || !form.enrollmentNo.trim() || !form.branch || !form.college.trim()) {
      setError('All registration fields are mandatory.');
      return;
    }

    setLoading(true);
    try {
      const joined = await joinLiveSession(pin, form);
      onJoined(joined);
    } catch (err) {
      setError(err.message || 'Could not join live session.');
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
          style={{ background: 'rgba(56,189,248,0.2)', color: '#38bdf8', width: 56, height: 56, margin: '0 auto 12px' }}
        >
          <Radio size={26} />
        </div>
        <h2>Join Live Classroom</h2>
        <p>Enter the 6-digit Game PIN displayed by your faculty and your student details.</p>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <div>{error}</div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="form-grid">
        <div className="field">
          <label htmlFor="live-pin">
            <Hash size={15} color="#facc15" /> Game PIN (6 digits) <span className="req">*</span>
          </label>
          <input
            id="live-pin"
            type="text"
            inputMode="numeric"
            maxLength={6}
            className="input"
            placeholder="e.g., 482910"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
            style={{
              textAlign: 'center',
              fontSize: '1.5rem',
              fontFamily: 'var(--font-display)',
              fontWeight: 900,
              letterSpacing: '0.2em',
              color: '#facc15',
            }}
          />
        </div>

        <div className="field">
          <label htmlFor="live-name">
            <User size={15} color="#c4b5fd" /> Student Name <span className="req">*</span>
          </label>
          <input
            id="live-name"
            type="text"
            className="input"
            placeholder="Your full name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>

        <div className="field">
          <label htmlFor="live-enroll">
            <Hash size={15} color="#38bdf8" /> Enrollment Number <span className="req">*</span>
          </label>
          <input
            id="live-enroll"
            type="text"
            className="input"
            placeholder="e.g., EN2022CS1045"
            value={form.enrollmentNo}
            onChange={(e) => setForm({ ...form, enrollmentNo: e.target.value.toUpperCase() })}
          />
        </div>

        <div className="field">
          <label htmlFor="live-branch">
            <GraduationCap size={15} color="#4ade80" /> Engineering Branch <span className="req">*</span>
          </label>
          <select
            id="live-branch"
            className="select"
            value={form.branch}
            onChange={(e) => setForm({ ...form, branch: e.target.value })}
          >
            <option value="">-- Select Engineering Branch --</option>
            {ENGINEERING_BRANCHES.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="live-college">
            <Building2 size={15} color="#facc15" /> College / University Name <span className="req">*</span>
          </label>
          <input
            id="live-college"
            type="text"
            className="input"
            placeholder="Your college or university"
            value={form.college}
            onChange={(e) => setForm({ ...form, college: e.target.value })}
          />
        </div>

        <button type="submit" className="btn btn-primary btn-lg" disabled={loading}>
          <LogIn size={19} />
          {loading ? 'Joining Session...' : 'Join Live Game'}
        </button>
      </form>
    </div>
  );
}
