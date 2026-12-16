/**
 * Elevação sul da MESMA residência do hero, desenhada em seis camadas que
 * acompanham as etapas do processo: escuta → croqui → volume → detalhe → obra → lar.
 * Cada traço usa pathLength=1 para ser "desenhado" via stroke-dashoffset.
 */
const S = 17; // px por metro
const px = (x: number) => 400 + (x - 2) * S;
const py = (h: number) => 380 - h * S;
const R = (x0: number, x1: number, h0: number, h1: number) =>
  `M${px(x0)} ${py(h0)}H${px(x1)}V${py(h1)}H${px(x0)}Z`;
const L = (x0: number, h0: number, x1: number, h1: number) => `M${px(x0)} ${py(h0)}L${px(x1)} ${py(h1)}`;
const range = (a: number, b: number, s: number) => {
  const o: number[] = [];
  for (let v = a; v <= b + 1e-6; v += s) o.push(+v.toFixed(3));
  return o;
};
const sketch = (d: string, k: number) => {
  // traço de croqui: leve desvio deterministico
  let i = 0;
  return d.replace(/(\d+(\.\d+)?)/g, (m) => String((+m + Math.sin(++i * 2.7 + k) * 2.2).toFixed(1)));
};

const tree = (cx: number, h: number, r: number, seed: number) => {
  const pts: string[] = [];
  const n = 26;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r * (0.9 + 0.07 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + seed * 2));
    pts.push(`${(px(cx) + Math.cos(a) * rr * S).toFixed(1)} ${(py(h) + Math.sin(a) * rr * S * 0.85).toFixed(1)}`);
  }
  return `M${px(cx)} ${py(0)}V${py(h - r * 0.6)} M${pts.join(' L')}`;
};
const palm = (cx: number, h: number, r: number) => {
  const tx = px(cx) + 6;
  const ty = py(h);
  let d = `M${px(cx)} ${py(0)}Q${px(cx) + 8} ${(py(0) + ty) / 2} ${tx} ${ty}`;
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (i / 6) * Math.PI;
    const ex = tx + Math.cos(a) * r * S;
    const ey = ty + Math.sin(a) * r * S * 0.5 + r * S * 0.55;
    d += ` M${tx} ${ty}Q${(tx + ex) / 2} ${ty - r * S * 0.4} ${ex.toFixed(1)} ${ey.toFixed(1)}`;
  }
  return d;
};

type Layer = { stage: number; cls?: string; paths: string[]; fills?: string[]; texts?: { x: number; y: number; t: string; anchor?: 'start' | 'middle' | 'end' }[] };

const layers: Layer[] = [
  {
    stage: 1,
    paths: [
      'M40 380 H760',
      'M40 300 C140 288 220 296 300 286 S470 270 560 282 S700 294 760 288',
      `M${px(30)} 96 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0`,
      tree(-24, 6.5, 2.6, 1),
      tree(25.5, 7, 3, 2),
    ],
    texts: [{ x: 80, y: 150, t: 'o lugar · a luz · o vento' }],
  },
  {
    stage: 2,
    cls: 'sketch',
    paths: [sketch(R(-14, -4, 0.45, 7.4), 1), sketch(R(-4, 10, 0.45, 3.7), 2), sketch(R(-6, 18, 3.7, 7.4), 3), sketch(L(-16, 0.45, 20, 0.45), 4)],
    texts: [{ x: px(13), y: py(8.6), t: 'balanço?', anchor: 'start' }],
  },
  {
    stage: 3,
    paths: [R(-15, 15, 0, 0.45), R(-14, -4, 0.45, 7.4), R(-4, 10, 0.45, 3.7), R(-6, 18, 3.7, 7.4), R(-15.5, -2.5, 7.4, 7.8), R(-6.4, 18.4, 7.4, 7.75), R(10, 15, 0.45, 3.7)],
  },
  {
    stage: 4,
    cls: 'fine',
    paths: [
      ...[-14, -8, -2, 4, 10].map((x) => L(x, -0.6, x, 9.2)),
      L(-14, -1.6, 18, -1.6),
      ...[-14, -4, 10, 18].map((x) => L(x, -1.3, x, -1.9)),
      ...range(-14.6, 14.4, 0.6).map((x) => L(x, 0.04, x + 0.35, 0.42)),
    ],
    texts: [
      { x: (px(-14) + px(-4)) / 2, y: py(-2.5), t: '10,00' },
      { x: (px(-4) + px(10)) / 2, y: py(-2.5), t: '14,00' },
      { x: (px(10) + px(18)) / 2, y: py(-2.5), t: '8,00' },
    ],
  },
  {
    stage: 5,
    cls: 'scaffold',
    paths: [
      ...range(-6, 18, 2.4).map((x) => L(x, 0, x, 8.6)),
      ...range(2, 8, 2).map((h) => L(-6, h, 18, h)),
      ...range(-6, 15.6, 4.8).map((x) => L(x, 0, x + 4.8, 8.6)),
      L(26, 0, 26, 13.5),
      L(26, 13.5, 6, 13.5),
      L(30, 13.5, 26, 13.5),
      L(12, 13.5, 12, 9),
    ],
  },
  {
    stage: 6,
    paths: [
      ...range(-4, 10, 1.75).map((x) => L(x, 0.45, x, 3.7)),
      ...[-14, -11.5, -9, -6.5, -4].map((x) => L(x, 0.45, x, 7.4)),
      L(-14, 4, -4, 4),
      ...range(-5.8, 17.8, 0.4).map((x) => L(x, 3.9, x, 7.25)),
      L(-16, -0.02, 20, -0.02),
      palm(-19, 5.5, 2.4),
      palm(-17.5, 4.4, 2),
      tree(21.5, 5.4, 2.6, 4),
    ],
    fills: [R(-14, -4, 0.45, 7.4), R(-4, 10, 0.45, 3.7), R(-6, 18, 4.3, 6.8)],
  },
];

export default function ProcessDrawing({ step }: { step: number }) {
  return (
    <svg className="process-drawing" viewBox="0 0 800 460" role="img" aria-label={`Desenho da residência na etapa ${step} de 6`}>
      {layers.map((l) => (
        <g
          key={l.stage}
          className={l.cls}
          data-on={step >= l.stage ? '' : undefined}
          data-past={(l.stage === 5 && step >= 6) || (l.stage === 2 && step >= 3) ? '' : undefined}
        >
          {l.fills?.map((d, i) => <path key={`f${i}`} d={d} className="glow" />)}
          {l.paths.map((d, i) => (
            <path key={i} d={d} pathLength={1} style={{ '--k': i / l.paths.length } as React.CSSProperties} />
          ))}
          {l.texts?.map((t, i) => (
            <text key={`t${i}`} x={t.x} y={t.y} textAnchor={t.anchor ?? 'middle'}>
              {t.t}
            </text>
          ))}
        </g>
      ))}
    </svg>
  );
}
