import { useState, useEffect } from 'react';
import { weddingStorage } from './services/storage';
import { UserProfile } from './types/wedding';

import { SupabaseInfoModal } from './components/common/SupabaseInfoModal';
import { Header } from './components/layout/Header';
import { Footer } from './components/layout/Footer';
import { AuthModal } from './components/auth/AuthModal';
import { LoginPage } from './components/auth/LoginPage';

import { LandingPage } from './components/landing/LandingPage';
import { CoupleDashboard } from './components/couple/CoupleDashboard';
import { CreateWeddingModal } from './components/couple/CreateWeddingModal';
import { AdminWorkspace } from './components/admin/AdminWorkspace';
import { GuestPortal } from './components/guest/GuestPortal';

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => weddingStorage.getCurrentUser());
  const [currentView, setCurrentView] = useState<'entry' | 'couple' | 'admin' | 'guest'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('invite') || params.get('event')) {
        return 'guest';
      }
    }
    return weddingStorage.getCurrentUser() ? 'couple' : 'entry';
  });

  const [activeWeddingId, setActiveWeddingId] = useState<string>(() => weddingStorage.getActiveWeddingId());
  const [guestToken, setGuestToken] = useState<string | undefined>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('invite') || undefined;
    }
    return undefined;
  });
  const [guestEventId, setGuestEventId] = useState<string | undefined>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('event') || undefined;
    }
    return undefined;
  });
  const [pendingAdminInviteToken, setPendingAdminInviteToken] = useState<string | undefined>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('admin_invite') || undefined;
    }
    return undefined;
  });
  const [isGuestPreviewFromAdmin, setIsGuestPreviewFromAdmin] = useState(false);

  // Modals
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isCreateWeddingOpen, setIsCreateWeddingOpen] = useState(false);
  const [isSupabaseModalOpen, setIsSupabaseModalOpen] = useState(false);

  useEffect(() => {
    weddingStorage.initialize();

    const handleStorageChange = () => {
      const user = weddingStorage.getCurrentUser();
      setCurrentUser(user);
      setActiveWeddingId(weddingStorage.getActiveWeddingId());

      if (user) {
        setCurrentView(prev => {
          if (prev === 'entry') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('invite') || params.get('event')) return 'guest';
            return 'couple';
          }
          return prev;
        });
      } else {
        setCurrentView(prev => (prev === 'couple' || prev === 'admin' ? 'entry' : prev));
      }
    };

    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const invite = params.get('invite') || undefined;
      const event = params.get('event') || undefined;
      const adminInv = params.get('admin_invite') || undefined;
      setPendingAdminInviteToken(adminInv);
      if (invite || event) {
        setGuestToken(invite);
        setGuestEventId(event);
        setIsGuestPreviewFromAdmin(false);
        setCurrentView('guest');
      } else {
        setGuestToken(undefined);
        setGuestEventId(undefined);
        setCurrentView(weddingStorage.getCurrentUser() ? 'couple' : 'entry');
      }
    };

    window.addEventListener('vows_database_change', handleStorageChange);
    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('vows_database_change', handleStorageChange);
      window.removeEventListener('popstate', handlePopState);
    };
  }, []);

  // Automatically accept admin invitation link once authenticated
  useEffect(() => {
    if (!currentUser || !pendingAdminInviteToken) return;
    const token = pendingAdminInviteToken;
    setPendingAdminInviteToken(undefined);

    weddingStorage
      .acceptAdminInvitation(token)
      .then(wId => {
        weddingStorage.setActiveWeddingId(wId);
        setActiveWeddingId(wId);
        setCurrentView('admin');
        window.history.replaceState({}, '', '/');
      })
      .catch(err => {
        console.error('Admin invitation acceptance failed:', err);
      });
  }, [currentUser?.id, pendingAdminInviteToken]);

  const handleAuthSuccess = (target: 'couple' | 'admin' | 'guest', token?: string) => {
    const user = weddingStorage.getCurrentUser();
    setCurrentUser(user);
    setActiveWeddingId(weddingStorage.getActiveWeddingId());
    if (target === 'guest' && token) {
      setGuestToken(token);
      setGuestEventId(undefined);
      setIsGuestPreviewFromAdmin(false);
      setCurrentView('guest');
    } else {
      setCurrentView(target);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await weddingStorage.logout();
    setCurrentUser(null);
    setGuestToken(undefined);
    setGuestEventId(undefined);
    if (window.location.search) {
      window.history.pushState({}, '', '/');
    }
    setCurrentView('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWeddingWorkspace = (wId: string) => {
    weddingStorage.setActiveWeddingId(wId);
    setActiveWeddingId(wId);
    setCurrentView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGuestPortal = (token?: string, eventId?: string, fromAdmin = true) => {
    setGuestToken(token);
    setGuestEventId(eventId);
    setIsGuestPreviewFromAdmin(fromAdmin);
    if (token || eventId) {
      const params = new URLSearchParams();
      if (token) params.set('invite', token);
      if (eventId) params.set('event', eventId);
      window.history.pushState({}, '', `/?${params.toString()}`);
    }
    setCurrentView('guest');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenEventLink = (eventId: string) => {
    handleOpenGuestPortal(undefined, eventId, false);
  };

  const handleExitGuestView = () => {
    window.history.pushState({}, '', '/');
    setGuestToken(undefined);
    setGuestEventId(undefined);
    if (currentUser) {
      setCurrentView(isGuestPreviewFromAdmin ? 'admin' : 'couple');
    } else {
      setCurrentView('entry');
    }
    setIsGuestPreviewFromAdmin(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] flex flex-col font-sans selection:bg-[#B69A69]/20 selection:text-[#282622]">
      {/* Header for Entry / Landing */}
      {currentView === 'entry' && (
        <Header
          currentUser={currentUser}
          onOpenAuth={() => setIsAuthOpen(true)}
          onLogout={handleLogout}
          onNavigateHome={() => {
            setCurrentView(currentUser ? 'couple' : 'entry');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigateFeatures={() => {
            document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateHowItWorks={() => {
            document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateDashboard={() => {
            if (currentUser) {
              setCurrentView('couple');
            } else {
              setIsAuthOpen(true);
            }
          }}
          onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
        />
      )}

      {/* Main View Router */}
      <main className="flex-1">
        {currentView === 'entry' && (
          <>
            <LoginPage
              onLoginSuccess={handleAuthSuccess}
              onExploreFeatures={() => {
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
            <LandingPage
              onStartPlanning={() => {
                if (currentUser) {
                  setIsCreateWeddingOpen(true);
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              onExploreWorkspace={() => {
                if (currentUser) {
                  setCurrentView('admin');
                } else {
                  setIsAuthOpen(true);
                }
              }}
              onOpenGuestPreview={() => {
                const guests = activeWeddingId ? weddingStorage.getGuestParties(activeWeddingId) : [];
                if (currentUser && guests.length > 0) {
                  handleOpenGuestPortal(guests[0].invitationToken, undefined, true);
                } else {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              sampleWedding={weddingStorage.getWeddingById(activeWeddingId)}
            />
          </>
        )}

        {currentView === 'couple' && currentUser && (
          <CoupleDashboard
            currentUser={currentUser}
            onOpenWedding={handleOpenWeddingWorkspace}
            onCreateNewWedding={() => setIsCreateWeddingOpen(true)}
            onOpenGuestPreview={token => handleOpenGuestPortal(token, undefined, true)}
            onLogout={handleLogout}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
          />
        )}

        {currentView === 'admin' && currentUser && (
          <AdminWorkspace
            weddingId={activeWeddingId}
            currentUser={currentUser}
            onSwitchWedding={newId => {
              weddingStorage.setActiveWeddingId(newId);
              setActiveWeddingId(newId);
            }}
            onBackToDashboard={() => setCurrentView('couple')}
            onLogout={handleLogout}
            onOpenGuestPortal={(token, eventId) => handleOpenGuestPortal(token, eventId, true)}
            onOpenEventLink={handleOpenEventLink}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
          />
        )}

        {currentView === 'guest' && (
          <GuestPortal
            weddingId={activeWeddingId}
            initialToken={guestToken}
            initialEventId={guestEventId}
            isPreviewFromAdmin={isGuestPreviewFromAdmin}
            onExitGuestView={handleExitGuestView}
          />
        )}
      </main>

      {/* Footer for Entry View */}
      {currentView === 'entry' && (
        <Footer
          onNavigateHome={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          onNavigateFeatures={() => {
            document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
          }}
          onNavigateHowItWorks={() => {
            document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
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
