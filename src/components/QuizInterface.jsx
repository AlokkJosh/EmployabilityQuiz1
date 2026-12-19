import React, { useEffect, useRef, useState, useCallback } from 'react';
import { CheckCircle2, XCircle, Clock, ArrowRight, Sparkles, User } from 'lucide-react';
import { QUESTIONS, QUIZ_META, OPTION_LETTERS } from '../data/questions.js';
import { calculateQuestionScore, summarizeAttempt } from '../utils/scoring.js';
import {
  playClickSound,
  playCorrectSound,
  playWrongSound,
  playTimeUpSound,
  playTickSound,
} from '../utils/sound.js';
import CountdownTimer from './CountdownTimer.jsx';
import QuestionDisplay from './QuestionDisplay.jsx';
import AnswerOptions from './AnswerOptions.jsx';

export default function QuizInterface({ student, soundMuted, onComplete }) {
  const [qIndex, setQIndex] = useState(0);
  const [remainingTime, setRemainingTime] = useState(QUIZ_META.timePerQuestion);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [lastPoints, setLastPoints] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [advanceCountdown, setAdvanceCountdown] = useState(QUIZ_META.autoAdvanceSeconds);

  const answersRef = useRef([]);
  const questionStartRef = useRef(Date.now());
  const lockedRef = useRef(false);
  const lastTickSecRef = useRef(QUIZ_META.timePerQuestion);

  const currentQuestion = QUESTIONS[qIndex];
  const totalQuestions = QUESTIONS.length;

  const advanceToNext = useCallback(() => {
    if (qIndex + 1 < totalQuestions) {
      setQIndex((prev) => prev + 1);
      setRemainingTime(QUIZ_META.timePerQuestion);
      setSelectedIndex(null);
      setRevealed(false);
      setLastPoints(0);
      setTimedOut(false);
      setAdvanceCountdown(QUIZ_META.autoAdvanceSeconds);
      questionStartRef.current = Date.now();
      lockedRef.current = false;
      lastTickSecRef.current = QUIZ_META.timePerQuestion;
    } else {
      const summary = summarizeAttempt(student, answersRef.current);
      onComplete(summary);
    }
  }, [qIndex, totalQuestions, student, onComplete]);

  const lockQuestion = useCallback(
    (choiceIdx, isTimeout = false) => {
      if (lockedRef.current) return;
      lockedRef.current = true;

      const elapsed = Math.min(
        QUIZ_META.timePerQuestion,
        Math.max(0, (Date.now() - questionStartRef.current) / 1000)
      );
      const remaining = isTimeout ? 0 : Math.max(0, QUIZ_META.timePerQuestion - elapsed);
      const isCorrect = !isTimeout && choiceIdx === currentQuestion.correctIndex;
      const points = isCorrect
        ? calculateQuestionScore(true, remaining, QUIZ_META.timePerQuestion)
        : 0;

      setRemainingTime(remaining);
      setSelectedIndex(isTimeout ? null : choiceIdx);
      setTimedOut(isTimeout);
      setLastPoints(points);
      setRevealed(true);
      setTotalScore((prev) => prev + points);
      setAdvanceCountdown(QUIZ_META.autoAdvanceSeconds);

      if (isTimeout) {
        playTimeUpSound(soundMuted);
      } else if (isCorrect) {
        playCorrectSound(soundMuted);
      } else {
        playWrongSound(soundMuted);
      }

      answersRef.current = [
        ...answersRef.current,
        {
          questionId: currentQuestion.id,
          selectedIndex: isTimeout ? null : choiceIdx,
          isCorrect,
          isUnanswered: isTimeout,
          responseTime: isTimeout ? QUIZ_META.timePerQuestion : elapsed,
          remainingTime: remaining,
          points,
        },
      ];
    },
    [currentQuestion, soundMuted]
  );

  // Accurate wall-clock countdown timer (prevents setInterval drift)
  useEffect(() => {
    if (revealed) return undefined;
    questionStartRef.current = Date.now();
    lastTickSecRef.current = QUIZ_META.timePerQuestion;

    const timer = setInterval(() => {
      if (lockedRef.current) return;
      const elapsed = (Date.now() - questionStartRef.current) / 1000;
      const left = Math.max(0, QUIZ_META.timePerQuestion - elapsed);
      setRemainingTime(left);

      const ceilSec = Math.ceil(left);
      if (ceilSec <= 5 && ceilSec >= 1 && ceilSec < lastTickSecRef.current) {
        lastTickSecRef.current = ceilSec;
        playTickSoundIfNeeded(ceilSec, soundMuted);
      }

      if (left <= 0) {
        clearInterval(timer);
        lockQuestion(null, true);
      }
    }, 80);

    return () => clearInterval(timer);
  }, [qIndex, revealed, lockQuestion, soundMuted]);

  // 4-second auto-advance after answer reveal or timeout
  useEffect(() => {
    if (!revealed) return undefined;
    const revealStart = Date.now();
    const durationMs = QUIZ_META.autoAdvanceSeconds * 1000;

    const interval = setInterval(() => {
      const leftMs = Math.max(0, durationMs - (Date.now() - revealStart));
      setAdvanceCountdown(Math.ceil(leftMs / 1000));
      if (leftMs <= 0) {
        clearInterval(interval);
        advanceToNext();
      }
    }, 100);

    return () => clearInterval(interval);
  }, [revealed, advanceToNext]);

  const handleSelectOption = (idx) => {
    if (lockedRef.current || revealed) return;
    playClickSound(soundMuted);
    lockQuestion(idx, false);
  };

  const progressPct = ((qIndex + (revealed ? 1 : 0)) / totalQuestions) * 100;
  const timerPct = (remainingTime / QUIZ_META.timePerQuestion) * 100;
  const timerBarColor =
    timerPct <= 25 ? '#ef4444' : timerPct <= 50 ? '#facc15' : '#22c55e';
  const isCorrect = revealed && !timedOut && selectedIndex === currentQuestion.correctIndex;

  return (
    <div className="quiz-wrap">
      {/* Top Status Bar */}
      <div className="glass-subcard quiz-topbar">
        <div className="quiz-progress-meta">
          <div className="quiz-q-count">
            Question {qIndex + 1} <span>of {totalQuestions}</span>
          </div>
          <div className="progress-track" aria-label="Quiz progress">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div style={{ fontSize: '0.78rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5 }}>
            <User size={13} /> {student.name}
            {student.isUnrankedReplay && (
              <span
                style={{
                  marginLeft: 4,
                  padding: '1px 7px',
                  borderRadius: 999,
                  background: 'rgba(250,204,21,0.16)',
                  color: '#fde047',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                }}
              >
                Unranked Replay
              </span>
            )}
          </div>
        </div>

        <CountdownTimer
          remainingTime={remainingTime}
          totalTime={QUIZ_META.timePerQuestion}
          stopped={revealed}
        />

        <div className="quiz-score-box">
          <span className="quiz-score-label">Total Score</span>
          <span className="quiz-score-value">{totalScore.toLocaleString()}</span>
          <span style={{ fontSize: '0.74rem', color: '#94a3b8' }}>
            {revealed ? `+${lastPoints} pts this Q` : 'Up to 1,000 pts'}
          </span>
        </div>
      </div>

      {/* Smooth linear timer bar */}
      <div className="timer-bar-track">
        <div
          className="timer-bar-fill"
          style={{ width: `${timerPct}%`, backgroundColor: timerBarColor }}
        />
      </div>

      {/* Question Card */}
      <QuestionDisplay
        key={currentQuestion.id}
        question={currentQuestion}
        questionNumber={qIndex + 1}
        totalQuestions={totalQuestions}
      />

      {/* Answer Options */}
      <AnswerOptions
        options={currentQuestion.options}
        selectedIndex={selectedIndex}
        correctIndex={currentQuestion.correctIndex}
        revealed={revealed}
        locked={revealed}
        onSelect={handleSelectOption}
      />

      {/* Immediate Feedback Banner */}
      {revealed && (
        <div
          className={`feedback-banner ${
            timedOut ? 'timeout' : isCorrect ? 'correct' : 'wrong'
          }`}
          role="status"
        >
          <div className="feedback-header">
            <div className="feedback-title">
              {timedOut ? (
                <>
                  <Clock size={24} color="#fbbf24" />
                  <span>Time&apos;s Up! Zero points recorded.</span>
                </>
              ) : isCorrect ? (
                <>
                  <CheckCircle2 size={24} color="#4ade80" />
                  <span>Awesome! Correct Answer!</span>
                </>
              ) : (
                <>
                  <XCircle size={24} color="#fb7185" />
                  <span>Not quite! Answer Locked.</span>
                </>
              )}
            </div>
            <div className="feedback-points">
              {isCorrect ? `+${lastPoints} pts` : '0 pts'}
            </div>
          </div>

          <div style={{ fontSize: '0.94rem', fontWeight: 700, color: '#bbf7d0' }}>
            <Sparkles size={15} style={{ verticalAlign: '-2px', marginRight: 6 }} />
            Correct Answer: {currentQuestion.correctAnswer}.{' '}
            {currentQuestion.options[currentQuestion.correctIndex]}
          </div>

          <p className="feedback-explanation">{currentQuestion.explanation}</p>

          <div className="auto-advance-bar">
            <span>
              {qIndex + 1 < totalQuestions
                ? `Moving to Question ${qIndex + 2} in ${advanceCountdown}s...`
                : `Calculating final results in ${advanceCountdown}s...`}
            </span>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={advanceToNext}
            >
              {qIndex + 1 < totalQuestions ? 'Next Question' : 'View Results'}
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// Helper so tick sound stays crisp on urgent seconds
function playTickSoundIfNeeded(sec, muted) {
  playTickSound(muted, sec <= 3);
}
