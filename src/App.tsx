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

function isAdminPath(): boolean {
  try {
    const path = window.location.pathname || '/';
    return path === '/admin' || path.startsWith('/admin/');
  } catch {
    return false;
  }
}

function AppShell() {
  const { authReady, settings, adminToken, toast } = useStore();
  const [view, setView] = useState<'store' | 'admin'>(() => (isAdminPath() ? 'admin' : 'store'));
  const [showIntro, setShowIntro] = useState<boolean>(() => !isAdminPath() && !readIntroSeen());

  const handleIntroComplete = useCallback(() => {
    try {
      window.sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // Ignore sessionStorage restrictions in private browsing modes
    }
    setShowIntro(false);
  }, []);

  const navigateToStorefront = useCallback(() => {
    if (isAdminPath()) {
      window.history.pushState(null, '', '/');
    }
    setView('store');
  }, []);

  // Sync browser Back/Forward navigation between storefront (/) and management portal (/admin).
  useEffect(() => {
    const handlePopState = () => {
      if (isAdminPath()) {
        setView('admin');
        setShowIntro(false);
      } else {
        setView('store');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Automatically navigate to /admin when a server-verified admin/staff session is issued.
  useEffect(() => {
    if (adminToken) {
      if (!isAdminPath()) {
        window.history.pushState(null, '', '/admin');
      }
      setView('admin');
      setShowIntro(false);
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
      {view === 'admin' ? (
        <ManagementDashboard onBackToStorefront={navigateToStorefront} />
      ) : (
        <CustomerHome onReplayIntro={() => setShowIntro(true)} />
      )}

      {showIntro && view !== 'admin' && (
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
