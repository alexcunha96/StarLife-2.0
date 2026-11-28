"use strict";

/* =========================================
   STARLIFE · AVATAR — 100 retratos por género + envelhecimento com tom de pele
========================================= */

function pickFromPalette(list, index) {
  return list[index % list.length];
}

function normalizePortraitSkinTone(tone) {
  if (!tone) return "#f2c29b";
  if (tone === "#b06d3b") return "#d89b6c";
  if (["#fbe3cf", "#f2c29b", "#d89b6c", "#7c4722"].includes(tone)) return tone;
  return "#f2c29b";
}

function getPortraitListForSex(sex = "Masculino") {
  return AVATAR_PORTRAIT_CATALOG[sex === "Feminino" ? "Feminino" : "Masculino"] || AVATAR_PORTRAIT_CATALOG.Masculino;
}

function getPortraitEntry(sex = "Masculino", presetIndex = 1) {
  const list = getPortraitListForSex(sex);
  const idx = (((Math.max(1, Number(presetIndex) || 1) - 1) % list.length) + list.length) % list.length;
  return list[idx];
}

function getNpcPortraitListForSex(sex = "Masculino") {
  const key = sex === "Feminino" ? "Feminino" : "Masculino";
  if (typeof AVATAR_NPC_PORTRAIT_CATALOG !== "undefined" && AVATAR_NPC_PORTRAIT_CATALOG[key]?.length) {
    return AVATAR_NPC_PORTRAIT_CATALOG[key];
  }
  return getPortraitListForSex(sex);
}

function getNpcPortraitEntry(sex = "Masculino", presetIndex = 1) {
  const list = getNpcPortraitListForSex(sex);
  const idx = (((Math.max(1, Number(presetIndex) || 1) - 1) % list.length) + list.length) % list.length;
  return list[idx];
}

function hashSeedIndex(str, mod) {
  let h = 0;
  const s = String(str || "npc");
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) >>> 0;
  }
  return (h % Math.max(1, mod)) + 1;
}

function resolveStagePortrait(stageGroup, sex, skinTone, seedKey) {
  const pool = AVATAR_PORTRAIT_CATALOG[stageGroup]?.[sex] || [];
  if (pool.length === 0) return null;
  const normalizedSkin = normalizePortraitSkinTone(skinTone);
  const matching = pool.filter(item => item.skinTone === normalizedSkin);
  const candidates = matching.length > 0 ? matching : pool;
  const pickIdx = hashSeedIndex(seedKey, candidates.length) - 1;
  return candidates[pickIdx]?.src || candidates[0].src;
}

function createDefaultAvatarCustom(sex = "Masculino", presetIndex = 1) {
  const list = getPortraitListForSex(sex);
  const normalizedPreset = (((Math.max(1, Number(presetIndex) || 1) - 1) % list.length) + list.length) % list.length + 1;
  const entry = getPortraitEntry(sex, normalizedPreset);
  const P = AVATAR_PRESET_PALETTE;
  const isFemale = sex === "Feminino";
  const idx = normalizedPreset - 1;

  return {
    enabled: true,
    portraitId: entry.id,
    presetIndex: normalizedPreset,
    mouthStyle: pickFromPalette(P.mouths, idx),
    skinTone: entry.skinTone || pickFromPalette(P.skins, idx),
    eyeColor: "default",
    irisColor: pickFromPalette(P.eyeColors, idx),
    browStyle: "default",
    facialHair: "none",
    facialHairColor: "#2b1d14",
    hairStyle: pickFromPalette(isFemale ? P.femaleHair : P.maleHair, idx),
    hairColor: pickFromPalette(P.hairColors, idx),
    outfit: "casual",
    outfitColor: pickFromPalette(isFemale ? P.femaleOutfit : P.maleOutfit, idx),
    tattoo: "none",
    accessoryColor: "#262e33"
  };
}

