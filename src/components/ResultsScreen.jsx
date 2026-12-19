import React, { useEffect } from 'react';
import {
  Trophy,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Clock,
  Target,
  Award,
  Timer,
  User,
  Hash,
  GraduationCap,
  AlertCircle,
} from 'lucide-react';
import { QUESTIONS, QUIZ_META } from '../data/questions.js';
import { getPerformanceClassification } from '../utils/scoring.js';
import { playFanfareSound } from '../utils/sound.js';
import Confetti from './Confetti.jsx';

export default function ResultsScreen({
  result,
  saveStatus,
  soundMuted,
  onPlayAgain,
  onViewLeaderboard,
}) {
  const tier = getPerformanceClassification(result.accuracy);
  const celebrate = result.accuracy >= 75;

  useEffect(() => {
    playFanfareSound(soundMuted);
  }, [soundMuted]);

  return (
    <div className="results-wrap anim-pop">
      <Confetti active={celebrate} duration={4000} />

      <section className="glass-card results-hero">
        <div
          className="tier-badge"
          style={{ background: tier.bg, color: tier.color, border: `1.5px solid ${tier.color}` }}
        >
          <Award size={18} />
          {tier.label}
        </div>

        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(1.6rem, 3.5vw, 2.3rem)', fontWeight: 800 }}>
          Challenge Complete!
        </h1>

        <div className="results-score-big">
          {result.totalScore.toLocaleString()}
        </div>
        <div className="results-score-sub">
          out of {QUIZ_META.maxTotalScore.toLocaleString()} points
        </div>

        <p style={{ maxWidth: 620, margin: '14px auto 18px', color: 'var(--text-secondary)', fontSize: '0.98rem' }}>
          {tier.message}
        </p>

        {/* Student meta strip */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            gap: 12,
            marginBottom: 20,
          }}
        >
          <span className="player-chip"><User size={14} /> {result.name}</span>
          <span className="player-chip" style={{ background: 'rgba(56,189,248,0.18)', borderColor: 'rgba(56,189,248,0.4)' }}>
            <Hash size={14} /> {result.enrollmentNo}
          </span>
          <span className="player-chip" style={{ background: 'rgba(34,197,94,0.18)', borderColor: 'rgba(34,197,94,0.4)' }}>
            <GraduationCap size={14} /> {result.branch}
          </span>
        </div>

        {saveStatus?.type === 'unranked' && (
          <div className="alert alert-info" style={{ maxWidth: 620, margin: '0 auto 18px', textAlign: 'left' }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Unranked Practice Replay:</strong> Your original official submission for{' '}
              <code>{result.enrollmentNo}</code> remains unchanged on the leaderboard.
            </div>
          </div>
        )}

        {saveStatus?.type === 'duplicate' && (
          <div className="alert alert-warning" style={{ maxWidth: 620, margin: '0 auto 18px', textAlign: 'left' }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              Duplicate Enrollment Number detected — this score was not saved over the earlier
              official submission.
            </div>
          </div>
        )}

        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 12 }}>
          <button type="button" className="btn btn-primary btn-lg" onClick={onPlayAgain}>
            <RotateCcw size={19} />
            PLAY AGAIN
          </button>
          <button type="button" className="btn btn-gold btn-lg" onClick={onViewLeaderboard}>
            <Trophy size={19} />
            VIEW LEADERBOARD
          </button>
        </div>
      </section>

      {/* Metrics Grid */}
      <div className="stats-grid">
        <div className="glass-subcard stat-card">
          <CheckCircle2 size={22} color="#4ade80" />
          <div className="stat-value" style={{ color: '#4ade80' }}>{result.correctCount}</div>
          <div className="stat-label">Correct Answers</div>
        </div>

        <div className="glass-subcard stat-card">
          <XCircle size={22} color="#fb7185" />
          <div className="stat-value" style={{ color: '#fb7185' }}>{result.incorrectCount}</div>
          <div className="stat-label">Incorrect Answers</div>
        </div>

        <div className="glass-subcard stat-card">
          <Clock size={22} color="#fbbf24" />
          <div className="stat-value" style={{ color: '#fbbf24' }}>{result.unansweredCount}</div>
          <div className="stat-label">Unanswered</div>
        </div>

        <div className="glass-subcard stat-card">
          <Target size={22} color="#38bdf8" />
          <div className="stat-value" style={{ color: '#38bdf8' }}>{result.accuracy}%</div>
          <div className="stat-label">Accuracy</div>
        </div>

        <div className="glass-subcard stat-card">
          <Timer size={22} color="#c4b5fd" />
          <div className="stat-value" style={{ color: '#c4b5fd' }}>{result.avgResponseTime}s</div>
          <div className="stat-label">Avg Response Time</div>
        </div>
      </div>

      {/* Question-wise Performance Summary */}
      <section className="glass-card" style={{ padding: '26px 24px' }}>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', marginBottom: 16 }}>
          Question-Wise Performance Summary
        </h2>

        <div className="review-list">
          {QUESTIONS.map((q, idx) => {
            const rec = result.answers?.find((r) => r.questionId === q.id) || result.answers?.[idx];
            const status = !rec || rec.isUnanswered ? 'unanswered' : rec.isCorrect ? 'correct' : 'wrong';

            return (
              <div key={q.id} className={`review-item ${status}`}>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 12,
                    flexWrap: 'wrap',
                    marginBottom: 8,
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        letterSpacing: '0.07em',
                        color: '#c4b5fd',
                        textTransform: 'uppercase',
                      }}
                    >
                      Q{q.id} • {q.category}
                    </span>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, marginTop: 3 }}>
                      {q.question.replace(/\n\n/g, ' ')}
                    </h3>
                  </div>

                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontWeight: 900,
                        fontSize: '1.08rem',
                        color:
                          status === 'correct'
                            ? '#4ade80'
                            : status === 'wrong'
                            ? '#fb7185'
                            : '#fbbf24',
                      }}
                    >
                      {rec?.points || 0} pts
                    </div>
                    <div style={{ fontSize: '0.76rem', color: '#94a3b8' }}>
                      {status === 'unanswered' ? 'Timed out' : `${rec.responseTime}s`}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 14, fontSize: '0.88rem', marginBottom: 6 }}>
                  <span>
                    <strong>Your Answer:</strong>{' '}
                    {status === 'unanswered' ? (
                      <span style={{ color: '#fbbf24' }}>Unanswered</span>
                    ) : (
                      <span style={{ color: status === 'correct' ? '#4ade80' : '#fb7185' }}>
                        {rec.selectedLetter}. {q.options[rec.selectedIndex]}
                      </span>
                    )}
                  </span>
                  {status !== 'correct' && (
                    <span>
                      <strong>Correct Answer:</strong>{' '}
                      <span style={{ color: '#4ade80' }}>
                        {q.correctAnswer}. {q.options[q.correctIndex]}
                      </span>
                    </span>
                  )}
                </div>

                <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', lineHeight: 1.45 }}>
                  {q.explanation}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
