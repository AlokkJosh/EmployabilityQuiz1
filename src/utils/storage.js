import { normalizeEnrollment, rankEntries } from './scoring.js';

const STORAGE_KEYS = {
  attempts: 'esc2026_practice_attempts_v1',
  registered: 'esc2026_registered_students_v1',
  soundMuted: 'esc2026_sound_muted_v1',
  cycleId: 'esc2026_competition_cycle_v1',
};

function safeRead(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

function safeWrite(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function getAttempts() {
  return safeRead(STORAGE_KEYS.attempts, []);
}

export function getRegisteredStudents() {
  return safeRead(STORAGE_KEYS.registered, []);
}

export function getTopLeaderboard(limit = 10) {
  return rankEntries(getAttempts(), limit);
}

export function isEnrollmentSubmitted(enrollmentNo) {
  const key = normalizeEnrollment(enrollmentNo);
  if (!key) return false;
  return getAttempts().some((a) => normalizeEnrollment(a.enrollmentNo) === key);
}

export function registerStudent(student) {
  const list = getRegisteredStudents();
  const key = normalizeEnrollment(student.enrollmentNo);
  const existingIdx = list.findIndex((s) => normalizeEnrollment(s.enrollmentNo) === key);
  const record = {
    name: student.name.trim(),
    enrollmentNo: student.enrollmentNo.trim().toUpperCase(),
    branch: student.branch,
    college: student.college.trim(),
    registeredAt: new Date().toISOString(),
  };
  if (existingIdx >= 0) {
    list[existingIdx] = { ...list[existingIdx], ...record };
  } else {
    list.push(record);
  }
  safeWrite(STORAGE_KEYS.registered, list);
  return record;
}

export function saveAttempt(attempt) {
  const list = getAttempts();
  const key = normalizeEnrollment(attempt.enrollmentNo);
  // Strict duplicate prevention by enrollment number for official leaderboard entries
  if (list.some((a) => normalizeEnrollment(a.enrollmentNo) === key)) {
    return { saved: false, reason: 'duplicate', attempts: list };
  }
  const updated = [...list, attempt];
  safeWrite(STORAGE_KEYS.attempts, updated);
  return { saved: true, attempts: updated };
}

export function resetCompetitionData() {
  safeWrite(STORAGE_KEYS.attempts, []);
  safeWrite(STORAGE_KEYS.registered, []);
  safeWrite(STORAGE_KEYS.cycleId, String(Date.now()));
}

export function getSoundMuted() {
  return safeRead(STORAGE_KEYS.soundMuted, false);
}

export function setSoundMuted(muted) {
  safeWrite(STORAGE_KEYS.soundMuted, Boolean(muted));
}
