/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { CustomerHome } from './components/CustomerHome.tsx';
import { ManagementDashboard } from './components/ManagementDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';

const BurgerIntroOverlay = lazy(() =>
  import('./components/BurgerIntroOverlay.tsx').then((m) => ({
    default: m.BurgerIntroOverlay,
  })),
);

const INTRO_SESSION_KEY = 'ruchira_intro_seen_v1';

function readIntroSeen(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function AppShell() {
  const { authReady, settings, adminToken, toast } = useStore();
  const [view, setView] = useState<'store' | 'admin'>('store');
  const [showIntro, setShowIntro] = useState<boolean>(() => !readIntroSeen());

  const handleIntroComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions in private browsing modes
    }
    setShowIntro(false);
  }, []);

  // Automatically enter management dashboard when a server-verified admin session is issued,
  // and always return to the customer storefront when signed out.
  useEffect(() => {
    if (adminToken) {
      setView('admin');
      setShowIntro(false);
    } else {
      setView('store');
    }
  }, [adminToken]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <p className="font-display text-xl font-bold text-[#1C1917]">{settings.brandName}</p>
          <p className="text-xs text-[#78716C]">Loading kitchen menu…</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {adminToken && view === 'admin' ? (
        <ManagementDashboard onBackToStorefront={() => setView('store')} />
      ) : (
        <CustomerHome onReplayIntro={() => setShowIntro(true)} />
      )}

      {showIntro && !(adminToken && view === 'admin') && (
        <Suspense
          fallback={
            <div className="fixed inset-0 z-50 bg-[#121110]" aria-hidden="true" />
          }
        >
          <BurgerIntroOverlay
            brandName={settings.brandName}
            onComplete={handleIntroComplete}
          />
        </Suspense>
      )}

      <AuthModal />
      <OfflineIndicator />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 md:bottom-6 right-4 z-50 rounded-xl bg-[#1C1917] text-white px-4 py-2.5 text-xs font-medium shadow-xl pointer-events-none"
        >
          {toast}
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <StoreProvider>
        <AppShell />
      </StoreProvider>
    </ErrorBoundary>
  );
}
