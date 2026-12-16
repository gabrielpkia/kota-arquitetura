# Kota Arquitetura — landing page

**Conceito:** *Do primeiro traço à realidade.*
Next.js (export estático) · TypeScript · GSAP + ScrollTrigger · Lenis · Canvas.

---

## ⚠ Transparência sobre o hero

Este ambiente **não tem acesso a uma ferramenta capaz de renderizar uma animação arquitetônica fotorrealista** (Blender Cycles, Unreal Engine 5, V-Ray, Corona ou um modelo de vídeo generativo). Por isso:

- **A infraestrutura do hero está completa:** sequência de frames em canvas reproduzida por capítulos (cada gesto de rolagem toca uma etapa inteira), carregamento progressivo, cache, variantes por proporção, fallback em vídeo e em imagem estática, movimento reduzido e opção de pular a apresentação.
- **Os frames incluídos são uma prévia técnica (animatic)**, gerados por `scripts/generate-placeholders.mjs`: um desenho arquitetônico em perspectiva da **mesma residência**, com a mesma implantação, os mesmos movimentos de câmera e a mesma cronologia do roteiro (vista aérea → projeto → terreno → fundação → estrutura → acabamentos → revelação → interior). Cada frame traz o selo “Prévia técnica · animatic provisório”.
- **O animatic não é o resultado cinematográfico final.** Ele valida o sistema e serve de referência de câmera e de tempo para o estúdio de 3D. O filme definitivo entra com um único comando (veja *Substituir pelo filme definitivo*).
- As imagens das seções também são **pranchas provisórias** (desenhos gerados), marcadas como “Imagem provisória”.

O vídeo de referência foi analisado: aérea → linhas brancas de desenho → terreno vazio com poeira → concretagem noturna com bombas → estrutura → acabamentos ao entardecer → casa iluminada → interior. A interface segue o mesmo ritmo, com tipografia serifada, uma palavra manuscrita por cena (“do conceito…”, “à fundação”, “ao lar”), um texto curto e um indicador fino de progresso. A identidade é original.

---

## Identidade Kota (aplicada a partir do kit da marca)

Fonte: pasta do Google Drive com o kit da marca (logo, cartão, timbrado, placa, pasta, brindes).

| Elemento | Origem | Aplicação no site |
|---|---|---|
| Logotipo | `LOGO/PDF` — vetores oficiais | `src/components/ui/KotaLogo.tsx`: assinatura original (rodapé), horizontal (header) e símbolo (favicon). Original em `docs/marca/`. |
| Vermelho Kota `#E5361F` / `#B51E18` | Símbolo K | Único acento cromático, usado com moderação: linha de progresso do hero, fio das legendas de seção, foco do teclado e selos. |
| Grafite `#202020` | Wordmark, cartão, pasta | Fundos escuros (já próximos de `#151514`). |
| Linhas diagonais (chevron) | Timbrado e cartão | Fundo do rodapé, com 7% de opacidade. |
| Tipografia técnica | Cartão e placa | Barlow (grotesca de desenho técnico) para textos e navegação. A serifada editorial continua nos títulos, como no briefing. |
| “A medida exata da arquitetura.” | Cartão | Rodapé e SEO. |
| “Aqui se constrói com precisão.” | Placa de obra | Título da seção Processo. |
| “Transformando visão em escala real.” | Placa de obra | Rodapé e meta description. |
| WhatsApp (62) 99965-3499 · @kota.arquitetura · arquiteturakota@gmail.com | Cartão | `site.ts` → header, contato, rodapé, JSON-LD. |

> A assinatura **horizontal** (K à esquerda do wordmark) foi derivada para caber no header. Confirme com o designer da marca. Se não for aprovada, troque `variant="horizontal"` por `"stacked"` ou `"symbol"` em `Header.tsx`.

### Ainda não fornecido (não foi inventado)

- Retrato, biografia, formação e trajetória do arquiteto. Sem retrato (`portrait: null`), a seção mostra um painel da marca. Com a trajetória vazia (`timeline: []`), a linha do tempo fica oculta.
- Endereço completo (oculto enquanto `address: null`).

Já informados pelo cliente: arquiteto **Marco Tullio Fonseca**, **CAU A334704-4**, **Itapuranga — GO**.
- Nomes oficiais, locais, anos, áreas e textos de conceito dos projetos.
- Domínio definitivo (`site.url`).

## Instalação

```bash
npm install
npm run dev          # http://localhost:3000
npm run build        # gera o site estático em /out
npm start            # serve /out localmente
```

Node 20+ (testado com Node 22).

## Estrutura

