'use client';
import { useEffect } from 'react';
import Lenis from 'lenis';
import { gsap, ScrollTrigger, setLenis, prefersReducedMotion } from '@/lib/motion';

/**
 * Rolagem suave (Lenis) sincronizada com o ticker do GSAP — um único
 * requestAnimationFrame para rolagem, ScrollTrigger e animações.
 * Desativada com prefers-reduced-motion; em telas de toque a rolagem é nativa.
 */
export default function SmoothScroll() {
  useEffect(() => {
    document.documentElement.classList.add('js');
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, smoothWheel: true });
    setLenis(lenis);
    lenis.on('scroll', ScrollTrigger.update);
    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      setLenis(null);
    };
  }, []);
  return null;
}
