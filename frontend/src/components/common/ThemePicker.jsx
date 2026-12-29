import React from 'react';
import { Check, Moon, Sun, Heart, Sparkles } from 'lucide-react';
import { THEMES } from '../../utils/themes.js';
import { useThemeStore } from '../../store/useThemeStore.js';

export function ThemePicker({ compact = false, filter = 'all', onSelect }) {
  const { themeId, setTheme } = useThemeStore();

  const visibleThemes = THEMES.filter((theme) => {
    if (filter === 'romantic') return theme.category === 'romantic';
    if (filter === 'dark') return theme.mode === 'dark';
    if (filter === 'light') return theme.mode === 'light';
    return true;
  });

  const handleChoose = (id) => {
    setTheme(id);
    if (onSelect) onSelect(id);
  };

  if (compact) {
    return (
      <div className="space-y-1 max-h-72 overflow-y-auto pr-1">
        {visibleThemes.map((theme) => {
          const active = theme.id === themeId;
          return (
            <button
              key={theme.id}
              type="button"
              onClick={() => handleChoose(theme.id)}
              aria-pressed={active}
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left text-xs transition-colors border ${
                active
                  ? 'bg-burgundy-subtle border-burgundy/50 text-ivory'
                  : 'border-transparent text-ivory-muted hover:bg-elevated hover:text-ivory'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                  {theme.swatches.slice(0, 3).map((hex, i) => (
                    <span
                      key={i}
                      className="w-3.5 h-3.5 rounded-full border border-hairline"
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </span>
                <span className="truncate font-medium">{theme.name}</span>
                {theme.category === 'romantic' && (
                  <Heart className="w-3 h-3 text-rose-dusty shrink-0" />
                )}
              </span>
              {active && <Check className="w-3.5 h-3.5 text-rose-dusty shrink-0" />}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {visibleThemes.map((theme) => {
        const active = theme.id === themeId;
        const ModeIcon = theme.mode === 'light' ? Sun : Moon;
        return (
          <button
            key={theme.id}
            type="button"
            onClick={() => handleChoose(theme.id)}
            aria-pressed={active}
            className={`text-left rounded-lg border p-5 transition-all focus:outline-none focus:ring-2 focus:ring-rose-dusty/50 ${
              active
                ? 'bg-charcoal border-burgundy ring-1 ring-burgundy/40'
                : 'bg-charcoal border-hairline hover:border-ivory-subtle'
            }`}
          >
            {/* Mini room preview */}
            <div
              className="rounded-md border p-3 mb-4 flex flex-col gap-2"
              style={{
                backgroundColor: theme.swatches[0],
                borderColor: theme.mode === 'light' ? 'rgba(33,29,26,0.14)' : 'rgba(255,255,255,0.1)',
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.swatches[2] }} />
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: theme.swatches[3] }} />
                </div>
                <span
                  className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded"
                  style={{
                    backgroundColor: theme.swatches[1],
                    color: theme.swatches[4],
                  }}
                >
                  {theme.mode}
                </span>
              </div>
              <div
                className="rounded p-2 flex items-center justify-between gap-2"
                style={{ backgroundColor: theme.swatches[1] }}
              >
                <div className="space-y-1.5 flex-1">
                  <div className="h-1.5 w-3/4 rounded-full" style={{ backgroundColor: theme.swatches[4], opacity: 0.78 }} />
                  <div className="h-1 w-1/2 rounded-full" style={{ backgroundColor: theme.swatches[4], opacity: 0.35 }} />
                </div>
                <div className="w-8 h-4 rounded-sm" style={{ backgroundColor: theme.swatches[2] }} />
              </div>
            </div>

            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-xl font-semibold text-ivory leading-tight">{theme.name}</h3>
                </div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-ivory-subtle mt-1 flex items-center gap-1.5 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <ModeIcon className="w-3 h-3" />
                    {theme.mode}
                  </span>
                  {theme.category === 'romantic' && (
                    <span className="inline-flex items-center gap-1 text-rose-dusty">
                      <Heart className="w-3 h-3" />
                      Romantic
                    </span>
                  )}
                  {theme.ambient && (
                    <span className="inline-flex items-center gap-1 text-sage">
                      <Sparkles className="w-3 h-3" />
                      {theme.ambientLabel}
                    </span>
                  )}
                </p>
              </div>
              {active && (
                <span className="w-6 h-6 rounded-full bg-burgundy text-on-accent flex items-center justify-center shrink-0">
                  <Check className="w-3.5 h-3.5" />
                </span>
              )}
            </div>

            <p className="text-xs text-ivory-muted mt-2.5 leading-relaxed">{theme.description}</p>

            <div className="flex items-center gap-1.5 mt-4" aria-label={`${theme.name} color swatches`}>
              {theme.swatches.map((hex) => (
                <span
                  key={hex}
                  title={hex}
                  className="w-5 h-5 rounded-sm border border-hairline"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </button>
        );
      })}
    </div>
  );
}
