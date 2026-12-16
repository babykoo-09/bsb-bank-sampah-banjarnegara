import { AnimatePresence, motion } from 'motion/react';
import React, { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  BsbLoadingScreen,
  prefersReducedMotion,
} from './components/shared/BsbLoadingScreen';
import { BsbPlatformProvider } from './context/BsbPlatformContext';
import { ThemeProvider } from './context/ThemeContext';
import { RouterProvider, usePathname } from './lib/router';
import AdminPage from './pages/AdminPage';
import BuyerPortalPage from './pages/BuyerPortalPage';
import EdukasiPage from './pages/EdukasiPage';
import PublicHomePage from './pages/HomePage';
import KunjunganPage from './pages/KunjunganPage';
import MasukPortalPage from './pages/MasukPage';
import PanduanPage from './pages/PanduanPage';
import PerumahanPage from './pages/PerumahanPage';
import SetorPlastikPage from './pages/SetorPlastikPage';
import WorkerFormPublicPage from './pages/WorkerFormPublicPage';

const DASHBOARD_PATHS = new Set(['/admin', '/perumahan', '/pembeli']);

function ActiveRouteView() {
  const pathname = usePathname();
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');

  if (normalized === '/edukasi') return <EdukasiPage />;
  if (normalized === '/setor-plastik') return <SetorPlastikPage />;
  if (normalized === '/kunjungan') return <KunjunganPage />;
  if (normalized === '/panduan') return <PanduanPage />;
  if (normalized === '/masuk') return <MasukPortalPage />;
  if (normalized === '/pembeli') return <BuyerPortalPage />;
  if (normalized === '/perumahan') return <PerumahanPage />;
  if (normalized === '/admin') return <AdminPage />;
  if (normalized === '/form-pekerja-bsb') return <WorkerFormPublicPage />;
  return <PublicHomePage />;
}

function AppShell() {
  const pathname = usePathname();
  const normalized = pathname === '/' ? '/' : pathname.replace(/\/+$/, '');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (prefersReducedMotion()) return false;
    if (DASHBOARD_PATHS.has(normalized)) return false;
    return sessionStorage.getItem('bsb_splash_seen') !== '1';
  });

  useEffect(() => {
    if (!showSplash) return;
    const timer = window.setTimeout(() => {
      sessionStorage.setItem('bsb_splash_seen', '1');
      setShowSplash(false);
    }, 950);
    return () => window.clearTimeout(timer);
  }, [showSplash]);

  const dismissSplash = () => {
    if (typeof window !== 'undefined') {
      sessionStorage.setItem('bsb_splash_seen', '1');
    }
    setShowSplash(false);
  };

  return (
    <AnimatePresence mode="wait">
      {showSplash ? (
        <motion.div
          key="bsb-boot-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
        >
          <BsbLoadingScreen
            title="Bank Sampah Banjarnegara"
            subtitle="Desa Kasilib · Kec. Wanadadi · Kab. Banjarnegara"
            statusText="Memuat platform sirkular BSB Kasilib..."
            durationMs={950}
            onSkip={dismissSplash}
          />
        </motion.div>
      ) : (
        <motion.div
          key="bsb-app-shell"
          initial={prefersReducedMotion() ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25 }}
        >
          <ActiveRouteView />
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <BsbPlatformProvider>
          <RouterProvider>
            <AppShell />
          </RouterProvider>
        </BsbPlatformProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
