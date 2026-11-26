import {
  Users,
  CheckCircle2,
  Clock,
  UtensilsCrossed,
  Calendar,
  Bell,
  ArrowRight,
  TrendingUp,
  MapPin,
  HeartHandshake
} from 'lucide-react';
import { Wedding, WeddingEvent, Announcement, ActivityLog } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface OverviewTabProps {
  wedding: Wedding;
  onNavigateTab: (tabId: string) => void;
  onSelectEvent: (eventId: string) => void;
}

export function OverviewTab({ wedding, onNavigateTab, onSelectEvent }: OverviewTabProps) {
  const stats = weddingStorage.getWeddingStats(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const announcements = weddingStorage.getAnnouncements(wedding.id).slice(0, 3);
  const activities = weddingStorage.getActivityLogs(wedding.id).slice(0, 5);

  const calculateDaysLeft = () => {
    const diff = new Date(wedding.weddingDate).getTime() - new Date().getTime();
    return Math.max(0, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  const daysLeft = calculateDaysLeft();

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Wedding Hero Banner Card */}
      <div className="relative rounded-2xl overflow-hidden border border-[#E8E1D5] bg-[#282622] text-white p-6 sm:p-8 shadow-sm">
        <div className="absolute inset-0 opacity-20 bg-cover bg-center" style={{ backgroundImage: `url(${wedding.coverImage})` }} />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex items-center gap-2">
              <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">
                Wedding Workspace
              </span>
              <span className="text-white/40">·</span>
              <span className="text-xs text-[#83977B] font-medium flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#83977B]" />
                Live RSVP Sync Active
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal">
              {wedding.title}
            </h2>
            <p className="text-xs sm:text-sm text-white/80 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#B69A69]" />
              <span>{wedding.location}</span>
              <span>·</span>
              <span>{new Date(wedding.weddingDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
            </p>
          </div>

          {/* Countdown & Quick Action */}
          <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md px-5 py-3 rounded-xl border border-white/10 self-start md:self-auto">
            <div className="text-center pr-4 border-r border-white/15">
              <p className="font-serif text-3xl font-semibold text-[#FAF8F3] tabular-nums">{daysLeft}</p>
              <p className="text-[10px] uppercase tracking-wider text-white/70">Days Until Vows</p>
            </div>
            <div>
              <button
                onClick={() => onNavigateTab('invitations')}
                className="py-2 px-3.5 bg-[#B69A69] hover:bg-[#a68a59] text-[#282622] font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Share Invites</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Statistics Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-xl text-[#282622] font-semibold">Live Attendance & Headcounts</h3>
          <span className="text-xs text-[#81796D]">Derived directly from individual guest RSVPs</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Invited */}
          <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#81796D]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Invited Capacity</span>
              <Users className="w-4 h-4 text-[#B69A69]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#282622] tabular-nums">
              {stats.totalMaxAllowedCapacity}
            </p>
            <p className="text-xs text-[#81796D]">
              Across <strong className="text-[#282622]">{stats.totalGuestHouseholds}</strong> guest households
            </p>
          </div>

          {/* Card 2: Confirmed Attendees */}
          <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#81796D]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Confirmed Attendees</span>
              <CheckCircle2 className="w-4 h-4 text-[#83977B]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#83977B] tabular-nums">
              {stats.totalConfirmedAttendees}
            </p>
            <p className="text-xs text-[#81796D]">
              <strong className="text-[#282622]">{stats.totalDeclinedCount}</strong> declined invitation
            </p>
          </div>

          {/* Card 3: Vegetarian Meals */}
          <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#81796D]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Vegetarian Headcount</span>
              <UtensilsCrossed className="w-4 h-4 text-[#83977B]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#282622] tabular-nums">
              {stats.totalVegCount}
            </p>
            <p className="text-xs text-[#81796D]">
              Pure vegetarian & Jain culinary preferences
            </p>
          </div>

          {/* Card 4: Non-Vegetarian / Special */}
          <div className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#81796D]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Non-Veg & Special</span>
              <UtensilsCrossed className="w-4 h-4 text-[#B69A69]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#282622] tabular-nums">
              {stats.totalNonVegCount + stats.totalSpecialDietaryCount}
            </p>
            <p className="text-xs text-[#81796D]">
              {stats.totalNonVegCount} Non-Veg · {stats.totalSpecialDietaryCount} Special dietary
            </p>
          </div>
        </div>
      </div>

      {/* Two Column Layout: Upcoming Functions & Live Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Event Progress & List (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#282622] font-semibold">
              Celebration Functions ({events.length})
            </h3>
            <button
              onClick={() => onNavigateTab('events')}
              className="text-xs text-[#B69A69] font-medium hover:underline flex items-center gap-1"
            >
              <span>Manage Functions</span>
              <ArrowRight className="w-3 h-3" />
            </button>
          </div>

          <div className="space-y-3">
            {events.map((evt, idx) => {
              const breakdown = stats.eventBreakdowns.find(b => b.event.id === evt.id);
              return (
                <div
                  key={evt.id}
                  onClick={() => onSelectEvent(evt.id)}
                  className="bg-white p-4 rounded-xl border border-[#E8E1D5] hover:border-[#B69A69] transition-all cursor-pointer shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={evt.coverImage}
                      alt={evt.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover border border-[#E8E1D5]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-semibold text-[#B69A69]">
                          Function 0{idx + 1}
                        </span>
                        <span className="text-[10px] text-[#81796D]">·</span>
                        <span className="text-[10px] text-[#81796D]">{evt.startTime}</span>
                      </div>
                      <h4 className="font-serif text-lg text-[#282622] font-semibold group-hover:text-[#B69A69] transition-colors">
                        {evt.name}
                      </h4>
                      <p className="text-xs text-[#81796D] flex items-center gap-1 truncate max-w-xs">
                        <MapPin className="w-3 h-3 text-[#81796D] shrink-0" />
                        <span className="truncate">{evt.venueName}</span>
                      </p>
                    </div>
                  </div>

                  {/* Attendance Breakdown Mini Badge */}
                  <div className="flex items-center gap-4 text-xs text-[#81796D] sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-[#E8E1D5]">
                    <div>
                      <p className="font-serif text-base font-semibold text-[#83977B] tabular-nums">
                        {breakdown ? breakdown.confirmedAttendees : 0} Confirmed
                      </p>
                      <p className="text-[10px] text-[#81796D]">
                        {breakdown ? `${breakdown.veg} Veg · ${breakdown.nonVeg} Non-Veg` : '0 RSVP'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#81796D] group-hover:text-[#B69A69] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recent Announcements & Activity (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Announcements */}
          <div className="bg-white p-5 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E1D5]">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#B69A69]" />
                <h4 className="font-serif text-lg text-[#282622] font-semibold">Announcements</h4>
              </div>
              <button
                onClick={() => onNavigateTab('announcements')}
                className="text-xs text-[#B69A69] hover:underline"
              >
                View all
              </button>
            </div>

            <div className="space-y-3">
              {announcements.length === 0 ? (
                <p className="text-xs text-[#81796D] italic">No announcements published yet.</p>
              ) : (
                announcements.map(ann => (
                  <div key={ann.id} className="p-3 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-semibold text-[#B69A69]">
                        {ann.priority === 'pinned' ? '📌 Pinned Update' : 'Broadcast'}
                      </span>
                      <span className="text-[10px] text-[#81796D]">
                        {new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <h5 className="text-xs font-semibold text-[#282622]">{ann.title}</h5>
                    <p className="text-xs text-[#81796D] line-clamp-2 leading-relaxed">{ann.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity Stream */}
          <div className="bg-white p-5 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E8E1D5]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#B69A69]" />
                <h4 className="font-serif text-lg text-[#282622] font-semibold">Recent Activity</h4>
              </div>
            </div>

            <div className="space-y-3">
              {activities.map(act => (
                <div key={act.id} className="flex items-start gap-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-[#B69A69] mt-1.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[#282622]">
                      <strong className="font-medium">{act.userName}</strong> · {act.action}
                    </p>
                    <p className="text-[#81796D]">{act.description}</p>
                    <p className="text-[10px] text-[#81796D]/70">
                      {new Date(act.createdAt).toLocaleDateString('en-US', { hour: 'numeric', minute: 'numeric', month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
