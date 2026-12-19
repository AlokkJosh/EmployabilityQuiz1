import React from 'react';
import {
  Play,
  HelpCircle,
  Gauge,
  Timer,
  Trophy,
  Radio,
  Sparkles,
  UserCheck,
  ShieldCheck,
} from 'lucide-react';
import { QUIZ_META } from '../data/questions.js';

export default function WelcomeScreen({
  onStartPractice,
  onJoinLive,
  onViewLeaderboard,
  onOpenAdmin,
  firebaseReady,
  totalAttempts,
}) {
  return (
    <div className="welcome-wrap anim-pop">
      <section className="glass-card welcome-hero">
        <div className="hero-eyebrow">
          <Sparkles size={15} />
          Final-Year Engineering Placement Arena
        </div>

        <h1 className="hero-title">{QUIZ_META.title}</h1>
        <p className="hero-tagline">"{QUIZ_META.tagline}"</p>

        <div className="info-pills">
          <div className="info-pill">
            <div className="info-pill-icon" style={{ background: 'rgba(168, 85, 247, 0.22)', color: '#c4b5fd' }}>
              <HelpCircle size={22} />
            </div>
            <div className="info-pill-value">{QUIZ_META.totalQuestions}</div>
            <div className="info-pill-label">Questions</div>
          </div>

          <div className="info-pill">
            <div className="info-pill-icon" style={{ background: 'rgba(56, 189, 248, 0.22)', color: '#7dd3fc' }}>
              <Gauge size={22} />
            </div>
            <div className="info-pill-value">{QUIZ_META.difficulty}</div>
            <div className="info-pill-label">Level</div>
          </div>

          <div className="info-pill">
            <div className="info-pill-icon" style={{ background: 'rgba(244, 63, 94, 0.22)', color: '#fda4af' }}>
              <Timer size={22} />
            </div>
            <div className="info-pill-value">{QUIZ_META.timePerQuestion}s</div>
            <div className="info-pill-label">Per Question</div>
          </div>

          <div className="info-pill">
            <div className="info-pill-icon" style={{ background: 'rgba(250, 204, 21, 0.2)', color: '#fde047' }}>
              <Trophy size={22} />
            </div>
            <div className="info-pill-value">{QUIZ_META.maxTotalScore.toLocaleString()}</div>
            <div className="info-pill-label">Maximum Score</div>
          </div>
        </div>

        <div className="hero-cta-group">
          <button
            type="button"
            className="btn btn-primary btn-lg anim-bounce"
            onClick={onStartPractice}
          >
            <Play size={22} fill="currentColor" />
            START CHALLENGE
          </button>

          <button
            type="button"
            className="btn btn-secondary btn-lg"
            onClick={onViewLeaderboard}
          >
            <Trophy size={20} color="#facc15" />
            LEADERBOARD {totalAttempts > 0 ? `(${totalAttempts})` : ''}
          </button>
        </div>

        <div className="mode-strip">
          <button type="button" className="mode-card" onClick={onStartPractice}>
            <div
              className="info-pill-icon"
              style={{ background: 'rgba(34, 197, 94, 0.2)', color: '#4ade80', flexShrink: 0 }}
            >
              <UserCheck size={22} />
            </div>
            <div>
              <span
                className="mode-card-badge"
                style={{ background: 'rgba(34, 197, 94, 0.2)', color: '#86efac' }}
              >
                Mode 1 • Available Now
              </span>
              <h3>Practice Mode (Solo)</h3>
              <p>Attempt independently with instant scoring, explanations, and local leaderboard tracking.</p>
            </div>
          </button>

          <button type="button" className="mode-card" onClick={onJoinLive}>
            <div
              className="info-pill-icon"
              style={{
                background: firebaseReady ? 'rgba(56, 189, 248, 0.22)' : 'rgba(245, 158, 11, 0.2)',
                color: firebaseReady ? '#38bdf8' : '#fbbf24',
                flexShrink: 0,
              }}
            >
              <Radio size={22} />
            </div>
            <div>
              <span
                className="mode-card-badge"
                style={{
                  background: firebaseReady ? 'rgba(56, 189, 248, 0.22)' : 'rgba(245, 158, 11, 0.2)',
                  color: firebaseReady ? '#7dd3fc' : '#fde68a',
                }}
              >
                Mode 2 • {firebaseReady ? 'Firebase Connected' : 'Setup Guide Ready'}
              </span>
              <h3>Live Classroom Mode</h3>
              <p>Join your faculty's live session with a 6-digit Game PIN and compete simultaneously.</p>
            </div>
          </button>
        </div>

        <div style={{ marginTop: 22, position: 'relative' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={onOpenAdmin}
          >
            <ShieldCheck size={16} color="#c4b5fd" />
            Faculty / Admin Dashboard
          </button>
        </div>
      </section>
    </div>
  );
}
