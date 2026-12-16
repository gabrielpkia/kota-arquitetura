'use client';
import { useEffect, useRef, useState } from 'react';
import { site } from '@/config/site';
import { ScrollTrigger, gsap } from '@/lib/motion';
import RevealLines from '@/components/motion/RevealLines';
import ProcessDrawing from './ProcessDrawing';
import styles from './Process.module.css';

/**
 * Processo criativo — a mesma casa do hero é redesenhada etapa por etapa
 * enquanto o visitante percorre o atendimento.
 */
export default function Process() {
  const p = site.process;
  const [step, setStep] = useState(1);
  const listRef = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const items = gsap.utils.toArray<HTMLElement>('[data-step]', listRef.current);
    const triggers = items.map((el, i) =>
      ScrollTrigger.create({
        trigger: el,
        start: 'top 62%',
        end: 'bottom 62%',
        onToggle: (self) => self.isActive && setStep(i + 1),
      }),
    );
    return () => triggers.forEach((t) => t.kill());
  }, []);

  return (
    <section id="processo" className={styles.section} aria-labelledby="processo-title">
      <div className={`container ${styles.head}`}>
        <p className="eyebrow" data-reveal>
          <span>05</span> {p.eyebrow}
        </p>
        <RevealLines id="processo-title" lines={p.title} className={`display display--m ${styles.title}`} />
      </div>

      <div className={`container ${styles.grid}`}>
        <div className={styles.visual}>
          <div className={styles.sticky}>
            <ProcessDrawing step={step} />
            <div className={styles.status} aria-live="polite">
              <span className={styles.big}>{String(step).padStart(2, '0')}</span>
              <span className={styles.stepNote}>{p.steps[step - 1].note}</span>
              <span className={styles.bar}>
                <span style={{ transform: `scaleX(${step / p.steps.length})` }} />
              </span>
            </div>
          </div>
        </div>

        <ol ref={listRef} className={styles.steps}>
          {p.steps.map((s, i) => (
            <li key={s.n} data-step className={styles.step} data-on={step === i + 1 ? '' : undefined}>
              <span className={styles.n}>{s.n}</span>
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p className={styles.stepText}>{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
