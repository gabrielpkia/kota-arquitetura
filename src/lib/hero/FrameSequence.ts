/**
 * FrameSequence — motor de reprodução de sequência de imagens em <canvas>
 * controlado pelo progresso da rolagem.
 *
 * Estratégia de carregamento
 *  1. Frame inicial com prioridade máxima (é também o LCP do hero).
 *  2. Passada "grossa → fina": 0, último, múltiplos de 32, 16, 8, 4, 2, 1.
 *     Em poucos segundos toda a timeline tem cobertura aproximada.
 *  3. A cada ciclo, frames próximos ao quadro atual (com viés para a direção
 *     da rolagem) passam à frente da fila.
 *  4. Cache limitado: acima do limite, descarta os frames decodificados mais
 *     distantes do quadro atual (ImageBitmap.close()). Eles voltam do cache HTTP
 *     se forem necessários de novo.
 *  5. Nunca há "flash": se o quadro exato ainda não chegou, desenha o mais
 *     próximo disponível; o último quadro desenhado permanece no canvas.
 */

export type FrameManifest = {
  placeholder?: boolean;
  variant: string;
  frameCount: number;
  width: number;
  height: number;
  pattern: string; // ex.: frame_{index}.{ext}
  indexPad: number;
  indexStart: number;
  formats: string[]; // em ordem de preferência no arquivo, ex.: ["avif","webp"]
  poster?: string;
  focal?: { x: number; y: number };
};

type Frame = ImageBitmap | HTMLImageElement;

export type FrameSequenceOptions = {
  canvas: HTMLCanvasElement;
  baseUrl: string; // ex.: /media/hero/desktop
  manifest: FrameManifest;
  format: string;
  concurrency: number;
  cacheLimit: number;
  stride: number;
  smoothing: number;
  maxDpr: number;
  /** Teto de memória para quadros decodificados (MB). O cache nunca passa disso. */
  memoryBudgetMB?: number;
  onFirstFrame?: () => void;
  onCoverage?: (ratio: number) => void;
  onError?: (err: unknown) => void;
};

const supportsBitmap = typeof window !== 'undefined' && 'createImageBitmap' in window;

export class FrameSequence {
  private o: FrameSequenceOptions;
  private ctx: CanvasRenderingContext2D;
  private frames: (Frame | null)[];
  private state: Uint8Array; // 0 vazio · 1 carregando · 2 pronto · 3 falhou
  private failures: Uint8Array;
  private formatErrors = 0;
  private formatSuccess = 0;
  private usable: number[]; // índices que serão carregados (respeita stride)
  private coarseOrder: number[];
  private coarseCursor = 0;
  private inflight = 0;
  private readyCount = 0;
  private coarseReady = 0;
  private target = 0;
  private smoothed = 0;
  private lastDrawn = -1;
  private dirty = true;
  private raf = 0;
  private lastT = 0;
  private direction = 1;
  private running = false;
  private destroyed = false;
  private firstFired = false;
  private cssW = 0;
  private cssH = 0;
  private controllers = new Set<AbortController>();
  /** Trechos (em índices de frame) com prioridade de carregamento: os capítulos vizinhos */
  private priority: [number, number][] = [];
  /** Tamanho em que cada quadro é decodificado (≈ tamanho do canvas, nunca maior que a fonte) */
  private decodeW = 0;
  private decodeH = 0;
  /** Limite efetivo de quadros em memória (cacheLimit ∩ orçamento de memória) */
  private limit = 0;
  private resizeDecodeOk = true;

  constructor(o: FrameSequenceOptions) {
    this.o = o;
    const ctx = o.canvas.getContext('2d', { alpha: false, desynchronized: true });
    if (!ctx) throw new Error('Canvas 2D indisponível');
    this.ctx = ctx;
    const n = o.manifest.frameCount;
    this.frames = new Array(n).fill(null);
    this.state = new Uint8Array(n);
    this.failures = new Uint8Array(n);
    const s = Math.max(1, o.stride);
    this.usable = [];
    for (let i = 0; i < n; i += s) this.usable.push(i);
    if (this.usable[this.usable.length - 1] !== n - 1) this.usable.push(n - 1);
    this.coarseOrder = this.buildCoarseOrder();
    this.resize();
  }

  /* ───────────── API pública ───────────── */

