'use client';
import { useEffect, useRef, useState } from 'react';
import { gsap } from '@/lib/motion';

/**
 * Cursor discreto exibido apenas sobre elementos com [data-cursor] (projetos),
 * somente em dispositivos com ponteiro fino e hover.
 */
export default function Cursor() {
  const ref = useRef<HTMLDivElement>(null);
  const [label, setLabel] = useState('');
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    const el = ref.current!;
    const xTo = gsap.quickTo(el, 'x', { duration: 0.55, ease: 'power3.out' });
    const yTo = gsap.quickTo(el, 'y', { duration: 0.55, ease: 'power3.out' });
    let active: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      xTo(e.clientX);
      yTo(e.clientY);
      const t = (e.target as HTMLElement).closest<HTMLElement>('[data-cursor]');
      if (t !== active) {
        active = t;
        if (t) setLabel(t.dataset.cursor || '');
        el.classList.toggle('is-visible', !!t);
      }
    };
    const leave = () => el.classList.remove('is-visible');
    window.addEventListener('pointermove', move, { passive: true });
    document.addEventListener('pointerleave', leave);
    return () => {
      window.removeEventListener('pointermove', move);
      document.removeEventListener('pointerleave', leave);
    };
  }, []);
  return (
    <div ref={ref} className="cursor" aria-hidden="true">
      <span className="cursor__dot" />
      <span className="cursor__label">{label}</span>
    </div>
  );
}
