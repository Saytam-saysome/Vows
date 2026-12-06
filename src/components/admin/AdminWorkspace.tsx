import { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  Calendar,
  Users,
  Bell,
  Send,
  Settings,
  ChevronDown,
  ExternalLink,
  Menu,
  X,
  BarChart3,
  LogOut,
  ArrowLeft,
  Lock,
} from 'lucide-react';
import { Wedding, UserProfile } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';

import { OverviewTab } from './tabs/OverviewTab';
import { EventsTab } from './tabs/EventsTab';
import { EventDetailEditor } from './tabs/EventDetailEditor';
import { PeopleTab } from './tabs/PeopleTab';
import { AnnouncementsTab } from './tabs/AnnouncementsTab';
import { InvitationsTab } from './tabs/InvitationsTab';
import { AnalyticsTab } from './tabs/AnalyticsTab';
import { SettingsTab } from './tabs/SettingsTab';

interface AdminWorkspaceProps {
  weddingId: string;
  currentUser: UserProfile;
  onSwitchWedding: (newWeddingId: string) => void;
  onBackToDashboard: () => void;
  onLogout: () => void;
  onOpenGuestPortal: () => void;
  onPreviewGuestInviteLink: (token: string) => void;
  onOpenSupabaseModal: () => void;
  onWeddingDeleted: (weddingTitle: string) => void;
}