  start() {
    if (this.running || this.destroyed) return;
    this.running = true;
    this.lastT = performance.now();
    this.pump();
    const loop = (t: number) => {
      if (!this.running) return;
      this.tick(t);
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  /** Pausa o laço de desenho (ex.: hero fora da tela). O carregamento continua. */
  pause() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Progresso alvo 0–1 */
  setProgress(p: number, immediate = false) {
    const t = Math.min(1, Math.max(0, p));
    if (t !== this.target) this.direction = t > this.target ? 1 : -1;
    this.target = t;
    if (immediate) {
      this.smoothed = t;
      this.dirty = true;
    }
  }

  /**
   * Prioriza o carregamento dos trechos informados (progresso 0–1), na ordem dada.
   * Usado para ter o próximo capítulo pronto antes que o visitante peça por ele.
   */
  prefetch(ranges: [number, number][]) {
    const n = this.o.manifest.frameCount;
    this.priority = ranges.map(([a, b]) => {
      const i = Math.round(Math.min(1, Math.max(0, a)) * (n - 1));
      const j = Math.round(Math.min(1, Math.max(0, b)) * (n - 1));
      return [i, j] as [number, number];
    });
    this.pump();
  }

  /** Fração (0–1) dos frames utilizáveis já prontos num trecho do filme */
  readiness(a: number, b: number) {
    const n = this.o.manifest.frameCount;
    let i = Math.round(Math.min(a, b) * (n - 1));
    const j = Math.round(Math.max(a, b) * (n - 1));
    let total = 0;
    let ok = 0;
    for (; i <= j; i++) {
      if (!this.isUsable(i)) continue;
      total++;
      if (this.state[i] === 2) ok++;
    }
    return total ? ok / total : 1;
  }

  resize() {
    const c = this.o.canvas;
    const rect = c.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    let dpr = Math.min(window.devicePixelRatio || 1, this.o.maxDpr);
    // não alocar mais pixels do que a fonte oferece (+25%)
    const { width: iw, height: ih } = this.o.manifest;
    const cover = Math.max(this.cssW / iw, this.cssH / ih);
    const maxUseful = 1.25 / cover;
    dpr = Math.max(1, Math.min(dpr, maxUseful));
    c.width = Math.round(this.cssW * dpr);
    c.height = Math.round(this.cssH * dpr);
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = 'high';
    this.dirty = true;
    this.lastDrawn = -1;
    // decodifica cada quadro só no tamanho em que ele aparece (cover) — poupa memória no celular
    const s = Math.min(1, Math.max(c.width / iw, c.height / ih));
    this.decodeW = Math.max(1, Math.round(iw * s));
    this.decodeH = Math.max(1, Math.round(ih * s));
    const bytes = this.decodeW * this.decodeH * 4;
    const budget = (this.o.memoryBudgetMB ?? 512) * 1024 * 1024;
    this.limit = Math.max(16, Math.min(this.o.cacheLimit, Math.floor(budget / bytes)));
  }

  get coverage() {
    return this.coarseReady / Math.max(1, Math.min(this.coarseOrder.length, 24));
  }

  destroy() {
    this.destroyed = true;
    this.pause();
    this.controllers.forEach((c) => c.abort());
    this.frames.forEach((f) => f && 'close' in f && (f as ImageBitmap).close());
    this.frames = [];
  }

  /* ───────────── laço ───────────── */

  private tick(t: number) {
    const dt = Math.min(64, t - this.lastT);
    this.lastT = t;
    const k = 1 - Math.pow(1 - this.o.smoothing, dt / 16.667);
    const diff = this.target - this.smoothed;
    if (Math.abs(diff) > 0.00002) {
      this.smoothed += diff * k;
      this.dirty = true;
    } else if (this.smoothed !== this.target) {
      this.smoothed = this.target;
      this.dirty = true;
    }
    if (!this.dirty) return;
    const n = this.o.manifest.frameCount;
    const want = Math.round(this.smoothed * (n - 1));
    const idx = this.nearestReady(want);
    if (idx < 0) return;
    if (idx !== this.lastDrawn) {
      this.draw(idx);
      this.lastDrawn = idx;
    }
    // continua "sujo" enquanto o quadro exato não estiver disponível
    this.dirty = idx !== want || this.smoothed !== this.target;
  }

  private nearestReady(want: number): number {
    if (this.state[want] === 2) return want;
    const n = this.state.length;
    for (let d = 1; d < n; d++) {
      // prefere o lado de onde a rolagem vem (evita "pular à frente")
      const a = want - d * this.direction;
      const b = want + d * this.direction;
      if (a >= 0 && a < n && this.state[a] === 2) return a;
      if (b >= 0 && b < n && this.state[b] === 2) return b;
    }
    return -1;
  }

  private draw(i: number) {
    const img = this.frames[i];
    if (!img) return;
    const c = this.o.canvas;
    const cw = c.width;
    const ch = c.height;
    const iw = this.o.manifest.width;
    const ih = this.o.manifest.height;
    const s = Math.max(cw / iw, ch / ih);
    const dw = iw * s;
    const dh = ih * s;
    const fx = this.o.manifest.focal?.x ?? 0.5;
    const fy = this.o.manifest.focal?.y ?? 0.5;
    // corte orientado pelo ponto focal da composição
    const dx = Math.min(0, Math.max(cw - dw, cw / 2 - fx * dw));
    const dy = Math.min(0, Math.max(ch - dh, ch / 2 - fy * dh));
    this.ctx.drawImage(img, dx, dy, dw, dh);
    if (!this.firstFired) {
      this.firstFired = true;
      this.o.onFirstFrame?.();
    }
  }

  /* ───────────── carregamento ───────────── */

  private buildCoarseOrder() {
    const order: number[] = [];
    const seen = new Set<number>();
    const push = (i: number) => {
      if (!seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };
    const u = this.usable;
    push(u[0]);
    push(u[u.length - 1]);
    for (let step = 32; step >= 1; step /= 2) for (let j = 0; j < u.length; j += step) push(u[j]);
    return order;
  }

  private nextIndex(): number {
    const n = this.o.manifest.frameCount;
    const cur = Math.round(this.target * (n - 1));
    // 1) vizinhança do quadro atual (janela com viés na direção da rolagem)
    const s = Math.max(1, this.o.stride);
    for (let d = 0; d <= 18 * s; d += s) {
      const ahead = cur + d * this.direction;
      const behind = cur - d * this.direction;
      for (const raw of [ahead, behind]) {
        const i = Math.round(raw / s) * s;
        const idx = Math.min(n - 1, Math.max(0, i));
        if (this.state[idx] === 0 && this.isUsable(idx)) return idx;
      }
    }
    // 2) capítulos vizinhos (prefetch), do início ao fim de cada trecho
    for (const [a, b] of this.priority) {
      const dir = b >= a ? 1 : -1;
      for (let i = a; dir > 0 ? i <= b : i >= b; i += dir) {
        if (this.state[i] === 0 && this.isUsable(i)) return i;
      }
    }
    // 3) passada grossa → fina
    while (this.coarseCursor < this.coarseOrder.length) {
      const i = this.coarseOrder[this.coarseCursor++];
      if (this.state[i] === 0) return i;
    }
    // 4) recarrega descartados (se o cache permitir)
    if (this.readyCount < this.limit) {
      for (const i of this.usable) if (this.state[i] === 0) return i;
    }
    return -1;
  }

  private isUsable(i: number) {
    const s = Math.max(1, this.o.stride);
    return i % s === 0 || i === this.o.manifest.frameCount - 1;
  }

  private pump() {
    if (this.destroyed) return;
    while (this.inflight < this.o.concurrency) {
      if (this.readyCount + this.inflight >= this.limit) this.evict();
      if (this.readyCount + this.inflight >= this.limit) break;
      const i = this.nextIndex();
      if (i < 0) break;
      this.load(i);
    }
  }

  private url(i: number) {
    const m = this.o.manifest;
    const num = String(i + m.indexStart).padStart(m.indexPad, '0');
    return `${this.o.baseUrl}/${m.pattern.replace('{index}', num).replace('{ext}', this.o.format)}`;
  }

  private async load(i: number) {
    this.state[i] = 1;
    this.inflight++;
    const ctl = new AbortController();
    this.controllers.add(ctl);
    try {
      let frame: Frame;
      if (supportsBitmap) {
        const res = await fetch(this.url(i), { signal: ctl.signal, priority: i === 0 ? 'high' : 'auto' } as RequestInit);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob = await res.blob();
        const { width: iw, height: ih } = this.o.manifest;
        const shrink = this.resizeDecodeOk && this.decodeW < iw * 0.92;
        if (shrink) {
          try {
            frame = await createImageBitmap(blob, { resizeWidth: this.decodeW, resizeHeight: this.decodeH, resizeQuality: 'high' });
          } catch {
            this.resizeDecodeOk = false; // navegador sem redimensionamento na decodificação
            frame = await createImageBitmap(blob);
          }
        } else {
          frame = await createImageBitmap(blob);
        }
      } else {
        const img = new Image();
        img.decoding = 'async';
        img.src = this.url(i);
        await img.decode();
        frame = img;
      }
      if (this.destroyed) {
        if ('close' in frame) (frame as ImageBitmap).close();
        return;
      }
      this.frames[i] = frame;
      this.state[i] = 2;
      this.formatSuccess++;
      this.readyCount++;
      if (this.coarseOrder.indexOf(i) > -1 && this.coarseOrder.indexOf(i) < 24) {
        this.coarseReady++;
        this.o.onCoverage?.(this.coverage);
      }
      this.dirty = true;
    } catch (err) {
      if (this.destroyed || ctl.signal.aborted) return;
      this.formatErrors++;
      // Formato preferido falhando (ex.: AVIF corrompido) → recua para WebP e recomeça
      const fmts = this.o.manifest.formats;
      if (this.formatSuccess === 0 && this.formatErrors >= 3 && this.o.format !== 'webp' && fmts.includes('webp')) {
        this.o.format = 'webp';
        this.formatErrors = 0;
        this.state.forEach((st, k) => st !== 2 && st !== 1 && (this.state[k] = 0));
        this.failures.fill(0);
        this.coarseCursor = 0;
        this.state[i] = 0;
        return;
      }
      // até 2 novas tentativas por quadro; depois ele é ignorado (o vizinho mais próximo cobre)
      this.failures[i]++;
      this.state[i] = this.failures[i] >= 3 ? 3 : 0;
      if (i === 0 && this.state[i] === 3 && this.formatSuccess === 0) this.o.onError?.(err);
    } finally {
      this.inflight--;
      this.controllers.delete(ctl);
      if (!this.destroyed) {
        // cede o thread entre lotes para não competir com a rolagem
        (window.requestIdleCallback ?? ((cb: () => void) => setTimeout(cb, 16)))(() => this.pump());
      }
    }
  }

  private evict() {
    const n = this.o.manifest.frameCount;
    const cur = Math.round(this.smoothed * (n - 1));
    let far = -1;
    let farD = -1;
    for (let i = 0; i < n; i++) {
      if (this.state[i] !== 2 || i === this.lastDrawn || i === 0) continue;
      const d = Math.abs(i - cur);
      if (d > farD) {
        farD = d;
        far = i;
      }
    }
    if (far < 0 || farD < 24) return;
    const f = this.frames[far];
    if (f && 'close' in f) (f as ImageBitmap).close();
    this.frames[far] = null;
    this.state[far] = 0;
    this.readyCount--;
  }
}

/* ───────────── utilidades de ambiente ───────────── */

export async function pickFormat(formats: string[]): Promise<string> {
  for (const f of formats) {
    if (f === 'webp' || f === 'jpg' || f === 'png') return f;
    if (f === 'avif' && (await canDecode('data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAAD5bWV0YQAAAAAAAAAvaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAFBpY3R1cmVIYW5kbGVyAAAAAA5waXRtAAAAAAABAAAAHmlsb2MAAAAARAAAAQABAAAAAQAAASEAAAATAAAAKGlpbmYAAAAAAAEAAAAaaW5mZQIAAAAAAQAAYXYwMUNvbG9yAAAAAGppcHJwAAAAS2lwY28AAAAUaXNwZQAAAAAAAAACAAAAAgAAABBwaXhpAAAAAAMICAgAAAAMYXYxQ4EADAAAAAATY29scm5jbHgAAgACAAIAAAAAF2lwbWEAAAAAAAAAAQABBAECgwQAAAAbbWRhdAoFGAA2wCAyChgAAABQAAAAAHg='))) return f;
  }
  return formats[formats.length - 1] ?? 'webp';
}

function canDecode(src: string) {
  return new Promise<boolean>((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img.width > 0);
    img.onerror = () => resolve(false);
    img.src = src;
  });
}

/** iPhone/iPad (inclui iPad com "versão desktop"): o Safari não informa a memória e encerra a aba ao excedê-la */
export function isIOS(): boolean {
  const ua = navigator.userAgent;
  return /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}

export function deviceTier(): 'high' | 'medium' | 'low' {
  const nav = navigator as Navigator & { deviceMemory?: number; hardwareConcurrency?: number };
  const touch = window.matchMedia('(pointer: coarse)').matches;
  // sem deviceMemory (Safari, Firefox): celulares e tablets são tratados com cautela
  const mem = nav.deviceMemory ?? (isIOS() || touch ? 3 : 8);
  const cores = nav.hardwareConcurrency ?? 8;
  if (mem <= 2 || cores <= 2) return 'low';
  if (mem <= 4 || cores <= 4) return 'medium';
  return 'high';
}

export function isSlowConnection(): boolean {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (!c) return false;
  return !!c.saveData || /(^|-)2g|3g/.test(c.effectiveType ?? '');
}
