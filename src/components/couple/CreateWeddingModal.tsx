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
  { type: 'sangeet', name: 'Sangeet & Dance Night', description: 'Performances, folk beats & celebrations' },
  { type: 'wedding', name: 'The Auspicious Wedding (Pheras)', description: 'Sacred rituals, varmala & mandap pheras' },
  { type: 'reception', name: 'Grand Imperial Reception', description: 'Festive courtyard banquet and family toasts' },
];

const PRESET_COVERS = [
  { label: 'Royal Marigold Mandap', url: '/src/assets/images/indian_mandap_hero_1796476584319.jpg' },
  { label: 'Sacred Pheras Ritual', url: '/src/assets/images/hindu_pheras_ceremony_1796476582967.jpg' },
  { label: 'Sangeet & Mehendi Soirée', url: '/src/assets/images/sangeet_mehendi_cover_1796476584292.jpg' },
  { label: 'Haldi Courtyard Blooms', url: '/src/assets/images/haldi_courtyard_cover_1796476583901.jpg' },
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
    <div className="fixed inset-0 z-50 bg-[#3B1620]/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFF5E6] border border-[#ECD8C4] w-full max-w-2xl max-h-[90vh] rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#ECD8C4] flex items-center justify-between bg-[#FFFDF9]">
          <div>
            <span className="font-label tracking-[0.2em] text-[#C62828] text-xs uppercase font-semibold">
              Create New Wedding · Step {step} of 3
            </span>
            <h3 className="font-serif text-2xl text-[#3B1620] font-medium mt-0.5">
              {step === 1 && 'Basic Wedding Details'}
              {step === 2 && 'Select Initial Functions'}
              {step === 3 && 'Confirm & Launch Workspace'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#ECD8C4] flex items-center justify-center text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-[#ECD8C4] h-1">
          <div
            className="bg-[#C62828] h-full transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-sm">
          {error && (
            <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-lg text-xs text-[#C62828]">
              {error}
            </div>
          )}

          {/* STEP 1: Basic Information */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                    Bride&apos;s Full Name *
                  </label>
                  <input
                    type="text"
                    value={brideName}
                    onChange={e => setBrideName(e.target.value)}
                    placeholder="e.g. Meera Kapoor"
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] outline-none"
                    autoFocus
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                    Groom&apos;s Full Name *
                  </label>
                  <input
                    type="text"
                    value={groomName}
                    onChange={e => setGroomName(e.target.value)}
                    placeholder="e.g. Kabir Singhania"
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                  Wedding Title (Optional)
                </label>
                <input
                  type="text"
                  value={weddingTitle}
                  onChange={e => setWeddingTitle(e.target.value)}
                  placeholder={`The Wedding of ${brideName || 'Bride'} & ${groomName || 'Groom'}`}
                  className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                    Wedding Date *
                  </label>
                  <input
                    type="date"
                    value={weddingDate}
                    onChange={e => setWeddingDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                    Location &amp; Destination *
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={e => setLocation(e.target.value)}
                    placeholder="e.g. Taj Lake Palace, Udaipur"
                    className="w-full px-3.5 py-2.5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-[#2D1A1E] focus:border-[#C62828] focus:ring-1 focus:ring-[#C62828] outline-none"
                  />
                </div>
              </div>

              {/* Cover Image Selector */}
              <div>
                <label className="block text-xs font-medium text-[#6E5056] mb-2 uppercase tracking-wider">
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
                          ? 'border-[#C62828] ring-2 ring-[#C62828]/25'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={cover.url}
                        alt={cover.label}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute inset-x-0 bottom-0 bg-[#3B1620]/75 text-[#FFFDF9] text-[10px] p-1 truncate text-center">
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
              <p className="text-xs text-[#6E5056]">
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
                          ? 'bg-[#FFFDF9] border-[#C62828] shadow-xs'
                          : 'bg-[#FDF0EB]/60 border-[#ECD8C4] opacity-80 hover:opacity-100'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-[#3B1620]">{evt.name}</p>
                        <p className="text-xs text-[#6E5056]">{evt.description}</p>
                      </div>
                      <div
                        className={`w-5 h-5 rounded-md border flex items-center justify-center transition-colors ${
                          isChecked ? 'bg-[#C62828] border-[#C62828] text-[#FFFDF9]' : 'border-[#ECD8C4] bg-[#FFFDF9]'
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
                <label className="block text-xs font-medium text-[#6E5056] mb-1.5 uppercase tracking-wider">
                  Add Custom Function / Ceremony
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={customEventName}
                    onChange={e => setCustomEventName(e.target.value)}
                    placeholder="e.g. Mata Ki Chowki, Sufi Night, Cocktail"
                    className="flex-1 px-3.5 py-2 bg-[#FFFDF9] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none"
                    onKeyDown={e => e.key === 'Enter' && handleAddCustomEvent()}
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomEvent}
                    className="px-4 py-2 bg-[#781B32] text-[#FFFDF9] hover:bg-[#5E1426] rounded-xl text-xs font-semibold transition-colors"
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
              <div className="p-5 bg-[#FFFDF9] border border-[#ECD8C4] rounded-2xl space-y-4">
                <div className="flex items-center gap-4">
                  <img
                    src={coverImage}
                    alt="Cover Preview"
                    referrerPolicy="no-referrer"
                    className="w-20 h-20 rounded-xl object-cover border border-[#ECD8C4]"
                  />
                  <div>
                    <span className="text-[10px] text-[#C62828] uppercase tracking-wider font-semibold">
                      New Wedding Workspace
                    </span>
                    <h4 className="font-serif text-2xl text-[#3B1620] font-medium">
                      {brideName} &amp; {groomName}
                    </h4>
                    <p className="text-xs text-[#6E5056] flex flex-wrap items-center gap-1.5 mt-0.5">
                      <MapPin className="w-3.5 h-3.5 text-[#C62828]" />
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

                <div className="pt-3 border-t border-[#ECD8C4]">
                  <p className="text-xs font-semibold text-[#3B1620] mb-1.5 uppercase tracking-wider">
                    Configured Functions ({selectedEvents.length})
                  </p>
                  <div className="flex flex-wrap gap-2 text-xs">
                    {selectedEvents.map(evt => (
                      <span
                        key={evt}
                        className="px-2.5 py-1 bg-[#FFF5E6] rounded-lg border border-[#ECD8C4] text-[#3B1620]"
                      >
                        {evt}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#ECD8C4] text-xs text-[#6E5056]">
                  <p>
                    <strong className="text-[#3B1620]">Creator Privileges:</strong> You will be designated as the primary{' '}
                    <strong>Owner</strong> of this wedding. You can invite family co-owners and admins directly inside the workspace.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-[#FDF0EB] border-t border-[#ECD8C4] flex items-center justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => setStep(s => (s > 1 ? ((s - 1) as 1 | 2 | 3) : 1))}
              className="px-4 py-2 rounded-xl border border-[#ECD8C4] bg-[#FFFDF9] text-[#3B1620] hover:bg-[#FFF5E6] text-xs font-medium flex items-center gap-1.5 transition-colors"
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
              className="px-5 py-2.5 rounded-xl btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-xs"
            >
              <span>Continue</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#F5C542]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleCreate}
              disabled={loading}
              className="px-6 py-2.5 rounded-xl btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-md disabled:opacity-50"
            >
              <span>{loading ? 'Saving to Supabase...' : 'Launch Wedding Workspace'}</span>
              <Sparkles className="w-3.5 h-3.5 text-[#F5C542]" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
