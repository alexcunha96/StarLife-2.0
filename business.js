"use strict";

/* =========================================
   STARLIFE · OPERAÇÕES INTERATIVAS DE EMPRESAS & GRUPOS (HOLDINGS)
   Menu dedicado para cada setor (Stand de Automóveis, Restauração,
   Imobiliária, Tech, Hotel, Clínica, Fábrica, etc.), compradores graduais,
   retomas, garantias, preços, automação pela equipa e Grupos de Empresas.
========================================= */

let activeBusinessConsoleId = null;
let activeBusinessConsoleTab = "ops";
let activeBusinessStockView = "park";
let activeBusinessManageView = "rules";

/* =========================================
   PROFISSÃO "EMPRESÁRIO" NO PERFIL & INFO
========================================= */

function getPlayerProfessionDisplay(player, emptyLabel = "Sem profissão") {
  if (!player) return emptyLabel;
  const bizList = Array.isArray(game?.businesses) ? game.businesses : [];
  const groups = Array.isArray(game?.businessGroups) ? game.businessGroups : [];
  const baseJob = player.job
    ? `${player.job}${player.employer ? ` (${player.employer})` : ""}`
    : "";

  if (bizList.length === 0) {
    return baseJob || emptyLabel;
  }

  const title = player.sex === "Feminino" ? "Empresária" : "Empresário";
  let bizTag = "";
  if (groups.length > 0) {
    const mainGroup = groups[0];
    bizTag = `${title} · CEO ${mainGroup.name} (${bizList.length} ${bizList.length === 1 ? "empresa" : "empresas"})`;
  } else if (bizList.length === 1) {
    bizTag = `${title} (${bizList[0].name})`;
  } else {
    bizTag = `${title} (${bizList.length} empresas)`;
  }

  if (baseJob) {
    return `${baseJob} · ${bizTag}`;
  }
  return bizTag;
}

/* =========================================
   CONFIGURAÇÃO INTERATIVA POR SETOR (13 SETORES)
========================================= */