```
arquitetura/
├── netlify.toml                      # build, publish=out, cache de mídia
├── next.config.mjs                   # output: 'export'
├── public/
│   ├── favicon.svg
│   └── media/
│       ├── hero/
│       │   ├── desktop/   (16:9 · 1920×1080)
│       │   ├── tablet/    (4:3  · 1440×1080)
│       │   └── mobile/    (9:16 · 1080×1920)
│       │       ├── manifest.json
│       │       ├── frame_0001.webp … frame_0180.webp   (+ .avif opcional)
│       │       ├── poster.webp                          (fallback estático)
│       │       └── hero.webm / hero.mp4                 (opcional)
│       └── images/   {nome}.webp + {nome}-sm.webp       (seções)
├── scripts/
│   ├── video-to-frames.sh            # filme → frames (3 proporções) + manifesto
│   ├── build-manifest.mjs            # (re)gera manifest.json a partir dos arquivos
│   ├── generate-placeholders.mjs     # animatic + pranchas provisórias
│   └── fonts/                        # fontes usadas só pelo gerador
├── docs/
│   └── PROMPTS.md                    # prompts e especificações de produção
└── src/
    ├── app/        layout.tsx · page.tsx · globals.css · robots.ts · sitemap.ts
    ├── config/
    │   ├── site.ts                   # ★ conteúdo editável (textos, contatos, projetos)
    │   ├── hero-scenes.json          # ★ roteiro: % de cada cena + textos
    │   └── hero.ts                   # parâmetros técnicos do hero
    ├── lib/
    │   ├── hero/FrameSequence.ts     # motor de reprodução (canvas)
    │   └── motion.ts                 # GSAP, ScrollTrigger, Lenis
    └── components/
        ├── hero/CinematicHero.tsx    # componente independente do hero
        ├── layout/                   # Header, Footer
        ├── sections/                 # Manifesto, Projects, ProjectDialog, Studio,
        │                             # Services, Process, ProcessDrawing, Contact
        ├── motion/                   # SmoothScroll, Motion, RevealLines, Cursor
        └── ui/                       # Img, Logo, Provisional
```

---

## Conteúdo editável

Tudo fica em **`src/config/site.ts`**. Os campos provisórios estão marcados com `// PROVISÓRIO`.

- Nome do escritório, contatos, WhatsApp (somente dígitos com DDI e DDD), e-mail, Instagram, cidade.
- **CAU:** `cau: null` não exibe nada. Preencha só com o registro real.
- **Projetos:** 9 projetos reais do escritório (13 imagens em `public/media/projetos/`), agrupados por obra quando a identificação foi possível (a residência em dois pavimentos e a área da piscina foram confirmadas pelas pranchas técnicas). Os títulos descrevem o que as imagens mostram. Localização, ano, área e conceito ficam ocultos enquanto forem `null`; preencha só com dados reais. `layout.col` e `layout.offset` controlam a posição de cada projeto na grade editorial.
- **Galeria:** clique num projeto para abrir a galeria em tela cheia. As imagens aparecem inteiras, sem recorte. Navegue pelas setas do teclado, pelos botões, pelas miniaturas ou arrastando para o lado no celular. Esc fecha.
- `placeholderMode = true` exibe os selos “Conteúdo provisório”. Mude para `false` ao publicar o conteúdo real.

### Roteiro do hero — `src/config/hero-scenes.json`

| # | Cena | Início | Fim | Título |
|---|------|-------:|----:|--------|
| 01 | A visão | 0 % | 10 % | Antes de existir, / tudo começa com um traço. |
| 02 | O projeto | 10 % | 23 % | A precisão / de uma ideia. |
| 03 | O terreno | 23 % | 35 % | Do papel / ao terreno. |
| 04 | A fundação | 35 % | 50 % | Uma base / para o futuro. |
| 05 | A estrutura | 50 % | 67 % | A forma / ganha vida. |
| 06 | Os acabamentos | 67 % | 82 % | Cada detalhe / tem um propósito. |
| 07 | A revelação | 82 % | 95 % | Da primeira linha / à última luz. |
| 08 | A imersão | 95 % | 100 % | — (transição para o manifesto) |

Cada cena tem `title` (linhas definidas à mão, sem quebra automática), `script` (palavra manuscrita), `body`, `note` (anotação manuscrita do arquiteto) e `subtitle`.
`start`/`end` definem o trecho do filme de cada capítulo. A velocidade de reprodução fica em `heroConfig.chapters` (`src/config/hero.ts`). (`scrollLengthVh` não é mais usado pelo site, só pelo gerador da prévia.)

> Se o filme definitivo tiver outro tempo por cena, ajuste `start`/`end` aqui. O texto acompanha o filme automaticamente.

