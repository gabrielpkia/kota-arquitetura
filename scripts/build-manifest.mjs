#!/usr/bin/env node
/**
 * build-manifest.mjs — gera/atualiza o manifest.json de uma variante do hero
 * a partir dos arquivos presentes na pasta.
 *
 *   node scripts/build-manifest.mjs --dir public/media/hero/desktop --variant desktop --width 1920 --height 1080
 *
 * Sem --dir, reprocessa todas as variantes em public/media/hero/*.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const val = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SIZES = { desktop: [1920, 1080], tablet: [1440, 1080], mobile: [1080, 1920] };

function build(dir, variant) {
  const files = fs.readdirSync(dir).filter((f) => /^frame_\d+\.(webp|avif|jpg|png)$/.test(f));
  if (!files.length) throw new Error(`Nenhum frame_####.ext em ${dir}`);
  const exts = [...new Set(files.map((f) => f.split('.').pop()))];
  const byExt = Object.fromEntries(exts.map((e) => [e, files.filter((f) => f.endsWith('.' + e)).length]));
  const count = Math.max(...Object.values(byExt));
  const pad = files[0].match(/^frame_(\d+)/)[1].length;
  const start = Math.min(...files.map((f) => parseInt(f.match(/^frame_(\d+)/)[1], 10)));
  const order = ['avif', 'webp', 'jpg', 'png'];
  const formats = val('--formats') ? JSON.parse(val('--formats')) : order.filter((e) => byExt[e] === count);
  // A variante WebP é obrigatória (é usada como primeiro quadro em HTML e fallback universal)
  if (!formats.includes('webp')) console.warn(`! ${variant}: sem WebP completo — o primeiro quadro HTML usa frame_0001.webp`);
  const prev = fs.existsSync(path.join(dir, 'manifest.json')) ? JSON.parse(fs.readFileSync(path.join(dir, 'manifest.json'), 'utf8')) : {};
  const [w, h] = SIZES[variant] ?? [1920, 1080];
  const manifest = {
    placeholder: false,
    variant,
    frameCount: count,
    width: Number(val('--width', prev.width ?? w)),
    height: Number(val('--height', prev.height ?? h)),
    pattern: 'frame_{index}.{ext}',
    indexPad: pad,
    indexStart: start,
    formats,
    poster: fs.existsSync(path.join(dir, 'poster.webp')) ? 'poster.webp' : undefined,
    focal: { x: Number(val('--focal-x', prev.focal?.x ?? 0.5)), y: Number(val('--focal-y', prev.focal?.y ?? 0.5)) },
    totalBytes: files.reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0),
  };
  fs.writeFileSync(path.join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  console.log(`✓ ${variant}: ${count} frames · ${formats.join('+')} · ${(manifest.totalBytes / 1e6).toFixed(1)} MB`);
}

const dir = val('--dir');
if (dir) build(dir, val('--variant', path.basename(dir)));
else {
  const root = path.resolve('public/media/hero');
  for (const v of fs.readdirSync(root)) if (fs.statSync(path.join(root, v)).isDirectory()) build(path.join(root, v), v);
}
