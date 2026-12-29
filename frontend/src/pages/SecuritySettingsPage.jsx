import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader2, LogOut, Trash2, Download, ShieldAlert, Laptop } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { authService } from '../services/authService.js';
import { userService } from '../services/userService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, formatDateTime } from '../utils/formatters.js';

export default function SecuritySettingsPage() {
  const navigate = useNavigate();
  const { logoutAll, clearLocal } = useAuthStore();

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);

  const [exporting, setExporting] = useState(false);

  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    try {
      const data = await authService.listSessions();
      setSessions(data);
    } catch (err) {
      toast.error(extractApiError(err, 'Could not load active sessions.'));
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const handleRevokeSession = async (id) => {
    try {
      await authService.revokeSession(id);
      toast.info('Session revoked.');
      await loadSessions();
    } catch (err) {
      toast.error(extractApiError(err, 'Could not revoke session.'));
    }
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    toast.info('Signed out from all devices.');
    navigate('/login', { replace: true });
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    try {
      await authService.changePassword(currentPassword, newPassword);
      clearLocal();
      toast.success('Password updated. Please sign in again.');
      navigate('/login', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Could not change password.'));
    } finally {
      setChangingPassword(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const data = await userService.exportData();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `hideout-export-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Data export downloaded.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not export account data.'));
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleting(true);
    try {
      await userService.deleteAccount(deletePassword);
      clearLocal();
      toast.info('Your account has been permanently deleted.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(extractApiError(err, 'Could not delete account.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }} className="space-y-6 max-w-2xl">
      <PageHeader
        eyebrow="Settings"
        title="Security & sessions"
        description="Manage rotating refresh sessions, password credentials, data export, and account removal."
      />

      {/* Active Sessions */}
      <section className="sanctuary-panel p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-2xl font-semibold text-ivory">Active sessions</h2>
          <button type="button" onClick={handleLogoutAll} className="btn-secondary text-xs py-2 px-3 self-start">
            <LogOut className="w-3.5 h-3.5" />
            Sign out all devices
          </button>
        </div>

        {loadingSessions ? (
          <div className="py-6 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-rose-dusty" />
          </div>
        ) : sessions.length === 0 ? (
          <p className="text-sm text-ivory-subtle py-4">No active sessions found.</p>
        ) : (
          <div className="divide-y divide-hairline">
            {sessions.map((s) => (
              <div key={s.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <Laptop className="w-4 h-4 text-ivory-subtle mt-1 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ivory flex items-center gap-2">
                      <span className="truncate">{s.deviceName}</span>
                      {s.current && (
                        <span className="text-[10px] uppercase tracking-wider text-sage border border-sage/40 rounded px-1.5 py-0.5">
                          This device
                        </span>
                      )}
                    </p>
                    <p className="text-xs text-ivory-subtle mt-0.5">
                      Last active {formatDateTime(s.lastUsedAt)}
                      {s.ipAddress ? ` · ${s.ipAddress}` : ''}
                    </p>
                  </div>
                </div>
                {!s.current && (
                  <button
                    type="button"
                    onClick={() => handleRevokeSession(s.id)}
                    className="btn-ghost text-xs text-rose-dusty hover:bg-burgundy-subtle"
                  >
                    Revoke
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Change Password */}
      <form onSubmit={handleChangePassword} className="sanctuary-panel p-6 space-y-4">
        <h2 className="text-2xl font-semibold text-ivory">Change password</h2>
        <div>
          <label htmlFor="sec-cur-pw" className="sanctuary-label">Current password</label>
          <input
            id="sec-cur-pw"
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="sanctuary-input"
          />
        </div>
        <div>
          <label htmlFor="sec-new-pw" className="sanctuary-label">New password</label>
          <input
            id="sec-new-pw"
            type="password"
            required
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="At least 8 characters"
            className="sanctuary-input"
          />
        </div>
        <button type="submit" disabled={changingPassword} className="btn-primary">
          {changingPassword && <Loader2 className="w-4 h-4 animate-spin" />}
          Update password
        </button>
      </form>

      {/* Data Export */}
      <section className="sanctuary-panel p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-ivory">Export your data</h2>
          <p className="text-xs text-ivory-subtle mt-1">Download a JSON copy of your profile, privacy, and space metadata.</p>
        </div>
        <button type="button" onClick={handleExport} disabled={exporting} className="btn-secondary shrink-0">
          {exporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          Export JSON
        </button>
      </section>

      {/* Danger Zone */}
      <form onSubmit={handleDeleteAccount} className="rounded-lg border border-burgundy/60 bg-burgundy-subtle/50 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-rose-dusty shrink-0 mt-0.5" />
          <div>
            <h2 className="text-2xl font-semibold text-ivory">Delete account</h2>
            <p className="text-xs text-ivory-muted mt-1 leading-relaxed">
              This revokes all sessions, removes you from your HideOUT space, and permanently anonymizes your account details.
            </p>
          </div>
        </div>
        <div>
          <label htmlFor="sec-del-pw" className="sanctuary-label">Confirm with current password</label>
          <input
            id="sec-del-pw"
            type="password"
            required
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Enter password to confirm"
            className="sanctuary-input"
          />
        </div>
        <button type="submit" disabled={deleting} className="btn-danger">
          {deleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
          Permanently delete account
        </button>
      </form>
    </motion.div>
  );
}
