'use client';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: 'power3.out', duration: 1 });
}

/** Curvas do projeto — suaves, sem "quique" */
export const EASE = {
  out: 'expo.out',
  inOut: 'power2.inOut',
  css: 'cubic-bezier(0.22, 1, 0.36, 1)',
};

let lenis: Lenis | null = null;
export const setLenis = (l: Lenis | null) => (lenis = l);
export const getLenis = () => lenis;

/** O hero por capítulos registra aqui como liberar a página (navegação programática nunca fica presa) */
let heroRelease: (() => void) | null = null;
export const setHeroRelease = (fn: (() => void) | null) => (heroRelease = fn);

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Rolagem programática coerente com o Lenis (ou nativa, em movimento reduzido) */
export function scrollToTarget(target: string | HTMLElement | number, opts: { offset?: number; immediate?: boolean } = {}) {
  heroRelease?.();
  const l = getLenis();
  if (l) {
    l.start();
    l.scrollTo(target as never, { offset: opts.offset ?? 0, immediate: opts.immediate, duration: 1.6, easing: (t: number) => 1 - Math.pow(1 - t, 4) });
    return;
  }
  const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : typeof target === 'number' ? null : target;
  const top = typeof target === 'number' ? target : el ? el.getBoundingClientRect().top + window.scrollY + (opts.offset ?? 0) : 0;
  window.scrollTo({ top, behavior: prefersReducedMotion() || opts.immediate ? 'auto' : 'smooth' });
}

export { gsap, ScrollTrigger };
