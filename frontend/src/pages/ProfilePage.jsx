import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Save } from 'lucide-react';
import { Avatar } from '../components/common/Avatar.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { userService } from '../services/userService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, getBrowserTimezone } from '../utils/formatters.js';

export default function ProfilePage() {
  const { user, setUser, refreshProfile } = useAuthStore();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || '');
  const [timezone, setTimezone] = useState(user?.timezone || getBrowserTimezone());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (user) {
      setDisplayName(user.displayName || '');
      setBio(user.bio || '');
      setAvatarUrl(user.avatarUrl || '');
      setTimezone(user.timezone || getBrowserTimezone());
    }
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const updated = await userService.updateMe({
        displayName: displayName.trim(),
        bio: bio.trim() || null,
        avatarUrl: avatarUrl.trim() || null,
        timezone: timezone.trim() || 'UTC',
      });
      setUser(updated);
      await refreshProfile().catch(() => {});
      toast.success('Profile updated.');
    } catch (err) {
      setError(extractApiError(err, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        eyebrow="Identity"
        title="Your profile"
        description="Only visible inside your connected HideOUT space."
      />

      <form onSubmit={handleSubmit} className="sanctuary-panel p-6 sm:p-8 max-w-2xl space-y-5">
        <div className="flex items-center gap-4 pb-5 border-b border-hairline">
          <Avatar name={displayName || user?.displayName} url={avatarUrl || user?.avatarUrl} size="lg" accent="rose" />
          <div className="min-w-0">
            <p className="font-serif text-2xl text-ivory truncate">{displayName || user?.displayName}</p>
            <p className="text-xs text-ivory-subtle truncate">{user?.email}</p>
          </div>
        </div>

        {error && (
          <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="prof-name" className="sanctuary-label">Display name</label>
          <input
            id="prof-name"
            type="text"
            required
            minLength={2}
            maxLength={80}
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className="sanctuary-input"
          />
        </div>

        <div>
          <label htmlFor="prof-bio" className="sanctuary-label">Short bio</label>
          <textarea
            id="prof-bio"
            rows={3}
            maxLength={320}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="A note or favorite quote for your person…"
            className="sanctuary-input resize-none"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-avatar" className="sanctuary-label">Avatar image URL (optional)</label>
            <input
              id="prof-avatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://…"
              className="sanctuary-input"
            />
          </div>
          <div>
            <label htmlFor="prof-tz" className="sanctuary-label">Timezone</label>
            <input
              id="prof-tz"
              type="text"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="sanctuary-input"
            />
          </div>
        </div>

        <div className="pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
