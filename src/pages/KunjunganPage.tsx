'use client';

import { ArrowLeft } from 'lucide-react';
import React from 'react';
import { VisitBookingForm } from '../components/phase1/VisitBookingForm';
import { PublicFooter, PublicNavbar } from '../components/shared/PublicLayout';
import Link from '../lib/router';

export default function KunjunganPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      <PublicNavbar activeNav="kunjungan" />

      <main className="flex-1">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 font-ui font-semibold text-xs uppercase tracking-[0.04em] raw-link"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda BSB</span>
            </Link>
            <Link
              href="/edukasi"
              className="font-ui text-xs font-semibold uppercase tracking-[0.04em] text-[var(--accent-text)] hover:underline"
            >
              Buka Materi Edukasi &amp; FASPOL →
            </Link>
          </div>
        </div>

        <VisitBookingForm />
      </main>

      <PublicFooter />
    </div>
  );
}
