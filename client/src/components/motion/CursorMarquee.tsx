import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';

export const CursorMarquee: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const [active, setActive] = useState(false);
  const [label, setLabel] = useState('Open details →');

  useEffect(() => {
    const hasFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    const wrap = wrapRef.current;
    if (!hasFineHover || !wrap) return;

    const qX = gsap.quickTo(wrap, 'x', { duration: 0.4, ease: 'power3' });
    const qY = gsap.quickTo(wrap, 'y', { duration: 0.4, ease: 'power3' });
    let first = true;
    let lastX = 0;
    let lastY = 0;

    const check = (x: number, y: number) => {
      const hit = document.elementFromPoint(x, y);
      const target = hit ? hit.closest<HTMLElement>('[data-cursor-marquee-text]') : null;
      if (target) {
        const txt = target.getAttribute('data-cursor-marquee-text') || 'Open details →';
        setLabel(txt);
        setActive(true);
      } else {
        setActive(false);
      }
    };

    const onMove = (e: PointerEvent) => {
      lastX = e.clientX;
      lastY = e.clientY;
      if (first) {
        first = false;
        gsap.set(wrap, { x: lastX, y: lastY });
      } else {
        qX(lastX);
        qY(lastY);
      }
      check(lastX, lastY);
    };

    const onScroll = () => check(lastX, lastY);

    window.addEventListener('pointermove', onMove);
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  const duration = `${Math.max(1.5, label.length / 5)}s`;

  return (
    <div
      ref={wrapRef}
      className="cursor-marquee"
      id="cursorMarquee"
      data-cursor-marquee-status={active ? 'active' : 'not-active'}
      aria-hidden="true"
    >
      <div className="cursor-marquee-card">
        <div className="cursor-marquee-track">
          <span
            className={`cursor-marquee-item ${active ? 'is-running' : ''}`}
            style={{ animationDuration: duration }}
          >
            {label}
          </span>
          <span
            className={`cursor-marquee-item ${active ? 'is-running' : ''}`}
            style={{ animationDuration: duration }}
          >
            {label}
          </span>
        </div>
      </div>
    </div>
  );
};
