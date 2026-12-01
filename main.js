"use strict";

/* =========================================
   STARLIFE · PRINCIPAL — guardar/carregar, ecrãs, separadores e arranque
========================================= */

function saveGame() {
  if (!game) return;
  try {
    if (typeof checkAchievements === "function") checkAchievements();
    localStorage.setItem(SAVE_KEY, JSON.stringify(game));
    updateContinuePanel();
  } catch (error) {
    console.error("Erro ao guardar (tentativa 1):", error);
    try {
      // Reduz históricos antigos para recuperar espaço em localStorage sem perder património/veículos
      if (Array.isArray(game.events)) game.events = game.events.slice(0, 25);
      if (Array.isArray(game.financeHistory)) game.financeHistory = game.financeHistory.slice(0, 25);
      if (Array.isArray(game.localNews)) game.localNews = game.localNews.slice(0, 12);
      (game.family || []).forEach(f => {
        if (Array.isArray(f.phoneHistory) && f.phoneHistory.length > 20) {
          f.phoneHistory = f.phoneHistory.slice(-20);
        }
      });
      localStorage.setItem(SAVE_KEY, JSON.stringify(game));
      updateContinuePanel();
    } catch (retryErr) {
      console.error("Erro crítico ao guardar:", retryErr);
      if (typeof showToast === "function") {
        showToast("⚠️ Espaço de gravação cheio no navegador — alguns dados recentes podem não ficar guardados.");
      }
    }
  }
}

function loadGame() {
  try {
    const saved = localStorage.getItem(SAVE_KEY);
    if (!saved) return null;
    const loaded = JSON.parse(saved);
    if (!loaded || !loaded.player || !Array.isArray(loaded.family)) return null;
    if (loaded.player.alive === false) {
      localStorage.removeItem(SAVE_KEY);
      return null;
    }
    loaded.player.avatarCustom ??= createDefaultAvatarCustom(loaded.player.sex || "Masculino", 1);
    loaded.player.avatarCustom.enabled = true;
    loaded.player.avatarCustom.presetIndex ??= 1;
    loaded.player.avatarCustom.mouthStyle ??= "default";
    loaded.player.licenses ??= { carB: false, bikeAM: false, bikeA1: false, bikeA2: false, bikeA: false };
    loaded.player.bankAccount ??= null;
    loaded.player.activeRental ??= null;
    loaded.player.personalDebt ??= 0;
    loaded.player.secondaryArea ??= null;
    loaded.properties ??= [];
    loaded.landPlots ??= [];
    loaded.intlRealEstateListings ??= {};
    loaded.landMarket ??= {};
    loaded.realEstateUi ??= null;
    loaded.marketListings ??= [];
    loaded.vehicles ??= [];
    loaded.vehicleMarket ??= null;
    loaded.vehicleUi ??= { tab: "new_cars" };
    loaded.schoolRoster ??= [];
    loaded.schoolRosterKey ??= "";
    loaded.schoolRosterYear ??= loaded.year || new Date().getFullYear();
    loaded.workRoster ??= [];
    loaded.workRosterKey ??= "";
    loaded.workRosterYear ??= loaded.year || new Date().getFullYear();
    loaded.businesses ??= [];
    loaded.businessGroups ??= [];
    loaded.businessMarket ??= typeof generateBusinessMarket === "function" ? generateBusinessMarket() : [];
    loaded.investments ??= typeof initInvestmentsState === "function" ? initInvestmentsState() : null;
    loaded.sports ??= typeof initSportsState === "function" ? initSportsState() : null;
    loaded.socialMedia ??= typeof initSocialMediaState === "function" ? initSocialMediaState() : null;
    loaded.phone ??= typeof initPhoneState === "function" ? initPhoneState() : null;
    loaded.vip ??= null;
    loaded.player.vipFameBonus ??= 0;
    loaded.pets ??= [];
    loaded.prison ??= null;
    loaded.will ??= { mode: "equal", favChildId: null };
    loaded.worldMarketEvent ??= null;
    loaded.events ??= [];
    loaded.financeHistory ??= [];
    loaded.localNews ??= [];
    loaded.player.illness ??= null;
    loaded.player.pendingPregnancy ??= null;
    if (loaded.player.pendingPregnancy && loaded.player.pendingPregnancy.monthsRemaining == null) {
      loaded.player.pendingPregnancy.monthsRemaining = 9;
    }
    loaded.player.originCountry ??= loaded.player.country || "Portugal";
    loaded.player.originCity ??= loaded.player.city || "Lisboa";
    loaded.player.maxAge ??= randomNumber(78, 108);
    loaded.player.orientation ??= "Heterossexual";
    loaded.player.hasHealthInsurance ??= false;
    loaded.player.childSupportMonthly ??= 0;
    loaded.player.prisonYears ??= 0;
    loaded.player.prisonMonths ??= loaded.player.prisonYears > 0 ? loaded.player.prisonYears * 12 : 0;
    loaded.player.criminalRecord ??= false;
    loaded.player.cleanYears ??= 0;
    loaded.player.jackpotWon ??= false;
    loaded.player.stress ??= 12;
    loaded.player.burnout ??= false;
    loaded.player.weeklyRoutine ??= "balanced";
    loaded.player.lifeInsurance ??= null;
    loaded.auctionHouse ??= null;
    loaded.generation ??= 1;
    loaded.month ??= 0;
    loaded.salaryPaidMonthsThisYear ??= 0;
    loaded.advanceMonths ??= getAdvanceMonths();
    loaded.careerOffers ??= [];
    initializeEducation(loaded.player);
    loaded.vehicles = (Array.isArray(loaded.vehicles) ? loaded.vehicles : []).filter(Boolean);
    loaded.vehicles.forEach(v => {
      v.id ??= createId("veh");
      v.type ??= "car";
      v.name ??= `${v.brand || "Viatura"} ${v.model || ""}`.trim();
      v.originalValue ??= v.value || 10000;
      v.ageMonths ??= 0;
      v.km ??= 0;
      v.condition ??= 90;
      if (!v.insuranceTier || v.insuranceTier === "third_party") v.insuranceTier = "basic";
      v.monthsSinceInspection ??= 0;
      v.inspectionDue ??= false;
      v.isClassic ??= ["supercar", "limo", "coupe", "retro_scooter", "cruiser"].includes(v.visual);
    });
    const familyById = new Map();
    loaded.family.forEach(f => {
      f.relationship ??= randomNumber(65, 95);
      f.alive ??= true;
      f.maxAge ??= randomNumber(78, 102);
      f.maritalStatus ??= "";
      f.intimateThisYear ??= false;
      f.sti ??= null;
      f.stiKnown ??= false;
      f.country ??= loaded.player.country || "Portugal";
      f.city ??= loaded.player.city || "Lisboa";
      f.phoneHistory ??= [];
      f.phoneBoostCountThisYear ??= 0;
      if (!f.sex || f.sex === "Outro") {
        f.sex = sexFromRelation(f.relation);
      }
      if (!f.avatarCustom || !f.avatarCustom.npcSeed) {
        f.avatarCustom = createNpcAvatarCustom(f.sex, f.id);
      }
      if (typeof ensurePersonStats === "function") ensurePersonStats(f);
      if (f.id) familyById.set(f.id, f);
    });
    loaded.schoolRoster = loaded.schoolRoster.map(s => {
      if (s && s.id && familyById.has(s.id)) {
        const ref = familyById.get(s.id);
        ref.inCurrentSchool = s.inCurrentSchool ?? ref.inCurrentSchool ?? true;
        return ref;
      }
      s.relationship ??= randomNumber(38, 65);
      s.alive ??= true;
      s.maxAge ??= randomNumber(78, 102);
      s.country ??= loaded.player.country || "Portugal";
      s.city ??= loaded.player.city || "Lisboa";
      s.phoneHistory ??= [];
      s.phoneBoostCountThisYear ??= 0;
      if (!s.avatarCustom || !s.avatarCustom.npcSeed) {
        s.avatarCustom = createNpcAvatarCustom(s.sex || "Masculino", s.id);
      }
      if (typeof ensurePersonStats === "function") ensurePersonStats(s);
      return s;
    });
    loaded.workRoster = loaded.workRoster.map(w => {
      if (w && w.id && familyById.has(w.id)) {
        const ref = familyById.get(w.id);
        ref.inCurrentWork = w.inCurrentWork ?? ref.inCurrentWork ?? true;
        return ref;
      }
      w.relationship ??= randomNumber(38, 65);
      w.alive ??= true;
      w.maxAge ??= randomNumber(78, 102);
      w.country ??= loaded.player.country || "Portugal";
      w.city ??= loaded.player.city || "Lisboa";
      w.phoneHistory ??= [];
      w.phoneBoostCountThisYear ??= 0;
      if (!w.avatarCustom || !w.avatarCustom.npcSeed) {
        w.avatarCustom = createNpcAvatarCustom(w.sex || "Masculino", w.id);
      }
      if (typeof ensurePersonStats === "function") ensurePersonStats(w);
      return w;
    });
    loaded.businesses.forEach(b => {
      b.yearsActive ??= 0;
      b.monthsActive ??= (Number(b.yearsActive) || 0) * 12;
      b.typeId ??= "cafe";
      b.options ??= [];
      b.staff ??= 2;
      b.reputation ??= 65;
      b.employees = Array.isArray(b.employees) ? b.employees.map(emp => {
        if (emp && emp.id && familyById.has(emp.id)) {
          const ref = familyById.get(emp.id);
          if (ref.alive === false) {
            ref.inCurrentBiz = false;
            return null;
          }
          ref.bizId = b.id;
          ref.bizName = b.name;
          ref.inCurrentBiz = true;
          return ref;
        }
        return emp && emp.alive !== false ? emp : null;
      }).filter(Boolean) : [];
      b.staff = Math.max(b.employees.length, b.staff || 0);
      if (typeof ensureBusinessExpansionState === "function") ensureBusinessExpansionState(b);
      if (typeof ensureBusinessTreasury === "function") ensureBusinessTreasury(b);
      if (typeof ensureBusinessEmployees === "function") ensureBusinessEmployees(b);
      if (typeof ensureBusinessInteractiveState === "function") ensureBusinessInteractiveState(b);
    });
    if (loaded.tax && typeof loaded.tax === "object") {
      loaded.tax.accountantTier ??= "none";
      loaded.tax.taxStrategy ??= "legal";
      loaded.tax.lifestyleTier ??= "comfortable";
    }
    return loaded;
  } catch (error) {
    return null;
  }
}

