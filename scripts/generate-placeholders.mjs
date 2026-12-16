#!/usr/bin/env node
/**
 * PRÉVIA (ANIMATIC) — gerador de sequência de frames provisória.
 *
 * Este script NÃO produz o filme fotorrealista final. Ele gera um animatic
 * técnico — desenho arquitetônico em perspectiva da MESMA residência, com a
 * mesma implantação, câmera e cronologia do roteiro — para:
 *   1. validar toda a infraestrutura do CinematicHero (carregamento, cache,
 *      sincronização com a rolagem, enquadramentos por proporção);
 *   2. servir como referência de câmera/timing para o estúdio de 3D que irá
 *      renderizar a sequência definitiva (Blender Cycles / UE5 / V-Ray / Corona).
 *
 * Saída:
 *   public/media/hero/{desktop,tablet,mobile}/frame_0001.webp …
 *   public/media/hero/{variant}/manifest.json
 *   public/media/hero/{variant}/poster.webp
 *   public/media/images/*.webp  (pranchas provisórias para as seções)
 *
 * Uso:  node scripts/generate-placeholders.mjs [--frames 180] [--only hero|plates]
 */
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const scenes = JSON.parse(fs.readFileSync(path.join(ROOT, 'src/config/hero-scenes.json'), 'utf8')).scenes;

GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/Caveat.ttf'), 'Hand');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/InterTight.ttf'), 'Grotesk');
GlobalFonts.registerFromPath(path.join(__dirname, 'fonts/CormorantGaramond.ttf'), 'Serif');

const args = process.argv.slice(2);
const argVal = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const FRAME_COUNT = parseInt(argVal('--frames', '180'), 10);
const ONLY = argVal('--only', 'all');
const QUALITY = parseInt(argVal('--quality', '74'), 10);
const GRAIN = parseFloat(argVal('--grain', '0.35'));

/* ─────────────────────────── math ─────────────────────────── */
const v = (x, y, z) => ({ x, y, z });
const add = (a, b) => v(a.x + b.x, a.y + b.y, a.z + b.z);
const sub = (a, b) => v(a.x - b.x, a.y - b.y, a.z - b.z);
const mul = (a, s) => v(a.x * s, a.y * s, a.z * s);
const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z;
const cross = (a, b) => v(a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x);
const norm = (a) => mul(a, 1 / Math.hypot(a.x, a.y, a.z));
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (t) => { t = clamp(t); return t * t * (3 - 2 * t); };
const win = (p, a, b) => smooth((p - a) / (b - a)); // 0→1 entre a e b
const band = (p, a, b, c, d) => win(p, a, b) * (1 - win(p, c, d)); // entra a→b, sai c→d

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

/* ─────────────────────────── geometria ─────────────────────────── */
/**
 * Cada segmento: { a, b, layer, o (ordem 0–1 p/ construção progressiva) }
 * Unidades: metros. X leste, Y altura, Z sul (câmera principal ao sul).
 */
