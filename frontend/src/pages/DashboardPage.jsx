import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  CalendarHeart,
  MailPlus,
  UserCheck,
  Shield,
  Clock,
  ArrowUpRight,
  MessageSquare,
  Gamepad2,
  MapPin,
  Sparkles,
  Video,
  Lock,
} from 'lucide-react';
import { Avatar } from '../components/common/Avatar.jsx';
import { PageHeader } from '../components/common/PageHeader.jsx';
import { useAuthStore } from '../store/useAuthStore.js';
import { formatDate, formatRelativeTime } from '../utils/formatters.js';

const UPCOMING_PHASES = [
  {
    phase: 'Phase 3',
    icon: Gamepad2,
    title: 'Multiplayer Game Lounge',
    detail: 'Chess, Ludo, UNO Classic/Flip/All Wild, Tic-Tac-Toe, Connect Four & couple games.',
  },
  {
    phase: 'Phase 4',
    icon: Video,
    title: 'Meet & Watch Together',
    detail: 'Google Meet OAuth, synchronized viewing & playlists.',
  },
  {
    phase: 'Phase 5',
    icon: Sparkles,
    title: 'Our Space Archive',
    detail: 'Memories gallery, Love Letters, Time Capsule, Daily Questions, Mood & Bucket List.',
  },
];

