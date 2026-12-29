import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Loader2, KeyRound, AlertCircle, CheckCircle2 } from 'lucide-react';
import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { invitationService } from '../services/invitationService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, formatDateTime } from '../utils/formatters.js';

export default function InviteAcceptPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, couple, setCouple } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [validation, setValidation] = useState(null);
  const [accepting, setAccepting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    invitationService
      .validate(token)
      .then((data) => {
        if (active) setValidation(data);
      })
      .catch((err) => {
        if (active) setError(extractApiError(err, 'Could not validate invitation link.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [token]);

  const handleAccept = async () => {
    setAccepting(true);
    setError('');
    try {
      const updatedCouple = await invitationService.accept(token);
      setCouple(updatedCouple);
      toast.success(`Welcome to ${updatedCouple.spaceName}.`);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(extractApiError(err, 'Could not accept this invitation.'));
    } finally {
      setAccepting(false);
    }
  };

  return (
    <AuthLayout
      title="Private invitation"
      subtitle="HideOUT-connect spaces are strictly limited to two connected members."
      footer={
        <Link to="/" className="text-ivory-subtle hover:text-ivory transition-colors">
          Learn about HideOUT-connect
        </Link>
      }
    >
      {loading ? (
        <div className="py-8 flex flex-col items-center gap-3 text-sm text-ivory-muted">
          <Loader2 className="w-5 h-5 animate-spin text-rose-dusty" />
          <span>Checking invitation…</span>
        </div>
      ) : !validation?.valid ? (
        <div className="space-y-4">
          <div className="rounded-md border border-burgundy bg-burgundy-subtle p-4 flex gap-3">
            <AlertCircle className="w-5 h-5 text-rose-dusty shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-medium text-ivory">Invitation unavailable</p>
              <p className="text-xs text-rose-dusty mt-1 leading-relaxed">
                {error || validation?.message || 'This invitation link is no longer valid.'}
              </p>
            </div>
          </div>
          <Link to="/login" className="btn-secondary w-full">
            Go to sign in
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-md border border-hairline bg-obsidian p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.12em] text-sage">
              <CheckCircle2 className="w-4 h-4" />
              Valid private invitation
            </div>
            <p className="font-serif text-3xl text-ivory">{validation.spaceName}</p>
            <p className="text-sm text-ivory-muted">
              Invited by <span className="text-ivory font-medium">{validation.inviterName}</span>.
            </p>
            <p className="text-xs text-ivory-subtle">
              Expires {formatDateTime(validation.expiresAt)}
            </p>
          </div>

          {error && (
            <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
              {error}
            </div>
          )}

          {isAuthenticated ? (
            couple ? (
              <div className="space-y-3">
                <p className="text-xs text-ivory-muted leading-relaxed">
                  You are currently connected to <strong className="text-ivory">{couple.spaceName}</strong>.
                  Sign out to register a different account if this invitation is for someone else.
                </p>
                <Link to="/dashboard" className="btn-secondary w-full">
                  Return to your HideOUT
                </Link>
              </div>
            ) : (
              <button type="button" onClick={handleAccept} disabled={accepting} className="btn-primary w-full">
                {accepting ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
                {accepting ? 'Connecting…' : 'Accept & join this HideOUT'}
              </button>
            )
          ) : (
            <div className="space-y-3">
              <Link to={`/register?invite=${encodeURIComponent(token)}`} className="btn-primary w-full">
                <KeyRound className="w-4 h-4" />
                Create account & accept
              </Link>
              <Link to="/login" className="btn-secondary w-full">
                Sign in with an existing account
              </Link>
            </div>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
