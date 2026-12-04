import { useState, useEffect } from 'react';
import { weddingStorage } from './services/storage';
import { UserProfile, UserRole } from './types/wedding';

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
import { InvitationLandingPage } from './components/guest/InvitationLandingPage';

function parseInviteLandingFromUrl(): { mode: 'guest' | 'admin'; token: string } | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const adminToken = params.get('admin_invite');
  if (adminToken) return { mode: 'admin', token: adminToken };
  const guestToken = params.get('guest_invite') || params.get('invite');
  if (guestToken) return { mode: 'guest', token: guestToken };
  return null;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() =>
    weddingStorage.getCurrentUser()
  );
  const [inviteLanding, setInviteLanding] = useState<{
    mode: 'guest' | 'admin';
    token: string;
  } | null>(() => parseInviteLandingFromUrl());

  const [currentView, setCurrentView] = useState<'entry' | 'couple' | 'admin' | 'guest'>(() =>
    weddingStorage.getCurrentUser() ? 'couple' : 'entry'
  );

  const [activeWeddingId, setActiveWeddingId] = useState<string>(() =>
    weddingStorage.getActiveWeddingId()
  );
  const [isGuestPreviewFromAdmin, setIsGuestPreviewFromAdmin] = useState(false);
  const [deletedBanner, setDeletedBanner] = useState<string | null>(null);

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
        setCurrentView(prev => (prev === 'entry' ? 'couple' : prev));
      } else {
        setCurrentView(prev => (prev !== 'entry' ? 'entry' : prev));
      }
    };

    const handlePopState = () => {
      const parsed = parseInviteLandingFromUrl();
      setInviteLanding(parsed);
      if (!parsed) {
        setIsGuestPreviewFromAdmin(false);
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

  const handleAuthSuccess = (
    target: 'couple' | 'admin' | 'guest',
    inviteToken?: string,
    inviteMode?: 'guest' | 'admin'
  ) => {
    const user = weddingStorage.getCurrentUser();
    setCurrentUser(user);
    setActiveWeddingId(weddingStorage.getActiveWeddingId());

    if (inviteToken) {
      const resolvedMode: 'guest' | 'admin' =
        inviteMode || (target === 'admin' ? 'admin' : 'guest');
      const paramKey = resolvedMode === 'admin' ? 'admin_invite' : 'guest_invite';
      window.history.pushState({}, '', `/?${paramKey}=${encodeURIComponent(inviteToken)}`);
      setInviteLanding({ mode: resolvedMode, token: inviteToken });
    } else {
      setCurrentView(target);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await weddingStorage.logout();
    setCurrentUser(null);
    setInviteLanding(null);
    setIsGuestPreviewFromAdmin(false);
    if (window.location.search) {
      window.history.pushState({}, '', '/');
    }
    setCurrentView('entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleJoinedViaInvite = (joinedWeddingId: string, assignedRole: UserRole) => {
    window.history.replaceState({}, '', '/');
    setInviteLanding(null);
    weddingStorage.setActiveWeddingId(joinedWeddingId);
    setActiveWeddingId(joinedWeddingId);
    setIsGuestPreviewFromAdmin(false);
    setCurrentView(assignedRole === 'guest' ? 'guest' : 'admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitInviteLanding = () => {
    if (window.location.search) {
      window.history.replaceState({}, '', '/');
    }
    setInviteLanding(null);
    setCurrentView(currentUser ? 'couple' : 'entry');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenWeddingWorkspace = (wId: string) => {
    const role = weddingStorage.getUserRoleForWedding(wId, currentUser);
    weddingStorage.setActiveWeddingId(wId);
    setActiveWeddingId(wId);
    if (role === 'guest') {
      setIsGuestPreviewFromAdmin(false);
      setCurrentView('guest');
    } else {
      setCurrentView('admin');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenGuestDashboard = (wId: string, fromAdmin = false) => {
    weddingStorage.setActiveWeddingId(wId);
    setActiveWeddingId(wId);
    setIsGuestPreviewFromAdmin(fromAdmin);
    setCurrentView('guest');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExitGuestView = () => {
    if (window.location.search) {
      window.history.replaceState({}, '', '/');
    }
    if (currentUser) {
      setCurrentView(isGuestPreviewFromAdmin ? 'admin' : 'couple');
    } else {
      setCurrentView('entry');
    }
    setIsGuestPreviewFromAdmin(false);
  };

  // Dedicated Public Invitation Landing Flow (?guest_invite= or ?admin_invite=)
  if (inviteLanding) {
    return (
      <div className="min-h-screen bg-[#FAF8F3] text-[#282622] flex flex-col font-sans selection:bg-[#B69A69]/20 selection:text-[#282622]">
        <InvitationLandingPage
          token={inviteLanding.token}
          inviteMode={inviteLanding.mode}
          currentUser={currentUser}
          onJoined={handleJoinedViaInvite}
          onExit={handleExitInviteLanding}
        />
      </div>
    );
  }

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
                  handleOpenWeddingWorkspace(activeWeddingId);
                } else {
                  setIsAuthOpen(true);
                }
              }}
              onOpenGuestPreview={() => {
                if (currentUser && activeWeddingId) {
                  const role = weddingStorage.getUserRoleForWedding(activeWeddingId, currentUser);
                  handleOpenGuestDashboard(activeWeddingId, role !== 'guest');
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
            onOpenGuestDashboard={wId => handleOpenGuestDashboard(wId, false)}
            onCreateNewWedding={() => setIsCreateWeddingOpen(true)}
            onOpenGuestPreview={wId => handleOpenGuestDashboard(wId, true)}
            onLogout={handleLogout}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
            deletedBanner={deletedBanner}
            onDismissDeletedBanner={() => setDeletedBanner(null)}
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
            onOpenGuestPortal={() => handleOpenGuestDashboard(activeWeddingId, true)}
            onPreviewGuestInviteLink={token => {
              window.history.pushState(
                {},
                '',
                `/?guest_invite=${encodeURIComponent(token)}`
              );
              setInviteLanding({ mode: 'guest', token });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onOpenSupabaseModal={() => setIsSupabaseModalOpen(true)}
            onWeddingDeleted={title => {
              setDeletedBanner(
                `"${title}" and all associated guests, events, RSVPs, and announcements have been permanently deleted.`
              );
              setCurrentView('couple');
            }}
          />
        )}

        {currentView === 'guest' && (
          <GuestPortal
            weddingId={activeWeddingId}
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
