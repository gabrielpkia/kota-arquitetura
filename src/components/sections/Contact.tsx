'use client';
import { useState } from 'react';
import { site, whatsappLink } from '@/config/site';
import RevealLines from '@/components/motion/RevealLines';
import Img from '@/components/ui/Img';
import styles from './Contact.module.css';

type Status = 'idle' | 'sending' | 'sent' | 'error';

/**
 * Contato — CTA direto para o WhatsApp + formulário minimalista.
 * O formulário usa Netlify Forms (detectado no HTML estático: name="contato").
 */
export default function Contact() {
  const c = site.contactSection;
  const [status, setStatus] = useState<Status>('idle');

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!form.reportValidity()) return;
    setStatus('sending');
    try {
      const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>).toString();
      const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body });
      if (!res.ok) throw new Error(String(res.status));
      setStatus('sent');
      form.reset();
    } catch {
      setStatus('error');
    }
  };

  const sendWhatsApp = (e: React.MouseEvent<HTMLButtonElement>) => {
    const form = e.currentTarget.form!;
    const d = new FormData(form);
    const msg = [
      'Olá! Gostaria de conversar sobre um novo projeto.',
      d.get('nome') && `Nome: ${d.get('nome')}`,
      d.get('cidade') && `Cidade: ${d.get('cidade')}`,
      d.get('tipo') && `Tipo de projeto: ${d.get('tipo')}`,
      d.get('mensagem') && `Mensagem: ${d.get('mensagem')}`,
    ]
      .filter(Boolean)
      .join('\n');
    window.open(whatsappLink(msg), '_blank', 'noopener');
  };

  return (
    <section id="contato" className={styles.section} aria-labelledby="contato-title">
      <div className={styles.hero}>
        <div className={styles.bg} data-parallax="0.12">
          <Img src={c.image.src} alt={c.image.alt} width={2400} height={1350} sizes="100vw" />
        </div>
        <div className={styles.shade} aria-hidden="true" />
        <div className={`container ${styles.heroInner}`}>
          <p className={`eyebrow ${styles.eyebrow}`} data-reveal>
            <span>06</span> {c.eyebrow}
          </p>
          <RevealLines id="contato-title" lines={c.title} className={`display ${styles.title}`} />
          <a className={`${styles.cta} fade-up`} data-reveal href={whatsappLink()} target="_blank" rel="noopener noreferrer">
            <span className={styles.ctaLabel}>{c.cta}</span>
            <span className={styles.ctaArrow} aria-hidden="true">↗</span>
            <span className="sr-only"> pelo WhatsApp (abre em nova aba)</span>
          </a>
        </div>
      </div>

      <div className={`container ${styles.formGrid}`}>
        <div className={styles.aside}>
          <p className="hand">ou, se preferir,</p>
          <h3 className={styles.formTitle}>escreva para nós.</h3>
          <p className={styles.formText}>{c.text}</p>
          <dl className={styles.direct}>
            <div>
              <dt>E-mail</dt>
              <dd>
                <a className="u-link" href={`mailto:${site.contact.email}`}>
                  {site.contact.email}
                </a>
              </dd>
            </div>
            <div>
              <dt>WhatsApp</dt>
              <dd>
                <a className="u-link" href={whatsappLink()} target="_blank" rel="noopener noreferrer">
                  {site.contact.whatsappDisplay}
                </a>
              </dd>
            </div>
          </dl>
        </div>

        <form
          name="contato"
          method="POST"
          data-netlify="true"
          netlify-honeypot="empresa"
          className={styles.form}
          onSubmit={onSubmit}
          noValidate={false}
        >
          <input type="hidden" name="form-name" value="contato" />
          <p className={styles.honey} aria-hidden="true">
            <label>
              Não preencha: <input name="empresa" tabIndex={-1} autoComplete="off" />
            </label>
          </p>

          <div className={styles.field}>
            <input id="f-nome" name="nome" required autoComplete="name" placeholder=" " />
            <label htmlFor="f-nome">Nome</label>
          </div>
          <div className={styles.field}>
            <input id="f-tel" name="telefone" type="tel" required autoComplete="tel" inputMode="tel" placeholder=" " />
            <label htmlFor="f-tel">Telefone</label>
          </div>
          <div className={styles.field}>
            <input id="f-cidade" name="cidade" autoComplete="address-level2" placeholder=" " />
            <label htmlFor="f-cidade">Cidade</label>
          </div>
          <fieldset className={styles.types}>
            <legend>Tipo de projeto</legend>
            <div>
              {c.projectTypes.map((t, i) => (
                <label key={t} className={styles.chip}>
                  <input type="radio" name="tipo" value={t} defaultChecked={i === 0} />
                  <span>{t}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className={`${styles.field} ${styles.full}`}>
            <textarea id="f-msg" name="mensagem" rows={4} placeholder=" " />
            <label htmlFor="f-msg">Mensagem</label>
          </div>

          <div className={styles.actions}>
            <button type="submit" className={styles.submit} disabled={status === 'sending'}>
              {status === 'sending' ? 'Enviando…' : 'Enviar mensagem'} <span aria-hidden="true">→</span>
            </button>
            <button type="button" className={`${styles.alt} u-link`} onClick={sendWhatsApp}>
              Enviar pelo WhatsApp ↗
            </button>
          </div>
          <p className={styles.status} role="status" aria-live="polite">
            {status === 'sent' && 'Mensagem enviada. Obrigado — retornaremos em breve.'}
            {status === 'error' && 'Não foi possível enviar agora. Tente pelo WhatsApp ou e-mail.'}
          </p>
        </form>
      </div>
    </section>
  );
}
