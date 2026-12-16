'use client';
import { useCallback, useState } from 'react';
import { site, type Project } from '@/config/site';
import RevealLines from '@/components/motion/RevealLines';
import Img from '@/components/ui/Img';
import ProjectDialog from './ProjectDialog';
import styles from './Projects.module.css';

const pad = (n: number) => String(n).padStart(2, '0');

/** Largura aproximada da imagem na tela (para o srcset escolher a versão certa) */
const sizesFor = (col: string) => {
  const m = col.match(/span (\d+)/);
  const [a, b] = col.split('/').map((x) => x.trim());
  const span = m ? Number(m[1]) : b === '-1' ? 13 - Number(a) : 12;
  return `(max-width: 900px) 100vw, ${Math.round((span / 12) * 92)}vw`;
};

export default function Projects() {
  const [open, setOpen] = useState<Project | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const p = site.projects;
  return (
    <section id="projetos" className={styles.section} aria-labelledby="projetos-title">
      <div className={`container ${styles.head}`}>
        <p className="eyebrow" data-reveal>
          <span>02</span> {p.eyebrow}
        </p>
        <RevealLines id="projetos-title" lines={p.title} className={`display ${styles.title}`} />
        {p.note && (
          <p className={styles.headNote} data-reveal>
            {p.note}
          </p>
        )}
      </div>

      <ol className={`container ${styles.list}`}>
        {p.items.map((item, i) => {
          const cover = item.images[0];
          const orientation = cover.w > cover.h * 1.05 ? 'landscape' : cover.h > cover.w * 1.05 ? 'portrait' : 'square';
          const facts = [item.category, item.location, item.year, item.area].filter(Boolean) as string[];
          return (
            <li
              key={item.id}
              className={styles.item}
              data-orientation={orientation}
              data-offset={item.layout.offset}
              style={{ '--col': item.layout.col } as React.CSSProperties}
            >
              <button
                type="button"
                className={styles.card}
                onClick={() => setOpen(item)}
                data-cursor={item.images.length > 1 ? 'Ver galeria' : 'Ampliar'}
                aria-haspopup="dialog"
                aria-label={`Abrir ${item.name}${item.images.length > 1 ? ` — ${item.images.length} imagens` : ''}`}
              >
                <span className={`mask-reveal ${styles.media}`} data-reveal style={{ aspectRatio: `${cover.w} / ${cover.h}` }}>
                  <span className={styles.zoom}>
                    <Img src={cover.src} alt={cover.alt} width={cover.w} height={cover.h} sizes={sizesFor(item.layout.col)} />
                  </span>
                  {item.images.length > 1 && (
                    <span className={styles.count} aria-hidden="true">
                      {pad(item.images.length)} imagens
                    </span>
                  )}
                </span>
                <span className={styles.meta}>
                  <span className={styles.index}>{pad(i + 1)}</span>
                  <span className={styles.name}>{item.name}</span>
                  <span className={styles.facts}>
                    {facts.map((f) => (
                      <span key={f}>{f}</span>
                    ))}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <ProjectDialog project={open} onClose={close} />
    </section>
  );
}
