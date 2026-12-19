import {
  ref,
  set,
  get,
  update,
  onValue,
  off,
  remove,
} from 'firebase/database';
import {
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import { auth, db, isFirebaseConfigured } from '../config/firebase.js';
import { QUESTIONS, QUIZ_META, OPTION_LETTERS } from '../data/questions.js';
import {
  calculateQuestionScore,
  getPerformanceClassification,
  normalizeEnrollment,
  rankEntries,
} from './scoring.js';

function ensureReady() {
  if (!isFirebaseConfigured || !db || !auth) {
    throw new Error('Firebase Realtime Database is not configured yet.');
  }
}

export async function ensureStudentAuth() {
  ensureReady();
  if (auth.currentUser) return auth.currentUser;
  const cred = await signInAnonymously(auth);
  return cred.user;
}

export async function hostSignInWithEmail(email, password) {
  ensureReady();
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  // Verify user is listed in /admins/{uid}
  const adminSnap = await get(ref(db, `admins/${cred.user.uid}`));
  if (adminSnap.val() !== true) {
    await signOut(auth);
    throw new Error(
      `Signed in, but UID "${cred.user.uid}" is not granted admin access in /admins/${cred.user.uid} = true.`
    );
  }
  return cred.user;
}

export async function hostSignOut() {
  if (auth?.currentUser) {
    await signOut(auth);
  }
}

export function generateGamePin() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export async function createLiveSession() {
  ensureReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Host must sign in with Firebase Admin credentials first.');

  // Generate unique 6-digit PIN
  let pin = generateGamePin();
  for (let i = 0; i < 6; i += 1) {
    const existing = await get(ref(db, `sessions/${pin}/meta`));
    if (!existing.exists()) break;
    pin = generateGamePin();
  }

  const meta = {
    pin,
    hostUid: user.uid,
    title: QUIZ_META.title,
    status: 'lobby', // lobby | question | revealed | leaderboard | finished
    currentQuestionIndex: -1,
    questionStartedAt: null,
    questionDurationMs: QUIZ_META.timePerQuestion * 1000,
    totalQuestions: QUESTIONS.length,
    createdAt: Date.now(),
  };

  await set(ref(db, `sessions/${pin}`), {
    meta,
    answerCount: 0,
  });

  return pin;
}

export async function startLiveQuestion(pin, questionIndex) {
  ensureReady();
  const q = QUESTIONS[questionIndex];
  if (!q) return;

  // Publish question WITHOUT correctIndex / explanation so students cannot inspect the answer before reveal
  const publicQuestion = {
    id: q.id,
    index: questionIndex,
    category: q.category,
    question: q.question,
    options: q.options,
  };

  const startedAt = Date.now();
  await update(ref(db, `sessions/${pin}`), {
    'meta/status': 'question',
    'meta/currentQuestionIndex': questionIndex,
    'meta/questionStartedAt': startedAt,
    'meta/questionDurationMs': QUIZ_META.timePerQuestion * 1000,
    currentQuestion: publicQuestion,
    revealedAnswer: null,
    answerCount: 0,
  });
}

export async function revealLiveQuestion(pin, questionIndex) {
  ensureReady();
  const q = QUESTIONS[questionIndex];
  if (!q) return;

  // First flip status to revealed so host & players transition cleanly
  await update(ref(db, `sessions/${pin}/meta`), {
    status: 'revealed',
  });

  // Fetch players and answers for this question to compute authoritative scores on host
  const [playersSnap, answersSnap, scoresSnap] = await Promise.all([
    get(ref(db, `sessions/${pin}/players`)),
    get(ref(db, `sessions/${pin}/answers/${questionIndex}`)),
    get(ref(db, `sessions/${pin}/scores`)),
  ]);

  const players = playersSnap.val() || {};
  const qAnswers = answersSnap.val() || {};
  const currentScores = scoresSnap.val() || {};
  const distribution = [0, 0, 0, 0];
  let correctTotal = 0;

  const updatedScores = {};

  Object.entries(players).forEach(([uid, player]) => {
    const prev = currentScores[uid] || {
      uid,
      name: player.name,
      enrollmentNo: player.enrollmentNo,
      branch: player.branch,
      college: player.college,
      totalScore: 0,
      correctCount: 0,
      incorrectCount: 0,
      unansweredCount: 0,
      totalResponseTime: 0,
      answeredQuestions: 0,
      perQuestion: {},
    };

    const ans = qAnswers[uid];
    let points = 0;
    let isCorrect = false;
    let isUnanswered = false;
    let responseTime = QUIZ_META.timePerQuestion;
    let selectedIndex = null;

    if (!ans || typeof ans.selectedIndex !== 'number') {
      isUnanswered = true;
    } else {
      selectedIndex = ans.selectedIndex;
      if (selectedIndex >= 0 && selectedIndex <= 3) {
        distribution[selectedIndex] += 1;
      }
      responseTime = Math.max(0, Math.min(QUIZ_META.timePerQuestion, Number(ans.responseTime) || QUIZ_META.timePerQuestion));
      isCorrect = selectedIndex === q.correctIndex;
      if (isCorrect) {
        correctTotal += 1;
        const remaining = Math.max(0, QUIZ_META.timePerQuestion - responseTime);
        points = calculateQuestionScore(true, remaining, QUIZ_META.timePerQuestion);
      }
    }

    const perQuestion = { ...(prev.perQuestion || {}) };
    // Prevent double-scoring if reveal is triggered twice
    if (!perQuestion[q.id]) {
      perQuestion[q.id] = {
        questionId: q.id,
        category: q.category,
        selectedIndex,
        selectedLetter: selectedIndex !== null ? OPTION_LETTERS[selectedIndex] : null,
        correctIndex: q.correctIndex,
        correctLetter: q.correctAnswer,
        isCorrect,
        isUnanswered,
        responseTime: Number(responseTime.toFixed(2)),
        remainingTime: Number(Math.max(0, QUIZ_META.timePerQuestion - responseTime).toFixed(2)),
        points,
      };
    }

    const records = Object.values(perQuestion);
    const totalScore = records.reduce((s, r) => s + (r.points || 0), 0);
    const correctCount = records.filter((r) => r.isCorrect).length;
    const incorrectCount = records.filter((r) => !r.isCorrect && !r.isUnanswered).length;
    const unansweredCount = records.filter((r) => r.isUnanswered).length;
    const totalResponseTime = records.reduce((s, r) => s + (r.responseTime || QUIZ_META.timePerQuestion), 0);
    const qDone = records.length || 1;
    const accuracy = Number(((correctCount / qDone) * 100).toFixed(1));
    const avgResponseTime = Number((totalResponseTime / qDone).toFixed(2));

    updatedScores[uid] = {
      uid,
      name: player.name,
      enrollmentNo: player.enrollmentNo,
      branch: player.branch,
      college: player.college,
      totalScore,
      correctCount,
      incorrectCount,
      unansweredCount,
      totalQuestions: qDone,
      accuracy,
      avgResponseTime,
      classification: getPerformanceClassification(accuracy).label,
      perQuestion,
      lastPoints: perQuestion[q.id].points,
      lastCorrect: perQuestion[q.id].isCorrect,
      lastUnanswered: perQuestion[q.id].isUnanswered,
      lastSelectedIndex: perQuestion[q.id].selectedIndex,
    };
  });

  await update(ref(db, `sessions/${pin}`), {
    revealedAnswer: {
      questionId: q.id,
      questionIndex,
      correctIndex: q.correctIndex,
      correctAnswer: q.correctAnswer,
      explanation: q.explanation,
      distribution,
      correctTotal,
      totalPlayers: Object.keys(players).length,
    },
    scores: updatedScores,
    answerStats: {
      distribution,
      totalResponses: Object.keys(qAnswers).length,
    },
  });
}

export async function showLiveLeaderboard(pin) {
  ensureReady();
  await update(ref(db, `sessions/${pin}/meta`), {
    status: 'leaderboard',
  });
}

export async function finishLiveSession(pin) {
  ensureReady();
  await update(ref(db, `sessions/${pin}/meta`), {
    status: 'finished',
    finishedAt: Date.now(),
  });
}

export async function deleteLiveSession(pin) {
  ensureReady();
  await remove(ref(db, `sessions/${pin}`));
}

export async function updateAnswerCount(pin, count) {
  ensureReady();
  await set(ref(db, `sessions/${pin}/answerCount`), count);
}

// Student actions
export async function joinLiveSession(pin, student) {
  ensureReady();
  const user = await ensureStudentAuth();
  const cleanPin = String(pin || '').trim();
  if (!/^\d{6}$/.test(cleanPin)) {
    throw new Error('Please enter a valid 6-digit Game PIN.');
  }

  const metaSnap = await get(ref(db, `sessions/${cleanPin}/meta`));
  if (!metaSnap.exists()) {
    throw new Error('Game PIN not found. Please check the PIN on your faculty screen.');
  }
  const meta = metaSnap.val();
  if (meta.status !== 'lobby') {
    throw new Error('This live session has already started or ended. Ask your faculty for a new PIN.');
  }

  const enrollKey = normalizeEnrollment(student.enrollmentNo);
  const enrollRef = ref(db, `sessions/${cleanPin}/enrollmentMap/${enrollKey}`);
  const existingEnroll = await get(enrollRef);
  if (existingEnroll.exists() && existingEnroll.val() !== user.uid) {
    throw new Error('This Enrollment Number has already joined this live session.');
  }

  const playerRecord = {
    name: student.name.trim(),
    enrollmentNo: student.enrollmentNo.trim().toUpperCase(),
    branch: student.branch,
    college: student.college.trim(),
    joinedAt: Date.now(),
  };

  await set(enrollRef, user.uid);
  await set(ref(db, `sessions/${cleanPin}/players/${user.uid}`), playerRecord);

  return { pin: cleanPin, uid: user.uid, player: playerRecord };
}

export async function submitLiveAnswer(pin, questionIndex, selectedIndex, responseTime) {
  ensureReady();
  const user = auth.currentUser;
  if (!user) throw new Error('Student session expired. Please rejoin.');

  const clampedTime = Math.max(0, Math.min(QUIZ_META.timePerQuestion, Number(responseTime) || 0));
  const payload = {
    selectedIndex,
    responseTime: Number(clampedTime.toFixed(2)),
    submittedAt: Date.now(),
  };

  await set(ref(db, `sessions/${pin}/answers/${questionIndex}/${user.uid}`), payload);
  return payload;
}

// Subscriptions
export function subscribeSessionPath(pin, subPath, callback) {
  ensureReady();
  const pathRef = ref(db, `sessions/${pin}/${subPath}`);
  const handler = (snap) => callback(snap.val());
  onValue(pathRef, handler);
  return () => off(pathRef, 'value', handler);
}

export function subscribeHostAnswerCount(pin, questionIndex, callback) {
  ensureReady();
  const pathRef = ref(db, `sessions/${pin}/answers/${questionIndex}`);
  const handler = (snap) => {
    const val = snap.val() || {};
    callback(Object.keys(val).length, val);
  };
  onValue(pathRef, handler);
  return () => off(pathRef, 'value', handler);
}

export function formatLiveScoresAsEntries(scoresObj) {
  if (!scoresObj) return [];
  const list = Object.values(scoresObj).map((s) => ({
    ...s,
    id: s.uid,
    maxTotalScore: QUIZ_META.maxTotalScore,
    mode: 'live',
    completedAt: new Date().toISOString(),
    answers: s.perQuestion ? Object.values(s.perQuestion) : [],
  }));
  return rankEntries(list);
}