function deleteSave() {
  openConfirmModal({
    title: "🗑️ Apagar Jogo Guardado",
    message: "Tens a certeza de que queres apagar o jogo guardado?",
    confirmText: "Apagar",
    confirmClass: "danger-btn",
    onConfirm: () => {
      localStorage.removeItem(SAVE_KEY);
      game = null;
      updateContinuePanel();
      showSetup();
      showToast("Jogo guardado apagado.");
    }
  });
}

function updateContinuePanel() {
  const saved = loadGame();
  if ($("continuePanel")) {
    $("continuePanel").classList.toggle("hidden", !saved);
  }
}

function showGame() {
  $("setupScreen")?.classList.add("hidden");
  $("deathScreen")?.classList.add("hidden");
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    $("gameScreen")?.classList.add("hidden");
    $("prisonScreen")?.classList.remove("hidden");
    if (typeof renderPrisonReality === "function") renderPrisonReality();
    return;
  }
  $("prisonScreen")?.classList.add("hidden");
  $("gameScreen")?.classList.remove("hidden");
  showTab("homeTab");
}

function renderHome() {
  const player = game.player;
  $("homePlayerName").textContent = `${player.name} ${player.surname}`;
  const originCountry = player.originCountry || player.country;
  const isEmigrated = originCountry !== player.country;
  $("homePlayerLocation").textContent = isEmigrated
    ? `📍 ${player.city}, ${player.country} · Imigrado/a`
    : `📍 ${player.city}, ${player.country}`;
  const currentMonth = Number(game.month) || 0;
  $("homeAge").textContent = currentMonth > 0 ? `${player.age} · ${currentMonth}m` : String(player.age);
  const advanceBtn = $("advanceYearBtn");
  if (advanceBtn && typeof getAdvanceStepOption === "function") {
    advanceBtn.textContent = getAdvanceStepOption().btnText;
  }
  $("healthValue").textContent = `${Math.round(player.health)}%`;
  $("happinessValue").textContent = `${Math.round(player.happiness)}%`;
  $("healthBar").style.width = `${player.health}%`;
  $("healthBar").style.background = player.health < 30
    ? "linear-gradient(90deg, #dc2626 0%, #ef4444 100%)"
    : player.health < 60
      ? "linear-gradient(90deg, #d97706 0%, #f59e0b 100%)"
      : "linear-gradient(90deg, #16a34a 0%, #22c55e 100%)";
  $("happinessBar").style.width = `${player.happiness}%`;
  const stressVal = clamp(Math.round(Number(player.stress) || 0), 0, 100);
  if ($("stressValue")) $("stressValue").textContent = `${stressVal}%`;
  if ($("stressBar")) {
    $("stressBar").style.width = `${stressVal}%`;
    $("stressBar").style.background = stressVal >= 75
      ? "linear-gradient(90deg, #dc2626 0%, #ef4444 100%)"
      : stressVal >= 45
        ? "linear-gradient(90deg, #d97706 0%, #f59e0b 100%)"
        : "linear-gradient(90deg, #0ea5e9 0%, #38bdf8 100%)";
  }
  if ($("burnoutBadge")) {
    $("burnoutBadge").classList.toggle("hidden", !player.burnout);
  }
  if ($("identityValue")) {
    $("identityValue").textContent = `${player.sex} · ${player.orientation || "Heterossexual"}`;
  }
  const originRow = $("originCountryRow");
  const originVal = $("originCountryValue");
  if (originRow && originVal) {
    if (isEmigrated) {
      originRow.classList.remove("hidden");
      originVal.textContent = `${player.originCity ? player.originCity + ", " : ""}${originCountry}`;
    } else {
      originRow.classList.add("hidden");
    }
  }
  $("educationValue").textContent = player.education;
  $("jobValue").textContent = typeof getPlayerProfessionDisplay === "function"
    ? getPlayerProfessionDisplay(player, "Sem profissão")
    : (player.job ? `${player.job}${player.employer ? ` (${player.employer})` : ""}` : "Sem profissão");
  $("illnessValue").textContent = player.illness ? player.illness.name : "Nenhuma";
  $("illnessValue").style.color = player.illness ? "var(--danger-color)" : "var(--text-main)";

  const prisonNotice = $("prisonNotice");
  if (prisonNotice) {
    const pMonths = Number(player.prisonMonths) || (Number(player.prisonYears) || 0) * 12;
    if (pMonths > 0) {
      const yrs = Math.floor(pMonths / 12);
      const remM = pMonths % 12;
      const timeText = yrs > 0 && remM > 0
        ? `${yrs} ${yrs === 1 ? "ano" : "anos"} e ${remM} ${remM === 1 ? "mês" : "meses"} restantes`
        : yrs > 0
          ? `${yrs} ${yrs === 1 ? "ano restante" : "anos restantes"}`
          : `${remM} ${remM === 1 ? "mês restante" : "meses restantes"}`;
      prisonNotice.classList.remove("hidden");
      prisonNotice.innerHTML = `
        <div class="event-item negative" style="margin: 0; display: flex; flex-direction: column; gap: 8px;">
          <div>🔒 <strong>Em cumprimento de pena de prisão</strong>: ${timeText}.</div>
          <button type="button" class="secondary-btn full-width" onclick="openPrisonHubModal()">🏛️ Abrir Estabelecimento Prisional</button>
        </div>
      `;
    } else {
      prisonNotice.classList.add("hidden");
      prisonNotice.innerHTML = "";
    }
  }

  const crimRow = $("criminalRecordRow");
  const crimVal = $("criminalRecordValue");
  if (crimRow && crimVal) {
    if (player.criminalRecord) {
      crimRow.classList.remove("hidden");
      crimVal.textContent = "Cadastro ativo";
      crimVal.style.color = "var(--danger-color)";
    } else {
      crimRow.classList.add("hidden");
    }
  }

  const hint = $("illnessHint");
  if (hint) {
    const info = getIllnessInfo(player.illness);
    if (info) {
      hint.textContent = `🩺 Sintomas: ${info.symptom}. Sugestão: ${specialtyLabels[info.specialty] || "Médico de Família"}.`;
      hint.style.display = "block";
    } else {
      hint.style.display = "none";
    }
  }

  if ($("headerAvatarContainer")) {
    $("headerAvatarContainer").innerHTML = renderAvatarImgHTML(player, false, "Avatar");
  }

  const primaryProp = game.properties.find(p => p.status === "primary");
  if (primaryProp) $("housingSummary").textContent = primaryProp.title;
  else if (player.activeRental) $("housingSummary").textContent = `${player.activeRental.title} (Arrendada)`;
  else $("housingSummary").textContent = "Casa dos Pais";

  const newsCityLabel = $("localNewsCityLabel");
  if (newsCityLabel) {
    newsCityLabel.textContent = `📍 ${player.city}, ${player.country}`;
  }
  if (!Array.isArray(game.localNews) || game.localNews.length === 0) {
    game.localNews = [];
    if (typeof generateAnnualLocalNews === "function") {
      generateAnnualLocalNews(2);
    }
  }
  const newsListEl = $("localNewsList");
  const newsArchiveBtn = $("openLocalNewsArchiveBtn");
  if (newsListEl) {
    newsListEl.innerHTML = "";
    const recentNews = (game.localNews || []).slice(0, 3);
    if (recentNews.length === 0) {
      newsListEl.innerHTML = `<p class="muted">Sem notícias locais registadas este ano.</p>`;
    } else {
      recentNews.forEach(item => {
        const toneClass = item.tone === "negative" ? "tone-negative" : (item.tone === "positive" ? "tone-positive" : "");
        newsListEl.innerHTML += `
          <div class="news-item">
            <div class="news-meta ${toneClass}">
              <span>${escapeHTML(item.category)}</span>
              <span aria-hidden="true">·</span>
              <span>${escapeHTML(String(item.year || game.year))}</span>
            </div>
            <div class="news-title">${escapeHTML(item.title)}</div>
          </div>
        `;
      });
    }
    if (newsArchiveBtn) {
      const total = (game.localNews || []).length;
      newsArchiveBtn.classList.toggle("hidden", total <= 3);
      if (total > 3) {
        newsArchiveBtn.textContent = `📰 Ler Edição Completa (${total})`;
      }
    }
  }

  const eventsContainer = $("recentEvents");
  eventsContainer.innerHTML = "";
  game.events.slice(0, 6).forEach(ev => {
    const el = document.createElement("div");
    el.className = `event-item ${ev.type || "neutral"}`;
    el.innerHTML = `${escapeHTML(ev.message)}<small>Idade: ${ev.age}</small>`;
    eventsContainer.appendChild(el);
  });
}

