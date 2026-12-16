#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
#  video-to-frames.sh — converte o filme definitivo em sequências de frames
#  otimizadas para o CinematicHero (desktop 16:9 · tablet 4:3 · mobile 9:16).
#
#  Uso (recomendado: um master por proporção, com enquadramento próprio):
#    bash scripts/video-to-frames.sh --desktop hero-16x9.mov --tablet hero-4x3.mov --mobile hero-9x16.mov
#
#  Uso com um único master 16:9 (tablet/mobile recortados pelo ponto focal):
#    bash scripts/video-to-frames.sh --desktop hero-16x9.mov --focal-x 0.58
#
#  Opções:
#    --frames N      quantidade de frames por variante (padrão 360)
#    --quality Q     qualidade WebP 0–100 (padrão 78)
#    --avif          gera também AVIF (menor, mais lento para codificar)
#    --video         gera também hero.webm / hero.mp4 (todos os quadros-chave)
#    --out DIR       pasta de saída (padrão public/media/hero)
#    --poster T      segundo usado como poster/fallback (padrão: 88% da duração)
#
#  Requer: ffmpeg (com libwebp; libaom-av1 para --avif), node.
# ─────────────────────────────────────────────────────────────────────────────
set -euo pipefail

FRAMES=360; QUALITY=78; AVIF=0; VIDEO=0; OUT="public/media/hero"; FOCAL_X=0.5; FOCAL_Y=0.5; POSTER=""
DESKTOP=""; TABLET=""; MOBILE=""
while [[ $# -gt 0 ]]; do
  case "$1" in
    --desktop) DESKTOP="$2"; shift 2;;
    --tablet) TABLET="$2"; shift 2;;
    --mobile) MOBILE="$2"; shift 2;;
    --frames) FRAMES="$2"; shift 2;;
    --quality) QUALITY="$2"; shift 2;;
    --focal-x) FOCAL_X="$2"; shift 2;;
    --focal-y) FOCAL_Y="$2"; shift 2;;
    --poster) POSTER="$2"; shift 2;;
    --avif) AVIF=1; shift;;
    --video) VIDEO=1; shift;;
    --out) OUT="$2"; shift 2;;
    -h|--help) sed -n '2,25p' "$0"; exit 0;;
    *) echo "Opção desconhecida: $1"; exit 1;;
  esac
done
[[ -z "$DESKTOP" ]] && { echo "Informe ao menos --desktop <arquivo>"; exit 1; }
command -v ffmpeg >/dev/null || { echo "ffmpeg não encontrado"; exit 1; }

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

duration() { ffprobe -v error -show_entries format=duration -of default=nw=1:nk=1 "$1"; }

# variante  largura altura  arquivo  filtro-de-recorte
process() {
  local name="$1" W="$2" H="$3" src="$4" crop="$5"
  local dir="$OUT/$name"
  local dur; dur=$(duration "$src")
  # fps necessário para obter exatamente FRAMES quadros ao longo do filme
  local fps; fps=$(node -e "console.log(($FRAMES/($dur)).toFixed(6))")
  echo "▸ $name  ${W}x${H}  $FRAMES frames  (fonte ${dur}s → ${fps} fps)"
  rm -rf "$dir" && mkdir -p "$dir"
  local vf="${crop}scale=${W}:${H}:flags=lanczos,fps=${fps},format=yuv420p"

  # 1) intermediários sem perdas (PNG) — base para WebP e AVIF
  local tmp; tmp=$(mktemp -d)
  ffmpeg -v error -stats -i "$src" -vf "$vf" -frames:v "$FRAMES" -start_number 1 "$tmp/frame_%04d.png"

  # 2) WebP (obrigatório)
  ffmpeg -v error -i "$tmp/frame_%04d.png" -c:v libwebp -quality "$QUALITY" -compression_level 6 -preset photo \
    -start_number 1 "$dir/frame_%04d.webp"

  # 3) AVIF (opcional) — um arquivo por quadro com o muxer "avif"
  #    (o padrão image2 do ffmpeg gera AVIF inválido para navegadores)
  local formats='["webp"]'
  if [[ "$AVIF" == 1 ]]; then
    if ls "$tmp"/*.png | xargs -P "$(nproc 2>/dev/null || echo 4)" -I{} sh -c \
      'f="{}"; ffmpeg -v error -y -i "$f" -c:v libaom-av1 -still-picture 1 -crf 30 -cpu-used 6 -f avif "'"$dir"'/$(basename "${f%.png}").avif"'; then
      formats='["avif","webp"]'
    else
      echo "  (AVIF indisponível neste ffmpeg — mantendo apenas WebP)"; rm -f "$dir"/*.avif
    fi
  fi
  rm -rf "$tmp"

  local pt="$POSTER"; [[ -z "$pt" ]] && pt=$(node -e "console.log(($dur*0.88).toFixed(2))")
  ffmpeg -v error -y -ss "$pt" -i "$src" -vf "${crop}scale=${W}:${H}:flags=lanczos" -frames:v 1 \
    -c:v libwebp -quality 85 "$dir/poster.webp"

  if [[ "$VIDEO" == 1 ]]; then
    # Todos os quadros-chave (-g 1): permite "scrub" preciso via currentTime
    ffmpeg -v error -stats -y -i "$src" -an -vf "${crop}scale=${W}:${H}:flags=lanczos,format=yuv420p" \
      -c:v libvpx-vp9 -b:v 0 -crf 34 -g 1 -row-mt 1 "$dir/hero.webm"
    ffmpeg -v error -stats -y -i "$src" -an -vf "${crop}scale=${W}:${H}:flags=lanczos,format=yuv420p" \
      -c:v libx264 -crf 23 -preset slow -g 1 -movflags +faststart "$dir/hero.mp4"
  fi

  node "$SCRIPT_DIR/build-manifest.mjs" --dir "$dir" --variant "$name" --width "$W" --height "$H" \
    --formats "$formats" --focal-x "$FOCAL_X" --focal-y "$FOCAL_Y"
}

# Recorte pelo ponto focal (usado só quando não há master próprio para a proporção)
cropfor() { # alvo_w/alvo_h
  local ar="$1"
  echo "crop='min(iw,ih*${ar})':'min(ih,iw/${ar})':'(iw-min(iw,ih*${ar}))*${FOCAL_X}':'(ih-min(ih,iw/${ar}))*${FOCAL_Y}',"
}

process desktop 1920 1080 "$DESKTOP" "$(cropfor "(16/9)")"
if [[ -n "$TABLET" ]]; then process tablet 1440 1080 "$TABLET" "$(cropfor "(4/3)")"
else echo "! tablet: sem master 4:3 — recortando o 16:9 (prefira um render próprio)"; process tablet 1440 1080 "$DESKTOP" "$(cropfor "(4/3)")"; fi
if [[ -n "$MOBILE" ]]; then process mobile 1080 1920 "$MOBILE" "$(cropfor "(9/16)")"
else echo "! mobile: sem master 9:16 — recortando o 16:9 (prefira um render próprio)"; process mobile 1080 1920 "$DESKTOP" "$(cropfor "(9/16)")"; fi

echo "✓ Concluído. Rode 'npm run build' para publicar."
du -sh "$OUT"/* 2>/dev/null || true
