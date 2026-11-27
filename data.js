"use strict";

/* =========================================
   STARLIFE · DADOS E ESTADO GLOBAL — constantes, listas e variáveis partilhadas
========================================= */

const SAVE_KEY = "starlife_v18_bitlife_perfect";
const TIME_STEP_STORAGE_KEY = "starlife_advance_months_v1";

const TIME_STEP_OPTIONS = [
  { months: 1, label: "1 Mês", btnText: "+ 1 Mês", desc: "Avança mês a mês para acompanhar tudo ao pormenor." },
  { months: 3, label: "3 Meses", btnText: "+ 3 Meses", desc: "Avança um trimestre de cada vez." },
  { months: 6, label: "6 Meses", btnText: "+ 6 Meses", desc: "Avança meio ano por clique." },
  { months: 12, label: "1 Ano", btnText: "+ 1 Ano", desc: "Ritmo clássico de um ano completo por clique." }
];

let game = null;

let initialFamily = [];

let toastTimer = null;

let currentAvatarIndex = 1;

const APPEARANCE_OPTIONS = {
  eyes: [
    { id: "default", label: "Olhos Normais" },
    { id: "happy", label: "Olhos Alegres" },
    { id: "wink", label: "Olhos Piscar" },
    { id: "squint", label: "Olhos Sérios" }
  ],
  skin: [
    { id: "#fbe3cf", label: "Pele Clara" },
    { id: "#f2c29b", label: "Pele Média Clara" },
    { id: "#d89b6c", label: "Pele Bronzeada" },
    { id: "#b06d3b", label: "Pele Morena" },
    { id: "#7c4722", label: "Pele Escura" }
  ],
  brows: [
    { id: "default", label: "Sobrancelhas Clássicas" },
    { id: "raisedExcited", label: "Sobrancelhas Erguidas" },
    { id: "frownNatural", label: "Sobrancelhas Franzidas" },
    { id: "sadConcerned", label: "Sobrancelhas Suaves" }
  ],
  facialHair: [
    { id: "none", label: "Sem Barba" },
    { id: "stubble", label: "Barba por Fazer" },
    { id: "goatee", label: "Cavanhaque / Bigode" },
    { id: "beard", label: "Barba Cheia" }
  ],
  hair: [
    { id: "short", label: "Cabelo Curto" },
    { id: "medium", label: "Cabelo Médio" },
    { id: "long", label: "Cabelo Comprido" },
    { id: "ponytail", label: "Rabo de Cavalo" },
    { id: "buzz", label: "Rapado / Curto Alto" }
  ],
  outfit: [
    { id: "casual", label: "T-Shirt Casual" },
    { id: "smart", label: "Camisa Social" },
    { id: "sport", label: "Fato de Treino" },
    { id: "hoodie", label: "Sweat com Capuz" }
  ],
  tattoo: [
    { id: "none", label: "Sem Acessório" },
    { id: "star", label: "Óculos Redondos" },
    { id: "sleeve", label: "Óculos Retangulares" },
    { id: "tribal", label: "Óculos Escuros" }
  ]
};

const APPEARANCE_CATEGORIES = [
  { key: "eyes", label: "Olhos" },
  { key: "skin", label: "Pele" },
  { key: "brows", label: "Sobrancelhas" },
  { key: "facialHair", label: "Barba" },
  { key: "hair", label: "Cabelo" },
  { key: "outfit", label: "Roupa" },
  { key: "tattoo", label: "Acessório" }
];

const AVATAR_PRESET_PALETTE = {
  maleHair: ["short", "medium", "buzz", "ponytail"],
  femaleHair: ["long", "ponytail", "medium", "short"],
  hairColors: ["#2b1d14", "#18181b", "#6b3e26", "#b8893a", "#4a2e1b", "#24160e"],
  eyeColors: ["#4b3222", "#2f5d42", "#2b5c8f", "#6b4c26", "#334155"],
  skins: ["#f2c29b", "#fbe3cf", "#d89b6c", "#b06d3b", "#7c4722"],
  mouths: ["default", "smile", "serious"],
  maleOutfit: ["#2563eb", "#dc2626", "#16a34a", "#7c3aed", "#d97706"],
  femaleOutfit: ["#db2777", "#7c3aed", "#2563eb", "#d97706", "#0d9488"]
};

const PORTRAIT_SKIN_MAP = {
  F: "#fbe3cf",
  L: "#f2c29b",
  T: "#d89b6c",
  D: "#7c4722"
};

const PORTRAIT_SKIN_LABELS = {
  "#fbe3cf": "Pele Clara",
  "#f2c29b": "Pele Média",
  "#d89b6c": "Pele Bronzeada",
  "#7c4722": "Pele Escura"
};

function buildPortraitEntries(idPrefix, filePrefix, skinCodes, padDigits = 3) {
  return skinCodes.split("").map((code, idx) => {
    const num = idx + 1;
    const skinTone = PORTRAIT_SKIN_MAP[code] || "#f2c29b";
    return {
      id: `${idPrefix}_${num}`,
      label: `${PORTRAIT_SKIN_LABELS[skinTone]} · #${num}`,
      src: `/src/assets/images/portraits/${filePrefix}_${String(num).padStart(padDigits, "0")}.jpg`,
      skinTone
    };
  });
}

const AVATAR_PORTRAIT_CATALOG = {
  Masculino: buildPortraitEntries(
    "male",
    "m",
    "LTDFFFLFFFFTFDFFDFFFLFFLTLLTLFLFLLFLLLLLLLLLLLLLLLLLTDTTTDTTTDTDDDTDDDDDDDDDDDDDDDTDLDLFDLLDLDFTTLDL",
    3
  ),
  Feminino: buildPortraitEntries(
    "female",
    "f",
    "LDFTFFFLFFFFLFLFFFFFLLLLLLDLLLDLLLLLTDTTTLDTLLTLLTTLTDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDDLFTTDFFTTFDLFTT",
    3
  ),
  child: {
    Masculino: buildPortraitEntries("child_boy", "cb", "LFLTDFLTDFLTDFLTD", 2),
    Feminino: buildPortraitEntries("child_girl", "cg", "LFLTDFLTDFLTDFTTD", 2)
  },
  senior: {
    Masculino: buildPortraitEntries("senior_man", "sm", "FFLTDFLTDFTDDFFTD", 2),
    Feminino: buildPortraitEntries("senior_woman", "sw", "LFFTDLTTDFLTDLTFD", 2)
  }
};

const VALID_MOUTHS = ["default", "smile", "twinkle", "serious", "concerned", "sad", "eating", "grimace", "disbelief", "screamFace", "tongue", "vomit"];

