'use client';

import { ArrowLeft, ArrowRight, Home } from 'lucide-react';
import React from 'react';
import { PublicFooter, PublicNavbar } from '../components/shared/PublicLayout';
import { HOUSING_MATERIAL_RATES } from '../data/bsbInitialData';
import Link from '../lib/router';
import { formatRupiah } from '../lib/validators';

export default function SetorPlastikPage() {
  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      <PublicNavbar activeNav="setor-plastik" />

      <main className="flex-1">
        <section className="py-12 md:py-16 border-b border-[var(--border)] bg-[var(--bg)]">
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6 space-y-8">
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
                Pelajari Panduan Pilah Plastik →
              </Link>
            </div>

            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="max-w-2xl">
                <p className="font-ui text-xs uppercase tracking-[0.08em] font-semibold text-[var(--accent-text)] mb-2">
                  Layanan Nasabah Perumahan, BSU &amp; RT/RW Banjarnegara
                </p>
                <h1 className="font-display text-3xl sm:text-5xl text-[var(--text-primary)] leading-[1.05] uppercase text-balance">
                  Setor Plastik Terpilah &amp; Tarif Resmi
                </h1>
                <p className="text-sm sm:text-base text-[var(--text-muted)] mt-3 leading-relaxed">
                  Pengurus Bank Sampah Unit (BSU), perumahan, maupun RT/RW di Kabupaten
                  Banjarnegara dapat mengajukan penjemputan armada BSB atau mengantar
                  karung terpilah langsung ke Workshop Kasilib dengan tarif acuan resmi.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
                <Link
                  href="/masuk?tab=perumahan"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 cprep-btn-primary text-xs text-center sm:whitespace-nowrap"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>Masuk Portal Perumahan / BSU</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(HOUSING_MATERIAL_RATES).map(([key, info]) => (
                <div
                  key={key}
                  className="cprep-card p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`px-2.5 py-0.5 font-ui font-semibold text-[11px] uppercase tracking-[0.04em] ${
                          info.faspolCompatible ? 'ds-status-ok' : 'ds-status-warn'
                        }`}
                      >
                        {info.faspolCompatible ? 'FASPOL' : 'Daur Ulang'}
                      </span>
                      <span className="font-mono text-lg font-bold text-[var(--accent-text)] tabular-nums">
                        {formatRupiah(info.ratePerKg)}/kg
                      </span>
                    </div>
                    <h2 className="font-display text-base sm:text-lg text-[var(--text-primary)] pt-1">
                      {info.label}
                    </h2>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] pt-2.5 border-t border-[var(--border)]">
                    {info.faspolCompatible
                      ? 'Diproses di reaktor pirolisis BSB menjadi bahan bakar Petasol.'
                      : 'Disalurkan ke mitra industri daur ulang mekanik terpisah dari reaktor.'}
                  </p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 cprep-surface-strong">
                <p className="font-ui text-xs uppercase font-bold tracking-[0.04em] text-[var(--accent-text)] mb-1">
                  Langkah <span className="font-mono tabular-nums">01</span>
                </p>
                <h3 className="font-display text-base text-[var(--text-primary)] uppercase">
                  Pilah Kering per Fraksi
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                  Pisahkan PP/HDPE/PE dari PET dan PVC agar kadar air tetap di bawah 5%.
                </p>
              </div>
              <div className="p-5 cprep-surface-strong">
                <p className="font-ui text-xs uppercase font-bold tracking-[0.04em] text-[var(--accent-text)] mb-1">
                  Langkah <span className="font-mono tabular-nums">02</span>
                </p>
                <h3 className="font-display text-base text-[var(--text-primary)] uppercase">
                  Ajukan Jemput / Antar
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                  Tentukan titik posko BSU pada peta Banjarnegara dan jadwal armada BSB.
                </p>
              </div>
              <div className="p-5 cprep-surface-strong">
                <p className="font-ui text-xs uppercase font-bold tracking-[0.04em] text-[var(--accent-text)] mb-1">
                  Langkah <span className="font-mono tabular-nums">03</span>
                </p>
                <h3 className="font-display text-base text-[var(--text-primary)] uppercase">
                  Timbang Aktual &amp; Insentif
                </h3>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-relaxed">
                  Timbangan diverifikasi staf BSB dan insentif dikirim transparan ke unit.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
