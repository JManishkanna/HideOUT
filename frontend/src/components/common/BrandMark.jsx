import React from 'react';

export function BrandMark({ size = 'md', showTagline = false }) {
  const iconClass = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-11 h-11' : 'w-8 h-8';
  const titleClass = size === 'sm' ? 'text-xl' : size === 'lg' ? 'text-3xl' : 'text-2xl';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <svg className={iconClass} viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <rect width="64" height="64" rx="10" style={{ fill: 'rgb(var(--color-surface))' }} />
        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="8"
          strokeWidth="1.5"
          style={{ stroke: 'rgb(var(--color-burgundy))' }}
        />
        <path
          d="M21 44V24L32 16L43 24V44"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          style={{ stroke: 'rgb(var(--color-ivory))' }}
        />
        <circle cx="27.5" cy="34" r="3.2" style={{ fill: 'rgb(var(--color-rose-dusty))' }} />
        <circle cx="36.5" cy="34" r="3.2" style={{ fill: 'rgb(var(--color-sage))' }} />
      </svg>
      <div className="leading-none">
        <div className={`font-serif font-semibold text-ivory tracking-tight ${titleClass}`}>
          HideOUT<span className="text-rose-dusty font-normal">-connect</span>
        </div>
        {showTagline && (
          <p className="text-xs text-ivory-subtle mt-1">Your world. Your person. Your HideOUT.</p>
        )}
      </div>
    </div>
  );
}