const BUSINESS_SECTOR_CONFIG = {
  dealership: {
    mode: "dealership",
    tabLabel: "🅿️ Parque",
    shortLabel: "Parque",
    staffActionLabel: "👷 +Vendedor",
    stockTitle: "🅿️ Parque do Stand (Em Exposição)",
    supplierTitle: "🔨 Leilão & Fornecedores de Viaturas",
    buyersTitle: "🤝 Compradores no Stand",
    unitLabel: "viatura",
    prepLabel: "🔧 Revisão & Detailing",
    policyLabel: "🛡️ Garantia Incluída",
    policyTiers: [
      { id: 0, label: "Sem Garantia", costPct: 0, priceMult: 0.94, repBonus: -2, desc: "Venda no estado atual (compradores oferecem menos)." },
      { id: 1, label: "12 Meses", costPct: 0.03, priceMult: 1.02, repBonus: 2, desc: "Garantia legal base — equilíbrio ideal de confiança." },
      { id: 2, label: "24 Meses Plus", costPct: 0.055, priceMult: 1.09, repBonus: 5, desc: "Atrai compradores dispostos a pagar acima da média." },
      { id: 3, label: "36 Meses VIP", costPct: 0.085, priceMult: 1.15, repBonus: 8, desc: "Assistência premium e máxima valorização do stand." }
    ],
    perkLabel: "🔄 Aceitar Retomas de Viaturas",
    perkDesc: "Clientes podem entregar o carro usado deles como parte do pagamento; entra logo no teu parque para revenderes!",
    supportsTradeIn: true,
    items: [] // Gerado dinamicamente a partir de availableCars & availableBikes
  },
  cafe: {
    mode: "catalog",
    tabLabel: "☕ Stock",
    shortLabel: "Stock",
    staffActionLabel: "👷 +Barista",
    stockTitle: "☕ Ementa & Stock Diário",
    supplierTitle: "📦 Fornecedores de Pastelaria & Café",
    buyersTitle: "🧾 Encomendas & Clientes Especiais",
    unitLabel: "lote",
    prepLabel: "✨ Melhorar Receita",
    policyLabel: "⭐ Padrão de Qualidade",
    policyTiers: [
      { id: 0, label: "Económico", costPct: 0, priceMult: 0.95, repBonus: -1, desc: "Ingredientes simples e preço acessível." },
      { id: 1, label: "Artesanal", costPct: 0.03, priceMult: 1.03, repBonus: 2, desc: "Produção fresca do dia com boa margem." },
      { id: 2, label: "Especialidade", costPct: 0.06, priceMult: 1.10, repBonus: 5, desc: "Grãos selecionados e pastelaria de autor." },
      { id: 3, label: "Gourmet VIP", costPct: 0.09, priceMult: 1.17, repBonus: 8, desc: "Referência da cidade em brunch e doçaria." }
    ],
    perkLabel: "🛵 Entregas & Catering Local",
    perkDesc: "Aceita encomendas de pequenos-almoços e eventos para escritórios vizinhos.",
    items: [
      { tplId: "cafe_espresso", icon: "☕", name: "Lote Café de Especialidade", category: "Bebidas", cost: 140, basePrice: 310, qty: 20 },
      { tplId: "cafe_nata", icon: "🥧", name: "Fornada Pastéis de Nata", category: "Pastelaria", cost: 180, basePrice: 390, qty: 25 },
      { tplId: "cafe_brunch", icon: "🥐", name: "Menus Brunch Completo", category: "Brunch", cost: 340, basePrice: 680, qty: 14 },
      { tplId: "cafe_cake", icon: "🎂", name: "Bolos Artesanais de Festa", category: "Encomendas", cost: 420, basePrice: 860, qty: 8 },
      { tplId: "cafe_juice", icon: "🍊", name: "Sumos Naturais & Smoothies", category: "Bebidas", cost: 190, basePrice: 410, qty: 18 },
      { tplId: "cafe_catering", icon: "🧺", name: "Pack Coffee-Break Empresas", category: "Eventos", cost: 520, basePrice: 1080, qty: 6 }
    ]
  },
  restaurant: {
    mode: "catalog",
    tabLabel: "🍽️ Stock",
    shortLabel: "Stock",
    staffActionLabel: "👷 +Cozinheiro",
    stockTitle: "🍽️ Carta, Adega & Stock de Cozinha",
    supplierTitle: "🥩 Mercado & Produtores Gastronómicos",
    buyersTitle: "🥂 Reservas de Grupos & Eventos",
    unitLabel: "serviço",
    prepLabel: "👨‍🍳 Prato de Assinatura",
    policyLabel: "🍷 Nível de Serviço",
    policyTiers: [
      { id: 0, label: "Bistrô Rápido", costPct: 0, priceMult: 0.95, repBonus: 0, desc: "Rotação rápida de mesas e preço competitivo." },
      { id: 1, label: "Tradicional", costPct: 0.035, priceMult: 1.03, repBonus: 3, desc: "Boa cozinha e serviço atento ao cliente." },
      { id: 2, label: "Fine Dining", costPct: 0.065, priceMult: 1.12, repBonus: 6, desc: "Harmonização de vinhos e clientes de alto ticket." },
      { id: 3, label: "Estrela Michelin", costPct: 0.10, priceMult: 1.20, repBonus: 10, desc: "Prestígio máximo e menus de degustação exclusivos." }
    ],
    perkLabel: "🎉 Aceitar Jantares Privados & Eventos",
    perkDesc: "Permite reservas de aniversários, casamentos e jantares corporativos de alto valor.",
    items: [
      { tplId: "rest_exec", icon: "🍲", name: "Menus Executivos de Almoço", category: "Diário", cost: 450, basePrice: 890, qty: 16 },
      { tplId: "rest_fish", icon: "🐟", name: "Peixe Fresco & Marisco da Costa", category: "Gastronomia", cost: 780, basePrice: 1520, qty: 12 },
      { tplId: "rest_steak", icon: "🥩", name: "Carne Maturada Premium", category: "Grelha", cost: 860, basePrice: 1690, qty: 12 },
      { tplId: "rest_wine", icon: "🍷", name: "Seleção de Vinhos Reserva", category: "Adega", cost: 640, basePrice: 1320, qty: 14 },
      { tplId: "rest_tasting", icon: "✨", name: "Menu Degustação do Chef", category: "Premium", cost: 1150, basePrice: 2350, qty: 8 },
      { tplId: "rest_cocktail", icon: "🍸", name: "Carta de Cocktails de Autor", category: "Bar", cost: 420, basePrice: 920, qty: 18 }
    ]
  },
  retail: {
    mode: "catalog",
    tabLabel: "🛒 Stock",
    shortLabel: "Stock",
    staffActionLabel: "👷 +Operador",
    stockTitle: "🛒 Prateleiras & Stock da Loja",
    supplierTitle: "🚛 Armazenistas & Distribuidores",
    buyersTitle: "🛍️ Pedidos & Encomendas de Clientes",
    unitLabel: "lote",
    prepLabel: "🏷️ Destaque de Montra",
    policyLabel: "🔄 Política de Trocas & Garantia",
    policyTiers: [
      { id: 0, label: "Troca 7 Dias", costPct: 0, priceMult: 0.96, repBonus: 0, desc: "Sem custos extra mas menor fidelização." },
      { id: 1, label: "Troca 30 Dias", costPct: 0.025, priceMult: 1.03, repBonus: 2, desc: "Padrão de retalho confiável." },
      { id: 2, label: "Garantia Alargada", costPct: 0.05, priceMult: 1.09, repBonus: 5, desc: "Aumenta confiança em artigos de valor." },
      { id: 3, label: "Satisfação Total", costPct: 0.08, priceMult: 1.15, repBonus: 8, desc: "Troca imediata sem burocracia — clientes pagam mais." }
    ],
    perkLabel: "📦 Encomendas por Grosso a Vizinhos",
    perkDesc: "Permite vendas em lote a cafés, escritórios e clientes regulares.",
    items: [
      { tplId: "ret_fresh", icon: "🥬", name: "Cabaz de Frescos & Fruta Local", category: "Alimentar", cost: 320, basePrice: 620, qty: 18 },
      { tplId: "ret_gourmet", icon: "🧀", name: "Mercearia Gourmet & Queijos", category: "Gourmet", cost: 520, basePrice: 1020, qty: 14 },
      { tplId: "ret_drinks", icon: "🧃", name: "Palete de Bebidas & Cervejas", category: "Bebidas", cost: 460, basePrice: 880, qty: 16 },
      { tplId: "ret_home", icon: "🕯️", name: "Artigos de Casa & Decoração", category: "Casa", cost: 640, basePrice: 1280, qty: 10 },
      { tplId: "ret_tech", icon: "🎧", name: "Acessórios Tech & Gadgets", category: "Eletrónica", cost: 790, basePrice: 1560, qty: 9 },
      { tplId: "ret_baskets", icon: "🎁", name: "Cabazes Oferta Corporativos", category: "Empresas", cost: 920, basePrice: 1840, qty: 6 }
    ]
  },
  gym_biz: {
    mode: "service",
    tabLabel: "📋 Planos",
    shortLabel: "Planos",
    staffActionLabel: "👷 +Treinador/PT",
    stockTitle: "💪 Planos, Modalidades & Tarifário",
    supplierTitle: "",
    buyersTitle: "📝 Pedidos de Inscrição & Contratos",
    unitLabel: "plano",
    prepLabel: "⚡ Modernizar Espaço",
    policyLabel: "📋 Política de Fidelização",
    policyTiers: [
      { id: 0, label: "Livre-Trânsito Base", costPct: 0, priceMult: 0.95, repBonus: 0, desc: "Acesso simples sem acompanhamento." },
      { id: 1, label: "Avaliação Incluída", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Plano de treino inicial incluído." },
      { id: 2, label: "Coaching & Nutrição", costPct: 0.06, priceMult: 1.11, repBonus: 6, desc: "Retenção alta e mensalidades valorizadas." },
      { id: 3, label: "Clube VIP All-Inclusive", costPct: 0.09, priceMult: 1.18, repBonus: 9, desc: "Spa, toalhas, PT e estacionamento." }
    ],
    perkLabel: "🏢 Protocolos com Empresas Locais",
    perkDesc: "Recebe pacotes de inscrições coletivas para equipas de empresas.",
    items: [
      { tplId: "gym_basic", icon: "🏋️", name: "Subscrição Musculação Anual", category: "Mensalidades", opCost: 520, basePrice: 920 },
      { tplId: "gym_cross", icon: "🔥", name: "Turmas CrossFit & Funcional", category: "Aulas", opCost: 790, basePrice: 1380 },
      { tplId: "gym_pilates", icon: "🧘", name: "Estúdio Pilates & Yoga", category: "Bem-estar", opCost: 720, basePrice: 1290 },
      { tplId: "gym_pt", icon: "🥇", name: "Pacote Personal Training 1-a-1", category: "Premium", opCost: 1080, basePrice: 1850 },
      { tplId: "gym_spa", icon: "🧖", name: "Acesso Spa, Sauna & Recuperação", category: "Luxo", opCost: 1320, basePrice: 2240 },
      { tplId: "gym_corp", icon: "🏢", name: "Plano Bem-Estar Corporativo", category: "Empresas", opCost: 1780, basePrice: 3150 }
    ]
  },
  tech_saas: {
    mode: "service",
    tabLabel: "💻 Produtos",
    shortLabel: "Produtos",
    staffActionLabel: "👷 +Engenheiro",
    stockTitle: "💻 Software, Licenças & Planos SaaS",
    supplierTitle: "",
    buyersTitle: "🤝 Propostas de Clientes B2B",
    unitLabel: "licença",
    prepLabel: "⚙️ Otimizar Versão v2",
    policyLabel: "🛡️ SLA & Garantia de Uptime",
    policyTiers: [
      { id: 0, label: "Suporte Email", costPct: 0, priceMult: 0.94, repBonus: -1, desc: "Sem SLA garantido." },
      { id: 1, label: "SLA 99.5%", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Suporte útil em horário comercial." },
      { id: 2, label: "SLA 99.9% + 24/7", costPct: 0.06, priceMult: 1.12, repBonus: 6, desc: "Essencial para contratos médios e grandes." },
      { id: 3, label: "Enterprise Dedicado", costPct: 0.095, priceMult: 1.21, repBonus: 9, desc: "Gestor técnico dedicado e auditoria de segurança." }
    ],
    perkLabel: "🔌 Integrações Personalizadas",
    perkDesc: "Permite negociar projetos à medida com margens muito superiores.",
    items: [
      { tplId: "tech_app", icon: "📱", name: "Licença App Mobile Comercial", category: "Mobile", opCost: 1120, basePrice: 2950 },
      { tplId: "tech_crm", icon: "📊", name: "Plataforma CRM Cloud", category: "SaaS", opCost: 1480, basePrice: 3900 },
      { tplId: "tech_ai", icon: "🤖", name: "Módulo Automação & IA", category: "IA", opCost: 2150, basePrice: 5600 },
      { tplId: "tech_sec", icon: "🔐", name: "Suite Cibersegurança", category: "Segurança", opCost: 1780, basePrice: 4650 },
      { tplId: "tech_api", icon: "⚡", name: "API Pagamentos Enterprise", category: "Infra", opCost: 2480, basePrice: 6500 },
      { tplId: "tech_erp", icon: "🏛️", name: "ERP Completo Multi-Empresa", category: "Enterprise", opCost: 3500, basePrice: 8900 }
    ]
  },
  ecommerce: {
    mode: "catalog",
    tabLabel: "🛍️ Stock",
    shortLabel: "Stock",
    staffActionLabel: "👷 +Logística",
    stockTitle: "🛍️ Coleções & Stock em Armazém",
    supplierTitle: "🧵 Fábricas & Novas Coleções",
    buyersTitle: "📦 Encomendas & Lojas Parceiras",
    unitLabel: "coleção",
    prepLabel: "📸 Sessão Editorial",
    policyLabel: "📦 Política de Devoluções",
    policyTiers: [
      { id: 0, label: "Sem Devolução Grátis", costPct: 0, priceMult: 0.94, repBonus: -1, desc: "Menor custo mas reduz conversão." },
      { id: 1, label: "Devolução 14 Dias", costPct: 0.03, priceMult: 1.03, repBonus: 2, desc: "Padrão europeu de e-commerce." },
      { id: 2, label: "Envio + Troca Grátis", costPct: 0.055, priceMult: 1.10, repBonus: 5, desc: "Dispara a confiança em compras online." },
      { id: 3, label: "Caixa Luxo & Concierge", costPct: 0.085, priceMult: 1.18, repBonus: 9, desc: "Experiência premium com envio expresso." }
    ],
    perkLabel: "🌍 Envios Internacionais & Drops",
    perkDesc: "Abre encomendas de boutiques e clientes fora do país.",
    items: [
      { tplId: "eco_street", icon: "🧥", name: "Coleção Streetwear Urbana", category: "Moda", cost: 520, basePrice: 1090, qty: 12 },
      { tplId: "eco_tailor", icon: "👔", name: "Linha Alfaiataria Moderna", category: "Formal", cost: 880, basePrice: 1850, qty: 9 },
      { tplId: "eco_shoes", icon: "👟", name: "Ténis & Calçado de Autor", category: "Calçado", cost: 740, basePrice: 1580, qty: 10 },
      { tplId: "eco_bags", icon: "👜", name: "Malas & Acessórios em Pele", category: "Luxo", cost: 1120, basePrice: 2380, qty: 7 },
      { tplId: "eco_sport", icon: "🏃", name: "Linha Athleisure Performance", category: "Desporto", cost: 640, basePrice: 1340, qty: 11 },
      { tplId: "eco_ltd", icon: "💎", name: "Cápsula Edição Limitada", category: "Exclusivo", cost: 1650, basePrice: 3650, qty: 5 }
    ]
  },
  logistics: {
    mode: "service",
    tabLabel: "🚚 Rotas",
    shortLabel: "Rotas",
    staffActionLabel: "👷 +Motorista",
    stockTitle: "🚚 Rotas & Serviços de Transporte",
    supplierTitle: "",
    buyersTitle: "📑 Contratos de Transporte & Cargas",
    unitLabel: "rota",
    prepLabel: "🛰️ Otimizar GPS/Frota",
    policyLabel: "🛡️ Seguro de Carga",
    policyTiers: [
      { id: 0, label: "Seguro Mínimo", costPct: 0, priceMult: 0.94, repBonus: -1, desc: "Cobertura básica obrigatória." },
      { id: 1, label: "Seguro Standard", costPct: 0.03, priceMult: 1.03, repBonus: 2, desc: "Cobertura normal contra avarias." },
      { id: 2, label: "Rastreio + Seguro Total", costPct: 0.06, priceMult: 1.11, repBonus: 5, desc: "Preferido por grandes retalhistas." },
      { id: 3, label: "Garantia Hora Exata", costPct: 0.09, priceMult: 1.18, repBonus: 8, desc: "Entregas críticas com prioridade absoluta." }
    ],
    perkLabel: "⚡ Entregas Urgentes 24h",
    perkDesc: "Aceita transportes expresso com tarifa mais alta.",
    items: [
      { tplId: "log_van", icon: "🚐", name: "Rota Urbana Express", category: "Rodoviário", opCost: 1680, basePrice: 2450 },
      { tplId: "log_tir", icon: "🚛", name: "Transporte Pesado Nacional", category: "Rodoviário", opCost: 3420, basePrice: 4850 },
      { tplId: "log_cold", icon: "❄️", name: "Carga Frigorífica Alimentar", category: "Especial", opCost: 4180, basePrice: 5900 },
      { tplId: "log_eu", icon: "🌍", name: "Corredor Ibérico & Europeu", category: "Internacional", opCost: 5280, basePrice: 7450 },
      { tplId: "log_ware", icon: "🏭", name: "Operação Logística & Picking", category: "Logística", opCost: 2620, basePrice: 3800 },
      { tplId: "log_vip", icon: "🔐", name: "Transporte de Valores & Luxo", category: "Seguro", opCost: 6050, basePrice: 8950 },
      { tplId: "log_air", icon: "✈️", name: "Frete Aéreo Express Internacional", category: "Aéreo", opCost: 14200, basePrice: 19800 },
      { tplId: "log_sea", icon: "🚢", name: "Transporte Marítimo de Contentores", category: "Marítimo", opCost: 18500, basePrice: 26400 },
      { tplId: "log_heli", icon: "🚁", name: "Entrega Urgente por Helicóptero", category: "Heli-Carga", opCost: 7800, basePrice: 11400 }
    ]
  },
  agency: {
    mode: "service",
    tabLabel: "🎬 Serviços",
    shortLabel: "Serviços",
    staffActionLabel: "👷 +Criativo",
    stockTitle: "🎬 Serviços & Campanhas Criativas",
    supplierTitle: "",
    buyersTitle: "📋 Briefings & Propostas de Marcas",
    unitLabel: "campanha",
    prepLabel: "🏆 Portfólio Premiado",
    policyLabel: "✍️ Revisões & Garantia Criativa",
    policyTiers: [
      { id: 0, label: "1 Revisão", costPct: 0, priceMult: 0.95, repBonus: 0, desc: "Entrega rápida sem alterações extras." },
      { id: 1, label: "3 Revisões", costPct: 0.03, priceMult: 1.03, repBonus: 2, desc: "Padrão profissional de agência." },
      { id: 2, label: "Direção Criativa Full", costPct: 0.06, priceMult: 1.11, repBonus: 6, desc: "Acompanhamento completo de performance." },
      { id: 3, label: "Parceria 360º VIP", costPct: 0.09, priceMult: 1.19, repBonus: 9, desc: "Equipa dedicada para grandes marcas." }
    ],
    perkLabel: "🌟 Campanhas com Influenciadores",
    perkDesc: "Atrai contratos virais de marcas de moda, tecnologia e automóveis.",
    items: [
      { tplId: "ag_brand", icon: "🎨", name: "Identidade Visual & Branding", category: "Design", opCost: 850, basePrice: 1580 },
      { tplId: "ag_social", icon: "📱", name: "Gestão Redes Sociais Trimestral", category: "Digital", opCost: 1020, basePrice: 1850 },
      { tplId: "ag_video", icon: "🎥", name: "Produção Vídeo Comercial 4K", category: "Vídeo", opCost: 1920, basePrice: 3350 },
      { tplId: "ag_ads", icon: "📈", name: "Campanha Performance Ads", category: "Tráfego", opCost: 1380, basePrice: 2480 },
      { tplId: "ag_event", icon: "🎤", name: "Lançamento & Evento de Marca", category: "Eventos", opCost: 2780, basePrice: 4800 },
      { tplId: "ag_tv", icon: "📺", name: "Spot TV & Campanha Nacional", category: "Grande Porte", opCost: 4350, basePrice: 7600 }
    ]
  },
  hotel: {
    mode: "service",
    tabLabel: "🏨 Quartos",
    shortLabel: "Quartos",
    staffActionLabel: "👷 +Rececionista",
    stockTitle: "🏨 Quartos, Suítes & Tarifário",
    supplierTitle: "",
    buyersTitle: "🧳 Pedidos de Reserva & Grupos",
    unitLabel: "estadia",
    prepLabel: "🌟 Renovar Decoração",
    policyLabel: "🛎️ Regime & Cancelamento",
    policyTiers: [
      { id: 0, label: "Só Alojamento", costPct: 0, priceMult: 0.94, repBonus: 0, desc: "Tarifa seca sem extras." },
      { id: 1, label: "Pequeno-Almoço Incl.", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Preferido pela maioria dos hóspedes." },
      { id: 2, label: "Flexível + Spa", costPct: 0.06, priceMult: 1.11, repBonus: 6, desc: "Cancelamento livre e acesso ao spa." },
      { id: 3, label: "5 Estrelas Concierge", costPct: 0.095, priceMult: 1.20, repBonus: 10, desc: "Transfer privado, champanhe e mordomo." }
    ],
    perkLabel: "✈️ Pacotes Turísticos & Retiros",
    perkDesc: "Recebe reservas de grupos internacionais e retiros empresariais.",
    items: [
      { tplId: "hot_std", icon: "🛏️", name: "Quartos Standard (Pack Semanal)", category: "Alojamento", opCost: 1720, basePrice: 2950 },
      { tplId: "hot_sea", icon: "🌊", name: "Suítes Vista Mar / Cidade", category: "Suítes", opCost: 3020, basePrice: 5250 },
      { tplId: "hot_pent", icon: "👑", name: "Penthouse Presidencial", category: "Luxo", opCost: 5850, basePrice: 10200 },
      { tplId: "hot_spa", icon: "💆", name: "Escapadinha Romântica + Spa", category: "Experiência", opCost: 2350, basePrice: 4050 },
      { tplId: "hot_conf", icon: "🏛️", name: "Sala Conferências & Retiro", category: "Empresas", opCost: 4120, basePrice: 7100 },
      { tplId: "hot_wed", icon: "💍", name: "Pacote Casamento Boutique", category: "Eventos", opCost: 6950, basePrice: 11800 }
    ]
  },
  realestate: {
    mode: "service",
    tabLabel: "🏗️ Projetos",
    shortLabel: "Projetos",
    staffActionLabel: "👷 +Consultor",
    stockTitle: "🏗️ Serviços Imobiliários & Projetos",
    supplierTitle: "",
    buyersTitle: "🤝 Clientes, Compradores & Investidores",
    unitLabel: "contrato",
    prepLabel: "✨ Acabamentos Premium",
    policyLabel: "🏗️ Garantia & Acompanhamento",
    policyTiers: [
      { id: 0, label: "Mediação Simples", costPct: 0, priceMult: 0.95, repBonus: -1, desc: "Intermediação base sem serviços extras." },
      { id: 1, label: "Apoio Jurídico Incl.", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Contratos e escrituras acompanhados." },
      { id: 2, label: "Garantia 10 Anos", costPct: 0.06, priceMult: 1.10, repBonus: 6, desc: "Grande confiança para famílias e investidores." },
      { id: 3, label: "Chave-na-Mão VIP", costPct: 0.09, priceMult: 1.18, repBonus: 9, desc: "Decoração incluída e gestão patrimonial completa." }
    ],
    perkLabel: "🔄 Gestão de Permutas & Investidores",
    perkDesc: "Permite negociar carteiras de investidores e permutas de alto valor.",
    items: [
      { tplId: "re_t1", icon: "🏢", name: "Comissão Venda T1 (~210k € · 5%)", category: "Mediação", opCost: 6100, basePrice: 10500 },
      { tplId: "re_t3", icon: "🏠", name: "Comissão Venda T3 (~360k € · 5%)", category: "Mediação", opCost: 10600, basePrice: 18000 },
      { tplId: "re_villa", icon: "🏡", name: "Construção Moradia Chave-na-Mão", category: "Construção", opCost: 218000, basePrice: 285000 },
      { tplId: "re_office", icon: "🏬", name: "Gestão Patrimonial Comercial (Anual)", category: "Comercial", opCost: 14800, basePrice: 24000 },
      { tplId: "re_rehab", icon: "🔨", name: "Empreitada Reabilitação Urbana", category: "Reabilitação", opCost: 67500, basePrice: 92000 },
      { tplId: "re_lux", icon: "🏰", name: "Comissão Penthouse Luxo (~1,4M €)", category: "Mediação Luxo", opCost: 38500, basePrice: 63000 }
    ]
  },
  clinic: {
    mode: "service",
    tabLabel: "🩺 Serviços",
    shortLabel: "Serviços",
    staffActionLabel: "👷 +Especialista",
    stockTitle: "⚕️ Especialidades & Consultas Médicas",
    supplierTitle: "",
    buyersTitle: "📅 Marcações & Acordos de Saúde",
    unitLabel: "consulta",
    prepLabel: "🔬 Calibração Avançada",
    policyLabel: "🏥 Acompanhamento Clínico",
    policyTiers: [
      { id: 0, label: "Consulta Simples", costPct: 0, priceMult: 0.95, repBonus: 0, desc: "Atendimento objetivo sem seguimento." },
      { id: 1, label: "Seguimento 30 Dias", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Revisão pós-consulta incluída." },
      { id: 2, label: "Check-up Completo", costPct: 0.06, priceMult: 1.11, repBonus: 6, desc: "Exames integrados e relatórios digitais." },
      { id: 3, label: "Concierge Médico 24h", costPct: 0.09, priceMult: 1.19, repBonus: 10, desc: "Acompanhamento VIP com especialistas." }
    ],
    perkLabel: "💳 Acordos com Seguros & Empresas",
    perkDesc: "Recebe pacotes anuais de saúde para equipas empresariais.",
    items: [
      { tplId: "cli_gen", icon: "🩺", name: "Consultas Medicina Geral", category: "Clínica", opCost: 1620, basePrice: 2850 },
      { tplId: "cli_dent", icon: "🦷", name: "Tratamentos Medicina Dentária", category: "Dentária", opCost: 2580, basePrice: 4450 },
      { tplId: "cli_derm", icon: "✨", name: "Dermatologia & Estética Clínica", category: "Estética", opCost: 2950, basePrice: 5200 },
      { tplId: "cli_phys", icon: "🦴", name: "Fisioterapia & Reabilitação", category: "Reabilitação", opCost: 1980, basePrice: 3450 },
      { tplId: "cli_diag", icon: "🔬", name: "Exames & Diagnóstico Avançado", category: "Diagnóstico", opCost: 3980, basePrice: 6750 },
      { tplId: "cli_corp", icon: "🏢", name: "Medicina do Trabalho (Empresas)", category: "Empresas", opCost: 4650, basePrice: 7950 }
    ]
  },
  factory: {
    mode: "catalog",
    tabLabel: "🏭 Stock",
    shortLabel: "Stock",
    staffActionLabel: "👷 +Técnico",
    stockTitle: "🏭 Linhas de Produção & Stock Fabril",
    supplierTitle: "⚙️ Matérias-Primas & Novos Lotes",
    buyersTitle: "📦 Encomendas Industriais & Contratos",
    unitLabel: "lote industrial",
    prepLabel: "🤖 Automatizar Linha",
    policyLabel: "🏅 Certificação & Garantia Fabril",
    policyTiers: [
      { id: 0, label: "Lote Standard", costPct: 0, priceMult: 0.95, repBonus: -1, desc: "Produção rápida sem certificação extra." },
      { id: 1, label: "ISO Qualidade", costPct: 0.03, priceMult: 1.03, repBonus: 3, desc: "Controlo de qualidade certificado." },
      { id: 2, label: "ISO + Garantia 24m", costPct: 0.06, priceMult: 1.11, repBonus: 6, desc: "Acesso a grandes distribuidores europeus." },
      { id: 3, label: "Selo Eco-Indústria", costPct: 0.09, priceMult: 1.19, repBonus: 9, desc: "Máxima valorização e contratos premium." }
    ],
    perkLabel: "🚢 Exportação para Grandes Redes",
    perkDesc: "Atrai encomendas maiores de distribuidores internacionais.",
    items: [
      { tplId: "fac_pack", icon: "📦", name: "Lote Embalagens Biodegradáveis", category: "Eco", cost: 2600, basePrice: 5400, qty: 6 },
      { tplId: "fac_auto", icon: "⚙️", name: "Componentes Automóveis Precisão", category: "Automóvel", cost: 4200, basePrice: 8800, qty: 5 },
      { tplId: "fac_furn", icon: "🪑", name: "Mobiliário de Design Modular", category: "Mobiliário", cost: 3400, basePrice: 7150, qty: 5 },
      { tplId: "fac_text", icon: "🧵", name: "Têxtil Técnico de Exportação", category: "Têxtil", cost: 2950, basePrice: 6200, qty: 6 },
      { tplId: "fac_elec", icon: "🔋", name: "Módulos Eletrónicos & Baterias", category: "Energia", cost: 5400, basePrice: 11400, qty: 4 },
      { tplId: "fac_solar", icon: "☀️", name: "Painéis Solares Residenciais", category: "Renováveis", cost: 6200, basePrice: 13200, qty: 3 }
    ]
  },
  airline: {
    mode: "service",
    tabLabel: "✈️ Voos",
    shortLabel: "Voos",
    staffActionLabel: "✈️ +Tripulante",
    stockTitle: "✈️ Rotas Aéreas, Charters & Aviação",
    supplierTitle: "",
    buyersTitle: "🛫 Reservas de Voos, Charters & Carga Aérea",
    unitLabel: "voo",
    prepLabel: "🛫 Modernizar Frota",
    policyLabel: "🎫 Classe & Serviço a Bordo",
    policyTiers: [
      { id: 0, label: "Low-Cost Base", costPct: 0, priceMult: 0.93, repBonus: -1, desc: "Tarifa económica sem bagagem incluída." },
      { id: 1, label: "Tarifa Regular", costPct: 0.035, priceMult: 1.03, repBonus: 2, desc: "Bagagem de cabine e snack incluídos." },
      { id: 2, label: "Executiva & Lounge", costPct: 0.07, priceMult: 1.12, repBonus: 6, desc: "Sala VIP, fast-track e refeição gourmet." },
      { id: 3, label: "Primeira Classe VIP", costPct: 0.11, priceMult: 1.22, repBonus: 10, desc: "Suítes privadas, transfer em limousine e concierge." }
    ],
    perkLabel: "🌍 Aliança Internacional & Slots VIP",
    perkDesc: "Atrai contratos charter de equipas, empresas e turismo de luxo.",
    items: [
      { tplId: "air_dom", icon: "🛫", name: "Rota Regional / Doméstica (Lote)", category: "Curto Curso", opCost: 11200, basePrice: 15800 },
      { tplId: "air_eu", icon: "🌍", name: "Voos Europeus de Linha Regular", category: "Médio Curso", opCost: 22400, basePrice: 31800 },
      { tplId: "air_trans", icon: "✈️", name: "Rota Transatlântica Intercontinental", category: "Longo Curso", opCost: 54000, basePrice: 76500 },
      { tplId: "air_charter", icon: "💎", name: "Voo Charter Executivo Privado", category: "Charter VIP", opCost: 28500, basePrice: 42500 },
      { tplId: "air_heli", icon: "🚁", name: "Transfer VIP de Helicóptero", category: "Heli-Shuttle", opCost: 9200, basePrice: 13600 },
      { tplId: "air_cargo", icon: "📦", name: "Operação de Carga Aérea Dedicada", category: "Carga Aérea", opCost: 34500, basePrice: 48800 }
    ]
  },
  cruise: {
    mode: "service",
    tabLabel: "🚢 Cruzeiros",
    shortLabel: "Cruzeiros",
    staffActionLabel: "⚓ +Tripulante",
    stockTitle: "🚢 Itinerários de Cruzeiros & Marítimos",
    supplierTitle: "",
    buyersTitle: "🧭 Reservas de Grupos, Camarotes & Eventos",
    unitLabel: "cruzeiro",
    prepLabel: "✨ Renovar Navios",
    policyLabel: "🥂 Regime & Experiência a Bordo",
    policyTiers: [
      { id: 0, label: "Camarote Interior", costPct: 0, priceMult: 0.94, repBonus: 0, desc: "Pensão completa base a bordo." },
      { id: 1, label: "Varanda & Excursões", costPct: 0.035, priceMult: 1.03, repBonus: 3, desc: "Camarote com vista mar e passeios incluídos." },
      { id: 2, label: "All-Inclusive Gourmet", costPct: 0.07, priceMult: 1.12, repBonus: 6, desc: "Bebidas premium, spa e espetáculos VIP." },
      { id: 3, label: "Yacht Club Presidencial", costPct: 0.11, priceMult: 1.22, repBonus: 10, desc: "Suítes privadas com mordomo e embarque exclusivo." }
    ],
    perkLabel: "🏝️ Escalas Privadas & Convenções",
    perkDesc: "Atrai grandes operadores turísticos, casamentos e conferências a bordo.",
    items: [
      { tplId: "cru_med", icon: "☀️", name: "Cruzeiro Mediterrâneo 7 Noites", category: "Mediterrâneo", opCost: 26500, basePrice: 38200 },
      { tplId: "cru_atl", icon: "🌊", name: "Rota Ilhas Atlânticas (Madeira/Açores)", category: "Atlântico", opCost: 19800, basePrice: 28600 },
      { tplId: "cru_carib", icon: "🏝️", name: "Cruzeiro Caraíbas & Tropicais", category: "Longo Curso", opCost: 42000, basePrice: 60500 },
      { tplId: "cru_fjord", icon: "🏔️", name: "Expedição Fiordes do Norte", category: "Expedição", opCost: 34500, basePrice: 49800 },
      { tplId: "cru_vip", icon: "👑", name: "Aluguer Privado Super-Iate / Evento", category: "Luxo VIP", opCost: 52000, basePrice: 77500 },
      { tplId: "cru_world", icon: "🌍", name: "Volta ao Mundo Grand Voyage", category: "Grand Tour", opCost: 84000, basePrice: 122000 }
    ]
  }
};

function getBusinessSectorConfig(typeId) {
  return BUSINESS_SECTOR_CONFIG[typeId] || BUSINESS_SECTOR_CONFIG.cafe;
}

/* =========================================
   GRUPOS DE EMPRESAS (HOLDINGS)
========================================= */

function ensureBusinessGroups() {
  if (!game) return [];
  if (!Array.isArray(game.businessGroups)) game.businessGroups = [];
  const validBizIds = new Set((game.businesses || []).map(b => b.id));
  game.businessGroups.forEach(g => {
    g.icon ??= "🏛️";
    g.strategyId ??= "synergy";
    g.memberIds = Array.isArray(g.memberIds) ? g.memberIds.filter(id => validBizIds.has(id)) : [];
    g.autoDividendPct = clamp(Math.round(Number(g.autoDividendPct) || 0), 0, 100);
  });
  return game.businessGroups;
}

function getBusinessGroupStrategy(strategyId = "synergy") {
  const list = typeof BUSINESS_GROUP_STRATEGIES !== "undefined" ? BUSINESS_GROUP_STRATEGIES : [];
  return list.find(s => s.id === strategyId) || list[0] || {
    id: "synergy", icon: "🤝", label: "Sinergia Comercial",
    desc: "Bónus conjunto para o grupo.", supplyDiscount: 0.05, costCut: 0.05, buyerBoost: 1, repBonus: 2
  };
}

function getBusinessGroupForBiz(bizId) {
  const groups = ensureBusinessGroups();
  return groups.find(g => (g.memberIds || []).includes(bizId)) || null;
}

function getEffectiveBusinessAutoDividend(biz) {
  if (!biz) return { pct: 0, source: "none", group: null };
  const grp = getBusinessGroupForBiz(biz.id);
  if (grp) {
    return {
      pct: clamp(Math.round(Number(grp.autoDividendPct) || 0), 0, 100),
      source: "group",
      group: grp
    };
  }
  return {
    pct: clamp(Math.round(Number(biz.autoDividendPct) || 0), 0, 100),
    source: "business",
    group: null
  };
}

function setBusinessGroupAutoDividendPct(groupId, pct, reopenTarget = "manage") {
  ensureBusinessGroups();
  const group = game.businessGroups.find(g => g.id === groupId);
  if (!group) return;
  const cleanPct = clamp(Math.round(Number(pct) || 0), 0, 100);
  group.autoDividendPct = cleanPct;
  saveGame();
  renderGame();
  if (reopenTarget === "manage") openManageBusinessGroupModal(group.id);
  else if (reopenTarget === "quick") openGroupAutoDividendQuickModal(group.id);
  showToast(cleanPct > 0
    ? `💸 ${cleanPct}% dos lucros mensais do grupo "${group.name}" serão transferidos automaticamente para a tua conta.`
    : `🏦 Distribuição automática do grupo "${group.name}" desativada (100% fica no caixa das empresas).`);
}

function openGroupAutoDividendQuickModal(groupId) {
  ensureBusinessGroups();
  const group = game.businessGroups.find(g => g.id === groupId);
  if (!group) return;
  const modal = $("customModal");
  if (!modal) return;

  const bonuses = getBusinessGroupBonuses(group);
  const pct = clamp(Math.round(Number(group.autoDividendPct) || 0), 0, 100);
  const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
  const divTaxPct = Math.round(divTaxRate * 100);
  const estMonthlyGross = Math.max(0, Math.round((Math.max(0, bonuses.totalAnnualNet) / 12) * (pct / 100)));
  const estMonthlyNet = Math.max(0, Math.round(estMonthlyGross * (1 - divTaxRate)));
  const presets = [0, 15, 25, 50, 75, 100];

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Dividendos Automáticos do Grupo">
      <h3>💸 Distribuição Mensal · ${group.icon} ${escapeHTML(group.name)}</h3>
      <p class="muted" style="margin:4px 0 10px;">Escolhe que percentagem dos lucros líquidos de cada empresa do grupo é transferida automaticamente todos os meses para a tua conta pessoal.</p>

      <div class="info-row"><span>Percentagem Atual</span><strong>${pct}% dos lucros/mês</strong></div>
      <div class="info-row"><span>Retido nas Empresas</span><strong>${100 - pct}% (tesouraria & stock)</strong></div>
      <div class="info-row"><span>Estimativa Líquida Mensal</span><strong class="delta-pos">${money(estMonthlyNet)}/mês</strong></div>
      <div class="info-row"><span>Imposto s/ Dividendos</span><strong>${divTaxPct}%</strong></div>

      <small class="muted" style="display:block; margin:10px 0 6px;">Escolhe um valor rápido:</small>
      <div class="biz-chip-row" style="margin-bottom:10px;">
        ${presets.map(p => `<button type="button" class="biz-seg-btn${pct === p ? " active" : ""}" onclick="setBusinessGroupAutoDividendPct('${group.id}', ${p}, 'quick')">${p}%</button>`).join("")}
      </div>

      <div class="input-group">
        <label>Ou define uma percentagem exata (0% a 100%)</label>
        <input type="number" id="grpCustomDivPctInput" min="0" max="100" step="1" value="${pct}">
      </div>

      <small class="muted" style="display:block; margin-bottom:10px;">Regra realista: só é distribuído quando a empresa tem lucro positivo no período e caixa disponível. A retenção de dividendos (${divTaxPct}%) aplica-se automaticamente.</small>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="saveGrpCustomDivPctBtn">✅ Guardar Percentagem</button>
        <button type="button" class="secondary-btn full-width" onclick="openManageBusinessGroupModal('${group.id}')">⚙️ Abrir Gestão do Grupo</button>
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("saveGrpCustomDivPctBtn").onclick = () => {
    const val = clamp(Math.round(Number($("grpCustomDivPctInput")?.value) || 0), 0, 100);
    setBusinessGroupAutoDividendPct(group.id, val, "quick");
  };
}

function setBusinessAutoDividendPct(bizId, pct) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const cleanPct = clamp(Math.round(Number(pct) || 0), 0, 100);
  biz.autoDividendPct = cleanPct;
  saveGame();
  renderGame();
  showToast(cleanPct > 0
    ? `💸 ${cleanPct}% dos lucros mensais de "${biz.name}" vão automaticamente para a tua conta pessoal.`
    : `🏦 Dividendos automáticos de "${biz.name}" desativados (lucros ficam no caixa da empresa).`);
}

function openBusinessAutoDividendModal(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const grp = getBusinessGroupForBiz(biz.id);
  if (grp) {
    openGroupAutoDividendQuickModal(grp.id);
    return;
  }
  const modal = $("customModal");
  if (!modal) return;

  const metrics = calcBusinessAnnualMetrics(biz);
  const pct = clamp(Math.round(Number(biz.autoDividendPct) || 0), 0, 100);
  const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
  const divTaxPct = Math.round(divTaxRate * 100);
  const estMonthlyGross = Math.max(0, Math.round((Math.max(0, metrics.netAnnual) / 12) * (pct / 100)));
  const estMonthlyNet = Math.max(0, Math.round(estMonthlyGross * (1 - divTaxRate)));
  const presets = [0, 15, 25, 50, 75, 100];

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Dividendos Automáticos da Empresa">
      <h3>💸 Dividendos Mensais · ${escapeHTML(biz.name)}</h3>
      <p class="muted" style="margin:4px 0 10px;">Define que percentagem dos lucros líquidos desta empresa é transferida automaticamente todos os meses para a tua conta pessoal.</p>

      <div class="info-row"><span>Percentagem Atual</span><strong>${pct}% dos lucros/mês</strong></div>
      <div class="info-row"><span>Retido no Caixa</span><strong>${100 - pct}% (reservas & operações)</strong></div>
      <div class="info-row"><span>Estimativa Líquida Mensal</span><strong class="delta-pos">${money(estMonthlyNet)}/mês</strong></div>
      <div class="info-row"><span>Imposto s/ Dividendos</span><strong>${divTaxPct}%</strong></div>

      <small class="muted" style="display:block; margin:10px 0 6px;">Escolhe um valor rápido:</small>
      <div class="biz-chip-row" style="margin-bottom:10px;">
        ${presets.map(p => `<button type="button" class="biz-seg-btn${pct === p ? " active" : ""}" data-biz-div-preset="${p}">${p}%</button>`).join("")}
      </div>

      <div class="input-group">
        <label>Ou define uma percentagem exata (0% a 100%)</label>
        <input type="number" id="bizCustomDivPctInput" min="0" max="100" step="1" value="${pct}">
      </div>

      <small class="muted" style="display:block; margin-bottom:10px;">Se a empresa tiver prejuízo num período, não há transferência. O imposto de ${divTaxPct}% sobre dividendos é retido automaticamente (um Contabilista reduz esta taxa).</small>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="saveBizCustomDivPctBtn">✅ Guardar Percentagem</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  modal.querySelectorAll("[data-biz-div-preset]").forEach(btn => {
    btn.onclick = () => {
      const p = clamp(Math.round(Number(btn.dataset.bizDivPreset) || 0), 0, 100);
      setBusinessAutoDividendPct(biz.id, p);
      openBusinessAutoDividendModal(biz.id);
    };
  });

  $("saveBizCustomDivPctBtn").onclick = () => {
    const val = clamp(Math.round(Number($("bizCustomDivPctInput")?.value) || 0), 0, 100);
    setBusinessAutoDividendPct(biz.id, val);
    closeCustomModal();
  };
}

function getBusinessGroupBonuses(group) {
  if (!group) {
    return { active: false, memberCount: 0, supplyDiscount: 0, costCut: 0, buyerBoost: 0, repBonus: 0, totalValuation: 0, totalStaff: 0, totalAnnualNet: 0 };
  }
  const members = (game.businesses || []).filter(b => (group.memberIds || []).includes(b.id));
  const count = members.length;
  const strat = getBusinessGroupStrategy(group.strategyId);
  // Sinergia cresce com 2+ empresas (1 empresa ainda recebe metade do efeito de marca)
  const scale = count >= 2 ? Math.min(2.2, 1 + (count - 2) * 0.25) : 0.4;
  const supplyDiscount = Math.min(0.18, Number((strat.supplyDiscount * scale).toFixed(3)));
  const costCut = Math.min(0.22, Number((strat.costCut * scale).toFixed(3)));
  const buyerBoost = count >= 2 ? strat.buyerBoost : 0;
  const repBonus = Math.round(strat.repBonus * (count >= 2 ? 1 : 0.5));

  let totalValuation = 0;
  let totalStaff = 0;
  let totalAnnualNet = 0;
  members.forEach(b => {
    totalValuation += typeof getBusinessSellValue === "function" ? getBusinessSellValue(b) : (b.investment || 0);
    totalStaff += (b.employees || []).length || b.staff || 1;
    totalAnnualNet += Number(b.yearlyProfit) || 0;
  });

  return {
    active: count >= 2,
    memberCount: count,
    members,
    strategy: strat,
    supplyDiscount,
    costCut,
    buyerBoost,
    repBonus,
    totalValuation,
    totalStaff,
    totalAnnualNet
  };
}

function openCreateBusinessGroupModal() {
  ensureBusinessGroups();
  if (!game.businesses || game.businesses.length === 0) {
    showToast("Precisas de ter pelo menos 1 empresa para criar um Grupo Empresarial.");
    return;
  }
  const modal = $("customModal");
  if (!modal) return;

  const icons = typeof BUSINESS_GROUP_ICONS !== "undefined" ? BUSINESS_GROUP_ICONS : ["🏛️", "👑", "🌐", "💎"];
  const strats = typeof BUSINESS_GROUP_STRATEGIES !== "undefined" ? BUSINESS_GROUP_STRATEGIES : [];
  let selectedIcon = icons[0];
  let selectedStrat = strats[0]?.id || "synergy";
  let selectedAutoDivPct = 25;
  const creationFee = 1500;

  const unassignedBiz = game.businesses.filter(b => !getBusinessGroupForBiz(b.id));

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Criar Grupo de Empresas">
      <h3>🏛️ Criar Grupo de Empresas (Holding)</h3>
      <p class="muted" style="margin: 4px 0 10px;">Reúne as tuas empresas sob uma mesma marca para desbloquear descontos de fornecedores, redução de custos e distribuição automática de lucros.</p>

      <div class="input-group">
        <label>Nome do Grupo Empresarial</label>
        <input type="text" id="bizGroupNameInput" maxlength="34" placeholder="Ex: Grupo ${escapeHTML(game.player.surname || "Estrela")}">
      </div>

      <div class="input-group">
        <label>Emblema do Grupo</label>
        <div class="biz-icon-picker" id="bizGroupIconPicker">
          ${icons.map((ic, idx) => `<button type="button" class="biz-icon-opt${idx === 0 ? " active" : ""}" data-grp-icon="${ic}">${ic}</button>`).join("")}
        </div>
      </div>

      <div class="input-group">
        <label>Estratégia da Holding</label>
        <div class="biz-type-grid" id="bizGroupStratGrid">
          ${strats.map((s, idx) => `
            <button type="button" class="biz-type-btn${idx === 0 ? " active" : ""}" data-grp-strat="${s.id}">
              <strong>${s.icon} ${escapeHTML(s.label)}</strong>
              <small>${escapeHTML(s.desc)}</small>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="input-group">
        <label>💸 Lucros Automáticos p/ Conta Pessoal (Mensal)</label>
        <div class="biz-chip-row" id="bizGroupDivPicker">
          ${[0, 25, 50, 75, 100].map(p => `<button type="button" class="biz-seg-btn${p === selectedAutoDivPct ? " active" : ""}" data-grp-div="${p}">${p}%</button>`).join("")}
        </div>
        <small class="muted" style="display:block; margin-top:4px;">O restante fica na tesouraria de cada empresa para stock e crescimento.</small>
      </div>

      <div class="input-group">
        <label>Empresas a Integrar no Grupo</label>
        <div class="biz-options-list">
          ${unassignedBiz.length === 0
            ? `<p class="muted" style="font-size:0.82rem;">Todas as tuas empresas já pertencem a outro grupo. Podes mover empresas depois.</p>`
            : unassignedBiz.map(b => {
                const tInfo = getBusinessTypeInfo(b.typeId);
                return `
                  <label class="checkbox-row">
                    <input type="checkbox" class="biz-group-member-cb" value="${b.id}" checked>
                    <span style="flex:1;">
                      <strong style="display:block; font-size:0.84rem;">${tInfo.icon} ${escapeHTML(b.name)}</strong>
                      <small class="muted">${escapeHTML(tInfo.label)} · Rep ${Math.round(b.reputation || 65)}%</small>
                    </span>
                  </label>
                `;
              }).join("")}
        </div>
      </div>

      <p class="muted" style="font-size:0.82rem;">Custo de registo legal da Holding: <strong>${money(creationFee)}</strong> · Saldo: ${money(game.player.bank)}</p>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="confirmCreateBizGroupBtn">🏛️ Registar Grupo (${money(creationFee)})</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("bizGroupIconPicker")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-grp-icon]");
    if (!btn) return;
    selectedIcon = btn.dataset.grpIcon;
    modal.querySelectorAll("[data-grp-icon]").forEach(el => el.classList.toggle("active", el === btn));
  });

  $("bizGroupStratGrid")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-grp-strat]");
    if (!btn) return;
    selectedStrat = btn.dataset.grpStrat;
    modal.querySelectorAll("[data-grp-strat]").forEach(el => el.classList.toggle("active", el === btn));
  });

  $("bizGroupDivPicker")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-grp-div]");
    if (!btn) return;
    selectedAutoDivPct = clamp(Math.round(Number(btn.dataset.grpDiv) || 0), 0, 100);
    modal.querySelectorAll("[data-grp-div]").forEach(el => el.classList.toggle("active", el === btn));
  });

  $("confirmCreateBizGroupBtn").onclick = () => {
    const name = ($("bizGroupNameInput")?.value || "").trim().slice(0, 34);
    if (!name) { showToast("Escreve o nome do Grupo de Empresas."); return; }
    if (game.player.bank < creationFee) { showToast(`Precisas de ${money(creationFee)} para registar a Holding.`); return; }
    const memberIds = Array.from(modal.querySelectorAll(".biz-group-member-cb:checked")).map(cb => cb.value);

    game.player.bank -= creationFee;
    const newGroup = {
      id: createId("bizgrp"),
      name,
      icon: selectedIcon,
      strategyId: selectedStrat,
      autoDividendPct: selectedAutoDivPct,
      memberIds,
      foundedYear: game.year || new Date().getFullYear()
    };
    game.businessGroups.push(newGroup);
    memberIds.forEach(id => {
      const b = game.businesses.find(x => x.id === id);
      if (b) b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual;
    });
    addFinanceEvent(`Registo do Grupo Empresarial "${name}": -${money(creationFee)}.`);
    addEvent(`Fundaste o Grupo de Empresas "${selectedIcon} ${name}" com ${memberIds.length} ${memberIds.length === 1 ? "empresa" : "empresas"}!`, "positive");
    closeCustomModal();
    saveGame();
    renderGame();
    showToast(`🏛️ Grupo "${name}" criado!`);
  };
}

function openManageBusinessGroupModal(groupId) {
  ensureBusinessGroups();
  const group = game.businessGroups.find(g => g.id === groupId);
  if (!group) return;
  const modal = $("customModal");
  if (!modal) return;

  const bonuses = getBusinessGroupBonuses(group);
  const strats = typeof BUSINESS_GROUP_STRATEGIES !== "undefined" ? BUSINESS_GROUP_STRATEGIES : [];
  const campaignCost = Math.max(900, bonuses.memberCount * 650);
  const autoDivPct = clamp(Math.round(Number(group.autoDividendPct) || 0), 0, 100);
  const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
  const divTaxPct = Math.round(divTaxRate * 100);
  const estMonthlyNetDiv = Math.max(0, Math.round((Math.max(0, bonuses.totalAnnualNet) / 12) * (autoDivPct / 100) * (1 - divTaxRate)));
  const divPresets = [0, 25, 50, 75, 100];
  const isCustomDivPct = !divPresets.includes(autoDivPct);

  const allBizHtml = (game.businesses || []).map(b => {
    const tInfo = getBusinessTypeInfo(b.typeId);
    const inThis = group.memberIds.includes(b.id);
    const otherGrp = !inThis ? getBusinessGroupForBiz(b.id) : null;
    return `
      <label class="checkbox-row">
        <input type="checkbox" class="biz-grp-toggle-member" value="${b.id}" ${inThis ? "checked" : ""} ${otherGrp ? "disabled" : ""}>
        <span style="flex:1;">
          <strong style="display:block; font-size:0.84rem;">${tInfo.icon} ${escapeHTML(b.name)}</strong>
          <small class="muted">${escapeHTML(tInfo.label)}${otherGrp ? ` · Já em "${escapeHTML(otherGrp.name)}"` : ` · Rep ${Math.round(b.reputation || 65)}%`}</small>
        </span>
      </label>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Gerir Grupo Empresarial">
      <h3>${group.icon} ${escapeHTML(group.name)}</h3>
      <p class="muted" style="margin-bottom: 10px;">Holding fundada em ${group.foundedYear || game.year} · ${bonuses.active ? "✅ Sinergia de Grupo Ativa" : "⚠️ Integra 2+ empresas para sinergia máxima"}</p>

      <div class="info-row"><span>Empresas no Grupo</span><strong>${bonuses.memberCount}</strong></div>
      <div class="info-row"><span>Valor Consolidado</span><strong>${money(bonuses.totalValuation)}</strong></div>
      <div class="info-row"><span>Equipa Total</span><strong>${bonuses.totalStaff} pessoas</strong></div>
      <div class="info-row"><span>Lucro Consolidado Est.</span><strong class="${bonuses.totalAnnualNet >= 0 ? "delta-pos" : "delta-neg"}">${money(bonuses.totalAnnualNet)}/ano</strong></div>
      <div class="info-row"><span>Desconto Fornecedores</span><strong class="delta-pos">-${Math.round(bonuses.supplyDiscount * 100)}%</strong></div>
      <div class="info-row"><span>Poupança de Custos</span><strong class="delta-pos">-${Math.round(bonuses.costCut * 100)}%</strong></div>

      <div class="panel" style="margin-top:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
          <h4 style="margin:0;">💸 Lucros Automáticos Mensais</h4>
          <strong class="${autoDivPct > 0 ? "delta-pos" : ""}">${autoDivPct}%/mês</strong>
        </div>
        <small class="muted" style="display:block; margin-bottom:6px;">
          Percentagem dos lucros de todas as empresas do grupo transferida mensalmente para a tua conta pessoal (est. <strong>${money(estMonthlyNetDiv)}/mês</strong> líquido após ${divTaxPct}% imposto).
        </small>
        <div class="biz-chip-row">
          ${divPresets.map(p => `<button type="button" class="biz-seg-btn${autoDivPct === p ? " active" : ""}" onclick="setBusinessGroupAutoDividendPct('${group.id}', ${p}, 'manage')">${p}%</button>`).join("")}
          <button type="button" class="biz-seg-btn${isCustomDivPct ? " active" : ""}" onclick="openGroupAutoDividendQuickModal('${group.id}')">✏️ Outro %</button>
        </div>
      </div>

      <h4 style="margin-top: 12px; margin-bottom: 6px;">🧭 Estratégia do Grupo</h4>
      <div class="biz-type-grid" id="manageGrpStratGrid">
        ${strats.map(s => `
          <button type="button" class="biz-type-btn${s.id === group.strategyId ? " active" : ""}" data-mgr-strat="${s.id}">
            <strong>${s.icon} ${escapeHTML(s.label)}</strong>
            <small>${escapeHTML(s.desc)}</small>
          </button>
        `).join("")}
      </div>

      <h4 style="margin-top: 12px; margin-bottom: 6px;">🏢 Empresas Integradas</h4>
      <div class="biz-options-list">${allBizHtml || "<p class='muted'>Sem empresas.</p>"}</div>

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="grpCampaignBtn">📣 Campanha Institucional do Grupo (${money(campaignCost)})</button>
        <button type="button" class="danger-btn full-width" id="grpDissolveBtn">🗑️ Dissolver Grupo</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("manageGrpStratGrid")?.addEventListener("click", e => {
    const btn = e.target.closest("[data-mgr-strat]");
    if (!btn) return;
    group.strategyId = btn.dataset.mgrStrat;
    group.memberIds.forEach(id => {
      const b = game.businesses.find(x => x.id === id);
      if (b) b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual;
    });
    saveGame();
    renderGame();
    openManageBusinessGroupModal(group.id);
  });

  modal.querySelectorAll(".biz-grp-toggle-member").forEach(cb => {
    cb.onchange = () => {
      const id = cb.value;
      if (cb.checked) {
        if (!group.memberIds.includes(id)) group.memberIds.push(id);
      } else {
        group.memberIds = group.memberIds.filter(x => x !== id);
      }
      const b = game.businesses.find(x => x.id === id);
      if (b) b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual;
      saveGame();
      renderGame();
      openManageBusinessGroupModal(group.id);
    };
  });

  $("grpCampaignBtn").onclick = () => {
    if (bonuses.memberCount === 0) { showToast("Integra pelo menos 1 empresa no grupo primeiro."); return; }
    if (game.player.bank < campaignCost) { showToast(`Precisas de ${money(campaignCost)}.`); return; }
    game.player.bank -= campaignCost;
    bonuses.members.forEach(b => {
      b.reputation = clamp((b.reputation || 65) + randomNumber(6, 10));
      ensureBusinessInteractiveState(b);
      generateGradualBuyers(b, 1);
      b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual;
    });
    addFinanceEvent(`Campanha institucional "${group.name}": -${money(campaignCost)}.`);
    addEvent(`📣 A campanha do Grupo "${group.name}" aumentou a reputação e trouxe novos clientes a todas as ${bonuses.memberCount} empresas!`, "positive");
    saveGame();
    renderGame();
    openManageBusinessGroupModal(group.id);
    showToast("Campanha do grupo concluída! Reputação e clientes aumentaram!");
  };

  $("grpDissolveBtn").onclick = () => {
    openConfirmModal({
      title: "🗑️ Dissolver Grupo Empresarial",
      message: `Queres dissolver "${group.name}"? As tuas empresas continuam ativas de forma independente.`,
      confirmText: "Dissolver",
      confirmClass: "danger-btn",
      onConfirm: () => {
        game.businessGroups = game.businessGroups.filter(g => g.id !== group.id);
        (game.businesses || []).forEach(b => { b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual; });
        addEvent(`Dissolveste o Grupo Empresarial "${group.name}".`, "neutral");
        saveGame();
        renderGame();
      }
    });
  };
}

function renderBusinessGroupsSection() {
  const host = $("businessGroupsSection");
  if (!host || !game) return;
  const groups = ensureBusinessGroups();
  const bizCount = (game.businesses || []).length;

  const cardsHtml = groups.length === 0
    ? `<p class="muted" style="font-size:0.84rem; margin: 4px 0 8px;">Cria um Grupo de Empresas (Holding) para juntar as tuas empresas, baixar custos de fornecedores e atrair mais clientes.</p>`
    : groups.map(g => {
        const b = getBusinessGroupBonuses(g);
        const divPct = clamp(Math.round(Number(g.autoDividendPct) || 0), 0, 100);
        return `
          <div class="person-card biz-group-card">
            <div style="flex:1; min-width:0;">
              <strong>${g.icon} ${escapeHTML(g.name)}</strong>
              <small style="display:block; color:var(--text-muted);">${b.memberCount} ${b.memberCount === 1 ? "empresa" : "empresas"} · ${b.totalStaff} funcionários · ${b.strategy.icon} ${escapeHTML(b.strategy.label)}</small>
              <small style="display:block;">Valor: <strong>${money(b.totalValuation)}</strong> · Forn. <strong>-${Math.round(b.supplyDiscount * 100)}%</strong> · Custos <strong>-${Math.round(b.costCut * 100)}%</strong> · 💸 Lucros Auto: <strong>${divPct}%/mês</strong></small>
            </div>
            <div style="display:flex; flex-direction:column; gap:4px; align-items:flex-end;">
              <button type="button" class="small-btn" onclick="openGroupAutoDividendQuickModal('${g.id}')">💸 Lucros (${divPct}%)</button>
              <button type="button" class="small-btn" onclick="openManageBusinessGroupModal('${g.id}')">⚙️ Gerir Grupo</button>
            </div>
          </div>
        `;
      }).join("");

  host.innerHTML = `
    <div class="panel" style="margin-bottom: 12px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
        <h4 style="margin:0;">🏛️ Grupos de Empresas (Holdings)</h4>
        <button type="button" class="small-btn" onclick="openCreateBusinessGroupModal()" ${bizCount === 0 ? "disabled" : ""}>+ Criar Grupo</button>
      </div>
      ${cardsHtml}
    </div>
  `;
}

/* =========================================
   GERAÇÃO DE STOCK, FORNECEDORES & COMPRADORES GRADUAIS
========================================= */

function getBusinessPolicyTier(biz) {
  const cfg = getBusinessSectorConfig(biz?.typeId);
  const ops = biz?.ops || {};
  const tierIdx = Number.isFinite(Number(ops.warrantyTier)) ? clamp(Number(ops.warrantyTier), 0, cfg.policyTiers.length - 1) : 1;
  return cfg.policyTiers[tierIdx] || cfg.policyTiers[0];
}

function isEmployeeAuthorizedBuyer(biz, emp) {
  if (!biz || !emp || emp.alive === false) return false;
  if (getBusinessSectorConfig(biz.typeId)?.mode === "service") return false;
  const ops = biz.ops || {};
  const mode = ops.buyerPermissionMode || "managers";
  if (mode === "owner_only") return false;
  if (mode === "all_staff") return true;
  if (mode === "managers") return emp.bizRole === "manager" || emp.bizRole === "submanager";
  if (mode === "managers_secretaries") return ["manager", "submanager", "secretary"].includes(emp.bizRole);
  if (mode === "custom") return Boolean(emp.canBuyStock);
  return emp.bizRole === "manager" || emp.bizRole === "submanager";
}

function getAuthorizedBusinessBuyers(biz) {
  if (!biz) return [];
  const emps = (biz.employees || []).filter(e => e.alive !== false);
  return emps.filter(emp => isEmployeeAuthorizedBuyer(biz, emp));
}

function getBusinessMinRequiredProfit(biz, costBasis = 0) {
  const ops = biz?.ops || {};
  const minAbs = Math.max(0, Number(ops.minProfitAbs) || 0);
  const minPct = Math.max(0, Number(ops.minProfitPct) || 0);
  const fromPct = Math.round(Math.max(0, Number(costBasis) || 0) * (minPct / 100));
  return Math.max(minAbs, fromPct);
}

function ensureBusinessTreasury(biz) {
  if (!biz) return 0;
  if (!Number.isFinite(Number(biz.treasury))) {
    biz.treasury = Math.max(1500, Math.round((Number(biz.investment) || 3000) * 0.35));
  }
  biz.treasury = Math.round(Number(biz.treasury) || 0);
  return biz.treasury;
}

function updateBusinessStarRating(biz, newScore) {
  const ops = ensureBusinessInteractiveState(biz);
  const clampedScore = clamp(Number(newScore) || 4.2, 1.0, 5.0);
  const count = Math.max(1, Number(ops.reviewsCount) || 5);
  const weight = Math.min(count, 22);
  const prev = Number.isFinite(Number(ops.starRating)) ? Number(ops.starRating) : 4.4;
  ops.starRating = Number(clamp(((prev * weight) + clampedScore) / (weight + 1), 1.0, 5.0).toFixed(1));
  ops.reviewsCount = count + 1;
  return ops.starRating;
}

function computeBusinessDealFinancials(biz, buyer) {
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const policy = getBusinessPolicyTier(biz);
  const offerTotal = Math.max(0, Math.round(Number(buyer?.offerTotal) || 0));
  const warrantyCost = Math.round(offerTotal * (policy.costPct || 0));
  const financingCommission = buyer?.usesFinancing
    ? Math.max(0, Math.round(Number(buyer.financingCommission) || Math.round(offerTotal * 0.04)))
    : 0;

  if (cfg.mode === "dealership") {
    const item = (ops.inventory || []).find(v => v.id === buyer?.targetItemId);
    const costBasis = Math.max(0, Math.round(Number(item?.buyCost) || 0));
    const tradeCredit = buyer?.tradeIn ? Math.max(0, Math.round(Number(buyer.tradeIn.creditValue) || 0)) : 0;
    const cashGross = Math.max(0, offerTotal - tradeCredit);
    const cashIn = cashGross + financingCommission - warrantyCost;
    const totalDealValue = offerTotal + financingCommission - warrantyCost;
    const netProfit = totalDealValue - costBasis;
    const marginPct = offerTotal > 0 ? Math.round((netProfit / offerTotal) * 100) : 0;
    const minRequiredProfit = getBusinessMinRequiredProfit(biz, costBasis);
    return {
      item,
      policy,
      offerTotal,
      warrantyCost,
      financingCommission,
      tradeCredit,
      cashGross,
      cashIn,
      costBasis,
      netProfit,
      marginPct,
      minRequiredProfit,
      meetsMinProfit: netProfit >= minRequiredProfit
    };
  }

  if (cfg.mode === "service") {
    const item = (ops.inventory || []).find(it => it.id === buyer?.targetItemId);
    const qty = Math.max(1, Number(buyer?.unitsRequested) || 1);
    const unitOpCost = item ? Math.max(0, Math.round(Number(item.opCost) || Math.round((Number(item.basePrice) || 0) * 0.55))) : 0;
    const costBasis = unitOpCost * qty;
    const netProfit = offerTotal + financingCommission - warrantyCost - costBasis;
    const cashIn = netProfit;
    const marginPct = offerTotal > 0 ? Math.round((netProfit / offerTotal) * 100) : 0;
    const minRequiredProfit = getBusinessMinRequiredProfit(biz, costBasis);
    return {
      item,
      policy,
      offerTotal,
      warrantyCost,
      financingCommission,
      tradeCredit: 0,
      cashGross: offerTotal,
      cashIn,
      costBasis,
      netProfit,
      marginPct,
      minRequiredProfit,
      meetsMinProfit: netProfit >= minRequiredProfit
    };
  }

  const item = (ops.inventory || []).find(it => it.id === buyer?.targetItemId);
  const qty = Math.max(1, Number(buyer?.unitsRequested) || 1);
  const perUnitCost = item ? Math.max(10, Math.round(Number(item.unitCost) || 0)) : 0;
  const costBasis = perUnitCost * qty;
  const cashIn = offerTotal + financingCommission - warrantyCost;
  const netProfit = cashIn - costBasis;
  const marginPct = offerTotal > 0 ? Math.round((netProfit / offerTotal) * 100) : 0;
  const minRequiredProfit = getBusinessMinRequiredProfit(biz, costBasis);
  return {
    item,
    policy,
    offerTotal,
    warrantyCost,
    financingCommission,
    tradeCredit: 0,
    cashGross: offerTotal,
    cashIn,
    costBasis,
    netProfit,
    marginPct,
    minRequiredProfit,
    meetsMinProfit: netProfit >= minRequiredProfit
  };
}

function buildDealershipVehicleEntry(isUsed = null, maxWholesalePrice = Infinity) {
  const cars = typeof availableCars !== "undefined" ? availableCars : [];
  const bikes = typeof availableBikes !== "undefined" ? availableBikes : [];
  const allPool = [
    ...cars.map(c => ({ tpl: c, vType: "car" })),
    ...bikes.map(b => ({ tpl: b, vType: "bike" }))
  ];
  if (allPool.length === 0) return null;

  const eligible = allPool.filter(x => (x.tpl.price * 0.72) <= maxWholesalePrice);
  const chosen = randomFrom(eligible.length > 0 ? eligible : allPool.slice(0, 12));
  const usedFlag = isUsed !== null ? isUsed : (Math.random() < 0.62);
  const colorOpts = typeof getVehicleColorOptions === "function"
    ? getVehicleColorOptions(chosen.vType, chosen.tpl)
    : [{ id: "base", name: chosen.tpl.colorName || "Preto", hex: chosen.tpl.color || "#334155", src: "" }];
  const pickedColor = randomFrom(colorOpts);

  const ageYears = usedFlag ? randomNumber(1, 7) : 0;
  const km = usedFlag ? Math.round((ageYears * randomNumber(9000, 21000)) / 500) * 500 : 0;
  const condition = usedFlag ? randomNumber(68, 92) : 100;
  const marketValue = usedFlag
    ? Math.max(950, Math.round((chosen.tpl.price * clamp(1 - ageYears * 0.085 - (km / 350000), 0.38, 0.88)) / 50) * 50)
    : Math.max(1100, chosen.tpl.price);
  // Preço de leilão/fornecedor sempre com margem real e coerente para o stand lucrar
  const wholesaleMult = usedFlag ? (0.70 + Math.random() * 0.11) : (0.78 + Math.random() * 0.07);
  const buyCost = Math.max(450, Math.min(Math.round(marketValue * 0.86), Math.round((marketValue * wholesaleMult) / 50) * 50));
  const minAsk = Math.round((buyCost * 1.16) / 50) * 50;
  const suggestedAsk = Math.max(minAsk, Math.round((marketValue * 1.07) / 50) * 50);

  return {
    id: createId("dlr_v"),
    templateId: chosen.tpl.id,
    type: chosen.vType,
    isUsed: usedFlag,
    brand: chosen.tpl.brand || "",
    name: chosen.tpl.name,
    visual: chosen.tpl.visual,
    reqLicense: chosen.tpl.reqLicense || (chosen.vType === "bike" ? "bikeA" : "carB"),
    annualCost: chosen.tpl.annualCost || (chosen.vType === "bike" ? 450 : 950),
    basePrice: chosen.tpl.price,
    category: chosen.tpl.category || (chosen.vType === "bike" ? "Mota" : "Automóvel"),
    tier: chosen.tpl.tier || "common",
    colorName: pickedColor.name,
    colorHex: pickedColor.hex,
    imageSrc: pickedColor.src,
    ageYears,
    km,
    condition,
    marketValue,
    buyCost,
    askPrice: suggestedAsk,
    prepared: !usedFlag,
    isTradeIn: false
  };
}

function generateBusinessSupplierPool(biz) {
  const cfg = getBusinessSectorConfig(biz.typeId);
  const grp = getBusinessGroupForBiz(biz.id);
  const grpDiscount = grp ? getBusinessGroupBonuses(grp).supplyDiscount : 0;

  if (cfg.mode === "dealership") {
    const budgetCap = Math.max(25000, (biz.investment || 18000) * 1.8, ensureBusinessTreasury(biz) * 1.35);
    const list = [];
    for (let i = 0; i < 8; i++) {
      const cap = i < 4 ? Math.min(budgetCap, 52000) : budgetCap * 1.6;
      const v = buildDealershipVehicleEntry(i % 3 === 0 ? false : true, cap);
      if (v) {
        v.buyCost = Math.max(400, Math.min(Math.round(v.marketValue * 0.85), Math.round((v.buyCost * (1 - grpDiscount)) / 50) * 50));
        v.askPrice = Math.max(Math.round((v.buyCost * 1.18) / 50) * 50, v.askPrice);
        list.push(v);
      }
    }
    return list;
  }

  if (cfg.mode === "service") {
    return [];
  }

  return (cfg.items || []).map(item => {
    const variance = 0.92 + Math.random() * 0.16;
    const packQty = clamp(Math.round((item.qty || 8) * 0.35), 2, 5);
    const unitCost = Math.max(40, Math.round((item.cost * variance * (1 - grpDiscount)) / 10) * 10);
    const buyCost = unitCost * packQty;
    return {
      id: createId("sup"),
      tplId: item.tplId,
      icon: item.icon,
      name: item.name,
      category: item.category,
      unitCost,
      buyCost,
      basePrice: item.basePrice,
      qty: packQty
    };
  });
}

function createBuyerForBusiness(biz) {
  const ops = biz.ops;
  const cfg = getBusinessSectorConfig(biz.typeId);
  const inv = ops.inventory || [];
  if (inv.length === 0) return null;

  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  const bName = typeof generateName === "function" ? generateName(sex) : (sex === "Feminino" ? "Carla" : "Miguel");
  const bSurname = typeof sampleSurnames !== "undefined" ? randomFrom(sampleSurnames) : "Ferreira";
  const policy = getBusinessPolicyTier(biz);
  const starRating = Number.isFinite(Number(ops.starRating)) ? Number(ops.starRating) : 4.4;
  const ratingMult = clamp(0.94 + ((starRating - 3.0) * 0.042), 0.86, 1.07);
  const repMult = (0.95 + ((Number(biz.reputation) || 65) / 480)) * ratingMult;
  const grp = getBusinessGroupForBiz(biz.id);
  const grpPrestige = grp ? (getBusinessGroupBonuses(grp).repBonus * 0.004) : 0;

  if (cfg.mode === "dealership") {
    const targetedIds = new Set((ops.buyersQueue || []).map(q => q.targetItemId));
    const freeCars = inv.filter(v => !targetedIds.has(v.id));
    const target = randomFrom(freeCars.length > 0 ? freeCars : inv);

    const fairVal = target.marketValue * policy.priceMult * repMult * (1 + grpPrestige) * (target.prepared ? 1.05 : 0.99);
    const ratio = target.askPrice / Math.max(1, fairVal);
    // Compradores realistas: ofertas coerentes com valor de mercado, garantia, avaliação e preço pedido
    const baseOfferFactor = ratio > 1.32 ? 0.86 : ratio > 1.15 ? 0.92 : (0.95 + Math.random() * 0.09);
    const rawOffer = Math.round((Math.min(target.askPrice * 1.03, Math.max(fairVal, target.askPrice * 0.88) * baseOfferFactor)) / 50) * 50;
    const minSensibleOffer = Math.round((target.buyCost * 0.96) / 50) * 50;
    const offerTotal = Math.max(minSensibleOffer, rawOffer);

    // Financiamento Bancário no Stand (comissão bancária extra de 4% para o stand!)
    const usesFinancing = Boolean(ops.offerFinancing && target.askPrice >= 12000 && Math.random() < 0.40);
    const financingCommission = usesFinancing ? Math.round((offerTotal * 0.04) / 10) * 10 : 0;

    // Retoma (se o stand aceitar retomas e o carro for >= 6000€)
    let tradeIn = null;
    if (ops.acceptTradeIns && target.askPrice >= 6000 && Math.random() < 0.38) {
      const tiVehicle = buildDealershipVehicleEntry(true, Math.round(target.askPrice * 0.58));
      if (tiVehicle && tiVehicle.marketValue < offerTotal * 0.65) {
        const marginMult = ops.tradeInMargin === "conservative" ? 0.74 : ops.tradeInMargin === "generous" ? 0.87 : 0.81;
        const creditValue = Math.max(500, Math.round((tiVehicle.marketValue * marginMult) / 50) * 50);
        const maxSafeCredit = Math.max(0, offerTotal - Math.round(offerTotal * (policy.costPct || 0)) - 500);
        if (creditValue > 0 && creditValue <= maxSafeCredit) {
          tiVehicle.buyCost = creditValue;
          tiVehicle.askPrice = Math.max(Math.round((creditValue * 1.18) / 50) * 50, Math.round((tiVehicle.marketValue * 1.06) / 50) * 50);
          tiVehicle.isTradeIn = true;
          tradeIn = {
            vehicle: tiVehicle,
            creditValue
          };
        }
      }
    }

    const cashDiff = tradeIn ? Math.max(0, offerTotal - tradeIn.creditValue) : offerTotal;
    const finBoost = usesFinancing ? 1.04 : 1.0;
    const maxWilling = Math.max(offerTotal, Math.round((Math.max(fairVal, target.askPrice * 0.96) * finBoost * (1.05 + Math.random() * 0.09)) / 50) * 50);
    return {
      id: createId("buyer"),
      name: `${bName} ${bSurname}`,
      targetItemId: target.id,
      targetLabel: `${target.brand} ${target.name} (${target.colorName})`,
      askPriceSnapshot: target.askPrice,
      offerTotal,
      cashAmount: cashDiff,
      usesFinancing,
      financingCommission,
      tradeIn,
      maxWilling,
      negotiated: false,
      note: tradeIn
        ? `Propõe entregar ${tradeIn.vehicle.brand} ${tradeIn.vehicle.name} (${tradeIn.vehicle.km.toLocaleString("pt-PT")} km) + ${money(cashDiff)}${usesFinancing ? " (c/ crédito)" : ""}.`
        : usesFinancing
          ? `Compra com financiamento bancário (+${money(financingCommission)} comissão para o stand · ${policy.label}).`
          : `Interessado/a em fechar negócio (${policy.label}).`
    };
  }

  if (cfg.mode === "service") {
    const activeServices = inv.filter(it => it.active !== false);
    if (activeServices.length === 0) return null;
    const target = randomFrom(activeServices);
    const unitsRequested = (Number(target.basePrice) || 0) >= 20000 ? 1 : randomNumber(1, 2);
    const fairUnit = target.basePrice * policy.priceMult * repMult * (1 + grpPrestige) * (target.upgraded ? 1.08 : 1);
    const ratio = target.askPrice / Math.max(1, fairUnit);
    const offerFactor = ratio > 1.25 ? 0.85 : ratio > 1.12 ? 0.92 : (0.95 + Math.random() * 0.08);
    const unitOpCost = Math.max(0, Math.round(Number(target.opCost) || Math.round(target.basePrice * 0.55)));
    const offerTotal = Math.max(Math.round(unitOpCost * unitsRequested * 1.12), Math.round((target.askPrice * unitsRequested * offerFactor) / 10) * 10);
    return {
      id: createId("buyer"),
      name: `${bName} ${bSurname}`,
      targetItemId: target.id,
      targetLabel: `${target.icon} ${target.name}${unitsRequested > 1 ? ` (×${unitsRequested})` : ""}`,
      unitsRequested,
      askPriceSnapshot: target.askPrice * unitsRequested,
      offerTotal,
      cashAmount: offerTotal,
      usesFinancing: false,
      financingCommission: 0,
      tradeIn: null,
      maxWilling: Math.max(offerTotal, Math.round(fairUnit * unitsRequested * (1.06 + Math.random() * 0.08))),
      negotiated: false,
      note: ops.acceptTradeIns
        ? `Contrato / pedido especial com ${policy.label} · pronto a fechar.`
        : `Cliente interessado (${policy.label}).`
    };
  }

  // Setores de catálogo com stock físico (café, restaurante, loja, e-commerce, fábrica)
  const avail = inv.filter(it => (it.stockQty || 0) > 0);
  if (avail.length === 0) return null;
  const target = randomFrom(avail);
  const unitsRequested = Math.min(target.stockQty, randomNumber(1, Math.min(2, target.stockQty)));
  const fairUnit = target.basePrice * policy.priceMult * repMult * (1 + grpPrestige) * (target.upgraded ? 1.07 : 1);
  const ratio = target.askPrice / Math.max(1, fairUnit);
  const offerFactor = ratio > 1.25 ? 0.85 : ratio > 1.12 ? 0.92 : (0.95 + Math.random() * 0.08);
  const perUnitCost = Math.max(10, Math.round(Number(target.unitCost) || 0));
  const offerTotal = Math.max(Math.round(perUnitCost * unitsRequested * 1.15), Math.round((target.askPrice * unitsRequested * offerFactor) / 10) * 10);

  return {
    id: createId("buyer"),
    name: `${bName} ${bSurname}`,
    targetItemId: target.id,
    targetLabel: `${target.icon} ${target.name} (×${unitsRequested})`,
    unitsRequested,
    askPriceSnapshot: target.askPrice * unitsRequested,
    offerTotal,
    cashAmount: offerTotal,
    usesFinancing: false,
    financingCommission: 0,
    tradeIn: null,
    maxWilling: Math.max(offerTotal, Math.round(fairUnit * unitsRequested * (1.06 + Math.random() * 0.08))),
    negotiated: false,
    note: ops.acceptTradeIns
      ? `Pedido especial com ${policy.label} · pronto a fechar.`
      : `Cliente interessado no serviço (${policy.label}).`
  };
}

function getBusinessMaxBuyersQueue(biz) {
  const emps = (biz?.employees || []).filter(e => e.alive !== false).length;
  return clamp(5 + Math.floor(emps / 2), 5, 12);
}

function generateGradualBuyers(biz, desiredNew = 1) {
  ensureBusinessInteractiveState(biz);
  const ops = biz.ops;
  const maxQueue = getBusinessMaxBuyersQueue(biz);
  let added = 0;
  for (let i = 0; i < desiredNew; i++) {
    if (ops.buyersQueue.length >= maxQueue) break;
    const b = createBuyerForBusiness(biz);
    if (b) {
      ops.buyersQueue.push(b);
      added++;
    }
  }
  return added;
}

function ensureBusinessInteractiveState(biz) {
  if (!biz) return null;
  ensureBusinessTreasury(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const isDealer = cfg.mode === "dealership";
  const isService = cfg.mode === "service";
  if (!biz.ops || typeof biz.ops !== "object") {
    biz.ops = {
      autoManage: true,
      autoRestock: !isService,
      warrantyTier: 1,
      acceptTradeIns: true,
      tradeInMargin: "fair",
      offerFinancing: isDealer,
      minProfitAbs: isDealer ? 1000 : isService ? 250 : 50,
      minProfitPct: isDealer ? 10 : 15,
      buyerPermissionMode: "managers",
      targetStockCount: isDealer ? 8 : 10,
      teamRoundUsedThisPeriod: false,
      starRating: Number((4.2 + Math.random() * 0.5).toFixed(1)),
      reviewsCount: randomNumber(4, 12),
      soldWithWarranty: [],
      pendingClaims: [],
      inventory: [],
      supplierPool: [],
      buyersQueue: [],
      activityLog: [],
      attractUsedThisPeriod: 0,
      totalOpsProfit: 0,
      totalDealsClosed: 0
    };
  }
  const ops = biz.ops;
  ops.autoManage ??= true;
  if (isService) ops.autoRestock = false;
  else ops.autoRestock ??= true;
  if (!Number.isFinite(Number(ops.warrantyTier))) ops.warrantyTier = 1;
  ops.acceptTradeIns ??= true;
  ops.tradeInMargin ??= "fair";
  if (typeof ops.offerFinancing !== "boolean") ops.offerFinancing = isDealer;
  if (!Number.isFinite(Number(ops.minProfitAbs))) ops.minProfitAbs = isDealer ? 1000 : isService ? 250 : 50;
  if (!Number.isFinite(Number(ops.minProfitPct))) ops.minProfitPct = isDealer ? 10 : 15;
  ops.buyerPermissionMode ??= "managers";
  if (!Number.isFinite(Number(ops.targetStockCount))) ops.targetStockCount = isDealer ? 8 : 10;
  ops.teamRoundUsedThisPeriod ??= false;
  if (!Number.isFinite(Number(ops.starRating))) ops.starRating = 4.4;
  if (!Number.isFinite(Number(ops.reviewsCount))) ops.reviewsCount = randomNumber(4, 12);
  ops.soldWithWarranty ??= [];
  ops.pendingClaims ??= [];
  ops.inventory ??= [];
  ops.supplierPool ??= [];
  ops.buyersQueue ??= [];
  ops.activityLog ??= [];
  ops.attractUsedThisPeriod ??= 0;
  ops.totalOpsProfit ??= 0;
  ops.totalDealsClosed ??= 0;
  biz.autoDividendPct = clamp(Math.round(Number(biz.autoDividendPct) || 0), 0, 100);

  // Inicializa permissões individuais por defeito nos funcionários
  (biz.employees || []).forEach(emp => {
    if (isService) {
      emp.canBuyStock = false;
    } else if (typeof emp.canBuyStock !== "boolean") {
      emp.canBuyStock = emp.bizRole === "manager" || emp.bizRole === "submanager";
    }
  });

  // Inicializa parque/stock/serviços iniciais incluídos no investimento inicial da empresa
  if (ops.inventory.length === 0 && !ops._seeded) {
    ops._seeded = true;
    if (isDealer) {
      const starterCount = biz.investment >= 45000 ? 5 : biz.investment >= 26000 ? 4 : 3;
      const perCarCap = Math.max(12000, Math.round((biz.investment * 0.72) / starterCount));
      for (let i = 0; i < starterCount; i++) {
        const v = buildDealershipVehicleEntry(i > 0, perCarCap * (i === 0 ? 1.25 : 0.95));
        if (v) ops.inventory.push(v);
      }
    } else if (isService) {
      (cfg.items || []).forEach(item => {
        ops.inventory.push({
          id: createId("srv"),
          tplId: item.tplId,
          icon: item.icon,
          name: item.name,
          category: item.category,
          opCost: item.opCost ?? Math.round((item.basePrice || 1000) * 0.30),
          basePrice: item.basePrice,
          askPrice: item.basePrice,
          active: true,
          upgraded: false
        });
      });
    } else {
      const starterItems = (cfg.items || []).slice(0, 3);
      starterItems.forEach(item => {
        ops.inventory.push({
          id: createId("inv"),
          tplId: item.tplId,
          icon: item.icon,
          name: item.name,
          category: item.category,
          unitCost: item.cost,
          lotQty: 1,
          basePrice: item.basePrice,
          askPrice: item.basePrice,
          stockQty: clamp(Math.round((item.qty || 8) * 0.35), 3, 6),
          upgraded: false
        });
      });
    }
    // 1 a 2 compradores iniciais à espera (gradual!)
    generateGradualBuyers(biz, randomNumber(1, 2));
  }

  // Migra saves antigos de setores de serviço (remove stock/fornecedores, atualiza preços/custos v2 e garante os 6 serviços)
  if (isService) {
    ops.supplierPool = [];
    const needsServicePricingV2 = ops._servicePricingV2 !== true;
    const existingTplIds = new Set(ops.inventory.map(it => it.tplId));
    ops.inventory.forEach(it => {
      const tpl = (cfg.items || []).find(x => x.tplId === it.tplId);
      if (needsServicePricingV2 && tpl) {
        it.name = tpl.name;
        it.category = tpl.category;
        it.opCost = tpl.opCost;
        const upgBase = it.upgraded ? Math.round((tpl.basePrice * 1.14) / 10) * 10 : tpl.basePrice;
        const upgAsk = it.upgraded ? Math.round((tpl.basePrice * 1.12) / 10) * 10 : tpl.basePrice;
        it.basePrice = upgBase;
        it.askPrice = upgAsk;
      } else if (!Number.isFinite(Number(it.opCost))) {
        it.opCost = tpl?.opCost ?? Math.round((Number(it.basePrice) || 1000) * 0.55);
      }
      if (typeof it.active !== "boolean") it.active = true;
      delete it.stockQty;
      delete it.lotQty;
    });
    (cfg.items || []).forEach(tpl => {
      if (!existingTplIds.has(tpl.tplId)) {
        ops.inventory.push({
          id: createId("srv"),
          tplId: tpl.tplId,
          icon: tpl.icon,
          name: tpl.name,
          category: tpl.category,
          opCost: tpl.opCost ?? Math.round((tpl.basePrice || 1000) * 0.55),
          basePrice: tpl.basePrice,
          askPrice: tpl.basePrice,
          active: true,
          upgraded: false
        });
      }
    });
    if (needsServicePricingV2) {
      ops._servicePricingV2 = true;
      ops.buyersQueue = [];
      generateGradualBuyers(biz, randomNumber(1, 2));
    }
  } else if (!isDealer) {
    // Normaliza unitCost/lotQty e packs de fornecedores em saves antigos de setores de catálogo
    ops.inventory.forEach(it => {
      const tpl = (cfg.items || []).find(x => x.tplId === it.tplId);
      if (it.lotQty !== 1 || !Number.isFinite(Number(it.unitCost)) || Number(it.unitCost) <= 0) {
        it.unitCost = tpl?.cost || Math.max(40, Number(it.unitCost) || Math.round((Number(it.basePrice) || 400) * 0.48));
        it.lotQty = 1;
      }
    });
    const hasLegacyUnderpricedSup = (ops.supplierPool || []).some(s => {
      const tpl = (cfg.items || []).find(x => x.tplId === s.tplId);
      return tpl && s.qty > 1 && s.buyCost < tpl.cost * s.qty * 0.7;
    });
    if (hasLegacyUnderpricedSup) {
      ops.supplierPool = generateBusinessSupplierPool(biz);
    }
  }

  if (!isService && ops.supplierPool.length === 0) {
    ops.supplierPool = generateBusinessSupplierPool(biz);
  }

  // Limpa compradores cujo item já foi vendido ou desativado
  const validIds = new Set(
    ops.inventory
      .filter(it => isDealer ? true : isService ? it.active !== false : (it.stockQty || 0) > 0)
      .map(it => it.id)
  );
  ops.buyersQueue = ops.buyersQueue.filter(q => validIds.has(q.targetItemId));

  return ops;
}

function appendBusinessOpsLog(biz, text, tone = "neutral") {
  ensureBusinessInteractiveState(biz);
  biz.ops.activityLog.unshift({
    text,
    tone,
    year: game?.year || 2026
  });
  biz.ops.activityLog = biz.ops.activityLog.slice(0, 24);
}

/* =========================================
   AÇÕES INTERATIVAS DO JOGADOR NA EMPRESA
========================================= */

function findBusinessById(bizId) {
  return (game?.businesses || []).find(b => b.id === bizId) || null;
}

function transferBusinessTreasury(bizId, mode, amountBase) {
  const biz = findBusinessById(bizId);
  if (!biz) return false;
  ensureBusinessTreasury(biz);
  const amt = Math.max(0, Math.round(Number(amountBase) || 0));
  if (amt <= 0) { showToast("Introduz um valor válido."); return false; }

  if (mode === "inject") {
    if (game.player.bank < amt) {
      showToast(`Sem saldo suficiente na tua conta pessoal (${money(game.player.bank)}).`);
      return false;
    }
    game.player.bank -= amt;
    biz.treasury += amt;
    appendBusinessOpsLog(biz, `Injeção de capital na tesouraria: +${money(amt)}.`, "positive");
    addFinanceEvent(`Injeção de capital em "${biz.name}": -${money(amt)} (conta pessoal → caixa empresa).`);
    showToast(`+${money(amt)} transferido para o caixa de "${biz.name}"!`);
    saveGame();
    renderGame();
    return true;
  }

  if (biz.treasury < amt) {
    showToast(`O caixa de "${biz.name}" só tem ${money(biz.treasury)}.`);
    return false;
  }
  const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
  const tax = Math.round(amt * divTaxRate);
  const net = Math.max(0, amt - tax);
  biz.treasury -= amt;
  game.player.bank += net;
  if (game.tax) {
    game.tax.dividendsThisYear = (Number(game.tax.dividendsThisYear) || 0) + amt;
    game.tax.dividendTaxThisYear = (Number(game.tax.dividendTaxThisYear) || 0) + tax;
  }
  appendBusinessOpsLog(biz, `Distribuição de dividendos: -${money(amt)} do caixa (líquido +${money(net)} · imposto ${money(tax)}).`, "neutral");
  addFinanceEvent(`Dividendos de "${biz.name}": +${money(net)} líquido${tax > 0 ? ` (retenção -${money(tax)})` : ""}.`);
  showToast(`Dividendos recebidos: +${money(net)} na tua conta pessoal!`);
  saveGame();
  renderGame();
  return true;
}

function openBusinessTreasuryModal(bizId, mode = "inject") {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  ensureBusinessTreasury(biz);
  const modal = $("customModal");
  if (!modal) return;
  const factor = getPriceFactor();
  const isInject = mode === "inject";
  const maxBase = isInject ? Math.max(0, Math.floor(game.player.bank)) : Math.max(0, Math.floor(biz.treasury));
  const defaultBase = Math.min(maxBase, Math.max(500, Math.round(maxBase * 0.35)));
  const divTaxPct = typeof getEffectiveDividendTaxRate === "function" ? Math.round(getEffectiveDividendTaxRate() * 100) : 18;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Tesouraria da Empresa">
      <h3>${isInject ? "💶 Injetar Capital na Empresa" : "🏦 Retirar Dividendos"}</h3>
      <p class="muted" style="margin:4px 0 10px;">
        <strong>${escapeHTML(biz.name)}</strong><br>
        Caixa da Empresa: <strong>${money(biz.treasury)}</strong> · Conta Pessoal: <strong>${money(game.player.bank)}</strong>
      </p>
      ${!isInject ? `<small class="muted" style="display:block; margin-bottom:10px;">Retenção de imposto sobre dividendos atual: <strong>${divTaxPct}%</strong> (um Contabilista reduz esta taxa).</small>` : `<small class="muted" style="display:block; margin-bottom:10px;">Sem impostos: reforça o caixa da empresa para comprar stock, carros e pagar despesas.</small>`}
      <div class="input-group">
        <label>Montante (${escapeHTML(getCurrencySymbol())})</label>
        <input type="number" id="bizTreasuryAmtInput" min="100" step="100" value="${Math.round(defaultBase * factor)}">
      </div>
      <div class="biz-chip-row" style="margin-bottom:12px;">
        <button type="button" class="biz-seg-btn" data-t-pct="0.25">25%</button>
        <button type="button" class="biz-seg-btn" data-t-pct="0.50">50%</button>
        <button type="button" class="biz-seg-btn" data-t-pct="1">Tudo (${money(maxBase)})</button>
      </div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="bizTreasuryConfirmBtn">${isInject ? "Transferir para Empresa" : "Retirar para Conta Pessoal"}</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  modal.querySelectorAll("[data-t-pct]").forEach(btn => {
    btn.onclick = () => {
      const pct = Number(btn.dataset.tPct) || 0.25;
      const input = $("bizTreasuryAmtInput");
      if (input) input.value = String(Math.round(maxBase * pct * factor));
    };
  });

  $("bizTreasuryConfirmBtn").onclick = () => {
    const valLocal = Number($("bizTreasuryAmtInput")?.value) || 0;
    const valBase = Math.round(valLocal / factor);
    if (transferBusinessTreasury(biz.id, mode, valBase)) {
      closeCustomModal();
    }
  };
}

function toggleBusinessFinancing(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.offerFinancing = !ops.offerFinancing;
  showToast(ops.offerFinancing
    ? "🏦 Financiamento bancário ativo (+4% comissão nos carros financiados)."
    : "Financiamento a clientes desativado.");
  saveGame();
  renderActiveBusinessConsole();
}

function resolveBusinessWarrantyClaim(bizId, claimId, action = "honor") {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const idx = (ops.pendingClaims || []).findIndex(c => c.id === claimId);
  if (idx === -1) return;
  const claim = ops.pendingClaims[idx];
  ops.pendingClaims.splice(idx, 1);

  if (action === "honor") {
    const rawCost = Math.max(0, Math.round(Number(claim.repairCost) || 0));
    const insured = Boolean(biz.hasInsurance);
    const cost = insured ? Math.round(rawCost * 0.35) : rawCost;
    if (biz.treasury >= cost) {
      biz.treasury -= cost;
    } else {
      const shortfall = cost - biz.treasury;
      biz.treasury = 0;
      game.player.bank -= shortfall;
    }
    const rating = updateBusinessStarRating(biz, 4.9);
    biz.reputation = clamp((biz.reputation || 65) + 3);
    appendBusinessOpsLog(biz, `🛡️ Garantia honrada para ${claim.customerName} (${claim.itemLabel} · -${money(cost)}${insured ? " · seguro cobriu 65%" : ""}). Avaliação: ★ ${rating.toFixed(1)}.`, "positive");
    addFinanceEvent(`Garantia "${biz.name}" (${claim.itemLabel}${insured ? " · c/ seguro" : ""}): -${money(cost)}.`);
    showToast(`🛡️ Garantia honrada!${insured ? " Seguro cobriu 65%." : ""} Reputação subiu (★ ${rating.toFixed(1)}).`);
  } else {
    const rating = updateBusinessStarRating(biz, 1.4);
    biz.reputation = clamp((biz.reputation || 65) - 7, 15, 100);
    if (Math.random() < 0.38) {
      const fine = Math.round((Number(claim.repairCost) || 350) * 1.45);
      if (biz.treasury >= fine) {
        biz.treasury -= fine;
      } else {
        const shortfall = fine - biz.treasury;
        biz.treasury = 0;
        game.player.bank -= shortfall;
      }
      appendBusinessOpsLog(biz, `⚖️ Recusaste garantia a ${claim.customerName} e perdeste no Tribunal de Consumo (-${money(fine)} · ★ ${rating.toFixed(1)}).`, "negative");
      addEvent(`⚖️ Um cliente de "${biz.name}" ganhou uma queixa de garantia no Tribunal de Consumo: multa de ${money(fine)}!`, "negative");
      showToast(`⚖️ Queixa perdida! Multa de ${money(fine)} e avaliação caiu para ★ ${rating.toFixed(1)}.`);
    } else {
      appendBusinessOpsLog(biz, `🚫 Recusaste garantia a ${claim.customerName} (${claim.itemLabel}). Cliente deixou 1★ (média ★ ${rating.toFixed(1)}).`, "negative");
      showToast(`Garantia recusada. Avaliação desceu para ★ ${rating.toFixed(1)}.`);
    }
  }
  saveGame();
  renderGame();
}

function ensureBusinessExpansionState(biz) {
  if (!biz) return { hasInsurance: false, branches: [], franchises: 0 };
  if (typeof biz.hasInsurance !== "boolean") biz.hasInsurance = false;
  if (!Array.isArray(biz.branches)) biz.branches = [];
  biz.franchises = Math.max(0, Math.round(Number(biz.franchises) || 0));
  return biz;
}

function getBusinessInsuranceAnnualCost(biz) {
  const base = Math.max(600, Math.round((Number(biz?.investment) || 2000) * 0.018));
  const branchExtra = (Array.isArray(biz?.branches) ? biz.branches.length : 0) * Math.round(base * 0.32);
  return base + branchExtra;
}

function toggleBusinessInsurance(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  ensureBusinessExpansionState(biz);
  biz.hasInsurance = !biz.hasInsurance;
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
  const cost = getBusinessInsuranceAnnualCost(biz);
  appendBusinessOpsLog(
    biz,
    biz.hasInsurance
      ? `🛡️ Seguro Empresarial ativado (${money(cost)}/ano · cobre 65% de garantias e 85% de sinistros/processos).`
      : "🛡️ Seguro Empresarial cancelado.",
    biz.hasInsurance ? "positive" : "neutral"
  );
  showToast(biz.hasInsurance
    ? `🛡️ Seguro Empresarial ativo (${money(cost)}/ano)!`
    : "Seguro Empresarial desativado.");
  saveGame();
  renderGame();
}

function getBusinessBranchCost(biz) {
  ensureBusinessExpansionState(biz);
  const count = biz.branches.length;
  const base = Math.max(12000, Math.round((Number(biz?.investment) || 10000) * 0.45));
  return Math.round(base * (1 + count * 0.18));
}

function getBusinessFranchiseInfo(biz) {
  ensureBusinessExpansionState(biz);
  const rep = Number(biz?.reputation) || 65;
  const count = biz.franchises || 0;
  const maxFranchises = 12;
  const unlocked = rep >= 78 && (biz.branches.length >= 1 || (Number(biz.yearsActive) || 0) >= 2);
  const entryFee = Math.max(8500, Math.round((Number(biz?.investment) || 10000) * 0.22 * (1 + rep / 180)));
  const annualRoyaltyEach = Math.max(1800, Math.round((Number(biz?.investment) || 10000) * 0.065));
  return { count, maxFranchises, unlocked, entryFee, annualRoyaltyEach, rep };
}

function openBusinessBranchModal(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  ensureBusinessExpansionState(biz);
  ensureBusinessTreasury(biz);
  const cost = getBusinessBranchCost(biz);
  const rep = Math.round(biz.reputation || 65);
  if (rep < 68) {
    showToast(`Precisas de reputação ≥ 68% para abrir uma filial (atual: ${rep}%).`);
    return;
  }
  const existingCities = new Set([game.player.city, ...biz.branches.map(br => br.city)]);
  const countryCities = (worldCountriesDatabase?.[game.player.country]?.cities || ["Lisboa", "Porto", "Braga", "Coimbra", "Faro", "Funchal"])
    .filter(c => !existingCities.has(c));
  const intlFallback = ["Madrid", "Paris", "Londres", "Milão", "Zurique", "Nova Iorque", "São Paulo", "Dubai"]
    .filter(c => !existingCities.has(c));
  const cityChoices = [...countryCities.slice(0, 4), ...intlFallback].slice(0, 6);

  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Abrir Nova Filial">
      <h3>🏬 Abrir Nova Filial</h3>
      <p class="muted" style="margin:6px 0 10px;">
        <strong>${escapeHTML(biz.name)}</strong> · Filiais atuais: <strong>${biz.branches.length}</strong><br>
        Custo de abertura: <strong>${money(cost)}</strong> (sai do Caixa da Empresa, ou completa da Conta Pessoal).<br>
        Cada filial aumenta a receita base em <strong>+38%</strong> e atrai mais clientes.
      </p>
      <div class="button-list" id="branchCityList">
        ${cityChoices.map(city => `
          <button type="button" class="secondary-btn full-width" data-branch-city="${escapeHTML(city)}">
            📍 Abrir Filial em ${escapeHTML(city)} (-${money(cost)})
          </button>
        `).join("")}
      </div>
      <div class="modal-buttons" style="margin-top:10px;">
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  modal.querySelectorAll("[data-branch-city]").forEach(btn => {
    btn.onclick = () => {
      if (confirmOpenBusinessBranch(biz.id, btn.dataset.branchCity)) {
        closeCustomModal();
      }
    };
  });
}

function confirmOpenBusinessBranch(bizId, cityName) {
  const biz = findBusinessById(bizId);
  if (!biz) return false;
  ensureBusinessExpansionState(biz);
  ensureBusinessTreasury(biz);
  const cost = getBusinessBranchCost(biz);
  const rep = Math.round(biz.reputation || 65);
  if (rep < 68) {
    showToast(`Precisas de reputação ≥ 68% (atual: ${rep}%).`);
    return false;
  }
  const available = biz.treasury + Math.max(0, game.player.bank);
  if (available < cost) {
    showToast(`Capital insuficiente entre Caixa e Conta Pessoal (precisas de ${money(cost)}).`);
    return false;
  }
  if (biz.treasury >= cost) {
    biz.treasury -= cost;
  } else {
    const shortfall = cost - biz.treasury;
    biz.treasury = 0;
    game.player.bank -= shortfall;
  }
  const cleanCity = String(cityName || "Porto").trim();
  biz.branches.push({
    id: createId("br"),
    city: cleanCity,
    openedYear: game?.year || 2026,
    investment: cost
  });
  biz.reputation = clamp((biz.reputation || 65) + 4);
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
  appendBusinessOpsLog(biz, `🏬 Nova filial inaugurada em ${cleanCity} (-${money(cost)} · +38% receita base)!`, "positive");
  addFinanceEvent(`Abertura de filial "${biz.name}" (${cleanCity}): -${money(cost)}.`);
  addEvent(`🏬 Inauguraste uma nova filial de "${biz.name}" em ${cleanCity}!`, "positive");
  addLocalNews({ category: "💼 Economia", tone: "positive", title: `"${biz.name}" expande-se e inaugura nova filial em ${cleanCity}!` });
  showToast(`🏬 Filial aberta em ${cleanCity}!`);
  saveGame();
  renderGame();
  return true;
}

function sellBusinessFranchise(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return false;
  ensureBusinessExpansionState(biz);
  ensureBusinessTreasury(biz);
  const info = getBusinessFranchiseInfo(biz);
  if (!info.unlocked) {
    showToast("Para vender franchising precisas de reputação ≥ 78% e pelo menos 1 filial ou 2 anos de atividade.");
    return false;
  }
  if (info.count >= info.maxFranchises) {
    showToast(`Já atingiste o limite máximo de ${info.maxFranchises} licenciados para esta marca.`);
    return false;
  }
  biz.franchises += 1;
  biz.treasury += info.entryFee;
  biz.reputation = clamp((biz.reputation || 65) + 2);
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
  appendBusinessOpsLog(biz, `🌐 Nova licença de franchising #${biz.franchises} vendida! Taxa de entrada +${money(info.entryFee)} no caixa · +${money(info.annualRoyaltyEach)}/ano em royalties.`, "positive");
  addFinanceEvent(`Franchising "${biz.name}" (licença #${biz.franchises} · caixa): +${money(info.entryFee)}.`);
  addEvent(`🌐 Vendeste uma licença de franchising da marca "${biz.name}" (+${money(info.entryFee)} e royalties anuais)!`, "positive");
  showToast(`🌐 Franchising #${biz.franchises} vendido (+${money(info.entryFee)} no caixa)!`);
  saveGame();
  renderGame();
  return true;
}

function getEligibleFamilyForBusiness(biz) {
  if (!biz || !game) return [];
  const playerCountry = game.player?.country || "Portugal";
  const allowedRels = ["Filho", "Filha", "Esposa", "Marido", "Cônjuge", "Namorado", "Namorada", "Irmão", "Irmã", "Pai", "Mãe"];
  return (game.family || []).filter(m =>
    m && m.alive
    && allowedRels.includes(m.relation)
    && (Number(m.age) || 0) >= 18
    && (Number(m.age) || 0) <= 72
    && (m.country || playerCountry) === playerCountry
    && !m.inCurrentBiz
    && !(biz.employees || []).some(e => e.id === m.id)
  );
}

function hireFamilyMemberIntoBusiness(bizId, memberId, roleId = "staff") {
  const biz = findBusinessById(bizId);
  if (!biz) return false;
  ensureBusinessEmployees(biz);
  const member = (game.family || []).find(f => f.id === memberId && f.alive);
  if (!member) { showToast("Familiar não encontrado."); return false; }
  if (member.inCurrentBiz || (biz.employees || []).some(e => e.id === member.id)) {
    showToast(`${member.name} já trabalha numa das tuas empresas.`);
    return false;
  }
  if ((Number(member.age) || 0) < 18) {
    showToast(`${member.name} precisa de ter pelo menos 18 anos.`);
    return false;
  }

  const rInfo = typeof getBusinessStaffRoleInfo === "function" ? getBusinessStaffRoleInfo(roleId) : { id: roleId, label: "Funcionário/a", icon: "👷" };
  const stdSalary = typeof calcBusinessEmployeeSalary === "function" ? calcBusinessEmployeeSalary(biz, roleId) : 12600;
  const familySalary = Math.max(7200, Math.round((stdSalary * 0.80) / 100) * 100);

  member.bizId = biz.id;
  member.bizName = biz.name;
  member.bizRole = roleId;
  member.bizSalary = familySalary;
  member.bizPerformance = clamp(Math.max(Number(member.bizPerformance) || 82, 82) + 8, 70, 99);
  member.canBuyStock = roleId === "manager" || roleId === "submanager";
  member.inCurrentBiz = true;
  member.isFamilyHire = true;
  member.relationship = clamp((member.relationship || 60) + 12);

  biz.employees.push(member);
  biz.staff = biz.employees.length;
  biz.reputation = clamp((biz.reputation || 65) + 2);
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;

  appendBusinessOpsLog(biz, `👨‍👩‍👧 ${member.name} (${member.relation}) juntou-se à empresa como ${rInfo.label} (${money(familySalary)}/ano).`, "positive");
  addEvent(`👨‍👩‍👧 Convidaste ${member.name} (${member.relation}) para trabalhar em "${biz.name}" como ${rInfo.label}!`, "positive");
  showToast(`👨‍👩‍👧 ${member.name} entrou na equipa de "${biz.name}"!`);
  saveGame();
  renderGame();
  return true;
}

function openHireFamilyIntoBusinessModal(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const cfg = getBusinessSectorConfig(biz.typeId);
  const staffBtnLbl = (cfg.staffActionLabel || "👷 +Funcionário").replace("+", "");
  const eligible = getEligibleFamilyForBusiness(biz);
  const modal = $("customModal");
  if (!modal) return;

  const listHtml = eligible.length === 0
    ? `<p class="muted" style="margin:8px 0;">Não tens familiares adultos (18–72 anos) disponíveis no teu país para contratar neste momento.</p>`
    : eligible.map(m => `
        <div class="person-card" style="flex-direction:column; align-items:stretch; gap:8px; margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="person-avatar">${typeof renderAvatarImgHTML === "function" ? renderAvatarImgHTML(m, false, m.name) : "👤"}</div>
            <div style="flex:1; min-width:0;">
              <strong>${escapeHTML(m.name)} ${escapeHTML(m.surname || "")}</strong>
              <small style="display:block; color:var(--text-muted);">${escapeHTML(m.relation)} · ${m.age} anos · Relação ${m.relationship}%</small>
            </div>
          </div>
          <div class="biz-chip-row">
            <button type="button" class="small-btn" onclick="if (hireFamilyMemberIntoBusiness('${biz.id}', '${m.id}', 'staff')) closeCustomModal();">${escapeHTML(staffBtnLbl)}</button>
            <button type="button" class="small-btn" onclick="if (hireFamilyMemberIntoBusiness('${biz.id}', '${m.id}', 'secretary')) closeCustomModal();">🗂️ Secretário/a</button>
            <button type="button" class="small-btn" onclick="if (hireFamilyMemberIntoBusiness('${biz.id}', '${m.id}', 'manager')) closeCustomModal();">👔 Gerente</button>
          </div>
        </div>
      `).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Contratar Familiar">
      <h3>👨‍👩‍👧 Negócio Familiar · ${escapeHTML(biz.name)}</h3>
      <p class="muted" style="margin:4px 0 10px;">Sem taxa de contratação, -20% no salário e +desempenho por lealdade familiar.</p>
      <div style="max-height:52vh; overflow-y:auto;">${listHtml}</div>
      <button type="button" class="secondary-btn full-width" style="margin-top:10px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function buyBusinessSupplierItem(bizId, supId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const idx = ops.supplierPool.findIndex(s => s.id === supId);
  if (idx === -1) return;
  const sup = ops.supplierPool[idx];

  if (biz.treasury < sup.buyCost) {
    showToast(`Caixa de "${biz.name}" insuficiente (${money(biz.treasury)} / precisa ${money(sup.buyCost)}). Injeta capital no topo!`);
    return;
  }

  biz.treasury -= sup.buyCost;
  if (cfg.mode === "dealership") {
    const policy = getBusinessPolicyTier(biz);
    const minReq = getBusinessMinRequiredProfit(biz, sup.buyCost);
    const minAskForProfit = Math.ceil(((sup.buyCost + minReq) / Math.max(0.5, 1 - (policy.costPct || 0))) / 50) * 50;
    const purchased = {
      ...sup,
      id: createId("dlr_v"),
      askPrice: Math.max(sup.askPrice || 0, minAskForProfit)
    };
    ops.inventory.unshift(purchased);
    ops.supplierPool.splice(idx, 1);
    appendBusinessOpsLog(biz, `Compraste ${purchased.brand} ${purchased.name} (${purchased.colorName}) por ${money(sup.buyCost)} (venda definida: ${money(purchased.askPrice)}).`, "neutral");
    addFinanceEvent(`Stand "${biz.name}" · Compra de ${purchased.brand} ${purchased.name} (caixa): -${money(sup.buyCost)}.`);
    showToast(`${purchased.brand} ${purchased.name} entrou no parque do stand!`);
  } else {
    const lotQty = Math.max(1, Number(sup.qty) || 3);
    const perUnitBuy = Math.max(20, Math.round(Number(sup.unitCost) || (sup.buyCost / lotQty)));
    const existing = ops.inventory.find(it => it.tplId === sup.tplId);
    if (existing) {
      existing.stockQty = (existing.stockQty || 0) + lotQty;
      existing.unitCost = perUnitBuy;
      existing.lotQty = 1;
    } else {
      ops.inventory.push({
        id: createId("inv"),
        tplId: sup.tplId,
        icon: sup.icon,
        name: sup.name,
        category: sup.category,
        unitCost: perUnitBuy,
        lotQty: 1,
        basePrice: sup.basePrice,
        askPrice: sup.basePrice,
        stockQty: lotQty,
        upgraded: false
      });
    }
    appendBusinessOpsLog(biz, `Adquiriste +${lotQty}× ${sup.name} por ${money(sup.buyCost)} (${money(perUnitBuy)}/un.).`, "neutral");
    addFinanceEvent(`Empresa "${biz.name}" · Stock (${sup.name} · caixa): -${money(sup.buyCost)}.`);
    showToast(`Stock de "${sup.name}" reforçado (+${lotQty})!`);
  }

  // Se não há compradores ainda, aparece 1 interessado naturalmente
  if (ops.buyersQueue.length === 0) {
    generateGradualBuyers(biz, 1);
  }
  saveGame();
  renderGame();
}

function transferDealershipVehicleToGarage(bizId, itemId) {
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    showToast("Indisponível enquanto estás na prisão.");
    return;
  }
  const biz = findBusinessById(bizId);
  if (!biz || biz.typeId !== "dealership") return;
  const ops = ensureBusinessInteractiveState(biz);
  const idx = ops.inventory.findIndex(v => v.id === itemId);
  if (idx === -1) return;
  const item = ops.inventory[idx];

  const tplPool = item.type === "bike"
    ? (typeof availableBikes !== "undefined" ? availableBikes : [])
    : (typeof availableCars !== "undefined" ? availableCars : []);
  const tpl = tplPool.find(t =>
    (item.templateId && t.id === item.templateId)
    || (t.name === item.name && (!item.brand || t.brand === item.brand))
  ) || null;

  const reqLic = item.reqLicense || tpl?.reqLicense || (item.type === "bike" ? "bikeA" : "carB");
  if (!game.player.licenses?.[reqLic]) {
    const licName = typeof licenseRules !== "undefined" && licenseRules[reqLic] ? licenseRules[reqLic].name : reqLic;
    showToast(`Precisas da ${licName} para passar esta viatura para a tua Garagem Pessoal!`);
    return;
  }

  ops.inventory.splice(idx, 1);
  ops.buyersQueue = ops.buyersQueue.filter(q => q.targetItemId !== itemId);

  game.vehicles ??= [];
  const fullName = `${item.brand || tpl?.brand || ""} ${item.name || tpl?.name || "Viatura"}`.trim();
  const tier = item.tier || tpl?.tier || "common";
  const visual = item.visual || tpl?.visual || (item.type === "bike" ? "yamaha_aerox" : "toyota_yaris");
  const val = item.marketValue || item.askPrice || item.buyCost || tpl?.price || 15000;
  const classicTiers = ["exotic", "luxury"];

  game.vehicles.push({
    id: createId("veh"),
    templateId: item.templateId || tpl?.id || null,
    name: fullName,
    brand: item.brand || tpl?.brand || "",
    model: item.name || tpl?.name || fullName,
    type: item.type || "car",
    tier,
    visual,
    color: item.colorHex || tpl?.color || "#3b82f6",
    colorName: item.colorName || tpl?.colorName || "Cor padrão",
    imageSrc: item.imageSrc || null,
    km: item.km || 0,
    condition: item.condition ?? 95,
    insuranceTier: "basic",
    inspectionDue: false,
    monthsSinceInspection: 0,
    value: val,
    originalValue: item.basePrice || tpl?.price || val,
    ageMonths: (item.ageYears || 0) * 12,
    isClassic: classicTiers.includes(tier) || ["vespa_primavera", "harley_iron883", "triumph_t120"].includes(visual),
    annualCost: item.annualCost || tpl?.annualCost || (item.type === "bike" ? 450 : 950)
  });

  appendBusinessOpsLog(biz, `Transferiste ${fullName} do Stand para a tua Garagem Pessoal.`, "neutral");
  addEvent(`🚘 Transferiste ${fullName} do teu Stand "${biz.name}" para a tua Garagem Pessoal!`, "positive");
  showToast(`🚘 ${fullName} transferido para a Garagem Pessoal (${game.vehicles.length} no total)!`);
  saveGame();
  renderGame();
}

function transferGarageVehicleToDealership(vehId, bizId) {
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    showToast("Indisponível enquanto estás na prisão.");
    return;
  }
  const biz = findBusinessById(bizId);
  if (!biz || biz.typeId !== "dealership") return;
  const ops = ensureBusinessInteractiveState(biz);
  const vIdx = (game.vehicles || []).findIndex(v => v.id === vehId);
  if (vIdx === -1) return;
  const v = game.vehicles[vIdx];

  game.vehicles.splice(vIdx, 1);
  const ageYears = Math.max(0, Math.floor((v.ageMonths || 0) / 12));
  const marketValue = Math.max(500, Math.round(v.value || 5000));
  const askPrice = Math.round((marketValue * 1.08) / 100) * 100;

  ops.inventory.unshift({
    id: createId("dlr_v"),
    templateId: v.templateId || null,
    type: v.type || "car",
    isUsed: (v.km || 0) > 0 || ageYears > 0,
    brand: v.brand || "",
    name: v.model || v.name,
    visual: v.visual || (v.type === "bike" ? "yamaha_aerox" : "toyota_yaris"),
    reqLicense: v.type === "bike" ? "bikeA" : "carB",
    annualCost: v.annualCost || (v.type === "bike" ? 450 : 950),
    basePrice: v.originalValue || marketValue,
    category: v.type === "bike" ? "Motociclo" : "Automóvel",
    tier: v.tier || "common",
    colorName: v.colorName || "Cor padrão",
    colorHex: v.color || "#3b82f6",
    imageSrc: v.imageSrc || null,
    ageYears,
    km: v.km || 0,
    condition: Math.round(v.condition ?? 90),
    marketValue,
    buyCost: marketValue,
    askPrice,
    prepared: (v.condition ?? 90) >= 92,
    isTradeIn: false
  });

  if (ops.buyersQueue.length === 0) {
    generateGradualBuyers(biz, 1);
  }
  appendBusinessOpsLog(biz, `Colocaste ${v.name} da tua Garagem Pessoal em exposição no Stand (${money(askPrice)}).`, "neutral");
  addEvent(`🅿️ Enviaste ${v.name} da tua garagem para venda no Stand "${biz.name}".`, "neutral");
  showToast(`🅿️ ${v.name} colocado em exposição no Stand "${biz.name}"!`);
  saveGame();
  renderGame();
}

function refreshBusinessSuppliers(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.supplierPool = generateBusinessSupplierPool(biz);
  showToast("Lista de fornecedores atualizada!");
  saveGame();
  renderActiveBusinessConsole();
}

function adjustBusinessItemPrice(bizId, itemId, deltaPct) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const item = ops.inventory.find(i => i.id === itemId);
  if (!item) return;
  const unitBaseCost = item.buyCost || item.opCost || item.unitCost || 100;
  const minP = Math.max(40, Math.round(unitBaseCost * 0.75));
  const maxP = Math.round((item.marketValue || item.basePrice || 500) * 2.2);
  const next = clamp(Math.round((item.askPrice * (1 + deltaPct)) / 10) * 10, minP, maxP);
  item.askPrice = next;
  saveGame();
  renderActiveBusinessConsole();
}

function toggleBusinessServiceActive(bizId, itemId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const cfg = getBusinessSectorConfig(biz.typeId);
  if (cfg.mode !== "service") return;
  const ops = ensureBusinessInteractiveState(biz);
  const item = ops.inventory.find(i => i.id === itemId);
  if (!item) return;
  const activeCount = ops.inventory.filter(i => i.active !== false).length;
  if (item.active !== false && activeCount <= 1) {
    showToast("Mantém pelo menos 1 serviço ativo para continuar a receber clientes.");
    return;
  }
  item.active = item.active === false;
  if (!item.active) {
    ops.buyersQueue = ops.buyersQueue.filter(q => q.targetItemId !== item.id);
    showToast(`⏸️ "${item.name}" pausado.`);
  } else {
    showToast(`✅ "${item.name}" reativado!`);
  }
  saveGame();
  renderActiveBusinessConsole();
}

function openSetBusinessItemPriceModal(bizId, itemId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const item = ops.inventory.find(i => i.id === itemId);
  if (!item) return;
  const modal = $("customModal");
  if (!modal) return;
  const factor = getPriceFactor();
  const curLocal = Math.round(item.askPrice * factor);
  const refVal = item.marketValue || item.basePrice || item.askPrice;
  const itemName = item.brand ? `${item.brand} ${item.name}` : item.name;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Definir Preço de Venda">
      <h3>🏷️ Definir Preço de Venda</h3>
      <p class="muted" style="margin: 4px 0 10px;"><strong>${escapeHTML(itemName)}</strong> · Valor de referência: ${money(refVal)}</p>
      <div class="input-group">
        <label>Novo Preço (${escapeHTML(getCurrencySymbol())})</label>
        <input type="number" id="bizCustomPriceInput" min="10" step="50" value="${curLocal}">
      </div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="bizCustomPriceSaveBtn">Guardar Preço</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("bizCustomPriceSaveBtn").onclick = () => {
    const valLocal = Number($("bizCustomPriceInput")?.value);
    const valBase = Math.round((valLocal || 0) / factor);
    if (!valBase || valBase < 10) { showToast("Introduz um preço válido."); return; }
    item.askPrice = valBase;
    closeCustomModal();
    saveGame();
    renderActiveBusinessConsole();
    showToast(`Preço atualizado para ${money(valBase)}!`);
  };
}

function prepareBusinessItem(bizId, itemId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const item = ops.inventory.find(i => i.id === itemId);
  if (!item) return;

  if (cfg.mode === "dealership") {
    if (item.prepared) { showToast("Esta viatura já foi revista e preparada."); return; }
    const cost = Math.max(250, Math.round(item.buyCost * 0.045));
    if (biz.treasury < cost) { showToast(`Caixa da empresa insuficiente (${money(biz.treasury)} / precisa ${money(cost)}).`); return; }
    biz.treasury -= cost;
    item.prepared = true;
    item.condition = clamp((item.condition || 80) + 12, 75, 100);
    item.buyCost += cost;
    item.marketValue = Math.round((item.marketValue * 1.07) / 50) * 50;
    const policy = getBusinessPolicyTier(biz);
    const minReq = getBusinessMinRequiredProfit(biz, item.buyCost);
    const minAskForProfit = Math.ceil(((item.buyCost + minReq) / Math.max(0.5, 1 - (policy.costPct || 0))) / 50) * 50;
    item.askPrice = Math.max(minAskForProfit, Math.round((item.askPrice * 1.06) / 50) * 50);
    appendBusinessOpsLog(biz, `Revisão & Detailing em ${item.brand} ${item.name} (-${money(cost)}). Valorizado!`, "positive");
    addFinanceEvent(`Stand "${biz.name}" · Revisão (${item.brand} ${item.name} · caixa): -${money(cost)}.`);
    showToast("Viatura revista e valorizada para venda!");
  } else if (cfg.mode === "service") {
    if (item.upgraded) { showToast("Este serviço já foi modernizado."); return; }
    const estUnitMargin = Math.max(400, (Number(item.basePrice) || 1000) - (Number(item.opCost) || Math.round((Number(item.basePrice) || 1000) * 0.55)));
    const cost = Math.min(35000, Math.max(450, Math.round((estUnitMargin * 0.65) / 50) * 50));
    if (biz.treasury < cost) { showToast(`Caixa da empresa insuficiente (${money(biz.treasury)} / precisa ${money(cost)}).`); return; }
    biz.treasury -= cost;
    item.upgraded = true;
    item.basePrice = Math.round((item.basePrice * 1.14) / 10) * 10;
    item.askPrice = Math.round((item.askPrice * 1.12) / 10) * 10;
    appendBusinessOpsLog(biz, `Modernizaste "${item.name}" (-${money(cost)}). Tarifas valorizadas!`, "positive");
    showToast(`"${item.name}" modernizado e valorizado!`);
  } else {
    if (item.upgraded) { showToast("Este item já está na versão melhorada."); return; }
    const cost = Math.max(150, Math.round((item.unitCost || 400) * 0.35));
    if (biz.treasury < cost) { showToast(`Caixa da empresa insuficiente (${money(biz.treasury)} / precisa ${money(cost)}).`); return; }
    biz.treasury -= cost;
    item.upgraded = true;
    item.basePrice = Math.round((item.basePrice * 1.12) / 10) * 10;
    item.askPrice = Math.round((item.askPrice * 1.10) / 10) * 10;
    appendBusinessOpsLog(biz, `Melhoraste a qualidade de "${item.name}" (-${money(cost)}).`, "positive");
    showToast(`"${item.name}" melhorado e valorizado!`);
  }
  saveGame();
  renderGame();
}

function setBusinessWarrantyTier(bizId, tierIdx) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.warrantyTier = clamp(Number(tierIdx) || 0, 0, 3);
  saveGame();
  renderActiveBusinessConsole();
}

function toggleBusinessTradeIns(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.acceptTradeIns = !ops.acceptTradeIns;
  saveGame();
  renderActiveBusinessConsole();
}

function setBusinessTradeInMargin(bizId, marginMode) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.tradeInMargin = marginMode;
  saveGame();
  renderActiveBusinessConsole();
}

function toggleBusinessAutoManage(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.autoManage = !ops.autoManage;
  showToast(ops.autoManage ? "🤖 Equipa em modo automático ativo (também podes gerir manualmente)." : "✋ Modo 100% manual ativado.");
  saveGame();
  renderGame();
}

function toggleBusinessAutoRestock(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.autoRestock = !ops.autoRestock;
  saveGame();
  renderActiveBusinessConsole();
}

function setBusinessMinProfitAbs(bizId, amount) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.minProfitAbs = Math.max(0, Math.round(Number(amount) || 0));
  saveGame();
  renderActiveBusinessConsole();
}

function setBusinessMinProfitPct(bizId, pct) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.minProfitPct = clamp(Math.round(Number(pct) || 0), 0, 80);
  saveGame();
  renderActiveBusinessConsole();
}

