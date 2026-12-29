import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, KeyRound } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { authService } from '../services/authService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, extractFieldErrors, getBrowserTimezone } from '../utils/formatters.js';

export default function RegisterPage() {
  const [searchParams] = useSearchParams();
  const initialInvite = searchParams.get('invite') || '';

  const navigate = useNavigate();
  const applyAuthPayload = useAuthStore((s) => s.applyAuthPayload);

  const [joiningWithInvite, setJoiningWithInvite] = useState(Boolean(initialInvite));
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [spaceName, setSpaceName] = useState('');
  const [inviteToken, setInviteToken] = useState(initialInvite);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});
    setSubmitting(true);

    const trimmedDisplayName = displayName.trim();
    const trimmedEmail = email.trim();
    const trimmedSpaceName = spaceName.trim();

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setFieldErrors({ email: 'Please enter a valid email address (for example: name@example.com).' });
      setSubmitting(false);
      return;
    }

    try {
      const payload = await authService.register({
        displayName: trimmedDisplayName,
        email: trimmedEmail,
        password,
        timezone: getBrowserTimezone(),
        spaceName: joiningWithInvite ? undefined : trimmedSpaceName || undefined,
        inviteToken: joiningWithInvite ? inviteToken.trim() : undefined,
      });
      applyAuthPayload(payload);

      if (joiningWithInvite) {
        toast.success(`You are now connected to ${payload.couple?.spaceName || 'your HideOUT'}.`);
        navigate('/dashboard', { replace: true });
      } else {
        toast.success('Your private space is ready. Set your dates and invite your partner.');
        navigate('/setup', { replace: true });
      }
    } catch (err) {
      setError(extractApiError(err, 'Could not complete registration.'));
      setFieldErrors(extractFieldErrors(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title={joiningWithInvite ? 'Accept invitation' : 'Create your HideOUT'}
      subtitle={
        joiningWithInvite
          ? 'Create your account to link directly with your partner’s private space.'
          : 'Open a private sanctuary for two, then generate a single-use link for your person.'
      }
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="text-rose-dusty hover:text-ivory transition-colors">
            Sign in
          </Link>
        </>
      }
    >
      <div className="grid grid-cols-2 gap-1 p-1 rounded-md bg-obsidian border border-hairline mb-5">
        <button
          type="button"
          onClick={() => setJoiningWithInvite(false)}
          className={`py-2 text-xs font-medium rounded-sm transition-colors ${
            !joiningWithInvite ? 'bg-charcoal text-ivory' : 'text-ivory-subtle hover:text-ivory-muted'
          }`}
        >
          New space
        </button>
        <button
          type="button"
          onClick={() => setJoiningWithInvite(true)}
          className={`py-2 text-xs font-medium rounded-sm transition-colors ${
            joiningWithInvite ? 'bg-charcoal text-ivory' : 'text-ivory-subtle hover:text-ivory-muted'
          }`}
        >
          I have an invite
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {error && (
          <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="reg-name" className="sanctuary-label">Display name</label>
          <input
            id="reg-name"
            type="text"
            required
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="How your partner sees you"
            className="sanctuary-input"
          />
          {fieldErrors.displayName && <p className="text-xs text-rose-dusty mt-1">{fieldErrors.displayName}</p>}
        </div>

        <div>
          <label htmlFor="reg-email" className="sanctuary-label">Email address</label>
          <input
            id="reg-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: undefined }));
            }}
            placeholder="you@example.com"
            className="sanctuary-input"
          />
          {fieldErrors.email && <p className="text-xs text-rose-dusty mt-1">{fieldErrors.email}</p>}
        </div>

        <div>
          <label htmlFor="reg-password" className="sanctuary-label">Password</label>
          <input
            id="reg-password"
            type="password"
            autoComplete="new-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="sanctuary-input"
          />
          {fieldErrors.password && <p className="text-xs text-rose-dusty mt-1">{fieldErrors.password}</p>}
        </div>

        {joiningWithInvite ? (
          <div>
            <label htmlFor="reg-invite" className="sanctuary-label flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-rose-dusty" />
              Invitation token
            </label>
            <input
              id="reg-invite"
              type="text"
              required
              value={inviteToken}
              onChange={(e) => setInviteToken(e.target.value)}
              placeholder="Paste the private invite token"
              className="sanctuary-input font-mono text-xs"
            />
          </div>
        ) : (
          <div>
            <label htmlFor="reg-space" className="sanctuary-label">Name your space (optional)</label>
            <input
              id="reg-space"
              type="text"
              value={spaceName}
              onChange={(e) => setSpaceName(e.target.value)}
              placeholder="e.g., Midnight Cabin"
              className="sanctuary-input"
            />
          </div>
        )}

        <button type="submit" disabled={submitting} className="btn-primary w-full mt-2">
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          {submitting
            ? 'Preparing your sanctuary…'
            : joiningWithInvite
              ? 'Join private HideOUT'
              : 'Create private HideOUT'}
        </button>
      </form>
    </AuthLayout>
  );
}