// Gera um avatar consistente para familiares, amigos, parceiros, colegas, chefes e funcionários
// usando exclusivamente os 100 retratos exclusivos de NPCs por género (o jogador nunca os pode escolher).
function createNpcAvatarCustom(sex = "Masculino", personId = "", preferredSkin = null) {
  const list = getNpcPortraitListForSex(sex);
  let chosenPreset = randomNumber(1, list.length);
  if (preferredSkin) {
    const normalizedSkin = normalizePortraitSkinTone(preferredSkin);
    const matches = list
      .map((item, i) => ({ item, num: i + 1 }))
      .filter(x => x.item.skinTone === normalizedSkin);
    if (matches.length > 0) {
      chosenPreset = randomFrom(matches).num;
    }
  }
  const entry = getNpcPortraitEntry(sex, chosenPreset);
  const P = AVATAR_PRESET_PALETTE;
  const isFemale = sex === "Feminino";

  return {
    enabled: true,
    npcExclusive: true,
    npcSeed: `starlife-npc-${personId || createId("npc")}`,
    portraitId: entry.id,
    presetIndex: chosenPreset,
    mouthStyle: randomFrom(["default", "smile", "serious"]),
    skinTone: entry.skinTone || normalizePortraitSkinTone(preferredSkin) || randomFrom(P.skins),
    eyeColor: randomFrom(["default", "happy", "squint"]),
    irisColor: randomFrom(P.eyeColors),
    browStyle: randomFrom(["default", "raisedExcited"]),
    facialHair: "none",
    facialHairColor: "#2b1d14",
    hairStyle: randomFrom(isFemale ? P.femaleHair : P.maleHair),
    hairColor: randomFrom(P.hairColors),
    outfit: randomFrom(["casual", "smart", "sport", "hoodie"]),
    outfitColor: randomFrom(isFemale ? P.femaleOutfit : P.maleOutfit),
    tattoo: "none",
    accessoryColor: "#262e33"
  };
}

let setupAvatarCustom = createDefaultAvatarCustom("Masculino", 1);

let appearanceModalState = {
  target: "setup",
  draft: null,
  skinFilter: "all"
};

function resolveAdultEntry(person) {
  const sex = person?.sex === "Feminino" ? "Feminino" : "Masculino";
  const custom = person?.avatarCustom || createDefaultAvatarCustom(sex, currentAvatarIndex);
  const isNpcOnly = Boolean(custom.npcExclusive || String(custom.portraitId || "").startsWith("npc_"));
  const list = isNpcOnly ? getNpcPortraitListForSex(sex) : getPortraitListForSex(sex);

  if (custom.portraitId) {
    const byId = list.find(p => p.id === custom.portraitId);
    if (byId) return { sex, custom, entry: byId };
  }

  const fallbackPreset = custom.presetIndex
    ? Number(custom.presetIndex)
    : hashSeedIndex(custom.npcSeed || person?.id || person?.name, list.length);
  const entry = isNpcOnly ? getNpcPortraitEntry(sex, fallbackPreset) : getPortraitEntry(sex, fallbackPreset);
  return { sex, custom, entry };
}

function resolvePortraitUrl(person, previewInEditor = false) {
  const { sex, custom, entry } = resolveAdultEntry(person);
  const ageNum = Math.max(0, Number(person?.age) || 0);
  const skinTone = normalizePortraitSkinTone(entry?.skinTone || custom.skinTone);
  const stableSeed = `${person?.id || custom.npcSeed || entry?.id || person?.name || "avatar"}-${sex}`;

  if (!previewInEditor) {
    if (ageNum < 13) {
      const childUrl = resolveStagePortrait("child", sex, skinTone, `${stableSeed}-child`);
      if (childUrl) return childUrl;
    }
    if (ageNum >= 65) {
      const seniorUrl = resolveStagePortrait("senior", sex, skinTone, `${stableSeed}-senior`);
      if (seniorUrl) return seniorUrl;
    }
  }

  return entry.src;
}

// Avatar de reserva (caso o ficheiro não carregue): círculo com a inicial do nome.
function avatarFallbackDataUri(person) {
  const initial = String(person?.name || "?").trim().charAt(0).toUpperCase() || "?";
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='#2b446e'/><text x='50' y='65' font-size='46' text-anchor='middle' fill='#f8fafc' font-family='sans-serif'>${escapeHTML(initial)}</text></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg).replace(/'/g, "%27");
}

