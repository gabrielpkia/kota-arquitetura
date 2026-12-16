import { site } from '@/config/site';
import RevealLines from '@/components/motion/RevealLines';
import Img from '@/components/ui/Img';
import KotaLogo from '@/components/ui/KotaLogo';
import styles from './Studio.module.css';

export default function Studio() {
  const s = site.studio;
  return (
    <section id="escritorio" className={styles.section} aria-labelledby="escritorio-title">
      <div className={`container ${styles.grid}`}>
        <figure className={styles.portrait}>
          <div className="mask-reveal" data-reveal>
            {s.architect.portrait ? (
              <div className={styles.portraitImg} data-parallax="0.08">
                <Img src={s.architect.portrait.src} alt={s.architect.portrait.alt} width={1100} height={1400} sizes="(max-width: 900px) 90vw, 36vw" />
              </div>
            ) : (
              <div className={styles.brandPanel} aria-hidden="true">
                <svg className={styles.brandLines} viewBox="0 0 550 700" preserveAspectRatio="xMidYMid slice">
                  <path d="M-20 210 H250 L540 500 M470 -20 L620 130 V720 M250 210 L520 -60" />
                </svg>
                <KotaLogo variant="symbol" className={styles.brandK} />
              </div>
            )}
          </div>
          <figcaption className={styles.caption}>
            <span className={styles.name}>{s.architect.name}</span>
            <span className="caption">{s.architect.role}</span>
            {site.contact.cau ? <span className="caption">CAU {site.contact.cau}</span> : null}
            {site.contact.city ? <span className="caption">{site.contact.city}</span> : null}
          </figcaption>
        </figure>

        <div className={styles.content}>
          <p className="eyebrow" data-reveal>
            <span>03</span> {s.eyebrow}
          </p>
          <RevealLines id="escritorio-title" lines={s.title} className={`display display--m ${styles.title}`} />
          <p className={`lead fade-up ${styles.intro}`} data-reveal>
            {s.intro}
          </p>

          <ul className={styles.philosophy}>
            {s.philosophy.map((p, i) => (
              <li key={p.title} className="fade-up" data-reveal style={{ '--d': `${i * 110}ms` } as React.CSSProperties}>
                <span className={styles.pNum}>{String(i + 1).padStart(2, '0')}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>

          {s.timeline.length > 0 && (
          <div className={styles.timeline}>
              <h3 className="eyebrow">Formação e trajetória</h3>
              <ol>
                {s.timeline.map((t, i) => (
                  <li key={i} className="fade-up" data-reveal style={{ '--d': `${i * 90}ms` } as React.CSSProperties}>
                    <span>{t.year}</span>
                    <span>{t.text}</span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
