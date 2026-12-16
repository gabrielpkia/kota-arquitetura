'use client';
import { useEffect, useRef, useState } from 'react';
import { site, whatsappLink } from '@/config/site';
import { ScrollTrigger, getLenis, scrollToTarget } from '@/lib/motion';
import Logo from '@/components/ui/Logo';
import styles from './Header.module.css';

/**
 * Header transparente sobre o hero (texto claro); ao sair do hero passa para
 * fundo marfim com texto grafite. Some discretamente ao rolar para baixo nas
 * seções de conteúdo e retorna ao rolar para cima.
 */
export default function Header() {
  const ref = useRef<HTMLElement>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [hidden, setHidden] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const st = ScrollTrigger.create({
      trigger: '#manifesto',
      start: 'top 72px',
      onToggle: (self) => setTheme(self.isActive || self.progress > 0 ? 'light' : 'dark'),
      endTrigger: 'html',
      end: 'bottom bottom',
    });
    const dir = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const inContent = st.progress > 0;
        setHidden(inContent && self.direction === 1 && self.scroll() > st.start + 400);
      },
    });
    return () => {
      st.kill();
      dir.kill();
    };
  }, []);

  useEffect(() => {
    const l = getLenis();
    document.documentElement.classList.toggle('menu-open', open);
    if (open) l?.stop();
    else l?.start();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const go = (e: React.MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith('#')) return;
    e.preventDefault();
    setOpen(false);
    const el = document.querySelector<HTMLElement>(href);
    if (el) {
      scrollToTarget(el, { offset: href === '#inicio' ? 0 : -1 });
      history.replaceState(null, '', href);
      el.setAttribute('tabindex', '-1');
      el.focus({ preventScroll: true });
    }
  };

  return (
    <header
      ref={ref}
      className={styles.header}
      data-theme={open ? 'dark' : theme}
      data-hidden={hidden && !open ? '' : undefined}
      data-open={open ? '' : undefined}
    >
      <a href="#conteudo" className="skip-link">
        Pular para o conteúdo
      </a>
      <div className={styles.bar}>
        <a href="#inicio" className={styles.logo} aria-label={`${site.brand.full} — início`} onClick={(e) => go(e, '#inicio')}>
          <Logo />
        </a>

        <nav className={styles.nav} aria-label="Principal">
          <ul>
            {site.nav.map((n) => (
              <li key={n.href}>
                <a href={n.href} className="u-link" onClick={(e) => go(e, n.href)}>
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
          <a className={`${styles.cta} u-link`} href={whatsappLink()} target="_blank" rel="noopener noreferrer">
            Iniciar um projeto <span aria-hidden="true">↗</span>
            <span className="sr-only"> (abre o WhatsApp em nova aba)</span>
          </a>
        </nav>

        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls="menu-mobile"
          onClick={() => setOpen((o) => !o)}
        >
          <span className={styles.toggleLabel}>{open ? 'Fechar' : 'Menu'}</span>
          <span className={styles.toggleIcon} aria-hidden="true">
            <span />
            <span />
          </span>
        </button>
      </div>

      <div id="menu-mobile" className={styles.panel} hidden={!open}>
        <ul>
          {site.nav.map((n, i) => (
            <li key={n.href} style={{ '--i': i } as React.CSSProperties}>
              <span className={styles.panelNum}>{String(i + 1).padStart(2, '0')}</span>
              <a href={n.href} onClick={(e) => go(e, n.href)}>
                {n.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={styles.panelFoot}>
          <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="u-link">
            Iniciar um projeto ↗
          </a>
          <a href={`mailto:${site.contact.email}`} className="u-link">
            {site.contact.email}
          </a>
        </div>
      </div>
    </header>
  );
}