function openCustomMinProfitModal(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const modal = $("customModal");
  if (!modal) return;
  const factor = getPriceFactor();
  const curAbsLocal = Math.round((ops.minProfitAbs || 0) * factor);
  const curPct = Math.round(ops.minProfitPct || 0);

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Definir Lucro Mínimo por Negócio">
      <h3>⚖️ Lucro Mínimo por Negócio</h3>
      <p class="muted" style="margin: 4px 0 10px;">A empresa e a equipa só aceitam negócios (e só compram stock) que cumpram o maior destes dois limites.</p>
      <div class="input-group">
        <label>Lucro mínimo fixo (${escapeHTML(getCurrencySymbol())})</label>
        <input type="number" id="bizMinProfitAbsInput" min="0" step="50" value="${curAbsLocal}">
      </div>
      <div class="input-group">
        <label>Margem mínima (% sobre custo)</label>
        <input type="number" id="bizMinProfitPctInput" min="0" max="80" step="1" value="${curPct}">
      </div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="bizMinProfitSaveBtn">Guardar Regra</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("bizMinProfitSaveBtn").onclick = () => {
    const absLocal = Math.max(0, Number($("bizMinProfitAbsInput")?.value) || 0);
    const pctVal = clamp(Math.round(Number($("bizMinProfitPctInput")?.value) || 0), 0, 80);
    ops.minProfitAbs = Math.max(0, Math.round(absLocal / factor));
    ops.minProfitPct = pctVal;
    closeCustomModal();
    saveGame();
    renderActiveBusinessConsole();
    showToast(`Lucro mínimo definido: ${money(ops.minProfitAbs)} ou ${ops.minProfitPct}%!`);
  };
}

