"use strict";

/* =========================================
   STARLIFE · ECONOMIA — banco, imobiliário, veículos, negócios, investimentos e finanças
========================================= */

function getActiveCountryBanks() {
  const country = game ? game.player.country : "Portugal";
  const data = worldCountriesDatabase[country];
  return data ? data.banks : worldCountriesDatabase["Portugal"].banks;
}

function openBankAccount(bankId) {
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

  let html = "";
  if (!player.bankAccount) {
    html += `<div class="panel"><h3>🏦 Abrir Conta Bancária (${escapeHTML(player.country)})</h3><p class="muted">Escolhe um banco local para gerir dinheiro e crédito habitação${player.age < 18 ? " (a partir dos 18 anos)" : ""}:</p><div class="button-list">`;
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
    html += `
      <div class="panel" style="margin-top: 12px;">
        <h3>🏛️ Fiscalidade & Economia (${escapeHTML(player.country)})</h3>
        <div class="info-row"><span>Regime Fiscal</span><strong>${escapeHTML(taxProf.label)}</strong></div>
        <div class="info-row"><span>Juros de Depósito</span><strong>${(taxProf.bankRate * 100).toFixed(1)}%/ano</strong></div>
        <div class="info-row"><span>Custo de Vida</span><strong>${Math.round(taxProf.livingCostMult * 100)}% da média</strong></div>
        <div class="info-row"><span>Conjuntura Mundial</span><strong style="color:${ecoTone === "positive" ? "var(--success-color)" : (ecoTone === "negative" ? "var(--danger-color)" : "var(--text-main)")};">${escapeHTML(ecoTitle)}</strong></div>
        <small class="muted" style="display:block; margin-top:6px;">${escapeHTML(taxProf.summary)} — mudar de país altera os teus impostos e juros.</small>
      </div>
    `;
  }

  const history = game.financeHistory || [];
  html += `<div class="panel"><h3>📊 Histórico Financeiro</h3>`;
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
}

function openPropertyModal(listingId) {
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card">
      <div style="margin-bottom: 12px;">${getHouseSVG(house.type, true)}</div>
      <h3>${escapeHTML(house.title)}</h3>
      <p class="muted" style="margin-bottom: 10px;">📍 ${escapeHTML(house.address)}</p>
      <div class="info-row"><span>Preço de Compra</span><strong>${money(house.buyPrice)}</strong></div>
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
        <h4>Comprar para Habitação Própria</h4>
        <div class="modal-buttons" style="margin-top: 6px;">
          <button class="primary-btn full-width" onclick="buyPropertyTransfer('${house.id}')">💳 Transferência (${money(house.buyPrice)})</button>
          <button class="secondary-btn full-width" onclick="buyPropertyMortgage('${house.id}')">🏦 Crédito Habitação</button>
        </div>
      </div>

      <button class="danger-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function rentProperty(listingId, months) {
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

function buyPropertyTransfer(listingId) {
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }
  if (!game.player.bankAccount) { showToast("Abre primeiro uma conta bancária!"); return; }
  if (game.player.bank < house.buyPrice) { showToast("Saldo insuficiente."); return; }

  game.player.bank -= house.buyPrice;
  const hasPrimary = game.properties.some(p => p.status === "primary");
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
    status: !hasPrimary ? "primary" : "rented_out",
    rentalIncomeAnnual: house.rentMonthly * 12,
    happiness: house.happiness
  });
  game.marketListings = game.marketListings.filter(h => h.id !== listingId);
  addEvent(`Compraste "${house.title}" a pronto! 🏡`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
}

function buyPropertyMortgage(listingId) {
  const house = game.marketListings.find(h => h.id === listingId);
  if (!house) return;
  if (!game.player.bankAccount) { showToast("Abre primeiro uma conta bancária!"); return; }
  if (game.player.age < 18) { showToast("Precisas de ter 18 anos."); return; }

  const downPayment = Math.round(house.buyPrice * 0.15);
  if (game.player.bank < downPayment) { showToast(`Precisas de ${money(downPayment)} de entrada (15%).`); return; }

  const loanAmount = house.buyPrice - downPayment;
  const rate = Math.max(0.01, game.player.bankAccount.interestRate || 0.035);
  const annualPayment = Math.round((loanAmount * rate) / (1 - Math.pow(1 + rate, -25)));

  game.player.bank -= downPayment;
  game.player.debt += loanAmount;
  const hasPrimary = game.properties.some(p => p.status === "primary");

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
    status: !hasPrimary ? "primary" : "rented_out",
    rentalIncomeAnnual: house.rentMonthly * 12,
    happiness: house.happiness
  });
  game.marketListings = game.marketListings.filter(h => h.id !== listingId);
  addEvent(`Crédito Habitação aprovado para "${house.title}"! 🏦🏡`, "positive");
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
      player.happiness = clamp(player.happiness + 3 * ratio);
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
  if (totalRentIncome > 0) {
    addFinanceEvent(`Rendas líquidas recebidas (${months}m): +${money(totalRentIncome)}.`);
  }
}

