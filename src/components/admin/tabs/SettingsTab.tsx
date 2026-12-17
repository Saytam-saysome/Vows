import { useState } from 'react';
import {
  Save,
  Check,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface SettingsTabProps {
  wedding: Wedding;
  onWeddingDeleted?: (weddingTitle: string) => void;
}

export function SettingsTab({
  wedding,
  onWeddingDeleted,
}: SettingsTabProps) {
  const userRole = weddingStorage.getUserRoleForWedding(wedding.id);
  const isOwner = userRole === 'owner';

  const [brideName, setBrideName] = useState(wedding.brideName);
  const [groomName, setGroomName] = useState(wedding.groomName);
  const [title, setTitle] = useState(wedding.title);
  const [weddingDate, setWeddingDate] = useState(wedding.weddingDate);
  const [location, setLocation] = useState(wedding.location);
  const [story, setStory] = useState(wedding.story || '');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Manual Wedding Deletion Modal state (never auto-deletes on open)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleSave = async () => {
    if (isSaving) return;
    setIsSaving(true);
    setSaveError(null);
    try {
      await weddingStorage.updateWedding(wedding.id, {
        brideName: brideName.trim(),
        groomName: groomName.trim(),
        title: title.trim(),
        weddingDate,
        location: location.trim(),
        story: story.trim(),
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err: any) {
      setSaveError(err?.message || 'Failed to update wedding details.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDeleteWedding = async () => {
    if (isDeleting || !isOwner) return;
    setIsDeleting(true);
    setDeleteError(null);
    try {
      const deletedTitle = wedding.title;
      await weddingStorage.deleteWedding(wedding.id);
      setIsDeleteModalOpen(false);
      onWeddingDeleted?.(deletedTitle);
    } catch (err: any) {
      setDeleteError(err?.message || 'Unable to delete this wedding. Please try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-200">
      {/* Top Header */}
      <div className="pb-4 border-b border-[#ECD8C4]">
        <h3 className="font-serif text-2xl text-[#3B1620] font-semibold">Workspace Settings</h3>
        <p className="text-xs text-[#6E5056]">
          Configure general wedding details and manage your wedding workspace.
        </p>
      </div>

      {/* General Information Form */}
      <div className="bg-[#FFFDF9] p-6 rounded-2xl border border-[#ECD8C4] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#ECD8C4]">
          <h4 className="font-serif text-xl font-semibold text-[#3B1620]">Wedding Details</h4>
          {saved && (
            <span className="text-xs text-[#477A50] font-medium flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>Saved successfully</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-[#6E5056] mb-1">Bride&apos;s Name</label>
            <input
              type="text"
              value={brideName}
              onChange={e => setBrideName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#6E5056] mb-1">Groom&apos;s Name</label>
            <input
              type="text"
              value={groomName}
              onChange={e => setGroomName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#6E5056] mb-1">Wedding Display Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#6E5056] mb-1">Wedding Date</label>
            <input
              type="date"
              value={weddingDate}
              onChange={e => setWeddingDate(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>

          <div>
            <label className="block font-medium text-[#6E5056] mb-1">Location / Destination</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#6E5056] mb-1">Welcome Story &amp; Note</label>
            <textarea
              rows={3}
              value={story}
              onChange={e => setStory(e.target.value)}
              className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
            />
          </div>
        </div>

        {saveError && (
          <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828]">
            {saveError}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] disabled:opacity-60 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Save className="w-3.5 h-3.5 text-[#F5C542]" />
            <span>{isSaving ? 'Saving...' : 'Update Wedding Details'}</span>
          </button>
        </div>
      </div>

      {/* Owner-Only Manual Wedding Deletion */}
      {isOwner && (
        <div className="bg-[#FFFDF9] p-6 rounded-2xl border border-[#C62828]/35 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[#C62828]">
              <AlertTriangle className="w-4 h-4" />
              <h4 className="font-serif text-lg font-semibold">Delete Wedding</h4>
            </div>
            <p className="text-xs text-[#6E5056] max-w-xl leading-relaxed">
              Permanently remove this wedding workspace along with all events, guest records, RSVPs, announcements, and invitation links. Your user account will remain intact.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setDeleteError(null);
              setIsDeleteModalOpen(true);
            }}
            className="px-4 py-2.5 bg-[#C62828] hover:bg-[#A51D1D] text-[#FFFDF9] rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap self-start sm:self-auto shadow-xs"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete Wedding</span>
          </button>
        </div>
      )}

      {/* Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#3B1620]/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] border border-[#ECD8C4] w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-5 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 border border-[#C62828]/30 text-[#C62828] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div className="space-y-1.5">
                <h4 className="font-serif text-xl font-semibold text-[#3B1620]">
                  Delete Wedding
                </h4>
                <p className="text-xs text-[#6E5056] leading-relaxed">
                  Are you sure you want to delete this wedding? This action cannot be undone. All associated guests, events, RSVPs, announcements and wedding data will be permanently deleted.
                </p>
              </div>
            </div>

            {deleteError && (
              <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-xs text-[#C62828]">
                {deleteError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#ECD8C4]">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setIsDeleteModalOpen(false)}
                className="px-4 py-2 border border-[#ECD8C4] bg-[#FFFDF9] hover:bg-[#FDF0EB] disabled:opacity-50 rounded-xl text-xs font-medium text-[#3B1620] transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDeleteWedding}
                className="px-4 py-2 bg-[#C62828] hover:bg-[#A51D1D] disabled:opacity-60 text-[#FFFDF9] rounded-xl text-xs font-semibold transition-colors shadow-xs"
              >
                {isDeleting ? 'Deleting...' : 'Yes, Delete Wedding'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
