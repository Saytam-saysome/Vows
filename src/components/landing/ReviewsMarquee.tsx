import { Star, Quote } from 'lucide-react';
import { Reveal } from '../common/Reveal';

/** SAMPLE DATA — fictional testimonials for illustration only. */
const REVIEWS = [
  { name: 'Aarohi Mehta', role: 'Bride, Udaipur', text: 'One WhatsApp link replaced three spreadsheets. Our families finally stopped calling me for the schedule!' },
  { name: 'Rohan Kapoor', role: 'Groom, Jaipur', text: 'Seeing live RSVP and veg / non-veg counts per function made catering stress-free.' },
  { name: 'Sunita Aunty', role: 'Guest, Delhi', text: 'I got every venue, timing and dress code on my phone. So simple, even for me!' },
  { name: 'Kabir Sethi', role: 'Groom, Goa', text: 'Giving my parents admin access meant everyone could help without chaos.' },
  { name: 'Naina Joshi', role: 'Bride, Jodhpur', text: 'The announcements feature saved us when the baraat timing changed. Everyone knew in minutes.' },
  { name: 'Vikram Rao', role: 'Guest, Bengaluru', text: 'Submitted my meal preference in under a minute. Felt like a truly personal invite.' },
  { name: 'Diya Malhotra', role: 'Bride, Udaipur', text: '520 guests, six functions, zero confusion. Elegant and warm — exactly our style.' },
  { name: 'Meera Iyer', role: 'Sister of the Bride, Chennai', text: 'Co-planning with cousins across three cities was finally easy.' },
];

function ReviewCard({ r }: { r: (typeof REVIEWS)[number] }) {
  return (
    <figure className="pop-card w-[300px] sm:w-[360px] shrink-0 mx-3 p-6 bg-[#FFFDF9] rounded-2xl border border-[#ECD8C4] shadow-xs space-y-3 relative">
      <Quote className="w-5 h-5 text-[#C99A45]/70" />
      <div className="flex gap-0.5" aria-label="5 out of 5 stars">
        {Array.from({ length: 5 }).map((_, i) => (
          <Star key={i} className="w-3.5 h-3.5 fill-[#F4A51C] text-[#F4A51C]" />
        ))}
      </div>
      <blockquote className="text-sm text-[#2D1A1E] leading-relaxed whitespace-normal">{r.text}</blockquote>
      <figcaption className="pt-2 border-t border-[#ECD8C4]">
        <span className="font-serif text-sm font-semibold text-[#3B1620] block">{r.name}</span>
        <span className="text-[11px] text-[#6E5056]">{r.role}</span>
      </figcaption>
    </figure>
  );
}

export function ReviewsMarquee() {
  return (
    <section id="reviews" className="scroll-mt-16 py-16 md:py-20 bg-[#FDF0EB] border-y border-[#ECD8C4] overflow-hidden">
      <Reveal className="text-center max-w-2xl mx-auto px-6 mb-10 space-y-2">
        <span className="font-label tracking-[0.2em] text-[#C62828] text-xs font-semibold uppercase block">
          Loved by Couples &amp; Guests
        </span>
        <h2 className="font-serif text-3xl sm:text-4xl text-[#3B1620] font-medium">
          Words from the Wedding Family
        </h2>
        <p className="text-xs text-[#8A6A50] italic">Sample testimonials for illustration. Hover to pause.</p>
      </Reveal>

      <div
        className="marquee relative"
        style={{
          maskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, transparent, #000 8%, #000 92%, transparent)',
        }}
      >
        <div className="marquee-track py-4">
          {[...REVIEWS, ...REVIEWS].map((r, i) => (
            <div key={i} aria-hidden={i >= REVIEWS.length ? true : undefined}>
              <ReviewCard r={r} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
