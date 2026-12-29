import React from 'react';
import { useThemeStore } from '../../store/useThemeStore.js';
import { getThemeById } from '../../utils/themes.js';

const SNOWFLAKES = Array.from({ length: 30 }, (_, i) => ({
  id: i,
  left: `${(i * 3.4 + (i % 5) * 1.7) % 100}%`,
  size: 2.5 + (i % 4) * 1.4,
  duration: `${9 + (i % 7) * 2.2}s`,
  delay: `${-((i * 1.9) % 14)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 8)}px`,
  opacity: (0.28 + (i % 4) * 0.14).toFixed(2),
}));

const HEARTS = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  left: `${(i * 8.3 + 3.5) % 96}%`,
  size: 11 + (i % 4) * 4,
  duration: `${13 + (i % 5) * 2.8}s`,
  delay: `${-((i * 2.7) % 18)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 3) * 10)}px`,
  opacity: (0.22 + (i % 3) * 0.1).toFixed(2),
  color: i % 3 === 0 ? '#B5455C' : '#E5A9B8',
}));

const PETALS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: `${(i * 5.9 + 2.5) % 98}%`,
  size: 12 + (i % 5) * 3,
  duration: `${12 + (i % 6) * 2.5}s`,
  delay: `${-((i * 2.1) % 16)}s`,
  drift: `${(i % 2 === 0 ? 1 : -1) * (22 + (i % 4) * 11)}px`,
}));

const FIREFLIES = Array.from({ length: 26 }, (_, i) => ({
  id: i,
  left: `${(i * 4.1 + (i % 4) * 2.7) % 99}%`,
  top: `${8 + ((i * 13) % 82)}%`,
  size: 3 + (i % 3) * 1.5,
  duration: `${3 + (i % 5) * 1.1}s`,
  delay: `${-((i * 1.3) % 7)}s`,
}));

export function ThemeAmbientOverlay() {
  const themeId = useThemeStore((s) => s.themeId);
  const theme = getThemeById(themeId);
  const ambient = theme.ambient;

  if (!ambient) return null;
  const showSnow = ambient === 'snow' || ambient === 'hearts-and-snow';
  const showHearts = ambient === 'hearts' || ambient === 'hearts-and-snow';

  return (
    <div
      data-testid={ambient === 'hearts-and-snow' ? 'ambient-hearts-snow' : `ambient-${ambient}`}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none"
    >
      {showSnow && SNOWFLAKES.map((flake) => (
        <span
          key={`flake-${flake.id}`}
          className="hideout-snowflake"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            '--flake-drift': flake.drift,
            '--flake-opacity': flake.opacity,
          }}
        />
      ))}

      {showHearts && HEARTS.map((heart) => (
        <svg
          key={`heart-${heart.id}`}
          viewBox="0 0 24 24"
          className="hideout-heart"
          style={{
            left: heart.left,
            width: `${heart.size}px`,
            height: `${heart.size}px`,
            color: heart.color,
            animationDuration: heart.duration,
            animationDelay: heart.delay,
            '--heart-drift': heart.drift,
            '--heart-opacity': heart.opacity,
          }}
        >
          <path
            fill="currentColor"
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          />
        </svg>
      ))}
      {ambient === 'petals' && PETALS.map((petal) => (
        <span
          key={`petal-${petal.id}`}
          className="hideout-petal"
          style={{
            left: petal.left,
            fontSize: `${petal.size}px`,
            animationDuration: petal.duration,
            animationDelay: petal.delay,
            '--petal-drift': petal.drift,
          }}
        >{petal.id % 2 ? '❀' : '✿'}</span>
      ))}
      {ambient === 'fireflies' && FIREFLIES.map((fly) => (
        <span
          key={`firefly-${fly.id}`}
          className="hideout-firefly"
          style={{
            left: fly.left,
            top: fly.top,
            width: `${fly.size}px`,
            height: `${fly.size}px`,
            animationDuration: fly.duration,
            animationDelay: fly.delay,
          }}
        />
      ))}
      {ambient === 'aurora' && <span className="hideout-aurora" />}
    </div>
  );
}