function getBusinessBuyerPermLabel(mode) {
  const labels = {
    owner_only: "Só Eu",
    managers: "Gerentes",
    managers_secretaries: "Gerentes & Secretários",
    all_staff: "Toda a Equipa",
    custom: "Por Funcionário"
  };
  return labels[mode] || "Gerentes";
}

function setBusinessBuyerPermissionMode(bizId, mode) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const valid = ["owner_only", "managers", "managers_secretaries", "all_staff", "custom"];
  if (!valid.includes(mode)) return;
  ops.buyerPermissionMode = mode;
  const authCount = getAuthorizedBusinessBuyers(biz).length;
  showToast(mode === "owner_only"
    ? "🔑 Apenas tu podes comprar viaturas/stock."
    : `🔑 Compras autorizadas: ${getBusinessBuyerPermLabel(mode)} (${authCount} func.).`);
  saveGame();
  renderActiveBusinessConsole();
}

function toggleEmployeeBuyPermission(bizId, empId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const emps = (biz.employees || []).filter(e => e.alive !== false);
  const target = emps.find(e => e.id === empId);
  if (!target) return;

  // Se estava num modo por cargo, copia as permissões efetivas antes de passar a personalizado
  if (ops.buyerPermissionMode !== "custom") {
    emps.forEach(e => {
      e.canBuyStock = isEmployeeAuthorizedBuyer(biz, e);
    });
    ops.buyerPermissionMode = "custom";
  }
  target.canBuyStock = !target.canBuyStock;
  showToast(target.canBuyStock
    ? `🔑 ${target.name} agora pode comprar viaturas/stock!`
    : `🔒 Permissão de compra removida a ${target.name}.`);
  saveGame();
  renderActiveBusinessConsole();
}