---

## Substituir pelo filme definitivo

### 1. Produção

Veja **`docs/PROMPTS.md`**: prompt mestre, decupagem com tempos, especificações de câmera e de entrega, prompts para as três proporções e para as fotografias das seções.

Entrega ideal: **um master por proporção** (16:9, 4:3 e 9:16), cada um com enquadramento próprio, ProRes ou PNG, 24 fps, 12 a 18 s, sem texto, com o canto inferior esquerdo limpo.

### 2. Conversão

```bash
bash scripts/video-to-frames.sh \
  --desktop ~/renders/hero-16x9.mov \
  --tablet  ~/renders/hero-4x3.mov \
  --mobile  ~/renders/hero-9x16.mov \
  --frames 360 --avif --video
```

- Gera `frame_0001.webp …` (e `.avif` com `--avif`), `poster.webp`, `manifest.json` e, com `--video`, `hero.webm`/`hero.mp4` com todos os quadros-chave, para o modo vídeo.
- Com apenas `--desktop`, tablet e mobile são recortados pelo ponto focal (`--focal-x 0.58`). Funciona, mas um render vertical próprio é muito superior.
- Frames recomendados: **300–450** no desktop. Comece com 360. Medido no animatic: cerca de 50 KB por frame em WebP q78. Fotografia real em AVIF fica tipicamente entre 60 e 120 KB por frame em 1080p.

### 3. Convenção de nomes

```
public/media/hero/{desktop|tablet|mobile}/frame_{0001..N}.{webp|avif}
public/media/hero/{variante}/poster.webp
public/media/hero/{variante}/manifest.json
public/media/hero/{variante}/hero.webm | hero.mp4        (opcional)
public/media/images/{nome}.webp  +  {nome}-sm.webp (metade da largura)
```

`frame_0001.webp` é **obrigatório** em cada variante: é o primeiro quadro em HTML (LCP) e o fallback universal.

### 4. Publicar

`npm run build`. O manifesto passa a `placeholder: false` e os selos dos frames somem, porque vinham do animatic.

### Imagens das seções

Substitua os arquivos em `public/media/images/` mantendo os nomes, ou altere os caminhos em `site.ts`. Exporte duas larguras: `{nome}.webp` (2000 px para paisagem, 1200 px para retrato) e `{nome}-sm.webp` (metade).

---

## Como o hero funciona

`CinematicHero` → `FrameSequence` (src/lib/hero/FrameSequence.ts)

### Reprodução por capítulos (Step-Based Scroll Animation)

- O hero ocupa uma tela (100svh). Enquanto ele está no topo, a página não rola: **cada gesto intencional toca o capítulo seguinte inteiro**, sozinho, em velocidade constante (`duração = extensão do capítulo × filmSeconds`, com arranque e pouso suaves). Rolar para cima toca o capítulo anterior em sentido inverso.
- **Gestos:** roda do mouse, trackpad (a inércia é absorvida: um gesto longo vale uma etapa, e um gesto novo sobre a inércia é reconhecido), toque (deslizar ≥ 36 px) e teclado (↓ ↑ PageDown PageUp Espaço).
- Durante a reprodução, novos gestos são ignorados: não há saltos nem interrupções.
- O capítulo 1 toca automaticamente assim que o primeiro quadro aparece.
- **Ao fim do 8º capítulo** a inércia do último gesto é absorvida e a rolagem da página é devolvida. O gesto seguinte rola a página normalmente. De volta ao topo, um gesto para cima reabre o filme em sentido inverso.
- **Pré-carregamento:** os frames do capítulo seguinte, do anterior e do próximo depois dele têm prioridade. Antes de tocar, o hero espera até 0,7 s pelos frames do trecho e então toca de qualquer forma.
- **Nunca prende o visitante:** “Pular apresentação”, os links do menu, a barra de rolagem e as âncoras liberam a página. Um vigia conclui à força um capítulo que não termine. Se os frames falharem, os capítulos seguem com a imagem estática. Sem JavaScript, o hero é só uma tela e a página rola normalmente.