const worldCountriesDatabase = {
  "Portugal": {
    currency: "EUR", symbol: "€", priceFactor: 1, salaryFactor: 1.0,
    banks: [
      { id: "atlantico", name: "Banco Atlântico", interestRate: 0.045, desc: "Taxas competitivas para crédito habitação." },
      { id: "caixa", name: "Caixa Popular", interestRate: 0.052, desc: "Aprovação facilitada para jovens." },
      { id: "novafinanca", name: "Nova Finança Digital", interestRate: 0.038, desc: "Juros baixos para clientes com boa poupança." }
    ],
    cities: ["Lisboa", "Porto", "Coimbra", "Braga", "Faro", "Funchal", "Aveiro", "Viseu"]
  },
  "Brasil": {
    currency: "BRL", symbol: "R$", priceFactor: 6, salaryFactor: 0.65,
    banks: [
      { id: "nubank", name: "NuBank Brasil", interestRate: 0.095, desc: "Cartão sem anuidade e conta digital." },
      { id: "itau", name: "Itaú Unibanco", interestRate: 0.110, desc: "Tradição e solidez no crédito imobiliário." },
      { id: "bancodobrasil", name: "Banco do Brasil", interestRate: 0.100, desc: "Crédito facilitado para cidadãos." }
    ],
    cities: ["São Paulo", "Rio de Janeiro", "Belo Horizonte", "Salvador", "Curitiba", "Brasília", "Fortaleza", "Manaus"]
  },
  "Espanha": {
    currency: "EUR", symbol: "€", priceFactor: 1, salaryFactor: 1.25,
    banks: [
      { id: "santander", name: "Banco Santander", interestRate: 0.042, desc: "Líder ibérico em financiamento." },
      { id: "bbva", name: "BBVA España", interestRate: 0.046, desc: "Inovação e crédito habitação." }
    ],
    cities: ["Madrid", "Barcelona", "Valência", "Sevilha", "Málaga", "Bilbau", "Saragoça"]
  },
  "França": {
    currency: "EUR", symbol: "€", priceFactor: 1, salaryFactor: 1.65,
    banks: [
      { id: "bnp", name: "BNP Paribas", interestRate: 0.039, desc: "Soluções bancárias de alto nível." },
      { id: "societegenerale", name: "Société Générale", interestRate: 0.041, desc: "Crédito eficiente." }
    ],
    cities: ["Paris", "Lyon", "Marselha", "Nice", "Toulouse", "Bordéus", "Nantes"]
  },
  "Reino Unido": {
    currency: "GBP", symbol: "£", priceFactor: 0.85, salaryFactor: 1.85,
    banks: [
      { id: "barclays", name: "Barclays UK", interestRate: 0.048, desc: "Banca tradicional britânica." },
      { id: "hsbc", name: "HSBC London", interestRate: 0.045, desc: "Serviços financeiros globais." }
    ],
    cities: ["Londres", "Manchester", "Birmingham", "Edimburgo", "Glasgow", "Liverpool", "Bristol"]
  },
  "Estados Unidos": {
    currency: "USD", symbol: "$", priceFactor: 1.1, salaryFactor: 2.65,
    banks: [
      { id: "chase", name: "Chase Bank USA", interestRate: 0.055, desc: "Serviços financeiros a nível nacional." },
      { id: "bofa", name: "Bank of America", interestRate: 0.058, desc: "Crédito seguro e contas de investimento." }
    ],
    cities: ["Nova Iorque", "Los Angeles", "Chicago", "Miami", "San Francisco", "Las Vegas", "Boston", "Seattle"]
  },
  "Japão": {
    currency: "JPY", symbol: "¥", priceFactor: 160, salaryFactor: 1.45,
    banks: [
      { id: "mufg", name: "MUFG Bank Tokyo", interestRate: 0.015, desc: "Banca nacional com juros baixos." },
      { id: "smbc", name: "Sumitomo Mitsui", interestRate: 0.018, desc: "Instituição financeira japonesa de confiança." }
    ],
    cities: ["Tóquio", "Osaka", "Quioto", "Yokohama", "Nagoya", "Sapporo", "Fukuoka"]
  }
};

const sampleMaleNames = ["João", "Pedro", "Miguel", "Francisco", "Tiago", "Diogo", "André", "Rafael", "Gonçalo", "Martim"];

const sampleFemaleNames = ["Maria", "Ana", "Beatriz", "Inês", "Sofia", "Matilde", "Leonor", "Carolina", "Mariana", "Margarida"];

const sampleSurnames = ["Silva", "Santos", "Ferreira", "Pereira", "Oliveira", "Costa", "Rodrigues", "Martins", "Sousa", "Fernandes", "Almeida", "Ribeiro", "Carvalho", "Lopes", "Gomes", "Marques", "Teixeira", "Correia", "Mendes", "Nunes"];

const streetNames = ["Rua das Flores", "Avenida da Liberdade", "Travessa do Sol", "Alameda dos Oceanos", "Rua da Bela Vista", "Praceta das Oliveiras", "Avenida Central", "Rua do Miradouro"];

const propertyTemplates = [
  { title: "Estúdio T0 Acolhedor", type: "studio", buyPrice: 75000, rentMonthly: 480, happiness: 4 },
  { title: "Apartamento T1 Moderno", type: "apartment", buyPrice: 135000, rentMonthly: 720, happiness: 8 },
  { title: "Apartamento T2 Familiar", type: "apartment", buyPrice: 195000, rentMonthly: 950, happiness: 12 },
  { title: "Moradia Geminada T3", type: "house", buyPrice: 310000, rentMonthly: 1350, happiness: 18 },
  { title: "Moradia Isolada com Jardim", type: "house", buyPrice: 480000, rentMonthly: 1900, happiness: 24 },
  { title: "Mansão de Luxo Vista Mar", type: "mansion", buyPrice: 950000, rentMonthly: 3500, happiness: 35 }
];

const licenseRules = {
  bikeAM: { name: "Carta AM (Ciclomotores até 50cc)", minAge: 16, cost: 250 },
  bikeA1: { name: "Carta A1 (Motos até 125cc / 11kW)", minAge: 16, cost: 380 },
  bikeA2: { name: "Carta A2 (Motos até 35kW)", minAge: 18, cost: 500 },
  bikeA:  { name: "Carta A (Motos Pesadas)", minAge: 24, cost: 650 },
  carB:   { name: "Carta B (Carros Ligeiros)", minAge: 18, cost: 650 }
};

const availableCars = [
  { name: "Yaris City", brand: "Toyo", price: 2500, annualCost: 450, reqLicense: "carB" },
  { name: "Golf GTI", brand: "Volks", price: 12000, annualCost: 750, reqLicense: "carB" },
  { name: "Série 3 Desportivo", brand: "BWM", price: 28000, annualCost: 1300, reqLicense: "carB" }
];

const availableBikes = [
  { name: "Scooter Urban 50", brand: "Yamah", cc: "50cc", price: 1800, annualCost: 200, reqLicense: "bikeAM" },
  { name: "CBR 125R", brand: "Hona", cc: "125cc", price: 3400, annualCost: 320, reqLicense: "bikeA1" },
  { name: "Ninja 400 Sport", brand: "Kawas", cc: "400cc", price: 6200, annualCost: 480, reqLicense: "bikeA2" },
  { name: "Monster 821 Naked", brand: "Ducati", cc: "821cc", price: 10500, annualCost: 700, reqLicense: "bikeA2" },
  { name: "R1 Superbike", brand: "Yamah", cc: "1000cc", price: 17500, annualCost: 1100, reqLicense: "bikeA" }
];

