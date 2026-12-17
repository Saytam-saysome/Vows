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
} from 'lucide-react';
import { WeddingEvent, EventSection } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';
import { JharokhaArchOverlay } from '../../common/IndianMotifs';

interface EventDetailEditorProps {
  eventId: string;
  onBack: () => void;
}

export function EventDetailEditor({ eventId, onBack }: EventDetailEditorProps) {
  const [event, setEvent] = useState<WeddingEvent | undefined>(weddingStorage.getEventById(eventId));
  const [sections, setSections] = useState<EventSection[]>([]);
  const [isEditingEvent, setIsEditingEvent] = useState(false);
  const [confirmDeleteSectionId, setConfirmDeleteSectionId] = useState<string | null>(null);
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
        <p className="text-sm text-[#6E5056]">Event not found</p>
        <button
          onClick={onBack}
          className="px-4 py-2 bg-[#C62828] text-[#FFFDF9] rounded-xl text-xs font-semibold"
        >
          &larr; Back to Events
        </button>
      </div>
    );
  }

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
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#ECD8C4]">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-medium text-[#781B32] hover:text-[#C62828] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Functions</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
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
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              event.isPublished
                ? 'bg-[#477A50]/12 border-[#477A50]/30 text-[#477A50]'
                : 'bg-[#F4A51C]/15 border-[#F4A51C]/40 text-[#781B32]'
            }`}
          >
            {event.isPublished ? 'Published' : 'Draft'}
          </button>

          <button
            type="button"
            onClick={() => setIsEditingEvent(!isEditingEvent)}
            className="px-3.5 py-1.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-lg text-xs font-semibold transition-colors flex items-center gap-1.5"
          >
            <Edit2 className="w-3.5 h-3.5" />
            <span>{isEditingEvent ? 'Cancel Edit' : 'Edit Function'}</span>
          </button>
        </div>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Hero Visual Card */}
      <div className="relative rounded-2xl overflow-hidden border border-[#ECD8C4] bg-[#781B32]">
        <div className="aspect-[21/9] w-full overflow-hidden">
          <img
            src={event.coverImage}
            alt={event.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <JharokhaArchOverlay
            className="absolute inset-x-0 top-0 w-full h-20 opacity-85"
            strokeColor="#F5C542"
          />
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#3B1620]/90 via-[#3B1620]/25 to-transparent flex flex-col justify-end p-6 sm:p-8 text-[#FFFDF9]">
          <span className="text-[10px] uppercase tracking-wider font-semibold px-2.5 py-0.5 rounded-md bg-[#781B32]/85 backdrop-blur-xs text-[#F5C542] self-start mb-2 border border-[#F5C542]/40">
            {event.type.toUpperCase()} RITUAL
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#FFFDF9] font-medium drop-shadow-sm">
            {event.name}
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#FFF5E6]/90 mt-2 font-light">
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-[#F5C542]" />
              {new Date(event.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-[#F5C542]" />
              {event.startTime} – {event.endTime}
            </span>
            <span>·</span>
            <span className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-[#F5C542]" />
              {event.venueName}
            </span>
          </div>
        </div>
      </div>

      {/* Edit Event Form Accordion */}
      {isEditingEvent && (
        <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#C99A45] shadow-sm space-y-4 animate-in fade-in duration-150">
          <h3 className="font-serif text-xl font-semibold text-[#3B1620]">Edit Function Metadata</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Function Name</label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Date</label>
              <input
                type="date"
                value={date}
                onChange={e => setDate(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Start Time</label>
              <input
                type="text"
                value={startTime}
                onChange={e => setStartTime(e.target.value)}
                placeholder="10:30 AM"
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">End Time</label>
              <input
                type="text"
                value={endTime}
                onChange={e => setEndTime(e.target.value)}
                placeholder="02:00 PM"
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Venue Name</label>
              <input
                type="text"
                value={venueName}
                onChange={e => setVenueName(e.target.value)}
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Google Maps Link</label>
              <input
                type="text"
                value={mapUrl}
                onChange={e => setMapUrl(e.target.value)}
                placeholder="https://maps.google.com/?q=..."
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6E5056] mb-1">Dress Code &amp; Palette Guide</label>
              <input
                type="text"
                value={dressCode}
                onChange={e => setDressCode(e.target.value)}
                placeholder="e.g. Shades of yellow, floral pastels and light ethnic wear"
                className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsEditingEvent(false)}
              className="px-4 py-2 border border-[#ECD8C4] rounded-xl text-xs font-medium text-[#6E5056] hover:bg-[#FDF0EB]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveEventDetails}
              disabled={isSubmitting}
              className="px-4 py-2 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5"
            >
              <Check className="w-3.5 h-3.5 text-[#F5C542]" />
              <span>{isSubmitting ? 'Saving...' : 'Save Changes'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Information Cards Strip */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#C62828]">
            <MapPin className="w-4 h-4" />
            <h4 className="font-serif text-lg text-[#3B1620] font-semibold">Venue &amp; Location</h4>
          </div>
          <div className="space-y-1 text-xs text-[#6E5056]">
            <p className="font-semibold text-[#3B1620] text-sm">{event.venueName}</p>
            <p>{event.venueAddress}</p>
          </div>
          {event.mapUrl && (
            <a
              href={event.mapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#C62828] font-semibold hover:underline pt-1"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>

        <div className="bg-[#FFFDF9] p-5 rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3">
          <div className="flex items-center gap-2 text-[#D93672]">
            <Shirt className="w-4 h-4" />
            <h4 className="font-serif text-lg text-[#3B1620] font-semibold">Dress Code &amp; Palette</h4>
          </div>
          <p className="text-xs text-[#3B1620] leading-relaxed">
            {event.dressCode || 'Traditional festive Indian attire in vibrant marigold and pastel tones.'}
          </p>
          <p className="text-[11px] text-[#6E5056]">
            Curated recommendation shared directly on the digital guest invitation.
          </p>
        </div>
      </div>

      {/* Custom Information Sections System */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">
              Event Information Sections
            </h3>
            <p className="text-xs text-[#6E5056]">
              Custom modules visible to guests (ceremony timeline, travel instructions, boat transfer, parking)
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsAddingSection(true)}
            className="py-2 px-3.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5 text-[#F5C542]" />
            <span>Add Section</span>
          </button>
        </div>

        {isAddingSection && (
          <div className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#C99A45] shadow-md space-y-4">
            <h4 className="font-serif text-lg font-semibold text-[#3B1620]">Add New Information Section</h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#6E5056] mb-1">Section Title</label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  placeholder="e.g. Boat Jetty Transfer, Ceremony Timeline, Parking"
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6E5056] mb-1">Section Type</label>
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as EventSection['type'])}
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
                >
                  <option value="schedule">Ceremony Schedule / Timeline</option>
                  <option value="dress_code">Dress Code &amp; Recommendations</option>
                  <option value="travel">Travel &amp; Shuttle Instructions</option>
                  <option value="parking">Parking Information</option>
                  <option value="notes">Important Notes / Photography</option>
                  <option value="custom">Custom Information</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6E5056] mb-1">Section Content</label>
                <textarea
                  rows={4}
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  placeholder="Enter detailed instructions, timings, or advisory notes for your guests..."
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none leading-relaxed"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6E5056] mb-1">Optional External Link / Map</label>
                <input
                  type="text"
                  value={newLinkUrl}
                  onChange={e => setNewLinkUrl(e.target.value)}
                  placeholder="https://maps.google.com/..."
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsAddingSection(false)}
                className="px-4 py-2 border border-[#ECD8C4] rounded-xl text-xs font-medium text-[#6E5056]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateSection}
                disabled={isSubmitting}
                className="px-4 py-2 bg-[#C62828] text-[#FFFDF9] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5"
              >
                <span>{isSubmitting ? 'Adding...' : 'Add Section'}</span>
              </button>
            </div>
          </div>
        )}

        <div className="space-y-4">
          {sections.length === 0 ? (
            <div className="p-8 text-center bg-[#FFFDF9] rounded-2xl border border-dashed border-[#ECD8C4] text-[#6E5056] text-xs">
              No custom information sections created yet. Click &ldquo;Add Section&rdquo; to publish schedules, travel directions, or dress code guides.
            </div>
          ) : (
            sections.map((section, idx) => {
              const isConfirming = confirmDeleteSectionId === section.id;
              return (
                <div
                  key={section.id}
                  className="p-5 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-[#ECD8C4]">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] uppercase font-semibold text-[#C62828]">
                        Section 0{idx + 1}
                      </span>
                      <span className="text-xs text-[#6E5056]">·</span>
                      <h4 className="font-serif text-lg font-semibold text-[#3B1620]">
                        {section.title}
                      </h4>
                    </div>
                    {isConfirming ? (
                      <div className="flex items-center gap-1.5 text-xs">
                        <button
                          type="button"
                          onClick={() => handleDeleteSection(section.id)}
                          className="px-2 py-0.5 bg-[#C62828] text-[#FFFDF9] rounded text-[11px]"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteSectionId(null)}
                          className="px-2 py-0.5 border border-[#ECD8C4] rounded text-[11px]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteSectionId(section.id)}
                        className="text-[#6E5056] hover:text-[#C62828] p-1 transition-colors"
                        title="Delete section"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="text-xs text-[#2D1A1E] whitespace-pre-line leading-relaxed">
                    {section.content}
                  </div>

                  {section.linkUrl && (
                    <div className="pt-2">
                      <a
                        href={section.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#C62828] hover:underline"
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
