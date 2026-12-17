import { ReactNode } from 'react';

const BOKEH = [
  { l: '6%', t: '52%', s: 56, d: '0s', c: '#F5C542' },
  { l: '17%', t: '70%', s: 36, d: '2s', c: '#FFD98A' },
  { l: '30%', t: '44%', s: 48, d: '4s', c: '#F4A51C' },
  { l: '46%', t: '66%', s: 64, d: '1s', c: '#FFE3A8' },
  { l: '60%', t: '40%', s: 40, d: '3s', c: '#F5C542' },
  { l: '73%', t: '62%', s: 58, d: '5s', c: '#FFD98A' },
  { l: '86%', t: '46%', s: 44, d: '2.5s', c: '#F4A51C' },
  { l: '94%', t: '70%', s: 34, d: '6s', c: '#FFE3A8' },
];

const PETALS = [
  { l: '8%', s: 13, d: '0s', dur: '15s', c: '#F4A51C' },
  { l: '20%', s: 11, d: '5s', dur: '18s', c: '#D93672' },
  { l: '33%', s: 14, d: '9s', dur: '16s', c: '#F5C542' },
  { l: '47%', s: 12, d: '2s', dur: '19s', c: '#C62828' },
  { l: '60%', s: 13, d: '7s', dur: '17s', c: '#F4A51C' },
  { l: '72%', s: 11, d: '11s', dur: '20s', c: '#D93672' },
  { l: '84%', s: 14, d: '3.5s', dur: '16s', c: '#F5C542' },
  { l: '93%', s: 12, d: '13s', dur: '18s', c: '#F4A51C' },
];

// Fairy-light string along a sagging arc across the top of the frame
const LIGHTS = Array.from({ length: 16 }, (_, i) => {
  const x = (i / 15) * 100;
  const sag = Math.sin((i / 15) * Math.PI) * 9;
  return { x, y: 6 + sag, d: `${(i % 5) * 0.6}s` };
});

/**
 * Slow, looping atmospheric wedding scene built from the still photo:
 * gentle camera drift (alternates, so it loops seamlessly), softly swaying
 * sheer drapes, twinkling fairy-light bokeh and a few drifting petals.
 * Pure CSS: no video download. With prefers-reduced-motion everything stops
 * and only the matching still frame remains. Children render above the
 * readability gradient (captions etc).
 */
export function WeddingMotionScene({
  src,
  alt,
  children,
}: {
  src: string;
  alt: string;
  children?: ReactNode;
}) {
  return (
    <div className="relative rounded-2xl overflow-hidden border border-[#C99A45]/45 shadow-md bg-[#781B32] aspect-[16/9] isolate">
      <img src={src} alt={alt} className="scene-drift absolute inset-0 w-full h-full object-cover" />

      <div className="scene-motion absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
        {/* Slow golden light sweep */}
        <div className="scene-sweep absolute inset-y-0 -left-1/2 w-1/2" />
        {/* Sheer drapes */}
        <div className="scene-sway absolute -top-4 left-[-2%] w-[26%] h-[85%] origin-top" />
        <div className="scene-sway scene-sway-b absolute -top-4 right-[-2%] w-[26%] h-[85%] origin-top" />
        {/* Fairy-light bokeh */}
        {BOKEH.map((b, i) => (
          <span
            key={i}
            className="scene-bokeh absolute rounded-full"
            style={{
              left: b.l,
              top: b.t,
              width: b.s,
              height: b.s,
              animationDelay: b.d,
              background: `radial-gradient(circle, ${b.c}ee 0%, ${b.c}88 40%, transparent 72%)`,
            }}
          />
        ))}
        {/* Fairy-light string */}
        {LIGHTS.map((l, i) => (
          <span
            key={i}
            className="scene-light absolute rounded-full"
            style={{ left: `${l.x}%`, top: `${l.y}%`, animationDelay: l.d }}
          />
        ))}
        {/* Petals */}
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="scene-petal absolute block rounded-[60%_40%_60%_40%]"
            style={{
              left: p.l,
              width: p.s,
              height: p.s * 1.4,
              background: p.c,
              animationDelay: p.d,
              animationDuration: p.dur,
            }}
          />
        ))}
      </div>

      {/* Warm readability gradient + soft vignette */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(59,22,32,0.80) 0%, rgba(59,22,32,0.34) 36%, rgba(59,22,32,0.04) 68%, transparent 100%), radial-gradient(ellipse at center, transparent 55%, rgba(59,22,32,0.2) 100%)',
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
