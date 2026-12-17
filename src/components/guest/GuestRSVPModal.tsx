import { useState, useEffect } from 'react';
import { X, Check, AlertCircle } from 'lucide-react';
import { WeddingEvent, GuestParty, EventRSVP, FoodPreference } from '../../types/wedding';
import { weddingStorage } from '../../services/storage';

interface GuestRSVPModalProps {
  isOpen: boolean;
  onClose: () => void;
  event: WeddingEvent;
  guestParty: GuestParty;
  existingRSVP?: EventRSVP;
  onSubmitted: (saved: EventRSVP) => void;
}

export function GuestRSVPModal({
  isOpen,
  onClose,
  event,
  guestParty,
  existingRSVP,
  onSubmitted,
}: GuestRSVPModalProps) {
  const [status, setStatus] = useState<'attending' | 'not_attending' | 'maybe'>(
    existingRSVP?.status === 'not_attending'
      ? 'not_attending'
      : existingRSVP?.status === 'maybe'
      ? 'maybe'
      : 'attending'
  );
  const [attendeeCount, setAttendeeCount] = useState<number>(
    existingRSVP && existingRSVP.attendeeCount > 0
      ? existingRSVP.attendeeCount
      : Math.min(2, guestParty.maxAttendees)
  );

  const [attendees, setAttendees] = useState<
    {
      name: string;
      foodPreference: FoodPreference;
      dietaryNotes: string;
    }[]
  >([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setStatus(
      existingRSVP?.status === 'not_attending'
        ? 'not_attending'
        : existingRSVP?.status === 'maybe'
        ? 'maybe'
        : 'attending'
    );

    if (existingRSVP && existingRSVP.attendees.length > 0) {
      setAttendees(
        existingRSVP.attendees.map(a => ({
          name: a.name,
          foodPreference: a.foodPreference,
          dietaryNotes: a.dietaryNotes || '',
        }))
      );
      setAttendeeCount(existingRSVP.attendeeCount);
    } else {
      const count = Math.min(2, guestParty.maxAttendees);
      setAttendeeCount(count);
      const initialRows = [];
      for (let i = 0; i < count; i++) {
        initialRows.push({
          name: i === 0 ? guestParty.primaryName.replace('The ', '').replace(' Family', '') : `Guest ${i + 1}`,
          foodPreference: 'veg' as FoodPreference,
          dietaryNotes: '',
        });
      }
      setAttendees(initialRows);
    }
  }, [existingRSVP, guestParty, isOpen]);

  if (!isOpen) return null;

  const handleCountChange = (newCount: number) => {
    if (newCount < 1 || newCount > guestParty.maxAttendees) return;
    setAttendeeCount(newCount);

    const updated = [...attendees];
    if (newCount > updated.length) {
      for (let i = updated.length; i < newCount; i++) {
        updated.push({
          name: `Guest ${i + 1}`,
          foodPreference: 'veg',
          dietaryNotes: '',
        });
      }
    } else {
      updated.splice(newCount);
    }
    setAttendees(updated);
  };

  const handleAttendeeChange = (index: number, field: string, value: any) => {
    const updated = [...attendees];
    updated[index] = { ...updated[index], [field]: value };
    setAttendees(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (status === 'attending') {
      const emptyName = attendees.some(a => !a.name.trim());
      if (emptyName) {
        setError('Please enter the name of each attendee in your household');
        return;
      }
    }

    setSubmitting(true);
    try {
      const saved = await weddingStorage.submitRSVP({
        guestPartyId: guestParty.id,
        eventId: event.id,
        status,
        attendees: status === 'attending' ? attendees : [],
      });

      setSubmitting(false);
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onSubmitted(saved);
        onClose();
      }, 900);
    } catch (err: any) {
      setSubmitting(false);
      setError(err?.message || 'Failed to save your RSVP. Please try again.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#3B1620]/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#FFF5E6] border border-[#ECD8C4] w-full max-w-lg max-h-[90vh] rounded-3xl shadow-2xl flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-5 border-b border-[#ECD8C4] bg-[#FFFDF9] flex items-center justify-between">
          <div>
            <span className="font-label tracking-[0.2em] text-[#C62828] text-xs uppercase font-semibold">
              Guest RSVP Portal
            </span>
            <h3 className="font-serif text-2xl text-[#3B1620] font-semibold mt-0.5">{event.name}</h3>
            <p className="text-xs text-[#6E5056]">
              {event.startTime} · {event.venueName}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full border border-[#ECD8C4] flex items-center justify-center text-[#6E5056] hover:text-[#C62828] hover:bg-[#FDF0EB] transition-colors"
            aria-label="Close RSVP modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-xs">
          {error && (
            <div className="p-3 bg-red-50 border border-[#C62828]/30 rounded-xl text-[#C62828] flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-4 bg-[#477A50]/12 border border-[#477A50]/30 rounded-2xl text-[#2D1A1E] text-center space-y-1">
              <Check className="w-6 h-6 text-[#477A50] mx-auto" />
              <p className="font-serif text-base font-semibold text-[#3B1620]">RSVP Saved with Gratitude!</p>
              <p className="text-[11px] text-[#6E5056]">Your response has been saved to the celebration roster.</p>
            </div>
          )}

          {/* Attendance Selection */}
          <div className="space-y-2">
            <label className="block uppercase tracking-wider text-[11px] font-medium text-[#6E5056]">
              Will your household attend this celebration?
            </label>
            <div className="grid grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setStatus('attending')}
                className={`py-3 px-3 rounded-2xl border text-center font-medium transition-all ${
                  status === 'attending'
                    ? 'bg-[#477A50] text-[#FFFDF9] border-[#477A50] shadow-sm'
                    : 'bg-[#FFFDF9] border-[#ECD8C4] text-[#3B1620] hover:border-[#477A50]'
                }`}
              >
                Joyfully Attending
              </button>

              <button
                type="button"
                onClick={() => setStatus('not_attending')}
                className={`py-3 px-3 rounded-2xl border text-center font-medium transition-all ${
                  status === 'not_attending'
                    ? 'bg-[#C62828] text-[#FFFDF9] border-[#C62828] shadow-sm'
                    : 'bg-[#FFFDF9] border-[#ECD8C4] text-[#3B1620] hover:border-[#C62828]'
                }`}
              >
                Regretfully Decline
              </button>

              <button
                type="button"
                onClick={() => setStatus('maybe')}
                className={`py-3 px-3 rounded-2xl border text-center font-medium transition-all ${
                  status === 'maybe'
                    ? 'bg-[#F4A51C] text-[#3B1620] border-[#F4A51C] shadow-sm font-semibold'
                    : 'bg-[#FFFDF9] border-[#ECD8C4] text-[#3B1620] hover:border-[#F4A51C]'
                }`}
              >
                Uncertain / Maybe
              </button>
            </div>
          </div>

          {/* If Attending: Select Headcount & Individual Names/Food */}
          {status === 'attending' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              {/* Headcount Stepper */}
              <div className="p-4 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-sm text-[#3B1620]">Total Attending Guests</p>
                    <p className="text-[11px] text-[#6E5056]">
                      Your household invitation allows up to <strong>{guestParty.maxAttendees} attendees</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 border border-[#ECD8C4] rounded-xl p-1 bg-[#FFF5E6]">
                    <button
                      type="button"
                      onClick={() => handleCountChange(attendeeCount - 1)}
                      disabled={attendeeCount <= 1}
                      className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#ECD8C4] text-sm font-semibold text-[#3B1620] disabled:opacity-30"
                    >
                      -
                    </button>
                    <span className="w-8 text-center text-sm font-semibold tabular-nums text-[#3B1620]">
                      {attendeeCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCountChange(attendeeCount + 1)}
                      disabled={attendeeCount >= guestParty.maxAttendees}
                      className="w-7 h-7 rounded-lg bg-[#FFFDF9] border border-[#ECD8C4] text-sm font-semibold text-[#3B1620] disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
              </div>

              {/* Individual Attendee Cards */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="uppercase tracking-wider text-[11px] font-medium text-[#6E5056]">
                    Individual Guest Food Preferences
                  </span>
                  <span className="text-[11px] text-[#C62828] italic">Helps prevent food wastage</span>
                </div>

                {attendees.map((att, idx) => (
                  <div key={idx} className="p-4 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase font-semibold text-[#C62828]">
                        Attendee 0{idx + 1}
                      </span>
                    </div>

                    <div>
                      <label className="block text-[11px] text-[#6E5056] mb-1">Full Name</label>
                      <input
                        type="text"
                        value={att.name}
                        onChange={e => handleAttendeeChange(idx, 'name', e.target.value)}
                        placeholder="Guest name..."
                        className="w-full px-3 py-2 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-xs text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                      />
                    </div>

                    {/* Food Preference Radio Tabs */}
                    <div>
                      <label className="block text-[11px] text-[#6E5056] mb-1.5">Culinary Choice</label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => handleAttendeeChange(idx, 'foodPreference', 'veg')}
                          className={`py-2 px-2 rounded-xl border text-center font-medium transition-colors ${
                            att.foodPreference === 'veg'
                              ? 'bg-[#477A50] text-[#FFFDF9] border-[#477A50]'
                              : 'bg-[#FFF5E6] border-[#ECD8C4] text-[#3B1620]'
                          }`}
                        >
                          Vegetarian
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAttendeeChange(idx, 'foodPreference', 'non_veg')}
                          className={`py-2 px-2 rounded-xl border text-center font-medium transition-colors ${
                            att.foodPreference === 'non_veg'
                              ? 'bg-[#C62828] text-[#FFFDF9] border-[#C62828]'
                              : 'bg-[#FFF5E6] border-[#ECD8C4] text-[#3B1620]'
                          }`}
                        >
                          Non-Veg
                        </button>

                        <button
                          type="button"
                          onClick={() => handleAttendeeChange(idx, 'foodPreference', 'special')}
                          className={`py-2 px-2 rounded-xl border text-center font-medium transition-colors ${
                            att.foodPreference === 'special'
                              ? 'bg-[#D93672] text-[#FFFDF9] border-[#D93672]'
                              : 'bg-[#FFF5E6] border-[#ECD8C4] text-[#3B1620]'
                          }`}
                        >
                          Special Diet
                        </button>
                      </div>
                    </div>

                    {/* Optional Dietary / Allergy Note */}
                    <div>
                      <input
                        type="text"
                        value={att.dietaryNotes}
                        onChange={e => handleAttendeeChange(idx, 'dietaryNotes', e.target.value)}
                        placeholder="Optional notes (e.g. Pure Jain / No onion / Nut allergy / Gluten free)"
                        className="w-full px-3 py-1.5 bg-[#FFF5E6] border border-[#ECD8C4] rounded-xl text-[11px] text-[#2D1A1E] outline-none focus:bg-[#FFFDF9] focus:border-[#C62828]"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FDF0EB] border-t border-[#ECD8C4] flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 border border-[#ECD8C4] bg-[#FFFDF9] rounded-xl text-xs font-medium text-[#6E5056] hover:text-[#3B1620]"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="px-6 py-2.5 btn-glow bg-[#C62828] text-[#FFFDF9] hover:bg-[#A51D1D] rounded-xl text-xs font-semibold transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50"
          >
            <Check className="w-3.5 h-3.5 text-[#F5C542]" />
            <span>{submitting ? 'Saving RSVP...' : 'Confirm RSVP'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