function renderPatrimony() {
  const player = game.player;
  $("totalWealth").textContent = money(getTotalWealth());
  $("bankBalance").textContent = money(player.bank);
  $("currentBankName").textContent = player.bankAccount ? player.bankAccount.bankName : "Sem conta aberta";
  $("annualSalary").textContent = player.salary > 0
    ? `${money(player.salary)} (~${money(Math.round(player.salary / 12))}/mês)`
    : money(0);
  $("debtValue").textContent = money(player.debt);

  if ($("patrimonyBankMeta")) {
    $("patrimonyBankMeta").textContent = player.bankAccount
      ? `${player.bankAccount.bankName} · histórico de movimentos`
      : "Abrir conta bancária e ver movimentos";
  }
  if ($("patrimonyAssetsMeta")) {
    const props = game.properties.length;
    const lands = (game.landPlots || []).length;
    const vehs = game.vehicles.length;
    $("patrimonyAssetsMeta").textContent = (props + lands + vehs) > 0
      ? `${props} ${props === 1 ? "imóvel" : "imóveis"}${lands > 0 ? ` · ${lands} ${lands === 1 ? "terreno" : "terrenos"}` : ""} · ${vehs} ${vehs === 1 ? "veículo" : "veículos"}`
      : "Ainda sem imóveis, terrenos nem veículos";
  }
  if ($("patrimonyInvestMeta")) {
    const invVal = typeof getTotalInvestmentsValue === "function" ? getTotalInvestmentsValue() : 0;
    const rentedCount = (game.properties || []).filter(p => p.status === "rented_out").length;
    const landCount = (game.landPlots || []).length;
    $("patrimonyInvestMeta").textContent = (invVal > 0 || rentedCount > 0 || landCount > 0)
      ? `Carteira: ${money(invVal)} · ${rentedCount} imóveis · ${landCount} terrenos`
      : "Ações, NFTs, Criptos, Imobiliário & Terrenos";
  }
  if ($("patrimonyAuctionMeta")) {
    const ah = typeof ensureAuctionHouseState === "function" ? ensureAuctionHouseState() : null;
    const openLots = ah ? (ah.lots || []).filter(l => l.status === "open").length : 0;
    $("patrimonyAuctionMeta").textContent = openLots > 0
      ? `${openLots} lote(s) abertos para licitação em ${game.year}`
      : "Todos os lotes do ano encerrados · novos no próximo ano";
  }

  if ($("patrimonyStaffMeta")) {
    const staffList = typeof ensurePrivateStaffState === "function" ? ensurePrivateStaffState() : (game.privateStaff || []);
    const monthlyCost = staffList.reduce((acc, s) => acc + Math.round((Number(s.annualSalary) || 0) / 12), 0);
    $("patrimonyStaffMeta").textContent = staffList.length > 0
      ? `${staffList.length} ${staffList.length === 1 ? "funcionário ativo" : "funcionários ativos"} · ${money(monthlyCost)}/mês`
      : "Governanta, mecânico, motoristas, pilotos e capitão";
  }

  renderBankSection();
  renderMyAssets();
  if (typeof renderPrivateStaffSection === "function") {
    renderPrivateStaffSection();
  }
  if (typeof renderInvestmentsSection === "function") {
    renderInvestmentsSection();
  }
}

