'use client';

import { ArrowRight, Gamepad2 } from 'lucide-react';
import React from 'react';
import { HeroProfile } from '../components/phase1/HeroProfile';
import { ReplicaPartnerCatalog } from '../components/phase1/ReplicaPartnerCatalog';
import { PublicFooter, PublicNavbar } from '../components/shared/PublicLayout';
import { useBsbPlatform } from '../context/BsbPlatformContext';
import Link, { useRouter } from '../lib/router';

export default function PublicHomePage() {
  const router = useRouter();
  const {
    products,
    partners,
    metrics,
    heroSlides,
    userProfile,
    demoMode,
    setPreselectedProductId,
  } = useBsbPlatform();

  const scrollToSection = (id: 'beranda' | 'katalog') => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleOrderProduct = (productId: string) => {
    setPreselectedProductId(productId);
    if (userProfile?.role === 'pembeli' || demoMode === 'buyer') {
      router.push('/pembeli');
      return;
    }
    router.push(`/masuk?tab=buyer&product=${encodeURIComponent(productId)}`);
  };

  return (
    <div className="min-h-[100dvh] flex flex-col bg-[var(--bg)] text-[var(--text-primary)]">
      <PublicNavbar
        activeNav="beranda"
        onSelectHomeSection={scrollToSection}
      />

      <main className="flex-1">
        <HeroProfile metrics={metrics} slides={heroSlides} />

        {/* Deep Forest Contrast Edukasi Section (#133828 surface / #FFFFFF text) */}
        <section
          id="edukasi"
          className="py-16 border-b border-[var(--border)] bg-[var(--surface-inverted)] text-[var(--on-inverted)]"
        >
          <div className="mx-auto max-w-[1200px] px-4 sm:px-6">
            <div className="border border-white/20 rounded-xl bg-white/[0.03] p-6 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-4">
                <p className="font-ui text-xs uppercase tracking-[0.08em] font-semibold text-[#FBBF24]">
                  [ 01 ] Edukasi Sirkular &amp; Simulator Interaktif
                </p>
                <h2 className="font-display text-3xl sm:text-5xl leading-[1.05] uppercase text-balance">
                  Uji Pemahaman Pilah Plastik &amp; Reaktor FASPOL
                </h2>
                <p className="text-sm sm:text-base leading-[1.6] max-w-2xl text-white/85">
                  Pilah fraksi PP, HDPE, PE vs PET, PVC, dan organik dalam mini-game
                  interaktif beserta detail bacaan bahasa sederhana, glosarium istilah
                  teknis, dan simulator Petasol Cetane Number 54 hasil riset BRIN &amp;
                  Baperlitbang.
                </p>
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <Link
                    href="/edukasi"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 rounded-md bg-[var(--accent)] text-white border border-white/20 font-ui text-xs font-semibold uppercase tracking-[0.06em] hover:bg-[var(--accent-hover)] transition-colors text-center sm:whitespace-nowrap"
                  >
                    <Gamepad2 className="w-4 h-4 shrink-0" />
                    <span>Masuk Halaman Edukasi &amp; Game</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                  <Link
                    href="/edukasi?tab=encyclopedia"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3.5 rounded-md bg-white/10 text-white border border-white/30 font-ui text-xs font-semibold uppercase tracking-[0.06em] hover:bg-white/20 transition-colors text-center sm:whitespace-nowrap"
                  >
                    <span>Baca Panduan PP, HDPE &amp; Istilah</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 gap-4">
                <Link
                  href="/edukasi"
                  className="p-5 rounded-lg border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] hover:border-[#FBBF24]/70 transition-colors block"
                >
                  <p className="font-ui text-xs uppercase font-semibold tracking-[0.05em] text-[#FBBF24] mb-1">
                    Modul A · Mini-Game &amp; Bacaan
                  </p>
                  <h3 className="font-display text-lg uppercase">
                    Mini-Game &amp; Detail Polimer
                  </h3>
                  <p className="text-xs sm:text-sm mt-1.5 leading-relaxed text-white/80">
                    Tantangan FASPOL vs Non-FASPOL dilengkapi petunjuk pemula dan
                    artikel lengkap PP, HDPE, LDPE, PET, serta PVC.
                  </p>
                </Link>

                <Link
                  href="/edukasi?tab=glossary"
                  className="p-5 rounded-lg border border-white/20 bg-white/[0.04] hover:bg-white/[0.1] hover:border-[#FBBF24]/70 transition-colors block"
                >
                  <p className="font-ui text-xs uppercase font-semibold tracking-[0.05em] text-[#FBBF24] mb-1">
                    Modul B · Simulator &amp; Kamus
                  </p>
                  <h3 className="font-display text-lg uppercase">
                    Simulator FASPOL &amp; Glosarium
                  </h3>
                  <p className="text-xs sm:text-sm mt-1.5 leading-relaxed text-white/80">
                    Simulasi 4 tahap Pirolisis 420–480°C beserta kamus sederhana
                    untuk memahami istilah teknis seperti CN 54 dan Kondensor.
                  </p>
                </Link>
              </div>
            </div>
          </div>
        </section>

        <ReplicaPartnerCatalog
          products={products}
          partners={partners}
          onOrderProduct={handleOrderProduct}
        />
      </main>

      <PublicFooter onSelectCatalog={() => scrollToSection('katalog')} />
    </div>
  );
}
