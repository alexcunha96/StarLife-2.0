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
      src: `src/assets/images/portraits/${filePrefix}_${String(num).padStart(padDigits, "0")}.jpg`,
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

// 100 retratos exclusivos por género apenas para NPCs (o jogador nunca os pode escolher para si)
const AVATAR_NPC_PORTRAIT_CATALOG = {
  Masculino: buildPortraitEntries(
    "npc_male",
    "nm",
    "DLLDDTTLLLLTLTLDLLDDLDLDLLLTTTDLLDTTDLTLLDDTTTTTDTTTTTTTTTTTDTTTDDLTTTTTTLTDTDLTTDDDDTTDTTDTTTDTDTDD",
    3
  ),
  Feminino: buildPortraitEntries(
    "npc_female",
    "nf",
    "FTDTTLLTDTTFTTDTLTDLTTTDLDLLDLLTTDLDDTLFDTDDFLDDDDTDDTDFDDLDLDLTDTDLDTTDTLLFLTDLTTTTLLLLLLDLTDLLLLTL",
    3
  )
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
  { title: "Micro-Estúdio Urbano", type: "micro", buyPrice: 48000, rentMonthly: 360, happiness: 3 },
  { title: "Estúdio T0 Acolhedor", type: "studio", buyPrice: 75000, rentMonthly: 480, happiness: 4 },
  { title: "Loft Industrial T1", type: "loft", buyPrice: 118000, rentMonthly: 660, happiness: 7 },
  { title: "Apartamento T1 Moderno", type: "apartment", buyPrice: 135000, rentMonthly: 720, happiness: 8 },
  { title: "Apartamento T2 Familiar", type: "apartment_t2", buyPrice: 195000, rentMonthly: 950, happiness: 12 },
  { title: "Apartamento T3 Panorâmico", type: "apartment_lux", buyPrice: 285000, rentMonthly: 1320, happiness: 16 },
  { title: "Duplex Contemporâneo", type: "duplex", buyPrice: 345000, rentMonthly: 1580, happiness: 20 },
  { title: "Penthouse com Terraço", type: "penthouse", buyPrice: 540000, rentMonthly: 2300, happiness: 27 },
  { title: "Moradia Geminada T3", type: "townhouse", buyPrice: 310000, rentMonthly: 1350, happiness: 18 },
  { title: "Vivenda Rústica de Campo", type: "cottage", buyPrice: 260000, rentMonthly: 1120, happiness: 17 },
  { title: "Moradia Isolada com Jardim", type: "house", buyPrice: 480000, rentMonthly: 1900, happiness: 24 },
  { title: "Villa Moderna com Piscina", type: "villa", buyPrice: 720000, rentMonthly: 2800, happiness: 31 },
  { title: "Mansão de Luxo Vista Mar", type: "mansion", buyPrice: 950000, rentMonthly: 3500, happiness: 35 },
  { title: "Palacete Privado de Luxo", type: "palace", buyPrice: 1850000, rentMonthly: 6200, happiness: 44 }
];

const licenseRules = {
  bikeAM:     { name: "Carta AM (Ciclomotores até 50cc)", minAge: 16, cost: 250 },
  bikeA1:     { name: "Carta A1 (Motos até 125cc / 11kW)", minAge: 16, cost: 380 },
  bikeA2:     { name: "Carta A2 (Motos até 35kW)", minAge: 18, cost: 500 },
  bikeA:      { name: "Carta A (Motos Pesadas)", minAge: 24, cost: 650 },
  carB:       { name: "Carta B (Carros Ligeiros)", minAge: 18, cost: 650 },
  boat:       { name: "Carta de Patrão / Marinheiro (Barcos & Iates)", minAge: 18, cost: 1850 },
  helicopter: { name: "Carta de Piloto de Helicóptero (PPL-H)", minAge: 18, cost: 14500 },
  plane:      { name: "Carta de Piloto de Avião (PPL-A)", minAge: 18, cost: 18500 }
};

const VEHICLE_COLOR_LABELS = {
  red: { name: "Vermelho", hex: "#dc2626" },
  yellow: { name: "Amarelo", hex: "#eab308" },
  orange: { name: "Laranja", hex: "#ea580c" },
  green: { name: "Verde", hex: "#16a34a" },
  blue: { name: "Azul", hex: "#2563eb" },
  purple: { name: "Roxo", hex: "#7c3aed" }
};