let careerJobView = "menu";

function setCareerJobView(view) {
  careerJobView = view;
  renderCareer();
}

function renderCareer() {
  const player = game.player;
  $("careerJob").textContent = typeof getPlayerProfessionDisplay === "function"
    ? getPlayerProfessionDisplay(player, "Nenhuma")
    : (player.job ? `${player.job}${player.employer ? ` · ${player.employer}` : ""}` : "Nenhuma");
  $("careerSalary").textContent = player.salary > 0
    ? `${money(player.salary)} (~${money(Math.round(player.salary / 12))}/mês)`
    : money(0);
  $("careerEducation").textContent = player.education;

  if ($("careerEduMeta")) {
    $("careerEduMeta").textContent = player.universityCourse
      ? `A frequentar: ${player.universityCourse} (${player.universityProgress}a)`
      : player.education;
  }
  if ($("careerJobMeta")) {
    $("careerJobMeta").textContent = player.job
      ? `${player.job} · ${money(player.salary)}/ano (~${money(Math.round(player.salary / 12))}/mês)`
      : (player.age < 16 ? "Disponível a partir dos 16 anos" : "Carreiras Básicas e Profissionais");
  }
  if ($("careerBizMeta")) {
    const count = game.businesses.length;
    const grpCount = (game.businessGroups || []).length;
    $("careerBizMeta").textContent = count > 0
      ? `${count} ${count === 1 ? "empresa" : "empresas"}${grpCount > 0 ? ` · ${grpCount} ${grpCount === 1 ? "grupo" : "grupos"}` : ""}`
      : "Criar, comprar e gerir empresas & holdings";
  }

  if (!Array.isArray(game.careerOffers) || game.careerOffers.length === 0) {
    if (typeof generateYearlyCareerOffers === "function") {
      generateYearlyCareerOffers();
    }
  }

  const jobContainer = $("jobOptions");
  if (jobContainer) {
    jobContainer.innerHTML = "";
    if (player.prisonYears > 0) {
      jobContainer.innerHTML = `<p class="muted">Estás a cumprir pena de prisão (${player.prisonYears} ${player.prisonYears === 1 ? "ano restante" : "anos restantes"}). Não podes trabalhar até seres libertado/a.</p>`;
    } else if (player.age < 16) {
      jobContainer.innerHTML = `<p class="muted">Procura emprego a partir dos 16 anos.</p>`;
    } else if (player.retired) {
      jobContainer.innerHTML = `<p class="muted">Já estás reformado/a e a receber pensão anual.</p>`;
    } else {
      if (player.criminalRecord) {
        const clearBtn = document.createElement("button");
        clearBtn.type = "button";
        clearBtn.className = "secondary-btn full-width";
        clearBtn.textContent = `⚖️ Limpar Registo Criminal (${money(2500)})`;
        clearBtn.onclick = () => clearCriminalRecord();
        jobContainer.appendChild(clearBtn);
      }

      if (careerJobView === "menu") {
        if (player.job) {
          const expArea = player.careerArea || "retalho";
          const expYears = typeof getExperienceInArea === "function" ? getExperienceInArea(expArea) : 0;
          const jobCard = document.createElement("div");
          jobCard.className = "panel";
          jobCard.style.margin = "0 0 8px";
          jobCard.innerHTML = `
            <h4 style="margin-bottom: 6px;">💼 Emprego Atual</h4>
            <div class="info-row"><span>Cargo</span><strong>${escapeHTML(player.job)}</strong></div>
            ${player.employer ? `<div class="info-row"><span>Empresa</span><strong>${escapeHTML(player.employer)}</strong></div>` : ""}
            <div class="info-row"><span>Salário Bruto</span><strong>${money(player.salary)}/ano (~${money(Math.round(player.salary / 12))}/mês)</strong></div>
            ${typeof computeAnnualIncomeTax === "function" ? `<div class="info-row"><span>Líquido Estimado</span><strong>~${money(Math.round((computeAnnualIncomeTax(player.salary)?.net ?? player.salary) / 12))}/mês</strong></div>` : ""}
            <div class="info-row"><span>Experiência na área</span><strong>${expYears} ${expYears === 1 ? "ano" : "anos"}</strong></div>
            <div class="info-row"><span>Desempenho</span><strong>${player.jobPerformance ?? 50}%</strong></div>
            <div class="button-list" style="margin-top: 10px;">
              <button type="button" class="primary-btn full-width" id="workHarderBtn" ${player.workedHardThisYear ? "disabled" : ""}>
                ${player.workedHardThisYear ? (getAdvanceMonths() < 12 ? "💪 Já trabalhaste neste período" : "💪 Já trabalhaste mais este ano") : "💪 Trabalhar Mais"}
              </button>
              <button type="button" class="secondary-btn full-width" id="requestRaiseBtn" ${player.askedRaiseThisYear ? "disabled" : ""}>
                ${player.askedRaiseThisYear ? (getAdvanceMonths() < 12 ? "📈 Pedido feito neste período" : "📈 Pedido já feito este ano") : "📈 Pedir Promoção / Aumento"}
              </button>
              <button type="button" class="small-btn danger-btn full-width" id="quitJobBtn">🚪 Demitir-se</button>
            </div>
          `;
          jobContainer.appendChild(jobCard);
          $("workHarderBtn")?.addEventListener("click", workHarder);
          $("requestRaiseBtn")?.addEventListener("click", requestPromotionOrRaise);
          $("quitJobBtn")?.addEventListener("click", quitCurrentJob);

          const workPeopleSlot = document.createElement("div");
          workPeopleSlot.id = "workPeopleContainer";
          jobContainer.appendChild(workPeopleSlot);
          if (typeof renderWorkPeopleSection === "function") {
            renderWorkPeopleSection();
          }
        }

        const degreeLabel = player.degreeArea ? (getCourseByArea(player.degreeArea)?.name || player.education) : "Requer curso superior";
        const catMenu = document.createElement("div");
        catMenu.className = "menu-list";
        catMenu.innerHTML = `
          <button type="button" class="menu-row" id="openBasicCareersBtn">
            <span class="menu-icon tint-amber">🧱</span>
            <span class="menu-row-text">
              <strong>Carreiras Básicas</strong>
              <small>Empregos sem curso superior · promoção e aumento em todas</small>
            </span>
            <span class="menu-chevron">›</span>
          </button>
          <button type="button" class="menu-row" id="openProCareersBtn">
            <span class="menu-icon tint-blue">🎓</span>
            <span class="menu-row-text">
              <strong>Carreiras Profissionais</strong>
              <small>${player.educationLevel >= 3 ? `Compatíveis com ${escapeHTML(degreeLabel)}` : "Exigem Licenciatura, Mestrado ou Doutoramento"}</small>
            </span>
            <span class="menu-chevron">›</span>
          </button>
        `;
        jobContainer.appendChild(catMenu);
        $("openBasicCareersBtn")?.addEventListener("click", () => setCareerJobView("basic"));
        $("openProCareersBtn")?.addEventListener("click", () => setCareerJobView("professional"));
      } else {
        const isPro = careerJobView === "professional";
        const headerDiv = document.createElement("div");
        headerDiv.className = "subpage-header";
        headerDiv.style.marginBottom = "8px";
        headerDiv.innerHTML = `
          <button type="button" class="back-btn" id="backToJobCategoriesBtn">← Categorias</button>
          <h3>${isPro ? "🎓 Carreiras Profissionais" : "🧱 Carreiras Básicas"}</h3>
        `;
        jobContainer.appendChild(headerDiv);
        $("backToJobCategoriesBtn")?.addEventListener("click", () => setCareerJobView("menu"));

        const eduLvl = player.educationLevel ?? 0;
        const careers = CAREER_CATALOG.filter(c => c.category === (isPro ? "professional" : "basic"));

        if (isPro && eduLvl < 3) {
          const lockNotice = document.createElement("div");
          lockNotice.className = "event-item negative";
          lockNotice.innerHTML = `🔒 Ainda não tens curso superior. Vai a <strong>Escola & Universidade</strong> para tirar uma Licenciatura (e depois Mestrado ou Doutoramento) e desbloquear as vagas da tua área.`;
          jobContainer.appendChild(lockNotice);
        }

        const eligibleList = [];
        const lockedList = [];

        careers.forEach(c => {
          const areaLvl = isPro && typeof getAreaDegreeLevel === "function"
            ? getAreaDegreeLevel(player, c.requiredArea)
            : eduLvl;
          const areaOk = !isPro || (areaLvl >= 3);
          const levelOk = areaLvl >= c.minEdu;
          if (areaOk && levelOk) eligibleList.push(c);
          else lockedList.push(c);
        });

        eligibleList.forEach(career => {
          const offers = (game.careerOffers || []).filter(o => o.careerId === career.id);
          const expYears = typeof getExperienceInArea === "function" ? getExperienceInArea(career.area) : 0;
          const rankIdx = offers[0]?.rankIndex || 0;
          const relevantEdu = isPro && typeof getAreaDegreeLevel === "function"
            ? Math.max(career.minEdu, getAreaDegreeLevel(player, career.requiredArea))
            : eduLvl;
          const avgCountry = getCareerAvgCountrySalary(career, rankIdx, relevantEdu);
          const blockedByRecord = Boolean(player.criminalRecord && career.minEdu >= 2);

          const card = document.createElement("div");
          card.className = "panel";
          card.style.margin = "0";
          card.innerHTML = `
            <div style="margin-bottom:6px;">
              <strong>${escapeHTML(career.ranks[rankIdx].title)}</strong>
              <small style="display:block; color:var(--text-muted);">Média em ${escapeHTML(player.country)}: <strong>${money(avgCountry)}/ano (~${money(Math.round(avgCountry / 12))}/mês)</strong> · Exp: ${expYears}a</small>
              <small style="display:block; color:var(--text-muted);">Progressão: ${career.ranks.map(r => escapeHTML(r.title)).join(" → ")}</small>
            </div>
            <div class="button-list">
              ${offers.map(o => `
                <button type="button" class="secondary-btn full-width" style="display:flex; justify-content:space-between; align-items:center; gap:8px; text-align:left;" ${o.closedThisYear || blockedByRecord ? "disabled" : ""} data-offer-id="${o.id}">
                  <span>🏢 <strong>${escapeHTML(o.company)}</strong><small style="display:block; color:var(--text-muted); font-weight:500;">Oferta base: ~${money(o.offeredSalary)}/ano (~${money(Math.round(o.offeredSalary / 12))}/mês)</small></span>
                  <span style="font-size:0.82rem; font-weight:700; color:var(--accent-color); white-space:nowrap;">${blockedByRecord ? "🔒 Registo" : o.closedThisYear ? "Encerrada" : "Entrevista ›"}</span>
                </button>
              `).join("")}
            </div>
          `;
          jobContainer.appendChild(card);
        });

        if (lockedList.length > 0) {
          const lockedHeader = document.createElement("div");
          lockedHeader.className = "muted";
          lockedHeader.style.marginTop = "8px";
          lockedHeader.style.fontWeight = "700";
          lockedHeader.textContent = isPro
            ? "🔒 Outras carreiras profissionais (exigem outro curso ou grau):"
            : "🔒 Carreiras que exigem maior escolaridade básica/secundária:";
          jobContainer.appendChild(lockedHeader);

          lockedList.forEach(career => {
            const reqCourse = career.requiredArea ? getCourseByArea(career.requiredArea) : null;
            const reqText = isPro
              ? `${career.minEdu === 5 ? "Doutoramento" : career.minEdu === 4 ? "Mestrado" : "Licenciatura"} em ${reqCourse?.name || career.requiredArea}`
              : (career.minEdu === 2 ? "Ensino Secundário" : "Ensino Básico");
            const avgCountry = getCareerAvgCountrySalary(career, 0, career.minEdu);

            const row = document.createElement("div");
            row.className = "person-card";
            row.style.opacity = "0.7";
            row.innerHTML = `
              <div>
                <strong>🔒 ${escapeHTML(career.ranks[0].title)}</strong>
                <small style="display:block; color:var(--text-muted);">Exige: ${escapeHTML(reqText)} · Média (${escapeHTML(player.country)}): ${money(avgCountry)}/ano</small>
              </div>
            `;
            jobContainer.appendChild(row);
          });
        }

        jobContainer.querySelectorAll("[data-offer-id]").forEach(btn => {
          btn.onclick = () => openJobInterviewModal(btn.dataset.offerId);
        });
      }
    }
  }

  renderSchoolAndUniversitySubmenu();
  renderBusinesses();
}

