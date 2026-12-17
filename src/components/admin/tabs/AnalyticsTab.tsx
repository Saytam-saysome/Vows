import { useState } from 'react';
import {
  Download,
  UtensilsCrossed,
  Sparkles,
  Search,
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface AnalyticsTabProps {
  wedding: Wedding;
}

export function AnalyticsTab({ wedding }: AnalyticsTabProps) {
  const stats = weddingStorage.getWeddingStats(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const rsvps = weddingStorage.getRSVPs(wedding.id);
  const guests = weddingStorage.getGuestParties(wedding.id);

  const [selectedEventId, setSelectedEventId] = useState<string>('all');
  const [attendeeSearch, setAttendeeSearch] = useState('');

  const handleExportCSV = () => {
    const csvContent = weddingStorage.generateRSVPExportCSV(wedding.id);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `VOWS_RSVP_Export_${wedding.brideName}_${wedding.groomName}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Compile individual attendee rows
  const allAttendeeRows: {
    guestHousehold: string;
    phone: string;
    eventName: string;
    attendeeName: string;
    foodPreference: string;
    dietaryNotes: string;
    status: string;
  }[] = [];

  rsvps.forEach(r => {
    const guest = guests.find(g => g.id === r.guestPartyId);
    const evt = events.find(e => e.id === r.eventId);
    if (!guest || !evt) return;

    if (selectedEventId !== 'all' && r.eventId !== selectedEventId) return;

    if (r.status === 'attending' && r.attendees.length > 0) {
      r.attendees.forEach(a => {
        allAttendeeRows.push({
          guestHousehold: guest.primaryName,
          phone: guest.phone,
          eventName: evt.name,
          attendeeName: a.name,
          foodPreference: a.foodPreference,
          dietaryNotes: a.dietaryNotes || 'Standard',
          status: 'Attending',
        });
      });
    } else {
      allAttendeeRows.push({
        guestHousehold: guest.primaryName,
        phone: guest.phone,
        eventName: evt.name,
        attendeeName: `${guest.primaryName} (Declined)`,
        foodPreference: 'None',
        dietaryNotes: '-',
        status: r.status === 'not_attending' ? 'Declined' : 'Maybe',
      });
    }
  });

  const filteredRows = allAttendeeRows.filter(row =>
    row.attendeeName.toLowerCase().includes(attendeeSearch.toLowerCase()) ||
    row.guestHousehold.toLowerCase().includes(attendeeSearch.toLowerCase()) ||
    row.foodPreference.toLowerCase().includes(attendeeSearch.toLowerCase()) ||
    row.dietaryNotes.toLowerCase().includes(attendeeSearch.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Header & Export Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECD8C4]">
        <div>
          <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
            Real-Time Attendance &amp; Culinary Analytics
          </h3>
          <p className="text-xs text-[#6E5056]">
            Precision individual headcount calculation to prevent food wastage and streamline caterer preparations.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="py-2.5 px-4 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors flex items-center gap-2 shadow-xs self-start sm:self-auto whitespace-nowrap"
        >
          <Download className="w-4 h-4 text-[#F5C542]" />
          <span>Export Master CSV for Caterers</span>
        </button>
      </div>

      {/* Aggregate Dietary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#6E5056]">
            <span className="text-xs uppercase font-medium tracking-wider">Vegetarian Headcount</span>
            <UtensilsCrossed className="w-4 h-4 text-[#477A50]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#477A50] tabular-nums">
            {stats.totalVegCount}
          </p>
          <p className="text-xs text-[#6E5056]">
            Includes pure vegetarian, sattvic, and Jain meal requirements
          </p>
        </div>

        <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#6E5056]">
            <span className="text-xs uppercase font-medium tracking-wider">Non-Vegetarian Headcount</span>
            <UtensilsCrossed className="w-4 h-4 text-[#C62828]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#C62828] tabular-nums">
            {stats.totalNonVegCount}
          </p>
          <p className="text-xs text-[#6E5056]">
            Gourmet meats, kebabs, seafood, and imperial specialties
          </p>
        </div>

        <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#6E5056]">
            <span className="text-xs uppercase font-medium tracking-wider">Special Dietary &amp; Allergies</span>
            <Sparkles className="w-4 h-4 text-[#D93672]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#D93672] tabular-nums">
            {stats.totalSpecialDietaryCount}
          </p>
          <p className="text-xs text-[#6E5056]">
            Gluten-free, vegan, nut-free &amp; child meal provisions
          </p>
        </div>
      </div>

      {/* Event-by-Event Breakdown Comparison Table */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
            Function-Wise Comparative Attendance
          </h4>
          <span className="text-xs text-[#6E5056]">Live synchronization across all guest RSVPs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FDF0EB] text-[#6E5056] border-b border-[#ECD8C4] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold">Function</th>
                <th className="py-3 px-4 font-semibold text-center">Invited Parties</th>
                <th className="py-3 px-4 font-semibold text-center">Confirmed Attendees</th>
                <th className="py-3 px-4 font-semibold text-center">Veg Meals</th>
                <th className="py-3 px-4 font-semibold text-center">Non-Veg Meals</th>
                <th className="py-3 px-4 font-semibold text-center">Special Diet</th>
                <th className="py-3 px-4 font-semibold text-right">Response Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECD8C4]">
              {stats.eventBreakdowns.map(row => (
                <tr key={row.event.id} className="hover:bg-[#FFF5E6]/70 transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#3B1620]">
                    <p className="font-serif text-sm font-semibold">{row.event.name}</p>
                    <p className="text-[11px] text-[#6E5056]">{row.event.startTime} · {row.event.venueName}</p>
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums">
                    {row.invitedPartiesCount} Households ({row.invitedCapacity} max)
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#477A50]">
                    {row.confirmedAttendees} Attendees
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#477A50]">
                    {row.veg}
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#C62828]">
                    {row.nonVeg}
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#D93672]">
                    {row.special}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-[#ECD8C4] rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-[#477A50] h-full rounded-full"
                          style={{ width: `${row.responseRatePercent}%` }}
                        />
                      </div>
                      <span className="tabular-nums font-semibold text-[#3B1620]">{row.responseRatePercent}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Searchable Individual Attendee Master List */}
      <div className="bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-serif text-xl font-semibold text-[#3B1620]">Individual Attendee Master List</h4>
            <p className="text-xs text-[#6E5056]">Search specific guests to verify dietary requirements and allergens</p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedEventId}
              onChange={e => setSelectedEventId(e.target.value)}
              className="px-3 py-1.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
            >
              <option value="all">All Functions</option>
              {events.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#6E5056] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={attendeeSearch}
                onChange={e => setAttendeeSearch(e.target.value)}
                placeholder="Search attendee..."
                className="pl-8 pr-3 py-1.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FDF0EB] text-[#6E5056] border-b border-[#ECD8C4] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 font-semibold">Attendee Name</th>
                <th className="py-3 px-4 font-semibold">Household</th>
                <th className="py-3 px-4 font-semibold">Function</th>
                <th className="py-3 px-4 font-semibold">Food Preference</th>
                <th className="py-3 px-4 font-semibold">Dietary Restrictions</th>
                <th className="py-3 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECD8C4]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#6E5056] italic">
                    No matching attendees found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#FFF5E6]/70 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#3B1620]">{row.attendeeName}</td>
                    <td className="py-3 px-4 text-[#6E5056]">{row.guestHousehold}</td>
                    <td className="py-3 px-4 text-[#6E5056]">{row.eventName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          row.foodPreference === 'veg'
                            ? 'bg-[#477A50]/12 text-[#477A50]'
                            : row.foodPreference === 'non_veg'
                            ? 'bg-[#C62828]/12 text-[#C62828]'
                            : row.foodPreference === 'special'
                            ? 'bg-[#D93672]/12 text-[#D93672]'
                            : 'text-[#6E5056]'
                        }`}
                      >
                        {row.foodPreference.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#6E5056]">{row.dietaryNotes}</td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          row.status === 'Attending' ? 'text-[#477A50]' : 'text-[#C62828]'
                        }`}
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