function buildHouse(opt = {}) {
  const S = [];
  const P = []; // polígonos de preenchimento { pts, layer, fill }
  const T = []; // árvores
  const N = []; // anotações { at, text, layer, dx, dy }
  const R = rng(opt.seed ?? 7);
  const k = opt.scale ?? 1;
  const seg = (a, b, layer, o = 0) => S.push({ a, b, layer, o });
  const line = (x0, y0, z0, x1, y1, z1, layer, o) => seg(v(x0 * k, y0, z0 * k), v(x1 * k, y1, z1 * k), layer, o);
  const box = (x0, x1, y0, y1, z0, z1, layer, o0 = 0, o1 = o0) => {
    const e = [
      [x0, y0, z0, x1, y0, z0], [x1, y0, z0, x1, y0, z1], [x1, y0, z1, x0, y0, z1], [x0, y0, z1, x0, y0, z0],
      [x0, y0, z0, x0, y1, z0], [x1, y0, z0, x1, y1, z0], [x1, y0, z1, x1, y1, z1], [x0, y0, z1, x0, y1, z1],
      [x0, y1, z0, x1, y1, z0], [x1, y1, z0, x1, y1, z1], [x1, y1, z1, x0, y1, z1], [x0, y1, z1, x0, y1, z0],
    ];
    e.forEach((q, i) => line(...q, layer, lerp(o0, o1, i < 4 ? 0 : i < 8 ? 0.5 : 1)));
  };
  const rect = (x0, x1, z0, z1, y, layer, o = 0) => {
    line(x0, y, z0, x1, y, z0, layer, o); line(x1, y, z0, x1, y, z1, layer, o);
    line(x1, y, z1, x0, y, z1, layer, o); line(x0, y, z1, x0, y, z0, layer, o);
  };
  const poly = (pts, layer, fill) => P.push({ pts: pts.map(([x, y, z]) => v(x * k, y, z * k)), layer, fill });

  const cant = opt.cantilever ?? 8; // balanço do volume superior
  const L1 = 10 + (opt.wing ?? 0);   // limite leste do térreo
  const UX1 = L1 + cant;             // limite leste do volume superior

  /* — Projeto (desenho técnico) e obra compartilham exatamente a mesma geometria — */
  const volumes = [
    // [x0,x1,y0,y1,z0,z1, camada-projeto, camada-obra, ordem]
    [-15, L1 + 5, 0, 0.45, -8, 4.5, 'plinth'],             // embasamento em pedra
    [-14, -4, 0.45, 7.4, -6, 4, 'living'],                 // estar pé-direito duplo
    [-4, L1, 0.45, 3.7, -6, 4, 'ground'],                  // térreo envidraçado
    [L1, L1 + 5, 0.45, 3.7, -8, -3, 'service'],            // volume de serviço em pedra
    [-6, UX1, 3.7, 7.4, -8, 3, 'upper'],                   // caixa superior em concreto (balanço)
    [-15.5, -2.5, 7.4, 7.8, -7, 5.5, 'roof'],              // laje de cobertura do estar
    [-6.4, UX1 + 0.4, 7.4, 7.75, -8.4, 3.4, 'roof'],       // cobertura da caixa superior
  ];

  // Linhas de projeto (cena 1–2) — volumetria completa
  volumes.forEach((b) => box(b[0], b[1], b[2], b[3], b[4], b[5], 'design', 0.2));
  // Planta (cota 0.5) — paredes internas
  [[-4, -4, -6, 4], [-14, -4, -1, -1], [2, 2, -6, -1], [6, 6, -6, 0]].forEach(([x0, x1, z0, z1]) => line(x0, 0.5, z0, x1, 0.5, z1, 'design', 0.1));
  rect(-4, UX1 - 2, 7, 11, 0.46, 'design', 0.3); // piscina
  rect(-16, UX1 + 1, 4.5, 13, 0.02, 'design', 0.1); // deck

  // Eixos estruturais
  const AX = [-14, -8, -2, 4, L1], AZ = [-6, -1, 4];
  AX.forEach((x, i) => N.push({ at: v(x * k, 0.02, 9.5 * k), text: 'ABCDE'[i], layer: 'axisbubble', bubble: true }));
  AX.forEach((x) => line(x, 0.02, -12, x, 0.02, 9, 'axes'));
  AZ.forEach((z, i) => { line(-20, 0.02, z, UX1 + 4, 0.02, z, 'axes'); N.push({ at: v((UX1 + 5.5) * k, 0.02, z * k), text: String(i + 1), layer: 'axisbubble', bubble: true }); });
  // Cotas
  line(-14, 0.02, 16, UX1, 0.02, 16, 'dims');
  [-14, -4, L1, UX1].forEach((x) => line(x, 0.02, 15.4, x, 0.02, 16.6, 'dims'));
  N.push({ at: v(((L1 + UX1) / 2) * k, 0.02, 16.8 * k), text: `${cant.toFixed(2).replace('.', ',')}`, layer: 'dimtext' });
  N.push({ at: v(-9 * k, 0.02, 16.8 * k), text: '10,00', layer: 'dimtext' });
  N.push({ at: v(((L1 - 4) / 2) * k, 0.02, 16.8 * k), text: `${(L1 + 4).toFixed(2).replace('.', ',')}`, layer: 'dimtext' });

  /* — Terreno: levantamento topográfico e obra — */
  [[-15, -8], [L1 + 5, -8], [L1 + 5, 4.5], [-15, 4.5]].forEach(([x, z]) => { line(x, 0, z, x, 1.1, z, 'survey'); line(x - 0.4, 0.9, z, x + 0.4, 0.9, z, 'survey'); });
  rect(-15, L1 + 5, -8, 4.5, 0.9, 'string');
  N.push({ at: v(-15 * k, 1.1, 4.5 * k), text: 'RN 0,00', layer: 'surveytext', dx: -40, dy: 40 });
  N.push({ at: v((L1 + 5) * k, 1.1, 4.5 * k), text: 'marco 02', layer: 'surveytext', dx: 24, dy: -20 });

  // Escavação (cava das fundações)
  rect(-15.8, L1 + 5.8, -8.8, 5.3, 0, 'excavation');
  rect(-15, L1 + 5, -8, 4.5, -1.3, 'excavation');
  [[-15.8, -8.8, -15, -8], [L1 + 5.8, -8.8, L1 + 5, -8], [L1 + 5.8, 5.3, L1 + 5, 4.5], [-15.8, 5.3, -15, 4.5]].forEach(([a, b, c, d]) => line(a, 0, b, c, -1.3, d, 'excavation'));
  for (let x = -15; x < L1 + 5; x += 1.2) line(x, 0, 5.3, x + 0.1, -1.3, 4.5, 'excavation');
  // Marcas de pneus (duplas, tracejadas)
  const track = (pts, off) => { for (let i = 0; i < pts.length - 1; i++) line(pts[i][0] + off, 0.01, pts[i][1], pts[i + 1][0] + off, 0.01, pts[i + 1][1], 'tracks'); };
  const tpts = []; for (let t = 0; t <= 1.0001; t += 0.05) tpts.push([lerp(34, 4, t) + Math.sin(t * 3.1) * 6, lerp(34, 6, t)]);
  track(tpts, 0); track(tpts, 1.9);
  const tpts2 = []; for (let t = 0; t <= 1.0001; t += 0.05) tpts2.push([lerp(36, 18, t) - Math.sin(t * 2.4) * 4, lerp(30, -2, t)]);
  track(tpts2, 0); track(tpts2, 1.8);

  N.push({ at: v(2 * k, 0.5, -1 * k), text: 'escavadeira hidráulica', layer: 'machines', dx: -150, dy: -90, marker: true });
  N.push({ at: v(27 * k, 0.5, 14 * k), text: 'caminhão basculante', layer: 'machines', dx: 40, dy: -70, marker: true });
  N.push({ at: v(-20 * k, 0.5, 8 * k), text: 'retroescavadeira', layer: 'machines', dx: -40, dy: -80, marker: true });
  N.push({ at: v(-6 * k, 0.5, 18 * k), text: 'equipe de topografia', layer: 'machines', dx: 50, dy: 40, marker: true });

  // Fundações: sapatas + vigas baldrame + armaduras
  const cols = [];
  AX.forEach((x) => AZ.forEach((z) => cols.push([x, z])));
  cols.push([L1 + 5, -8], [L1 + 5, -3], [-14, 4], [-4, 4]);
  cols.forEach(([x, z], i) => box(x - 0.8, x + 0.8, -1.3, -0.5, z - 0.8, z + 0.8, 'footings', (i / cols.length) * 0.6, (i / cols.length) * 0.6 + 0.4));
  AZ.forEach((z, i) => box(-14, L1, -0.5, 0, z - 0.15, z + 0.15, 'beamsfound', 0.3 + i * 0.1, 0.5 + i * 0.1));
  for (let x = -14; x <= L1 + 4; x += 0.6) line(x, 0.05, -7.6, x, 0.05, 4.2, 'rebar', (x + 14) / (L1 + 18));
  for (let z = -7.6; z <= 4.2; z += 0.6) line(-14.6, 0.05, z, L1 + 4.6, 0.05, z, 'rebar', 0.5 + (z + 7.6) / 24);
  // Bomba de concreto articulada
  const boom = [[27, 3.2, 12], [21, 15, 8], [10, 13.5, 3], [3, 5, 0], [3, 0.6, 0]];
  for (let i = 0; i < boom.length - 1; i++) line(...boom[i], ...boom[i + 1], 'pump', i / 4);
  box(25, 31, 0, 3.2, 10.8, 13.4, 'pump', 0);
  N.push({ at: v(21 * k, 15, 8 * k), text: 'bomba de concreto', layer: 'pumptext', dx: 30, dy: -30, marker: true });
  N.push({ at: v(32 * k, 1.5, 22 * k), text: 'caminhão betoneira', layer: 'pumptext', dx: 30, dy: 20, marker: true });
  // Refletores
  const lights = [[-24, 14], [28, -14], [32, 6], [-22, -16]];
  lights.forEach(([x, z]) => { line(x, 0, z, x, 9, z, 'floodmast'); line(x - 0.7, 9, z, x + 0.7, 9, z, 'floodmast'); });

  /* — Estrutura — */
  const colH = (x) => (x <= -8 ? 7.4 : 3.7);
  cols.forEach(([x, z], i) => {
    const h = colH(x);
    const o = (i / cols.length) * 0.35;
    line(x - 0.15, 0.45, z, x - 0.15, h, z, 'columns', o);
    line(x + 0.15, 0.45, z, x + 0.15, h, z, 'columns', o);
  });
  // vigas do térreo e laje intermediária
  box(-4, L1, 3.4, 3.7, -6, 4, 'beams', 0.0, 0.6);
  box(L1, L1 + 5, 3.4, 3.7, -8, -3, 'beams', 0.3, 0.7);
  box(-15, L1 + 5, 0, 0.45, -8, 4.5, 'slabground', 0, 0.4);
  // caixa superior (concreto) e coberturas
  box(-6, UX1, 3.7, 7.4, -8, 3, 'upperframe', 0, 1);
  for (let x = -6; x <= UX1; x += 4) line(x, 3.7, 3, x, 7.4, 3, 'upperframe', 0.5 + (x + 6) / (UX1 + 6) * 0.5);
  box(-15.5, -2.5, 7.4, 7.8, -7, 5.5, 'roofs', 0, 1);
  box(-6.4, UX1 + 0.4, 7.4, 7.75, -8.4, 3.4, 'roofs', 0.2, 1);
  box(-14, -4, 0.45, 7.4, -6, 4, 'livingframe', 0, 1);
  // Alvenaria de pedra do serviço — fiadas
  for (let y = 0.6; y < 3.6; y += 0.35) line(L1, y, -3, L1 + 5, y, -3, 'masonry', (y - 0.6) / 3);
  // Andaimes
  for (let x = -6; x <= UX1 + 0.01; x += 2.2) { line(x, 0, 4.6, x, 8.6, 4.6, 'scaffold', (x + 6) / (UX1 + 6) * 0.5); line(x, 0, 5.6, x, 8.6, 5.6, 'scaffold', (x + 6) / (UX1 + 6) * 0.5); }
  for (let y = 2; y <= 8.6; y += 2) { line(-6, y, 4.6, UX1, y, 4.6, 'scaffold', 0.5 + y / 20); line(-6, y, 5.6, UX1, y, 5.6, 'scaffold', 0.5 + y / 20); }
  for (let x = -6; x < UX1; x += 4.4) line(x, 0, 4.6, x + 4.4, 8.6, 4.6, 'scaffold', 0.7);

  /* — Acabamentos — */
  // Esquadrias (montantes finos) — térreo e pé-direito duplo
  for (let x = -4; x <= L1 + 0.01; x += 1.75) line(x, 0.45, 4, x, 3.4, 4, 'mullions', (x + 14) / (L1 + 14));
  line(-4, 0.45, 4, L1, 0.45, 4, 'mullions', 0);
  for (let x = -14; x <= -4 + 0.01; x += 2.5) {
    if (x > -10.6 && x < -7) continue; // porta pivotante aberta
    line(x, 0.45, 4, x, 7.4, 4, 'mullions', (x + 14) / (L1 + 14));
  }
  line(-14, 4.0, 4, -10.6, 4.0, 4, 'mullions', 0.3);
  line(-7, 4.0, 4, -4, 4.0, 4, 'mullions', 0.3);
  line(-10.6, 3.8, 4, -7, 3.8, 4, 'mullions', 0.3);
  // porta pivotante (folha aberta a 70°)
  line(-10.6, 0.45, 4, -10.6 + Math.cos(1.2) * 1.2, 0.45, 4 - Math.sin(1.2) * 1.2, 'mullions', 0.5);
  line(-10.6, 3.8, 4, -10.6 + Math.cos(1.2) * 1.2, 3.8, 4 - Math.sin(1.2) * 1.2, 'mullions', 0.5);
  line(-10.6 + Math.cos(1.2) * 1.2, 0.45, 4 - Math.sin(1.2) * 1.2, -10.6 + Math.cos(1.2) * 1.2, 3.8, 4 - Math.sin(1.2) * 1.2, 'mullions', 0.5);
  // Brises de madeira na caixa superior
  for (let x = -5.8; x < UX1 - 0.1; x += 0.32) line(x, 3.9, 3.05, x, 7.25, 3.05, 'brise', (x + 6) / (UX1 + 6));
  // Fiadas de pedra (muro e embasamento)
  for (let y = 0.05; y < 0.45; y += 0.14) line(-15, y, 4.5, L1 + 5, y, 4.5, 'stone', y);
  line(-26, 0, -2, -15, 0, -2, 'stone'); line(-26, 3, -2, -15, 3, -2, 'stone'); line(-26, 0, -2, -26, 3, -2, 'stone');
  for (let y = 0.3; y < 3; y += 0.3) {
    let x = -26; while (x < -15) { const w = 0.5 + R() * 1.4; line(x, y, -2, Math.min(-15, x + w - 0.08), y, -2, 'stone', (y / 3)); x += w; }
  }
  // Deck de madeira (réguas) recortado pela piscina
  for (let z = 5; z <= 12.6; z += 0.55) {
    if (z > 7 && z < 11) { line(-16, 0.02, z, -4, 0.02, z, 'deck', (z - 5) / 8); line(UX1 - 2, 0.02, z, UX1 + 1, 0.02, z, 'deck', (z - 5) / 8); }
    else line(-16, 0.02, z, UX1 + 1, 0.02, z, 'deck', (z - 5) / 8);
  }
  // Piscina: borda + linhas d'água
  rect(-4, UX1 - 2, 7, 11, 0.45, 'pool', 0);
  rect(-4.3, UX1 - 1.7, 6.7, 11.3, 0.45, 'pool', 0.4);
  // Mobiliário e interior (sala com pé-direito duplo)
  box(-12.6, -8.6, 0.45, 1.15, -3.2, -2.2, 'interior'); // sofá
  box(-12.6, -11.6, 0.45, 1.15, -3.2, 0.6, 'interior');
  box(-10.4, -8.8, 0.45, 0.85, -0.6, 0.6, 'interior'); // mesa de centro
  rect(-13.2, -7.8, -3.8, 1.6, 0.47, 'interior'); // tapete
  box(-11.5, -7.5, 0.45, 7.4, -6, -5.4, 'interior'); // lareira em pedra
  for (let y = 0.8; y < 7.2; y += 0.42) line(-11.5, y, -5.4, -7.5, y, -5.4, 'interiorstone', y / 7);
  box(-10.2, -8.8, 0.45, 1.6, -5.4, -5.1, 'interior'); // boca da lareira
  for (let x = -13.8; x <= -4.2; x += 0.34) line(x, 7.35, -5.9, x, 7.35, 3.9, 'ceiling', (x + 14) / 10); // forro de madeira
  for (let i = 0; i < 10; i++) line(-13.6, 0.45 + i * 0.33, -5.8 + i * 0.32, -12.4, 0.45 + i * 0.33, -5.8 + i * 0.32, 'interior'); // escada
  line(-14, 3.7, -2.5, -6, 3.7, -2.5, 'interior'); line(-14, 4.75, -2.5, -6, 4.75, -2.5, 'interior'); // mezanino
  [-11, -9.6].forEach((x) => { line(x, 7.35, -1, x, 4.6, -1, 'interior'); box(x - 0.25, x + 0.25, 4.3, 4.6, -1.25, -0.75, 'interior'); }); // pendentes
  box(-6, -4.6, 0.45, 2.4, -5.6, -4.2, 'interior'); // vaso/planta interna
  // Cortina (ondulada) atrás do vidro do térreo
  for (let i = 0; i < 40; i++) { const x = -3.6 + i * 0.32; line(x, 0.5, 3.75 + Math.sin(i * 1.3) * 0.06, x, 3.35, 3.75 + Math.sin(i * 1.3) * 0.06, 'curtain', i / 40); }

  /* — Polígonos de preenchimento (vista aérea "fotográfica" e brilho final) — */
  const pr = (x0, x1, z0, z1, y) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]];
  poly(pr(-16, UX1 + 1, 4.5, 13, 0.02), 'plan', '#4a463d');
  poly(pr(-4, UX1 - 2, 7, 11, 0.45), 'plan', '#3d4b4a');
  poly(pr(-15.5 + 1.8, -2.5 + 1.8, -7 - 1.4, 5.5 - 1.4, 0.03), 'planshadow', 'rgba(10,10,8,0.55)');
  poly(pr(-6.4 + 1.8, UX1 + 0.4 + 1.8, -8.4 - 1.4, 3.4 - 1.4, 0.03), 'planshadow', 'rgba(10,10,8,0.55)');
  poly(pr(-15.5, -2.5, -7, 5.5, 7.8), 'plan', '#7b7466');
  poly(pr(-6.4, UX1 + 0.4, -8.4, 3.4, 7.75), 'plan', '#8a8476');
  poly(pr(-26, -15, -2.3, -1.7, 3), 'plan', '#6e6455');
  // Vidros iluminados (cena 7)
  poly([[-4, 0.45, 4], [L1, 0.45, 4], [L1, 3.4, 4], [-4, 3.4, 4]], 'glow', 'warm');
  poly([[-14, 0.45, 4], [-4, 0.45, 4], [-4, 7.4, 4], [-14, 7.4, 4]], 'glow', 'warm');
  poly([[-6, 4.3, 3.02], [UX1, 4.3, 3.02], [UX1, 6.8, 3.02], [-6, 6.8, 3.02]], 'glow', 'warmsoft');
  poly(pr(-4, UX1 - 2, 7, 11, 0.44), 'water', 'water');

  /* — Vegetação — árvores existentes (sempre) e paisagismo (plantado nos acabamentos) — */
  const existing = [[-34, -22, 7, 5.5], [-40, 6, 8, 6], [30, -26, 9, 6.5], [40, -6, 7, 5], [-28, 24, 6, 4.5], [44, 22, 8, 6], [-48, -8, 9, 7], [8, -30, 10, 7], [-14, -30, 8, 6], [52, -18, 7, 5]];
  existing.forEach(([x, z, h, r], i) => T.push({ x: x * k, z: z * k, h, r, kind: 'tree', layer: 'trees', seed: i + 3 }));
  const planted = [[-20, 10, 5, 2.6, 'palm'], [-19, 14, 4.2, 2.2, 'palm'], [UX1 + 4, 9, 5, 3, 'tree'], [UX1 + 6, 1, 6, 3.4, 'tree'], [-24, -6, 5.5, 3, 'tree'], [UX1 + 3, -10, 5, 2.8, 'palm'], [-8, 16, 3.5, 2.2, 'shrub'], [4, 15.5, 3, 2, 'shrub'], [12, 16, 3.5, 2.4, 'shrub']];
  planted.forEach(([x, z, h, r, kind], i) => T.push({ x: x * k, z: z * k, h, r, kind, layer: 'landscape', seed: 40 + i }));

  return { S, P, T, N };
}