const universityCourses = [
  {
    area: "medicina", name: "Medicina", cost: 3500, duration: 6,
    masterName: "Medicina Clínica e Cirurgia", masterCost: 4200, masterDuration: 2,
    phdName: "Ciências Médicas", phdCost: 4800, phdDuration: 3,
    desc: "Carreiras médicas, cirurgia e investigação clínica"
  },
  {
    area: "direito", name: "Direito", cost: 2500, duration: 4,
    masterName: "Direito Empresarial e Penal", masterCost: 3100, masterDuration: 2,
    phdName: "Ciências Jurídicas", phdCost: 3800, phdDuration: 3,
    desc: "Advocacia, consultoria jurídica e magistratura"
  },
  {
    area: "tecnologia", name: "Engenharia Informática", cost: 2700, duration: 4,
    masterName: "Inteligência Artificial e Sistemas", masterCost: 3300, masterDuration: 2,
    phdName: "Ciência da Computação", phdCost: 3900, phdDuration: 3,
    desc: "Software, cibersegurança e inteligência artificial"
  },
  {
    area: "engenharia", name: "Engenharia Civil e Mecânica", cost: 2800, duration: 5,
    masterName: "Engenharia de Infraestruturas", masterCost: 3400, masterDuration: 2,
    phdName: "Engenharia Avançada", phdCost: 4000, phdDuration: 3,
    desc: "Projetos industriais, estruturas e grandes obras"
  },
  {
    area: "gestao", name: "Gestão e Finanças", cost: 2300, duration: 3,
    masterName: "Finanças e Estratégia (MBA)", masterCost: 3200, masterDuration: 2,
    phdName: "Economia e Gestão", phdCost: 3800, phdDuration: 3,
    desc: "Banca, finanças corporativas e direção executiva"
  },
  {
    area: "psicologia", name: "Psicologia", cost: 2200, duration: 4,
    masterName: "Psicologia Clínica e Organizacional", masterCost: 2800, masterDuration: 2,
    phdName: "Neuropsicologia", phdCost: 3400, phdDuration: 3,
    desc: "Saúde mental, neurociência e recursos humanos"
  },
  {
    area: "arquitetura", name: "Arquitetura", cost: 2900, duration: 5,
    masterName: "Urbanismo e Design Sustentável", masterCost: 3400, masterDuration: 2,
    phdName: "Arquitetura e Território", phdCost: 3900, phdDuration: 3,
    desc: "Ateliers de arquitetura, urbanismo e planeamento"
  },
  {
    area: "enfermagem", name: "Enfermagem", cost: 2100, duration: 4,
    masterName: "Enfermagem Médico-Cirúrgica", masterCost: 2600, masterDuration: 2,
    phdName: "Ciências da Saúde", phdCost: 3200, phdDuration: 3,
    desc: "Cuidados hospitalares e gestão clínica"
  },
  {
    area: "comunicacao", name: "Comunicação e Marketing", cost: 2000, duration: 3,
    masterName: "Direção de Comunicação e Marca", masterCost: 2600, masterDuration: 2,
    phdName: "Ciências da Comunicação", phdCost: 3100, phdDuration: 3,
    desc: "Jornalismo, média digitais e marketing estratégico"
  },
  {
    area: "educacao", name: "Ciências da Educação", cost: 1900, duration: 3,
    masterName: "Ensino e Pedagogia", masterCost: 2400, masterDuration: 2,
    phdName: "Ciências da Educação", phdCost: 3000, phdDuration: 3,
    desc: "Docência escolar, direção pedagógica e universidade"
  }
];

const educationStages = [
  { name: "Creche", start: 0, end: 2, level: 0 },
  { name: "Jardim de infância", start: 3, end: 5, level: 0 },
  { name: "1.º Ciclo do Ensino Básico", start: 6, end: 9, level: 1 },
  { name: "2.º Ciclo do Ensino Básico", start: 10, end: 11, level: 1 },
  { name: "3.º Ciclo do Ensino Básico", start: 12, end: 14, level: 1 },
  { name: "Ensino Secundário", start: 15, end: 17, level: 2 }
];

const CAREER_COMPANIES = {
  retalho: ["Grupo Aurora", "Mercado Atlântico", "Loja Central", "Varejo Express", "NovaCompra", "Galerias do Sul", "SuperPonto", "Bazar Urbano"],
  logistica: ["Rota Rápida", "ExpressLogística", "TransIbérica", "Carga Norte", "Correio Urbano", "VeloPost", "Eixo Logístico", "Frota Direta"],
  hotelaria: ["Café Miradouro", "Bistrô Avenida", "Hotel Oceano", "Sabores da Praça", "Pousada Real", "Restaurante Sol", "Casa dos Sabores", "Grand Hotel Central"],
  construcao: ["Construtora Horizonte", "ObraForte", "Alvenaria & Cia", "Grupo Pedra Viva", "EdificaSul", "Fundações Modernas", "Cimento Global", "Betão Atlântico"],
  administracao: ["Escritórios Centro", "Serviços Unidos", "Gestão Ágil", "Apoio Corporativo", "Secretariado Plus", "Administra Sul", "Grupo Meridiano", "Núcleo Empresarial"],
  comercial: ["Vendas Directas SA", "Comercial Pro", "Impulso Mercantil", "Conecta Clientes", "Atendimento Prime", "Rede Comercial", "Parceiros Sul", "Líder Contact"],
  manutencao: ["Oficina Precisão", "AutoTech Reparações", "Manutenção Total", "Motores & Rodas", "Mecânica Central", "Engrenagem Viva", "Assistência 24h", "Estação Técnica"],
  medicina: ["Hospital Central", "Clínica Atlântico", "Centro Médico São Lucas", "Instituto Saúde Viva", "Hospital da Luz", "Clínica Lusitana", "Centro Clínico Horizonte", "MedLife Care"],
  direito: ["Silva & Associados", "LexGlobal Advogados", "Justiça & Equidade", "Escritório Veredito", "Ferreira Legal Partners", "Tribunal & Direito", "Pactum Advocacia", "Magistratura & Fórum"],
  tecnologia: ["NovaCode Systems", "TechPulse Labs", "CloudForge Digital", "ByteWave Solutions", "Nexus AI", "CyberShield Corp", "QuantumSoft", "PixelCore Tech"],
  engenharia: ["InovaEstrutura", "EngiBuild Group", "Motores & Infra", "Projetos Atlânticos", "Vértice Engenharia", "GlobalWorks Eng.", "Dinâmica Industrial", "MetroPlan"],
  gestao: ["Apex Consulting", "Finanças Atlânticas", "Banco & Capital Partners", "Estratégia Global", "Vanguard Advisory", "Prime Equity Group", "Horizonte Finanças", "Valor & Risco"],
  psicologia: ["Clínica Mente Sã", "Instituto Equilíbrio", "Centro Bem-Estar", "Talento Humano Partners", "PsicoVida", "Pessoas & Cultura", "Núcleo NeuroCare", "RH Dinâmico"],
  arquitetura: ["Atelier Forma & Luz", "Traço Urbano", "Studio Espaço", "ArquiDesign Global", "Linha Branca Arquitetura", "Plano & Cidade", "Habitat Criativo", "Cubo Studio"],
  enfermagem: ["Hospital da Misericórdia", "Unidade Cuidar+", "Clínica Vida Plena", "Hospital Universitário", "Centro Hospitalar Norte", "Saúde Integrada", "Clínica Esperança", "Instituto Médico"],
  comunicacao: ["Diário Metropolitano", "Agência Impacto", "Estúdio Criativo", "Canal Horizonte", "Marca Viva Digital", "Voz Pública Média", "Pulsar Comunicação", "Grupo Imprensa"],
  educacao: ["Colégio Horizonte", "Academia Saber", "Escola Secundária Central", "Instituto Pedagógico", "Universidade Atlântica", "Campus Inovação", "Liceu Moderno", "Centro de Estudos"]
};

