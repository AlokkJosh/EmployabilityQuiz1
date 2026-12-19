import React, { useMemo, useState } from 'react';
import {
  Users,
  UserCheck,
  CheckCircle,
  TrendingUp,
  Trophy,
  Download,
  FileSpreadsheet,
  RotateCcw,
  LogOut,
  Search,
  BarChart3,
  Radio,
  Eye,
  X,
  AlertTriangle,
} from 'lucide-react';
import { computeAnalytics, rankEntries } from '../utils/scoring.js';
import { downloadCSV, downloadExcel } from '../utils/export.js';
import { QUESTIONS } from '../data/questions.js';
import Leaderboard from './Leaderboard.jsx';

export default function AdminDashboard({
  attempts,
  registered,
  onResetLeaderboard,
  onOpenLiveHost,
  onLogout,
  firebaseReady,
}) {
  const [tab, setTab] = useState('overview');
  const [search, setSearch] = useState('');
  const [branchFilter, setBranchFilter] = useState('ALL');
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const analytics = useMemo(() => computeAnalytics(attempts, registered), [attempts, registered]);
  const ranked = useMemo(() => rankEntries(attempts), [attempts]);

  const branches = useMemo(() => {
    const set = new Set(attempts.map((a) => a.branch).filter(Boolean));
    return ['ALL', ...Array.from(set)];
  }, [attempts]);

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ranked.filter((a) => {
      if (branchFilter !== 'ALL' && a.branch !== branchFilter) return false;
      if (!q) return true;
      return (
        a.name.toLowerCase().includes(q) ||
        a.enrollmentNo.toLowerCase().includes(q) ||
        (a.branch || '').toLowerCase().includes(q) ||
        (a.college || '').toLowerCase().includes(q)
      );
    });
  }, [ranked, search, branchFilter]);

  const handleConfirmReset = () => {
    onResetLeaderboard();
    setShowResetConfirm(false);
    setSelectedStudent(null);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="anim-pop">
      {/* Header */}
      <div
        className="glass-card"
        style={{
          padding: '22px 26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.45rem, 3vw, 1.95rem)', fontWeight: 900 }}>
            Administrator Dashboard
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            Practice Mode Analytics, Results Export &amp; Live Classroom Host Controls
          </p>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 9 }}>
          <button type="button" className="btn btn-blue btn-sm" onClick={onOpenLiveHost}>
            <Radio size={15} />
            {firebaseReady ? 'Host Live Quiz' : 'Live Mode Setup'}
          </button>
          <button
            type="button"
            className="btn btn-green btn-sm"
            disabled={!attempts.length}
            onClick={() => downloadExcel(attempts)}
          >
            <FileSpreadsheet size={15} /> Excel (.xlsx)
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={!attempts.length}
            onClick={() => downloadCSV(attempts)}
          >
            <Download size={15} /> CSV
          </button>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => setShowResetConfirm(true)}
          >
            <RotateCcw size={15} /> Reset
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onLogout}>
            <LogOut size={15} /> Sign Out
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="stats-grid">
        <div className="glass-subcard stat-card">
          <Users size={22} color="#c4b5fd" />
          <div className="stat-value">{analytics.totalRegistered}</div>
          <div className="stat-label">Registered Students</div>
        </div>
        <div className="glass-subcard stat-card">
          <UserCheck size={22} color="#38bdf8" />
          <div className="stat-value">{analytics.totalParticipants}</div>
          <div className="stat-label">Quiz Participants</div>
        </div>
        <div className="glass-subcard stat-card">
          <CheckCircle size={22} color="#4ade80" />
          <div className="stat-value">{analytics.completedAttempts}</div>
          <div className="stat-label">Completed Attempts</div>
        </div>
        <div className="glass-subcard stat-card">
          <TrendingUp size={22} color="#fbbf24" />
          <div className="stat-value">{analytics.avgScore.toLocaleString()}</div>
          <div className="stat-label">Average Score</div>
        </div>
        <div className="glass-subcard stat-card">
          <Trophy size={22} color="#facc15" />
          <div className="stat-value" style={{ color: '#facc15' }}>
            {analytics.highestScore.toLocaleString()}
          </div>
          <div className="stat-label">Highest Score</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`tab-btn ${tab === 'overview' ? 'active' : ''}`}
          onClick={() => setTab('overview')}
        >
          <BarChart3 size={16} /> Analytics Overview
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'students' ? 'active' : ''}`}
          onClick={() => setTab('students')}
        >
          <Users size={16} /> Individual Performance ({attempts.length})
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'leaderboard' ? 'active' : ''}`}
          onClick={() => setTab('leaderboard')}
        >
          <Trophy size={16} /> Top 10 Leaderboard
        </button>
      </div>

      {/* Tab 1: Overview Charts */}
      {tab === 'overview' && (
        <div className="chart-row">
          <section className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 16 }}>
              Branch-Wise Participation
            </h2>
            {analytics.branchStats.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No student data available yet.</p>
            ) : (
              analytics.branchStats.map((b) => {
                const pct = analytics.completedAttempts
                  ? Math.round((b.count / analytics.completedAttempts) * 100)
                  : 0;
                return (
                  <div key={b.branch} className="bar-row">
                    <div className="bar-label">
                      <span style={{ fontWeight: 600 }}>{b.branch}</span>
                      <span style={{ color: '#cbd5e1', whiteSpace: 'nowrap' }}>
                        {b.count} ({pct}%) • Avg {b.avgScore.toLocaleString()}
                      </span>
                    </div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{
                          width: `${Math.max(4, pct)}%`,
                          background: 'linear-gradient(90deg, #7c3aed, #38bdf8)',
                        }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </section>

          <section className="glass-card" style={{ padding: 24 }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', marginBottom: 16 }}>
              Question-Wise Accuracy (Q1–Q10)
            </h2>
            {analytics.questionStats.map((qs) => {
              const barColor =
                qs.accuracy >= 75
                  ? '#22c55e'
                  : qs.accuracy >= 50
                  ? '#facc15'
                  : '#ef4444';
              return (
                <div key={qs.questionId} className="bar-row">
                  <div className="bar-label">
                    <span style={{ fontWeight: 600 }}>
                      Q{qs.questionId}: {qs.category}
                    </span>
                    <span style={{ color: barColor, fontWeight: 700, whiteSpace: 'nowrap' }}>
                      {qs.accuracy}% ({qs.correct}/{analytics.completedAttempts})
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{ width: `${qs.accuracy}%`, background: barColor }}
                    />
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      {/* Tab 2: Individual Student Table */}
      {tab === 'students' && (
        <section className="glass-card" style={{ padding: 24 }}>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 12,
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <div style={{ position: 'relative', flex: '1 1 260px', maxWidth: 420 }}>
              <Search
                size={16}
                color="#94a3b8"
                style={{ position: 'absolute', left: 13, top: '50%', transform: 'translateY(-50%)' }}
              />
              <input
                type="text"
                className="input"
                style={{ paddingLeft: 38 }}
                placeholder="Search name, enrollment, branch, college..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="select"
              style={{ flex: '0 1 260px' }}
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
            >
              {branches.map((b) => (
                <option key={b} value={b}>
                  {b === 'ALL' ? 'All Engineering Branches' : b}
                </option>
              ))}
            </select>
          </div>

          {filteredStudents.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '26px 0' }}>
              No matching student records found.
            </p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Student</th>
                    <th>Branch</th>
                    <th>Score</th>
                    <th>Correct / Wrong / Unans.</th>
                    <th>Accuracy</th>
                    <th>Avg Time</th>
                    <th>Classification</th>
                    <th>Detail</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <span className={`rank-chip ${s.rank <= 3 ? `r${s.rank}` : ''}`}>
                          {s.rank}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontWeight: 700 }}>{s.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                          {s.enrollmentNo} • {s.college}
                        </div>
                      </td>
                      <td>{s.branch}</td>
                      <td>
                        <strong style={{ color: '#facc15' }}>{s.totalScore.toLocaleString()}</strong>
                      </td>
                      <td>
                        <span style={{ color: '#4ade80' }}>{s.correctCount}</span> /{' '}
                        <span style={{ color: '#fb7185' }}>{s.incorrectCount}</span> /{' '}
                        <span style={{ color: '#fbbf24' }}>{s.unansweredCount}</span>
                      </td>
                      <td>{s.accuracy}%</td>
                      <td>{s.avgResponseTime}s</td>
                      <td style={{ fontSize: '0.82rem' }}>{s.classification}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setSelectedStudent(s)}
                        >
                          <Eye size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Tab 3: Leaderboard */}
      {tab === 'leaderboard' && <Leaderboard entries={attempts} compact title="Competition Top 10" />}

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="modal-backdrop" onClick={() => setSelectedStudent(null)}>
          <div className="modal-card anim-pop" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                marginBottom: 14,
              }}
            >
              <div>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem' }}>
                  {selectedStudent.name}
                </h2>
                <p style={{ fontSize: '0.85rem', color: '#94a3b8' }}>
                  {selectedStudent.enrollmentNo} • {selectedStudent.branch} • {selectedStudent.college}
                </p>
              </div>
              <button type="button" className="nav-btn icon-only" onClick={() => setSelectedStudent(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="stats-grid" style={{ marginBottom: 16 }}>
              <div className="glass-subcard stat-card">
                <div className="stat-value" style={{ color: '#facc15', fontSize: '1.35rem' }}>
                  {selectedStudent.totalScore.toLocaleString()}
                </div>
                <div className="stat-label">Score</div>
              </div>
              <div className="glass-subcard stat-card">
                <div className="stat-value" style={{ color: '#38bdf8', fontSize: '1.35rem' }}>
                  {selectedStudent.accuracy}%
                </div>
                <div className="stat-label">Accuracy</div>
              </div>
              <div className="glass-subcard stat-card">
                <div className="stat-value" style={{ color: '#c4b5fd', fontSize: '1.35rem' }}>
                  {selectedStudent.avgResponseTime}s
                </div>
                <div className="stat-label">Avg Time</div>
              </div>
            </div>

            <div className="review-list">
              {QUESTIONS.map((q, idx) => {
                const rec = selectedStudent.answers?.find((r) => r.questionId === q.id) || selectedStudent.answers?.[idx];
                const status = !rec || rec.isUnanswered ? 'unanswered' : rec.isCorrect ? 'correct' : 'wrong';
                return (
                  <div key={q.id} className={`review-item ${status}`} style={{ padding: '12px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                      <strong style={{ fontSize: '0.88rem' }}>
                        Q{q.id}. {q.category}
                      </strong>
                      <span style={{ fontSize: '0.84rem', fontWeight: 800 }}>
                        {rec?.isUnanswered ? 'Unanswered' : rec?.selectedLetter} • {rec?.points || 0} pts
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetConfirm && (
        <div className="modal-backdrop" onClick={() => setShowResetConfirm(false)}>
          <div className="modal-card anim-pop" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', marginBottom: 12 }}>
              <AlertTriangle size={28} color="#fb7185" />
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }}>
                Reset Competition Leaderboard?
              </h2>
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 20, lineHeight: 1.5 }}>
              This will permanently clear all <strong>{attempts.length}</strong> locally stored
              student attempts and registered entries so you can start a fresh competition. Tip:
              export Excel/CSV first if you want a backup!
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setShowResetConfirm(false)}>
                Cancel
              </button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmReset}>
                Yes, Reset Everything
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
