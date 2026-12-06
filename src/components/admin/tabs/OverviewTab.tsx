import {
  Users,
  CheckCircle2,
  Clock,
  UtensilsCrossed,
  Bell,
  ArrowRight,
  MapPin,
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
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
      {/* Wedding Hero Banner Card — Deep Maroon Royal Banner */}
      <div className="relative rounded-2xl overflow-hidden border border-[#C99A45]/45 bg-[#781B32] text-[#FFFDF9] p-6 sm:p-8 shadow-sm">
        <div
          className="absolute inset-0 opacity-25 bg-cover bg-center"
          style={{ backgroundImage: `url(${wedding.coverImage})` }}
        />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-serif tracking-[0.18em] text-[#F5C542] text-xs uppercase font-semibold">
                Wedding Workspace
              </span>
              <span className="text-[#FFF5E6]/45">·</span>
              <span className="text-xs text-[#FFF5E6] font-medium flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#F5C542]" />
                Live RSVP Sync Active
              </span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl text-[#FFFDF9] font-medium">
              {wedding.title}
            </h2>
            <p className="text-xs sm:text-sm text-[#FFF5E6]/90 flex flex-wrap items-center gap-2">
              <MapPin className="w-4 h-4 text-[#F5C542]" />
              <span>{wedding.location}</span>
              <span>·</span>
              <span>
                {new Date(wedding.weddingDate).toLocaleDateString('en-US', {
                  month: 'long',
                  day: 'numeric',
                  year: 'numeric',
                })}
              </span>
            </p>
          </div>

          {/* Countdown & Quick Action */}
          <div className="flex items-center gap-4 bg-[#3B1620]/65 backdrop-blur-md px-5 py-3 rounded-xl border border-[#F5C542]/30 self-start md:self-auto">
            <div className="text-center pr-4 border-r border-[#FFF5E6]/20">
              <p className="font-serif text-3xl font-semibold text-[#F5C542] tabular-nums">{daysLeft}</p>
              <p className="text-[10px] uppercase tracking-wider text-[#FFF5E6]/80">Days Until Vows</p>
            </div>
            <div>
              <button
                onClick={() => onNavigateTab('invitations')}
                className="py-2 px-3.5 bg-[#F4A51C] hover:bg-[#F5C542] text-[#3B1620] font-semibold rounded-lg text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Share Invites</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#781B32]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Real-Time Statistics Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-serif text-xl text-[#3B1620] font-semibold">Live Attendance &amp; Headcounts</h3>
          <span className="text-xs text-[#6E5056]">Derived directly from individual guest RSVPs</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Total Invited */}
          <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#6E5056]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Invited Capacity</span>
              <Users className="w-4 h-4 text-[#F4A51C]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#3B1620] tabular-nums">
              {stats.totalMaxAllowedCapacity}
            </p>
            <p className="text-xs text-[#6E5056]">
              Across <strong className="text-[#3B1620]">{stats.totalGuestHouseholds}</strong> guest households
            </p>
          </div>

          {/* Card 2: Confirmed Attendees */}
          <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#6E5056]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Confirmed Attendees</span>
              <CheckCircle2 className="w-4 h-4 text-[#477A50]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#477A50] tabular-nums">
              {stats.totalConfirmedAttendees}
            </p>
            <p className="text-xs text-[#6E5056]">
              <strong className="text-[#3B1620]">{stats.totalDeclinedCount}</strong> declined invitation
            </p>
          </div>

          {/* Card 3: Vegetarian Meals */}
          <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#6E5056]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Vegetarian Headcount</span>
              <UtensilsCrossed className="w-4 h-4 text-[#477A50]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#3B1620] tabular-nums">
              {stats.totalVegCount}
            </p>
            <p className="text-xs text-[#6E5056]">
              Pure vegetarian &amp; Jain culinary preferences
            </p>
          </div>

          {/* Card 4: Non-Vegetarian / Special */}
          <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
            <div className="flex items-center justify-between text-[#6E5056]">
              <span className="text-[11px] font-medium uppercase tracking-wider">Non-Veg &amp; Special</span>
              <UtensilsCrossed className="w-4 h-4 text-[#C62828]" />
            </div>
            <p className="font-serif text-3xl font-semibold text-[#C62828] tabular-nums">
              {stats.totalNonVegCount + stats.totalSpecialDietaryCount}
            </p>
            <p className="text-xs text-[#6E5056]">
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
            <h3 className="font-serif text-xl text-[#3B1620] font-semibold">
              Celebration Functions ({events.length})
            </h3>
            <button
              onClick={() => onNavigateTab('events')}
              className="text-xs text-[#C62828] font-semibold hover:underline flex items-center gap-1"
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
                  className="bg-[#FFFDF9] p-4 rounded-xl border border-[#ECD8C4] hover:border-[#C62828]/50 transition-all cursor-pointer shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 group"
                >
                  <div className="flex items-center gap-3.5">
                    <img
                      src={evt.coverImage}
                      alt={evt.name}
                      referrerPolicy="no-referrer"
                      className="w-14 h-14 rounded-lg object-cover border border-[#ECD8C4]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] uppercase font-semibold text-[#C62828]">
                          Function 0{idx + 1}
                        </span>
                        <span className="text-[10px] text-[#6E5056]">·</span>
                        <span className="text-[10px] text-[#6E5056]">{evt.startTime}</span>
                      </div>
                      <h4 className="font-serif text-lg text-[#3B1620] font-semibold group-hover:text-[#C62828] transition-colors">
                        {evt.name}
                      </h4>
                      <p className="text-xs text-[#6E5056] flex items-center gap-1 truncate max-w-xs">
                        <MapPin className="w-3 h-3 text-[#6E5056] shrink-0" />
                        <span className="truncate">{evt.venueName}</span>
                      </p>
                    </div>
                  </div>

                  {/* Attendance Breakdown Mini Badge */}
                  <div className="flex items-center gap-4 text-xs text-[#6E5056] sm:text-right border-t sm:border-t-0 pt-2 sm:pt-0 border-[#ECD8C4]">
                    <div>
                      <p className="font-serif text-base font-semibold text-[#477A50] tabular-nums">
                        {breakdown ? breakdown.confirmedAttendees : 0} Confirmed
                      </p>
                      <p className="text-[10px] text-[#6E5056]">
                        {breakdown ? `${breakdown.veg} Veg · ${breakdown.nonVeg} Non-Veg` : '0 RSVP'}
                      </p>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#6E5056] group-hover:text-[#C62828] transition-transform group-hover:translate-x-0.5" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Recent Announcements & Activity (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Announcements */}
          <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#ECD8C4] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECD8C4]">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#C62828]" />
                <h4 className="font-serif text-lg text-[#3B1620] font-semibold">Announcements</h4>
              </div>
              <button
                onClick={() => onNavigateTab('announcements')}
                className="text-xs text-[#C62828] font-medium hover:underline"
              >
                View all
              </button>
            </div>

            <div className="space-y-3">
              {announcements.length === 0 ? (
                <p className="text-xs text-[#6E5056] italic">No announcements published yet.</p>
              ) : (
                announcements.map(ann => (
                  <div key={ann.id} className="p-3 bg-[#FFF5E6] rounded-xl border border-[#ECD8C4] space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-semibold text-[#C62828]">
                        {ann.priority === 'pinned' ? 'Pinned Update' : 'Broadcast'}
                      </span>
                      <span className="text-[10px] text-[#6E5056]">
                        {new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <h5 className="text-xs font-semibold text-[#3B1620]">{ann.title}</h5>
                    <p className="text-xs text-[#6E5056] line-clamp-2 leading-relaxed">{ann.message}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Activity Stream */}
          <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#ECD8C4] shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#ECD8C4]">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-[#F4A51C]" />
                <h4 className="font-serif text-lg text-[#3B1620] font-semibold">Recent Activity</h4>
              </div>
            </div>

            <div className="space-y-3">
              {activities.map(act => (
                <div key={act.id} className="flex items-start gap-3 text-xs">
                  <div className="w-2 h-2 rounded-full bg-[#F4A51C] mt-1.5 shrink-0" />
                  <div className="space-y-0.5">
                    <p className="text-[#3B1620]">
                      <strong className="font-semibold">{act.userName}</strong> · {act.action}
                    </p>
                    <p className="text-[#6E5056]">{act.description}</p>
                    <p className="text-[10px] text-[#6E5056]/80">
                      {new Date(act.createdAt).toLocaleDateString('en-US', {
                        hour: 'numeric',
                        minute: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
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
