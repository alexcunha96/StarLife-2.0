"use strict";

/* =========================================
   STARLIFE · ECRÃ INICIAL — países, cidades, família inicial e começar jogo
========================================= */

function initSetupGeography() {
  const countrySelect = $("playerCountrySelect");
  if (!countrySelect) return;

  countrySelect.innerHTML = "";
  Object.keys(worldCountriesDatabase).forEach(country => {
    const opt = document.createElement("option");
    opt.value = country;
    opt.textContent = country;
    countrySelect.appendChild(opt);
  });

  const optOther = document.createElement("option");
  optOther.value = "Outro";
  optOther.textContent = "Outro País...";
  countrySelect.appendChild(optOther);

  countrySelect.value = "Portugal";
  updateCityOptions("Portugal");
}

window.onCountryChange = function() {
  const countrySelect = $("playerCountrySelect");
  const customGroup = $("customCountryGroup");
  const isOther = countrySelect.value === "Outro";
  if (customGroup) customGroup.style.display = isOther ? "block" : "none";

  if (!isOther) {
    updateCityOptions(countrySelect.value);
  } else {
    const citySelect = $("playerCitySelect");
    if (citySelect) citySelect.innerHTML = `<option value="Outro">Outra Cidade...</option>`;
    const customCityGroup = $("customCityGroup");
    if (customCityGroup) customCityGroup.style.display = "block";
  }
};

function updateCityOptions(countryName) {
  const citySelect = $("playerCitySelect");
  const customCityGroup = $("customCityGroup");
  if (!citySelect) return;

  citySelect.innerHTML = "";
  const data = worldCountriesDatabase[countryName];
  if (data && data.cities) {
    data.cities.forEach(city => {
      const opt = document.createElement("option");
      opt.value = city;
      opt.textContent = city;
      citySelect.appendChild(opt);
    });
  }

  const optOther = document.createElement("option");
  optOther.value = "Outro";
  optOther.textContent = "Outra Cidade...";
  citySelect.appendChild(optOther);

  if (customCityGroup) customCityGroup.style.display = "none";
  citySelect.value = citySelect.options[0]?.value || "";
}

window.onCitySelectChange = function() {
  const citySelect = $("playerCitySelect");
  const customCityGroup = $("customCityGroup");
  if (citySelect && customCityGroup) {
    customCityGroup.style.display = citySelect.value === "Outro" ? "block" : "none";
  }
};

