import React, { Suspense, lazy, useEffect } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/common/ErrorBoundary.jsx';
import { ToastContainer } from './components/common/ToastContainer.jsx';
import { ThemeAmbientOverlay } from './components/common/ThemeAmbientOverlay.jsx';
import { LoadingScreen } from './components/common/LoadingScreen.jsx';
import { ProtectedRoute } from './components/common/ProtectedRoute.jsx';
import { AppShell } from './components/layout/AppShell.jsx';
import { useAuthStore } from './store/useAuthStore.js';

const LandingPage = lazy(() => import('./pages/LandingPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage.jsx'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage.jsx'));
const InviteAcceptPage = lazy(() => import('./pages/InviteAcceptPage.jsx'));
const DashboardPage = lazy(() => import('./pages/DashboardPage.jsx'));
const SetupPage = lazy(() => import('./pages/SetupPage.jsx'));
const InvitationsPage = lazy(() => import('./pages/InvitationsPage.jsx'));
const ProfilePage = lazy(() => import('./pages/ProfilePage.jsx'));
const PrivacySettingsPage = lazy(() => import('./pages/PrivacySettingsPage.jsx'));
const SecuritySettingsPage = lazy(() => import('./pages/SecuritySettingsPage.jsx'));
const AppearancePage = lazy(() => import('./pages/AppearancePage.jsx'));
const ChatPage = lazy(() => import('./pages/ChatPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));

export default function App() {
  const bootstrap = useAuthStore((s) => s.bootstrap);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  return (
    <ErrorBoundary>
      <ThemeAmbientOverlay />
      <ToastContainer />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/invite/:token" element={<InviteAcceptPage />} />

          {/* Authenticated routes */}
          <Route
            element={
              <ProtectedRoute>
                <AppShell />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/setup" element={<SetupPage />} />
            <Route path="/invitations" element={<InvitationsPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<Navigate to="/settings/privacy" replace />} />
            <Route path="/settings/appearance" element={<AppearancePage />} />
            <Route path="/settings/privacy" element={<PrivacySettingsPage />} />
            <Route path="/settings/security" element={<SecuritySettingsPage />} />
          </Route>

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