/** Terreno: curvas de nível (marching squares) + cumeeira distante */
function buildTerrain() {
  const S = [];
  const h = (x, z) => {
    const plat = Math.max(0, 1 - Math.max(Math.abs(x - 2) / 34, Math.abs(z) / 24)); // platô da casa
    const base = -z * 0.05 + Math.sin(x * 0.05) * 1.2 + Math.cos(z * 0.07 + x * 0.02) * 0.9 + 0.012 * x;
    return base * (1 - smooth(plat * 1.6));
  };
  const X0 = -70, X1 = 70, Z0 = -50, Z1 = 50, st = 2.5;
  for (let lvl = -3; lvl <= 4; lvl += 0.5) {
    for (let x = X0; x < X1; x += st) for (let z = Z0; z < Z1; z += st) {
      const c = [h(x, z), h(x + st, z), h(x + st, z + st), h(x, z + st)];
      const pts = [];
      const ed = [[0, 1, x, z, x + st, z], [1, 2, x + st, z, x + st, z + st], [2, 3, x + st, z + st, x, z + st], [3, 0, x, z + st, x, z]];
      for (const [i, j, ax, az, bx, bz] of ed) {
        if ((c[i] - lvl) * (c[j] - lvl) < 0) { const t = (lvl - c[i]) / (c[j] - c[i]); pts.push(v(lerp(ax, bx, t), Math.min(0, lvl) * 0.15, lerp(az, bz, t))); }
      }
      if (pts.length >= 2) {
        const d = Math.hypot(x, z);
        S.push({ a: pts[0], b: pts[1], layer: 'contours', fade: clamp(1 - (d - 40) / 35) });
      }
    }
  }
  // Limites do lote
  const B = [[-55, -38], [58, -40], [62, 38], [-58, 40]];
  for (let i = 0; i < 4; i++) S.push({ a: v(B[i][0], 0, B[i][1]), b: v(B[(i + 1) % 4][0], 0, B[(i + 1) % 4][1]), layer: 'boundary' });
  // Colinas distantes
  let prev = null;
  for (let x = -520; x <= 520; x += 8) {
    const y = 34 + Math.sin(x * 0.011) * 16 + Math.sin(x * 0.037 + 1) * 6 + Math.sin(x * 0.09) * 2;
    const p = v(x, y, -330 + Math.sin(x * 0.006) * 40);
    if (prev) S.push({ a: prev, b: p, layer: 'hills' });
    prev = p;
  }
  let prev2 = null;
  for (let x = -520; x <= 520; x += 8) {
    const y = 18 + Math.sin(x * 0.017 + 2) * 9 + Math.sin(x * 0.05) * 3;
    const p = v(x, y, -210 + Math.cos(x * 0.008) * 30);
    if (prev2) S.push({ a: prev2, b: p, layer: 'hills2' });
    prev2 = p;
  }
  return S;
}