const availableCars = [
  // Comuns / Citadinos / Utilitários
  { id: "car_dacia_sandero", name: "Sandero Stepway", brand: "Dacia", visual: "dacia_sandero", color: "#c25e1a", colorName: "Laranja Cobre", extraColors: ["red", "yellow", "blue"], price: 11500, annualCost: 440, reqLicense: "carB", category: "Utilitário", tier: "common" },
  { id: "car_toyota_yaris", name: "Yaris", brand: "Toyota", visual: "toyota_yaris", color: "#2563eb", colorName: "Azul Metálico", extraColors: ["red", "green", "orange"], price: 13800, annualCost: 480, reqLicense: "carB", category: "Utilitário", tier: "common" },
  { id: "car_fiat_500", name: "500", brand: "Fiat", visual: "fiat_500", color: "#fb7185", colorName: "Rosa Coral", extraColors: [], price: 14500, annualCost: 500, reqLicense: "carB", category: "Citadino", tier: "common" },
  { id: "car_renault_clio", name: "Clio", brand: "Renault", visual: "renault_clio", color: "#dc2626", colorName: "Vermelho Flamme", extraColors: ["yellow", "blue", "green"], price: 15900, annualCost: 540, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_citroen_c3", name: "C3", brand: "Citroën", visual: "citroen_c3", color: "#38bdf8", colorName: "Azul Celeste", extraColors: ["red", "green", "orange"], price: 15200, annualCost: 510, reqLicense: "carB", category: "Citadino", tier: "common" },
  { id: "car_opel_corsa", name: "Corsa", brand: "Opel", visual: "opel_corsa", color: "#f8fafc", colorName: "Branco Pérola", extraColors: [], price: 16400, annualCost: 530, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_peugeot_208", name: "208", brand: "Peugeot", visual: "peugeot_208", color: "#eab308", colorName: "Amarelo Faro", extraColors: ["red", "blue", "green"], price: 17500, annualCost: 560, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_seat_ibiza", name: "Ibiza FR", brand: "SEAT", visual: "seat_ibiza", color: "#991b1b", colorName: "Vermelho Bordô", extraColors: ["yellow", "blue", "green"], price: 17900, annualCost: 570, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_ford_fiesta", name: "Fiesta", brand: "Ford", visual: "ford_fiesta", color: "#1d4ed8", colorName: "Azul Escuro", extraColors: ["red", "green", "orange"], price: 16900, annualCost: 550, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_hyundai_i20", name: "i20", brand: "Hyundai", visual: "hyundai_i20", color: "#475569", colorName: "Cinzento Antracite", extraColors: [], price: 17200, annualCost: 520, reqLicense: "carB", category: "Compacto", tier: "common" },
  { id: "car_toyota_corolla", name: "Corolla Hybrid", brand: "Toyota", visual: "toyota_corolla", color: "#f1f5f9", colorName: "Branco Pérola", extraColors: [], price: 24500, annualCost: 620, reqLicense: "carB", category: "Familiar Híbrido", tier: "common" },
  { id: "car_honda_civic", name: "Civic", brand: "Honda", visual: "honda_civic", color: "#64748b", colorName: "Cinzento Ardósia", extraColors: [], price: 25800, annualCost: 690, reqLicense: "carB", category: "Berlina", tier: "common" },
  { id: "car_skoda_octavia", name: "Octavia Break", brand: "Škoda", visual: "skoda_octavia", color: "#15803d", colorName: "Verde Esmeralda", extraColors: ["yellow", "orange", "blue", "purple"], price: 26500, annualCost: 670, reqLicense: "carB", category: "Carrinha Familiar", tier: "common" },
  { id: "car_nissan_qashqai", name: "Qashqai", brand: "Nissan", visual: "nissan_qashqai", color: "#cbd5e1", colorName: "Prata Metálico", extraColors: [], price: 28900, annualCost: 780, reqLicense: "carB", category: "SUV Urbano", tier: "common" },

  // Gama Média / Desportivos / Elétricos / 4x4
  { id: "car_mini_cooper", name: "Cooper S", brand: "MINI", visual: "mini_cooper", color: "#14532d", colorName: "Verde Britânico", extraColors: ["yellow", "orange", "blue", "purple"], price: 31500, annualCost: 860, reqLicense: "carB", category: "Citadino Desportivo", tier: "mid" },
  { id: "car_mazda_mx5", name: "MX-5 Miata", brand: "Mazda", visual: "mazda_mx5", color: "#b91c1c", colorName: "Vermelho Crystal", extraColors: ["yellow", "blue", "green"], price: 33000, annualCost: 890, reqLicense: "carB", category: "Roadster Descapotável", tier: "mid" },
  { id: "car_vw_golf_gti", name: "Golf GTI", brand: "Volkswagen", visual: "vw_golf_gti", color: "#0f172a", colorName: "Preto Profundo", extraColors: [], price: 36500, annualCost: 950, reqLicense: "carB", category: "Hot Hatch", tier: "mid" },
  { id: "car_tesla_model3", name: "Model 3", brand: "Tesla", visual: "tesla_model3", color: "#f8fafc", colorName: "Branco Pérola", extraColors: [], price: 41000, annualCost: 720, reqLicense: "carB", category: "Elétrico", tier: "mid" },
  { id: "car_bmw_3series", name: "Série 3", brand: "BMW", visual: "bmw_3series", color: "#1d4ed8", colorName: "Azul Portimão", extraColors: ["red", "green", "orange"], price: 44500, annualCost: 1350, reqLicense: "carB", category: "Berlina Premium", tier: "mid" },
  { id: "car_ford_mustang", name: "Mustang GT V8", brand: "Ford", visual: "ford_mustang", color: "#0284c7", colorName: "Azul Grabber", extraColors: ["red", "green", "orange"], price: 54000, annualCost: 1750, reqLicense: "carB", category: "Muscle Car", tier: "mid" },
  { id: "car_jeep_wrangler", name: "Wrangler Rubicon", brand: "Jeep", visual: "jeep_wrangler", color: "#4d7c0f", colorName: "Verde Tropa Mate", extraColors: [], price: 58500, annualCost: 1650, reqLicense: "carB", category: "Todo-o-Terreno 4x4", tier: "mid" },
  { id: "car_ford_raptor", name: "Ranger Raptor", brand: "Ford", visual: "ford_raptor", color: "#1e293b", colorName: "Preto Mate", extraColors: [], price: 62000, annualCost: 1800, reqLicense: "carB", category: "Pick-up 4x4", tier: "mid" },
  { id: "car_audi_q7", name: "Q7", brand: "Audi", visual: "audi_q7", color: "#64748b", colorName: "Cinzento Metálico", extraColors: [], price: 68000, annualCost: 1850, reqLicense: "carB", category: "SUV Familiar", tier: "mid" },
  { id: "car_mercedes_eclass", name: "Classe E", brand: "Mercedes-Benz", visual: "mercedes_eclass", color: "#cbd5e1", colorName: "Prata Iridium", extraColors: [], price: 69500, annualCost: 1950, reqLicense: "carB", category: "Executivo", tier: "mid" },
  { id: "car_volvo_xc90", name: "XC90 Recharge", brand: "Volvo", visual: "volvo_xc90", color: "#d6c5a3", colorName: "Dourado Champanhe", extraColors: [], price: 76000, annualCost: 1900, reqLicense: "carB", category: "SUV Luxo", tier: "mid" },

  // Luxo & Alta Performance
  { id: "car_alfa_giulia", name: "Giulia Quadrifoglio", brand: "Alfa Romeo", visual: "alfa_giulia", color: "#b91c1c", colorName: "Vermelho Competizione", extraColors: ["yellow", "blue", "green"], price: 89000, annualCost: 2650, reqLicense: "carB", category: "Berlina Desportiva", tier: "luxury" },
  { id: "car_bmw_m4", name: "M4 Competition", brand: "BMW", visual: "bmw_m4", color: "#d9f99d", colorName: "Amarelo São Paulo", extraColors: ["red", "blue", "green"], price: 98000, annualCost: 2950, reqLicense: "carB", category: "Coupé Desportivo", tier: "luxury" },
  { id: "car_porsche_taycan", name: "Taycan Turbo", brand: "Porsche", visual: "porsche_taycan", color: "#7dd3fc", colorName: "Azul Gelo", extraColors: ["red", "green", "orange"], price: 112000, annualCost: 2400, reqLicense: "carB", category: "Elétrico Desportivo", tier: "luxury" },
  { id: "car_corvette_c8", name: "Corvette C8 Stingray", brand: "Chevrolet", visual: "corvette_c8", color: "#ea580c", colorName: "Laranja Torch", extraColors: ["red", "yellow", "blue"], price: 108000, annualCost: 2900, reqLicense: "carB", category: "Desportivo Motor Central", tier: "luxury" },
  { id: "car_nissan_gtr", name: "GT-R R35 Nismo", brand: "Nissan", visual: "nissan_gtr", color: "#1d4ed8", colorName: "Azul Bayside", extraColors: ["red", "green", "orange"], price: 124000, annualCost: 3400, reqLicense: "carB", category: "Superdesportivo JDM", tier: "luxury" },
  { id: "car_porsche_911", name: "911 Carrera S", brand: "Porsche", visual: "porsche_911", color: "#eab308", colorName: "Amarelo Racing", extraColors: ["red", "blue", "green"], price: 138000, annualCost: 3300, reqLicense: "carB", category: "Coupé GT", tier: "luxury" },
  { id: "car_range_rover", name: "Autobiography", brand: "Range Rover", visual: "range_rover", color: "#14532d", colorName: "Verde British", extraColors: [], price: 148000, annualCost: 3800, reqLicense: "carB", category: "SUV Luxo", tier: "luxury" },
  { id: "car_aston_vantage", name: "Vantage V8", brand: "Aston Martin", visual: "aston_vantage", color: "#047857", colorName: "Verde Racing", extraColors: ["yellow", "orange", "blue", "purple"], price: 168000, annualCost: 4200, reqLicense: "carB", category: "Grand Tourer", tier: "luxury" },
  { id: "car_audi_r8", name: "R8 V10 Performance", brand: "Audi", visual: "audi_r8", color: "#f8fafc", colorName: "Branco Suzuka", extraColors: [], price: 185000, annualCost: 4600, reqLicense: "carB", category: "Supercarro V10", tier: "luxury" },
  { id: "car_mercedes_g63", name: "AMG G63", brand: "Mercedes-AMG", visual: "mercedes_g63", color: "#0f172a", colorName: "Preto Obsidiana Mate", extraColors: [], price: 196000, annualCost: 4800, reqLicense: "carB", category: "SUV Blindado Luxo", tier: "luxury" },
  { id: "car_bentley_gt", name: "Continental GT", brand: "Bentley", visual: "bentley_gt", color: "#581c2c", colorName: "Vinho Borgonha", extraColors: [], price: 235000, annualCost: 5600, reqLicense: "carB", category: "Grand Tourer Luxo", tier: "luxury", chauffeurSpec: true },
  { id: "car_lincoln_limo", name: "Town Car Stretch Limousine", brand: "Lincoln", visual: "limo_stretch", color: "#0f172a", colorName: "Preto Gala", extraColors: [], price: 165000, annualCost: 4800, reqLicense: "carB", category: "Limousine VIP", tier: "luxury", chauffeurSpec: true },
  { id: "car_maybach_s680", name: "Maybach S 680 V12", brand: "Mercedes-Maybach", visual: "maybach_s680", color: "#1e293b", colorName: "Obsidiana & Prata", extraColors: [], price: 248000, annualCost: 6200, reqLicense: "carB", category: "Berlina Chauffeur", tier: "exotic", chauffeurSpec: true },

  // Exóticos / Supercarros / Hipercarros / Limousines & Rolls-Royce
  { id: "car_maserati_mc20", name: "MC20", brand: "Maserati", visual: "maserati_mc20", color: "#f8fafc", colorName: "Branco Audace", extraColors: [], price: 245000, annualCost: 6200, reqLicense: "carB", category: "Supercarro Italiano", tier: "exotic" },
  { id: "car_lambo_urus", name: "Urus Performante", brand: "Lamborghini", visual: "lambo_urus", color: "#f97316", colorName: "Laranja Borealis", extraColors: ["red", "yellow", "blue"], price: 265000, annualCost: 6400, reqLicense: "carB", category: "Super SUV Exótico", tier: "exotic" },
  { id: "car_ferrari_f8", name: "F8 Tributo", brand: "Ferrari", visual: "ferrari_f8", color: "#dc2626", colorName: "Vermelho Corsa", extraColors: ["yellow", "blue", "green"], price: 278000, annualCost: 6900, reqLicense: "carB", category: "Supercarro", tier: "exotic" },
  { id: "car_lambo_huracan", name: "Huracán EVO", brand: "Lamborghini", visual: "lambo_huracan", color: "#65a30d", colorName: "Verde Mantis", extraColors: ["yellow", "orange", "blue", "purple"], price: 285000, annualCost: 7100, reqLicense: "carB", category: "Supercarro V10", tier: "exotic" },
  { id: "car_mclaren_720s", name: "720S", brand: "McLaren", visual: "mclaren_720s", color: "#f97316", colorName: "Laranja Papaya", extraColors: ["red", "yellow", "blue"], price: 315000, annualCost: 7600, reqLicense: "carB", category: "Supercarro Britânico", tier: "exotic" },
  { id: "car_ferrari_812", name: "812 Superfast", brand: "Ferrari", visual: "ferrari_812", color: "#eab308", colorName: "Amarelo Modena", extraColors: ["red", "blue", "green"], price: 365000, annualCost: 8500, reqLicense: "carB", category: "Supercarro V12", tier: "exotic" },
  { id: "car_rolls_ghost", name: "Ghost Extended", brand: "Rolls-Royce", visual: "rolls_phantom", color: "#334155", colorName: "Cinzento Gunmetal", extraColors: [], price: 385000, annualCost: 8900, reqLicense: "carB", category: "Limousine Executiva", tier: "exotic", chauffeurSpec: true },
  { id: "car_rolls_cullinan", name: "Cullinan Black Badge", brand: "Rolls-Royce", visual: "rolls_phantom", color: "#0f172a", colorName: "Preto Diamante", extraColors: [], price: 425000, annualCost: 9400, reqLicense: "carB", category: "SUV Chauffeur Luxo", tier: "exotic", chauffeurSpec: true },
  { id: "car_rolls_phantom", name: "Phantom", brand: "Rolls-Royce", visual: "rolls_phantom", color: "#1e1b4b", colorName: "Azul Meia-Noite", extraColors: [], price: 465000, annualCost: 9800, reqLicense: "carB", category: "Luxo Presidencial", tier: "exotic", chauffeurSpec: true },
  { id: "car_maybach_pullman", name: "Maybach Pullman Limousine", brand: "Mercedes-Maybach", visual: "limo_pullman", color: "#0f172a", colorName: "Preto Presidencial", extraColors: [], price: 620000, annualCost: 12800, reqLicense: "carB", category: "Limousine Presidencial", tier: "exotic", chauffeurSpec: true },
  { id: "car_ferrari_sf90", name: "SF90 Stradale", brand: "Ferrari", visual: "ferrari_sf90", color: "#dc2626", colorName: "Vermelho Corsa", extraColors: ["yellow", "blue", "green"], price: 510000, annualCost: 11200, reqLicense: "carB", category: "Hipercarro Híbrido", tier: "exotic" },
  { id: "car_lambo_aventador", name: "Aventador SVJ", brand: "Lamborghini", visual: "lambo_aventador", color: "#facc15", colorName: "Amarelo Giallo", extraColors: ["red", "blue", "green"], price: 560000, annualCost: 12400, reqLicense: "carB", category: "Supercarro V12", tier: "exotic" },
  { id: "car_pagani_huayra", name: "Huayra Carbon", brand: "Pagani", visual: "pagani_huayra", color: "#94a3b8", colorName: "Prata Carbono", extraColors: [], price: 1850000, annualCost: 26000, reqLicense: "carB", category: "Hipercarro Artesanal", tier: "exotic" },
  { id: "car_koenigsegg_jesko", name: "Jesko Absolut", brand: "Koenigsegg", visual: "koenigsegg_jesko", color: "#f8fafc", colorName: "Branco Pérola & Lima", extraColors: [], price: 2850000, annualCost: 34000, reqLicense: "carB", category: "Megacarro", tier: "exotic" },
  { id: "car_bugatti_chiron", name: "Chiron", brand: "Bugatti", visual: "bugatti_chiron", color: "#0284c7", colorName: "Azul Bugatti & Preto", extraColors: [], price: 3200000, annualCost: 38000, reqLicense: "carB", category: "Hipercarro W16", tier: "exotic" }
];

const availableBikes = [
  // Scooters & 50cc / 125cc Comuns
  { id: "bike_yamaha_aerox", name: "Aerox 50", brand: "Yamaha", visual: "yamaha_aerox", color: "#38bdf8", colorName: "Azul Desportivo", extraColors: [], cc: "50cc", price: 2300, annualCost: 210, reqLicense: "bikeAM", category: "Scooter 50cc", tier: "common" },
  { id: "bike_vespa_primavera", name: "Primavera 50", brand: "Vespa", visual: "vespa_primavera", color: "#2dd4bf", colorName: "Verde Menta", extraColors: [], cc: "50cc", price: 3400, annualCost: 240, reqLicense: "bikeAM", category: "Scooter Clássica", tier: "common" },
  { id: "bike_piaggio_liberty", name: "Liberty 125", brand: "Piaggio", visual: "piaggio_liberty", color: "#cbd5e1", colorName: "Prata Metálico", extraColors: [], cc: "125cc", price: 3100, annualCost: 250, reqLicense: "bikeA1", category: "Scooter Urbana", tier: "common" },
  { id: "bike_honda_pcx125", name: "PCX 125", brand: "Honda", visual: "honda_pcx125", color: "#f8fafc", colorName: "Branco Pérola", extraColors: [], cc: "125cc", price: 3550, annualCost: 270, reqLicense: "bikeA1", category: "Scooter Urbana", tier: "common" },
  { id: "bike_yamaha_nmax125", name: "NMAX 125", brand: "Yamaha", visual: "yamaha_nmax125", color: "#1e3a8a", colorName: "Azul Mate", extraColors: [], cc: "125cc", price: 3750, annualCost: 280, reqLicense: "bikeA1", category: "Maxi-Scooter", tier: "common" },
  { id: "bike_honda_cbr125", name: "CBR 125R", brand: "Honda", visual: "honda_cbr125", color: "#dc2626", colorName: "Vermelho Racing", extraColors: ["yellow", "blue", "green"], cc: "125cc", price: 4200, annualCost: 330, reqLicense: "bikeA1", category: "Desportiva 125cc", tier: "common" },
  { id: "bike_ktm_duke125", name: "125 Duke", brand: "KTM", visual: "ktm_duke125", color: "#f97316", colorName: "Laranja KTM", extraColors: ["red", "yellow", "blue"], cc: "125cc", price: 4950, annualCost: 370, reqLicense: "bikeA1", category: "Naked 125cc", tier: "common" },

  // Gama Média / Naked / Clássicas / Trail (A2)
  { id: "bike_royalenfield_350", name: "Classic 350", brand: "Royal Enfield", visual: "royalenfield_350", color: "#d6c5a3", colorName: "Areia Deserto", extraColors: [], cc: "350cc", price: 5400, annualCost: 410, reqLicense: "bikeA2", category: "Clássica Retro", tier: "mid" },
  { id: "bike_kawasaki_ninja400", name: "Ninja 400", brand: "Kawasaki", visual: "kawasaki_ninja400", color: "#16a34a", colorName: "Verde Kawasaki", extraColors: ["yellow", "orange", "blue", "purple"], cc: "400cc", price: 6950, annualCost: 490, reqLicense: "bikeA2", category: "Desportiva A2", tier: "mid" },
  { id: "bike_kawasaki_z650", name: "Z650", brand: "Kawasaki", visual: "kawasaki_z650", color: "#65a30d", colorName: "Verde Lima", extraColors: ["yellow", "orange", "blue", "purple"], cc: "650cc", price: 7900, annualCost: 560, reqLicense: "bikeA2", category: "Naked", tier: "mid" },
  { id: "bike_yamaha_mt07", name: "MT-07", brand: "Yamaha", visual: "yamaha_mt07", color: "#1e3a8a", colorName: "Azul Icon", extraColors: ["red", "green", "orange"], cc: "689cc", price: 8400, annualCost: 600, reqLicense: "bikeA2", category: "Hyper Naked", tier: "mid" },
  { id: "bike_suzuki_vstrom650", name: "V-Strom 650 XT", brand: "Suzuki", visual: "suzuki_vstrom650", color: "#eab308", colorName: "Amarelo Campeão", extraColors: ["red", "blue", "green"], cc: "650cc", price: 9300, annualCost: 620, reqLicense: "bikeA2", category: "Trail Aventura", tier: "mid" },
  { id: "bike_honda_cb650r", name: "CB650R Neo Sports", brand: "Honda", visual: "honda_cb650r", color: "#991b1b", colorName: "Vermelho Candy", extraColors: ["yellow", "blue", "green"], cc: "650cc", price: 9600, annualCost: 650, reqLicense: "bikeA2", category: "Neo Sports Café", tier: "mid" },
  { id: "bike_harley_iron883", name: "Iron 883", brand: "Harley-Davidson", visual: "harley_iron883", color: "#1e293b", colorName: "Preto Mate", extraColors: [], cc: "883cc", price: 11800, annualCost: 750, reqLicense: "bikeA2", category: "Cruiser Custom", tier: "mid" },
  { id: "bike_ducati_monster", name: "Monster 821", brand: "Ducati", visual: "ducati_monster", color: "#b91c1c", colorName: "Vermelho Ducati", extraColors: [], cc: "821cc", price: 12900, annualCost: 820, reqLicense: "bikeA2", category: "Naked Italiana", tier: "mid" },
  { id: "bike_triumph_t120", name: "Bonneville T120", brand: "Triumph", visual: "triumph_t120", color: "#0f172a", colorName: "Preto & Cromado", extraColors: [], cc: "1200cc", price: 14200, annualCost: 850, reqLicense: "bikeA", category: "Clássica Britânica", tier: "luxury" },
  { id: "bike_indian_scout", name: "Scout Bobber", brand: "Indian", visual: "indian_scout", color: "#92400e", colorName: "Bronze Mate", extraColors: [], cc: "1133cc", price: 15800, annualCost: 920, reqLicense: "bikeA", category: "Cruiser Bobber", tier: "luxury" },
  { id: "bike_honda_africatwin", name: "Africa Twin 1100", brand: "Honda", visual: "honda_africatwin", color: "#dc2626", colorName: "Tricolor HRC", extraColors: [], cc: "1084cc", price: 16900, annualCost: 940, reqLicense: "bikeA", category: "Maxi-Trail", tier: "luxury" },
  { id: "bike_bmw_r1250gs", name: "R 1250 GS", brand: "BMW", visual: "bmw_r1250gs", color: "#2563eb", colorName: "Azul Rallye", extraColors: [], cc: "1250cc", price: 21500, annualCost: 1120, reqLicense: "bikeA", category: "Maxi-Trail Touring", tier: "luxury" },
  { id: "bike_suzuki_hayabusa", name: "Hayabusa 1300", brand: "Suzuki", visual: "suzuki_hayabusa", color: "#1e3a8a", colorName: "Azul Meia-Noite & Prata", extraColors: [], cc: "1340cc", price: 20800, annualCost: 1280, reqLicense: "bikeA", category: "Sport Tourer", tier: "luxury" },
  { id: "bike_harley_fatboy", name: "Fat Boy 114", brand: "Harley-Davidson", visual: "harley_fatboy", color: "#0f172a", colorName: "Preto Brilhante & Cromado", extraColors: [], cc: "1868cc", price: 25500, annualCost: 1350, reqLicense: "bikeA", category: "Cruiser Luxo", tier: "luxury" },

  // Exóticas / Superbikes / Hipermotas (Carta A)
  { id: "bike_yamaha_r1", name: "YZF-R1", brand: "Yamaha", visual: "yamaha_r1", color: "#1d4ed8", colorName: "Azul Yamaha", extraColors: ["red", "green", "orange"], cc: "998cc", price: 22900, annualCost: 1380, reqLicense: "bikeA", category: "Superbike", tier: "exotic" },
  { id: "bike_bmw_s1000rr", name: "S 1000 RR M", brand: "BMW", visual: "bmw_s1000rr", color: "#f8fafc", colorName: "Branco M Motorsport", extraColors: [], cc: "999cc", price: 26800, annualCost: 1580, reqLicense: "bikeA", category: "Superbike Alemã", tier: "exotic" },
  { id: "bike_aprilia_rsv4", name: "RSV4 Factory", brand: "Aprilia", visual: "aprilia_rsv4", color: "#18181b", colorName: "Preto Mate & Vermelho", extraColors: [], cc: "1099cc", price: 27900, annualCost: 1650, reqLicense: "bikeA", category: "Superbike V4", tier: "exotic" },
  { id: "bike_ducati_diavel", name: "Diavel V4", brand: "Ducati", visual: "ducati_diavel", color: "#18181b", colorName: "Preto Thrilling & Vermelho", extraColors: [], cc: "1158cc", price: 28900, annualCost: 1700, reqLicense: "bikeA", category: "Power Cruiser", tier: "exotic" },
  { id: "bike_ducati_panigale", name: "Panigale V4 S", brand: "Ducati", visual: "ducati_panigale", color: "#dc2626", colorName: "Vermelho Ducati", extraColors: ["yellow", "blue", "green"], cc: "1103cc", price: 33500, annualCost: 1950, reqLicense: "bikeA", category: "Superbike Exótica", tier: "exotic" },
  { id: "bike_mvagusta_f4", name: "F4 Claudio", brand: "MV Agusta", visual: "mvagusta_f4", color: "#dc2626", colorName: "Vermelho & Prata Italiano", extraColors: [], cc: "998cc", price: 46000, annualCost: 2450, reqLicense: "bikeA", category: "Superbike Colecionador", tier: "exotic" },
  { id: "bike_kawasaki_h2r", name: "Ninja H2R", brand: "Kawasaki", visual: "kawasaki_h2r", color: "#0f172a", colorName: "Carbono Espelhado & Verde", extraColors: [], cc: "998cc Supercharged", price: 58000, annualCost: 3100, reqLicense: "bikeA", category: "Hipermota Compressor", tier: "exotic" }
];

const availableAviation = [
  { id: "heli_robinson_r44", name: "R44 Raven II", brand: "Robinson", type: "helicopter", visual: "heli_light", color: "#0284c7", colorName: "Azul Céu & Prata", price: 520000, annualCost: 24000, reqLicense: "helicopter", category: "Helicóptero Ligeiro (4 lug.)", tier: "luxury" },
  { id: "heli_airbus_h130", name: "H130 VIP", brand: "Airbus Helicopters", type: "helicopter", visual: "heli_exec", color: "#1e293b", colorName: "Antracite & Ouro", price: 2900000, annualCost: 95000, reqLicense: "helicopter", category: "Helicóptero Executivo (7 lug.)", tier: "exotic" },
  { id: "heli_leonardo_aw139", name: "AW139 Presidential", brand: "Leonardo", type: "helicopter", visual: "heli_vip", color: "#1e1b4b", colorName: "Obsidiana & Ouro", price: 11500000, annualCost: 290000, reqLicense: "helicopter", category: "Helicóptero Biturbina VIP", tier: "exotic" },
  { id: "jet_cirrus_sr22", name: "Vision Jet SF50", brand: "Cirrus Aircraft", type: "plane", visual: "plane_prop", color: "#dc2626", colorName: "Branco Pérola & Borgonha", price: 1450000, annualCost: 52000, reqLicense: "plane", category: "Jato Pessoal Ligeiro (6 lug.)", tier: "luxury" },
  { id: "jet_cessna_cj4", name: "Citation CJ4 Gen2", brand: "Cessna", type: "plane", visual: "jet_light", color: "#f8fafc", colorName: "Branco Pérola & Azul", price: 9800000, annualCost: 280000, reqLicense: "plane", category: "Jato Executivo (9 lug.)", tier: "exotic" },
  { id: "jet_gulfstream_g650", name: "G650ER Ultra-Long", brand: "Gulfstream", type: "plane", visual: "jet_heavy", color: "#e2e8f0", colorName: "Branco Pérola & Ouro", price: 58000000, annualCost: 1250000, reqLicense: "plane", category: "Jato Privado Intercontinental", tier: "exotic" }
];

const availableBoats = [
  { id: "boat_bayliner_vr6", name: "VR6 Sport Cruiser", brand: "Bayliner", type: "boat", visual: "boat_sport", color: "#0ea5e9", colorName: "Branco & Azul Mar", price: 68000, annualCost: 4200, reqLicense: "boat", category: "Lancha / Cruzeiro Desportivo (8m)", tier: "mid" },
  { id: "boat_beneteau_46", name: "Oceanis 46.1", brand: "Beneteau", type: "boat", visual: "boat_sail", color: "#f8fafc", colorName: "Branco Náutico & Teca", price: 340000, annualCost: 16500, reqLicense: "boat", category: "Veleiro de Cruzeiro (14m)", tier: "luxury" },
  { id: "boat_azimut_68", name: "68 Flybridge", brand: "Azimut Yachts", type: "boat", visual: "boat_yacht", color: "#334155", colorName: "Azul Oceano & Branco", price: 2450000, annualCost: 115000, reqLicense: "boat", category: "Iate de Luxo (21m)", tier: "exotic" },
  { id: "boat_sunseeker_100", name: "100 Yacht", brand: "Sunseeker", type: "boat", visual: "boat_superyacht", color: "#0f172a", colorName: "Marinho & Branco Pérola", price: 11800000, annualCost: 420000, reqLicense: "boat", category: "Super-Iate Privado (30m)", tier: "exotic" },
  { id: "boat_lurssen_75", name: "75m Megayacht", brand: "Lürssen", type: "boat", visual: "boat_mega", color: "#1e3a8a", colorName: "Azul Real & Teca", price: 68000000, annualCost: 2100000, reqLicense: "boat", category: "Megaiate Oceânico VIP", tier: "exotic" }
];

const PRIVATE_STAFF_ROLES = [
  {
    id: "housekeeper",
    icon: "🏡",
    label: "Governanta Privada",
    hireFee: 1800,
    annualSalary: 21600,
    maxCount: 3,
    canAssignVehicle: false,
    canAssignFamily: false,
    desc: "Gere toda a tua residência: limpeza, manutenção preventiva, conforto diário (+felicidade e -stress) e resolve problemas domésticos."
  },
  {
    id: "mechanic",
    icon: "🔧",
    label: "Mecânico Privado",
    hireFee: 2400,
    annualSalary: 28800,
    maxCount: 2,
    canAssignVehicle: false,
    canAssignFamily: false,
    desc: "Deixa todos os teus carros, motas, jatos, helicópteros e barcos sempre impecáveis (98–100%), com inspeção IPO em dia e sem avarias."
  },
  {
    id: "chauffeur",
    icon: "🎩",
    label: "Motorista Privado (Chauffeur)",
    hireFee: 2000,
    annualSalary: 26400,
    maxCount: 8,
    canAssignVehicle: true,
    vehicleTypes: ["car"],
    canAssignFamily: true,
    desc: "Conduz Limousines, Rolls-Royce, Maybach ou qualquer carro da garagem para ti ou dedicado a um familiar à tua escolha."
  },
  {
    id: "jet_pilot",
    icon: "✈️",
    label: "Piloto de Avião / Jato Privado",
    hireFee: 6500,
    annualSalary: 68000,
    maxCount: 4,
    canAssignVehicle: true,
    vehicleTypes: ["plane"],
    canAssignFamily: false,
    desc: "Pilota os teus jatos e aviões privados em viagens VIP, permitindo comprar e voar mesmo sem teres Carta de Piloto de Avião."
  },
  {
    id: "heli_pilot",
    icon: "🚁",
    label: "Piloto de Helicóptero Privado",
    hireFee: 4800,
    annualSalary: 54000,
    maxCount: 4,
    canAssignVehicle: true,
    vehicleTypes: ["helicopter"],
    canAssignFamily: false,
    desc: "Opera os teus helicópteros executivos para voos rápidos sem trânsito, mesmo sem teres Carta de Piloto de Helicóptero."
  },
  {
    id: "captain",
    icon: "⚓",
    label: "Comandante / Capitão de Barco",
    hireFee: 4200,
    annualSalary: 48000,
    maxCount: 4,
    canAssignVehicle: true,
    vehicleTypes: ["boat"],
    canAssignFamily: false,
    desc: "Comanda os teus barcos, veleiros e super-iates em alto-mar, permitindo comprar e navegar mesmo sem Carta de Patrão."
  }
];

function getVehicleColorOptions(type, vehicleTpl) {
  if (!vehicleTpl) return [];
  const mediaBucket = typeof REALISTIC_VEHICLE_MEDIA !== "undefined"
    ? (REALISTIC_VEHICLE_MEDIA[type] || REALISTIC_VEHICLE_MEDIA.car)
    : null;
  const mediaEntry = mediaBucket && mediaBucket[vehicleTpl.visual];
  if (type === "plane" || type === "helicopter" || type === "boat" || (mediaEntry && (!vehicleTpl.extraColors || vehicleTpl.extraColors.length === 0))) {
    return [{
      id: "base",
      name: vehicleTpl.colorName || "Cor de Fábrica",
      hex: vehicleTpl.color || "#3b82f6",
      src: mediaEntry ? mediaEntry.src : null
    }];
  }
  const prefix = type === "bike" ? "bike_" : "car_";
  const baseSrc = mediaEntry ? mediaEntry.src : `src/assets/images/vehicles/${prefix}${vehicleTpl.visual}.jpg`;
  const list = [
    {
      id: "base",
      name: vehicleTpl.colorName || "Cor de Fábrica",
      hex: vehicleTpl.color || "#3b82f6",
      src: baseSrc
    }
  ];
  (vehicleTpl.extraColors || []).forEach(cKey => {
    const meta = VEHICLE_COLOR_LABELS[cKey];
    if (!meta) return;
    list.push({
      id: cKey,
      name: meta.name,
      hex: meta.hex,
      src: `src/assets/images/vehicles/${prefix}${vehicleTpl.visual}_${cKey}.jpg`
    });
  });
  return list;
}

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
    id: "retalho", category: "basic", area: "retalho", requiredArea: null, minEdu: 0, baseSalary: 12000,
    ranks: [
      { title: "Empregado/a de Loja", mult: 1.0 },
      { title: "Subchefe de Loja", mult: 1.32 },
      { title: "Gerente de Loja", mult: 1.85 },
      { title: "Diretor/a de Retalho", mult: 2.85 }
    ]
  },
  {
    id: "logistica", category: "basic", area: "logistica", requiredArea: null, minEdu: 0, baseSalary: 13200,
    ranks: [
      { title: "Estafeta / Distribuidor/a", mult: 1.0 },
      { title: "Operador/a de Logística", mult: 1.30 },
      { title: "Coordenador/a de Frota", mult: 1.82 },
      { title: "Diretor/a de Operações", mult: 2.75 }
    ]
  },
  {
    id: "hotelaria", category: "basic", area: "hotelaria", requiredArea: null, minEdu: 0, baseSalary: 12600,
    ranks: [
      { title: "Empregado/a de Mesa", mult: 1.0 },
      { title: "Chefe de Sala", mult: 1.35 },
      { title: "Gerente de Restauração", mult: 1.90 },
      { title: "Diretor/a de Hotelaria", mult: 2.95 }
    ]
  },
  {
    id: "construcao", category: "basic", area: "construcao", requiredArea: null, minEdu: 0, baseSalary: 15000,
    ranks: [
      { title: "Operador/a de Obra", mult: 1.0 },
      { title: "Oficial Especializado/a", mult: 1.35 },
      { title: "Mestre de Obras", mult: 1.85 },
      { title: "Diretor/a de Produção", mult: 2.75 }
    ]
  },
  {
    id: "administracao", category: "basic", area: "administracao", requiredArea: null, minEdu: 1, baseSalary: 14400,
    ranks: [
      { title: "Assistente Administrativo/a", mult: 1.0 },
      { title: "Técnico/a Administrativo/a", mult: 1.32 },
      { title: "Chefe de Secretaria", mult: 1.78 },
      { title: "Coordenador/a Administrativo/a", mult: 2.50 }
    ]
  },
  {
    id: "comercial", category: "basic", area: "comercial", requiredArea: null, minEdu: 2, baseSalary: 16200,
    ranks: [
      { title: "Técnico/a de Atendimento", mult: 1.0 },
      { title: "Gestor/a de Conta", mult: 1.40 },
      { title: "Supervisor/a Comercial", mult: 1.95 },
      { title: "Diretor/a Comercial", mult: 2.85 }
    ]
  },
  {
    id: "manutencao", category: "basic", area: "manutencao", requiredArea: null, minEdu: 2, baseSalary: 17400,
    ranks: [
      { title: "Técnico/a de Manutenção", mult: 1.0 },
      { title: "Mecânico/a Especialista", mult: 1.34 },
      { title: "Chefe de Oficina", mult: 1.80 },
      { title: "Diretor/a Técnico/a", mult: 2.55 }
    ]
  },

  // CARREIRAS PROFISSIONAIS (Exigem o curso superior específico da área)
  {
    id: "medico_clinico", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 3, baseSalary: 32000,
    ranks: [
      { title: "Médico/a Interno/a", mult: 1.0 },
      { title: "Médico/a Especialista", mult: 1.62 },
      { title: "Chefe de Serviço Clínico", mult: 2.30 },
      { title: "Diretor/a Clínico/a", mult: 3.05 }
    ]
  },
  {
    id: "cirurgiao", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 4, baseSalary: 46000,
    ranks: [
      { title: "Cirurgião/ã Assistente", mult: 1.0 },
      { title: "Cirurgião/ã Principal", mult: 1.50 },
      { title: "Chefe de Cirurgia", mult: 2.10 },
      { title: "Diretor/a de Bloco Operatório", mult: 2.80 }
    ]
  },
  {
    id: "investigador_medico", category: "professional", area: "medicina", requiredArea: "medicina", minEdu: 5, baseSalary: 48000,
    ranks: [
      { title: "Investigador/a Biomédico/a", mult: 1.0 },
      { title: "Investigador/a Principal", mult: 1.40 },
      { title: "Diretor/a de Investigação Clínica", mult: 1.92 },
      { title: "Catedrático/a de Medicina", mult: 2.45 }
    ]
  },
  {
    id: "advogado", category: "professional", area: "direito", requiredArea: "direito", minEdu: 3, baseSalary: 24000,
    ranks: [
      { title: "Advogado/a Estagiário/a", mult: 1.0 },
      { title: "Advogado/a Associado/a", mult: 1.60 },
      { title: "Advogado/a Sénior", mult: 2.55 },
      { title: "Sócio/a Diretor/a", mult: 3.90 }
    ]
  },
  {
    id: "jurista_corp", category: "professional", area: "direito", requiredArea: "direito", minEdu: 3, baseSalary: 28000,
    ranks: [
      { title: "Jurista Júnior", mult: 1.0 },
      { title: "Consultor/a Jurídico/a", mult: 1.48 },
      { title: "Diretor/a Jurídico/a", mult: 2.18 },
      { title: "Chief Legal Officer", mult: 3.10 }
    ]
  },
  {
    id: "magistrado", category: "professional", area: "direito", requiredArea: "direito", minEdu: 4, baseSalary: 42000,
    ranks: [
      { title: "Auditor/a de Justiça", mult: 1.0 },
      { title: "Juiz/a de Direito", mult: 1.42 },
      { title: "Juiz/a Desembargador/a", mult: 1.92 },
      { title: "Juiz/a Conselheiro/a", mult: 2.45 }
    ]
  },
  {
    id: "dev_software", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 3, baseSalary: 26000,
    ranks: [
      { title: "Programador/a Júnior", mult: 1.0 },
      { title: "Programador/a Sénior", mult: 1.72 },
      { title: "Arquiteto/a de Software", mult: 2.55 },
      { title: "CTO (Diretor/a Tecnológico/a)", mult: 3.70 }
    ]
  },
  {
    id: "ciberseguranca", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 3, baseSalary: 30000,
    ranks: [
      { title: "Analista de Cibersegurança", mult: 1.0 },
      { title: "Especialista de Segurança", mult: 1.55 },
      { title: "Líder de Segurança Digital", mult: 2.25 },
      { title: "CISO", mult: 3.10 }
    ]
  },
  {
    id: "cientista_dados", category: "professional", area: "tecnologia", requiredArea: "tecnologia", minEdu: 4, baseSalary: 36000,
    ranks: [
      { title: "Cientista de Dados", mult: 1.0 },
      { title: "Engenheiro/a Sénior de IA", mult: 1.50 },
      { title: "Principal AI Architect", mult: 2.15 },
      { title: "Diretor/a de Inteligência Artificial", mult: 2.85 }
    ]
  },
  {
    id: "eng_projeto", category: "professional", area: "engenharia", requiredArea: "engenharia", minEdu: 3, baseSalary: 25000,
    ranks: [
      { title: "Engenheiro/a Júnior", mult: 1.0 },
      { title: "Engenheiro/a de Projeto", mult: 1.52 },
      { title: "Engenheiro/a Chefe", mult: 2.15 },
      { title: "Diretor/a de Engenharia", mult: 2.90 }
    ]
  },
  {
    id: "eng_infra", category: "professional", area: "engenharia", requiredArea: "engenharia", minEdu: 4, baseSalary: 34000,
    ranks: [
      { title: "Gestor/a de Grandes Obras", mult: 1.0 },
      { title: "Coordenador/a de Infraestruturas", mult: 1.45 },
      { title: "Diretor/a de Engenharia Sénior", mult: 2.02 },
      { title: "Administrador/a Técnico/a", mult: 2.65 }
    ]
  },
  {
    id: "analista_fin", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 3, baseSalary: 24000,
    ranks: [
      { title: "Analista Financeiro/a", mult: 1.0 },
      { title: "Gestor/a de Portfólio", mult: 1.60 },
      { title: "Diretor/a Financeiro/a", mult: 2.50 },
      { title: "CFO (Administrador/a Financeiro/a)", mult: 3.80 }
    ]
  },
  {
    id: "consultor_gestao", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 3, baseSalary: 27000,
    ranks: [
      { title: "Consultor/a de Gestão", mult: 1.0 },
      { title: "Consultor/a Sénior", mult: 1.55 },
      { title: "Diretor/a de Projetos", mult: 2.35 },
      { title: "Sócio/a de Consultoria", mult: 3.55 }
    ]
  },
  {
    id: "economista_exec", category: "professional", area: "gestao", requiredArea: "gestao", minEdu: 4, baseSalary: 40000,
    ranks: [
      { title: "Estratega Empresarial", mult: 1.0 },
      { title: "Diretor/a de Estratégia", mult: 1.55 },
      { title: "Vice-Presidente Executivo/a", mult: 2.35 },
      { title: "CEO", mult: 3.40 }
    ]
  },
  {
    id: "psicologo_clinico", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 3, baseSalary: 20400,
    ranks: [
      { title: "Psicólogo/a Júnior", mult: 1.0 },
      { title: "Psicólogo/a Clínico/a", mult: 1.42 },
      { title: "Coordenador/a de Saúde Mental", mult: 1.95 },
      { title: "Diretor/a Clínico/a", mult: 2.65 }
    ]
  },
  {
    id: "gestor_rh", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 3, baseSalary: 22200,
    ranks: [
      { title: "Especialista de RH", mult: 1.0 },
      { title: "Gestor/a de Talento", mult: 1.45 },
      { title: "Diretor/a de Recursos Humanos", mult: 2.15 },
      { title: "Chief People Officer", mult: 3.05 }
    ]
  },
  {
    id: "neuropsicologo", category: "professional", area: "psicologia", requiredArea: "psicologia", minEdu: 5, baseSalary: 34000,
    ranks: [
      { title: "Neuropsicólogo/a Investigador/a", mult: 1.0 },
      { title: "Neuropsicólogo/a Sénior", mult: 1.38 },
      { title: "Diretor/a de Neurociências", mult: 1.88 },
      { title: "Catedrático/a de Psicologia", mult: 2.45 }
    ]
  },
  {
    id: "arquiteto", category: "professional", area: "arquitetura", requiredArea: "arquitetura", minEdu: 3, baseSalary: 22000,
    ranks: [
      { title: "Arquiteto/a Estagiário/a", mult: 1.0 },
      { title: "Arquiteto/a de Projeto", mult: 1.50 },
      { title: "Arquiteto/a Principal", mult: 2.15 },
      { title: "Sócio/a de Atelier", mult: 3.00 }
    ]
  },
  {
    id: "urbanista", category: "professional", area: "arquitetura", requiredArea: "arquitetura", minEdu: 4, baseSalary: 28000,
    ranks: [
      { title: "Urbanista", mult: 1.0 },
      { title: "Coordenador/a de Urbanismo", mult: 1.42 },
      { title: "Diretor/a de Planeamento", mult: 1.98 },
      { title: "Arquiteto/a Diretor/a", mult: 2.65 }
    ]
  },
  {
    id: "enfermeiro", category: "professional", area: "enfermagem", requiredArea: "enfermagem", minEdu: 3, baseSalary: 21600,
    ranks: [
      { title: "Enfermeiro/a", mult: 1.0 },
      { title: "Enfermeiro/a Especialista", mult: 1.34 },
      { title: "Enfermeiro/a Chefe", mult: 1.78 },
      { title: "Diretor/a de Enfermagem", mult: 2.35 }
    ]
  },
  {
    id: "gestor_hospitalar", category: "professional", area: "enfermagem", requiredArea: "enfermagem", minEdu: 4, baseSalary: 30000,
    ranks: [
      { title: "Coordenador/a de Cuidados", mult: 1.0 },
      { title: "Subdiretor/a Hospitalar", mult: 1.42 },
      { title: "Diretor/a de Unidade Clínica", mult: 1.95 },
      { title: "Administrador/a Hospitalar", mult: 2.60 }
    ]
  },
  {
    id: "jornalista", category: "professional", area: "comunicacao", requiredArea: "comunicacao", minEdu: 3, baseSalary: 18600,
    ranks: [
      { title: "Jornalista Júnior", mult: 1.0 },
      { title: "Jornalista Sénior", mult: 1.45 },
      { title: "Editor/a Executivo/a", mult: 2.02 },
      { title: "Diretor/a de Informação", mult: 2.80 }
    ]
  },
  {
    id: "marketing", category: "professional", area: "comunicacao", requiredArea: "comunicacao", minEdu: 3, baseSalary: 21600,
    ranks: [
      { title: "Especialista de Marketing", mult: 1.0 },
      { title: "Gestor/a de Marca", mult: 1.50 },
      { title: "Diretor/a de Marketing", mult: 2.25 },
      { title: "CMO", mult: 3.30 }
    ]
  },
  {
    id: "professor", category: "professional", area: "educacao", requiredArea: "educacao", minEdu: 3, baseSalary: 21600,
    ranks: [
      { title: "Professor/a", mult: 1.0 },
      { title: "Professor/a Titular", mult: 1.32 },
      { title: "Coordenador/a Pedagógico/a", mult: 1.70 },
      { title: "Diretor/a Escolar", mult: 2.22 }
    ]
  },
  {
    id: "catedratico", category: "professional", area: "educacao", requiredArea: "educacao", minEdu: 5, baseSalary: 38000,
    ranks: [
      { title: "Investigador/a Académico/a", mult: 1.0 },
      { title: "Professor/a Auxiliar", mult: 1.32 },
      { title: "Professor/a Associado/a", mult: 1.76 },
      { title: "Professor/a Catedrático/a", mult: 2.32 }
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
          const name = generateName(targetSex);
          const surname = randomFrom(sampleSurnames);
          const age = clamp(game.player.age + randomNumber(-4, 4), 18, 70);
          const person = createFamilyMember({
            name,
            surname,
            relation: "Amigo/a",
            age,
            sex: targetSex,
            maritalStatus: "Solteiro/a",
            relationship: randomNumber(65, 85)
          });
          game.family.push(person);
          game.player.happiness = clamp(game.player.happiness + 6);
          addEvent(`Conheceste ${name} ${surname} num café e ficaram amigos! ☕`, "positive");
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

const BUSINESS_TYPES = [
  { id: "dealership", icon: "🚘", label: "Stand de Automóveis & Motas", minInv: 55000, baseYield: 0.28, risk: 0.19, salaryMult: 1.15, desc: "Compra e venda de carros e motas, preços, garantias, retomas e financiamento." },
  { id: "cafe", icon: "☕", label: "Cafetaria & Pastelaria", minInv: 12000, baseYield: 0.25, risk: 0.14, salaryMult: 0.90, desc: "Fluxo diário estável de clientes, ementa própria, stock fresco e catering." },
  { id: "restaurant", icon: "🍽️", label: "Restaurante & Bar", minInv: 28000, baseYield: 0.27, risk: 0.21, salaryMult: 0.96, desc: "Carta gastronómica, fornecedores frescos, reservas de grupos e eventos privados." },
  { id: "retail", icon: "🛒", label: "Loja & Mini-Mercado", minInv: 18000, baseYield: 0.24, risk: 0.15, salaryMult: 0.92, desc: "Gestão de fornecedores, prateleiras, margens e vendas locais." },
  { id: "gym_biz", icon: "💪", label: "Ginásio & Bem-estar", minInv: 35000, baseYield: 0.26, risk: 0.15, salaryMult: 1.02, desc: "Serviços de fitness sem stock: planos, modalidades, mensalidades e personal training." },
  { id: "tech_saas", icon: "💻", label: "Startup Tech / Software", minInv: 40000, baseYield: 0.35, risk: 0.27, salaryMult: 1.38, desc: "Produtos digitais sem stock: licenças SaaS, SLA e contratos empresariais B2B." },
  { id: "ecommerce", icon: "🛍️", label: "Marca de Moda & E-Commerce", minInv: 14000, baseYield: 0.30, risk: 0.22, salaryMult: 1.00, desc: "Coleções próprias, stock em armazém, devoluções e encomendas online." },
  { id: "logistics", icon: "🚚", label: "Logística & Transportes", minInv: 48000, baseYield: 0.28, risk: 0.17, salaryMult: 1.12, desc: "Transporte terrestre, frete aéreo, carga marítima e entregas urgentes de helicóptero." },
  { id: "agency", icon: "🎬", label: "Agência Criativa & Mídia", minInv: 16000, baseYield: 0.29, risk: 0.19, salaryMult: 1.12, desc: "Serviços criativos sem stock: campanhas, vídeo 4K, honorários e marcas." },
  { id: "hotel", icon: "🏨", label: "Hotel Boutique & Turismo", minInv: 95000, baseYield: 0.28, risk: 0.18, salaryMult: 1.04, desc: "Hotelaria sem stock: quartos, suítes, tarifas, experiências VIP e reservas." },
  { id: "realestate", icon: "🏗️", label: "Construtora & Imobiliária", minInv: 110000, baseYield: 0.31, risk: 0.22, salaryMult: 1.24, desc: "Projetos e mediação sem stock: obras, empreendimentos, garantias e investidores." },
  { id: "clinic", icon: "⚕️", label: "Clínica Médica Privada", minInv: 75000, baseYield: 0.29, risk: 0.12, salaryMult: 1.42, desc: "Serviços clínicos sem stock: especialidades médicas, consultas e pacotes de saúde." },
  { id: "factory", icon: "🏭", label: "Fábrica & Indústria", minInv: 135000, baseYield: 0.32, risk: 0.20, salaryMult: 1.16, desc: "Linhas de produção, matérias-primas, lotes industriais e contratos de exportação." },
  { id: "airline", icon: "✈️", label: "Companhia Aérea", minInv: 480000, baseYield: 0.31, risk: 0.23, salaryMult: 1.48, desc: "Aviação comercial e executiva sem stock: voos regionais, europeus, intercontinentais, charters VIP e carga aérea." },
  { id: "cruise", icon: "🚢", label: "Companhia de Cruzeiros", minInv: 520000, baseYield: 0.30, risk: 0.21, salaryMult: 1.32, desc: "Cruzeiros marítimos de luxo sem stock: Mediterrâneo, Caraíbas, Fiordes, voltas ao mundo e charters privados." }
];

const BUSINESS_GROUP_ICONS = ["🏛️", "👑", "🌐", "💎", "🚀", "⚡", "🦁", "🏆"];

const BUSINESS_GROUP_STRATEGIES = [
  { id: "synergy", icon: "🤝", label: "Sinergia Comercial", desc: "Desconto extra em fornecedores e mais compradores em todas as empresas.", supplyDiscount: 0.06, costCut: 0.04, buyerBoost: 1, repBonus: 2 },
  { id: "fiscal", icon: "🧾", label: "Eficiência Operacional", desc: "Redução de custos administrativos partilhados entre as empresas do grupo.", supplyDiscount: 0.03, costCut: 0.12, buyerBoost: 0, repBonus: 1 },
  { id: "prestige", icon: "👑", label: "Prestígio & Luxo", desc: "Eleva a reputação da marca do grupo e faz clientes aceitarem preços mais altos.", supplyDiscount: 0.02, costCut: 0.04, buyerBoost: 1, repBonus: 5 },
  { id: "expansion", icon: "🚀", label: "Expansão Agressiva", desc: "Atrai mais fluxo de clientes e aumenta o ritmo de negócios em todas as unidades.", supplyDiscount: 0.04, costCut: 0.03, buyerBoost: 2, repBonus: 2 }
];

const BUSINESS_OPTIONS_CATALOG = [
  { id: "marketing", icon: "📣", label: "Marketing Digital Ativo", desc: "+12% receita anual · +reputação", yieldDelta: 0.04, costAnnual: 1800 },
  { id: "online", icon: "📦", label: "Canal Digital & Reservas", desc: "+14% vendas à distância", yieldDelta: 0.045, costAnnual: 2100 },
  { id: "insurance", icon: "🛡️", label: "Seguro Operacional Extra", desc: "Reduz risco de crises e períodos difíceis", yieldDelta: -0.015, costAnnual: 1500, protectsRisk: true },
  { id: "loyalty", icon: "⭐", label: "Programa Fidelização", desc: "Estabiliza clientes e +reputação", yieldDelta: 0.025, costAnnual: 1100 },
  { id: "training", icon: "🎓", label: "Formação da Equipa", desc: "+produtividade e +qualidade", yieldDelta: 0.035, costAnnual: 1700 },
  { id: "extended", icon: "🌙", label: "Horário Alargado", desc: "+9% faturação · exige equipa", yieldDelta: 0.03, costAnnual: 1400 }
];

const BUSINESS_MARKET_TEMPLATES = [
  { name: "AutoPrime Stand & Motas", typeId: "dealership", price: 78000, staff: 4, rep: 76 },
  { name: "LuxDrive Automóveis", typeId: "dealership", price: 145000, staff: 6, rep: 82 },
  { name: "Café Central da Praça", typeId: "cafe", price: 18500, staff: 2, rep: 68 },
  { name: "Padaria & Doçaria Dourada", typeId: "cafe", price: 28000, staff: 3, rep: 74 },
  { name: "Bistrô Sabores do Mar", typeId: "restaurant", price: 42000, staff: 4, rep: 71 },
  { name: "Burger & Craft Beer House", typeId: "restaurant", price: 54000, staff: 5, rep: 76 },
  { name: "Mercado Expresso Bairro", typeId: "retail", price: 26000, staff: 3, rep: 66 },
  { name: "Super Loja TudoCasa", typeId: "retail", price: 58000, staff: 5, rep: 72 },
  { name: "IronFit Club 24h", typeId: "gym_biz", price: 52000, staff: 4, rep: 75 },
  { name: "Studio Pilates & Wellness", typeId: "gym_biz", price: 39000, staff: 3, rep: 79 },
  { name: "CloudPulse App Labs", typeId: "tech_saas", price: 68000, staff: 4, rep: 73 },
  { name: "Nexo IA Soluções", typeId: "tech_saas", price: 115000, staff: 6, rep: 80 },
  { name: "Atelier Urbano Store", typeId: "ecommerce", price: 24000, staff: 2, rep: 69 },
  { name: "Atlântico Air Lines", typeId: "airline", price: 680000, staff: 8, rep: 78 },
  { name: "Lusitânia Jet & Charter", typeId: "airline", price: 920000, staff: 10, rep: 84 },
  { name: "Horizonte Cruzeiros", typeId: "cruise", price: 740000, staff: 9, rep: 79 },
  { name: "Royal Atlantic Cruises", typeId: "cruise", price: 1150000, staff: 12, rep: 86 },
  { name: "LuxWear Collection", typeId: "ecommerce", price: 49000, staff: 4, rep: 77 },
  { name: "RápidoJá Entregas", typeId: "logistics", price: 68000, staff: 5, rep: 70 },
  { name: "TransEuropa Cargas", typeId: "logistics", price: 112000, staff: 7, rep: 74 },
  { name: "Estúdio Prisma Criativo", typeId: "agency", price: 32000, staff: 3, rep: 72 },
  { name: "Miramar Boutique Hotel", typeId: "hotel", price: 155000, staff: 6, rep: 82 },
  { name: "Alojamentos Sol & Mar", typeId: "hotel", price: 105000, staff: 4, rep: 75 },
  { name: "Horizonte Engenharia & Obras", typeId: "realestate", price: 165000, staff: 6, rep: 78 },
  { name: "Clínica Vida Plena", typeId: "clinic", price: 125000, staff: 5, rep: 84 },
  { name: "EcoPack Indústria Verde", typeId: "factory", price: 210000, staff: 8, rep: 79 }
];

const INVESTMENTS_CATALOG = {
  stocks: [
    { id: "stk_aether", ticker: "AETH", name: "Aether Tech", sector: "tech", basePrice: 145, volatility: 0.08, icon: "💻" },
    { id: "stk_lusovolt", ticker: "LVLT", name: "LusoVolt Energia", sector: "energy", basePrice: 68, volatility: 0.06, icon: "⚡" },
    { id: "stk_medvida", ticker: "MDVD", name: "MedVida Pharma", sector: "health", basePrice: 112, volatility: 0.055, icon: "🧬" },
    { id: "stk_atlantico", ticker: "ATLB", name: "Atlântico Finanças", sector: "finance", basePrice: 54, volatility: 0.065, icon: "🏦" },
    { id: "stk_velox", ticker: "VLOX", name: "Velox Mobilidade EV", sector: "auto", basePrice: 89, volatility: 0.09, icon: "🚘" },
    { id: "stk_globalmart", ticker: "GLBM", name: "GlobalMart Retalho", sector: "retail", basePrice: 42, volatility: 0.05, icon: "🛒" }
  ],
  nfts: [
    { id: "nft_pixelkings", ticker: "PXKG", name: "Pixel Kings Club", sector: "nft", basePrice: 320, volatility: 0.16, icon: "👑" },
    { id: "nft_cybercats", ticker: "CYCT", name: "Cyber Cats #01", sector: "nft", basePrice: 185, volatility: 0.18, icon: "🐱" },
    { id: "nft_astronauts", ticker: "ASTR", name: "Astro Legends", sector: "nft", basePrice: 540, volatility: 0.15, icon: "🧑‍🚀" },
    { id: "nft_artblocks", ticker: "ARTB", name: "GeoArt Edition", sector: "nft", basePrice: 140, volatility: 0.14, icon: "🎨" },
    { id: "nft_metaland", ticker: "META", name: "MetaLand Lote VIP", sector: "nft", basePrice: 880, volatility: 0.17, icon: "🌐" }
  ],
  cryptos: [
    { id: "cry_btc", ticker: "BTC", name: "Bitcoin", sector: "crypto", basePrice: 48000, volatility: 0.12, icon: "₿" },
    { id: "cry_eth", ticker: "ETH", name: "Ethereum", sector: "crypto", basePrice: 2650, volatility: 0.13, icon: "♦️" },
    { id: "cry_sol", ticker: "SOL", name: "Solana", sector: "crypto", basePrice: 135, volatility: 0.17, icon: "☀️" },
    { id: "cry_str", ticker: "STR", name: "StarCoin", sector: "crypto", basePrice: 18, volatility: 0.21, icon: "⭐" },
    { id: "cry_doge", ticker: "DOGE", name: "DogeMoon", sector: "crypto", basePrice: 0.25, volatility: 0.24, icon: "🐕" }
  ]
};

const WORLD_MARKET_EVENTS = [
  {
    id: "ai_boom",
    title: "Avanço global em Inteligência Artificial impulsiona tecnologia",
    tone: "positive",
    newsCategory: "📈 Economia",
    impacts: { tech: 0.14, crypto: 0.08, auto: 0.06, nft: 0.04 }
  },
  {
    id: "inflation_shock",
    title: "Subida da inflação e dos juros abala bolsas e consumo",
    tone: "negative",
    newsCategory: "📉 Mercados",
    impacts: { tech: -0.09, retail: -0.08, finance: 0.05, crypto: -0.10, nft: -0.12 }
  },
  {
    id: "crypto_etf",
    title: "Aprovação de fundos institucionais atrai biliões para Criptomoedas",
    tone: "positive",
    newsCategory: "🪙 Cripto",
    impacts: { crypto: 0.20, nft: 0.11, finance: 0.04 }
  },
  {
    id: "crypto_hack",
    title: "Ataque informático a grande corretora provoca queda nas Criptos",
    tone: "negative",
    newsCategory: "🚨 Cripto",
    impacts: { crypto: -0.18, nft: -0.14, tech: -0.04 }
  },
  {
    id: "nft_mania",
    title: "Leilão digital milionário reacende febre global dos NFTs",
    tone: "positive",
    newsCategory: "🖼️ Cultura",
    impacts: { nft: 0.24, crypto: 0.07 }
  },
  {
    id: "nft_crash",
    title: "Arrefecimento especulativo derruba mercado de coleções NFT",
    tone: "negative",
    newsCategory: "📉 Digital",
    impacts: { nft: -0.22, crypto: -0.05 }
  },
  {
    id: "green_accord",
    title: "Acordo climático mundial acelera energias limpas e carros elétricos",
    tone: "positive",
    newsCategory: "🌍 Mundo",
    impacts: { energy: 0.15, auto: 0.14, tech: 0.04 }
  },
  {
    id: "biotech_breakthrough",
    title: "Descoberta médica histórica valoriza farmacêuticas em todo o mundo",
    tone: "positive",
    newsCategory: "🔬 Ciência",
    impacts: { health: 0.16, tech: 0.03 }
  },
  {
    id: "global_growth",
    title: "Crescimento económico acima do previsto anima investidores globais",
    tone: "positive",
    newsCategory: "📈 Economia",
    impacts: { tech: 0.06, energy: 0.05, health: 0.05, finance: 0.07, auto: 0.06, retail: 0.08, crypto: 0.06 }
  },
  {
    id: "supply_crisis",
    title: "Crise nas rotas marítimas pressiona retalho e indústria automóvel",
    tone: "negative",
    newsCategory: "🌍 Mundo",
    impacts: { retail: -0.10, auto: -0.09, energy: 0.06 }
  }
];

const REALISTIC_PROPERTY_MEDIA = {
  micro:         { src: "src/assets/images/properties/house_micro.jpg", objPos: "50% 50%", scale: "1.0" },
  studio:        { src: "src/assets/images/properties/house_studio.jpg", objPos: "50% 50%", scale: "1.0" },
  loft:          { src: "src/assets/images/properties/house_loft.jpg", objPos: "50% 50%", scale: "1.0" },
  apartment:     { src: "src/assets/images/properties/house_apartment.jpg", objPos: "50% 50%", scale: "1.0" },
  apartment_t2:  { src: "src/assets/images/properties/house_apartment_lux.jpg", objPos: "50% 50%", scale: "1.0" },
  apartment_lux: { src: "src/assets/images/properties/house_duplex.jpg", objPos: "50% 45%", scale: "1.0" },
  duplex:        { src: "src/assets/images/properties/custom_modern_solar_pool.jpg", objPos: "50% 50%", scale: "1.0" },
  penthouse:     { src: "src/assets/images/properties/house_penthouse.jpg", objPos: "50% 50%", scale: "1.0" },
  townhouse:     { src: "src/assets/images/properties/house_townhouse.jpg", objPos: "50% 50%", scale: "1.0" },
  cottage:       { src: "src/assets/images/properties/house_cottage.jpg", objPos: "50% 50%", scale: "1.0" },
  house:         { src: "src/assets/images/properties/house_detached.jpg", objPos: "50% 50%", scale: "1.0" },
  villa:         { src: "src/assets/images/properties/house_villa.jpg", objPos: "50% 50%", scale: "1.0" },
  mansion:       { src: "src/assets/images/properties/house_mansion.jpg", objPos: "50% 50%", scale: "1.0" },
  palace:        { src: "src/assets/images/properties/house_palace.jpg", objPos: "50% 45%", scale: "1.0" },
  land_urban:    { src: "src/assets/images/land/land_urban.jpg", objPos: "50% 50%", scale: "1.0" },
  land_rural:    { src: "src/assets/images/land/land_rural.jpg", objPos: "50% 50%", scale: "1.0" },
  land_coastal:  { src: "src/assets/images/land/land_coastal.jpg", objPos: "50% 50%", scale: "1.0" }
};

const REALISTIC_VEHICLE_MEDIA = {
  car: {
    dacia_sandero:    { src: "src/assets/images/vehicles/car_dacia_sandero.jpg", filter: "none" },
    peugeot_208:      { src: "src/assets/images/vehicles/car_peugeot_208.jpg", filter: "none" },
    opel_corsa:       { src: "src/assets/images/vehicles/car_opel_corsa.jpg", filter: "none" },
    seat_ibiza:       { src: "src/assets/images/vehicles/car_seat_ibiza.jpg", filter: "none" },
    citroen_c3:       { src: "src/assets/images/vehicles/car_citroen_c3.jpg", filter: "none" },
    ford_fiesta:      { src: "src/assets/images/vehicles/car_ford_fiesta.jpg", filter: "none" },
    hyundai_i20:      { src: "src/assets/images/vehicles/car_hyundai_i20.jpg", filter: "none" },
    nissan_qashqai:   { src: "src/assets/images/vehicles/car_nissan_qashqai.jpg", filter: "none" },
    skoda_octavia:    { src: "src/assets/images/vehicles/car_skoda_octavia.jpg", filter: "none" },
    honda_civic:      { src: "src/assets/images/vehicles/car_honda_civic.jpg", filter: "none" },
    toyota_corolla:   { src: "src/assets/images/vehicles/car_toyota_corolla.jpg", filter: "none" },
    mazda_mx5:        { src: "src/assets/images/vehicles/car_mazda_mx5.jpg", filter: "none" },
    mini_cooper:      { src: "src/assets/images/vehicles/car_mini_cooper.jpg", filter: "none" },
    ford_mustang:     { src: "src/assets/images/vehicles/car_ford_mustang.jpg", filter: "none" },
    jeep_wrangler:    { src: "src/assets/images/vehicles/car_jeep_wrangler.jpg", filter: "none" },
    ford_raptor:      { src: "src/assets/images/vehicles/car_ford_raptor.jpg", filter: "none" },
    volvo_xc90:       { src: "src/assets/images/vehicles/car_volvo_xc90.jpg", filter: "none" },
    porsche_taycan:   { src: "src/assets/images/vehicles/car_porsche_taycan.jpg", filter: "none" },
    bmw_m4:           { src: "src/assets/images/vehicles/car_bmw_m4.jpg", filter: "none" },
    mercedes_g63:     { src: "src/assets/images/vehicles/car_mercedes_g63.jpg", filter: "none" },
    audi_r8:          { src: "src/assets/images/vehicles/car_audi_r8.jpg", filter: "none" },
    alfa_giulia:      { src: "src/assets/images/vehicles/car_alfa_giulia.jpg", filter: "none" },
    nissan_gtr:       { src: "src/assets/images/vehicles/car_nissan_gtr.jpg", filter: "none" },
    corvette_c8:      { src: "src/assets/images/vehicles/car_corvette_c8.jpg", filter: "none" },
    aston_vantage:    { src: "src/assets/images/vehicles/car_aston_vantage.jpg", filter: "none" },
    bentley_gt:       { src: "src/assets/images/vehicles/car_bentley_gt.jpg", filter: "none" },
    maserati_mc20:    { src: "src/assets/images/vehicles/car_maserati_mc20.jpg", filter: "none" },
    lambo_huracan:    { src: "src/assets/images/vehicles/car_lambo_huracan.jpg", filter: "none" },
    lambo_aventador:  { src: "src/assets/images/vehicles/car_lambo_aventador.jpg", filter: "none" },
    lambo_urus:       { src: "src/assets/images/vehicles/car_lambo_urus.jpg", filter: "none" },
    mclaren_720s:     { src: "src/assets/images/vehicles/car_mclaren_720s.jpg", filter: "none" },
    ferrari_sf90:     { src: "src/assets/images/vehicles/car_ferrari_sf90.jpg", filter: "none" },
    ferrari_812:      { src: "src/assets/images/vehicles/car_ferrari_812.jpg", filter: "none" },
    bugatti_chiron:   { src: "src/assets/images/vehicles/car_bugatti_chiron.jpg", filter: "none" },
    pagani_huayra:    { src: "src/assets/images/vehicles/car_pagani_huayra.jpg", filter: "none" },
    koenigsegg_jesko: { src: "src/assets/images/vehicles/car_koenigsegg_jesko.jpg", filter: "none" },
    toyota_yaris:     { src: "src/assets/images/vehicles/car_toyota_yaris.jpg", filter: "none" },
    fiat_500:         { src: "src/assets/images/vehicles/car_fiat_500.jpg", filter: "none" },
    renault_clio:     { src: "src/assets/images/vehicles/car_renault_clio.jpg", filter: "none" },
    vw_golf_gti:      { src: "src/assets/images/vehicles/car_vw_golf_gti.jpg", filter: "none" },
    tesla_model3:     { src: "src/assets/images/vehicles/car_tesla_model3.jpg", filter: "none" },
    bmw_3series:      { src: "src/assets/images/vehicles/car_bmw_3series.jpg", filter: "none" },
    audi_q7:          { src: "src/assets/images/vehicles/car_audi_q7.jpg", filter: "none" },
    mercedes_eclass:  { src: "src/assets/images/vehicles/car_mercedes_eclass.jpg", filter: "none" },
    porsche_911:      { src: "src/assets/images/vehicles/car_porsche_911.jpg", filter: "none" },
    range_rover:      { src: "src/assets/images/vehicles/car_range_rover.jpg", filter: "none" },
    ferrari_f8:       { src: "src/assets/images/vehicles/car_ferrari_f8.jpg", filter: "none" },
    rolls_phantom:    { src: "src/assets/images/vehicles/car_rolls_phantom.jpg", filter: "none" },
    limo_stretch:     { src: "src/assets/images/limo_stretch_1796126238552.jpg", filter: "none" },
    limo_pullman:     { src: "src/assets/images/limo_stretch_1796126238552.jpg", filter: "contrast(1.06) brightness(0.95)" },
    maybach_s680:     { src: "src/assets/images/maybach_s680_1796126241892.jpg", filter: "none" },
    // Compatibilidade com saves antigos
    hatch:        { src: "src/assets/images/vehicles/car_toyota_yaris.jpg", filter: "none" },
    compact:      { src: "src/assets/images/vehicles/car_fiat_500.jpg", filter: "none" },
    sport_hatch:  { src: "src/assets/images/vehicles/car_vw_golf_gti.jpg", filter: "none" },
    ev_sedan:     { src: "src/assets/images/vehicles/car_tesla_model3.jpg", filter: "none" },
    sedan:        { src: "src/assets/images/vehicles/car_bmw_3series.jpg", filter: "none" },
    suv:          { src: "src/assets/images/vehicles/car_audi_q7.jpg", filter: "none" },
    luxury_sedan: { src: "src/assets/images/vehicles/car_mercedes_eclass.jpg", filter: "none" },
    coupe:        { src: "src/assets/images/vehicles/car_porsche_911.jpg", filter: "none" },
    luxury_suv:   { src: "src/assets/images/vehicles/car_range_rover.jpg", filter: "none" },
    supercar:     { src: "src/assets/images/vehicles/car_ferrari_f8.jpg", filter: "none" },
    limo:         { src: "src/assets/images/limo_stretch_1796126238552.jpg", filter: "none" }
  },
  bike: {
    honda_pcx125:      { src: "src/assets/images/vehicles/bike_honda_pcx125.jpg", filter: "none" },
    yamaha_nmax125:    { src: "src/assets/images/vehicles/bike_yamaha_nmax125.jpg", filter: "none" },
    piaggio_liberty:   { src: "src/assets/images/vehicles/bike_piaggio_liberty.jpg", filter: "none" },
    kawasaki_z650:     { src: "src/assets/images/vehicles/bike_kawasaki_z650.jpg", filter: "none" },
    honda_cb650r:      { src: "src/assets/images/vehicles/bike_honda_cb650r.jpg", filter: "none" },
    triumph_t120:      { src: "src/assets/images/vehicles/bike_triumph_t120.jpg", filter: "none" },
    royalenfield_350:  { src: "src/assets/images/vehicles/bike_royalenfield_350.jpg", filter: "none" },
    suzuki_vstrom650:  { src: "src/assets/images/vehicles/bike_suzuki_vstrom650.jpg", filter: "none" },
    honda_africatwin:  { src: "src/assets/images/vehicles/bike_honda_africatwin.jpg", filter: "none" },
    ducati_panigale:   { src: "src/assets/images/vehicles/bike_ducati_panigale.jpg", filter: "none" },
    bmw_s1000rr:       { src: "src/assets/images/vehicles/bike_bmw_s1000rr.jpg", filter: "none" },
    kawasaki_h2r:      { src: "src/assets/images/vehicles/bike_kawasaki_h2r.jpg", filter: "none" },
    aprilia_rsv4:      { src: "src/assets/images/vehicles/bike_aprilia_rsv4.jpg", filter: "none" },
    mvagusta_f4:       { src: "src/assets/images/vehicles/bike_mvagusta_f4.jpg", filter: "none" },
    suzuki_hayabusa:   { src: "src/assets/images/vehicles/bike_suzuki_hayabusa.jpg", filter: "none" },
    harley_fatboy:     { src: "src/assets/images/vehicles/bike_harley_fatboy.jpg", filter: "none" },
    indian_scout:      { src: "src/assets/images/vehicles/bike_indian_scout.jpg", filter: "none" },
    ducati_diavel:     { src: "src/assets/images/vehicles/bike_ducati_diavel.jpg", filter: "none" },
    yamaha_aerox:      { src: "src/assets/images/vehicles/bike_yamaha_aerox.jpg", filter: "none" },
    vespa_primavera:   { src: "src/assets/images/vehicles/bike_vespa_primavera.jpg", filter: "none" },
    honda_cbr125:      { src: "src/assets/images/vehicles/bike_honda_cbr125.jpg", filter: "none" },
    ktm_duke125:       { src: "src/assets/images/vehicles/bike_ktm_duke125.jpg", filter: "none" },
    kawasaki_ninja400: { src: "src/assets/images/vehicles/bike_kawasaki_ninja400.jpg", filter: "none" },
    yamaha_mt07:       { src: "src/assets/images/vehicles/bike_yamaha_mt07.jpg", filter: "none" },
    harley_iron883:    { src: "src/assets/images/vehicles/bike_harley_iron883.jpg", filter: "none" },
    ducati_monster:    { src: "src/assets/images/vehicles/bike_ducati_monster.jpg", filter: "none" },
    bmw_r1250gs:       { src: "src/assets/images/vehicles/bike_bmw_r1250gs.jpg", filter: "none" },
    yamaha_r1:         { src: "src/assets/images/vehicles/bike_yamaha_r1.jpg", filter: "none" },
    // Compatibilidade com saves antigos
    scooter:       { src: "src/assets/images/vehicles/bike_yamaha_aerox.jpg", filter: "none" },
    retro_scooter: { src: "src/assets/images/vehicles/bike_vespa_primavera.jpg", filter: "none" },
    sport_125:     { src: "src/assets/images/vehicles/bike_honda_cbr125.jpg", filter: "none" },
    naked_125:     { src: "src/assets/images/vehicles/bike_ktm_duke125.jpg", filter: "none" },
    sport_mid:     { src: "src/assets/images/vehicles/bike_kawasaki_ninja400.jpg", filter: "none" },
    cruiser:       { src: "src/assets/images/vehicles/bike_harley_iron883.jpg", filter: "none" },
    naked:         { src: "src/assets/images/vehicles/bike_ducati_monster.jpg", filter: "none" },
    adventure:     { src: "src/assets/images/vehicles/bike_bmw_r1250gs.jpg", filter: "none" },
    superbike:     { src: "src/assets/images/vehicles/bike_yamaha_r1.jpg", filter: "none" }
  },
  plane: {
    plane_prop: { src: "src/assets/images/jet_private_1796126241825.jpg", filter: "hue-rotate(140deg) saturate(1.1)" },
    jet_light:  { src: "src/assets/images/jet_private_1796126241825.jpg", filter: "none" },
    jet_heavy:  { src: "src/assets/images/jet_private_1796126241825.jpg", filter: "contrast(1.06) brightness(0.98)" }
  },
  helicopter: {
    heli_light: { src: "src/assets/images/heli_exec_1796126241041.jpg", filter: "hue-rotate(195deg) saturate(1.15) brightness(1.05)" },
    heli_exec:  { src: "src/assets/images/heli_exec_1796126241041.jpg", filter: "none" },
    heli_vip:   { src: "src/assets/images/heli_exec_1796126241041.jpg", filter: "contrast(1.08) sepia(0.12)" }
  },
  boat: {
    boat_sport:      { src: "src/assets/images/boat_superyacht_1796126242501.jpg", filter: "brightness(1.05) saturate(1.12)" },
    boat_sail:       { src: "src/assets/images/boat_sail_1796126243001.jpg", filter: "none" },
    boat_yacht:      { src: "src/assets/images/boat_superyacht_1796126242501.jpg", filter: "none" },
    boat_superyacht: { src: "src/assets/images/boat_superyacht_1796126242501.jpg", filter: "contrast(1.06) saturate(1.06)" },
    boat_mega:       { src: "src/assets/images/boat_superyacht_1796126242501.jpg", filter: "contrast(1.1) brightness(0.96)" }
  }
};

const SECONDARY_SCHOOL_AREAS = [
  { id: "ciencias", name: "Ciências e Tecnologias", subjects: ["Matemática A", "Física e Química A", "Biologia e Geologia", "Português", "Inglês"] },
  { id: "economia", name: "Ciências Socioeconómicas", subjects: ["Economia A", "Matemática A", "Geografia A", "História B", "Português"] },
  { id: "humanidades", name: "Línguas e Humanidades", subjects: ["História A", "Literatura Portuguesa", "Geografia A", "Filosofia", "MACS"] },
  { id: "artes", name: "Artes Visuais", subjects: ["Desenho A", "Geometria Descritiva A", "História da Cultura e das Artes", "Português", "Oficina de Multimédia"] }
];

const SCHOOL_SUBJECTS_BY_AREA = {
  basic: ["Língua Portuguesa", "Matemática", "Estudo do Meio / Ciências", "História e Geografia", "Educação Física", "Inglês"],
  medicina: ["Anatomia Humana", "Fisiologia Clínica", "Farmacologia", "Patologia Médica", "Semiótica e Urgências"],
  direito: ["Direito Constitucional", "Direito Penal", "Direito Civil", "Direito Empresarial", "Processo Judicial"],
  tecnologia: ["Algoritmos & Estruturas de Dados", "Sistemas Distribuídos", "Inteligência Artificial", "Cibersegurança", "Engenharia de Software"],
  engenharia: ["Mecânica dos Materiais", "Cálculo Avançado", "Termodinâmica", "Estruturas e Pontes", "Automação Industrial"],
  gestao: ["Finanças Corporativas", "Estratégia Empresarial", "Macroeconomia", "Contabilidade de Gestão", "Mercados Financeiros"],
  psicologia: ["Psicologia Clínica", "Neurociência Cognitiva", "Psicopatologia", "Psicologia Social", "Avaliação Psicológica"],
  arquitetura: ["Projeto de Arquitetura", "Urbanismo Contemporâneo", "História da Arquitetura", "Construção Sustentável", "Desenho Técnico"],
  enfermagem: ["Enfermagem Médico-Cirúrgica", "Cuidados Intensivos", "Saúde Materno-Infantil", "Farmacologia Aplicada", "Ética Clínica"],
  comunicacao: ["Jornalismo Digital", "Estratégia de Marca", "Comunicação Pública", "Produção Audiovisual", "Marketing Estratégico"],
  educacao: ["Pedagogia e Didática", "Psicologia da Educação", "Currículo e Avaliação", "Gestão Escolar", "Prática Docente"]
};

const SCHOOL_PERSONALITIES = [
  "Extrovertido/a", "Tímido/a", "Carismático/a", "Exigente", "Divertido/a", "Reservado/a", "Observador/a", "Ambicioso/a"
];

const COUNTRY_IMMIGRATION_META = {
  "Portugal":       { travelCost: 480, minBank: 400,  strictness: 0.12 },
  "Espanha":        { travelCost: 520, minBank: 500,  strictness: 0.14 },
  "França":         { travelCost: 680, minBank: 700,  strictness: 0.22 },
  "Reino Unido":    { travelCost: 920, minBank: 1200, strictness: 0.34 },
  "Brasil":         { travelCost: 1150, minBank: 800, strictness: 0.20 },
  "Estados Unidos": { travelCost: 1650, minBank: 2200, strictness: 0.45 },
  "Japão":          { travelCost: 1950, minBank: 2500, strictness: 0.48 }
};

/* =========================================
   BANCO CONTEXTUAL DE MENSAGENS AUTOMÁTICAS (250+ mensagens e respostas)
   Apresentadas apenas 3–4 de cada vez consoante o contexto e intenção
========================================= */
const PHONE_CONVERSATION_BANK = {
  starters: {
    casual: {
      general: [
        "Olá! Como está a correr o teu dia hoje?",
        "Estava agora a fazer uma pausa e lembrei-me de ti. Tudo bem?",
        "Que planos tens para o resto da semana?",
        "Sobreviveste bem à correria de hoje?",
        "Estou a precisar de distrair a cabeça... o que andas a fazer?",
        "Já viste o tempo lá fora hoje? Nem apetece sair de casa.",
        "Acabei de tomar um café e pensei em mandar-te mensagem.",
        "Novidades por aí ou tudo calmo como sempre?",
        "Se pudesses estar noutro sítio agora, onde ias?",
        "Qual foi a melhor parte do teu dia até agora?",
        "Ando com uma música na cabeça desde manhã, ajuda!",
        "Hoje merecias um prémio só pela paciência 😂",
        "Combinamos um café qualquer dia destes para pôr a conversa em dia?",
        "A semana está a passar tão depressa ou sou só eu?",
        "Acabei de ver algo na rua que me lembrou logo uma conversa nossa.",
        "Dormiste bem ou passaste a noite a pensar na vida?",
        "Já jantaste ou estás sem ideias para hoje?",
        "Tenho uma fofoca leve para te contar quando puderes falar 👀",
        "Hoje apetecia-me mesmo desligar o despertador e não fazer nada.",
        "Foste treinar hoje ou ficaste no sofá em modo descanso?"
      ],
      family: [
        "Olá! Está tudo bem aí por casa?",
        "Passei só para dar um beijinho e saber como estás ❤️",
        "Já comeste bem hoje? Não te esqueças de descansar!",
        "Quando fazemos um almoço em família todos juntos?",
        "Vi uma foto antiga nossa hoje e ri-me imenso!",
        "Se precisares de alguma ajuda esta semana, diz-me logo.",
        "Como correu o teu dia hoje por aí?"
      ],
      abroad: [
        "Olá desde longe! Como estão as coisas por aí?",
        "A diferença horária não ajuda, mas queria saber como estás!",
        "Que saudades de ir aí tomar um café contigo.",
        "Como está o tempo aí hoje? Aqui está completamente diferente.",
        "Ainda te lembras das nossas saídas por aí? Tenho saudades!",
        "Quando tiver uns dias livres quero mesmo ir visitar-te.",
        "Manda novidades da nossa terra! O que tem acontecido?",
        "Estou a adaptar-me bem por cá, mas faz falta falar contigo.",
        "Vi um restaurante típico da nossa terra hoje e pensei logo em ti!",
        "Por mais longe que esteja, não me esqueço de ti ❤️"
      ],
      student: [
        "Oi! Conseguiste perceber toda a matéria da aula de hoje?",
        "Que seca aquela aula de manhã... sobreviveste?",
        "Já começaste o trabalho para entregar na próxima semana?",
        "Estava aqui a rever os apontamentos, queres comparar notas?",
        "Aquele professor hoje parecia estar com pouca paciência 😅",
        "Vais ficar pelo campus depois das aulas?",
        "Vamos estudar juntos antes do próximo teste?",
        "Alguém percebeu o exercício final ou fui só eu que me perdi?",
        "Que nota achas que vamos tirar na próxima avaliação?",
        "Hoje o intervalo passou demasiado rápido, nem deu para respirar.",
        "Apareces no convívio da turma este fim de semana?",
        "O que achaste da apresentação de hoje? Achei puxada!"
      ],
      teacher: [
        "Bom dia, professor/a! Tudo bem consigo hoje?",
        "Olá, professor/a! Desculpe incomodar, queria desejar-lhe uma ótima semana.",
        "Boa tarde, professor/a! Como está a correr o semestre?",
        "A aula de hoje foi muito interessante, fiquei mesmo a pensar no tema.",
        "Bom fim de semana, professor/a! Aproveite para descansar das correções.",
        "Professor/a, parabéns pela forma clara como conduziu o debate de hoje.",
        "Espero que esteja a ter um excelente dia! Obrigado/a pelo apoio nas aulas."
      ]
    },
    school: {
      student: [
        "Olha, tens os resumos do último módulo? Prometo pagar com um café!",
        "Queres fazer dupla comigo no próximo trabalho de grupo?",
        "Achas que vai sair aquela matéria difícil no exame?",
        "Estava a estudar para a nossa área e surgiu-me uma dúvida, podes ajudar?",
        "Qual é a disciplina que mais te está a dar dores de cabeça este ano?",
        "Bora à biblioteca estudar um bocado e depois lanchar?",
        "Se precisares de apontamentos desta semana diz, eu tirei foto a tudo.",
        "Estou a tentar organizar os horários de estudo, como fazes?",
        "Queres rever os slides de hoje comigo antes da aula prática?",
        "Acho que juntos conseguimos subir bem a média neste período!",
        "Tens dicas para decorar melhor os conceitos desta cadeira?",
        "Vamos treinar a apresentação oral um com o outro?"
      ],
      teacher: [
        "Boa tarde, professor/a! Tive uma dúvida sobre o tema da última aula, posso perguntar?",
        "Professor/a, recomenda algum livro ou artigo extra para aprofundar esta matéria?",
        "Gostei bastante da forma como explicou o último capítulo. Fez todo o sentido!",
        "Tenho-me dedicado imenso à sua disciplina, acha que estou no bom caminho?",
        "Professor/a, o próximo trabalho tem alguma orientação específica que devamos seguir?",
        "Posso passar pelo seu gabinete depois da aula para tirar umas dúvidas?",
        "Estou a adorar esta área e as suas aulas só aumentam o meu interesse!",
        "Professor/a, gostaria muito de saber a sua opinião sobre um projeto que estou a planear.",
        "A sua experiência prática na área nota-se imenso quando explica os casos reais.",
        "Consegui resolver os exercícios extras que sugeriu! Posso mostrar-lhe depois?"
      ]
    },
    work: {
      colleague: [
        "Oi! Sobreviveste à reunião de hoje de manhã? 😅",
        "Vamos tomar um café na pausa antes de voltar aos relatórios?",
        "Conseguiste fechar aquela tarefa do projeto ou precisas de uma mão?",
        "A chefia hoje anda com o ritmo acelerado... como está a correr no teu lado?",
        "Depois do expediente vais sair ou vais direto para casa?",
        "Estava aqui a rever os prazos desta semana, queres alinhar os pontos?",
        "Obrigado/a pela ajuda de ontem no trabalho, safaste-me imenso!",
        "Hoje merecíamos um almoço fora do escritório só para descomprimir.",
        "Já viste o último aviso interno da direção? O que achaste?",
        "Se quiseres dividimos a apresentação de sexta para ficar mais leve!"
      ],
      boss: [
        "Bom dia! Gostava de confirmar se o ritmo do projeto está alinhado com o que espera.",
        "Olá! Enviei a atualização das metas desta semana para a sua análise.",
        "Obrigado/a pelo feedback construtivo da última reunião, ajudou imenso!",
        "Estou disponível para assumir mais responsabilidades na equipa quando precisar.",
        "Podemos agendar 10 minutos para rever os meus objetivos deste trimestre?",
        "Tenho uma sugestão prática para otimizar os resultados do departamento!",
        "Desejo-lhe uma ótima semana! Qualquer prioridade urgente, avise-me."
      ],
      employee: [
        "Olá! Como está a correr o turno hoje na empresa?",
        "Quero agradecer pelo teu empenho esta semana, faz toda a diferença na equipa!",
        "Precisas de algum apoio ou material extra para o teu setor hoje?",
        "Vamos fazer um balanço rápido dos clientes e das vendas de hoje?",
        "Estou a pensar reorganizar algumas funções, gostava de ouvir a tua opinião!"
      ]
    },
    deep: {
      neutral: [
        "Sabes, sinto que contigo consigo falar sem filtros. Como te tens sentido ultimamente?",
        "Às vezes paro para pensar no futuro... o que mais desejas conquistar nos próximos anos?",
        "Posso fazer-te uma pergunta pessoal? O que é que realmente te faz feliz?",
        "Gosto muito da tua forma de pensar. Sentes-te realizado/a com a tua vida atual?",
        "Ultimamente tenho valorizado muito mais quem fica ao nosso lado nos momentos difíceis.",
        "Tenho uma confissão: admiro imenso a tua calma e postura perante os problemas.",
        "Sentes que as pessoas à tua volta te conhecem mesmo como és por dentro?",
        "Se pudesses mudar uma única escolha do teu passado, mudavas ou deixavas tudo igual?",
        "Há coisas que não conto a quase ninguém, mas sinto confiança em ti.",
        "Qual foi o momento que mais te marcou na vida até hoje?",
        "Às vezes o que mais precisamos é só de alguém que oiça sem julgar.",
        "O que é que procuras numa pessoa para confiares nela a 100%?",
        "Tens medo de alguma coisa no futuro ou gostas do imprevisto?",
        "O que aprendeste sobre ti próprio/a este ano que mudou a tua forma de ver as coisas?",
        "Gosto mesmo quando ficamos a conversar até tarde sobre tudo e mais alguma coisa."
      ],
      teacher: [
        "Professor/a, fora da sala de aula parece uma pessoa tão interessante... como escolheu esta profissão?",
        "Admiro muito a sua dedicação. Deve ser exigente equilibrar a vida pessoal com as aulas, não?",
        "Posso ser sincero/a? As suas palavras na última aula fizeram-me refletir bastante sobre a minha vida.",
        "Sinto que posso conversar consigo sobre assuntos mais sérios, não apenas matéria.",
        "Quando tinha a minha idade, já sabia exatamente o que queria da vida?",
        "Desculpe a curiosidade, mas o que gosta de fazer quando não está a dar aulas?",
        "Noto que tem um olhar muito atento sobre as pessoas... é raro encontrar alguém assim.",
        "Sinto uma ligação muito genuína quando conversamos, quase nos esquecemos das formalidades.",
        "Sente que as pessoas à sua volta valorizam o que realmente sente, ou espera demasiado de si?",
        "Adorava ouvi-lo/a falar sobre as suas viagens e experiências fora daqui.",
        "Às vezes sinto que somos muito parecidos na maneira como vemos o mundo."
      ]
    },
    flirt: {
      subtle: [
        "Não leves a mal, mas hoje estavas com um ar incrível 👀",
        "Por acaso já te disseram que tens um sorriso perigosamente bonito?",
        "Estou aqui a tentar concentrar-me, mas não paro de pensar na última vez que falámos...",
        "Confesso que fico sempre mais bem-disposto/a quando aparece uma notificação tua.",
        "Há algo em ti que chama a atenção sem sequer fazeres esforço.",
        "Estava a lembrar-me de ti agora... e não era só como amizade 😉",
        "Acho que temos demasiada química para ficarmos só pelas conversas normais.",
        "Se te convidasse para sairmos só os dois esta noite, aceitavas?",
        "Ficas ainda melhor quando sorris daquela maneira discreta.",
        "Aviso já: estás a tornar-te a minha pessoa favorita para conversar.",
        "Tenho de admitir... hoje dei por mim a olhar para ti mais tempo do que devia.",
        "Gosto muito do teu cheiro quando passas perto de mim 👀",
        "Acho que combinamos melhor do que estás a imaginar 😉"
      ],
      bold: [
        "Não vou disfarçar mais: sinto uma atração enorme por ti 🔥",
        "Passa-se alguma coisa entre nós e acho que ambos já reparámos.",
        "Tenho pensado em ti de formas nada inocentes... desculpa a sinceridade 😉",
        "Quando estamos perto custa-me controlar o que sinto por ti.",
        "Quero um encontro a sós contigo, sem ninguém por perto.",
        "Só queria dizer que és irresistível quando falas comigo assim.",
        "Se estiveres livre hoje à noite, podíamos deixar as desculpas de lado...",
        "Estou com vontade de te beijar desde a última vez que nos vimos.",
        "Não consigo fingir que é só amizade quando olho para ti 🔥"
      ],
      teacher_subtle: [
        "Confesso que é difícil prestar atenção à matéria quando está à frente da turma...",
        "Desculpe se parecer atrevido/a, mas tem uma elegância que não passa despercebida.",
        "Sei que é meu/minha professor/a, mas adorava conhecê-lo/a fora do ambiente escolar.",
        "O seu olhar hoje deixou-me completamente desconcentrado/a durante a aula 😉",
        "Há algo muito cativante na sua forma de falar... fico sempre à espera da próxima aula.",
        "Se nos cruzássemos num café fora da escola, aceitava pagar-lhe uma bebida?",
        "Gosto demasiado do seu sorriso quando faz uma pergunta difícil na aula.",
        "Não é só a disciplina que me faz ir às suas aulas com tanta vontade 😉"
      ],
      teacher_bold: [
        "Sei que pode ser arriscado dizer isto ao/à meu/minha professor/a, mas não consigo parar de pensar em si.",
        "Já ultrapassei há muito o respeito académico... sinto um interesse muito forte por si.",
        "Se não houvesse regras entre professor e aluno, já o/a tinha convidado para jantar há semanas.",
        "Gosto demasiado da forma como me olha quando ficamos a sós depois da aula 🔥",
        "Podemos conversar sem o título de professor/a? Quero dizer-lhe o que realmente sinto.",
        "Não me importa o que os outros pensem, eu quero mesmo estar consigo a sós.",
        "Quando ficamos no gabinete depois da aula, sinto uma tensão impossível de ignorar 🔥"
      ],
      after_positive: [
        "Gostei de ver que não fugiste ao assunto 😉 Quando repetimos esta conversa ao vivo?",
        "Esse teu sorriso na resposta já me disse tudo... estou a gostar disto.",
        "Ainda bem que sentes o mesmo! Posso continuar a provocar-te assim?",
        "Agora fiquei ainda com mais vontade de te ver hoje...",
        "Sabia que não era só impressão minha 🔥 Então quando saímos juntos?",
        "Prometes não ficar tímido/a quando estivermos frente a frente? 😉"
      ]
    },
    romantic: {
      general: [
        "Estava mesmo a pensar em ti agora... tens um efeito incrível em mim ❤️",
        "Tenho tantas saudades de te abraçar e estar contigo a sós.",
        "O meu dia fica logo perfeito só de falar contigo 😘",
        "Mal posso esperar para estarmos juntos outra vez.",
        "Gosto tanto do que estamos a construir entre nós ❤️",
        "Só queria lembrar-te que és muito especial para mim.",
        "Sonhei contigo esta noite... conta como plano para hoje? 😉",
        "A cada conversa gosto ainda mais de ti.",
        "Quando nos vemos? Já não aguento tantas saudades.",
        "És o meu pensamento favorito antes de adormecer ❤️",
        "Quero uma noite só nossa, sem relógio e sem pressas 🔥",
        "Contigo até os momentos mais simples parecem perfeitos."
      ],
      secret_teacher: [
        "Este nosso segredo deixa tudo ainda mais intenso... cuidado na próxima aula 😉",
        "Na aula finjo que não se passa nada, mas só penso em estar contigo depois ❤️",
        "Adoro quando ficamos a sós longe dos olhares de toda a gente.",
        "Valeu cada risco para chegar até aqui contigo 😘",
        "Ninguém na escola imagina o que acontece quando estamos longe do campus 🔥",
        "Promete que olhas para mim discretamente na aula de amanhã 😉"
      ]
    },
    recover: {
      general: [
        "Peço desculpa se passei dos limites há pouco. Respeito-te muito e não queria deixar mau clima.",
        "Acho que me expressei mal na última mensagem, desculpa mesmo!",
        "Prometo manter a conversa tranquila daqui para a frente. Tudo bem entre nós?",
        "Mudando de assunto... como correu o resto do teu dia?",
        "Não quero estragar a nossa ligação, podemos fazer reset a esse momento?",
        "Fui impulsivo/a há bocado, valorizo muito a tua amizade acima de tudo."
      ],
      teacher: [
        "Peço imensa desculpa, professor/a. Fui inconveniente e não volta a acontecer.",
        "Tem toda a razão, professor/a. Respeito muito a sua posição e peço desculpa pelo comentário.",
        "Voltando aos estudos: queria agradecer toda a dedicação nas suas aulas.",
        "Excedi-me na mensagem anterior e peço sinceras desculpas. Quero manter o respeito."
      ]
    }
  },
  replies: {
    casual: {
      general: [
        "Tudo ótimo por aqui! Obrigado/a por perguntares 😊 E contigo?",
        "Por acaso estava agora a descansar um pouco. Soube bem a tua mensagem!",
        "Dia cheio, mas agora já mais calmo! Temos de combinar algo em breve.",
        "Haha, é verdade! Esta semana parece que voou.",
        "Por aqui tudo tranquilo! Que bom saber notícias tuas.",
        "Estava exatamente a precisar de uma pausa e apareces tu!",
        "Por aqui tudo a andar! Conta lá o que andas a planear."
      ],
      family: [
        "Tudo bem por aqui, meu bem! Cuida-te muito por aí ❤️",
        "Que bom receber notícias tuas! Temos saudades tuas aqui em casa.",
        "Aqui está tudo em ordem! Quando puderes passa por cá para almoçarmos.",
        "Beijinho grande! Qualquer coisa que precises já sabes onde nos encontrar."
      ],
      abroad: [
        "Por cá está tudo calmo, mas sentimos muito a tua falta!",
        "Que bom receber mensagem tua daí de longe! Conta-me tudo como está a correr.",
        "Quando puderes vem visitar-nos, temos imensas saudades tuas!",
        "A distância nota-se, mas mensagens assim aquecem logo o coração.",
        "Que saudades! Aqui continuamos à espera da tua próxima visita."
      ],
      student: [
        "Nem me digas nada! Quase adormeci a meio da aula 😂",
        "Por acaso tirei bons apontamentos hoje, depois passo-te tudo!",
        "Também estou um bocado perdido/a no trabalho de grupo... vamos combinar estudar!",
        "Vamos ao bar do campus depois da aula? Preciso de café urgente.",
        "Combinado! Hoje o dia de aulas parecia infinito 😅"
      ],
      teacher: [
        "Bom dia! Tudo ótimo, obrigado/a pela atenção. Continua a aplicar-te!",
        "Agradeço a simpatia! Fico contente por ver empenho nas aulas.",
        "Obrigado/a! Desejo-te igualmente uma excelente semana de estudos.",
        "Fico satisfeito por saber que gostaste da aula. Até à próxima!"
      ]
    },
    school: {
      student: [
        "Claro! Partilho os resumos contigo, assim estudamos melhor os dois 📚",
        "Bora! Dupla feita, juntos tiramos nota máxima nisso.",
        "Esta área exige mesmo cabeça, mas contigo no grupo fica muito mais leve!",
        "Passo pela biblioteca daqui a pouco, apareces lá?",
        "Boa ideia! A estudar contigo passa muito mais depressa."
      ],
      teacher: [
        "Claro que sim! Podes enviar a dúvida por aqui ou passar pelo gabinete no final da aula.",
        "Fico muito satisfeito/a com o teu interesse. Recomendo reveres os capítulos centrais primeiro.",
        "Estás no ótimo caminho! O teu esforço nota-se claramente na participação.",
        "Aprecio muito alunos dedicados. Continua com esse foco!",
        "Excelente iniciativa! Mostra-me depois no gabinete que eu ajudo-te a rever."
      ]
    },
    work: {
      colleague: [
        "Nem me digas nada! Esse prazo está apertado, bora tomar café e alinhar tudo ☕",
        "Combinado! Trabalhar contigo torna o dia muito mais leve aqui na empresa.",
        "Por acaso já avancei a minha parte, se quiseres envio-te agora!",
        "Bora almoçar juntos hoje? Preciso mesmo de sair um pouco da secretária 😅"
      ],
      boss: [
        "Obrigado/a pela proatividade! Tenho reparado bastante no teu empenho recente.",
        "Ótimo ponto. Passa pelo meu gabinete logo à tarde para alinharmos prioridades.",
        "Fico satisfeito/a com essa postura. Continua assim que o reconhecimento chega!",
        "Recebido e registado! É bom poder contar contigo para os prazos importantes."
      ],
      employee: [
        "Tudo a correr bem por aqui! Obrigado/a por acompanhares de perto a equipa 👏",
        "Agradeço muito a confiança! Estou a dar o máximo para aumentar os resultados.",
        "Por acaso tinha uma ideia para melhorar o atendimento aos clientes hoje!",
        "É ótimo trabalhar numa empresa onde a gerência ouve a equipa!"
      ]
    },
    deep: {
      warm: [
        "Adoro conversar assim contigo... sinto que nos entendemos mesmo bem.",
        "Sabes que também confio imenso em ti? É raro encontrar alguém que ouça assim.",
        "Fizeste-me pensar bastante com isso... obrigado/a pela sinceridade.",
        "Sinto-me muito à vontade para desabafar contigo. Fazes-me bem.",
        "Não costumo abrir-me assim facilmente, mas contigo é natural."
      ],
      teacher_warm: [
        "Confesso que não costumo falar de coisas tão pessoais com alunos... mas é fácil conversar contigo.",
        "Tens uma maturidade muito acima da média. Aprecio bastante as nossas conversas.",
        "Fora da sala de aula também sou uma pessoa normal, sabes? Soube bem esta pausa para falar contigo.",
        "Admiro a forma como observas as pessoas. Sinto uma confiança especial em ti.",
        "É raro ter uma conversa tão genuína por aqui... obrigado/a por perguntares."
      ]
    },
    flirt: {
      liked_peer: [
        "Haha, confesso que me deixaste corado/a com essa mensagem 😳😉",
        "Não sabia que tinhas esse lado tão atrevido... mas gostei bastante!",
        "Olha que eu também já andava a reparar em ti há algum tempo ❤️",
        "Se me convidares com esse jeitinho todo, claro que aceito sair contigo!",
        "Estava à espera que tomasses iniciativa 😉",
        "Acho que temos mesmo de marcar alguma coisa só os dois esta semana 🔥"
      ],
      guarded_peer: [
        "Eita, apanhaste-me de surpresa! Não sei bem o que dizer 😅",
        "Acho melhor irmos com calma... ainda nos estamos a conhecer melhor.",
        "Foste direto/a! Agradeço o elogio, mas precisa de tempo.",
        "Hmm... vamos conversando primeiro e logo vemos onde isto vai dar 😉"
      ],
      disliked_peer: [
        "Olha, prefiro manter só amizade entre nós, desculpa se pareci outra coisa.",
        "Acho que estás a confundir simpatia com outra coisa... prefiro travar por aqui.",
        "Não sinto esse tipo de atração por ti, desculpa a frontalidade."
      ],
      liked_teacher: [
        "Sabes que isto é proibido entre professor e aluno... mas confesso que me fazes sorrir como há muito ninguém fazia 😉",
        "Não devia responder a isto desta forma... mas também sinto essa tensão quando ficamos perto.",
        "Foste muito audaz. Se mantivermos discrição total, talvez aceitasse esse café fora do campus...",
        "Estou a tentar manter a postura profissional, mas estás a dificultar-me muito a tarefa ❤️",
        "Admito que já tinha reparado na forma como olhas para mim... tem juízo, sim? 🔥"
      ],
      guarded_teacher: [
        "Tem cuidado com o que escreves... sou teu/tua professor/a. Mesmo assim, confesso que não fiquei indiferente.",
        "É uma mensagem arriscada. Agradeço a simpatia, mas temos de ser muito prudentes.",
        "Não devíamos levar a conversa para esse lado... pelo menos por enquanto.",
        "Lisonjeia-me ouvir isso, mas primeiro tens de respeitar os limites académicos."
      ],
      disliked_teacher: [
        "Isso é completamente inapropriado. Sou teu/tua professor/a, mantém o respeito profissional.",
        "Por favor, não voltes a enviar esse tipo de mensagem. Vamos limitar-nos estritamente às aulas.",
        "Estiveste muito mal agora. Pensa bem no que escreves antes de enviar.",
        "Não vou tolerar insinuações dessas. Mantém a distância."
      ]
    },
    romantic: {
      warm: [
        "Também não paro de pensar em ti ❤️ Quando nos vemos a sós?",
        "Adoro receber mensagens tuas assim... derretes-me todo/a 😘",
        "Mal posso esperar por estar contigo! Tenho tantas saudades ❤️",
        "És incrível... fico a sorrir para o ecrã sempre que me escreves.",
        "Vem ter comigo hoje à noite... quero estar nos teus braços 🔥"
      ],
      secret_teacher: [
        "Shhh... na próxima aula disfarça bem, sim? 😉 Mal posso esperar por mais tarde ❤️",
        "Esta nossa ligação secreta deixa-me completamente louco/a por ti 😘",
        "Também contei os minutos até sairmos do campus para estarmos juntos.",
        "Quando fecho a porta do gabinete só penso em beijar-te longe de todos 🔥"
      ]
    },
    recover: {
      accepted: [
        "Tudo bem, assunto arrumado. Agradeço a maturidade de pedires desculpa.",
        "Fica tranquilo/a, seguimos normalmente. Obrigado/a pela compreensão."
      ],
      teacher_accepted: [
        "Aceito o pedido de desculpas. Vamos manter o foco académico e o respeito mútuo.",
        "Está tudo bem, valorizo que tenhas reconhecido o excesso. Seguimos em frente."
      ]
    }
  }
};

const WORK_BOSS_TITLES = [
  "Chefe de Equipa",
  "Coordenador/a de Setor",
  "Supervisor/a Sénior",
  "Diretor/a de Departamento",
  "Diretor/a-Geral"
];

const WORK_COLLEAGUE_ROLES_BY_AREA = {
  medicina: ["Médico/a Interno/a", "Médico/a Especialista", "Enfermeiro/a de Turno", "Técnico/a de Diagnóstico"],
  direito: ["Advogado/a Associado/a", "Jurista Sénior", "Solicitador/a", "Consultor/a Jurídico/a"],
  tecnologia: ["Developer Full-Stack", "Engenheiro/a DevOps", "QA Lead", "Designer de Produto"],
  engenharia: ["Engenheiro/a de Projeto", "Especialista Técnico/a", "Gestor/a de Obra", "Analista Estrutural"],
  gestao: ["Analista Financeiro/a", "Gestor/a de Conta", "Consultor/a Estratégico/a", "Controller"],
  psicologia: ["Psicólogo/a Clínico/a", "Terapeuta Ocupacional", "Investigador/a Social", "Conselheiro/a"],
  arquitetura: ["Arquiteto/a Projetista", "Desenhador/a CAD", "Urbanista", "Designer de Interiores"],
  enfermagem: ["Enfermeiro/a Geral", "Enfermeiro/a Especialista", "Técnico/a Auxiliar", "Coordenador/a de Ala"],
  comunicacao: ["Redator/a Criativo/a", "Gestor/a de Redes", "Produtor/a Audiovisual", "Assessor/a de Imprensa"],
  educacao: ["Docente Adjunto/a", "Orientador/a Escolar", "Investigador/a Pedagógico/a", "Tutor/a"],
  retalho: ["Operador/a de Caixa", "Repositor/a", "Atendedor/a de Balcão", "Assistente de Loja"],
  restauracao: ["Empregado/a de Mesa", "Barista", "Ajudante de Cozinha", "Subchefe de Sala"],
  logistica: ["Operador/a de Armazém", "Motorista", "Despachante", "Planificador/a de Rotas"],
  construcao: ["Técnico/a de Obra", "Eletricista", "Canalizador/a", "Mestre de Obras"]
};

const BUSINESS_STAFF_ROLES = [
  { id: "staff", label: "Funcionário/a", icon: "👷", rank: 1, baseSalary: 12600, prodBonus: 0.018, repBonus: 0, riskCut: 0, promoteTo: "supervisor" },
  { id: "secretary", label: "Secretário/a", icon: "🗂️", rank: 2, baseSalary: 15600, prodBonus: 0.030, repBonus: 2, riskCut: 0.14, promoteTo: "submanager" },
  { id: "supervisor", label: "Chefe de Turno", icon: "📋", rank: 3, baseSalary: 19200, prodBonus: 0.038, repBonus: 2, riskCut: 0.04, promoteTo: "submanager" },
  { id: "submanager", label: "Subgerente", icon: "💼", rank: 4, baseSalary: 24600, prodBonus: 0.052, repBonus: 3, riskCut: 0.08, promoteTo: "manager" },
  { id: "manager", label: "Gerente", icon: "👔", rank: 5, baseSalary: 32400, prodBonus: 0.072, repBonus: 5, riskCut: 0.12, promoteTo: null }
];

const VIP_ARCHETYPES = [
  { id: "vip_football", icon: "⚽", title: "Estrela do Futebol", sector: "Desporto", fame: 92, wealth: 42000000, perk: "fame", bio: "Ídolo internacional com contratos milionários e milhões de seguidores." },
  { id: "vip_tech_ceo", icon: "🚀", title: "CEO Bilionário/a Tech", sector: "Tecnologia", fame: 84, wealth: 380000000, perk: "invest", bio: "Fundador/a de unicórnio tecnológico e investidor/a em startups globais." },
  { id: "vip_singer", icon: "🎤", title: "Estrela Pop Multi-Platina", sector: "Música", fame: 95, wealth: 28000000, perk: "fame", bio: "Esgota estádios em todo o mundo e lidera as paradas musicais." },
  { id: "vip_director", icon: "🎬", title: "Realizador/a de Cinema", sector: "Cinema", fame: 82, wealth: 18500000, perk: "fame", bio: "Vencedor/a de prémios internacionais e habitué de festivais exclusivos." },
  { id: "vip_model", icon: "👗", title: "Supermodelo Internacional", sector: "Moda", fame: 88, wealth: 14000000, perk: "social", bio: "Rosto das maiores casas de alta-costura em Paris, Milão e Nova Iorque." },
  { id: "vip_f1", icon: "🏎️", title: "Piloto de Fórmula 1", sector: "Automobilismo", fame: 89, wealth: 34000000, perk: "biz", bio: "Apaixonado/a por supercarros, velocidade e negócios de luxo." },
  { id: "vip_banker", icon: "🏦", title: "Magnata da Banca & Imobiliário", sector: "Finanças", fame: 70, wealth: 210000000, perk: "invest", bio: "Controla fundos imobiliários e investimentos de alto rendimento." },
  { id: "vip_socialite", icon: "🍾", title: "Herdeiro/a & Socialite", sector: "Alta Sociedade", fame: 78, wealth: 95000000, perk: "social", bio: "Organiza festas privadas em iates, galas de caridade e eventos exclusivos." },
  { id: "vip_actor", icon: "🎭", title: "Ator/Atriz de Cinema", sector: "Entretenimento", fame: 91, wealth: 26000000, perk: "fame", bio: "Protagonista de blockbusters e presença constante na passadeira vermelha." },
  { id: "vip_mogul", icon: "💎", title: "Magnata de Luxo & Iates", sector: "Empresas", fame: 76, wealth: 160000000, perk: "biz", bio: "Dono/a de hotéis boutique, marcas de relógios e clubes privados." },
  { id: "vip_tennis", icon: "🎾", title: "Campeão/ã de Grand Slam", sector: "Desporto", fame: 87, wealth: 31000000, perk: "fame", bio: "Vencedor/a de títulos em Wimbledon e Roland Garros com patrocínios de topo." },
  { id: "vip_ai_founder", icon: "🧠", title: "Fundador/a de IA & DeepTech", sector: "Inteligência Artificial", fame: 79, wealth: 490000000, perk: "invest", bio: "Lidera laboratórios de investigação avançada e fundos de capital de risco." },
  { id: "vip_chef", icon: "🍽️", title: "Chef 3 Estrelas Michelin", sector: "Gastronomia", fame: 81, wealth: 12500000, perk: "biz", bio: "Comanda restaurantes exclusivos com lista de espera de seis meses." },
  { id: "vip_art", icon: "🖼️", title: "Colecionador/a & Marchand de Arte", sector: "Arte & Cultura", fame: 73, wealth: 135000000, perk: "social", bio: "Adquire obras raras em leilões privados em Londres, Genebra e Nova Iorque." },
  { id: "vip_royalty", icon: "👑", title: "Nobre Europeu/ia & Filantropo", sector: "Aristocracia", fame: 85, wealth: 240000000, perk: "social", bio: "Preside a fundações internacionais e bailes privados em palácios históricos." },
  { id: "vip_aviation", icon: "✈️", title: "Magnata da Aviação Privada", sector: "Aviação", fame: 71, wealth: 280000000, perk: "biz", bio: "Opera frotas de jatos executivos e terminais VIP em três continentes." },
  { id: "vip_basketball", icon: "🏀", title: "All-Star de Basquetebol", sector: "Desporto", fame: 90, wealth: 54000000, perk: "fame", bio: "Estrela mundial do desporto com linha própria de calçado e investimentos." },
  { id: "vip_producer", icon: "🎧", title: "Produtor/a Musical & DJ Global", sector: "Música", fame: 86, wealth: 22000000, perk: "fame", bio: "Assina êxitos globais e atua nos clubes mais exclusivos de Ibiza e Las Vegas." },
  { id: "vip_energy", icon: "⚡", title: "Investidor/a em Energias Limpas", sector: "Energia", fame: 69, wealth: 310000000, perk: "invest", bio: "Financia parques solares, hidrogénio verde e mobilidade elétrica na Europa." },
  { id: "vip_fashion_dir", icon: "🕶️", title: "Diretor/a Criativo/a de Alta Moda", sector: "Moda", fame: 84, wealth: 38000000, perk: "social", bio: "Define as tendências mundiais das grandes casas de luxo europeias." }
];

const VIP_INTERNATIONAL_CITIES = [
  "Lisboa", "Mónaco", "Paris", "Londres", "Milão", "Madrid",
  "Nova Iorque", "Dubai", "Tóquio", "São Paulo", "Genebra", "Zurique", "Los Angeles", "Miami"
];

/* =========================================
   GESTORES DE INVESTIMENTOS (PRIVATE WEALTH)
========================================= */
const INVESTMENT_MANAGER_TIERS = [
  {
    id: "junior",
    icon: "📊",
    title: "Consultor/a Júnior de Carteiras",
    startLevel: 1,
    startExpYears: 2,
    hireFee: 2500,
    annualFeeRate: 0.014,
    perfFeeRate: 0.12,
    baseAlpha: 0.035,
    downsideShield: 0.18,
    minPortfolioHint: 5000,
    desc: "Ideal para começar a automatizar compras e diversificar a carteira com custos reduzidos."
  },
  {
    id: "senior",
    icon: "💼",
    title: "Gestor/a Sénior de Ativos",
    startLevel: 3,
    startExpYears: 7,
    hireFee: 9500,
    annualFeeRate: 0.012,
    perfFeeRate: 0.14,
    baseAlpha: 0.068,
    downsideShield: 0.34,
    minPortfolioHint: 30000,
    desc: "Rebalanceamento inteligente entre ações, cripto e NFTs com boa proteção contra quedas."
  },
  {
    id: "director",
    icon: "🏛️",
    title: "Diretor/a de Private Banking",
    startLevel: 6,
    startExpYears: 14,
    hireFee: 32000,
    annualFeeRate: 0.010,
    perfFeeRate: 0.16,
    baseAlpha: 0.105,
    downsideShield: 0.52,
    minPortfolioHint: 150000,
    desc: "Estratégias institucionais, leitura rápida de crises globais e forte geração de lucro consistente."
  },
  {
    id: "hedge_elite",
    icon: "👑",
    title: "Sócio/a de Hedge Fund Elite",
    startLevel: 9,
    startExpYears: 22,
    hireFee: 120000,
    annualFeeRate: 0.009,
    perfFeeRate: 0.18,
    baseAlpha: 0.148,
    downsideShield: 0.70,
    minPortfolioHint: 500000,
    desc: "Experiência máxima em mercados globais: arbitragem ativa, proteção superior em crises e retorno de topo."
  }
];

const INVESTMENT_MANAGER_RISK_PROFILES = {
  conservative: {
    id: "conservative",
    icon: "🛡️",
    label: "Conservador",
    desc: "Prioriza ações sólidas e proteção do capital (80% Ações · 15% Cripto · 5% NFT).",
    weights: { stocks: 0.80, cryptos: 0.15, nfts: 0.05 },
    alphaMult: 0.78,
    volMult: 0.55,
    shieldBonus: 0.12
  },
  balanced: {
    id: "balanced",
    icon: "⚖️",
    label: "Equilibrado",
    desc: "Equilibra crescimento e estabilidade (55% Ações · 30% Cripto · 15% NFT).",
    weights: { stocks: 0.55, cryptos: 0.30, nfts: 0.15 },
    alphaMult: 1.00,
    volMult: 0.90,
    shieldBonus: 0.00
  },
  aggressive: {
    id: "aggressive",
    icon: "🚀",
    label: "Agressivo",
    desc: "Maximiza ganhos com maior exposição a cripto e NFTs (30% Ações · 50% Cripto · 20% NFT).",
    weights: { stocks: 0.30, cryptos: 0.50, nfts: 0.20 },
    alphaMult: 1.32,
    volMult: 1.35,
    shieldBonus: -0.08
  }
};

/* =========================================
   IMOBILIÁRIO INTERNACIONAL, TERRENOS & CONSTRUÇÃO PERSONALIZADA
========================================= */
const INTL_REALESTATE_COUNTRY_META = {
  "Portugal":       { flag: "🇵🇹", priceMult: 1.00, yieldMult: 1.04, appBias: 0.030, label: "Mercado estável e turismo forte" },
  "Espanha":        { flag: "🇪🇸", priceMult: 1.08, yieldMult: 1.06, appBias: 0.032, label: "Procura urbana elevada" },
  "França":         { flag: "🇫🇷", priceMult: 1.38, yieldMult: 1.00, appBias: 0.026, label: "Património seguro e valorizado" },
  "Reino Unido":    { flag: "🇬🇧", priceMult: 1.48, yieldMult: 1.05, appBias: 0.029, label: "Rendas altas nas grandes cidades" },
  "Brasil":         { flag: "🇧🇷", priceMult: 0.72, yieldMult: 1.18, appBias: 0.038, label: "Entrada acessível e boa rentabilidade" },
  "Estados Unidos": { flag: "🇺🇸", priceMult: 1.65, yieldMult: 1.12, appBias: 0.035, label: "Forte valorização e rendas elevadas" },
  "Japão":          { flag: "🇯🇵", priceMult: 1.24, yieldMult: 0.96, appBias: 0.018, label: "Liquidez urbana e baixa vacância" }
};

const LAND_PLOT_TEMPLATES = [
  {
    id: "urban",
    terrainType: "land_urban",
    title: "Lote Urbano Residencial",
    areaSqm: 540,
    basePrice: 68000,
    desc: "Terreno infraestruturado em zona urbana pronto a construir moradia ou edifício."
  },
  {
    id: "rural",
    terrainType: "land_rural",
    title: "Terreno Rural & Campo",
    areaSqm: 2800,
    basePrice: 52000,
    desc: "Terreno amplo com oliveiras e vista serena para construir vivenda de campo ou eco-casa."
  },
  {
    id: "coastal",
    terrainType: "land_coastal",
    title: "Terreno Encosta Vista Mar",
    areaSqm: 1250,
    basePrice: 145000,
    desc: "Lote panorâmico junto ao oceano ideal para villa moderna ou mansão de luxo."
  }
];

const CUSTOM_HOUSE_STYLES = [
  { id: "eco_wood", label: "Eco-Moderna Madeira", baseBuildCost: 92000, baseHappiness: 22, propertyType: "cottage", desc: "Estrutura sustentável em madeira natural e vidro amplo." },
  { id: "rustic_stone", label: "Vivenda Rústica Pedra", baseBuildCost: 118000, baseHappiness: 24, propertyType: "cottage", desc: "Estilo tradicional em pedra rústica e telhado cerâmico." },
  { id: "classic_family", label: "Moradia Clássica", baseBuildCost: 155000, baseHappiness: 26, propertyType: "house", desc: "Arquitetura familiar clássica com alpendre e presença sólida." },
  { id: "modern_villa", label: "Villa Contemporânea", baseBuildCost: 235000, baseHappiness: 32, propertyType: "villa", desc: "Linhas minimalistas, grandes envidraçados e betão aparente." },
  { id: "grand_manor", label: "Mansão de Luxo", baseBuildCost: 420000, baseHappiness: 38, propertyType: "mansion", desc: "Residência senhorial de prestígio e grande área útil." }
];

const CUSTOM_HOUSE_SIZES = [
  { id: "T2", label: "T2 (Compacta)", costMult: 0.85, rentBonus: 0, happinessBonus: 0 },
  { id: "T3", label: "T3 (Familiar)", costMult: 1.00, rentBonus: 260, happinessBonus: 3 },
  { id: "T4", label: "T4 (Ampla)", costMult: 1.24, rentBonus: 540, happinessBonus: 6 },
  { id: "T5", label: "T5 (Premium)", costMult: 1.52, rentBonus: 920, happinessBonus: 9 }
];

const CUSTOM_HOUSE_FINISHES = [
  { id: "standard", label: "Standard", costMult: 1.00, valMult: 1.06, happinessBonus: 0 },
  { id: "comfort", label: "Conforto+", costMult: 1.18, valMult: 1.15, happinessBonus: 3 },
  { id: "luxury", label: "Luxo Total", costMult: 1.42, valMult: 1.26, happinessBonus: 7 }
];

const CUSTOM_HOUSE_EXTRAS = [
  { id: "pool", icon: "🏊", label: "Piscina Privada", cost: 32000, rentMonthlyBonus: 340, happinessBonus: 5 },
  { id: "garden", icon: "🌳", label: "Jardim Paisagístico", cost: 14000, rentMonthlyBonus: 130, happinessBonus: 3 },
  { id: "garage", icon: "🚗", label: "Garagem Dupla", cost: 18000, rentMonthlyBonus: 160, happinessBonus: 2 },
  { id: "solar", icon: "☀️", label: "Painéis Solares", cost: 12000, rentMonthlyBonus: 140, happinessBonus: 2 }
];

function resolveCustomHouseMedia(styleId = "modern_villa", floors = 2, extras = []) {
  const hasPool = extras.includes("pool");
  const hasSolar = extras.includes("solar");
  const hasGarden = extras.includes("garden");
  const f = Number(floors) || 1;

  if (styleId === "eco_wood") {
    return f >= 2 || hasGarden
      ? "src/assets/images/properties/custom_eco_wood_2.jpg"
      : "src/assets/images/properties/custom_eco_wood.jpg";
  }
  if (styleId === "rustic_stone") {
    return "src/assets/images/properties/house_cottage.jpg";
  }
  if (styleId === "classic_family") {
    return f >= 2
      ? "src/assets/images/properties/house_detached.jpg"
      : "src/assets/images/properties/house_townhouse.jpg";
  }
  if (styleId === "grand_manor") {
    if (f >= 3 && !hasPool) return "src/assets/images/properties/house_palace.jpg";
    return "src/assets/images/properties/house_mansion.jpg";
  }
  // modern_villa
  if (hasSolar && hasPool) return "src/assets/images/properties/custom_modern_solar_pool.jpg";
  if (hasPool && f >= 2) return "src/assets/images/properties/custom_villa_ocean.jpg";
  if (hasPool) return "src/assets/images/properties/house_villa.jpg";
  return f >= 2
    ? "src/assets/images/properties/custom_modern_solar_pool.jpg"
    : "src/assets/images/house_luxury_villa_1795874849217.jpg";
}

/* =========================================
   DESPORTO INTERATIVO (SUBSCRIÇÕES, CONTRATOS E EQUIPAMENTO)
========================================= */
const SPORTS_CATALOG = [
  {
    id: "gym",
    name: "Ginásio & Musculação",
    icon: "💪",
    minAge: 14,
    tagline: "Subscrições mensais ou contratos de fidelização, treinos de força e encontros.",
    plans: [
      { id: "dropin", label: "Entrada Diária Avulsa", billing: "session", cost: 15, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Sem compromisso · pagas só quando vais." },
      { id: "monthly", label: "Plano Mensal Flexível", billing: "monthly", cost: 38, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Acesso total · cancela quando quiseres." },
      { id: "annual", label: "Contrato Anual (12m)", billing: "monthly", cost: 28, fidelityMonths: 12, earlyCancelFeeRate: 0.4, desc: "Poupa 26%/mês · fidelização de 12 meses." },
      { id: "vip_pt", label: "Plano VIP + Personal Trainer", billing: "monthly", cost: 75, fidelityMonths: 6, earlyCancelFeeRate: 0.35, desc: "Acompanhamento PT · +força e saúde acelerada." }
    ],
    equipment: [],
    sessions: [
      { id: "hypertrophy", label: "🏋️ Treino de Força & Hipertrofia", health: 4, happiness: 4, strength: 4, endurance: 1, injuryChance: 0.04 },
      { id: "cardio_hiit", label: "🔥 Circuito Cardio & Queima", health: 5, happiness: 4, strength: 1, endurance: 4, injuryChance: 0.03 },
      { id: "mobility", label: "🧘 Mobilidade, Alongamentos & Core", health: 4, happiness: 5, strength: 1, endurance: 2, injuryChance: 0 }
    ]
  },
  {
    id: "crossfit",
    name: "CrossFit",
    icon: "🏋️",
    minAge: 16,
    tagline: "Treinos funcionais de alta intensidade em Box oficial com WOD diário.",
    plans: [
      { id: "dropin", label: "Aula Avulsa (Drop-In)", billing: "session", cost: 22, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Experimenta um WOD sem subscrição." },
      { id: "box_flex", label: "Box 3x/Semana (Mensal)", billing: "monthly", cost: 65, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Subscrição mensal sem fidelização." },
      { id: "box_unlimited", label: "Box Ilimitado (Contrato 6m)", billing: "monthly", cost: 85, fidelityMonths: 6, earlyCancelFeeRate: 0.4, desc: "Open Box + WODs diários · fidelização 6m." }
    ],
    equipment: [
      { id: "cf_grips", label: "🧤 Grips & Corda de Velocidade", cost: 45, bonusDesc: "+1 força por sessão" }
    ],
    sessions: [
      { id: "wod_amrap", label: "⏱️ WOD AMRAP 20 min", health: 5, happiness: 5, strength: 3, endurance: 4, injuryChance: 0.06 },
      { id: "wod_fran", label: "⚡ Desafio Alta Intensidade (Ranking)", health: 5, happiness: 6, strength: 3, endurance: 5, injuryChance: 0.08 },
      { id: "oly_lift", label: "🏋️ Técnica de Levantamento Olímpico", health: 4, happiness: 4, strength: 5, endurance: 1, injuryChance: 0.05 }
    ]
  },
  {
    id: "running",
    name: "Corrida & Maratonas",
    icon: "🏃",
    minAge: 10,
    tagline: "Corre grátis no parque ou investe em equipamento e entra em maratonas oficiais.",
    plans: [
      { id: "free_park", label: "Corrida Livre (Rua & Parque)", billing: "free", cost: 0, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Sempre gratuito · corre ao teu ritmo." },
      { id: "run_club", label: "Clube de Atletismo (Mensal)", billing: "monthly", cost: 18, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Treinos de pista guiados e preparação de provas." }
    ],
    equipment: [
      { id: "run_shoes", label: "👟 Sapatilhas Carbono Pro", cost: 135, bonusDesc: "+resistência e reduz risco de entorse" },
      { id: "run_watch", label: "⌚ Relógio GPS Desportivo", cost: 220, bonusDesc: "+desempenho e registo de ritmo" }
    ],
    sessions: [
      { id: "park_run", label: "🌳 Corrida Ligeira no Parque (Grátis)", health: 4, happiness: 4, strength: 0, endurance: 3, cost: 0, injuryChance: 0.02 },
      { id: "track_intervals", label: "⚡ Séries de Velocidade na Pista", health: 5, happiness: 4, strength: 1, endurance: 5, cost: 0, injuryChance: 0.04 },
      { id: "half_marathon", label: "🏅 Meia-Maratona da Cidade (21 km)", health: 6, happiness: 9, strength: 1, endurance: 7, cost: 40, isRace: true, minEndurance: 18, injuryChance: 0.05 },
      { id: "full_marathon", label: "🏆 Maratona Internacional (42 km)", health: 7, happiness: 14, strength: 2, endurance: 10, cost: 85, isRace: true, minEndurance: 38, injuryChance: 0.07 }
    ]
  },
  {
    id: "cycling",
    name: "Ciclismo",
    icon: "🚴",
    minAge: 12,
    tagline: "Compra a tua bicicleta ou aluga à saída, pedala em estrada ou entra em Granfondos.",
    plans: [
      { id: "rental_ride", label: "Aluguer por Volta", billing: "session", cost: 18, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Alugas bicicleta na loja local em cada treino." },
      { id: "cycling_club", label: "Federação & Pelotão (Mensal)", billing: "monthly", cost: 22, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Seguro desportivo e saídas semanais em grupo." }
    ],
    equipment: [
      { id: "bike_urban", label: "🚲 Bicicleta Urbana / Gravel", cost: 340, isOwnBike: true, bonusDesc: "Dispensa aluguer nos treinos" },
      { id: "bike_road_pro", label: "🚴 Bicicleta Estrada Carbono", cost: 1450, isOwnBike: true, bonusDesc: "Máxima velocidade e acesso a Granfondo" }
    ],
    sessions: [
      { id: "coastal_ride", label: "🛣️ Volta Turística na Marginal", health: 4, happiness: 5, strength: 1, endurance: 3, injuryChance: 0.02 },
      { id: "mountain_climb", label: "⛰️ Subida de Serra", health: 5, happiness: 6, strength: 3, endurance: 5, injuryChance: 0.04 },
      { id: "granfondo", label: "🏆 Granfondo Competitivo (110 km)", health: 6, happiness: 11, strength: 3, endurance: 8, cost: 55, isRace: true, minEndurance: 25, injuryChance: 0.05 }
    ]
  },
  {
    id: "football_play",
    name: "Futebol (Praticar)",
    icon: "⚽",
    minAge: 10,
    tagline: "Aluga o campo com amigos ou assina contrato de época num clube amador.",
    plans: [
      { id: "pickup_field", label: "Aluguer de Campo (Peladinha)", billing: "session", cost: 12, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Juntas amigos e pagam a cota do campo por jogo." },
      { id: "amateur_club", label: "Clube Amador (Contrato Época 12m)", billing: "monthly", cost: 25, fidelityMonths: 12, earlyCancelFeeRate: 0.35, desc: "Treinos bissemanais, equipamento e campeonato." }
    ],
    equipment: [
      { id: "football_boots", label: "👟 Chuteiras Pro & Caneleiras", cost: 85, bonusDesc: "+desempenho em campo e menos lesões" }
    ],
    sessions: [
      { id: "attack", label: "⚽ Jogar a Avançado (Finalização)", health: 5, happiness: 6, strength: 2, endurance: 4, injuryChance: 0.05 },
      { id: "midfield", label: "🎯 Jogar a Médio (Construção)", health: 5, happiness: 5, strength: 1, endurance: 5, injuryChance: 0.04 },
      { id: "defense", label: "🛡️ Jogar a Defesa / Guarda-Redes", health: 4, happiness: 5, strength: 3, endurance: 3, injuryChance: 0.05 }
    ]
  },
  {
    id: "swimming",
    name: "Natação",
    icon: "🏊",
    minAge: 6,
    tagline: "Piscina municipal com bilhetes avulso, caderno de 10 entradas ou passe mensal.",
    plans: [
      { id: "single_ticket", label: "Entrada Avulso", billing: "session", cost: 6, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Bilhete unitário na piscina municipal." },
      { id: "pack_10", label: "Caderno 10 Entradas (45 €)", billing: "pack10", cost: 45, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Compra 10 sessões pré-pagas com 25% de desconto." },
      { id: "swim_monthly", label: "Passe Livre Mensal", billing: "monthly", cost: 32, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Pistas livres e aulas de técnica todos os meses." }
    ],
    equipment: [],
    sessions: [
      { id: "endurance_swim", label: "🏊 Treino de Resistência (1500m)", health: 6, happiness: 5, strength: 2, endurance: 5, injuryChance: 0 },
      { id: "sprint_swim", label: "⚡ Séries de Crawl / Velocidade", health: 5, happiness: 5, strength: 3, endurance: 4, injuryChance: 0.01 },
      { id: "recovery_swim", label: "🫧 Natação de Recuperação & Postura", health: 6, happiness: 6, strength: 1, endurance: 2, injuryChance: 0 }
    ]
  },
  {
    id: "boxing",
    name: "Boxe & Artes Marciais",
    icon: "🥊",
    minAge: 14,
    tagline: "Academia de combate com técnica, sparring e combates amadores.",
    plans: [
      { id: "dropin", label: "Treino Avulso", billing: "session", cost: 16, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Uma sessão técnica sem vínculo." },
      { id: "monthly", label: "Mensalidade Academia", billing: "monthly", cost: 48, fidelityMonths: 0, earlyCancelFeeRate: 0, desc: "Aulas regulares de boxe e condição física." },
      { id: "fighter_contract", label: "Equipa Competição (Contrato 12m)", billing: "monthly", cost: 42, fidelityMonths: 12, earlyCancelFeeRate: 0.4, desc: "Acesso a sparring oficial e combates federados." }
    ],
    equipment: [
      { id: "boxing_gloves", label: "🥊 Luvas Profissionais & Ligaduras", cost: 75, bonusDesc: "+força e proteção nos combates" }
    ],
    sessions: [
      { id: "heavy_bag", label: "🥊 Saco, Sombras & Footwork", health: 5, happiness: 5, strength: 4, endurance: 3, injuryChance: 0.02 },
      { id: "sparring", label: "🤝 Sparring Técnico Controlado", health: 4, happiness: 6, strength: 4, endurance: 4, injuryChance: 0.07 },
      { id: "amateur_bout", label: "🏆 Combate Amador de Clube", health: 3, happiness: 9, strength: 5, endurance: 5, cost: 20, injuryChance: 0.11 }
    ]
  }
];

/* =========================================
   SEGUROS AUTOMÓVEIS, COMPETIÇÕES, VIAGENS, REDES SOCIAIS, ANIMAIS, CRIME, CASAMENTOS & IMPOSTOS
========================================= */

const VEHICLE_INSURANCE_TIERS = {
  basic: { id: "basic", label: "Seguro contra Terceiros", costMult: 1.0, breakdownCover: 0.15, desc: "Obrigatório por lei. Avarias ficam quase todas a teu cargo." },
  full:  { id: "full", label: "Seguro Danos Próprios", costMult: 1.48, breakdownCover: 0.80, desc: "Cobre 80% de avarias graves, acidentes e assistência em viagem." }
};

const SPORTS_COMPETITION_RANKS = [
  { level: 0, label: "Amador", minWins: 0, entryCost: 35, prizeMin: 180, prizeMax: 420, sponsorMonthly: 0 },
  { level: 1, label: "Regional", minWins: 2, entryCost: 75, prizeMin: 600, prizeMax: 1400, sponsorMonthly: 240 },
  { level: 2, label: "Nacional", minWins: 5, entryCost: 160, prizeMin: 2200, prizeMax: 5200, sponsorMonthly: 950 },
  { level: 3, label: "Profissional", minWins: 9, entryCost: 320, prizeMin: 7500, prizeMax: 18000, sponsorMonthly: 3400 },
  { level: 4, label: "Elite Mundial", minWins: 14, entryCost: 650, prizeMin: 24000, prizeMax: 65000, sponsorMonthly: 9500 }
];

const COMPETITIVE_SPORT_IDS = ["football_play", "boxing", "running", "cycling", "swimming", "crossfit"];

const VACATION_DESTINATIONS = [
  { id: "algarve", name: "Algarve", country: "Portugal", icon: "🏖️", baseCost: 260, happiness: 11, fame: 1, desc: "Praias douradas, falésias e sol todo o ano." },
  { id: "madeira", name: "Ilha da Madeira", country: "Portugal", icon: "🌺", baseCost: 420, happiness: 14, fame: 2, desc: "Levadas, montanha e gastronomia insular." },
  { id: "paris", name: "Paris", country: "França", icon: "🗼", baseCost: 780, happiness: 16, fame: 4, desc: "Escapadela romântica, museus e alta gastronomia." },
  { id: "roma", name: "Roma & Costa Amalfitana", country: "Itália", icon: "🏛️", baseCost: 890, happiness: 17, fame: 4, desc: "História imperial, gelados e passeios à beira-mar." },
  { id: "ny", name: "Nova Iorque", country: "Estados Unidos", icon: "🗽", baseCost: 1550, happiness: 19, fame: 6, desc: "Arranha-céus, Broadway, compras e vida noturna." },
  { id: "toquio", name: "Tóquio & Quioto", country: "Japão", icon: "⛩️", baseCost: 1950, happiness: 21, fame: 7, desc: "Tradição milenar, néons e sushi de topo." },
  { id: "dubai", name: "Dubai", country: "Emirados Árabes", icon: "🏜️", baseCost: 2400, happiness: 22, fame: 9, desc: "Luxo extremo, iates, desert safari e arranha-céus." },
  { id: "maldivas", name: "Ilhas Maldivas", country: "Maldivas", icon: "🏝️", baseCost: 3600, happiness: 28, fame: 11, desc: "Bungalows sobre água cristalina e privacidade total." }
];

const VACATION_LODGING_TIERS = [
  { id: "hostel", label: "Alojamento Económico", mult: 0.75, hapBonus: 0, desc: "Simples, confortável e amigo da carteira." },
  { id: "hotel4", label: "Hotel 4★", mult: 1.0, hapBonus: 3, desc: "Pequeno-almoço incluído, piscina e localização central." },
  { id: "resort5", label: "Resort 5★ Tudo Incluído", mult: 1.65, hapBonus: 7, desc: "Spa, gastronomia premium e mimos sem limites." },
  { id: "private_villa", label: "Villa Privada VIP", mult: 2.6, hapBonus: 12, desc: "Mordomo, piscina infinita e discrição máxima." }
];

const SOCIAL_MEDIA_POST_TYPES = [
  { id: "lifestyle", label: "📸 Selfie & Dia-a-Dia", desc: "Publicação leve para manter a comunidade ativa.", viralChance: 0.14, controversyChance: 0.02, baseFollowers: [18, 95] },
  { id: "sport", label: "💪 Treino & Desporto", desc: "Mostra o teu físico e conquistas desportivas.", viralChance: 0.20, controversyChance: 0.02, baseFollowers: [35, 160] },
  { id: "car_flex", label: "🏎️ Mostrar Viatura da Garagem", desc: "Fotografia do teu carro ou mota (exóticos explodem!).", viralChance: 0.30, controversyChance: 0.05, baseFollowers: [60, 320], requiresVehicle: true },
  { id: "house_tour", label: "🏡 Tour pela Casa / Villa", desc: "Mostra o teu imóvel ou construção personalizada.", viralChance: 0.28, controversyChance: 0.04, baseFollowers: [70, 340], requiresProperty: true },
  { id: "travel", label: "✈️ Fotos de Viagem", desc: "Partilha momentos das tuas últimas férias.", viralChance: 0.25, controversyChance: 0.03, baseFollowers: [55, 250] },
  { id: "hot_take", label: "🔥 Opinião Polémica", desc: "Pode dar-te fama instantânea... ou cancelamento!", viralChance: 0.42, controversyChance: 0.34, baseFollowers: [120, 650] }
];

const SOCIAL_MEDIA_SPONSORS = [
  { id: "local_brand", name: "Loja Local / Café", minFollowers: 1000, payout: 180, fameGain: 2, desc: "Storie promocional para público regional." },
  { id: "fitness_supp", name: "Marca de Nutrição Desportiva", minFollowers: 8000, payout: 950, fameGain: 4, desc: "Campanha de suplementos e código de desconto." },
  { id: "tech_gadget", name: "Marca de Tecnologia & Gadgets", minFollowers: 35000, payout: 3400, fameGain: 6, desc: "Vídeo dedicado de unboxing e review." },
  { id: "fashion_house", name: "Casa de Moda Europeia", minFollowers: 150000, payout: 11500, fameGain: 10, desc: "Sessão fotográfica e embaixador sazonal." },
  { id: "luxury_watch", name: "Relojoaria Suíça / Supercarros", minFollowers: 600000, payout: 38000, fameGain: 15, desc: "Campanha internacional de prestígio máximo." }
];

const PETS_CATALOG = [
  { id: "pet_shelter_dog", species: "Cão", breed: "Rafeiro (Abrigo)", icon: "🐕", source: "Abrigo", price: 65, monthlyCost: 35, maxAge: 15, hapBonus: 7, desc: "Companheiro fiel resgatado de um abrigo local." },
  { id: "pet_shelter_cat", species: "Gato", breed: "Europeu Comum (Abrigo)", icon: "🐈", source: "Abrigo", price: 45, monthlyCost: 24, maxAge: 17, hapBonus: 6, desc: "Independente, meigo e ideal para apartamento." },
  { id: "pet_labrador", species: "Cão", breed: "Labrador Retriever", icon: "🦮", source: "Criador", price: 650, monthlyCost: 55, maxAge: 14, hapBonus: 9, desc: "Enérgico, sociável e perfeito para famílias." },
  { id: "pet_frenchie", species: "Cão", breed: "Bulldog Francês", icon: "🐶", source: "Criador", price: 1150, monthlyCost: 62, maxAge: 12, hapBonus: 9, desc: "Compacto, carismático e adorado nas redes sociais." },
  { id: "pet_gsd", species: "Cão", breed: "Pastor Alemão", icon: "🐕‍🦺", source: "Criador", price: 950, monthlyCost: 65, maxAge: 13, hapBonus: 9, desc: "Leal, protetor e muito inteligente." },
  { id: "pet_siamese", species: "Gato", breed: "Gato Siamês", icon: "🐱", source: "Criador", price: 480, monthlyCost: 34, maxAge: 18, hapBonus: 7, desc: "Elegante, expressivo e muito ligado ao dono." },
  { id: "pet_persian", species: "Gato", breed: "Gato Persa", icon: "🐈‍⬛", source: "Criador", price: 780, monthlyCost: 42, maxAge: 16, hapBonus: 8, desc: "Pelagem longa e temperamento calmo." },
  { id: "pet_parrot", species: "Ave", breed: "Papagaio Cinzento", icon: "🦜", source: "Exótico", price: 890, monthlyCost: 28, maxAge: 45, hapBonus: 7, desc: "Imita vozes e acompanha-te durante décadas." },
  { id: "pet_turtle", species: "Réptil", breed: "Tartaruga Terrestre", icon: "🐢", source: "Exótico", price: 220, monthlyCost: 14, maxAge: 60, hapBonus: 4, desc: "Baixa manutenção e longevidade impressionante." },
  { id: "pet_horse", species: "Cavalo", breed: "Lusitano Puro-Sangue", icon: "🐎", source: "Coudelaria", price: 9500, monthlyCost: 320, maxAge: 28, hapBonus: 14, desc: "Prestígio máximo — requer picadeiro e cuidados mensais." }
];

const CRIMES_CATALOG = [
  { id: "shoplift", label: "🛒 Furto em Loja", minAge: 15, successChance: 0.62, lootMin: 80, lootMax: 290, fineMin: 180, fineMax: 420, prisonMin: 0, prisonMax: 1, bail: 500, severity: "Leve", desc: "Baixo retorno mas risco menor de cadeia." },
  { id: "online_scam", label: "💻 Burla Online / Phishing", minAge: 16, successChance: 0.50, lootMin: 450, lootMax: 1900, fineMin: 600, fineMax: 1800, prisonMin: 1, prisonMax: 2, bail: 2200, severity: "Média", desc: "Usa engenharia social para sacar dinheiro rápido." },
  { id: "car_theft", label: "🚗 Roubo de Viatura", minAge: 18, successChance: 0.42, lootMin: 1600, lootMax: 6500, fineMin: 1400, fineMax: 3500, prisonMin: 1, prisonMax: 4, bail: 4500, severity: "Grave", desc: "Desmantelar ou revender viaturas no mercado negro." },
  { id: "burglary", label: "🏠 Assalto a Moradia", minAge: 18, successChance: 0.36, lootMin: 2800, lootMax: 11000, fineMin: 2200, fineMax: 5500, prisonMin: 2, prisonMax: 5, bail: 7000, severity: "Grave", desc: "Joias e eletrónica de casas desocupadas." },
  { id: "tax_fraud", label: "📑 Esquema de Fraude Fiscal", minAge: 21, successChance: 0.34, lootMin: 8500, lootMax: 32000, fineMin: 6500, fineMax: 18000, prisonMin: 2, prisonMax: 6, bail: 15000, severity: "Muito Grave", desc: "Faturação falsa e contas offshore arriscadas." },
  { id: "bank_heist", label: "🏦 Assalto a Cofre Bancário", minAge: 21, successChance: 0.18, lootMin: 45000, lootMax: 190000, fineMin: 18000, fineMax: 45000, prisonMin: 6, prisonMax: 14, bail: 0, severity: "Extrema", desc: "Golpe de cinema. Sem direito a fiança se fores apanhado." }
];

const LAWYER_TIERS = [
  { id: "public", label: "Defensor Oficioso (Grátis)", cost: 0, acquitBonus: 0.12, sentenceCut: 0.0, desc: "Nomeado pelo Estado. Defesa básica." },
  { id: "private", label: "Advogado Penalista Privado", cost: 2500, acquitBonus: 0.38, sentenceCut: 0.35, desc: "Boa estratégia processual e redução de pena." },
  { id: "vip", label: "Sociedade de Advogados VIP", cost: 16000, acquitBonus: 0.68, sentenceCut: 0.60, desc: "Os melhores penalistas do país para derrubar provas." }
];

const WEDDING_VENUES = [
  { id: "civil", label: "🏛️ Registo Civil Intimista", cost: 350, happiness: 14, fame: 0, desc: "Cerimónia simples com os familiares mais próximos." },
  { id: "quinta", label: "🌿 Quinta & Copo-d'Água", cost: 4800, happiness: 22, fame: 3, desc: "Festa tradicional com música, banquete e dezenas de convidados." },
  { id: "luxury", label: "👑 Casamento de Luxo / Palácio", cost: 24000, happiness: 32, fame: 10, desc: "Evento memorável com cobertura social e lua-de-mel de sonho." }
];

const MARITAL_REGIMES = [
  { id: "comunhao", label: "Comunhão de Adquiridos", divorceSplit: 0.38, trustPenalty: 0, desc: "Bens acumulados no casamento são partilhados em caso de divórcio." },
  { id: "separacao", label: "Separação Total de Bens (Pré-nupcial)", divorceSplit: 0.06, trustPenalty: -8, desc: "Protege o teu património no divórcio, mas pode causar desconforto inicial." }
];

const COUNTRY_TAX_PROFILES = {
  "Portugal":       { label: "IRS Progressivo (Portugal)", taxMult: 1.08, livingCostMult: 1.00, bankRate: 0.018, summary: "Impostos médios-altos · Custo de vida moderado" },
  "Espanha":        { label: "IRPF (Espanha)", taxMult: 1.04, livingCostMult: 1.06, bankRate: 0.020, summary: "Impostos médios-altos · Boa qualidade de vida" },
  "França":         { label: "Impôt sur le Revenu (França)", taxMult: 1.18, livingCostMult: 1.28, bankRate: 0.022, summary: "Carga fiscal elevada · Serviços públicos fortes" },
  "Reino Unido":    { label: "Income Tax (Reino Unido)", taxMult: 1.00, livingCostMult: 1.38, bankRate: 0.028, summary: "Fiscalidade equilibrada · Custo de vida alto" },
  "Estados Unidos": { label: "Federal Tax (EUA)", taxMult: 0.84, livingCostMult: 1.48, bankRate: 0.034, summary: "Impostos mais baixos · Juros e salários elevados" },
  "Brasil":         { label: "IRPF (Brasil)", taxMult: 0.78, livingCostMult: 0.76, bankRate: 0.042, summary: "Custo de vida acessível · Juros bancários elevados" },
  "Japão":          { label: "Shotokuzei (Japão)", taxMult: 0.96, livingCostMult: 1.22, bankRate: 0.010, summary: "Estabilidade económica · Juros muito baixos" }
};

/* =========================================
   MODO PRISÃO (REALIDADE SEPARADA)
========================================= */
const PRISON_FACILITIES = {
  "Portugal":       "Estabelecimento Prisional de Monsanto",
  "Espanha":        "Centro Penitenciario de Soto del Real",
  "França":         "Maison d'Arrêt de la Santé",
  "Reino Unido":    "HMP Belmarsh Penitentiary",
  "Alemanha":       "Justizvollzugsanstalt Tegel",
  "Suíça":          "Justizvollzugsanstalt Pöschwies",
  "Estados Unidos": "Federal Correctional Complex",
  "Brasil":         "Penitenciária Estadual de Segurança Máxima",
  "Japão":          "Fuchu Correctional Facility"
};

const PRISON_FACTIONS = [
  { id: "veterans", name: "Os Veteranos", icon: "🦅", desc: "Reclusos antigos que impõem respeito e protegem membros de agressões no pátio.", respectBonus: 18, behaviorPenalty: 6, escapeBonus: 0.06 },
  { id: "syndicate", name: "Sindicato do Bloco", icon: "🕶️", desc: "Controlam o contrabando interno e dão acesso mais barato a itens de fuga.", respectBonus: 24, behaviorPenalty: 14, escapeBonus: 0.14 },
  { id: "church", name: "Grupo de Reabilitação", icon: "🕊️", desc: "Foco em leitura, disciplina e cartas de recomendação para liberdade condicional.", respectBonus: -5, behaviorPenalty: -14, escapeBonus: 0 }
];

const PRISON_COMMISSARY_ITEMS = [
  { id: "supplements", name: "Refeição Extra & Proteína", icon: "🥫", cost: 45, type: "consumable", desc: "Melhora saúde (+12%) e moral (+8%) imediatamente.", health: 12, happiness: 8, behavior: 0 },
  { id: "law_books", name: "Manuais de Direito & Estudo", icon: "📘", cost: 75, type: "consumable", desc: "Aumenta o bom comportamento (+10%) e ajuda nos recursos.", health: 0, happiness: 5, behavior: 10 },
  { id: "cell_radio", name: "Rádio Portátil de Cela", icon: "📻", cost: 130, type: "gear", desc: "Item permanente na cela: protege a moral (+4% por período).", passiveHappiness: 4 },
  { id: "metal_file", name: "Lima Metálica (Contrabando)", icon: "🪚", cost: 280, type: "escape", contraband: true, escapeBonus: 0.16, desc: "Aumenta +16% na hipótese de fuga. Risco se os guardas fizerem rusga!" },
  { id: "sewer_map", name: "Planta das Condutas (Contrabando)", icon: "🗺️", cost: 420, type: "escape", contraband: true, escapeBonus: 0.20, desc: "Aumenta +20% na hipótese de fuga pelas condutas de serviço." },
  { id: "guard_uniform", name: "Farda de Guarda (Contrabando)", icon: "🧥", cost: 650, type: "escape", contraband: true, escapeBonus: 0.24, desc: "Disfarce raro: +24% de hipótese de fuga. Risco alto nas buscas." }
];

const PRISON_INMATE_CRIMES = [
  "Assalto à Mão Armada", "Fraude Financeira", "Contrabando Internacional",
  "Fuga ao Fisco", "Furto Qualificado", "Ofensa à Integridade Física",
  "Tráfico de Bens Roubados", "Cibercrime Bancário"
];

/* =========================================
   TELEMÓVEL INTERATIVO — MODELOS & FUNDOS
========================================= */
const PHONE_MODELS = [
  { id: "star_mini", name: "StarPhone Mini", price: 0, frameLabel: "Alumínio Grafite", fameBonus: 0, desc: "Modelo base compacto, fiável para chamadas, mensagens e apps essenciais." },
  { id: "star_15", name: "StarPhone 15", price: 790, frameLabel: "Alumínio Azul-Noite", fameBonus: 1, desc: "Ecrã OLED brilhante e câmara dupla com fotos mais nítidas." },
  { id: "star_pro", name: "StarPhone Pro Titânio", price: 1290, frameLabel: "Titânio Escovado", fameBonus: 2, desc: "Moldura em titânio premium e câmara pro que aumenta o alcance no InstaStar." },
  { id: "star_ultra", name: "StarPhone Gold Ultra", price: 2150, frameLabel: "Titânio Dourado", fameBonus: 4, desc: "Topo de gama de luxo com acabamento dourado e prestígio máximo." }
];

const PHONE_WALLPAPERS = [
  { id: "midnight", name: "Oceano Noturno", css: "linear-gradient(160deg, #0f172a 0%, #1d4ed8 52%, #0ea5e9 100%)" },
  { id: "sunset", name: "Horizonte Dourado", css: "linear-gradient(160deg, #1e1b4b 0%, #9d174d 48%, #f59e0b 100%)" },
  { id: "alpine", name: "Ardósia Alpina", css: "linear-gradient(160deg, #111827 0%, #334155 55%, #64748b 100%)" },
  { id: "emerald", name: "Brisa Esmeralda", css: "linear-gradient(160deg, #064e3b 0%, #0f766e 50%, #34d399 100%)" }
];

