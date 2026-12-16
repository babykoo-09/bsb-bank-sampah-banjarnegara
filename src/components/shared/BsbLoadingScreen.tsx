'use client';

import { motion } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { BsbLogo } from './BsbLogo';

interface BsbLoadingScreenProps {
  title?: string;
  subtitle?: string;
  statusText?: string;
  durationMs?: number;
  onSkip?: () => void;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useDashboardIntroGate(
  ready: boolean,
  durationMs = 1150,
): boolean {
  const [minDelayPassed, setMinDelayPassed] = useState<boolean>(() =>
    prefersReducedMotion(),
  );

  useEffect(() => {
    if (prefersReducedMotion()) {
      setMinDelayPassed(true);
      return;
    }
    setMinDelayPassed(false);
    const timer = window.setTimeout(() => {
      setMinDelayPassed(true);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [durationMs]);

  return ready && minDelayPassed;
}

export const BsbLoadingScreen: React.FC<BsbLoadingScreenProps> = ({
  title = 'Bank Sampah Banjarnegara',
  subtitle = 'Desa Kasilib · Kec. Wanadadi · Kab. Banjarnegara',
  statusText = 'Menyiapkan data & ruang kerja BSB...',
  durationMs = 1150,
  onSkip,
}) => {
  const reduced = prefersReducedMotion();
  const animSeconds = reduced ? 0.05 : Math.max(0.65, durationMs / 1000);

  return (
    <div
      role="status"
      aria-live="polite"
      className="min-h-[100dvh] w-full bg-[var(--bg)] text-[var(--text-primary)] flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden"
    >
      <motion.div
        initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={reduced ? { opacity: 0 } : { opacity: 0, y: -10, scale: 0.98 }}
        transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-md cprep-card-elevated p-6 sm:p-8 flex flex-col items-center text-center gap-5"
      >
        <motion.div
          initial={reduced ? { scale: 1 } : { scale: 0.88, opacity: 0 }}
          animate={
            reduced
              ? { scale: 1, opacity: 1 }
              : { scale: [0.88, 1.03, 1], opacity: 1 }
          }
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="py-1"
        >
          <BsbLogo size="splash" />
        </motion.div>

        <div className="space-y-1.5">
          <h1 className="font-display text-lg sm:text-xl font-bold uppercase tracking-tight text-[var(--text-primary)] text-balance">
            {title}
          </h1>
          <p className="font-ui text-xs text-[var(--text-muted)]">
            {subtitle}
          </p>
        </div>

        <div className="w-full space-y-2 pt-1">
          <div className="w-full h-2 rounded-full bg-[var(--surface-strong)] border border-[var(--border)] overflow-hidden">
            <motion.div
              initial={{ scaleX: reduced ? 1 : 0.08 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: animSeconds, ease: [0.22, 1, 0.36, 1] }}
              style={{ transformOrigin: 'left center' }}
              className="h-full w-full bg-[var(--accent)] rounded-full"
            />
          </div>
          <p className="font-ui text-xs font-medium text-[var(--accent-text)]">
            {statusText}
          </p>
        </div>

        {onSkip && (
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-ui text-[var(--text-muted)] hover:text-[var(--text-primary)] underline underline-offset-4 cursor-pointer transition-colors"
          >
            Lewati animasi
          </button>
        )}
      </motion.div>
    </div>
  );
};
