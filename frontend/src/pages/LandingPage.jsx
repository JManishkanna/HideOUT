import React from 'react';
import { Link, Navigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Lock, KeyRound, Users, ShieldCheck } from 'lucide-react';
import { BrandMark } from '../components/common/BrandMark.jsx';
import { ThemeMenuButton } from '../components/common/ThemeMenuButton.jsx';
import { useAuthStore } from '../store/useAuthStore.js';

const PILLARS = [
  {
    icon: Users,
    title: 'Strictly for two',
    text: 'Every space holds at most two active accounts. No feeds, no followers, no outside spectators.',
  },
  {
    icon: KeyRound,
    title: 'Single-use invitations',
    text: 'Invite your person with a cryptographically signed, expiring link hashed before it ever reaches the database.',
  },
  {
    icon: Lock,
    title: 'Rotating session security',
    text: 'Short-lived access tokens paired with refresh-token rotation and replay detection protect your private room.',
  },
  {
    icon: ShieldCheck,
    title: 'Consent by default',
    text: 'Presence, last-active timestamps, and consent-based location sharing remain firmly under each person’s own settings.',
  },
];

export default function LandingPage() {
  const { isAuthenticated, isBootstrapping } = useAuthStore();

  if (!isBootstrapping && isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className="min-h-screen bg-obsidian text-ivory flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-3">
        <BrandMark size="sm" />
        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeMenuButton align="right" label="Theme" />
          <Link to="/login" className="btn-ghost text-sm">
            Sign in
          </Link>
          <Link to="/register" className="btn-primary text-sm">
            Create space
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-6 pt-12 pb-20 sm:pt-20 sm:pb-28 grid lg:grid-cols-12 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: 'easeOut' }}
            className="lg:col-span-7"
          >
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-rose-dusty mb-5">
              Private couples sanctuary
            </p>
            <h1 className="text-5xl sm:text-6xl lg:text-7xl font-semibold text-ivory leading-[1.03]">
              Your world.
              <br />
              Your person.
              <br />
              <span className="italic text-rose-dusty">Your HideOUT.</span>
            </h1>
            <p className="text-base sm:text-lg text-ivory-muted mt-6 max-w-xl leading-relaxed">
              An invite-only place on the internet built exclusively for two people—quiet by design,
              protected at the core, and made to hold your conversations, shared nights, and milestones.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3.5">
              <Link to="/register" className="btn-primary px-6 py-3">
                Begin your private space
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="btn-secondary px-6 py-3">
                Enter existing HideOUT
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1, ease: 'easeOut' }}
            className="lg:col-span-5"
          >
            <div className="sanctuary-panel p-7 sm:p-8 border-hairline">
              <p className="text-[11px] uppercase tracking-[0.15em] text-ivory-subtle mb-5">
                How access works
              </p>
              <ol className="space-y-5">
                <li className="flex gap-4">
                  <span className="font-serif text-2xl text-rose-dusty leading-none w-7 shrink-0">01</span>
                  <div>
                    <p className="text-sm font-medium text-ivory">Open a private room</p>
                    <p className="text-xs text-ivory-subtle mt-1 leading-relaxed">
                      The first partner creates the account and names the shared space.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="font-serif text-2xl text-rose-dusty leading-none w-7 shrink-0">02</span>
                  <div>
                    <p className="text-sm font-medium text-ivory">Generate a one-time invitation</p>
                    <p className="text-xs text-ivory-subtle mt-1 leading-relaxed">
                      Share an expiring private link directly with your partner—optionally locked to their email.
                    </p>
                  </div>
                </li>
                <li className="flex gap-4">
                  <span className="font-serif text-2xl text-sage leading-none w-7 shrink-0">03</span>
                  <div>
                    <p className="text-sm font-medium text-ivory">Lock the door behind you</p>
                    <p className="text-xs text-ivory-subtle mt-1 leading-relaxed">
                      Once the second member accepts, invitations close permanently and no third person can join.
                    </p>
                  </div>
                </li>
              </ol>
            </div>
          </motion.div>
        </section>

        <section className="border-t border-hairline bg-surface/60">
          <div className="max-w-6xl mx-auto px-6 py-16 sm:py-20">
            <div className="max-w-xl mb-12">
              <p className="text-[11px] uppercase tracking-[0.16em] text-sage mb-2">Foundation</p>
              <h2 className="text-3xl sm:text-4xl font-semibold text-ivory">
                Quietly engineered for privacy.
              </h2>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {PILLARS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="border border-hairline bg-charcoal rounded-lg p-6">
                  <Icon className="w-5 h-5 text-rose-dusty mb-4" />
                  <h3 className="text-xl font-semibold text-ivory mb-2">{title}</h3>
                  <p className="text-xs text-ivory-muted leading-relaxed">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-hairline px-6 py-7">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-ivory-subtle">
          <span>HideOUT-connect — Not just another website. A place that belongs to two.</span>
          <Link to="/login" className="hover:text-ivory transition-colors">
            Member sign in
          </Link>
        </div>
      </footer>
    </div>
  );
}