function setBusinessTargetStock(bizId, count) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  ops.targetStockCount = clamp(Math.round(Number(count) || 8), 2, 24);
  saveGame();
  renderActiveBusinessConsole();
}

function attractBusinessBuyer(bizId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const maxQueue = getBusinessMaxBuyersQueue(biz);
  if (ops.inventory.length === 0) {
    showToast("Adiciona primeiro viaturas/stock em 'Stock & Preços' para atrair compradores.");
    return;
  }
  if (ops.buyersQueue.length >= maxQueue) {
    showToast(`Já tens ${maxQueue} clientes interessados à espera! Atende primeiro alguns deles.`);
    return;
  }
  if ((ops.attractUsedThisPeriod || 0) >= 2) {
    showToast("Já fizeste divulgação local neste período — novos compradores vão chegar com o passar do tempo!");
    return;
  }
  const cost = Math.max(120, Math.round((biz.investment || 2000) * 0.015));
  if (biz.treasury < cost) {
    showToast(`Caixa da empresa insuficiente (${money(biz.treasury)} / precisa ${money(cost)}).`);
    return;
  }
  biz.treasury -= cost;
  ops.attractUsedThisPeriod = (ops.attractUsedThisPeriod || 0) + 1;
  const added = generateGradualBuyers(biz, 1);
  if (added > 0) {
    appendBusinessOpsLog(biz, `Anúncio local (-${money(cost)} do caixa) trouxe 1 novo interessado.`, "positive");
    showToast("📣 Chegou 1 novo comprador interessado!");
  }
  saveGame();
  renderGame();
}

function closeBusinessDealWithBuyer(biz, buyer, handledByLabel = "Tu") {
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const fin = computeBusinessDealFinancials(biz, buyer);

  if (cfg.mode === "dealership") {
    const vIdx = ops.inventory.findIndex(v => v.id === buyer.targetItemId);
    if (vIdx === -1) return null;
    const soldCar = ops.inventory[vIdx];
    ops.inventory.splice(vIdx, 1);

    biz.treasury += fin.cashIn;

    if (buyer.tradeIn && buyer.tradeIn.vehicle) {
      ops.inventory.push(buyer.tradeIn.vehicle);
    }

    ops.totalDealsClosed = (ops.totalDealsClosed || 0) + 1;
    ops.totalOpsProfit = (ops.totalOpsProfit || 0) + fin.netProfit;
    biz.reputation = clamp((biz.reputation || 65) + (fin.policy.repBonus > 0 ? 1 : 0));

    // Avaliação do cliente & registo de garantia ativa
    const reviewScore = clamp(3.8 + (soldCar.prepared ? 0.5 : 0) + (fin.policy.id * 0.25) + (Math.random() * 0.4 - 0.1), 2.5, 5.0);
    updateBusinessStarRating(biz, reviewScore);
    if (fin.policy.id >= 1) {
      ops.soldWithWarranty.unshift({
        id: createId("war"),
        customerName: buyer.name,
        itemLabel: `${soldCar.brand} ${soldCar.name}`,
        salePrice: fin.offerTotal,
        warrantyLabel: fin.policy.label,
        prepared: Boolean(soldCar.prepared),
        isUsed: Boolean(soldCar.isUsed),
        agePeriods: 0
      });
      ops.soldWithWarranty = ops.soldWithWarranty.slice(0, 18);
    }

    const tradeTxt = buyer.tradeIn
      ? ` (+ retoma ${buyer.tradeIn.vehicle.brand} ${buyer.tradeIn.vehicle.name})`
      : "";
    const finTxt = fin.financingCommission > 0 ? ` · banco +${money(fin.financingCommission)}` : "";
    const msg = `${handledByLabel} vendeu ${soldCar.brand} ${soldCar.name} a ${buyer.name} por ${money(fin.offerTotal)} (caixa ${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)}${finTxt}${tradeTxt} · lucro ${fin.netProfit >= 0 ? "+" : ""}${money(fin.netProfit)} / ${fin.marginPct}%).`;
    appendBusinessOpsLog(biz, msg, fin.netProfit >= 0 ? "positive" : "negative");
    addFinanceEvent(`Stand "${biz.name}" · Venda ${soldCar.brand} ${soldCar.name} (caixa): ${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)}${fin.warrantyCost > 0 ? ` (garantia -${money(fin.warrantyCost)})` : ""}.`);
    return { cashIn: fin.cashIn, profit: fin.netProfit, marginPct: fin.marginPct, soldLabel: `${soldCar.brand} ${soldCar.name}`, tradeIn: buyer.tradeIn };
  }

  if (cfg.mode === "service") {
    const item = ops.inventory.find(it => it.id === buyer.targetItemId && it.active !== false);
    const qty = Math.max(1, Number(buyer.unitsRequested) || 1);
    if (!item) return null;
    biz.treasury += fin.cashIn;

    ops.totalDealsClosed = (ops.totalDealsClosed || 0) + 1;
    ops.totalOpsProfit = (ops.totalOpsProfit || 0) + fin.netProfit;
    biz.reputation = clamp((biz.reputation || 65) + (fin.policy.repBonus > 2 ? 1 : 0));

    const reviewScore = clamp(4.0 + (item.upgraded ? 0.45 : 0) + (fin.policy.id * 0.22) + (Math.random() * 0.35 - 0.1), 2.8, 5.0);
    updateBusinessStarRating(biz, reviewScore);
    if (fin.policy.id >= 1 && Math.random() < 0.35) {
      ops.soldWithWarranty.unshift({
        id: createId("war"),
        customerName: buyer.name,
        itemLabel: `${item.name}${qty > 1 ? ` (×${qty})` : ""}`,
        salePrice: fin.offerTotal,
        warrantyLabel: fin.policy.label,
        prepared: Boolean(item.upgraded),
        isUsed: false,
        agePeriods: 0
      });
      ops.soldWithWarranty = ops.soldWithWarranty.slice(0, 18);
    }

    const msg = `${handledByLabel} fechou ${item.name}${qty > 1 ? ` (×${qty})` : ""} com ${buyer.name}: receita ${money(fin.offerTotal)}, custos ${money(fin.costBasis + fin.warrantyCost)} → lucro ${fin.netProfit >= 0 ? "+" : ""}${money(fin.netProfit)} (${fin.marginPct}%).`;
    appendBusinessOpsLog(biz, msg, fin.netProfit >= 0 ? "positive" : "negative");
    addFinanceEvent(`Empresa "${biz.name}" · ${item.name} (caixa líq.): ${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)}.`);
    return { cashIn: fin.cashIn, profit: fin.netProfit, marginPct: fin.marginPct, soldLabel: item.name, tradeIn: null };
  }

  // Setores de catálogo com stock físico
  const item = ops.inventory.find(it => it.id === buyer.targetItemId);
  const qty = Math.max(1, Number(buyer.unitsRequested) || 1);
  if (!item || (item.stockQty || 0) < qty) return null;
  item.stockQty -= qty;
  biz.treasury += fin.cashIn;

  ops.totalDealsClosed = (ops.totalDealsClosed || 0) + 1;
  ops.totalOpsProfit = (ops.totalOpsProfit || 0) + fin.netProfit;
  biz.reputation = clamp((biz.reputation || 65) + (fin.policy.repBonus > 2 ? 1 : 0));

  const reviewScore = clamp(3.9 + (item.upgraded ? 0.45 : 0) + (fin.policy.id * 0.22) + (Math.random() * 0.35 - 0.1), 2.8, 5.0);
  updateBusinessStarRating(biz, reviewScore);
  if (fin.policy.id >= 1 && Math.random() < 0.45) {
    ops.soldWithWarranty.unshift({
      id: createId("war"),
      customerName: buyer.name,
      itemLabel: `${item.name} (×${qty})`,
      salePrice: fin.offerTotal,
      warrantyLabel: fin.policy.label,
      prepared: Boolean(item.upgraded),
      isUsed: false,
      agePeriods: 0
    });
    ops.soldWithWarranty = ops.soldWithWarranty.slice(0, 18);
  }

  const msg = `${handledByLabel} fechou ${item.name} (×${qty}) com ${buyer.name}: ${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)} no caixa (lucro ${fin.netProfit >= 0 ? "+" : ""}${money(fin.netProfit)} / ${fin.marginPct}%).`;
  appendBusinessOpsLog(biz, msg, fin.netProfit >= 0 ? "positive" : "negative");
  addFinanceEvent(`Empresa "${biz.name}" · ${item.name} (×${qty} · caixa): ${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)}.`);
  return { cashIn: fin.cashIn, profit: fin.netProfit, marginPct: fin.marginPct, soldLabel: item.name, tradeIn: null };
}

