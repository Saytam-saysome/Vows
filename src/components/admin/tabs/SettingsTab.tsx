import { useState } from 'react';
import {
  Save,
  Check,
  Building2,
  DollarSign,
  Briefcase,
  Database,
  Lock,
  Layers,
  Sparkles
} from 'lucide-react';
import { Wedding } from '../../../types/wedding';
import { weddingStorage } from '../../../services/storage';

interface SettingsTabProps {
  wedding: Wedding;
  onOpenSupabaseModal: () => void;
}

export function SettingsTab({ wedding, onOpenSupabaseModal }: SettingsTabProps) {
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
      <div className="pb-4 border-b border-[#E8E1D5]">
        <h3 className="font-serif text-2xl text-[#282622] font-semibold">Workspace Settings</h3>
        <p className="text-xs text-[#81796D]">
          Configure general wedding metadata, view future roadmap modules, and review database architecture.
        </p>
      </div>

      {/* General Information Form */}
      <div className="bg-white p-6 rounded-2xl border border-[#E8E1D5] shadow-xs space-y-4">
        <div className="flex items-center justify-between pb-2 border-b border-[#E8E1D5]">
          <h4 className="font-serif text-xl font-semibold text-[#282622]">Wedding Details</h4>
          {saved && (
            <span className="text-xs text-[#83977B] font-medium flex items-center gap-1">
              <Check className="w-3.5 h-3.5" />
              <span>Saved successfully</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-medium text-[#81796D] mb-1">Bride's Name</label>
            <input
              type="text"
              value={brideName}
              onChange={e => setBrideName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#81796D] mb-1">Groom's Name</label>
            <input
              type="text"
              value={groomName}
              onChange={e => setGroomName(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#81796D] mb-1">Wedding Display Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#81796D] mb-1">Wedding Date</label>
            <input
              type="date"
              value={weddingDate}
              onChange={e => setWeddingDate(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>

          <div>
            <label className="block font-medium text-[#81796D] mb-1">Location / Destination</label>
            <input
              type="text"
              value={location}
              onChange={e => setLocation(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-medium text-[#81796D] mb-1">Welcome Story & Note</label>
            <textarea
              rows={3}
              value={story}
              onChange={e => setStory(e.target.value)}
              className="w-full px-3 py-2 bg-[#FAF8F3] border border-[#E8E1D5] rounded-xl text-[#282622] outline-none"
            />
          </div>
        </div>

        {saveError && (
          <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
            {saveError}
          </div>
        )}

        <div className="flex justify-end pt-2">
          <button
            type="button"
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] disabled:opacity-60 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
          >
            <Save className="w-3.5 h-3.5 text-[#B69A69]" />
            <span>{isSaving ? 'Saving...' : 'Update Wedding Details'}</span>
          </button>
        </div>
      </div>

      {/* Database & Supabase Integration Box */}
      <div className="bg-white p-6 rounded-2xl border border-[#E8E1D5] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Database className="w-4 h-4 text-[#B69A69]" />
            <h4 className="font-serif text-lg font-semibold text-[#282622]">
              Supabase & PostgreSQL Relational Engine
            </h4>
          </div>
          <p className="text-xs text-[#81796D] max-w-lg leading-relaxed">
            All tables (profiles, weddings, events, guest parties, RSVPs, individual attendees) are structured according to strict relational integrity rules.
          </p>
        </div>

        <button
          onClick={onOpenSupabaseModal}
          className="px-4 py-2 border border-[#E8E1D5] hover:border-[#B69A69] bg-[#FAF8F3] rounded-xl text-xs font-medium text-[#282622] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          View DDL & Connection Blueprint
        </button>
      </div>

      {/* Future Roadmap Architecture (§11) */}
      <div className="space-y-4 pt-2">
        <div>
          <h4 className="font-serif text-xl font-semibold text-[#282622]">
            Future Architecture Roadmap (§11)
          </h4>
          <p className="text-xs text-[#81796D]">
            Structured database contracts ready to activate without rebuilding core models:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-xs">
          {/* Module A */}
          <div className="p-5 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Building2 className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-[#81796D]">Module A</span>
              <h5 className="font-serif text-base font-semibold text-[#282622]">
                Accommodation & Room Allocation
              </h5>
              <p className="text-[#81796D] leading-relaxed">
                Hotel room inventories, check-in/out timestamps, lake-view suite allotments, and family-wise wing groupings.
              </p>
            </div>
            <span className="text-[10px] text-[#81796D] italic block">Schema staged in backend</span>
          </div>

          {/* Module B */}
          <div className="p-5 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <DollarSign className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-[#81796D]">Module B</span>
              <h5 className="font-serif text-base font-semibold text-[#282622]">
                Budget & Expense Tracking
              </h5>
              <p className="text-[#81796D] leading-relaxed">
                Total wedding budget, function-wise allocations, milestone payment schedules, and currency ledgers.
              </p>
            </div>
            <span className="text-[10px] text-[#81796D] italic block">Schema staged in backend</span>
          </div>

          {/* Module C */}
          <div className="p-5 bg-[#FAF8F3] rounded-2xl border border-[#E8E1D5] space-y-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#E8E1D5] flex items-center justify-center text-[#B69A69]">
              <Briefcase className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <span className="text-[10px] uppercase font-semibold text-[#81796D]">Module C</span>
              <h5 className="font-serif text-base font-semibold text-[#282622]">
                Vendor & Crew Management
              </h5>
              <p className="text-[#81796D] leading-relaxed">
                Caterers, floral decorators, documentary photographers, makeup artists, and logistics fleet coordinators.
              </p>
            </div>
            <span className="text-[10px] text-[#81796D] italic block">Schema staged in backend</span>
          </div>
        </div>
      </div>
    </div>
  );
}
