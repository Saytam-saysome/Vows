import { useState } from 'react';
import {
  Bell,
  Plus,
  Pin,
  Trash2,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Send,
  Eye,
  Megaphone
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
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [targetEventId, setTargetEventId] = useState<string>('all');
  const [priority, setPriority] = useState<PriorityLevel>('normal');

  const handleCreateAnnouncement = () => {
    if (!title.trim() || !message.trim()) return;

    weddingStorage.createAnnouncement({
      weddingId: wedding.id,
      title: title.trim(),
      message: message.trim(),
      authorName: currentUser.fullName,
      eventId: targetEventId === 'all' ? null : targetEventId,
      priority,
      isPublished: true,
    });

    setTitle('');
    setMessage('');
    setTargetEventId('all');
    setPriority('normal');
    setIsComposing(false);
  };

  const handleTogglePin = (id: string) => {
    weddingStorage.toggleAnnouncementPin(id);
  };

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this announcement?')) {
      weddingStorage.deleteAnnouncement(id);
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
          onClick={() => setIsComposing(true)}
          className="py-2 px-3.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors flex items-center gap-1.5 shadow-xs self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5 text-[#B69A69]" />
          <span>+ Create Announcement</span>
        </button>
      </div>

      {/* Composer Modal / Drawer */}
      {isComposing && (
        <div className="p-6 bg-white rounded-2xl border border-[#B69A69] shadow-lg space-y-4 animate-in fade-in duration-150">
          <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
            <h4 className="font-serif text-xl font-semibold text-[#282622]">Compose New Announcement</h4>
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
                  onChange={e => setPriority(e.target.value as any)}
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
              onClick={() => setIsComposing(false)}
              className="px-4 py-2 border border-[#E8E1D5] rounded-xl text-xs font-medium text-[#81796D]"
            >
              Cancel
            </button>
            <button
              onClick={handleCreateAnnouncement}
              className="px-5 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium flex items-center gap-1.5 shadow-xs"
            >
              <Send className="w-3.5 h-3.5 text-[#B69A69]" />
              <span>Publish Broadcast</span>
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
                      {ann.priority === 'pinned' ? '📌 Pinned Broadcast' : ann.priority.toUpperCase()}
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

                <div className="pt-2 flex items-center justify-between border-t border-[#E8E1D5]/60 text-xs">
                  <button
                    onClick={() => handleTogglePin(ann.id)}
                    className="flex items-center gap-1.5 text-[#81796D] hover:text-[#282622] transition-colors"
                  >
                    <Pin className={`w-3.5 h-3.5 ${ann.priority === 'pinned' ? 'text-[#B69A69] fill-[#B69A69]' : ''}`} />
                    <span>{ann.priority === 'pinned' ? 'Unpin Announcement' : 'Pin to Top'}</span>
                  </button>

                  <button
                    onClick={() => handleDelete(ann.id)}
                    className="p-1 text-[#81796D] hover:text-red-600 transition-colors"
                    title="Delete announcement"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
