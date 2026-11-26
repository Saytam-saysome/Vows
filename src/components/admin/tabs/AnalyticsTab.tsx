import { useState } from 'react';
import {
  Download,
  UtensilsCrossed,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  Filter,
  PieChart,
  BarChart3,
  Calendar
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">
            Real-Time Attendance & Culinary Analytics
          </h3>
          <p className="text-xs text-[#81796D]">
            Precision individual headcount calculation to prevent food wastage and streamline caterer preparations.
          </p>
        </div>

        <button
          onClick={handleExportCSV}
          className="py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-2 shadow-xs self-start sm:self-auto"
        >
          <Download className="w-4 h-4 text-[#B69A69]" />
          <span>Export Master CSV for Caterers</span>
        </button>
      </div>

      {/* Aggregate Dietary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-6 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#81796D]">
            <span className="text-xs uppercase font-medium tracking-wider">Vegetarian Headcount</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#83977B]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#83977B] tabular-nums">
            {stats.totalVegCount}
          </p>
          <p className="text-xs text-[#81796D]">
            Includes pure vegetarian, sattvic, and Jain meal requirements
          </p>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#81796D]">
            <span className="text-xs uppercase font-medium tracking-wider">Non-Vegetarian Headcount</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#B69A69]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#B69A69] tabular-nums">
            {stats.totalNonVegCount}
          </p>
          <p className="text-xs text-[#81796D]">
            Gourmet meats, kebabs, seafood, and imperial specialties
          </p>
        </div>

        <div className="p-6 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-2">
          <div className="flex items-center justify-between text-[#81796D]">
            <span className="text-xs uppercase font-medium tracking-wider">Special Dietary & Allergies</span>
            <span className="w-2.5 h-2.5 rounded-full bg-[#C99A9B]" />
          </div>
          <p className="font-serif text-4xl font-semibold text-[#C99A9B] tabular-nums">
            {stats.totalSpecialDietaryCount}
          </p>
          <p className="text-xs text-[#81796D]">
            Gluten-free, vegan, nut-free & child meal provisions
          </p>
        </div>
      </div>

      {/* Event-by-Event Breakdown Comparison Table */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden space-y-4 p-6">
        <div className="flex items-center justify-between">
          <h4 className="font-serif text-xl font-semibold text-[#282622]">
            Function-Wise Comparative Attendance
          </h4>
          <span className="text-xs text-[#81796D]">Live synchronization across all guest RSVPs</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 font-medium">Function</th>
                <th className="py-3 px-4 font-medium text-center">Invited Parties</th>
                <th className="py-3 px-4 font-medium text-center">Confirmed Attendees</th>
                <th className="py-3 px-4 font-medium text-center">Veg Meals</th>
                <th className="py-3 px-4 font-medium text-center">Non-Veg Meals</th>
                <th className="py-3 px-4 font-medium text-center">Special Diet</th>
                <th className="py-3 px-4 font-medium text-right">Response Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1D5]">
              {stats.eventBreakdowns.map(row => (
                <tr key={row.event.id} className="hover:bg-[#FAF8F3]/50 transition-colors">
                  <td className="py-3.5 px-4 font-medium text-[#282622]">
                    <p className="font-serif text-sm font-semibold">{row.event.name}</p>
                    <p className="text-[11px] text-[#81796D]">{row.event.startTime} · {row.event.venueName}</p>
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums">
                    {row.invitedPartiesCount} Households ({row.invitedCapacity} max)
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-semibold text-[#83977B]">
                    {row.confirmedAttendees} Attendees
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-medium text-[#83977B]">
                    {row.veg}
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-medium text-[#B69A69]">
                    {row.nonVeg}
                  </td>

                  <td className="py-3.5 px-4 text-center tabular-nums font-medium text-[#C99A9B]">
                    {row.special}
                  </td>

                  <td className="py-3.5 px-4 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <div className="w-16 bg-[#E8E1D5] rounded-full h-1.5 overflow-hidden">
                        <div
                          className="bg-[#83977B] h-full rounded-full"
                          style={{ width: `${row.responseRatePercent}%` }}
                        />
                      </div>
                      <span className="tabular-nums font-medium text-[#282622]">{row.responseRatePercent}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Searchable Individual Attendee Master List */}
      <div className="bg-white rounded-2xl border border-[#E8E1D5] shadow-xs overflow-hidden space-y-4 p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h4 className="font-serif text-xl font-semibold text-[#282622]">Individual Attendee Master List</h4>
            <p className="text-xs text-[#81796D]">Search specific guests to verify dietary requirements and allergens</p>
          </div>

          <div className="flex items-center gap-3">
            <select
              value={selectedEventId}
              onChange={e => setSelectedEventId(e.target.value)}
              className="px-3 py-1.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
            >
              <option value="all">All Functions</option>
              {events.map(e => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#81796D] absolute left-3 top-2.5 pointer-events-none" />
              <input
                type="text"
                value={attendeeSearch}
                onChange={e => setAttendeeSearch(e.target.value)}
                placeholder="Search attendee..."
                className="pl-8 pr-3 py-1.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F3] text-[#81796D] border-b border-[#E8E1D5] uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4 font-medium">Attendee Name</th>
                <th className="py-3 px-4 font-medium">Household</th>
                <th className="py-3 px-4 font-medium">Function</th>
                <th className="py-3 px-4 font-medium">Food Preference</th>
                <th className="py-3 px-4 font-medium">Dietary Restrictions</th>
                <th className="py-3 px-4 font-medium text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E1D5]">
              {filteredRows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-[#81796D] italic">
                    No matching attendees found.
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#FAF8F3]/50 transition-colors">
                    <td className="py-3 px-4 font-medium text-[#282622]">{row.attendeeName}</td>
                    <td className="py-3 px-4 text-[#81796D]">{row.guestHousehold}</td>
                    <td className="py-3 px-4 text-[#81796D]">{row.eventName}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                          row.foodPreference === 'veg'
                            ? 'bg-emerald-50 text-emerald-800'
                            : row.foodPreference === 'non_veg'
                            ? 'bg-amber-50 text-amber-800'
                            : row.foodPreference === 'special'
                            ? 'bg-rose-50 text-rose-800'
                            : 'text-[#81796D]'
                        }`}
                      >
                        {row.foodPreference.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-[#81796D]">{row.dietaryNotes}</td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-medium ${
                          row.status === 'Attending' ? 'text-[#83977B]' : 'text-red-700'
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
