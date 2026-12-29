import React from 'react';

export function ToggleRow({ label, description, checked, onChange, disabled }) {
  return (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-hairline last:border-b-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ivory">{label}</p>
        {description && <p className="text-xs text-ivory-subtle mt-1 leading-relaxed">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative shrink-0 w-11 h-6 rounded-full border transition-colors focus:outline-none focus:ring-2 focus:ring-rose-dusty/40 disabled:opacity-50 ${
          checked ? 'bg-burgundy border-burgundy' : 'bg-obsidian border-hairline'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full transition-transform ${
            checked ? 'translate-x-5 bg-on-accent' : 'translate-x-0 bg-ivory-muted'
          }`}
        />
      </button>
    </div>
  );
}
