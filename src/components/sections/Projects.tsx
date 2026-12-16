'use client';
import { useState } from 'react';
import { site, type Project } from '@/config/site';
import RevealLines from '@/components/motion/RevealLines';
import Img from '@/components/ui/Img';
import Provisional from '@/components/ui/Provisional';
import ProjectDialog from './ProjectDialog';
import styles from './Projects.module.css';

const dims: Record<string, [number, number]> = { landscape: [2000, 1250], portrait: [1200, 1500], wide: [2000, 1250] };

export default function Projects() {
  const [open, setOpen] = useState<Project | null>(null);
  const p = site.projects;
  return (
    <section id="projetos" className={styles.section} aria-labelledby="projetos-title">
      <div className={`container ${styles.head}`}>
        <p className="eyebrow" data-reveal>
          <span>02</span> {p.eyebrow}
        </p>
        <RevealLines id="projetos-title" lines={p.title} className={`display ${styles.title}`} />
        <div className={styles.headNote} data-reveal>
          <Provisional>Projetos e imagens provisórios</Provisional>
        </div>
      </div>

      <ol className={`container ${styles.list}`}>
        {p.items.map((item, i) => {
          const [w, h] = dims[item.format];
          return (
            <li key={item.id} className={styles.item} data-format={item.format} data-index={i}>
              <button
                type="button"
                className={styles.card}
                onClick={() => setOpen(item)}
                data-cursor="Ver projeto"
                aria-haspopup="dialog"
                aria-label={`Abrir projeto ${item.name}`}
              >
                <span className={`mask-reveal ${styles.media}`} data-reveal>
                  <span className={styles.zoom}>
                    <Img
                      src={item.image}
                      alt=""
                      width={w}
                      height={h}
                      sizes={item.format === 'portrait' ? '(max-width: 900px) 90vw, 34vw' : '(max-width: 900px) 100vw, 70vw'}
                    />
                  </span>
                </span>
                <span className={styles.meta}>
                  <span className={styles.index}>{String(i + 1).padStart(2, '0')}</span>
                  <span className={styles.name}>{item.name}</span>
                  <span className={styles.facts}>
                    <span>{item.location}</span>
                    <span>{item.year}</span>
                    <span>{item.area}</span>
                    <span>{item.category}</span>
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <ProjectDialog project={open} onClose={() => setOpen(null)} />
    </section>
  );
}
