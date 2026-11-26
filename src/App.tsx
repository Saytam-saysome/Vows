import { useState, useEffect } from 'react';
import { weddingStorage } from './services/storage';
import { UserProfile, Wedding } from './types/wedding';

import { DemoSwitcher } from './components/common/DemoSwitcher';
import { SupabaseInfoModal } from './components/common/SupabaseInfoModal';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';

import { LandingPage } from './components/landing/LandingPage';
import { CoupleDashboard } from './components/couple/CoupleDashboard';
import { CreateWeddingModal } from './components/couple/CreateWeddingModal';
import { AdminWorkspace } from './components/admin/AdminWorkspace';
import { GuestPortal } from './components/guest/GuestPortal';

export default function App() {
  const [currentView, setCurrentView] = useState<'landing' | 'couple' | 'admin' | 'guest'>('landing');
  const [currentUser, setCurrentUser] = useState<UserProfile>(weddingStorage.getCurrentUser());
  const [activeWeddingId, setActiveWeddingId] = useState<string>(weddingStorage.getActiveWeddingId());
  const [guestToken, setGuestToken] = useState<string | undefined>(undefined);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCreateWeddingOpen, setIsCreateWeddingOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  useEffect(() => {
    // Initialize default data if not already present
    weddingStorage.initialize();

    // Check for invitation token in URL query
    if (typeof window !== 'undefined') {
      const urlParams = new URLSearchParams(window.location.search);
      const invite = urlParams.get('invite');
      if (invite) {
        setGuestToken(invite);
        setCurrentView('guest');
      }
      const adminInvite = urlParams.get('admin_invite');
      if (adminInvite) {
        setCurrentView('admin');
      }
    }

    const handleStorageChange = () => {
      setCurrentUser(weddingStorage.getCurrentUser());
      setActiveWeddingId(weddingStorage.getActiveWeddingId());
    };

    window.addEventListener('vows_database_change', handleStorageChange);
    return () => window.removeEventListener('vows_database_change', handleStorageChange);
  }, []);

  const handleAuthSuccess = (target: 'couple' | 'admin' | 'guest') => {
    setCurrentUser(weddingStorage.getCurrentUser());
    setCurrentView(target);
  };

  const handleOpenWeddingWorkspace = (wId: string) => {
    weddingStorage.setActiveWeddingId(wId);
    setActiveWeddingId(wId);
    setCurrentView('admin');
  };

  const handleOpenGuestPreview = (token?: string) => {
    if (token) setGuestToken(token);
    setCurrentView('guest');
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] flex flex-col font-sans selection:bg-[#B69A69]/20 selection:text-[#282622]">
      {/* Top Demo & Role Switcher Bar */}
      <DemoSwitcher
        currentView={currentView}
        onViewChange={v => {
          setCurrentView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
      />

      {/* Conditional Header for Landing & Couple views */}
      {currentView === 'landing' && (
        <Header
          currentUser={currentUser}
          onOpenAuth={() => setIsAuthOpen(true)}
          onNavigateHome={() => setCurrentView('landing')}
          onNavigateFeatures={() => {
            const el = document.getElementById('features');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateHowItWorks={() => {
            const el = document.getElementById('features');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateDashboard={() => setCurrentView('couple')}
        />
      )}

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'landing' && (
          <LandingPage
            onStartPlanning={() => setIsCreateWeddingOpen(true)}
            onExploreWorkspace={() => setCurrentView('admin')}
            onOpenGuestPreview={() => setCurrentView('guest')}
            sampleWedding={weddingStorage.getWeddingById(activeWeddingId)}
          />
        )}

        {currentView === 'couple' && (
          <CoupleDashboard
            currentUser={currentUser}
            onOpenWedding={handleOpenWeddingWorkspace}
            onCreateNewWedding={() => setIsCreateWeddingOpen(true)}
            onOpenGuestPreview={handleOpenGuestPreview}
          />
        )}

        {currentView === 'admin' && (
          <AdminWorkspace
            weddingId={activeWeddingId}
            currentUser={currentUser}
            onSwitchWedding={newId => {
              weddingStorage.setActiveWeddingId(newId);
              setActiveWeddingId(newId);
            }}
            onBackToDashboard={() => setCurrentView('couple')}
            onOpenGuestPortal={token => handleOpenGuestPreview(token)}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
          />
        )}

        {currentView === 'guest' && (
          <GuestPortal
            weddingId={activeWeddingId}
            initialToken={guestToken}
            onExitGuestView={() => setCurrentView('admin')}
          />
        )}
      </main>

      {/* Footer for Landing View */}
      {currentView === 'landing' && (
        <Footer
          onNavigateHome={() => setCurrentView('landing')}
          onNavigateFeatures={() => {
            const el = document.getElementById('features');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateHowItWorks={() => {
            const el = document.getElementById('features');
            el?.scrollIntoView({ behavior: 'smooth' });
          }}
          onOpenAuth={() => setIsAuthOpen(true)}
        />
      )}

      {/* Global Modals */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={handleAuthSuccess}
      />

      <CreateWeddingModal
        isOpen={isCreateWeddingOpen}
        onClose={() => setIsCreateWeddingOpen(false)}
        onCreated={newId => {
          weddingStorage.setActiveWeddingId(newId);
          setActiveWeddingId(newId);
          setCurrentView('admin');
        }}
      />

      <SupabaseInfoModal
        isOpen={isSupabaseModalOpen}
        onClose={() => setIsSupabaseModalOpen(false)}
      />
    </div>
  );
}
