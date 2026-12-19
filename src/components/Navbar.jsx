import React from 'react';
import { Home, Trophy, ShieldCheck, Radio, Volume2, VolumeX, Zap } from 'lucide-react';

export default function Navbar({ view, onNavigate, soundMuted, onToggleSound, firebaseReady }) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="nav-brand"
          onClick={() => onNavigate('welcome')}
          aria-label="Go to Home"
        >
          <div className="nav-logo">
            <Zap size={22} color="#fff" strokeWidth={2.6} />
          </div>
          <div className="nav-brand-text">
            <span className="nav-brand-title">ESC 2026</span>
            <span className="nav-brand-sub">Employability Skills Challenge</span>
          </div>
        </button>

        <nav className="nav-actions" aria-label="Main navigation">
          <button
            type="button"
            className={`nav-btn ${view === 'welcome' ? 'active' : ''}`}
            onClick={() => onNavigate('welcome')}
          >
            <Home size={16} />
            <span className="hide-sm">Home</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'live-join' || view === 'live-quiz' ? 'active' : ''}`}
            onClick={() => onNavigate('live-join')}
          >
            <Radio size={16} color={firebaseReady ? '#4ade80' : '#fbbf24'} />
            <span className="hide-sm">Live Join</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'leaderboard' ? 'active' : ''}`}
            onClick={() => onNavigate('leaderboard')}
          >
            <Trophy size={16} />
            <span className="hide-sm">Leaderboard</span>
          </button>

          <button
            type="button"
            className={`nav-btn ${view === 'admin' || view === 'live-host' ? 'active' : ''}`}
            onClick={() => onNavigate('admin')}
          >
            <ShieldCheck size={16} />
            <span className="hide-sm">Admin</span>
          </button>

          <button
            type="button"
            className="nav-btn icon-only"
            onClick={onToggleSound}
            title={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
            aria-label={soundMuted ? 'Unmute sounds' : 'Mute sounds'}
          >
            {soundMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
        </nav>
      </div>
    </header>
  );
}