/* ─────────────────────────── câmera ─────────────────────────── */
/** Keyframes: alvo (tx,ty,tz), distância, yaw, pitch (rad), fov vertical (graus) */
const CAM = [
  { p: 0.0, tx: 2, ty: 0, tz: 1, d: 138, yaw: 0, pitch: -1.5695, fov: 34 },
  { p: 0.1, tx: 2, ty: 0, tz: 1, d: 104, yaw: 0.08, pitch: -1.5, fov: 34 },
  { p: 0.17, tx: 2, ty: 2, tz: 0, d: 96, yaw: 0.42, pitch: -0.82, fov: 38 },
  { p: 0.23, tx: 2, ty: 2.5, tz: 0, d: 82, yaw: 0.6, pitch: -0.42, fov: 40 },
  { p: 0.35, tx: 3, ty: 1.5, tz: 2, d: 74, yaw: 0.66, pitch: -0.36, fov: 40 },
  { p: 0.5, tx: 3, ty: 2.5, tz: 1, d: 70, yaw: 0.56, pitch: -0.3, fov: 40 },
  { p: 0.67, tx: 3, ty: 3, tz: 0, d: 64, yaw: 0.36, pitch: -0.24, fov: 40 },
  { p: 0.82, tx: 0, ty: 2.6, tz: -2, d: 56, yaw: 0.2, pitch: -0.1, fov: 39 },
  { p: 0.9, tx: -1.5, ty: 1.9, tz: -8, d: 55, yaw: 0.1, pitch: -0.012, fov: 38 },
  { p: 0.95, tx: -7.5, ty: 2.1, tz: -12, d: 36, yaw: 0.025, pitch: 0, fov: 38 },
  { p: 0.985, tx: -9.2, ty: 2.1, tz: -6, d: 12, yaw: 0, pitch: 0, fov: 46 },
  { p: 1.0, tx: -9.6, ty: 2.2, tz: -6, d: 7.2, yaw: -0.04, pitch: 0.03, fov: 52 },
];
const crKeys = ['tx', 'ty', 'tz', 'd', 'yaw', 'pitch', 'fov'];
function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
function cameraAt(p) {
  let i = 0; while (i < CAM.length - 2 && p > CAM[i + 1].p) i++;
  const a = CAM[Math.max(0, i - 1)], b = CAM[i], c = CAM[i + 1], d = CAM[Math.min(CAM.length - 1, i + 2)];
  const t = clamp((p - b.p) / (c.p - b.p));
  const o = {}; crKeys.forEach((key) => (o[key] = catmull(a[key], b[key], c[key], d[key], t)));
  // distância e fov nunca extrapolam
  o.d = Math.max(4, o.d); return o;
}

/** Direção de arte por proporção — não é um recorte central do desktop */
const VARIANTS = {
  desktop: { w: 1920, h: 1080, shiftX: 0.1, shiftY: 0.02, fovMul: 1, mobileYaw: 0, distMul: 1 },
  tablet: { w: 1440, h: 1080, shiftX: 0.06, shiftY: 0.03, fovMul: 1.08, mobileYaw: 0, distMul: 1.08 },
  mobile: { w: 1080, h: 1920, shiftX: 0.0, shiftY: -0.07, fovMul: 1.42, mobileYaw: 1, distMul: 1.0 },
};

