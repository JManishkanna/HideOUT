import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import LandingPage from './pages/LandingPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import AppearancePage from './pages/AppearancePage.jsx';
import { ThemeAmbientOverlay } from './components/common/ThemeAmbientOverlay.jsx';
import { useAuthStore } from './store/useAuthStore.js';
import { useThemeStore } from './store/useThemeStore.js';

vi.mock('./services/api.js', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  bindAuthCallbacks: vi.fn(),
  setAccessToken: vi.fn(),
  getAccessToken: vi.fn(),
  performSilentRefresh: vi.fn().mockRejectedValue(new Error('No session')),
}));

describe('HideOUT-connect Phase 1 UI', () => {
  beforeEach(() => {
    useThemeStore.getState().setTheme('midnight-sanctuary');
    useAuthStore.setState({
      user: null,
      couple: null,
      isAuthenticated: false,
      isBootstrapping: false,
    });
  });

  it('renders the Midnight Sanctuary landing page with tagline and entry links', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>
    );

    expect(screen.getByText(/Your world\./i)).toBeInTheDocument();
    expect(screen.getByText(/Your HideOUT\./i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Begin your private space/i })).toHaveAttribute('href', '/register');
    expect(screen.getByRole('link', { name: /Enter existing HideOUT/i })).toHaveAttribute('href', '/login');
  });

  it('toggles registration between creating a new space and accepting an invitation token', () => {
    render(
      <MemoryRouter initialEntries={['/register']}>
        <RegisterPage />
      </MemoryRouter>
    );

    expect(screen.getByLabelText(/Name your space/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /I have an invite/i }));
    expect(screen.getByLabelText(/Invitation token/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Join private HideOUT/i })).toBeInTheDocument();
  });

  it('switches themes via the Appearance page and updates document data-theme', () => {
    useThemeStore.getState().setTheme('midnight-sanctuary');
    render(
      <MemoryRouter>
        <AppearancePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Morning Linen/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('morning-linen');
    expect(window.localStorage.getItem('hideout-theme')).toBe('morning-linen');
    expect(useThemeStore.getState().themeId).toBe('morning-linen');

    fireEvent.click(screen.getByRole('button', { name: /Romantic \(\d+\)/i }));
    expect(screen.queryByRole('button', { name: /Morning Linen/i })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Wine & Roses/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('wine-and-roses');
  });

  it('activates the Winter Love animated hearts and snow overlay', () => {
    useThemeStore.getState().setTheme('midnight-sanctuary');
    render(
      <MemoryRouter>
        <ThemeAmbientOverlay />
        <AppearancePage />
      </MemoryRouter>
    );

    expect(screen.queryByTestId('ambient-hearts-snow')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Winter Love/i }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('winter-love');
    expect(screen.getByTestId('ambient-hearts-snow')).toBeInTheDocument();
  });

  it('switches among standalone animated heart and snowfall themes', () => {
    render(
      <MemoryRouter>
        <ThemeAmbientOverlay />
        <AppearancePage />
      </MemoryRouter>
    );

    fireEvent.click(screen.getByRole('button', { name: /Soft Hearts/i }));
    expect(screen.getByTestId('ambient-hearts')).toBeInTheDocument();
    expect(document.querySelectorAll('.hideout-heart')).toHaveLength(12);
    expect(document.querySelectorAll('.hideout-snowflake')).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: /Quiet Snow/i }));
    expect(screen.getByTestId('ambient-snow')).toBeInTheDocument();
    expect(document.querySelectorAll('.hideout-snowflake')).toHaveLength(30);
  });
});
