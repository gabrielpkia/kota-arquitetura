'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { Project } from '@/config/site';
import { getLenis } from '@/lib/motion';
import { asset } from '@/lib/asset';
import styles from './ProjectDialog.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Galeria do projeto — <dialog> nativo em tela cheia (foco preso, Esc fecha).
 * Navegação: setas do teclado, botões, toque/arrasto lateral e miniaturas.
 * As imagens são exibidas inteiras (sem recorte), nas proporções originais.
 */
export default function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const images = project?.images ?? [];
  const count = images.length;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) {
      setIndex(0);
      d.showModal();
      getLenis()?.stop();
      document.documentElement.classList.add('dialog-open');
    }
    if (!project && d.open) d.close();
  }, [project]);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    const handle = () => {
      getLenis()?.start();
      document.documentElement.classList.remove('dialog-open');
      onClose();
    };
    d.addEventListener('close', handle);
    return () => d.removeEventListener('close', handle);
  }, [onClose]);

  const go = useCallback(
    (step: 1 | -1) => {
      if (count < 2) return;
      setDir(step);
      setIndex((i) => (i + step + count) % count);
    },
    [count],
  );

  /* Teclado */
  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') go(1);
      else if (e.key === 'ArrowLeft') go(-1);
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, go]);

  /* Pré-carrega as vizinhas: a troca é instantânea */
  useEffect(() => {
    if (count < 2) return;
    [1, -1].forEach((s) => {
      const im = images[(index + s + count) % count];
      const pre = new Image();
      pre.src = asset(`${im.src}.webp`);
    });
  }, [index, images, count]);

  /* Arrasto lateral (toque e caneta) */
  const drag = useRef<{ x: number; y: number; id: number } | null>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse') return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.2) go(dx < 0 ? 1 : -1);
  };

  const current = images[index];
  const facts = project ? ([project.category, project.location, project.year, project.area].filter(Boolean) as string[]) : [];

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="dialog-title" data-lenis-prevent data-hero-ignore>
      {project && current && (
        <div className={styles.inner}>
          <header className={styles.top}>
            <p className="eyebrow">{project.category}</p>
            <button type="button" className={`${styles.close} u-link`} onClick={() => ref.current?.close()}>
              Fechar <span aria-hidden="true">✕</span>
            </button>
          </header>

          <div className={styles.stage} onPointerDown={onPointerDown} onPointerUp={onPointerUp} onPointerCancel={() => (drag.current = null)}>
            <figure key={current.src} className={styles.shot} data-dir={dir}>
              <img
                src={asset(`${current.src}.webp`)}
                alt={current.alt}
                width={current.w}
                height={current.h}
                decoding="async"
                draggable={false}
              />
            </figure>
            {count > 1 && (
              <>
                <button type="button" className={styles.zone} data-side="prev" onClick={() => go(-1)} aria-label="Imagem anterior" />
                <button type="button" className={styles.zone} data-side="next" onClick={() => go(1)} aria-label="Próxima imagem" />
              </>
            )}
          </div>

          <footer className={styles.bar}>
            <div className={styles.caption}>
              <h2 id="dialog-title" className={styles.title}>
                {project.name}
              </h2>
              <p className={styles.facts}>
                {facts.map((f) => (
                  <span key={f}>{f}</span>
                ))}
              </p>
              {project.concept && <p className={styles.concept}>{project.concept}</p>}
              <p className="sr-only" aria-live="polite">
                Imagem {index + 1} de {count}: {current.alt}
              </p>
            </div>

            {count > 1 && (
              <div className={styles.nav}>
                <ol className={styles.thumbs}>
                  {images.map((im, i) => (
                    <li key={im.src}>
                      <button
                        type="button"
                        className={styles.thumb}
                        aria-current={i === index ? 'true' : undefined}
                        aria-label={`Ver imagem ${i + 1}`}
                        onClick={() => {
                          setDir(i >= index ? 1 : -1);
                          setIndex(i);
                        }}
                        style={{ aspectRatio: `${im.w} / ${im.h}` }}
                      >
                        <img src={asset(`${im.src}-sm.webp`)} alt="" loading="lazy" decoding="async" />
                      </button>
                    </li>
                  ))}
                </ol>
                <div className={styles.arrows}>
                  <button type="button" className={styles.arrow} onClick={() => go(-1)} aria-label="Imagem anterior">
                    ←
                  </button>
                  <span className={styles.counter} aria-hidden="true">
                    {pad(index + 1)} <span>/</span> {pad(count)}
                  </span>
                  <button type="button" className={styles.arrow} onClick={() => go(1)} aria-label="Próxima imagem">
                    →
                  </button>
                </div>
              </div>
            )}
          </footer>
        </div>
      )}
    </dialog>
  );
}
