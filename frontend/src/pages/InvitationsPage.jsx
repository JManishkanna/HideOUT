import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Copy, Check, KeyRound, Loader2, Trash2, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { invitationService } from '../services/invitationService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, formatDateTime } from '../utils/formatters.js';

const STATUS_BADGE = {
  PENDING: 'border-rose-dusty/40 text-rose-dusty bg-burgundy-subtle',
  ACCEPTED: 'border-sage/40 text-sage bg-sage-subtle',
  REVOKED: 'border-hairline text-ivory-subtle bg-obsidian',
  EXPIRED: 'border-hairline text-ivory-subtle bg-obsidian',
};

export default function InvitationsPage() {
  const { couple } = useAuthStore();
  const isFull = couple && couple.memberCount >= 2;

  const [invitations, setInvitations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inviteeEmail, setInviteeEmail] = useState('');
  const [expiresInHours, setExpiresInHours] = useState(72);
  const [creating, setCreating] = useState(false);
  const [createdResult, setCreatedResult] = useState(null);
  const [copiedField, setCopiedField] = useState('');
  const [error, setError] = useState('');

  const loadInvitations = useCallback(async () => {
    if (!couple) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const data = await invitationService.list();
      setInvitations(data);
    } catch (err) {
      setError(extractApiError(err, 'Could not load invitations.'));
    } finally {
      setLoading(false);
    }
  }, [couple]);

  useEffect(() => {
    loadInvitations();
  }, [loadInvitations]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    setError('');
    setCreating(true);
    try {
      const data = await invitationService.create({
        inviteeEmail: inviteeEmail.trim() || null,
        expiresInHours: Number(expiresInHours),
      });
      setCreatedResult(data);
      setInviteeEmail('');
      toast.success('Single-use invitation created. Copy and share it privately.');
      await loadInvitations();
    } catch (err) {
      setError(extractApiError(err, 'Could not create invitation.'));
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id) => {
    try {
      await invitationService.revoke(id);
      toast.info('Invitation revoked.');
      if (createdResult?.invitation?.id === id) {
        setCreatedResult(null);
      }
      await loadInvitations();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not revoke invitation.'));
    }
  };

  const handleCopy = async (value, label) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      toast.success(`${label} copied to clipboard.`);
      setTimeout(() => setCopiedField(''), 1800);
    } catch {
      toast.error('Clipboard permission denied. Please copy manually.');
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-6">
      <PageHeader
        eyebrow="Private Access"
        title="Partner invitation"
        description="Each link is single-use, hashed in PostgreSQL, and expires automatically. Generating a new link revokes any prior pending invitation."
      />

      {isFull ? (
        <div className="sanctuary-panel p-6 sm:p-8 flex items-start gap-4 border-sage/40">
          <ShieldCheck className="w-6 h-6 text-sage shrink-0 mt-0.5" />
          <div>
            <h2 className="text-2xl font-semibold text-ivory">Your HideOUT is complete (2 / 2)</h2>
            <p className="text-sm text-ivory-muted mt-1.5 leading-relaxed">
              Both seats are occupied. New invitations are permanently disabled so no third person can ever enter this space.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleGenerate} className="sanctuary-panel p-6 sm:p-7 space-y-4">
          <h2 className="text-2xl font-semibold text-ivory">Generate a one-time link</h2>
          {error && (
            <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="inv-email" className="sanctuary-label">Restrict to email (optional)</label>
              <input
                id="inv-email"
                type="email"
                value={inviteeEmail}
                onChange={(e) => setInviteeEmail(e.target.value)}
                placeholder="partner@example.com"
                className="sanctuary-input"
              />
            </div>
            <div>
              <label htmlFor="inv-ttl" className="sanctuary-label">Expires in</label>
              <select
                id="inv-ttl"
                value={expiresInHours}
                onChange={(e) => setExpiresInHours(e.target.value)}
                className="sanctuary-input"
              >
                <option value={24}>24 hours</option>
                <option value={48}>48 hours</option>
                <option value={72}>72 hours</option>
                <option value={168}>7 days</option>
              </select>
            </div>
          </div>

          <button type="submit" disabled={creating} className="btn-primary">
            {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <KeyRound className="w-4 h-4" />}
            {creating ? 'Generating…' : 'Generate invitation link'}
          </button>

          {createdResult && (
            <div className="mt-4 rounded-md border border-sage/40 bg-sage-subtle/60 p-4 space-y-3">
              <p className="text-xs font-medium uppercase tracking-[0.12em] text-sage">
                Share this link once — it won’t be shown again
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdResult.inviteUrl}
                  className="sanctuary-input font-mono text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(createdResult.inviteUrl, 'Invite link')}
                  className="btn-secondary shrink-0 text-xs"
                >
                  {copiedField === 'Invite link' ? <Check className="w-4 h-4 text-sage" /> : <Copy className="w-4 h-4" />}
                  Copy link
                </button>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  readOnly
                  value={createdResult.token}
                  className="sanctuary-input font-mono text-xs flex-1"
                />
                <button
                  type="button"
                  onClick={() => handleCopy(createdResult.token, 'Token')}
                  className="btn-ghost shrink-0 text-xs border border-hairline"
                >
                  {copiedField === 'Token' ? <Check className="w-4 h-4 text-sage" /> : <Copy className="w-4 h-4" />}
                  Copy token
                </button>
              </div>
            </div>
          )}
        </form>
      )}

      {/* Invitation History */}
      <div className="sanctuary-panel p-6">
        <h2 className="text-2xl font-semibold text-ivory mb-4">Invitation history</h2>
        {loading ? (
          <div className="py-8 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-rose-dusty" />
          </div>
        ) : invitations.length === 0 ? (
          <p className="text-sm text-ivory-subtle py-6 text-center">
            No invitations have been generated yet.
          </p>
        ) : (
          <div className="divide-y divide-hairline">
            {invitations.map((inv) => (
              <div key={inv.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`px-2 py-0.5 text-[11px] font-medium rounded border ${STATUS_BADGE[inv.status]}`}>
                      {inv.status}
                    </span>
                    <span className="font-mono text-xs text-ivory-muted">…{inv.tokenHint}</span>
                    {inv.inviteeEmail && (
                      <span className="text-xs text-ivory-subtle">{inv.inviteeEmail}</span>
                    )}
                  </div>
                  <p className="text-xs text-ivory-subtle mt-1">
                    Created {formatDateTime(inv.createdAt)} · Expires {formatDateTime(inv.expiresAt)}
                  </p>
                </div>

                {inv.status === 'PENDING' && (
                  <button
                    type="button"
                    onClick={() => handleRevoke(inv.id)}
                    className="btn-danger text-xs py-1.5 px-3 self-start sm:self-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}
