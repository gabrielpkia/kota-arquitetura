'use client';
import { useEffect, useRef, useState } from 'react';
import { site } from '@/config/site';
import { gsap } from '@/lib/motion';
import styles from './Services.module.css';
import { asset } from '@/lib/asset';

/**
 * Áreas de atuação — lista tipográfica. Desktop: fotografia revelada ao passar o
 * cursor, acompanhando-o verticalmente. Toque: cada item abre e mostra a imagem.
 */
export default function Services() {
  const s = site.services;
  const [active, setActive] = useState<number | null>(null);
  const [touchOpen, setTouchOpen] = useState<number | null>(0);
  const listRef = useRef<HTMLOListElement>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  const yTo = useRef<((v: number) => void) | null>(null);

  useEffect(() => {
    if (!floatRef.current) return;
    yTo.current = gsap.quickTo(floatRef.current, 'y', { duration: 0.8, ease: 'power3.out' });
  }, []);

  const onMove = (e: React.PointerEvent) => {
    if (e.pointerType !== 'mouse' || !listRef.current || !floatRef.current) return;
    const r = listRef.current.getBoundingClientRect();
    const h = floatRef.current.offsetHeight;
    const y = Math.min(r.height - h, Math.max(0, e.clientY - r.top - h / 2));
    yTo.current?.(y);
  };

  return (
    <section className={styles.section} aria-labelledby="servicos-title">
      <div className="container">
        <div className={styles.head}>
          <p className="eyebrow" id="servicos-title" data-reveal>
            <span>04</span> {s.eyebrow}
          </p>
        </div>

        <div className={styles.wrap}>
          <ol ref={listRef} className={styles.list} onPointerMove={onMove} onPointerLeave={() => setActive(null)}>
            {s.items.map((it, i) => (
              <li
                key={it.n}
                className={styles.row}
                data-active={active === i ? '' : undefined}
                data-dim={active !== null && active !== i ? '' : undefined}
                data-open={touchOpen === i ? '' : undefined}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setActive(i)}
              >
                <button
                  type="button"
                  className={styles.trigger}
                  aria-expanded={touchOpen === i}
                  aria-controls={`servico-${i}`}
                  onClick={() => setTouchOpen((o) => (o === i ? null : i))}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                >
                  <span className={styles.num}>{it.n}</span>
                  <span className={styles.title}>{it.title}</span>
                  <span className={styles.text}>{it.text}</span>
                  <span className={styles.plus} aria-hidden="true" />
                </button>
                <div id={`servico-${i}`} className={styles.touchMedia}>
                  <div>
                    <img src={asset(`${it.image}-sm.webp`)} alt="" loading="lazy" decoding="async" width={600} height={750} />
                    <p>{it.text}</p>
                  </div>
                </div>
              </li>
            ))}
          </ol>

          <div ref={floatRef} className={styles.float} aria-hidden="true">
            {s.items.map((it, i) => (
              <img
                key={it.n}
                src={asset(`${it.image}-sm.webp`)}
                alt=""
                loading="lazy"
                decoding="async"
                width={600}
                height={750}
                data-active={active === i ? '' : undefined}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
