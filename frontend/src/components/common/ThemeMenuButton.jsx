import React, { useEffect, useRef, useState } from 'react';
import { Palette } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { ThemePicker } from './ThemePicker.jsx';
import { useThemeStore } from '../../store/useThemeStore.js';
import { getThemeById } from '../../utils/themes.js';

export function ThemeMenuButton({ align = 'right', label, fullWidth = false }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const themeId = useThemeStore((s) => s.themeId);
  const activeTheme = getThemeById(themeId);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const handleEscape = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const positionClass =
    align === 'up'
      ? 'bottom-full left-0 mb-2'
      : align === 'left'
        ? 'top-full left-0 mt-2'
        : 'top-full right-0 mt-2';

  return (
    <div ref={containerRef} className={`relative ${fullWidth ? 'w-full' : 'inline-block'}`}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="Switch theme"
        className={`inline-flex items-center gap-2 rounded-md border border-hairline bg-surface/80 px-2.5 py-1.5 text-xs font-medium text-ivory-muted hover:text-ivory hover:bg-elevated transition-colors ${
          fullWidth ? 'w-full justify-between' : ''
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Palette className="w-3.5 h-3.5 text-rose-dusty shrink-0" />
          <span className="truncate">{label || activeTheme.name}</span>
        </span>
        <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
          {activeTheme.swatches.slice(0, 3).map((hex, i) => (
            <span
              key={i}
              className="w-2.5 h-2.5 rounded-full border border-hairline"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: align === 'up' ? 6 : -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: align === 'up' ? 4 : -4, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className={`absolute ${positionClass} z-50 w-60 rounded-lg border border-hairline bg-charcoal p-2 shadow-panel`}
          >
            <p className="px-2.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.14em] text-ivory-subtle">
              Choose theme
            </p>
            <ThemePicker compact onSelect={() => setOpen(false)} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