function renderGame() {
  if (!game) return;
  if (game.player.alive === false) {
    $("prisonScreen")?.classList.add("hidden");
    return;
  }
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    $("gameScreen")?.classList.add("hidden");
    $("setupScreen")?.classList.add("hidden");
    $("deathScreen")?.classList.add("hidden");
    $("prisonScreen")?.classList.remove("hidden");
    if (typeof renderPrisonReality === "function") renderPrisonReality();
    return;
  }
  if ($("prisonScreen") && !$("prisonScreen").classList.contains("hidden")) {
    $("prisonScreen").classList.add("hidden");
    if ($("setupScreen")?.classList.contains("hidden") && $("deathScreen")?.classList.contains("hidden")) {
      $("gameScreen")?.classList.remove("hidden");
    }
  }
  renderHome();
  renderPatrimony();
  renderCareer();
  renderHousingSection();
  renderVehiclesSection();
  renderPeople();
  if (typeof renderHealthInsuranceBanner === "function") {
    renderHealthInsuranceBanner();
  }
  const trophiesMeta = $("trophiesSummaryMeta");
  if (trophiesMeta && typeof getUnlockedTrophies === "function" && typeof achievementsCatalog !== "undefined") {
    trophiesMeta.textContent = `${getUnlockedTrophies().length}/${achievementsCatalog.length} troféus desbloqueados`;
  }
  const immMeta = $("immigrationStatusMeta");
  if (immMeta && game?.player) {
    const p = game.player;
    const orig = p.originCountry || p.country;
    immMeta.textContent = p.country !== orig
      ? `Imigrado/a em ${p.country} · Regressar a ${orig}`
      : `A viver no país de origem (${p.country}) · Imigrar`;
  }
  if ($("sportsActivityMeta")) {
    const sp = typeof ensureSportsState === "function" ? ensureSportsState() : null;
    const activeSubCount = sp ? Object.keys(sp.subscriptions || {}).length : 0;
    $("sportsActivityMeta").textContent = activeSubCount > 0
      ? `${activeSubCount} ${activeSubCount === 1 ? "plano ativo" : "planos ativos"} · Forma física ${Math.round(sp.stats.fitness)}%`
      : "Ginásio, CrossFit, Corrida, Ciclismo, Futebol, Natação e Boxe";
  }
  if (typeof renderSportsSection === "function" && !$("sportsSectionContent")?.classList.contains("hidden")) {
    renderSportsSection();
  }
  if ($("petsActivityMeta")) {
    const pets = Array.isArray(game.pets) ? game.pets : [];
    $("petsActivityMeta").textContent = pets.length > 0
      ? `${pets.length} ${pets.length === 1 ? "animal ativo" : "animais ativos"} (${pets.map(p => p.name).join(", ")})`
      : "Adotar ou comprar cães, gatos, exóticos e cavalos";
  }
  if (typeof renderPetsSection === "function" && !$("petsSectionContent")?.classList.contains("hidden")) {
    renderPetsSection();
  }
  if ($("mentalHealthActivityMeta") && game?.player) {
    const st = clamp(Math.round(Number(game.player.stress) || 0), 0, 100);
    const rt = game.player.weeklyRoutine === "hustle" ? "Alta Perf." : game.player.weeklyRoutine === "relaxed" ? "Tranquila" : "Equilibrada";
    $("mentalHealthActivityMeta").textContent = game.player.burnout
      ? `🔥 EM BURNOUT (${st}% stress) · Precisas de descansar!`
      : `Stress ${st}% · Rotina ${rt} · Psicólogo & Spa`;
  }
  if (typeof renderPhoneOS === "function" && !$("phoneTab")?.classList.contains("hidden")) {
    renderPhoneOS();
  }
  const phoneNavBtn = document.querySelector('#bottomNav [data-tab="phoneTab"]');
  if (phoneNavBtn && typeof getPhoneBusinessAlerts === "function") {
    const alerts = getPhoneBusinessAlerts();
    const urgentCount = alerts.totalUrgent;
    let dot = phoneNavBtn.querySelector(".nav-phone-dot");
    if (urgentCount > 0 && game.player.age >= 8) {
      if (!dot) {
        dot = document.createElement("span");
        dot.className = "nav-phone-dot";
        phoneNavBtn.style.position = "relative";
        phoneNavBtn.appendChild(dot);
      }
      dot.textContent = urgentCount > 9 ? "9+" : String(urgentCount);
    } else if (dot) {
      dot.remove();
    }
  }
  if (typeof renderActiveBusinessConsole === "function" && !$("subBusinessDetail")?.classList.contains("hidden")) {
    renderActiveBusinessConsole();
  }
  if ($("willStatusMeta")) {
    const wMode = game.will?.mode || "equal";
    const modeTxt = wMode === "single" ? "Herdeiro único (100%)"
      : wMode === "spouse_half" ? "50% Cônjuge + 50% Filhos"
        : wMode === "charity" ? "Doação a caridade (100%)"
          : "Partilha igual pelos filhos";
    $("willStatusMeta").textContent = modeTxt;
  }
  if ($("barActivityMeta")) $("barActivityMeta").textContent = `Socializar e conhecer pessoas · ${money(18)}`;
  if ($("clubActivityMeta")) $("clubActivityMeta").textContent = `Música, dança e novos contactos · ${money(30)}`;
  if ($("footballActivityMeta")) $("footballActivityMeta").textContent = `Torcida, convívio e amizades · ${money(25)}`;
  if ($("vacationActivityMeta")) $("vacationActivityMeta").textContent = "Escolher destino, alojamento e companhia";
  if ($("lotteryActivityMeta")) $("lotteryActivityMeta").textContent = `Tentar a sorte no Euromilhões · ${money(25)}`;

  if (typeof getPlayerVipAccessStatus === "function") {
    const vipSt = getPlayerVipAccessStatus();
    const vipMsg = game.player.age < 18
      ? "Disponível a partir dos 18 anos"
      : vipSt.hasAccess
        ? `${vipSt.reason} · Fama ${vipSt.fame}%`
        : `Fama ${vipSt.fame}% · Acesso por património, fama, luxo ou Passe VIP`;
    if ($("vipClubActivityMeta")) $("vipClubActivityMeta").textContent = vipMsg;
    if ($("vipClubPeopleMeta")) $("vipClubPeopleMeta").textContent = vipMsg;
  }
  if ($("adoptionStatusMeta")) {
    if (game.player.age < 21) {
      $("adoptionStatusMeta").textContent = "Disponível a partir dos 21 anos";
    } else if (game.player.criminalRecord) {
      $("adoptionStatusMeta").textContent = "Requer registo criminal limpo";
    } else {
      const partner = (game.family || []).find(f => f.alive !== false && ["Namorado", "Namorada", "Marido", "Esposa"].includes(f.relation));
      $("adoptionStatusMeta").textContent = partner
        ? `Adotar em conjunto com ${partner.name} ou individualmente`
        : "Adotar uma criança (singular · 21+)";
    }
  }
}

