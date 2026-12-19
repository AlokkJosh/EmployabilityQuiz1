import React from 'react';

export default function CountdownTimer({ remainingTime, totalTime = 20, stopped = false }) {
  const clamped = Math.max(0, Math.min(totalTime, remainingTime));
  const fraction = totalTime > 0 ? clamped / totalTime : 0;
  const displaySec = Math.ceil(clamped);

  const radius = 32;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - fraction);

  let color = '#22c55e';
  if (fraction <= 0.25) color = '#ef4444';
  else if (fraction <= 0.5) color = '#facc15';

  const isUrgent = !stopped && clamped > 0 && clamped <= 5;

  return (
    <div className="timer-wrap" aria-label={`Time remaining: ${displaySec} seconds`}>
      <div className={`timer-ring ${isUrgent ? 'anim-urgent' : ''}`}>
        <svg width="76" height="76" viewBox="0 0 76 76">
          <circle
            cx="38"
            cy="38"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.12)"
            strokeWidth="6"
          />
          <circle
            cx="38"
            cy="38"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 0.1s linear, stroke 0.25s ease' }}
          />
        </svg>
        <span className="timer-ring-number" style={{ color }}>
          {displaySec}
        </span>
      </div>
    </div>
  );
}
