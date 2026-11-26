import { useState } from 'react';
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Sparkles,
  ExternalLink,
  Users
} from 'lucide-react';
import { Wedding, WeddingEvent, EventType } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface EventsTabProps {
  wedding: Wedding;
  onSelectEvent: (eventId: string) => void;
}

export function EventsTab({ wedding, onSelectEvent }: EventsTabProps) {
  const events = weddingStorage.getEvents(wedding.id);
  const stats = weddingStorage.getWeddingStats(wedding.id);

  // New Event Modal
  const [isAddingEvent, setIsAddingEvent] = useState(false);
  const [name, setName] = useState('');
  const [type, setType] = useState<EventType>('custom');
  const [date, setDate] = useState(wedding.weddingDate);
  const [startTime, setStartTime] = useState('11:00 AM');
  const [endTime, setEndTime] = useState('02:30 PM');
  const [venueName, setVenueName] = useState(wedding.location);
  const [venueAddress, setVenueAddress] = useState(wedding.location);
  const [dressCode, setDressCode] = useState('');
  const [mapUrl, setMapUrl] = useState('');

  const handleCreateEvent = () => {
    if (!name.trim()) return;
    const coverImage = weddingStorage.getCoverForEventType(type);

    weddingStorage.createEvent({
      weddingId: wedding.id,
      name: name.trim(),
      type,
      date,
      startTime: startTime.trim(),
      endTime: endTime.trim(),
      venueName: venueName.trim(),
      venueAddress: venueAddress.trim(),
      mapUrl: mapUrl.trim() || undefined,
      coverImage,
      dressCode: dressCode.trim() || 'Festive Indian Ethnic',
      isPublished: true,
      sortOrder: events.length + 1,
    });

    setName('');
    setDressCode('');
    setIsAddingEvent(false);
  };

  const handleDeleteEvent = (e: React.MouseEvent, eventId: string, eventName: string) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${eventName}"? All guest RSVP links for this function will be affected.`)) {
      weddingStorage.deleteEvent(eventId);
    }
  };

  const handleTogglePublish = (e: React.MouseEvent, evt: WeddingEvent) => {
    e.stopPropagation();
    weddingStorage.updateEvent(evt.id, { isPublished: !evt.isPublished });
  };

  const handleMoveOrder = (e: React.MouseEvent, index: number, direction: 'up' | 'down') => {
    e.stopPropagation();
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === events.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const current = events[index];
    const target = events[targetIndex];

    weddingStorage.updateEvent(current.id, { sortOrder: target.sortOrder });
    weddingStorage.updateEvent(target.id, { sortOrder: current.sortOrder });
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">Wedding Celebrations</h3>
          <p className="text-xs text-[#81796D]">
            Manage functions (Haldi, Mehendi, Sangeet, Wedding, Reception). Click any function to customize information sections and schedules.
          </p>
        </div>

        <button
          onClick={() => setIsAddingEvent(true)}
          className="py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#B69A69]" />
          <span>+ Add Celebration</span>
        </button>
      </div>

      {/* Add Event Modal */}
      {isAddingEvent && (
        <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
            <h4 className="font-serif text-xl font-semibold text-[#282622]">Add New Celebration Function</h4>
            <span className="text-xs text-[#81796D]">Step 1 of 1</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Ritual Type</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as any)}
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              >
                <option value="haldi">Haldi</option>
                <option value="mehendi">Mehendi</option>
                <option value="sangeet">Sangeet</option>
                <option value="wedding">Wedding Ceremony (Pheras)</option>
                <option value="reception">Imperial Reception</option>
                <option value="custom">Custom Gathering / Puja</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#81796D] mb-1">Celebration Name *</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="e.g. Sangeet & Musical Night"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
                autoFocus
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Date *</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Start Time</label>
              <input
                type="text"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                placeholder="07:00 PM"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">End Time</label>
              <input
                type="text"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                placeholder="11:30 PM"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#81796D] mb-1">Venue Name *</label>
              <input
                type="text"
                value={venueName}
                onChange={e => setVenueName(e.target.value)}
                placeholder="e.g. The Courtyard Pavilion, Taj Lake Palace"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Google Maps Link</label>
              <input
                type="text"
                value={mapUrl}
                onChange={e => setMapUrl(e.target.value)}
                placeholder="https://maps.google.com/..."
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-medium text-[#81796D] mb-1">Dress Code Recommendation</label>
              <input
                type="text"
                value={dressCode}
                onChange={e => setDressCode(e.target.value)}
                placeholder="e.g. Traditional silks, warm yellow and gold pastels"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E1D5]">
            <button
              onClick={() => setIsAddingEvent(false)}
              className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D] hover:bg-[#FAF8F3]"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateEvent}
              className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium shadow-xs"
            >
              Save & Create Function
            </button>
          </div>
        </div>
      )}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((evt, idx) => {
          const breakdown = stats.eventBreakdowns.find(b => b.event.id === evt.id);
          return (
            <div
              key={evt.id}
              onClick={() => onSelectEvent(evt.id)}
              className="bg-white rounded-2xl border border-[#E8E1D5] overflow-hidden shadow-xs hover:shadow-md hover:border-[#B69A69] transition-all cursor-pointer flex flex-col justify-between group"
            >
              {/* Cover Image & Header Badges */}
              <div className="relative aspect-[16/10] bg-[#F2EDE3] overflow-hidden">
                <img
                  src={evt.coverImage}
                  alt={evt.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-white/20 backdrop-blur-xs text-white border border-white/20">
                      0{idx + 1} · {evt.type.toUpperCase()}
                    </span>
                    <button
                      onClick={e => handleTogglePublish(e, evt)}
                      className={`text-[10px] px-2 py-0.5 rounded-md font-medium backdrop-blur-xs border ${
                        evt.isPublished
                          ? 'bg-emerald-900/60 text-emerald-200 border-emerald-400/40'
                          : 'bg-amber-900/60 text-amber-200 border-amber-400/40'
                      }`}
                      title="Click to toggle publish status"
                    >
                      {evt.isPublished ? 'Published' : 'Draft'}
                    </button>
                  </div>

                  <div>
                    <h4 className="font-serif text-xl font-normal text-white">
                      {evt.name}
                    </h4>
                    <p className="text-xs text-white/80 flex items-center gap-1.5 mt-0.5">
                      <Clock className="w-3.5 h-3.5 text-[#B69A69]" />
                      <span>{evt.startTime} – {evt.endTime}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Card Body */}
              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs text-[#81796D]">
                    <Calendar className="w-3.5 h-3.5 text-[#B69A69]" />
                    <span>{new Date(evt.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>

                  <div className="flex items-start gap-1.5 text-xs text-[#81796D]">
                    <MapPin className="w-3.5 h-3.5 text-[#B69A69] shrink-0 mt-0.5" />
                    <span className="line-clamp-1">{evt.venueName}</span>
                  </div>

                  {/* Realtime Attendance Count */}
                  <div className="p-2.5 bg-[#FAF8F3] rounded-xl border border-[#E8E1D5] flex items-center justify-between text-xs">
                    <span className="text-[#81796D]">Confirmed RSVP:</span>
                    <span className="font-serif text-sm font-semibold text-[#83977B] tabular-nums">
                      {breakdown ? `${breakdown.confirmedAttendees} Attendees` : '0 Attendees'}
                    </span>
                  </div>
                </div>

                {/* Footer Controls: Reorder, Edit, Delete */}
                <div className="pt-2 border-t border-[#E8E1D5] flex items-center justify-between text-xs text-[#81796D]">
                  <div className="flex items-center gap-1">
                    <button
                      onClick={e => handleMoveOrder(e, idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 hover:text-[#282622] disabled:opacity-30"
                      title="Move function up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={e => handleMoveOrder(e, idx, 'down')}
                      disabled={idx === events.length - 1}
                      className="p-1 hover:text-[#282622] disabled:opacity-30"
                      title="Move function down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-xs text-[#B69A69] font-medium group-hover:underline">
                      Open Sections &rarr;
                    </span>
                    <button
                      onClick={e => handleDeleteEvent(e, evt.id, evt.name)}
                      className="p-1 text-[#81796D] hover:text-red-600 transition-colors"
                      title="Delete function"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