function acceptBusinessBuyerOffer(bizId, buyerId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const bIdx = ops.buyersQueue.findIndex(b => b.id === buyerId);
  if (bIdx === -1) return;
  const buyer = ops.buyersQueue[bIdx];
  ops.buyersQueue.splice(bIdx, 1);

  const res = closeBusinessDealWithBuyer(biz, buyer, "Tu");
  if (!res) {
    showToast("Este artigo já não está disponível em stock.");
    saveGame();
    renderActiveBusinessConsole();
    return;
  }

  // Remove outros compradores que queriam exatamente o mesmo carro já vendido
  const cfg = getBusinessSectorConfig(biz.typeId);
  if (cfg.mode === "dealership") {
    ops.buyersQueue = ops.buyersQueue.filter(q => q.targetItemId !== buyer.targetItemId);
  }

  addEvent(`🤝 Fechaste negócio em "${biz.name}": ${res.soldLabel} (caixa ${res.cashIn >= 0 ? "+" : ""}${money(res.cashIn)} · lucro ${res.profit >= 0 ? "+" : ""}${money(res.profit)}).`, res.profit >= 0 ? "positive" : "neutral");
  showToast(res.tradeIn
    ? `Vendido! ${res.cashIn >= 0 ? "+" : ""}${money(res.cashIn)} e retoma entrou no teu parque!`
    : `Negócio fechado! Lucro líquido: ${res.profit >= 0 ? "+" : ""}${money(res.profit)}!`);
  saveGame();
  renderGame();
}

function counterBusinessBuyerOffer(bizId, buyerId, bumpPct = 0.08) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const bIdx = ops.buyersQueue.findIndex(b => b.id === buyerId);
  if (bIdx === -1) return;
  const buyer = ops.buyersQueue[bIdx];

  if (buyer.negotiated) {
    showToast(`${buyer.name} já apresentou a oferta final!`);
    return;
  }
  buyer.negotiated = true;
  const tradeCredit = buyer.tradeIn ? (buyer.tradeIn.creditValue || 0) : 0;
  const requestedTotal = Math.round((buyer.offerTotal * (1 + bumpPct)) / 50) * 50;

  if (requestedTotal <= buyer.maxWilling) {
    buyer.offerTotal = requestedTotal;
    buyer.cashAmount = Math.max(0, buyer.offerTotal - tradeCredit);
    buyer.note = `✅ Aceitou a tua contraproposta! Oferta subiu para ${money(buyer.offerTotal)}.`;
    showToast(`${buyer.name} aceitou subir a proposta para ${money(buyer.offerTotal)}!`);
  } else if (Math.random() < 0.45) {
    const mid = Math.round(((buyer.offerTotal + buyer.maxWilling) / 2) / 50) * 50;
    if (mid > buyer.offerTotal) {
      buyer.offerTotal = mid;
      buyer.cashAmount = Math.max(0, buyer.offerTotal - tradeCredit);
      buyer.note = `🤝 Chegou a meio-termo: última oferta ${money(buyer.offerTotal)}.`;
      showToast(`${buyer.name} subiu para ${money(buyer.offerTotal)} (oferta final).`);
    } else {
      ops.buyersQueue.splice(bIdx, 1);
      appendBusinessOpsLog(biz, `${buyer.name} desistiu da compra após contraproposta elevada.`, "negative");
      showToast(`${buyer.name} achou caro e desistiu do negócio.`);
    }
  } else {
    ops.buyersQueue.splice(bIdx, 1);
    appendBusinessOpsLog(biz, `${buyer.name} desistiu após contraproposta de ${money(requestedTotal)}.`, "negative");
    showToast(`${buyer.name} recusou a contraproposta e foi-se embora.`);
  }
  saveGame();
  renderActiveBusinessConsole();
}

function counterBusinessBuyerToMinProfit(bizId, buyerId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const bIdx = ops.buyersQueue.findIndex(b => b.id === buyerId);
  if (bIdx === -1) return;
  const buyer = ops.buyersQueue[bIdx];

  if (buyer.negotiated) {
    showToast(`${buyer.name} já apresentou a oferta final!`);
    return;
  }
  const fin = computeBusinessDealFinancials(biz, buyer);
  if (fin.meetsMinProfit) {
    showToast("Esta proposta já cumpre o teu lucro mínimo!");
    return;
  }
  buyer.negotiated = true;
  const tradeCredit = buyer.tradeIn ? (buyer.tradeIn.creditValue || 0) : 0;
  const denom = Math.max(0.5, 1 - (fin.policy.costPct || 0));
  const neededOffer = Math.ceil(((fin.costBasis + fin.minRequiredProfit) / denom) / 50) * 50;

  if (neededOffer <= buyer.maxWilling) {
    buyer.offerTotal = neededOffer;
    buyer.cashAmount = Math.max(0, buyer.offerTotal - tradeCredit);
    buyer.note = `✅ Aceitou o teu mínimo! Oferta subiu para ${money(buyer.offerTotal)}.`;
    showToast(`${buyer.name} aceitou pagar ${money(buyer.offerTotal)}!`);
  } else if (buyer.maxWilling > buyer.offerTotal && Math.random() < 0.45) {
    buyer.offerTotal = buyer.maxWilling;
    buyer.cashAmount = Math.max(0, buyer.offerTotal - tradeCredit);
    buyer.note = `🤝 Subiu ao limite máximo dele: ${money(buyer.offerTotal)}.`;
    showToast(`${buyer.name} subiu ao máximo que podia (${money(buyer.offerTotal)}).`);
  } else {
    ops.buyersQueue.splice(bIdx, 1);
    appendBusinessOpsLog(biz, `${buyer.name} não aceitou pagar o mínimo de ${money(neededOffer)} e desistiu.`, "negative");
    showToast(`${buyer.name} não chegou ao teu lucro mínimo e desistiu.`);
  }
  saveGame();
  renderActiveBusinessConsole();
}

function rejectBusinessBuyerOffer(bizId, buyerId) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const bIdx = ops.buyersQueue.findIndex(b => b.id === buyerId);
  if (bIdx === -1) return;
  const buyer = ops.buyersQueue[bIdx];
  ops.buyersQueue.splice(bIdx, 1);
  appendBusinessOpsLog(biz, `Recusaste a proposta de ${buyer.name}.`, "neutral");
  saveGame();
  renderActiveBusinessConsole();
}

/* =========================================
   PROCESSAMENTO GRADUAL POR PERÍODO (EQUIPA AUTOMÁTICA + NOVOS CLIENTES)
========================================= */

function getBusinessTeamBuyCapacity(biz, months = 12) {
  const authBuyers = getAuthorizedBusinessBuyers(biz);
  if (authBuyers.length === 0) return 0;
  let raw = 0;
  authBuyers.forEach(emp => {
    const roleWeight = emp.bizRole === "manager" ? 2.6 : emp.bizRole === "submanager" ? 2.0 : emp.bizRole === "secretary" ? 1.5 : 1.25;
    const perfMult = 0.8 + clamp((emp.bizPerformance || 70) / 100, 0.5, 1.2) * 0.45;
    raw += roleWeight * perfMult;
  });
  const periodMult = clamp((months || 12) / 12, 0.35, 1.2);
  return clamp(Math.round(raw * periodMult), 1, 14);
}

function getBusinessTeamAutoCapacity(biz, months = 12) {
  const emps = (biz.employees || []).filter(e => e.alive !== false);
  if (emps.length === 0) return 0;
  let raw = 0;
  emps.forEach(emp => {
    const roleWeight = emp.bizRole === "manager" ? 2.4 : emp.bizRole === "submanager" ? 2.0 : emp.bizRole === "secretary" ? 1.4 : 1.8;
    const perfMult = 0.8 + clamp((emp.bizPerformance || 70) / 100, 0.5, 1.2) * 0.45;
    raw += roleWeight * perfMult;
  });
  const periodMult = clamp((months || 12) / 12, 0.35, 1.2);
  return clamp(Math.round(raw * periodMult), 1, 24);
}

function runBusinessTeamAutoBuy(biz, months = 12, maxBudgetShare = 0.65) {
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  if (cfg.mode === "service") return { boughtCount: 0, spentTotal: 0 };
  if (!ops.autoManage || !ops.autoRestock) return { boughtCount: 0, spentTotal: 0 };

  const authBuyers = getAuthorizedBusinessBuyers(biz);
  if (authBuyers.length === 0) return { boughtCount: 0, spentTotal: 0 };

  const buyCap = getBusinessTeamBuyCapacity(biz, months);
  if (buyCap <= 0) return { boughtCount: 0, spentTotal: 0 };

  const policy = getBusinessPolicyTier(biz);
  let spendBudget = Math.max(0, Math.round(ensureBusinessTreasury(biz) * maxBudgetShare));
  let boughtCount = 0;
  let spentTotal = 0;

  if (cfg.mode === "dealership") {
    const targetPark = clamp(Number(ops.targetStockCount) || 8, 2, 24);
    const maxToBuy = Math.min(buyCap, Math.max(0, targetPark - ops.inventory.length));

    for (let i = 0; i < maxToBuy; i++) {
      if (spendBudget < 500 || biz.treasury < 500) break;
      if (ops.supplierPool.length < 3) {
        ops.supplierPool = generateBusinessSupplierPool(biz);
      }

      const candidates = ops.supplierPool
        .map(s => {
          const estSale = Math.round(s.marketValue * policy.priceMult * 1.04);
          const estWarranty = Math.round(estSale * (policy.costPct || 0));
          const estNet = estSale - estWarranty - s.buyCost;
          const minReq = getBusinessMinRequiredProfit(biz, s.buyCost);
          return { sup: s, estNet, minReq, meets: estNet >= minReq };
        })
        .filter(c => c.sup.buyCost <= spendBudget && c.sup.buyCost <= biz.treasury && c.meets)
        .sort((a, b) => (b.estNet / Math.max(1, b.sup.buyCost)) - (a.estNet / Math.max(1, a.sup.buyCost)));

      if (candidates.length === 0) break;

      const pickObj = candidates[Math.min(candidates.length - 1, Math.random() < 0.65 ? 0 : 1)];
      const pick = pickObj.sup;
      const buyerEmp = authBuyers[i % authBuyers.length];
      const minAskForProfit = Math.ceil(((pick.buyCost + pickObj.minReq) / Math.max(0.5, 1 - (policy.costPct || 0))) / 50) * 50;
      const purchased = {
        ...pick,
        id: createId("dlr_v"),
        askPrice: Math.max(pick.askPrice || 0, minAskForProfit)
      };

      biz.treasury -= pick.buyCost;
      spendBudget -= pick.buyCost;
      spentTotal += pick.buyCost;
      boughtCount++;
      ops.inventory.push(purchased);
      ops.supplierPool = ops.supplierPool.filter(s => s.id !== pick.id);
      appendBusinessOpsLog(biz, `🤖 ${buyerEmp.name} comprou ${purchased.brand} ${purchased.name} por ${money(pick.buyCost)} do caixa (venda ${money(purchased.askPrice)}).`, "neutral");
      addFinanceEvent(`Stand "${biz.name}" (${buyerEmp.name}) · Compra ${purchased.brand} ${purchased.name} (caixa): -${money(pick.buyCost)}.`);
    }
    return { boughtCount, spentTotal };
  }

  // Outros 12 setores
  const targetStock = clamp(Number(ops.targetStockCount) || 10, 4, 24);
  for (let i = 0; i < buyCap; i++) {
    if (spendBudget < 100 || biz.treasury < 100) break;
    const lowItems = ops.inventory
      .filter(it => (it.stockQty || 0) < targetStock)
      .sort((a, b) => (a.stockQty || 0) - (b.stockQty || 0));
    if (lowItems.length === 0) break;

    let boughtThisStep = false;
    for (const lowItem of lowItems) {
      const supMatch = ops.supplierPool.find(s => s.tplId === lowItem.tplId);
      if (!supMatch || supMatch.buyCost > spendBudget || supMatch.buyCost > biz.treasury) continue;
      const lotQty = Math.max(1, Number(supMatch.qty) || 3);
      const perUnitCost = Math.max(20, Math.round(Number(supMatch.unitCost) || (supMatch.buyCost / lotQty)));
      const estUnitNet = lowItem.askPrice - Math.round(lowItem.askPrice * (policy.costPct || 0)) - perUnitCost;
      if (estUnitNet < getBusinessMinRequiredProfit(biz, perUnitCost)) continue;

      const buyerEmp = authBuyers[i % authBuyers.length];
      biz.treasury -= supMatch.buyCost;
      spendBudget -= supMatch.buyCost;
      spentTotal += supMatch.buyCost;
      boughtCount++;
      lowItem.stockQty = (lowItem.stockQty || 0) + lotQty;
      lowItem.unitCost = perUnitCost;
      lowItem.lotQty = 1;
      appendBusinessOpsLog(biz, `🤖 ${buyerEmp.name} repôs +${lotQty}× ${lowItem.name} (-${money(supMatch.buyCost)} do caixa).`, "neutral");
      addFinanceEvent(`Empresa "${biz.name}" (${buyerEmp.name}) · Reposição ${lowItem.name} (caixa): -${money(supMatch.buyCost)}.`);
      boughtThisStep = true;
      break;
    }
    if (!boughtThisStep) break;
  }

  return { boughtCount, spentTotal };
}

function runBusinessTeamAutoSell(biz, months = 12, leaveManualBuffer = true) {
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const activeEmps = (biz.employees || []).filter(e => e.alive !== false);
  if (!ops.autoManage || activeEmps.length === 0 || ops.inventory.length === 0) {
    return { soldCount: 0, rejectedCount: 0, totalProfit: 0 };
  }

  const sellCap = getBusinessTeamAutoCapacity(biz, months);
  const grp = getBusinessGroupForBiz(biz.id);
  const grpBonuses = grp ? getBusinessGroupBonuses(grp) : null;
  const repBonus = (Number(biz.reputation) || 65) >= 75 ? 1 : 0;
  const mktBonus = (biz.options || []).includes("marketing") ? 1 : 0;
  const grpBoost = grpBonuses ? grpBonuses.buyerBoost : 0;

  // Calcula quantas vendas/contratos a equipa pode tentar fechar neste ciclo
  const stockAvail = cfg.mode === "dealership"
    ? (leaveManualBuffer && ops.inventory.length > 1 ? ops.inventory.length - 1 : ops.inventory.length)
    : cfg.mode === "service"
      ? (ops.inventory.some(it => it.active !== false) ? sellCap : 0)
      : ops.inventory.reduce((s, it) => s + (it.stockQty || 0), 0);
  const demandLimit = Math.max(1, sellCap + repBonus + mktBonus + grpBoost);
  const maxAttempts = Math.min(sellCap, stockAvail, demandLimit);

  let soldCount = 0;
  let rejectedCount = 0;
  let totalProfit = 0;

  for (let i = 0; i < maxAttempts; i++) {
    if (cfg.mode === "dealership" && leaveManualBuffer && ops.inventory.length <= 1) break;
    if (ops.inventory.length === 0) break;

    // Se a fila esvaziou mas ainda há capacidade de vendas no período, chega um novo interessado ao stand
    if (ops.buyersQueue.length === 0) {
      const created = createBuyerForBusiness(biz);
      if (!created) break;
      ops.buyersQueue.push(created);
    }

    const buyer = ops.buyersQueue.shift();
    const seller = activeEmps[(soldCount + rejectedCount) % activeEmps.length];
    let fin = computeBusinessDealFinancials(biz, buyer);

    // Verifica regra de lucro mínimo: se abaixo, funcionário tenta negociar até maxWilling
    if (!fin.meetsMinProfit) {
      const denom = Math.max(0.5, 1 - (fin.policy.costPct || 0));
      const neededOffer = Math.ceil(((fin.costBasis + fin.minRequiredProfit) / denom) / 50) * 50;
      const tradeCredit = buyer.tradeIn ? (buyer.tradeIn.creditValue || 0) : 0;
      if (!buyer.negotiated && neededOffer <= buyer.maxWilling) {
        buyer.offerTotal = neededOffer;
        buyer.cashAmount = Math.max(0, neededOffer - tradeCredit);
        buyer.negotiated = true;
        fin = computeBusinessDealFinancials(biz, buyer);
      }
    }

    // Se mesmo após negociar continuar abaixo do lucro mínimo, RECUSA em vez de dar prejuízo!
    if (!fin.meetsMinProfit) {
      rejectedCount++;
      appendBusinessOpsLog(biz, `🚫 ${seller.name} recusou proposta de ${buyer.name} (lucro ${money(fin.netProfit)} < mín. ${money(fin.minRequiredProfit)}).`, "negative");
      continue;
    }

    const res = closeBusinessDealWithBuyer(biz, buyer, `🤖 ${seller.name}`);
    if (res) {
      soldCount++;
      totalProfit += res.profit;
      if (cfg.mode === "dealership") {
        ops.buyersQueue = ops.buyersQueue.filter(q => q.targetItemId !== buyer.targetItemId);
      }
    }
  }

  return { soldCount, rejectedCount, totalProfit };
}

function runBusinessTeamRoundNow(bizId) {
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    showToast("Indisponível enquanto estás na prisão.");
    return;
  }
  const biz = findBusinessById(bizId);
  if (!biz) return;
  const ops = ensureBusinessInteractiveState(biz);
  const activeEmps = (biz.employees || []).filter(e => e.alive !== false);
  if (activeEmps.length === 0) {
    showToast("Contrata funcionários na aba 👥 Equipa primeiro!");
    return;
  }
  if (!ops.autoManage) {
    showToast("Ativa a Gestão Automática pela Equipa para executar rondas.");
    return;
  }
  if (ops.teamRoundUsedThisPeriod) {
    showToast("A equipa já executou uma ronda extra neste período! Avança o tempo para nova ronda.");
    return;
  }

  ops.teamRoundUsedThisPeriod = true;
  const cfg = getBusinessSectorConfig(biz.typeId);
  const buyRes = runBusinessTeamAutoBuy(biz, 6, 0.55);
  const sellRes = runBusinessTeamAutoSell(biz, 6, true);
  if (ops.buyersQueue.length === 0 && ops.inventory.length > 0) {
    generateGradualBuyers(biz, randomNumber(1, 2));
  }

  if (buyRes.boughtCount === 0 && sellRes.soldCount === 0 && sellRes.rejectedCount === 0) {
    showToast(cfg.mode === "service"
      ? "Ronda concluída: sem contratos elegíveis (verifica tarifas ou lucro mínimo)."
      : "Ronda concluída: sem negócios elegíveis (verifica stock, saldo ou lucro mínimo).");
  } else if (cfg.mode === "service") {
    showToast(`⚡ Ronda da equipa: ${sellRes.soldCount} contrato(s) fechado(s) (lucro ${sellRes.totalProfit >= 0 ? "+" : ""}${money(sellRes.totalProfit)}).`);
  } else {
    showToast(`⚡ Ronda da equipa: +${buyRes.boughtCount} compra(s), ${sellRes.soldCount} venda(s) (lucro ${sellRes.totalProfit >= 0 ? "+" : ""}${money(sellRes.totalProfit)}).`);
  }
  saveGame();
  renderGame();
}

function processBusinessOpsForPeriod(biz, months = 12) {
  const ops = ensureBusinessInteractiveState(biz);
  const grp = getBusinessGroupForBiz(biz.id);
  const grpBonuses = grp ? getBusinessGroupBonuses(grp) : null;

  ops.attractUsedThisPeriod = 0;
  ops.teamRoundUsedThisPeriod = false;

  // 1) Atualiza fornecedores / leilões do período
  ops.supplierPool = generateBusinessSupplierPool(biz);

  // 2) Equipa autorizada compra viaturas/stock até ao objetivo de parque (respeitando lucro mínimo e permissões)
  const firstBuy = runBusinessTeamAutoBuy(biz, months, 0.60);

  // 3) Compradores chegam gradualmente ao negócio
  const activeEmps = (biz.employees || []).filter(e => e.alive !== false);
  const repFactor = (Number(biz.reputation) || 65) >= 75 ? 1 : 0;
  const mktFactor = (biz.options || []).includes("marketing") ? 1 : 0;
  const grpBoost = grpBonuses ? grpBonuses.buyerBoost : 0;
  const branchBoost = Math.min(3, Array.isArray(biz.branches) ? biz.branches.length : 0);
  const staffDraw = Math.min(4, Math.floor(activeEmps.length / 2));
  const newBuyersTarget = clamp(1 + Math.floor(Math.random() * 2) + staffDraw + branchBoost + (months >= 6 ? repFactor : 0) + (Math.random() < 0.5 ? mktFactor : 0) + (grpBoost > 0 ? 1 : 0), 1, 8);
  generateGradualBuyers(biz, newBuyersTarget);

  // 4) Equipa vende ativamente respeitando o lucro mínimo (negocia ou recusa propostas ruins)
  const sellRes = runBusinessTeamAutoSell(biz, months, true);

  // 5) Se vendeu viaturas e há compradores autorizados, faz uma segunda reposição no final do período para manter o stand dinâmico
  if (sellRes.soldCount > 0 && ops.autoManage && ops.autoRestock) {
    const secondMonths = Math.max(4, Math.round(months * 0.5));
    if (firstBuy.boughtCount < getBusinessTeamBuyCapacity(biz, months)) {
      runBusinessTeamAutoBuy(biz, secondMonths, 0.45);
    }
  }

  // 6) Garante sempre 1 a 3 compradores ativos à espera para o jogador poder interagir manualmente
  if (ops.inventory.length > 0 && ops.buyersQueue.length < 2) {
    generateGradualBuyers(biz, randomNumber(1, 2));
  }

  // 7) Sinistros de Garantia sobre vendas recentes com garantia ativa
  if (Array.isArray(ops.soldWithWarranty) && ops.soldWithWarranty.length > 0) {
    const cfg = getBusinessSectorConfig(biz.typeId);
    const dealerIssues = ["Falha na caixa de velocidades", "Sensor de injeção / motor", "Alternador e bateria", "Fuga no sistema de refrigeração", "Suspensão dianteira com folga"];
    const serviceIssues = ["Reclamação de qualidade de serviço", "Pedido de reembolso parcial / insatisfação", "Atraso ou falha na prestação do serviço"];
    const genIssues = ["Defeito de fabrico / entrega", "Produto danificado na entrega", "Avaria dentro do prazo de garantia"];
    ops.soldWithWarranty.forEach(rec => { rec.agePeriods = (rec.agePeriods || 0) + 1; });
    ops.soldWithWarranty = ops.soldWithWarranty.filter(rec => rec.agePeriods <= 4);

    if ((ops.pendingClaims || []).length < 2 && ops.soldWithWarranty.length > 0) {
      const candidate = randomFrom(ops.soldWithWarranty);
      const baseChance = cfg.mode === "dealership" ? (candidate.prepared ? 0.12 : 0.24) : 0.10;
      if (Math.random() < baseChance * clamp((months || 12) / 12, 0.35, 1)) {
        const repairPct = candidate.prepared ? 0.055 : 0.095;
        const repairCost = clamp(Math.round((candidate.salePrice * repairPct) / 25) * 25, 120, 6500);
        const issuePool = cfg.mode === "dealership" ? dealerIssues : (cfg.mode === "service" ? serviceIssues : genIssues);
        ops.pendingClaims.push({
          id: createId("clm"),
          customerName: candidate.customerName,
          itemLabel: candidate.itemLabel,
          warrantyLabel: candidate.warrantyLabel,
          issue: randomFrom(issuePool),
          repairCost,
          createdYear: game?.year || 2026
        });
        ops.soldWithWarranty = ops.soldWithWarranty.filter(r => r.id !== candidate.id);
        const claimLogTitle = cfg.mode === "service" ? "Reclamação de cliente" : "Reclamação de garantia";
        appendBusinessOpsLog(biz, `⚠️ ${claimLogTitle}: ${candidate.customerName} (${candidate.itemLabel} · ${money(repairCost)}).`, "negative");
      }
    }
  }

  // 8) Acidentes, avarias graves ou processos empresariais (protegidos por Seguro Empresarial)
  const incidentChance = 0.065 * clamp((months || 12) / 12, 0.25, 1);
  if (Math.random() < incidentChance) {
    const incidents = [
      { label: "Inundação nas instalações", mult: 0.08, min: 1800, max: 14000 },
      { label: "Curto-circuito / pequeno incêndio", mult: 0.11, min: 2400, max: 18000 },
      { label: "Processo judicial de um cliente", mult: 0.09, min: 2200, max: 16000 },
      { label: "Acidente de trabalho numa operação", mult: 0.07, min: 1600, max: 11000 }
    ];
    const inc = randomFrom(incidents);
    const grossDamage = clamp(Math.round(((Number(biz.investment) || 12000) * inc.mult) / 50) * 50, inc.min, inc.max);
    const insured = Boolean(biz.hasInsurance);
    const actualPay = insured ? Math.round(grossDamage * 0.15) : grossDamage;
    if (biz.treasury >= actualPay) {
      biz.treasury -= actualPay;
    } else {
      const shortfall = actualPay - biz.treasury;
      biz.treasury = 0;
      game.player.bank -= shortfall;
    }
    if (!insured) {
      biz.reputation = clamp((biz.reputation || 65) - 4, 15, 100);
    }
    appendBusinessOpsLog(
      biz,
      insured
        ? `🛡️ ${inc.label} (${money(grossDamage)}): Seguro Empresarial cobriu 85% — pagaste só franquia de ${money(actualPay)}!`
        : `🚨 ${inc.label}: sem seguro empresarial, pagaste ${money(actualPay)} de prejuízo.`,
      insured ? "neutral" : "negative"
    );
    addFinanceEvent(`Sinistro "${biz.name}" (${inc.label}${insured ? " · segurado" : ""}): -${money(actualPay)}.`);
    addEvent(
      insured
        ? `🛡️ "${biz.name}" sofreu ${inc.label.toLowerCase()}, mas o Seguro Empresarial cobriu 85% (franquia ${money(actualPay)})!`
        : `🚨 "${biz.name}" sofreu ${inc.label.toLowerCase()} e perdeu ${money(actualPay)} (sem seguro empresarial).`,
      insured ? "neutral" : "negative"
    );
  }
}

