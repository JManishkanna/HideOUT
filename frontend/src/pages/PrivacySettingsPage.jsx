import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Save } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { ToggleRow } from '../components/common/ToggleRow.jsx';
import { userService } from '../services/userService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError } from '../utils/formatters.js';

export default function PrivacySettingsPage() {
  const { refreshProfile } = useAuthStore();
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    userService
      .getPrivacy()
      .then((data) => setSettings(data))
      .catch((err) => toast.error(extractApiError(err, 'Could not load privacy settings.')))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      const updated = await userService.updatePrivacy(settings);
      setSettings(updated);
      await refreshProfile().catch(() => {});
      toast.success('Privacy settings saved.');
    } catch (err) {
      toast.error(extractApiError(err, 'Could not save privacy settings.'));
    } finally {
      setSaving(false);
    }
  };

  const updateKey = (key) => (value) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        eyebrow="Settings"
        title="Privacy controls"
        description="Every visibility option belongs strictly to you. Location sharing stays disabled by default until you explicitly opt in."
      />

      <div className="sanctuary-panel p-6 sm:p-8 max-w-2xl">
        {loading || !settings ? (
          <div className="py-10 flex justify-center">
            <Loader2 className="w-5 h-5 animate-spin text-rose-dusty" />
          </div>
        ) : (
          <>
            <div>
              <ToggleRow
                label="Show online status"
                description="Let your partner see a subtle green indicator when you have HideOUT open."
                checked={settings.showOnlineStatus}
                onChange={updateKey('showOnlineStatus')}
              />
              <ToggleRow
                label="Show last active time"
                description="Display when you were last active on the shared dashboard."
                checked={settings.showLastActive}
                onChange={updateKey('showLastActive')}
              />
              <ToggleRow
                label="Send read receipts"
                description="Read receipts are reserved for the upcoming real-time chat enhancements."
                checked={settings.showReadReceipts}
                onChange={updateKey('showReadReceipts')}
              />
              <ToggleRow
                label="Show typing indicator"
                description="Typing indicators are reserved for the upcoming real-time chat enhancements."
                checked={settings.showTypingIndicator}
                onChange={updateKey('showTypingIndicator')}
              />
              <ToggleRow
                label="Allow mood sharing"
                description="Opt in to voluntarily sharing moods in Our Space (Phase 5)."
                checked={settings.allowMoodSharing}
                onChange={updateKey('allowMoodSharing')}
              />
              <ToggleRow
                label="Consent to location sharing feature"
                description="Disabled by default. Consent only allows you to choose when to start a time-limited share; it never starts tracking by itself."
                checked={settings.locationSharingOptIn}
                onChange={updateKey('locationSharingOptIn')}
              />
            </div>

            <div className="pt-6">
              <button type="button" onClick={handleSave} disabled={saving} className="btn-primary">
                {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                {saving ? 'Saving…' : 'Save privacy settings'}
              </button>
            </div>
          </>
        )}
      </div>
    </motion.div>
  );
}
