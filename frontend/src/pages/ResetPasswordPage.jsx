import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { authService } from '../services/authService.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError } from '../utils/formatters.js';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword(token.trim(), newPassword);
      toast.success('Your password has been updated. Please sign in.');
      navigate('/login', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Could not reset password.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="All existing sessions will be signed out once your password changes."
      footer={
        <Link to="/login" className="text-rose-dusty hover:text-ivory transition-colors">
          Back to sign in
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="reset-token" className="sanctuary-label">Reset token</label>
          <input
            id="reset-token"
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            className="sanctuary-input font-mono text-xs"
          />
        </div>
        <div>
          <label htmlFor="reset-pw" className="sanctuary-label">New password</label>
          <input
            id="reset-pw"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="sanctuary-input"
          />
        </div>
        <div>
          <label htmlFor="reset-confirm" className="sanctuary-label">Confirm password</label>
          <input
            id="reset-confirm"
            type="password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Repeat your new password"
            className="sanctuary-input"
          />
        </div>
        <button type="submit" disabled={submitting} className="btn-primary w-full">
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Update password
        </button>
      </form>
    </AuthLayout>
  );
}
