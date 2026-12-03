import { useState } from 'react';
import {
  Plus,
  Pin,
  Trash2,
  Edit2,
  Send,
  Megaphone,
  Check
} from 'lucide-react';
import { Wedding, Announcement, PriorityLevel } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface AnnouncementsTabProps {
  wedding: Wedding;
}

export function AnnouncementsTab({ wedding }: AnnouncementsTabProps) {
  const announcements = weddingStorage.getAnnouncements(wedding.id);
  const events = weddingStorage.getEvents(wedding.id);
  const currentUser = weddingStorage.getCurrentUser();

  const [isComposing, setIsComposing] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetEventId, setTargetEventId] = useState<string>('all');
  const [priority, setPriority] = useState<PriorityLevel>('normal');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const resetForm = () => {
    setTitle('');
    setMessage('');
    setTargetEventId('all');
    setPriority('normal');
    setEditingId(null);
    setIsComposing(false);
  };

  const handleStartEdit = (ann: Announcement) => {
    setEditingId(ann.id);
    setTitle(ann.title);
    setMessage(ann.message);
    setTargetEventId(ann.eventId || 'all');
    setPriority(ann.priority);
    setIsComposing(true);
  };

  const handleSaveAnnouncement = async () => {
    if (!title.trim() || !message.trim() || isSubmitting) return;
    setIsSubmitting(true);
    setActionError(null);

    try {
      if (editingId) {
        await weddingStorage.updateAnnouncement(editingId, {
          title: title.trim(),
          message: message.trim(),
          eventId: targetEventId === 'all' ? null : targetEventId,
          priority,
        });
      } else {
        await weddingStorage.createAnnouncement({
          weddingId: wedding.id,
          title: title.trim(),
          message: message.trim(),
          authorName: currentUser?.fullName || wedding.brideName,
          eventId: targetEventId === 'all' ? null : targetEventId,
          priority,
          isPublished: true,
        });
      }

      resetForm();
    } catch (err: any) {
      setActionError(err?.message || 'Failed to save announcement.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePin = async (id: string) => {
    setActionError(null);
    try {
      await weddingStorage.toggleAnnouncementPin(id);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to toggle announcement pin.');
    }
  };

  const handleConfirmDelete = async (id: string) => {
    setActionError(null);
    try {
      await weddingStorage.deleteAnnouncement(id);
      setConfirmDeleteId(null);
      if (editingId === id) {
        resetForm();
      }
    } catch (err: any) {
      setActionError(err?.message || 'Failed to delete announcement.');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E1D5]">
        <div>
          <h3 className="font-serif text-2xl text-[#282622] font-semibold">Announcements & Broadcasts</h3>
          <p className="text-xs text-[#81796D]">
            Share live updates, venue gate notices, and schedule advisories with all guests or targeted events.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsComposing(true);
          }}
          className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
          <span>Create Announcement</span>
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

      {/* Composer Modal / Drawer */}
      {isComposing && (
        <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
            <h4 className="font-serif text-xl font-semibold text-[#282622]">
              {editingId ? 'Edit Announcement' : 'Compose New Announcement'}
            </h4>
            <span className="text-xs text-[#81796D]">Instant Guest Feed</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-[#81796D] mb-1">Announcement Headline *</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Important Venue Update: Haldi Courtyard Entrance"
                className="w-full px-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none text-sm"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-[#81796D] mb-1">Target Audience</label>
                <select
                  value={targetEventId}
                  onChange={e => setTargetEventId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                >
                  <option value="all">Entire Wedding (All Invited Guests)</option>
                  {events.map(e => (
                    <option key={e.id} value={e.id}>
                      Function: {e.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#81796D] mb-1">Priority Level</label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value as PriorityLevel)}
                  className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
                >
                  <option value="normal">Normal Broadcast</option>
                  <option value="pinned">Pinned to Top of Guest Portal</option>
                  <option value="urgent">Urgent Advisory</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#81796D] mb-1">Announcement Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Write your note clearly. Guests will see this highlighted in their digital invitation portal..."
                className="w-full px-3.5 py-2.5 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none leading-relaxed"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#E8E1D5]">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAnnouncement}
              disabled={isSubmitting}
              className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs"
            >
              {editingId ? <Check className="w-3.5 h-3.5 text-[#83977B]" /> : <Send className="w-3.5 h-3.5 text-[#B69A69]" />}
              <span>{isSubmitting ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Broadcast'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-dashed border-[#E8E1D5] space-y-3">
            <Megaphone className="w-8 h-8 text-[#B69A69] mx-auto opacity-60" />
            <p className="text-sm font-serif text-[#282622]">No announcements published yet</p>
            <p className="text-xs text-[#81796D] max-w-sm mx-auto">
              Broadcast critical venue updates, weather recommendations, or arrival instructions to all guests.
            </p>
          </div>
        ) : (
          announcements.map(ann => {
            const associatedEvent = ann.eventId ? events.find(e => e.id === ann.eventId) : null;
            const isConfirming = confirmDeleteId === ann.id;

            return (
              <div
                key={ann.id}
                className={`p-6 rounded-2xl border transition-all space-y-3 ${
                  ann.priority === 'pinned'
                    ? 'bg-amber-50/40 border-[#B69A69] shadow-xs'
                    : 'bg-white border-[#E8E1D5] shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#E8E1D5]/70">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        ann.priority === 'pinned'
                          ? 'bg-[#B69A69] text-white'
                          : ann.priority === 'urgent'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-[#FAF8F3] text-[#81796D] border border-[#E8E1D5]'
                      }`}
                    >
                      {ann.priority === 'pinned' ? 'Pinned Broadcast' : ann.priority.toUpperCase()}
                    </span>
                    <span className="text-xs text-[#81796D]">·</span>
                    <span className="text-xs text-[#81796D]">
                      Target: <strong className="text-[#282622]">{associatedEvent ? associatedEvent.name : 'Entire Wedding'}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#81796D]">
                    <span>By {ann.authorName}</span>
                    <span>·</span>
                    <span>{new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="font-serif text-xl font-semibold text-[#282622]">{ann.title}</h4>
                  <p className="text-xs sm:text-sm text-[#282622] leading-relaxed whitespace-pre-line">{ann.message}</p>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E1D5]/60 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(ann.id)}
                      className="flex items-center gap-1.5 text-[#81796D] hover:text-[#282622] transition-colors"
                    >
                      <Pin className={`w-3.5 h-3.5 ${ann.priority === 'pinned' ? 'text-[#B69A69] fill-[#B69A69]' : ''}`} />
                      <span>{ann.priority === 'pinned' ? 'Unpin' : 'Pin to Top'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(ann)}
                      className="flex items-center gap-1.5 text-[#81796D] hover:text-[#282622] transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-red-700 font-medium">Delete this announcement?</span>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(ann.id)}
                        className="px-2.5 py-1 bg-red-600 text-white hover:bg-red-700 rounded-lg text-[11px] font-medium transition-colors"
                      >
                        Yes, Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 border border-[#E8E1D5] bg-white text-[#81796D] hover:text-[#282622] rounded-lg text-[11px] font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(ann.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[#81796D] hover:text-red-600 hover:bg-red-50 transition-colors"
                      title="Delete announcement"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
