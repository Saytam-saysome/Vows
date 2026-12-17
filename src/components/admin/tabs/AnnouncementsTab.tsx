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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#ECD8C4]">
        <div>
          <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">Announcements &amp; Broadcasts</h3>
          <p className="text-xs text-[#6E5056]">
            Share live updates, venue gate notices, and schedule advisories with all guests or targeted events.
          </p>
        </div>

        <button
          onClick={() => {
            resetForm();
            setIsComposing(true);
          }}
          className="py-2 px-3.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 shadow-xs self-start sm:self-auto whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5 text-[#F5C542]" />
          <span>Create Announcement</span>
        </button>
      </div>

      {actionError && (
        <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828] flex items-center justify-between gap-2">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Composer Modal / Drawer */}
      {isComposing && (
        <div className="p-6 bg-[#FFFDF9] rounded-2xl border border-[#C99A45] shadow-lg space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#ECD8C4]">
            <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
              {editingId ? 'Edit Announcement' : 'Compose New Announcement'}
            </h4>
            <span className="text-xs text-[#6E5056]">Instant Guest Feed</span>
          </div>

          <div className="space-y-4 text-xs">
            <div>
              <label className="block font-medium text-[#6E5056] mb-1">Announcement Headline *</label>
              <input
                type="text"
                value={title}
                onChange={e => setTitle(e.target.value)}
                placeholder="e.g. Important Venue Update: Haldi Courtyard Entrance"
                className="w-full px-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none text-sm"
                autoFocus
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-[#6E5056] mb-1">Target Audience</label>
                <select
                  value={targetEventId}
                  onChange={e => setTargetEventId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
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
                <label className="block font-medium text-[#6E5056] mb-1">Priority Level</label>
                <select
                  value={priority}
                  onChange={e => setPriority(e.target.value as PriorityLevel)}
                  className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none"
                >
                  <option value="normal">Normal Broadcast</option>
                  <option value="pinned">Pinned to Top of Guest Portal</option>
                  <option value="urgent">Urgent Advisory</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-medium text-[#6E5056] mb-1">Announcement Message *</label>
              <textarea
                rows={4}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Write your note clearly. Guests will see this highlighted in their digital invitation portal..."
                className="w-full px-3.5 py-2.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none leading-relaxed"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-[#ECD8C4]">
            <button
              type="button"
              onClick={resetForm}
              className="px-4 py-2 border border-[#ECD8C4] rounded-xl text-xs font-medium text-[#6E5056]"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAnnouncement}
              disabled={isSubmitting}
              className="px-5 py-2 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-xs"
            >
              {editingId ? <Check className="w-3.5 h-3.5 text-[#F5C542]" /> : <Send className="w-3.5 h-3.5 text-[#F5C542]" />}
              <span>{isSubmitting ? 'Saving...' : editingId ? 'Save Changes' : 'Publish Broadcast'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Announcements List */}
      <div className="space-y-4">
        {announcements.length === 0 ? (
          <div className="p-12 text-center bg-[#FFFDF9] rounded-2xl border border-dashed border-[#ECD8C4] space-y-3">
            <Megaphone className="w-8 h-8 text-[#F4A51C] mx-auto opacity-80" />
            <p className="text-sm font-serif text-[#3B1620]">No announcements published yet</p>
            <p className="text-xs text-[#6E5056] max-w-sm mx-auto">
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
                    ? 'bg-[#FDF0EB] border-[#F4A51C]/65 shadow-xs'
                    : 'bg-[#FFFDF9] border-[#ECD8C4] shadow-xs'
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-[#ECD8C4]/80">
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md ${
                        ann.priority === 'pinned'
                          ? 'bg-[#F4A51C] text-[#3B1620]'
                          : ann.priority === 'urgent'
                          ? 'bg-[#C62828]/12 text-[#C62828]'
                          : 'bg-[#FFF5E6] text-[#6E5056] border border-[#ECD8C4]'
                      }`}
                    >
                      {ann.priority === 'pinned' ? 'Pinned Broadcast' : ann.priority.toUpperCase()}
                    </span>
                    <span className="text-xs text-[#6E5056]">·</span>
                    <span className="text-xs text-[#6E5056]">
                      Target: <strong className="text-[#3B1620]">{associatedEvent ? associatedEvent.name : 'Entire Wedding'}</strong>
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#6E5056]">
                    <span>By {ann.authorName}</span>
                    <span>·</span>
                    <span>{new Date(ann.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <h4 className="font-serif text-xl font-semibold text-[#3B1620]">{ann.title}</h4>
                  <p className="text-xs sm:text-sm text-[#2D1A1E] leading-relaxed whitespace-pre-line">{ann.message}</p>
                </div>

                <div className="pt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#ECD8C4]/70 text-xs">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() => handleTogglePin(ann.id)}
                      className="flex items-center gap-1.5 text-[#6E5056] hover:text-[#3B1620] transition-colors"
                    >
                      <Pin className={`w-3.5 h-3.5 ${ann.priority === 'pinned' ? 'text-[#F4A51C] fill-[#F4A51C]' : ''}`} />
                      <span>{ann.priority === 'pinned' ? 'Unpin' : 'Pin to Top'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStartEdit(ann)}
                      className="flex items-center gap-1.5 text-[#6E5056] hover:text-[#3B1620] transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                  </div>

                  {isConfirming ? (
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#C62828] font-medium">Delete this announcement?</span>
                      <button
                        type="button"
                        onClick={() => handleConfirmDelete(ann.id)}
                        className="px-2.5 py-1 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-lg text-[11px] font-medium transition-colors"
                      >
                        Yes, Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-2.5 py-1 border border-[#ECD8C4] bg-[#FFFDF9] text-[#6E5056] hover:text-[#3B1620] rounded-lg text-[11px] font-medium transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(ann.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[#6E5056] hover:text-[#C62828] hover:bg-red-50 transition-colors"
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