function resetCareerHub() {
  careerJobView = "menu";
  $("careerHub")?.classList.remove("hidden");
  ["subSchool", "subJob", "subBusiness", "subBusinessDetail"].forEach(id => $(id)?.classList.add("hidden"));
}

function openCareerSub(subId) {
  if (subId === "subJob") careerJobView = "menu";
  $("careerHub")?.classList.add("hidden");
  ["subSchool", "subJob", "subBusiness", "subBusinessDetail"].forEach(id => $(id)?.classList.toggle("hidden", id !== subId));
  if (subId === "subJob") renderCareer();
  if (subId === "subBusiness") renderBusinesses();
  if (subId === "subBusinessDetail" && typeof renderActiveBusinessConsole === "function") renderActiveBusinessConsole();
}

function resetPatrimonyHub() {
  $("patrimonyHub")?.classList.remove("hidden");
  ["subBank", "subMyAssets", "shopHousing", "shopVehicles", "subPrivateStaff", "subInvestments"].forEach(id => $(id)?.classList.add("hidden"));
}

function openPatrimonySub(subId) {
  $("patrimonyHub")?.classList.add("hidden");
  ["subBank", "subMyAssets", "shopHousing", "shopVehicles", "subPrivateStaff", "subInvestments"].forEach(id => $(id)?.classList.toggle("hidden", id !== subId));
  if (subId === "subBank" && typeof renderBankSection === "function") {
    renderBankSection();
  }
  if (subId === "subMyAssets" && typeof renderMyAssets === "function") {
    renderMyAssets();
  }
  if (subId === "shopHousing" && typeof renderHousingSection === "function") {
    renderHousingSection();
  }
  if (subId === "shopVehicles" && typeof renderVehiclesSection === "function") {
    renderVehiclesSection();
  }
  if (subId === "subPrivateStaff" && typeof renderPrivateStaffSection === "function") {
    renderPrivateStaffSection();
  }
  if (subId === "subInvestments" && typeof renderInvestmentsSection === "function") {
    renderInvestmentsSection();
  }
}