export default function DashboardPage() {
  const { user, couple, refreshProfile } = useAuthStore();
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    setRefreshing(true);
    refreshProfile()
      .catch(() => {})
      .finally(() => setRefreshing(false));
  }, [refreshProfile]);

  const members = couple?.members || [];
  const selfMember = members.find((m) => m.isSelf);
  const partnerMember = members.find((m) => !m.isSelf);
  const isWaitingForPartner = !couple || couple.memberCount < 2;

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className="space-y-7"
    >
      <PageHeader
        eyebrow={couple?.spaceName || 'Private Sanctuary'}
        title={`Good evening, ${user?.displayName || 'friend'}`}
        description={
          isWaitingForPartner
            ? 'Your private space is open and waiting for your partner to join via your one-time invitation.'
            : `Connected with ${partnerMember?.displayName || 'your partner'} — two members, completely private.`
        }
        action={
          <Link to={isWaitingForPartner ? '/invitations' : '/setup'} className="btn-primary text-sm">
            {isWaitingForPartner ? (
              <>
                <MailPlus className="w-4 h-4" />
                Invite partner
              </>
            ) : (
              <>
                <CalendarHeart className="w-4 h-4" />
                Space settings
              </>
            )}
          </Link>
        }
      />

      {/* Invite Banner when awaiting second member */}
      {isWaitingForPartner && (
        <div className="rounded-lg border border-burgundy/60 bg-burgundy-subtle p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex gap-3.5 items-start">
            <Lock className="w-5 h-5 text-rose-dusty shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xl font-semibold text-ivory">One seat remains in your HideOUT</h2>
              <p className="text-sm text-ivory-muted mt-1 leading-relaxed">
                Generate a single-use expiring link to connect your partner. Once they accept, this space locks permanently to both of you.
              </p>
            </div>
          </div>
          <Link to="/invitations" className="btn-secondary shrink-0 text-sm">
            Manage invitation
          </Link>
        </div>
      )}

      {/* Key Couple Metrics & Presence */}
      <div className="grid md:grid-cols-3 gap-5">
        {/* Both Members Presence */}
        <div className="sanctuary-panel p-5 md:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-semibold text-ivory">Who’s here</h2>
            <span className="text-xs text-ivory-subtle">
              {refreshing ? 'Syncing…' : `${couple?.memberCount || 1} / 2 connected`}
            </span>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            {/* Self */}
            <div className="rounded-md border border-hairline bg-obsidian p-4 flex items-center gap-3.5">
              <Avatar
                name={selfMember?.displayName || user?.displayName}
                url={selfMember?.avatarUrl || user?.avatarUrl}
                online={true}
                accent="rose"
              />
              <div className="min-w-0">
                <p className="text-sm font-medium text-ivory truncate">
                  {selfMember?.displayName || user?.displayName}{' '}
                  <span className="text-xs text-ivory-subtle font-normal">(You)</span>
                </p>
                <p className="text-xs text-sage mt-0.5">Active now</p>
              </div>
            </div>

            {/* Partner */}
            {partnerMember ? (
              <div className="rounded-md border border-hairline bg-obsidian p-4 flex items-center gap-3.5">
                <Avatar
                  name={partnerMember.displayName}
                  url={partnerMember.avatarUrl}
                  online={partnerMember.online}
                  accent="sage"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ivory truncate">{partnerMember.displayName}</p>
                  <p className="text-xs text-ivory-subtle mt-0.5">
                    {partnerMember.online
                      ? 'Online now'
                      : partnerMember.showLastActive
                        ? `Last active ${formatRelativeTime(partnerMember.lastActiveAt)}`
                        : 'Last active hidden by privacy'}
                  </p>
                </div>
              </div>
            ) : (
              <Link
                to="/invitations"
                className="rounded-md border border-dashed border-hairline bg-obsidian/60 p-4 flex items-center gap-3.5 hover:border-rose-dusty/60 transition-colors"
              >
                <div className="w-11 h-11 rounded-full border border-hairline flex items-center justify-center text-ivory-subtle">
                  <MailPlus className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-ivory">Waiting for your person</p>
                  <p className="text-xs text-rose-dusty mt-0.5">Create an invitation link →</p>
                </div>
              </Link>
            )}
          </div>
        </div>

        {/* Days Together & Anniversary */}
        <div className="sanctuary-panel p-5 flex flex-col justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-ivory-subtle mb-2">
              Days together
            </p>
            {couple?.daysTogether != null ? (
              <p className="font-serif text-5xl font-semibold text-ivory">{couple.daysTogether}</p>
            ) : (
              <p className="text-sm text-ivory-muted mt-1">
                Add your relationship start date to begin your counter.
              </p>
            )}
          </div>

          <div className="mt-5 pt-4 border-t border-hairline">
            {couple?.daysUntilAnniversary != null ? (
              <div className="flex items-center justify-between text-xs">
                <span className="text-ivory-subtle flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-rose-dusty" />
                  Next anniversary
                </span>
                <span className="text-ivory font-medium">
                  {couple.daysUntilAnniversary === 0
                    ? 'Today'
                    : `In ${couple.daysUntilAnniversary}d`}
                </span>
              </div>
            ) : (
              <Link to="/setup" className="text-xs text-rose-dusty hover:text-ivory inline-flex items-center gap-1">
                Set important dates <ArrowUpRight className="w-3.5 h-3.5" />
              </Link>
            )}
            {couple?.nextAnniversaryDate && (
              <p className="text-[11px] text-ivory-subtle mt-1">
                {formatDate(couple.nextAnniversaryDate)}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Quick Working Actions */}
      <section>
        <h2 className="text-2xl font-semibold text-ivory mb-4">Quick actions</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/chat" className="sanctuary-panel p-4 hover:border-rose-dusty/50 transition-colors">
            <MessageSquare className="w-5 h-5 text-rose-dusty mb-3" />
            <p className="text-sm font-medium text-ivory">Private chat</p>
            <p className="text-xs text-ivory-subtle mt-1">Messages and consent-based live location</p>
          </Link>
          <Link to="/setup" className="sanctuary-panel p-4 hover:border-rose-dusty/50 transition-colors">
            <CalendarHeart className="w-5 h-5 text-rose-dusty mb-3" />
            <p className="text-sm font-medium text-ivory">Update dates & space</p>
            <p className="text-xs text-ivory-subtle mt-1">Name, start date & anniversary</p>
          </Link>
          <Link to="/invitations" className="sanctuary-panel p-4 hover:border-rose-dusty/50 transition-colors">
            <MailPlus className="w-5 h-5 text-rose-dusty mb-3" />
            <p className="text-sm font-medium text-ivory">Invitation link</p>
            <p className="text-xs text-ivory-subtle mt-1">
              {isWaitingForPartner ? 'Generate & share access' : 'View accepted invite status'}
            </p>
          </Link>
          <Link to="/profile" className="sanctuary-panel p-4 hover:border-sage/50 transition-colors">
            <UserCheck className="w-5 h-5 text-sage mb-3" />
            <p className="text-sm font-medium text-ivory">Edit profile</p>
            <p className="text-xs text-ivory-subtle mt-1">Display name, bio & timezone</p>
          </Link>
          <Link to="/settings/privacy" className="sanctuary-panel p-4 hover:border-sage/50 transition-colors">
            <Shield className="w-5 h-5 text-sage mb-3" />
            <p className="text-sm font-medium text-ivory">Privacy controls</p>
            <p className="text-xs text-ivory-subtle mt-1">Presence, receipts & opt-ins</p>
          </Link>
        </div>
      </section>

      {/* Honest Build Roadmap */}
      <section className="sanctuary-panel-subtle p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
          <div>
            <p className="text-[11px] uppercase tracking-[0.14em] text-ivory-subtle">Build progress</p>
            <h2 className="text-2xl font-semibold text-ivory mt-1">Phase 1 foundation is live</h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-sage">
            <MapPin className="w-3.5 h-3.5" />
            No mock data or placeholder links
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          {UPCOMING_PHASES.map(({ phase, icon: Icon, title, detail }) => (
            <div key={phase} className="rounded-md border border-hairline bg-obsidian/70 p-4 flex gap-3.5">
              <Icon className="w-4 h-4 text-ivory-subtle shrink-0 mt-1" />
              <div>
                <p className="text-[11px] uppercase tracking-[0.12em] text-rose-dusty">{phase} — Planned</p>
                <p className="text-sm font-medium text-ivory mt-0.5">{title}</p>
                <p className="text-xs text-ivory-subtle mt-1 leading-relaxed">{detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </motion.div>
  );
}
