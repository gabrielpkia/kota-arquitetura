/**
 * ─────────────────────────────────────────────────────────────────────────
 *  ARQUIVO CENTRAL DE CONTEÚDO EDITÁVEL
 * ─────────────────────────────────────────────────────────────────────────
 *  Tudo o que aparece no site (textos, contatos, projetos, imagens) está aqui.
 *
 *  ⚠  DADOS PROVISÓRIOS
 *  Todo campo marcado com  // PROVISÓRIO  deve ser substituído por informação
 *  real fornecida pelo escritório. Nenhum projeto, registro profissional,
 *  prêmio ou depoimento foi inventado: os projetos abaixo são vagas de
 *  exemplo com pranchas provisórias (desenhos gerados), e não obras reais.
 *
 *  Enquanto `placeholderMode` for true, o site exibe um aviso discreto de
 *  "conteúdo provisório" nas seções afetadas. Mude para false ao publicar
 *  com o conteúdo definitivo.
 * ─────────────────────────────────────────────────────────────────────────
 */

export const placeholderMode = true;

export const site = {
  /** URL pública definitiva (usada em SEO, Open Graph e sitemap) */
  url: 'https://kotaarquitetura.com.br', // PROVISÓRIO — confirme o domínio definitivo
  locale: 'pt_BR',

  brand: {
    name: 'Kota',
    descriptor: 'Arquitetura',
    full: 'Kota Arquitetura',
    /** Assinaturas da marca (cartão de visita e placa de obra) */
    tagline: 'A medida exata da arquitetura.',
    taglineWork: 'Aqui se constrói com precisão.',
    taglineVision: 'Transformando visão em escala real.'
  },

  seo: {
    title: 'Kota Arquitetura — A medida exata da arquitetura',
    description:
      'Kota Arquitetura: residências autorais, arquitetura comercial, interiores e acompanhamento de obra. Do primeiro traço à realidade — transformando visão em escala real.'
  },

  contact: {
    /** Somente dígitos, com DDI + DDD. Ex.: 5511999999999 */
    whatsapp: '5562999653499',
    whatsappDisplay: '(62) 99965-3499',
    whatsappMessage: 'Olá! Gostaria de conversar sobre um novo projeto.',
    email: 'arquiteturakota@gmail.com',
    instagram: 'https://www.instagram.com/kota.arquitetura/',
    instagramHandle: '@kota.arquitetura',
    /** Cidade e endereço não constam no kit da marca. null = não exibido. */
    city: 'Itapuranga — GO' as string | null,
    address: null as string | null, // PROVISÓRIO
    /** Registro profissional CAU. Deixe null até ser fornecido: não é exibido. */
    cau: 'A334704-4' as string | null,
  },

  nav: [
    { label: 'Projetos', href: '#projetos' },
    { label: 'Escritório', href: '#escritorio' },
    { label: 'Processo', href: '#processo' },
    { label: 'Contato', href: '#contato' },
  ],

  manifesto: {
    eyebrow: 'Manifesto',
    title: ['Arquitetura começa', 'com escuta.'],
    body: [
      'Antes de qualquer linha, existe uma conversa. Sobre a rotina de quem vai morar, a luz da manhã, o silêncio que se deseja ao fim do dia.',
      'Projetamos casas que respondem a essas perguntas com precisão técnica e calma. Espaços que envelhecem bem, que acolhem e que fazem sentido no lugar onde estão.',
    ],
    signature: 'Kota Arquitetura',
    image: { src: '/media/images/manifesto', alt: 'Estar com pé-direito duplo, lareira em pedra e forro de madeira — prancha provisória' },
  },

  projects: {
    eyebrow: 'Projetos selecionados',
    title: ['Obras que contam', 'a mesma história.'],
    /** Nota discreta no cabeçalho da seção (null oculta) */
    note: 'Perspectivas de projeto' as string | null,
    /**
     * Projetos reais do escritório. Os títulos descrevem o que as imagens mostram;
     * troque por nomes oficiais quando houver. Localização, ano e área ficam ocultos
     * enquanto forem null. Imagens em /public/media/projetos ({arquivo}.webp + {arquivo}-sm.webp).
     *
     * layout.col: colunas na grade de 12 (desktop) · layout.offset: recuo vertical 0–3
     */
    items: [
      {
        id: 'residencia-dois-pavimentos',
        name: 'Residência em dois pavimentos',
        category: 'Arquitetura residencial',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '1 / span 7', offset: 0 },
        images: [
          { src: '/media/projetos/residencia-dois-pavimentos-01', w: 1024, h: 1024, alt: 'Fachada frontal da residência em dois pavimentos, com volume branco, madeira e guarda-corpo de vidro' },
          { src: '/media/projetos/residencia-dois-pavimentos-02', w: 1024, h: 1024, alt: 'Área de lazer da residência com piscina, deck e varanda em madeira' },
        ],
      },
      {
        id: 'estar-jantar',
        name: 'Estar e jantar',
        category: 'Interiores',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '9 / -1', offset: 3 },
        images: [
          { src: '/media/projetos/estar-jantar-03', w: 1280, h: 1600, alt: 'Sala de jantar com painel de madeira, quadros e pendente de globos' },
          { src: '/media/projetos/estar-jantar-02', w: 1280, h: 1600, alt: 'Sala de estar com sofá curvo, estante em madeira e cortinas de linho' },
          { src: '/media/projetos/estar-jantar-01', w: 1280, h: 1600, alt: 'Painel de TV e estante em madeira clara na sala de estar' },
        ],
      },
      {
        id: 'residencia-terrea',
        name: 'Residência térrea',
        category: 'Arquitetura residencial',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '3 / -1', offset: 0 },
        images: [
          { src: '/media/projetos/residencia-terrea-01', w: 1600, h: 900, alt: 'Residência térrea ao entardecer, com garagem coberta, brises verticais e paisagismo' },
        ],
      },
      {
        id: 'fachada-pergolado',
        name: 'Fachada com pergolado',
        category: 'Arquitetura residencial',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '1 / span 6', offset: 0 },
        images: [
          { src: '/media/projetos/fachada-pergolado-01', w: 1198, h: 896, alt: 'Fachada com pergolado de madeira e grandes esquadrias abertas para a cozinha e o estar' },
        ],
      },
      {
        id: 'quarto-bebe',
        name: 'Quarto de bebê',
        category: 'Interiores',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '8 / span 4', offset: 2 },
        images: [
          { src: '/media/projetos/quarto-bebe-01', w: 1280, h: 1600, alt: 'Quarto de bebê com boiserie azul, berço de madeira e poltrona' },
          { src: '/media/projetos/quarto-bebe-02', w: 1280, h: 1600, alt: 'Cômoda com palhinha e papel de parede xadrez no quarto de bebê' },
        ],
      },
      {
        id: 'area-gourmet',
        name: 'Área gourmet',
        category: 'Arquitetura residencial',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '1 / span 8', offset: 0 },
        images: [
          { src: '/media/projetos/area-gourmet-01', w: 1600, h: 900, alt: 'Área gourmet com forro de madeira, mesa para dez lugares e jardim' },
        ],
      },
      {
        id: 'patio-piscina',
        name: 'Pátio com piscina',
        category: 'Arquitetura residencial',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '10 / -1', offset: 2 },
        images: [
          { src: '/media/projetos/patio-piscina-01', w: 1024, h: 1280, alt: 'Pátio com piscina estreita, deck de madeira e muro de pedra' },
        ],
      },
      {
        id: 'lavabo',
        name: 'Lavabo',
        category: 'Interiores',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '2 / span 4', offset: 0 },
        images: [
          { src: '/media/projetos/lavabo-01', w: 1280, h: 1600, alt: 'Lavabo com painel de madeira, espelho redondo e bancada de pedra' },
        ],
      },
      {
        id: 'sala-tv',
        name: 'Sala de TV',
        category: 'Interiores',
        location: null as string | null,
        year: null as string | null,
        area: null as string | null,
        concept: null as string | null,
        layout: { col: '8 / span 4', offset: 2 },
        images: [
          { src: '/media/projetos/sala-tv-01', w: 1280, h: 1600, alt: 'Sala de TV com painel em madeira escura e nichos iluminados' },
        ],
      },
    ],
  },

  studio: {
    eyebrow: 'O escritório',
    title: ['Projetar é', 'cuidar do tempo', 'de quem habita.'],
    architect: {
      name: 'Marco Tullio Fonseca',
      role: 'Arquiteto e urbanista',
      /** Retrato: null exibe o painel da marca. Ex.: { src: '/media/images/retrato', alt: 'Marco Tullio Fonseca' } */
      portrait: null as { src: string; alt: string } | null,
    },
    intro:
      'A Kota é conduzida pelo arquiteto Marco Tullio Fonseca. Cada projeto parte da escuta e segue com a precisão que dá nome ao escritório: medida, detalhe e obra acompanhados do primeiro traço à entrega.',
    philosophy: [
      { title: 'Lugar', text: 'Cada projeto parte do terreno: a topografia, o sol, os ventos e a vegetação existente.' },
      { title: 'Matéria', text: 'Materiais honestos — pedra, madeira, concreto — escolhidos pela forma como envelhecem.' },
      { title: 'Precisão', text: 'Detalhamento rigoroso para que a obra execute exatamente o que foi desenhado.' },
    ],
    /** Formação e trajetória — preencher apenas com dados reais. */
    /** Vazio = seção oculta. Ex.: { year: '2015', text: 'Graduação em Arquitetura e Urbanismo — Instituição' } */
    timeline: [] as { year: string; text: string }[],
  },

  services: {
    eyebrow: 'Áreas de atuação',
    items: [
      { n: '01', title: 'Arquitetura residencial', text: 'Casas autorais em terrenos urbanos, de campo e de praia.', image: '/media/images/servico-residencial' },
      { n: '02', title: 'Arquitetura comercial', text: 'Espaços de trabalho, varejo e hospitalidade com identidade.', image: '/media/images/servico-comercial' },
      { n: '03', title: 'Design de interiores', text: 'Interiores integrados à arquitetura, do layout ao mobiliário.', image: '/media/images/servico-interiores' },
      { n: '04', title: 'Reformas e ampliações', text: 'Novas leituras para construções existentes.', image: '/media/images/servico-reformas' },
      { n: '05', title: 'Acompanhamento de obras', text: 'Presença técnica no canteiro até a entrega.', image: '/media/images/servico-obra' },
    ],
  },

  process: {
    eyebrow: 'Processo criativo',
    title: ['Aqui se constrói', 'com precisão.'],
    steps: [
      { n: '01', title: 'Conversa inicial', text: 'Escuta atenta sobre rotina, desejos, terreno, prazos e investimento.', note: 'escuta' },
      { n: '02', title: 'Estudo preliminar', text: 'Implantação, programa e primeiros volumes em croquis e modelos.', note: 'croqui' },
      { n: '03', title: 'Desenvolvimento do conceito', text: 'Materiais, luz e atmosfera definidos em perspectivas e maquetes.', note: 'volume' },
      { n: '04', title: 'Projeto executivo', text: 'Detalhamento completo e compatibilização com os projetos complementares.', note: 'detalhe' },
      { n: '05', title: 'Acompanhamento da execução', text: 'Visitas técnicas e decisões de obra lado a lado com a construtora.', note: 'obra' },
      { n: '06', title: 'Entrega', text: 'Revisão final, paisagismo, iluminação e a casa pronta para ser vivida.', note: 'lar' },
    ],
  },

  contactSection: {
    eyebrow: 'Contato',
    title: ['Vamos desenhar', 'o seu próximo espaço?'],
    cta: 'Conversar com o arquiteto',
    text: 'Conte um pouco sobre o seu projeto: o terreno, o programa, o momento. Retornamos pessoalmente.',
    image: { src: '/media/images/contato', alt: 'Residência ao entardecer com interiores iluminados — prancha provisória' },
    projectTypes: ['Residência', 'Comercial', 'Interiores', 'Reforma ou ampliação', 'Acompanhamento de obra', 'Outro'],
  },
} as const;

export type Project = (typeof site.projects.items)[number];

export const whatsappLink = (message: string = site.contact.whatsappMessage) =>
  `https://wa.me/${site.contact.whatsapp}?text=${encodeURIComponent(message)}`;
