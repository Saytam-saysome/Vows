import { useState } from 'react';
import {
  Save,
  Check,
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface SettingsTabProps {
  wedding: Wedding;
  onWeddingDeleted?: (weddingTitle: string) => void;
}

export function SettingsTab({
  wedding,
}: SettingsTabProps) {

  const [brideName, setBrideName] = useState(wedding.brideName);
  const [groomName, setGroomName] = useState(wedding.groomName);
  const [title, setTitle] = useState(wedding.title);
  const [weddingDate, setWeddingDate] = useState(wedding.weddingDate);
  const [location, setLocation] = useState(wedding.location);
  const [story, setStory] = useState(wedding.story || '');
  const [saved, setSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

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
    </div>
  );
}