function renderAvatarImgHTML(person, previewInEditor = false, altText = "Avatar") {
  const url = resolvePortraitUrl(person, previewInEditor);
  const fallback = avatarFallbackDataUri(person);
  return `<img src="${escapeHTML(url)}" alt="${escapeHTML(altText)}" loading="eager" referrerpolicy="no-referrer" style="object-position: center 20%;" onerror="this.onerror=null;this.src='${fallback}'">`;
}

function refreshAppearancePreviewOnly() {
  const draft = appearanceModalState.draft;
  const box = document.querySelector(".appearance-portrait-box");
  if (!draft || !box) return;

  const sex = draft.sex || "Masculino";
  const list = getPortraitListForSex(sex);
  const entry = getPortraitEntry(sex, draft.presetIndex || 1);

  box.innerHTML = renderAvatarImgHTML(
    {
      name: appearanceModalState.target === "game" ? game.player.name : ($("playerName")?.value.trim() || "Avatar"),
      sex,
      age: 25,
      avatarCustom: draft
    },
    true,
    "Pré-visualização do Avatar"
  );

  const labelEl = document.querySelector(".appearance-option-label");
  if (labelEl) labelEl.textContent = `#${draft.presetIndex}/${list.length} · ${PORTRAIT_SKIN_LABELS[entry.skinTone] || "Retrato"}`;

  document.querySelectorAll(".portrait-thumb-btn").forEach(btn => {
    btn.classList.toggle("active", Number(btn.dataset.preset) === Number(draft.presetIndex));
  });
}

function updateNameHint() {
  const nameHint = $("nameHint");
  if (!nameHint) return;
  const sex = $("playerSex")?.value || "Masculino";
  const suggestedName = sex === "Feminino" ? randomFrom(sampleFemaleNames) : randomFrom(sampleMaleNames);
  nameHint.textContent = `(Ex: ${suggestedName})`;
}

function updateSetupAvatarUI() {
  const sexEl = $("playerSex");
  const sex = sexEl ? sexEl.value : "Masculino";
  const list = getPortraitListForSex(sex);

  if (currentAvatarIndex < 1) currentAvatarIndex = list.length;
  if (currentAvatarIndex > list.length) currentAvatarIndex = 1;
  const entry = getPortraitEntry(sex, currentAvatarIndex);
  setupAvatarCustom.presetIndex = currentAvatarIndex;
  setupAvatarCustom.portraitId = entry.id;
  setupAvatarCustom.skinTone = entry.skinTone;

  const stageEl = $("setupAvatarStage");
  const indexEl = $("setupAvatarIndex");
  if (stageEl) {
    stageEl.innerHTML = renderAvatarImgHTML(
      { name: $("playerName")?.value.trim() || "Avatar", sex, age: 25, avatarCustom: setupAvatarCustom },
      true,
      "Avatar"
    );
  }
  if (indexEl) indexEl.textContent = `#${currentAvatarIndex}/${list.length}`;
}

window.changeSetupAvatar = function(dir) {
  const sex = $("playerSex")?.value || "Masculino";
  const list = getPortraitListForSex(sex);
  currentAvatarIndex = (((currentAvatarIndex - 1 + dir) % list.length) + list.length) % list.length + 1;
  setupAvatarCustom = createDefaultAvatarCustom(sex, currentAvatarIndex);
  updateSetupAvatarUI();
};

window.randomizeSetupAvatar = function() {
  const sex = $("playerSex")?.value || "Masculino";
  const list = getPortraitListForSex(sex);
  let next = randomNumber(1, list.length);
  if (list.length > 1 && next === currentAvatarIndex) {
    next = (next % list.length) + 1;
  }
  currentAvatarIndex = next;
  setupAvatarCustom = createDefaultAvatarCustom(sex, currentAvatarIndex);
  updateSetupAvatarUI();
};

window.onSetupGenderChange = function() {
  const sex = $("playerSex")?.value || "Masculino";
  currentAvatarIndex = 1;
  setupAvatarCustom = createDefaultAvatarCustom(sex, currentAvatarIndex);
  updateSetupAvatarUI();
  updateNameHint();
};