function makeCamera(p, V, override) {
  const c = override ?? cameraAt(p);
  let yaw = c.yaw;
  // mobile: na vista aérea o eixo longo da casa gira para a vertical da tela
  if (V.mobileYaw) yaw += (Math.PI / 2) * (1 - win(p, 0.09, 0.2));
  const imm = override ? 0 : win(p, 0.86, 0.97); // na imersão o enquadramento converge
  const d = c.d * lerp(V.distMul, 1, imm);
  const fov = Math.min(100, c.fov * lerp(V.fovMul, Math.min(V.fovMul, 1.35), imm));
  const target = v(c.tx, c.ty, c.tz);
  const pos = v(target.x + d * Math.cos(c.pitch) * Math.sin(yaw), target.y - d * Math.sin(c.pitch), target.z + d * Math.cos(c.pitch) * Math.cos(yaw));
  const f = norm(sub(target, pos));
  const upRef = Math.abs(f.y) > 0.999 ? v(-Math.sin(yaw), 0, -Math.cos(yaw)) : v(0, 1, 0);
  const r = norm(cross(f, upRef));
  const u = cross(r, f);
  const focal = (V.h / 2) / Math.tan((fov * Math.PI) / 360);
  const sx = lerp(V.shiftX, 0, imm), sy = lerp(V.shiftY, 0, imm);
  return { pos, f, r, u, focal, cx: V.w / 2 + sx * V.w, cy: V.h / 2 + sy * V.h, w: V.w, h: V.h };
}
const toCam = (C, P) => { const d = sub(P, C.pos); return v(dot(d, C.r), dot(d, C.u), dot(d, C.f)); };
const NEAR = 0.15;
const scr = (C, q) => [C.cx + (q.x / q.z) * C.focal, C.cy - (q.y / q.z) * C.focal];
function projSeg(C, a, b) {
  let A = toCam(C, a), B = toCam(C, b);
  if (A.z < NEAR && B.z < NEAR) return null;
  if (A.z < NEAR) { const t = (NEAR - A.z) / (B.z - A.z); A = add(A, mul(sub(B, A), t)); }
  if (B.z < NEAR) { const t = (NEAR - B.z) / (A.z - B.z); B = add(B, mul(sub(A, B), t)); }
  return [scr(C, A), scr(C, B), (A.z + B.z) / 2];
}

/* ─────────────────────────── estilo por progresso ─────────────────────────── */
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixC = (a, b, t) => a.map((x, i) => Math.round(lerp(x, b[i], t)));
const BG = [
  [0.0, '#23231f'], [0.12, '#22221f'], [0.3, '#252420'], [0.42, '#1a1a18'], [0.5, '#121211'], [0.64, '#141413'],
  [0.74, '#1f1d19'], [0.84, '#2a2219'], [0.9, '#1f1d1d'], [0.95, '#171a1f'], [1.0, '#1b1814'],
];
function bgAt(p) {
  let i = 0; while (i < BG.length - 2 && p > BG[i + 1][0]) i++;
  return mixC(hex(BG[i][1]), hex(BG[i + 1][1]), smooth((p - BG[i][0]) / (BG[i + 1][0] - BG[i][0])));
}

/** Visibilidade (alpha) e progresso de construção (reveal 0–1) por camada */
function layerState(layer, p) {
  const designOut = 1 - win(p, 0.235, 0.29);
  switch (layer) {
    case 'contours': return { a: 0.2 + 0.12 * band(p, 0.22, 0.27, 0.45, 0.6) };
    case 'boundary': return { a: 0.22 * band(p, 0.08, 0.14, 0.4, 0.5), dash: [6, 7] };
    case 'hills': return { a: 0.32 * win(p, 0.14, 0.26) };
    case 'hills2': return { a: 0.22 * win(p, 0.14, 0.26) };
    case 'design': return { a: 0.95 * designOut * (0.55 + 0.45 * win(p, 0.06, 0.12)), rv: win(p, -0.01, 0.0) };
    case 'axes': return { a: 0.42 * win(p, 0.1, 0.15) * designOut, rv: win(p, 0.1, 0.16), dash: [18, 5, 2, 5] };
    case 'axisbubble': return { a: 0.75 * win(p, 0.13, 0.17) * designOut };
    case 'dims': return { a: 0.6 * win(p, 0.15, 0.19) * designOut, rv: win(p, 0.15, 0.2) };
    case 'dimtext': return { a: 0.85 * win(p, 0.18, 0.21) * designOut };
    case 'plan': return { a: 1 - win(p, 0.045, 0.105) };
    case 'planshadow': return { a: 1 - win(p, 0.04, 0.09) };
    case 'survey': return { a: 0.85 * band(p, 0.255, 0.29, 0.38, 0.44), rv: win(p, 0.255, 0.3) };
    case 'string': return { a: 0.6 * band(p, 0.26, 0.3, 0.36, 0.42), rv: win(p, 0.26, 0.31), dash: [3, 5] };
    case 'surveytext': return { a: 0.9 * band(p, 0.28, 0.31, 0.35, 0.39) };
    case 'machines': return { a: 0.92 * band(p, 0.27, 0.3, 0.44, 0.48) };
    case 'excavation': return { a: 0.7 * band(p, 0.285, 0.33, 0.47, 0.55), rv: win(p, 0.285, 0.345) };
    case 'tracks': return { a: 0.4 * band(p, 0.27, 0.32, 0.6, 0.72), rv: win(p, 0.27, 0.33), dash: [2, 4] };
    case 'footings': return { a: 0.85 * band(p, 0.36, 0.38, 0.55, 0.62), rv: win(p, 0.36, 0.44) };
    case 'beamsfound': return { a: 0.8 * band(p, 0.4, 0.42, 0.55, 0.62), rv: win(p, 0.4, 0.46) };
    case 'rebar': return { a: 0.32 * band(p, 0.41, 0.44, 0.47, 0.51), rv: win(p, 0.41, 0.47) };
    case 'pump': return { a: 0.75 * band(p, 0.42, 0.45, 0.5, 0.54), rv: win(p, 0.42, 0.46) };
    case 'pumptext': return { a: 0.9 * band(p, 0.44, 0.46, 0.5, 0.53) };
    case 'floodmast': return { a: 0.7 * band(p, 0.4, 0.44, 0.64, 0.7) };
    case 'slabground': return { a: 0.9, rv: win(p, 0.46, 0.5) };
    case 'columns': return { a: 0.95, rv: win(p, 0.5, 0.56) };
    case 'beams': return { a: 0.9, rv: win(p, 0.54, 0.585) };
    case 'livingframe': return { a: 0.9, rv: win(p, 0.55, 0.6) };
    case 'masonry': return { a: 0.6, rv: win(p, 0.56, 0.61) };
    case 'upperframe': return { a: 0.95, rv: win(p, 0.58, 0.635) };
    case 'roofs': return { a: 0.95, rv: win(p, 0.61, 0.66) };
    case 'scaffold': return { a: 0.38 * band(p, 0.53, 0.57, 0.7, 0.76), rv: win(p, 0.53, 0.6) };
    case 'mullions': return { a: 0.85, rv: win(p, 0.67, 0.725) };
    case 'brise': return { a: 0.6, rv: win(p, 0.69, 0.755) };
    case 'stone': return { a: 0.5, rv: win(p, 0.7, 0.765) };
    case 'deck': return { a: 0.42, rv: win(p, 0.72, 0.78) };
    case 'pool': return { a: 0.85, rv: win(p, 0.73, 0.77) };
    case 'interior': return { a: 0.55 * win(p, 0.75, 0.8) * (0.55 + 0.45 * win(p, 0.9, 0.97)), rv: win(p, 0.75, 0.81) };
    case 'interiorstone': return { a: 0.45 * win(p, 0.76, 0.81), rv: win(p, 0.76, 0.81) };
    case 'ceiling': return { a: 0.38 * win(p, 0.76, 0.82), rv: win(p, 0.76, 0.82) };
    case 'curtain': return { a: 0.28 * win(p, 0.77, 0.82), rv: win(p, 0.77, 0.82) };
    case 'trees': return { a: 0.55 };
    case 'landscape': return { a: 0.6 * win(p, 0.74, 0.81) };
    case 'glow': return { a: win(p, 0.8, 0.9) };
    case 'water': return { a: win(p, 0.75, 0.8) };
    default: return { a: 1 };
  }
}
// Camadas "obra" (geometria definitiva) só existem após a fase de projeto
const BUILD = new Set(['slabground', 'columns', 'beams', 'livingframe', 'masonry', 'upperframe', 'roofs', 'mullions', 'brise', 'stone', 'deck', 'pool', 'interior', 'interiorstone', 'ceiling', 'curtain']);
const INTERIOR = new Set(['interior', 'interiorstone', 'ceiling']);
const WIDTH = { design: 1.25, axes: 0.8, dims: 0.8, contours: 0.8, hills: 1, hills2: 0.8, boundary: 0.9, rebar: 0.6, brise: 0.7, stone: 0.7, deck: 0.6, ceiling: 0.6, curtain: 0.5, interiorstone: 0.6, scaffold: 0.7, tracks: 0.8, excavation: 0.9 };

