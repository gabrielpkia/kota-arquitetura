'use client';
import { site, whatsappLink } from '@/config/site';
import { scrollToTarget } from '@/lib/motion';
import Logo from '@/components/ui/Logo';
import styles from './Footer.module.css';

export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer className={styles.footer}>
      {/* Linhas diagonais da papelaria Kota (timbrado / cartão) */}
      <svg className={styles.lines} viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <path d="M-40 300 H520 L1120 900 M980 -20 L1300 300 V960 M520 300 L1110 -290 M1300 300 L1520 80" />
      </svg>
      <div className={`container ${styles.grid}`}>
        <div className={styles.brand}>
          <Logo variant="stacked" className={styles.logo} />
          <p className={styles.claim}>{site.brand.tagline}</p>
          <p className={styles.sub}>{site.brand.taglineVision}</p>
        </div>

        <dl className={styles.cols}>
          <div>
            <dt>Contato</dt>
            <dd>
              <a className="u-link" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
                WhatsApp — {site.contact.whatsappDisplay}
              </a>
            </dd>
            <dd>
              <a className="u-link" href={`mailto:${site.contact.email}`}>
                {site.contact.email}
              </a>
            </dd>
          </div>
          <div>
            <dt>Redes</dt>
            <dd>
              <a className="u-link" href={site.contact.instagram} target="_blank" rel="noopener noreferrer">
                Instagram — {site.contact.instagramHandle}
              </a>
            </dd>
          </div>
          {site.contact.address || site.contact.city || site.contact.cau ? (
            <div>
              <dt>Escritório</dt>
              {site.contact.address ? <dd>{site.contact.address}</dd> : null}
              {site.contact.city ? <dd>{site.contact.city}</dd> : null}
              {site.contact.cau ? <dd>CAU {site.contact.cau}</dd> : null}
            </div>
          ) : null}
        </dl>
      </div>

      <div className={`container ${styles.base}`}>
        <p>
          © {year} {site.brand.full}. Todos os direitos reservados.
        </p>
        <button type="button" className="u-link" onClick={() => scrollToTarget(0)}>
          Voltar ao início <span aria-hidden="true">↑</span>
        </button>
      </div>
    </footer>
  );
}