function resetPeopleHub() {
  $("peopleHub")?.classList.remove("hidden");
  $("peopleTreeView")?.classList.add("hidden");
}

function openPeopleTree() {
  $("peopleHub")?.classList.add("hidden");
  $("peopleTreeView")?.classList.remove("hidden");
}

function showTab(tabId) {
  document.querySelectorAll(".tab-content").forEach(t => t.classList.add("hidden"));
  const target = $(tabId);
  if (target) target.classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));

  if (tabId === "phoneTab" && typeof renderPhoneOS === "function") {
    renderPhoneOS();
  }
  if (tabId === "careerTab") resetCareerHub();
  if (tabId === "patrimonyTab") resetPatrimonyHub();
  if (tabId === "peopleTab") resetPeopleHub();
  if (tabId === "activitiesTab") {
    if (typeof hideAllActivitySubpages === "function") hideAllActivitySubpages();
    $("activitiesHub")?.classList.remove("hidden");
  }
}

function boot() {
  const startBtn = $("startGameBtn");
  if (startBtn) {
    startBtn.addEventListener("click", startGame);
  }

  $("addFamilyMemberBtn")?.addEventListener("click", () => {
    const name = $("famName").value.trim();
    if (!name) return;
    const relation = $("famRelation").value;
    const sex = sexFromRelation(relation);
    const id = createId("person");
    initialFamily.push({
      id,
      name,
      surname: "",
      relation,
      sex,
      age: Number($("famAge").value) || 30,
      maritalStatus: $("famMaritalStatus").value,
      avatarCustom: createNpcAvatarCustom(sex, id)
    });
    $("famName").value = "";
    updateSetupFamilyUI();
  });

  $("goToSocialVenuesBtn")?.addEventListener("click", () => showTab("activitiesTab"));
  $("openVipClubPeopleBtn")?.addEventListener("click", () => {
    if (typeof openVipClubModal === "function") openVipClubModal();
  });
  $("openAdoptionCenterBtn")?.addEventListener("click", () => {
    if (typeof openAdoptionCenterModal === "function") openAdoptionCenterModal(null);
  });
  $("pastRelationsBtn")?.addEventListener("click", openPastModal);

  $("sportsActivityBtn")?.addEventListener("click", () => {
    if (typeof setSportsOpen === "function") setSportsOpen(true);
  });
  $("closeSportsBtn")?.addEventListener("click", () => {
    if (typeof setSportsOpen === "function") setSportsOpen(false);
  });
  $("petsActivityBtn")?.addEventListener("click", () => {
    if (typeof setPetsOpen === "function") setPetsOpen(true);
  });
  $("closePetsBtn")?.addEventListener("click", () => {
    if (typeof setPetsOpen === "function") setPetsOpen(false);
  });
  $("barActivityBtn")?.addEventListener("click", () => visitSocialVenue("bar"));
  $("clubActivityBtn")?.addEventListener("click", () => visitSocialVenue("club"));
  $("footballActivityBtn")?.addEventListener("click", () => visitSocialVenue("football"));
  $("vipClubActivityBtn")?.addEventListener("click", () => {
    if (typeof openVipClubModal === "function") openVipClubModal();
  });
  $("vacationActivityBtn")?.addEventListener("click", () => doLifestyleActivity("vacation"));
  $("lotteryActivityBtn")?.addEventListener("click", () => doLifestyleActivity("lottery"));
  $("immigrationActivityBtn")?.addEventListener("click", () => {
    if (typeof openImmigrationModal === "function") openImmigrationModal();
  });
  $("crimeActivityBtn")?.addEventListener("click", () => doLifestyleActivity("crime"));

  $("openMedicalCenterBtn")?.addEventListener("click", () => setMedicalCenterOpen(true));
  $("closeMedicalCenterBtn")?.addEventListener("click", () => setMedicalCenterOpen(false));
  $("mentalHealthActivityBtn")?.addEventListener("click", () => {
    if (typeof openMentalHealthModal === "function") openMentalHealthModal();
  });
  $("openAuctionHouseBtn")?.addEventListener("click", () => {
    if (typeof openAuctionHouseModal === "function") openAuctionHouseModal();
  });
  $("toggleHealthInsuranceBtn")?.addEventListener("click", toggleHealthInsurance);
  $("openTrophiesActivityBtn")?.addEventListener("click", openAchievementsModal);
  $("settingsBtn")?.addEventListener("click", openSettingsModal);
  $("headerAvatarContainer")?.addEventListener("click", () => openAppearanceModal("game"));
  $("openLocalNewsArchiveBtn")?.addEventListener("click", openLocalNewsArchiveModal);
  $("openTreeViewBtn")?.addEventListener("click", openPeopleTree);
  $("closeTreeViewBtn")?.addEventListener("click", resetPeopleHub);
  $("openWillBtn")?.addEventListener("click", () => {
    if (typeof openWillModal === "function") openWillModal();
  });

  document.querySelectorAll("[data-career-sub]").forEach(btn => {
    btn.onclick = () => openCareerSub(btn.dataset.careerSub);
  });
  document.querySelectorAll("[data-career-back]").forEach(btn => {
    btn.onclick = resetCareerHub;
  });

  document.querySelectorAll("[data-patrimony-sub]").forEach(btn => {
    btn.onclick = () => openPatrimonySub(btn.dataset.patrimonySub);
  });
  document.querySelectorAll("[data-patrimony-back]").forEach(btn => {
    btn.onclick = resetPatrimonyHub;
  });

  document.querySelectorAll("[data-health]").forEach(btn => {
    btn.onclick = () => openHealthSpecialty(btn.dataset.health);
  });

  document.querySelectorAll("[data-people-filter]").forEach(btn => {
    btn.onclick = () => setPeopleFilter(btn.dataset.peopleFilter);
  });

  $("createBusinessBtn")?.addEventListener("click", openBusinessModal);
  $("continueGameBtn")?.addEventListener("click", () => {
    const saved = loadGame();
    if (saved) { game = saved; showGame(); renderGame(); }
  });
  $("deleteSaveBtn")?.addEventListener("click", deleteSave);
  $("advanceYearBtn").addEventListener("click", advanceYear);
  $("prisonAdvanceBtn")?.addEventListener("click", advanceYear);
  $("prisonSettingsBtn")?.addEventListener("click", openSettingsModal);

  $("bottomNav").addEventListener("click", e => {
    const btn = e.target.closest(".nav-btn");
    if (btn && btn.dataset.tab) showTab(btn.dataset.tab);
  });

  $("prisonBottomNav")?.addEventListener("click", e => {
    const btn = e.target.closest(".prison-nav-btn");
    if (btn && btn.dataset.prisonTab && typeof showPrisonTab === "function") {
      showPrisonTab(btn.dataset.prisonTab);
    }
  });

  initSetupGeography();
  updateContinuePanel();
  updateSetupFamilyUI();
  updateSetupAvatarUI();
  updateNameHint();
}

document.addEventListener("DOMContentLoaded", boot);
