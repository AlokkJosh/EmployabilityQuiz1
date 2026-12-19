import React from 'react';
import { Trophy, Medal, Award, ArrowLeft, Play, Sparkles } from 'lucide-react';
import { rankEntries } from '../utils/scoring.js';

export default function Leaderboard({
  entries = [],
  title = 'Top 10 Leaderboard',
  subtitle = 'Ranked by Highest Score • Highest Accuracy • Lowest Avg Response Time',
  highlightEnrollment = null,
  onBack = null,
  onStartQuiz = null,
  compact = false,
}) {
  const top = rankEntries(entries, 10);
  const podium = top.slice(0, 3);

  const medalMeta = [
    { label: '1st Place', color: '#facc15', icon: Trophy },
    { label: '2nd Place', color: '#e2e8f0', icon: Medal },
    { label: '3rd Place', color: '#fb923c', icon: Award },
  ];

  return (
    <div className="glass-card anim-pop" style={{ padding: compact ? '22px 18px' : '32px 26px' }}>
      {!compact && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: 10,
            marginBottom: 18,
          }}
        >
          {onBack && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
              <ArrowLeft size={16} /> Back
            </button>
          )}
          {onStartQuiz && (
            <button type="button" className="btn btn-primary btn-sm" onClick={onStartQuiz}>
              <Play size={15} fill="currentColor" /> Take Challenge
            </button>
          )}
        </div>
      )}

      <div className="section-header" style={{ marginBottom: 18 }}>
        <div
          className="hero-eyebrow"
          style={{ marginBottom: 10, background: 'rgba(250,204,21,0.14)', borderColor: 'rgba(250,204,21,0.45)', color: '#fde047' }}
        >
          <Sparkles size={14} /> Live Rankings
        </div>
        <h2>{title}</h2>
        <p>{subtitle}</p>
      </div>

      {top.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '44px 20px',
            color: 'var(--text-muted)',
            background: 'rgba(9,8,27,0.5)',
            borderRadius: 18,
          }}
        >
          <Trophy size={42} color="#64748b" style={{ marginBottom: 12 }} />
          <h3 style={{ color: '#e2e8f0', marginBottom: 6 }}>No attempts recorded yet</h3>
          <p style={{ marginBottom: 18 }}>Be the first student to complete the challenge and claim #1!</p>
          {onStartQuiz && (
            <button type="button" className="btn btn-primary" onClick={onStartQuiz}>
              <Play size={17} fill="currentColor" /> Start Challenge
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Top 3 Podium */}
          {podium.length > 0 && (
            <div className="podium">
              {podium.map((player, idx) => {
                const meta = medalMeta[idx];
                const Icon = meta.icon;
                return (
                  <div key={player.id || player.enrollmentNo || idx} className={`podium-slot podium-${idx + 1}`}>
                    <Icon size={idx === 0 ? 38 : 30} color={meta.color} />
                    <span
                      style={{
                        fontSize: '0.72rem',
                        fontWeight: 800,
                        letterSpacing: '0.08em',
                        textTransform: 'uppercase',
                        color: meta.color,
                      }}
                    >
                      {meta.label}
                    </span>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 800,
                        fontSize: idx === 0 ? '1.22rem' : '1.05rem',
                        wordBreak: 'break-word',
                      }}
                    >
                      {player.name}
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                      {player.branch}
                    </div>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 900,
                        fontSize: idx === 0 ? '1.65rem' : '1.35rem',
                        color: meta.color,
                        marginTop: 4,
                      }}
                    >
                      {(player.totalScore || 0).toLocaleString()} pts
                    </div>
                    <div style={{ fontSize: '0.78rem', color: '#cbd5e1' }}>
                      {player.accuracy}% accuracy • {player.avgResponseTime}s avg
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Full Top 10 Table */}
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Student Name</th>
                  <th>Engineering Branch</th>
                  <th>Total Score</th>
                  <th>Accuracy</th>
                </tr>
              </thead>
              <tbody>
                {top.map((entry) => {
                  const isMe =
                    highlightEnrollment &&
                    entry.enrollmentNo?.toUpperCase() === highlightEnrollment.toUpperCase();
                  return (
                    <tr
                      key={entry.id || `${entry.enrollmentNo}-${entry.rank}`}
                      style={
                        isMe
                          ? { background: 'rgba(124, 58, 237, 0.22)' }
                          : entry.rank <= 3
                          ? { background: 'rgba(250, 204, 21, 0.05)' }
                          : undefined
                      }
                    >
                      <td>
                        <span className={`rank-chip ${entry.rank <= 3 ? `r${entry.rank}` : ''}`}>
                          {entry.rank}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>
                          {entry.name}
                          {isMe && (
                            <span
                              style={{
                                marginLeft: 7,
                                fontSize: '0.7rem',
                                padding: '2px 7px',
                                borderRadius: 999,
                                background: '#7c3aed',
                                color: '#fff',
                              }}
                            >
                              YOU
                            </span>
                          )}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {entry.enrollmentNo}
                        </div>
                      </td>
                      <td style={{ color: '#cbd5e1' }}>{entry.branch}</td>
                      <td>
                        <strong style={{ fontFamily: 'var(--font-display)', fontSize: '1.08rem', color: '#facc15' }}>
                          {(entry.totalScore || 0).toLocaleString()}
                        </strong>
                        <span style={{ color: '#64748b', fontSize: '0.78rem' }}> / 10,000</span>
                      </td>
                      <td>
                        <span
                          style={{
                            fontWeight: 700,
                            color:
                              entry.accuracy >= 75
                                ? '#4ade80'
                                : entry.accuracy >= 60
                                ? '#38bdf8'
                                : '#fbbf24',
                          }}
                        >
                          {entry.accuracy}%
                        </span>
                        <div style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
                          {entry.avgResponseTime}s avg
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