function selectAppearancePreset(presetIndex) {
  const draft = appearanceModalState.draft;
  if (!draft) return;
  const sex = draft.sex || "Masculino";
  const list = getPortraitListForSex(sex);
  const normalized = (((Number(presetIndex) || 1) - 1) % list.length + list.length) % list.length + 1;
  const entry = getPortraitEntry(sex, normalized);

  draft.presetIndex = normalized;
  draft.portraitId = entry.id;
  draft.skinTone = entry.skinTone || draft.skinTone;
  refreshAppearancePreviewOnly();
}

function getFilteredAppearanceEntries(sex, skinFilter) {
  const list = getPortraitListForSex(sex);
  return list
    .map((entry, idx) => ({ entry, presetNum: idx + 1 }))
    .filter(item => skinFilter === "all" || item.entry.skinTone === skinFilter);
}

function cycleAppearanceDraft(delta) {
  const draft = appearanceModalState.draft;
  if (!draft) return;
  const sex = draft.sex || "Masculino";
  const filtered = getFilteredAppearanceEntries(sex, appearanceModalState.skinFilter);
  if (filtered.length === 0) {
    selectAppearancePreset((Number(draft.presetIndex) || 1) + delta);
    return;
  }
  const currentIdx = filtered.findIndex(item => item.presetNum === Number(draft.presetIndex));
  const nextIdx = currentIdx === -1
    ? (delta > 0 ? 0 : filtered.length - 1)
    : (((currentIdx + delta) % filtered.length) + filtered.length) % filtered.length;
  selectAppearancePreset(filtered[nextIdx].presetNum);
}

