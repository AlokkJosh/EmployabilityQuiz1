import React from 'react';
import { Info, CheckCircle2 } from 'lucide-react';
import { getFirebaseSetupStatus } from '../config/firebase.js';

export default function FirebaseSetupNotice({ compact = false }) {
  const { missing } = getFirebaseSetupStatus();

  return (
    <div className="glass-card" style={{ padding: compact ? '20px 18px' : '28px 26px', maxWidth: 820, margin: '0 auto' }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 14 }}>
        <div
          className="info-pill-icon"
          style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#fbbf24', flexShrink: 0 }}
        >
          <Info size={22} />
        </div>
        <div>
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800 }}>
            Live Classroom Mode — Firebase Setup Required
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Practice Mode works 100% locally right now. Add Firebase Realtime Database keys to enable
            multi-device live classroom sync.
          </p>
        </div>
      </div>

      <div
        style={{
          background: 'rgba(9, 8, 27, 0.72)',
          borderRadius: 14,
          padding: 16,
          fontSize: '0.88rem',
          lineHeight: 1.65,
          color: '#e2e8f0',
        }}
      >
        <p style={{ fontWeight: 700, marginBottom: 8, color: '#fde047' }}>
          Quick 5-Step Setup:
        </p>
        <ol style={{ paddingLeft: 20, display: 'grid', gap: 6 }}>
          <li>
            Create a project at <strong>console.firebase.google.com</strong> and add a{' '}
            <strong>Web App</strong>.
          </li>
          <li>
            Enable <strong>Realtime Database</strong> and deploy the included{' '}
            <code>database.rules.json</code> security rules.
          </li>
          <li>
            Enable <strong>Authentication</strong> providers: <strong>Anonymous</strong> (for
            students) and <strong>Email/Password</strong> (for faculty host).
          </li>
          <li>
            In Realtime Database, add <code>admins/&lt;HOST_UID&gt;: true</code> for your faculty
            account UID.
          </li>
          <li>
            Copy your Web App keys into <code>.env</code> (see <code>.env.example</code>) and
            restart the server.
          </li>
        </ol>

        {missing.length > 0 && (
          <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <strong style={{ color: '#fda4af', fontSize: '0.82rem' }}>
              Missing environment keys:
            </strong>{' '}
            <span style={{ fontFamily: 'monospace', fontSize: '0.8rem', color: '#cbd5e1' }}>
              {missing.join(', ')}
            </span>
          </div>
        )}
      </div>

      <div style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', color: '#86efac' }}>
        <CheckCircle2 size={16} />
        Security rules prevent students from seeing other students&apos; answers before the question closes.
      </div>
    </div>
  );
}
