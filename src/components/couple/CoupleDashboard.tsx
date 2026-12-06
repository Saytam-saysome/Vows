import { useState, useEffect } from 'react';
import {
  Plus,
  Calendar,
  MapPin,
  ArrowRight,
  Search,
  LogOut,
  Database,
  CheckCircle2,
  X,
} from 'lucide-react';
import { Wedding, UserProfile } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';
import { JharokhaArchOverlay, MarigoldDivider } from '../common/IndianMotifs';

interface CoupleDashboardProps {
  currentUser: UserProfile;
  onOpenWedding: (weddingId: string) => void;
  onOpenGuestDashboard: (weddingId: string) => void;
  onCreateNewWedding: () => void;
  onOpenGuestPreview: (weddingId: string) => void;
  onLogout: () => void;
  onOpenSupabaseModal: () => void;
  deletedBanner?: string | null;
  onDismissDeletedBanner?: () => void;
}

export function CoupleDashboard({
  currentUser,
  onOpenWedding,
  onOpenGuestDashboard,
  onCreateNewWedding,
  onOpenGuestPreview,
  onLogout,
  onOpenSupabaseModal,
  deletedBanner,
  onDismissDeletedBanner,
}: CoupleDashboardProps) {
  const [userWeddings, setUserWeddings] = useState<Wedding[]>([]);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'shared'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = () => {
    setUserWeddings(weddingStorage.getWeddingsForUser(currentUser));
  };

  useEffect(() => {
    loadData();
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [currentUser.id]);

  const filteredWeddings = userWeddings.filter(w => {
    const matchSearch =
      w.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.brideName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.groomName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.location.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchSearch) return false;
    if (filter === 'upcoming') {
      return new Date(w.weddingDate) >= new Date();
    }
    if (filter === 'shared') {
      return w.createdBy !== currentUser.id;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-[#FFF5E6] text-[#2D1A1E] font-sans">
      {/* Dashboard Header */}
      <section className="bg-[#FFFDF9] border-b border-[#ECD8C4] py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-serif tracking-[0.18em] text-[#C62828] text-xs uppercase font-semibold">
                  Couple &amp; Planner Hub
                </span>
                <span className="text-xs text-[#6E5056]">·</span>
                <span className="text-xs text-[#6E5056]">
                  {currentUser.email || currentUser.phone}
                </span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium">
                Namaste, {currentUser.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-[#6E5056]">
                Create your wedding workspace, manage celebrations, share your general guest &amp; admin links, or view celebrations you joined.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
              <button
                type="button"
                onClick={onOpenSupabaseModal}
                className="py-2.5 px-4 rounded-xl border border-[#ECD8C4] bg-[#FFF5E6] hover:border-[#C99A45] text-xs font-medium text-[#3B1620] flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Database className="w-3.5 h-3.5 text-[#F4A51C]" />
                <span>Database</span>
              </button>

              <button
                type="button"
                onClick={onCreateNewWedding}
                className="py-2.5 px-5 rounded-xl bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] transition-all text-xs font-semibold tracking-wide flex items-center gap-2 shadow-sm whitespace-nowrap"
              >
                <Plus className="w-4 h-4 text-[#F5C542]" />
                <span>Create a New Wedding</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="py-2.5 px-3.5 rounded-xl border border-[#ECD8C4] text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors text-xs font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          {userWeddings.length > 0 && (
            <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#ECD8C4]">
              <div className="flex items-center gap-1 bg-[#F9E8D9] p-1 rounded-xl border border-[#ECD8C4] self-start">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === 'all'
                      ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs'
                      : 'text-[#6E5056] hover:text-[#3B1620]'
                  }`}
                >
                  Your Weddings ({userWeddings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('upcoming')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === 'upcoming'
                      ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs'
                      : 'text-[#6E5056] hover:text-[#3B1620]'
                  }`}
                >
                  Upcoming
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('shared')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                    filter === 'shared'
                      ? 'bg-[#FFFDF9] text-[#781B32] font-semibold shadow-xs'
                      : 'text-[#6E5056] hover:text-[#3B1620]'
                  }`}
                >
                  Shared with Me
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#6E5056] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search weddings..."
                  className="w-full pl-8 pr-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] focus:border-[#C62828] focus:bg-[#FFFDF9] outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Wedding Cards Grid */}
      <section className="max-w-7xl mx-auto px-6 py-10 space-y-8">
        {deletedBanner && (
          <div className="p-4 bg-[#477A50]/10 border border-[#477A50]/30 rounded-2xl text-xs text-[#2D1A1E] flex items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-[#477A50] shrink-0" />
              <span>{deletedBanner}</span>
            </div>
            {onDismissDeletedBanner && (
              <button
                type="button"
                onClick={onDismissDeletedBanner}
                className="p-1 rounded-lg hover:bg-[#477A50]/15 text-[#3B1620]"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}

        <div>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl text-[#3B1620] font-semibold">Your Weddings</h2>
              <p className="text-xs text-[#6E5056]">
                {userWeddings.length === 0
                  ? 'Get started by creating your wedding workspace below.'
                  : 'Select a celebration to open your Administration Workspace or Guest Dashboard.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Create New Wedding Prominent Card */}
            <div
              onClick={onCreateNewWedding}
              className="group rounded-2xl border-2 border-dashed border-[#C99A45]/60 hover:border-[#C62828] bg-[#FFFDF9]/80 hover:bg-[#FFFDF9] p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[360px] space-y-4"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#FDF0EB] border border-[#ECD8C4] group-hover:border-[#C62828] flex items-center justify-center text-[#C62828] transition-transform group-hover:scale-105 shadow-xs">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-xl font-semibold text-[#3B1620]">
                  + Create a New Wedding
                </h3>
                <p className="text-xs text-[#6E5056] max-w-xs leading-relaxed">
                  Set up functions (Haldi, Mehendi, Sangeet, Wedding), share your admin invitation link, and publish a general guest link.
                </p>
              </div>
              <span className="py-2 px-4 rounded-xl border border-[#ECD8C4] text-xs font-semibold text-[#781B32] group-hover:bg-[#FDF0EB] group-hover:border-[#C62828]/40 transition-colors">
                Launch Setup Wizard
              </span>
            </div>

            {/* Wedding Cards */}
            {filteredWeddings.map(wedding => {
              const role =
                weddingStorage.getUserRoleForWedding(wedding.id, currentUser) ??
                (wedding.createdBy === currentUser.id ? 'owner' : 'guest');
              const isGuest = role === 'guest';
              const events = weddingStorage.getEvents(wedding.id);
              const stats = isGuest ? null : weddingStorage.getWeddingStats(wedding.id);
              const guestRsvpCount = isGuest
                ? weddingStorage
                    .getRSVPs(wedding.id)
                    .filter(r => r.status === 'attending').length
                : 0;

              return (
                <div
                  key={wedding.id}
                  className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] overflow-hidden shadow-xs hover:shadow-md hover:border-[#C99A45] transition-all flex flex-col group"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#781B32]">
                    <img
                      src={wedding.coverImage}
                      alt={wedding.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <JharokhaArchOverlay
                      className="absolute inset-x-0 top-0 w-full h-14 opacity-80"
                      strokeColor="#F5C542"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#3B1620]/90 via-[#3B1620]/25 to-transparent flex flex-col justify-between p-4 text-[#FFFDF9]">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-[#781B32]/85 backdrop-blur-xs text-[#F5C542] border border-[#F5C542]/40">
                          Role: {role.toUpperCase()}
                        </span>
                        <span className="text-[#FFF5E6]/90 font-medium">
                          {isGuest
                            ? 'Guest Pass'
                            : wedding.status === 'planning'
                            ? 'Planning Active'
                            : wedding.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-serif text-2xl text-[#FFFDF9] font-medium drop-shadow-sm">
                          {wedding.brideName} &amp; {wedding.groomName}
                        </h3>
                        <p className="text-xs text-[#FFF5E6]/90 flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#F5C542]" />
                          <span>{wedding.location}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#6E5056] border-b border-[#ECD8C4] pb-3">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#C62828]" />
                          <span>
                            {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <span className="font-semibold text-[#3B1620]">
                          {events.length} Functions
                        </span>
                      </div>

                      {isGuest ? (
                        <div className="grid grid-cols-2 gap-2 text-center text-xs">
                          <div className="p-2 bg-[#FFF5E6] rounded-lg border border-[#ECD8C4]">
                            <p className="font-serif text-base font-semibold text-[#3B1620] tabular-nums">
                              {events.length}
                            </p>
                            <p className="text-[10px] text-[#6E5056]">Invited Functions</p>
                          </div>
                          <div className="p-2 bg-[#477A50]/10 rounded-lg border border-[#477A50]/25">
                            <p className="font-serif text-base font-semibold text-[#477A50] tabular-nums">
                              {guestRsvpCount}
                            </p>
                            <p className="text-[10px] text-[#6E5056]">Your RSVPs Attending</p>
                          </div>
                        </div>
                      ) : (
                        stats && (
                          <div className="grid grid-cols-3 gap-2 text-center text-xs">
                            <div className="p-2 bg-[#FFF5E6] rounded-lg border border-[#ECD8C4]">
                              <p className="font-serif text-base font-semibold text-[#3B1620] tabular-nums">
                                {stats.totalGuestHouseholds}
                              </p>
                              <p className="text-[10px] text-[#6E5056]">Households</p>
                            </div>
                            <div className="p-2 bg-[#477A50]/10 rounded-lg border border-[#477A50]/25">
                              <p className="font-serif text-base font-semibold text-[#477A50] tabular-nums">
                                {stats.totalConfirmedAttendees}
                              </p>
                              <p className="text-[10px] text-[#6E5056]">Confirmed</p>
                            </div>
                            <div className="p-2 bg-[#FDF0EB] rounded-lg border border-[#ECD8C4]">
                              <p className="font-serif text-base font-semibold text-[#C62828] tabular-nums">
                                {stats.totalVegCount}
                              </p>
                              <p className="text-[10px] text-[#6E5056]">Veg Meals</p>
                            </div>
                          </div>
                        )
                      )}
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      {isGuest ? (
                        <button
                          type="button"
                          onClick={() => onOpenGuestDashboard(wedding.id)}
                          className="flex-1 py-2.5 px-4 rounded-xl bg-[#D93672] text-[#FFFDF9] hover:bg-[#B8275D] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                        >
                          <span>Open Guest Dashboard</span>
                          <ArrowRight className="w-3.5 h-3.5 text-[#F5C542]" />
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onOpenWedding(wedding.id)}
                            className="flex-1 py-2.5 px-4 rounded-xl bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                          >
                            <span>Open Workspace</span>
                            <ArrowRight className="w-3.5 h-3.5 text-[#F5C542]" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenGuestPreview(wedding.id)}
                            className="py-2.5 px-3 rounded-xl border border-[#ECD8C4] hover:border-[#D93672] hover:bg-[#FDF0EB] text-[#781B32] text-xs font-medium transition-colors whitespace-nowrap"
                          >
                            Guest View
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <MarigoldDivider className="pt-4" />
      </section>
    </div>
  );
}