/* =========================================
   MENU DEDICADO INTERATIVO DA EMPRESA (#subBusinessDetail)
========================================= */

function openBusinessConsole(bizId, tab = null, subView = null) {
  const biz = findBusinessById(bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  ensureBusinessInteractiveState(biz);
  activeBusinessConsoleId = biz.id;
  if (tab) activeBusinessConsoleTab = tab;
  else activeBusinessConsoleTab ||= "ops";
  if (tab === "stock" && (subView === "park" || subView === "buy")) {
    activeBusinessStockView = subView;
  }
  if (tab === "strategy" && (subView === "rules" || subView === "finance")) {
    activeBusinessManageView = subView;
  }

  if (typeof showTab === "function" && $("careerTab")?.classList.contains("hidden")) {
    showTab("careerTab");
  }
  if (typeof openCareerSub === "function") {
    openCareerSub("subBusinessDetail");
  }
  renderActiveBusinessConsole();
}

function setBusinessConsoleTab(tab, subView = null) {
  activeBusinessConsoleTab = tab;
  if (tab === "stock" && (subView === "park" || subView === "buy")) {
    activeBusinessStockView = subView;
  }
  if (tab === "strategy" && (subView === "rules" || subView === "finance")) {
    activeBusinessManageView = subView;
  }
  renderActiveBusinessConsole();
}

function setBusinessStockView(view) {
  activeBusinessStockView = view === "buy" ? "buy" : "park";
  renderActiveBusinessConsole();
}

function setBusinessManageView(view) {
  activeBusinessManageView = view === "finance" ? "finance" : "rules";
  renderActiveBusinessConsole();
}

function renderActiveBusinessConsole() {
  const mount = $("businessDetailMount");
  if (!mount || !game) return;
  const biz = findBusinessById(activeBusinessConsoleId);
  if (!biz) {
    if (typeof openCareerSub === "function") openCareerSub("subBusiness");
    return;
  }

  ensureBusinessEmployees(biz);
  const ops = ensureBusinessInteractiveState(biz);
  const cfg = getBusinessSectorConfig(biz.typeId);
  const metrics = calcBusinessAnnualMetrics(biz);
  const group = getBusinessGroupForBiz(biz.id);
  const grpBonuses = group ? getBusinessGroupBonuses(group) : null;
  const autoCap = getBusinessTeamAutoCapacity(biz, 12);
  const buyCap = getBusinessTeamBuyCapacity(biz, 12);
  const authBuyers = getAuthorizedBusinessBuyers(biz);
  const maxQueue = getBusinessMaxBuyersQueue(biz);
  const tab = activeBusinessConsoleTab || "ops";
  const stockView = activeBusinessStockView || "park";
  const manageView = activeBusinessManageView || "rules";
  const activePolicy = getBusinessPolicyTier(biz);
  const permLabel = getBusinessBuyerPermLabel(ops.buyerPermissionMode);

  const isDealer = cfg.mode === "dealership";
  const isService = cfg.mode === "service";
  const activeServicesCount = isService ? ops.inventory.filter(it => it.active !== false).length : ops.inventory.length;
  let bodyHtml = "";

  if (tab === "ops") {
    const attractCost = Math.max(120, Math.round((biz.investment || 2000) * 0.015));

    // Resumo compacto de 1 linha das regras ativas (atalho direto para alterar)
    const rulesSummaryBar = `
      <div class="biz-rules-bar">
        <div class="biz-rules-bar-text">
          <strong>Regras ativas</strong>
          <span>Lucro mín.: ${money(ops.minProfitAbs || 0)} ou ${ops.minProfitPct || 0}%${!isService ? ` · Compras: ${escapeHTML(permLabel)} (${authBuyers.length}/${biz.employees.length})` : ` · Equipa: ${ops.autoManage ? "Automática" : "Manual"}`} · ${escapeHTML(activePolicy.label)}</span>
        </div>
        <button type="button" class="small-btn" onclick="setBusinessConsoleTab('strategy', 'rules')">⚙️ Regras</button>
      </div>
    `;

    // Reclamações de garantia pendentes (se houver)
    const claimsList = ops.pendingClaims || [];
    const bizInsured = Boolean(biz.hasInsurance);
    const claimsHtml = claimsList.length === 0 ? "" : `
      <div class="panel biz-claims-panel" style="margin-bottom:10px;">
        <h4 style="margin:0 0 8px;">⚠️ Reclamações de Garantia (${claimsList.length})${bizInsured ? ` <small class="muted">· 🛡️ Seguro cobre 65%</small>` : ""}</h4>
        <div class="biz-stack">
          ${claimsList.map(c => {
            const effCost = bizInsured ? Math.round(c.repairCost * 0.35) : c.repairCost;
            return `
            <div class="biz-claim-card">
              <div style="display:flex; justify-content:space-between; gap:8px;">
                <div style="min-width:0;">
                  <strong>${escapeHTML(c.customerName)} · ${escapeHTML(c.itemLabel)}</strong>
                  <small style="display:block; color:var(--text-muted);">${escapeHTML(c.issue)} · ${escapeHTML(c.warrantyLabel)}</small>
                </div>
                <strong class="delta-neg" style="white-space:nowrap; font-variant-numeric:tabular-nums;">-${money(effCost)}</strong>
              </div>
              <div class="biz-buyer-actions" style="margin-top:8px;">
                <button type="button" class="primary-btn" onclick="resolveBusinessWarrantyClaim('${biz.id}', '${c.id}', 'honor')">🔧 Honrar Garantia (-${money(effCost)})</button>
                <button type="button" class="danger-btn" onclick="resolveBusinessWarrantyClaim('${biz.id}', '${c.id}', 'refuse')">🚫 Recusar</button>
              </div>
            </div>
          `;
          }).join("")}
        </div>
      </div>
    `;

    // Lista limpa de compradores com grelha financeira de 3 colunas
    const buyersHtml = ops.buyersQueue.length === 0
      ? `<div class="biz-empty-box">
          ${isService
            ? (activeServicesCount === 0
                ? `Sem serviços ativos. <button type="button" class="biz-inline-link" onclick="setBusinessConsoleTab('stock')">Ativar oferta →</button>`
                : "Sem clientes à espera neste momento. Avança o tempo, faz divulgação ou aciona a Ronda da Equipa.")
            : ops.inventory.length === 0
              ? `Sem stock para vender. <button type="button" class="biz-inline-link" onclick="setBusinessConsoleTab('stock', 'buy')">Comprar nos fornecedores →</button>`
              : "Sem compradores à espera neste momento. Avança o tempo, faz divulgação ou aciona a Ronda da Equipa."}
        </div>`
      : ops.buyersQueue.map(b => {
          const fin = computeBusinessDealFinancials(biz, b);
          const totalCostWithWarranty = fin.costBasis + fin.warrantyCost;
          const tradeHtml = b.tradeIn ? `
            <div class="biz-tradein-box">
              ${b.tradeIn.vehicle.imageSrc ? `<img src="${escapeHTML(b.tradeIn.vehicle.imageSrc)}" alt="${escapeHTML(b.tradeIn.vehicle.name)}" class="biz-mini-thumb">` : ""}
              <div style="flex:1; min-width:0;">
                <strong>🔄 Retoma: ${escapeHTML(b.tradeIn.vehicle.brand)} ${escapeHTML(b.tradeIn.vehicle.name)}</strong>
                <small style="display:block; color:var(--text-muted);">${escapeHTML(b.tradeIn.vehicle.colorName)} · ${b.tradeIn.vehicle.km.toLocaleString("pt-PT")} km · Vale ${money(b.tradeIn.creditValue)}</small>
              </div>
            </div>
          ` : "";
          const financingLineHtml = fin.financingCommission > 0
            ? `<small style="display:block; color:#15803d; margin-top:4px; font-weight:600;">🏦 Financiamento Bancário · +${money(fin.financingCommission)} comissão extra no caixa</small>`
            : "";

          return `
            <div class="biz-buyer-card">
              <div class="biz-buyer-head">
                <div style="min-width:0;">
                  <strong>${escapeHTML(b.name)}</strong>
                  <small style="display:block; color:var(--text-muted);">${escapeHTML(b.targetLabel)}</small>
                </div>
                <span class="biz-profit-status ${fin.meetsMinProfit ? "ok" : "low"}">${fin.meetsMinProfit ? "Cumpre mínimo" : `Abaixo mín. (${money(fin.minRequiredProfit)})`}</span>
              </div>

              <div class="biz-metrics-3">
                <div class="biz-metric-cell">
                  <small>Oferta</small>
                  <strong>${money(fin.offerTotal)}</strong>
                  <span>Pedido ${money(b.askPriceSnapshot)}</span>
                </div>
                <div class="biz-metric-cell">
                  <small>Custo + Garantia</small>
                  <strong>${money(totalCostWithWarranty)}</strong>
                  <span>${fin.warrantyCost > 0 ? `Garantia ${money(fin.warrantyCost)}` : "Sem garantia"}</span>
                </div>
                <div class="biz-metric-cell">
                  <small>Lucro Líquido</small>
                  <strong class="${fin.netProfit >= 0 ? "delta-pos" : "delta-neg"}">${fin.netProfit >= 0 ? "+" : ""}${money(fin.netProfit)}</strong>
                  <span>Margem ${fin.marginPct}%</span>
                </div>
              </div>

              ${financingLineHtml}
              ${tradeHtml}

              <div class="biz-buyer-actions">
                <button type="button" class="primary-btn" onclick="acceptBusinessBuyerOffer('${biz.id}', '${b.id}')">✅ Vender (${fin.cashIn >= 0 ? "+" : ""}${money(fin.cashIn)}${b.tradeIn ? " + Retoma" : ""})</button>
                ${!b.negotiated && !fin.meetsMinProfit ? `<button type="button" class="secondary-btn" onclick="counterBusinessBuyerToMinProfit('${biz.id}', '${b.id}')">💬 Mín.</button>` : ""}
                ${!b.negotiated ? `<button type="button" class="secondary-btn" onclick="counterBusinessBuyerOffer('${biz.id}', '${b.id}', 0.08)">💬 +8%</button>` : ""}
                <button type="button" class="danger-btn" onclick="rejectBusinessBuyerOffer('${biz.id}', '${b.id}')" aria-label="Recusar proposta">✕</button>
              </div>
            </div>
          `;
        }).join("");

    const logCount = ops.activityLog.length;
    const logHtml = logCount === 0
      ? `<p class="muted" style="font-size:0.8rem; margin:6px 0 0;">Sem movimentos registados ainda.</p>`
      : ops.activityLog.slice(0, 8).map(entry => `<div class="biz-log-row ${entry.tone || ""}">${escapeHTML(entry.text)}</div>`).join("");

    bodyHtml = `
      ${rulesSummaryBar}
      ${claimsHtml}

      <div class="panel" style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap; margin-bottom:10px;">
          <h4 style="margin:0;">${cfg.buyersTitle} (${ops.buyersQueue.length}/${maxQueue})</h4>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            ${biz.employees.length > 0 ? `<button type="button" class="small-btn${!ops.teamRoundUsedThisPeriod && ops.autoManage ? " active-toggle" : ""}" onclick="runBusinessTeamRoundNow('${biz.id}')">${ops.teamRoundUsedThisPeriod ? "✓ Ronda feita" : "⚡ Ronda Equipa"}</button>` : ""}
            <button type="button" class="small-btn" onclick="attractBusinessBuyer('${biz.id}')">📣 +Cliente (${money(attractCost)})</button>
          </div>
        </div>
        <div class="biz-stack">${buyersHtml}</div>
      </div>

      <details class="panel biz-collapse"${logCount > 0 && ops.buyersQueue.length === 0 ? " open" : ""}>
        <summary>📜 Registo de Movimentos (${logCount})</summary>
        <div class="biz-log-list" style="margin-top:8px;">${logHtml}</div>
      </details>
    `;
  } else if (tab === "stock") {
    if (isService) {
      const servicesHtml = ops.inventory.map(item => {
        const isActive = item.active !== false;
        const unitOp = Math.max(0, Math.round(Number(item.opCost) || Math.round((item.basePrice || 0) * 0.55)));
        const estWarr = Math.round((item.askPrice || 0) * (activePolicy.costPct || 0));
        const estNet = (item.askPrice || 0) - estWarr - unitOp;
        const estPct = (item.askPrice || 0) > 0 ? Math.round((estNet / item.askPrice) * 100) : 0;
        return `
          <div class="biz-item-card${!isActive ? " biz-service-paused" : ""}">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
              <div style="min-width:0;">
                <strong>${item.icon} ${escapeHTML(item.name)}${item.upgraded ? " · ⭐ Modernizado" : ""}</strong>
                <small style="display:block; color:var(--text-muted);">${escapeHTML(item.category)} · ${isActive ? "✅ Ativo para clientes" : "⏸️ Pausado"}</small>
              </div>
              <button type="button" class="small-btn${isActive ? " active-toggle" : ""}" onclick="toggleBusinessServiceActive('${biz.id}', '${item.id}')">${isActive ? "Ativo" : "Pausado"}</button>
            </div>
            <div class="biz-metrics-3" style="margin-top:8px;">
              <div class="biz-metric-cell">
                <small>Custo Oper.</small>
                <strong>${money(unitOp)}</strong>
                <span>Ref. ${money(item.basePrice)}</span>
              </div>
              <div class="biz-metric-cell">
                <small>Tarifa</small>
                <strong>${money(item.askPrice)}</strong>
                <span>${estWarr > 0 ? `Política -${money(estWarr)}` : "Sem custo extra"}</span>
              </div>
              <div class="biz-metric-cell">
                <small>Lucro Líq.</small>
                <strong class="${estNet >= 0 ? "delta-pos" : "delta-neg"}">${estNet >= 0 ? "+" : ""}${money(estNet)}</strong>
                <span>Margem ${estPct}%</span>
              </div>
            </div>
            <div class="biz-price-controls">
              <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', -0.05)">-5%</button>
              <button type="button" class="small-btn" onclick="openSetBusinessItemPriceModal('${biz.id}', '${item.id}')">🏷️ Tarifa</button>
              <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', 0.05)">+5%</button>
              ${!item.upgraded ? `<button type="button" class="small-btn" onclick="prepareBusinessItem('${biz.id}', '${item.id}')">${cfg.prepLabel}</button>` : `<span class="biz-ready-pill">Modernizado</span>`}
            </div>
          </div>
        `;
      }).join("");

      bodyHtml = `
        <div class="panel">
          <h4 style="margin:0 0 4px;">${cfg.stockTitle}</h4>
          <p class="muted" style="margin:0 0 10px; font-size:0.78rem;">Negócio de serviços — não precisa de armazém nem fornecedores de stock. Ajusta tarifas, moderniza a oferta ou pausa serviços.</p>
          <div class="biz-stack">${servicesHtml}</div>
        </div>
      `;
    } else {
      const subSwitchHtml = `
        <div class="biz-sub-switch" style="margin-bottom:10px;">
          <button type="button" class="biz-sub-btn${stockView === "park" ? " active" : ""}" onclick="setBusinessStockView('park')">
            ${isDealer ? `🅿️ No Parque (${ops.inventory.length}/${ops.targetStockCount || 8})` : `📦 Meu Stock (${ops.inventory.length})`}
          </button>
          <button type="button" class="biz-sub-btn${stockView === "buy" ? " active" : ""}" onclick="setBusinessStockView('buy')">
            ${isDealer ? `🛒 Comprar / Leilão (${ops.supplierPool.length})` : `🛒 Fornecedores (${ops.supplierPool.length})`}
          </button>
        </div>
      `;

      if (stockView === "park") {
        const invHtml = ops.inventory.length === 0
          ? `<div class="biz-empty-box">Sem stock em exposição. <button type="button" class="biz-inline-link" onclick="setBusinessStockView('buy')">Ir a Comprar / Leilão →</button></div>`
          : ops.inventory.map(item => {
              if (isDealer) {
                const estWarranty = Math.round((item.askPrice || 0) * (activePolicy.costPct || 0));
                const estNet = (item.askPrice || 0) - estWarranty - (item.buyCost || 0);
                const estPct = (item.askPrice || 0) > 0 ? Math.round((estNet / item.askPrice) * 100) : 0;
                const minReq = getBusinessMinRequiredProfit(biz, item.buyCost || 0);
                return `
                  <div class="biz-vehicle-card">
                    <div class="biz-vehicle-top">
                      ${item.imageSrc ? `<img src="${escapeHTML(item.imageSrc)}" alt="${escapeHTML(item.name)}" class="biz-vehicle-img">` : `<div class="biz-vehicle-img-fallback">🚘</div>`}
                      <div style="flex:1; min-width:0;">
                        <strong>${escapeHTML(item.brand)} ${escapeHTML(item.name)}${item.isTradeIn ? " · Retoma" : ""}</strong>
                        <small style="display:block; color:var(--text-muted);"><span class="color-dot" style="background:${escapeHTML(item.colorHex || "#64748b")};"></span>${escapeHTML(item.colorName)} · ${item.isUsed ? `${item.km.toLocaleString("pt-PT")} km · ${item.ageYears}a` : "Novo 0 km"} · ${item.condition}%</small>
                      </div>
                    </div>
                    <div class="biz-metrics-3" style="margin-top:8px;">
                      <div class="biz-metric-cell">
                        <small>Compra</small>
                        <strong>${money(item.buyCost)}</strong>
                        <span>Mercado ${money(item.marketValue)}</span>
                      </div>
                      <div class="biz-metric-cell">
                        <small>Preço Venda</small>
                        <strong>${money(item.askPrice)}</strong>
                        <span>${estWarranty > 0 ? `Garantia -${money(estWarranty)}` : "Sem garantia"}</span>
                      </div>
                      <div class="biz-metric-cell">
                        <small>Lucro Est.</small>
                        <strong class="${estNet >= minReq ? "delta-pos" : "delta-neg"}">${estNet >= 0 ? "+" : ""}${money(estNet)}</strong>
                        <span>${estNet >= minReq ? `${estPct}% · OK` : `Mín. ${money(minReq)}`}</span>
                      </div>
                    </div>
                    <div class="biz-price-controls">
                      <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', -0.05)">-5%</button>
                      <button type="button" class="small-btn" onclick="openSetBusinessItemPriceModal('${biz.id}', '${item.id}')">🏷️ Preço</button>
                      <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', 0.05)">+5%</button>
                      ${!item.prepared ? `<button type="button" class="small-btn" onclick="prepareBusinessItem('${biz.id}', '${item.id}')">${cfg.prepLabel}</button>` : `<span class="biz-ready-pill">Pronto</span>`}
                      <button type="button" class="small-btn" onclick="transferDealershipVehicleToGarage('${biz.id}', '${item.id}')">🚘 P/ Garagem</button>
                    </div>
                  </div>
                `;
              }
              const perUnitCost = Math.max(10, Math.round(Number(item.unitCost) || 0));
              const estUnitWarr = Math.round((item.askPrice || 0) * (activePolicy.costPct || 0));
              const estUnitNet = (item.askPrice || 0) - estUnitWarr - perUnitCost;
              const estUnitPct = (item.askPrice || 0) > 0 ? Math.round((estUnitNet / item.askPrice) * 100) : 0;
              return `
                <div class="biz-item-card">
                  <strong>${item.icon} ${escapeHTML(item.name)}${item.upgraded ? " · Melhorado" : ""}</strong>
                  <small style="display:block; color:var(--text-muted);">${escapeHTML(item.category)} · Stock: <strong>${item.stockQty} un.</strong></small>
                  <div class="biz-metrics-3" style="margin-top:8px;">
                    <div class="biz-metric-cell">
                      <small>Custo/un.</small>
                      <strong>${money(perUnitCost)}</strong>
                      <span>Ref. ${money(item.basePrice)}</span>
                    </div>
                    <div class="biz-metric-cell">
                      <small>Preço Venda</small>
                      <strong>${money(item.askPrice)}</strong>
                      <span>${estUnitWarr > 0 ? `Política -${money(estUnitWarr)}` : "Sem custo extra"}</span>
                    </div>
                    <div class="biz-metric-cell">
                      <small>Lucro/un.</small>
                      <strong class="${estUnitNet >= 0 ? "delta-pos" : "delta-neg"}">${estUnitNet >= 0 ? "+" : ""}${money(estUnitNet)}</strong>
                      <span>Margem ${estUnitPct}%</span>
                    </div>
                  </div>
                  <div class="biz-price-controls">
                    <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', -0.05)">-5%</button>
                    <button type="button" class="small-btn" onclick="openSetBusinessItemPriceModal('${biz.id}', '${item.id}')">🏷️ Preço</button>
                    <button type="button" class="small-btn" onclick="adjustBusinessItemPrice('${biz.id}', '${item.id}', 0.05)">+5%</button>
                    ${!item.upgraded ? `<button type="button" class="small-btn" onclick="prepareBusinessItem('${biz.id}', '${item.id}')">${cfg.prepLabel}</button>` : `<span class="biz-ready-pill">Melhorado</span>`}
                  </div>
                </div>
              `;
            }).join("");

        bodyHtml = `
          ${subSwitchHtml}
          <div class="panel">
            ${isDealer ? `<p class="muted" style="margin:0 0 10px; font-size:0.78rem;">Viaturas deste parque estão à venda no Stand. Usa <strong>🚘 P/ Garagem</strong> se quiseres ficar com alguma para ti.</p>` : ""}
            <div class="biz-stack">${invHtml}</div>
          </div>
        `;
      } else {
        const supHtml = ops.supplierPool.map(s => {
          if (isDealer) {
            const estSale = Math.round(s.marketValue * activePolicy.priceMult * 1.04);
            const estNet = estSale - Math.round(estSale * (activePolicy.costPct || 0)) - s.buyCost;
            const minReq = getBusinessMinRequiredProfit(biz, s.buyCost);
            return `
              <div class="biz-vehicle-card supplier">
                <div class="biz-vehicle-top">
                  ${s.imageSrc ? `<img src="${escapeHTML(s.imageSrc)}" alt="${escapeHTML(s.name)}" class="biz-vehicle-img">` : `<div class="biz-vehicle-img-fallback">🚘</div>`}
                  <div style="flex:1; min-width:0;">
                    <strong>${escapeHTML(s.brand)} ${escapeHTML(s.name)}</strong>
                    <small style="display:block; color:var(--text-muted);">${escapeHTML(s.colorName)} · ${s.isUsed ? `${s.km.toLocaleString("pt-PT")} km · ${s.condition}%` : "Novo 0 km"}</small>
                  </div>
                </div>
                <div class="biz-metrics-3" style="margin-top:8px;">
                  <div class="biz-metric-cell">
                    <small>Leilão</small>
                    <strong>${money(s.buyCost)}</strong>
                    <span>Custo entrada</span>
                  </div>
                  <div class="biz-metric-cell">
                    <small>Mercado</small>
                    <strong>${money(s.marketValue)}</strong>
                    <span>Valor médio</span>
                  </div>
                  <div class="biz-metric-cell">
                    <small>Lucro Est.</small>
                    <strong class="${estNet >= minReq ? "delta-pos" : "delta-neg"}">${estNet >= 0 ? "+" : ""}${money(estNet)}</strong>
                    <span>${estNet >= minReq ? "Cumpre mín." : `Mín. ${money(minReq)}`}</span>
                  </div>
                </div>
                <button type="button" class="primary-btn full-width" style="margin-top:8px; padding:8px;" onclick="buyBusinessSupplierItem('${biz.id}', '${s.id}')">🛒 Comprar para o Stand (${money(s.buyCost)})</button>
              </div>
            `;
          }
          const perUnit = Math.round(s.buyCost / Math.max(1, s.qty || 8));
          return `
            <div class="biz-item-card supplier">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
                <div style="flex:1; min-width:0;">
                  <strong>${s.icon} ${escapeHTML(s.name)}</strong>
                  <small style="display:block; color:var(--text-muted);">${escapeHTML(s.category)} · +${s.qty} un. (${money(perUnit)}/un.) · Venda ref.: ${money(s.basePrice)}/un.</small>
                </div>
                <button type="button" class="primary-btn" style="padding:8px 11px; font-size:0.78rem; white-space:nowrap;" onclick="buyBusinessSupplierItem('${biz.id}', '${s.id}')">Comprar ${money(s.buyCost)}</button>
              </div>
            </div>
          `;
        }).join("");

        bodyHtml = `
          ${subSwitchHtml}
          <div class="panel">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
              <h4 style="margin:0;">${cfg.supplierTitle}</h4>
              <button type="button" class="small-btn" onclick="refreshBusinessSuppliers('${biz.id}')">🔄 Atualizar</button>
            </div>
            ${grpBonuses && grpBonuses.supplyDiscount > 0 ? `<small class="delta-pos" style="display:block; margin-bottom:8px;">Grupo "${escapeHTML(group.name)}": -${Math.round(grpBonuses.supplyDiscount * 100)}% desconto já aplicado.</small>` : ""}
            <div class="biz-stack">${supHtml}</div>
          </div>
        `;
      }
    }
  } else if (tab === "staff") {
    const staffCost = getBusinessHireCost(biz, "staff");
    const secCost = getBusinessHireCost(biz, "secretary");
    const mgrCost = getBusinessHireCost(biz, "manager");
    const sortedStaff = [...biz.employees].sort((a, b) => getBusinessStaffRoleInfo(b.bizRole).rank - getBusinessStaffRoleInfo(a.bizRole).rank);

    const staffListHtml = sortedStaff.map(emp => {
      const rInfo = getBusinessStaffRoleInfo(emp.bizRole);
      const canPromote = Boolean(rInfo.promoteTo);
      const nextRole = canPromote ? getBusinessStaffRoleInfo(rInfo.promoteTo) : null;
      const avatarHtml = typeof renderAvatarImgHTML === "function" ? renderAvatarImgHTML(emp, false, emp.name) : "";
      const canBuyNow = isEmployeeAuthorizedBuyer(biz, emp);
      const monthlySal = Math.round((Number(emp.bizSalary) || 12600) / 12);
      return `
        <div class="person-card house-card" style="flex-direction: column; align-items: stretch; gap: 8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div class="person-avatar">${avatarHtml}</div>
            <div style="flex:1; min-width:0;">
              <strong>${escapeHTML(emp.name)}${emp.surname ? ` ${escapeHTML(emp.surname)}` : ""}${emp.isFamilyHire ? ` <span class="muted" style="font-size:11px;font-weight:600;">· 👨‍👩‍👧 Família</span>` : ""}</strong>
              <small class="biz-staff-meta">${rInfo.icon} ${escapeHTML(rInfo.label)} · ${emp.age} anos · ${money(emp.bizSalary)}/ano (~${money(monthlySal)}/mês)</small>
              <small class="biz-staff-meta">Desempenho ${Math.round(emp.bizPerformance || 70)}% · Amizade ${emp.relationship}%${!isService ? ` · ${canBuyNow ? "Pode comprar" : "Só vende"}` : ""}</small>
            </div>
          </div>
          <div class="biz-staff-actions">
            <button type="button" class="primary-btn" onclick="openFamilyInteractionModal('${emp.id}', { backToBizId: '${biz.id}' })">💬 Interagir</button>
            ${!isService ? `<button type="button" class="secondary-btn${canBuyNow ? " biz-buy-auth-on" : ""}" onclick="toggleEmployeeBuyPermission('${biz.id}', '${emp.id}')">${canBuyNow ? "🔑 Comprar: SIM" : "🔒 Comprar: NÃO"}</button>` : ""}
            ${canPromote ? `<button type="button" class="secondary-btn" onclick="promoteBusinessEmployee('${biz.id}', '${emp.id}')">⬆️ ${escapeHTML(nextRole.label)}</button>` : ""}
            <button type="button" class="secondary-btn" onclick="bonusBusinessEmployee('${biz.id}', '${emp.id}')">💶 Bónus</button>
            <button type="button" class="danger-btn" onclick="fireBusinessEmployee('${biz.id}', '${emp.id}')">Despedir</button>
          </div>
        </div>
      `;
    }).join("");

    const eligibleFamCount = getEligibleFamilyForBusiness(biz).length;
    bodyHtml = `
      <div class="biz-rules-bar">
        <div class="biz-rules-bar-text">
          <strong>Capacidade automática da equipa</strong>
          <span>${isService
            ? `Até ${autoCap} contratos/serviços por ano · Gestão: ${ops.autoManage ? "Automática" : "Manual"}`
            : `Até ${autoCap} vendas/ano · Até ${buyCap} compras/ano · Modo: ${escapeHTML(permLabel)} (${authBuyers.length}/${biz.employees.length})`}</span>
        </div>
        <button type="button" class="small-btn" onclick="setBusinessConsoleTab('strategy', 'rules')">⚙️ Regras</button>
      </div>

      <div class="panel" style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:8px;">
          <h4 style="margin:0;">👥 Contratar Equipa</h4>
          <button type="button" class="small-btn" onclick="openHireFamilyIntoBusinessModal('${biz.id}')">👨‍👩‍👧 Familiar${eligibleFamCount > 0 ? ` (${eligibleFamCount})` : ""}</button>
        </div>
        <div class="biz-hire-grid">
          <button type="button" class="biz-hire-btn" onclick="hireBusinessEmployee('${biz.id}', 'staff', true)">
            <span>${escapeHTML(cfg.staffActionLabel || "👷 +Funcionário")}</span>
            <small>${money(staffCost)}</small>
          </button>
          <button type="button" class="biz-hire-btn" onclick="hireBusinessEmployee('${biz.id}', 'secretary', true)">
            <span>🗂️ +Secretário/a</span>
            <small>${money(secCost)}</small>
          </button>
          <button type="button" class="biz-hire-btn" onclick="hireBusinessEmployee('${biz.id}', 'manager', true)">
            <span>👔 +Gerente</span>
            <small>${money(mgrCost)}</small>
          </button>
        </div>
      </div>
      <div class="people-list">${staffListHtml}</div>
    `;
  } else {
    // Tab "strategy" -> Sub-switch limpo: ⚙️ Regras vs 📊 Finanças
    const manageSwitchHtml = `
      <div class="biz-sub-switch" style="margin-bottom:10px;">
        <button type="button" class="biz-sub-btn${manageView === "rules" ? " active" : ""}" onclick="setBusinessManageView('rules')">⚙️ Regras & Equipa</button>
        <button type="button" class="biz-sub-btn${manageView === "finance" ? " active" : ""}" onclick="setBusinessManageView('finance')">📊 Finanças & Grupo</button>
      </div>
    `;

    if (manageView === "rules") {
      const absPresets = isDealer ? [0, 500, 1000, 2500, 5000] : isService ? [0, 150, 350, 800, 2000] : [0, 25, 50, 150, 500];
      const pctPresets = [0, 5, 10, 15, 25];
      const isCustomAbs = !absPresets.includes(Number(ops.minProfitAbs) || 0);
      const targetPresets = isDealer ? [4, 8, 12, 18] : [6, 10, 16, 24];
      const permModes = [
        { id: "owner_only", label: "👤 Só Eu" },
        { id: "managers", label: "👔 Gerentes" },
        { id: "managers_secretaries", label: "🗂️ Ger. & Secr." },
        { id: "all_staff", label: "👥 Toda Equipa" },
        { id: "custom", label: "🎯 Por Func." }
      ];
      const policyChips = cfg.policyTiers.map(t => `
        <button type="button" class="biz-policy-btn${activePolicy.id === t.id ? " active" : ""}" onclick="setBusinessWarrantyTier('${biz.id}', ${t.id})">
          <strong>${escapeHTML(t.label)}</strong>
          <small>${t.costPct > 0 ? `-${Math.round(t.costPct * 100)}% custo` : "Grátis"} · ${t.priceMult >= 1 ? `+${Math.round((t.priceMult - 1) * 100)}%` : `${Math.round((t.priceMult - 1) * 100)}%`} valor</small>
        </button>
      `).join("");

      const tradeMarginHtml = cfg.supportsTradeIn && ops.acceptTradeIns ? `
        <div style="margin-top:8px;">
          <small class="muted" style="display:block; margin-bottom:4px;">Avaliação de Retomas:</small>
          <div class="biz-seg-row">
            <button type="button" class="biz-seg-btn${ops.tradeInMargin === "conservative" ? " active" : ""}" onclick="setBusinessTradeInMargin('${biz.id}', 'conservative')">Conservadora (+lucro)</button>
            <button type="button" class="biz-seg-btn${ops.tradeInMargin === "fair" ? " active" : ""}" onclick="setBusinessTradeInMargin('${biz.id}', 'fair')">Justa</button>
            <button type="button" class="biz-seg-btn${ops.tradeInMargin === "generous" ? " active" : ""}" onclick="setBusinessTradeInMargin('${biz.id}', 'generous')">Generosa (+clientes)</button>
          </div>
        </div>
      ` : "";

      bodyHtml = `
        ${manageSwitchHtml}

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 8px;">⚖️ Lucro Mínimo por Negócio</h4>
          <small class="muted" style="display:block; margin-bottom:4px;">Valor fixo mínimo (atual: <strong>${money(ops.minProfitAbs || 0)}</strong>):</small>
          <div class="biz-chip-row">
            ${absPresets.map(val => `<button type="button" class="biz-seg-btn${(Number(ops.minProfitAbs) || 0) === val ? " active" : ""}" onclick="setBusinessMinProfitAbs('${biz.id}', ${val})">${val === 0 ? "0 €" : money(val)}</button>`).join("")}
            <button type="button" class="biz-seg-btn${isCustomAbs ? " active" : ""}" onclick="openCustomMinProfitModal('${biz.id}')">✏️ Outro</button>
          </div>

          <small class="muted" style="display:block; margin:10px 0 4px;">Margem mínima sobre o custo (atual: <strong>${ops.minProfitPct || 0}%</strong>):</small>
          <div class="biz-chip-row">
            ${pctPresets.map(pct => `<button type="button" class="biz-seg-btn${(Number(ops.minProfitPct) || 0) === pct ? " active" : ""}" onclick="setBusinessMinProfitPct('${biz.id}', ${pct})">${pct}%</button>`).join("")}
          </div>
          <small class="muted" style="display:block; margin-top:6px;">${isService ? "A equipa só aceita contratos e serviços acima do maior destes dois valores." : "A equipa só compra stock rentável e só aceita vendas acima do maior destes dois valores."}</small>
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 8px;">${isService ? "🤖 Automação da Equipa" : "🔑 Automação & Quem Pode Comprar"}</h4>

          <div class="biz-toggle-card">
            <div style="flex:1; min-width:0;">
              <strong>🤖 Gestão Automática pela Equipa</strong>
              <small style="display:block; color:var(--text-muted);">${ops.autoManage ? `Ativa: até ${autoCap} ${isService ? "contratos" : "vendas"}/ano (também podes negociar tu).` : "Desativada: apenas tu fechas negócios."}</small>
            </div>
            <button type="button" class="small-btn${ops.autoManage ? " active-toggle" : ""}" onclick="toggleBusinessAutoManage('${biz.id}')">${ops.autoManage ? "ON" : "OFF"}</button>
          </div>

          ${!isService ? `
            ${ops.autoManage ? `
              <div class="biz-toggle-card" style="margin-top:6px;">
                <div style="flex:1; min-width:0;">
                  <strong>📦 Compras Automáticas de Stock</strong>
                  <small style="display:block; color:var(--text-muted);">${authBuyers.length > 0 ? `${authBuyers.length} autorizado(s) · até ${buyCap} compras/ano.` : "Nenhum funcionário autorizado abaixo."}</small>
                </div>
                <button type="button" class="small-btn${ops.autoRestock ? " active-toggle" : ""}" onclick="toggleBusinessAutoRestock('${biz.id}')">${ops.autoRestock ? "ON" : "OFF"}</button>
              </div>
            ` : ""}

            <small class="muted" style="display:block; margin:10px 0 4px;">Quem tem permissão para comprar ${isDealer ? "viaturas" : "stock"}:</small>
            <div class="biz-chip-row">
              ${permModes.map(pm => `<button type="button" class="biz-seg-btn${(ops.buyerPermissionMode || "managers") === pm.id ? " active" : ""}" onclick="setBusinessBuyerPermissionMode('${biz.id}', '${pm.id}')">${pm.label}</button>`).join("")}
            </div>
            <small class="muted" style="display:block; margin-top:5px;">
              ${ops.buyerPermissionMode === "owner_only"
                ? "Apenas tu podes comprar. A equipa só vende o que estiver em stock."
                : `${authBuyers.length} de ${biz.employees.length} funcionário(s) autorizado(s).${ops.buyerPermissionMode === "custom" ? ` <button type="button" class="biz-inline-link" onclick="setBusinessConsoleTab('staff')">Escolher na aba Equipa →</button>` : ""}`}
            </small>

            <small class="muted" style="display:block; margin:10px 0 4px;">${isDealer ? "Objetivo de viaturas no parque:" : "Objetivo de stock por artigo:"}</small>
            <div class="biz-chip-row">
              ${targetPresets.map(cnt => `<button type="button" class="biz-seg-btn${(Number(ops.targetStockCount) || 8) === cnt ? " active" : ""}" onclick="setBusinessTargetStock('${biz.id}', ${cnt})">${cnt} ${isDealer ? "viat." : "un."}</button>`).join("")}
            </div>
          ` : `<small class="muted" style="display:block; margin-top:8px;">Este negócio presta serviços diretos — não requer compras de stock nem reposição de armazém.</small>`}
        </div>

        <div class="panel">
          <h4 style="margin:0 0 8px;">${cfg.policyLabel}</h4>
          <div class="biz-policy-grid">${policyChips}</div>
          <small class="muted" style="display:block; margin-top:6px;">${escapeHTML(activePolicy.desc)}</small>

          <div class="biz-toggle-card" style="margin-top:10px;">
            <div style="flex:1; min-width:0;">
              <strong>${cfg.perkLabel}</strong>
              <small style="display:block; color:var(--text-muted);">${escapeHTML(cfg.perkDesc)}</small>
            </div>
            <button type="button" class="small-btn${ops.acceptTradeIns ? " active-toggle" : ""}" onclick="toggleBusinessTradeIns('${biz.id}')">${ops.acceptTradeIns ? "Ativo" : "Desativado"}</button>
          </div>
          ${tradeMarginHtml}

          ${cfg.mode === "dealership" ? `
            <div class="biz-toggle-card" style="margin-top:10px;">
              <div style="flex:1; min-width:0;">
                <strong>🏦 Financiamento Bancário a Clientes</strong>
                <small style="display:block; color:var(--text-muted);">Viaturas ≥ 12 000 € podem ser compradas a crédito. O banco paga +4% de comissão direta ao caixa do Stand.</small>
              </div>
              <button type="button" class="small-btn${ops.offerFinancing ? " active-toggle" : ""}" onclick="toggleBusinessFinancing('${biz.id}')">${ops.offerFinancing ? "Ativo" : "Desativado"}</button>
            </div>
          ` : ""}

          <div class="biz-toggle-card" style="margin-top:10px;">
            <div style="flex:1; min-width:0;">
              <strong>🛡️ Seguro Empresarial (${money(getBusinessInsuranceAnnualCost(biz))}/ano)</strong>
              <small style="display:block; color:var(--text-muted);">Cobre 65% das reparações de garantia e 85% de incêndios, avarias graves ou processos de clientes.</small>
            </div>
            <button type="button" class="small-btn${biz.hasInsurance ? " active-toggle" : ""}" onclick="toggleBusinessInsurance('${biz.id}')">${biz.hasInsurance ? "Ativo" : "Sem Seguro"}</button>
          </div>
        </div>
      `;
    } else {
      ensureBusinessExpansionState(biz);
      const opts = typeof BUSINESS_OPTIONS_CATALOG !== "undefined" ? BUSINESS_OPTIONS_CATALOG : [];
      const sellVal = getBusinessSellValue(biz);
      const promoCost = Math.max(300, Math.round(biz.investment * 0.06));
      const expandCost = Math.max(500, Math.round(biz.investment * 0.45));
      const branchCost = getBusinessBranchCost(biz);
      const franInfo = getBusinessFranchiseInfo(biz);
      const ircPct = typeof getEffectiveCorpTaxRate === "function" ? Math.round(getEffectiveCorpTaxRate() * 100) : 15;
      const autoDivInfo = getEffectiveBusinessAutoDividend(biz);
      const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
      const divTaxPct = Math.round(divTaxRate * 100);
      const estAutoMonthlyNet = Math.max(0, Math.round((Math.max(0, metrics.netAnnual) / 12) * (autoDivInfo.pct / 100) * (1 - divTaxRate)));
      const autoDivPresets = [0, 25, 50, 75, 100];
      const isCustomBizDiv = !autoDivPresets.includes(autoDivInfo.pct);

      bodyHtml = `
        ${manageSwitchHtml}

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 8px;">💰 Tesouraria da Empresa</h4>
          <div class="info-row"><span>Caixa da Empresa</span><strong class="${biz.treasury > 0 ? "delta-pos" : "delta-neg"}">${money(biz.treasury)}</strong></div>
          <div class="info-row"><span>A Tua Conta Pessoal</span><strong>${money(game.player.bank)}</strong></div>
          <div style="display:flex; gap:8px; margin-top:10px;">
            <button type="button" class="primary-btn" style="flex:1; padding:8px 10px; font-size:0.82rem;" onclick="openBusinessTreasuryModal('${biz.id}', 'inject')">➕ Injetar Capital</button>
            <button type="button" class="secondary-btn" style="flex:1; padding:8px 10px; font-size:0.82rem;" onclick="openBusinessTreasuryModal('${biz.id}', 'withdraw')">🏦 Dividendos</button>
          </div>
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:4px;">
            <h4 style="margin:0;">💸 Lucros Automáticos Mensais</h4>
            <strong class="${autoDivInfo.pct > 0 ? "delta-pos" : ""}">${autoDivInfo.pct}%/mês</strong>
          </div>
          ${group
            ? `<small class="muted" style="display:block; margin-bottom:8px;">Esta empresa segue a política do grupo <strong>${group.icon} ${escapeHTML(group.name)}</strong>: <strong>${autoDivInfo.pct}%</strong> dos lucros líquidos mensais vão automaticamente para a tua conta pessoal (est. <strong>${money(estAutoMonthlyNet)}/mês</strong> após ${divTaxPct}% imposto).</small>
               <button type="button" class="secondary-btn full-width" onclick="openGroupAutoDividendQuickModal('${group.id}')">💸 Alterar % no Grupo (${autoDivInfo.pct}%)</button>`
            : `<small class="muted" style="display:block; margin-bottom:6px;">Escolhe que percentagem dos lucros líquidos mensais cai automaticamente na tua conta pessoal (est. <strong>${money(estAutoMonthlyNet)}/mês</strong> após ${divTaxPct}% imposto). O resto fica no caixa.</small>
               <div class="biz-chip-row">
                 ${autoDivPresets.map(p => `<button type="button" class="biz-seg-btn${autoDivInfo.pct === p ? " active" : ""}" onclick="setBusinessAutoDividendPct('${biz.id}', ${p})">${p}%</button>`).join("")}
                 <button type="button" class="biz-seg-btn${isCustomBizDiv ? " active" : ""}" onclick="openBusinessAutoDividendModal('${biz.id}')">✏️ Outro %</button>
               </div>`
          }
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 8px;">🏬 Filiais & Franchising</h4>
          <div class="info-row"><span>Filiais Ativas</span><strong>${biz.branches.length > 0 ? `${biz.branches.length} (${escapeHTML(biz.branches.map(x => x.city).join(", "))})` : "Apenas sede"}</strong></div>
          <div class="info-row"><span>Licenças de Franchising</span><strong>${franInfo.count}/${franInfo.maxFranchises}${franInfo.count > 0 ? ` (+${money(franInfo.count * franInfo.annualRoyaltyEach)}/ano)` : ""}</strong></div>
          <div style="display:flex; gap:8px; margin-top:10px; flex-wrap:wrap;">
            <button type="button" class="primary-btn" style="flex:1; min-width:130px; padding:8px 10px; font-size:0.8rem;" onclick="openBusinessBranchModal('${biz.id}')">🏬 Nova Filial (${money(branchCost)})</button>
            <button type="button" class="secondary-btn" style="flex:1; min-width:130px; padding:8px 10px; font-size:0.8rem;" onclick="sellBusinessFranchise('${biz.id}')">🌐 Vender Franchising (+${money(franInfo.entryFee)})</button>
          </div>
          <small class="muted" style="display:block; margin-top:6px;">Filial requer reputação ≥ 68% (+38% receita e mais clientes). Franchising requer reputação ≥ 78% e 1 filial ou 2 anos.</small>
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 8px;">📊 Resumo Financeiro</h4>
          <div class="info-row"><span>Lucro de Vendas (Operações)</span><strong class="${(ops.totalOpsProfit || 0) >= 0 ? "delta-pos" : "delta-neg"}">${(ops.totalOpsProfit || 0) >= 0 ? "+" : ""}${money(ops.totalOpsProfit || 0)} (${ops.totalDealsClosed || 0} neg.)</strong></div>
          <div class="info-row"><span>Rendimento Base Anual</span><strong>${money(metrics.grossAnnual)}/ano</strong></div>
          ${metrics.franchiseRoyalties > 0 ? `<div class="info-row"><span>Royalties de Franchising</span><strong class="delta-pos">+${money(metrics.franchiseRoyalties)}/ano</strong></div>` : ""}
          <div class="info-row"><span>Salários da Equipa</span><strong class="delta-neg">-${money(metrics.annualPayroll)}/ano</strong></div>
          ${metrics.annualOptionCost > 0 ? `<div class="info-row"><span>Opções Ativas</span><strong class="delta-neg">-${money(metrics.annualOptionCost)}/ano</strong></div>` : ""}
          ${metrics.insuranceCost > 0 ? `<div class="info-row"><span>Seguro Empresarial</span><strong class="delta-neg">-${money(metrics.insuranceCost)}/ano</strong></div>` : ""}
          ${metrics.groupSavings > 0 ? `<div class="info-row"><span>Poupança do Grupo (${escapeHTML(group.name)})</span><strong class="delta-pos">+${money(metrics.groupSavings)}/ano</strong></div>` : ""}
          <div class="info-row"><span>Imposto IRC (${ircPct}%)</span><strong class="delta-neg">-${money(metrics.estimatedTax)}/ano</strong></div>
          <div class="info-row"><span>Lucro Base Recorrente</span><strong class="${metrics.netAnnual >= 0 ? "delta-pos" : "delta-neg"}">${money(metrics.netAnnual)}/ano</strong></div>
          <div class="info-row"><span>Capital Investido</span><strong>${money(biz.investment)}</strong></div>
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 6px;">🏛️ Grupo Empresarial</h4>
          ${group
            ? `<p class="muted" style="margin:0 0 8px;">Integrada em <strong>${group.icon} ${escapeHTML(group.name)}</strong> (-${Math.round(grpBonuses.supplyDiscount * 100)}% fornecedores · -${Math.round(grpBonuses.costCut * 100)}% custos).</p>
               <button type="button" class="secondary-btn full-width" onclick="openManageBusinessGroupModal('${group.id}')">⚙️ Abrir Painel do Grupo</button>`
            : `<p class="muted" style="margin:0 0 8px;">Esta empresa opera de forma independente.</p>
               <button type="button" class="secondary-btn full-width" onclick="openCreateBusinessGroupModal()">🏛️ Criar / Integrar num Grupo de Empresas</button>`
          }
        </div>

        <div class="panel" style="margin-bottom:10px;">
          <h4 style="margin:0 0 6px;">✨ Melhorias & Serviços</h4>
          <div class="biz-options-list">
            ${opts.map(o => {
              const checked = (biz.options || []).includes(o.id);
              return `
                <label class="checkbox-row">
                  <input type="checkbox" class="biz-console-opt" data-opt-id="${escapeHTML(o.id)}" ${checked ? "checked" : ""}>
                  <span style="flex:1;">
                    <strong style="display:block; font-size:0.84rem;">${o.icon} ${escapeHTML(o.label)}</strong>
                    <small class="muted">${escapeHTML(o.desc)} · ${money(o.costAnnual)}/ano</small>
                  </span>
                </label>
              `;
            }).join("")}
          </div>
        </div>

        <div class="panel">
          <div class="button-list">
            <button type="button" class="secondary-btn full-width" id="bizConsolePromoBtn">📣 Campanha Local (+reputação · ${money(promoCost)})</button>
            <button type="button" class="primary-btn full-width" onclick="expandBusiness('${biz.id}')">📈 Expandir Infraestrutura (${money(expandCost)})</button>
            <button type="button" class="danger-btn full-width" onclick="sellBusiness('${biz.id}')">💼 Vender Empresa (${money(sellVal)})</button>
          </div>
        </div>
      `;
    }
  }

  const claimsBadge = (ops.pendingClaims || []).length > 0 ? ` · ⚠️${ops.pendingClaims.length}` : "";
  const starStr = `★ ${(Number(ops.starRating) || 4.4).toFixed(1)} (${ops.reviewsCount || 0})`;
  const brCount = Array.isArray(biz.branches) ? biz.branches.length : 0;
  const frCount = Number(biz.franchises) || 0;
  const expMeta = `${brCount > 0 ? ` · 🏬 ${brCount} fil.` : ""}${frCount > 0 ? ` · 🌐 ${frCount} fr.` : ""}${biz.hasInsurance ? " · 🛡️" : ""}`;

  mount.innerHTML = `
    <div class="subpage-header" style="margin-bottom: 10px;">
      <button type="button" class="back-btn" onclick="openCareerSub('subBusiness')">← Empresas</button>
      <h3>${metrics.typeInfo.icon} ${escapeHTML(biz.name)}</h3>
    </div>

    <div class="panel biz-hero-strip" style="margin-bottom:10px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
        <div style="min-width:0;">
          <strong>${escapeHTML(metrics.typeInfo.label)}${group ? ` · ${group.icon} ${escapeHTML(group.name)}` : ""}</strong>
          <small style="display:block; color:var(--text-muted);"><span class="biz-star-score">${starStr}</span> · Rep ${Math.round(biz.reputation || 65)}% · ${biz.employees.length} func.${expMeta}</small>
        </div>
        <div style="text-align:right; font-variant-numeric:tabular-nums;">
          <small class="muted" style="display:block;">Caixa da Empresa</small>
          <strong class="${biz.treasury > 0 ? "delta-pos" : "delta-neg"}">${money(biz.treasury)}</strong>
        </div>
      </div>
      <div class="biz-treasury-strip">
        <small class="muted">Conta Pessoal: <strong>${money(game.player.bank)}</strong></small>
        <div style="display:flex; gap:5px; flex-wrap:wrap; justify-content:flex-end;">
          <button type="button" class="small-btn" onclick="openBusinessTreasuryModal('${biz.id}', 'inject')">+ Injetar</button>
          <button type="button" class="small-btn" onclick="openBusinessTreasuryModal('${biz.id}', 'withdraw')">🏦 Dividendos</button>
          <button type="button" class="small-btn" onclick="openBusinessAutoDividendModal('${biz.id}')">💸 Auto ${getEffectiveBusinessAutoDividend(biz).pct}%</button>
        </div>
      </div>
    </div>

    <div class="biz-console-tabs">
      <button type="button" class="biz-console-tab${tab === "ops" ? " active" : ""}" onclick="setBusinessConsoleTab('ops')">🤝 Clientes (${ops.buyersQueue.length}${claimsBadge})</button>
      <button type="button" class="biz-console-tab${tab === "stock" ? " active" : ""}" onclick="setBusinessConsoleTab('stock')">${escapeHTML(cfg.tabLabel || "📦 Stock")} (${activeServicesCount})</button>
      <button type="button" class="biz-console-tab${tab === "staff" ? " active" : ""}" onclick="setBusinessConsoleTab('staff')">👥 Equipa (${biz.employees.length})</button>
      <button type="button" class="biz-console-tab${tab === "strategy" ? " active" : ""}" onclick="setBusinessConsoleTab('strategy')">⚙️ Gestão</button>
    </div>

    <div style="margin-top:10px;">${bodyHtml}</div>
  `;

  mount.querySelectorAll(".biz-console-opt").forEach(cb => {
    cb.onchange = () => {
      const optId = cb.dataset.optId;
      biz.options ??= [];
      if (cb.checked) {
        if (!biz.options.includes(optId)) biz.options.push(optId);
      } else {
        biz.options = biz.options.filter(id => id !== optId);
      }
      biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
      saveGame();
      renderGame();
    };
  });

  $("bizConsolePromoBtn")?.addEventListener("click", () => {
    const promoCost = Math.max(300, Math.round(biz.investment * 0.06));
    if (biz.treasury < promoCost) { showToast(`Caixa da empresa insuficiente (${money(biz.treasury)} / precisa ${money(promoCost)}).`); return; }
    biz.treasury -= promoCost;
    biz.reputation = clamp((biz.reputation || 65) + randomNumber(6, 11));
    generateGradualBuyers(biz, 1);
    biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
    addFinanceEvent(`Campanha publicitária "${biz.name}" (caixa): -${money(promoCost)}.`);
    addEvent(`A campanha de marketing aumentou a reputação de "${biz.name}" e atraiu um novo cliente! 📣`, "positive");
    saveGame();
    renderGame();
  });
}