const CAREER_CATALOG = [
  // CARREIRAS BÁSICAS (Sem necessidade de curso superior)
  {
    id: "retalho", category: "basic", area: "retalho", requiredArea: null, minEdu: 0, baseSalary: 12500,
    ranks: [
      { title: "Empregado/a de Loja", mult: 1.0 },
      { title: "Subchefe de Loja", mult: 1.28 },
      { title: "Gerente de Loja", mult: 1.62 },
      { title: "Diretor/a de Retalho", mult: 2.10 }
    ]
  },
  {
    id: "logistica", category: "basic", area: "logistica", requiredArea: null, minEdu: 0, baseSalary: 13500,
    ranks: [
      { title: "Estafeta / Distribuidor/a", mult: 1.0 },
      { title: "Operador/a de Logística", mult: 1.25 },
      { title: "Coordenador/a de Frota", mult: 1.58 },
      { title: "Diretor/a de Operações", mult: 2.05 }
    ]
  },
  {
    id: "hotelaria", category: "basic", area: "hotelaria", requiredArea: null, minEdu: 0, baseSalary: 13000,
    ranks: [
      { title: "Empregado/a de Mesa", mult: 1.0 },
      { title: "Chefe de Sala", mult: 1.28 },
      { title: "Gerente de Restauração", mult: 1.65 },
      { title: "Diretor/a de Hotelaria", mult: 2.15 }
    ]
  },
  {
    id: "construcao", category: "basic", area: "construcao", requiredArea: null, minEdu: 0, baseSalary: 15000,
    ranks: [
      { title: "Operador/a de Obra", mult: 1.0 },
      { title: "Oficial Especializado/a", mult: 1.30 },
      { title: "Mestre de Obras", mult: 1.68 },
      { title: "Diretor/a de Produção", mult: 2.15 }
    ]
  },
  {
    id: "administracao", category: "basic", area: "administracao", requiredArea: null, minEdu: 1, baseSalary: 16000,
    ranks: [
      { title: "Assistente Administrativo/a", mult: 1.0 },
      { title: "Técnico/a Administrativo/a", mult: 1.28 },
      { title: "Chefe de Secretaria", mult: 1.60 },
      { title: "Coordenador/a Administrativo/a", mult: 2.02 }
    ]
  },
  {
    id: "comercial", category: "basic", area: "comercial", requiredArea: null, minEdu: 2, baseSalary: 18500,
    ranks: [
      { title: "Técnico/a de Atendimento", mult: 1.0 },
      { title: "Gestor/a de Conta", mult: 1.32 },
      { title: "Supervisor/a Comercial", mult: 1.70 },
      { title: "Diretor/a Comercial", mult: 2.25 }
    ]
  },
  {
    id: "manutencao", category: "basic", area: "manutencao", requiredArea: null, minEdu: 2, baseSalary: 19500,
    ranks: [
      { title: "Técnico/a de Manutenção", mult: 1.0 },
      { title: "Mecânico/a Especialista", mult: 1.30 },
      { title: "Chefe de Oficina", mult: 1.65 },
      { title: "Diretor/a Técnico/a", mult: 2.15 }
    ]
  },

  // CARREIRAS PROFISSIONAIS (Exigem o curso superior específico da área)
  {
    id: "medico_clinico", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 3, baseSalary: 44000,
    ranks: [
      { title: "Médico/a Interno/a", mult: 1.0 },
      { title: "Médico/a Especialista", mult: 1.35 },
      { title: "Chefe de Serviço Clínico", mult: 1.75 },
      { title: "Diretor/a Clínico/a", mult: 2.25 }
    ]
  },
  {
    id: "cirurgiao", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 4, baseSalary: 56000,
    ranks: [
      { title: "Cirurgião/ã Assistente", mult: 1.0 },
      { title: "Cirurgião/ã Principal", mult: 1.35 },
      { title: "Chefe de Cirurgia", mult: 1.78 },
      { title: "Diretor/a de Bloco Operatório", mult: 2.30 }
    ]
  },
  {
    id: "investigador_medico", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 5, baseSalary: 64000,
    ranks: [
      { title: "Investigador/a Biomédico/a", mult: 1.0 },
      { title: "Investigador/a Principal", mult: 1.32 },
      { title: "Diretor/a de Investigação Clínica", mult: 1.72 },
      { title: "Catedrático/a de Medicina", mult: 2.20 }
    ]
  },
  {
    id: "advogado", category: "professional", area: "direito", requiredArea: "direito", minEdu: 3, baseSalary: 34000,
    ranks: [
      { title: "Advogado/a Estagiário/a", mult: 1.0 },
      { title: "Advogado/a Associado/a", mult: 1.35 },
      { title: "Advogado/a Sénior", mult: 1.78 },
      { title: "Sócio/a Diretor/a", mult: 2.35 }
    ]
  },
  {
    id: "jurista_corp", category: "professional", area: "direito", requiredArea: "direito", minEdu: 3, baseSalary: 36000,
    ranks: [
      { title: "Jurista Júnior", mult: 1.0 },
      { title: "Consultor/a Jurídico/a", mult: 1.32 },
      { title: "Diretor/a Jurídico/a", mult: 1.75 },
      { title: "Chief Legal Officer", mult: 2.25 }
    ]
  },
  {
    id: "magistrado", category: "professional", area: "direito", requiredArea: "direito", minEdu: 4, baseSalary: 48000,
    ranks: [
      { title: "Auditor/a de Justiça", mult: 1.0 },
      { title: "Juiz/a de Direito", mult: 1.34 },
      { title: "Juiz/a Desembargador/a", mult: 1.74 },
      { title: "Juiz/a Conselheiro/a", mult: 2.22 }
    ]
  },
  {
    id: "dev_software", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 3, baseSalary: 32000,
    ranks: [
      { title: "Programador/a Júnior", mult: 1.0 },
      { title: "Programador/a Sénior", mult: 1.38 },
      { title: "Arquiteto/a de Software", mult: 1.80 },
      { title: "CTO (Diretor/a Tecnológico/a)", mult: 2.35 }
    ]
  },
  {
    id: "ciberseguranca", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 3, baseSalary: 35000,
    ranks: [
      { title: "Analista de Cibersegurança", mult: 1.0 },
      { title: "Especialista de Segurança", mult: 1.35 },
      { title: "Líder de Segurança Digital", mult: 1.75 },
      { title: "CISO", mult: 2.28 }
    ]
  },
  {
    id: "cientista_dados", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 4, baseSalary: 43000,
    ranks: [
      { title: "Cientista de Dados", mult: 1.0 },
      { title: "Engenheiro/a Sénior de IA", mult: 1.35 },
      { title: "Principal AI Architect", mult: 1.78 },
      { title: "Diretor/a de Inteligência Artificial", mult: 2.30 }
    ]
  },
  {
    id: "eng_projeto", category: "professional", area: "engenharia", requiredArea: "engenharia", minEdu: 3, baseSalary: 31000,
    ranks: [
      { title: "Engenheiro/a Júnior", mult: 1.0 },
      { title: "Engenheiro/a de Projeto", mult: 1.34 },
      { title: "Engenheiro/a Chefe", mult: 1.72 },
      { title: "Diretor/a de Engenharia", mult: 2.20 }
    ]
  },
  {
    id: "eng_infra", category: "professional", area: "engenharia", requiredArea: "engenharia", minEdu: 4, baseSalary: 39000,
    ranks: [
      { title: "Gestor/a de Grandes Obras", mult: 1.0 },
      { title: "Coordenador/a de Infraestruturas", mult: 1.32 },
      { title: "Diretor/a de Engenharia Sénior", mult: 1.74 },
      { title: "Administrador/a Técnico/a", mult: 2.22 }
    ]
  },
  {
    id: "analista_fin", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 3, baseSalary: 29000,
    ranks: [
      { title: "Analista Financeiro/a", mult: 1.0 },
      { title: "Gestor/a de Portfólio", mult: 1.36 },
      { title: "Diretor/a Financeiro/a", mult: 1.82 },
      { title: "CFO (Administrador/a Financeiro/a)", mult: 2.40 }
    ]
  },
  {
    id: "consultor_gestao", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 3, baseSalary: 31000,
    ranks: [
      { title: "Consultor/a de Gestão", mult: 1.0 },
      { title: "Consultor/a Sénior", mult: 1.35 },
      { title: "Diretor/a de Projetos", mult: 1.76 },
      { title: "Sócio/a de Consultoria", mult: 2.30 }
    ]
  },
  {
    id: "economista_exec", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 4, baseSalary: 42000,
    ranks: [
      { title: "Estratega Empresarial", mult: 1.0 },
      { title: "Diretor/a de Estratégia", mult: 1.35 },
      { title: "Vice-Presidente Executivo/a", mult: 1.80 },
      { title: "CEO", mult: 2.45 }
    ]
  },
  {
    id: "psicologo_clinico", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 3, baseSalary: 25000,
    ranks: [
      { title: "Psicólogo/a Júnior", mult: 1.0 },
      { title: "Psicólogo/a Clínico/a", mult: 1.30 },
      { title: "Coordenador/a de Saúde Mental", mult: 1.65 },
      { title: "Diretor/a Clínico/a", mult: 2.10 }
    ]
  },
  {
    id: "gestor_rh", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 3, baseSalary: 26500,
    ranks: [
      { title: "Especialista de RH", mult: 1.0 },
      { title: "Gestor/a de Talento", mult: 1.32 },
      { title: "Diretor/a de Recursos Humanos", mult: 1.72 },
      { title: "Chief People Officer", mult: 2.18 }
    ]
  },
  {
    id: "neuropsicologo", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 5, baseSalary: 38000,
    ranks: [
      { title: "Neuropsicólogo/a Investigador/a", mult: 1.0 },
      { title: "Neuropsicólogo/a Sénior", mult: 1.30 },
      { title: "Diretor/a de Neurociências", mult: 1.68 },
      { title: "Catedrático/a de Psicologia", mult: 2.12 }
    ]
  },
  {
    id: "arquiteto", category: "professional", area: "arquitetura", requiredArea: "arquitetura", minEdu: 3, baseSalary: 28000,
    ranks: [
      { title: "Arquiteto/a Estagiário/a", mult: 1.0 },
      { title: "Arquiteto/a de Projeto", mult: 1.32 },
      { title: "Arquiteto/a Principal", mult: 1.72 },
      { title: "Sócio/a de Atelier", mult: 2.20 }
    ]
  },
  {
    id: "urbanista", category: "professional", area: "arquitetura", requiredArea: "arquitetura", minEdu: 4, baseSalary: 35000,
    ranks: [
      { title: "Urbanista", mult: 1.0 },
      { title: "Coordenador/a de Urbanismo", mult: 1.32 },
      { title: "Diretor/a de Planeamento", mult: 1.70 },
      { title: "Arquiteto/a Diretor/a", mult: 2.15 }
    ]
  },
  {
    id: "enfermeiro", category: "professional", area: "enfermagem", requiredArea: "enfermagem", minEdu: 3, baseSalary: 24500,
    ranks: [
      { title: "Enfermeiro/a", mult: 1.0 },
      { title: "Enfermeiro/a Especialista", mult: 1.28 },
      { title: "Enfermeiro/a Chefe", mult: 1.60 },
      { title: "Diretor/a de Enfermagem", mult: 2.02 }
    ]
  },
  {
    id: "gestor_hospitalar", category: "professional", area: "enfermagem", requiredArea: "enfermagem", minEdu: 4, baseSalary: 32000,
    ranks: [
      { title: "Coordenador/a de Cuidados", mult: 1.0 },
      { title: "Subdiretor/a Hospitalar", mult: 1.30 },
      { title: "Diretor/a de Unidade Clínica", mult: 1.68 },
      { title: "Administrador/a Hospitalar", mult: 2.15 }
    ]
  },
  {
    id: "jornalista", category: "professional", area: "comunicacao", requiredArea: "comunicacao", minEdu: 3, baseSalary: 23000,
    ranks: [
      { title: "Jornalista Júnior", mult: 1.0 },
      { title: "Jornalista Sénior", mult: 1.30 },
      { title: "Editor/a Executivo/a", mult: 1.66 },
      { title: "Diretor/a de Informação", mult: 2.12 }
    ]
  },
  {
    id: "marketing", category: "professional", area: "comunicacao", requiredArea: "comunicacao", minEdu: 3, baseSalary: 26000,
    ranks: [
      { title: "Especialista de Marketing", mult: 1.0 },
      { title: "Gestor/a de Marca", mult: 1.32 },
      { title: "Diretor/a de Marketing", mult: 1.74 },
      { title: "CMO", mult: 2.25 }
    ]
  },
  {
    id: "professor", category: "professional", area: "educacao", requiredArea: "educacao", minEdu: 3, baseSalary: 24000,
    ranks: [
      { title: "Professor/a", mult: 1.0 },
      { title: "Professor/a Titular", mult: 1.28 },
      { title: "Coordenador/a Pedagógico/a", mult: 1.58 },
      { title: "Diretor/a Escolar", mult: 1.98 }
    ]
  },
  {
    id: "catedratico", category: "professional", area: "educacao", requiredArea: "educacao", minEdu: 5, baseSalary: 39000,
    ranks: [
      { title: "Investigador/a Académico/a", mult: 1.0 },
      { title: "Professor/a Auxiliar", mult: 1.30 },
      { title: "Professor/a Associado/a", mult: 1.66 },
      { title: "Professor/a Catedrático/a", mult: 2.12 }
    ]
  }
];

