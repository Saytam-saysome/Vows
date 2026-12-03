import { useState } from 'react';
import { X, MapPin, Sparkles, Check, ArrowRight, ArrowLeft } from 'lucide-react';
import { EventType } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';

interface CreateWeddingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (weddingId: string) => void;
}

const DEFAULT_PRESET_EVENTS: { type: EventType; name: string; description: string }[] = [
  { type: 'haldi', name: 'Haldi & Phoolon Ki Holi', description: 'Turmeric ritual with marigold petals' },
  { type: 'mehendi', name: 'Mehendi & Afternoon Soirée', description: 'Intricate henna application and music' },
  { type: 'sangeet', name: 'Sangeet & Dance Night', description: 'Performances, glam music & celebrations' },
  { type: 'wedding', name: 'The Auspicious Wedding (Pheras)', description: 'Sacred rituals, varmala & mandap pheras' },
  { type: 'reception', name: 'Grand Imperial Reception', description: 'Formal banquet dinner and champagne toast' },
];

const PRESET_COVERS = [
  { label: 'Udaipur Palace Mandap', url: '/src/assets/images/vows_hero_wedding_1794475510365.jpg' },
  { label: 'Sangeet Light Canopy', url: '/src/assets/images/event_sangeet_cover_1794475512146.jpg' },
  { label: 'Haldi Heritage Courtyard', url: '/src/assets/images/event_haldi_cover_1794475511032.jpg' },
  { label: 'Imperial Reception Hall', url: '/src/assets/images/event_reception_cover_1794475512071.jpg' },
];

