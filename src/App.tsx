/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { OfflineIndicator } from './components/PWAInstallButton.tsx';
import { CustomerHome } from './components/CustomerHome.tsx';
import { ManagementDashboard } from './components/ManagementDashboard.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';

function AppShell() {
  const { authReady, settings, adminToken, toast } = useStore();
  const [view, setView] = useState<'store' | 'admin'>('store');

  // Automatically enter management dashboard when a server-verified admin session is issued,
  // and always return to the customer storefront when signed out.
  useEffect(() => {
    if (adminToken) {
      setView('admin');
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
        <CustomerHome />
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