const tombstoneQuotes = [
  "Viveu intensamente, partiu em paz.",
  "Deixou saudades em todos os que cruzaram o seu caminho.",
  "Descansa em paz. A jornada foi longa e bela.",
  "Amou, riu, aprendeu e agora descansa.",
  "Uma lenda nunca morre, apenas descansa."
];

const commonIllnesses = [
  { name: "Gripe Sazonal", severity: "Baixa", cost: 50, healthImpact: 4, specialty: "familyDoctor",
    symptom: "febre, tosse e dores no corpo", minAge: 3, weight: () => 40 },
  { name: "Entorse no Tornozelo", severity: "Baixa", cost: 120, healthImpact: 6, specialty: "orthopedics",
    symptom: "dor e inchaço no tornozelo", minAge: 6, weight: () => 25 },
  { name: "Hipertensão Arterial", severity: "Média", cost: 350, healthImpact: 7, specialty: "cardiology",
    symptom: "dores de cabeça e tonturas frequentes", minAge: 30, weight: age => 2 + (age - 30) * 0.6 },
  { name: "Depressão Crónica", severity: "Média", cost: 500, healthImpact: 8, specialty: "psychiatry",
    symptom: "tristeza persistente e falta de energia", minAge: 14, weight: () => 10 },
  { name: "Cancro em Estádio Inicial", severity: "Alta", cost: 6000, healthImpact: 30, specialty: "oncology",
    symptom: "cansaço extremo, perda de peso e um nódulo suspeito", minAge: 25, weight: age => (age < 40 ? 0.5 : (age - 35) * 0.35) }
];

