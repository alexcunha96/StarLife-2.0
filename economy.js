"use strict";

/* =========================================
   STARLIFE · ECONOMIA — banco, imobiliário, veículos, negócios, investimentos e finanças
========================================= */

function getActiveCountryBanks() {
  const country = game ? game.player.country : "Portugal";
  const data = worldCountriesDatabase[country];
  return data ? data.banks : worldCountriesDatabase["Portugal"].banks;
}

function isPlayerInPrison() {
  if (!game || !game.player) return false;
  return (Number(game.player.prisonMonths) || 0) > 0 || (Number(game.player.prisonYears) || 0) > 0;
}

function openBankAccount(bankId) {
  if (isPlayerInPrison()) { showToast("Indisponível enquanto cumpres pena de prisão."); return; }
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos para abrir conta."); return; }
  const banks = getActiveCountryBanks();
  const bank = banks.find(b => b.id === bankId);
  if (!bank) return;
  game.player.bankAccount = { bankId: bank.id, bankName: bank.name, interestRate: bank.interestRate };
  addEvent(`Abriste conta bancária no ${bank.name}! 🏦`, "positive");
  saveGame();
  renderGame();
}

function renderBankSection() {
  const container = $("bankSectionContainer");
  if (!container) return;
  const player = game.player;
  const banks = getActiveCountryBanks();
  const taxState = ensureTaxAndLifestyleState();
  const taxPreview = calcAnnualTaxBreakdown();
  const living = calcAnnualLivingCostBreakdown();

  let html = "";
  if (!player.bankAccount) {
    html += `<div class="panel"><h3>🏦 Abrir Conta Bancária (${escapeHTML(player.country)})</h3><p class="muted">Escolhe um banco local para gerir dinheiro, crédito automóvel e crédito habitação${player.age < 18 ? " (a partir dos 18 anos)" : ""}:</p><div class="button-list">`;
    banks.forEach(b => {
      html += `
        <div class="person-card" style="flex-direction: column; align-items: flex-start; gap: 6px;">
          <strong>${escapeHTML(b.name)}</strong>
          <small>${escapeHTML(b.desc)} (Taxa Crédito: ${(b.interestRate * 100).toFixed(1)}%)</small>
          <button class="primary-btn full-width" ${player.age < 18 ? "disabled" : ""} onclick="openBankAccount('${b.id}')">Abrir Conta</button>
        </div>
      `;
    });
    html += `</div></div>`;
  } else {
    html += `
      <div class="panel">
        <h3>🏦 O Teu Banco</h3>
        <div class="info-row"><span>Instituição</span><strong>${escapeHTML(player.bankAccount.bankName)}</strong></div>
        <div class="info-row"><span>Taxa de Juro Crédito</span><strong>${(player.bankAccount.interestRate * 100).toFixed(1)}%</strong></div>
      </div>
    `;
  }

  const taxProf = typeof getCountryTaxProfile === "function" ? getCountryTaxProfile(player.country) : null;
  if (taxProf) {
    const ecoTone = game.worldMarketEvent?.tone || "neutral";
    const ecoTitle = game.worldMarketEvent?.title || "Economia global estável";
    const accTier = taxState.accountantTier || "none";
    const strat = taxState.taxStrategy || "legal";
    const auditRiskPct = strat === "aggressive"
      ? (accTier === "premium" ? 12 : accTier === "standard" ? 16 : 22)
      : 0;
    const lastRep = taxState.lastReport;

    html += `
      <div class="panel" style="margin-top: 12px;">
        <h3>🏛️ Impostos, Finanças & Contabilista</h3>
        <small class="muted" style="display:block; margin-bottom:8px;">${escapeHTML(taxProf.label)} · Juros depósito ${(taxProf.bankRate * 100).toFixed(1)}%/ano · <span style="color:${ecoTone === "positive" ? "var(--success-color)" : (ecoTone === "negative" ? "var(--danger-color)" : "var(--text-muted)")};">${escapeHTML(ecoTitle)}</span></small>

        <div class="biz-metrics-3" style="margin-bottom:10px;">
          <div class="biz-metric-cell">
            <small>IRS + Divid.</small>
            <strong>${money(taxPreview.irsAnnual)}</strong>
            <span>Sobre rendim.</span>
          </div>
          <div class="biz-metric-cell">
            <small>IMI + IUC</small>
            <strong>${money(taxPreview.imiAnnual + taxPreview.iucAnnual)}</strong>
            <span>Imóveis & Carros</span>
          </div>
          <div class="biz-metric-cell">
            <small>IRC Empresas</small>
            <strong>${money(taxPreview.ircAnnual)}</strong>
            <span>Taxa ${Math.round(taxPreview.corpTaxRate * 100)}%</span>
          </div>
        </div>

        <small class="muted" style="display:block; margin-bottom:4px;">Contabilista (reduz IRC e dividendos legalmente):</small>
        <div class="biz-chip-row" style="margin-bottom:10px;">
          <button type="button" class="biz-seg-btn${accTier === "none" ? " active" : ""}" onclick="setAccountantTier('none')">Sem (0 €)</button>
          <button type="button" class="biz-seg-btn${accTier === "standard" ? " active" : ""}" onclick="setAccountantTier('standard')">Standard (${money(900)}/a)</button>
          <button type="button" class="biz-seg-btn${accTier === "premium" ? " active" : ""}" onclick="setAccountantTier('premium')">Premium (${money(2600)}/a)</button>
        </div>

        <small class="muted" style="display:block; margin-bottom:4px;">Estratégia Fiscal:</small>
        <div class="biz-chip-row">
          <button type="button" class="biz-seg-btn${strat === "legal" ? " active" : ""}" onclick="setTaxStrategy('legal')">✅ Tudo Declarado (0% risco)</button>
          <button type="button" class="biz-seg-btn${strat === "aggressive" ? " active" : ""}" onclick="setTaxStrategy('aggressive')">⚠️ Subdeclarar (-25% imp. · ${auditRiskPct}% inspeção)</button>
        </div>
        ${lastRep ? `<small class="muted" style="display:block; margin-top:8px;">Última liquidação (${lastRep.year}): IMI ${money(lastRep.imi)} · IUC ${money(lastRep.iuc)} · IRC ${money(lastRep.irc)}${lastRep.accountantFee > 0 ? ` · Contabilista ${money(lastRep.accountantFee)}` : ""}.</small>` : ""}
      </div>
    `;
  }

  const lsTier = taxState.lifestyleTier || "comfortable";
  html += `
    <div class="panel" style="margin-top: 12px;">
      <h3>🏠 Estilo & Custo de Vida</h3>
      <div class="biz-chip-row" style="margin-bottom:10px;">
        <button type="button" class="biz-seg-btn${lsTier === "modest" ? " active" : ""}" onclick="setLifestyleTier('modest')">🪙 Económico</button>
        <button type="button" class="biz-seg-btn${lsTier === "comfortable" ? " active" : ""}" onclick="setLifestyleTier('comfortable')">🏡 Confortável</button>
        <button type="button" class="biz-seg-btn${lsTier === "luxury" ? " active" : ""}" onclick="setLifestyleTier('luxury')">💎 Luxo (+Felic.)</button>
      </div>
      <div class="info-row"><span>Alimentação & Casa Base</span><strong>${money(living.baseAnnual)}/ano</strong></div>
      ${living.propertyHoaAnnual > 0 ? `<div class="info-row"><span>Condomínio & Manut. Imóveis</span><strong>${money(living.propertyHoaAnnual)}/ano</strong></div>` : ""}
      ${living.childrenAnnual > 0 ? `<div class="info-row"><span>Filhos, Colégio & Mesadas</span><strong>${money(living.childrenAnnual)}/ano</strong></div>` : ""}
      <div class="info-row"><span>Total Estimado de Vida</span><strong class="delta-neg">-${money(living.totalAnnual)}/ano</strong></div>
      <small class="muted" style="display:block; margin-top:6px;">Ajustado ao custo de vida de ${escapeHTML(player.country)} (${Math.round((taxProf?.livingCostMult || 1) * 100)}%) e à inflação atual.</small>
    </div>
  `;

  if (player.age >= 18) {
    const li = player.lifeInsurance || null;
    const liTier = li ? li.tier : "none";
    html += `
      <div class="panel" style="margin-top: 12px;">
        <h3>🛡️ Seguro de Vida Familiar</h3>
        <div class="info-row"><span>Cobertura Atual</span><strong>${li ? `${escapeHTML(li.label)} (${money(li.payout)} p/ herdeiros)` : "Sem seguro de vida"}</strong></div>
        ${li ? `<div class="info-row"><span>Prémio Anual</span><strong class="delta-neg">-${money(li.annualPremium)}/ano</strong></div>` : ""}
        <div class="biz-chip-row" style="margin-top:8px;">
          <button type="button" class="biz-seg-btn${liTier === "none" ? " active" : ""}" onclick="setLifeInsuranceTier('none')">Sem Seguro</button>
          <button type="button" class="biz-seg-btn${liTier === "basic" ? " active" : ""}" onclick="setLifeInsuranceTier('basic')">Básico (380€/a → 75k€)</button>
          <button type="button" class="biz-seg-btn${liTier === "gold" ? " active" : ""}" onclick="setLifeInsuranceTier('gold')">Ouro (1.1k€/a → 250k€)</button>
          <button type="button" class="biz-seg-btn${liTier === "vip" ? " active" : ""}" onclick="setLifeInsuranceTier('vip')">VIP (3.4k€/a → 1M€)</button>
        </div>
        <small class="muted" style="display:block; margin-top:6px;">Em caso de falecimento, o capital segurado é pago automaticamente à herança da tua família.</small>
      </div>
    `;
  }

  const history = game.financeHistory || [];
  html += `<div class="panel" style="margin-top:12px;"><h3>📊 Histórico Financeiro</h3>`;
  if (history.length === 0) {
    html += `<p class="muted">Ainda não existem movimentos registados.</p>`;
  } else {
    html += `<div class="events-list">`;
    history.slice(0, 15).forEach(item => {
      html += `<div class="event-item">${escapeHTML(item.message)}<small>Idade: ${item.age}</small></div>`;
    });
    html += `</div>`;
  }
  html += `</div>`;

  container.innerHTML = html;
}

/* =========================================
   IMOBILIÁRIO
========================================= */

function getCountryRealEstateMeta(countryName) {
  const c = countryName || (game?.player?.country) || "Portugal";
  if (typeof INTL_REALESTATE_COUNTRY_META !== "undefined" && INTL_REALESTATE_COUNTRY_META[c]) {
    return INTL_REALESTATE_COUNTRY_META[c];
  }
  return { flag: "🌍", priceMult: 1.0, yieldMult: 1.04, appBias: 0.028, label: "Mercado imobiliário local" };
}

function pickRandomCityInCountry(countryName) {
  const data = worldCountriesDatabase[countryName];
  if (data && Array.isArray(data.cities) && data.cities.length > 0) {
    return randomFrom(data.cities);
  }
  return game?.player?.city || "Lisboa";
}

function generateIntlRentalListingsForCountry(countryName) {
  const country = countryName || "Portugal";
  const meta = getCountryRealEstateMeta(country);
  const pool = [...propertyTemplates].sort(() => Math.random() - 0.5).slice(0, 6);
  return pool.map(tpl => {
    const variance = 0.9 + Math.random() * 0.24;
    const city = pickRandomCityInCountry(country);
    const buyPrice = Math.round((tpl.buyPrice * meta.priceMult * variance) / 500) * 500;
    const rentMonthly = Math.round((tpl.rentMonthly * meta.priceMult * meta.yieldMult * variance) / 10) * 10;
    const annualYieldPct = buyPrice > 0 ? ((rentMonthly * 12) / buyPrice) * 100 : 5.0;
    return {
      id: createId("re_intl"),
      title: tpl.title,
      type: tpl.type,
      country,
      city,
      address: `${randomFrom(streetNames)}, n.º ${randomNumber(1, 220)}, ${city} (${country})`,
      buyPrice,
      rentMonthly,
      annualYieldPct: Number(annualYieldPct.toFixed(1)),
      happiness: tpl.happiness
    };
  });
}

function generateLandListingsForCountry(countryName) {
  const country = countryName || "Portugal";
  const meta = getCountryRealEstateMeta(country);
  const templates = typeof LAND_PLOT_TEMPLATES !== "undefined" ? LAND_PLOT_TEMPLATES : [];
  return templates.map(tpl => {
    const variance = 0.9 + Math.random() * 0.22;
    const city = pickRandomCityInCountry(country);
    const areaSqm = Math.round(tpl.areaSqm * (0.85 + Math.random() * 0.35));
    const price = Math.round((tpl.basePrice * meta.priceMult * variance) / 500) * 500;
    return {
      id: createId("land_mkt"),
      lotId: tpl.id,
      terrainType: tpl.terrainType,
      title: tpl.title,
      desc: tpl.desc,
      areaSqm,
      country,
      city,
      address: `Lote ${randomNumber(1, 95)} · ${city}, ${country}`,
      price
    };
  });
}

function ensureRealEstateState() {
  if (!game) return;
  const activeCountry = game.player?.country || "Portugal";
  game.landPlots ??= [];
  game.realEstateUi ??= { subTab: "rentals", country: activeCountry, landCountry: activeCountry };
  if (!game.realEstateUi.country) game.realEstateUi.country = activeCountry;
  if (!game.realEstateUi.landCountry) game.realEstateUi.landCountry = activeCountry;
  if (!game.intlRealEstateListings || typeof game.intlRealEstateListings !== "object") {
    game.intlRealEstateListings = {};
  }
  const reCountry = game.realEstateUi.country;
  if (!Array.isArray(game.intlRealEstateListings[reCountry]) || game.intlRealEstateListings[reCountry].length === 0) {
    game.intlRealEstateListings[reCountry] = generateIntlRentalListingsForCountry(reCountry);
  }
  if (!game.landMarket || typeof game.landMarket !== "object") {
    game.landMarket = {};
  }
  const landCountry = game.realEstateUi.landCountry;
  if (!Array.isArray(game.landMarket[landCountry]) || game.landMarket[landCountry].length === 0) {
    game.landMarket[landCountry] = generateLandListingsForCountry(landCountry);
  }
  (game.properties || []).forEach(p => {
    p.country ??= activeCountry;
    p.city ??= game.player?.city || "Lisboa";
    if (p.status === "rented_out" && typeof ensurePropertyTenant === "function") {
      ensurePropertyTenant(p);
    }
  });
}

function createTenantForProperty(prop) {
  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  const name = typeof generateName === "function" ? generateName(sex) : (sex === "Feminino" ? "Inês" : "Tiago");
  const surname = typeof surnames !== "undefined" ? randomFrom(surnames) : "Silva";
  const age = randomNumber(22, 58);
  const reliable = Math.random() < 0.78;
  const avatarCustom = typeof createNpcOnlyAvatarCustom === "function"
    ? createNpcOnlyAvatarCustom(sex)
    : (typeof createDefaultAvatarCustom === "function" ? createDefaultAvatarCustom(sex, randomNumber(1, 20)) : null);
  return {
    id: createId("tenant"),
    name,
    surname,
    sex,
    age,
    avatarCustom,
    reliability: reliable ? "pontual" : "instavel",
    contractMonths: randomFrom([12, 24, 36]),
    rentOwed: 0,
    needsRepair: false,
    repairCost: 0
  };
}

function ensurePropertyTenant(prop) {
  if (!prop || prop.status !== "rented_out") return null;
  prop.managedByAgency = Boolean(prop.managedByAgency);
  if (!prop.tenant && !prop.vacant) {
    prop.tenant = createTenantForProperty(prop);
  }
  return prop.tenant;
}

function openPropertyTenantModal(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop) return;
  if (prop.status !== "rented_out") {
    showToast("Este imóvel não está em regime de arrendamento.");
    return;
  }
  ensurePropertyTenant(prop);
  const t = prop.tenant;
  const cMeta = getCountryRealEstateMeta(prop.country || game.player.country);
  const monthlyRent = Math.round((prop.rentalIncomeAnnual || 0) / 12);
  const agencyFeeMonthly = Math.round(monthlyRent * 0.10);
  const modal = $("customModal");
  if (!modal) return;

  const tenantBlock = t ? `
    <div style="display:flex; align-items:center; gap:12px; padding:10px; border:1px solid var(--border-color); border-radius:12px; margin:10px 0;">
      <div class="person-avatar">${typeof renderAvatarImgHTML === "function" ? renderAvatarImgHTML(t, false, t.name) : "👤"}</div>
      <div style="flex:1; min-width:0;">
        <strong>${escapeHTML(t.name)} ${escapeHTML(t.surname)}</strong>
        <small style="display:block;">${t.age} anos · Perfil: <strong style="color:${t.reliability === "pontual" ? "var(--success-color)" : "var(--danger-color)"};">${t.reliability === "pontual" ? "Pontual" : "Irregular"}</strong></small>
        <small style="display:block;">Contrato restante: ${t.contractMonths} meses</small>
      </div>
    </div>
    ${t.rentOwed > 0 ? `<div class="event-item negative" style="margin:8px 0;">⚠️ Renda em atraso: <strong>${money(t.rentOwed)}</strong></div>` : ""}
    ${t.needsRepair ? `<div class="event-item neutral" style="margin:8px 0;">🔧 Pedido de reparação pendente: <strong>${money(t.repairCost || 350)}</strong> (bloqueia parte da renda se ignorado).</div>` : ""}
  ` : `
    <div class="event-item neutral" style="margin:10px 0;">🏚️ Imóvel temporariamente devoluto (sem inquilino).</div>
  `;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Gestão de Inquilino">
      <h3>🔑 Gestão do Imóvel</h3>
      <p class="muted" style="margin-bottom:8px;">${cMeta.flag} ${escapeHTML(prop.title)} · ${money(monthlyRent)}/mês</p>
      ${tenantBlock}
      <div class="info-row"><span>Agência Imobiliária (10%)</span><strong>${prop.managedByAgency ? `Ativa (-${money(agencyFeeMonthly)}/mês)` : "Gestão Própria"}</strong></div>
      <small class="muted" style="display:block; margin-top:4px;">Com agência, rendas em atraso, arranjos e novos contratos são tratados automaticamente (ideal para imóveis no estrangeiro).</small>
      <div class="modal-buttons">
        ${t && t.rentOwed > 0 ? `<button type="button" class="primary-btn full-width" onclick="collectTenantOverdueRent('${prop.id}')">💸 Cobrar Renda em Atraso (${money(t.rentOwed)})</button>` : ""}
        ${t && t.needsRepair ? `<button type="button" class="primary-btn full-width" onclick="repairPropertyIssue('${prop.id}')">🔧 Reparar Avaria (${money(t.repairCost || 350)})</button>` : ""}
        <button type="button" class="secondary-btn full-width" onclick="togglePropertyAgency('${prop.id}')">${prop.managedByAgency ? "Cancelar Agência Imobiliária" : "🏢 Contratar Agência Imobiliária (10%)"}</button>
        ${t ? `<button type="button" class="danger-btn full-width" onclick="evictPropertyTenant('${prop.id}')">🚪 Despejar Inquilino</button>` : `<button type="button" class="primary-btn full-width" onclick="findNewPropertyTenant('${prop.id}')">🔎 Procurar Novo Inquilino (150 €)</button>`}
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function collectTenantOverdueRent(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop || !prop.tenant || !(prop.tenant.rentOwed > 0)) return;
  const owed = prop.tenant.rentOwed;
  if (Math.random() < 0.72) {
    game.player.bank += owed;
    prop.tenant.rentOwed = 0;
    addFinanceEvent(`Cobrança de renda em atraso (${prop.title}): +${money(owed)}.`);
    addEvent(`💸 ${prop.tenant.name} liquidou ${money(owed)} de rendas em atraso em "${prop.title}".`, "positive");
    showToast(`Cobrado ${money(owed)}!`);
  } else {
    const partial = Math.round(owed * 0.45);
    game.player.bank += partial;
    prop.tenant.rentOwed = Math.max(0, owed - partial);
    addFinanceEvent(`Cobrança parcial (${prop.title}): +${money(partial)}.`);
    addEvent(`⚠️ ${prop.tenant.name} pagou apenas ${money(partial)} e continua em dívida (${money(prop.tenant.rentOwed)}). Considera o despejo.`, "negative");
    showToast(`Pagou apenas ${money(partial)}.`);
  }
  saveGame();
  renderGame();
  openPropertyTenantModal(propId);
}

function repairPropertyIssue(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop || !prop.tenant || !prop.tenant.needsRepair) return;
  const cost = prop.tenant.repairCost || 350;
  if (game.player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
  game.player.bank -= cost;
  prop.tenant.needsRepair = false;
  prop.tenant.repairCost = 0;
  addFinanceEvent(`Reparação em "${prop.title}": -${money(cost)}.`);
  addEvent(`🔧 Resolvida a reparação em "${prop.title}" (${money(cost)}). O inquilino ficou satisfeito!`, "positive");
  showToast("Reparação concluída!");
  saveGame();
  renderGame();
  openPropertyTenantModal(propId);
}

function togglePropertyAgency(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop) return;
  prop.managedByAgency = !prop.managedByAgency;
  addEvent(
    prop.managedByAgency
      ? `🏢 Contrataste uma agência imobiliária (10%) para gerir "${prop.title}".`
      : `Passaste a gerir pessoalmente "${prop.title}".`,
    "neutral"
  );
  showToast(prop.managedByAgency ? "Agência contratada!" : "Agência cancelada.");
  saveGame();
  renderGame();
  openPropertyTenantModal(propId);
}

function evictPropertyTenant(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop || !prop.tenant) return;
  const name = `${prop.tenant.name} ${prop.tenant.surname}`;
  prop.tenant = null;
  prop.vacant = true;
  addEvent(`🚪 Despejaste ${name} de "${prop.title}". O imóvel está agora devoluto até encontrares novo inquilino.`, "neutral");
  showToast("Inquilino despejado.");
  saveGame();
  renderGame();
  openPropertyTenantModal(propId);
}

function findNewPropertyTenant(propId) {
  const prop = (game.properties || []).find(p => p.id === propId);
  if (!prop) return;
  const fee = 150;
  if (game.player.bank < fee) { showToast(`Precisas de ${money(fee)} para anunciar o imóvel.`); return; }
  game.player.bank -= fee;
  prop.tenant = createTenantForProperty(prop);
  prop.vacant = false;
  addFinanceEvent(`Anúncio & contrato de arrendamento (${prop.title}): -${money(fee)}.`);
  addEvent(`🔑 Novo inquilino assinou contrato em "${prop.title}": ${prop.tenant.name} ${prop.tenant.surname} (${prop.tenant.contractMonths}m).`, "positive");
  showToast("Novo inquilino encontrado!");
  saveGame();
  renderGame();
  openPropertyTenantModal(propId);
}

function generateYearlyMarket() {
  if (!game) return;
  const listings = [];
  const count = randomNumber(6, 8);
  const shuffled = [...propertyTemplates].sort(() => Math.random() - 0.5);
  const curCountry = game.player?.country || "Portugal";
  const meta = getCountryRealEstateMeta(curCountry);
  for (let i = 0; i < count; i++) {
    const tpl = shuffled[i % shuffled.length];
    const variance = 0.9 + Math.random() * 0.25;
    listings.push({
      id: createId("house"),
      title: tpl.title,
      type: tpl.type,
      country: curCountry,
      city: game.player.city,
      address: `${randomFrom(streetNames)}, n.º ${randomNumber(1, 240)}, ${game.player.city}`,
      buyPrice: Math.round((tpl.buyPrice * meta.priceMult * variance) / 500) * 500,
      rentMonthly: Math.round((tpl.rentMonthly * meta.priceMult * variance) / 10) * 10,
      happiness: tpl.happiness
    });
  }
  game.marketListings = listings;
  game.intlRealEstateListings = {};
  game.landMarket = {};
  ensureRealEstateState();
  if (typeof generateVehicleMarket === "function") {
    generateVehicleMarket();
  }
  if (typeof generateAuctionLots === "function") {
    game.auctionHouse = { year: game.year, lots: generateAuctionLots() };
  }
}

function openPropertyModal(listingId) {
  if (isPlayerInPrison()) { showToast("Não podes comprar nem arrendar imóveis na prisão."); return; }
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  const imtCost = Math.round(house.buyPrice * 0.035);
  const totalCash = house.buyPrice + imtCost;
  const downPayment = Math.round(house.buyPrice * 0.15);
  const hasPrimary = (game.properties || []).some(p => p.status === "primary");
  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card">
      <div style="margin-bottom: 12px;">${getHouseSVG(house.type, true)}</div>
      <h3>${escapeHTML(house.title)}</h3>
      <p class="muted" style="margin-bottom: 10px;">📍 ${escapeHTML(house.address)}</p>
      <div class="info-row"><span>Preço de Compra</span><strong>${money(house.buyPrice)}</strong></div>
      <div class="info-row"><span>IMT & Escritura (3.5%)</span><strong>${money(imtCost)}</strong></div>
      <div class="info-row"><span>Renda para Morar</span><strong>${money(house.rentMonthly)}/mês</strong></div>
      <div class="info-row"><span>Conforto</span><strong>+${house.happiness} felicidade/ano</strong></div>

      <div style="margin-top: 14px;">
        <h4>Arrendar Contrato (Habitação)</h4>
        <div style="display: flex; gap: 6px; margin-top: 6px;">
          <button class="secondary-btn" style="flex:1" onclick="rentProperty('${house.id}', 12)">12 Meses</button>
          <button class="secondary-btn" style="flex:1" onclick="rentProperty('${house.id}', 24)">24 Meses</button>
          <button class="secondary-btn" style="flex:1" onclick="rentProperty('${house.id}', 36)">36 Meses</button>
        </div>
      </div>

      <div style="margin-top: 14px;">
        <h4>Comprar Imóvel</h4>
        ${hasPrimary ? `
          <div class="input-group" style="margin: 8px 0;">
            <label>Finalidade do Imóvel</label>
            <select id="buyPropPurposeSelect">
              <option value="primary">🏠 Mudar-me para aqui (Nova Morada Principal)</option>
              <option value="rented_out" selected>🔑 Colocar para Arrendar (Rendimento)</option>
              <option value="vacation">🏖️ Casa de Férias / 2.ª Habitação (+Moral)</option>
            </select>
          </div>
        ` : ""}
        <div class="modal-buttons" style="margin-top: 6px;">
          <button class="primary-btn full-width" onclick="buyPropertyTransfer('${house.id}', document.getElementById('buyPropPurposeSelect')?.value || 'primary')">💳 Pronto + Escritura (${money(totalCash)})</button>
          <button class="secondary-btn full-width" onclick="buyPropertyMortgage('${house.id}', document.getElementById('buyPropPurposeSelect')?.value || 'primary')">🏦 Crédito Habitação (Entrada ${money(downPayment + imtCost)})</button>
        </div>
      </div>

      <button class="danger-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function rentProperty(listingId, months) {
  if (isPlayerInPrison()) { showToast("Indisponível enquanto estás na prisão."); return; }
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  if (game.player.bank < house.rentMonthly * 2) { showToast("Precisas de 2 meses de caução."); return; }

  game.player.bank -= house.rentMonthly * 2;
  game.player.activeRental = {
    title: house.title,
    type: house.type,
    country: house.country || game.player.country,
    city: house.city || game.player.city,
    address: house.address,
    rentMonthly: house.rentMonthly,
    monthsRemaining: months,
    happiness: house.happiness
  };
  addEvent(`Assinaste contrato de arrendamento (${months} meses) em ${house.address}! 🔑`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
}

function notifyPartnerOnLuxuryPurchase(itemLabel, price) {
  if (!game || price < 250000) return;
  const partner = (game.family || []).find(f => f.alive && ["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado"].includes(f.relation));
  if (!partner) return;
  partner.relationship = clamp((partner.relationship ?? 60) + 6);
  addEvent(`💬 ${partner.name} ficou impressionado/a com a tua nova compra: ${itemLabel}! (+6% Relação)`, "positive");
}

function buyPropertyTransfer(listingId, chosenPurpose = "primary") {
  if (isPlayerInPrison()) { showToast("Indisponível enquanto estás na prisão."); return; }
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  if (!game.player.bankAccount) { showToast("Abre primeiro uma conta bancária!"); return; }
  const imtCost = Math.round(house.buyPrice * 0.035);
  const totalCost = house.buyPrice + imtCost;
  if (game.player.bank < totalCost) { showToast(`Precisas de ${money(totalCost)} (inclui IMT e escritura).`); return; }

  game.player.bank -= totalCost;
  const hasPrimary = game.properties.some(p => p.status === "primary");
  const finalStatus = !hasPrimary ? "primary" : (["primary", "rented_out", "vacation"].includes(chosenPurpose) ? chosenPurpose : "rented_out");
  if (finalStatus === "primary") {
    game.properties.forEach(p => { if (p.status === "primary") p.status = "rented_out"; });
  }
  game.properties.push({
    id: createId("prop"),
    title: house.title,
    type: house.type,
    country: house.country || game.player.country,
    city: house.city || game.player.city,
    address: house.address,
    value: house.buyPrice,
    mortgageRemaining: 0,
    annualPayment: 0,
    status: finalStatus,
    rentalIncomeAnnual: house.rentMonthly * 12,
    happiness: house.happiness
  });
  game.marketListings = game.marketListings.filter(h => h.id !== listingId);
  addFinanceEvent(`Compra de "${house.title}" + IMT/Escritura (${money(imtCost)}): -${money(totalCost)}.`);
  addEvent(`Compraste "${house.title}" a pronto (${finalStatus === "vacation" ? "Casa de Férias" : finalStatus === "rented_out" ? "Para Arrendar" : "Habitação Própria"})! 🏡`, "positive");
  notifyPartnerOnLuxuryPurchase(house.title, house.buyPrice);
  closeCustomModal();
  saveGame();
  renderGame();
}

function buyPropertyMortgage(listingId, chosenPurpose = "primary") {
  if (isPlayerInPrison()) { showToast("Indisponível enquanto estás na prisão."); return; }
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  if (!game.player.bankAccount) { showToast("Abre primeiro uma conta bancária!"); return; }
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }

  const imtCost = Math.round(house.buyPrice * 0.035);
  const downPayment = Math.round(house.buyPrice * 0.15);
  const upfrontTotal = downPayment + imtCost;
  if (game.player.bank < upfrontTotal) { showToast(`Precisas de ${money(upfrontTotal)} (15% entrada + IMT/escritura).`); return; }

  const loanAmount = house.buyPrice - downPayment;
  const rate = Math.max(0.01, game.player.bankAccount.interestRate || 0.035);
  const annualPayment = Math.round((loanAmount * rate) / (1 - Math.pow(1 + rate, -25)));

  game.player.bank -= upfrontTotal;
  game.player.debt += loanAmount;
  const hasPrimary = game.properties.some(p => p.status === "primary");
  const finalStatus = !hasPrimary ? "primary" : (["primary", "rented_out", "vacation"].includes(chosenPurpose) ? chosenPurpose : "rented_out");
  if (finalStatus === "primary") {
    game.properties.forEach(p => { if (p.status === "primary") p.status = "rented_out"; });
  }

  game.properties.push({
    id: createId("prop"),
    title: house.title,
    type: house.type,
    country: house.country || game.player.country,
    city: house.city || game.player.city,
    address: house.address,
    value: house.buyPrice,
    mortgageRemaining: loanAmount,
    annualPayment,
    interestRate: rate,
    status: finalStatus,
    rentalIncomeAnnual: house.rentMonthly * 12,
    happiness: house.happiness
  });
  game.marketListings = game.marketListings.filter(h => h.id !== listingId);
  addFinanceEvent(`Entrada + IMT/Escritura ("${house.title}"): -${money(upfrontTotal)}.`);
  addEvent(`Crédito Habitação aprovado para "${house.title}"! 🏦🏡`, "positive");
  notifyPartnerOnLuxuryPurchase(house.title, house.buyPrice);
  closeCustomModal();
  saveGame();
  renderGame();
}

function openInvestmentsRealEstateShortcut(subTab = "rentals") {
  ensureRealEstateState();
  const inv = ensureInvestmentsState();
  if (inv) inv.activeTab = "realestate";
  game.realEstateUi.subTab = subTab;
  showTab("patrimonyTab");
  openPatrimonySub("subInvestments");
  saveGame();
}

function renderHousingSection() {
  const container = $("housingSectionContainer");
  if (!container) return;
  const player = game.player;

  let html = `<div class="panel"><h3>🏡 Habitação Pessoal (${escapeHTML(player.city)}, ${escapeHTML(player.country)})</h3>`;
  if (player.activeRental) {
    html += `<div class="person-card" style="flex-direction: column; align-items: flex-start; margin-bottom: 10px; background: #eff6ff; border-color: #bfdbfe;"><strong>Arrendado: ${escapeHTML(player.activeRental.title)}</strong><small>📍 ${escapeHTML(player.activeRental.address)}</small><small>Renda: ${money(player.activeRental.rentMonthly)}/mês (${player.activeRental.monthsRemaining} meses restantes)</small></div>`;
  }
  html += `
    <div class="re-shortcut-box">
      <div>
        <strong style="display:block; font-size:0.86rem;">📈 Queres investir para arrendar ou comprar terrenos?</strong>
        <small class="muted">Imóveis no país e no estrangeiro e construção personalizada estão em Investimentos › Imobiliário.</small>
      </div>
      <button type="button" class="small-btn" onclick="openInvestmentsRealEstateShortcut('rentals')">Abrir Imobiliário ›</button>
    </div>
  `;
  html += `<h4 style="margin-top: 10px;">Casas & Apartamentos para Viver</h4><div class="button-list">`;
  game.marketListings.forEach(h => {
    html += `
      <div class="person-card house-card" onclick="openPropertyModal('${h.id}')">
        <div style="width: 92px; flex-shrink: 0;">${getHouseSVG(h.type)}</div>
        <div style="flex: 1; margin-left: 10px;">
          <strong>${escapeHTML(h.title)}</strong>
          <small style="display:block;">Compra: ${money(h.buyPrice)} · Renda: ${money(h.rentMonthly)}/mês</small>
        </div>
      </div>
    `;
  });
  html += `</div></div>`;
  container.innerHTML = html;
}