function randomizeAppearanceDraft() {
  const draft = appearanceModalState.draft;
  if (!draft) return;
  const sex = draft.sex || "Masculino";
  const filtered = getFilteredAppearanceEntries(sex, appearanceModalState.skinFilter);
  if (filtered.length === 0) return;
  const chosen = randomFrom(filtered);
  selectAppearancePreset(chosen.presetNum);
  const activeThumb = document.querySelector(`.portrait-thumb-btn[data-preset="${chosen.presetNum}"]`);
  activeThumb?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

function renderAppearanceThumbGrid() {
  const grid = $("portraitPickerGrid");
  const draft = appearanceModalState.draft;
  if (!grid || !draft) return;
  const sex = draft.sex || "Masculino";
  const filtered = getFilteredAppearanceEntries(sex, appearanceModalState.skinFilter);

  grid.innerHTML = filtered.map(({ entry, presetNum }) => {
    const activeClass = Number(draft.presetIndex) === presetNum ? " active" : "";
    return `
      <button type="button" class="portrait-thumb-btn${activeClass}" data-preset="${presetNum}" title="Retrato #${presetNum}" aria-label="Selecionar retrato #${presetNum}">
        <img src="${escapeHTML(entry.src)}" alt="Retrato ${presetNum}" loading="lazy" referrerpolicy="no-referrer" style="object-position: center 20%;">
      </button>
    `;
  }).join("");
}

function saveAppearanceDraft() {
  const draft = appearanceModalState.draft;
  if (!draft) return;

  const sex = draft.sex || "Masculino";
  const entry = getPortraitEntry(sex, draft.presetIndex || 1);
  const cleaned = {
    ...createDefaultAvatarCustom(sex, draft.presetIndex || 1),
    portraitId: entry.id,
    presetIndex: Number(draft.presetIndex) || 1,
    skinTone: entry.skinTone || draft.skinTone
  };

  if (appearanceModalState.target === "setup") {
    currentAvatarIndex = cleaned.presetIndex;
    setupAvatarCustom = cleaned;
    updateSetupAvatarUI();
  } else if (game && game.player) {
    game.player.avatarCustom = cleaned;
    addEvent("Atualizaste o retrato do teu avatar. ✏️", "positive");
    saveGame();
    renderGame();
  }

  closeCustomModal();
  showToast("Retrato guardado!");
}

function renderAppearanceModal() {
  const modal = $("customModal");
  const draft = appearanceModalState.draft;
  if (!modal || !draft) return;

  const sex = draft.sex || "Masculino";
  const list = getPortraitListForSex(sex);
  if (draft.npcExclusive || String(draft.portraitId || "").startsWith("npc_")) {
    draft.npcExclusive = false;
    draft.presetIndex = 1;
    draft.portraitId = list[0]?.id || draft.portraitId;
  }
  const currentPreset = (((Number(draft.presetIndex) || 1) - 1) % list.length + list.length) % list.length + 1;
  draft.presetIndex = currentPreset;
  const entry = getPortraitEntry(sex, currentPreset);
  draft.portraitId = entry.id;
  draft.skinTone = entry.skinTone;

  const previewImgHtml = renderAvatarImgHTML(
    {
      name: appearanceModalState.target === "game" ? game.player.name : ($("playerName")?.value.trim() || "Avatar"),
      sex,
      age: 25,
      avatarCustom: draft
    },
    true,
    "Pré-visualização do Avatar"
  );

  const filters = [
    { id: "all", label: "Todos" },
    { id: "#fbe3cf", label: "Clara" },
    { id: "#f2c29b", label: "Média" },
    { id: "#d89b6c", label: "Bronzeada" },
    { id: "#7c4722", label: "Escura" }
  ];

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Galeria de Retratos">
      <h3>✨ Escolher Retrato (${list.length})</h3>
      <p class="muted" style="margin-bottom: 10px;">Na infância (0–12) e terceira idade (65+) o rosto adapta-se automaticamente mantendo o tom de pele.</p>

      <div class="appearance-stage-row">
        <button type="button" class="avatar-arrow-btn" id="appPrevBtn" aria-label="Retrato anterior">◀</button>
        <div class="appearance-portrait-box">${previewImgHtml}</div>
        <button type="button" class="avatar-arrow-btn" id="appNextBtn" aria-label="Próximo retrato">▶</button>
      </div>

      <div class="appearance-option-label">#${currentPreset}/${list.length} · ${escapeHTML(PORTRAIT_SKIN_LABELS[entry.skinTone] || "Retrato")}</div>

      <div class="portrait-filter-row" id="portraitFilterRow">
        ${filters.map(f => `
          <button type="button" class="portrait-filter-btn${appearanceModalState.skinFilter === f.id ? " active" : ""}" data-skin-filter="${f.id}">${f.label}</button>
        `).join("")}
        <button type="button" class="portrait-filter-btn" id="appRandomBtn">🎲 Aleatório</button>
      </div>

      <div id="portraitPickerGrid" class="portrait-picker-grid"></div>

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="saveAppearanceBtn">Guardar</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;

  renderAppearanceThumbGrid();
  modal.classList.remove("hidden");

  $("appPrevBtn")?.addEventListener("click", () => cycleAppearanceDraft(-1));
  $("appNextBtn")?.addEventListener("click", () => cycleAppearanceDraft(1));
  $("appRandomBtn")?.addEventListener("click", randomizeAppearanceDraft);
  $("saveAppearanceBtn")?.addEventListener("click", saveAppearanceDraft);

  $("portraitFilterRow")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-skin-filter]");
    if (!btn) return;
    appearanceModalState.skinFilter = btn.dataset.skinFilter || "all";
    document.querySelectorAll("[data-skin-filter]").forEach(el => {
      el.classList.toggle("active", el.dataset.skinFilter === appearanceModalState.skinFilter);
    });
    renderAppearanceThumbGrid();
  });

  $("portraitPickerGrid")?.addEventListener("click", (e) => {
    const thumb = e.target.closest(".portrait-thumb-btn");
    if (!thumb) return;
    selectAppearancePreset(Number(thumb.dataset.preset) || 1);
  });
}

window.openAppearanceModal = function(target = "game") {
  appearanceModalState.target = target;
  appearanceModalState.skinFilter = "all";

  if (target === "game" && game && game.player) {
    const base = game.player.avatarCustom || createDefaultAvatarCustom(game.player.sex, currentAvatarIndex);
    appearanceModalState.draft = { ...base, sex: game.player.sex };
  } else {
    const sex = $("playerSex")?.value || "Masculino";
    const base = setupAvatarCustom || createDefaultAvatarCustom(sex, currentAvatarIndex);
    appearanceModalState.draft = { ...base, sex };
  }

  renderAppearanceModal();
};
