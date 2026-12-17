import { useEffect, useRef, useState, ReactNode, ElementType } from 'react';

interface RevealProps {
  children: ReactNode;
  /** Delay in ms, handy for staggering sibling cards. */
  delay?: number;
  variant?: 'fade-up' | 'slide-left' | 'slide-right' | 'scale';
  as?: ElementType;
  className?: string;
  id?: string;
}

/**
 * Lightweight scroll-triggered reveal powered by IntersectionObserver + CSS.
 * Animates once; falls back to visible when IntersectionObserver is unavailable.
 */
export function Reveal({
  children,
  delay = 0,
  variant = 'fade-up',
  as: Tag = 'div',
  className = '',
  id,
}: RevealProps) {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(e => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      id={id}
      data-variant={variant}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
}