function processHousingPeriod(stepMonths = 12) {
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;

  if (player.activeRental) {
    const payMonths = Math.min(months, Math.max(0, Number(player.activeRental.monthsRemaining) || 0));
    if (payMonths > 0) {
      const rentCost = Math.round(player.activeRental.rentMonthly * payMonths);
      player.bank -= rentCost;
      if (rentCost > 0) {
        addFinanceEvent(`Renda da habitação (${payMonths}m): -${money(rentCost)}.`);
      }
      player.activeRental.monthsRemaining -= payMonths;
      player.happiness = clamp(player.happiness + (months >= 6 ? 1 : 0.5));
    }
    if (player.activeRental.monthsRemaining <= 0) {
      addEvent(`O contrato de arrendamento de "${player.activeRental.title}" terminou.`, "neutral");
      player.activeRental = null;
    }
  }

  let totalRentIncome = 0;
  let totalMortgageCash = 0;
  let totalMortgagePrincipal = 0;
  let totalMortgageInterest = 0;
  let totalPropertyTax = 0;

  game.properties.forEach(p => {
    p.renovatedThisPeriod = false;
    const countryMeta = getCountryRealEstateMeta(p.country || player.country);
    const eventNudge = game.worldMarketEvent?.tone === "positive" ? 0.015 : (game.worldMarketEvent?.tone === "negative" ? -0.015 : 0);
    const annualDelta = ((Math.random() * 0.08) - 0.02) + (countryMeta.appBias || 0.025) + eventNudge;
    const marketDelta = annualDelta * ratio;

    p.value = Math.max(10000, Math.round(p.value * (1 + marketDelta)));
    p.rentalIncomeAnnual = Math.max(600, Math.round(p.rentalIncomeAnnual * (1 + marketDelta * 0.6)));

    if (p.mortgageRemaining > 0) {
      const rate = p.interestRate ?? player.bankAccount?.interestRate ?? 0.035;
      const interestPart = Math.round(p.mortgageRemaining * rate * ratio);
      const scheduledPay = Math.round((p.annualPayment || (p.mortgageRemaining / 15 + interestPart)) * ratio);
      const minPrincipal = Math.round((p.value * 0.034) * ratio);
      const principalPaid = Math.min(p.mortgageRemaining, Math.max(1, scheduledPay - interestPart, minPrincipal));
      const totalDue = principalPaid + interestPart;

      player.bank -= totalDue;
      p.mortgageRemaining = Math.max(0, p.mortgageRemaining - principalPaid);
      player.debt = Math.max(0, player.debt - principalPaid);
      totalMortgageCash += totalDue;
      totalMortgagePrincipal += principalPaid;
      totalMortgageInterest += interestPart;
    }
    if (p.status === "rented_out") {
      if (p.vacant && p.managedByAgency) {
        p.tenant = createTenantForProperty(p);
        p.vacant = false;
      }
      if (!p.vacant) {
        ensurePropertyTenant(p);
        const t = p.tenant;
        const grossRent = Math.round((p.rentalIncomeAnnual || 0) * ratio);
        const agencyCut = p.managedByAgency ? Math.round(grossRent * 0.10) : 0;

        // Gestão de inquilinos reais: atrasos, reparações e fim de contrato
        let collected = grossRent - agencyCut;
        if (t) {
          t.contractMonths = Math.max(0, (Number(t.contractMonths) || 12) - months);
          if (!p.managedByAgency) {
            const lateChance = t.reliability === "instavel" ? 0.30 * ratio : 0.06 * ratio;
            if (Math.random() < lateChance) {
              const delayed = Math.round(grossRent * 0.45);
              t.rentOwed = (t.rentOwed || 0) + delayed;
              collected = Math.max(0, collected - delayed);
              addEvent(`⚠️ ${t.name} ${t.surname} atrasou ${money(delayed)} na renda de "${p.title}". Vai a Portefólio para cobrar!`, "negative");
            }
            if (!t.needsRepair && Math.random() < 0.16 * ratio) {
              t.needsRepair = true;
              t.repairCost = Math.round(Math.max(220, p.value * 0.0045));
              addEvent(`🔧 ${t.name} pediu uma reparação (${money(t.repairCost)}) em "${p.title}".`, "neutral");
            } else if (t.needsRepair) {
              collected = Math.round(collected * 0.72);
            }
          } else {
            // Agência trata de pequenas avarias automaticamente com pequeno custo
            if (Math.random() < 0.10 * ratio) {
              const autoRep = Math.round(Math.max(150, p.value * 0.0025));
              collected = Math.max(0, collected - autoRep);
            }
            t.needsRepair = false;
            t.rentOwed = 0;
          }

          if (t.contractMonths <= 0) {
            if (p.managedByAgency || Math.random() < 0.65) {
              t.contractMonths = randomFrom([12, 24]);
            } else {
              p.tenant = null;
              p.vacant = true;
              addEvent(`📄 Terminou o contrato de ${t.name} em "${p.title}". Precisas de procurar novo inquilino.`, "neutral");
            }
          }
        }
        if (collected > 0) {
          player.bank += collected;
          totalRentIncome += collected;
        }
      }
    } else if (p.status === "primary") {
      if (!isPlayerInPrison()) player.happiness = clamp(player.happiness + 3 * ratio);
    } else if (p.status === "vacation") {
      if (!isPlayerInPrison()) player.happiness = clamp(player.happiness + 4 * ratio);
    }

    // IMI anual e manutenção básica (0.45% do valor do imóvel/ano)
    const propTaxAndUpkeep = Math.round((p.value || 0) * 0.0045 * ratio);
    if (propTaxAndUpkeep > 0) {
      player.bank -= propTaxAndUpkeep;
      totalPropertyTax += propTaxAndUpkeep;
    }
  });

  // Terrenos também valorizam com o tempo
  (game.landPlots || []).forEach(lot => {
    const cMeta = getCountryRealEstateMeta(lot.country || player.country);
    const annualLandApp = 0.025 + (cMeta.appBias || 0.025) * 0.8 + (Math.random() * 0.04 - 0.01);
    lot.value = Math.max(5000, Math.round(lot.value * (1 + annualLandApp * ratio)));
  });

  if (totalMortgageCash > 0) {
    addFinanceEvent(`Crédito habitação (${months}m): -${money(totalMortgageCash)} (capital ${money(totalMortgagePrincipal)} + juros ${money(totalMortgageInterest)}).`);
  }
  if (totalPropertyTax > 0) {
    addFinanceEvent(`IMI & manutenção de imóveis (${months}m): -${money(totalPropertyTax)}.`);
  }
  if (totalRentIncome > 0) {
    addFinanceEvent(`Rendas líquidas recebidas (${months}m): +${money(totalRentIncome)}.`);
  }
}

function processHousingYear() {
  processHousingPeriod(12);
}

function togglePropertyStatus(propId, explicitStatus = null) {
  const prop = game.properties.find(p => p.id === propId);
  if (!prop) return;
  const target = explicitStatus || (prop.status === "primary" ? "rented_out" : (prop.status === "rented_out" ? "vacation" : "primary"));
  if (target === "primary") {
    const propCountry = prop.country || game.player.country;
    if (propCountry !== game.player.country) {
      showToast(`Este imóvel fica em ${propCountry}. Imigra para lá para morares nele!`);
      return;
    }
    game.properties.forEach(p => { if (p.status === "primary") p.status = "rented_out"; });
    prop.status = "primary";
    prop.tenant = null;
    prop.vacant = false;
    addEvent(`Definiste "${prop.title}" como tua moradia principal.`, "positive");
  } else if (target === "vacation") {
    prop.status = "vacation";
    prop.tenant = null;
    prop.vacant = false;
    addEvent(`Reservaste "${prop.title}" como Casa de Férias / 2.ª Habitação! 🏖️`, "positive");
  } else {
    prop.status = "rented_out";
    addEvent(`Colocaste "${prop.title}" a arrendar.`, "positive");
  }
  saveGame();
  renderGame();
}

