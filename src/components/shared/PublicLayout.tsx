'use client';

import { BookOpen, Clock, MapPin, Menu, X } from 'lucide-react';
import React, { useState } from 'react';
import { useBsbPlatform } from '../../context/BsbPlatformContext';
import Link, { useRouter } from '../../lib/router';
import { BsbLogo } from './BsbLogo';
import { ThemeToggle } from './ThemeToggle';

export type PublicNavKey =
  | 'beranda'
  | 'edukasi'
  | 'setor-plastik'
  | 'kunjungan'
  | 'panduan';

interface PublicNavbarProps {
  activeNav: PublicNavKey;
  onSelectHomeSection?: (id: 'beranda') => void;
}

export const PublicNavbar: React.FC<PublicNavbarProps> = ({
  activeNav,
  onSelectHomeSection,
}) => {
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { userProfile, demoMode } = useBsbPlatform();

  const handleOpenPortal = () => {
    if (userProfile?.role === 'admin' || userProfile?.role === 'sekretaris') {
      router.push('/admin');
      return;
    }
    if (userProfile?.role === 'perumahan' || demoMode === 'perumahan') {
      router.push('/perumahan');
      return;
    }
    if (userProfile?.role === 'pembeli' || demoMode === 'buyer') {
      router.push('/pembeli');
      return;
    }
    router.push('/masuk');
  };

  const handleBrandOrBerandaClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    closeMobile = false,
  ) => {
    if (closeMobile) setMobileMenuOpen(false);
    if (onSelectHomeSection) {
      e.preventDefault();
      onSelectHomeSection('beranda');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[var(--surface)] border-b border-[var(--border)]">
      <div className="mx-auto max-w-[1200px] px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <Link
          href="/"
          onClick={(e) => handleBrandOrBerandaClick(e)}
          className="flex items-center gap-2 sm:gap-2.5 font-display text-xs sm:text-base uppercase tracking-tight text-[var(--text-primary)] min-w-0"
        >
          <BsbLogo size="sm" />
          <span className="truncate">Bank Sampah Banjarnegara</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-2 shrink-0">
          <Link
            href="/"
            onClick={(e) => handleBrandOrBerandaClick(e)}
            className={activeNav === 'beranda' ? 'nav-box-item-active' : 'nav-box-item'}
          >
            Beranda
          </Link>
          <Link
            href="/edukasi"
            className={activeNav === 'edukasi' ? 'nav-box-item-active' : 'nav-box-item'}
          >
            Edukasi &amp; Game
          </Link>
          <Link
            href="/setor-plastik"
            className={
              activeNav === 'setor-plastik' ? 'nav-box-item-active' : 'nav-box-item'
            }
          >
            Setor Plastik
          </Link>
          <Link
            href="/kunjungan"
            className={activeNav === 'kunjungan' ? 'nav-box-item-active' : 'nav-box-item'}
          >
            Kunjungan
          </Link>
          <Link
            href="/panduan"
            className={activeNav === 'panduan' ? 'nav-box-item-active' : 'nav-box-item'}
          >
            <BookOpen className="w-3.5 h-3.5 mr-1.5 shrink-0" />
            <span>Buku Panduan</span>
          </Link>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={handleOpenPortal}
            className="px-2.5 sm:px-4 py-1.5 cprep-btn-primary text-[11px] sm:text-xs whitespace-nowrap shrink-0 cursor-pointer"
          >
            {userProfile ? 'Buka Portal →' : 'Portal Masuk →'}
          </button>
          <button
            type="button"
            aria-label={mobileMenuOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileMenuOpen}
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden p-1.5 cprep-btn-secondary cursor-pointer shrink-0"
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          aria-label="Navigasi Mobile"
          className="lg:hidden border-t border-[var(--border)] bg-[var(--surface)] px-4 py-3 flex flex-col gap-2 font-ui text-xs uppercase"
        >
          <Link
            href="/"
            onClick={(e) => handleBrandOrBerandaClick(e, true)}
            className={`${
              activeNav === 'beranda' ? 'nav-box-item-active' : 'nav-box-item'
            } w-full justify-start`}
          >
            Beranda
          </Link>
          <Link
            href="/edukasi"
            onClick={() => setMobileMenuOpen(false)}
            className={`${
              activeNav === 'edukasi' ? 'nav-box-item-active' : 'nav-box-item'
            } w-full justify-start`}
          >
            Edukasi &amp; Game
          </Link>
          <Link
            href="/setor-plastik"
            onClick={() => setMobileMenuOpen(false)}
            className={`${
              activeNav === 'setor-plastik' ? 'nav-box-item-active' : 'nav-box-item'
            } w-full justify-start`}
          >
            Setor Plastik
          </Link>
          <Link
            href="/kunjungan"
            onClick={() => setMobileMenuOpen(false)}
            className={`${
              activeNav === 'kunjungan' ? 'nav-box-item-active' : 'nav-box-item'
            } w-full justify-start`}
          >
            Kunjungan
          </Link>
          <Link
            href="/panduan"
            onClick={() => setMobileMenuOpen(false)}
            className={`${
              activeNav === 'panduan' ? 'nav-box-item-active' : 'nav-box-item'
            } w-full justify-start`}
          >
            <BookOpen className="w-3.5 h-3.5 mr-1.5 shrink-0" />
            <span>Buku Panduan</span>
          </Link>
        </nav>
      )}
    </header>
  );
};

