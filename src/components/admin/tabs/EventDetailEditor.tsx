import { useState, useEffect } from 'react';
import {
  ArrowLeft,
  Calendar,
  Clock,
  MapPin,
  ExternalLink,
  Plus,
  Trash2,
  Edit2,
  Check,
  Shirt,
  Link2,
  Copy
} from 'lucide-react';
import { WeddingEvent, EventSection } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface EventDetailEditorProps {
  eventId: string;
  onBack: () => void;
  onOpenEventLink?: (eventId: string) => void;
}

export function EventDetailEditor({ eventId, onBack, onOpenEventLink }: EventDetailEditorProps) {
  const [event, setEvent] = useState<WeddingEvent | undefined>(weddingStorage.getEventById(eventId));
  const [sections, setSections] = useState<EventSection[]>([]);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Edit event form state
  const [name, setName] = useState('');
  const [date, setDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [endTime, setEndTime] = useState('');
  const [venueName, setVenueName] = useState('');
  const [venueAddress, setVenueAddress] = useState('');
  const [mapUrl, setMapUrl] = useState('');
  const [dressCode, setDressCode] = useState('');
  const [isPublished, setIsPublished] = useState(true);

  // New section form state
  const [isAddingSection, setIsAddingSection] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState<EventSection['type']>('schedule');
  const [newContent, setNewContent] = useState('');
  const [newLinkUrl, setNewLinkUrl] = useState('');

  const loadData = () => {
    const evt = weddingStorage.getEventById(eventId);
    setEvent(evt);
    if (evt) {
      setName(evt.name);
      setDate(evt.date);
      setStartTime(evt.startTime);
      setEndTime(evt.endTime);
      setVenueName(evt.venueName);
      setVenueAddress(evt.venueAddress);
      setMapUrl(evt.mapUrl || '');
      setDressCode(evt.dressCode || '');
      setIsPublished(evt.isPublished);
      setSections(weddingStorage.getSections(eventId));
    }
  };

  useEffect(() => {
    loadData();
    window.addEventListener('vows_database_change', loadData);
    return () => window.removeEventListener('vows_database_change', loadData);
  }, [eventId]);

  if (!event) {
    return (
      <div className="p-8 text-center space-y-4">
        <p className="text-sm text-[#81796D]">Event not found</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-[#282622] text-white rounded-xl text-xs"
        >
          &larr; Back to Events
        </button>
      </div>
    );
  }

  const eventUrl = `${window.location.origin}/?event=${encodeURIComponent(event.id)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(eventUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleSaveEventDetails = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await weddingStorage.updateEvent(eventId, {
        name: name.trim(),
        date,
        startTime: startTime.trim(),
        endTime: endTime.trim(),
        venueName: venueName.trim(),
        venueAddress: venueAddress.trim(),
        mapUrl: mapUrl.trim() || undefined,
        dressCode: dressCode.trim() || undefined,
        isPublished,
      });
      setIsEditingEvent(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to save function details.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateSection = async () => {
    if (!newTitle.trim() || !newContent.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);
    try {
      await weddingStorage.addSection({
        eventId,
        title: newTitle.trim(),
        type: newType,
        content: newContent.trim(),
        linkUrl: newLinkUrl.trim() || undefined,
        sortOrder: sections.length + 1,
      });
      setNewTitle('');
      setNewContent('');
      setNewLinkUrl('');
      setIsAddingSection(false);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to add event section.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteSection = async (secId: string) => {
    setActionError(null);
    try {
      await weddingStorage.deleteSection(secId);
      setConfirmDeleteSectionId(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete section.');
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Bar Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E8E1D5]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-medium text-[#81796D] hover:text-[#282622] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Functions</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E8E1D5] bg-white hover:border-[#B69A69] text-[#282622] flex items-center gap-1.5 transition-colors"
          >
            {copiedLink ? <Check className="w-3.5 h-3.5 text-[#83977B]" /> : <Copy className="w-3.5 h-3.5 text-[#B69A69]" />}
            <span>{copiedLink ? 'Link Copied' : 'Copy Event Link'}</span>
          </button>

          {onOpenEventLink && (
            <button
              type="button"
              onClick={() => onOpenEventLink(event.id)}
              className="px-3 py-1.5 rounded-lg text-xs font-medium border border-[#E8E1D5] bg-[#FAF8F3] hover:border-[#B69A69] text-[#282622] flex items-center gap-1.5 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>Open Link</span>
            </button>
          )}

          <button
            type="button"
            onClick={async () => {
              const nextState = !event.isPublished;
              setActionError(null);
              try {
                await weddingStorage.updateEvent(eventId, { isPublished: nextState });
              } catch (err: any) {
                setActionError(err?.message || 'Failed to update publish status.');
              }
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              event.isPublished
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}
          >
            {event.isPublished ? 'Published' : 'Draft'}
          </button>

          <button
            type="button"
            onClick={() => setIsEditingEvent(!isEditingEvent)}
            className="px-3.5 py-1.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{isEditingEvent ? 'Cancel Edit' : 'Edit Function'}</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Shareable Event URL Banner */}
      <div className="p-3.5 bg-white rounded-xl border border-[#E8E1D5] flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 text-[#81796D]">
          <Link2 className="w-4 h-4 text-[#B69A69]" />
          <span>Direct Event Link:</span>
          <code className="bg-[#FAF8F3] px-2 py-0.5 rounded border border-[#E8E1D5] text-[#282622] font-mono">
            {eventUrl}
          </code>
        </div>
      </div>

      {/* Hero Visual Card */}
      <div className="relative rounded-2xl overflow-hidden border border-[#E8E1D5] bg-[#F2EDE3]">
        <div className="aspect-[21/9] w-full overflow-hidden">
          <img
            src={event.coverImage}
            alt={event.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
          <span className="text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-md bg-white/20 backdrop-blur-xs text-white self-start mb-2 border border-white/20">
            {event.type.toUpperCase()} RITUAL
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-white font-normal drop-shadow-sm">
            {event.name}
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-white/90 mt-2 font-light">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#B69A69]" />
              {new Date(event.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#B69A69]" />
              {event.startTime} – {event.endTime}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#B69A69]" />
              {event.venueName}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Event Form Accordion */}
      {isEditingEvent && (
        <div className="p-6 bg-white rounded-2xl border border-[#B69A69]/50 shadow-sm space-y-4 animate-in fade-in duration-150">
          <h3 className="font-serif text-xl font-semibold text-[#282622]">Edit Function Metadata</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Function Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Date</label>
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
                placeholder="10:30 AM"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">End Time</label>
              <input
                type="text"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                placeholder="02:00 PM"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Venue Name</label>
              <input
                type="text"
                value={venueName}
                onChange={e => setVenueName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#81796D] mb-1">Google Maps Link</label>
              <input
                type="text"
                value={mapUrl}
                onChange={e => setMapUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#81796D] mb-1">Dress Code & Palette Guide</label>
              <input
                type="text"
                value={dressCode}
                onChange={e => setDressCode(e.target.value)}
                placeholder="e.g. Shades of yellow, floral pastels and light ethnic wear"
                className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditingEvent(false)}
              className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D] hover:bg-[#FAF8F3]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEventDetails}
              disabled={isSubmitting}
              className="px-4 py-2 bg-[#282622] text-[#FAF8F3] disabled:opacity-60 rounded-xl text-xs font-medium flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-[#83977B]" />
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Information Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-5 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#B69A69]">
            <MapPin className="w-4 h-4" />
            <h4 className="font-serif text-lg text-[#282622] font-semibold">Venue & Location</h4>
          </div>
          <div className="space-y-1 text-xs text-[#81796D]">
            <p className="font-medium text-[#282622] text-sm">{event.venueName}</p>
            <p>{event.venueAddress}</p>
          </div>
          {event.mapUrl && (
            <a
              href={event.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#B69A69] font-medium hover:underline pt-1"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#B69A69]">
            <Shirt className="w-4 h-4" />
            <h4 className="font-serif text-lg text-[#282622] font-semibold">Dress Code & Palette</h4>
          </div>
          <p className="text-xs text-[#282622] leading-relaxed">
            {event.dressCode || 'Traditional festive Indian attire in warm pastel tones.'}
          </p>
          <p className="text-[11px] text-[#81796D]">
            Curated recommendation shared directly on the digital guest invitation.
          </p>
        </div>
      </div>

      {/* Custom Information Sections System */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-2xl text-[#282622] font-semibold">
              Event Information Sections
            </h3>
            <p className="text-xs text-[#81796D]">
              Custom modules visible to guests (ceremony timeline, travel instructions, boat transfer, parking)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingSection(true)}
            className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
            <span>Add Section</span>
          </button>
        </div>

        {isAddingSection && (
          <div className="p-5 bg-white rounded-2xl border border-[#B69A69] shadow-md space-y-4">
            <h4 className="font-serif text-lg font-semibold text-[#282622]">Add New Information Section</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-1">Section Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. Boat Jetty Transfer, Ceremony Timeline, Parking"
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-1">Section Type</label>
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as EventSection['type'])}
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
                >
                  <option value="schedule">Ceremony Schedule / Timeline</option>
                  <option value="dress_code">Dress Code & Recommendations</option>
                  <option value="travel">Travel & Shuttle Instructions</option>
                  <option value="parking">Parking Information</option>
                  <option value="notes">Important Notes / Photography</option>
                  <option value="custom">Custom Information</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#81796D] mb-1">Section Content</label>
                <textarea
                  rows={4}
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  placeholder="Enter detailed instructions, timings, or advisory notes for your guests..."
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none leading-relaxed"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#81796D] mb-1">Optional External Link / Map</label>
                <input
                  type="text"
                  value={newLinkUrl}
                  onChange={e => setNewLinkUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingSection(false)}
                className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateSection}
                disabled={isSubmitting}
                className="px-4 py-2 bg-[#282622] text-[#FAF8F3] disabled:opacity-60 rounded-xl text-xs font-medium flex items-center gap-1.5"
              >
                <span>{isSubmitting ? 'Adding...' : 'Add Section'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {sections.length === 0 ? (
            <div className="p-8 text-center bg-white rounded-2xl border border-dashed border-[#E8E1D5] text-[#81796D] text-xs">
              No custom information sections created yet. Click "Add Section" to publish schedules, travel directions, or dress code guides.
            </div>
          ) : (
            sections.map((section, idx) => {
              const isConfirming = confirmDeleteSectionId === section.id;
              return (
                <div
                  key={section.id}
                  className="p-5 bg-white rounded-2xl border border-[#E8E1D5] shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-semibold text-[#B69A69]">
                        Section 0{idx + 1}
                      </span>
                      <span className="text-xs text-[#81796D]">·</span>
                      <h4 className="font-serif text-lg font-semibold text-[#282622]">
                        {section.title}
                      </h4>
                    </div>
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(section.id)}
                          className="px-2 py-0.5 bg-red-600 text-white rounded text-[11px]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(null)}
                          className="px-2 py-0.5 border border-[#E8E1D5] rounded text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSectionId(section.id)}
                        className="text-[#81796D] hover:text-red-600 p-1 transition-colors"
                        title="Delete section"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-[#282622] whitespace-pre-line leading-relaxed">
                    {section.content}
                  </div>

                  {section.linkUrl && (
                    <div className="pt-2">
                      <a
                        href={section.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#B69A69] hover:underline"
                      >
                        <span>{section.linkUrl}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
