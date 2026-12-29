import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { authService } from '../services/authService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, extractFieldErrors } from '../utils/formatters.js';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const applyAuthPayload = useAuthStore((s) => s.applyAuthPayload);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    try {
      const payload = await authService.login({ email: email.trim(), password });
      applyAuthPayload(payload);
      toast.success(`Welcome back, ${payload.user.displayName}.`);
      navigate(from, { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Unable to sign in. Please verify your email and password.'));
      setFieldErrors(extractFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Enter your private HideOUT with your account credentials."
      footer={
        <>
          New to HideOUT-connect?{' '}
          <Link to="/register" className="text-rose-dusty hover:text-ivory transition-colors">
            Create your private space
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="login-email" className="sanctuary-label">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="sanctuary-input"
          />
          {fieldErrors.email && <p className="text-xs text-rose-dusty mt-1">{fieldErrors.email}</p>}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="sanctuary-label mb-0">Password</label>
            <Link to="/forgot-password" className="text-xs text-ivory-subtle hover:text-rose-dusty transition-colors">
              Forgot password?
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="sanctuary-input"
          />
          {fieldErrors.password && <p className="text-xs text-rose-dusty mt-1">{fieldErrors.password}</p>}
        </div>

        <button type="submit" disabled={submitting} className="btn-primary w-full mt-2">
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </AuthLayout>
  );
}