function renovateProperty(propId) {
  const prop = game.properties.find(p => p.id === propId);
  if (!prop) return;
  if (prop.renovatedThisPeriod) {
    showToast("Este imóvel já foi remodelado neste período.");
    return;
  }
  const cost = Math.max(2500, Math.round(prop.value * 0.10));
  if (game.player.bank < cost) {
    showToast(`Precisas de ${money(cost)} para remodelar este imóvel.`);
    return;
  }
  openConfirmModal({
    title: "🔧 Remodelar Imóvel",
    message: `Investir ${money(cost)} na remodelação de "${prop.title}"? O valor de mercado sobe ~12% e a renda anual ~15%.`,
    confirmText: `Remodelar (${money(cost)})`,
    confirmClass: "primary-btn",
    onConfirm: () => {
      const target = game.properties.find(p => p.id === propId);
      if (!target || game.player.bank < cost) return;
      game.player.bank -= cost;
      target.value = Math.round(target.value * 1.12);
      target.rentalIncomeAnnual = Math.round((target.rentalIncomeAnnual || 3600) * 1.15);
      target.happiness = (target.happiness || 12) + 2;
      target.renovatedThisPeriod = true;
      addFinanceEvent(`Remodelação de "${target.title}": -${money(cost)}.`);
      addEvent(`Remodelaste "${target.title}"! Renda e valor de mercado aumentaram. 🔧🏡`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function sellProperty(propId) {
  const prop = game.properties.find(p => p.id === propId);
  if (!prop) return;
  const mortgage = prop.mortgageRemaining || 0;
  const net = prop.value - mortgage;

  const msg = mortgage > 0
    ? `Vender "${prop.title}" por ${money(prop.value)}? O crédito em dívida (${money(mortgage)}) é pago com a venda e recebes ${money(net)}.`
    : `Tens a certeza de que queres vender "${prop.title}" por ${money(prop.value)}?`;

  openConfirmModal({
    title: "🏡 Vender Imóvel",
    message: msg,
    confirmText: "Vender Imóvel",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const idx = game.properties.findIndex(p => p.id === propId);
      if (idx === -1) return;
      game.player.bank += net;
      if (mortgage > 0) {
        game.player.debt = Math.max(0, game.player.debt - mortgage);
      }
      game.properties.splice(idx, 1);
      addFinanceEvent(`Venda do imóvel "${prop.title}": ${net >= 0 ? "+" : ""}${money(net)}.`);
      addEvent(
        net >= 0
          ? `Vendeste o imóvel "${prop.title}" e recebeste ${money(net)}.`
          : `Vendeste o imóvel "${prop.title}", mas o valor não cobriu toda a hipoteca (${money(net)}).`,
        net >= 0 ? "positive" : "negative"
      );
      settleFinances();
      saveGame();
      renderGame();
    }
  });
}

function sellLandPlot(landId) {
  ensureRealEstateState();
  const lot = (game.landPlots || []).find(l => l.id === landId);
  if (!lot) return;
  openConfirmModal({
    title: "🧱 Vender Terreno",
    message: `Vender "${lot.title}" (${lot.areaSqm} m² · ${lot.city}, ${lot.country}) por ${money(lot.value)}?`,
    confirmText: `Vender (${money(lot.value)})`,
    confirmClass: "danger-btn",
    onConfirm: () => {
      const idx = (game.landPlots || []).findIndex(l => l.id === landId);
      if (idx === -1) return;
      game.player.bank += lot.value;
      game.landPlots.splice(idx, 1);
      addFinanceEvent(`Venda de terreno "${lot.title}": +${money(lot.value)}.`);
      addEvent(`Vendeste o terreno "${lot.title}" por ${money(lot.value)}.`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function sellVehicle(vehId) {
  const veh = game.vehicles.find(v => v.id === vehId);
  if (!veh) return;
  const sellPrice = Math.round(veh.value * 0.82);
  const loanLeft = Math.max(0, Math.round(Number(veh.loanRemaining) || 0));
  const netProceeds = sellPrice - loanLeft;

  const msg = loanLeft > 0
    ? `Vender "${veh.name}" por ${money(sellPrice)}? O crédito automóvel em dívida (${money(loanLeft)}) será liquidado automaticamente (${netProceeds >= 0 ? `recebes ${money(netProceeds)}` : `tens de cobrir ${money(Math.abs(netProceeds))}`}).`
    : `Queres vender "${veh.name}" pelo valor de mercado atual (${money(sellPrice)})?`;

  openConfirmModal({
    title: "🚗 Vender Veículo",
    message: msg,
    confirmText: "Vender Veículo",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const idx = game.vehicles.findIndex(v => v.id === vehId);
      if (idx === -1) return;
      if (netProceeds < 0 && game.player.bank < Math.abs(netProceeds)) {
        showToast(`Precisas de ${money(Math.abs(netProceeds))} em conta para liquidar o remanescente do crédito.`);
        return;
      }
      game.player.bank += netProceeds;
      if (loanLeft > 0) {
        game.player.debt = Math.max(0, (Number(game.player.debt) || 0) - loanLeft);
      }
      game.vehicles.splice(idx, 1);
      addFinanceEvent(`Venda do veículo "${veh.name}": ${netProceeds >= 0 ? "+" : ""}${money(netProceeds)}${loanLeft > 0 ? ` (crédito liquidado -${money(loanLeft)})` : ""}.`);
      addEvent(`Vendeste o veículo "${veh.name}" por ${money(sellPrice)}${loanLeft > 0 ? ` (líquido ${money(netProceeds)})` : ""}.`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function renderMyAssets() {
  const container = $("myAssetsContainer");
  if (!container) return;
  ensureRealEstateState();
  game.vehicles ??= [];

  const dealershipStocks = [];
  (game.businesses || []).forEach(b => {
    if (b.typeId === "dealership" && b.ops && Array.isArray(b.ops.inventory) && b.ops.inventory.length > 0) {
      b.ops.inventory.forEach(item => {
        dealershipStocks.push({ biz: b, item });
      });
    }
  });

  let html = `<div class="panel"><h3>🏡 Os Teus Imóveis & Bens</h3>`;
  if (game.properties.length === 0 && (game.landPlots || []).length === 0 && game.vehicles.length === 0 && dealershipStocks.length === 0 && (game.pets || []).length === 0) {
    html += `<p class="muted">Ainda não tens imóveis, terrenos nem veículos comprados. Visita o Mercado ou Investimentos!</p>`;
  }

  game.properties.forEach(p => {
    const pCountry = p.country || game.player.country;
    const cMeta = getCountryRealEstateMeta(pCountry);
    const isForeign = pCountry !== game.player.country;
    const tenantAlert = p.status === "rented_out" && (p.vacant || p.tenant?.rentOwed > 0 || p.tenant?.needsRepair);
    const statusLbl = p.status === "primary"
      ? "🏠 Moradia Principal"
      : p.status === "vacation"
        ? "🏖️ Casa de Férias / 2.ª Habitação"
        : (p.vacant
          ? "🏚️ Devoluto (sem inquilino)"
          : `💰 A Arrendar (+${money(p.rentalIncomeAnnual)}/ano${p.managedByAgency ? " · Agência" : ""})`);
    html += `
      <div class="person-card" style="flex-direction: column; align-items: flex-start; margin-bottom: 8px;">
        <div style="display:flex; align-items:center; gap:10px; width:100%;">
          <div style="width:92px; flex-shrink:0;">${getHouseSVG(p)}</div>
          <div style="flex:1; min-width:0;">
            <strong>${escapeHTML(p.title)}</strong>
            <small style="display:block;">${cMeta.flag} ${escapeHTML(p.address)}</small>
            <small style="color: ${tenantAlert ? "var(--danger-color)" : "var(--success-color)"};">${statusLbl}${isForeign ? " · Estrangeiro" : ""}</small>
            ${p.status === "rented_out" && p.tenant ? `<small style="display:block;">Inquilino: ${escapeHTML(p.tenant.name)} ${escapeHTML(p.tenant.surname)}${p.tenant.rentOwed > 0 ? ` · Dívida ${money(p.tenant.rentOwed)}` : ""}${p.tenant.needsRepair ? " · 🔧 Avaria" : ""}</small>` : ""}
            ${p.mortgageRemaining > 0 ? `<small style="display:block; color: var(--danger-color);">Crédito em dívida: ${money(p.mortgageRemaining)}</small>` : ""}
          </div>
        </div>
        <div style="display: flex; gap: 6px; width: 100%; margin-top: 6px; flex-wrap: wrap;">
          ${p.status === "rented_out" ? `<button class="small-btn" style="flex: 1;" onclick="openPropertyTenantModal('${p.id}')">🔑 Inquilino</button>` : ""}
          ${p.status !== "primary" ? `<button class="small-btn" style="flex: 1;" onclick="togglePropertyStatus('${p.id}', 'primary')">🏠 Morar</button>` : ""}
          ${p.status !== "rented_out" ? `<button class="small-btn" style="flex: 1;" onclick="togglePropertyStatus('${p.id}', 'rented_out')">🔑 Arrendar</button>` : ""}
          ${p.status !== "vacation" ? `<button class="small-btn" style="flex: 1;" onclick="togglePropertyStatus('${p.id}', 'vacation')">🏖️ Férias</button>` : ""}
          <button class="small-btn danger-btn" style="flex: 1;" onclick="sellProperty('${p.id}')">Vender (${money(p.value)})</button>
        </div>
      </div>
    `;
  });

  if ((game.landPlots || []).length > 0) {
    html += `<h4 style="margin-top: 15px;">🧱 Terrenos por Construir</h4><div class="button-list" style="margin-top: 8px;">`;
    game.landPlots.forEach(lot => {
      const cMeta = getCountryRealEstateMeta(lot.country || game.player.country);
      html += `
        <div class="person-card" style="flex-direction: column; align-items: flex-start;">
          <div style="display:flex; align-items:center; gap:10px; width:100%;">
            <div style="width:92px; flex-shrink:0;">${getHouseSVG(lot.terrainType)}</div>
            <div style="flex:1; min-width:0;">
              <strong>${escapeHTML(lot.title)}</strong>
              <small style="display:block;">${cMeta.flag} ${escapeHTML(lot.city)}, ${escapeHTML(lot.country)} · ${lot.areaSqm} m²</small>
              <small style="display:block; color: var(--success-color);">Valor atual: ${money(lot.value)}</small>
            </div>
          </div>
          <div style="display:flex; gap:6px; width:100%; margin-top:6px;">
            <button type="button" class="small-btn" style="flex:1;" onclick="openCustomHouseBuilderModal('${lot.id}')">🏗️ Construir Casa</button>
            <button type="button" class="small-btn danger-btn" style="flex:1;" onclick="sellLandPlot('${lot.id}')">Vender (${money(lot.value)})</button>
          </div>
        </div>
      `;
    });
    html += `</div>`;
  }

  if (game.vehicles.length > 0) {
    html += `<h4 style="margin-top: 15px;">🚘 Garagem, Hangar & Marina (${game.vehicles.length})</h4><div class="button-list" style="margin-top: 8px;">`;
    game.vehicles.forEach(v => {
      const svg = getVehicle3DSVG(v.type || "car", v.visual || (v.type === "bike" ? "yamaha_aerox" : "toyota_yaris"), v.color || "#3b82f6", v.imageSrc || null);
      const ageYears = Math.floor((v.ageMonths || 0) / 12);
      const isClassic = v.isClassic && ageYears >= 18;
      const cond = Math.round(v.condition ?? 100);
      const isRoad = !v.type || v.type === "car" || v.type === "bike";
      const kmText = isRoad
        ? (typeof formatKm === "function" ? formatKm(v.km || 0) : `${v.km || 0} km`)
        : `${Math.round(v.hoursUsed || 0)}h uso`;
      const insLbl = v.insuranceTier === "full" ? "Danos Próprios" : "Terceiros";
      const loanTxt = (Number(v.loanRemaining) || 0) > 0 ? ` · 🏦 Dívida ${money(v.loanRemaining)}` : "";
      const alertTxt = (isRoad && v.inspectionDue) ? " · ⚠️ IPO em falta" : (cond < 60 ? " · 🔧 Precisa revisão" : "");
      const assignedStaff = typeof getPrivateStaffForVehicle === "function" ? getPrivateStaffForVehicle(v.id) : null;
      const staffBadge = assignedStaff
        ? ` · ${assignedStaff.icon} ${escapeHTML(assignedStaff.name)}${assignedStaff.assignedFamilyName ? ` (p/ ${escapeHTML(assignedStaff.assignedFamilyName)})` : ""}`
        : "";
      html += `
        <div class="vehicle-row" style="cursor:pointer;" onclick="openVehicleGarageModal('${v.id}')">
          <div class="vehicle-thumb">${svg}</div>
          <div class="vehicle-row-info">
            <strong>${escapeHTML(v.name)} ${isClassic ? "🏆" : ""}${v.chauffeurSpec ? " 🎩" : ""}</strong>
            <small><span class="color-swatch-dot" style="background:${escapeHTML(v.color || "#3b82f6")};"></span>${escapeHTML(v.colorName || "Cor padrão")} · ${kmText} · Estado ${cond}%${staffBadge}</small>
            <small style="color:${alertTxt ? "var(--danger-color)" : "var(--text-muted)"};">${money(v.value)} · ${ageYears}a · ${insLbl}${loanTxt}${alertTxt}</small>
          </div>
          <button type="button" class="small-btn" onclick="event.stopPropagation(); openVehicleGarageModal('${v.id}')">🔧 Gerir</button>
        </div>
      `;
    });
    html += `</div>`;
  }

  if (dealershipStocks.length > 0) {
    html += `
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top: 16px;">
        <h4 style="margin:0;">🅿️ Viaturas no Parque do Stand (${dealershipStocks.length})</h4>
      </div>
      <p class="muted" style="margin:4px 0 8px; font-size:0.8rem;">Carros comprados na tua empresa ficam no parque do Stand para venda. Podes transferir qualquer um para a tua Garagem Pessoal abaixo:</p>
      <div class="button-list">
    `;
    dealershipStocks.forEach(({ biz, item }) => {
      const svg = getVehicle3DSVG(item.type || "car", item.visual || (item.type === "bike" ? "yamaha_aerox" : "toyota_yaris"), item.colorHex || "#3b82f6", item.imageSrc || null);
      const kmText = typeof formatKm === "function" ? formatKm(item.km || 0) : `${item.km || 0} km`;
      html += `
        <div class="vehicle-row">
          <div class="vehicle-thumb">${svg}</div>
          <div class="vehicle-row-info">
            <strong>${escapeHTML(item.brand || "")} ${escapeHTML(item.name || "")}</strong>
            <small><span class="color-swatch-dot" style="background:${escapeHTML(item.colorHex || "#3b82f6")};"></span>${escapeHTML(item.colorName || "Cor padrão")} · ${kmText} · Estado ${Math.round(item.condition ?? 90)}%</small>
            <small style="color:var(--text-muted);">🏢 ${escapeHTML(biz.name)} · Preço stand: ${money(item.askPrice || item.marketValue || item.buyCost)}</small>
          </div>
          <button type="button" class="small-btn" onclick="transferDealershipVehicleToGarage('${biz.id}', '${item.id}')">🚘 P/ Garagem</button>
        </div>
      `;
    });
    html += `</div>`;
  }

  if ((game.pets || []).length > 0) {
    html += `<h4 style="margin-top: 15px;">🐾 Animais de Estimação (${game.pets.length})</h4><div class="button-list" style="margin-top: 8px;">`;
    game.pets.forEach(pet => {
      html += `
        <div class="person-card" style="justify-content:space-between;">
          <div>
            <strong>${pet.icon} ${escapeHTML(pet.name)} (${escapeHTML(pet.breed)})</strong>
            <small style="display:block;">${pet.age} anos · Saúde ${Math.round(pet.health)}% · ${money(pet.monthlyCost)}/mês</small>
          </div>
          <button type="button" class="small-btn" onclick="showTab('activitiesTab'); if (typeof setPetsOpen === 'function') setPetsOpen(true);">Cuidar</button>
        </div>
      `;
    });
    html += `</div>`;
  }

  html += `</div>`;
  container.innerHTML = html;
}

/* =========================================
   VEÍCULOS & CARTAS
========================================= */

function takeLicense(licenseKey) {
  const player = game.player;
  const rule = licenseRules[licenseKey];
  if (!rule) return;
  player.licenses ??= {};
  if (player.licenses[licenseKey]) {
    showToast("Já tens esta carta!");
    return;
  }
  if (player.age < rule.minAge) {
    showToast(`Precisas de ter pelo menos ${rule.minAge} anos.`);
    return;
  }
  if (player.bank < rule.cost) {
    showToast(`Sem saldo suficiente (${money(rule.cost)}).`);
    return;
  }

  player.bank -= rule.cost;
  player.licenses[licenseKey] = true;
  const licIcon = licenseKey === "plane" ? "✈️" : licenseKey === "helicopter" ? "🚁" : licenseKey === "boat" ? "⚓" : "🚗🏍️";
  addFinanceEvent(`Emissão de ${rule.name}: -${money(rule.cost)}.`);
  addEvent(`Obtiveste a ${rule.name}! ${licIcon}`, "positive");
  showToast(`${licIcon} ${rule.name} obtida!`);
  saveGame();
  renderGame();
}

function getVehicleTemplateList(type) {
  if (type === "bike") return availableBikes;
  if (type === "plane" || type === "helicopter") {
    return typeof availableAviation !== "undefined" ? availableAviation : [];
  }
  if (type === "boat") {
    return typeof availableBoats !== "undefined" ? availableBoats : [];
  }
  return availableCars;
}

function getRequiredStaffRoleForVehicleType(type) {
  if (type === "plane") return "jet_pilot";
  if (type === "helicopter") return "heli_pilot";
  if (type === "boat") return "captain";
  if (type === "car") return "chauffeur";
  return null;
}

function canOperateVehicle(reqLicense, vehicleType = "car") {
  const player = game?.player;
  const hasLic = Boolean(player?.licenses?.[reqLicense]);
  if (hasLic) {
    return { ok: true, via: "license", staffMember: null, staffRoleId: getRequiredStaffRoleForVehicleType(vehicleType) };
  }
  const roleId = getRequiredStaffRoleForVehicleType(vehicleType);
  if (roleId && typeof ensurePrivateStaffState === "function") {
    const staffList = ensurePrivateStaffState();
    const staffMember = staffList.find(s => s.roleId === roleId) || null;
    if (staffMember) {
      return { ok: true, via: "staff", staffMember, staffRoleId: roleId };
    }
  }
  return { ok: false, via: "none", staffMember: null, staffRoleId: roleId };
}

function buildFixedVehicleListings(pool, forcedType = null) {
  return (pool || []).map(tpl => {
    const vType = forcedType || tpl.type || "car";
    const colorOpts = typeof getVehicleColorOptions === "function"
      ? getVehicleColorOptions(vType, tpl)
      : [{ id: "base", name: tpl.colorName || "Cor de Fábrica", hex: tpl.color || "#1e293b", src: null }];
    const chosenColor = colorOpts[0] || { id: "base", name: tpl.colorName || "Cor de Fábrica", hex: tpl.color || "#1e293b", src: null };
    return {
      listingId: createId("vmkt"),
      templateId: tpl.id,
      type: vType,
      isUsed: false,
      brand: tpl.brand,
      name: tpl.name,
      visual: tpl.visual,
      cc: tpl.cc || "",
      category: tpl.category || "Especial",
      tier: tpl.tier || "luxury",
      reqLicense: tpl.reqLicense,
      chauffeurSpec: Boolean(tpl.chauffeurSpec),
      annualCost: tpl.annualCost,
      price: tpl.price,
      basePrice: tpl.price,
      km: 0,
      ageYears: 0,
      condition: 100,
      colorId: chosenColor.id,
      colorName: chosenColor.name,
      colorHex: chosenColor.hex,
      imageSrc: chosenColor.src
    };
  });
}

function pickRandomVehicleListings(type, isUsed) {
  const pool = type === "bike" ? availableBikes : availableCars;
  const commons = pool.filter(v => v.tier === "common").sort(() => Math.random() - 0.5);
  const mids = pool.filter(v => v.tier === "mid").sort(() => Math.random() - 0.5);
  const luxuries = pool.filter(v => v.tier === "luxury").sort(() => Math.random() - 0.5);
  const exotics = pool.filter(v => v.tier === "exotic").sort(() => Math.random() - 0.5);

  const selected = type === "bike"
    ? [...commons.slice(0, 3), ...mids.slice(0, 3), ...luxuries.slice(0, 2), ...exotics.slice(0, 2)]
    : [...commons.slice(0, 4), ...mids.slice(0, 4), ...luxuries.slice(0, 3), ...exotics.slice(0, 3)];

  return selected.sort((a, b) => a.price - b.price).map(tpl => {
    const colorOpts = typeof getVehicleColorOptions === "function"
      ? getVehicleColorOptions(type, tpl)
      : [{ id: "base", name: tpl.colorName || "Cor de Fábrica", hex: tpl.color || "#3b82f6", src: null }];
    const chosenColor = randomFrom(colorOpts);

    let km = 0;
    let ageYears = 0;
    let condition = 100;
    let price = tpl.price;
    if (isUsed) {
      ageYears = tpl.tier === "exotic" ? randomNumber(1, 7) : randomNumber(2, 13);
      const kmPerYear = tpl.tier === "exotic" ? randomNumber(2500, 6500) : (type === "bike" ? randomNumber(2200, 6500) : randomNumber(9500, 21000));
      km = Math.round((ageYears * kmPerYear) / 100) * 100;
      condition = clamp(randomNumber(52, 95) - Math.floor(ageYears * 1.4), 38, 96);
      const depMult = Math.max(0.28, 1 - ageYears * (tpl.tier === "exotic" ? 0.045 : 0.068) - (100 - condition) * 0.0025);
      price = Math.max(type === "bike" ? 650 : 1800, Math.round((tpl.price * depMult) / 100) * 100);
    }

    return {
      listingId: createId("vmkt"),
      templateId: tpl.id,
      type,
      isUsed,
      brand: tpl.brand,
      name: tpl.name,
      visual: tpl.visual,
      cc: tpl.cc || "",
      category: tpl.category || (type === "bike" ? "Motociclo" : "Automóvel"),
      tier: tpl.tier || "common",
      reqLicense: tpl.reqLicense,
      chauffeurSpec: Boolean(tpl.chauffeurSpec),
      annualCost: tpl.annualCost,
      price,
      basePrice: tpl.price,
      km,
      ageYears,
      condition,
      colorId: chosenColor.id,
      colorName: chosenColor.name,
      colorHex: chosenColor.hex,
      imageSrc: chosenColor.src
    };
  });
}

function generateVehicleMarket() {
  if (!game) return;
  const chauffeurPool = availableCars.filter(c => c.chauffeurSpec);
  game.vehicleMarket = {
    newCars: pickRandomVehicleListings("car", false),
    usedCars: pickRandomVehicleListings("car", true),
    chauffeurCars: buildFixedVehicleListings(chauffeurPool, "car"),
    newBikes: pickRandomVehicleListings("bike", false),
    usedBikes: pickRandomVehicleListings("bike", true),
    aviation: buildFixedVehicleListings(typeof availableAviation !== "undefined" ? availableAviation : []),
    boats: buildFixedVehicleListings(typeof availableBoats !== "undefined" ? availableBoats : [], "boat")
  };
}

function ensureVehicleMarket() {
  if (!game) return;
  game.vehicleUi ??= { tab: "new_cars" };
  if (!game.vehicleMarket || !Array.isArray(game.vehicleMarket.newCars) || game.vehicleMarket.newCars.length === 0) {
    generateVehicleMarket();
    return;
  }
  const needsPhotoRefresh = arr => !Array.isArray(arr) || arr.length === 0 || arr.some(x => !x.imageSrc);
  if (needsPhotoRefresh(game.vehicleMarket.chauffeurCars)) {
    game.vehicleMarket.chauffeurCars = buildFixedVehicleListings(availableCars.filter(c => c.chauffeurSpec), "car");
  }
  if (needsPhotoRefresh(game.vehicleMarket.aviation)) {
    game.vehicleMarket.aviation = buildFixedVehicleListings(typeof availableAviation !== "undefined" ? availableAviation : []);
  }
  if (needsPhotoRefresh(game.vehicleMarket.boats)) {
    game.vehicleMarket.boats = buildFixedVehicleListings(typeof availableBoats !== "undefined" ? availableBoats : [], "boat");
  }
}

function setVehicleMarketTab(tabKey) {
  ensureVehicleMarket();
  game.vehicleUi.tab = tabKey;
  renderVehiclesSection();
}

function refreshVehicleMarket() {
  generateVehicleMarket();
  showToast("Stands, hangares e marinas atualizados!");
  saveGame();
  renderVehiclesSection();
}

function findVehicleListingById(listingId) {
  ensureVehicleMarket();
  const m = game.vehicleMarket;
  return [
    ...(m.newCars || []),
    ...(m.usedCars || []),
    ...(m.chauffeurCars || []),
    ...(m.newBikes || []),
    ...(m.usedBikes || []),
    ...(m.aviation || []),
    ...(m.boats || [])
  ].find(x => x.listingId === listingId) || null;
}

function openVehiclePreviewModal(listingIdOrType, legacyIdx) {
  let listing = findVehicleListingById(listingIdOrType);
  if (!listing && (listingIdOrType === "car" || listingIdOrType === "bike")) {
    const list = listingIdOrType === "bike" ? availableBikes : availableCars;
    const tpl = list[legacyIdx];
    if (!tpl) return;
    const opts = getVehicleColorOptions(listingIdOrType, tpl);
    listing = {
      listingId: createId("vmkt_leg"),
      templateId: tpl.id,
      type: listingIdOrType,
      isUsed: false,
      brand: tpl.brand,
      name: tpl.name,
      visual: tpl.visual,
      cc: tpl.cc || "",
      category: tpl.category,
      tier: tpl.tier,
      reqLicense: tpl.reqLicense,
      chauffeurSpec: Boolean(tpl.chauffeurSpec),
      annualCost: tpl.annualCost,
      price: tpl.price,
      basePrice: tpl.price,
      km: 0,
      ageYears: 0,
      condition: 100,
      colorId: opts[0].id,
      colorName: opts[0].name,
      colorHex: opts[0].hex,
      imageSrc: opts[0].src
    };
  }
  if (!listing) return;

  const tplList = getVehicleTemplateList(listing.type);
  const tpl = tplList.find(x => x.id === listing.templateId);
  const colorOpts = (!listing.isUsed && tpl && typeof getVehicleColorOptions === "function")
    ? getVehicleColorOptions(listing.type, tpl)
    : [{ id: listing.colorId, name: listing.colorName, hex: listing.colorHex, src: listing.imageSrc }];

  const state = {
    colorOpt: colorOpts.find(c => c.id === listing.colorId) || colorOpts[0],
    insuranceTier: "basic",
    paymentMode: "cash"
  };

  const opAccess = canOperateVehicle(listing.reqLicense, listing.type);
  const licName = licenseRules[listing.reqLicense]?.name || listing.reqLicense;
  const altStaffRole = opAccess.staffRoleId ? getPrivateStaffRoleInfo(opAccess.staffRoleId) : null;
  const isRoad = listing.type === "car" || listing.type === "bike";
  const canFinance = listing.price >= 3500 && listing.price <= 2000000 && game.player.age >= 18 && Boolean(game.player.bankAccount);
  const modal = $("customModal");
  if (!modal) return;

  const renderModal = () => {
    const ins = VEHICLE_INSURANCE_TIERS[state.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
    const annualWithIns = Math.round(listing.annualCost * ins.costMult);
    const isFinance = state.paymentMode === "finance" && canFinance;
    const bankRate = (game.player.bankAccount?.interestRate || 0.055) + 0.015;
    const downPayment = Math.round(listing.price * 0.20);
    const principal = Math.max(0, listing.price - downPayment);
    const loanMonths = 48;
    const totalWithInterest = Math.round(principal * (1 + bankRate * (loanMonths / 12)));
    const monthlyPay = Math.max(1, Math.round(totalWithInterest / loanMonths));
    const upfrontCost = isFinance ? downPayment : listing.price;
    const hasFunds = (game.player.bank || 0) >= upfrontCost;

    const destLabel = listing.type === "plane" || listing.type === "helicopter"
      ? "Hangar"
      : listing.type === "boat"
        ? "Marina"
        : "Garagem";
    const buyIcon = listing.type === "plane" ? "✈️" : listing.type === "helicopter" ? "🚁" : listing.type === "boat" ? "🛥️" : "🚘";

    const buyBtnLabel = !opAccess.ok
      ? `🔒 Precisas de ${licName}${altStaffRole ? ` ou ${altStaffRole.label}` : ""}`
      : !hasFunds
        ? `💸 Saldo insuficiente (${money(game.player.bank)})`
        : isFinance
          ? `🏦 Comprar a Crédito (Entrada ${money(downPayment)})`
          : `${buyIcon} Comprar para ${destLabel} (${money(listing.price)})`;

    const opStatusText = opAccess.via === "license"
      ? `✔ ${licName}`
      : opAccess.via === "staff"
        ? `✔ Operado por ${opAccess.staffMember.icon} ${opAccess.staffMember.name} (${altStaffRole?.label || "Privado"})`
        : `${licName}${altStaffRole ? ` OU contratar ${altStaffRole.label}` : ""}`;

    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(listing.brand)} ${escapeHTML(listing.name)}">
        <div class="vehicle-preview-stage">${getVehicle3DSVG(listing.type, listing.visual, state.colorOpt.hex, state.colorOpt.src)}</div>
        <h3 style="margin-top: 12px;">${escapeHTML(listing.brand)} ${escapeHTML(listing.name)}${listing.cc ? ` · ${escapeHTML(listing.cc)}` : ""}</h3>
        <p class="muted" style="margin-bottom: 10px;">${escapeHTML(listing.category)}${listing.chauffeurSpec ? " · 🎩 Ideal p/ Motorista" : ""} · ${listing.isUsed ? `Usado (${listing.ageYears} anos)` : "Novo (0 km)"}</p>
        <div class="info-row"><span>Preço</span><strong>${money(listing.price)}</strong></div>
        <div class="info-row"><span>Saldo Disponível</span><strong style="color:${hasFunds ? "var(--success-color)" : "var(--danger-color)"};">${money(game.player.bank)}</strong></div>
        ${isRoad ? `<div class="info-row"><span>Quilometragem</span><strong>${formatKm(listing.km)}</strong></div>` : ""}
        <div class="info-row"><span>Estado Técnico</span><strong>${listing.condition}%</strong></div>
        <div class="info-row"><span>Acabamento</span><strong><span class="color-swatch-dot" style="background:${escapeHTML(state.colorOpt.hex)};"></span>${escapeHTML(state.colorOpt.name)}</strong></div>
        <div class="info-row"><span>${listing.type === "boat" ? "Marina, Seguro & Manut." : (listing.type === "plane" || listing.type === "helicopter") ? "Hangar, Seguro & Manut." : "Manutenção & Seguro"}</span><strong>${money(annualWithIns)}/ano</strong></div>
        <div class="info-row"><span>Habilitação / Tripulação</span><strong style="color:${opAccess.ok ? "var(--success-color)" : "var(--danger-color)"}; text-align:right;">${escapeHTML(opStatusText)}</strong></div>

        ${listing.price >= 3500 && listing.price <= 2000000 ? `
          <div style="margin-top:10px;">
            <small class="muted" style="display:block; margin-bottom:6px;">Forma de Pagamento:</small>
            <div class="re-sub-tabs" style="margin-bottom:4px;">
              <button type="button" class="re-sub-btn${!isFinance ? " active" : ""}" data-pay-pick="cash">💶 A Pronto</button>
              <button type="button" class="re-sub-btn${isFinance ? " active" : ""}" data-pay-pick="finance" ${!canFinance ? "disabled" : ""}>🏦 Crédito (20%)</button>
            </div>
            ${isFinance
              ? `<small class="muted">Entrada: <strong>${money(downPayment)}</strong> · Prestação: <strong>${money(monthlyPay)}/mês</strong> × ${loanMonths}m (TAN ${(bankRate * 100).toFixed(1)}% · total financiado ${money(totalWithInterest)}).</small>`
              : (!canFinance ? `<small class="muted">Para crédito precisas de ter 18+ anos e conta bancária aberta.</small>` : `<small class="muted">Pagamento total imediato sem juros.</small>`)}
          </div>
        ` : ""}

        ${colorOpts.length > 1 ? `
          <div style="margin-top:10px;">
            <small class="muted" style="display:block; margin-bottom:6px;">Escolher cor oficial de fábrica (imagem atualiza):</small>
            <div class="color-swatch-row">
              ${colorOpts.map(co => `
                <button type="button" class="color-swatch-btn${co.id === state.colorOpt.id ? " active" : ""}" data-color-pick="${escapeHTML(co.id)}">
                  <span class="color-swatch-dot" style="background:${escapeHTML(co.hex)};"></span>${escapeHTML(co.name)}
                </button>
              `).join("")}
            </div>
          </div>
        ` : ""}

        <div style="margin-top:10px;">
          <small class="muted" style="display:block; margin-bottom:6px;">Modalidade de Seguro:</small>
          <div class="re-sub-tabs" style="margin-bottom:4px;">
            <button type="button" class="re-sub-btn${state.insuranceTier === "basic" ? " active" : ""}" data-ins-pick="basic">🛡️ Terceiros</button>
            <button type="button" class="re-sub-btn${state.insuranceTier === "full" ? " active" : ""}" data-ins-pick="full">🛡️ Danos Próprios</button>
          </div>
          <small class="muted">${escapeHTML(ins.desc)}</small>
        </div>

        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="confirmBuyVehicleBtn">${escapeHTML(buyBtnLabel)}</button>
          ${!opAccess.ok && altStaffRole ? `<button type="button" class="secondary-btn full-width" onclick="closeCustomModal(); openPatrimonySub('subPrivateStaff');">👔 Contratar ${escapeHTML(altStaffRole.label)}</button>` : ""}
          <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
        </div>
      </div>
    `;

    modal.querySelectorAll("[data-color-pick]").forEach(btn => {
      btn.onclick = () => {
        const found = colorOpts.find(c => c.id === btn.dataset.colorPick);
        if (found) { state.colorOpt = found; renderModal(); }
      };
    });
    modal.querySelectorAll("[data-ins-pick]").forEach(btn => {
      btn.onclick = () => { state.insuranceTier = btn.dataset.insPick; renderModal(); };
    });
    modal.querySelectorAll("[data-pay-pick]").forEach(btn => {
      btn.onclick = () => { state.paymentMode = btn.dataset.payPick; renderModal(); };
    });
    const buyBtn = $("confirmBuyVehicleBtn");
    if (buyBtn) {
      buyBtn.onclick = () => {
        const ok = buyVehicleFromListing(listing.listingId, state.colorOpt.id, state.insuranceTier, listing, isFinance ? "finance" : "cash");
        if (ok) closeCustomModal();
      };
    }
  };

  renderModal();
  modal.classList.remove("hidden");
}

function buyVehicleFromListing(listingId, chosenColorId = null, insuranceTier = "basic", directListing = null, paymentMode = "cash") {
  if (isPlayerInPrison()) {
    showToast("Não podes comprar veículos enquanto cumpres pena de prisão.");
    return false;
  }
  const player = game.player;
  game.vehicles ??= [];
  const listing = findVehicleListingById(listingId) || directListing;
  if (!listing) {
    showToast("Este anúncio já não está disponível. Atualiza os anúncios e tenta novamente.");
    return false;
  }
  const opAccess = canOperateVehicle(listing.reqLicense, listing.type);
  if (!opAccess.ok) {
    const licName = licenseRules[listing.reqLicense]?.name || "carta adequada";
    const altRole = opAccess.staffRoleId ? getPrivateStaffRoleInfo(opAccess.staffRoleId) : null;
    showToast(`Precisas da ${licName}${altRole ? ` ou de contratar um ${altRole.label}` : ""}!`);
    return false;
  }

  const isFinance = paymentMode === "finance";
  let upfrontCost = listing.price;
  let loanRemaining = 0;
  let loanMonthlyPayment = 0;
  let loanMonthsLeft = 0;

  if (isFinance) {
    if (player.age < 18 || !player.bankAccount) {
      showToast("Para comprar a crédito precisas de ter 18+ anos e conta bancária aberta.");
      return false;
    }
    const bankRate = (player.bankAccount.interestRate || 0.055) + 0.015;
    upfrontCost = Math.round(listing.price * 0.20);
    const principal = Math.max(0, listing.price - upfrontCost);
    loanMonthsLeft = 48;
    loanRemaining = Math.round(principal * (1 + bankRate * (loanMonthsLeft / 12)));
    loanMonthlyPayment = Math.max(1, Math.round(loanRemaining / loanMonthsLeft));
  }

  if (player.bank < upfrontCost) {
    showToast(`Sem saldo suficiente na conta (precisas de ${money(upfrontCost)}).`);
    return false;
  }

  const tplList = getVehicleTemplateList(listing.type);
  const tpl = tplList.find(x => x.id === listing.templateId);
  const colorOpts = tpl && typeof getVehicleColorOptions === "function" ? getVehicleColorOptions(listing.type, tpl) : [];
  const pickedColor = (!listing.isUsed && chosenColorId)
    ? (colorOpts.find(c => c.id === chosenColorId) || null)
    : null;

  const finalColorName = pickedColor ? pickedColor.name : listing.colorName;
  const finalColorHex = pickedColor ? pickedColor.hex : listing.colorHex;
  const finalImageSrc = pickedColor ? pickedColor.src : listing.imageSrc;

  player.bank -= upfrontCost;
  if (loanRemaining > 0) {
    player.debt = (Number(player.debt) || 0) + loanRemaining;
  }
  const classicTiers = ["exotic", "luxury"];
  const newVehId = createId("veh");
  game.vehicles.push({
    id: newVehId,
    templateId: listing.templateId,
    name: `${listing.brand} ${listing.name}`,
    brand: listing.brand,
    model: listing.name,
    type: listing.type,
    reqLicense: listing.reqLicense,
    chauffeurSpec: Boolean(listing.chauffeurSpec || tpl?.chauffeurSpec),
    tier: listing.tier || "common",
    visual: listing.visual,
    color: finalColorHex,
    colorName: finalColorName,
    imageSrc: finalImageSrc,
    km: listing.km || 0,
    hoursUsed: 0,
    condition: listing.condition || 100,
    insuranceTier: insuranceTier || "basic",
    inspectionDue: false,
    monthsSinceInspection: 0,
    value: listing.price,
    originalValue: listing.basePrice || listing.price,
    ageMonths: (listing.ageYears || 0) * 12,
    isClassic: classicTiers.includes(listing.tier) || ["vespa_primavera", "harley_iron883", "triumph_t120"].includes(listing.visual),
    annualCost: listing.annualCost,
    loanRemaining,
    loanMonthlyPayment,
    loanMonthsLeft
  });

  // Se o jogador comprou via piloto/capitão/motorista livre sem veículo atribuído, atribui automaticamente
  if (opAccess.via === "staff" && opAccess.staffMember && !opAccess.staffMember.assignedVehicleId) {
    opAccess.staffMember.assignedVehicleId = newVehId;
  }

  if (listing.isUsed && game.vehicleMarket) {
    const key = listing.type === "bike" ? "usedBikes" : "usedCars";
    game.vehicleMarket[key] = (game.vehicleMarket[key] || []).filter(x => x.listingId !== listing.listingId);
  }

  const icon = listing.type === "plane" ? "✈️" : listing.type === "helicopter" ? "🚁" : listing.type === "boat" ? "🛥️" : "🚘";
  addFinanceEvent(isFinance
    ? `Crédito (${listing.brand} ${listing.name} · entrada -${money(upfrontCost)} · ${money(loanMonthlyPayment)}/mês).`
    : `Compra de ${listing.brand} ${listing.name} (${finalColorName}): -${money(listing.price)}.`);
  addEvent(`Compraste ${listing.brand} ${listing.name} (${finalColorName})${isFinance ? " com crédito" : ""}! ${icon}`, "positive");
  if (listing.tier === "exotic" || listing.price >= 260000) {
    notifyPartnerOnLuxuryPurchase(`${listing.brand} ${listing.name} (${finalColorName})`, Math.max(listing.price, 260000));
  }
  showToast(`${icon} ${listing.brand} ${listing.name} adicionado à tua frota (${game.vehicles.length} no total)!`);
  saveGame();
  renderGame();
  return true;
}

function payOffVehicleLoan(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return false;
  const loanLeft = Math.max(0, Math.round(Number(v.loanRemaining) || 0));
  if (loanLeft <= 0) { showToast("Esta viatura já está totalmente paga!"); return false; }
  if (game.player.bank < loanLeft) {
    showToast(`Precisas de ${money(loanLeft)} em conta para amortizar o crédito.`);
    return false;
  }
  game.player.bank -= loanLeft;
  game.player.debt = Math.max(0, (Number(game.player.debt) || 0) - loanLeft);
  v.loanRemaining = 0;
  v.loanMonthlyPayment = 0;
  v.loanMonthsLeft = 0;
  addFinanceEvent(`Amortização total do crédito (${v.name}): -${money(loanLeft)}.`);
  addEvent(`🏦 Liquidaste o crédito do teu ${v.name}! Já é 100% teu.`, "positive");
  showToast(`Crédito de ${v.name} totalmente liquidado!`);
  saveGame();
  renderGame();
  if (!$("customModal")?.classList.contains("hidden")) openVehicleGarageModal(vehId);
  return true;
}

function buyVehicle(type, idx) {
  ensureVehicleMarket();
  const list = type === "bike" ? game.vehicleMarket.newBikes : game.vehicleMarket.newCars;
  const item = list && list[idx];
  if (item) buyVehicleFromListing(item.listingId);
}

function useOwnedVehicle(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  if (isPlayerInPrison()) {
    showToast("Não podes usar veículos enquanto estás na prisão.");
    return;
  }
  const reqLic = v.reqLicense || (v.type === "plane" ? "plane" : v.type === "helicopter" ? "helicopter" : v.type === "boat" ? "boat" : v.type === "bike" ? "bikeA" : "carB");
  const access = canOperateVehicle(reqLic, v.type || "car");
  const assigned = getPrivateStaffForVehicle(v.id);
  const canFlyOrDrive = access.ok || Boolean(assigned);

  if (!canFlyOrDrive) {
    const licName = licenseRules[reqLic]?.name || "carta necessária";
    const roleId = getRequiredStaffRoleForVehicleType(v.type || "car");
    const role = roleId ? getPrivateStaffRoleInfo(roleId) : null;
    showToast(`Precisas da ${licName}${role ? ` ou contratar um ${role.label}` : ""} para operar este veículo.`);
    return;
  }

  let tripCost = 45;
  let hapGain = 4;
  let stressCut = 3;
  let msg = "";

  if (v.type === "plane") {
    tripCost = Math.max(850, Math.round((v.annualCost || 40000) * 0.015));
    hapGain = 10;
    stressCut = 8;
    const byWho = game.player.licenses?.plane && !assigned
      ? "aos comandos como piloto"
      : `pilotado pelo teu comandante ${assigned?.name || access.staffMember?.name || "privado"}`;
    msg = `✈️ Fizeste uma viagem VIP no teu ${v.name} (${byWho})! Felicidade +${hapGain}, Stress -${stressCut}.`;
  } else if (v.type === "helicopter") {
    tripCost = Math.max(420, Math.round((v.annualCost || 24000) * 0.016));
    hapGain = 8;
    stressCut = 7;
    const byWho = game.player.licenses?.helicopter && !assigned
      ? "a pilotar pessoalmente"
      : `com o teu piloto ${assigned?.name || access.staffMember?.name || "privado"}`;
    msg = `🚁 Sobrevoaste a cidade no teu ${v.name} (${byWho}), fugindo ao trânsito! Felicidade +${hapGain}, Stress -${stressCut}.`;
  } else if (v.type === "boat") {
    tripCost = Math.max(180, Math.round((v.annualCost || 6000) * 0.015));
    hapGain = 9;
    stressCut = 9;
    const byWho = game.player.licenses?.boat && !assigned
      ? "ao leme como patrão"
      : `comandado pelo teu capitão ${assigned?.name || access.staffMember?.name || "privado"}`;
    msg = `🛥️ Navegaste em alto-mar a bordo do teu ${v.name} (${byWho})! Felicidade +${hapGain}, Stress -${stressCut}.`;
  } else {
    tripCost = v.chauffeurSpec ? 60 : 25;
    hapGain = v.chauffeurSpec ? 7 : 4;
    stressCut = v.chauffeurSpec ? 6 : 3;
    const byWho = assigned
      ? `com o teu motorista privado ${assigned.name}`
      : (access.via === "staff" ? `com o teu motorista ${access.staffMember.name}` : "ao volante");
    msg = `${v.chauffeurSpec ? "🎩" : "🚘"} Deste um passeio no teu ${v.name} (${byWho})! Felicidade +${hapGain}, Stress -${stressCut}.`;
  }

  if (game.player.bank < tripCost) {
    showToast(`Precisas de ${money(tripCost)} para combustível e taxas da saída.`);
    return;
  }

  game.player.bank -= tripCost;
  game.player.happiness = clamp(game.player.happiness + hapGain);
  game.player.stress = clamp((game.player.stress || 0) - stressCut, 0, 100);
  if (v.type === "plane" || v.type === "helicopter" || v.type === "boat") {
    v.hoursUsed = (Number(v.hoursUsed) || 0) + randomNumber(2, 6);
  } else {
    v.km = (Number(v.km) || 0) + randomNumber(35, 160);
  }
  if (!hasPrivateStaffRole("mechanic")) {
    v.condition = clamp((v.condition ?? 100) - 1, 20, 100);
  }

  addFinanceEvent(`Combustível / saída (${v.name}): -${money(tripCost)}.`);
  addEvent(msg, "positive");
  showToast(msg);
  saveGame();
  renderGame();
  openVehicleGarageModal(vehId);
}

function openVehicleGarageModal(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  const tplList = getVehicleTemplateList(v.type || "car");
  const tpl = tplList.find(x => x.id === v.templateId || x.visual === v.visual);
  const colorOpts = tpl && typeof getVehicleColorOptions === "function" ? getVehicleColorOptions(v.type || "car", tpl) : [];
  const cond = Math.round(v.condition ?? 100);
  const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier || "basic"] || VEHICLE_INSURANCE_TIERS.basic;
  const serviceCost = cond < 100 ? Math.max(120, Math.round(((100 - cond) * 0.0045) * (v.originalValue || v.value || 15000))) : 0;
  const isRoad = !v.type || v.type === "car" || v.type === "bike";
  const ipoCost = v.type === "bike" ? 45 : 75;
  const repaintCost = Math.max(450, Math.round((v.originalValue || v.value || 15000) * 0.025));
  const ageYears = Math.floor((v.ageMonths || 0) / 12);
  const loanLeft = Math.max(0, Math.round(Number(v.loanRemaining) || 0));
  const hasMech = hasPrivateStaffRole("mechanic");
  const assignedStaff = getPrivateStaffForVehicle(v.id);
  const staffRoleId = getRequiredStaffRoleForVehicleType(v.type || "car");
  const staffRoleInfo = staffRoleId ? getPrivateStaffRoleInfo(staffRoleId) : null;
  const useBtnLabel = v.type === "plane"
    ? "✈️ Voar / Viagem VIP"
    : v.type === "helicopter"
      ? "🚁 Fazer Voo Executivo"
      : v.type === "boat"
        ? "🛥️ Sair para Navegar"
        : (assignedStaff || v.chauffeurSpec ? "🎩 Sair c/ Motorista / Passeio" : "🚘 Dar um Passeio");

  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Oficina e Gestão">
      <div class="vehicle-preview-stage">${getVehicle3DSVG(v.type || "car", v.visual, v.color, v.imageSrc || null)}</div>
      <h3 style="margin-top:10px;">${escapeHTML(v.name)}</h3>
      <p class="muted" style="margin-bottom:8px;"><span class="color-swatch-dot" style="background:${escapeHTML(v.color || "#3b82f6")};"></span>${escapeHTML(v.colorName || "Cor padrão")} · ${isRoad ? formatKm(v.km || 0) : `${Math.round(v.hoursUsed || 0)}h voo/mar`} · ${ageYears} anos</p>
      <div class="info-row"><span>Valor de Mercado</span><strong>${money(v.value)}</strong></div>
      ${loanLeft > 0 ? `<div class="info-row"><span>Crédito</span><strong class="delta-neg">${money(loanLeft)} (${money(v.loanMonthlyPayment || 0)}/m · ${v.loanMonthsLeft || 0}m)</strong></div>` : ""}
      <div class="info-row"><span>Estado Técnico</span><strong style="color:${cond < 60 ? "var(--danger-color)" : "var(--success-color)"};">${cond}%${hasMech ? " (🔧 Mecânico Privado)" : ""}</strong></div>
      ${isRoad ? `<div class="info-row"><span>Inspeção (IPO)</span><strong style="color:${v.inspectionDue ? "var(--danger-color)" : "var(--success-color)"};">${v.inspectionDue ? "⚠️ Expirada" : "✔ Em dia"}</strong></div>` : ""}
      <div class="info-row"><span>Seguro Ativo</span><strong>${escapeHTML(ins.label)} (${money(Math.round((v.annualCost || 0) * ins.costMult))}/ano)</strong></div>
      ${staffRoleInfo ? `<div class="info-row"><span>${staffRoleInfo.icon} ${escapeHTML(staffRoleInfo.label)}</span><strong>${assignedStaff ? `${escapeHTML(assignedStaff.name)}${assignedStaff.assignedFamilyName ? ` (p/ ${escapeHTML(assignedStaff.assignedFamilyName)})` : ""}` : "Nenhum atribuído"}</strong></div>` : ""}

      ${colorOpts.length > 1 ? `
        <div style="margin-top:10px;">
          <small class="muted" style="display:block; margin-bottom:6px;">🎨 Pintura Oficial na Oficina (${money(repaintCost)}):</small>
          <div class="color-swatch-row">
            ${colorOpts.map(co => `
              <button type="button" class="color-swatch-btn${co.src === v.imageSrc ? " active" : ""}" onclick="repaintVehicle('${v.id}', '${escapeHTML(co.id)}')">
                <span class="color-swatch-dot" style="background:${escapeHTML(co.hex)};"></span>${escapeHTML(co.name)}
              </button>
            `).join("")}
          </div>
        </div>
      ` : ""}

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" onclick="useOwnedVehicle('${v.id}')">${useBtnLabel}</button>
        ${staffRoleInfo ? `<button type="button" class="secondary-btn full-width" onclick="${assignedStaff ? `openAssignPrivateStaffModal('${assignedStaff.id}')` : `openHirePrivateStaffModal('${staffRoleId}', null, '${v.id}')`}">${staffRoleInfo.icon} ${assignedStaff ? `Gerir ${escapeHTML(assignedStaff.name)}` : `Contratar ${escapeHTML(staffRoleInfo.label)}`}</button>` : ""}
        ${loanLeft > 0 ? `<button type="button" class="primary-btn full-width" onclick="payOffVehicleLoan('${v.id}')">🏦 Amortizar Crédito (${money(loanLeft)})</button>` : ""}
        ${cond < 98 ? `<button type="button" class="primary-btn full-width" onclick="serviceVehicle('${v.id}')">🔧 Revisão & Reparação (${money(serviceCost)})</button>` : ""}
        ${isRoad && v.inspectionDue ? `<button type="button" class="primary-btn full-width" onclick="inspectVehicle('${v.id}')">📋 Fazer Inspeção IPO (${money(ipoCost)})</button>` : ""}
        <button type="button" class="secondary-btn full-width" onclick="toggleVehicleInsurance('${v.id}')">🛡️ Mudar para ${v.insuranceTier === "full" ? "Terceiros" : "Danos Próprios"}</button>
        ${isRoad && loanLeft === 0 ? (game.businesses || []).filter(b => b.typeId === "dealership").map(st => `<button type="button" class="secondary-btn full-width" onclick="closeCustomModal(); transferGarageVehicleToDealership('${v.id}', '${st.id}')">🅿️ Enviar para Stand "${escapeHTML(st.name)}"</button>`).join("") : ""}
        <button type="button" class="danger-btn full-width" onclick="closeCustomModal(); sellVehicle('${v.id}')">💰 Vender (${money(Math.round(v.value * 0.82))})</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function serviceVehicle(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  const cond = Math.round(v.condition ?? 100);
  if (cond >= 98) { showToast("O veículo está em ótimo estado!"); return; }
  const cost = Math.max(120, Math.round(((100 - cond) * 0.0045) * (v.originalValue || v.value || 15000)));
  if (game.player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
  game.player.bank -= cost;
  v.condition = 100;
  v.value = Math.round(v.value * 1.05);
  addFinanceEvent(`Oficina & revisão (${v.name}): -${money(cost)}.`);
  addEvent(`🔧 Fizeste a revisão completa ao ${v.name} (estado restaurado para 100%).`, "positive");
  showToast("Revisão concluída!");
  saveGame();
  renderGame();
  openVehicleGarageModal(vehId);
}

function inspectVehicle(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  const cost = v.type === "bike" ? 45 : 75;
  if (game.player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
  game.player.bank -= cost;
  v.inspectionDue = false;
  v.monthsSinceInspection = 0;
  addFinanceEvent(`Inspeção periódica IPO (${v.name}): -${money(cost)}.`);
  addEvent(`📋 ${v.name} passou na inspeção periódica obrigatória!`, "positive");
  showToast("Inspeção aprovada!");
  saveGame();
  renderGame();
  openVehicleGarageModal(vehId);
}

function toggleVehicleInsurance(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  v.insuranceTier = v.insuranceTier === "full" ? "basic" : "full";
  const lbl = VEHICLE_INSURANCE_TIERS[v.insuranceTier].label;
  addEvent(`🛡️ Alteraste o seguro do ${v.name} para ${lbl}.`, "neutral");
  showToast(`Seguro atualizado: ${lbl}`);
  saveGame();
  renderGame();
  openVehicleGarageModal(vehId);
}

function repaintVehicle(vehId, colorId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  const tplList = getVehicleTemplateList(v.type || "car");
  const tpl = tplList.find(x => x.id === v.templateId || x.visual === v.visual);
  if (!tpl) return;
  const opts = getVehicleColorOptions(v.type || "car", tpl);
  const picked = opts.find(c => c.id === colorId);
  if (!picked || picked.src === v.imageSrc) return;
  const cost = Math.max(450, Math.round((v.originalValue || v.value || 15000) * 0.025));
  if (game.player.bank < cost) { showToast(`Precisas de ${money(cost)} para pintar a viatura.`); return; }
  game.player.bank -= cost;
  v.color = picked.hex;
  v.colorName = picked.name;
  v.imageSrc = picked.src;
  addFinanceEvent(`Pintura na oficina (${v.name} → ${picked.name}): -${money(cost)}.`);
  addEvent(`🎨 Pintaste o teu ${v.name} de ${picked.name}!`, "positive");
  showToast(`Nova cor: ${picked.name}!`);
  saveGame();
  renderGame();
  openVehicleGarageModal(vehId);
}

function processVehiclesPeriod(stepMonths = 12) {
  if (!game || !game.vehicles.length) return;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const inPrison = isPlayerInPrison();
  const hasMechanic = typeof hasPrivateStaffRole === "function" && hasPrivateStaffRole("mechanic");
  let annualTotal = 0;
  let totalFuelCost = 0;

  game.vehicles.forEach(v => {
    v.originalValue ??= v.value || 10000;
    v.ageMonths = (Number(v.ageMonths) || 0) + months;
    if (v.insuranceTier === "third_party") v.insuranceTier = "basic";
    v.insuranceTier ??= "basic";
    const isRoad = !v.type || v.type === "car" || v.type === "bike";

    if (!inPrison) {
      if (isRoad) {
        const kmDriven = Math.round((v.type === "bike" ? randomNumber(2500, 6200) : randomNumber(8000, 17500)) * ratio);
        v.km = (Number(v.km) || 0) + kmDriven;
        const isElectric = /tesla|taycan|ev|elétric|zero/i.test(`${v.name || ""} ${v.visual || ""}`);
        const costPerKm = isElectric ? 0.032 : (v.type === "bike" ? 0.038 : (v.tier === "exotic" ? 0.135 : 0.078));
        totalFuelCost += Math.round(kmDriven * costPerKm);
      } else {
        const hrs = Math.max(1, Math.round(randomNumber(18, 65) * ratio));
        v.hoursUsed = (Number(v.hoursUsed) || 0) + hrs;
        const fuelPerHour = v.type === "plane" ? 180 : v.type === "helicopter" ? 95 : 42;
        totalFuelCost += Math.round(hrs * fuelPerHour);
      }

      if (hasMechanic) {
        v.condition = 100;
        v.inspectionDue = false;
        v.monthsSinceInspection = 0;
      } else {
        v.condition = clamp((v.condition ?? 100) - Math.round((3.5 + Math.random() * 4.5) * ratio), 20, 100);
        if (isRoad) {
          v.monthsSinceInspection = (Number(v.monthsSinceInspection) || 0) + months;
          if (v.ageMonths >= 48 && v.monthsSinceInspection >= 24) {
            if (v.inspectionDue && Math.random() < 0.35 * ratio) {
              const fine = 250;
              game.player.bank -= fine;
              addFinanceEvent(`Multa por falta de inspeção (${v.name}): -${money(fine)}.`);
              addEvent(`🚓 Foste multado/a em ${money(fine)} por circular sem inspeção IPO no ${v.name}!`, "negative");
            }
            v.inspectionDue = true;
          }
        } else {
          v.inspectionDue = false;
        }

        // Risco de avaria mecânica se estado baixo
        if (v.condition < 55 && Math.random() < 0.32 * ratio) {
          const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
          const rawRepair = Math.max(240, Math.round((v.originalValue || 12000) * (isRoad ? 0.032 : 0.014)));
          const playerPays = Math.round(rawRepair * (1 - ins.breakdownCover));
          game.player.bank -= playerPays;
          v.condition = clamp(v.condition + 22, 30, 90);
          addFinanceEvent(`Avaria técnica (${v.name} · ${ins.label}): -${money(playerPays)}.`);
          addEvent(`🔧 O teu ${v.name} sofreu uma avaria! Pagaste ${money(playerPays)}${ins.breakdownCover >= 0.5 ? " (seguro cobriu 80%)" : ""}.`, "negative");
        }
      }
    } else if (hasMechanic) {
      v.condition = 100;
      v.inspectionDue = false;
    }

    const yearsOld = v.ageMonths / 12;
    if (v.isClassic && yearsOld >= 18) {
      const maxVal = Math.round(v.originalValue * 1.4);
      v.value = Math.min(maxVal, Math.round(v.value * (1 + 0.022 * ratio)));
    } else {
      const floorVal = Math.max(350, Math.round(v.originalValue * (isRoad ? 0.16 : 0.35)));
      const depRate = isRoad ? (yearsOld < 5 ? 0.08 : 0.05) : 0.035;
      const condPenalty = v.condition < 60 ? 0.025 : 0;
      v.value = Math.max(floorVal, Math.round(v.value * (1 - (depRate + condPenalty) * ratio)));
    }

    const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
    const ageMaintMult = 1 + Math.min(0.45, yearsOld * 0.02);
    const parkedMult = inPrison ? 0.45 : 1.0;
    const mechDiscount = hasMechanic ? 0.78 : 1.0;
    annualTotal += Math.round((v.annualCost || 0) * ins.costMult * ageMaintMult * parkedMult * mechDiscount);

    // Prestações de Crédito
    if ((Number(v.loanRemaining) || 0) > 0) {
      const mLeft = Math.max(1, Number(v.loanMonthsLeft) || Math.ceil(v.loanRemaining / Math.max(1, v.loanMonthlyPayment || 150)));
      const payMonths = Math.min(months, mLeft);
      const installment = Math.min(v.loanRemaining, Math.round((v.loanMonthlyPayment || Math.ceil(v.loanRemaining / mLeft)) * payMonths));
      game.player.bank -= installment;
      v.loanRemaining = Math.max(0, v.loanRemaining - installment);
      v.loanMonthsLeft = Math.max(0, mLeft - payMonths);
      game.player.debt = Math.max(0, (Number(game.player.debt) || 0) - installment);
      addFinanceEvent(`Prestação Crédito (${v.name} · ${payMonths}m): -${money(installment)}.`);
      if (v.loanRemaining <= 0) {
        v.loanMonthlyPayment = 0;
        v.loanMonthsLeft = 0;
        addEvent(`🎉 Terminaste de pagar o crédito do teu ${v.name}!`, "positive");
      }
    }
  });

  const total = Math.round(annualTotal * ratio) + totalFuelCost;
  if (total <= 0) return;
  game.player.bank -= total;
  addFinanceEvent(
    inPrison
      ? `Seguro de parqueamento na garagem (${months}m): -${money(total)}.`
      : `Seguros, combustível, hangar/marina e manutenção (${months}m): -${money(total)}.`
  );
}

function processVehiclesYear() {
  processVehiclesPeriod(12);
}

function renderVehiclesSection() {
  const container = $("vehiclesSectionContainer");
  if (!container) return;
  ensureVehicleMarket();
  const player = game.player;
  player.licenses ??= {};
  const activeTab = game.vehicleUi.tab || "new_cars";
  const garageCount = (game.vehicles || []).length;

  const licKeys = Object.keys(licenseRules);
  const ownedLicCount = licKeys.filter(k => player.licenses[k]).length;

  let html = `
    <div class="biz-rules-bar" style="margin-bottom:10px;">
      <div class="biz-rules-bar-text">
        <strong>🚘 Frota Pessoal (${garageCount} ${garageCount === 1 ? "veículo" : "veículos"})</strong>
        <span>Saldo: ${money(player.bank)} · Podes pilotar com carta ou contratar Piloto/Capitão/Motorista</span>
      </div>
      <button type="button" class="small-btn" onclick="openPatrimonySub('subMyAssets')">Ver Frota →</button>
    </div>

    <details class="panel biz-collapse" style="margin-bottom:12px;"${ownedLicCount === 0 ? " open" : ""}>
      <summary>📜 Cartas de Condução, Náutica & Pilotagem (${ownedLicCount}/${licKeys.length} obtidas)</summary>
      <div class="button-list" style="margin-top:10px;">
  `;

  licKeys.forEach(key => {
    const rule = licenseRules[key];
    const hasIt = Boolean(player.licenses[key]);
    const ageOk = player.age >= rule.minAge;
    const lIcon = key === "plane" ? "✈️" : key === "helicopter" ? "🚁" : key === "boat" ? "⚓" : key === "carB" ? "🚗" : "🏍️";
    html += `
      <div class="person-card" style="flex-direction: column; align-items: flex-start; gap: 4px;">
        <strong>${lIcon} ${escapeHTML(rule.name)}</strong>
        <small>Idade mín: ${rule.minAge} anos · Custo: ${money(rule.cost)}</small>
        ${hasIt ? `<span style="color: var(--success-color); font-weight:bold;">✔ Obtida</span>` : `<button class="secondary-btn full-width" ${!ageOk ? "disabled" : ""} onclick="takeLicense('${key}')">Tirar Carta (${money(rule.cost)})</button>`}
      </div>
    `;
  });
  html += `</div></details>`;

  const tabMeta = {
    new_cars:      { title: "🚗 Carros Novos (0 km)", list: game.vehicleMarket.newCars || [] },
    used_cars:     { title: "🚘 Carros Usados (c/ Km)", list: game.vehicleMarket.usedCars || [] },
    chauffeur_cars:{ title: "🎩 Limousines, Rolls-Royce & Chauffeur", list: game.vehicleMarket.chauffeurCars || [] },
    new_bikes:     { title: "🏍️ Motas Novas (0 km)", list: game.vehicleMarket.newBikes || [] },
    used_bikes:    { title: "🛵 Motas Usadas (c/ Km)", list: game.vehicleMarket.usedBikes || [] },
    aviation:      { title: "✈️ Jatos Privados & Helicópteros", list: game.vehicleMarket.aviation || [] },
    boats:         { title: "🛥️ Barcos, Veleiros & Super-Iates", list: game.vehicleMarket.boats || [] }
  };
  const current = tabMeta[activeTab] || tabMeta.new_cars;

  html += `
    <div class="panel">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0;">${current.title}</h3>
        <button type="button" class="small-btn" onclick="refreshVehicleMarket()">🔄 Atualizar</button>
      </div>
      <div class="invest-tabs" style="margin-bottom:10px; flex-wrap: wrap;">
        <button type="button" class="invest-tab-btn${activeTab === "new_cars" ? " active" : ""}" onclick="setVehicleMarketTab('new_cars')">🚗 Novos</button>
        <button type="button" class="invest-tab-btn${activeTab === "used_cars" ? " active" : ""}" onclick="setVehicleMarketTab('used_cars')">🚘 Usados</button>
        <button type="button" class="invest-tab-btn${activeTab === "chauffeur_cars" ? " active" : ""}" onclick="setVehicleMarketTab('chauffeur_cars')">🎩 Limos & Luxo</button>
        <button type="button" class="invest-tab-btn${activeTab === "new_bikes" ? " active" : ""}" onclick="setVehicleMarketTab('new_bikes')">🏍️ Motas</button>
        <button type="button" class="invest-tab-btn${activeTab === "used_bikes" ? " active" : ""}" onclick="setVehicleMarketTab('used_bikes')">🛵 Usadas</button>
        <button type="button" class="invest-tab-btn${activeTab === "aviation" ? " active" : ""}" onclick="setVehicleMarketTab('aviation')">✈️ Aviões & Helis</button>
        <button type="button" class="invest-tab-btn${activeTab === "boats" ? " active" : ""}" onclick="setVehicleMarketTab('boats')">🛥️ Barcos & Iates</button>
      </div>
      <p class="muted" style="margin-bottom:10px; font-size:0.8rem;">Toca num veículo para ver detalhes e comprar. Podes operar jatos, helicópteros, barcos e limousines tirando a carta ou contratando um Funcionário Privado.</p>
      <div class="button-list">
  `;

  if (current.list.length === 0) {
    html += `
      <div style="padding:14px; text-align:center; border-radius:10px; background:var(--surface-soft, #f8fafc); border:1px dashed var(--border-color);">
        <p class="muted" style="margin:0 0 8px;">Compraste todos os anúncios deste lote!</p>
        <button type="button" class="secondary-btn" onclick="refreshVehicleMarket()">🔄 Carregar Novos Anúncios</button>
      </div>
    `;
  } else {
    current.list.forEach(item => {
      const access = canOperateVehicle(item.reqLicense, item.type);
      const licShort = item.reqLicense === "plane"
        ? "Avião"
        : item.reqLicense === "helicopter"
          ? "Heli"
          : item.reqLicense === "boat"
            ? "Barco"
            : (licenseRules[item.reqLicense]?.name?.replace("Carta ", "").split(" ")[0] || item.reqLicense);
      const tierTxt = item.chauffeurSpec ? " · 🎩 Chauffeur" : (item.tier === "exotic" ? " · ⭐ VIP" : (item.tier === "luxury" ? " · Luxo" : ""));
      const isRoad = item.type === "car" || item.type === "bike";
      const btnText = access.via === "license" ? "Ver" : access.via === "staff" ? "👔 Ver" : `🔒 ${licShort}`;
      html += `
        <div class="vehicle-row">
          <div class="vehicle-thumb" style="cursor:pointer;" onclick="openVehiclePreviewModal('${item.listingId}')">${getVehicle3DSVG(item.type, item.visual, item.colorHex, item.imageSrc)}</div>
          <div class="vehicle-row-info" style="cursor:pointer;" onclick="openVehiclePreviewModal('${item.listingId}')">
            <strong>${escapeHTML(item.brand)} ${escapeHTML(item.name)}${item.cc ? ` [${escapeHTML(item.cc)}]` : ""}</strong>
            <small><span class="color-swatch-dot" style="background:${escapeHTML(item.colorHex)};"></span>${escapeHTML(item.colorName)}${isRoad ? ` · ${formatKm(item.km)}` : ` · ${escapeHTML(item.category)}`}${item.isUsed ? ` · ${item.ageYears}a · ${item.condition}%` : ""}${tierTxt}</small>
            <small><strong>${money(item.price)}</strong> · Manut.: ${money(item.annualCost)}/ano</small>
          </div>
          <button type="button" class="small-btn" onclick="openVehiclePreviewModal('${item.listingId}')">${escapeHTML(btnText)}</button>
        </div>
      `;
    });
  }

  html += `</div></div>`;
  container.innerHTML = html;
}

/* =========================================
   FUNCIONÁRIOS PRIVADOS (CASA, GARAGEM, MOTORISTAS, PILOTOS & CAPITÃO)
========================================= */

function getPrivateStaffRoleInfo(roleId) {
  if (typeof PRIVATE_STAFF_ROLES === "undefined") {
    return { id: roleId, icon: "👔", label: "Funcionário Privado", hireFee: 1800, annualSalary: 22000, maxCount: 2, desc: "" };
  }
  return PRIVATE_STAFF_ROLES.find(r => r.id === roleId) || PRIVATE_STAFF_ROLES[0];
}

function getPrivateStaffAnnualSalary(roleInfo) {
  const factor = typeof getCountrySalaryFactor === "function" ? getCountrySalaryFactor() : 1;
  return Math.max(9600, Math.round(((roleInfo.annualSalary || 22000) * factor) / 100) * 100);
}

function ensurePrivateStaffState() {
  if (!game) return [];
  if (!Array.isArray(game.privateStaff)) game.privateStaff = [];
  const validVehIds = new Set((game.vehicles || []).map(v => v.id));
  const livingFamMap = new Map((game.family || []).filter(f => f && f.alive).map(f => [f.id, f]));
  game.privateStaff.forEach(s => {
    const role = getPrivateStaffRoleInfo(s.roleId);
    s.icon = role.icon;
    s.roleLabel = role.label;
    if (s.assignedVehicleId && !validVehIds.has(s.assignedVehicleId)) {
      s.assignedVehicleId = null;
    }
    if (s.assignedFamilyId) {
      const fam = livingFamMap.get(s.assignedFamilyId);
      if (fam) {
        s.assignedFamilyName = `${fam.name} (${fam.relation})`;
      } else {
        s.assignedFamilyId = null;
        s.assignedFamilyName = null;
      }
    }
  });
  return game.privateStaff;
}

function hasPrivateStaffRole(roleId) {
  const list = ensurePrivateStaffState();
  return list.some(s => s.roleId === roleId);
}

function getPrivateStaffForVehicle(vehId) {
  if (!vehId) return null;
  const list = ensurePrivateStaffState();
  return list.find(s => s.assignedVehicleId === vehId) || null;
}

function getChauffeurForFamilyMember(memberId) {
  if (!memberId) return null;
  const list = ensurePrivateStaffState();
  return list.find(s => s.roleId === "chauffeur" && s.assignedFamilyId === memberId) || null;
}

function hirePrivateStaff(roleId, assignVehicleId = null, assignFamilyId = null) {
  if (!game?.player) return false;
  if (isPlayerInPrison()) {
    showToast("Não podes contratar funcionários privados enquanto estás na prisão.");
    return false;
  }
  if (game.player.age < 18) {
    showToast("Precisas de ter pelo menos 18 anos para contratar funcionários privados.");
    return false;
  }
  const role = getPrivateStaffRoleInfo(roleId);
  const staffList = ensurePrivateStaffState();
  const currentOfRole = staffList.filter(s => s.roleId === roleId).length;
  if (currentOfRole >= (role.maxCount || 3)) {
    showToast(`Já atingiste o limite máximo de ${role.maxCount} para ${role.label}.`);
    return false;
  }
  const fee = Math.round((role.hireFee || 1800) * (typeof getPriceFactor === "function" ? getPriceFactor() : 1));
  if (game.player.bank < fee) {
    showToast(`Precisas de ${money(fee)} em conta para a contratação e seleção.`);
    return false;
  }

  const sex = roleId === "housekeeper"
    ? (Math.random() < 0.8 ? "Feminino" : "Masculino")
    : (Math.random() < 0.35 ? "Feminino" : "Masculino");
  const firstName = typeof generateName === "function" ? generateName(sex) : (sex === "Feminino" ? "Helena" : "Duarte");
  const surname = typeof sampleSurnames !== "undefined" ? randomFrom(sampleSurnames) : "Ferreira";
  const annualSalary = getPrivateStaffAnnualSalary(role);
  const staffId = createId("pstaff");

  let famObj = null;
  if (role.canAssignFamily && assignFamilyId) {
    famObj = (game.family || []).find(f => f.id === assignFamilyId && f.alive) || null;
  }

  let validVehId = null;
  if (role.canAssignVehicle && assignVehicleId) {
    const veh = (game.vehicles || []).find(v => v.id === assignVehicleId && (role.vehicleTypes || []).includes(v.type || "car"));
    if (veh) validVehId = veh.id;
  }

  game.player.bank -= fee;
  const member = {
    id: staffId,
    roleId: role.id,
    roleLabel: role.label,
    icon: role.icon,
    name: `${firstName} ${surname}`,
    sex,
    age: randomNumber(27, 54),
    experience: randomNumber(68, 96),
    annualSalary,
    assignedVehicleId: validVehId,
    assignedFamilyId: famObj ? famObj.id : null,
    assignedFamilyName: famObj ? `${famObj.name} (${famObj.relation})` : null,
    avatarCustom: typeof createNpcAvatarCustom === "function" ? createNpcAvatarCustom(sex, staffId) : null
  };
  staffList.push(member);

  // Se for mecânico privado, põe logo toda a frota a 100%
  if (roleId === "mechanic") {
    (game.vehicles || []).forEach(v => {
      v.condition = 100;
      v.inspectionDue = false;
      v.monthsSinceInspection = 0;
    });
  }

  // Se for motorista para um familiar, dá logo um bónus imediato de relação
  if (famObj) {
    famObj.relationship = clamp((famObj.relationship || 60) + 12);
    game.player.happiness = clamp(game.player.happiness + 4);
  }

  const assignNote = famObj ? ` dedicado/a a ${famObj.name}` : "";
  addFinanceEvent(`Contratação de ${role.label} (${member.name}): -${money(fee)}.`);
  addEvent(`${role.icon} Contrataste ${member.name} como ${role.label}${assignNote} (${money(Math.round(annualSalary / 12))}/mês)!`, "positive");
  showToast(`${role.icon} ${member.name} contratado/a como ${role.label}!`);
  saveGame();
  renderGame();
  return true;
}

function openHirePrivateStaffModal(roleId, preselectFamilyId = null, preselectVehicleId = null) {
  if (!game?.player) return;
  if (game.player.age < 18) {
    showToast("Precisas de ter pelo menos 18 anos para contratar funcionários privados.");
    return;
  }
  const role = getPrivateStaffRoleInfo(roleId);
  const staffList = ensurePrivateStaffState();
  const fee = Math.round((role.hireFee || 1800) * (typeof getPriceFactor === "function" ? getPriceFactor() : 1));
  const annualSal = getPrivateStaffAnnualSalary(role);
  const monthlySal = Math.round(annualSal / 12);

  if (!role.canAssignVehicle && !role.canAssignFamily) {
    openConfirmModal({
      title: `${role.icon} Contratar ${role.label}`,
      message: `${role.desc}\n\nTaxa de contratação: ${money(fee)}\nSalário mensal: ${money(monthlySal)}/mês (${money(annualSal)}/ano)`,
      confirmText: `Contratar (${money(fee)})`,
      onConfirm: () => hirePrivateStaff(roleId, null, null)
    });
    return;
  }

  const matchingVehicles = (game.vehicles || []).filter(v => (role.vehicleTypes || []).includes(v.type || "car"));
  const livingFamily = (game.family || []).filter(f => f && f.alive && ["Pai", "Mãe", "Esposa", "Marido", "Cônjuge", "Namorado", "Namorada", "Filho", "Filha", "Irmão", "Irmã", "Avô", "Avó"].includes(f.relation));

  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Contratar ${escapeHTML(role.label)}">
      <h3>${role.icon} Contratar ${escapeHTML(role.label)}</h3>
      <p class="muted" style="margin: 6px 0 10px; font-size:0.84rem;">${escapeHTML(role.desc)}</p>
      <div class="info-row"><span>Taxa de Contratação</span><strong>${money(fee)}</strong></div>
      <div class="info-row"><span>Salário Mensal</span><strong>${money(monthlySal)}/mês (${money(annualSal)}/ano)</strong></div>

      ${role.canAssignFamily ? `
        <div class="input-group" style="margin-top:10px;">
          <label>A quem fica atribuído este Motorista?</label>
          <select id="hireStaffFamilySelect">
            <option value="">👤 Ao meu serviço pessoal (${escapeHTML(game.player.name)})</option>
            ${livingFamily.map(f => `<option value="${f.id}"${preselectFamilyId === f.id ? " selected" : ""}>👨‍👩‍👧 ${escapeHTML(f.name)} ${escapeHTML(f.surname)} (${escapeHTML(f.relation)})</option>`).join("")}
          </select>
        </div>
      ` : ""}

      ${role.canAssignVehicle ? `
        <div class="input-group" style="margin-top:10px;">
          <label>${roleId === "chauffeur" ? "Viatura Preferencial (Limousine, Rolls-Royce, etc.)" : "Aeronave / Embarcação Atribuída"}</label>
          <select id="hireStaffVehicleSelect">
            <option value="">— Atribuir mais tarde —</option>
            ${matchingVehicles.map(v => {
              const taken = staffList.find(s => s.assignedVehicleId === v.id);
              return `<option value="${v.id}"${preselectVehicleId === v.id ? " selected" : ""}>${v.chauffeurSpec ? "🎩 " : ""}${escapeHTML(v.name)} (${escapeHTML(v.colorName || "Padrão")})${taken ? ` · c/ ${escapeHTML(taken.name)}` : ""}</option>`;
            }).join("")}
          </select>
          ${matchingVehicles.length === 0 ? `<small class="muted">Ainda não tens um veículo compatível na garagem — podes contratar já o profissional e comprar o veículo a seguir!</small>` : ""}
        </div>
      ` : ""}

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="confirmHirePrivateStaffBtn">${role.icon} Confirmar Contratação (${money(fee)})</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("confirmHirePrivateStaffBtn").onclick = () => {
    const famId = $("hireStaffFamilySelect")?.value || null;
    const vehId = $("hireStaffVehicleSelect")?.value || null;
    const ok = hirePrivateStaff(roleId, vehId, famId);
    if (ok) closeCustomModal();
  };
}

function openAssignPrivateStaffModal(staffId) {
  const staffList = ensurePrivateStaffState();
  const s = staffList.find(x => x.id === staffId);
  if (!s) return;
  const role = getPrivateStaffRoleInfo(s.roleId);
  const matchingVehicles = (game.vehicles || []).filter(v => (role.vehicleTypes || []).includes(v.type || "car"));
  const livingFamily = (game.family || []).filter(f => f && f.alive && ["Pai", "Mãe", "Esposa", "Marido", "Cônjuge", "Namorado", "Namorada", "Filho", "Filha", "Irmão", "Irmã", "Avô", "Avó"].includes(f.relation));

  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Atribuir ${escapeHTML(s.name)}">
      <h3>${s.icon} Gerir ${escapeHTML(s.name)}</h3>
      <p class="muted" style="margin-bottom:10px;">${escapeHTML(role.label)} · ${money(Math.round(s.annualSalary / 12))}/mês · Exp. ${s.experience}%</p>

      ${role.canAssignFamily ? `
        <div class="input-group">
          <label>Serviço dedicado a:</label>
          <select id="assignStaffFamilySelect">
            <option value=""${!s.assignedFamilyId ? " selected" : ""}>👤 Uso pessoal (${escapeHTML(game.player.name)})</option>
            ${livingFamily.map(f => `<option value="${f.id}"${s.assignedFamilyId === f.id ? " selected" : ""}>👨‍👩‍👧 ${escapeHTML(f.name)} ${escapeHTML(f.surname)} (${escapeHTML(f.relation)})</option>`).join("")}
          </select>
        </div>
      ` : ""}

      ${role.canAssignVehicle ? `
        <div class="input-group" style="margin-top:8px;">
          <label>Veículo / Frota atribuído:</label>
          <select id="assignStaffVehicleSelect">
            <option value="">— Sem veículo fixo —</option>
            ${matchingVehicles.map(v => `<option value="${v.id}"${s.assignedVehicleId === v.id ? " selected" : ""}>${v.chauffeurSpec ? "🎩 " : ""}${escapeHTML(v.name)} (${escapeHTML(v.colorName || "Padrão")})</option>`).join("")}
          </select>
        </div>
      ` : ""}

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="saveStaffAssignBtn">✔ Guardar Atribuição</button>
        <button type="button" class="danger-btn full-width" onclick="firePrivateStaff('${s.id}')">🚪 Despedir</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("saveStaffAssignBtn").onclick = () => {
    const newVeh = $("assignStaffVehicleSelect")?.value || null;
    const newFamId = $("assignStaffFamilySelect")?.value || null;
    s.assignedVehicleId = newVeh || null;
    if (role.canAssignFamily) {
      const fam = livingFamily.find(f => f.id === newFamId) || null;
      s.assignedFamilyId = fam ? fam.id : null;
      s.assignedFamilyName = fam ? `${fam.name} (${fam.relation})` : null;
      if (fam) fam.relationship = clamp((fam.relationship || 60) + 5);
    }
    showToast(`Atribuição de ${s.name} atualizada!`);
    saveGame();
    renderGame();
    closeCustomModal();
  };
}

function firePrivateStaff(staffId) {
  const staffList = ensurePrivateStaffState();
  const s = staffList.find(x => x.id === staffId);
  if (!s) return;
  openConfirmModal({
    title: "🚪 Despedir Funcionário Privado",
    message: `Queres dispensar ${s.name} (${s.roleLabel})? Deixarás de pagar ${money(Math.round(s.annualSalary / 12))}/mês.`,
    confirmText: "Despedir",
    confirmClass: "danger-btn",
    onConfirm: () => {
      game.privateStaff = (game.privateStaff || []).filter(x => x.id !== staffId);
      addEvent(`Dispensaste ${s.name} (${s.roleLabel}) do teu serviço privado.`, "neutral");
      showToast(`${s.name} dispensado/a.`);
      saveGame();
      renderGame();
    }
  });
}

function processPrivateStaffPeriod(stepMonths = 12) {
  if (!game?.player) return;
  const staffList = ensurePrivateStaffState();
  if (staffList.length === 0) return;

  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const totalPayroll = Math.round(staffList.reduce((acc, s) => acc + (Number(s.annualSalary) || 0), 0) * ratio);

  if (totalPayroll > 0) {
    game.player.bank -= totalPayroll;
    addFinanceEvent(`Salários de Funcionários Privados (${staffList.length} · ${months}m): -${money(totalPayroll)}.`);
  }

  let housekeepers = 0;
  let mechanics = 0;
  let playerChauffeurs = 0;
  let pilotsOrCaptains = 0;

  staffList.forEach(s => {
    s.experience = clamp((Number(s.experience) || 70) + (Math.random() < 0.45 * ratio ? 1 : 0), 50, 100);
    if (s.roleId === "housekeeper") housekeepers++;
    else if (s.roleId === "mechanic") mechanics++;
    else if (s.roleId === "chauffeur") {
      if (s.assignedFamilyId) {
        const fam = (game.family || []).find(f => f.id === s.assignedFamilyId && f.alive);
        if (fam) {
          fam.relationship = clamp((fam.relationship || 60) + Math.max(1, Math.round(5 * ratio)));
        }
      } else {
        playerChauffeurs++;
      }
    } else if (["jet_pilot", "heli_pilot", "captain"].includes(s.roleId)) {
      pilotsOrCaptains++;
    }
  });

  if (housekeepers > 0) {
    // Governanta gere a casa: reduz stress, aumenta felicidade e resolve pequenas avarias domésticas
    const stressCut = Math.min(10, Math.round((4 + housekeepers * 2) * ratio));
    const hapGain = Math.min(8, Math.round((3 + housekeepers * 1.5) * ratio));
    game.player.stress = clamp((game.player.stress || 0) - stressCut, 0, 100);
    game.player.happiness = clamp(game.player.happiness + hapGain);
    (game.properties || []).forEach(p => {
      if (p.status === "primary" && p.tenant?.needsRepair) {
        p.tenant.needsRepair = false;
      }
    });
  }

  if (mechanics > 0) {
    (game.vehicles || []).forEach(v => {
      v.condition = 100;
      v.inspectionDue = false;
      v.monthsSinceInspection = 0;
    });
  }

  if (playerChauffeurs > 0) {
    const hasExecCar = (game.vehicles || []).some(v => v.chauffeurSpec);
    const stressCut = Math.max(1, Math.round((hasExecCar ? 4 : 2) * ratio));
    game.player.stress = clamp((game.player.stress || 0) - stressCut, 0, 100);
    if (hasExecCar) game.player.happiness = clamp(game.player.happiness + Math.max(1, Math.round(3 * ratio)));
  }

  if (pilotsOrCaptains > 0) {
    const hasCraft = (game.vehicles || []).some(v => ["plane", "helicopter", "boat"].includes(v.type));
    if (hasCraft) {
      game.player.happiness = clamp(game.player.happiness + Math.max(1, Math.round(3 * ratio)));
    }
  }
}

function renderPrivateStaffSection() {
  const container = $("privateStaffContainer");
  if (!container || !game) return;
  const staffList = ensurePrivateStaffState();
  const totalAnnual = staffList.reduce((acc, s) => acc + (Number(s.annualSalary) || 0), 0);
  const totalMonthly = Math.round(totalAnnual / 12);

  const perks = [];
  if (hasPrivateStaffRole("housekeeper")) perks.push("🏡 Casa gerida (-stress, +felicidade)");
  if (hasPrivateStaffRole("mechanic")) perks.push("🔧 Frota sempre a 100% & sem IPO atrasada");
  if (hasPrivateStaffRole("chauffeur")) perks.push("🎩 Motoristas VIP ativos");
  if (hasPrivateStaffRole("jet_pilot")) perks.push("✈️ Jatos prontos a voar");
  if (hasPrivateStaffRole("heli_pilot")) perks.push("🚁 Helicópteros operacionais");
  if (hasPrivateStaffRole("captain")) perks.push("⚓ Barcos & Iates prontos a zarpar");

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <div class="info-row"><span>Funcionários Privados Ativos</span><strong>${staffList.length}</strong></div>
      <div class="info-row"><span>Custo Salarial Mensal</span><strong>${money(totalMonthly)}/mês</strong></div>
      <div class="info-row"><span>Custo Salarial Anual</span><strong>${money(totalAnnual)}/ano</strong></div>
      ${perks.length > 0 ? `<p class="muted" style="margin-top:8px; font-size:0.8rem; color:var(--success-color);">${perks.join(" · ")}</p>` : `<p class="muted" style="margin-top:8px; font-size:0.8rem;">Contrata a tua equipa privada: governanta para a residência, mecânico para a garagem, motoristas para ti ou familiares, pilotos de avião/helicóptero e capitão de barco.</p>`}
    </div>
  `;

  if (staffList.length > 0) {
    html += `<div class="panel" style="margin-bottom: 12px;"><h3>👥 A Tua Equipa Privada</h3><div class="people-list" style="margin-top:8px;">`;
    staffList.forEach(s => {
      const role = getPrivateStaffRoleInfo(s.roleId);
      const veh = s.assignedVehicleId ? (game.vehicles || []).find(v => v.id === s.assignedVehicleId) : null;
      const avatarHtml = typeof renderAvatarImgHTML === "function" ? renderAvatarImgHTML(s, false, s.name) : "";
      const detailParts = [`${money(Math.round(s.annualSalary / 12))}/mês`, `Exp. ${s.experience}%`];
      if (s.assignedFamilyName) detailParts.push(`👨‍👩‍👧 Dedicado a ${s.assignedFamilyName}`);
      else if (role.canAssignFamily) detailParts.push(`👤 Ao teu serviço`);
      if (veh) detailParts.push(`🚘 ${veh.name}`);

      html += `
        <div class="person-card" style="gap: 10px; align-items:center;">
          <div class="person-avatar">${avatarHtml}</div>
          <div style="flex:1; min-width:0;">
            <strong>${s.icon} ${escapeHTML(s.name)}</strong>
            <small style="display:block; color:var(--primary-color); font-weight:600;">${escapeHTML(role.label)}</small>
            <small style="display:block; color:var(--text-muted);">${escapeHTML(detailParts.join(" · "))}</small>
          </div>
          <div style="display:flex; flex-direction:column; gap:4px;">
            ${(role.canAssignVehicle || role.canAssignFamily) ? `<button type="button" class="small-btn" onclick="openAssignPrivateStaffModal('${s.id}')">⚙️ Gerir</button>` : ""}
            <button type="button" class="small-btn danger-btn" onclick="firePrivateStaff('${s.id}')">Despedir</button>
          </div>
        </div>
      `;
    });
    html += `</div></div>`;
  }

  html += `<div class="panel"><h3>📋 Contratar Equipa Privada</h3><div class="button-list" style="margin-top:8px;">`;
  (typeof PRIVATE_STAFF_ROLES !== "undefined" ? PRIVATE_STAFF_ROLES : []).forEach(role => {
    const count = staffList.filter(s => s.roleId === role.id).length;
    const atLimit = count >= (role.maxCount || 3);
    const fee = Math.round((role.hireFee || 1800) * (typeof getPriceFactor === "function" ? getPriceFactor() : 1));
    const monthlySal = Math.round(getPrivateStaffAnnualSalary(role) / 12);
    html += `
      <div class="person-card" style="flex-direction:column; align-items:stretch; gap:6px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div style="flex:1; min-width:0;">
            <strong>${role.icon} ${escapeHTML(role.label)}</strong>
            <small style="display:block; color:var(--text-muted); margin-top:2px;">${escapeHTML(role.desc)}</small>
            <small style="display:block; margin-top:4px;">Contratação: <strong>${money(fee)}</strong> · Salário: <strong>${money(monthlySal)}/mês</strong> · Ativos: ${count}/${role.maxCount}</small>
          </div>
        </div>
        <button type="button" class="primary-btn full-width" ${atLimit ? "disabled" : ""} onclick="openHirePrivateStaffModal('${role.id}')">${atLimit ? `Limite atingido (${count}/${role.maxCount})` : `${role.icon} Contratar ${escapeHTML(role.label)} (${money(fee)})`}</button>
      </div>
    `;
  });
  html += `</div></div>`;
  container.innerHTML = html;
}

/* =========================================
   EMPRESAS & NEGÓCIOS INTERATIVOS
========================================= */

function getBusinessTypeInfo(typeId) {
  if (typeof BUSINESS_TYPES === "undefined") {
    return { id: "custom", icon: "🏢", label: "Empresa Geral", minInv: 500, baseYield: 0.24, risk: 0.16, desc: "Negócio independente." };
  }
  return BUSINESS_TYPES.find(t => t.id === typeId) || BUSINESS_TYPES[0];
}

function getBusinessStaffRoleInfo(roleId = "staff") {
  if (typeof BUSINESS_STAFF_ROLES === "undefined") {
    return { id: "staff", label: "Funcionário/a", icon: "👷", rank: 1, baseSalary: 12600, prodBonus: 0.014, repBonus: 0, riskCut: 0, promoteTo: null };
  }
  return BUSINESS_STAFF_ROLES.find(r => r.id === roleId) || BUSINESS_STAFF_ROLES[0];
}

function calcBusinessEmployeeSalary(biz, roleId = "staff") {
  const roleInfo = getBusinessStaffRoleInfo(roleId);
  const typeInfo = getBusinessTypeInfo(biz?.typeId);
  const sectorMult = Number(typeInfo.salaryMult) || 1;
  const countryFactor = typeof getCountrySalaryFactor === "function" ? getCountrySalaryFactor() : 1;
  return Math.max(8400, Math.round((roleInfo.baseSalary * sectorMult * countryFactor) / 100) * 100);
}

function createBusinessEmployeePerson(biz, roleId = "staff") {
  const roleInfo = getBusinessStaffRoleInfo(roleId);
  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  const age = roleId === "manager" ? randomNumber(28, 56) : roleId === "submanager" ? randomNumber(25, 50) : randomNumber(20, 48);
  const id = createId("biz_emp");
  const personalities = typeof SCHOOL_PERSONALITIES !== "undefined" ? SCHOOL_PERSONALITIES : ["Dedicado/a", "Extrovertido/a"];
  const salary = calcBusinessEmployeeSalary(biz, roleId);

  const personData = {
    id,
    name: typeof generateName === "function" ? generateName(sex) : (sex === "Feminino" ? "Ana" : "João"),
    surname: typeof sampleSurnames !== "undefined" ? randomFrom(sampleSurnames) : "Silva",
    relation: `${roleInfo.label} (${biz.name})`,
    age,
    sex,
    maritalStatus: Math.random() < 0.5 ? "Solteiro/a" : "Reservado/a",
    relationship: randomNumber(38, 62),
    intimacy: randomNumber(4, 16),
    romanticInterest: randomNumber(0, 10),
    bizId: biz.id,
    bizName: biz.name,
    bizRole: roleInfo.id,
    bizSalary: salary,
    bizPerformance: randomNumber(58, 88),
    workPersonality: randomFrom(personalities),
    inCurrentBiz: true
  };

  if (typeof createFamilyMember === "function") {
    return createFamilyMember(personData);
  }
  return {
    ...personData,
    alive: true,
    maxAge: randomNumber(78, 102),
    phoneHistory: [],
    phoneBoostCountThisYear: 0,
    avatarCustom: typeof createNpcAvatarCustom === "function" ? createNpcAvatarCustom(sex, id) : null
  };
}

function ensureBusinessEmployees(biz) {
  if (!biz) return [];
  if (!Array.isArray(biz.employees)) {
    biz.employees = [];
  }
  const desiredCount = Math.max(1, Number(biz.staff) || 2);
  if (biz.employees.length === 0) {
    for (let i = 0; i < desiredCount; i++) {
      let roleId = "staff";
      if (i === 0 && desiredCount >= 6) roleId = "manager";
      else if (i === 1 && desiredCount >= 4) roleId = "secretary";
      biz.employees.push(createBusinessEmployeePerson(biz, roleId));
    }
  }
  biz.employees.forEach(emp => {
    emp.bizId = biz.id;
    emp.bizName = biz.name;
    emp.bizRole ??= "staff";
    if (!Number.isFinite(Number(emp.bizSalary)) || Number(emp.bizSalary) < 4000) {
      const realisticSal = calcBusinessEmployeeSalary(biz, emp.bizRole);
      emp.bizSalary = emp.isFamilyHire ? Math.max(7200, Math.round((realisticSal * 0.8) / 100) * 100) : realisticSal;
    }
    emp.bizPerformance ??= randomNumber(60, 86);
    emp.inCurrentBiz = true;
    if (typeof ensurePersonStats === "function") ensurePersonStats(emp);
  });
  biz.staff = biz.employees.length;
  return biz.employees;
}

function generateBusinessMarket() {
  if (typeof BUSINESS_MARKET_TEMPLATES === "undefined") return [];
  const picked = [...BUSINESS_MARKET_TEMPLATES].sort(() => Math.random() - 0.5).slice(0, 16);
  return picked.map(tpl => {
    const variance = 0.9 + Math.random() * 0.25;
    const price = Math.round((tpl.price * variance) / 100) * 100;
    const starterOptions = [];
    if (typeof BUSINESS_OPTIONS_CATALOG !== "undefined" && Math.random() < 0.65) {
      starterOptions.push(randomFrom(BUSINESS_OPTIONS_CATALOG).id);
    }
    return {
      id: createId("mktbiz"),
      name: tpl.name,
      typeId: tpl.typeId,
      price,
      staff: tpl.staff,
      reputation: tpl.rep,
      options: starterOptions
    };
  });
}

function ensureBusinessMarket() {
  if (!game) return;
  if (!Array.isArray(game.businessMarket) || game.businessMarket.length === 0) {
    game.businessMarket = generateBusinessMarket();
  }
}

function calcBusinessAnnualMetrics(biz) {
  const typeInfo = getBusinessTypeInfo(biz.typeId);
  const options = Array.isArray(biz.options) ? biz.options : [];
  const rep = clamp(Number(biz.reputation) || 65, 10, 100);
  const hasNamedEmployees = Array.isArray(biz.employees) && biz.employees.length > 0;
  const staff = hasNamedEmployees ? biz.employees.filter(e => e.alive !== false).length : Math.max(1, Number(biz.staff) || 2);
  const investment = Math.max(500, Number(biz.investment) || 1000);

  let yieldRate = typeInfo.baseYield || 0.24;
  let annualOptionCost = 0;
  let protectsRisk = false;

  if (typeof BUSINESS_OPTIONS_CATALOG !== "undefined") {
    options.forEach(optId => {
      const opt = BUSINESS_OPTIONS_CATALOG.find(o => o.id === optId);
      if (opt) {
        yieldRate += opt.yieldDelta || 0;
        annualOptionCost += opt.costAnnual || 0;
        if (opt.protectsRisk) protectsRisk = true;
      }
    });
  }

  let annualPayroll = 0;
  let empRevenueBase = 0;
  let roleProdBonus = 0;
  let riskReduction = 0;
  let managersCount = 0;
  let secretariesCount = 0;

  if (hasNamedEmployees) {
    biz.employees.forEach(emp => {
      if (emp.alive === false) return;
      const rInfo = getBusinessStaffRoleInfo(emp.bizRole);
      const perf = clamp(Number(emp.bizPerformance) || 70, 25, 100);
      const perfMult = 0.8 + (perf / 250);
      const rawSal = Number(emp.bizSalary);
      const sal = Number.isFinite(rawSal) && rawSal >= 4000 ? rawSal : calcBusinessEmployeeSalary(biz, emp.bizRole);
      annualPayroll += sal;
      empRevenueBase += sal * (1.06 + (perf / 420) + ((rInfo.prodBonus || 0.014) * 1.3));
      roleProdBonus += (rInfo.prodBonus || 0.014) * perfMult;
      riskReduction += (rInfo.riskCut || 0);
      if (emp.bizRole === "manager" || emp.bizRole === "submanager") managersCount++;
      if (emp.bizRole === "secretary") secretariesCount++;
    });
  } else {
    const staffWage = calcBusinessEmployeeSalary(biz, "staff");
    annualPayroll = staff * staffWage;
    empRevenueBase = annualPayroll * 1.24;
    roleProdBonus = Math.min(0.24, staff * 0.016);
  }

  const group = typeof getBusinessGroupForBiz === "function" ? getBusinessGroupForBiz(biz.id) : null;
  const grpBonuses = group && typeof getBusinessGroupBonuses === "function" ? getBusinessGroupBonuses(group) : null;
  const effectiveRep = clamp(rep + (grpBonuses ? grpBonuses.repBonus : 0), 10, 100);
  const staffBonus = Math.min(0.42, roleProdBonus);
  const repBonus = (effectiveRep - 60) * 0.0032;
  const branchesCount = Array.isArray(biz.branches) ? biz.branches.length : 0;
  const franchisesCount = Math.max(0, Math.round(Number(biz.franchises) || 0));
  const branchMult = 1 + branchesCount * 0.38;
  const franchiseRoyalties = franchisesCount * Math.max(3600, Math.round(investment * 0.075));
  const insuranceCost = biz.hasInsurance && typeof getBusinessInsuranceAnnualCost === "function"
    ? getBusinessInsuranceAnnualCost(biz)
    : (biz.hasInsurance ? Math.max(1200, Math.round(investment * 0.018)) : 0);

  const capitalGross = investment * Math.max(0.08, (yieldRate * 0.65) + repBonus * 0.8 + staffBonus * 0.18);
  const teamGross = empRevenueBase * Math.max(0.75, 1 + repBonus * 1.2 + (yieldRate - (typeInfo.baseYield || 0.24)) * 0.6);
  const grossAnnual = Math.round((capitalGross + teamGross) * branchMult);
  const rawCosts = annualOptionCost + annualPayroll + insuranceCost;
  const groupSavings = grpBonuses && grpBonuses.costCut > 0 ? Math.round(rawCosts * grpBonuses.costCut) : 0;
  const preTaxAnnual = (grossAnnual + franchiseRoyalties) - Math.max(0, rawCosts - groupSavings);
  const corpTaxRate = typeof getEffectiveCorpTaxRate === "function" ? getEffectiveCorpTaxRate() : 0.15;
  const estimatedTax = preTaxAnnual > 0 ? Math.round(preTaxAnnual * corpTaxRate) : 0;
  const netAnnual = preTaxAnnual - estimatedTax;
  const baseRisk = protectsRisk ? (typeInfo.risk || 0.16) * 0.45 : (typeInfo.risk || 0.16);
  const effectiveRisk = Math.max(0.02, baseRisk * (1 - Math.min(0.45, riskReduction)));

  return {
    typeInfo,
    grossAnnual,
    annualOptionCost,
    annualPayroll,
    insuranceCost,
    branchesCount,
    franchisesCount,
    franchiseRoyalties,
    groupSavings,
    preTaxAnnual,
    estimatedTax,
    netAnnual,
    effectiveRisk,
    managersCount,
    secretariesCount,
    staffCount: staff
  };
}

function getBusinessHireCost(biz, roleId = "staff") {
  const typeInfo = getBusinessTypeInfo(biz?.typeId);
  const mult = (Number(typeInfo.salaryMult) || 1) * (typeof getCountrySalaryFactor === "function" ? getCountrySalaryFactor() : 1);
  const base = roleId === "manager" ? 3200 : roleId === "secretary" ? 1800 : 1200;
  return Math.max(800, Math.round((base * mult) / 50) * 50);
}

function hireBusinessEmployee(bizId, roleId = "staff", reopenStaffModal = false) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  const roleInfo = getBusinessStaffRoleInfo(roleId);
  const cost = getBusinessHireCost(biz, roleId);

  if (game.player.bank < cost) {
    showToast(`Precisas de ${money(cost)} para contratar ${roleInfo.label}.`);
    return;
  }

  game.player.bank -= cost;
  const emp = createBusinessEmployeePerson(biz, roleId);
  emp.canBuyStock = roleId === "manager" || roleId === "submanager";
  biz.employees.push(emp);
  biz.staff = biz.employees.length;
  biz.reputation = clamp((biz.reputation || 65) + (roleInfo.repBonus || 1) + 1);
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;

  addFinanceEvent(`Contratação de ${roleInfo.label} (${emp.name}) em "${biz.name}": -${money(cost)}.`);
  addEvent(`Contrataste ${emp.name} ${emp.surname} como ${roleInfo.label} em "${biz.name}"! ${roleInfo.icon}`, "positive");
  showToast(`${emp.name} contratado/a como ${roleInfo.label}!`);
  saveGame();
  renderGame();
  if (reopenStaffModal) openBusinessStaffModal(biz.id);
  else openManageBusinessModal(biz.id);
}

function promoteBusinessEmployee(bizId, empId, fromPersonModal = false) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  const emp = biz.employees.find(e => e.id === empId);
  if (!emp) return;
  const currRole = getBusinessStaffRoleInfo(emp.bizRole);
  if (!currRole.promoteTo) {
    showToast(`${emp.name} já ocupa o cargo máximo (Gerente).`);
    return;
  }
  const nextRole = getBusinessStaffRoleInfo(currRole.promoteTo);
  const promoFee = clamp(Math.round((biz.investment || 15000) * 0.015), 400, 2500);
  if (game.player.bank < promoFee) {
    showToast(`Precisas de ${money(promoFee)} para a promoção e atualização salarial.`);
    return;
  }

  game.player.bank -= promoFee;
  emp.bizRole = nextRole.id;
  emp.bizSalary = calcBusinessEmployeeSalary(biz, nextRole.id);
  emp.relation = `${nextRole.label} (${biz.name})`;
  emp.bizPerformance = clamp((emp.bizPerformance || 70) + 10);
  emp.relationship = clamp((emp.relationship || 50) + 12);
  emp.intimacy = clamp((emp.intimacy || 0) + 4);
  biz.reputation = clamp((biz.reputation || 65) + (nextRole.repBonus || 2));
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;

  if (typeof syncWorkOrBizPersonToFamily === "function") {
    syncWorkOrBizPersonToFamily(emp);
  }
  addFinanceEvent(`Promoção de ${emp.name} a ${nextRole.label} em "${biz.name}": -${money(promoFee)}.`);
  addEvent(`Promoveste ${emp.name} ${emp.surname} a ${nextRole.label} em "${biz.name}"! ${nextRole.icon}`, "positive");
  showToast(`${emp.name} promovido/a a ${nextRole.label}!`);
  saveGame();
  renderGame();
  if (fromPersonModal && typeof openFamilyInteractionModal === "function") {
    openFamilyInteractionModal(emp.id, { backToBizId: biz.id });
  } else {
    openBusinessStaffModal(biz.id);
  }
}

function bonusBusinessEmployee(bizId, empId, fromPersonModal = false) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  const emp = biz.employees.find(e => e.id === empId);
  if (!emp) return;
  const bonusCost = clamp(Math.round((emp.bizSalary || 14000) * 0.08), 350, 2800);
  if (game.player.bank < bonusCost) {
    showToast(`Precisas de ${money(bonusCost)} para dar um bónus.`);
    return;
  }

  game.player.bank -= bonusCost;
  emp.relationship = clamp((emp.relationship || 50) + 10);
  emp.intimacy = clamp((emp.intimacy || 0) + 3);
  emp.bizPerformance = clamp((emp.bizPerformance || 70) + 12);
  biz.reputation = clamp((biz.reputation || 65) + 2);
  biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;

  if (typeof syncWorkOrBizPersonToFamily === "function") {
    syncWorkOrBizPersonToFamily(emp);
  }
  addFinanceEvent(`Bónus a ${emp.name} ("${biz.name}"): -${money(bonusCost)}.`);
  addEvent(`Deste um bónus de desempenho a ${emp.name} em "${biz.name}"! 💶`, "positive");
  showToast(`Bónus entregue! Amizade +10% · Desempenho +12%`);
  saveGame();
  renderGame();
  if (fromPersonModal && typeof openFamilyInteractionModal === "function") {
    openFamilyInteractionModal(emp.id, { backToBizId: biz.id });
  } else {
    openBusinessStaffModal(biz.id);
  }
}

function fireBusinessEmployee(bizId, empId) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  if (biz.employees.length <= 1) {
    showToast("A empresa precisa de pelo menos 1 funcionário ativo.");
    return;
  }
  const idx = biz.employees.findIndex(e => e.id === empId);
  if (idx === -1) return;
  const emp = biz.employees[idx];

  const empFullName = `${emp.name}${emp.surname ? ` ${emp.surname}` : ""}`;
  openConfirmModal({
    title: "🚪 Despedir Funcionário/a",
    message: `Tens a certeza de que queres despedir ${empFullName} (${getBusinessStaffRoleInfo(emp.bizRole).label}) de "${biz.name}"?`,
    confirmText: "Despedir",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const currentIdx = biz.employees.findIndex(e => e.id === empId);
      if (currentIdx !== -1) biz.employees.splice(currentIdx, 1);
      biz.staff = biz.employees.length;
      emp.inCurrentBiz = false;
      emp.relationship = clamp((emp.relationship || 50) - 25);
      const synced = (game.family || []).find(f => f.id === emp.id);
      if (synced) {
        synced.inCurrentBiz = false;
        synced.relationship = emp.relationship;
      }
      biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
      addEvent(`Despediste ${empFullName} da empresa "${biz.name}".`, "negative");
      saveGame();
      renderGame();
      openBusinessStaffModal(biz.id);
    }
  });
}

function openBusinessStaffModal(bizId) {
  if (typeof openBusinessConsole === "function") {
    closeCustomModal();
    openBusinessConsole(bizId, "staff");
    return;
  }
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  ensureBusinessEmployees(biz);
  const modal = $("customModal");
  if (!modal) return;

  const staffCost = getBusinessHireCost(biz, "staff");
  const secCost = getBusinessHireCost(biz, "secretary");
  const mgrCost = getBusinessHireCost(biz, "manager");

  const sortedStaff = [...biz.employees].sort((a, b) => {
    return getBusinessStaffRoleInfo(b.bizRole).rank - getBusinessStaffRoleInfo(a.bizRole).rank;
  });

  const staffListHtml = sortedStaff.map(emp => {
    const rInfo = getBusinessStaffRoleInfo(emp.bizRole);
    const badgeCls = emp.bizRole === "manager" || emp.bizRole === "submanager"
      ? "manager"
      : emp.bizRole === "secretary"
        ? "secretary"
        : "";
    const canPromote = Boolean(rInfo.promoteTo);
    const nextRole = canPromote ? getBusinessStaffRoleInfo(rInfo.promoteTo) : null;
    const avatarHtml = typeof renderAvatarImgHTML === "function" ? renderAvatarImgHTML(emp, false, emp.name) : "";
    return `
      <div class="person-card house-card" style="flex-direction: column; align-items: stretch; gap: 6px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div class="person-avatar">${avatarHtml}</div>
          <div style="flex:1; min-width:0;">
            <strong>${escapeHTML(emp.name)} ${escapeHTML(emp.surname)}<span class="biz-role-badge ${badgeCls}">${rInfo.icon} ${escapeHTML(rInfo.label)}</span></strong>
            <small style="display:block; color:var(--text-muted);">${emp.age} anos · Custo ${money(emp.bizSalary)}/ano · Desempenho ${Math.round(emp.bizPerformance || 70)}%</small>
            <small style="display:block; color:var(--text-muted);">🤝 ${emp.relationship}% · 🔐 Intimidade ${emp.intimacy}% · 💘 Interesse ${emp.romanticInterest}%</small>
          </div>
        </div>
        <div class="biz-staff-actions">
          <button type="button" class="primary-btn" onclick="openFamilyInteractionModal('${emp.id}', { backToBizId: '${biz.id}' })">💬 Interagir / Telemóvel</button>
          ${canPromote ? `<button type="button" class="secondary-btn" onclick="promoteBusinessEmployee('${biz.id}', '${emp.id}')">⬆️ ${escapeHTML(nextRole.label)}</button>` : ""}
          <button type="button" class="secondary-btn" onclick="bonusBusinessEmployee('${biz.id}', '${emp.id}')">💶 Bónus</button>
          <button type="button" class="danger-btn" onclick="fireBusinessEmployee('${biz.id}', '${emp.id}')">Despedir</button>
        </div>
      </div>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Equipa da Empresa">
      <button type="button" class="small-btn" style="margin-bottom:8px;" onclick="openManageBusinessModal('${biz.id}')">← Voltar à Gestão</button>
      <h3>👥 Equipa de ${escapeHTML(biz.name)}</h3>
      <p class="muted" style="margin-bottom: 10px; font-size: 0.82rem;">Contrata secretárias e gerentes, promove funcionários e interage com qualquer pessoa da equipa.</p>

      <div class="biz-hire-grid">
        <button type="button" class="biz-hire-btn" id="staffHireBasicBtn">
          <span>👷 +Funcionário</span>
          <small>${money(staffCost)}</small>
        </button>
        <button type="button" class="biz-hire-btn" id="staffHireSecBtn">
          <span>🗂️ +Secretário/a</span>
          <small>${money(secCost)}</small>
        </button>
        <button type="button" class="biz-hire-btn" id="staffHireMgrBtn">
          <span>👔 +Gerente</span>
          <small>${money(mgrCost)}</small>
        </button>
      </div>

      <div class="people-list" style="max-height: 48vh; overflow-y: auto;">
        ${staffListHtml}
      </div>

      <button type="button" class="secondary-btn full-width" style="margin-top: 12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");

  $("staffHireBasicBtn").onclick = () => hireBusinessEmployee(biz.id, "staff", true);
  $("staffHireSecBtn").onclick = () => hireBusinessEmployee(biz.id, "secretary", true);
  $("staffHireMgrBtn").onclick = () => hireBusinessEmployee(biz.id, "manager", true);
}

function openBusinessModal() {
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  const types = typeof BUSINESS_TYPES !== "undefined" ? BUSINESS_TYPES : [getBusinessTypeInfo("cafe")];
  const opts = typeof BUSINESS_OPTIONS_CATALOG !== "undefined" ? BUSINESS_OPTIONS_CATALOG : [];
  let selectedType = types[0];
  const modal = $("customModal");

  const typesHtml = types.map((t, idx) => `
    <button type="button" class="biz-type-btn${idx === 0 ? " active" : ""}" data-biz-type="${escapeHTML(t.id)}">
      <strong>${t.icon} ${escapeHTML(t.label)}</strong>
      <small>Mín: ${money(t.minInv)} · Retorno ~${Math.round(t.baseYield * 100)}%</small>
    </button>
  `).join("");

  const optionsHtml = opts.map(o => `
    <label class="checkbox-row">
      <input type="checkbox" class="biz-create-opt" value="${escapeHTML(o.id)}">
      <span style="flex:1;">
        <strong style="display:block; font-size:0.84rem;">${o.icon} ${escapeHTML(o.label)}</strong>
        <small class="muted">${escapeHTML(o.desc)} · Custo: ${money(o.costAnnual)}/ano</small>
      </span>
    </label>
  `).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Criar Empresa">
      <h3>🏢 Criar Nova Empresa / Negócio</h3>
      <div class="input-group" style="margin-top: 10px;">
        <label>Nome da Empresa / Negócio</label>
        <input type="text" id="bizNameInput" maxlength="32" placeholder="Ex: Café Estrela">
      </div>

      <div class="input-group">
        <label>Tipo de Empresa</label>
        <div class="biz-type-grid" id="bizTypeGrid">${typesHtml}</div>
        <small id="bizTypeDesc" class="muted" style="display:block; margin-top:4px;">${escapeHTML(selectedType.desc)}</small>
      </div>

      <div class="input-group">
        <label id="bizInvestLabel">Investimento inicial (${escapeHTML(getCurrencySymbol())}) — mínimo ${money(selectedType.minInv)}</label>
        <input type="number" id="bizInvestInput" min="${Math.round(selectedType.minInv * getPriceFactor())}" step="100" value="${Math.round(selectedType.minInv * getPriceFactor())}">
      </div>

      <div class="input-group">
        <label>Funcionalidades & Opções (Opcional)</label>
        <div class="biz-options-list">${optionsHtml}</div>
      </div>

      <p class="muted">Saldo disponível: ${money(game.player.bank)}</p>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="confirmCreateBizBtn">🏢 Criar Empresa</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("bizTypeGrid")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-biz-type]");
    if (!btn) return;
    selectedType = getBusinessTypeInfo(btn.dataset.bizType);
    modal.querySelectorAll("[data-biz-type]").forEach(el => el.classList.toggle("active", el === btn));
    const minLocal = Math.round(selectedType.minInv * getPriceFactor());
    if ($("bizTypeDesc")) $("bizTypeDesc").textContent = selectedType.desc;
    if ($("bizInvestLabel")) $("bizInvestLabel").textContent = `Investimento inicial (${getCurrencySymbol()}) — mínimo ${money(selectedType.minInv)}`;
    const invInput = $("bizInvestInput");
    if (invInput) {
      invInput.min = String(minLocal);
      if (Number(invInput.value) < minLocal) invInput.value = String(minLocal);
    }
  });

  $("confirmCreateBizBtn").onclick = () => confirmCreateBusiness(selectedType.id);
  setTimeout(() => $("bizNameInput")?.focus(), 50);
}

function confirmCreateBusiness(typeId = "cafe") {
  const name = ($("bizNameInput")?.value || "").trim().slice(0, 32);
  const localAmount = Number($("bizInvestInput")?.value);
  if (!name) { showToast("Escreve o nome da empresa."); return; }
  const typeInfo = getBusinessTypeInfo(typeId);
  const inv = Math.round((localAmount || 0) / getPriceFactor());
  if (!inv || inv < typeInfo.minInv) { showToast(`Investimento mínimo para ${typeInfo.label}: ${money(typeInfo.minInv)}.`); return; }
  if (game.player.bank < inv) { showToast("Sem saldo suficiente."); return; }

  const selectedOptions = Array.from(document.querySelectorAll(".biz-create-opt:checked")).map(el => el.value);

  game.player.bank -= inv;
  const newBiz = {
    id: createId("biz"),
    name,
    typeId: typeInfo.id,
    investment: inv,
    treasury: Math.max(3000, Math.round(inv * 0.35)),
    staff: clamp(Math.round(2 + (inv / Math.max(15000, typeInfo.minInv)) * 0.6), 2, 6),
    reputation: 65 + (selectedOptions.includes("marketing") ? 6 : 0),
    options: selectedOptions,
    employees: [],
    monthsActive: 0,
    yearsActive: 0,
    lastOutcome: "Recém-criada"
  };
  ensureBusinessEmployees(newBiz);
  if (typeof ensureBusinessInteractiveState === "function") ensureBusinessInteractiveState(newBiz);
  newBiz.yearlyProfit = calcBusinessAnnualMetrics(newBiz).netAnnual;
  game.businesses.push(newBiz);

  addFinanceEvent(`Criação de "${name}" (${typeInfo.label}): -${money(inv)}.`);
  addEvent(`Criaste a empresa "${name}" (${typeInfo.label}) com ${money(newBiz.treasury)} em tesouraria inicial! ${typeInfo.icon}`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
  if (typeof openBusinessConsole === "function") {
    openBusinessConsole(newBiz.id, "ops");
  }
}

function buyMarketBusiness(marketId) {
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  ensureBusinessMarket();
  const idx = game.businessMarket.findIndex(m => m.id === marketId);
  if (idx === -1) return;
  const offer = game.businessMarket[idx];
  const typeInfo = getBusinessTypeInfo(offer.typeId);

  if (game.player.bank < offer.price) {
    showToast(`Precisas de ${money(offer.price)} para comprar "${offer.name}".`);
    return;
  }

  openConfirmModal({
    title: `${typeInfo.icon} Comprar Empresa`,
    message: `Comprar "${offer.name}" (${typeInfo.label}) por ${money(offer.price)}? Inclui ${offer.staff} funcionários e reputação de ${offer.reputation}%.`,
    confirmText: `Comprar (${money(offer.price)})`,
    confirmClass: "primary-btn",
    onConfirm: () => {
      const mIdx = game.businessMarket.findIndex(m => m.id === marketId);
      if (mIdx === -1 || game.player.bank < offer.price) return;
      game.player.bank -= offer.price;
      const bought = {
        id: createId("biz"),
        name: offer.name,
        typeId: offer.typeId,
        country: game.player.country,
        city: game.player.city,
        investment: offer.price,
        treasury: Math.max(1800, Math.round(offer.price * 0.32)),
        staff: offer.staff,
        reputation: offer.reputation,
        options: [...(offer.options || [])],
        employees: [],
        monthsActive: 12,
        yearsActive: 1,
        lastOutcome: "Adquirida no mercado"
      };
      ensureBusinessEmployees(bought);
      if (typeof ensureBusinessInteractiveState === "function") ensureBusinessInteractiveState(bought);
      bought.yearlyProfit = calcBusinessAnnualMetrics(bought).netAnnual;
      game.businesses.push(bought);
      game.businessMarket.splice(mIdx, 1);

      addFinanceEvent(`Aquisição de "${bought.name}": -${money(offer.price)}.`);
      addEvent(`Compraste a empresa "${bought.name}" (${typeInfo.label}) com ${money(bought.treasury)} em caixa! ${typeInfo.icon}`, "positive");
      saveGame();
      renderGame();
      if (typeof openBusinessConsole === "function") {
        openBusinessConsole(bought.id, "ops");
      }
    }
  });
}

function openManageBusinessModal(bizId) {
  if (typeof openBusinessConsole === "function") {
    closeCustomModal();
    openBusinessConsole(bizId, "ops");
    return;
  }
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  biz.options ??= [];
  biz.reputation ??= 65;
  ensureBusinessEmployees(biz);

  const metrics = calcBusinessAnnualMetrics(biz);
  const sellVal = getBusinessSellValue(biz);
  const opts = typeof BUSINESS_OPTIONS_CATALOG !== "undefined" ? BUSINESS_OPTIONS_CATALOG : [];
  const staffCost = getBusinessHireCost(biz, "staff");
  const secCost = getBusinessHireCost(biz, "secretary");
  const mgrCost = getBusinessHireCost(biz, "manager");
  const promoCost = Math.max(300, Math.round(biz.investment * 0.06));
  const expandCost = Math.max(500, Math.round(biz.investment * 0.45));

  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Gerir Empresa">
      <h3>${metrics.typeInfo.icon} ${escapeHTML(biz.name)}</h3>
      <p class="muted" style="margin-bottom: 10px;">${escapeHTML(metrics.typeInfo.label)} · ${escapeHTML(biz.lastOutcome || "Ativa")}</p>

      <div class="info-row"><span>Valor Investido</span><strong>${money(biz.investment)}</strong></div>
      <div class="info-row"><span>Equipa</span><strong>${metrics.staffCount} (${metrics.managersCount} ger. · ${metrics.secretariesCount} sec.)</strong></div>
      <div class="info-row"><span>Reputação</span><strong>${Math.round(biz.reputation)}%</strong></div>
      <div class="info-row"><span>Receita Bruta Est.</span><strong>${money(metrics.grossAnnual)}/ano</strong></div>
      <div class="info-row"><span>Salários da Equipa</span><strong class="delta-neg">-${money(metrics.annualPayroll)}/ano</strong></div>
      ${metrics.annualOptionCost > 0 ? `<div class="info-row"><span>Opções Ativas</span><strong class="delta-neg">-${money(metrics.annualOptionCost)}/ano</strong></div>` : ""}
      <div class="info-row"><span>Imposto IRC (15%)</span><strong class="delta-neg">-${money(metrics.estimatedTax)}/ano</strong></div>
      <div class="info-row"><span>Lucro Líquido Est.</span><strong class="${metrics.netAnnual >= 0 ? "delta-pos" : "delta-neg"}">${money(metrics.netAnnual)}/ano</strong></div>

      <h4 style="margin-top: 14px; margin-bottom: 6px;">👥 Equipa, Secretárias & Gerentes</h4>
      <button type="button" class="primary-btn full-width" id="bizOpenStaffBtn" style="margin-bottom: 8px;">👥 Ver Equipa, Promover & Interagir (${biz.employees.length})</button>
      <div class="biz-hire-grid">
        <button type="button" class="biz-hire-btn" id="bizHireBasicBtn">
          <span>👷 +Funcionário</span>
          <small>${money(staffCost)}</small>
        </button>
        <button type="button" class="biz-hire-btn" id="bizHireSecBtn">
          <span>🗂️ +Secretário/a</span>
          <small>${money(secCost)}</small>
        </button>
        <button type="button" class="biz-hire-btn" id="bizHireMgrBtn">
          <span>👔 +Gerente</span>
          <small>${money(mgrCost)}</small>
        </button>
      </div>

      <h4 style="margin-top: 10px; margin-bottom: 6px;">⚙️ Estratégias & Opções Ativas</h4>
      <div class="biz-options-list">
        ${opts.map(o => {
          const checked = biz.options.includes(o.id);
          return `
            <label class="checkbox-row">
              <input type="checkbox" class="biz-manage-opt" value="${escapeHTML(o.id)}" ${checked ? "checked" : ""}>
              <span style="flex:1;">
                <strong style="display:block; font-size:0.84rem;">${o.icon} ${escapeHTML(o.label)}</strong>
                <small class="muted">${escapeHTML(o.desc)} · ${money(o.costAnnual)}/ano</small>
              </span>
            </label>
          `;
        }).join("")}
      </div>

      <div class="modal-buttons">
        <button type="button" class="secondary-btn full-width" id="bizPromoBtn">📣 Campanha Local (+reputação · ${money(promoCost)})</button>
        <button type="button" class="primary-btn full-width" id="bizExpandBtn">📈 Expandir Infraestrutura (${money(expandCost)})</button>
        <button type="button" class="danger-btn full-width" id="bizSellBtn">💼 Vender Empresa (${money(sellVal)})</button>
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  modal.querySelectorAll(".biz-manage-opt").forEach(cb => {
    cb.onchange = () => {
      const optId = cb.value;
      if (cb.checked) {
        if (!biz.options.includes(optId)) biz.options.push(optId);
      } else {
        biz.options = biz.options.filter(id => id !== optId);
      }
      biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
      saveGame();
      renderGame();
      openManageBusinessModal(biz.id);
    };
  });

  $("bizOpenStaffBtn").onclick = () => openBusinessStaffModal(biz.id);
  $("bizHireBasicBtn").onclick = () => hireBusinessEmployee(biz.id, "staff", false);
  $("bizHireSecBtn").onclick = () => hireBusinessEmployee(biz.id, "secretary", false);
  $("bizHireMgrBtn").onclick = () => hireBusinessEmployee(biz.id, "manager", false);

  $("bizPromoBtn").onclick = () => {
    if (game.player.bank < promoCost) { showToast(`Precisas de ${money(promoCost)}.`); return; }
    game.player.bank -= promoCost;
    biz.reputation = clamp((biz.reputation || 65) + randomNumber(6, 11));
    biz.yearlyProfit = calcBusinessAnnualMetrics(biz).netAnnual;
    addFinanceEvent(`Campanha publicitária "${biz.name}": -${money(promoCost)}.`);
    addEvent(`A campanha de marketing aumentou a reputação de "${biz.name}"! 📣`, "positive");
    saveGame();
    renderGame();
    openManageBusinessModal(biz.id);
  };

  $("bizExpandBtn").onclick = () => {
    closeCustomModal();
    expandBusiness(biz.id);
  };

  $("bizSellBtn").onclick = () => {
    closeCustomModal();
    sellBusiness(biz.id);
  };
}

function getBusinessSellValue(biz) {
  const months = Number.isFinite(Number(biz?.monthsActive)) ? Number(biz.monthsActive) : (Number(biz?.yearsActive) || 0) * 12;
  const repMult = 0.85 + ((Number(biz?.reputation) || 65) / 250);
  // Começa abaixo do investido para evitar arbitragem imediata; valoriza com meses e reputação.
  const ageFactor = Math.min(1.45, 0.68 + (months / 12) * 0.06);
  const baseVal = Math.round((biz?.investment || 0) * ageFactor * repMult);

  let inventoryVal = 0;
  if (biz?.ops && Array.isArray(biz.ops.inventory) && biz.ops.inventory.length > 0) {
    const cfg = typeof getBusinessSectorConfig === "function" ? getBusinessSectorConfig(biz.typeId) : null;
    if (biz.typeId === "dealership") {
      inventoryVal = biz.ops.inventory.reduce((sum, v) => {
        return sum + Math.round((Number(v.marketValue || v.buyCost) || 0) * 0.85);
      }, 0);
    } else if (cfg?.mode === "service") {
      inventoryVal = biz.ops.inventory.reduce((sum, item) => {
        return sum + (item.upgraded ? Math.round((Number(item.opCost) || Number(item.basePrice) * 0.35 || 800) * 1.8) : 0);
      }, 0);
    } else {
      inventoryVal = biz.ops.inventory.reduce((sum, item) => {
        const qty = Number(item.stockQty) || 0;
        const lotQty = Math.max(1, Number(item.lotQty) || 8);
        const perUnitVal = item.unitCost ? (Number(item.unitCost) / lotQty) : ((Number(item.basePrice) || 0) * 0.55);
        return sum + Math.round(qty * perUnitVal * 0.85);
      }, 0);
    }
  }
  const treasuryVal = Math.max(0, Number(biz?.treasury) || 0);
  const branchesVal = Array.isArray(biz?.branches)
    ? biz.branches.reduce((s, br) => s + Math.round((Number(br.investment) || 12000) * 0.78), 0)
    : 0;
  const franchisesVal = Math.max(0, Number(biz?.franchises) || 0) * Math.max(4500, Math.round((biz?.investment || 10000) * 0.16));
  return baseVal + inventoryVal + treasuryVal + branchesVal + franchisesVal;
}

function expandBusiness(bizId) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  const extra = Math.max(500, Math.round(biz.investment * 0.45));
  if (game.player.bank < extra) { showToast(`Precisas de ${money(extra)} para expandir.`); return; }

  openConfirmModal({
    title: "📈 Expandir Negócio",
    message: `Expandir "${biz.name}" investindo mais ${money(extra)}? Inclui 2 novos funcionários.`,
    confirmText: "Investir e Expandir",
    confirmClass: "primary-btn",
    onConfirm: () => {
      const current = game.businesses.find(b => b.id === bizId);
      if (!current || game.player.bank < extra) return;
      ensureBusinessEmployees(current);
      game.player.bank -= extra;
      current.investment += extra;
      current.employees.push(createBusinessEmployeePerson(current, "staff"));
      current.employees.push(createBusinessEmployeePerson(current, current.employees.some(e => e.bizRole === "secretary") ? "staff" : "secretary"));
      current.staff = current.employees.length;
      current.reputation = clamp((current.reputation || 65) + 4);
      current.yearlyProfit = calcBusinessAnnualMetrics(current).netAnnual;
      addFinanceEvent(`Expansão de "${current.name}": -${money(extra)}.`);
      addEvent(`Expandiste o negócio "${current.name}" com 2 novos colaboradores! 📈`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function sellBusiness(bizId) {
  const biz = game.businesses.find(b => b.id === bizId);
  if (!biz) return;
  const value = getBusinessSellValue(biz);

  openConfirmModal({
    title: "💼 Vender Negócio",
    message: `Vender "${biz.name}" por ${money(value)}?`,
    confirmText: "Vender Negócio",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const idx = game.businesses.findIndex(b => b.id === bizId);
      if (idx === -1) return;
      (biz.employees || []).forEach(emp => {
        emp.inCurrentBiz = false;
        const synced = (game.family || []).find(f => f.id === emp.id);
        if (synced) synced.inCurrentBiz = false;
      });
      game.player.bank += value;
      game.businesses.splice(idx, 1);
      if (Array.isArray(game.businessGroups)) {
        game.businessGroups.forEach(g => {
          g.memberIds = (g.memberIds || []).filter(id => id !== bizId);
        });
      }
      if (typeof activeBusinessConsoleId !== "undefined" && activeBusinessConsoleId === bizId) {
        activeBusinessConsoleId = null;
        if (typeof openCareerSub === "function") openCareerSub("subBusiness");
      }
      addFinanceEvent(`Venda da empresa "${biz.name}": +${money(value)}.`);
      addEvent(`Vendeste a empresa "${biz.name}" por ${money(value)}! 💼`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function renderBusinesses() {
  if (typeof renderBusinessGroupsSection === "function") {
    renderBusinessGroupsSection();
  }
  const container = $("businessList");
  if (container) {
    container.innerHTML = "";
    if (!game.businesses.length) {
      container.innerHTML = "<p class='muted'>Ainda não tens empresas próprias. Cria uma acima ou compra no mercado abaixo.</p>";
    } else {
      game.businesses.forEach(b => {
        ensureBusinessEmployees(b);
        const ops = typeof ensureBusinessInteractiveState === "function" ? ensureBusinessInteractiveState(b) : null;
        const grp = typeof getBusinessGroupForBiz === "function" ? getBusinessGroupForBiz(b.id) : null;
        const val = getBusinessSellValue(b);
        const metrics = calcBusinessAnnualMetrics(b);
        const months = Number.isFinite(Number(b.monthsActive)) ? Number(b.monthsActive) : (Number(b.yearsActive) || 0) * 12;
        const activeTimeLabel = months >= 12 ? `${Math.floor(months / 12)}a ${months % 12 ? `${months % 12}m` : ""}`.trim() : `${months}m`;
        const buyersCount = ops ? ops.buyersQueue.length : 0;
        const sectorCfg = typeof getBusinessSectorConfig === "function" ? getBusinessSectorConfig(b.typeId) : null;
        const isServiceSector = sectorCfg?.mode === "service";
        const stockCount = ops
          ? (isServiceSector ? ops.inventory.filter(it => it.active !== false).length : ops.inventory.length)
          : 0;
        const invLabel = sectorCfg?.shortLabel || (b.typeId === "dealership" ? "Parque" : "Stock");
        const invTabBtnLabel = sectorCfg?.tabLabel || (b.typeId === "dealership" ? "🅿️ Parque" : "📦 Stock");
        const opsProfit = ops?.totalOpsProfit || 0;
        const dealsClosed = ops?.totalDealsClosed || 0;
        const treasuryVal = typeof ensureBusinessTreasury === "function" ? ensureBusinessTreasury(b) : Math.round(Number(b.treasury) || 0);
        const starRating = Number.isFinite(Number(ops?.starRating)) ? Number(ops.starRating).toFixed(1) : "4.4";
        const claimsCnt = (ops?.pendingClaims || []).length;
        container.innerHTML += `
          <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 8px; margin-bottom: 8px;">
            <div class="person-info">
              <strong>${metrics.typeInfo.icon} ${escapeHTML(b.name)}${grp ? ` · ${grp.icon} ${escapeHTML(grp.name)}` : ""}</strong>
              <small style="display:block; color:var(--text-muted);">${escapeHTML(metrics.typeInfo.label)} · ★ ${starRating} · ${metrics.staffCount} func. · ${activeTimeLabel}</small>
              <small style="display:block;">Caixa: <strong class="${treasuryVal > 0 ? "delta-pos" : "delta-neg"}">${money(treasuryVal)}</strong> · ${escapeHTML(invLabel)}: <strong>${stockCount}</strong> · Clientes: <strong>${buyersCount}</strong>${claimsCnt > 0 ? ` · <span class="delta-neg">⚠️${claimsCnt} gar.</span>` : ""}</small>
              <small style="display:block; color:var(--text-muted);">Vendas: ${opsProfit >= 0 ? "+" : ""}${money(opsProfit)} (${dealsClosed}) · Base: ${money(metrics.netAnnual)}/ano</small>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="primary-btn" style="flex:1.4; padding:8px 10px; font-size:0.82rem;" onclick="openBusinessConsole('${b.id}', 'ops')">🏢 Gerir${buyersCount + claimsCnt > 0 ? ` (${buyersCount + claimsCnt})` : ""}</button>
              <button type="button" class="small-btn" style="flex:1;" onclick="openBusinessConsole('${b.id}', 'stock', 'park')">${escapeHTML(invTabBtnLabel)}</button>
              <button type="button" class="small-btn" style="flex:1;" onclick="openBusinessConsole('${b.id}', 'strategy', 'finance')">💰 Caixa</button>
            </div>
          </div>
        `;
      });
    }
  }

  const mktContainer = $("businessMarketList");
  if (mktContainer) {
    ensureBusinessMarket();
    let mktHtml = `<div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
      <small class="muted">${game.businessMarket.length} oportunidades no mercado</small>
      <button type="button" class="small-btn" onclick="game.businessMarket = generateBusinessMarket(); saveGame(); renderBusinesses();">🔄 Atualizar Lista</button>
    </div><div class="button-list">`;

    game.businessMarket.forEach(m => {
      const tInfo = getBusinessTypeInfo(m.typeId);
      const estNet = calcBusinessAnnualMetrics({ ...m, investment: m.price }).netAnnual;
      mktHtml += `
        <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div>
            <strong>${tInfo.icon} ${escapeHTML(m.name)}</strong>
            <small style="display:block; color:var(--text-muted);">${escapeHTML(tInfo.label)} · ${m.staff} func. · Rep ${m.reputation}%</small>
            <small style="display:block;">Lucro base est.: ${money(estNet)}/ano · Preço: <strong>${money(m.price)}</strong></small>
          </div>
          <button type="button" class="secondary-btn full-width" onclick="buyMarketBusiness('${m.id}')">Comprar Empresa (${money(m.price)})</button>
        </div>
      `;
    });
    mktHtml += `</div>`;
    mktContainer.innerHTML = mktHtml;
  }
}

function processBusinessesPeriod(stepMonths = 12) {
  if (!game || !game.businesses.length) return;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const taxState = ensureTaxAndLifestyleState();
  const corpTaxRate = getEffectiveCorpTaxRate();

  game.businesses.forEach(b => {
    ensureBusinessEmployees(b);
    if (typeof ensureBusinessTreasury === "function") ensureBusinessTreasury(b);
    const treasuryBeforeOps = Number(b.treasury) || 0;
    if (typeof processBusinessOpsForPeriod === "function") {
      processBusinessOpsForPeriod(b, months);
    }
    b.monthsActive = (Number.isFinite(Number(b.monthsActive)) ? Number(b.monthsActive) : (Number(b.yearsActive) || 0) * 12) + months;
    b.yearsActive = Math.floor(b.monthsActive / 12);

    const metrics = calcBusinessAnnualMetrics(b);
    const roll = Math.random();
    let mult = 1;
    let label = "Estável";
    if (roll < metrics.effectiveRisk) {
      mult = 0.62;
      label = "Período difícil (-38%)";
      b.reputation = clamp((b.reputation || 65) - 2, 20, 100);
    } else if (roll > 0.72) {
      mult = 1.48;
      label = "Crescimento forte (+48%)";
      b.reputation = clamp((b.reputation || 65) + 3, 20, 100);
    }

    if (game.worldMarketEvent?.tone === "positive") mult += 0.08;
    else if (game.worldMarketEvent?.tone === "negative") mult -= 0.08;

    const grossPeriod = Math.round(metrics.grossAnnual * mult * ratio) + Math.round((metrics.franchiseRoyalties || 0) * ratio);
    const rawCostPeriod = Math.round((metrics.annualOptionCost + metrics.annualPayroll + (metrics.insuranceCost || 0)) * ratio);
    const groupCut = Math.round((metrics.groupSavings || 0) * ratio);
    const costPeriod = Math.max(0, rawCostPeriod - groupCut);
    const preTaxPeriod = grossPeriod - costPeriod;
    const corpTax = preTaxPeriod > 0 ? Math.round(preTaxPeriod * corpTaxRate) : 0;
    const netPeriod = preTaxPeriod - corpTax;

    taxState.ircThisYear = (Number(taxState.ircThisYear) || 0) + corpTax;
    b.yearlyProfit = metrics.netAnnual;
    b.lastOutcome = label;

    b.treasury = (Number(b.treasury) || 0) + netPeriod;
    if (b.treasury < 0) {
      const shortfall = Math.abs(b.treasury);
      b.treasury = 0;
      game.player.bank -= shortfall;
      addFinanceEvent(`Cobertura de tesouraria "${b.name}": -${money(shortfall)} da conta pessoal.`);
    }
    addFinanceEvent(`Empresa "${b.name}" (${months}m · ${label} · caixa): ${netPeriod >= 0 ? "+" : ""}${money(netPeriod)}${corpTax > 0 ? ` (IRC -${money(corpTax)})` : ""}.`);

    // Distribuição automática mensal de lucros (Grupo/Holding ou Empresa Individual)
    const autoDivInfo = typeof getEffectiveBusinessAutoDividend === "function"
      ? getEffectiveBusinessAutoDividend(b)
      : { pct: clamp(Math.round(Number(b.autoDividendPct) || 0), 0, 100), source: "business", group: null };
    const periodTreasuryGain = (Number(b.treasury) || 0) - treasuryBeforeOps;
    const distributableProfit = Math.max(netPeriod, periodTreasuryGain);
    if (autoDivInfo.pct > 0 && distributableProfit > 0 && b.treasury > 0) {
      const grossDiv = Math.min(Math.round(distributableProfit * (autoDivInfo.pct / 100)), Math.floor(b.treasury));
      if (grossDiv >= 1) {
        const divTaxRate = typeof getEffectiveDividendTaxRate === "function" ? getEffectiveDividendTaxRate() : 0.18;
        const divTax = Math.round(grossDiv * divTaxRate);
        const netDiv = Math.max(0, grossDiv - divTax);
        b.treasury -= grossDiv;
        game.player.bank += netDiv;
        taxState.dividendsThisYear = (Number(taxState.dividendsThisYear) || 0) + grossDiv;
        taxState.dividendTaxThisYear = (Number(taxState.dividendTaxThisYear) || 0) + divTax;
        const originLabel = autoDivInfo.source === "group" && autoDivInfo.group
          ? `Grupo ${autoDivInfo.group.name}`
          : "automático";
        if (typeof appendBusinessOpsLog === "function") {
          appendBusinessOpsLog(
            b,
            `💸 Dividendos automáticos (${autoDivInfo.pct}% · ${originLabel}): -${money(grossDiv)} do caixa (+${money(netDiv)} líquido na tua conta).`,
            "neutral"
          );
        }
        addFinanceEvent(`Dividendos auto (${autoDivInfo.pct}% · "${b.name}"${autoDivInfo.group ? ` · ${autoDivInfo.group.name}` : ""}): +${money(netDiv)}${divTax > 0 ? ` (ret. -${money(divTax)})` : ""}.`);
      }
    }
  });
}

function processBusinessesYear() {
  processBusinessesPeriod(12);
}

/* =========================================
   INVESTIMENTOS (AÇÕES, NFTS & CRIPTOS)
========================================= */

function getAllInvestmentCatalogEntries() {
  if (typeof INVESTMENTS_CATALOG === "undefined") return [];
  return [
    ...(INVESTMENTS_CATALOG.stocks || []).map(a => ({ ...a, category: "stocks" })),
    ...(INVESTMENTS_CATALOG.nfts || []).map(a => ({ ...a, category: "nfts" })),
    ...(INVESTMENTS_CATALOG.cryptos || []).map(a => ({ ...a, category: "cryptos" }))
  ];
}

function initInvestmentsState() {
  const assets = {};
  getAllInvestmentCatalogEntries().forEach(entry => {
    const history = [];
    let p = entry.basePrice * (0.88 + Math.random() * 0.24);
    for (let i = 0; i < 10; i++) {
      const step = (Math.random() * 2 - 1) * entry.volatility * 0.45;
      p = Math.max(0.02, p * (1 + step));
      history.push(Number(p.toFixed(4)));
    }
    assets[entry.id] = {
      price: history[history.length - 1],
      history,
      ownedUnits: 0,
      avgBuyPrice: 0
    };
  });
  return {
    activeTab: "stocks",
    assets,
    manager: null
  };
}

function ensureInvestmentsState() {
  if (!game) return null;
  if (!game.investments || !game.investments.assets) {
    game.investments = initInvestmentsState();
  } else {
    game.investments.activeTab ??= "stocks";
    const defaults = initInvestmentsState();
    Object.keys(defaults.assets).forEach(id => {
      if (!game.investments.assets[id]) {
        game.investments.assets[id] = defaults.assets[id];
      }
    });
    if (game.investments.manager && typeof game.investments.manager === "object") {
      const m = game.investments.manager;
      const tiers = typeof INVESTMENT_MANAGER_TIERS !== "undefined" ? INVESTMENT_MANAGER_TIERS : [];
      const tier = tiers.find(t => t.id === m.tierId) || tiers[0] || {
        id: "junior", icon: "📊", title: "Consultor/a Júnior", startLevel: 1, startExpYears: 2,
        annualFeeRate: 0.014, perfFeeRate: 0.12, baseAlpha: 0.035, downsideShield: 0.18
      };
      m.tierId ??= tier.id;
      m.icon ??= tier.icon;
      m.title ??= tier.title;
      m.level = clamp(Math.floor(Number(m.level) || tier.startLevel || 1), 1, 10);
      m.xp = Math.max(0, Math.round(Number(m.xp) || 0));
      m.experienceYears = Math.max(0, Number(m.experienceYears) || tier.startExpYears || 1);
      m.riskProfile ??= "balanced";
      if (typeof m.autoRebalance !== "boolean") m.autoRebalance = true;
      if (typeof m.autoReinvest !== "boolean") m.autoReinvest = true;
      m.managedCash = Math.max(0, Math.round(Number(m.managedCash) || 0));
      m.totalProfitGenerated = Math.round(Number(m.totalProfitGenerated) || 0);
      m.lastPeriodNet = Math.round(Number(m.lastPeriodNet) || 0);
      m.lastPeriodFees = Math.max(0, Math.round(Number(m.lastPeriodFees) || 0));
      m.lastSummary ??= "";
      m.lastTrainedYear ??= 0;
    } else if (game.investments.manager !== null) {
      game.investments.manager = null;
    }
  }
  return game.investments;
}

function getInvestmentManagerEffectiveStats(mgr) {
  const tiers = typeof INVESTMENT_MANAGER_TIERS !== "undefined" ? INVESTMENT_MANAGER_TIERS : [];
  const profiles = typeof INVESTMENT_MANAGER_RISK_PROFILES !== "undefined" ? INVESTMENT_MANAGER_RISK_PROFILES : {};
  const tier = tiers.find(t => t.id === mgr?.tierId) || tiers[0] || {
    id: "junior", icon: "📊", title: "Consultor/a Júnior", startLevel: 1, startExpYears: 2,
    hireFee: 2500, annualFeeRate: 0.014, perfFeeRate: 0.12, baseAlpha: 0.035, downsideShield: 0.18
  };
  const risk = profiles[mgr?.riskProfile] || profiles.balanced || {
    id: "balanced", icon: "⚖️", label: "Equilibrado",
    weights: { stocks: 0.55, cryptos: 0.30, nfts: 0.15 }, alphaMult: 1.0, volMult: 0.9, shieldBonus: 0
  };
  const level = clamp(Math.floor(Number(mgr?.level) || tier.startLevel || 1), 1, 10);
  const expYears = Math.max(0, Number(mgr?.experienceYears) || tier.startExpYears || 1);
  const extraLevels = Math.max(0, level - (tier.startLevel || 1));
  const expAlphaBoost = extraLevels * 0.012 + Math.min(0.06, expYears * 0.0019);
  const effectiveAnnualAlpha = clamp((tier.baseAlpha + expAlphaBoost) * risk.alphaMult, 0.025, 0.26);
  const effectiveDownsideShield = clamp(
    tier.downsideShield + extraLevels * 0.035 + Math.min(0.14, expYears * 0.004) + (risk.shieldBonus || 0),
    0.10,
    0.85
  );
  const xpNeeded = 100 + (level - 1) * 45;
  const trainingCost = Math.round(1800 + level * 950);
  return {
    tier,
    risk,
    level,
    expYears,
    effectiveAnnualAlpha,
    effectiveDownsideShield,
    annualFeeRate: tier.annualFeeRate,
    perfFeeRate: tier.perfFeeRate,
    xpNeeded,
    trainingCost
  };
}

function getFinancialPortfolioValue() {
  if (!game || !game.investments || !game.investments.assets) return 0;
  return Object.values(game.investments.assets).reduce((sum, item) => {
    return sum + (Number(item.ownedUnits) || 0) * (Number(item.price) || 0);
  }, 0);
}

function getTotalInvestmentsValue() {
  if (!game || !game.investments) return 0;
  const assetsVal = getFinancialPortfolioValue();
  const mgrCash = Math.max(0, Number(game.investments.manager?.managedCash) || 0);
  return assetsVal + mgrCash;
}

function deployInvestmentManagerCash(silent = false) {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return 0;
  const availableCash = Math.floor(Number(mgr.managedCash) || 0);
  if (availableCash < 50) return 0;

  const stats = getInvestmentManagerEffectiveStats(mgr);
  const weights = stats.risk.weights || { stocks: 0.55, cryptos: 0.30, nfts: 0.15 };
  const allEntries = getAllInvestmentCatalogEntries();
  const activeEvent = game.worldMarketEvent;
  const skillFactor = clamp((stats.level + Math.min(15, stats.expYears * 0.4)) / 16, 0.15, 1);

  let totalSpent = 0;
  ["stocks", "cryptos", "nfts"].forEach(cat => {
    const budget = Math.floor(availableCash * (weights[cat] || 0));
    if (budget < 25) return;
    const catEntries = allEntries.filter(e => e.category === cat && invState.assets[e.id]);
    if (!catEntries.length) return;

    // Gestores mais experientes selecionam ativos com melhor perspetiva face ao cenário global e preço abaixo da média
    const scored = catEntries.map(entry => {
      const st = invState.assets[entry.id];
      const eventBias = activeEvent?.impacts?.[entry.sector] || 0;
      const discountScore = clamp(1.15 - (st.price / Math.max(0.05, entry.basePrice)), -0.4, 0.5);
      const score = (eventBias * 2.4 + discountScore) * skillFactor + (Math.random() * 0.25 * (1 - skillFactor * 0.6));
      return { entry, st, score };
    }).sort((a, b) => b.score - a.score);

    const picks = scored.slice(0, Math.min(2, scored.length));
    const perPick = Math.floor(budget / picks.length);
    picks.forEach(({ st }) => {
      if (perPick < 20 || st.price <= 0) return;
      const units = perPick / st.price;
      const oldUnits = Number(st.ownedUnits) || 0;
      const oldCost = oldUnits * (Number(st.avgBuyPrice) || st.price);
      st.ownedUnits = oldUnits + units;
      st.avgBuyPrice = (oldCost + perPick) / st.ownedUnits;
      totalSpent += perPick;
    });
  });

  if (totalSpent > 0) {
    mgr.managedCash = Math.max(0, Math.round(mgr.managedCash - totalSpent));
    if (!silent) {
      addFinanceEvent(`Gestor ${mgr.name} alocou ${money(totalSpent)} em ativos (${stats.risk.label}).`);
      showToast(`📈 ${mgr.name} investiu ${money(totalSpent)} na tua carteira!`);
      saveGame();
      renderGame();
    }
  }
  return totalSpent;
}

function processInvestmentsPeriod(stepMonths = 12) {
  if (!game) return;
  const invState = ensureInvestmentsState();
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;

  // Gerir acontecimento mundial que afeta os mercados
  if (game.worldMarketEvent && game.worldMarketEvent.monthsLeft > 0) {
    game.worldMarketEvent.monthsLeft -= months;
    if (game.worldMarketEvent.monthsLeft <= 0) {
      game.worldMarketEvent = null;
    }
  }

  if (!game.worldMarketEvent && typeof WORLD_MARKET_EVENTS !== "undefined" && WORLD_MARKET_EVENTS.length > 0) {
    const triggerChance = Math.min(0.92, 0.35 + ratio * 0.55);
    if (Math.random() < triggerChance) {
      const ev = randomFrom(WORLD_MARKET_EVENTS);
      game.worldMarketEvent = {
        id: ev.id,
        title: ev.title,
        tone: ev.tone,
        impacts: { ...ev.impacts },
        monthsLeft: randomNumber(6, 15)
      };
      addLocalNews({
        category: ev.newsCategory || "📈 Mercados",
        tone: ev.tone,
        title: ev.title
      });
    }
  }

  const activeEvent = game.worldMarketEvent;
  const mgr = invState.manager;
  const mgrStats = mgr ? getInvestmentManagerEffectiveStats(mgr) : null;
  let totalDividends = 0;

  getAllInvestmentCatalogEntries().forEach(entry => {
    const st = invState.assets[entry.id];
    if (!st) return;

    const eventBias = activeEvent?.impacts?.[entry.sector] || 0;
    const scaledEventBias = eventBias * ratio;
    const randomSwing = (Math.random() * 2 - 1) * entry.volatility * Math.sqrt(ratio);
    // Suave retorno à média para impedir preços nulos ou infinitos
    const meanRatio = st.price / entry.basePrice;
    const meanPull = meanRatio > 2.6 ? -0.05 * ratio : (meanRatio < 0.32 ? 0.06 * ratio : 0.01 * ratio);

    let pctChange = clamp(scaledEventBias + randomSwing + meanPull, -0.45, 0.55);
    // Se houver gestor ativo e posição aberta, a experiência do gestor atenua quedas severas via cobertura/hedging
    if (mgrStats && (st.ownedUnits || 0) > 0 && pctChange < 0) {
      pctChange = pctChange * (1 - mgrStats.effectiveDownsideShield * 0.42);
    }

    const nextPrice = Math.max(0.02, Number((st.price * (1 + pctChange)).toFixed(4)));
    st.price = nextPrice;
    st.history = [...(st.history || []), nextPrice].slice(-20);

    if (entry.category === "stocks" && (st.ownedUnits || 0) > 0) {
      const divYield = activeEvent?.tone === "negative" ? 0.008 : 0.022;
      totalDividends += (st.ownedUnits * st.price) * divYield * ratio;
    }
  });

  const roundedDividends = Math.round(totalDividends);
  if (roundedDividends >= 1) {
    if (mgr && mgr.autoReinvest) {
      mgr.managedCash = Math.round((Number(mgr.managedCash) || 0) + roundedDividends);
      addFinanceEvent(`Dividendos de ações (${months}m · reinvestidos pelo gestor): +${money(roundedDividends)}.`);
    } else {
      game.player.bank += roundedDividends;
      addFinanceEvent(`Dividendos de ações (${months}m): +${money(roundedDividends)}.`);
    }
  }

  // Gestão ativa de todos os investimentos pelo Gestor contratado
  if (mgr && mgrStats) {
    // 1. Se tiver rebalanceamento ativo, realiza lucros parciais em posições muito valorizadas (> +28%)
    let takenProfitCash = 0;
    if (mgr.autoRebalance) {
      getAllInvestmentCatalogEntries().forEach(entry => {
        const st = invState.assets[entry.id];
        if (!st || (st.ownedUnits || 0) <= 0 || (st.avgBuyPrice || 0) <= 0) return;
        const gainRatio = (st.price - st.avgBuyPrice) / st.avgBuyPrice;
        if (gainRatio >= 0.28) {
          const trimFraction = clamp(0.18 + mgrStats.level * 0.015, 0.18, 0.33);
          const unitsToSell = st.ownedUnits * trimFraction;
          const proceeds = Math.round(unitsToSell * st.price);
          if (proceeds >= 50) {
            st.ownedUnits = Math.max(0, st.ownedUnits - unitsToSell);
            if (st.ownedUnits < 0.0001) { st.ownedUnits = 0; st.avgBuyPrice = 0; }
            mgr.managedCash = Math.round((Number(mgr.managedCash) || 0) + proceeds);
            takenProfitCash += proceeds;
          }
        }
      });
    }

    // 2. Investe automaticamente caixa disponível do gestor segundo perfil de risco e experiência
    if (mgr.autoRebalance && (mgr.managedCash || 0) >= 100) {
      deployInvestmentManagerCash(true);
    }

    const finVal = getFinancialPortfolioValue();
    const managedBase = Math.round(finVal + (Number(mgr.managedCash) || 0));

    if (managedBase >= 100) {
      // Retorno ativo (alpha) proporcional à experiência e nível do gestor
      const marketToneBias = activeEvent?.tone === "positive"
        ? 0.018 * mgrStats.risk.alphaMult
        : activeEvent?.tone === "negative"
          ? -0.025 * (1 - mgrStats.effectiveDownsideShield)
          : 0.004;
      // Gestores mais experientes têm menor volatilidade negativa e maior consistência
      const consistency = clamp(0.45 + mgrStats.level * 0.05, 0.5, 0.95);
      const noiseRange = 0.032 * mgrStats.risk.volMult * (1.25 - consistency * 0.65);
      const noise = (Math.random() * 2 - 1) * noiseRange;
      const annualAlphaRate = mgrStats.effectiveAnnualAlpha + marketToneBias + noise;
      const grossActiveGain = Math.round(managedBase * annualAlphaRate * ratio);

      const mgmtFee = Math.max(0, Math.round(managedBase * mgrStats.annualFeeRate * ratio));
      const perfFee = grossActiveGain > 0 ? Math.round(grossActiveGain * mgrStats.perfFeeRate) : 0;
      const totalFees = mgmtFee + perfFee;
      const netGain = grossActiveGain - totalFees;

      if (netGain >= 0) {
        if (mgr.autoReinvest) {
          mgr.managedCash = Math.round((Number(mgr.managedCash) || 0) + netGain);
          if (mgr.autoRebalance && mgr.managedCash >= 250) deployInvestmentManagerCash(true);
        } else {
          game.player.bank += netGain;
        }
      } else {
        const loss = Math.abs(netGain);
        const fromCash = Math.min(loss, Math.max(0, Number(mgr.managedCash) || 0));
        mgr.managedCash = Math.max(0, Math.round((Number(mgr.managedCash) || 0) - fromCash));
        const rem = loss - fromCash;
        if (rem > 0) {
          game.player.bank -= Math.min(rem, Math.max(0, Math.round(game.player.bank * 0.15)));
        }
      }

      mgr.totalProfitGenerated = Math.round((Number(mgr.totalProfitGenerated) || 0) + netGain);
      mgr.lastPeriodNet = netGain;
      mgr.lastPeriodFees = totalFees;
      mgr.lastSummary = `${netGain >= 0 ? "+" : ""}${money(netGain)} líquido (${months}m · comissões ${money(totalFees)}${takenProfitCash > 0 ? ` · take-profit ${money(takenProfitCash)}` : ""})`;

      addFinanceEvent(
        `Gestor ${mgr.name} (Nv.${mgrStats.level} · ${months}m): ${netGain >= 0 ? "+" : ""}${money(netGain)} líquido${mgr.autoReinvest && netGain > 0 ? " (reinvestido)" : netGain > 0 ? " (conta pessoal)" : ""}${totalFees > 0 ? ` · taxas -${money(totalFees)}` : ""}.`
      );
    } else {
      mgr.lastPeriodNet = 0;
      mgr.lastPeriodFees = 0;
      mgr.lastSummary = "Sem capital investido neste período. Aloca dinheiro ou compra ativos.";
    }

    // 3. Ganho de experiência e subida de nível (quanto mais experiência, mais lucros!)
    mgr.experienceYears = Number(((Number(mgr.experienceYears) || 0) + ratio).toFixed(2));
    if (mgr.level < 10) {
      const xpGain = Math.max(6, Math.round(months * 4.5 + (managedBase >= 1000 ? 12 : 3) + (mgr.lastPeriodNet > 0 ? 10 : 2)));
      mgr.xp = (Number(mgr.xp) || 0) + xpGain;
      let needed = 100 + (mgr.level - 1) * 45;
      while (mgr.xp >= needed && mgr.level < 10) {
        mgr.xp -= needed;
        mgr.level += 1;
        needed = 100 + (mgr.level - 1) * 45;
        const nextStats = getInvestmentManagerEffectiveStats(mgr);
        addEvent(
          `📈 O teu Gestor de Investimentos ${mgr.name} ${mgr.surname} subiu para Nível ${mgr.level}/10 (${Math.floor(mgr.experienceYears)} anos de experiência)! Retorno alvo estimado: +${(nextStats.effectiveAnnualAlpha * 100).toFixed(1)}%/ano.`,
          "positive"
        );
      }
      if (mgr.level >= 10) mgr.xp = 0;
    }
  }
}

function hireInvestmentManager(tierId) {
  const invState = ensureInvestmentsState();
  const tiers = typeof INVESTMENT_MANAGER_TIERS !== "undefined" ? INVESTMENT_MANAGER_TIERS : [];
  const tier = tiers.find(t => t.id === tierId);
  if (!invState || !tier) return;

  if (game.player.bank < tier.hireFee) {
    showToast(`Precisas de ${money(tier.hireFee)} para contratar ${tier.title}.`);
    return;
  }

  const prevCash = Math.max(0, Math.round(Number(invState.manager?.managedCash) || 0));
  const prevRisk = invState.manager?.riskProfile || "balanced";
  const prevRebal = typeof invState.manager?.autoRebalance === "boolean" ? invState.manager.autoRebalance : true;
  const prevReinv = typeof invState.manager?.autoReinvest === "boolean" ? invState.manager.autoReinvest : true;

  game.player.bank -= tier.hireFee;
  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  const firstName = typeof generateName === "function" ? generateName(sex) : (sex === "Feminino" ? "Inês" : "Duarte");
  const lastName = typeof sampleSurnames !== "undefined" ? randomFrom(sampleSurnames) : "Ferreira";

  invState.manager = {
    id: createId("invmgr"),
    name: firstName,
    surname: lastName,
    sex,
    tierId: tier.id,
    title: tier.title,
    icon: tier.icon,
    level: tier.startLevel,
    xp: 0,
    experienceYears: tier.startExpYears,
    riskProfile: prevRisk,
    autoRebalance: prevRebal,
    autoReinvest: prevReinv,
    managedCash: prevCash,
    totalProfitGenerated: 0,
    lastPeriodNet: 0,
    lastPeriodFees: 0,
    lastSummary: "Pronto a gerir toda a tua carteira de investimentos.",
    lastTrainedYear: 0,
    hiredYear: game.year || new Date().getFullYear()
  };

  addFinanceEvent(`Contratação de Gestor de Investimentos (${tier.title}): -${money(tier.hireFee)}.`);
  addEvent(`${tier.icon} Contrataste ${firstName} ${lastName} (${tier.title} · Nv.${tier.startLevel}, ${tier.startExpYears} anos exp.) para gerir todos os teus investimentos!`, "positive");
  showToast(`${tier.icon} ${firstName} ${lastName} é o teu novo Gestor de Investimentos!`);
  saveGame();
  renderGame();
  openInvestmentManagerModal();
}

function openHireInvestmentManagerModal() {
  const invState = ensureInvestmentsState();
  const modal = $("customModal");
  if (!modal || !invState) return;
  const tiers = typeof INVESTMENT_MANAGER_TIERS !== "undefined" ? INVESTMENT_MANAGER_TIERS : [];
  const current = invState.manager;

  const cardsHtml = tiers.map(t => {
    const isCurrentTier = current?.tierId === t.id;
    const canAfford = game.player.bank >= t.hireFee;
    return `
      <div class="panel" style="margin-bottom:8px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div>
            <strong>${t.icon} ${escapeHTML(t.title)}</strong>
            <small style="display:block; color:var(--text-muted);">Nível Inicial ${t.startLevel}/10 · ${t.startExpYears} anos de experiência</small>
          </div>
          <strong style="white-space:nowrap;">${money(t.hireFee)}</strong>
        </div>
        <p class="muted" style="font-size:0.8rem; margin:6px 0;">${escapeHTML(t.desc)}</p>
        <div class="info-row"><span>Retorno Extra Base (Alpha)</span><strong class="delta-pos">+${(t.baseAlpha * 100).toFixed(1)}%/ano</strong></div>
        <div class="info-row"><span>Proteção em Crises</span><strong>${Math.round(t.downsideShield * 100)}%</strong></div>
        <div class="info-row"><span>Comissões</span><strong>${(t.annualFeeRate * 100).toFixed(1)}%/ano + ${Math.round(t.perfFeeRate * 100)}% s/ lucro</strong></div>
        <button type="button" class="${canAfford ? "primary-btn" : "secondary-btn"} full-width" style="margin-top:8px;" onclick="hireInvestmentManager('${t.id}')">
          ${isCurrentTier ? `🔄 Contratar Novo (${money(t.hireFee)})` : current ? `⬆️ Trocar para ${escapeHTML(t.title.split(" ")[0])} (${money(t.hireFee)})` : `✅ Contratar (${money(t.hireFee)})`}
        </button>
      </div>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Contratar Gestor de Investimentos">
      <h3>🤵 Contratar Gestor de Investimentos</h3>
      <p class="muted" style="margin:4px 0 10px;">
        Gere automaticamente todas as tuas Ações, Criptos e NFTs. <strong>Quanto maior a experiência e o nível, maiores os lucros e a proteção contra quedas.</strong><br>
        Saldo disponível: <strong>${money(game.player.bank)}</strong>
      </p>
      <div style="max-height:54vh; overflow-y:auto;">${cardsHtml}</div>
      <div class="modal-buttons" style="margin-top:10px;">
        ${current ? `<button type="button" class="secondary-btn full-width" onclick="openInvestmentManagerModal()">← Voltar ao Gestor Atual</button>` : ""}
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function setInvestmentManagerRisk(profileId) {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return;
  if (!INVESTMENT_MANAGER_RISK_PROFILES?.[profileId]) return;
  mgr.riskProfile = profileId;
  saveGame();
  renderGame();
  openInvestmentManagerModal();
  showToast(`Estratégia alterada para ${INVESTMENT_MANAGER_RISK_PROFILES[profileId].label}.`);
}

function toggleInvestmentManagerOption(optKey) {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return;
  if (optKey === "autoRebalance") {
    mgr.autoRebalance = !mgr.autoRebalance;
    showToast(mgr.autoRebalance ? "🔄 Rebalanceamento automático ativado." : "Rebalanceamento automático desativado.");
  } else if (optKey === "autoReinvest") {
    mgr.autoReinvest = !mgr.autoReinvest;
    showToast(mgr.autoReinvest ? "📈 Lucros do gestor serão reinvestidos automaticamente." : "🏦 Lucros líquidos do gestor cairão na tua conta pessoal.");
  }
  saveGame();
  renderGame();
  openInvestmentManagerModal();
}

function openInvestmentManagerCashModal(mode = "allocate") {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return;
  const modal = $("customModal");
  if (!modal) return;
  const isAlloc = mode === "allocate";
  const factor = getPriceFactor();
  const maxBase = isAlloc ? Math.max(0, Math.floor(game.player.bank)) : Math.max(0, Math.floor(mgr.managedCash || 0));
  const defaultBase = Math.min(maxBase, Math.max(500, Math.round(maxBase * 0.25)));

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Capital do Gestor">
      <h3>${isAlloc ? "💶 Alocar Capital ao Gestor" : "🏦 Retirar Caixa do Gestor"}</h3>
      <p class="muted" style="margin:4px 0 10px;">
        Gestor: <strong>${escapeHTML(mgr.name)} ${escapeHTML(mgr.surname)}</strong><br>
        Caixa do Gestor: <strong>${money(mgr.managedCash || 0)}</strong> · Tua Conta: <strong>${money(game.player.bank)}</strong>
      </p>
      <div class="input-group">
        <label>Montante (${escapeHTML(getCurrencySymbol())})</label>
        <input type="number" id="invMgrCashInput" min="50" step="100" value="${Math.round(defaultBase * factor)}">
      </div>
      <div class="biz-chip-row" style="margin-bottom:12px;">
        <button type="button" class="biz-seg-btn" data-mc-pct="0.10">10%</button>
        <button type="button" class="biz-seg-btn" data-mc-pct="0.25">25%</button>
        <button type="button" class="biz-seg-btn" data-mc-pct="0.50">50%</button>
        <button type="button" class="biz-seg-btn" data-mc-pct="1">Tudo (${money(maxBase)})</button>
      </div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="invMgrCashConfirmBtn">${isAlloc ? "Transferir e Gerir" : "Transferir para Conta Pessoal"}</button>
        <button type="button" class="secondary-btn full-width" onclick="openInvestmentManagerModal()">Voltar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  modal.querySelectorAll("[data-mc-pct]").forEach(btn => {
    btn.onclick = () => {
      const pct = Number(btn.dataset.mcPct) || 0.25;
      const inp = $("invMgrCashInput");
      if (inp) inp.value = String(Math.round(maxBase * pct * factor));
    };
  });

  $("invMgrCashConfirmBtn").onclick = () => {
    const valLocal = Number($("invMgrCashInput")?.value) || 0;
    const valBase = Math.max(0, Math.round(valLocal / factor));
    if (valBase <= 0) { showToast("Introduz um valor válido."); return; }
    if (isAlloc) {
      if (game.player.bank < valBase) { showToast(`Saldo insuficiente (${money(game.player.bank)}).`); return; }
      game.player.bank -= valBase;
      mgr.managedCash = Math.round((Number(mgr.managedCash) || 0) + valBase);
      addFinanceEvent(`Capital alocado ao Gestor ${mgr.name}: -${money(valBase)} (conta → fundo gerido).`);
      if (mgr.autoRebalance) deployInvestmentManagerCash(true);
      showToast(`💶 ${money(valBase)} alocado ao teu Gestor de Investimentos!`);
    } else {
      if ((mgr.managedCash || 0) < valBase) { showToast(`O caixa do gestor só tem ${money(mgr.managedCash || 0)}.`); return; }
      mgr.managedCash = Math.max(0, Math.round(mgr.managedCash - valBase));
      game.player.bank += valBase;
      addFinanceEvent(`Resgate do Gestor ${mgr.name}: +${money(valBase)} na conta pessoal.`);
      showToast(`🏦 +${money(valBase)} transferido para a tua conta pessoal!`);
    }
    saveGame();
    renderGame();
    openInvestmentManagerModal();
  };
}

function trainInvestmentManager() {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return;
  const stats = getInvestmentManagerEffectiveStats(mgr);
  if (mgr.level >= 10) {
    showToast(`${mgr.name} já atingiu o Nível Máximo (10/10)!`);
    return;
  }
  if (mgr.lastTrainedYear === game.year) {
    showToast(`${mgr.name} já concluiu a formação executiva este ano.`);
    return;
  }
  if (game.player.bank < stats.trainingCost) {
    showToast(`Precisas de ${money(stats.trainingCost)} para financiar a formação executiva.`);
    return;
  }

  game.player.bank -= stats.trainingCost;
  mgr.lastTrainedYear = game.year;
  mgr.experienceYears = Number(((Number(mgr.experienceYears) || 0) + 1.5).toFixed(2));
  const xpBonus = Math.round(stats.xpNeeded * 0.72);
  mgr.xp = (Number(mgr.xp) || 0) + xpBonus;

  let leveledUp = false;
  let needed = 100 + (mgr.level - 1) * 45;
  while (mgr.xp >= needed && mgr.level < 10) {
    mgr.xp -= needed;
    mgr.level += 1;
    leveledUp = true;
    needed = 100 + (mgr.level - 1) * 45;
  }
  if (mgr.level >= 10) mgr.xp = 0;

  addFinanceEvent(`Formação executiva do Gestor ${mgr.name}: -${money(stats.trainingCost)}.`);
  addEvent(
    leveledUp
      ? `🎓 Formação concluída! ${mgr.name} ${mgr.surname} subiu para Nível ${mgr.level}/10 (${Math.floor(mgr.experienceYears)} anos exp.) e vai gerar lucros mais elevados.`
      : `🎓 ${mgr.name} ${mgr.surname} concluiu formação em mercados globais (+1,5 anos de experiência e +${xpBonus} XP).`,
    "positive"
  );
  showToast(leveledUp ? `🎓 ${mgr.name} subiu para Nível ${mgr.level}/10!` : `🎓 Experiência de ${mgr.name} aumentou!`);
  saveGame();
  renderGame();
  openInvestmentManagerModal();
}

function fireInvestmentManager() {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) return;
  openConfirmModal({
    title: "🗑️ Dispensar Gestor de Investimentos",
    message: `Queres dispensar ${mgr.name} ${mgr.surname}? O caixa não investido (${money(mgr.managedCash || 0)}) volta imediatamente para a tua conta pessoal e manténs todas as tuas ações, criptos e NFTs.`,
    confirmText: "Dispensar",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const cashBack = Math.max(0, Math.round(Number(mgr.managedCash) || 0));
      if (cashBack > 0) {
        game.player.bank += cashBack;
        addFinanceEvent(`Devolução de caixa do Gestor ${mgr.name}: +${money(cashBack)}.`);
      }
      addEvent(`Dispensaste o Gestor de Investimentos ${mgr.name} ${mgr.surname}.`, "neutral");
      invState.manager = null;
      saveGame();
      renderGame();
      showToast("Gestor de Investimentos dispensado.");
    }
  });
}

function openInvestmentManagerModal() {
  const invState = ensureInvestmentsState();
  const mgr = invState?.manager;
  if (!mgr) {
    openHireInvestmentManagerModal();
    return;
  }
  const modal = $("customModal");
  if (!modal) return;

  const stats = getInvestmentManagerEffectiveStats(mgr);
  const finVal = getFinancialPortfolioValue();
  const totalManaged = Math.round(finVal + (Number(mgr.managedCash) || 0));
  const xpPct = mgr.level >= 10 ? 100 : clamp(Math.round((mgr.xp / Math.max(1, stats.xpNeeded)) * 100), 0, 100);
  const profiles = Object.values(INVESTMENT_MANAGER_RISK_PROFILES || {});
  const trainedThisYear = mgr.lastTrainedYear === game.year;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Gestor de Investimentos">
      <h3>${mgr.icon} ${escapeHTML(mgr.name)} ${escapeHTML(mgr.surname)}</h3>
      <p class="muted" style="margin:2px 0 10px;">${escapeHTML(mgr.title)} · Nível <strong>${stats.level}/10</strong> · <strong>${Math.floor(stats.expYears)} anos</strong> de experiência</p>

      <div style="margin-bottom:10px;">
        <div style="display:flex; justify-content:space-between; font-size:0.78rem; margin-bottom:4px;">
          <span>Experiência (mais experiência = mais lucro)</span>
          <strong>${mgr.level >= 10 ? "Nível Máximo ⭐" : `${mgr.xp}/${stats.xpNeeded} XP`}</strong>
        </div>
        <div class="bar"><div class="fill" style="width:${xpPct}%; background:var(--primary-color);"></div></div>
      </div>

      <div class="panel" style="margin-bottom:10px;">
        <div class="info-row"><span>Património Sob Gestão</span><strong>${money(totalManaged)}</strong></div>
        <div class="info-row"><span>Caixa Disponível c/ Gestor</span><strong>${money(mgr.managedCash || 0)}</strong></div>
        <div class="info-row"><span>Retorno Extra Est. (Alpha)</span><strong class="delta-pos">+${(stats.effectiveAnnualAlpha * 100).toFixed(1)}%/ano</strong></div>
        <div class="info-row"><span>Proteção em Crises</span><strong>${Math.round(stats.effectiveDownsideShield * 100)}%</strong></div>
        <div class="info-row"><span>Lucro Total Gerado</span><strong class="${(mgr.totalProfitGenerated || 0) >= 0 ? "delta-pos" : "delta-neg"}">${(mgr.totalProfitGenerated || 0) >= 0 ? "+" : ""}${money(mgr.totalProfitGenerated || 0)}</strong></div>
        <div class="info-row"><span>Comissões</span><strong>${(stats.annualFeeRate * 100).toFixed(1)}%/ano + ${Math.round(stats.perfFeeRate * 100)}% s/ lucro</strong></div>
        ${mgr.lastSummary ? `<small class="muted" style="display:block; margin-top:6px;">Último período: ${escapeHTML(mgr.lastSummary)}</small>` : ""}
      </div>

      <h4 style="margin:0 0 6px;">🎯 Perfil de Risco da Carteira</h4>
      <div class="biz-chip-row" style="margin-bottom:4px;">
        ${profiles.map(p => `<button type="button" class="biz-seg-btn${mgr.riskProfile === p.id ? " active" : ""}" onclick="setInvestmentManagerRisk('${p.id}')">${p.icon} ${escapeHTML(p.label)}</button>`).join("")}
      </div>
      <small class="muted" style="display:block; margin-bottom:10px;">${escapeHTML(stats.risk.desc)}</small>

      <div class="biz-toggle-card" style="margin-bottom:6px;">
        <div style="flex:1; min-width:0;">
          <strong>🔄 Rebalanceamento & Take-Profit</strong>
          <small style="display:block; color:var(--text-muted);">Investe o caixa em ativos promissores e realiza lucros em altas.</small>
        </div>
        <button type="button" class="small-btn${mgr.autoRebalance ? " active-toggle" : ""}" onclick="toggleInvestmentManagerOption('autoRebalance')">${mgr.autoRebalance ? "ON" : "OFF"}</button>
      </div>

      <div class="biz-toggle-card" style="margin-bottom:10px;">
        <div style="flex:1; min-width:0;">
          <strong>${mgr.autoReinvest ? "📈 Reinvestir Lucros Automaticamente" : "🏦 Transferir Lucros p/ Conta Pessoal"}</strong>
          <small style="display:block; color:var(--text-muted);">${mgr.autoReinvest ? "Os lucros acumulam e compõem na carteira." : "Os lucros líquidos caem diretamente na tua conta bancária."}</small>
        </div>
        <button type="button" class="small-btn${mgr.autoReinvest ? " active-toggle" : ""}" onclick="toggleInvestmentManagerOption('autoReinvest')">${mgr.autoReinvest ? "Reinvestir" : "Banco"}</button>
      </div>

      <div class="modal-buttons">
        <div style="display:flex; gap:8px;">
          <button type="button" class="primary-btn" style="flex:1;" onclick="openInvestmentManagerCashModal('allocate')">➕ Alocar Capital</button>
          <button type="button" class="secondary-btn" style="flex:1;" onclick="openInvestmentManagerCashModal('withdraw')" ${(mgr.managedCash || 0) <= 0 ? "disabled" : ""}>🏦 Retirar Caixa</button>
        </div>
        ${(mgr.managedCash || 0) >= 50 ? `<button type="button" class="secondary-btn full-width" onclick="deployInvestmentManagerCash(false); openInvestmentManagerModal();">⚡ Investir Caixa Agora (${money(mgr.managedCash)})</button>` : ""}
        <button type="button" class="secondary-btn full-width" onclick="trainInvestmentManager()" ${mgr.level >= 10 || trainedThisYear ? "disabled" : ""}>
          ${mgr.level >= 10 ? "⭐ Nível Máximo Atingido (10/10)" : trainedThisYear ? "✓ Formação Executiva concluída este ano" : `🎓 Formação Executiva (+Exp & Nível · ${money(stats.trainingCost)})`}
        </button>
        <button type="button" class="secondary-btn full-width" onclick="openHireInvestmentManagerModal()">⬆️ Trocar / Contratar Gestor Superior</button>
        <button type="button" class="danger-btn full-width" onclick="fireInvestmentManager()">🗑️ Dispensar Gestor</button>
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function renderAssetSvgChart(history = [], isPositive = true, large = false) {
  const pts = Array.isArray(history) && history.length > 1 ? history : [1, 1];
  const w = 240;
  const h = large ? 96 : 48;
  const pad = 4;
  const minVal = Math.min(...pts);
  const maxVal = Math.max(...pts);
  const span = Math.max(maxVal - minVal, minVal * 0.02, 0.0001);

  const coords = pts.map((v, idx) => {
    const x = pad + (idx / Math.max(1, pts.length - 1)) * (w - pad * 2);
    const y = h - pad - ((v - minVal) / span) * (h - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lineColor = isPositive ? "#16a34a" : "#dc2626";
  const fillColor = isPositive ? "rgba(22, 163, 74, 0.14)" : "rgba(220, 38, 38, 0.14)";
  const areaCoords = `${pad},${h - pad} ${coords.join(" ")} ${w - pad},${h - pad}`;

  return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" class="asset-chart-svg">
    <polygon points="${areaCoords}" fill="${fillColor}" />
    <polyline points="${coords.join(" ")}" fill="none" stroke="${lineColor}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
  </svg>`;
}

function setInvestmentsTab(tabKey) {
  const inv = ensureInvestmentsState();
  if (!inv) return;
  inv.activeTab = tabKey;
  saveGame();
  renderInvestmentsSection();
}

function setRealEstateSubTab(subTab) {
  ensureRealEstateState();
  game.realEstateUi.subTab = subTab;
  saveGame();
  renderInvestmentsSection();
}

function setRealEstateCountry(countryName, target = "country") {
  ensureRealEstateState();
  game.realEstateUi[target] = countryName;
  ensureRealEstateState();
  saveGame();
  renderInvestmentsSection();
}

function refreshIntlRealEstateCountry(countryName) {
  ensureRealEstateState();
  game.intlRealEstateListings[countryName] = generateIntlRentalListingsForCountry(countryName);
  saveGame();
  renderInvestmentsSection();
}

function openIntlInvestmentPropertyModal(listingId, countryName) {
  ensureRealEstateState();
  const list = game.intlRealEstateListings[countryName] || [];
  const house = list.find(h => h.id === listingId);
  if (!house) return;
  const cMeta = getCountryRealEstateMeta(house.country);
  const downPayment = Math.round(house.buyPrice * 0.20);
  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(house.title)}">
      <div style="margin-bottom: 12px;">${getHouseSVG(house.type, true)}</div>
      <h3>${cMeta.flag} ${escapeHTML(house.title)}</h3>
      <p class="muted" style="margin-bottom: 10px;">📍 ${escapeHTML(house.address)}</p>
      <div class="info-row"><span>Preço de Aquisição</span><strong>${money(house.buyPrice)}</strong></div>
      <div class="info-row"><span>Renda Mensal Estimada</span><strong class="delta-pos">+${money(house.rentMonthly)}/mês</strong></div>
      <div class="info-row"><span>Renda Bruta Anual</span><strong class="delta-pos">+${money(house.rentMonthly * 12)}/ano (~${house.annualYieldPct}%)</strong></div>
      <div class="info-row"><span>Tendência de Valorização</span><strong>+${(cMeta.appBias * 100).toFixed(1)}%/ano</strong></div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" onclick="buyIntlInvestmentProperty('${house.id}', '${escapeHTML(house.country)}', false)">💳 Comprar a Pronto (${money(house.buyPrice)})</button>
        <button type="button" class="secondary-btn full-width" onclick="buyIntlInvestmentProperty('${house.id}', '${escapeHTML(house.country)}', true)">🏦 Hipoteca Investimento (Entrada ${money(downPayment)})</button>
        <button type="button" class="danger-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function buyIntlInvestmentProperty(listingId, countryName, useMortgage = false) {
  ensureRealEstateState();
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos para investir em imobiliário."); return; }
  if (!game.player.bankAccount) { showToast("Abre primeiro uma conta bancária!"); return; }
  const list = game.intlRealEstateListings[countryName] || [];
  const house = list.find(h => h.id === listingId);
  if (!house) return;

  if (!useMortgage) {
    if (game.player.bank < house.buyPrice) { showToast(`Precisas de ${money(house.buyPrice)}.`); return; }
    game.player.bank -= house.buyPrice;
    game.properties.push({
      id: createId("prop"),
      title: house.title,
      type: house.type,
      country: house.country,
      city: house.city,
      address: house.address,
      value: house.buyPrice,
      mortgageRemaining: 0,
      annualPayment: 0,
      status: "rented_out",
      isInvestment: true,
      rentalIncomeAnnual: house.rentMonthly * 12,
      happiness: house.happiness
    });
    addFinanceEvent(`Investimento imobiliário (${house.country}): -${money(house.buyPrice)}.`);
  } else {
    const downPayment = Math.round(house.buyPrice * 0.20);
    if (game.player.bank < downPayment) { showToast(`Precisas de ${money(downPayment)} de entrada (20%).`); return; }
    const loanAmount = house.buyPrice - downPayment;
    const rate = Math.max(0.015, (game.player.bankAccount.interestRate || 0.04) + 0.005);
    const annualPayment = Math.round((loanAmount * rate) / (1 - Math.pow(1 + rate, -25)));
    game.player.bank -= downPayment;
    game.player.debt += loanAmount;
    game.properties.push({
      id: createId("prop"),
      title: house.title,
      type: house.type,
      country: house.country,
      city: house.city,
      address: house.address,
      value: house.buyPrice,
      mortgageRemaining: loanAmount,
      annualPayment,
      interestRate: rate,
      status: "rented_out",
      isInvestment: true,
      rentalIncomeAnnual: house.rentMonthly * 12,
      happiness: house.happiness
    });
    addFinanceEvent(`Entrada investimento imobiliário (${house.country}): -${money(downPayment)}.`);
  }

  game.intlRealEstateListings[countryName] = list.filter(h => h.id !== listingId);
  addEvent(`Adquiriste "${house.title}" em ${house.city}, ${house.country} para arrendar! 🏘️`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
}

function buyLandPlot(landMarketId, countryName) {
  if (isPlayerInPrison()) { showToast("Indisponível enquanto estás na prisão."); return; }
  ensureRealEstateState();
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos para comprar terrenos."); return; }
  const list = game.landMarket[countryName] || [];
  const lot = list.find(l => l.id === landMarketId);
  if (!lot) return;
  if (game.player.bank < lot.price) {
    showToast(`Precisas de ${money(lot.price)} para comprar este lote.`);
    return;
  }

  game.player.bank -= lot.price;
  game.landPlots.push({
    id: createId("land"),
    lotId: lot.lotId,
    terrainType: lot.terrainType,
    title: lot.title,
    areaSqm: lot.areaSqm,
    country: lot.country,
    city: lot.city,
    address: lot.address,
    purchasePrice: lot.price,
    value: lot.price
  });
  game.landMarket[countryName] = list.filter(l => l.id !== landMarketId);
  addFinanceEvent(`Compra de lote de terreno (${lot.city}, ${lot.country}): -${money(lot.price)}.`);
  addEvent(`Compraste um ${lot.title} (${lot.areaSqm} m²) em ${lot.city}, ${lot.country}! 🧱`, "positive");
  saveGame();
  renderGame();
}

function calcCustomHouseBuildStats(lot, config) {
  const styles = typeof CUSTOM_HOUSE_STYLES !== "undefined" ? CUSTOM_HOUSE_STYLES : [];
  const sizes = typeof CUSTOM_HOUSE_SIZES !== "undefined" ? CUSTOM_HOUSE_SIZES : [];
  const finishes = typeof CUSTOM_HOUSE_FINISHES !== "undefined" ? CUSTOM_HOUSE_FINISHES : [];
  const extrasList = typeof CUSTOM_HOUSE_EXTRAS !== "undefined" ? CUSTOM_HOUSE_EXTRAS : [];

  const style = styles.find(s => s.id === config.styleId) || styles[0];
  const size = sizes.find(s => s.id === config.sizeId) || sizes[1];
  const finish = finishes.find(f => f.id === config.finishId) || finishes[0];
  const floors = clamp(Number(config.floors) || 1, 1, 3);
  const floorMult = floors === 1 ? 1.0 : floors === 2 ? 1.28 : 1.56;
  const cMeta = getCountryRealEstateMeta(lot.country || "Portugal");

  let extrasCost = 0;
  let extrasRent = 0;
  let extrasHap = 0;
  (config.extras || []).forEach(exId => {
    const ex = extrasList.find(e => e.id === exId);
    if (ex) {
      extrasCost += Math.round(ex.cost * cMeta.priceMult);
      extrasRent += Math.round(ex.rentMonthlyBonus * cMeta.priceMult * cMeta.yieldMult);
      extrasHap += ex.happinessBonus;
    }
  });

  const buildCost = Math.round((style.baseBuildCost * cMeta.priceMult * size.costMult * finish.costMult * floorMult + extrasCost) / 500) * 500;
  const estimatedValue = Math.round((lot.value + buildCost) * finish.valMult);
  const baseMonthlyRent = (estimatedValue * 0.0046 * cMeta.yieldMult) + (size.rentBonus * cMeta.priceMult * 0.45) + extrasRent;
  const rentMonthly = Math.round(baseMonthlyRent / 10) * 10;
  const happiness = style.baseHappiness + size.happinessBonus + finish.happinessBonus + extrasHap + (floors - 1) * 2;
  const imageSrc = typeof resolveCustomHouseMedia === "function"
    ? resolveCustomHouseMedia(style.id, floors, config.extras || [])
    : "src/assets/images/properties/house_villa.jpg";

  return { style, size, finish, floors, buildCost, estimatedValue, rentMonthly, happiness, imageSrc };
}

function openCustomHouseBuilderModal(landId) {
  ensureRealEstateState();
  const lot = (game.landPlots || []).find(l => l.id === landId);
  if (!lot) return;
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos para construir."); return; }

  const styles = CUSTOM_HOUSE_STYLES;
  const sizes = CUSTOM_HOUSE_SIZES;
  const finishes = CUSTOM_HOUSE_FINISHES;
  const extrasList = CUSTOM_HOUSE_EXTRAS;
  const canBePrimary = (lot.country || game.player.country) === game.player.country;

  const state = {
    styleId: lot.lotId === "rural" ? "rustic_stone" : lot.lotId === "coastal" ? "modern_villa" : "classic_family",
    floors: 2,
    sizeId: "T3",
    finishId: "comfort",
    extras: lot.lotId === "coastal" ? ["pool", "garden"] : ["garden"],
    useMode: canBePrimary ? "primary" : "rented_out",
    customName: ""
  };

  const modal = $("customModal");

  const renderModal = () => {
    const calc = calcCustomHouseBuildStats(lot, state);
    const defaultName = `${calc.style.label} ${calc.size.id}`;
    const cMeta = getCountryRealEstateMeta(lot.country);

    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Construir Casa no Terreno">
        <h3>🏗️ Construir Casa Personalizada</h3>
        <small class="muted" style="display:block; margin-bottom:10px;">${cMeta.flag} ${escapeHTML(lot.title)} (${lot.areaSqm} m²) · ${escapeHTML(lot.city)}, ${escapeHTML(lot.country)}</small>

        <div class="builder-preview-box">
          ${getHouseSVG(calc.style.propertyType, true, calc.imageSrc)}
          <div class="builder-preview-tags">
            <span>${escapeHTML(calc.style.label)}</span>
            <span>${calc.floors} ${calc.floors === 1 ? "Piso" : "Pisos"} · ${calc.size.id}</span>
            <span>${escapeHTML(calc.finish.label)}</span>
          </div>
        </div>

        <div class="input-group" style="margin-top:10px;">
          <label>Nome do Projeto (Opcional)</label>
          <input type="text" id="builderNameInput" maxlength="36" placeholder="${escapeHTML(defaultName)}" value="${escapeHTML(state.customName)}">
        </div>

        <div class="input-group">
          <label>Estilo Arquitetónico</label>
          <div class="builder-chip-grid">
            ${styles.map(s => `
              <button type="button" class="builder-chip${state.styleId === s.id ? " active" : ""}" data-b-style="${s.id}">
                <strong>${escapeHTML(s.label)}</strong>
                <small>Desde ${money(s.baseBuildCost * cMeta.priceMult)}</small>
              </button>
            `).join("")}
          </div>
        </div>

        <div class="form-grid-2">
          <div class="input-group">
            <label>Pisos</label>
            <div class="builder-inline-pills">
              ${[1, 2, 3].map(f => `<button type="button" class="builder-pill${state.floors === f ? " active" : ""}" data-b-floor="${f}">${f} ${f === 1 ? "Piso" : "Pisos"}</button>`).join("")}
            </div>
          </div>
          <div class="input-group">
            <label>Tipologia</label>
            <div class="builder-inline-pills">
              ${sizes.map(sz => `<button type="button" class="builder-pill${state.sizeId === sz.id ? " active" : ""}" data-b-size="${sz.id}">${sz.id}</button>`).join("")}
            </div>
          </div>
        </div>

        <div class="input-group">
          <label>Nível de Acabamentos</label>
          <div class="builder-inline-pills">
            ${finishes.map(fn => `<button type="button" class="builder-pill${state.finishId === fn.id ? " active" : ""}" data-b-finish="${fn.id}">${escapeHTML(fn.label)}</button>`).join("")}
          </div>
        </div>

        <div class="input-group">
          <label>Extras & Conforto</label>
          <div class="biz-options-list">
            ${extrasList.map(ex => {
              const checked = state.extras.includes(ex.id);
              return `
                <label class="checkbox-row">
                  <input type="checkbox" class="builder-extra-cb" value="${ex.id}" ${checked ? "checked" : ""}>
                  <span style="flex:1;">${ex.icon} ${escapeHTML(ex.label)}</span>
                  <small class="muted">+${money(ex.cost * cMeta.priceMult)}</small>
                </label>
              `;
            }).join("")}
          </div>
        </div>

        <div class="input-group">
          <label>Destino após Construção</label>
          <div class="builder-inline-pills">
            <button type="button" class="builder-pill${state.useMode === "rented_out" ? " active" : ""}" data-b-use="rented_out">💰 Arrendar (+${money(calc.rentMonthly)}/mês)</button>
            <button type="button" class="builder-pill${state.useMode === "primary" ? " active" : ""}" data-b-use="primary" ${!canBePrimary ? "disabled" : ""}>🏠 Morar Nela${!canBePrimary ? " (Outro País)" : ""}</button>
          </div>
        </div>

        <div class="panel" style="background: var(--bg-color); padding: 10px 12px; margin-top: 8px;">
          <div class="info-row"><span>Custo da Construção</span><strong style="color:var(--accent-color);">${money(calc.buildCost)}</strong></div>
          <div class="info-row"><span>Valor Final Estimado</span><strong class="delta-pos">${money(calc.estimatedValue)}</strong></div>
          <div class="info-row"><span>Renda Mensal Estimada</span><strong>${money(calc.rentMonthly)}/mês</strong></div>
          <div class="info-row"><span>Saldo Disponível</span><strong>${money(game.player.bank)}</strong></div>
        </div>

        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="confirmBuildHouseBtn">🏗️ Construir Casa (${money(calc.buildCost)})</button>
          <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");

    const syncName = () => {
      const inp = $("builderNameInput");
      if (inp) state.customName = inp.value;
    };

    modal.querySelectorAll("[data-b-style]").forEach(btn => {
      btn.onclick = () => { syncName(); state.styleId = btn.dataset.bStyle; renderModal(); };
    });
    modal.querySelectorAll("[data-b-floor]").forEach(btn => {
      btn.onclick = () => { syncName(); state.floors = Number(btn.dataset.bFloor); renderModal(); };
    });
    modal.querySelectorAll("[data-b-size]").forEach(btn => {
      btn.onclick = () => { syncName(); state.sizeId = btn.dataset.bSize; renderModal(); };
    });
    modal.querySelectorAll("[data-b-finish]").forEach(btn => {
      btn.onclick = () => { syncName(); state.finishId = btn.dataset.bFinish; renderModal(); };
    });
    modal.querySelectorAll(".builder-extra-cb").forEach(cb => {
      cb.onchange = () => {
        syncName();
        if (cb.checked) {
          if (!state.extras.includes(cb.value)) state.extras.push(cb.value);
        } else {
          state.extras = state.extras.filter(id => id !== cb.value);
        }
        renderModal();
      };
    });
    modal.querySelectorAll("[data-b-use]").forEach(btn => {
      btn.onclick = () => { syncName(); state.useMode = btn.dataset.bUse; renderModal(); };
    });

    $("confirmBuildHouseBtn").onclick = () => {
      syncName();
      const latest = calcCustomHouseBuildStats(lot, state);
      if (game.player.bank < latest.buildCost) {
        showToast(`Precisas de ${money(latest.buildCost)} para construir.`);
        return;
      }
      const lotIdx = (game.landPlots || []).findIndex(l => l.id === landId);
      if (lotIdx === -1) return;

      const finalTitle = (state.customName || "").trim() || `${latest.style.label} ${latest.size.id}`;
      game.player.bank -= latest.buildCost;
      game.landPlots.splice(lotIdx, 1);

      if (state.useMode === "primary" && canBePrimary) {
        game.properties.forEach(p => { if (p.status === "primary") p.status = "rented_out"; });
      }

      game.properties.push({
        id: createId("prop"),
        title: finalTitle,
        type: latest.style.propertyType,
        customImage: latest.imageSrc,
        isCustomBuilt: true,
        customSpecs: {
          style: latest.style.label,
          floors: latest.floors,
          size: latest.size.id,
          finish: latest.finish.label,
          extras: [...state.extras]
        },
        country: lot.country,
        city: lot.city,
        address: lot.address,
        value: latest.estimatedValue,
        mortgageRemaining: 0,
        annualPayment: 0,
        status: (state.useMode === "primary" && canBePrimary) ? "primary" : "rented_out",
        isInvestment: state.useMode !== "primary",
        rentalIncomeAnnual: latest.rentMonthly * 12,
        happiness: latest.happiness
      });

      addFinanceEvent(`Construção de "${finalTitle}" (${lot.city}, ${lot.country}): -${money(latest.buildCost)}.`);
      addEvent(`Construíste a tua casa "${finalTitle}" em ${lot.city}, ${lot.country}! 🏗️🏡`, "positive");
      addLocalNews({
        category: "🏗️ Imobiliário",
        tone: "positive",
        title: `Nova moradia de arquitetura ${latest.style.label.toLowerCase()} concluída em ${lot.city}.`
      });
      closeCustomModal();
      saveGame();
      renderGame();
      showToast(`"${finalTitle}" construída!`);
    };
  };

  renderModal();
}

function renderRealEstateInvestmentsContent() {
  ensureRealEstateState();
  const reUi = game.realEstateUi;
  const subTab = reUi.subTab || "rentals";
  const allCountries = Object.keys(worldCountriesDatabase);
  const props = game.properties || [];
  const rentalProps = props.filter(p => p.status === "rented_out");
  const foreignProps = props.filter(p => (p.country || game.player.country) !== game.player.country);
  const annualRentTotal = rentalProps.reduce((s, p) => s + (p.rentalIncomeAnnual || 0), 0);
  const landCount = (game.landPlots || []).length;

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <div class="info-row"><span>Imóveis a Arrendar</span><strong>${rentalProps.length} (${money(annualRentTotal)}/ano)</strong></div>
      <div class="info-row"><span>Imóveis no Estrangeiro</span><strong>${foreignProps.length}</strong></div>
      <div class="info-row"><span>Terrenos Próprios</span><strong>${landCount}</strong></div>
    </div>

    <div class="re-sub-tabs">
      <button type="button" class="re-sub-btn${subTab === "rentals" ? " active" : ""}" onclick="setRealEstateSubTab('rentals')">🌍 Para Arrendar</button>
      <button type="button" class="re-sub-btn${subTab === "land" ? " active" : ""}" onclick="setRealEstateSubTab('land')">🧱 Terrenos & Obras</button>
      <button type="button" class="re-sub-btn${subTab === "portfolio" ? " active" : ""}" onclick="setRealEstateSubTab('portfolio')">🔑 Portefólio (${props.length})</button>
    </div>
  `;

  if (subTab === "rentals") {
    const selCountry = reUi.country || game.player.country;
    const cMeta = getCountryRealEstateMeta(selCountry);
    const listings = game.intlRealEstateListings[selCountry] || [];

    html += `
      <div class="panel" style="margin-bottom: 10px;">
        <h4 style="margin-bottom: 6px;">🌍 Escolher País para Investir</h4>
        <div class="country-chip-row">
          ${allCountries.map(cn => {
            const m = getCountryRealEstateMeta(cn);
            return `<button type="button" class="country-chip${selCountry === cn ? " active" : ""}" onclick="setRealEstateCountry('${escapeHTML(cn)}', 'country')">${m.flag} ${escapeHTML(cn)}</button>`;
          }).join("")}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-top:8px;">
          <small class="muted">${cMeta.flag} <strong>${escapeHTML(selCountry)}</strong>: ${escapeHTML(cMeta.label)}</small>
          <button type="button" class="small-btn" onclick="refreshIntlRealEstateCountry('${escapeHTML(selCountry)}')">🔄 Atualizar</button>
        </div>
      </div>
      <div class="button-list">
    `;

    listings.forEach(h => {
      html += `
        <div class="person-card house-card" onclick="openIntlInvestmentPropertyModal('${h.id}', '${escapeHTML(h.country)}')">
          <div style="width: 92px; flex-shrink: 0;">${getHouseSVG(h.type)}</div>
          <div style="flex: 1; margin-left: 10px; min-width:0;">
            <strong>${escapeHTML(h.title)}</strong>
            <small style="display:block;">${cMeta.flag} ${escapeHTML(h.city)}, ${escapeHTML(h.country)}</small>
            <small style="display:block;">Compra: <strong>${money(h.buyPrice)}</strong> · Renda: <span class="delta-pos">+${money(h.rentMonthly)}/mês</span> (~${h.annualYieldPct}%/ano)</small>
          </div>
        </div>
      `;
    });
    html += `</div>`;
  } else if (subTab === "land") {
    const landCountry = reUi.landCountry || game.player.country;
    const cMeta = getCountryRealEstateMeta(landCountry);
    const lotOffers = game.landMarket[landCountry] || [];

    if ((game.landPlots || []).length > 0) {
      html += `<div class="panel" style="margin-bottom: 12px;"><h3>🏗️ Os Teus Terrenos (${game.landPlots.length})</h3><div class="button-list" style="margin-top:8px;">`;
      game.landPlots.forEach(lot => {
        const m = getCountryRealEstateMeta(lot.country);
        html += `
          <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 8px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width: 92px; flex-shrink: 0;">${getHouseSVG(lot.terrainType)}</div>
              <div style="flex:1; min-width:0;">
                <strong>${escapeHTML(lot.title)}</strong>
                <small style="display:block;">${m.flag} ${escapeHTML(lot.city)}, ${escapeHTML(lot.country)} · ${lot.areaSqm} m²</small>
                <small style="display:block;">Valor do Lote: <strong>${money(lot.value)}</strong></small>
              </div>
            </div>
            <div style="display:flex; gap:6px;">
              <button type="button" class="primary-btn" style="flex:2; min-height:38px;" onclick="openCustomHouseBuilderModal('${lot.id}')">🏗️ Construir Casa</button>
              <button type="button" class="small-btn danger-btn" style="flex:1;" onclick="sellLandPlot('${lot.id}')">Vender</button>
            </div>
          </div>
        `;
      });
      html += `</div></div>`;
    }

    html += `
      <div class="panel" style="margin-bottom: 10px;">
        <h4 style="margin-bottom: 6px;">🧱 Comprar Lotes de Terreno</h4>
        <div class="country-chip-row">
          ${allCountries.map(cn => {
            const m = getCountryRealEstateMeta(cn);
            return `<button type="button" class="country-chip${landCountry === cn ? " active" : ""}" onclick="setRealEstateCountry('${escapeHTML(cn)}', 'landCountry')">${m.flag} ${escapeHTML(cn)}</button>`;
          }).join("")}
        </div>
        <small class="muted" style="display:block; margin-top:8px;">Compra um lote em ${cMeta.flag} <strong>${escapeHTML(landCountry)}</strong> e desenha a casa à tua escolha.</small>
      </div>
      <div class="button-list">
    `;

    lotOffers.forEach(lot => {
      html += `
        <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 8px;">
          <div style="display:flex; align-items:center; gap:10px;">
            <div style="width: 92px; flex-shrink: 0;">${getHouseSVG(lot.terrainType)}</div>
            <div style="flex:1; min-width:0;">
              <strong>${escapeHTML(lot.title)}</strong>
              <small style="display:block;">${cMeta.flag} ${escapeHTML(lot.city)}, ${escapeHTML(lot.country)} · ${lot.areaSqm} m²</small>
              <small style="display:block; color:var(--text-muted);">${escapeHTML(lot.desc)}</small>
            </div>
          </div>
          <button type="button" class="secondary-btn full-width" onclick="buyLandPlot('${lot.id}', '${escapeHTML(lot.country)}')">🧱 Comprar Terreno (${money(lot.price)})</button>
        </div>
      `;
    });
    html += `</div>`;
  } else {
    html += `<div class="button-list">`;
    if (props.length === 0) {
      html += `<div class="panel"><p class="muted">Ainda não tens imóveis no teu portefólio. Compra imóveis para arrendar ou constrói num terreno!</p></div>`;
    } else {
      props.forEach(p => {
        const pCountry = p.country || game.player.country;
        const cMeta = getCountryRealEstateMeta(pCountry);
        const isPrimary = p.status === "primary";
        const yieldPct = p.value > 0 ? (((p.rentalIncomeAnnual || 0) / p.value) * 100).toFixed(1) : "0.0";
        const t = p.tenant;
        const tenantLine = isPrimary
          ? ""
          : (p.vacant
            ? `<small style="display:block; color:var(--danger-color);">🏚️ Devoluto · Clica em Inquilino para arrendar</small>`
            : `<small style="display:block;">Inquilino: ${escapeHTML(t ? `${t.name} ${t.surname}` : "Ativo")}${p.managedByAgency ? " · 🏢 Agência" : ""}${t?.rentOwed > 0 ? ` · ⚠️ Dívida ${money(t.rentOwed)}` : ""}${t?.needsRepair ? " · 🔧 Avaria" : ""}</small>`);
        html += `
          <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 8px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width: 92px; flex-shrink: 0;">${getHouseSVG(p)}</div>
              <div style="flex:1; min-width:0;">
                <strong>${escapeHTML(p.title)}</strong>
                <small style="display:block;">${cMeta.flag} ${escapeHTML(p.address)}</small>
                <small style="display:block; color:var(--success-color);">${isPrimary ? "🏠 Moradia Principal" : `💰 +${money(p.rentalIncomeAnnual)}/ano (${yieldPct}%/ano)`}</small>
                ${tenantLine}
                <small style="display:block;">Valor: ${money(p.value)}${p.mortgageRemaining > 0 ? ` · Hipoteca: ${money(p.mortgageRemaining)}` : ""}</small>
              </div>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${!isPrimary ? `<button type="button" class="small-btn" style="flex:1;" onclick="openPropertyTenantModal('${p.id}')">🔑 Inquilino</button>` : ""}
              <button type="button" class="small-btn" style="flex:1;" onclick="renovateProperty('${p.id}')" ${p.renovatedThisPeriod ? "disabled" : ""}>🔧 Remodelar</button>
              <button type="button" class="small-btn" style="flex:1;" onclick="togglePropertyStatus('${p.id}')">${isPrimary ? "Arrendar" : "Morar Aqui"}</button>
              <button type="button" class="small-btn danger-btn" style="flex:1;" onclick="sellProperty('${p.id}')">Vender</button>
            </div>
          </div>
        `;
      });
    }
    html += `</div>`;
  }

  return html;
}

function renderInvestmentsSection() {
  const container = $("investmentsSectionContainer");
  if (!container || !game) return;
  const invState = ensureInvestmentsState();
  const activeTab = invState.activeTab || "stocks";

  let finValue = 0;
  let totalCostBasis = 0;
  Object.values(invState.assets).forEach(st => {
    const units = Number(st.ownedUnits) || 0;
    if (units > 0) {
      finValue += units * (Number(st.price) || 0);
      totalCostBasis += units * (Number(st.avgBuyPrice) || 0);
    }
  });
  const totalPnl = finValue - totalCostBasis;
  const pnlPct = totalCostBasis > 0 ? (totalPnl / totalCostBasis) * 100 : 0;
  const reValue = (game.properties || []).filter(p => p.status === "rented_out").reduce((s, p) => s + (p.value || 0), 0)
    + (game.landPlots || []).reduce((s, l) => s + (l.value || 0), 0);

  const mgr = invState.manager;
  const mgrCash = Math.max(0, Number(mgr?.managedCash) || 0);
  let mgrCardHtml = "";
  if (mgr) {
    const ms = getInvestmentManagerEffectiveStats(mgr);
    const xpPct = mgr.level >= 10 ? 100 : clamp(Math.round((mgr.xp / Math.max(1, ms.xpNeeded)) * 100), 0, 100);
    mgrCardHtml = `
      <div class="panel" style="margin-bottom: 12px;">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px; margin-bottom:6px;">
          <div style="min-width:0;">
            <strong>${mgr.icon} Gestor: ${escapeHTML(mgr.name)} ${escapeHTML(mgr.surname)}</strong>
            <small style="display:block; color:var(--text-muted);">${escapeHTML(mgr.title)} · Nv.${ms.level}/10 · ${Math.floor(ms.expYears)} anos exp.</small>
          </div>
          <span class="delta-pos" style="font-size:0.82rem; font-weight:700; white-space:nowrap;">+${(ms.effectiveAnnualAlpha * 100).toFixed(1)}%/ano</span>
        </div>
        <div class="bar" style="margin-bottom:8px;"><div class="fill" style="width:${xpPct}%; background:var(--primary-color);"></div></div>
        <div class="info-row"><span>Estratégia & Proteção</span><strong>${ms.risk.icon} ${escapeHTML(ms.risk.label)} · 🛡️ ${Math.round(ms.effectiveDownsideShield * 100)}%</strong></div>
        <div class="info-row"><span>Caixa do Gestor</span><strong>${money(mgrCash)}</strong></div>
        <div class="info-row"><span>Lucro Total Gerado</span><strong class="${(mgr.totalProfitGenerated || 0) >= 0 ? "delta-pos" : "delta-neg"}">${(mgr.totalProfitGenerated || 0) >= 0 ? "+" : ""}${money(mgr.totalProfitGenerated || 0)}</strong></div>
        <div style="display:flex; gap:6px; margin-top:8px; flex-wrap:wrap;">
          <button type="button" class="primary-btn" style="flex:1; padding:8px 10px; font-size:0.82rem;" onclick="openInvestmentManagerModal()">⚙️ Gerir Gestor</button>
          <button type="button" class="secondary-btn" style="flex:1; padding:8px 10px; font-size:0.82rem;" onclick="openInvestmentManagerCashModal('allocate')">💶 Alocar Capital</button>
        </div>
      </div>
    `;
  } else {
    mgrCardHtml = `
      <div class="panel" style="margin-bottom: 12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px;">
          <div style="flex:1; min-width:0;">
            <strong>🤵 Gestor de Investimentos</strong>
            <small style="display:block; color:var(--text-muted);">Contrata um especialista para gerir todas as tuas Ações, Criptos e NFTs. Quanto maior a experiência, maiores os lucros e a proteção.</small>
          </div>
          <button type="button" class="small-btn" onclick="openHireInvestmentManagerModal()">Contratar ›</button>
        </div>
      </div>
    `;
  }

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <div class="info-row"><span>Carteira Financeira (Ações/NFT/Cripto)</span><strong>${money(finValue)}</strong></div>
      ${mgrCash > 0 ? `<div class="info-row"><span>Capital em Gestão (Caixa Gestor)</span><strong>${money(mgrCash)}</strong></div>` : ""}
      <div class="info-row">
        <span>Retorno Financeiro</span>
        <strong class="${totalPnl >= 0 ? "delta-pos" : "delta-neg"}">
          ${totalPnl >= 0 ? "+" : ""}${money(totalPnl)} (${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%)
        </strong>
      </div>
      <div class="info-row"><span>Imobiliário Investido & Terrenos</span><strong>${money(reValue)}</strong></div>
    </div>
    ${mgrCardHtml}
  `;

  if (game.worldMarketEvent) {
    const ev = game.worldMarketEvent;
    html += `
      <div class="world-event-banner ${ev.tone === "negative" ? "negative" : "positive"}">
        <strong>🌍 Cenário Global:</strong> ${escapeHTML(ev.title)}
      </div>
    `;
  } else {
    html += `
      <div class="world-event-banner">
        <strong>🌍 Cenário Global:</strong> Mercados em estabilidade moderada. Avança o tempo para acompanhar novos acontecimentos mundiais.
      </div>
    `;
  }

  html += `
    <div class="invest-tabs">
      <button type="button" class="invest-tab-btn${activeTab === "stocks" ? " active" : ""}" onclick="setInvestmentsTab('stocks')">📊 Ações</button>
      <button type="button" class="invest-tab-btn${activeTab === "nfts" ? " active" : ""}" onclick="setInvestmentsTab('nfts')">🖼️ NFTs</button>
      <button type="button" class="invest-tab-btn${activeTab === "cryptos" ? " active" : ""}" onclick="setInvestmentsTab('cryptos')">🪙 Criptos</button>
      <button type="button" class="invest-tab-btn${activeTab === "realestate" ? " active" : ""}" onclick="setInvestmentsTab('realestate')">🏘️ Imobiliário</button>
    </div>
  `;

  if (activeTab === "realestate") {
    html += renderRealEstateInvestmentsContent();
    container.innerHTML = html;
    return;
  }

  const entries = (INVESTMENTS_CATALOG[activeTab] || []).map(a => ({ ...a, category: activeTab }));
  html += `<div class="button-list">`;
  entries.forEach(entry => {
    const st = invState.assets[entry.id];
    const hist = st.history || [st.price];
    const prev = hist.length >= 2 ? hist[hist.length - 2] : st.price;
    const pct = prev > 0 ? ((st.price - prev) / prev) * 100 : 0;
    const isUp = pct >= 0;
    const ownedVal = (st.ownedUnits || 0) * st.price;
    const unitsLabel = st.ownedUnits > 0
      ? `Posição: ${Number(st.ownedUnits.toFixed(4))} unid. (${money(ownedVal)})`
      : "Clica para ver gráfico e negociar";

    html += `
      <div class="asset-card" onclick="openAssetTradeModal('${entry.id}')">
        <div class="asset-card-head">
          <div>
            <strong>${entry.icon} ${escapeHTML(entry.name)} · ${escapeHTML(entry.ticker)}</strong>
            <small style="display:block; color:var(--text-muted);">${escapeHTML(unitsLabel)}</small>
          </div>
          <div class="asset-price-col">
            <strong>${formatAssetPrice(st.price)}</strong>
            <span class="${isUp ? "delta-pos" : "delta-neg"}">${isUp ? "▲ +" : "▼ "}${pct.toFixed(2)}%</span>
          </div>
        </div>
        <div class="asset-chart-box">
          ${renderAssetSvgChart(hist, isUp, false)}
        </div>
      </div>
    `;
  });
  html += `</div>`;

  container.innerHTML = html;
}

function openAssetTradeModal(assetId) {
  const entry = getAllInvestmentCatalogEntries().find(e => e.id === assetId);
  if (!entry) return;
  const invState = ensureInvestmentsState();
  const st = invState.assets[assetId];
  const hist = st.history || [st.price];
  const prev = hist.length >= 2 ? hist[hist.length - 2] : st.price;
  const pct = prev > 0 ? ((st.price - prev) / prev) * 100 : 0;
  const isUp = pct >= 0;
  const minH = Math.min(...hist);
  const maxH = Math.max(...hist);
  const ownedVal = (st.ownedUnits || 0) * st.price;
  const pnl = st.ownedUnits > 0 ? (st.price - (st.avgBuyPrice || st.price)) * st.ownedUnits : 0;

  const presetsBase = [100, 500, 2000];
  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(entry.name)}">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px;">
        <h3>${entry.icon} ${escapeHTML(entry.name)} (${escapeHTML(entry.ticker)})</h3>
        <strong style="font-variant-numeric:tabular-nums;">${formatAssetPrice(st.price)}</strong>
      </div>
      <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
        <small class="muted">Mín: ${formatAssetPrice(minH)} · Máx: ${formatAssetPrice(maxH)}</small>
        <span class="${isUp ? "delta-pos" : "delta-neg"}">${isUp ? "▲ +" : "▼ "}${pct.toFixed(2)}%</span>
      </div>

      <div class="asset-chart-box large">
        ${renderAssetSvgChart(hist, isUp, true)}
      </div>

      <div class="info-row"><span>Em Carteira</span><strong>${st.ownedUnits > 0 ? `${Number(st.ownedUnits.toFixed(4))} unid.` : "0"}</strong></div>
      <div class="info-row"><span>Valor Posição</span><strong>${money(ownedVal)}</strong></div>
      ${st.ownedUnits > 0 ? `<div class="info-row"><span>Lucro / Prejuízo</span><strong class="${pnl >= 0 ? "delta-pos" : "delta-neg"}">${pnl >= 0 ? "+" : ""}${money(pnl)}</strong></div>` : ""}
      <div class="info-row"><span>Saldo Disponível</span><strong>${money(game.player.bank)}</strong></div>

      <div class="input-group" style="margin-top: 10px;">
        <label>Valor a Comprar (${escapeHTML(getCurrencySymbol())})</label>
        <input type="number" id="investAmountInput" min="1" step="10" value="${Math.round(500 * getPriceFactor())}">
        <div style="display:flex; gap:6px; margin-top:6px;">
          ${presetsBase.map(v => `<button type="button" class="small-btn" style="flex:1;" onclick="$('investAmountInput').value = ${Math.round(v * getPriceFactor())}">${money(v)}</button>`).join("")}
        </div>
      </div>

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="buyAssetBtn">📈 Comprar ${escapeHTML(entry.ticker)}</button>
        ${st.ownedUnits > 0 ? `
          <div style="margin-top: 2px;">
            <small class="muted" style="display:block; margin-bottom:5px; font-weight:600;">Vender Posição (${money(ownedVal)})</small>
            <div class="invest-sell-presets">
              <button type="button" class="small-btn" data-sell-frac="0.25">25%</button>
              <button type="button" class="small-btn" data-sell-frac="0.5">50%</button>
              <button type="button" class="small-btn" data-sell-frac="0.75">75%</button>
              <button type="button" class="danger-btn" data-sell-frac="1">Tudo</button>
            </div>
          </div>
        ` : ""}
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("buyAssetBtn").onclick = () => {
    if (game.player.age < 18) { showToast("Precisas de ter 18 anos para investir."); return; }
    const localVal = Number($("investAmountInput")?.value) || 0;
    const baseEur = localVal / getPriceFactor();
    if (baseEur <= 0) { showToast("Indica um valor válido."); return; }
    if (game.player.bank < baseEur) { showToast("Saldo insuficiente."); return; }

    const unitsBought = baseEur / st.price;
    const prevUnits = Number(st.ownedUnits) || 0;
    const prevCost = prevUnits * (Number(st.avgBuyPrice) || st.price);
    const nextUnits = prevUnits + unitsBought;

    game.player.bank -= baseEur;
    st.ownedUnits = nextUnits;
    st.avgBuyPrice = (prevCost + baseEur) / nextUnits;

    addFinanceEvent(`Compra ${entry.ticker}: -${money(baseEur)}.`);
    addEvent(`Investiste ${money(baseEur)} em ${entry.name} (${entry.ticker}). 📈`, "positive");
    saveGame();
    renderGame();
    openAssetTradeModal(assetId);
    showToast(`Compraste ${entry.ticker}!`);
  };

  modal.querySelectorAll("[data-sell-frac]").forEach(btn => {
    btn.onclick = () => {
      if (!(st.ownedUnits > 0)) return;
      const frac = clamp(Number(btn.dataset.sellFrac) || 1, 0.05, 1);
      const isFull = frac >= 0.999;
      const unitsSold = isFull ? st.ownedUnits : st.ownedUnits * frac;
      const proceeds = unitsSold * st.price;
      game.player.bank += proceeds;
      if (isFull) {
        st.ownedUnits = 0;
        st.avgBuyPrice = 0;
      } else {
        st.ownedUnits = Math.max(0, st.ownedUnits - unitsSold);
      }

      const pctLbl = isFull ? "total" : `${Math.round(frac * 100)}%`;
      addFinanceEvent(`Venda (${pctLbl}) ${entry.ticker}: +${money(proceeds)}.`);
      addEvent(`Vendeste ${isFull ? "toda a tua posição" : `${pctLbl} da posição`} em ${entry.name} por ${money(proceeds)}. 💰`, "positive");
      saveGame();
      renderGame();
      openAssetTradeModal(assetId);
      showToast(`Recebeste ${money(proceeds)}!`);
    };
  });
}

function getCountryTaxProfile(countryName) {
  const c = countryName || game?.player?.country || "Portugal";
  if (typeof COUNTRY_TAX_PROFILES !== "undefined" && COUNTRY_TAX_PROFILES[c]) {
    return COUNTRY_TAX_PROFILES[c];
  }
  return { label: `Impostos (${c})`, taxMult: 1.0, livingCostMult: 1.0, bankRate: 0.02, summary: "Regime fiscal padrão" };
}

function computeAnnualIncomeTax(annualGross) {
  const gross = Math.max(0, Number(annualGross) || 0);
  if (gross <= 8200) return { gross, tax: 0, net: gross, effectiveRate: 0 };

  const brackets = [
    { limit: 8200, rate: 0 },
    { limit: 15000, rate: 0.11 },
    { limit: 28000, rate: 0.20 },
    { limit: 52000, rate: 0.28 },
    { limit: Infinity, rate: 0.35 }
  ];

  let tax = 0;
  let prev = 0;
  for (const b of brackets) {
    if (gross <= prev) break;
    const taxable = Math.min(gross, b.limit) - prev;
    if (taxable > 0) tax += taxable * b.rate;
    prev = b.limit;
  }

  const prof = getCountryTaxProfile(game?.player?.country);
  const t = typeof ensureTaxAndLifestyleState === "function" ? ensureTaxAndLifestyleState() : { accountantTier: "none", taxStrategy: "legal" };
  const stratMult = t.taxStrategy === "aggressive" ? 0.75 : 1.0;
  const accMult = t.accountantTier === "premium" ? 0.85 : t.accountantTier === "standard" ? 0.92 : 1.0;
  tax = Math.round(tax * (prof.taxMult || 1.0) * stratMult * accMult);
  return {
    gross,
    tax,
    net: Math.max(0, gross - tax),
    effectiveRate: gross > 0 ? tax / gross : 0,
    countryLabel: prof.label
  };
}

function ensureTaxAndLifestyleState() {
  if (!game) {
    return { accountantTier: "none", taxStrategy: "legal", lifestyleTier: "comfortable", ircThisYear: 0, dividendsThisYear: 0, dividendTaxThisYear: 0, auditStrikes: 0, lastReport: null };
  }
  if (!game.tax || typeof game.tax !== "object") {
    game.tax = {
      accountantTier: "none",
      taxStrategy: "legal",
      lifestyleTier: "comfortable",
      ircThisYear: 0,
      dividendsThisYear: 0,
      dividendTaxThisYear: 0,
      auditStrikes: 0,
      lastReport: null
    };
  }
  game.tax.accountantTier ??= "none";
  game.tax.taxStrategy ??= "legal";
  game.tax.lifestyleTier ??= "comfortable";
  game.tax.ircThisYear ??= 0;
  game.tax.dividendsThisYear ??= 0;
  game.tax.dividendTaxThisYear ??= 0;
  game.tax.auditStrikes ??= 0;
  return game.tax;
}

function getEffectiveCorpTaxRate() {
  const t = ensureTaxAndLifestyleState();
  let rate = 0.15;
  if (t.accountantTier === "standard") rate *= 0.80;
  else if (t.accountantTier === "premium") rate *= 0.65;
  if (t.taxStrategy === "aggressive") rate *= 0.75;
  return Math.max(0.05, Number(rate.toFixed(4)));
}

function getEffectiveDividendTaxRate() {
  const t = ensureTaxAndLifestyleState();
  let rate = 0.20;
  if (t.accountantTier === "standard") rate = 0.15;
  else if (t.accountantTier === "premium") rate = 0.10;
  if (t.taxStrategy === "aggressive") rate *= 0.75;
  return Math.max(0.05, Number(rate.toFixed(4)));
}

function setAccountantTier(tier) {
  if (!["none", "standard", "premium"].includes(tier)) return;
  const t = ensureTaxAndLifestyleState();
  t.accountantTier = tier;
  (game.businesses || []).forEach(b => { b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual; });
  const lbl = tier === "premium" ? "Contabilista Premium contratado!" : tier === "standard" ? "Contabilista Standard contratado!" : "Sem contabilista.";
  showToast(lbl);
  saveGame();
  renderGame();
}

function setTaxStrategy(strategy) {
  if (!["legal", "aggressive"].includes(strategy)) return;
  const t = ensureTaxAndLifestyleState();
  t.taxStrategy = strategy;
  (game.businesses || []).forEach(b => { b.yearlyProfit = calcBusinessAnnualMetrics(b).netAnnual; });
  showToast(strategy === "aggressive"
    ? "⚠️ Estratégia agressiva ativa: pagas menos impostos mas há risco de Inspeção das Finanças!"
    : "✅ Declaração fiscal 100% transparente (0% risco de inspeção).");
  saveGame();
  renderGame();
}

function setLifestyleTier(tier) {
  if (!["modest", "comfortable", "luxury"].includes(tier)) return;
  const t = ensureTaxAndLifestyleState();
  t.lifestyleTier = tier;
  const labels = { modest: "🪙 Estilo Económico ativado.", comfortable: "🏡 Estilo Confortável ativado.", luxury: "💎 Estilo de Luxo ativado (+felicidade anual)." };
  showToast(labels[tier]);
  saveGame();
  renderGame();
}

function calcAnnualTaxBreakdown() {
  const player = game?.player || {};
  const t = ensureTaxAndLifestyleState();
  const prof = getCountryTaxProfile(player.country);
  const taxMult = prof.taxMult || 1.0;
  const stratMult = t.taxStrategy === "aggressive" ? 0.75 : 1.0;
  const accMult = t.accountantTier === "premium" ? 0.85 : t.accountantTier === "standard" ? 0.92 : 1.0;

  const irsInfo = computeAnnualIncomeTax(player.salary || 0);
  const irsAnnual = irsInfo.tax + Math.round(Number(t.dividendTaxThisYear) || 0);

  // IMI sobre imóveis e terrenos próprios
  const propsVal = (game?.properties || []).reduce((s, p) => s + (Number(p.value) || 0), 0);
  const landsVal = (game?.landPlots || []).reduce((s, l) => s + (Number(l.value) || 0), 0);
  const imiAnnual = Math.round(((propsVal * 0.0042) + (landsVal * 0.003)) * taxMult * accMult * stratMult);

  // IUC sobre veículos (elétricos isentos!)
  let iucAnnual = 0;
  (game?.vehicles || []).forEach(v => {
    const isElectric = /tesla|taycan|ev|elétric|zero/i.test(`${v.name || ""} ${v.visual || ""}`);
    if (isElectric) return;
    if (v.type === "bike") {
      iucAnnual += v.tier === "exotic" || v.tier === "luxury" ? 85 : 38;
    } else {
      const byTier = { common: 115, mid: 195, luxury: 380, exotic: 690 };
      iucAnnual += byTier[v.tier] || 140;
    }
  });
  iucAnnual = Math.round(iucAnnual * taxMult);

  const corpTaxRate = getEffectiveCorpTaxRate();
  const ircAnnual = (game?.businesses || []).reduce((s, b) => s + (calcBusinessAnnualMetrics(b).estimatedTax || 0), 0);
  const accountantFee = t.accountantTier === "premium" ? 2600 : t.accountantTier === "standard" ? 900 : 0;

  return {
    irsAnnual,
    imiAnnual,
    iucAnnual,
    ircAnnual,
    corpTaxRate,
    accountantFee,
    totalAnnual: irsAnnual + imiAnnual + iucAnnual + ircAnnual + accountantFee
  };
}

function calcAnnualLivingCostBreakdown() {
  const player = game?.player || {};
  const t = ensureTaxAndLifestyleState();
  const prof = getCountryTaxProfile(player.country);
  const ecoTone = game?.worldMarketEvent?.tone || "neutral";
  const inflationMult = ecoTone === "negative" ? 1.12 : (ecoTone === "positive" ? 1.03 : 1.0);
  const countryMult = (prof.livingCostMult || 1.0) * inflationMult;
  const lsMult = t.lifestyleTier === "luxury" ? 1.75 : t.lifestyleTier === "modest" ? 0.78 : 1.0;

  const hasOwnHome = Boolean(player.activeRental || (game?.properties || []).some(p => p.status === "primary"));
  const baseRaw = player.age < 18 ? 0 : (hasOwnHome ? 3600 : 1500);
  const baseAnnual = Math.round(baseRaw * countryMult * lsMult);

  // Condomínio e manutenção de propriedades próprias
  let propertyHoaAnnual = 0;
  (game?.properties || []).forEach(p => {
    if (p.status === "primary" || p.status === "vacation") {
      propertyHoaAnnual += Math.round(Math.max(420, (Number(p.value) || 80000) * 0.0045));
    }
  });
  propertyHoaAnnual = Math.round(propertyHoaAnnual * countryMult);

  // Filhos: despesas base, colégio privado e mesadas
  let childrenAnnual = 0;
  const livingChildren = (game?.family || []).filter(f =>
    f.alive && (f.relation === "Filho" || f.relation === "Filha")
  );
  livingChildren.forEach(c => {
    const isMinorLocal = (Number(c.age) || 0) < 18 && (c.country || player.country) === player.country;
    if (isMinorLocal && !(player.childSupportMonthly > 0)) {
      childrenAnnual += Math.round(1450 * countryMult);
    }
    if (c.privateSchool && (Number(c.age) || 0) >= 6 && (Number(c.age) || 0) < 18) {
      childrenAnnual += Math.round(3200 * countryMult);
    }
    if ((Number(c.allowanceAnnual) || 0) > 0) {
      childrenAnnual += Math.round(Number(c.allowanceAnnual));
    }
  });

  return {
    baseAnnual,
    propertyHoaAnnual,
    childrenAnnual,
    lifestyleTier: t.lifestyleTier,
    totalAnnual: baseAnnual + propertyHoaAnnual + childrenAnnual
  };
}

function processAnnualTaxesAndAudit() {
  if (!game || !game.player) return [];
  const player = game.player;
  const notices = [];
  const t = ensureTaxAndLifestyleState();
  const inPrison = (Number(player.prisonMonths) || 0) > 0;
  const breakdown = calcAnnualTaxBreakdown();

  // Cobra IMI, IUC e honorários do contabilista anualmente
  const directTaxes = breakdown.imiAnnual + breakdown.iucAnnual;
  if (directTaxes > 0) {
    player.bank -= directTaxes;
    const parts = [];
    if (breakdown.imiAnnual > 0) parts.push(`IMI ${money(breakdown.imiAnnual)}`);
    if (breakdown.iucAnnual > 0) parts.push(`IUC ${money(breakdown.iucAnnual)}`);
    addFinanceEvent(`Impostos anuais (${parts.join(" + ")}): -${money(directTaxes)}.`);
  }

  if (breakdown.accountantFee > 0 && !inPrison) {
    player.bank -= breakdown.accountantFee;
    addFinanceEvent(`Honorários do Contabilista (${t.accountantTier}): -${money(breakdown.accountantFee)}.`);
  }

  const ircPaid = Math.round(Number(t.ircThisYear) || breakdown.ircAnnual || 0);
  t.lastReport = {
    year: game.year,
    irs: breakdown.irsAnnual,
    imi: breakdown.imiAnnual,
    iuc: breakdown.iucAnnual,
    irc: ircPaid,
    accountantFee: breakdown.accountantFee,
    total: breakdown.irsAnnual + directTaxes + ircPaid + breakdown.accountantFee
  };

  // Inspeção das Finanças se usar estratégia fiscal agressiva
  if (t.taxStrategy === "aggressive" && !inPrison && player.age >= 18) {
    const baseRisk = t.accountantTier === "premium" ? 0.12 : t.accountantTier === "standard" ? 0.16 : 0.22;
    const scaleRisk = (game.businesses || []).length > 0 ? 0.05 : 0;
    const evadedBase = Math.max(450, Math.round((breakdown.irsAnnual + breakdown.imiAnnual + ircPaid) * 0.30));
    if (Math.random() < (baseRisk + scaleRisk)) {
      t.auditStrikes = (Number(t.auditStrikes) || 0) + 1;
      const fine = Math.round(evadedBase * (1.8 + Math.random() * 0.8));
      player.bank -= fine;
      player.happiness = clamp(player.happiness - 10);
      t.taxStrategy = "legal";
      addFinanceEvent(`🚨 Inspeção das Finanças (coima + impostos em falta): -${money(fine)}.`);
      const msg = `🚨 Inspeção das Finanças! Foram detetadas irregularidades fiscais. Pagaste ${money(fine)} em coimas e retroativos (estratégia reposta para Legal).`;
      addEvent(msg, "negative");
      notices.push(msg);
      if (t.auditStrikes >= 3 && typeof sendPlayerToPrison === "function") {
        player.criminalRecord = true;
        sendPlayerToPrison(12, "Fraude fiscal reiterada");
        notices.push("⚖️ Por reincidência fiscal, foste condenado/a a 1 ano de prisão!");
      }
    }
  }

  t.ircThisYear = 0;
  t.dividendsThisYear = 0;
  t.dividendTaxThisYear = 0;
  return notices;
}

function processBankAndLivingPeriod(stepMonths = 12) {
  if (!game || !game.player) return;
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const prof = getCountryTaxProfile(player.country);
  const ecoTone = game.worldMarketEvent?.tone || "neutral";
  const rateShift = ecoTone === "negative" ? 0.006 : (ecoTone === "positive" ? 0.002 : 0);

  // Juros bancários sobre saldo positivo (conforme país e conjuntura)
  if (player.bankAccount && player.bank > 0) {
    const effBankRate = Math.max(0.005, (prof.bankRate || 0.018) + rateShift);
    const interest = Math.round(player.bank * effBankRate * ratio);
    if (interest >= 2) {
      player.bank += interest;
      addFinanceEvent(`Juros bancários (${player.country} · ${months}m): +${money(interest)}.`);
    }
  }

  // Juros sobre dívida pessoal em aberto
  if ((player.personalDebt || 0) > 0) {
    const debtInt = Math.round(player.personalDebt * (0.09 + rateShift) * ratio);
    if (debtInt >= 2) {
      player.personalDebt += debtInt;
      player.debt += debtInt;
      addFinanceEvent(`Juros sobre dívida pessoal (${months}m): +${money(debtInt)} em dívida.`);
    }
  }

  // Custo de vida dinâmico (base + condomínio + filhos/colégio/mesadas + estilo de vida)
  const inPrison = (Number(player.prisonMonths) || 0) > 0;
  if (player.age >= 18 && !inPrison) {
    const living = calcAnnualLivingCostBreakdown();
    const periodLiving = Math.round(living.totalAnnual * ratio);
    if (periodLiving > 0) {
      player.bank -= periodLiving;
      addFinanceEvent(`Custo de vida (${living.lifestyleTier === "luxury" ? "Luxo" : living.lifestyleTier === "modest" ? "Económico" : "Confortável"} · ${months}m): -${money(periodLiving)}.`);
    }
    if (living.lifestyleTier === "luxury") {
      player.happiness = clamp(player.happiness + Math.max(1, Math.round(4 * ratio)));
      player.health = clamp(player.health + Math.max(1, Math.round(2 * ratio)));
    } else if (living.lifestyleTier === "modest") {
      player.happiness = clamp(player.happiness - Math.round(2 * ratio));
    }
  }

  // Pensão de alimentos após divórcio com filhos menores
  if ((Number(player.childSupportMonthly) || 0) > 0) {
    const anyMinor = (game.family || []).some(f => f.alive && (f.relation === "Filho" || f.relation === "Filha") && (Number(f.age) || 0) < 18);
    if (!anyMinor) {
      player.childSupportMonthly = 0;
      addEvent("📜 Os teus filhos atingiram a maioridade e a pensão de alimentos terminou.", "neutral");
    } else if (!inPrison) {
      const supportDue = Math.round(player.childSupportMonthly * months);
      player.bank -= supportDue;
      addFinanceEvent(`Pensão de alimentos (${months}m): -${money(supportDue)}.`);
    }
  }
  // Prémio de Seguro de Vida Familiar
  if (player.lifeInsurance && player.lifeInsurance.annualPremium > 0 && !inPrison) {
    const liDue = Math.round(player.lifeInsurance.annualPremium * ratio);
    if (liDue > 0) {
      player.bank -= liDue;
      addFinanceEvent(`Seguro de Vida (${player.lifeInsurance.label} · ${months}m): -${money(liDue)}.`);
    }
  }
}

function settleFinances() {
  const player = game.player;
  player.personalDebt ??= 0;

  if (player.bank < 0) {
    const owed = Math.abs(player.bank);
    player.bank = 0;
    player.personalDebt += owed;
    player.debt += owed;
    player.happiness = clamp(player.happiness - 5);
    addEvent(`Ficaste sem saldo e contraíste ${money(owed)} em dívidas. 📉`, "negative");
  } else if (player.bank > 0 && player.personalDebt > 0) {
    const pay = Math.min(player.bank, player.personalDebt);
    player.bank -= pay;
    player.personalDebt -= pay;
    player.debt = Math.max(0, player.debt - pay);
    addEvent(`Pagaste ${money(pay)} das tuas dívidas pessoais.`, "positive");
  }
}

/* =========================================
   SEGURO DE VIDA FAMILIAR
========================================= */

const LIFE_INSURANCE_TIERS = {
  basic: { tier: "basic", label: "Plano Básico", annualPremium: 380, payout: 75000 },
  gold: { tier: "gold", label: "Plano Ouro", annualPremium: 1100, payout: 250000 },
  vip: { tier: "vip", label: "Plano VIP", annualPremium: 3400, payout: 1000000 }
};

function setLifeInsuranceTier(tierId) {
  if (!game || !game.player) return;
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  if (tierId === "none") {
    game.player.lifeInsurance = null;
    showToast("Seguro de Vida cancelado.");
  } else {
    const spec = LIFE_INSURANCE_TIERS[tierId];
    if (!spec) return;
    game.player.lifeInsurance = { ...spec };
    showToast(`🛡️ Seguro de Vida ${spec.label} ativo (${money(spec.payout)} para herdeiros)!`);
    addEvent(`🛡️ Subscreveste o Seguro de Vida ${spec.label} (${money(spec.annualPremium)}/ano · capital ${money(spec.payout)}).`, "positive");
  }
  saveGame();
  renderGame();
}

/* =========================================
   LEILÕES EXCLUSIVOS (CARROS RAROS & IMÓVEIS PENHORADOS)
========================================= */

const AUCTION_RIVAL_NAMES = [
  "Colecionador M. Alves", "Stand Prestige Lisboa", "Fundo Imobiliário Tejo",
  "Duarte Investimentos", "Galeria Clássicos Porto", "Grupo Património Sul",
  "Helena Vasconcelos", "Auto Boutique Cascais"
];

function generateAuctionLots() {
  const lots = [];
  const curCountry = game?.player?.country || "Portugal";
  const curCity = game?.player?.city || "Lisboa";
  const meta = typeof getCountryRealEstateMeta === "function" ? getCountryRealEstateMeta(curCountry) : { priceMult: 1.0 };

  // 2 Carros Clássicos / Exóticos / Luxo
  const carPool = (typeof availableCars !== "undefined" ? availableCars : [])
    .filter(c => ["luxury", "exotic", "mid"].includes(c.tier));
  const pickedCars = [...carPool].sort(() => Math.random() - 0.5).slice(0, 2);
  pickedCars.forEach((tpl, idx) => {
    const isRareClassic = idx === 0;
    const marketValue = Math.round((tpl.price * (isRareClassic ? 1.15 : 0.94)) / 500) * 500;
    const startBid = Math.round((marketValue * (0.56 + Math.random() * 0.08)) / 250) * 250;
    const step = Math.max(500, Math.round((marketValue * 0.045) / 250) * 250);
    const rivalMax = Math.round((marketValue * (0.80 + Math.random() * 0.24)) / 250) * 250;
    const colorOpts = typeof getVehicleColorOptions === "function" ? getVehicleColorOptions("car", tpl) : [];
    const col = colorOpts.length ? randomFrom(colorOpts) : { name: "Preto Metálico", hex: "#111827", src: tpl.imageSrc || "" };
    lots.push({
      id: createId("auc"),
      kind: "vehicle",
      icon: isRareClassic ? "🏎️" : "🚘",
      tag: isRareClassic ? "Clássico / Raro" : "Apreendido Banco",
      title: `${tpl.brand} ${tpl.name}`,
      subtitle: `${col.name} · ${isRareClassic ? `${randomNumber(14000, 48000)} km · Coleção` : `${randomNumber(35000, 95000)} km · Retoma Bancária`}`,
      templateId: tpl.id,
      brand: tpl.brand,
      model: tpl.name,
      tier: tpl.tier || "luxury",
      visual: tpl.visual,
      colorName: col.name,
      colorHex: col.hex,
      imageSrc: col.src || tpl.imageSrc || "",
      km: isRareClassic ? randomNumber(14000, 48000) : randomNumber(35000, 95000),
      condition: isRareClassic ? randomNumber(86, 98) : randomNumber(74, 89),
      annualCost: tpl.annualCost || 2400,
      isClassic: isRareClassic || tpl.tier === "exotic",
      marketValue,
      currentBid: startBid,
      step,
      rivalMax,
      highestBidder: "Preço Base",
      isPlayerLeading: false,
      round: 0,
      maxRounds: 5,
      status: "open"
    });
  });

  // 2 Imóveis Penhorados abaixo do valor de mercado
  const propPool = (typeof propertyTemplates !== "undefined" ? propertyTemplates : []);
  const pickedProps = [...propPool].sort(() => Math.random() - 0.5).slice(0, 2);
  pickedProps.forEach(tpl => {
    const marketValue = Math.round((tpl.buyPrice * (meta.priceMult || 1) * (0.95 + Math.random() * 0.18)) / 500) * 500;
    const startBid = Math.round((marketValue * (0.58 + Math.random() * 0.08)) / 500) * 500;
    const step = Math.max(1500, Math.round((marketValue * 0.04) / 500) * 500);
    const rivalMax = Math.round((marketValue * (0.78 + Math.random() * 0.22)) / 500) * 500;
    const addr = `${typeof streetNames !== "undefined" ? randomFrom(streetNames) : "Av. Central"}, n.º ${randomNumber(1, 220)}, ${curCity}`;
    lots.push({
      id: createId("auc"),
      kind: "property",
      icon: "🏛️",
      tag: "Imóvel Penhorado",
      title: tpl.title,
      subtitle: `📍 ${addr} · Execução Judicial`,
      propType: tpl.type,
      country: curCountry,
      city: curCity,
      address: addr,
      rentMonthly: Math.round((tpl.rentMonthly * (meta.priceMult || 1)) / 10) * 10,
      happiness: tpl.happiness || 12,
      marketValue,
      currentBid: startBid,
      step,
      rivalMax,
      highestBidder: "Base Judicial",
      isPlayerLeading: false,
      round: 0,
      maxRounds: 5,
      status: "open"
    });
  });

  return lots;
}

function ensureAuctionHouseState(forceRefresh = false) {
  if (!game) return { year: 2026, lots: [] };
  if (forceRefresh || !game.auctionHouse || !Array.isArray(game.auctionHouse.lots) || game.auctionHouse.lots.length === 0) {
    game.auctionHouse = { year: game.year || 2026, lots: generateAuctionLots() };
  }
  return game.auctionHouse;
}

function openAuctionHouseModal() {
  if (!game || !game.player) return;
  if (isPlayerInPrison()) { showToast("Não podes participar em leilões enquanto cumpres pena de prisão."); return; }
  if (game.player.age < 18) { showToast("Precisas de ter pelo menos 18 anos para licitar em leilões."); return; }
  const ah = ensureAuctionHouseState();
  const modal = $("customModal");

  const lotsHtml = ah.lots.map(lot => {
    const discountPct = Math.max(0, Math.round((1 - lot.currentBid / Math.max(1, lot.marketValue)) * 100));
    const statusBadge = lot.status === "won"
      ? `<strong class="delta-pos">✅ Arrematado por ti (${money(lot.currentBid)})</strong>`
      : lot.status === "lost"
        ? `<small class="muted">🔨 Vendido a ${escapeHTML(lot.highestBidder)} (${money(lot.currentBid)})</small>`
        : `<button type="button" class="primary-btn full-width" style="margin-top:6px;" onclick="openAuctionLotBiddingModal('${lot.id}')">🔨 Entrar na Licitação (Base ${money(lot.currentBid)})</button>`;
    return `
      <div class="auction-lot-card">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:8px;">
          <div style="min-width:0;">
            <small class="muted">${lot.icon} ${escapeHTML(lot.tag)}</small>
            <strong style="display:block;">${escapeHTML(lot.title)}</strong>
            <small class="muted" style="display:block;">${escapeHTML(lot.subtitle)}</small>
          </div>
          <div style="text-align:right; white-space:nowrap;">
            <small class="muted" style="display:block;">Valor Mercado</small>
            <strong>${money(lot.marketValue)}</strong>
            ${lot.status === "open" ? `<small class="delta-pos" style="display:block;">-${discountPct}% agora</small>` : ""}
          </div>
        </div>
        ${statusBadge}
      </div>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Leilões Exclusivos">
      <h3>🔨 Casa de Leilões (${game.year})</h3>
      <p class="muted" style="margin:4px 0 10px;">
        Licita contra investidores em carros raros e imóveis penhorados abaixo do valor de mercado.<br>
        Saldo pessoal: <strong>${money(game.player.bank)}</strong>
      </p>
      <div style="display:flex; flex-direction:column; gap:8px; max-height:54vh; overflow-y:auto;">
        ${lotsHtml}
      </div>
      <div class="modal-buttons" style="margin-top:10px;">
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function openAuctionLotBiddingModal(lotId) {
  const ah = ensureAuctionHouseState();
  const lot = ah.lots.find(l => l.id === lotId);
  if (!lot) return;
  const modal = $("customModal");
  const nextBid1 = lot.round === 0 ? lot.currentBid : lot.currentBid + lot.step;
  const nextBid2 = lot.currentBid + lot.step * 2;
  const marginEst = lot.marketValue - nextBid1;

  const isClosed = lot.status !== "open";
  const dealers = (game.businesses || []).filter(b => b.typeId === "dealership");

  let controlsHtml = "";
  if (lot.status === "won" && lot.kind === "vehicle" && !lot.claimed) {
    controlsHtml = `
      <div class="auction-live-banner" style="background:#f0fdf4; border-color:#86efac; color:#166534;">
        🎉 <strong>VENDIDO A TI por ${money(lot.currentBid)}!</strong> Escolhe o destino desta viatura:
      </div>
      <div class="button-list" style="margin-top:8px;">
        <button type="button" class="primary-btn full-width" onclick="claimWonAuctionVehicle('${lot.id}', 'garage')">🏠 Guardar na Minha Garagem</button>
        ${dealers.map(d => `<button type="button" class="secondary-btn full-width" onclick="claimWonAuctionVehicle('${lot.id}', 'dealership', '${d.id}')">🚗 Enviar para o Stand "${escapeHTML(d.name)}" (Revenda)</button>`).join("")}
      </div>
    `;
  } else if (isClosed) {
    controlsHtml = `
      <div class="auction-live-banner">
        ${lot.status === "won" ? `✅ Lote arrematado por ti por <strong>${money(lot.currentBid)}</strong>!` : `🔨 Leilão encerrado — vendido a <strong>${escapeHTML(lot.highestBidder)}</strong> por ${money(lot.currentBid)}.`}
      </div>
      <div class="modal-buttons" style="margin-top:10px;">
        <button type="button" class="secondary-btn full-width" onclick="openAuctionHouseModal()">← Voltar aos Leilões</button>
      </div>
    `;
  } else {
    controlsHtml = `
      <div class="auction-live-banner">
        <strong>Ronda ${lot.round + 1}/${lot.maxRounds}</strong> · Licitação atual: <strong>${money(lot.currentBid)}</strong><br>
        Maior oferta: <strong>${lot.isPlayerLeading ? "👤 Tu" : escapeHTML(lot.highestBidder)}</strong>
      </div>
      <div class="info-list" style="margin:8px 0;">
        <div class="info-row"><span>Valor de Mercado Estimado</span><strong>${money(lot.marketValue)}</strong></div>
        <div class="info-row"><span>Poupança se ganhares agora</span><strong class="${marginEst >= 0 ? "delta-pos" : "delta-neg"}">${marginEst >= 0 ? "+" : ""}${money(marginEst)}</strong></div>
        <div class="info-row"><span>O Teu Saldo</span><strong>${money(game.player.bank)}</strong></div>
      </div>
      <div class="button-list">
        <button type="button" class="primary-btn full-width" onclick="placeAuctionBid('${lot.id}', 1)">🔨 Licitar ${money(nextBid1)}</button>
        <button type="button" class="secondary-btn full-width" onclick="placeAuctionBid('${lot.id}', 2)">⚡ Oferta Forte ${money(nextBid2)} (intimida rivais)</button>
        <button type="button" class="small-btn full-width" onclick="passAuctionLot('${lot.id}')">🚪 Desistir deste Lote</button>
      </div>
    `;
  }

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Licitação em Direto">
      <h3>${lot.icon} ${escapeHTML(lot.title)}</h3>
      <p class="muted" style="margin:2px 0 10px;">${escapeHTML(lot.subtitle)}</p>
      ${controlsHtml}
    </div>
  `;
  modal.classList.remove("hidden");
}

function finalizeWonAuctionLot(lot) {
  lot.status = "won";
  lot.isPlayerLeading = true;
  lot.highestBidder = "Tu";
  game.player.bank -= lot.currentBid;
  addFinanceEvent(`Leilão arrematado (${lot.title}): -${money(lot.currentBid)}.`);

  if (lot.kind === "property") {
    lot.claimed = true;
    game.properties ??= [];
    const hasPrimary = game.properties.some(p => p.status === "primary");
    game.properties.push({
      id: createId("prop"),
      title: lot.title,
      type: lot.propType || "apartment",
      country: lot.country || game.player.country,
      city: lot.city || game.player.city,
      address: lot.address,
      value: lot.marketValue,
      buyPrice: lot.currentBid,
      mortgageRemaining: 0,
      annualPayment: 0,
      rentMonthly: lot.rentMonthly || 850,
      happiness: lot.happiness || 12,
      status: hasPrimary ? "vacation" : "primary",
      tenant: null,
      managedByAgency: false
    });
    game.player.happiness = clamp(game.player.happiness + 8);
    addEvent(`🔨 Arremataste em leilão "${lot.title}" por ${money(lot.currentBid)} (valor de mercado ${money(lot.marketValue)})!`, "positive");
    showToast(`🔨 Imóvel arrematado por ${money(lot.currentBid)}!`);
  } else {
    const dealers = (game.businesses || []).filter(b => b.typeId === "dealership");
    if (dealers.length === 0) {
      claimWonAuctionVehicle(lot.id, "garage");
      return;
    }
    showToast(`🔨 Arremataste ${lot.title}! Escolhe Garagem ou Stand.`);
  }
  saveGame();
  renderGame();
}

function claimWonAuctionVehicle(lotId, destType = "garage", bizId = null) {
  const ah = ensureAuctionHouseState();
  const lot = ah.lots.find(l => l.id === lotId);
  if (!lot || lot.claimed) return;
  lot.claimed = true;

  if (destType === "dealership" && bizId) {
    const biz = typeof findBusinessById === "function" ? findBusinessById(bizId) : null;
    if (biz) {
      const ops = ensureBusinessInteractiveState(biz);
      ops.inventory.push({
        id: createId("dlr_v"),
        templateId: lot.templateId,
        brand: lot.brand,
        name: lot.model,
        tier: lot.tier || "luxury",
        visual: lot.visual,
        colorName: lot.colorName,
        colorHex: lot.colorHex,
        imageSrc: lot.imageSrc,
        km: lot.km,
        condition: lot.condition,
        buyCost: lot.currentBid,
        marketValue: lot.marketValue,
        askPrice: Math.round((lot.marketValue * 1.06) / 100) * 100,
        prepared: lot.condition >= 90,
        source: "Leilão"
      });
      if (typeof appendBusinessOpsLog === "function") {
        appendBusinessOpsLog(biz, `🔨 Viatura de leilão ${lot.title} recebida no parque (compra ${money(lot.currentBid)} · mercado ${money(lot.marketValue)}).`, "positive");
      }
      addEvent(`🔨 Enviaste ${lot.title} do leilão diretamente para o stock do Stand "${biz.name}"!`, "positive");
      showToast(`🚗 ${lot.title} adicionado ao parque de "${biz.name}"!`);
      saveGame();
      renderGame();
      openAuctionHouseModal();
      return;
    }
  }

  game.vehicles ??= [];
  game.vehicles.push({
    id: createId("veh"),
    templateId: lot.templateId,
    name: lot.title,
    brand: lot.brand,
    model: lot.model,
    type: "car",
    tier: lot.tier || "luxury",
    visual: lot.visual,
    color: lot.colorHex,
    colorName: lot.colorName,
    imageSrc: lot.imageSrc,
    km: lot.km,
    condition: lot.condition,
    insuranceTier: "comprehensive",
    inspectionDue: false,
    monthsSinceInspection: 0,
    value: lot.marketValue,
    originalValue: lot.marketValue,
    ageMonths: lot.isClassic ? 240 : 48,
    isClassic: Boolean(lot.isClassic),
    annualCost: lot.annualCost || 2200,
    loanRemaining: 0,
    loanMonthlyPayment: 0,
    loanMonthsLeft: 0
  });
  game.player.happiness = clamp(game.player.happiness + 8);
  addEvent(`🔨 Arremataste em leilão ${lot.title} por ${money(lot.currentBid)} (valor ${money(lot.marketValue)}) para a tua garagem!`, "positive");
  showToast(`🚘 ${lot.title} adicionado à tua Garagem!`);
  saveGame();
  renderGame();
  openAuctionHouseModal();
}

function placeAuctionBid(lotId, stepMult = 1) {
  const ah = ensureAuctionHouseState();
  const lot = ah.lots.find(l => l.id === lotId);
  if (!lot || lot.status !== "open") return;

  const bidAmount = lot.round === 0 && stepMult === 1
    ? lot.currentBid
    : lot.currentBid + lot.step * Math.max(1, stepMult);

  if (game.player.bank < bidAmount) {
    showToast(`Saldo insuficiente na conta pessoal (precisas de ${money(bidAmount)}).`);
    return;
  }

  lot.currentBid = bidAmount;
  lot.isPlayerLeading = true;
  lot.highestBidder = "Tu";
  lot.round += 1;

  // Rivais avaliam se contra-licitam
  const intimidatePenalty = stepMult >= 2 ? 0.92 : 1.0;
  const effectiveRivalCap = Math.round(lot.rivalMax * intimidatePenalty);
  const canRivalOutbid = lot.round < lot.maxRounds && (lot.currentBid + lot.step) <= effectiveRivalCap && Math.random() < (stepMult >= 2 ? 0.55 : 0.80);

  if (canRivalOutbid) {
    lot.currentBid += lot.step;
    lot.isPlayerLeading = false;
    lot.highestBidder = randomFrom(AUCTION_RIVAL_NAMES);
    showToast(`⚡ ${lot.highestBidder} cobriu a tua oferta para ${money(lot.currentBid)}!`);
    saveGame();
    openAuctionLotBiddingModal(lot.id);
    return;
  }

  // Todos os rivais desistiram ou ronda final ganha por ti!
  finalizeWonAuctionLot(lot);
  openAuctionLotBiddingModal(lot.id);
}

function passAuctionLot(lotId) {
  const ah = ensureAuctionHouseState();
  const lot = ah.lots.find(l => l.id === lotId);
  if (!lot) return;
  if (lot.status === "open") {
    lot.status = "lost";
    if (lot.isPlayerLeading || lot.highestBidder === "Preço Base" || lot.highestBidder === "Base Judicial") {
      lot.highestBidder = randomFrom(AUCTION_RIVAL_NAMES);
    }
    showToast(`Desististe do lote "${lot.title}".`);
    saveGame();
  }
  openAuctionHouseModal();
}
