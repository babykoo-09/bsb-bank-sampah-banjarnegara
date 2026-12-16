'use client';

import { motion } from 'motion/react';
import React, { useEffect } from 'react';
import { PerumahanWorkspace } from '../components/perumahan/PerumahanWorkspace';
import {
  BsbLoadingScreen,
  prefersReducedMotion,
  useDashboardIntroGate,
} from '../components/shared/BsbLoadingScreen';
import { useBsbPlatform } from '../context/BsbPlatformContext';
import { useRouter } from '../lib/router';

export default function PerumahanPage() {
  const router = useRouter();
  const {
    authReady,
    userProfile,
    demoMode,
    housingDeposits,
    housingPayments,
    paymentConfig,
    submitHousingDeposit,
    deleteHousingDeposit,
    createPaymentTransaction,
    payBillTransaction,
    confirmPaymentTransaction,
    updateCurrentProfile,
    changeCurrentPassword,
    resetDemoData,
    signOutPortal,
  } = useBsbPlatform();

  const isAuthorizedPerumahan =
    demoMode === 'perumahan' || userProfile?.role === 'perumahan';

  const introReady = useDashboardIntroGate(
    Boolean(authReady && isAuthorizedPerumahan && userProfile),
    1100,
  );

  useEffect(() => {
    if (!authReady) return;
    if (!isAuthorizedPerumahan) {
      if (
        userProfile?.role === 'admin' ||
        userProfile?.role === 'sekretaris'
      ) {
        router.replace('/admin');
      } else if (userProfile?.role === 'pembeli' || demoMode === 'buyer') {
        router.replace('/pembeli');
      } else {
        router.replace('/masuk?tab=perumahan');
      }
    }
  }, [authReady, isAuthorizedPerumahan, userProfile, demoMode, router]);

  if (!authReady || !isAuthorizedPerumahan || !userProfile || !introReady) {
    return (
      <BsbLoadingScreen
        title="Portal Perumahan / BSU"
        subtitle="Bank Sampah Banjarnegara · Setoran Plastik Terpilah"
        statusText={
          authReady && isAuthorizedPerumahan
            ? 'Menyiapkan dashboard setoran perumahan...'
            : 'Memeriksa akses Portal Perumahan BSB...'
        }
        durationMs={1100}
      />
    );
  }

  return (
    <motion.div
      initial={prefersReducedMotion() ? { opacity: 1 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
    >
      <PerumahanWorkspace
        profile={userProfile}
        isDemoMode={demoMode === 'perumahan'}
        deposits={housingDeposits}
        payments={housingPayments}
        paymentConfig={paymentConfig}
        onSubmitDeposit={submitHousingDeposit}
        onDeleteDeposit={deleteHousingDeposit}
        onCreatePayment={createPaymentTransaction}
        onPayBill={payBillTransaction}
        onConfirmPayment={confirmPaymentTransaction}
        onUpdateProfile={updateCurrentProfile}
        onChangePassword={changeCurrentPassword}
        onResetDemoData={resetDemoData}
        onBackPublic={() => router.push('/')}
        onSignOut={async () => {
          await signOutPortal();
          router.push('/');
        }}
      />
    </motion.div>
  );
}