function startGame() {
  const name = $("playerName").value.trim();
  const surname = $("playerSurname").value.trim();
  if (!name || !surname) { showToast("Preenche o nome e apelido."); return; }

  const countrySel = $("playerCountrySelect").value;
  const country = countrySel === "Outro" ? ($("playerCountryCustom").value.trim() || "Portugal") : countrySel;

  const citySel = $("playerCitySelect").value;
  const city = citySel === "Outro" ? ($("playerCityCustom").value.trim() || "Lisboa") : citySel;

  const sex = $("playerSex").value;
  const orientation = $("playerOrientation")?.value || "Heterossexual";
  const avatarCustom = {
    ...(setupAvatarCustom || createDefaultAvatarCustom(sex, currentAvatarIndex)),
    enabled: true
  };

  const player = {
    id: createId("player"), name, surname,
    sex,
    orientation,
    country,
    city,
    originCountry: country,
    originCity: city,
    avatarCustom,
    age: 0, alive: true,
    health: 100, happiness: 80, stress: 10, burnout: false, weeklyRoutine: "balanced", lifeInsurance: null,
    education: "Sem escolaridade", educationLevel: 0, secondaryArea: null,
    job: "", salary: 0, bank: 1000, debt: 0, personalDebt: 0, expenses: 0,
    licenses: { carB: false, bikeAM: false, bikeA1: false, bikeA2: false, bikeA: false, boat: false, helicopter: false, plane: false },
    bankAccount: null, activeRental: null,
    illness: null,
    hasHealthInsurance: false,
    childSupportMonthly: 0,
    prisonYears: 0,
    prisonMonths: 0,
    criminalRecord: false,
    cleanYears: 0,
    jackpotWon: false,
    maxAge: randomNumber(78, 108)
  };

  game = {
    player, family: [], socialPeople: [],
    schoolRoster: [], schoolRosterKey: "", schoolRosterYear: new Date().getFullYear(),
    workRoster: [], workRosterKey: "", workRosterYear: new Date().getFullYear(),
    events: [], financeHistory: [], localNews: [],
    properties: [], landPlots: [], intlRealEstateListings: {}, landMarket: {}, realEstateUi: null,
    marketListings: [], businesses: [], businessGroups: [], businessMarket: [], vehicles: [],
    vehicleMarket: null, vehicleUi: { tab: "new_cars" },
    privateStaff: [],
    investments: typeof initInvestmentsState === "function" ? initInvestmentsState() : null,
    sports: typeof initSportsState === "function" ? initSportsState() : null,
    socialMedia: typeof initSocialMediaState === "function" ? initSocialMediaState() : null,
    phone: typeof initPhoneState === "function" ? initPhoneState() : null,
    pets: [],
    prison: null,
    will: { mode: "equal", favChildId: null },
    worldMarketEvent: null,
    generation: 1,
    year: new Date().getFullYear(),
    month: 0,
    salaryPaidMonthsThisYear: 0,
    advanceMonths: getAdvanceMonths(),
    started: true
  };
  if (typeof activeBusinessConsoleId !== "undefined") activeBusinessConsoleId = null;

  initializeEducation(player);
  if (typeof ensureSchoolRoster === "function") ensureSchoolRoster();
  generateYearlyMarket();
  if (typeof ensureVehicleMarket === "function") ensureVehicleMarket();
  if (typeof generateBusinessMarket === "function") {
    game.businessMarket = generateBusinessMarket();
  }
  if (typeof generateYearlyCareerOffers === "function") {
    generateYearlyCareerOffers();
  }
  if (typeof generateAnnualLocalNews === "function") {
    generateAnnualLocalNews(2);
  }

  // Familiares adicionados manualmente herdam o apelido do jogador se ficou em branco.
  const manualFamily = initialFamily.map(f => createFamilyMember({ ...f, surname: f.surname || surname }));
  const hasParent = manualFamily.some(f => f.relation === "Mãe" || f.relation === "Pai");

  if (hasParent) {
    game.family = manualFamily;
  } else {
    // Sem pais indicados (mesmo que haja outros familiares), criam-se os pais por defeito.
    const mother = createFamilyMember({ name: generateName("Feminino"), surname, relation: "Mãe", age: 30, sex: "Feminino", preferredSkin: avatarCustom.skinTone });
    const father = createFamilyMember({ name: generateName("Masculino"), surname, relation: "Pai", age: 33, sex: "Masculino", preferredSkin: avatarCustom.skinTone });
    game.family = [mother, father, ...manualFamily];
  }

  if (typeof ensureParentsWealthInitialized === "function") {
    ensureParentsWealthInitialized();
  }

  saveGame();
  showGame();
  renderGame();
}

function showSetup() {
  $("gameScreen")?.classList.add("hidden");
  $("prisonScreen")?.classList.add("hidden");
  $("deathScreen")?.classList.add("hidden");
  $("setupScreen")?.classList.remove("hidden");
  updateContinuePanel();
}

function updateSetupFamilyUI() {
  const container = $("setupFamilyList");
  if (!container) return;
  container.innerHTML = "";
  initialFamily.forEach((f, idx) => {
    const previewPerson = {
      name: f.name,
      sex: f.sex || sexFromRelation(f.relation),
      age: f.age,
      avatarCustom: f.avatarCustom
    };
    container.innerHTML += `
      <div class="person-card" style="gap: 10px;">
        <div class="person-avatar">${renderAvatarImgHTML(previewPerson, false, f.name)}</div>
        <div style="flex: 1;">
          <strong>${escapeHTML(f.name)}</strong>
          <small style="display: block; color: var(--text-muted);">${escapeHTML(f.relation)} · ${f.age} anos${f.maritalStatus ? " · " + escapeHTML(f.maritalStatus) : ""}</small>
        </div>
        <button type="button" class="small-btn danger-btn" onclick="initialFamily.splice(${idx},1);updateSetupFamilyUI()">X</button>
      </div>
    `;
  });
}