export function AdminWorkspace({
  weddingId,
  currentUser,
  onSwitchWedding,
  onBackToDashboard,
  onLogout,
  onOpenGuestPortal,
  onPreviewGuestInviteLink,
  onOpenSupabaseModal,
  onWeddingDeleted,
}: AdminWorkspaceProps) {
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [wedding, setWedding] = useState<Wedding | undefined>(
    weddingStorage.getWeddingById(weddingId)
  );
  const [allWeddings, setAllWeddings] = useState<Wedding[]>(() =>
    weddingStorage
      .getWeddingsForUser(currentUser)
      .filter(w => weddingStorage.getUserRoleForWedding(w.id, currentUser) !== 'guest')
  );
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isWeddingDropdownOpen, setIsWeddingDropdownOpen] = useState(false);

  const loadData = () => {
    setWedding(weddingStorage.getWeddingById(weddingId));
    setAllWeddings(
      weddingStorage
        .getWeddingsForUser(currentUser)
        .filter(w => weddingStorage.getUserRoleForWedding(w.id, currentUser) !== 'guest')
    );
  };

  useEffect(() => {
    loadData();
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [weddingId, currentUser.id]);

  const userRole = weddingStorage.getUserRoleForWedding(weddingId, currentUser);

  if (!wedding) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="space-y-4">
          <h2 className="font-serif text-2xl text-[#3B1620]">Wedding Workspace Not Found</h2>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-4 py-2 bg-[#C62828] text-[#FFFDF9] rounded-xl text-xs font-semibold"
          >
            Return to Couple Hub
          </button>
        </div>
      </div>
    );
  }

  if (userRole === 'guest' || !userRole) {
    return (
      <div className="min-h-screen bg-[#FFF5E6] flex items-center justify-center p-6 text-center">
        <div className="max-w-md bg-[#FFFDF9] p-8 rounded-3xl border border-[#ECD8C4] space-y-4 shadow-sm">
          <div className="w-12 h-12 rounded-2xl bg-[#FDF0EB] border border-[#ECD8C4] text-[#C62828] flex items-center justify-center mx-auto">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-2xl text-[#3B1620]">Administrator Access Required</h2>
          <p className="text-xs text-[#6E5056] leading-relaxed">
            Your account is registered as a Guest for this celebration. Guests can view schedules and submit RSVPs from the Guest Dashboard.
          </p>
          <button
            type="button"
            onClick={onBackToDashboard}
            className="px-5 py-2.5 bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold"
          >
            Return to Your Weddings
          </button>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'events', label: 'Celebrations', icon: Calendar },
    { id: 'people', label: 'People & Access', icon: Users },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'invitations', label: 'Invitations & Links', icon: Send },
    { id: 'analytics', label: 'Dietary & Headcounts', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleTabClick = (tabId: string) => {
    setActiveTab(tabId);
    setSelectedEventId(null);
    setIsMobileMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FFF5E6] flex flex-col font-sans text-[#2D1A1E]">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b border-[#ECD8C4] px-6 py-3.5 flex items-center justify-between gap-4">
        {/* Left: Mobile menu toggle + Wedding selector */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-1.5 rounded-lg border border-[#ECD8C4] text-[#6E5056]"
            aria-label="Toggle workspace navigation"
          >
            {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          {/* Wedding Switcher Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsWeddingDropdownOpen(!isWeddingDropdownOpen)}
              className="flex items-center gap-2.5 p-1.5 rounded-xl hover:bg-[#FDF0EB] border border-transparent hover:border-[#ECD8C4] transition-colors text-left"
            >
              <img
                src={wedding.coverImage}
                alt={wedding.title}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-lg object-cover border border-[#ECD8C4]"
              />
              <div className="hidden sm:block">
                <p className="font-serif text-sm font-semibold text-[#3B1620] leading-tight">
                  {wedding.brideName} &amp; {wedding.groomName}
                </p>
                <p className="text-[10px] text-[#6E5056] truncate max-w-[160px]">
                  {wedding.location}
                </p>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-[#6E5056]" />
            </button>

            {isWeddingDropdownOpen && (
              <div className="absolute left-0 mt-2 w-72 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xl py-2 z-50 animate-in fade-in zoom-in-95">
                <div className="px-3 py-1.5 text-[10px] uppercase tracking-wider text-[#6E5056] font-medium border-b border-[#ECD8C4]">
                  Switch Active Wedding
                </div>
                {allWeddings.map(w => (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => {
                      onSwitchWedding(w.id);
                      setIsWeddingDropdownOpen(false);
                    }}
                    className={`w-full px-3 py-2 text-left flex items-center gap-2.5 hover:bg-[#FDF0EB] transition-colors ${
                      w.id === wedding.id
                        ? 'bg-[#FDF0EB] font-semibold text-[#C62828]'
                        : 'text-[#3B1620]'
                    }`}
                  >
                    <img
                      src={w.coverImage}
                      alt={w.title}
                      referrerPolicy="no-referrer"
                      className="w-7 h-7 rounded-md object-cover border border-[#ECD8C4]"
                    />
                    <div className="truncate text-xs">
                      <p className="font-medium truncate">
                        {w.brideName} &amp; {w.groomName}
                      </p>
                      <p className="text-[10px] text-[#6E5056] truncate">{w.location}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Action Items */}
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onOpenGuestPortal}
            className="py-1.5 px-3 bg-[#FDF0EB] hover:bg-[#F9E8D9] border border-[#ECD8C4] text-[#781B32] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap"
            title="Preview Guest Dashboard"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#D93672]" />
            <span className="hidden sm:inline">Preview Guest Portal</span>
          </button>

          <button
            type="button"
            onClick={onBackToDashboard}
            className="py-1.5 px-3 border border-[#ECD8C4] hover:border-[#C62828] text-[#6E5056] hover:text-[#C62828] rounded-xl text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap"
            title="Return to Couple Hub"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Your Weddings</span>
          </button>
        </div>
      </header>

      {/* Main Layout: Left Sidebar + Content Canvas */}
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        {/* Left Sidebar (Desktop) */}
        <aside
          className={`fixed md:sticky top-[61px] inset-y-0 left-0 z-20 w-64 bg-[#FFFDF9] border-r border-[#ECD8C4] p-5 flex flex-col justify-between transition-transform duration-200 md:translate-x-0 ${
            isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:shadow-none'
          }`}
          style={{ height: 'calc(100vh - 61px)' }}
        >
          <div className="space-y-6">
            <div className="px-2">
              <span className="font-serif tracking-[0.18em] text-[#C62828] text-xs uppercase font-semibold block">
                VOWS Workspace
              </span>
              <p className="font-serif text-lg text-[#3B1620] font-semibold truncate mt-0.5">
                {wedding.title}
              </p>
            </div>

            <nav className="space-y-1">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeTab === item.id && !selectedEventId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleTabClick(item.id)}
                    className={`w-full px-3 py-2.5 rounded-xl text-xs font-medium flex items-center gap-3 transition-colors text-left ${
                      isActive
                        ? 'bg-[#781B32] text-[#FFFDF9] shadow-xs'
                        : 'text-[#6E5056] hover:text-[#3B1620] hover:bg-[#FDF0EB]'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 ${isActive ? 'text-[#F5C542]' : 'text-[#6E5056]'}`}
                    />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* User Profile + Sign Out in Sidebar */}
          <div className="pt-4 border-t border-[#ECD8C4] px-2 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-[#FDF0EB] border border-[#ECD8C4] flex items-center justify-center font-serif text-sm font-semibold text-[#C62828] shrink-0">
                {currentUser.fullName.charAt(0)}
              </div>
              <div className="truncate">
                <p className="font-medium text-[#3B1620] truncate">{currentUser.fullName}</p>
                <p className="text-[10px] text-[#6E5056] truncate">
                  {currentUser.email || currentUser.phone}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onLogout}
              className="p-1.5 rounded-lg text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors shrink-0"
              title="Sign Out"
              aria-label="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Content Viewport */}
        <main className="flex-1 p-6 md:p-10 overflow-y-auto">
          {selectedEventId ? (
            <EventDetailEditor
              eventId={selectedEventId}
              onBack={() => setSelectedEventId(null)}
            />
          ) : (
            <>
              {activeTab === 'overview' && (
                <OverviewTab
                  wedding={wedding}
                  onNavigateTab={handleTabClick}
                  onSelectEvent={id => setSelectedEventId(id)}
                />
              )}

              {activeTab === 'events' && (
                <EventsTab
                  wedding={wedding}
                  onSelectEvent={id => setSelectedEventId(id)}
                />
              )}

              {activeTab === 'people' && (
                <PeopleTab
                  wedding={wedding}
                  onNavigateInvitations={() => handleTabClick('invitations')}
                />
              )}

              {activeTab === 'announcements' && <AnnouncementsTab wedding={wedding} />}

              {activeTab === 'invitations' && (
                <InvitationsTab
                  wedding={wedding}
                  onPreviewGuestLink={onPreviewGuestInviteLink}
                />
              )}

              {activeTab === 'analytics' && <AnalyticsTab wedding={wedding} />}

              {activeTab === 'settings' && (
                <SettingsTab
                  wedding={wedding}
                  onOpenSupabaseModal={onOpenSupabaseModal}
                  onWeddingDeleted={onWeddingDeleted}
                />
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
