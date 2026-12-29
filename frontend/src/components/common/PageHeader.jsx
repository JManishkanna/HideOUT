import React from 'react';

export function PageHeader({ eyebrow, title, description, action }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 mb-7 border-b border-hairline">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-rose-dusty mb-2">
            {eyebrow}
          </p>
        )}
        <h1 className="text-3xl sm:text-4xl font-semibold text-ivory">{title}</h1>
        {description && <p className="text-sm text-ivory-muted mt-1.5 max-w-2xl">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
