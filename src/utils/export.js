import * as XLSX from 'xlsx';
import { QUESTIONS } from '../data/questions.js';
import { rankEntries } from './scoring.js';

function buildExportRows(attempts) {
  const ranked = rankEntries(attempts);
  return ranked.map((a) => {
    const row = {
      Rank: a.rank,
      'Student Name': a.name,
      'Enrollment Number': a.enrollmentNo,
      'Engineering Branch': a.branch,
      'College / University': a.college,
      'Total Score': a.totalScore,
      'Max Score': a.maxTotalScore || 10000,
      'Correct Answers': a.correctCount,
      'Incorrect Answers': a.incorrectCount,
      'Unanswered Questions': a.unansweredCount,
      'Accuracy (%)': a.accuracy,
      'Avg Response Time (s)': a.avgResponseTime,
      Classification: a.classification,
      Mode: a.mode || 'practice',
      'Completed At': a.completedAt ? new Date(a.completedAt).toLocaleString() : '',
    };

    QUESTIONS.forEach((q, idx) => {
      const rec = a.answers?.find((r) => r.questionId === q.id) || a.answers?.[idx];
      if (!rec || rec.isUnanswered) {
        row[`Q${q.id} (${q.category})`] = 'Unanswered (0)';
      } else {
        row[`Q${q.id} (${q.category})`] = `${rec.selectedLetter} - ${rec.isCorrect ? 'Correct' : 'Wrong'} (${rec.points})`;
      }
    });

    return row;
  });
}

function csvEscape(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCSV(attempts, filename = 'ESC2026_Results.csv') {
  const rows = buildExportRows(attempts);
  if (!rows.length) return false;
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.map(csvEscape).join(','),
    ...rows.map((r) => headers.map((h) => csvEscape(r[h])).join(',')),
  ];
  // UTF-8 BOM ensures Excel opens unicode cleanly
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  triggerDownload(blob, filename);
  return true;
}

export function downloadExcel(attempts, filename = 'ESC2026_Results.xlsx') {
  const rows = buildExportRows(attempts);
  if (!rows.length) return false;

  const summarySheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Student Results');

  // Add Question-wise accuracy sheet
  const qRows = QUESTIONS.map((q, idx) => {
    let correct = 0;
    let incorrect = 0;
    let unanswered = 0;
    attempts.forEach((a) => {
      const rec = a.answers?.find((r) => r.questionId === q.id) || a.answers?.[idx];
      if (!rec || rec.isUnanswered) unanswered += 1;
      else if (rec.isCorrect) correct += 1;
      else incorrect += 1;
    });
    return {
      Question: `Q${q.id}`,
      Category: q.category,
      'Correct Answer': q.correctAnswer,
      Correct: correct,
      Incorrect: incorrect,
      Unanswered: unanswered,
      'Accuracy (%)': attempts.length ? Number(((correct / attempts.length) * 100).toFixed(1)) : 0,
    };
  });
  const qSheet = XLSX.utils.json_to_sheet(qRows);
  XLSX.utils.book_append_sheet(workbook, qSheet, 'Question Accuracy');

  XLSX.writeFile(workbook, filename);
  return true;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
