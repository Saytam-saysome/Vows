import { MapPin, Users, Sparkles } from 'lucide-react';
import { Reveal } from '../common/Reveal';
import { JharokhaArchOverlay } from '../common/IndianMotifs';

/**
 * SAMPLE DATA — illustrative frontend-only content. These are fictional
 * couples/events, not real customers or database records.
 */
const PAST_EVENTS = [
  {
    couple: 'Aarohi & Vihaan',
    city: 'Udaipur, Rajasthan',
    year: '2025',
    guests: 420,
    functions: 5,
    highlight: 'Lakeside pheras at sunset with a 3-day heritage-palace programme.',
    image: '/src/assets/images/hindu_pheras_ceremony_1796476582967.jpg',
  },
  {
    couple: 'Naina & Rohan',
    city: 'Jaipur, Rajasthan',
    year: '2025',
    guests: 310,
    functions: 4,
    highlight: 'Rani-pink Sangeet & Mehendi with live folk performances.',
    image: '/src/assets/images/sangeet_mehendi_cover_1796476584292.jpg',
  },
  {
    couple: 'Ishita & Arjun',
    city: 'Jodhpur, Rajasthan',
    year: '2024',
    guests: 275,
    functions: 4,
    highlight: 'Marigold-drenched Haldi courtyard with zero-wastage catering.',
    image: '/src/assets/images/haldi_courtyard_cover_1796476583901.jpg',
  },
  {
    couple: 'Tanvi & Kabir',
    city: 'Goa',
    year: '2024',
    guests: 180,
    functions: 3,
    highlight: 'Candlelit beachside reception with live dietary headcounts.',
    image: '/src/assets/images/indian_reception_cover_1796476583754.jpg',
  },
  {
    couple: 'Diya & Siddharth',
    city: 'Udaipur, Rajasthan',
    year: '2024',
    guests: 520,
    functions: 6,
    highlight: 'Six functions, 520 guests, one WhatsApp invite link.',
    image: '/src/assets/images/indian_mandap_hero_1796476584319.jpg',
  },
  {
    couple: 'Mehak & Aditya',
    city: 'Jaipur, Rajasthan',
    year: '2023',
    guests: 360,
    functions: 5,
    highlight: 'Grand reception evening hosted across two palace courtyards.',
    image: '/src/assets/images/event_reception_cover_1794475512071.jpg',
  },
];

export function PastEventsShowcase() {
  return (
    <section id="past-events" className="scroll-mt-16 py-16 md:py-20 max-w-7xl mx-auto px-6">
      <Reveal className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
        <div className="space-y-2 max-w-2xl">
          <span className="font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
            Celebrations Orchestrated with VOWS
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium leading-tight">
            Past Weddings, Perfectly Planned
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#6E5056] max-w-sm">
          A glimpse of the multi-day celebrations coordinated on VOWS.{' '}
          <span className="italic text-[#8A6A50]">Sample showcase data for illustration.</span>
        </p>
      </Reveal>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {PAST_EVENTS.map((ev, i) => (
          <Reveal key={ev.couple} delay={(i % 3) * 110} variant="scale">
            <article className="pop-card group h-full bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] overflow-hidden shadow-xs flex flex-col">
              <div className="relative aspect-[16/10] overflow-hidden bg-[#781B32]">
                <img
                  src={ev.image}
                  alt={`${ev.couple} wedding celebration in ${ev.city}`}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
                <JharokhaArchOverlay
                  className="absolute inset-x-0 top-0 w-full h-12 opacity-80"
                  strokeColor="#F5C542"
                />
                <span className="absolute top-3 right-3 text-[10px] font-semibold tracking-wider bg-[#3B1620]/75 text-[#F5C542] px-2.5 py-1 rounded-full backdrop-blur-sm">
                  {ev.year}
                </span>
              </div>
              <div className="p-5 flex flex-col flex-1 space-y-3">
                <div>
                  <h3 className="font-serif text-xl font-semibold text-[#3B1620]">{ev.couple}</h3>
                  <p className="text-xs text-[#6E5056] flex items-center gap-1 mt-0.5">
                    <MapPin className="w-3 h-3 text-[#C62828]" /> {ev.city}
                  </p>
                </div>
                <p className="text-sm text-[#6E5056] leading-relaxed flex-1">{ev.highlight}</p>
                <div className="flex items-center gap-4 pt-3 border-t border-[#ECD8C4] text-xs text-[#6E5056] tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#D93672]" />
                    <strong className="text-[#3B1620]">{ev.guests}</strong> guests
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#F4A51C]" />
                    <strong className="text-[#3B1620]">{ev.functions}</strong> functions
                  </span>
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
