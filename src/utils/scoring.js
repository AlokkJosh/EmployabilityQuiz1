import { QUIZ_META, QUESTIONS } from '../data/questions.js';

/**
 * Exact scoring formula:
 * Correct answer points = 500 + (Remaining Time / 20) * 500
 * Maximum points = 1,000
 * Minimum points for a correct answer = 500
 * Incorrect answer = 0
 * Unanswered question = 0
 */
export function calculateQuestionScore(isCorrect, remainingTimeSeconds, totalTimeSeconds = QUIZ_META.timePerQuestion) {
  if (!isCorrect) return 0;
  const clampedRemaining = Math.max(0, Math.min(totalTimeSeconds, Number(remainingTimeSeconds) || 0));
  const raw = 500 + (clampedRemaining / totalTimeSeconds) * 500;
  return Math.max(500, Math.min(1000, Math.round(raw)));
}

/**
 * Performance classification thresholds:
 * 90-100%: Employability Champion
 * 75-89%: Placement Ready
 * 60-74%: Progressing Well
 * 40-59%: Needs Improvement
 * Below 40%: More Practice Required
 */
export function getPerformanceClassification(accuracyPercent) {
  const pct = Number(accuracyPercent) || 0;
  if (pct >= 90) {
    return {
      label: 'Employability Champion',
      badge: 'CHAMPION',
      color: '#facc15',
      bg: 'rgba(250, 204, 21, 0.14)',
      message: 'Outstanding placement readiness! You mastered employability fundamentals with speed and accuracy.',
    };
  }
  if (pct >= 75) {
    return {
      label: 'Placement Ready',
      badge: 'READY',
      color: '#22c55e',
      bg: 'rgba(34, 197, 94, 0.14)',
      message: 'Strong performance! You are well prepared for campus placement interviews and group discussions.',
    };
  }
  if (pct >= 60) {
    return {
      label: 'Progressing Well',
      badge: 'PROGRESSING',
      color: '#38bdf8',
      bg: 'rgba(56, 189, 248, 0.14)',
      message: 'Good foundation! Review the highlighted explanations to push into the Placement Ready tier.',
    };
  }
  if (pct >= 40) {
    return {
      label: 'Needs Improvement',
      badge: 'DEVELOPING',
      color: '#fb923c',
      bg: 'rgba(251, 146, 60, 0.14)',
      message: 'You are on the way. Spend focused time revising resume, communication, and STAR interview habits.',
    };
  }
  return {
    label: 'More Practice Required',
    badge: 'KEEP GOING',
    color: '#f43f5e',
    bg: 'rgba(244, 63, 94, 0.14)',
    message: 'Great first step! Study every explanation below and try again in Practice Mode to boost your score.',
  };
}

/**
 * Summarize a student's complete attempt from per-question answer records.
 */
export function summarizeAttempt(student, answerRecords) {
  const totalQuestions = QUESTIONS.length;
  let totalScore = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let totalResponseTime = 0;
  let answeredCount = 0;

  const normalizedRecords = QUESTIONS.map((q, idx) => {
    const rec = answerRecords.find((r) => r.questionId === q.id) || answerRecords[idx];
    if (!rec || rec.selectedIndex === null || rec.selectedIndex === undefined || rec.selectedIndex === -1) {
      unansweredCount += 1;
      totalResponseTime += QUIZ_META.timePerQuestion;
      return {
        questionId: q.id,
        category: q.category,
        selectedIndex: null,
        selectedLetter: null,
        correctIndex: q.correctIndex,
        correctLetter: q.correctAnswer,
        isCorrect: false,
        isUnanswered: true,
        remainingTime: 0,
        responseTime: QUIZ_META.timePerQuestion,
        points: 0,
      };
    }

    const responseTime = Math.max(0, Math.min(QUIZ_META.timePerQuestion, Number(rec.responseTime) || 0));
    const remainingTime = Math.max(0, Math.min(QUIZ_META.timePerQuestion, QUIZ_META.timePerQuestion - responseTime));
    const isCorrect = rec.selectedIndex === q.correctIndex;
    const points = typeof rec.points === 'number'
      ? rec.points
      : calculateQuestionScore(isCorrect, remainingTime, QUIZ_META.timePerQuestion);

    totalResponseTime += responseTime;
    answeredCount += 1;
    totalScore += points;

    if (isCorrect) correctCount += 1;
    else incorrectCount += 1;

    return {
      questionId: q.id,
      category: q.category,
      selectedIndex: rec.selectedIndex,
      selectedLetter: ['A', 'B', 'C', 'D'][rec.selectedIndex] || null,
      correctIndex: q.correctIndex,
      correctLetter: q.correctAnswer,
      isCorrect,
      isUnanswered: false,
      remainingTime: Number(remainingTime.toFixed(2)),
      responseTime: Number(responseTime.toFixed(2)),
      points,
    };
  });

  const accuracy = Number(((correctCount / totalQuestions) * 100).toFixed(1));
  const avgResponseTime = Number((totalResponseTime / totalQuestions).toFixed(2));
  const classification = getPerformanceClassification(accuracy);

  return {
    id: `${normalizeEnrollment(student.enrollmentNo)}_${Date.now()}`,
    name: student.name.trim(),
    enrollmentNo: student.enrollmentNo.trim().toUpperCase(),
    branch: student.branch,
    college: student.college.trim(),
    totalScore,
    maxTotalScore: QUIZ_META.maxTotalScore,
    correctCount,
    incorrectCount,
    unansweredCount,
    answeredCount,
    totalQuestions,
    accuracy,
    avgResponseTime,
    classification: classification.label,
    completedAt: new Date().toISOString(),
    answers: normalizedRecords,
    mode: student.mode || 'practice',
  };
}