interface PublicFooterProps {
  onSelectCatalog?: () => void;
}

export const PublicFooter: React.FC<PublicFooterProps> = ({ onSelectCatalog }) => {
  return (
    <footer className="bg-[var(--surface-inverted)] text-[var(--on-inverted)] border-t border-[var(--border)] py-12">
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 grid grid-cols-1 md:grid-cols-12 gap-8 text-xs sm:text-sm">
        <div className="md:col-span-5 space-y-2.5">
          <div className="flex items-center gap-3">
            <BsbLogo size="md" />
            <p className="font-display text-base sm:text-lg uppercase tracking-tight">
              Bank Sampah Banjarnegara (BSB)
            </p>
          </div>
          <p className="flex items-start gap-2 leading-relaxed text-white/85">
            <MapPin className="w-4 h-4 shrink-0 mt-0.5 text-[#FBBF24]" />
            <span>
              Workshop FASPOL &amp; Produksi Petasol: Desa Kasilib, Kecamatan
              Wanadadi, Kabupaten Banjarnegara, Jawa Tengah 53461
            </span>
          </p>
          <p className="flex items-center gap-2 font-ui text-xs text-white/80">
            <Clock className="w-4 h-4 shrink-0 text-[#FBBF24]" />
            <span>Senin – Sabtu, 08.00 – 16.00 WIB</span>
          </p>
        </div>

        <div className="md:col-span-4 space-y-2.5">
          <p className="font-ui text-xs font-bold uppercase tracking-[0.06em] text-[#FBBF24]">
            Layanan &amp; Navigasi Publik
          </p>
          <div className="flex flex-col gap-2 font-ui text-xs sm:text-[13px]">
            <Link
              href="/edukasi"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Edukasi Pilah Plastik &amp; Game FASPOL
            </Link>
            {onSelectCatalog ? (
              <button
                type="button"
                onClick={onSelectCatalog}
                className="underline hover:text-[#FBBF24] transition-colors cursor-pointer text-left w-fit"
              >
                Katalog Petasol, FASPOL &amp; LKPP
              </button>
            ) : (
              <Link
                href="/#katalog"
                className="underline hover:text-[#FBBF24] transition-colors w-fit"
              >
                Katalog Petasol, FASPOL &amp; LKPP
              </Link>
            )}
            <Link
              href="/setor-plastik"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Program Setoran Perumahan &amp; Tarif Plastik
            </Link>
            <Link
              href="/kunjungan"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Booking Kunjungan &amp; Cek Tiket
            </Link>
            <Link
              href="/panduan"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Buku Panduan Pengguna &amp; Role
            </Link>
          </div>
        </div>

        <div className="md:col-span-3 space-y-2.5">
          <p className="font-ui text-xs font-bold uppercase tracking-[0.06em] text-[#FBBF24]">
            Akses Portal Pengguna
          </p>
          <div className="flex flex-col gap-2 font-ui text-xs sm:text-[13px]">
            <Link
              href="/masuk?tab=buyer"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Portal Pembeli Petasol &amp; Produk →
            </Link>
            <Link
              href="/masuk?tab=perumahan"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Portal Pengelola Perumahan / BSU →
            </Link>
            <Link
              href="/masuk?tab=staff"
              className="underline hover:text-[#FBBF24] transition-colors w-fit"
            >
              Dashboard Admin &amp; Sekretaris BSB →
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
