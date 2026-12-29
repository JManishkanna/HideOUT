import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BrandMark } from '../common/BrandMark.jsx';
import { ThemeMenuButton } from '../common/ThemeMenuButton.jsx';

export function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <div className="min-h-screen bg-obsidian flex flex-col">
      <header className="px-6 py-5 max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
        <Link to="/" className="focus:outline-none">
          <BrandMark size="sm" />
        </Link>
        <div className="flex items-center gap-3">
          <ThemeMenuButton align="right" label="Theme" />
          <Link to="/login" className="text-xs uppercase tracking-[0.12em] text-ivory-muted hover:text-ivory transition-colors">
            Sign in
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
          className="w-full max-w-md"
        >
          <div className="sanctuary-panel p-7 sm:p-9 shadow-panel">
            <div className="mb-7">
              <h1 className="text-3xl sm:text-4xl font-semibold text-ivory">{title}</h1>
              {subtitle && <p className="text-sm text-ivory-muted mt-2 leading-relaxed">{subtitle}</p>}
            </div>
            {children}
          </div>
          {footer && <div className="mt-5 text-center text-sm text-ivory-muted">{footer}</div>}
        </motion.div>
      </main>

      <footer className="py-5 text-center text-xs text-ivory-subtle">
        HideOUT-connect — Invite-only sanctuary for two.
      </footer>
    </div>
  );
}
