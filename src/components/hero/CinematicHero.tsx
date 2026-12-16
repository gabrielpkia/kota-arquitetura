'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { heroConfig, heroScenes, heroScrollLength, type HeroScene, type HeroVariantName } from '@/config/hero';
import { FrameSequence, deviceTier, isSlowConnection, pickFormat, type FrameManifest } from '@/lib/hero/FrameSequence';
import { gsap, ScrollTrigger, prefersReducedMotion, scrollToTarget } from '@/lib/motion';
import styles from './CinematicHero.module.css';

type Mode = 'boot' | 'frames' | 'video' | 'static';

type Props = {
  scenes?: HeroScene[];
  basePath?: string;
  /** seletor da seção seguinte (destino de "Pular apresentação") */
  nextSelector?: string;
};

const pad = (n: number) => String(n).padStart(2, '0');

function pickVariant(): HeroVariantName {
  const r = window.innerWidth / window.innerHeight;
  if (r >= heroConfig.variantBreakpoints.desktop) return 'desktop';
  if (r >= heroConfig.variantBreakpoints.tablet) return 'tablet';
  return 'mobile';
}

const sceneIndexAt = (scenes: HeroScene[], p: number) => {
  for (let i = scenes.length - 1; i >= 0; i--) if (p >= scenes[i].start) return i;
  return 0;
};

/**
 * CinematicHero — hero cinematográfico controlado pela rolagem.
 *
 * Fonte de mídia (em ordem):
 *   1. Sequência de frames: {basePath}/{variante}/manifest.json  → <canvas>
 *   2. Vídeo alternativo:   {basePath}/{variante}/hero.(webm|mp4) → <video> com currentTime
 *   3. Imagem estática:     {basePath}/{variante}/poster.webp
 */
