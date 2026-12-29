import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, MailCheck } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { authService } from '../services/authService.js';
import { extractApiError } from '../utils/formatters.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const data = await authService.forgotPassword(email.trim());
      setResult(data);
    } catch (err) {
      setError(extractApiError(err, 'Unable to process request right now.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle="We’ll generate a single-use expiring link to restore access to your account."
      footer={
        <Link to="/login" className="text-rose-dusty hover:text-ivory transition-colors">
          Return to sign in
        </Link>
      }
    >
      {result ? (
        <div className="space-y-4">
          <div className="rounded-md border border-sage/40 bg-sage-subtle p-4 flex gap-3">
            <MailCheck className="w-5 h-5 text-sage shrink-0 mt-0.5" />
            <p className="text-sm text-ivory-muted leading-relaxed">{result.message}</p>
          </div>
          {result.devResetToken && (
            <div className="rounded-md border border-hairline bg-obsidian p-4 space-y-2">
              <p className="text-[11px] uppercase tracking-[0.12em] text-ivory-subtle">
                Local dev mode (no SMTP configured)
              </p>
              <p className="text-xs text-ivory-muted">
                Use the link below to continue testing password reset:
              </p>
              <Link
                to={`/reset-password?token=${encodeURIComponent(result.devResetToken)}`}
                className="btn-secondary w-full text-xs"
              >
                Open reset password page
              </Link>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
              {error}
            </div>
          )}
          <div>
            <label htmlFor="forgot-email" className="sanctuary-label">Email address</label>
            <input
              id="forgot-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="sanctuary-input"
            />
          </div>
          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            Send reset instructions
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
