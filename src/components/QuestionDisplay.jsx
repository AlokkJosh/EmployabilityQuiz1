import React from 'react';
import { Sparkles } from 'lucide-react';

export default function QuestionDisplay({ question, questionNumber, totalQuestions }) {
  return (
    <div className="glass-card question-card anim-pop">
      <div className="question-category-pill">
        <Sparkles size={13} />
        Q{questionNumber} / {totalQuestions} • {question.category}
      </div>
      <h2 className="question-text">{question.question}</h2>
    </div>
  );
}