export default function CinematicHero({ scenes = heroScenes, basePath = heroConfig.basePath, nextSelector = '#manifesto' }: Props) {
  const rootRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const engineRef = useRef<FrameSequence | null>(null);
  const activeRef = useRef(0);

  const [variant, setVariant] = useState<HeroVariantName | null>(null);
  const [mode, setMode] = useState<Mode>('boot');
  const [active, setActive] = useState(0);
  const [firstFrame, setFirstFrame] = useState(false);
  const [loader, setLoader] = useState<{ visible: boolean; ratio: number }>({ visible: false, ratio: 0 });
  const [reduced, setReduced] = useState(false);

  const total = scenes.length;

  /* Variante por proporção — reavaliada em resize/rotação */
  useEffect(() => {
    setReduced(prefersReducedMotion());
    setVariant(pickVariant());
    let t = 0;
    const onResize = () => {
      clearTimeout(t);
      t = window.setTimeout(() => {
        setVariant((v) => (pickVariant() !== v ? pickVariant() : v));
        engineRef.current?.resize();
      }, 160);
    };
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      clearTimeout(t);
    };
  }, []);

  /* Mapeia progresso de rolagem → progresso do filme (movimento reduzido: quadros-chave por cena) */
  const mapProgress = useCallback(
    (p: number) => {
      if (!reduced) return p;
      const s = scenes[sceneIndexAt(scenes, p)];
      return s.id === scenes[scenes.length - 1].id ? s.start : (s.start + s.end) / 2;
    },
    [reduced, scenes],
  );

  /* Mídia */
  useEffect(() => {
    if (!variant) return;
    let cancelled = false;
    const base = `${basePath}/${variant}`;
    setFirstFrame(false);
    const loaderTimer = window.setTimeout(() => !cancelled && setLoader((l) => ({ ...l, visible: true })), heroConfig.loaderDelay);

    const tryVideo = () => {
      const v = videoRef.current;
      if (!v) return setMode('static');
      setMode('video');
      const onMeta = () => !cancelled && (setFirstFrame(true), setLoader({ visible: false, ratio: 1 }));
      const onErr = () => !cancelled && setMode('static');
      v.addEventListener('loadeddata', onMeta, { once: true });
      v.addEventListener('error', onErr, { once: true });
      v.querySelectorAll('source').forEach((s) => s.addEventListener('error', () => v.networkState === 3 && onErr()));
      v.load();
    };

    (async () => {
      try {
        if (!canvasRef.current || typeof HTMLCanvasElement === 'undefined') throw new Error('sem canvas');
        const res = await fetch(`${base}/manifest.json`, { cache: 'no-cache' });
        if (!res.ok) throw new Error('sem manifesto');
        const manifest = (await res.json()) as FrameManifest;
        if (cancelled) return;
        const format = await pickFormat(manifest.formats);
        const tier = deviceTier();
        const slow = isSlowConnection();
        engineRef.current?.destroy();
        const engine = new FrameSequence({
          canvas: canvasRef.current,
          baseUrl: base,
          manifest,
          format,
          concurrency: slow ? 3 : heroConfig.concurrency,
          cacheLimit: heroConfig.cache[tier],
          stride: slow ? heroConfig.slowConnectionStride : tier === 'low' ? 2 : 1,
          smoothing: reduced ? 1 : heroConfig.smoothing,
          maxDpr: tier === 'low' ? 1 : heroConfig.maxDpr,
          onFirstFrame: () => {
            if (cancelled) return;
            setFirstFrame(true);
          },
          onCoverage: (ratio) => {
            if (cancelled) return;
            setLoader((l) => ({ visible: l.visible && ratio < 1, ratio }));
          },
          onError: () => !cancelled && setMode('static'),
        });
        engineRef.current = engine;
        const st = ScrollTrigger.getById('cinematic-hero');
        engine.setProgress(mapProgress(st?.progress ?? 0), true);
        engine.start();
        setMode('frames');
      } catch {
        if (!cancelled) tryVideo();
      }
    })();

    return () => {
      cancelled = true;
      clearTimeout(loaderTimer);
      engineRef.current?.destroy();
      engineRef.current = null;
    };
  }, [variant, basePath, reduced, mapProgress]);

  /* Rolagem → progresso, cena ativa, indicadores */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    let vidRaf = 0;
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        id: 'cinematic-hero',
        trigger: root,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const p = self.progress;
          const mp = mapProgress(p);
          engineRef.current?.setProgress(mp);
          root.style.setProperty('--hero-p', p.toFixed(4));
          const v = videoRef.current;
          if (v && v.duration && !vidRaf) {
            vidRaf = requestAnimationFrame(() => {
              vidRaf = 0;
              v.currentTime = Math.min(v.duration - 0.05, mp * v.duration);
            });
          }
          const i = sceneIndexAt(scenes, p);
          if (i !== activeRef.current) {
            activeRef.current = i;
            setActive(i);
          }
        },
      });

      // Saída: a cena sobe mais devagar que a página e escurece — a seção seguinte "entra" pela fachada
      if (!prefersReducedMotion()) {
        gsap.fromTo(
          stageRef.current,
          { yPercent: 0, '--exit': 0 },
          {
            yPercent: 32,
            '--exit': 1,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'bottom bottom', end: 'bottom top', scrub: true },
          },
        );
      }
    }, root);

    // Pausa o desenho quando o hero não está visível
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) engineRef.current?.start();
      else engineRef.current?.pause();
    });
    io.observe(root);

    return () => {
      ctx.revert();
      io.disconnect();
      cancelAnimationFrame(vidRaf);
    };
  }, [scenes, mapProgress, mode]);

  /* A altura do hero depende da variante: recalcula todos os gatilhos da página */
  useEffect(() => {
    if (!variant) return;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [variant, reduced]);

  const skip = () => {
    const next = document.querySelector<HTMLElement>(nextSelector);
    if (next) scrollToTarget(next);
  };

  const len = variant ? (reduced ? heroScrollLength.reducedMotion : heroScrollLength[variant]) : heroScrollLength.desktop;
  const current = scenes[active];
  const ended = current.id === scenes[scenes.length - 1].id;

  return (
    <section
      ref={rootRef}
      id="inicio"
      className={styles.hero}
      style={{ '--hero-len': `${len}` } as React.CSSProperties}
      data-mode={mode}
      data-ready={firstFrame ? '' : undefined}
      data-ended={ended ? '' : undefined}
      aria-labelledby="hero-title"
      aria-describedby="hero-desc"
    >
      <div ref={stickyRef} className={styles.sticky}>
        <div ref={stageRef} className={styles.stage}>
          {/* Primeiro quadro em HTML (LCP imediato, antes do JS) — direção de arte por proporção */}
          <picture className={styles.poster}>
            <source media="(max-aspect-ratio: 17/20)" srcSet={`${basePath}/mobile/${mode === 'static' ? 'poster' : 'frame_0001'}.webp`} />
            <source media="(max-aspect-ratio: 29/20)" srcSet={`${basePath}/tablet/${mode === 'static' ? 'poster' : 'frame_0001'}.webp`} />
            <img src={`${basePath}/desktop/${mode === 'static' ? 'poster' : 'frame_0001'}.webp`} alt="" fetchPriority="high" decoding="async" />
          </picture>
          <canvas ref={canvasRef} className={styles.canvas} aria-hidden="true" />
          {mode === 'video' || mode === 'boot' ? (
            <video ref={videoRef} className={styles.video} muted playsInline preload="none" aria-hidden="true" tabIndex={-1}>
              {variant && <source src={heroConfig.video.webm.replace('{variant}', variant)} type="video/webm" />}
              {variant && <source src={heroConfig.video.mp4.replace('{variant}', variant)} type="video/mp4" />}
            </video>
          ) : null}
          <div className={styles.scrim} aria-hidden="true" />
          <div className={styles.exitShade} aria-hidden="true" />
        </div>

        <p id="hero-desc" className="sr-only">
          Sequência cinematográfica controlada pela rolagem: a residência surge como projeto, passa pelo terreno, pela fundação, pela estrutura e
          pelos acabamentos até ser revelada pronta ao entardecer, terminando na sala de estar.
        </p>

        {/* Títulos por cena */}
        <div className={styles.copy}>
          {scenes.map((s, i) => {
            const Tag = i === 0 ? 'h1' : 'h2';
            const on = i === active;
            return (
              <div key={s.id} className={styles.scene} data-on={on ? '' : undefined} data-emphasis={s.emphasis ? '' : undefined} aria-hidden={!on}>
                {s.script && (
                  <p className={styles.script} aria-hidden="true">
                    {s.script}
                  </p>
                )}
                {s.title.length > 0 && (
                  <Tag className={styles.title} id={i === 0 ? 'hero-title' : undefined}>
                    {s.title.map((l, j) => (
                      <span className={styles.line} key={j}>
                        <span style={{ '--i': j } as React.CSSProperties}>{l}</span>{' '}
                      </span>
                    ))}
                  </Tag>
                )}
                {s.subtitle && <p className={styles.subtitle}>{s.subtitle}</p>}
                {s.body && <p className={styles.body}>{s.body}</p>}
              </div>
            );
          })}
        </div>

        {/* Anotação manuscrita do arquiteto (pontual) */}
        {scenes.map((s, i) =>
          s.note ? (
            <p key={s.id} className={styles.note} data-on={i === active ? '' : undefined} aria-hidden="true">
              <span className={styles.noteRule} />
              {s.note}
            </p>
          ) : null,
        )}

        {/* Rodapé do hero */}
        <div className={styles.footer}>
          <div className={styles.hint}>
            <span className={styles.hintText}>
              Role para explorar <span className={styles.arrow} aria-hidden="true">↓</span>
            </span>
            <button type="button" className={styles.skip} onClick={skip}>
              Pular apresentação
            </button>
          </div>

          <div className={styles.progress} aria-hidden="true">
            <span className={styles.sceneName}>{current.name}</span>
            <span className={styles.counter}>
              <span className={styles.counterNow}>
                {scenes.map((s, i) => (
                  <span key={s.id} data-on={i === active ? '' : undefined}>
                    {pad(i + 1)}
                  </span>
                ))}
              </span>
              <span className={styles.counterSep}>/</span>
              <span>{pad(total)}</span>
            </span>
            <span className={styles.track}>
              <span className={styles.fill} />
              {scenes.slice(1).map((s) => (
                <span key={s.id} className={styles.tick} style={{ left: `${s.start * 100}%` }} />
              ))}
            </span>
          </div>
        </div>

        {/* Carregamento real — só aparece se o primeiro quadro demorar */}
        <div className={styles.loader} data-visible={loader.visible && !firstFrame ? '' : undefined} role="status" aria-live="polite">
          <span className={styles.loaderText}>{loader.visible && !firstFrame ? 'Carregando a apresentação' : ''}</span>
          <span className={styles.loaderTrack}>
            <span style={{ transform: `scaleX(${Math.max(0.04, loader.ratio)})` }} />
          </span>
        </div>
      </div>
    </section>
  );
}
