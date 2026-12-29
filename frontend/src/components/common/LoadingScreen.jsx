import React from 'react';
import { BrandMark } from './BrandMark.jsx';

export function LoadingScreen({ label = 'Opening your HideOUT…' }) {
  return (
    <div className="min-h-screen bg-obsidian flex flex-col items-center justify-center gap-6 p-6">
      <BrandMark size="lg" />
      <div className="flex items-center gap-3 text-sm text-ivory-muted">
        <span className="w-2 h-2 rounded-full bg-rose-dusty animate-pulse" />
        <span>{label}</span>
      </div>
    </div>
  );
}
