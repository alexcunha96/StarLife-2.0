"use strict";

/* =========================================
   STARLIFE · UTILITÁRIOS — formatação, ids, toasts, eventos e ilustrações
========================================= */

const $ = id => document.getElementById(id);

let _uidCounter = 0;
function createId(prefix = "id") {
  _uidCounter = (_uidCounter + 1) % 1000000;
  return prefix + "_" + Date.now() + "_" + _uidCounter + "_" + Math.floor(Math.random() * 100000);
}

function randomFrom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function randomNumber(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Todos os valores do jogo são guardados em euros (valor base) e convertidos só ao mostrar.
function getPriceFactor() {
  const country = game ? game.player.country : "Portugal";
  const data = worldCountriesDatabase[country];
  return data && data.priceFactor ? data.priceFactor : 1;
}

function getCountrySalaryFactor(countryName = null) {
  const country = countryName || (game ? game.player.country : "Portugal");
  const data = worldCountriesDatabase[country];
  return data && data.salaryFactor ? data.salaryFactor : 1;
}

function getCurrencySymbol() {
  const country = game ? game.player.country : "Portugal";
  const data = worldCountriesDatabase[country];
  return data ? data.symbol : "€";
}

function money(value) {
  const country = game ? game.player.country : "Portugal";
  const currData = worldCountriesDatabase[country] || { currency: "EUR", symbol: "€" };
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: currData.currency,
    maximumFractionDigits: 0
  }).format((Number(value) || 0) * getPriceFactor());
}

function formatAssetPrice(value) {
  const country = game ? game.player.country : "Portugal";
  const currData = worldCountriesDatabase[country] || { currency: "EUR", symbol: "€" };
  const converted = (Number(value) || 0) * getPriceFactor();
  const digits = Math.abs(converted) < 10 ? 2 : (Math.abs(converted) < 100 ? 1 : 0);
  return new Intl.NumberFormat("pt-PT", {
    style: "currency",
    currency: currData.currency,
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(converted);
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  })[char]);
}

function showToast(message) {
  const toast = $("toast");
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2600);
}

function getTotalWealth() {
  const player = game.player;
  const propsVal = (game.properties || []).reduce((sum, p) => sum + (p.value || 0), 0);
  const landVal = (game.landPlots || []).reduce((sum, l) => sum + (l.value || 0), 0);
  const vehVal = (game.vehicles || []).reduce((sum, v) => sum + (v.value || 0), 0);
  const bizVal = (game.businesses || []).reduce((sum, b) => {
    const val = typeof getBusinessSellValue === "function" ? getBusinessSellValue(b) : Math.round((b.investment || 0) * 0.7);
    return sum + val;
  }, 0);
  const invVal = typeof getTotalInvestmentsValue === "function" ? getTotalInvestmentsValue() : 0;
  return player.bank + propsVal + landVal + vehVal + bizVal + invVal - player.debt;
}

function addEvent(message, type = "neutral") {
  if (!game) return;
  game.events.unshift({ message, type, age: game.player.age });
  game.events = game.events.slice(0, 60);
}

function addFinanceEvent(message) {
  if (!game) return;
  game.financeHistory.unshift({ message, age: game.player.age });
  game.financeHistory = game.financeHistory.slice(0, 50);
}

function addLocalNews({ title, category = "🗞️ Cidade", tone = "neutral", year = null } = {}) {
  if (!game || !title) return;
  game.localNews ??= [];
  const itemYear = year ?? game.year;
  // Evita manchetes repetidas exatas no mesmo ano.
  if (game.localNews.some(n => n.title === title && n.year === itemYear)) return;
  game.localNews.unshift({
    id: createId("news"),
    title,
    category,
    tone,
    year: itemYear,
    city: game.player.city,
    country: game.player.country
  });
  game.localNews = game.localNews.slice(0, 24);
}

const TROPHIES_KEY = "starlife_trophies_v1";

function getUnlockedTrophies() {
  try {
    const raw = localStorage.getItem(TROPHIES_KEY);
    const list = JSON.parse(raw || "[]");
    return Array.isArray(list) ? list : [];
  } catch (e) {
    return [];
  }
}

function unlockTrophy(id) {
  if (!id || typeof achievementsCatalog === "undefined") return false;
  const current = getUnlockedTrophies();
  if (current.includes(id)) return false;
  current.push(id);
  try {
    localStorage.setItem(TROPHIES_KEY, JSON.stringify(current));
  } catch (e) {
    // ignore storage quota errors
  }
  const trophy = achievementsCatalog.find(a => a.id === id);
  if (trophy && game?.player) {
    addEvent(`🏆 Conquista desbloqueada: ${trophy.title} — ${trophy.desc}`, "positive");
    showToast(`🏆 Troféu: ${trophy.title}!`);
  }
  return true;
}

