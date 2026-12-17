import scenesJson from './hero-scenes.json';
import { asset } from '@/lib/asset';

/**
 * Configuração técnica do CinematicHero.
 * Os textos e as porcentagens de cada cena ficam em ./hero-scenes.json.
 */

export type HeroScene = {
  id: string;
  name: string;
  start: number;
  end: number;
  title: string[];
  subtitle?: string;
  script: string | null;
  body: string | null;
  note: string | null;
  emphasis?: boolean;
};

export const heroScenes = scenesJson.scenes as HeroScene[];
export const heroScrollLength = scenesJson.scrollLengthVh;

export type HeroVariantName = 'desktop' | 'tablet' | 'mobile';

export const heroConfig = {
  /** Pasta pública com uma subpasta por proporção, cada uma com manifest.json */
  basePath: asset('/media/hero'),
  /**
   * Escolha da variante pela proporção da viewport (largura / altura).
   * ≥ 1.45 → desktop (16:9) · ≥ 0.85 → tablet (4:3) · abaixo → mobile (9:16)
   */
  variantBreakpoints: { desktop: 1.45, tablet: 0.85 },
  /** Requisições simultâneas de frames */
  concurrency: 6,
  /** Máximo de frames decodificados em memória (ajustado por deviceMemory) */
  cache: { high: 480, medium: 200, low: 90 },
  /** Suavização do progresso (0 = sem suavização; 1 = travado). Frame-rate independente. */
  smoothing: 0.14,
  /** Limite de densidade de pixels do canvas (telas de toque: 1.5 — imperceptível em movimento, metade da memória) */
  maxDpr: 2,
  maxDprTouch: 1.5,
  /** Teto de memória dos quadros decodificados (MB). iPhone: o Safari encerra a aba se passar do limite. */
  memoryBudgetMB: { ios: 140, touch: 200, low: 120, default: 450 },
  /** Em conexões lentas / economia de dados, carrega 1 a cada N frames */
  slowConnectionStride: 3,
  /** Mostrar o indicador de carregamento somente após este atraso (ms) */
  loaderDelay: 450,
  /**
   * Reprodução por capítulos (Step-Based Scroll Animation).
   * Cada gesto de rolagem toca o capítulo seguinte (ou o anterior, em sentido inverso)
   * em velocidade constante: duração = extensão do capítulo × filmSeconds.
   */
  chapters: {
    /** Duração do filme inteiro, em segundos — define a velocidade constante */
    filmSeconds: 13,
    /** Limites de duração de um capítulo (s) */
    minSeconds: 0.9,
    maxSeconds: 2.8,
    /** Curva de cada capítulo: arranque e pouso suaves, sem "quique" */
    ease: 'sine.inOut',
    /** Intervalo sem eventos de roda que separa dois gestos (ms) — absorve a inércia do trackpad */
    gestureGapMs: 220,
    /** Deslocamento mínimo do dedo para valer como gesto (px) */
    touchThreshold: 36,
    /** Espera máxima pelos frames do capítulo antes de tocá-lo (ms) */
    maxWaitMs: 700,
  },
  /** Vídeo alternativo (opcional): usado se não houver sequência de frames */
  video: { webm: asset('/media/hero/{variant}/hero.webm'), mp4: asset('/media/hero/{variant}/hero.mp4') },
} as const;