const stiIllnesses = [
  { name: "Clamídia", severity: "Baixa", cost: 120, healthImpact: 5, specialty: "familyDoctor", isSti: true,
    symptom: "ardor e desconforto ao urinar" },
  { name: "Gonorreia", severity: "Média", cost: 180, healthImpact: 7, specialty: "familyDoctor", isSti: true,
    symptom: "dor pélvica e febre ligeira" },
  { name: "Herpes Genital", severity: "Média", cost: 220, healthImpact: 6, specialty: "familyDoctor", isSti: true,
    symptom: "bolhas dolorosas e mal-estar" },
  { name: "Sífilis", severity: "Média", cost: 260, healthImpact: 9, specialty: "familyDoctor", isSti: true,
    symptom: "erupções na pele e fadiga" },
  { name: "Infeção por HPV", severity: "Média", cost: 300, healthImpact: 7, specialty: "familyDoctor", isSti: true,
    symptom: "lesões cutâneas persistentes" }
];

const specialtyLabels = {
  familyDoctor: "Médico de Família",
  stiTest: "Teste de IST",
  cardiology: "Cardiologia",
  orthopedics: "Ortopedia",
  psychiatry: "Psiquiatria",
  oncology: "Oncologia"
};

const lifeEventsPool = [
  {
    minAge: 0, maxAge: 3,
    text: "Deste os teus primeiros passos na sala de estar.",
    options: [
      {
        text: "Sorrir para os pais",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 6);
          addEvent("Os teus pais celebraram os teus primeiros passos!", "positive");
        }
      },
      {
        text: "Tentar correr logo",
        effect: () => {
          if (Math.random() < 0.5) {
            game.player.happiness = clamp(game.player.happiness + 4);
            addEvent("Correste pela sala entre gargalhadas!", "positive");
          } else {
            game.player.health = clamp(game.player.health - 2);
            addEvent("Deste um pequeno trambolhão no tapete, mas nada de grave.", "neutral");
          }
        }
      }
    ]
  },
  {
    minAge: 2, maxAge: 5,
    text: "Encontraste uma caixa cheia de tintas e lápis de cor.",
    options: [
      {
        text: "Desenhar no caderno",
        effect: () => {
          game.player.intelligence = clamp(game.player.intelligence + 2);
          game.player.happiness = clamp(game.player.happiness + 4);
          addEvent("Fizeste um desenho colorido que foi parar ao frigorífico!", "positive");
        }
      },
      {
        text: "Pintar a parede da sala",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 2);
          addEvent("Criaste um mural na parede — os teus pais não acharam tanta piada.", "negative");
        }
      }
    ]
  },
  {
    minAge: 6, maxAge: 11,
    text: "Participaste numa atividade desportiva na escola.",
    options: [
      {
        text: "Dar o máximo na corrida",
        effect: () => {
          game.player.health = clamp(game.player.health + 4);
          game.player.happiness = clamp(game.player.happiness + 5);
          addEvent("Ganhaste uma medalha na atividade escolar!", "positive");
        }
      },
      {
        text: "Ficar a apoiar os colegas",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 3);
          addEvent("Fizeste novos amigos enquanto torcias pela turma.", "positive");
        }
      }
    ]
  },
  {
    minAge: 6, maxAge: 13,
    text: "Encontraste uma nota no chão do recreio da escola.",
    options: [
      {
        text: "Entregar na secretaria",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 6);
          addEvent("A escola elogiou a tua honestidade!", "positive");
        }
      },
      {
        text: "Guardar no bolso",
        effect: () => {
          game.player.bank += 20;
          addFinanceEvent("Dinheiro encontrado no recreio: +" + money(20) + ".");
          addEvent("Ficaste com o dinheiro encontrado.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 7, maxAge: 14,
    text: "Um colega pediu-te ajuda para um trabalho de grupo.",
    options: [
      {
        text: "Ajudar e organizar tudo",
        effect: () => {
          game.player.intelligence = clamp(game.player.intelligence + 2);
          game.player.schoolGrade = clamp((game.player.schoolGrade ?? 12) + 1, 0, 20);
          addEvent("O trabalho teve nota máxima graças à tua dedicação!", "positive");
        }
      },
      {
        text: "Deixar o colega fazer sozinho",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness - 2);
          addEvent("O trabalho correu mal e o professor chamou-vos à atenção.", "negative");
        }
      }
    ]
  },
  {
    minAge: 12, maxAge: 17,
    text: "Vem aí um teste difícil de História na próxima semana.",
    options: [
      {
        text: "Fazer resumos e estudar",
        effect: () => {
          game.player.intelligence = clamp(game.player.intelligence + 3);
          game.player.schoolGrade = clamp((game.player.schoolGrade ?? 12) + 1, 0, 20);
          addEvent("Tiraste excelente nota no teste de História! O esforço valeu a pena.", "positive");
        }
      },
      {
        text: "Confiar na sorte",
        effect: () => {
          if (Math.random() < 0.35) {
            game.player.happiness = clamp(game.player.happiness + 3);
            addEvent("Por sorte, calhou exatamente a matéria que sabias!", "positive");
          } else {
            game.player.schoolGrade = clamp((game.player.schoolGrade ?? 12) - 1, 0, 20);
            addEvent("O teste correu pior do que esperavas.", "negative");
          }
        }
      }
    ]
  },
  {
    minAge: 13, maxAge: 17,
    text: "Os teus amigos convidaram-te para um torneio local de fim de semana.",
    options: [
      {
        text: "Participar e divertir-me",
        effect: () => {
          game.player.health = clamp(game.player.health + 3);
          game.player.happiness = clamp(game.player.happiness + 7);
          addEvent("Passaste um fim de semana incrível com os teus amigos!", "positive");
        }
      },
      {
        text: "Ficar em casa a ler",
        effect: () => {
          game.player.intelligence = clamp(game.player.intelligence + 2);
          addEvent("Aproveitaste o sossego para aprender coisas novas.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 18, maxAge: 65,
    text: "Surgiu a oportunidade de fazer horas extra esta semana.",
    options: [
      {
        text: "Aceitar as horas extra",
        effect: () => {
          game.player.bank += 220;
          game.player.happiness = clamp(game.player.happiness - 3);
          addFinanceEvent("Bónus por horas extra: +" + money(220) + ".");
          addEvent("Trabalhaste mais e recebeste um bom bónus!", "positive");
        }
      },
      {
        text: "Recusar e descansar",
        effect: () => {
          game.player.health = clamp(game.player.health + 2);
          game.player.happiness = clamp(game.player.happiness + 4);
          addEvent("Aproveitaste o tempo livre para recuperar energias.", "positive");
        }
      }
    ]
  },
  {
    minAge: 18, maxAge: 65,
    text: "Um conhecido convidou-te para entrar num pequeno investimento rápido.",
    options: [
      {
        text: "Investir uma quantia",
        effect: () => {
          if (game.player.bank < 300) {
            showToast("Não tinhas saldo suficiente para investir.");
            addEvent("Passaste a oportunidade de investimento por falta de liquidez.", "neutral");
            return;
          }
          game.player.bank -= 300;
          if (Math.random() < 0.55) {
            const ret = randomNumber(480, 950);
            game.player.bank += ret;
            const profit = ret - 300;
            addFinanceEvent("Retorno de investimento: +" + money(profit) + ".");
            addEvent(`O investimento correu bem e lucraste ${money(profit)}! 📈`, "positive");
          } else {
            addFinanceEvent("Perda num investimento rápido: -" + money(300) + ".");
            addEvent(`O investimento falhou e perdeste ${money(300)}. 📉`, "negative");
          }
        }
      },
      {
        text: "Recusar com prudência",
        effect: () => {
          addEvent("Preferiste manter as tuas poupanças em segurança.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 18, maxAge: 66,
    text: "Apareceu um workshop intensivo de formação na tua área.",
    options: [
      {
        text: "Inscrever-me no workshop",
        effect: () => {
          if (game.player.bank < 150) {
            showToast("Sem saldo suficiente para a inscrição.");
            addEvent("Ficaste sem ir ao workshop por falta de saldo.", "neutral");
            return;
          }
          game.player.bank -= 150;
          game.player.intelligence = clamp(game.player.intelligence + 4);
          game.player.jobPerformance = clamp((game.player.jobPerformance ?? 50) + 10);
          addFinanceEvent("Formação profissional: -" + money(150) + ".");
          addEvent("Concluíste o workshop e melhoraste o teu perfil profissional! 🎓", "positive");
        }
      },
      {
        text: "Aprender por conta própria",
        effect: () => {
          game.player.intelligence = clamp(game.player.intelligence + 1);
          addEvent("Estudaste alguns artigos online gratuitamente.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 20, maxAge: 80,
    text: "A tua cidade recebeu um grande festival de música e gastronomia.",
    options: [
      {
        text: "Ir aproveitar o festival",
        effect: () => {
          if (game.player.bank >= 80) {
            game.player.bank -= 80;
            addFinanceEvent("Festival na cidade: -" + money(80) + ".");
          }
          game.player.happiness = clamp(game.player.happiness + 10);
          addEvent("Divertiste-te imenso no festival da cidade! 🎶", "positive");
        }
      },
      {
        text: "Ficar em casa a poupar",
        effect: () => {
          game.player.health = clamp(game.player.health + 2);
          addEvent("Preferiste uma noite tranquila em casa.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 55, maxAge: 110,
    text: "Vizinhos organizaram um clube matinal de caminhadas no parque.",
    options: [
      {
        text: "Juntar-me às caminhadas",
        effect: () => {
          game.player.health = clamp(game.player.health + 6);
          game.player.happiness = clamp(game.player.happiness + 6);
          addEvent("As caminhadas matinais fizeram maravilhas pela tua saúde! 🚶", "positive");
        }
      },
      {
        text: "Fazer voluntariado local",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 8);
          addEvent("Ajudaste numa associação local e sentiste-te realizado/a!", "positive");
        }
      }
    ]
  },
  {
    minAge: 18, maxAge: 55,
    text: () => {
      const targetSex = getCompatibleRomanceSex(game.player);
      return targetSex === "Feminino"
        ? "Num café da cidade, uma mulher simpática meteu conversa contigo e pediu o teu contacto."
        : "Num café da cidade, um homem simpático meteu conversa contigo e pediu o teu contacto.";
    },
    options: [
      {
        text: "Dar o contacto e conversar",
        effect: () => {
          const targetSex = getCompatibleRomanceSex(game.player);
          const hasPartner = game.family.some(f => f.alive && ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(f.relation));
          const name = generateName(targetSex);
          const surname = randomFrom(sampleSurnames);
          const age = clamp(game.player.age + randomNumber(-4, 4), 18, 70);
          const person = createFamilyMember({
            name,
            surname,
            relation: hasPartner ? "Amigo/a" : (targetSex === "Feminino" ? "Namorada" : "Namorado"),
            age,
            sex: targetSex,
            maritalStatus: hasPartner ? "Solteiro/a" : "Em relacionamento",
            relationship: randomNumber(65, 85)
          });
          game.family.push(person);
          game.player.happiness = clamp(game.player.happiness + 6);
          addEvent(`Conheceste ${name} ${surname} num café (${person.relation})! ☕`, "positive");
        }
      },
      {
        text: "Sorrir e seguir caminho",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 2);
          addEvent("Ficaste lisonjeado/a com o elogio, mas preferiste seguir caminho.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 18, maxAge: 66,
    condition: () => Boolean(game?.player?.job && !game.player.retired && !(game.player.prisonYears > 0)),
    text: () => `No teu trabalho como ${game.player.job}, surgiu um projeto urgente que ninguém quer liderar.`,
    options: [
      {
        text: "Assumir a liderança do projeto",
        effect: () => {
          game.player.jobPerformance = clamp((game.player.jobPerformance ?? 50) + 18);
          game.player.happiness = clamp(game.player.happiness - 3);
          const bonus = Math.round((game.player.salary || 12000) * 0.08);
          game.player.bank += bonus;
          addFinanceEvent(`Bónus de projeto no trabalho: +${money(bonus)}.`);
          addEvent(`Lideraste o projeto com sucesso e recebeste ${money(bonus)} de bónus! 💼`, "positive");
        }
      },
      {
        text: "Deixar para outro colega",
        effect: () => {
          game.player.happiness = clamp(game.player.happiness + 3);
          addEvent("Evitaste stress extra no trabalho e mantiveste o equilíbrio.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 20, maxAge: 65,
    condition: () => Boolean(game?.player?.job && !game.player.retired && !(game.player.prisonYears > 0)),
    text: "Um colega de equipa anda a levar o crédito pelas tuas ideias nas reuniões.",
    options: [
      {
        text: "Confrontar com provas na reunião",
        effect: () => {
          if (Math.random() < 0.7) {
            game.player.jobPerformance = clamp((game.player.jobPerformance ?? 50) + 12);
            game.player.happiness = clamp(game.player.happiness + 5);
            addEvent("Defendeste o teu trabalho com firmeza e ganhaste respeito da chefia! 👏", "positive");
          } else {
            game.player.jobPerformance = clamp((game.player.jobPerformance ?? 50) - 6);
            game.player.happiness = clamp(game.player.happiness - 5);
            addEvent("A discussão gerou mau ambiente no escritório.", "negative");
          }
        }
      },
      {
        text: "Ignorar e focar no teu trabalho",
        effect: () => {
          game.player.jobPerformance = clamp((game.player.jobPerformance ?? 50) - 2);
          addEvent("Preferiste evitar conflitos no trabalho.", "neutral");
        }
      }
    ]
  },
  {
    minAge: 22, maxAge: 75,
    condition: () => (game?.family || []).some(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 15 && f.age <= 21),
    text: () => {
      const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 15 && f.age <= 21);
      return `${child?.name || "O teu filho/a"} quer apoio financeiro para frequentar um curso superior / especialização (${money(2500)}).`;
    },
    options: [
      {
        text: () => `Pagar os estudos (${money(2500)})`,
        effect: () => {
          const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 15 && f.age <= 21);
          if (game.player.bank < 2500) {
            showToast("Sem saldo suficiente para pagar o curso.");
            addEvent(`Não conseguiste pagar os estudos de ${child?.name || "filho/a"}.`, "negative");
            return;
          }
          game.player.bank -= 2500;
          if (child) child.relationship = clamp(child.relationship + 15);
          game.player.happiness = clamp(game.player.happiness + 10);
          addFinanceEvent(`Apoio aos estudos de ${child?.name || "filho/a"}: -${money(2500)}.`);
          addEvent(`Pagaste a formação de ${child?.name || "filho/a"}! A vossa relação ficou ainda mais forte. 🎓`, "positive");
        }
      },
      {
        text: "Explicar que precisa de trabalhar primeiro",
        effect: () => {
          const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 15 && f.age <= 21);
          if (child) child.relationship = clamp(child.relationship - 8);
          addEvent(`Recusaste financiar o curso de ${child?.name || "filho/a"} neste momento.`, "neutral");
        }
      }
    ]
  },
  {
    minAge: 20, maxAge: 70,
    condition: () => (game?.family || []).some(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 4 && f.age <= 16),
    text: () => {
      const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 4 && f.age <= 16);
      return `${child?.name || "O teu filho/a"} pediu-te para irem juntos ao parque temático este fim de semana (${money(120)}).`;
    },
    options: [
      {
        text: () => `Passar o dia em família (${money(120)})`,
        effect: () => {
          const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 4 && f.age <= 16);
          if (game.player.bank >= 120) {
            game.player.bank -= 120;
            addFinanceEvent("Passeio em família: -" + money(120) + ".");
          }
          if (child) child.relationship = clamp(child.relationship + 12);
          game.player.happiness = clamp(game.player.happiness + 9);
          addEvent(`Divertiste-te imenso no passeio com ${child?.name || "filho/a"}! 🎡`, "positive");
        }
      },
      {
        text: "Fazer uma tarde de jogos em casa",
        effect: () => {
          const child = (game.family || []).find(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age >= 4 && f.age <= 16);
          if (child) child.relationship = clamp(child.relationship + 5);
          game.player.happiness = clamp(game.player.happiness + 4);
          addEvent("Fizeram jogos de tabuleiro em casa sem gastar dinheiro.", "positive");
        }
      }
    ]
  }
];

const achievementsCatalog = [
  { id: "first_job", icon: "💼", title: "Primeiro Emprego", desc: "Conseguiste o teu primeiro emprego ativo." },
  { id: "uni_grad", icon: "🎓", title: "Licenciado/a", desc: "Concluíste uma licenciatura universitária." },
  { id: "homeowner", icon: "🏡", title: "Chave na Mão", desc: "Compraste o teu primeiro imóvel." },
  { id: "entrepreneur", icon: "🏢", title: "Empreendedor/a", desc: "Criaste a tua própria empresa." },
  { id: "married", icon: "💍", title: "Aliança no Dedo", desc: "Casaste-te pela primeira vez." },
  { id: "parent", icon: "👶", title: "Família Cresceu", desc: "Tiveste ou adotaste um/a filho/a." },
  { id: "millionaire", icon: "💎", title: "Milionário/a", desc: "Alcançaste 1.000.000 € de património total." },
  { id: "jackpot", icon: "🍀", title: "Mão Santa", desc: "Ganhaste o jackpot na lotaria." },
  { id: "legacy", icon: "👑", title: "Nova Geração", desc: "Continuaste a dinastia na pele de um filho/a." },
  { id: "centenarian", icon: "🕯️", title: "Centenário/a", desc: "Chegaste aos 100 anos de idade." }
];

const localNewsTemplates = {
  global: [
    ({ city, country }) => ({
      category: "🌍 Mundo",
      tone: "positive",
      title: `Investimento internacional em tecnologia cria centenas de novos empregos em ${city}.`
    }),
    ({ country }) => ({
      category: "📈 Economia",
      tone: "negative",
      title: `Subida da inflação em ${country} aumenta o custo de bens essenciais e energia.`
    }),
    ({ city }) => ({
      category: "🎶 Cultura",
      tone: "positive",
      title: `Festival de música e gastronomia em ${city} bate recorde histórico de visitantes.`
    }),
    ({ city }) => ({
      category: "🚇 Cidade",
      tone: "negative",
      title: `Greve nos transportes públicos causa trânsito intenso no centro de ${city}.`
    }),
    ({ country }) => ({
      category: "🔬 Ciência",
      tone: "positive",
      title: `Equipa de investigadores de ${country} recebe prémio internacional por avanço médico.`
    }),
    ({ city }) => ({
      category: "🏡 Mercado",
      tone: "neutral",
      title: `Procura crescente por habitação faz disparar rendas nos bairros centrais de ${city}.`
    }),
    ({ city }) => ({
      category: "🌳 Ambiente",
      tone: "positive",
      title: `Novo parque urbano inaugurado em ${city} transforma antiga zona industrial.`
    }),
    ({ country }) => ({
      category: "⚡ Energia",
      tone: "neutral",
      title: `${country} atinge novo máximo na produção de eletricidade a partir de fontes renováveis.`
    })
  ],
  scandals: [
    ({ city, vip }) => ({
      category: "🗞️ Escândalo",
      tone: "negative",
      title: `Polémica na Câmara de ${city}: ${vip} é investigado/a por faturas suspeitas em obras municipais.`
    }),
    ({ city, npc }) => ({
      category: "👀 Cidade",
      tone: "neutral",
      title: `Segredo em ${city}: ${npc} foi visto/a num jantar reservado que deu que falar na vizinhança.`
    }),
    ({ city, vip }) => ({
      category: "🗞️ Escândalo",
      tone: "negative",
      title: `Empresário/a de ${city}, ${vip}, vê império cair após falência milionária inesperada.`
    }),
    ({ city, npc }) => ({
      category: "📱 Viral",
      tone: "neutral",
      title: `Vídeo gravado num café de ${city} envolvendo ${npc} tornou-se viral nas redes sociais.`
    }),
    ({ city, vip }) => ({
      category: "💔 Sociedade",
      tone: "negative",
      title: `Casamento relâmpago de ${vip} em ${city} termina em divórcio litigioso ao fim de poucos meses.`
    }),
    ({ city, npc }) => ({
      category: "🍀 Rumor",
      tone: "positive",
      title: `Comentário geral em ${city}: correm rumores de que ${npc} ganhou um prémio secreto na raspadinha.`
    }),
    ({ city, vip }) => ({
      category: "🚨 Polícia",
      tone: "negative",
      title: `Obra de arte avaliada em milhares desapareceu durante a madrugada da galeria de ${city}; ${vip} presta declarações.`
    }),
    ({ city, npc }) => ({
      category: "🎉 Destaque",
      tone: "positive",
      title: `Iniciativa solidária organizada por ${npc} juntou dezenas de moradores de ${city} no fim de semana.`
    })
  ]
};
