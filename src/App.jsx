import React, { useState, useEffect, useCallback } from 'react';
import { isFirebaseConfigured } from './config/firebase.js';
import {
  getAttempts,
  getRegisteredStudents,
  getSoundMuted,
  registerStudent,
  resetCompetitionData,
  saveAttempt,
  setSoundMuted,
} from './utils/storage.js';
import Navbar from './components/Navbar.jsx';
import WelcomeScreen from './components/WelcomeScreen.jsx';
import StudentRegistration from './components/StudentRegistration.jsx';
import QuizInterface from './components/QuizInterface.jsx';
import ResultsScreen from './components/ResultsScreen.jsx';
import Leaderboard from './components/Leaderboard.jsx';
import AdminLogin from './components/AdminLogin.jsx';
import AdminDashboard from './components/AdminDashboard.jsx';
import LiveHostConsole from './components/LiveHostConsole.jsx';
import LiveJoinScreen from './components/LiveJoinScreen.jsx';
import LiveStudentQuiz from './components/LiveStudentQuiz.jsx';

export default function App() {
  const [view, setView] = useState(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('pin') ? 'live-join' : 'welcome';
  });

  const [attempts, setAttempts] = useState(() => getAttempts());
  const [registered, setRegistered] = useState(() => getRegisteredStudents());
  const [soundMuted, setSoundMutedState] = useState(() => getSoundMuted());

  const [activeStudent, setActiveStudent] = useState(null);
  const [latestResult, setLatestResult] = useState(null);
  const [saveStatus, setSaveStatus] = useState(null);
  const [liveSession, setLiveSession] = useState(null);

  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);

  const refreshLocalData = useCallback(() => {
    setAttempts(getAttempts());
    setRegistered(getRegisteredStudents());
  }, []);

  const checkAdminSession = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/session');
      if (!res.ok) return;
      const data = await res.json();
      setAdminAuthenticated(Boolean(data.authenticated));
      setAdminConfigured(data.configured !== false);
    } catch {
      // Offline/static fallback — keep login screen visible
      setAdminAuthenticated(false);
    }
  }, []);

  useEffect(() => {
    checkAdminSession();
  }, [checkAdminSession]);

  const handleToggleSound = () => {
    const next = !soundMuted;
    setSoundMutedState(next);
    setSoundMuted(next);
  };

  const handleNavigate = (target) => {
    if (target === 'leaderboard') refreshLocalData();
    if (target === 'admin') checkAdminSession();
    setView(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRegisterSubmit = (studentData) => {
    if (!studentData.isUnrankedReplay) {
      registerStudent(studentData);
      refreshLocalData();
    }
    setActiveStudent(studentData);
    setLatestResult(null);
    setSaveStatus(null);
    setView('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuizComplete = (summary) => {
    setLatestResult(summary);
    if (activeStudent?.isUnrankedReplay) {
      setSaveStatus({ type: 'unranked' });
    } else {
      const res = saveAttempt(summary);
      if (res.saved) {
        setAttempts(res.attempts);
        setSaveStatus({ type: 'saved' });
      } else {
        setSaveStatus({ type: res.reason });
      }
    }
    refreshLocalData();
    setView('results');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetLeaderboard = () => {
    resetCompetitionData();
    refreshLocalData();
  };

  const handleAdminLogout = async () => {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      // ignore network error
    }
    setAdminAuthenticated(false);
    setView('welcome');
  };

  const handlePlayAgain = () => {
    setActiveStudent(null);
    setView('register');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isWide = view === 'admin' || view === 'live-host';

  return (
    <div className="app-shell">
      {/* Decorative Kahoot-inspired geometric floating background */}
      <div className="bg-shapes" aria-hidden="true">
        <div className="bg-shape bg-shape-1" />
        <div className="bg-shape bg-shape-2" />
        <div className="bg-shape bg-shape-3" />
        <div className="bg-shape bg-shape-4" />
      </div>

      <Navbar
        view={view}
        onNavigate={handleNavigate}
        soundMuted={soundMuted}
        onToggleSound={handleToggleSound}
        firebaseReady={isFirebaseConfigured}
      />

      <main className={`main-container ${isWide ? 'wide' : ''}`}>
        {view === 'welcome' && (
          <WelcomeScreen
            onStartPractice={() => handleNavigate('register')}
            onJoinLive={() => handleNavigate('live-join')}
            onViewLeaderboard={() => handleNavigate('leaderboard')}
            onOpenAdmin={() => handleNavigate('admin')}
            firebaseReady={isFirebaseConfigured}
            totalAttempts={attempts.length}
          />
        )}

        {view === 'register' && (
          <StudentRegistration
            onBack={() => handleNavigate('welcome')}
            onSubmit={handleRegisterSubmit}
            onViewLeaderboard={() => handleNavigate('leaderboard')}
          />
        )}

        {view === 'quiz' && activeStudent && (
          <QuizInterface
            student={activeStudent}
            soundMuted={soundMuted}
            onComplete={handleQuizComplete}
          />
        )}

        {view === 'results' && latestResult && (
          <ResultsScreen
            result={latestResult}
            saveStatus={saveStatus}
            soundMuted={soundMuted}
            onPlayAgain={handlePlayAgain}
            onViewLeaderboard={() => handleNavigate('leaderboard')}
          />
        )}

        {view === 'leaderboard' && (
          <Leaderboard
            entries={attempts}
            highlightEnrollment={latestResult?.enrollmentNo || null}
            onBack={() => handleNavigate('welcome')}
            onStartQuiz={() => handleNavigate('register')}
          />
        )}

        {view === 'admin' &&
          (adminAuthenticated ? (
            <AdminDashboard
              attempts={attempts}
              registered={registered}
              onResetLeaderboard={handleResetLeaderboard}
              onOpenLiveHost={() => handleNavigate('live-host')}
              onLogout={handleAdminLogout}
              firebaseReady={isFirebaseConfigured}
            />
          ) : (
            <AdminLogin
              configured={adminConfigured}
              onBack={() => handleNavigate('welcome')}
              onAuthenticated={() => {
                setAdminAuthenticated(true);
                refreshLocalData();
              }}
            />
          ))}

        {view === 'live-host' &&
          (adminAuthenticated ? (
            <LiveHostConsole onBack={() => handleNavigate('admin')} />
          ) : (
            <AdminLogin
              configured={adminConfigured}
              onBack={() => handleNavigate('welcome')}
              onAuthenticated={() => {
                setAdminAuthenticated(true);
                setView('live-host');
              }}
            />
          ))}

        {view === 'live-join' && (
          <LiveJoinScreen
            onBack={() => handleNavigate('welcome')}
            onJoined={(sess) => {
              setLiveSession(sess);
              setView('live-quiz');
            }}
          />
        )}

        {view === 'live-quiz' && liveSession && (
          <LiveStudentQuiz
            session={liveSession}
            soundMuted={soundMuted}
            onLeave={() => {
              setLiveSession(null);
              handleNavigate('welcome');
            }}
          />
        )}
      </main>
    </div>
  );
}