export function CreateWeddingModal({ isOpen, onClose, onCreated }: CreateWeddingModalProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Form states
  const [brideName, setBrideName] = useState('');
  const [groomName, setGroomName] = useState('');
  const [weddingTitle, setWeddingTitle] = useState('');
  const [weddingDate, setWeddingDate] = useState('2026-12-18');
  const [location, setLocation] = useState('Udaipur, Rajasthan');
  const [coverImage, setCoverImage] = useState(PRESET_COVERS[0].url);
  const [story, setStory] = useState('');

  // Selected events
  const [presetEvents, setPresetEvents] = useState(DEFAULT_PRESET_EVENTS);
  const [selectedEvents, setSelectedEvents] = useState<string[]>([
    'haldi',
    'mehendi',
    'sangeet',
    'wedding',
    'reception',
  ]);
  const [customEventName, setCustomEventName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleEvent = (key: string) => {
    setSelectedEvents(prev =>
      prev.includes(key) ? prev.filter(t => t !== key) : [...prev, key]
    );
  };

  const handleAddCustomEvent = () => {
    const trimmed = customEventName.trim();
    if (!trimmed) return;
    setPresetEvents(prev => [
      ...prev,
      {
        type: 'custom',
        name: trimmed,
        description: 'Custom family ritual / gathering',
      },
    ]);
    setSelectedEvents(prev => [...prev, trimmed]);
    setCustomEventName('');
  };

  const handleNext = () => {
    if (step === 1) {
      if (!brideName.trim() || !groomName.trim()) {
        setError('Please enter both Bride and Groom names');
        return;
      }
      if (!weddingDate) {
        setError('Please select a wedding date');
        return;
      }
      if (!location.trim()) {
        setError('Please enter a wedding location');
        return;
      }
      setError(null);
      setStep(2);
    } else if (step === 2) {
      if (selectedEvents.length === 0) {
        setError('Please select at least one celebration function');
        return;
      }
      setError(null);
      setStep(3);
    }
  };

  const handleCreate = async () => {
    setLoading(true);
    setError(null);

    try {
      const generatedTitle = weddingTitle.trim() || `The Wedding of ${brideName.trim()} & ${groomName.trim()}`;
      const eventsToCreate = selectedEvents.map((key, idx) => {
        const found = presetEvents.find(p => p.type === key || p.name === key);
        return {
          name: found ? found.name : key,
          type: (found ? found.type : 'custom') as EventType,
          date: weddingDate,
          time: idx === 0 ? '11:00 AM' : idx === 1 ? '04:00 PM' : '07:30 PM',
          venue: location.trim(),
        };
      });

      const newWedding = await weddingStorage.createWedding({
        brideName: brideName.trim(),
        groomName: groomName.trim(),
        title: generatedTitle,
        weddingDate,
        location: location.trim(),
        coverImage,
        story: story.trim() || 'A cherished celebration of love, families, and lifelong devotion.',
        events: eventsToCreate,
      });

      setLoading(false);
      onCreated(newWedding.id);
      onClose();
    } catch (err: any) {
      setLoading(false);
      setError(err?.message || 'Failed to create wedding in Supabase.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#282622]/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FAF8F3] border border-[#E8E1D5] w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#E8E1D5] flex items-center justify-between bg-white">
          <div>
            <span className="font-serif tracking-widest text-[#B69A69] text-xs uppercase font-medium">
              Create New Wedding · Step {step} of 3
            </span>
            <h3 className="font-serif text-2xl text-[#282622] font-normal mt-0.5">
              {step === 1 && 'Basic Wedding Details'}
              {step === 2 && 'Select Initial Functions'}
              {step === 3 && 'Confirm & Launch Workspace'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#E8E1D5] flex items-center justify-center text-[#81796D] hover:text-[#282622] hover:bg-[#F2EDE3] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#E8E1D5] h-1">
          <div
            className="bg-[#B69A69] h-full transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
              {error}
            </div>
          )}

          {/* STEP 1: Basic Information */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                    Bride's Full Name *
                  </label>
                  <input
                    type="text"
                    value={brideName}
                    onChange={e => setBrideName(e.target.value)}
                    placeholder="e.g. Meera Kapoor"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-[#282622] focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                    Groom's Full Name *
                  </label>
                  <input
                    type="text"
                    value={groomName}
                    onChange={e => setGroomName(e.target.value)}
                    placeholder="e.g. Kabir Singhania"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-[#282622] focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                  Wedding Title (Optional)
                </label>
                <input
                  type="text"
                  value={weddingTitle}
                  onChange={e => setWeddingTitle(e.target.value)}
                  placeholder={`The Wedding of ${brideName || 'Bride'} & ${groomName || 'Groom'}`}
                  className="w-full px-3.5 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-[#282622] focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                    Wedding Date *
                  </label>
                  <input
                    type="date"
                    value={weddingDate}
                    onChange={e => setWeddingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-[#282622] focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                    Location & Destination *
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="e.g. Taj Lake Palace, Udaipur"
                    className="w-full px-3.5 py-2.5 bg-white border border-[#E8E1D5] rounded-xl text-[#282622] focus:border-[#B69A69] focus:ring-1 focus:ring-[#B69A69] outline-none"
                  />
                </div>
              </div>

              {/* Cover Image Selector */}
              <div>
                <label className="block text-xs font-medium text-[#81796D] mb-2 uppercase tracking-wider">
                  Cover Photo Theme
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {PRESET_COVERS.map(cover => (
                    <button
                      key={cover.url}
                      type="button"
                      onClick={() => setCoverImage(cover.url)}
                      className={`relative aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                        coverImage === cover.url
                          ? 'border-[#B69A69] ring-2 ring-[#B69A69]/30'
                          : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={cover.url}
                        alt={cover.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-black/60 text-white text-[10px] p-1 truncate text-center">
                        {cover.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: Initial Events */}
          {step === 2 && (
            <div className="space-y-4">
              <p className="text-xs text-[#81796D]">
                Select the celebrations and traditional rituals you would like to include. You can configure individual venues, timings, dress codes, and guest invites later.
              </p>

              <div className="space-y-2.5">
                {presetEvents.map(evt => {
                  const key = evt.type === 'custom' ? evt.name : evt.type;
                  const isChecked = selectedEvents.includes(key);
                  return (
                    <div
                      key={evt.name}
                      onClick={() => toggleEvent(key)}
                      className={`p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between ${
                        isChecked
                          ? 'bg-white border-[#B69A69] shadow-xs'
                          : 'bg-[#F2EDE3]/50 border-[#E8E1D5] opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-[#282622]">{evt.name}</p>
                        <p className="text-xs text-[#81796D]">{evt.description}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          isChecked ? 'bg-[#B69A69] border-[#B69A69] text-white' : 'border-[#E8E1D5] bg-white'
                        }`}
                      >
                        {isChecked && <Check className="w-3.5 h-3.5" />}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add Custom Function */}
              <div className="pt-2">
                <label className="block text-xs font-medium text-[#81796D] mb-1.5 uppercase tracking-wider">
                  Add Custom Function / Ceremony
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customEventName}
                    onChange={e => setCustomEventName(e.target.value)}
                    placeholder="e.g. Mata Ki Chowki, Sufi Night, Cocktail"
                    className="flex-1 px-3.5 py-2 bg-white border border-[#E8E1D5] rounded-xl text-xs text-[#282622] outline-none"
                    onKeyDown={e => e.key === 'Enter' && handleAddCustomEvent()}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomEvent}
                    className="px-4 py-2 bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] rounded-xl text-xs font-medium transition-colors"
                  >
                    Add
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Confirmation */}
          {step === 3 && (
            <div className="space-y-5">
              <div className="p-5 bg-white border border-[#E8E1D5] rounded-2xl space-y-4">
                <div className="flex items-center gap-4">
                  <img
                    src={coverImage}
                    alt="Cover Preview"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover border border-[#E8E1D5]"
                  />
                  <div>
                    <span className="text-[10px] text-[#B69A69] uppercase tracking-wider font-semibold">
                      New Wedding Workspace
                    </span>
                    <h4 className="font-serif text-2xl text-[#282622] font-medium">
                      {brideName} & {groomName}
                    </h4>
                    <p className="text-xs text-[#81796D] flex items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#B69A69]" />
                      <span>{location}</span>
                      <span>·</span>
                      <span>
                        {new Date(weddingDate).toLocaleDateString('en-US', {
                          month: 'long',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8E1D5]">
                  <p className="text-xs font-semibold text-[#282622] mb-1.5 uppercase tracking-wider">
                    Configured Functions ({selectedEvents.length})
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {selectedEvents.map(evt => (
                      <span
                        key={evt}
                        className="px-2.5 py-1 bg-[#FAF8F3] rounded-lg border border-[#E8E1D5] text-[#282622]"
                      >
                        {evt}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#E8E1D5] text-xs text-[#81796D]">
                  <p>
                    <strong className="text-[#282622]">Creator Privileges:</strong> You will be designated as the primary{' '}
                    <strong>Owner</strong> of this wedding. You can invite family co-owners and admins directly inside the workspace.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#F2EDE3] border-t border-[#E8E1D5] flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(s => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1))}
              className="px-4 py-2 rounded-xl border border-[#E8E1D5] bg-white text-[#282622] hover:bg-[#FAF8F3] text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="px-5 py-2.5 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] text-xs font-medium flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#B69A69]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCreate}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-[#282622] text-[#FAF8F3] hover:bg-[#1F1E1B] text-xs font-medium flex items-center gap-1.5 transition-colors shadow-md disabled:opacity-50"
            >
              <span>{loading ? 'Saving to Supabase...' : 'Launch Wedding Workspace'}</span>
              <Sparkles className="w-3.5 h-3.5 text-[#B69A69]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
