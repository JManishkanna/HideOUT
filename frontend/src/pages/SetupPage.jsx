import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Loader2, Save } from 'lucide-react';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { coupleService } from '../services/coupleService.js';
import { useAuthStore } from '../store/useAuthStore.js';
import { toast } from '../store/useToastStore.js';
import { extractApiError, getBrowserTimezone } from '../utils/formatters.js';

export default function SetupPage() {
  const { couple, setCouple } = useAuthStore();

  const [spaceName, setSpaceName] = useState(couple?.spaceName || '');
  const [relationshipStartDate, setRelationshipStartDate] = useState(couple?.relationshipStartDate || '');
  const [anniversaryDate, setAnniversaryDate] = useState(couple?.anniversaryDate || '');
  const [timezone, setTimezone] = useState(couple?.timezone || getBrowserTimezone());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (couple) {
      setSpaceName(couple.spaceName || '');
      setRelationshipStartDate(couple.relationshipStartDate || '');
      setAnniversaryDate(couple.anniversaryDate || '');
      setTimezone(couple.timezone || getBrowserTimezone());
    }
  }, [couple]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        spaceName: spaceName.trim(),
        relationshipStartDate: relationshipStartDate || null,
        anniversaryDate: anniversaryDate || null,
        timezone: timezone.trim() || 'UTC',
      };
      const updated = couple
        ? await coupleService.updateCouple(payload)
        : await coupleService.createCouple(payload);
      setCouple(updated);
      toast.success('Your HideOUT details have been saved.');
    } catch (err) {
      setError(extractApiError(err, 'Unable to save space details.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
      <PageHeader
        eyebrow="Our Space"
        title={couple ? 'Configure your HideOUT' : 'Create your HideOUT'}
        description="Personalize your shared space name, relationship dates, and timezone used for anniversary countdowns."
      />

      <form onSubmit={handleSubmit} className="sanctuary-panel p-6 sm:p-8 max-w-2xl space-y-5">
        {error && (
          <div role="alert" className="rounded-md border border-burgundy bg-burgundy-subtle px-3.5 py-2.5 text-sm text-rose-dusty">
            {error}
          </div>
        )}

        <div>
          <label htmlFor="space-name" className="sanctuary-label">Space name</label>
          <input
            id="space-name"
            type="text"
            required
            minLength={2}
            maxLength={100}
            value={spaceName}
            onChange={(e) => setSpaceName(e.target.value)}
            placeholder="e.g., Midnight Sanctuary"
            className="sanctuary-input"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="start-date" className="sanctuary-label">Relationship start date</label>
            <input
              id="start-date"
              type="date"
              value={relationshipStartDate}
              onChange={(e) => setRelationshipStartDate(e.target.value)}
              className="sanctuary-input"
            />
          </div>

          <div>
            <label htmlFor="anniv-date" className="sanctuary-label">Anniversary date</label>
            <input
              id="anniv-date"
              type="date"
              value={anniversaryDate}
              onChange={(e) => setAnniversaryDate(e.target.value)}
              className="sanctuary-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="space-tz" className="sanctuary-label">Space timezone (IANA)</label>
          <input
            id="space-tz"
            type="text"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="e.g., UTC, America/New_York, Asia/Kolkata"
            className="sanctuary-input"
          />
          <p className="text-xs text-ivory-subtle mt-1.5">
            Used to calculate accurate days-together and anniversary dates for your shared dashboard.
          </p>
        </div>

        <div className="pt-2">
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving ? 'Saving…' : couple ? 'Save space details' : 'Create space'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
