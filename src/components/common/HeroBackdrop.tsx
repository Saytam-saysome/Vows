const PETALS = [
  { left: '8%', top: '78%', size: 10, delay: '0s', color: '#F4A51C' },
  { left: '22%', top: '88%', size: 8, delay: '3s', color: '#D93672' },
  { left: '41%', top: '82%', size: 12, delay: '6s', color: '#F5C542' },
  { left: '58%', top: '90%', size: 9, delay: '1.5s', color: '#C62828' },
  { left: '74%', top: '80%', size: 11, delay: '8s', color: '#F4A51C' },
  { left: '90%', top: '86%', size: 8, delay: '4.5s', color: '#D93672' },
];

function Mandala({ className = '' }: { className?: string }) {
  const petals = Array.from({ length: 12 }, (_, i) => i * 30);
  const dots = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg viewBox="-100 -100 200 200" fill="none" className={className} aria-hidden="true">
      <g className="mandala-spin">
        {petals.map(a => (
          <path
            key={a}
            d="M0 -92 C10 -72 10 -56 0 -42 C-10 -56 -10 -72 0 -92Z"
            stroke="#C99A45"
            strokeWidth="0.8"
            fill="#F5C542"
            fillOpacity="0.14"
            transform={`rotate(${a})`}
          />
        ))}
      </g>
      <g className="mandala-spin-rev">
        {dots.map(a => (
          <circle key={a} cx="0" cy="-34" r="1.8" fill="#D93672" fillOpacity="0.45" transform={`rotate(${a})`} />
        ))}
        <circle r="26" stroke="#C99A45" strokeWidth="0.7" strokeDasharray="2 3" />
        <circle r="48" stroke="#C99A45" strokeWidth="0.5" strokeOpacity="0.6" />
      </g>
      <circle r="8" fill="#C62828" fillOpacity="0.35" />
    </svg>
  );
}

/**
 * Decorative animated backdrop for the welcome hero: slow-turning mandalas,
 * drifting marigold petals and a gentle gradient shimmer. Purely visual
 * (aria-hidden, pointer-events none); animations are disabled via
 * prefers-reduced-motion in index.css.
 */
export function HeroBackdrop() {
  return (
    <div className="absolute inset-0 pointer-events-none select-none overflow-hidden" aria-hidden="true">
      <div className="hero-shimmer absolute inset-0" />
      <Mandala className="absolute -top-24 -right-24 w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] opacity-60" />
      <Mandala className="absolute -bottom-32 -left-32 w-[360px] h-[360px] sm:w-[480px] sm:h-[480px] opacity-40" />
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal-float absolute block rounded-[60%_40%_60%_40%]"
          style={{
            left: p.left,
            top: p.top,
            width: p.size,
            height: p.size * 1.4,
            background: p.color,
            animationDelay: p.delay,
            opacity: 0,
          }}
        />
      ))}
    </div>
  );
}
