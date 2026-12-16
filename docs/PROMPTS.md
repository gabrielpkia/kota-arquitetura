# Produção audiovisual — prompts e especificações

Este documento orienta a produção do filme do hero e das fotografias das seções.
**Use `public/media/hero/*/frame_*.webp` (o animatic) como referência de câmera e de tempo.** A casa, o terreno e os movimentos já estão definidos lá.

---

## 1. Caminho recomendado

| Caminho | Consistência arquitetônica | Observação |
|---|---|---|
| **A. Render 3D (Blender Cycles / UE5 / V-Ray / Corona)** | Total | Recomendado. Um único modelo BIM/3D da casa, animado por etapas construtivas, com uma câmera contínua. É a única forma de garantir que “a casa não mude”. |
| B. Híbrido: 3D bruto + vídeo generativo por trechos | Alta | Renderize do 3D a casa pronta e os estados-chave da obra. Use um modelo de vídeo com controle de primeiro/último quadro para gerar o tempo entre eles. |
| C. Vídeo generativo puro | Média/baixa | Alto risco de a arquitetura “derreter” entre etapas. Gere em trechos curtos com quadro inicial e final fixos, a partir das imagens-chave do item 4. |

---

## 2. Especificação de entrega

- **Três masters**, um por proporção, cada um **enquadrado para a sua tela**. Não recortar o 16:9:
  - Desktop 16:9 — 3840×2160 (mín. 1920×1080)
  - Tablet 4:3 — 2880×2160 (mín. 1440×1080)
  - Mobile 9:16 — 2160×3840 (mín. 1080×1920). Casa no terço superior; terço inferior calmo para os textos.
- 24 fps · 12–18 s (16 s ideal) · ProRes 422 HQ ou sequência PNG/EXR · Rec.709 · sem áudio.
- **Sem texto, logotipos, legendas ou marcas d'água.**
- Desktop/tablet: **canto inferior esquerdo calmo** (títulos). Mobile: **terço inferior calmo**.
- Lentes 24–35 mm, câmera estabilizada, sem shake, motion blur moderado (shutter 180°).
- Primeiro e último quadros nítidos: o primeiro é o LCP do site; o último faz a transição para o manifesto.

### Decupagem sincronizada com o site (16 s)

| Tempo | % rolagem | Cena | Câmera (animatic) | Luz |
|---|---|---|---|---|
| 0,0–1,6 s | 0–10 % | 01 A visão | Aérea zenital, aproximação muito lenta | Início da manhã |
| 1,6–3,7 s | 10–23 % | 02 O projeto | Desce da zenital para 3/4 frontal elevada; foto → linhas brancas finas | Manhã |
| 3,7–5,6 s | 23–35 % | 03 O terreno | 3/4 elevada, deriva lateral lenta | Dia, poeira fina |
| 5,6–8,0 s | 35–50 % | 04 A fundação | 3/4, leve aproximação | Fim de tarde → noite, refletores |
| 8,0–10,7 s | 50–67 % | 05 A estrutura | Órbita lateral discreta | Noite → amanhecer |
| 10,7–13,1 s | 67–82 % | 06 Os acabamentos | Aproximação, câmera baixando | Dia → fim de tarde |
| 13,1–15,2 s | 82–95 % | 07 A revelação | Travelling frontal à altura dos olhos, verticais retas (2 pontos de fuga) | Golden → blue hour |
| 15,2–16,0 s | 95–100 % | 08 A imersão | Dolly pela porta pivotante aberta até a lareira | Interior quente |

> Se o filme final tiver outros tempos, ajuste `start`/`end` em `src/config/hero-scenes.json`.

### A residência (manter idêntica em todos os quadros)

- Embasamento em pedra natural quente: 35 × 12,5 m, 0,45 m de altura.
- Estar com pé-direito duplo (10 × 10 m, 7,4 m), totalmente envidraçado ao sul, com porta pivotante.
- Térreo social envidraçado: 14 × 10 m, 3,7 m, cortinas de linho.
- Volume superior em concreto aparente: 24 × 11 m, com **balanço de 8 m** a leste e brises verticais de madeira.
- Lajes de cobertura finas com beirais; volume de serviço em pedra sob o balanço.
- Piscina retangular de 20 × 4 m em frente à fachada; deck de madeira.
- Esquadrias pretas finíssimas; lareira em pedra; forro de ripas de madeira.
- Terreno amplo em declive suave, árvores maduras existentes, morros ao fundo; paisagismo tropical (palmeiras, arbustos) plantado na cena 06.

---

## 3. Prompt mestre (vídeo)

> Use em inglês nos modelos generativos. Para o mobile e o tablet, troque o bloco **FORMAT**.