export function normalizeEnrollment(value) {
  return String(value || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '');
}

/**
 * Official Leaderboard comparator:
 * 1. Highest total score
 * 2. Highest accuracy
 * 3. Lowest average response time
 * (Tiebreaker: earliest completedAt)
 */
export function compareLeaderboardEntries(a, b) {
  if ((b.totalScore || 0) !== (a.totalScore || 0)) {
    return (b.totalScore || 0) - (a.totalScore || 0);
  }
  if ((b.accuracy || 0) !== (a.accuracy || 0)) {
    return (b.accuracy || 0) - (a.accuracy || 0);
  }
  if ((a.avgResponseTime ?? 999) !== (b.avgResponseTime ?? 999)) {
    return (a.avgResponseTime ?? 999) - (b.avgResponseTime ?? 999);
  }
  return new Date(a.completedAt || 0).getTime() - new Date(b.completedAt || 0).getTime();
}

export function rankEntries(entries, limit = null) {
  const sorted = [...entries].sort(compareLeaderboardEntries).map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
  return limit ? sorted.slice(0, limit) : sorted;
}

export function computeAnalytics(attempts, registered = []) {
  const totalRegistered = Math.max(registered.length, attempts.length);
  const completedAttempts = attempts.length;
  const totalParticipants = new Set([
    ...registered.map((r) => normalizeEnrollment(r.enrollmentNo)),
    ...attempts.map((a) => normalizeEnrollment(a.enrollmentNo)),
  ]).size;

  const avgScore = completedAttempts
    ? Math.round(attempts.reduce((sum, a) => sum + (a.totalScore || 0), 0) / completedAttempts)
    : 0;
  const highestScore = completedAttempts
    ? Math.max(...attempts.map((a) => a.totalScore || 0))
    : 0;
  const avgAccuracy = completedAttempts
    ? Number((attempts.reduce((sum, a) => sum + (a.accuracy || 0), 0) / completedAttempts).toFixed(1))
    : 0;

  // Branch-wise participation
  const branchMap = new Map();
  attempts.forEach((a) => {
    const branch = a.branch || 'Other';
    if (!branchMap.has(branch)) {
      branchMap.set(branch, { branch, count: 0, totalScore: 0, totalAccuracy: 0 });
    }
    const item = branchMap.get(branch);
    item.count += 1;
    item.totalScore += a.totalScore || 0;
    item.totalAccuracy += a.accuracy || 0;
  });
  const branchStats = [...branchMap.values()]
    .map((b) => ({
      branch: b.branch,
      count: b.count,
      avgScore: Math.round(b.totalScore / b.count),
      avgAccuracy: Number((b.totalAccuracy / b.count).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count || b.avgScore - a.avgScore);

  // Question-wise accuracy
  const questionStats = QUESTIONS.map((q, idx) => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    let totalTime = 0;
    attempts.forEach((a) => {
      const rec = a.answers?.find((r) => r.questionId === q.id) || a.answers?.[idx];
      if (!rec || rec.isUnanswered || rec.selectedIndex === null) {
        unanswered += 1;
        totalTime += QUIZ_META.timePerQuestion;
      } else if (rec.isCorrect) {
        correct += 1;
        totalTime += Number(rec.responseTime) || 0;
      } else {
        incorrect += 1;
        totalTime += Number(rec.responseTime) || 0;
      }
    });
    const accuracy = completedAttempts ? Number(((correct / completedAttempts) * 100).toFixed(1)) : 0;
    const avgTime = completedAttempts ? Number((totalTime / completedAttempts).toFixed(2)) : 0;
    return {
      questionId: q.id,
      category: q.category,
      correctAnswer: q.correctAnswer,
      correct,
      incorrect,
      unanswered,
      accuracy,
      avgTime,
    };
  });

  return {
    totalRegistered,
    totalParticipants,
    completedAttempts,
    avgScore,
    highestScore,
    avgAccuracy,
    branchStats,
    questionStats,
  };
}
