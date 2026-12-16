# Guia prático: gerar o vídeo da abertura com IA

O vídeo não é gerado de uma vez. As ferramentas de IA fazem trechos curtos e mudam a casa de um trecho para o outro. O método abaixo mantém a **mesma casa** do início ao fim:

1. **Gerar 8 imagens fixas** (uma por cena), sempre partindo da mesma casa.
2. **Animar a passagem de uma imagem para a seguinte** numa ferramenta de vídeo que aceite *quadro inicial e quadro final* (start frame / end frame).
3. **Enviar os trechos** para o Claude, que junta, ajusta o tempo e coloca no site.

Comece só pela versão **16:9 (computador)**. Enquanto não houver versões próprias para celular e tablet, elas podem ser recortadas do 16:9 provisoriamente.

---

## Etapa 1 — As 8 imagens (ferramenta de imagem)

Use uma ferramenta de imagem que aceite **imagem de referência** (ChatGPT, Gemini, Midjourney, Flux etc.). Formato **16:9**, maior resolução disponível.

**Regra de ouro:** gere primeiro a imagem **K7** (casa pronta). Escolha a melhor. Depois gere todas as outras **anexando a K7 como referência** e começando o prompt com:

> `Use the attached image as the exact reference. Keep the SAME house, SAME architecture, SAME materials, SAME site and trees. Only change what is described:`

### Descrição da casa (cole junto em todas)

```
Contemporary Brazilian luxury residence on a gently sloping plot with mature trees and distant hills.
Warm natural-stone plinth 35 m long; double-height fully glazed living pavilion with a pivot door;
glazed ground-floor wing with linen curtains; exposed board-formed concrete upper volume cantilevering
8 m to the east, wrapped in vertical natural-timber brise-soleil; razor-thin roof slabs with deep eaves;
ultra-thin black window frames; 20x4 m rectangular pool in front; timber deck; tropical landscaping.
Ultra-photorealistic architectural photography, natural light, no text, no logos, no people in focus.
Keep the lower-left area of the image calm and uncluttered.
```

### Prompts de cada imagem

| Imagem | Cena | Prompt (depois da regra de ouro + descrição) |
|---|---|---|
| **K7** (faça primeiro) | 07 A revelação | `Eye-level two-point perspective photograph of the finished house at golden hour, warm interior lights on, pool reflection, magazine cover quality.` |
| K1 | 01 A visão | `Perfectly vertical top-down drone photograph of the same finished house, early morning, long soft shadows, tree canopies around.` |
| K3 | 03 O terreno | `Elevated three-quarter front view of the same site BEFORE construction: empty graded land, yellow excavators and dump trucks working, survey crew, fine dust, daylight. No building yet.` |
| K4 | 04 A fundação | `Same elevated view at night: stone plinth and foundations being built, rebar, formwork, concrete pump truck pouring, construction floodlights. Only foundations, no walls.` |
| K5 | 05 A estrutura | `Same elevated view at sunrise: the raw concrete structure of the house is complete including the 8 m cantilever, scaffolding around it, no glass, no timber yet.` |
| K6 | 06 Os acabamentos | `Same elevated view late afternoon: glass panels and timber brise being installed, pool being filled with water, workers planting palm trees, a few machines leaving.` |
| K8 | 08 A imersão | `Interior of the same house: double-height living room seen from the open pivot door, stone fireplace, timber slatted ceiling, sculptural furniture, garden view, warm evening light.` |

**K2 (linhas brancas) não precisa ser gerada:** o Claude faz essa passagem a partir da K1, transformando a foto em desenho técnico de linhas brancas.

Antes de seguir, confira as 8 imagens lado a lado: a casa precisa ser a mesma (mesmo balanço, mesma piscina, mesmas janelas). Refaça a que destoar.

---

## Etapa 2 — Animar as passagens (ferramenta de vídeo)

Use uma ferramenta de vídeo com **start frame + end frame** (Kling, Runway, Google Veo, Luma etc.). Em cada trecho, envie a imagem inicial e a final, formato 16:9, a maior qualidade disponível, de 5 a 10 segundos (o Claude acelera depois).

Cole em todos os trechos, no fim do prompt:

```
Photorealistic, smooth stabilized camera, physically plausible construction, same house and site,
no morphing, no text, no logos, no camera shake, no sudden cuts.
```

| Trecho | Início → fim | Prompt do movimento |
|---|---|---|
| T1 | K1 → K3 | `The drone descends slowly from a top-down view to an elevated three-quarter view while the finished house disappears and the site becomes an empty construction site with excavators working.` |
| T2 | K3 → K4 | `Time-lapse: excavation turns into foundations; day turns to night; floodlights switch on; concrete is poured.` |
| T3 | K4 → K5 | `Time-lapse: the concrete structure rises floor by floor, scaffolding appears; night turns into sunrise. Slow lateral camera orbit.` |
| T4 | K5 → K6 | `Time-lapse: glass and timber brise are installed, scaffolding is removed, the pool fills with water, gardens are planted.` |
| T5 | K6 → K7 | `The camera glides down to eye level in front of the finished house; golden hour light, interior lights turn on, gentle ripples in the pool.` |
| T6 | K7 → K8 | `Slow dolly forward through the open pivot door into the double-height living room, ending on a calm interior composition.` |

Se a casa "derreter" ou mudar no meio de um trecho, gere de novo (é normal precisar de 2 a 5 tentativas por trecho).

---

## Etapa 3 — Enviar para o Claude

Mande nesta conversa:

- As **imagens K1 a K8** (para a passagem das linhas brancas e para a imagem estática do site).
- Os **trechos T1 a T6** em MP4, na melhor qualidade que a ferramenta exportar.

O Claude junta tudo, cria a cena das linhas, sincroniza os tempos com as 8 cenas do site, gera as versões de computador, tablet e celular, e entrega o site atualizado.

Depois, se quiser a melhor versão no celular, repita as etapas em **9:16** (casa na metade de cima, parte de baixo calma para os textos).
