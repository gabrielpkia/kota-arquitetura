'use client';
import { useEffect } from 'react';
import { gsap, ScrollTrigger, prefersReducedMotion } from '@/lib/motion';

/**
 * Orquestrador global de microinterações declarativas:
 *  [data-reveal]          → entra quando visível (classe .is-in; o CSS define o movimento)
 *  [data-parallax="0.08"] → parallax de baixa intensidade (fração da altura)
 */
export default function Motion() {
  useEffect(() => {
    const reduced = prefersReducedMotion();
    const els = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    if (reduced || !('IntersectionObserver' in window)) {
      els.forEach((el) => el.classList.add('is-in'));
    }
    // Elementos com clip-path totalmente fechado não "intersectam" no Chromium:
    // observamos o elemento pai e aplicamos a classe no alvo.
    const map = new Map<Element, HTMLElement[]>();
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            map.get(e.target)?.forEach((t) => t.classList.add('is-in'));
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -10% 0px', threshold: 0 },
    );
    if (!reduced)
      els.forEach((el) => {
        const watch = el.classList.contains('mask-reveal') && el.parentElement ? el.parentElement : el;
        map.set(watch, [...(map.get(watch) ?? []), el]);
        io.observe(watch);
      });

    const ctx = gsap.context(() => {
      if (reduced) return;
      gsap.utils.toArray<HTMLElement>('[data-parallax]').forEach((el) => {
        const amount = parseFloat(el.dataset.parallax || '0.08');
        gsap.fromTo(
          el,
          { yPercent: -amount * 50 },
          {
            yPercent: amount * 50,
            ease: 'none',
            scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true },
          },
        );
      });
    });
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', refresh);
    document.fonts?.ready.then(refresh);
    // Qualquer mudança de altura do documento (variante do hero, fontes, imagens)
    // recalcula as posições de todos os gatilhos.
    let lastH = document.documentElement.scrollHeight;
    let t = 0;
    const ro = new ResizeObserver(() => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      clearTimeout(t);
      t = window.setTimeout(refresh, 120);
    });
    ro.observe(document.body);
    return () => {
      ro.disconnect();
      clearTimeout(t);
      io.disconnect();
      ctx.revert();
      window.removeEventListener('load', refresh);
    };
  }, []);
  return null;
}
