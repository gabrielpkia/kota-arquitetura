'use client';
import { useEffect, useRef, useState } from 'react';
import { heroConfig, heroScenes, type HeroScene, type HeroVariantName } from '@/config/hero';
import { FrameSequence, deviceTier, isIOS, isSlowConnection, pickFormat, type FrameManifest } from '@/lib/hero/FrameSequence';
import { gsap, ScrollTrigger, getLenis, prefersReducedMotion, scrollToTarget, setHeroRelease } from '@/lib/motion';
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

/**
 * CinematicHero — filme de arquitetura em oito capítulos.
 *
 * Reprodução por etapas (Step-Based Scroll Animation): enquanto o hero ocupa a tela,
 * a página fica parada e cada gesto intencional (roda, trackpad, toque ou teclado)
 * toca o capítulo seguinte inteiro, em velocidade constante — ou o anterior, em sentido
 * inverso. Ao fim do oitavo capítulo a rolagem da página é liberada naturalmente.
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
  /** progresso atual do filme (0–1) */
  const progressRef = useRef(0);
  /** a apresentação é exibida automaticamente (capítulo 1) uma única vez */
  const introRef = useRef<'pending' | 'playing' | 'done'>('pending');
  const playRef = useRef<((i: number) => void) | null>(null);
  const initRef = useRef(false);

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
        const ios = isIOS();
        const touch = window.matchMedia('(pointer: coarse)').matches;
        engineRef.current?.destroy();
        const engine = new FrameSequence({
          canvas: canvasRef.current,
          baseUrl: base,
          manifest,
          format,
          concurrency: slow ? 3 : heroConfig.concurrency,
          cacheLimit: heroConfig.cache[tier],
          stride: slow ? heroConfig.slowConnectionStride : tier === 'low' || ios ? 2 : 1,
          smoothing: reduced ? 1 : heroConfig.smoothing,
          maxDpr: tier === 'low' ? 1 : touch ? heroConfig.maxDprTouch : heroConfig.maxDpr,
          memoryBudgetMB: ios
            ? heroConfig.memoryBudgetMB.ios
            : tier === 'low'
              ? heroConfig.memoryBudgetMB.low
              : touch
                ? heroConfig.memoryBudgetMB.touch
                : heroConfig.memoryBudgetMB.default,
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
        engine.setProgress(progressRef.current, true);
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
  }, [variant, basePath, reduced]);

  /* Capítulos: gestos → reprodução automática e completa do capítulo seguinte/anterior */
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const cfg = heroConfig.chapters;
    const last = scenes.length - 1;
    const rest = (i: number) => scenes[i].end;
    const isReduced = prefersReducedMotion();

    /** locked: a página não rola, gestos trocam de capítulo
     *  guard: o filme terminou; absorve a inércia do último gesto antes de liberar
     *  free: rolagem normal da página (no topo, um gesto pode reabrir o filme) */
    let lock: 'locked' | 'guard' | 'free' = 'locked';
    let playing = false;
    let tween: gsap.core.Tween | null = null;
    let watchdog = 0;
    let waitTimer = 0;
    let guardTimer = 0;
    let vidRaf = 0;
    const proxy = { p: 0 };

    const atTop = () => window.scrollY <= 2 && (getLenis()?.scroll ?? 0) <= 2;

    const apply = (p: number) => {
      progressRef.current = p;
      engineRef.current?.setProgress(p, true);
      root.style.setProperty('--hero-p', p.toFixed(4));
      const v = videoRef.current;
      if (v && v.duration && !vidRaf) {
        vidRaf = requestAnimationFrame(() => {
          vidRaf = 0;
          v.currentTime = Math.min(v.duration - 0.05, progressRef.current * v.duration);
        });
      }
    };

    const setChapter = (i: number) => {
      if (i === activeRef.current) return;
      activeRef.current = i;
      setActive(i);
    };

    const setLock = (m: typeof lock) => {
      lock = m;
      root.dataset.chapters = m;
      if (m === 'free') getLenis()?.start();
      else getLenis()?.stop();
    };

    /** Frames do capítulo atual e dos vizinhos chegam antes de serem pedidos */
    const prefetchAround = (i: number) => {
      const r: [number, number][] = [];
      if (i < last) r.push([rest(i), rest(i + 1)]);
      if (i > 0) r.push([rest(i), rest(i - 1)]);
      if (i < last - 1) r.push([rest(i + 1), rest(i + 2)]);
      engineRef.current?.prefetch(r);
    };

    const finish = (i: number, forward: boolean) => {
      playing = false;
      clearTimeout(watchdog);
      tween = null;
      prefetchAround(i);
      if (i === last && forward) {
        // Fim do filme: deixa a inércia do gesto morrer e então devolve a rolagem
        setLock('guard');
        clearTimeout(guardTimer);
        guardTimer = window.setTimeout(() => lock === 'guard' && setLock('free'), cfg.gestureGapMs + 180);
      }
    };

    const play = (i: number) => {
      if (i < 0 || i > last) return;
      const from = progressRef.current;
      const to = rest(i);
      const forward = to >= from;
      setChapter(i);
      if (lock !== 'locked') setLock('locked');
      tween?.kill();
      clearTimeout(watchdog);
      clearTimeout(waitTimer);
      if (isReduced || reduced || Math.abs(to - from) < 1e-4) {
        apply(to);
        finish(i, forward);
        return;
      }
      playing = true;
      const engine = engineRef.current;
      engine?.prefetch([[from, to]]);
      const dur = Math.min(cfg.maxSeconds, Math.max(cfg.minSeconds, Math.abs(to - from) * cfg.filmSeconds));
      const start = () => {
        proxy.p = from;
        tween = gsap.to(proxy, {
          p: to,
          duration: dur,
          ease: cfg.ease,
          overwrite: true,
          onUpdate: () => apply(proxy.p),
          onComplete: () => finish(i, forward),
        });
        // nunca prende o visitante: se o tween não terminar, conclui à força
        watchdog = window.setTimeout(() => {
          tween?.kill();
          apply(to);
          finish(i, forward);
        }, dur * 1000 + 1500);
      };
      // Espera curta pelos frames do trecho (pré-carregamento); depois toca de qualquer forma
      const t0 = performance.now();
      const waitReady = () => {
        const ok = !engine || engineRef.current !== engine || engine.readiness(from, to) >= 0.6;
        if (ok || performance.now() - t0 > cfg.maxWaitMs) start();
        else waitTimer = window.setTimeout(waitReady, 60);
      };
      waitReady();
    };
    playRef.current = (i: number) => play(i);

    const step = (dir: 1 | -1) => {
      if (playing) return;
      const next = activeRef.current + dir;
      if (next < 0) return;
      if (next > last) return setLock('free');
      play(next);
    };

    /* Estado inicial: no topo, o filme começa no capítulo 1; abaixo dele, já terminou.
       (Se o efeito for reexecutado, o capítulo em curso é preservado.) */
    if (!initRef.current) {
      initRef.current = true;
      if (atTop()) {
        apply(0);
      } else {
        apply(1);
        activeRef.current = last;
        setActive(last);
        introRef.current = 'done';
      }
    } else {
      apply(progressRef.current);
    }
    setLock(atTop() && !(activeRef.current === last && progressRef.current >= 1) ? 'locked' : 'free');
    prefetchAround(activeRef.current);

    /* ── Roda / trackpad ── */
    let lastWheelT = 0;
    let lastAbs = 0;
    let lastAcceptT = 0;
    const isFresh = (abs: number, now: number, gap: number) =>
      gap > cfg.gestureGapMs || (abs > 24 && abs > lastAbs * 1.8 && now - lastAcceptT > 450);

    const ignoreTarget = (t: EventTarget | null) =>
      t instanceof Element && !!t.closest('dialog, [data-hero-ignore]');

    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || ignoreTarget(e.target)) return;
      const now = performance.now();
      const gap = now - lastWheelT;
      lastWheelT = now;
      const d = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
      const abs = Math.abs(d);
      const fresh = abs >= 4 && isFresh(abs, now, gap);
      lastAbs = abs;
      const dir: 1 | -1 = d > 0 ? 1 : -1;

      if (lock === 'free') {
        if (!fresh || !atTop()) return;
        const target = activeRef.current + dir;
        if (target < 0 || target > last) return; // rolagem normal
        e.preventDefault();
        lastAcceptT = now;
        play(target);
        return;
      }

      e.preventDefault();
      if (lock === 'guard') {
        clearTimeout(guardTimer);
        if (fresh) {
          lastAcceptT = now;
          if (dir < 0) return play(last - 1);
          setLock('free'); // gesto novo para baixo: devolve a página
          return;
        }
        guardTimer = window.setTimeout(() => lock === 'guard' && setLock('free'), cfg.gestureGapMs + 180);
        return;
      }

      if (playing || !fresh) return;
      lastAcceptT = now;
      step(dir);
    };

    /* ── Toque ── */
    let startY = 0;
    let fired = false;
    let tracking = false;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1 || ignoreTarget(e.target)) {
        tracking = false;
        return;
      }
      tracking = true;
      fired = false;
      startY = e.touches[0].clientY;
      if (lock === 'guard') setLock('free'); // no toque não há inércia a absorver
    };
    const onTouchMove = (e: TouchEvent) => {
      if (!tracking) return;
      const dy = startY - e.touches[0].clientY; // > 0: avançar (dedo sobe)
      if (lock === 'free') {
        if (!atTop()) return;
        const dir: 1 | -1 = dy > 0 ? 1 : -1;
        const target = activeRef.current + dir;
        if (target < 0 || target > last) return;
        if (e.cancelable) e.preventDefault();
        if (!fired && Math.abs(dy) > cfg.touchThreshold) {
          fired = true;
          play(target);
        }
        return;
      }
      if (e.cancelable) e.preventDefault();
      if (fired || playing || Math.abs(dy) < cfg.touchThreshold) return;
      fired = true;
      step(dy > 0 ? 1 : -1);
    };

    /* ── Teclado ── */
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || ignoreTarget(el))) return;
      const down = e.key === 'ArrowDown' || e.key === 'PageDown' || (e.key === ' ' && !e.shiftKey);
      const up = e.key === 'ArrowUp' || e.key === 'PageUp' || (e.key === ' ' && e.shiftKey);
      if (!down && !up) return;
      if (e.key === ' ' && el && /^(BUTTON|A)$/.test(el.tagName)) return;
      const dir: 1 | -1 = down ? 1 : -1;
      if (lock === 'free') {
        const target = activeRef.current + dir;
        if (!atTop() || target < 0 || target > last) return;
        e.preventDefault();
        play(target);
        return;
      }
      if (lock === 'guard') {
        if (down) return setLock('free');
        e.preventDefault();
        return play(last - 1);
      }
      e.preventDefault();
      step(dir);
    };

    /* Qualquer rolagem externa (barra de rolagem, âncora, busca) libera a página */
    const onScroll = () => {
      if (lock !== 'free' && window.scrollY > 2) {
        tween?.kill();
        playing = false;
        clearTimeout(watchdog);
        setLock('free');
      }
    };

    /* Navegação programática (menu, "Pular apresentação") */
    setHeroRelease(() => {
      if (lock === 'free') return;
      tween?.kill();
      playing = false;
      clearTimeout(watchdog);
      clearTimeout(waitTimer);
      setLock('free');
    });

    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    window.addEventListener('touchmove', onTouchMove, { passive: false, capture: true });
    window.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, { passive: true });

    /* Saída: a cena sobe mais devagar que a página e escurece — a seção seguinte "entra" pela fachada */
    const ctx = gsap.context(() => {
      if (!isReduced) {
        gsap.fromTo(
          stageRef.current,
          { yPercent: 0, '--exit': 0 },
          {
            yPercent: 32,
            '--exit': 1,
            ease: 'none',
            scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
          },
        );
      }
    }, root);

    /* Pausa o desenho quando o hero não está visível */
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) engineRef.current?.start();
      else engineRef.current?.pause();
    });
    io.observe(root);

    return () => {
      window.removeEventListener('wheel', onWheel, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll);
      setHeroRelease(null);
      tween?.kill();
      clearTimeout(watchdog);
      clearTimeout(waitTimer);
      clearTimeout(guardTimer);
      cancelAnimationFrame(vidRaf);
      playRef.current = null;
      ctx.revert();
      io.disconnect();
      getLenis()?.start();
      delete root.dataset.chapters;
    };
  }, [scenes, reduced]);

  /* Abertura: o capítulo 1 toca sozinho assim que o primeiro quadro está na tela */
  useEffect(() => {
    if (introRef.current !== 'pending') return;
    if (!(firstFrame || mode === 'static')) return;
    introRef.current = 'done';
    if (activeRef.current === 0 && progressRef.current === 0) playRef.current?.(0);
  }, [firstFrame, mode]);

  /* A altura do hero depende da variante: recalcula todos os gatilhos da página */
  useEffect(() => {
    if (!variant) return;
    const id = requestAnimationFrame(() => ScrollTrigger.refresh());
    return () => cancelAnimationFrame(id);
  }, [variant, reduced]);

  const skip = () => {
    tweenSkip();
    const next = document.querySelector<HTMLElement>(nextSelector);
    if (next) scrollToTarget(next);
  };

  /** "Pular apresentação": leva o filme ao último quadro e libera a página */
  const tweenSkip = () => {
    introRef.current = 'done';
    progressRef.current = 1;
    engineRef.current?.setProgress(1, true);
    rootRef.current?.style.setProperty('--hero-p', '1');
    activeRef.current = total - 1;
    setActive(total - 1);
  };

  const current = scenes[active];
  const ended = current.id === scenes[scenes.length - 1].id;

  return (
    <section
      ref={rootRef}
      id="inicio"
      className={styles.hero}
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
          Filme em oito capítulos: cada gesto de rolagem toca o capítulo seguinte. A residência surge como projeto, passa pelo terreno, pela fundação, pela estrutura e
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
