import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Heart, Moon, Sun } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { ThemePicker } from '../components/common/ThemePicker.jsx';
import { useThemeStore } from '../store/useThemeStore.js';
import { THEMES, getThemeById } from '../utils/themes.js';
import { toast } from '../store/useToastStore.js';

const FILTERS = [
  { id: 'all', label: `All (${THEMES.length})`, icon: null },
  {
    id: 'romantic',
    label: `Romantic (${THEMES.filter((t) => t.category === 'romantic').length})`,
    icon: Heart,
  },
  { id: 'dark', label: 'Dark', icon: Moon },
  { id: 'light', label: 'Light', icon: Sun },
];

export default function AppearancePage() {
  const navigate = useNavigate();
  const themeId = useThemeStore((s) => s.themeId);
  const currentTheme = getThemeById(themeId);
  const [filter, setFilter] = useState('all');

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/dashboard');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-6">
      <button
        type="button"
        onClick={handleBack}
        className="btn-ghost -ml-3 text-xs text-ivory-muted hover:text-ivory"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <PageHeader
        eyebrow="Settings"
        title="Appearance & themes"
        description={`Currently viewing ${currentTheme.name}. Themes are saved to this device and apply immediately across every room.`}
      />

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter themes">
        {FILTERS.map(({ id, label, icon: Icon }) => {
          const active = filter === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-burgundy-subtle border-burgundy/60 text-ivory'
                  : 'bg-surface border-hairline text-ivory-muted hover:text-ivory hover:bg-elevated'
              }`}
            >
              {Icon && <Icon className="w-3.5 h-3.5 text-rose-dusty" />}
              {label}
            </button>
          );
        })}
      </div>

      <ThemePicker
        filter={filter}
        onSelect={(id) => {
          const chosen = getThemeById(id);
          toast.info(`Switched theme to ${chosen.name}.`);
        }}
      />
    </motion.div>
  );
}
