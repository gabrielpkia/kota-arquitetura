import { site } from '@/config/site';
import RevealLines from '@/components/motion/RevealLines';
import Img from '@/components/ui/Img';
import Provisional from '@/components/ui/Provisional';
import styles from './Manifesto.module.css';

export default function Manifesto() {
  const m = site.manifesto;
  return (
    <section id="manifesto" className={styles.section} aria-labelledby="manifesto-title">
      <div className={`container ${styles.grid}`}>
        <p className={`eyebrow ${styles.eyebrow}`} data-reveal>
          <span>01</span> {m.eyebrow}
        </p>
        <RevealLines id="manifesto-title" lines={m.title} className={`display ${styles.title}`} />

        <div className={styles.text}>
          {m.body.map((p, i) => (
            <p key={i} className="fade-up" data-reveal style={{ '--d': `${150 + i * 120}ms` } as React.CSSProperties}>
              {p}
            </p>
          ))}
          <p className={`${styles.signature} hand`} data-reveal>
            — {m.signature}
          </p>
        </div>

        <figure className={styles.figure}>
          <div className="mask-reveal" data-reveal>
            <div className={styles.imgWrap} data-parallax="0.1">
              <Img src={m.image.src} alt={m.image.alt} width={1200} height={1600} sizes="(max-width: 900px) 80vw, 30vw" />
            </div>
          </div>
          <figcaption className="caption">
            Estar — pé-direito duplo, luz da manhã <Provisional>Imagem provisória</Provisional>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