```
FORMAT: 16:9, 3840x2160, 24 fps, 16 seconds, continuous single shot feel.

Ultra-photorealistic cinematic architectural construction timelapse of ONE contemporary
Brazilian luxury residence on ONE gently sloping plot with mature trees and distant hills.
The SAME house, SAME site, SAME geometry and SAME camera path in every frame.

THE HOUSE: 35 m long warm natural-stone plinth; a double-height fully glazed living
pavilion (7.4 m) with a pivot door on the south facade; a glazed ground-floor social wing
with linen curtains; an exposed board-formed concrete upper volume, 24 m long, cantilevering
8 m to the east, wrapped in vertical natural-timber brise-soleil; razor-thin roof slabs with
deep eaves; ultra-thin black window frames; rectangular 20x4 m swimming pool in front;
timber deck; tropical landscaping.

0–1.6 s: perfectly vertical top-down drone shot of the finished house, early morning light,
long soft shadows, slow push-in.
1.6–3.7 s: the image transitions into precise, thin white architectural drafting lines
aligned exactly to the real geometry while the camera descends from top-down into an
elevated three-quarter front view; structural axes, slabs, columns and frames revealed.
3.7–5.6 s: lines dissolve to the empty graded site; yellow hydraulic excavators, a backhoe,
dump trucks and a survey crew with PPE; physically plausible digging, fine dust, tire tracks.
5.6–8.0 s: foundation timelapse: formwork, rebar cages, concrete mixer trucks and an
articulated concrete pump boom pouring; dusk into night, construction floodlights,
realistic highlights and reflections.
8.0–10.7 s: structure rises in a believable sequence: columns, beams, slabs, the
cantilevered concrete volume, roof slabs; scaffolding appears then is removed;
very slow lateral orbit.
10.7–13.1 s: finishes: glass panels, timber brise, stone cladding, pool filled,
landscaping planted, machinery leaves; golden hour returns.
13.1–15.2 s: reveal of the finished house from eye level, two-point perspective, warm
interior light, pool reflections with gentle ripples, foliage in a soft breeze,
golden hour turning into blue hour.
15.2–16 s: slow dolly through the open pivot door into the double-height living room
with a stone fireplace, timber ceiling and sculptural furniture; end on a calm,
beautifully composed interior frame.

LOOK: physically based rendering, ray-traced global illumination, contact shadows, natural
concrete imperfections, detailed timber grain, accurate glass reflection and refraction,
natural dynamic range, neutral sophisticated grade, 24–35 mm lenses, stabilized drone and
dolly moves, subtle motion blur. Keep the lower-left of the frame calm and uncluttered.

NO text, typography, logos, subtitles, UI or watermarks.

NEGATIVE: cartoon, illustration, low poly, game graphics, miniature, toy-like vehicles,
plastic materials, oversaturation, neon, holograms, floating objects, magical construction,
walls growing on their own, distorted machinery, malformed people, changing building design,
morphing windows, flickering textures, changing landscape, camera shake, sudden cuts,
extreme distortion, excessive bloom, slideshow, static image zoom.
```

**FORMAT — mobile (9:16):**
`FORMAT: 9:16 vertical, 2160x3840, 24 fps, 16 s. Compose for a phone: the house sits in the upper 55% of the frame, the lower third stays calm. In the top-down opening, rotate the camera so the house's long axis runs vertically. Use slightly wider framing; never crop the cantilever in the reveal.`

**FORMAT — tablet (4:3):**
`FORMAT: 4:3, 2880x2160, 24 fps, 16 s. Same path as 16:9 with ~8% wider framing; house slightly right of center; lower-left calm.`

---

## 4. Imagens-chave (para o caminho B/C e como referência de direção)

Gere ou renderize **primeiro a casa pronta (K7)**. Use-a como referência em todos os outros quadros.

| Chave | Prompt (adicione o bloco THE HOUSE do item 3) |
|---|---|
| K1 | Perfect top-down aerial of the finished house, early morning, long soft shadows, pool, deck, mature tree canopies, contour of the gently sloping land. |
| K2 | Same aerial, now as an elegant white-line architectural drawing perfectly overlaid on the photograph at 60% opacity. |
| K3 | Elevated three-quarter front view of the empty graded site, excavators and dump trucks working, fine dust, daylight. |
| K4 | Same view at night: rebar, formwork, concrete pump boom and mixer trucks, floodlights. |
| K5 | Same view: concrete structure with the 8 m cantilever, scaffolding, first light of morning. |
| K6 | Same view: glazing and timber brise installed, pool being filled, landscaping being planted, late afternoon. |
| K7 | Eye-level two-point-perspective hero photograph of the finished house at golden hour, warm interior light, pool reflection — magazine cover quality. |
| K8 | Interior: double-height living room, stone fireplace, timber ceiling, sculptural furniture, view to the garden, warm indirect light. |

---

## 5. Fotografias das seções

> **Importante:** os projetos do portfólio devem ser **fotografias reais de obras do escritório**. Imagens geradas servem apenas como referência de direção ou como provisórias, nunca como obras realizadas.

Direção comum: *Architectural photography, natural light, neutral warm grade, medium-format look, 24–45 mm tilt-shift, verticals corrected, generous negative space, no people unless stated, no text.*

| Arquivo | Proporção | Briefing |
|---|---|---|
| `manifesto.webp` | 3:4 vertical | Interior silencioso com luz natural rasante: pedra, madeira, linho; estilo editorial. |
| `projeto-0X.webp` | 16:10 ou 4:5 | Fotografia real de cada obra: uma imagem de capa e 2–6 para a galeria (`gallery`). |
| `retrato.webp` | 11:14 | Retrato do arquiteto: luz natural lateral, fundo neutro (pedra/concreto/linho), roupa sóbria, olhar fora da câmera ou direto, sem pose corporativa. |
| `servico-*.webp` | 4:5 | Uma imagem por área: residência, comercial, interiores, reforma, obra. |
| `contato.webp` | 16:9 (2400 px) | Residência ao entardecer (blue hour), interiores acesos, reflexo na piscina; metade inferior esquerda escura e calma para o título. |

Exportação: WebP q80, `{nome}.webp` (2000 px para paisagem, 1200 px para retrato) + `{nome}-sm.webp` (metade da largura).
