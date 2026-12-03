import { useState, useEffect } from 'react';
import {
  Plus,
  Calendar,
  MapPin,
  ArrowRight,
  Search,
  LogOut,
  Sparkles,
  Database
} from 'lucide-react';
import { Wedding, UserProfile } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';

interface CoupleDashboardProps {
  currentUser: UserProfile;
  onOpenWedding: (weddingId: string) => void;
  onCreateNewWedding: () => void;
  onOpenGuestPreview: (token?: string) => void;
  onLogout: () => void;
  onOpenSupabaseModal: () => void;
}

export function CoupleDashboard({
  currentUser,
  onOpenWedding,
  onCreateNewWedding,
  onOpenGuestPreview,
  onLogout,
  onOpenSupabaseModal,
}: CoupleDashboardProps) {
  const [userWeddings, setUserWeddings] = useState<Wedding[]>([]);
  const [allWeddings, setAllWeddings] = useState<Wedding[]>([]);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'shared'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadData = () => {
    setUserWeddings(weddingStorage.getWeddingsForUser(currentUser));
    setAllWeddings(weddingStorage.getWeddings());
  };

  useEffect(() => {
    loadData();
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [currentUser.id]);

  const displayedBase = userWeddings.length > 0 ? userWeddings : [];

  const filteredWeddings = displayedBase.filter(w => {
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
    <div className="min-h-screen bg-[#FAF8F3] text-[#282622] font-sans">
      {/* Dashboard Header */}
      <section className="bg-white border-b border-[#E8E1D5] py-8">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">
                  Couple & Planner Hub
                </span>
                <span className="text-xs text-[#81796D]">·</span>
                <span className="text-xs text-[#81796D]">{currentUser.phone}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-4xl text-[#282622] font-normal">
                Namaste, {currentUser.fullName}
              </h1>
              <p className="text-xs sm:text-sm text-[#81796D]">
                Create your wedding workspace, manage events, invite family admins, and generate personalized guest links.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 self-start md:self-auto">
              <button
                type="button"
                onClick={onOpenSupabaseModal}
                className="py-2.5 px-4 rounded-xl border border-[#E8E1D5] bg-[#FAF8F3] hover:border-[#B69A69] text-xs font-medium text-[#282622] flex items-center gap-1.5 transition-colors"
              >
                <Database className="w-3.5 h-3.5 text-[#B69A69]" />
                <span>Database</span>
              </button>

              <button
                type="button"
                onClick={onCreateNewWedding}
                className="py-2.5 px-5 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] transition-all text-xs font-medium tracking-wide flex items-center gap-2 shadow-sm"
              >
                <Plus className="w-4 h-4 text-[#B69A69]" />
                <span>Create a New Wedding</span>
              </button>

              <button
                type="button"
                onClick={onLogout}
                className="py-2.5 px-3.5 rounded-xl border border-[#E8E1D5] text-[#81796D] hover:text-[#282622] hover:bg-[#FAF8F3] transition-colors text-xs font-medium flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          {userWeddings.length > 0 && (
            <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-4 border-t border-[#E8E1D5]">
              <div className="flex items-center gap-1 bg-[#FAF8F3] p-1 rounded-xl border border-[#E8E1D5] self-start">
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    filter === 'all'
                      ? 'bg-white text-[#282622] shadow-xs'
                      : 'text-[#81796D] hover:text-[#282622]'
                  }`}
                >
                  Your Weddings ({userWeddings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('upcoming')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    filter === 'upcoming'
                      ? 'bg-white text-[#282622] shadow-xs'
                      : 'text-[#81796D] hover:text-[#282622]'
                  }`}
                >
                  Upcoming
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('shared')}
                  className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors ${
                    filter === 'shared'
                      ? 'bg-white text-[#282622] shadow-xs'
                      : 'text-[#81796D] hover:text-[#282622]'
                  }`}
                >
                  Shared with Me
                </button>
              </div>

              <div className="relative w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#81796D] absolute left-3 top-3 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search weddings..."
                  className="w-full pl-8 pr-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] focus:border-[#B69A69] focus:bg-white outline-none"
                />
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Main Wedding Cards Grid */}
      <section className="max-w-7xl mx-auto px-6 py-12 space-y-10">
        <div>
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl text-[#282622] font-semibold">Your Weddings</h2>
              <p className="text-xs text-[#81796D]">
                {userWeddings.length === 0
                  ? 'Get started by creating your wedding workspace below.'
                  : 'Select a celebration to open its administration workspace.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* Create New Wedding Prominent Card */}
            <div
              onClick={onCreateNewWedding}
              className="group rounded-2xl border-2 border-dashed border-[#E8E1D5] hover:border-[#B69A69] bg-white/70 hover:bg-white p-8 flex flex-col items-center justify-center text-center cursor-pointer transition-all min-h-[360px] space-y-4"
            >
              <div className="w-14 h-14 rounded-2xl bg-[#FAF8F3] border border-[#E8E1D5] group-hover:border-[#B69A69] flex items-center justify-center text-[#B69A69] transition-transform group-hover:scale-105 shadow-xs">
                <Plus className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h3 className="font-serif text-xl font-semibold text-[#282622]">
                  + Create a New Wedding
                </h3>
                <p className="text-xs text-[#81796D] max-w-xs leading-relaxed">
                  Set up functions (Haldi, Mehendi, Sangeet, Wedding), invite family co-planners, and generate guest links.
                </p>
              </div>
              <span className="py-2 px-4 rounded-xl border border-[#E8E1D5] text-xs font-medium text-[#282622] group-hover:bg-[#FAF8F3] group-hover:border-[#B69A69] transition-colors">
                Launch Setup Wizard
              </span>
            </div>

            {/* Wedding Cards */}
            {filteredWeddings.map(wedding => {
              const stats = weddingStorage.getWeddingStats(wedding.id);
              const events = weddingStorage.getEvents(wedding.id);
              const members = weddingStorage.getMembers(wedding.id);
              const currentMember = members.find(m => m.userId === currentUser.id);
              const roleLabel = currentMember ? currentMember.role : wedding.createdBy === currentUser.id ? 'owner' : 'admin';

              return (
                <div
                  key={wedding.id}
                  className="bg-white rounded-2xl border border-[#E8E1D5] overflow-hidden shadow-xs hover:shadow-md hover:border-[#B69A69]/50 transition-all flex flex-col group"
                >
                  <div className="relative aspect-[16/10] overflow-hidden bg-[#F2EDE3]">
                    <img
                      src={wedding.coverImage}
                      alt={wedding.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent flex flex-col justify-between p-4 text-white">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-xs text-white border border-white/20">
                          Role: {roleLabel.toUpperCase()}
                        </span>
                        <span className="text-[10px] text-white/90 font-medium">
                          {wedding.status === 'planning' ? 'Planning Active' : wedding.status}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-serif text-2xl text-white font-normal drop-shadow-sm">
                          {wedding.brideName} & {wedding.groomName}
                        </h3>
                        <p className="text-xs text-white/80 flex items-center gap-1.5 mt-0.5">
                          <MapPin className="w-3.5 h-3.5 text-[#B69A69]" />
                          <span>{wedding.location}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-center justify-between text-xs text-[#81796D] border-b border-[#E8E1D5] pb-3">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5 text-[#B69A69]" />
                          <span>
                            {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                            })}
                          </span>
                        </div>
                        <span className="font-medium text-[#282622]">
                          {events.length} Functions
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-center text-xs">
                        <div className="p-2 bg-[#FAF8F3] rounded-lg border border-[#E8E1D5]">
                          <p className="font-serif text-base font-semibold text-[#282622] tabular-nums">
                            {stats.totalGuestHouseholds}
                          </p>
                          <p className="text-[10px] text-[#81796D]">Households</p>
                        </div>
                        <div className="p-2 bg-[#FAF8F3] rounded-lg border border-[#E8E1D5]">
                          <p className="font-serif text-base font-semibold text-[#83977B] tabular-nums">
                            {stats.totalConfirmedAttendees}
                          </p>
                          <p className="text-[10px] text-[#81796D]">Confirmed</p>
                        </div>
                        <div className="p-2 bg-[#FAF8F3] rounded-lg border border-[#E8E1D5]">
                          <p className="font-serif text-base font-semibold text-[#B69A69] tabular-nums">
                            {stats.totalVegCount}
                          </p>
                          <p className="text-[10px] text-[#81796D]">Veg Meals</p>
                        </div>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onOpenWedding(wedding.id)}
                        className="flex-1 py-2.5 px-4 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] text-xs font-medium transition-colors flex items-center justify-center gap-1.5"
                      >
                        <span>Open Workspace</span>
                        <ArrowRight className="w-3.5 h-3.5 text-[#B69A69]" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const parties = weddingStorage.getGuestParties(wedding.id);
                          onOpenGuestPreview(parties[0]?.invitationToken);
                        }}
                        className="py-2.5 px-3 rounded-xl border border-[#E8E1D5] hover:border-[#B69A69] hover:bg-[#FAF8F3] text-[#282622] text-xs font-medium transition-colors"
                      >
                        Guest View
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sample Workspace Helper for Newly Registered Couples */}
        {userWeddings.length === 0 && allWeddings.length > 0 && (
          <div className="p-6 bg-white rounded-2xl border border-[#E8E1D5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <Sparkles className="w-5 h-5 text-[#B69A69] shrink-0 mt-0.5" />
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#282622]">
                  Want to inspect a populated wedding first?
                </h3>
                <p className="text-xs text-[#81796D]">
                  Open the sample Udaipur Palace wedding workspace to see events, guest links, and dietary analytics in action.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onOpenWedding(allWeddings[0].id)}
              className="py-2 px-4 rounded-xl border border-[#E8E1D5] hover:border-[#B69A69] bg-[#FAF8F3] text-xs font-medium text-[#282622] whitespace-nowrap"
            >
              Open Sample Wedding &rarr;
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
