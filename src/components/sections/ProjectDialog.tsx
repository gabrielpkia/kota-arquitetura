'use client';
import { useEffect, useRef } from 'react';
import type { Project } from '@/config/site';
import { getLenis } from '@/lib/motion';
import Provisional from '@/components/ui/Provisional';
import styles from './ProjectDialog.module.css';
import { asset } from '@/lib/asset';

/** Apresentação individual do projeto — <dialog> nativo (foco preso, Esc fecha). */
export default function ProjectDialog({ project, onClose }: { project: Project | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (project && !d.open) {
      d.showModal();
      d.scrollTop = 0;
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

  return (
    <dialog ref={ref} className={styles.dialog} aria-labelledby="dialog-title" data-lenis-prevent>
      {project && (
        <div className={styles.inner}>
          <header className={styles.top}>
            <p className="eyebrow">{project.category}</p>
            <button type="button" className={`${styles.close} u-link`} onClick={() => ref.current?.close()}>
              Fechar <span aria-hidden="true">✕</span>
            </button>
          </header>

          <div className={styles.layout}>
            <aside className={styles.info}>
              <h2 id="dialog-title" className={styles.title}>
                {project.name}
              </h2>
              <dl className={styles.facts}>
                <div><dt>Localização</dt><dd>{project.location}</dd></div>
                <div><dt>Ano</dt><dd>{project.year}</dd></div>
                <div><dt>Área construída</dt><dd>{project.area}</dd></div>
                <div><dt>Categoria</dt><dd>{project.category}</dd></div>
              </dl>
              <p className={styles.concept}>{project.concept}</p>
              <Provisional>Projeto provisório</Provisional>
            </aside>
            <div className={styles.gallery}>
              {project.gallery.map((src, i) => (
                <figure key={src + i} className={styles.shot} style={{ '--i': i } as React.CSSProperties}>
                  <img src={asset(`${src}.webp`)} alt={`${project.name} — imagem ${i + 1}`} loading={i === 0 ? 'eager' : 'lazy'} decoding="async" />
                </figure>
              ))}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
