import { ReactNode } from 'react';

const BOKEH = [
  { l: '8%', t: '58%', s: 34, d: '0s', c: '#F5C542' },
  { l: '20%', t: '70%', s: 20, d: '2.5s', c: '#FFD98A' },
  { l: '36%', t: '48%', s: 26, d: '5s', c: '#F4A51C' },
  { l: '55%', t: '64%', s: 38, d: '1.2s', c: '#FFE3A8' },
  { l: '70%', t: '52%', s: 22, d: '3.8s', c: '#F5C542' },
  { l: '84%', t: '66%', s: 30, d: '6.2s', c: '#FFD98A' },
  { l: '92%', t: '44%', s: 18, d: '4.4s', c: '#F4A51C' },
];

const PETALS = [
  { l: '12%', s: 9, d: '0s', dur: '26s', c: '#F4A51C' },
  { l: '38%', s: 8, d: '9s', dur: '30s', c: '#D93672' },
  { l: '63%', s: 10, d: '4s', dur: '28s', c: '#F5C542' },
  { l: '85%', s: 8, d: '14s', dur: '32s', c: '#F4A51C' },
];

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

      <div className="scene-motion absolute inset-0 pointer-events-none" aria-hidden="true">
        {/* Sheer drapes */}
        <div className="scene-sway absolute -top-4 left-[-4%] w-[22%] h-[75%] origin-top" />
        <div className="scene-sway scene-sway-b absolute -top-4 right-[-4%] w-[22%] h-[75%] origin-top" />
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
              background: `radial-gradient(circle, ${b.c}cc 0%, ${b.c}55 45%, transparent 70%)`,
            }}
          />
        ))}
        {/* Petals */}
        {PETALS.map((p, i) => (
          <span
            key={i}
            className="scene-petal absolute -top-4 block rounded-[60%_40%_60%_40%]"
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
            'linear-gradient(to top, rgba(59,22,32,0.88) 0%, rgba(59,22,32,0.45) 38%, rgba(59,22,32,0.08) 70%, transparent 100%), radial-gradient(ellipse at center, transparent 55%, rgba(59,22,32,0.28) 100%)',
        }}
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