1. **Variante por proporção:** largura/altura ≥ 1,45 → desktop; ≥ 0,85 → tablet; abaixo disso → mobile. É reavaliada ao redimensionar ou girar a tela.
2. **Primeiro quadro em HTML** (`<picture>` + `<link rel="preload">` por proporção), visível antes do JavaScript, sem layout shift.
3. **Carregamento progressivo:** frame 0 → último → vizinhança do quadro atual → capítulos vizinhos → passada grossa → fina (32, 16, 8, 4, 2, 1).
4. **Cache limitado** pela memória do aparelho (480/200/90 frames). Os mais distantes são descartados (`ImageBitmap.close()`).
5. **Sem flashes:** se o quadro exato não chegou, desenha o mais próximo já decodificado, e o canvas nunca é limpo.
6. **Um único rAF** (ticker do GSAP + Lenis), pausa fora da tela.
7. **DPR controlado** (máx. 2; 1 em aparelhos fracos), sem alocar mais pixels do que a fonte oferece.
8. **Conexão lenta / economia de dados:** carrega 1 a cada 3 frames.
9. **Fallbacks:** sem manifesto → vídeo (`currentTime`) → poster estático.
10. **`prefers-reduced-motion`:** os capítulos trocam sem animação (corte direto para o quadro final de cada etapa).
11. **Pular apresentação** leva direto ao manifesto. Há também o link de acessibilidade “Pular para o conteúdo”.

Parâmetros em `src/config/hero.ts`.

---

## Publicação no GitHub Pages (atual)

O site está em **https://gabrielpkia.github.io/kota-arquitetura/**. A cada `git push` na branch `main`, o workflow `.github/workflows/pages.yml` monta o site com `NEXT_PUBLIC_BASE_PATH=/kota-arquitetura` e publica sozinho (Settings → Pages → Source: GitHub Actions). O formulário de contato só envia mensagens na Netlify; no GitHub Pages use o WhatsApp.

---

## Publicação na Netlify

**Opção A — Git (recomendado)**
1. Suba o projeto para um repositório (GitHub/GitLab/Bitbucket).
2. Netlify → *Add new site* → *Import an existing project* → selecione o repositório.
3. As configurações vêm do `netlify.toml`: build `npm run build`, publish `out`, Node 22.
4. *Deploy*. O formulário **contato** aparece em *Forms*: ative as notificações por e-mail.

**Opção B — arrastar e soltar**
1. `npm run build`
2. Arraste a pasta **`out/`** (ou o `site-estatico.zip`) para <https://app.netlify.com/drop>.

Depois de publicar: atualize `site.url` em `site.ts` com o domínio real (canonical, Open Graph e sitemap) e faça o build de novo.

---

## Revisão crítica (diretor de criação)

| Pergunta | Avaliação | O que foi feito |
|---|---|---|
| Primeira impressão memorável? | Sim na estrutura. O impacto total depende do filme definitivo. | Primeiro quadro instantâneo, aérea com plano colorido que vira desenho técnico, palavra manuscrita como assinatura. |
| Arquitetura protagonista? | Sim | Interface mínima, scrim só no canto do texto, lens shift desloca a casa para a direita, longe dos títulos. |
| Exclusividade? | Sim | Paleta contida, muito espaço negativo, nenhum botão grande, CTA tipográfico. |
| Tipografia profissional? | Sim | Cormorant Garamond 300 em escala de display, Inter Tight em corpo e navegação, Caveat apenas em momentos pontuais. Quebras de linha desenhadas à mão. |
| Espaçamentos equilibrados? | Sim | Grid de 12 colunas, margens fluidas (`clamp`), composições assimétricas por seção. |
| Continuidade cinematográfica? | No animatic, sim | Uma única geometria e uma câmera contínua (Catmull-Rom), luz da manhã → noite → golden hour → blue hour. A saída do hero usa parallax e escurecimento, sem corte. |
| Aparência de template? | Corrigido | Sem cards, sem ícones, sem glassmorphism, sem WhatsApp flutuante. Os projetos são uma composição editorial alternada. |
| Mobile com o mesmo cuidado? | Sim | Frames 9:16 com câmera própria (a aérea gira o eixo longo da casa para a vertical), menu tipográfico em tela cheia, serviços em acordeão com imagem, processo com desenho fixo no topo. |
| Transições naturais? | Sim | Máscaras de linha, clip-path nas fotos, curvas `expo.out`, movimento reduzido respeitado. |
| Portfólio de estúdio internacional? | **Depois do filme e das fotografias reais.** | A experiência, o código e a direção estão prontos. As pranchas provisórias precisam ser substituídas por fotografia de arquitetura de verdade. |

Problemas encontrados na revisão e corrigidos: painel do menu mobile visível (atributo `hidden` sobrescrito pelo CSS); máscaras fotográficas que não abriam (o IntersectionObserver do Chromium ignora alvos com `clip-path` fechado, e agora observa o elemento pai); títulos de duas linhas quebrando em três; final da imersão visualmente confuso; retângulo do gramado aparecendo na aérea; frames pesados demais (de 150 KB para cerca de 50 KB); retrato provisório que mostrava arquitetura (agora uma moldura vazia, honesta).