function processHousingYear() {
  processHousingPeriod(12);
}

function togglePropertyStatus(propId) {
  const prop = game.properties.find(p => p.id === propId);
  if (!prop) return;
  if (prop.status === "primary") {
    prop.status = "rented_out";
    addEvent(`Colocaste "${prop.title}" a arrendar.`, "positive");
  } else {
    const propCountry = prop.country || game.player.country;
    if (propCountry !== game.player.country) {
      showToast(`Este imóvel fica em ${propCountry}. Imigra para lá para morares nele!`);
      return;
    }
    game.properties.forEach(p => { if (p.status === "primary") p.status = "rented_out"; });
    prop.status = "primary";
    addEvent(`Definiste "${prop.title}" como tua moradia principal.`, "positive");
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

  openConfirmModal({
    title: "🚗 Vender Veículo",
    message: `Queres vender "${veh.name}" pelo valor de mercado atual (${money(sellPrice)})?`,
    confirmText: "Vender Veículo",
    confirmClass: "danger-btn",
    onConfirm: () => {
      const idx = game.vehicles.findIndex(v => v.id === vehId);
      if (idx === -1) return;
      game.player.bank += sellPrice;
      game.vehicles.splice(idx, 1);
      addFinanceEvent(`Venda do veículo "${veh.name}": +${money(sellPrice)}.`);
      addEvent(`Vendeste o veículo "${veh.name}" por ${money(sellPrice)}.`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function renderMyAssets() {
  const container = $("myAssetsContainer");
  if (!container) return;
  ensureRealEstateState();

  let html = `<div class="panel"><h3>🏡 Os Teus Imóveis & Bens</h3>`;
  if (game.properties.length === 0 && (game.landPlots || []).length === 0 && game.vehicles.length === 0 && (game.pets || []).length === 0) {
    html += `<p class="muted">Ainda não tens imóveis, terrenos nem veículos comprados. Visita o Mercado ou Investimentos!</p>`;
  }

  game.properties.forEach(p => {
    const pCountry = p.country || game.player.country;
    const cMeta = getCountryRealEstateMeta(pCountry);
    const isForeign = pCountry !== game.player.country;
    const tenantAlert = p.status === "rented_out" && (p.vacant || p.tenant?.rentOwed > 0 || p.tenant?.needsRepair);
    const statusLbl = p.status === "primary"
      ? "🏠 Moradia Principal"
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
          <button class="small-btn" style="flex: 1;" onclick="togglePropertyStatus('${p.id}')">${p.status === "primary" ? "Arrendar" : "Morar Aqui"}</button>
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
    html += `<h4 style="margin-top: 15px;">🚘 Garagem & Oficina (${game.vehicles.length})</h4><div class="button-list" style="margin-top: 8px;">`;
    game.vehicles.forEach(v => {
      const svg = getVehicle3DSVG(v.type || "car", v.visual || (v.type === "bike" ? "yamaha_aerox" : "toyota_yaris"), v.color || "#3b82f6", v.imageSrc || null);
      const ageYears = Math.floor((v.ageMonths || 0) / 12);
      const isClassic = v.isClassic && ageYears >= 18;
      const cond = Math.round(v.condition ?? 100);
      const kmText = typeof formatKm === "function" ? formatKm(v.km || 0) : `${v.km || 0} km`;
      const insLbl = v.insuranceTier === "full" ? "Danos Próprios" : "Terceiros";
      const alertTxt = v.inspectionDue ? " · ⚠️ IPO em falta" : (cond < 60 ? " · 🔧 Precisa revisão" : "");
      html += `
        <div class="vehicle-row" style="cursor:pointer;" onclick="openVehicleGarageModal('${v.id}')">
          <div class="vehicle-thumb">${svg}</div>
          <div class="vehicle-row-info">
            <strong>${escapeHTML(v.name)} ${isClassic ? "🏆" : ""}</strong>
            <small><span class="color-swatch-dot" style="background:${escapeHTML(v.color || "#3b82f6")};"></span>${escapeHTML(v.colorName || "Cor padrão")} · ${kmText} · Estado ${cond}%</small>
            <small style="color:${alertTxt ? "var(--danger-color)" : "var(--text-muted)"};">${money(v.value)} · ${ageYears}a · ${insLbl}${alertTxt}</small>
          </div>
          <button type="button" class="small-btn" onclick="event.stopPropagation(); openVehicleGarageModal('${v.id}')">🔧 Gerir</button>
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
  addEvent(`Obtiveste a ${rule.name}! 🚗🏍️`, "positive");
  saveGame();
  renderGame();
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
  game.vehicleMarket = {
    newCars: pickRandomVehicleListings("car", false),
    usedCars: pickRandomVehicleListings("car", true),
    newBikes: pickRandomVehicleListings("bike", false),
    usedBikes: pickRandomVehicleListings("bike", true)
  };
}

function ensureVehicleMarket() {
  if (!game) return;
  game.vehicleUi ??= { tab: "new_cars" };
  if (!game.vehicleMarket || !Array.isArray(game.vehicleMarket.newCars) || game.vehicleMarket.newCars.length === 0) {
    generateVehicleMarket();
  }
}

function setVehicleMarketTab(tabKey) {
  ensureVehicleMarket();
  game.vehicleUi.tab = tabKey;
  renderVehiclesSection();
}

function refreshVehicleMarket() {
  generateVehicleMarket();
  showToast("Stands atualizados com novos modelos, cores e quilometragens!");
  saveGame();
  renderVehiclesSection();
}

function findVehicleListingById(listingId) {
  ensureVehicleMarket();
  const m = game.vehicleMarket;
  return [...(m.newCars || []), ...(m.usedCars || []), ...(m.newBikes || []), ...(m.usedBikes || [])]
    .find(x => x.listingId === listingId) || null;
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

  const tplList = listing.type === "bike" ? availableBikes : availableCars;
  const tpl = tplList.find(x => x.id === listing.templateId);
  const colorOpts = (!listing.isUsed && tpl && typeof getVehicleColorOptions === "function")
    ? getVehicleColorOptions(listing.type, tpl)
    : [{ id: listing.colorId, name: listing.colorName, hex: listing.colorHex, src: listing.imageSrc }];

  const state = {
    colorOpt: colorOpts.find(c => c.id === listing.colorId) || colorOpts[0],
    insuranceTier: "basic"
  };

  const hasLic = Boolean(game.player.licenses[listing.reqLicense]);
  const licName = licenseRules[listing.reqLicense]?.name || listing.reqLicense;
  const modal = $("customModal");
  if (!modal) return;

  const renderModal = () => {
    const ins = VEHICLE_INSURANCE_TIERS[state.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
    const annualWithIns = Math.round(listing.annualCost * ins.costMult);
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(listing.brand)} ${escapeHTML(listing.name)}">
        <div class="vehicle-preview-stage">${getVehicle3DSVG(listing.type, listing.visual, state.colorOpt.hex, state.colorOpt.src)}</div>
        <h3 style="margin-top: 12px;">${escapeHTML(listing.brand)} ${escapeHTML(listing.name)}${listing.cc ? ` · ${escapeHTML(listing.cc)}` : ""}</h3>
        <p class="muted" style="margin-bottom: 10px;">${escapeHTML(listing.category)} · ${listing.isUsed ? `Usado (${listing.ageYears} anos)` : "Novo de Stand (0 km)"}</p>
        <div class="info-row"><span>Preço</span><strong>${money(listing.price)}</strong></div>
        <div class="info-row"><span>Quilometragem</span><strong>${formatKm(listing.km)}</strong></div>
        <div class="info-row"><span>Estado Mecânico</span><strong>${listing.condition}%</strong></div>
        <div class="info-row"><span>Cor Exterior</span><strong><span class="color-swatch-dot" style="background:${escapeHTML(state.colorOpt.hex)};"></span>${escapeHTML(state.colorOpt.name)}</strong></div>
        <div class="info-row"><span>Manutenção & Seguro</span><strong>${money(annualWithIns)}/ano</strong></div>
        <div class="info-row"><span>Carta Necessária</span><strong style="color:${hasLic ? "var(--success-color)" : "var(--danger-color)"};">${escapeHTML(licName)}</strong></div>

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
          <button type="button" class="primary-btn full-width" id="confirmBuyVehicleBtn">${hasLic ? `Comprar (${money(listing.price)})` : "🔒 Precisas de Carta"}</button>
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
    const buyBtn = $("confirmBuyVehicleBtn");
    if (buyBtn) {
      buyBtn.onclick = () => {
        closeCustomModal();
        buyVehicleFromListing(listing.listingId, state.colorOpt.id, state.insuranceTier);
      };
    }
  };

  renderModal();
  modal.classList.remove("hidden");
}

function buyVehicleFromListing(listingId, chosenColorId = null, insuranceTier = "basic") {
  const player = game.player;
  const listing = findVehicleListingById(listingId);
  if (!listing) return;
  if (!player.licenses[listing.reqLicense]) {
    showToast(`Precisas da ${licenseRules[listing.reqLicense]?.name || "carta adequada"}!`);
    return;
  }
  if (player.bank < listing.price) {
    showToast("Sem saldo suficiente na conta.");
    return;
  }

  const tplList = listing.type === "bike" ? availableBikes : availableCars;
  const tpl = tplList.find(x => x.id === listing.templateId);
  const colorOpts = tpl && typeof getVehicleColorOptions === "function" ? getVehicleColorOptions(listing.type, tpl) : [];
  const pickedColor = (!listing.isUsed && chosenColorId)
    ? (colorOpts.find(c => c.id === chosenColorId) || null)
    : null;

  const finalColorName = pickedColor ? pickedColor.name : listing.colorName;
  const finalColorHex = pickedColor ? pickedColor.hex : listing.colorHex;
  const finalImageSrc = pickedColor ? pickedColor.src : listing.imageSrc;

  player.bank -= listing.price;
  const classicTiers = ["exotic", "luxury"];
  game.vehicles.push({
    id: createId("veh"),
    templateId: listing.templateId,
    name: `${listing.brand} ${listing.name}`,
    brand: listing.brand,
    model: listing.name,
    type: listing.type,
    tier: listing.tier || "common",
    visual: listing.visual,
    color: finalColorHex,
    colorName: finalColorName,
    imageSrc: finalImageSrc,
    km: listing.km || 0,
    condition: listing.condition || 100,
    insuranceTier: insuranceTier || "basic",
    inspectionDue: false,
    monthsSinceInspection: 0,
    value: listing.price,
    originalValue: listing.basePrice || listing.price,
    ageMonths: (listing.ageYears || 0) * 12,
    isClassic: classicTiers.includes(listing.tier) || ["vespa_primavera", "harley_iron883", "triumph_t120"].includes(listing.visual),
    annualCost: listing.annualCost
  });

  // Remove anúncio comprado do mercado usado (novos continuam em stock ou renovam)
  if (listing.isUsed && game.vehicleMarket) {
    const key = listing.type === "bike" ? "usedBikes" : "usedCars";
    game.vehicleMarket[key] = (game.vehicleMarket[key] || []).filter(x => x.listingId !== listing.listingId);
  }

  addFinanceEvent(`Compra de ${listing.isUsed ? "viatura usada" : "viatura nova"} (${listing.brand} ${listing.name} · ${finalColorName}): -${money(listing.price)}.`);
  addEvent(`Compraste ${listing.brand} ${listing.name} (${finalColorName} · ${formatKm(listing.km)})! 🚘🏍️`, "positive");
  showToast(`Compraste ${listing.brand} ${listing.name}!`);
  saveGame();
  renderGame();
}

function buyVehicle(type, idx) {
  ensureVehicleMarket();
  const list = type === "bike" ? game.vehicleMarket.newBikes : game.vehicleMarket.newCars;
  const item = list && list[idx];
  if (item) buyVehicleFromListing(item.listingId);
}

function openVehicleGarageModal(vehId) {
  const v = (game.vehicles || []).find(x => x.id === vehId);
  if (!v) return;
  const tplList = v.type === "bike" ? availableBikes : availableCars;
  const tpl = tplList.find(x => x.id === v.templateId || x.visual === v.visual);
  const colorOpts = tpl && typeof getVehicleColorOptions === "function" ? getVehicleColorOptions(v.type || "car", tpl) : [];
  const cond = Math.round(v.condition ?? 100);
  const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier || "basic"] || VEHICLE_INSURANCE_TIERS.basic;
  const serviceCost = cond < 100 ? Math.max(120, Math.round(((100 - cond) * 0.0045) * (v.originalValue || v.value || 15000))) : 0;
  const ipoCost = v.type === "bike" ? 45 : 75;
  const repaintCost = Math.max(450, Math.round((v.originalValue || v.value || 15000) * 0.025));
  const ageYears = Math.floor((v.ageMonths || 0) / 12);
  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Oficina e Gestão">
      <div class="vehicle-preview-stage">${getVehicle3DSVG(v.type || "car", v.visual, v.color, v.imageSrc || null)}</div>
      <h3 style="margin-top:10px;">${escapeHTML(v.name)}</h3>
      <p class="muted" style="margin-bottom:8px;"><span class="color-swatch-dot" style="background:${escapeHTML(v.color || "#3b82f6")};"></span>${escapeHTML(v.colorName || "Cor padrão")} · ${formatKm(v.km || 0)} · ${ageYears} anos</p>
      <div class="info-row"><span>Valor de Mercado</span><strong>${money(v.value)}</strong></div>
      <div class="info-row"><span>Estado Mecânico</span><strong style="color:${cond < 60 ? "var(--danger-color)" : "var(--success-color)"};">${cond}%</strong></div>
      <div class="info-row"><span>Inspeção (IPO)</span><strong style="color:${v.inspectionDue ? "var(--danger-color)" : "var(--success-color)"};">${v.inspectionDue ? "⚠️ Expirada" : "✔ Em dia"}</strong></div>
      <div class="info-row"><span>Seguro Ativo</span><strong>${escapeHTML(ins.label)} (${money(Math.round((v.annualCost || 0) * ins.costMult))}/ano)</strong></div>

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
        ${cond < 98 ? `<button type="button" class="primary-btn full-width" onclick="serviceVehicle('${v.id}')">🔧 Revisão & Reparação (${money(serviceCost)})</button>` : ""}
        ${v.inspectionDue ? `<button type="button" class="primary-btn full-width" onclick="inspectVehicle('${v.id}')">📋 Fazer Inspeção IPO (${money(ipoCost)})</button>` : ""}
        <button type="button" class="secondary-btn full-width" onclick="toggleVehicleInsurance('${v.id}')">🛡️ Mudar para ${v.insuranceTier === "full" ? "Terceiros" : "Danos Próprios"}</button>
        <button type="button" class="danger-btn full-width" onclick="closeCustomModal(); sellVehicle('${v.id}')">💰 Vender Viatura (${money(v.value)})</button>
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
  if (cond >= 98) { showToast("A viatura está em ótimo estado!"); return; }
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
  const tplList = v.type === "bike" ? availableBikes : availableCars;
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
  let annualTotal = 0;

  game.vehicles.forEach(v => {
    v.originalValue ??= v.value || 10000;
    v.ageMonths = (Number(v.ageMonths) || 0) + months;
    v.km = (Number(v.km) || 0) + Math.round((v.type === "bike" ? randomNumber(2500, 6200) : randomNumber(8000, 17500)) * ratio);
    v.condition = clamp((v.condition ?? 100) - Math.round((3.5 + Math.random() * 4.5) * ratio), 20, 100);
    v.insuranceTier ??= "basic";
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

    // Risco de avaria mecânica se estado baixo
    if (v.condition < 55 && Math.random() < 0.32 * ratio) {
      const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
      const rawRepair = Math.max(240, Math.round((v.originalValue || 12000) * 0.032));
      const playerPays = Math.round(rawRepair * (1 - ins.breakdownCover));
      game.player.bank -= playerPays;
      v.condition = clamp(v.condition + 22, 30, 90);
      addFinanceEvent(`Avaria mecânica (${v.name} · ${ins.label}): -${money(playerPays)}.`);
      addEvent(`🔧 O teu ${v.name} teve uma avaria na estrada! Pagaste ${money(playerPays)}${ins.breakdownCover >= 0.5 ? " (seguro cobriu 80%)" : ""}.`, "negative");
    }

    const yearsOld = v.ageMonths / 12;
    if (v.isClassic && yearsOld >= 18) {
      const maxVal = Math.round(v.originalValue * 1.4);
      v.value = Math.min(maxVal, Math.round(v.value * (1 + 0.022 * ratio)));
    } else {
      const floorVal = Math.max(350, Math.round(v.originalValue * 0.16));
      const depRate = yearsOld < 5 ? 0.08 : 0.05;
      const condPenalty = v.condition < 60 ? 0.025 : 0;
      v.value = Math.max(floorVal, Math.round(v.value * (1 - (depRate + condPenalty) * ratio)));
    }

    const ins = VEHICLE_INSURANCE_TIERS[v.insuranceTier] || VEHICLE_INSURANCE_TIERS.basic;
    const ageMaintMult = 1 + Math.min(0.45, yearsOld * 0.02);
    annualTotal += Math.round((v.annualCost || 0) * ins.costMult * ageMaintMult);
  });

  const total = Math.round(annualTotal * ratio);
  if (total <= 0) return;
  game.player.bank -= total;
  addFinanceEvent(`Seguros e manutenção automóvel (${months}m): -${money(total)}.`);
}

function processVehiclesYear() {
  processVehiclesPeriod(12);
}

function renderVehiclesSection() {
  const container = $("vehiclesSectionContainer");
  if (!container) return;
  ensureVehicleMarket();
  const player = game.player;
  const activeTab = game.vehicleUi.tab || "new_cars";

  let html = `<div class="panel"><h3>📜 Cartas de Condução</h3><div class="button-list">`;
  Object.keys(licenseRules).forEach(key => {
    const rule = licenseRules[key];
    const hasIt = player.licenses[key];
    const ageOk = player.age >= rule.minAge;
    html += `
      <div class="person-card" style="flex-direction: column; align-items: flex-start; gap: 4px;">
        <strong>${escapeHTML(rule.name)}</strong>
        <small>Idade mín: ${rule.minAge} anos · Custo: ${money(rule.cost)}</small>
        ${hasIt ? `<span style="color: var(--success-color); font-weight:bold;">✔ Obtida</span>` : `<button class="secondary-btn full-width" ${!ageOk ? "disabled" : ""} onclick="takeLicense('${key}')">Tirar Carta (${money(rule.cost)})</button>`}
      </div>
    `;
  });
  html += `</div></div>`;

  const tabMeta = {
    new_cars:  { title: "🚗 Stand Carros Novos (0 km)", list: game.vehicleMarket.newCars || [] },
    used_cars: { title: "🚘 Stand Carros Usados (c/ Km)", list: game.vehicleMarket.usedCars || [] },
    new_bikes: { title: "🏍️ Stand Motas Novas (0 km)", list: game.vehicleMarket.newBikes || [] },
    used_bikes:{ title: "🛵 Stand Motas Usadas (c/ Km)", list: game.vehicleMarket.usedBikes || [] }
  };
  const current = tabMeta[activeTab] || tabMeta.new_cars;

  html += `
    <div class="panel" style="margin-top: 15px;">
      <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:10px;">
        <h3 style="margin:0;">${current.title}</h3>
        <button type="button" class="small-btn" onclick="refreshVehicleMarket()">🔄 Novos Anúncios</button>
      </div>
      <div class="invest-tabs" style="margin-bottom:10px;">
        <button type="button" class="invest-tab-btn${activeTab === "new_cars" ? " active" : ""}" onclick="setVehicleMarketTab('new_cars')">🚗 Carros Novos</button>
        <button type="button" class="invest-tab-btn${activeTab === "used_cars" ? " active" : ""}" onclick="setVehicleMarketTab('used_cars')">🚘 Carros Usados</button>
        <button type="button" class="invest-tab-btn${activeTab === "new_bikes" ? " active" : ""}" onclick="setVehicleMarketTab('new_bikes')">🏍️ Motas Novas</button>
        <button type="button" class="invest-tab-btn${activeTab === "used_bikes" ? " active" : ""}" onclick="setVehicleMarketTab('used_bikes')">🛵 Motas Usadas</button>
      </div>
      <p class="muted" style="margin-bottom:10px; font-size:0.82rem;">Catálogo rotativo de 76 modelos reais (comuns e exóticos). Clica num veículo para ver detalhes, escolher cor oficial ou seguro.</p>
      <div class="button-list">
  `;

  current.list.forEach(item => {
    const hasLic = Boolean(player.licenses[item.reqLicense]);
    const licShort = licenseRules[item.reqLicense]?.name?.replace("Carta ", "").split(" ")[0] || item.reqLicense;
    const tierTxt = item.tier === "exotic" ? " · ⭐ Exótico" : (item.tier === "luxury" ? " · Luxo" : "");
    html += `
      <div class="vehicle-row">
        <div class="vehicle-thumb" style="cursor:pointer;" onclick="openVehiclePreviewModal('${item.listingId}')">${getVehicle3DSVG(item.type, item.visual, item.colorHex, item.imageSrc)}</div>
        <div class="vehicle-row-info" style="cursor:pointer;" onclick="openVehiclePreviewModal('${item.listingId}')">
          <strong>${escapeHTML(item.brand)} ${escapeHTML(item.name)}${item.cc ? ` [${escapeHTML(item.cc)}]` : ""}</strong>
          <small><span class="color-swatch-dot" style="background:${escapeHTML(item.colorHex)};"></span>${escapeHTML(item.colorName)} · ${formatKm(item.km)}${item.isUsed ? ` · ${item.ageYears}a · ${item.condition}%` : ""}${tierTxt}</small>
          <small><strong>${money(item.price)}</strong> · Manut.: ${money(item.annualCost)}/ano</small>
        </div>
        <button type="button" class="small-btn" onclick="openVehiclePreviewModal('${item.listingId}')">${hasLic ? "Ver" : "🔒 " + escapeHTML(licShort)}</button>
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
    return { id: "staff", label: "Funcionário/a", icon: "👷", rank: 1, baseSalary: 85, prodBonus: 0.014, repBonus: 0, riskCut: 0, promoteTo: null };
  }
  return BUSINESS_STAFF_ROLES.find(r => r.id === roleId) || BUSINESS_STAFF_ROLES[0];
}

function calcBusinessEmployeeSalary(biz, roleId = "staff") {
  const roleInfo = getBusinessStaffRoleInfo(roleId);
  const typeInfo = getBusinessTypeInfo(biz?.typeId);
  const scale = 0.72 + Math.min(1.1, (typeInfo.minInv || 1500) / 22000);
  return Math.round(roleInfo.baseSalary * scale);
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
    emp.bizSalary ??= calcBusinessEmployeeSalary(biz, emp.bizRole);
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
  const staff = hasNamedEmployees ? biz.employees.length : Math.max(1, Number(biz.staff) || 2);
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
  let roleProdBonus = 0;
  let riskReduction = 0;
  let managersCount = 0;
  let secretariesCount = 0;

  if (hasNamedEmployees) {
    biz.employees.forEach(emp => {
      if (emp.alive === false) return;
      const rInfo = getBusinessStaffRoleInfo(emp.bizRole);
      const perfMult = 0.8 + ((Number(emp.bizPerformance) || 70) / 250);
      annualPayroll += Number(emp.bizSalary) || calcBusinessEmployeeSalary(biz, emp.bizRole);
      roleProdBonus += (rInfo.prodBonus || 0.014) * perfMult;
      riskReduction += (rInfo.riskCut || 0);
      if (emp.bizRole === "manager" || emp.bizRole === "submanager") managersCount++;
      if (emp.bizRole === "secretary") secretariesCount++;
    });
  } else {
    const staffWage = Math.round(Math.max(60, Math.min(180, (typeInfo.minInv || 1000) * 0.015)));
    annualPayroll = staff * staffWage;
    roleProdBonus = Math.min(0.24, staff * 0.016);
  }

  const staffBonus = Math.min(0.42, roleProdBonus);
  const repBonus = (rep - 60) * 0.0028;
  const grossAnnual = Math.round(investment * Math.max(0.08, yieldRate + repBonus + staffBonus));
  const preTaxAnnual = grossAnnual - annualOptionCost - annualPayroll;
  const estimatedTax = preTaxAnnual > 0 ? Math.round(preTaxAnnual * 0.15) : 0;
  const netAnnual = preTaxAnnual - estimatedTax;
  const baseRisk = protectsRisk ? (typeInfo.risk || 0.16) * 0.45 : (typeInfo.risk || 0.16);
  const effectiveRisk = Math.max(0.02, baseRisk * (1 - Math.min(0.45, riskReduction)));

  return {
    typeInfo,
    grossAnnual,
    annualOptionCost,
    annualPayroll,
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
  const base = Math.max(350, Math.round((biz?.investment || 1500) * 0.07));
  if (roleId === "manager") return Math.round(base * 2.1);
  if (roleId === "secretary") return Math.round(base * 1.45);
  return base;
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
  const promoFee = Math.max(180, Math.round((biz.investment || 1500) * 0.04));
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
  const bonusCost = Math.max(150, Math.round((biz.investment || 1500) * 0.03));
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

  openConfirmModal({
    title: "🚪 Despedir Funcionário/a",
    message: `Tens a certeza de que queres despedir ${emp.name} ${emp.surname} (${getBusinessStaffRoleInfo(emp.bizRole).label}) de "${biz.name}"?`,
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
      addEvent(`Despediste ${emp.name} ${emp.surname} da empresa "${biz.name}".`, "negative");
      saveGame();
      renderGame();
      openBusinessStaffModal(biz.id);
    }
  });
}

function openBusinessStaffModal(bizId) {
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
    staff: Math.max(2, Math.round(inv / 2500)),
    reputation: 65 + (selectedOptions.includes("marketing") ? 6 : 0),
    options: selectedOptions,
    employees: [],
    monthsActive: 0,
    yearsActive: 0,
    lastOutcome: "Recém-criada"
  };
  ensureBusinessEmployees(newBiz);
  newBiz.yearlyProfit = calcBusinessAnnualMetrics(newBiz).netAnnual;
  game.businesses.push(newBiz);

  addFinanceEvent(`Criação de "${name}" (${typeInfo.label}): -${money(inv)}.`);
  addEvent(`Criaste a empresa "${name}" (${typeInfo.label})! ${typeInfo.icon}`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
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
        investment: offer.price,
        staff: offer.staff,
        reputation: offer.reputation,
        options: [...(offer.options || [])],
        employees: [],
        monthsActive: 12,
        yearsActive: 1,
        lastOutcome: "Adquirida no mercado"
      };
      ensureBusinessEmployees(bought);
      bought.yearlyProfit = calcBusinessAnnualMetrics(bought).netAnnual;
      game.businesses.push(bought);
      game.businessMarket.splice(mIdx, 1);

      addFinanceEvent(`Aquisição de "${bought.name}": -${money(offer.price)}.`);
      addEvent(`Compraste a empresa "${bought.name}" (${typeInfo.label})! ${typeInfo.icon}`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function openManageBusinessModal(bizId) {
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
  return Math.round((biz?.investment || 0) * ageFactor * repMult);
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
      addFinanceEvent(`Venda da empresa "${biz.name}": +${money(value)}.`);
      addEvent(`Vendeste a empresa "${biz.name}" por ${money(value)}! 💼`, "positive");
      saveGame();
      renderGame();
    }
  });
}

function renderBusinesses() {
  const container = $("businessList");
  if (container) {
    container.innerHTML = "";
    if (!game.businesses.length) {
      container.innerHTML = "<p class='muted'>Ainda não tens empresas próprias. Cria uma acima ou compra no mercado abaixo.</p>";
    } else {
      game.businesses.forEach(b => {
        ensureBusinessEmployees(b);
        const val = getBusinessSellValue(b);
        const metrics = calcBusinessAnnualMetrics(b);
        const months = Number.isFinite(Number(b.monthsActive)) ? Number(b.monthsActive) : (Number(b.yearsActive) || 0) * 12;
        const activeTimeLabel = months >= 12 ? `${Math.floor(months / 12)}a ${months % 12 ? `${months % 12}m` : ""}`.trim() : `${months}m`;
        const optCount = (b.options || []).length;
        container.innerHTML += `
          <div class="person-card" style="flex-direction: column; align-items: stretch; gap: 8px; margin-bottom: 8px;">
            <div class="person-info">
              <strong>${metrics.typeInfo.icon} ${escapeHTML(b.name)}</strong>
              <small style="display:block;">${escapeHTML(metrics.typeInfo.label)} · Equipa: ${metrics.staffCount} (${metrics.managersCount} ger. · ${metrics.secretariesCount} sec.) · Rep: ${Math.round(b.reputation || 65)}%</small>
              <small style="display:block;">Investimento: ${money(b.investment)} · Lucro Est.: ${money(metrics.netAnnual)}/ano</small>
              <small style="display:block; color: var(--text-muted);">Ativa: ${activeTimeLabel} · ${optCount} ${optCount === 1 ? "opção" : "opções"} · ${escapeHTML(b.lastOutcome || "Estável")}</small>
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="small-btn" style="flex:1;" onclick="openBusinessStaffModal('${b.id}')">👥 Equipa (${b.employees.length})</button>
              <button type="button" class="small-btn" style="flex:1;" onclick="openManageBusinessModal('${b.id}')">⚙️ Gerir</button>
              <button type="button" class="small-btn danger-btn" style="flex:1;" onclick="sellBusiness('${b.id}')">Vender (${money(val)})</button>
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
            <small style="display:block;">Lucro est.: ${money(estNet)}/ano · Preço: <strong>${money(m.price)}</strong></small>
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

  game.businesses.forEach(b => {
    ensureBusinessEmployees(b);
    b.monthsActive = (Number.isFinite(Number(b.monthsActive)) ? Number(b.monthsActive) : (Number(b.yearsActive) || 0) * 12) + months;
    b.yearsActive = Math.floor(b.monthsActive / 12);

    const metrics = calcBusinessAnnualMetrics(b);
    const roll = Math.random();
    let mult = 1;
    let label = "Estável";
    if (roll < metrics.effectiveRisk) {
      mult = 0.25;
      label = "Período difícil (-75%)";
      b.reputation = clamp((b.reputation || 65) - 2, 20, 100);
    } else if (roll > 0.72) {
      mult = 1.48;
      label = "Crescimento forte (+48%)";
      b.reputation = clamp((b.reputation || 65) + 3, 20, 100);
    }

    // Impacto económico global nos negócios
    if (game.worldMarketEvent?.tone === "positive") mult += 0.08;
    else if (game.worldMarketEvent?.tone === "negative") mult -= 0.08;

    const grossPeriod = Math.round(metrics.grossAnnual * mult * ratio);
    const costPeriod = Math.round((metrics.annualOptionCost + metrics.annualPayroll) * ratio);
    const preTaxPeriod = grossPeriod - costPeriod;
    const corpTax = preTaxPeriod > 0 ? Math.round(preTaxPeriod * 0.15) : 0;
    const netPeriod = preTaxPeriod - corpTax;

    b.yearlyProfit = metrics.netAnnual;
    b.lastOutcome = label;
    game.player.bank += netPeriod;
    addFinanceEvent(`Empresa "${b.name}" (${months}m · ${label}): ${netPeriod >= 0 ? "+" : ""}${money(netPeriod)}${corpTax > 0 ? ` (IRC -${money(corpTax)})` : ""}.`);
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
    assets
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
  }
  return game.investments;
}

function getTotalInvestmentsValue() {
  if (!game || !game.investments || !game.investments.assets) return 0;
  return Object.values(game.investments.assets).reduce((sum, item) => {
    return sum + (Number(item.ownedUnits) || 0) * (Number(item.price) || 0);
  }, 0);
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

    const pctChange = clamp(scaledEventBias + randomSwing + meanPull, -0.45, 0.55);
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
    game.player.bank += roundedDividends;
    addFinanceEvent(`Dividendos de ações (${months}m): +${money(roundedDividends)}.`);
  }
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

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <div class="info-row"><span>Carteira Financeira (Ações/NFT/Cripto)</span><strong>${money(finValue)}</strong></div>
      <div class="info-row">
        <span>Retorno Financeiro</span>
        <strong class="${totalPnl >= 0 ? "delta-pos" : "delta-neg"}">
          ${totalPnl >= 0 ? "+" : ""}${money(totalPnl)} (${pnlPct >= 0 ? "+" : ""}${pnlPct.toFixed(1)}%)
        </strong>
      </div>
      <div class="info-row"><span>Imobiliário Investido & Terrenos</span><strong>${money(reValue)}</strong></div>
    </div>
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
  tax = Math.round(tax * (prof.taxMult || 1.0));
  return {
    gross,
    tax,
    net: Math.max(0, gross - tax),
    effectiveRate: gross > 0 ? tax / gross : 0,
    countryLabel: prof.label
  };
}

function processBankAndLivingPeriod(stepMonths = 12) {
  if (!game || !game.player) return;
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const prof = getCountryTaxProfile(player.country);
  const ecoTone = game.worldMarketEvent?.tone || "neutral";
  const rateShift = ecoTone === "negative" ? 0.006 : (ecoTone === "positive" ? 0.002 : 0);
  const inflationMult = ecoTone === "negative" ? 1.12 : (ecoTone === "positive" ? 1.03 : 1.0);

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

  // Despesas básicas de subsistência ajustadas ao país & inflação global
  const inPrison = (Number(player.prisonMonths) || 0) > 0;
  if (player.age >= 18 && !inPrison) {
    const hasOwnHome = Boolean(player.activeRental || (game.properties || []).some(p => p.status === "primary"));
    const baseLiving = hasOwnHome ? 2640 : 1140;
    const livingCost = Math.round(baseLiving * (prof.livingCostMult || 1.0) * inflationMult * ratio);
    if (livingCost > 0) {
      player.bank -= livingCost;
      addFinanceEvent(`Custo de vida em ${player.country} (${months}m): -${money(livingCost)}.`);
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
