import React, { useEffect, useState, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import {
  Radio,
  Play,
  Users,
  Copy,
  Check,
  ArrowLeft,
  ArrowRight,
  Trophy,
  Download,
  FileSpreadsheet,
  LogOut,
  Eye,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { isFirebaseConfigured, auth } from '../config/firebase.js';
import { QUESTIONS, QUIZ_META, OPTION_LETTERS } from '../data/questions.js';
import {
  createLiveSession,
  finishLiveSession,
  formatLiveScoresAsEntries,
  hostSignInWithEmail,
  hostSignOut,
  revealLiveQuestion,
  showLiveLeaderboard,
  startLiveQuestion,
  subscribeHostAnswerCount,
  subscribeSessionPath,
  updateAnswerCount,
} from '../utils/liveService.js';
import { downloadCSV, downloadExcel } from '../utils/export.js';
import CountdownTimer from './CountdownTimer.jsx';
import Leaderboard from './Leaderboard.jsx';
import Confetti from './Confetti.jsx';
import FirebaseSetupNotice from './FirebaseSetupNotice.jsx';

export default function LiveHostConsole({ onBack }) {
  const [hostUser, setHostUser] = useState(auth?.currentUser && !auth.currentUser.isAnonymous ? auth.currentUser : null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [pin, setPin] = useState('');
  const [meta, setMeta] = useState(null);
  const [players, setPlayers] = useState({});
  const [scores, setScores] = useState({});
  const [revealedAnswer, setRevealedAnswer] = useState(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [remainingTime, setRemainingTime] = useState(QUIZ_META.timePerQuestion);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [hostError, setHostError] = useState('');
  const [busy, setBusy] = useState(false);

  const revealTriggeredRef = useRef(-1);

  const basePath = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/');
  const joinUrl = pin ? `${window.location.origin}${basePath}?pin=${pin}` : '';

  // Generate scannable QR code for classroom projector
  useEffect(() => {
    if (!joinUrl) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(joinUrl, {
      width: 220,
      margin: 2,
      color: { dark: '#0b0a1f', light: '#ffffff' },
    })
      .then(setQrDataUrl)
      .catch(() => setQrDataUrl(''));
  }, [joinUrl]);

  // Subscribe to session state
  useEffect(() => {
    if (!pin || !isFirebaseConfigured) return undefined;
    const unsubs = [
      subscribeSessionPath(pin, 'meta', (val) => setMeta(val)),
      subscribeSessionPath(pin, 'players', (val) => setPlayers(val || {})),
      subscribeSessionPath(pin, 'scores', (val) => setScores(val || {})),
      subscribeSessionPath(pin, 'revealedAnswer', (val) => setRevealedAnswer(val)),
    ];
    return () => unsubs.forEach((u) => u());
  }, [pin]);

  // Subscribe to live response count for current question (host sees count without leaking answers to students)
  useEffect(() => {
    if (!pin || !meta || meta.status !== 'question' || meta.currentQuestionIndex < 0) return undefined;
    const qIdx = meta.currentQuestionIndex;
    const unsub = subscribeHostAnswerCount(pin, qIdx, (count) => {
      setAnsweredCount(count);
      updateAnswerCount(pin, count).catch(() => {});
    });
    return unsub;
  }, [pin, meta?.status, meta?.currentQuestionIndex]);

  const handleReveal = useCallback(async () => {
    if (!pin || !meta || meta.currentQuestionIndex < 0) return;
    if (revealTriggeredRef.current === meta.currentQuestionIndex) return;
    revealTriggeredRef.current = meta.currentQuestionIndex;
    setBusy(true);
    try {
      await revealLiveQuestion(pin, meta.currentQuestionIndex);
    } catch (err) {
      setHostError(err.message || 'Failed to reveal answer.');
      revealTriggeredRef.current = -1;
    } finally {
      setBusy(false);
    }
  }, [pin, meta]);

  // Synchronized host timer that auto-reveals at 0s
  useEffect(() => {
    if (!meta || meta.status !== 'question' || !meta.questionStartedAt) return undefined;
    const durationSec = (meta.questionDurationMs || 20000) / 1000;

    const timer = setInterval(() => {
      const elapsed = (Date.now() - meta.questionStartedAt) / 1000;
      const left = Math.max(0, durationSec - elapsed);
      setRemainingTime(left);
      if (left <= 0) {
        clearInterval(timer);
        handleReveal();
      }
    }, 100);

    return () => clearInterval(timer);
  }, [meta?.status, meta?.questionStartedAt, meta?.questionDurationMs, handleReveal]);

  if (!isFirebaseConfigured) {
    return (
      <div className="anim-pop" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Back to Dashboard
          </button>
        </div>
        <FirebaseSetupNotice />
      </div>
    );
  }

  const handleHostLogin = async (e) => {
    e.preventDefault();
    setAuthLoading(true);
    setAuthError('');
    try {
      const user = await hostSignInWithEmail(email, password);
      setHostUser(user);
    } catch (err) {
      setAuthError(err.message || 'Failed to sign in with Firebase Admin account.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateSession = async () => {
    setBusy(true);
    setHostError('');
    revealTriggeredRef.current = -1;
    try {
      const newPin = await createLiveSession();
      setPin(newPin);
    } catch (err) {
      setHostError(err.message || 'Could not create live session.');
    } finally {
      setBusy(false);
    }
  };

  const handleStartQuestion = async (index) => {
    setBusy(true);
    setHostError('');
    setAnsweredCount(0);
    setRemainingTime(QUIZ_META.timePerQuestion);
    revealTriggeredRef.current = -1;
    try {
      await startLiveQuestion(pin, index);
    } catch (err) {
      setHostError(err.message || 'Could not start question.');
    } finally {
      setBusy(false);
    }
  };

  const handleShowLeaderboard = async () => {
    setBusy(true);
    try {
      await showLiveLeaderboard(pin);
    } catch (err) {
      setHostError(err.message || 'Failed to show leaderboard.');
    } finally {
      setBusy(false);
    }
  };

  const handleFinish = async () => {
    setBusy(true);
    try {
      await finishLiveSession(pin);
    } catch (err) {
      setHostError(err.message || 'Failed to finish session.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(joinUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const playerList = Object.values(players);
  const leaderboardEntries = formatLiveScoresAsEntries(scores);
  const qIndex = meta?.currentQuestionIndex ?? -1;
  const currentQ = qIndex >= 0 ? QUESTIONS[qIndex] : null;

  // Firebase Host Auth Screen
  if (!hostUser) {
    return (
      <div className="form-card glass-card anim-pop">
        <button type="button" className="btn btn-secondary btn-sm" onClick={onBack} style={{ marginBottom: 16 }}>
          <ArrowLeft size={16} /> Back
        </button>
        <div className="section-header">
          <div className="info-pill-icon" style={{ background: 'rgba(56,189,248,0.2)', color: '#38bdf8', width: 56, height: 56, margin: '0 auto 12px' }}>
            <Lock size={26} />
          </div>
          <h2>Faculty Host Sign-In</h2>
          <p>Sign in with your Firebase Admin email &amp; password to launch a live classroom session.</p>
        </div>
        {authError && (
          <div className="alert alert-error">
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
            <div>{authError}</div>
          </div>
        )}
        <form onSubmit={handleHostLogin} className="form-grid">
          <div className="field">
            <label htmlFor="host-email">Faculty Admin Email</label>
            <input id="host-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="host-pass">Password</label>
            <input id="host-pass" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          <button type="submit" className="btn btn-blue btn-lg" disabled={authLoading}>
            <Radio size={18} />
            {authLoading ? 'Signing In...' : 'Authenticate Host'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }} className="anim-pop">
      <Confetti active={meta?.status === 'finished'} duration={4500} />

      <div className="glass-card" style={{ padding: '18px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={onBack}>
            <ArrowLeft size={16} /> Back
          </button>
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.1rem' }}>
            Live Classroom Host Console
          </span>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
          {pin && (
            <span className="player-chip" style={{ background: 'rgba(250,204,21,0.18)', borderColor: 'rgba(250,204,21,0.5)', color: '#fde047' }}>
              PIN: {pin}
            </span>
          )}
          <span className="player-chip">
            <Users size={14} /> {playerList.length} Students
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => hostSignOut().then(() => setHostUser(null))}>
            <LogOut size={14} /> Sign Out Host
          </button>
        </div>
      </div>

      {hostError && (
        <div className="alert alert-error">
          <AlertCircle size={18} />
          <div>{hostError}</div>
        </div>
      )}

      {/* No session yet */}
      {!pin && (
        <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <Radio size={48} color="#38bdf8" style={{ marginBottom: 14 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.9rem', marginBottom: 8 }}>
            Ready to Launch Live Classroom Quiz?
          </h2>
          <p style={{ color: 'var(--text-muted)', maxWidth: 560, margin: '0 auto 24px' }}>
            Generate a unique 6-digit Game PIN and scannable QR code. Students join from their
            smartphones and answer all 10 questions together in real time.
          </p>
          <button type="button" className="btn btn-primary btn-lg" disabled={busy} onClick={handleCreateSession}>
            <Play size={20} fill="currentColor" />
            {busy ? 'Creating Session...' : 'Generate Game PIN & Open Lobby'}
          </button>
        </div>
      )}

      {/* Lobby View */}
      {pin && meta?.status === 'lobby' && (
        <div className="glass-card" style={{ padding: '36px 26px', textAlign: 'center' }}>
          <span style={{ fontSize: '0.88rem', fontWeight: 800, letterSpacing: '0.12em', color: '#c4b5fd', textTransform: 'uppercase' }}>
            Join at {window.location.host} with Game PIN:
          </span>
          <div className="pin-display">{pin}</div>

          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 24, margin: '18px 0 26px' }}>
            {qrDataUrl && (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                <div style={{ padding: 10, background: '#fff', borderRadius: 16 }}>
                  <img src={qrDataUrl} alt={`QR code to join PIN ${pin}`} width={160} height={160} style={{ display: 'block' }} />
                </div>
                {(window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') && (
                  <span style={{ fontSize: '0.74rem', color: '#fde68a', maxWidth: 220 }}>
                    Tip: open using your Network IP URL (or deployed URL) so student phones can reach it.
                  </span>
                )}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
              <button type="button" className="btn btn-secondary" onClick={handleCopyLink}>
                {copied ? <Check size={16} color="#4ade80" /> : <Copy size={16} />}
                {copied ? 'Join Link Copied!' : 'Copy Student Join Link'}
              </button>
              <button
                type="button"
                className="btn btn-green btn-lg"
                disabled={busy || playerList.length === 0}
                onClick={() => handleStartQuestion(0)}
              >
                <Play size={20} fill="currentColor" />
                Start Question 1 ({playerList.length} Ready)
              </button>
            </div>
          </div>

          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.15rem', marginBottom: 14, color: '#cbd5e1' }}>
            Joined Students ({playerList.length})
          </h3>
          {playerList.length === 0 ? (
            <p style={{ color: 'var(--text-muted)' }}>Waiting for students to scan the QR code or enter the PIN...</p>
          ) : (
            <div className="player-chip-grid">
              {playerList.map((p, i) => (
                <span key={`${p.enrollmentNo}-${i}`} className="player-chip">
                  {p.name} <span style={{ color: '#c4b5fd', fontSize: '0.76rem' }}>({p.branch.split(' ')[0]})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Active Question View (Projector) */}
      {pin && meta?.status === 'question' && currentQ && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="glass-subcard quiz-topbar">
            <div>
              <div className="quiz-q-count">
                Question {qIndex + 1} <span>of {QUESTIONS.length}</span>
              </div>
              <div style={{ fontSize: '0.84rem', color: '#38bdf8', fontWeight: 700, marginTop: 4 }}>
                {answeredCount} / {playerList.length} answers received
              </div>
            </div>
            <CountdownTimer remainingTime={remainingTime} totalTime={QUIZ_META.timePerQuestion} />
            <div style={{ justifySelf: 'end' }}>
              <button type="button" className="btn btn-gold btn-sm" disabled={busy} onClick={handleReveal}>
                <Eye size={15} /> Reveal Answer Now
              </button>
            </div>
          </div>

          <div className="glass-card question-card">
            <div className="question-category-pill">{currentQ.category}</div>
            <h2 className="question-text">{currentQ.question}</h2>
          </div>

          <div className="options-grid">
            {currentQ.options.map((opt, idx) => (
              <div key={idx} className={`option-card opt-${idx}`} style={{ cursor: 'default' }}>
                <span className="option-shape">{OPTION_LETTERS[idx]}</span>
                <span className="option-text">{opt}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revealed Answer + Distribution */}
      {pin && meta?.status === 'revealed' && currentQ && (
        <div className="glass-card" style={{ padding: '28px 26px', display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
            <div>
              <span className="question-category-pill" style={{ marginBottom: 8 }}>
                Q{qIndex + 1} Result • {currentQ.category}
              </span>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem' }}>
                Correct Answer: <span style={{ color: '#4ade80' }}>{currentQ.correctAnswer}. {currentQ.options[currentQ.correctIndex]}</span>
              </h2>
            </div>

            <button type="button" className="btn btn-primary" disabled={busy} onClick={handleShowLeaderboard}>
              <Trophy size={18} /> Show Leaderboard
            </button>
          </div>

          <p style={{ color: 'var(--text-secondary)', lineHeight: 1.5 }}>{currentQ.explanation}</p>

          {/* Answer Distribution Bar Chart */}
          <div className="dist-grid">
            {(revealedAnswer?.distribution || [0, 0, 0, 0]).map((count, idx) => {
              const max = Math.max(1, ...(revealedAnswer?.distribution || [1]));
              const pctHeight = Math.round((count / max) * 115);
              const colors = ['#e21b3c', '#1368ce', '#d89e00', '#26890c'];
              const isRight = idx === currentQ.correctIndex;
              return (
                <div key={idx} className="dist-col">
                  <strong style={{ fontSize: '1.1rem', color: isRight ? '#4ade80' : '#fff' }}>
                    {count} {isRight ? '✓' : ''}
                  </strong>
                  <div
                    className="dist-bar"
                    style={{
                      height: `${Math.max(10, pctHeight)}px`,
                      background: isRight ? '#22c55e' : colors[idx],
                      boxShadow: isRight ? '0 0 18px rgba(34,197,94,0.6)' : 'none',
                    }}
                  />
                  <span style={{ fontWeight: 800 }}>{OPTION_LETTERS[idx]}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Between-question Leaderboard */}
      {pin && meta?.status === 'leaderboard' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Leaderboard
            entries={leaderboardEntries}
            title={`Leaderboard after Question ${qIndex + 1}`}
            compact
          />
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            {qIndex + 1 < QUESTIONS.length ? (
              <button
                type="button"
                className="btn btn-primary btn-lg"
                disabled={busy}
                onClick={() => handleStartQuestion(qIndex + 1)}
              >
                Next Question ({qIndex + 2} / {QUESTIONS.length})
                <ArrowRight size={20} />
              </button>
            ) : (
              <button type="button" className="btn btn-gold btn-lg" disabled={busy} onClick={handleFinish}>
                <Trophy size={20} /> Show Final Podium
              </button>
            )}
          </div>
        </div>
      )}

      {/* Final Results & Exports */}
      {pin && meta?.status === 'finished' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Leaderboard
            entries={leaderboardEntries}
            title="Final Live Classroom Winners"
            compact
          />
          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-green"
              disabled={!leaderboardEntries.length}
              onClick={() => downloadExcel(leaderboardEntries, `ESC2026_Live_${pin}.xlsx`)}
            >
              <FileSpreadsheet size={18} /> Export Live Excel
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!leaderboardEntries.length}
              onClick={() => downloadCSV(leaderboardEntries, `ESC2026_Live_${pin}.csv`)}
            >
              <Download size={18} /> Export Live CSV
            </button>
            <button type="button" className="btn btn-primary" onClick={handleCreateSession}>
              <Radio size={18} /> Start New Session
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