/* ─────────────────────────── renderização ─────────────────────────── */
const HOUSE = buildHouse();
const TERRAIN = buildTerrain();
const NOISE = (() => {
  const c = createCanvas(256, 256), x = c.getContext('2d'), img = x.createImageData(256, 256), r = rng(11);
  for (let i = 0; i < img.data.length; i += 4) { const n = Math.floor(r() * 255); img.data[i] = img.data[i + 1] = img.data[i + 2] = n; img.data[i + 3] = 14; }
  x.putImageData(img, 0, 0); return c;
})();

function drawTree(ctx, C, t, alpha, ink, theme, p, planMode) {
  const R = rng(t.seed);
  const base = v(t.x, 0, t.z);
  const sway = Math.sin(p * 60 + t.seed) * 0.08; // brisa (sutil, ligada ao quadro)
  const top = v(t.x + sway, t.h, t.z);
  const qb = toCam(C, base), qt = toCam(C, top);
  if (qb.z < NEAR || qt.z < NEAR) return;
  const [bx, by] = scr(C, qb), [tx, ty] = scr(C, qt);
  const rad = (t.r * C.focal) / qt.z;
  if (rad < 1.2) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = ink; ctx.lineWidth = Math.max(0.6, Math.min(1.3, rad / 40));
  if (planMode > 0.01) {
    ctx.fillStyle = `rgba(52,62,46,${0.9 * planMode})`;
    ctx.beginPath(); ctx.arc(tx + rad * 0.35, ty + rad * 0.25, rad, 0, Math.PI * 2); ctx.fillStyle = `rgba(8,8,6,${0.45 * planMode})`; ctx.fill();
    ctx.beginPath(); ctx.arc(tx, ty, rad, 0, Math.PI * 2); ctx.fillStyle = `rgba(58,68,50,${0.95 * planMode})`; ctx.fill();
  }
  if (t.kind === 'palm') {
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(bx + rad * 0.15, (by + ty) / 2, tx, ty); ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + R();
      const ex = tx + Math.cos(a) * rad, ey = ty + Math.sin(a) * rad * 0.5 + rad * 0.25;
      ctx.beginPath(); ctx.moveTo(tx, ty); ctx.quadraticCurveTo((tx + ex) / 2, ty - rad * 0.35, ex, ey); ctx.stroke();
    }
  } else {
    if (t.kind !== 'shrub') { ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(tx, ty + rad * 0.55); ctx.stroke(); }
    // copa: contorno orgânico em várias passadas (traço de arquiteto)
    for (let pass = 0; pass < 2; pass++) {
      ctx.beginPath();
      const n = 38;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2;
        const s0 = t.seed * 1.7 + pass * 0.6;
        const rr = rad * (0.9 + 0.07 * Math.sin(a * 3 + s0) + 0.05 * Math.sin(a * 6 + s0 * 2.3) + 0.035 * Math.sin(a * 11 + s0 * 3.1) + 0.03 * (R() - 0.5)) * (pass ? 0.93 : 1);
        const x = tx + Math.cos(a) * rr, y = ty + Math.sin(a) * rr * (t.kind === 'shrub' ? 0.6 : 0.82);
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.globalAlpha = alpha * (pass ? 0.4 : 1);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawPoly(ctx, C, pts) {
  const q = pts.map((P) => toCam(C, P));
  if (q.some((x) => x.z < NEAR)) return false;
  ctx.beginPath(); q.forEach((x, i) => { const [sx, sy] = scr(C, x); i ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); }); ctx.closePath();
  return true;
}

function render(p, V, opts = {}) {
  const theme = opts.theme ?? 'night';
  const paper = theme === 'paper';
  const C = makeCamera(p, V, opts.camera);
  const canvas = createCanvas(V.w, V.h);
  const ctx = canvas.getContext('2d');
  const S = V.h / 1080; // escala de traço
  const pv = opts.stage ?? p; // estágio construtivo
  // Fundo
  const bg = paper ? hex('#ece7dd') : bgAt(p);
  ctx.fillStyle = `rgb(${bg.join(',')})`; ctx.fillRect(0, 0, V.w, V.h);
  const ink = paper ? 'rgb(38,37,34)' : 'rgb(237,232,222)';
  const warm = paper ? 'rgb(150,120,88)' : 'rgb(222,186,138)';

  if (!paper) {
    // Luz atmosférica: manhã (topo), refletores (noite), golden hour, blue hour
    const glows = [
      [band(p, -1, 0, 0.12, 0.3) * 0.12, 0.8, -0.1, 1.2, '232,214,180'],
      [band(p, 0.42, 0.48, 0.62, 0.7) * 0.22, 0.2, 0.7, 0.5, '235,190,120'],
      [band(p, 0.42, 0.48, 0.62, 0.7) * 0.16, 0.9, 0.55, 0.45, '235,190,120'],
      [band(p, 0.76, 0.84, 0.88, 0.93) * 0.3, 0.92, 0.12, 1.1, '226,158,92'],
      [band(p, 0.88, 0.93, 0.97, 1.01) * 0.2, 0.3, 0.0, 1.3, '120,140,170'],
    ];
    for (const [a, gx, gy, gr, col] of glows) {
      if (a < 0.003) continue;
      const g = ctx.createRadialGradient(gx * V.w, gy * V.h, 0, gx * V.w, gy * V.h, gr * Math.max(V.w, V.h));
      g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, V.w, V.h);
    }
  }

  // Preenchimentos (vista aérea + vidros iluminados + água)
  for (const P of HOUSE.P) {
    const st = layerState(P.layer, opts.stage !== undefined && P.layer !== 'plan' && P.layer !== 'planshadow' ? pv : p);
    let a = st.a;
    if (opts.noPlan && (P.layer === 'plan' || P.layer === 'planshadow')) a = 0;
    if (opts.forceGlow !== undefined && P.layer === 'glow') a = opts.forceGlow;
    if (a < 0.005) continue;
    if (!drawPoly(ctx, C, P.pts)) continue;
    ctx.globalAlpha = a;
    if (P.fill === 'warm' || P.fill === 'warmsoft') {
      ctx.fillStyle = paper ? 'rgba(196,160,112,0.22)' : `rgba(236,176,104,${P.fill === 'warm' ? 0.34 : 0.2})`;
    } else if (P.fill === 'water') {
      ctx.fillStyle = paper ? 'rgba(120,140,140,0.16)' : 'rgba(110,140,150,0.18)';
    } else ctx.fillStyle = P.fill;
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Reflexo da arquitetura na piscina (recorte pelo espelho d'água)
  const reflA = (opts.stage !== undefined ? win(pv, 0.8, 0.86) : win(p, 0.8, 0.88)) * (1 - win(p, 0.965, 0.99));
  if (reflA > 0.01) {
    const pool = HOUSE.P.find((x) => x.fill === 'water');
    ctx.save();
    if (drawPoly(ctx, C, pool.pts)) {
      ctx.clip();
      ctx.strokeStyle = paper ? 'rgba(38,37,34,1)' : 'rgba(240,226,200,1)';
      ctx.lineWidth = 0.7 * S;
      for (const s of HOUSE.S) {
        if (!['upperframe', 'roofs', 'mullions', 'livingframe', 'columns', 'brise'].includes(s.layer)) continue;
        const mir = (P) => v(P.x, 0.9 - P.y, P.z);
        const pr = projSeg(C, mir(s.a), mir(s.b));
        if (!pr) continue;
        const rip = Math.sin(pr[0][1] * 0.08 + p * 400) * 1.6 * S;
        ctx.globalAlpha = reflA * (s.layer === 'brise' ? 0.08 : 0.22);
        ctx.beginPath(); ctx.moveTo(pr[0][0] + rip, pr[0][1]); ctx.lineTo(pr[1][0] - rip, pr[1][1]); ctx.stroke();
      }
      // ondulações
      ctx.globalAlpha = reflA * 0.25;
      for (let i = 0; i < 14; i++) {
        const z = 7.3 + i * 0.27, ph = Math.sin(i * 2.1 + p * 300) * 0.8;
        const pr = projSeg(C, v(-3.6 + ph, 0.44, z), v(15.5 + ph, 0.44, z));
        if (pr) { ctx.setLineDash([10 * S, 26 * S]); ctx.lineDashOffset = i * 13 + p * 900; ctx.beginPath(); ctx.moveTo(...pr[0]); ctx.lineTo(...pr[1]); ctx.stroke(); }
      }
      ctx.setLineDash([]);
    }
    ctx.restore();
  }

  // Terreno
  ctx.lineCap = 'round';
  for (const s of TERRAIN) {
    const st = layerState(s.layer, p);
    let a = st.a * (s.fade ?? 1);
    if (paper) a *= 0.8;
    if (!opts.camera) a *= 1 - 0.85 * win(p, 0.962, 0.99);
    if (a < 0.01) continue;
    const pr = projSeg(C, s.a, s.b); if (!pr) continue;
    ctx.globalAlpha = a; ctx.strokeStyle = ink; ctx.lineWidth = (WIDTH[s.layer] ?? 1) * S;
    ctx.setLineDash(st.dash ? st.dash.map((d) => d * S) : []);
    ctx.beginPath(); ctx.moveTo(...pr[0]); ctx.lineTo(...pr[1]); ctx.stroke();
  }
  ctx.setLineDash([]);

  // Refletores — cones de luz (noite)
  const night = band(p, 0.42, 0.47, 0.63, 0.69);
  if (night > 0.01 && !paper) {
    [[-24, 14], [28, -14], [32, 6], [-22, -16]].forEach(([x, z]) => {
      const q = toCam(C, v(x, 9, z)); if (q.z < NEAR) return;
      const [sx, sy] = scr(C, q);
      const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 260 * S);
      g.addColorStop(0, `rgba(255,226,170,${0.5 * night})`); g.addColorStop(0.06, `rgba(255,214,150,${0.22 * night})`); g.addColorStop(1, 'rgba(255,200,130,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(sx - 300 * S, sy - 300 * S, 600 * S, 600 * S);
    });
  }

  // Segmentos da casa (projeto e obra)
  const layerCache = {};
  for (const s of HOUSE.S) {
    const useP = BUILD.has(s.layer) || ['footings', 'beamsfound', 'rebar'].includes(s.layer) ? pv : p;
    const st = layerCache[s.layer + useP] ??= layerState(s.layer, useP);
    let a = st.a;
    if (opts.hide?.includes(s.layer)) continue;
    if (!opts.camera && !INTERIOR.has(s.layer)) a *= 1 - 0.78 * win(p, 0.962, 0.995);
    if (a < 0.01) continue;
    let frac = 1;
    if (st.rv !== undefined) {
      frac = clamp((st.rv - s.o * 0.65) / 0.35);
      if (frac <= 0) continue;
    }
    const b = add(s.a, mul(sub(s.b, s.a), frac));
    const pr = projSeg(C, s.a, b); if (!pr) continue;
    // névoa de profundidade (atmosfera)
    const fog = clamp(1 - (pr[2] - 60) / 260, 0.35, 1);
    ctx.globalAlpha = a * fog;
    ctx.strokeStyle = s.layer === 'design' && p > 0.06 && !paper ? 'rgb(244,241,234)' : ink;
    ctx.lineWidth = (WIDTH[s.layer] ?? 1.1) * S * (pr[2] < 6 ? 1.6 : 1);
    ctx.setLineDash(st.dash ? st.dash.map((d) => d * S) : []);
    ctx.beginPath(); ctx.moveTo(...pr[0]); ctx.lineTo(...pr[1]); ctx.stroke();
    // ponto de "caneta" na ponta do traço em construção
    if (frac < 1 && frac > 0.02 && !paper) { ctx.globalAlpha = a * 0.9; ctx.fillStyle = warm; ctx.beginPath(); ctx.arc(pr[1][0], pr[1][1], 1.6 * S, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.setLineDash([]);

  // Vegetação
  const planMode = opts.camera ? 0 : 1 - win(p, 0.05, 0.11);
  for (const t of HOUSE.T) {
    const st = layerState(t.layer, t.layer === 'landscape' ? pv : p);
    if (st.a < 0.01) continue;
    if (!opts.camera && p > 0.96) { if (1 - win(p, 0.962, 0.985) < 0.02) continue; }
    drawTree(ctx, C, t, st.a * (paper ? 0.9 : 1) * (opts.camera ? 1 : 1 - win(p, 0.962, 0.985)), ink, theme, p, planMode);
  }

  // Anotações manuscritas / bolhas de eixo / marcadores
  ctx.textBaseline = 'middle';
  for (const n of HOUSE.N) {
    const st = layerState(n.layer, p); if (st.a < 0.01 || opts.noNotes) continue;
    const q = toCam(C, n.at); if (q.z < NEAR) continue;
    const [sx, sy] = scr(C, q);
    if (sx < -100 || sx > V.w + 100 || sy < -100 || sy > V.h + 100) continue;
    ctx.globalAlpha = st.a; ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.lineWidth = 0.9 * S;
    if (n.bubble) {
      ctx.beginPath(); ctx.arc(sx, sy, 11 * S, 0, Math.PI * 2); ctx.stroke();
      ctx.font = `${13 * S}px Grotesk`; ctx.textAlign = 'center'; ctx.fillText(n.text, sx, sy + 0.5 * S);
    } else if (n.marker) {
      const dx = (n.dx ?? 40) * S, dy = (n.dy ?? -40) * S;
      ctx.beginPath(); ctx.arc(sx, sy, 5 * S, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx - 9 * S, sy); ctx.lineTo(sx + 9 * S, sy); ctx.moveTo(sx, sy - 9 * S); ctx.lineTo(sx, sy + 9 * S); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(sx + dx, sy + dy); ctx.lineTo(sx + dx + Math.sign(dx || 1) * 16 * S, sy + dy); ctx.stroke();
      ctx.font = `${30 * S}px Hand`; ctx.textAlign = dx < 0 ? 'right' : 'left';
      ctx.fillStyle = warm; ctx.fillText(n.text, sx + dx + Math.sign(dx || 1) * 22 * S, sy + dy);
    } else {
      ctx.font = `${n.layer === 'dimtext' ? 26 : 28}px Hand`.replace(/^(\d+)/, (m) => String(Math.round(Number(m) * S)));
      ctx.textAlign = 'center'; ctx.fillStyle = warm;
      ctx.fillText(n.text, sx + (n.dx ?? 0) * S, sy + (n.dy ?? -14) * S);
    }
  }
  ctx.globalAlpha = 1;

  // Vinheta + grão de papel (estático, não cintila)
  const vg = ctx.createRadialGradient(V.w / 2, V.h / 2, Math.min(V.w, V.h) * 0.3, V.w / 2, V.h / 2, Math.max(V.w, V.h) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, paper ? 'rgba(60,50,40,0.10)' : 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, V.w, V.h);
  ctx.globalAlpha = (paper ? 0.5 : 1) * (opts.grain ?? 1);
  if (ctx.globalAlpha > 0.01) for (let y = 0; y < V.h; y += 256) for (let x = 0; x < V.w; x += 256) ctx.drawImage(NOISE, x, y);
  ctx.globalAlpha = 1;

  // Selo de prévia (deixa explícito que é provisório)
  if (opts.stamp) {
    ctx.font = `${12 * S}px Grotesk`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = paper ? 'rgba(38,37,34,0.45)' : 'rgba(237,232,222,0.42)';
    const sp = (t) => t.split('').join(String.fromCharCode(8202));
    const [l1, l2] = opts.stamp;
    const y0 = V.h * (V.h > V.w ? 0.105 : 0.115);
    ctx.fillText(sp(l1.toUpperCase()), V.w / 2, y0);
    ctx.fillText(sp(l2.toUpperCase()), V.w / 2, y0 + 18 * S);
  }
  return canvas;
}

/* ─────────────────────────── saída ─────────────────────────── */
const sceneAt = (p) => scenes.find((s) => p >= s.start && p < s.end) ?? scenes[scenes.length - 1];

async function writeHero() {
  const outRoot = path.join(ROOT, 'public/media/hero');
  for (const [name, V] of Object.entries(VARIANTS)) {
    const dir = path.join(outRoot, name);
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    const t0 = Date.now();
    let bytes = 0;
    for (let i = 0; i < FRAME_COUNT; i++) {
      const p = i / (FRAME_COUNT - 1);
      const sc = sceneAt(p);
      const n = scenes.indexOf(sc) + 1;
      const cv = render(p, V, { grain: GRAIN, stamp: ['Prévia técnica · animatic provisório', `Cena ${String(n).padStart(2, '0')} — ${sc.name}`] });
      const buf = await cv.encode('webp', QUALITY);
      bytes += buf.length;
      fs.writeFileSync(path.join(dir, `frame_${String(i + 1).padStart(4, '0')}.webp`), buf);
    }
    const poster = render(0.905, V, {});
    fs.writeFileSync(path.join(dir, 'poster.webp'), await poster.encode('webp', 82));
    const manifest = {
      $comment: 'Gerado por scripts/generate-placeholders.mjs (PRÉVIA). Substituído por scripts/video-to-frames.sh ao processar o vídeo definitivo.',
      placeholder: true,
      variant: name,
      frameCount: FRAME_COUNT,
      width: V.w,
      height: V.h,
      pattern: 'frame_{index}.{ext}',
      indexPad: 4,
      indexStart: 1,
      formats: ['webp'],
      poster: 'poster.webp',
      focal: { x: 0.5 + VARIANTS[name].shiftX, y: 0.5 + VARIANTS[name].shiftY },
      totalBytes: bytes,
    };
    fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
    console.log(`hero/${name}: ${FRAME_COUNT} frames, ${(bytes / 1e6).toFixed(1)} MB, ${((Date.now() - t0) / 1000).toFixed(1)}s`);
  }
}

async function writePlates() {
  const out = path.join(ROOT, 'public/media/images');
  fs.mkdirSync(out, { recursive: true });
  const cam = (tx, ty, tz, d, yaw, pitch, fov) => ({ tx, ty, tz, d, yaw, pitch, fov });
  const plates = [
    // nome, w, h, progresso de luz, estágio construtivo, câmera, tema
    ['manifesto', 1200, 1600, 0.97, 1, cam(-9.6, 2.6, -4, 9, 0.55, -0.05, 62), 'paper', { hide: ['curtain'] }],
    ['projeto-01', 2000, 1250, 0.9, 1, cam(2, 2.5, 0, 58, 0.5, -0.12, 36), 'night'],
    ['projeto-02', 1200, 1500, 0.9, 1, cam(-9, 3.5, -2, 30, -0.35, -0.08, 50), 'paper'],
    ['projeto-03', 2000, 1250, 0.6, 0.62, cam(4, 3, 0, 66, 1.05, -0.3, 38), 'paper'],
    ['projeto-04', 1200, 1500, 0.92, 1, cam(14, 5, 2, 30, 0.9, -0.05, 52), 'night'],
    ['projeto-05', 2000, 1250, 0.2, 1, cam(2, 0, 1, 120, 0, -1.5695, 34), 'paper'],
    ['servico-residencial', 1200, 1500, 0.9, 1, cam(0, 3, 0, 52, 0.75, -0.14, 44), 'night'],
    ['servico-comercial', 1200, 1500, 0.6, 1, cam(10, 4, 0, 40, -0.6, -0.1, 46), 'paper'],
    ['servico-interiores', 1200, 1500, 0.97, 1, cam(-10.5, 2.4, -3, 8, -0.45, -0.02, 66), 'night', { hide: ['curtain'] }],
    ['servico-reformas', 1200, 1500, 0.6, 0.66, cam(6, 4, 0, 44, 1.2, -0.18, 44), 'paper'],
    ['servico-obra', 1200, 1500, 0.48, 0.5, cam(4, 2, 2, 56, 0.4, -0.3, 44), 'night'],
    ['contato', 2400, 1350, 0.93, 1, cam(-1, 2.2, -6, 48, 0.32, -0.04, 36), 'night'],
  ];
  for (const [name, w, h, p, stage, camera, theme, extra] of plates) {
    const V = { w, h, shiftX: 0, shiftY: 0, fovMul: 1, mobileYaw: 0, distMul: 1 };
    const cv = render(p, V, { camera, stage, theme, noPlan: name !== 'projeto-05', noNotes: true, forceGlow: stage === 1 && theme === 'night' ? 1 : undefined, ...(extra ?? {}) });
    fs.writeFileSync(path.join(out, `${name}.webp`), await cv.encode('webp', 80));
    // versão reduzida para srcset
    const small = createCanvas(Math.round(w / 2), Math.round(h / 2));
    small.getContext('2d').drawImage(cv, 0, 0, small.width, small.height);
    fs.writeFileSync(path.join(out, `${name}-sm.webp`), await small.encode('webp', 80));
    console.log(`images/${name}.webp`);
  }
}

/** Retrato: moldura vazia, intencionalmente sem figura humana (a ser fotografado) */
async function writePortrait() {
  const out = path.join(ROOT, 'public/media/images');
  const make = async (w, h, file) => {
    const c = createCanvas(w, h), x = c.getContext('2d'), S = w / 1100;
    const g = x.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#d9d1c4'); g.addColorStop(1, '#cfc5b6');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    // luz lateral suave (janela à esquerda)
    const l = x.createRadialGradient(w * 0.15, h * 0.35, 0, w * 0.15, h * 0.35, w * 0.9);
    l.addColorStop(0, 'rgba(255,250,240,0.35)'); l.addColorStop(1, 'rgba(255,250,240,0)');
    x.fillStyle = l; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(33,33,31,0.35)'; x.lineWidth = 1 * S;
    const m = 70 * S, k = 26 * S;
    [[m, m, 1, 1], [w - m, m, -1, 1], [m, h - m, 1, -1], [w - m, h - m, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      x.beginPath(); x.moveTo(cx, cy + dy * k); x.lineTo(cx, cy); x.lineTo(cx + dx * k, cy); x.stroke();
    });
    x.fillStyle = 'rgba(33,33,31,0.55)'; x.textAlign = 'center';
    x.font = `${46 * S}px Hand`; x.fillText('retrato do arquiteto', w / 2, h / 2);
    x.font = `${13 * S}px Grotesk`; x.fillStyle = 'rgba(33,33,31,0.45)';
    x.fillText('FOTOGRAFIA A SUBSTITUIR  ·  4:5 OU 11:14  ·  LUZ NATURAL LATERAL', w / 2, h / 2 + 46 * S);
    x.globalAlpha = 0.5; for (let yy = 0; yy < h; yy += 256) for (let xx = 0; xx < w; xx += 256) x.drawImage(NOISE, xx, yy);
    fs.writeFileSync(path.join(out, file), await c.encode('webp', 82));
  };
  await make(1100, 1400, 'retrato.webp');
  await make(550, 700, 'retrato-sm.webp');
  console.log('images/retrato.webp');
}

if (ONLY === 'all' || ONLY === 'plates') { await writePlates(); await writePortrait(); }
if (ONLY === 'all' || ONLY === 'hero') await writeHero();
