import React, { useEffect, useState, useRef } from 'react';
import { CheckCircle2, XCircle, Clock, Loader2, Trophy, Radio } from 'lucide-react';
import { QUESTIONS, QUIZ_META } from '../data/questions.js';
import {
  formatLiveScoresAsEntries,
  subscribeSessionPath,
  submitLiveAnswer,
} from '../utils/liveService.js';
import { playCorrectSound, playWrongSound, playFanfareSound } from '../utils/sound.js';
import CountdownTimer from './CountdownTimer.jsx';
import QuestionDisplay from './QuestionDisplay.jsx';
import AnswerOptions from './AnswerOptions.jsx';
import Leaderboard from './Leaderboard.jsx';
import Confetti from './Confetti.jsx';

export default function LiveStudentQuiz({ session, soundMuted, onLeave }) {
  const { pin, uid, player } = session;
  const [meta, setMeta] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [revealedAnswer, setRevealedAnswer] = useState(null);
  const [scores, setScores] = useState({});
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [submittedForQ, setSubmittedForQ] = useState(-1);
  const [remainingTime, setRemainingTime] = useState(QUIZ_META.timePerQuestion);
  const [error, setError] = useState('');

  const lastPlayedRevealRef = useRef(-1);

  useEffect(() => {
    const unsubs = [
      subscribeSessionPath(pin, 'meta', (val) => setMeta(val)),
      subscribeSessionPath(pin, 'currentQuestion', (val) => setCurrentQuestion(val)),
      subscribeSessionPath(pin, 'scores', (val) => setScores(val || {})),
    ];
    return () => unsubs.forEach((u) => u());
  }, [pin]);

  // Only subscribe to revealedAnswer when status allows reading it (enforced by Firebase Rules)
  useEffect(() => {
    if (!meta || !['revealed', 'leaderboard', 'finished'].includes(meta.status)) {
      setRevealedAnswer(null);
      return undefined;
    }
    return subscribeSessionPath(pin, 'revealedAnswer', (val) => setRevealedAnswer(val));
  }, [pin, meta?.status]);

  // Reset local selection when a new question opens
  useEffect(() => {
    if (meta?.status === 'question' && submittedForQ !== meta.currentQuestionIndex) {
      setSelectedIndex(null);
      setError('');
    }
  }, [meta?.status, meta?.currentQuestionIndex, submittedForQ]);

  // Synchronized countdown timer
  useEffect(() => {
    if (!meta || meta.status !== 'question' || !meta.questionStartedAt) return undefined;
    const durationSec = (meta.questionDurationMs || 20000) / 1000;
    const timer = setInterval(() => {
      const elapsed = (Date.now() - meta.questionStartedAt) / 1000;
      setRemainingTime(Math.max(0, durationSec - elapsed));
    }, 100);
    return () => clearInterval(timer);
  }, [meta?.status, meta?.questionStartedAt, meta?.questionDurationMs]);

  const myScore = scores?.[uid];
  const entries = formatLiveScoresAsEntries(scores);
  const qIndex = meta?.currentQuestionIndex ?? -1;

  // Sound feedback on reveal / finish
  useEffect(() => {
    if (meta?.status === 'revealed' && myScore && lastPlayedRevealRef.current !== qIndex) {
      lastPlayedRevealRef.current = qIndex;
      if (myScore.lastCorrect) playCorrectSound(soundMuted);
      else playWrongSound(soundMuted);
    } else if (meta?.status === 'finished') {
      playFanfareSound(soundMuted);
    }
  }, [meta?.status, qIndex, myScore, soundMuted]);

  const handleSelect = async (idx) => {
    if (!meta || meta.status !== 'question' || submittedForQ === qIndex) return;
    setSelectedIndex(idx);
    setSubmittedForQ(qIndex);
    setError('');
    const responseTime = Math.min(
      QUIZ_META.timePerQuestion,
      Math.max(0, (Date.now() - (meta.questionStartedAt || Date.now())) / 1000)
    );
    try {
      await submitLiveAnswer(pin, qIndex, idx, responseTime);
    } catch (err) {
      setError(err.message || 'Failed to submit answer.');
    }
  };

  if (!meta) {
    return (
      <div className="glass-card" style={{ padding: 48, textAlign: 'center' }}>
        <Loader2 size={36} className="anim-spin" color="#a855f7" style={{ marginBottom: 12 }} />
        <p>Connecting to live session {pin}...</p>
      </div>
    );
  }

  return (
    <div className="quiz-wrap anim-pop">
      <Confetti active={meta.status === 'finished'} duration={4000} />

      {/* Lobby */}
      {meta.status === 'lobby' && (
        <div className="glass-card" style={{ padding: '48px 24px', textAlign: 'center' }}>
          <Radio size={46} color="#4ade80" style={{ marginBottom: 12 }} />
          <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '2rem', marginBottom: 8 }}>
            You&apos;re In, {player.name}!
          </h2>
          <p style={{ color: 'var(--text-secondary)', marginBottom: 18 }}>
            See your name on the classroom screen? Waiting for your faculty to launch Question 1.
          </p>
          <span className="player-chip" style={{ background: 'rgba(250,204,21,0.2)', borderColor: 'rgba(250,204,21,0.5)', color: '#fde047' }}>
            Game PIN: {pin} • {player.enrollmentNo}
          </span>
        </div>
      )}

      {/* Active Question */}
      {meta.status === 'question' && currentQuestion && (
        <>
          <div className="glass-subcard quiz-topbar">
            <div>
              <div className="quiz-q-count">
                Question {qIndex + 1} <span>of {QUESTIONS.length}</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: '#94a3b8' }}>PIN: {pin}</div>
            </div>
            <CountdownTimer remainingTime={remainingTime} totalTime={QUIZ_META.timePerQuestion} stopped={submittedForQ === qIndex} />
            <div className="quiz-score-box">
              <span className="quiz-score-label">Your Score</span>
              <span className="quiz-score-value">{(myScore?.totalScore || 0).toLocaleString()}</span>
            </div>
          </div>

          <QuestionDisplay
            question={currentQuestion}
            questionNumber={qIndex + 1}
            totalQuestions={QUESTIONS.length}
          />

          <AnswerOptions
            options={currentQuestion.options}
            selectedIndex={selectedIndex}
            locked={submittedForQ === qIndex}
            onSelect={handleSelect}
          />

          {error && <div className="alert alert-error">{error}</div>}

          {submittedForQ === qIndex && (
            <div className="alert alert-info" style={{ justifyContent: 'center' }}>
              <Loader2 size={18} className="anim-spin" />
              <strong>Answer locked! Waiting for timer to end so everyone reveals together...</strong>
            </div>
          )}
        </>
      )}

      {/* Revealed Answer */}
      {meta.status === 'revealed' && currentQuestion && revealedAnswer && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <AnswerOptions
            options={currentQuestion.options}
            selectedIndex={selectedIndex}
            correctIndex={revealedAnswer.correctIndex}
            revealed
            locked
          />
          <div
            className={`feedback-banner ${
              myScore?.lastUnanswered ? 'timeout' : myScore?.lastCorrect ? 'correct' : 'wrong'
            }`}
          >
            <div className="feedback-header">
              <div className="feedback-title">
                {myScore?.lastUnanswered ? (
                  <><Clock size={22} color="#fbbf24" /> Time&apos;s Up!</>
                ) : myScore?.lastCorrect ? (
                  <><CheckCircle2 size={22} color="#4ade80" /> Correct!</>
                ) : (
                  <><XCircle size={22} color="#fb7185" /> Incorrect</>
                )}
              </div>
              <div className="feedback-points">+{myScore?.lastPoints || 0} pts</div>
            </div>
            <p className="feedback-explanation">
              <strong>Correct Answer: {revealedAnswer.correctAnswer}.</strong>{' '}
              {revealedAnswer.explanation}
            </p>
          </div>
        </div>
      )}

      {/* Live Leaderboard */}
      {(meta.status === 'leaderboard' || meta.status === 'finished') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Leaderboard
            entries={entries}
            title={meta.status === 'finished' ? 'Final Classroom Results' : `Live Rankings (After Q${qIndex + 1})`}
            highlightEnrollment={player.enrollmentNo}
            compact
          />
          {meta.status === 'finished' && (
            <div style={{ textAlign: 'center' }}>
              <button type="button" className="btn btn-primary btn-lg" onClick={onLeave}>
                <Trophy size={19} /> Back to Home
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
