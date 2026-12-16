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
    items: [
      {
        id: 'projeto-01',
        name: 'Residência I', // PROVISÓRIO
        location: 'Cidade, UF', // PROVISÓRIO
        year: '—', // PROVISÓRIO
        area: '— m²', // PROVISÓRIO
        category: 'Residencial',
        format: 'landscape',
        image: '/media/images/projeto-01',
        gallery: ['/media/images/projeto-01', '/media/images/servico-residencial', '/media/images/manifesto'],
        concept:
          'Texto provisório. Descreva aqui o conceito do projeto: a relação com o terreno, a orientação solar, os materiais e a forma de habitar que orientou as decisões.',
      },
      {
        id: 'projeto-02',
        name: 'Residência II', // PROVISÓRIO
        location: 'Cidade, UF',
        year: '—',
        area: '— m²',
        category: 'Residencial',
        format: 'portrait',
        image: '/media/images/projeto-02',
        gallery: ['/media/images/projeto-02', '/media/images/servico-interiores'],
        concept: 'Texto provisório. Conceito, implantação, materiais e resultado.',
      },
      {
        id: 'projeto-03',
        name: 'Casa em obra', // PROVISÓRIO
        location: 'Cidade, UF',
        year: '—',
        area: '— m²',
        category: 'Acompanhamento de obra',
        format: 'landscape',
        image: '/media/images/projeto-03',
        gallery: ['/media/images/projeto-03', '/media/images/servico-obra'],
        concept: 'Texto provisório. Conceito, implantação, materiais e resultado.',
      },
      {
        id: 'projeto-04',
        name: 'Pavilhão', // PROVISÓRIO
        location: 'Cidade, UF',
        year: '—',
        area: '— m²',
        category: 'Comercial',
        format: 'portrait',
        image: '/media/images/projeto-04',
        gallery: ['/media/images/projeto-04', '/media/images/servico-comercial'],
        concept: 'Texto provisório. Conceito, implantação, materiais e resultado.',
      },
      {
        id: 'projeto-05',
        name: 'Implantação', // PROVISÓRIO
        location: 'Cidade, UF',
        year: '—',
        area: '— m²',
        category: 'Residencial',
        format: 'wide',
        image: '/media/images/projeto-05',
        gallery: ['/media/images/projeto-05', '/media/images/projeto-01'],
        concept: 'Texto provisório. Conceito, implantação, materiais e resultado.',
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
