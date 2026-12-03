import { useState } from 'react';
import {
  Plus,
  Calendar,
  Clock,
  MapPin,
  Trash2,
  ArrowUp,
  ArrowDown,
  Link2,
  Check,
  ExternalLink
} from 'lucide-react';
import { Wedding, WeddingEvent, EventType } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface EventsTabProps {
  wedding: Wedding;
  onSelectEvent: (eventId: string) => void;
  onOpenEventLink?: (eventId: string) => void;
}

export function EventsTab({ wedding, onSelectEvent, onOpenEventLink }: EventsTabProps) {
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

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const handleCreateEvent = async () => {
    if (!name.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    const coverImage = weddingStorage.getCoverForEventType(type);

    try {
      await weddingStorage.createEvent({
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
    } catch (err: any) {
      setActionError(err?.message || 'Failed to create celebration function.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmDeleteEvent = async (e: React.MouseEvent, eventId: string) => {
    e.stopPropagation();
    setActionError(null);
    try {
      await weddingStorage.deleteEvent(eventId);
      setConfirmDeleteId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete celebration function.');
    }
  };

  const handleTogglePublish = async (e: React.MouseEvent, evt: WeddingEvent) => {
    e.stopPropagation();
    setActionError(null);
    try {
      await weddingStorage.updateEvent(evt.id, { isPublished: !evt.isPublished });
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update publish status.');
    }
  };

  const handleCopyEventLink = (e: React.MouseEvent, eventId: string) => {
    e.stopPropagation();
    const url = `${window.location.origin}/?event=${encodeURIComponent(eventId)}`;
    navigator.clipboard.writeText(url);
    setCopiedId(eventId);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleMoveOrder = async (e: React.MouseEvent, index: number, direction: 'up' | 'down') => {
    e.stopPropagation();
    if (direction === 'up' && index === 0) return;
    if (direction === 'down' && index === events.length - 1) return;

    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    const current = events[index];
    const target = events[targetIndex];
    setActionError(null);
    try {
      await Promise.all([
        weddingStorage.updateEvent(current.id, { sortOrder: target.sortOrder }),
        weddingStorage.updateEvent(target.id, { sortOrder: current.sortOrder }),
      ]);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to reorder functions.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">Wedding Celebrations</h3>
          <p className="text-xs text-[#81796D]">
            Manage functions (Haldi, Mehendi, Sangeet, Wedding, Reception). Copy shareable links or click any function to edit schedules.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsAddingEvent(true)}
          className="py-2.5 px-4 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-[#B69A69]" />
          <span>Add Celebration</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Add Event Modal */}
      {isAddingEvent && (
        <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
            <h4 className="font-serif text-xl font-semibold text-[#282622]">Add New Celebration Function</h4>
            <span className="text-xs text-[#81796D]">Function Setup</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Ritual Type</label>
              <select
                value={type}
                onChange={e => setType(e.target.value as EventType)}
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
              type="button"
              onClick={() => setIsAddingEvent(false)}
              className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D] hover:bg-[#FAF8F3]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCreateEvent}
              disabled={isSubmitting}
              className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium shadow-xs"
            >
              {isSubmitting ? 'Saving...' : 'Save & Create Function'}
            </button>
          </div>
        </div>
      )}

      {/* Events Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {events.map((evt, idx) => {
          const breakdown = stats.eventBreakdowns.find(b => b.event.id === evt.id);
          const isConfirmingDelete = confirmDeleteId === evt.id;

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
                      type="button"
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

                  {/* Direct Event Share Link Actions */}
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={e => handleCopyEventLink(e, evt.id)}
                      className="flex-1 py-1.5 px-2.5 bg-[#FAF8F3] hover:bg-white border border-[#E8E1D5] hover:border-[#B69A69] rounded-lg text-[11px] font-medium text-[#282622] flex items-center justify-center gap-1 transition-colors"
                    >
                      {copiedId === evt.id ? (
                        <Check className="w-3 h-3 text-[#83977B]" />
                      ) : (
                        <Link2 className="w-3 h-3 text-[#B69A69]" />
                      )}
                      <span>{copiedId === evt.id ? 'Copied Link!' : 'Copy Event Link'}</span>
                    </button>
                    {onOpenEventLink && (
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          onOpenEventLink(evt.id);
                        }}
                        className="py-1.5 px-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-lg text-[11px] font-medium flex items-center gap-1 transition-colors"
                        title="Open working event link"
                      >
                        <ExternalLink className="w-3 h-3 text-[#B69A69]" />
                        <span>Open</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Footer Controls: Reorder, Edit, Delete */}
                <div className="pt-2 border-t border-[#E8E1D5] flex items-center justify-between text-xs text-[#81796D]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={e => handleMoveOrder(e, idx, 'up')}
                      disabled={idx === 0}
                      className="p-1 hover:text-[#282622] disabled:opacity-30"
                      title="Move function up"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={e => handleMoveOrder(e, idx, 'down')}
                      disabled={idx === events.length - 1}
                      className="p-1 hover:text-[#282622] disabled:opacity-30"
                      title="Move function down"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {isConfirmingDelete ? (
                    <div className="flex items-center gap-1.5" onClick={e => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={e => handleConfirmDeleteEvent(e, evt.id)}
                        className="px-2 py-0.5 bg-red-600 text-white rounded text-[11px] font-medium"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setConfirmDeleteId(null);
                        }}
                        className="px-2 py-0.5 border border-[#E8E1D5] rounded text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[#B69A69] font-medium group-hover:underline">
                        Open Sections &rarr;
                      </span>
                      <button
                        type="button"
                        onClick={e => {
                          e.stopPropagation();
                          setConfirmDeleteId(evt.id);
                        }}
                        className="p-1 text-[#81796D] hover:text-red-600 transition-colors"
                        title="Delete function"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