function getHouseSVG(typeOrProp, isLarge = false, customSrc = null) {
  const type = typeof typeOrProp === "object" && typeOrProp ? typeOrProp.type : typeOrProp;
  const resolvedCustom = customSrc || (typeof typeOrProp === "object" && typeOrProp ? typeOrProp.customImage : null);
  const media = resolvedCustom
    ? { src: resolvedCustom, objPos: "50% 50%", scale: "1.0" }
    : ((typeof REALISTIC_PROPERTY_MEDIA !== "undefined" && REALISTIC_PROPERTY_MEDIA[type])
      || { src: "src/assets/images/properties/house_villa.jpg", objPos: "50% 50%", scale: "1.0" });
  const cls = isLarge ? "house-illustration large" : "house-illustration";
  const styleAttr = `object-position: ${media.objPos || "50% 50%"}; transform: scale(${media.scale || "1.0"});`;
  return `<div class="${cls}"><img src="${escapeHTML(media.src)}" alt="${escapeHTML(type || "imóvel")}" referrerpolicy="no-referrer" loading="lazy" style="${styleAttr}"></div>`;
}

function formatKm(km) {
  const n = Math.max(0, Math.round(Number(km) || 0));
  return `${n.toLocaleString("pt-PT")} km`;
}

function getVehicle3DSVG(kind, visual = "toyota_yaris", color = "#3b82f6", customSrc = null) {
  const mediaRoot = typeof REALISTIC_VEHICLE_MEDIA !== "undefined" ? REALISTIC_VEHICLE_MEDIA : null;
  const catalog = mediaRoot ? (mediaRoot[kind] || mediaRoot.car) : null;
  const fallbackByKind = {
    bike:       { src: "src/assets/images/vehicles/bike_yamaha_aerox.jpg", filter: "none" },
    plane:      { src: "src/assets/images/jet_private_1796126241825.jpg", filter: "none" },
    helicopter: { src: "src/assets/images/heli_exec_1796126241041.jpg", filter: "none" },
    boat:       { src: "src/assets/images/boat_superyacht_1796126242501.jpg", filter: "none" },
    car:        { src: "src/assets/images/vehicles/car_toyota_yaris.jpg", filter: "none" }
  };
  const fallback = fallbackByKind[kind] || fallbackByKind.car;
  const catalogEntry = (catalog && catalog[visual]) || fallback;
  const src = customSrc || catalogEntry.src || fallback.src;
  const useCatalogFilter = (!customSrc || customSrc === catalogEntry.src) && catalogEntry.filter && catalogEntry.filter !== "none";
  const filterStyle = useCatalogFilter ? `filter: ${catalogEntry.filter};` : "";
  return `<img src="${escapeHTML(src)}" alt="${escapeHTML(visual || kind)}" class="vehicle-3d-img" referrerpolicy="no-referrer" loading="lazy" style="${filterStyle}">`;
}

function closeCustomModal() {
  $("customModal")?.classList.add("hidden");
}

function openConfirmModal({
  title = "Confirmar Ação",
  message = "",
  confirmText = "Confirmar",
  cancelText = "Cancelar",
  confirmClass = "primary-btn",
  onConfirm = () => {}
}) {
  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}">
      <h3>${escapeHTML(title)}</h3>
      <p class="muted" style="margin-top: 8px; line-height: 1.45;">${escapeHTML(message)}</p>
      <div class="modal-buttons">
        <button type="button" class="${confirmClass} full-width" id="confirmModalYesBtn">${escapeHTML(confirmText)}</button>
        <button type="button" class="secondary-btn full-width" id="confirmModalNoBtn">${escapeHTML(cancelText)}</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
  $("confirmModalYesBtn").onclick = () => {
    closeCustomModal();
    onConfirm();
  };
  $("confirmModalNoBtn").onclick = closeCustomModal;
}

function getAdvanceMonths() {
  const valid = [1, 3, 6, 12];
  const fromGame = Number(game?.advanceMonths);
  if (valid.includes(fromGame)) return fromGame;
  try {
    const saved = Number(localStorage.getItem(TIME_STEP_STORAGE_KEY));
    if (valid.includes(saved)) return saved;
  } catch (e) {
    // ignore storage errors
  }
  return 12;
}

function setAdvanceMonths(months) {
  const valid = [1, 3, 6, 12];
  const chosen = valid.includes(Number(months)) ? Number(months) : 12;
  if (game) game.advanceMonths = chosen;
  try {
    localStorage.setItem(TIME_STEP_STORAGE_KEY, String(chosen));
  } catch (e) {
    // ignore storage errors
  }
  return chosen;
}

function getAdvanceStepOption(months = getAdvanceMonths()) {
  return TIME_STEP_OPTIONS.find(o => o.months === Number(months)) || TIME_STEP_OPTIONS[TIME_STEP_OPTIONS.length - 1];
}
