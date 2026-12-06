import React from 'react';

/**
 * Delicate ornamental horizontal divider with a centered marigold/lotus floral motif.
 */
export function MarigoldDivider({
  className = '',
  tone = 'warm',
}: {
  className?: string;
  tone?: 'warm' | 'dark';
}) {
  const lineColor = tone === 'dark' ? 'bg-[#C99A45]/35' : 'bg-[#ECD8C4]';
  const petalFill = tone === 'dark' ? '#F5C542' : '#F4A51C';
  const coreFill = tone === 'dark' ? '#FFF5E6' : '#C62828';
  const ringStroke = tone === 'dark' ? '#F5C542' : '#C99A45';

  return (
    <div className={`flex items-center justify-center gap-3 select-none ${className}`} aria-hidden="true">
      <div className={`h-px flex-1 max-w-[120px] ${lineColor}`} />
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" className="shrink-0">
        <path
          d="M12 2.5C13.4 5.2 14.5 6.8 14.5 8.5C14.5 9.9 13.4 11 12 11C10.6 11 9.5 9.9 9.5 8.5C9.5 6.8 10.6 5.2 12 2.5Z"
          fill={petalFill}
          opacity="0.85"
        />
        <path
          d="M12 21.5C13.4 18.8 14.5 17.2 14.5 15.5C14.5 14.1 13.4 13 12 13C10.6 13 9.5 14.1 9.5 15.5C9.5 17.2 10.6 18.8 12 21.5Z"
          fill={petalFill}
          opacity="0.85"
        />
        <path
          d="M2.5 12C5.2 10.6 6.8 9.5 8.5 9.5C9.9 9.5 11 10.6 11 12C11 13.4 9.9 14.5 8.5 14.5C6.8 14.5 5.2 13.4 2.5 12Z"
          fill={petalFill}
          opacity="0.85"
        />
        <path
          d="M21.5 12C18.8 10.6 17.2 9.5 15.5 9.5C14.1 9.5 13 10.6 13 12C13 13.4 14.1 14.5 15.5 14.5C17.2 14.5 18.8 13.4 21.5 12Z"
          fill={petalFill}
          opacity="0.85"
        />
        <circle cx="12" cy="12" r="2.2" fill={coreFill} />
        <circle cx="12" cy="12" r="5" stroke={ringStroke} strokeWidth="0.75" strokeDasharray="1.5 2" />
      </svg>
      <div className={`h-px flex-1 max-w-[120px] ${lineColor}`} />
    </div>
  );
}

/**
 * Subtle Rajasthani cusped arch (jharokha) SVG hairline frame for ceremony & hero imagery.
 */
export function JharokhaArchOverlay({
  className = '',
  strokeColor = '#F5C542',
}: {
  className?: string;
  strokeColor?: string;
}) {
  return (
    <svg
      viewBox="0 0 400 120"
      preserveAspectRatio="none"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path
        d="M12 120 V56 C12 36 32 34 46 28 C64 20 82 28 104 20 C128 12 152 18 176 8 C188 3 195 1 200 1 C205 1 212 3 224 8 C248 18 272 12 296 20 C318 28 336 20 354 28 C368 34 388 36 388 56 V120"
        stroke={strokeColor}
        strokeWidth="1.25"
        strokeOpacity="0.65"
      />
      <circle cx="200" cy="10" r="2.5" fill={strokeColor} fillOpacity="0.75" />
    </svg>
  );
}

/**
 * Restrained corner floral flourish in muted gold for invitation cards and keepsake views.
 */
export function FloralCornerFlourish({
  position = 'top-left',
  className = '',
}: {
  position?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  className?: string;
}) {
  const rotation =
    position === 'top-right'
      ? 'rotate-90'
      : position === 'bottom-right'
      ? 'rotate-180'
      : position === 'bottom-left'
      ? '-rotate-90'
      : '';

  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 44 44"
      fill="none"
      className={`pointer-events-none select-none ${rotation} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M4 32 C4 16 16 4 32 4"
        stroke="#C99A45"
        strokeWidth="1"
        strokeOpacity="0.65"
      />
      <path
        d="M8 22 C8 13 13 8 22 8"
        stroke="#F4A51C"
        strokeWidth="0.9"
        strokeOpacity="0.7"
      />
      <circle cx="9.5" cy="9.5" r="2.2" fill="#C62828" fillOpacity="0.8" />
      <circle cx="16.5" cy="6.5" r="1.3" fill="#F4A51C" fillOpacity="0.85" />
      <circle cx="6.5" cy="16.5" r="1.3" fill="#F4A51C" fillOpacity="0.85" />
    </svg>
  );
}

/**
 * Minimal architectural scalloped top border accent for ceremonial transition bands.
 */
export function ScallopedBorderBand({ className = '' }: { className?: string }) {
  return (
    <div className={`w-full overflow-hidden h-3 flex items-center ${className}`} aria-hidden="true">
      <svg viewBox="0 0 1200 12" preserveAspectRatio="none" className="w-full h-3">
        <path
          d="M0 12 Q15 0 30 12 T60 12 T90 12 T120 12 T150 12 T180 12 T210 12 T240 12 T270 12 T300 12 T330 12 T360 12 T390 12 T420 12 T450 12 T480 12 T510 12 T540 12 T570 12 T600 12 T630 12 T660 12 T690 12 T720 12 T750 12 T780 12 T810 12 T840 12 T870 12 T900 12 T930 12 T960 12 T990 12 T1020 12 T1050 12 T1080 12 T1110 12 T1140 12 T1170 12 T1200 12"
          fill="none"
          stroke="#C99A45"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
      </svg>
    </div>
  );
}
