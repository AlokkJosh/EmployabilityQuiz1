import React from 'react';
import { Check, X, Triangle, Diamond, Circle, Square } from 'lucide-react';
import { OPTION_LETTERS } from '../data/questions.js';

const SHAPE_ICONS = [Triangle, Diamond, Circle, Square];

export default function AnswerOptions({
  options,
  selectedIndex = null,
  correctIndex = null,
  revealed = false,
  locked = false,
  onSelect,
}) {
  return (
    <div className="options-grid" role="group" aria-label="Answer options">
      {options.map((text, idx) => {
        const ShapeIcon = SHAPE_ICONS[idx] || Circle;
        const isSelected = selectedIndex === idx;
        const isCorrect = revealed && correctIndex === idx;
        const isWrongSelected = revealed && isSelected && correctIndex !== idx;
        const isDimmed = revealed && !isCorrect && !isWrongSelected;

        const classNames = ['option-card', `opt-${idx}`];
        if (isSelected && !revealed) classNames.push('is-selected');
        if (isCorrect) classNames.push('is-correct', 'anim-correct');
        if (isWrongSelected) classNames.push('is-wrong', 'anim-wrong');
        if (isDimmed) classNames.push('is-dimmed');

        return (
          <button
            key={idx}
            type="button"
            className={classNames.join(' ')}
            disabled={locked || revealed}
            onClick={() => onSelect?.(idx)}
            aria-pressed={isSelected}
          >
            <span className="option-shape" aria-hidden="true">
              <ShapeIcon size={20} fill="currentColor" strokeWidth={1.8} />
            </span>

            <span className="option-text">
              <strong style={{ marginRight: 6, opacity: 0.9 }}>{OPTION_LETTERS[idx]}.</strong>
              {text}
            </span>

            {revealed && isCorrect && (
              <span className="option-status-icon" aria-label="Correct answer">
                <Check size={20} color="#fff" strokeWidth={3} />
              </span>
            )}
            {revealed && isWrongSelected && (
              <span className="option-status-icon" aria-label="Incorrect selection">
                <X size={20} color="#fff" strokeWidth={3} />
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
