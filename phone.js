"use strict";

/* =========================================
   STARLIFE · TELEMÓVEL INTERATIVO (StarOS)
   Ambiente completo de smartphone com laterais físicas e apps interativas
========================================= */

function initPhoneState() {
  return {
    modelId: "star_mini",
    ownedModels: ["star_mini"],
    wallpaperId: "midnight",
    darkMode: false,
    silentMode: false,
    activeApp: "home",
    activeChatMemberId: null,
    activeChatMode: "message",
    messagesFilter: "all",
    callsSubTab: "recent",
    contactsFilter: "all",
    contactsQuery: "",
    activeCallCard: null,
    recentCalls: [],
    notes: [],
    gallery: [],
    spark: {
      selectedSex: null,
      candidate: null,
      stage: "swipe"
    },
    calc: {
      display: "0",
      prev: null,
      op: null,
      resetNext: false
    }
  };
}

function ensurePhoneState() {
  if (!game) return initPhoneState();
  if (!game.phone || typeof game.phone !== "object") {
    game.phone = initPhoneState();
  }
  const ph = game.phone;
  ph.modelId ??= "star_mini";
  ph.ownedModels = Array.isArray(ph.ownedModels) && ph.ownedModels.length ? ph.ownedModels : ["star_mini"];
  if (!ph.ownedModels.includes(ph.modelId)) ph.ownedModels.push(ph.modelId);
  ph.wallpaperId ??= "midnight";
  ph.darkMode = Boolean(ph.darkMode);
  ph.silentMode = Boolean(ph.silentMode);
  ph.activeApp ??= "home";
  ph.activeChatMemberId ??= null;
  ph.activeChatMode ??= "message";
  ph.messagesFilter ??= "all";
  ph.callsSubTab ??= "recent";
  ph.contactsFilter ??= "all";
  ph.contactsQuery ??= "";
  ph.recentCalls = Array.isArray(ph.recentCalls) ? ph.recentCalls : [];
  ph.notes = Array.isArray(ph.notes) ? ph.notes : [];
  ph.gallery = Array.isArray(ph.gallery) ? ph.gallery : [];
  ph.spark = ph.spark && typeof ph.spark === "object" ? ph.spark : { selectedSex: null, candidate: null, stage: "swipe" };
  ph.calc = ph.calc && typeof ph.calc === "object" ? ph.calc : { display: "0", prev: null, op: null, resetNext: false };
  return ph;
}

function getAllPhoneContacts() {
  if (!game) return [];
  const map = new Map();
  const addList = (arr, source) => {
    (arr || []).forEach(p => {
      if (!p || !p.id || !p.alive) return;
      if (!map.has(p.id)) {
        map.set(p.id, { person: p, source });
      }
    });
  };
  addList(game.family, "family");
  addList(game.schoolRoster, "school");
  addList(game.workRoster, "work");
  (game.businesses || []).forEach(b => addList(b.employees, "biz"));

  return Array.from(map.values()).map(x => {
    if (typeof ensurePersonStats === "function") ensurePersonStats(x.person);
    return x.person;
  });
}

function getPhoneContactCategory(person) {
  if (!person) return "other";
  if (["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado", "Amante"].includes(person.relation)) return "romance";
  if (["Mãe", "Pai", "Filho", "Filha", "Irmão/ã", "Avó", "Avô", "Tio/a", "Primo/a"].includes(person.relation)) return "family";
  if (person.inCurrentSchool || person.schoolRole || person.schoolSubject) return "school";
  if (person.inCurrentWork || person.workRole || person.inCurrentBiz || person.bizRole) return "work";
  return "friends";
}

function openPhoneApp(appId = "home", opts = {}) {
  if (!game) return;
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    showToast("Não tens acesso ao teu telemóvel enquanto estás na prisão.");
    return;
  }
  if (typeof closeCustomModal === "function") closeCustomModal();
  const ph = ensurePhoneState();
  ph.activeApp = appId;
  if (opts.memberId !== undefined) ph.activeChatMemberId = opts.memberId;
  if (opts.chatMode !== undefined) ph.activeChatMode = opts.chatMode;
  if (appId !== "calls") ph.activeCallCard = null;
  if (typeof showTab === "function") {
    showTab("phoneTab");
  }
  renderPhoneOS();
}

function openPhoneChatForPerson(memberId, activeMode = "message") {
  if (!game) return;
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) {
    showToast("Não tens acesso ao telemóvel na prisão.");
    return;
  }
  if (game.player.age < 8) {
    showToast("Recebes o teu primeiro telemóvel aos 8 anos!");
    return;
  }
  openPhoneApp("chat", { memberId, chatMode: activeMode || "message" });
}

function phoneGoHome() {
  const ph = ensurePhoneState();
  ph.activeApp = "home";
  ph.activeCallCard = null;
  renderPhoneOS();
}

function getPhoneClockString() {
  if (!game) return "14:20";
  const m = Number(game.month) || 0;
  const h = (9 + ((m * 2 + (game.player?.age || 0)) % 13));
  const min = (15 + ((game.events?.length || 0) * 7)) % 60;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function getPhoneBatteryPct() {
  if (!game) return 88;
  const seed = ((game.player?.age || 1) * 13 + (game.events?.length || 0) * 7) % 42;
  return 54 + seed;
}

/* =========================================
   RENDER PRINCIPAL DO CHASSIS & ECRÃ INTERATIVO
========================================= */

function renderPhoneOS() {
  const mount = $("phoneDeviceMount");
  if (!mount || !game) return;

  const player = game.player;
  const ph = ensurePhoneState();
  const model = (PHONE_MODELS || []).find(m => m.id === ph.modelId) || PHONE_MODELS[0];
  const wallpaper = (PHONE_WALLPAPERS || []).find(w => w.id === ph.wallpaperId) || PHONE_WALLPAPERS[0];
  const clockStr = getPhoneClockString();
  const batteryPct = getPhoneBatteryPct();
  const isHome = ph.activeApp === "home" || player.age < 8;

  let screenBodyHtml = "";
  if (player.age < 8) {
    screenBodyHtml = renderPhoneChildLockHTML(player, clockStr);
  } else if (ph.activeApp === "home") {
    screenBodyHtml = renderPhoneHomeHTML(player, ph, model);
  } else if (ph.activeApp === "messages") {
    screenBodyHtml = renderPhoneMessagesInboxHTML(player, ph);
  } else if (ph.activeApp === "chat") {
    screenBodyHtml = renderPhoneChatHTML(player, ph);
  } else if (ph.activeApp === "calls") {
    screenBodyHtml = renderPhoneCallsHTML(player, ph);
  } else if (ph.activeApp === "contacts") {
    screenBodyHtml = renderPhoneContactsHTML(player, ph);
  } else if (ph.activeApp === "instastar") {
    screenBodyHtml = renderPhoneInstaStarHTML(player);
  } else if (ph.activeApp === "faisca") {
    screenBodyHtml = renderPhoneSparkHTML(player, ph);
  } else if (ph.activeApp === "bank") {
    screenBodyHtml = renderPhoneBankHTML(player);
  } else if (ph.activeApp === "business") {
    screenBodyHtml = renderPhoneBusinessHTML(player, ph);
  } else if (ph.activeApp === "invest") {
    screenBodyHtml = renderPhoneInvestHTML(player);
  } else if (ph.activeApp === "news") {
    screenBodyHtml = renderPhoneNewsHTML(player);
  } else if (ph.activeApp === "camera") {
    screenBodyHtml = renderPhoneCameraHTML(player, ph);
  } else if (ph.activeApp === "notes") {
    screenBodyHtml = renderPhoneNotesHTML(ph);
  } else if (ph.activeApp === "calculator") {
    screenBodyHtml = renderPhoneCalculatorHTML(ph);
  } else if (ph.activeApp === "settings") {
    screenBodyHtml = renderPhoneSettingsHTML(player, ph, model);
  } else {
    ph.activeApp = "home";
    screenBodyHtml = renderPhoneHomeHTML(player, ph, model);
  }

  mount.innerHTML = `
    <div class="phone-stage">
      <div class="phone-chassis" data-model="${escapeHTML(ph.modelId)}">
        <span class="phone-hw-btn hw-mute" aria-hidden="true"></span>
        <span class="phone-hw-btn hw-vol-up" aria-hidden="true"></span>
        <span class="phone-hw-btn hw-vol-down" aria-hidden="true"></span>
        <span class="phone-hw-btn hw-power" aria-hidden="true"></span>

        <div class="phone-screen${ph.darkMode ? " phone-dark" : ""}${isHome ? " is-home" : ""}" style="${isHome ? `background: ${wallpaper.css};` : ""}">
          <div class="phone-statusbar${isHome ? " on-wallpaper" : ""}">
            <span class="phone-status-time">${clockStr}</span>
            <div class="phone-dynamic-island" aria-hidden="true">
              <span class="island-speaker"></span>
              <span class="island-camera"></span>
            </div>
            <div class="phone-status-right">
              ${ph.silentMode ? `<span title="Modo Silêncio">🔕</span>` : ""}
              <span class="phone-signal" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
              <span class="phone-net">5G</span>
              <span class="phone-battery" title="${batteryPct}%">
                <span class="phone-battery-body"><span class="phone-battery-fill" style="width:${batteryPct}%;"></span></span>
              </span>
            </div>
          </div>

          <div class="phone-viewport" id="phoneViewport">
            ${screenBodyHtml}
          </div>

          <div class="phone-home-bar-wrap${isHome ? " on-wallpaper" : ""}">
            <button type="button" class="phone-home-bar" id="phoneHomeBarBtn" aria-label="Voltar ao Ecrã Inicial do Telemóvel" title="Ecrã Inicial do Telemóvel"></button>
          </div>
        </div>
      </div>
    </div>
  `;

  bindPhoneOSHandlers();
}

function renderPhoneChildLockHTML(player, clockStr) {
  const yearsLeft = Math.max(1, 8 - player.age);
  return `
    <div class="phone-lockscreen">
      <div class="phone-lock-top">
        <div class="phone-lock-icon">🔒</div>
        <div class="phone-lock-clock">${clockStr}</div>
        <div class="phone-lock-date">${escapeHTML(player.city)} · ${game.year}</div>
      </div>
      <div class="phone-lock-card">
        <strong>Ainda não tens telemóvel próprio</strong>
        <p>Os teus pais só te oferecem o primeiro smartphone aos <strong>8 anos</strong> (faltam ${yearsLeft} ${yearsLeft === 1 ? "ano" : "anos"}).</p>
        <small>A partir dos 8 anos desbloqueias Mensagens, Chamadas, Contactos, Câmara, Notas, Notícias e Calculadora. InstaStar abre aos 13+ e Faísca / Banco aos 18+.</small>
      </div>
    </div>
  `;
}

function renderPhoneHomeHTML(player, ph, model) {
  const sm = typeof ensureSocialMediaState === "function" ? ensureSocialMediaState() : { active: false, followers: 0, scandalActive: false, postedThisPeriod: false };
  const contacts = getAllPhoneContacts();
  const activeChats = contacts.filter(c => (c.phoneHistory || []).length > 0).length;
  const newsCount = (game.localNews || []).length;
  const monthNames = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];
  const dateLabel = `${monthNames[(Number(game.month) || 0) % 12]} ${game.year}`;

  const instaBadge = sm.scandalActive ? "!" : (sm.active && !sm.postedThisPeriod ? "1" : "");
  const msgBadge = activeChats > 0 ? String(Math.min(9, activeChats)) : "";
  const bizAlerts = getPhoneBusinessAlerts();
  const bizBadgeCount = bizAlerts.totalUrgent > 0 ? bizAlerts.totalUrgent : bizAlerts.waitingBuyers;
  const bizBadge = bizBadgeCount > 0 ? (bizBadgeCount > 9 ? "9+" : String(bizBadgeCount)) : "";

  const pushBannerHtml = (bizAlerts.totalUrgent > 0 || bizAlerts.waitingBuyers > 0) ? `
    <button type="button" class="phone-push-banner" data-phone-app="business">
      <span style="font-size:1.15rem;">${bizAlerts.pendingClaims > 0 ? "⚠️" : bizAlerts.lowCashCount > 0 ? "💸" : "🤝"}</span>
      <span style="flex:1; min-width:0;">
        <strong>${escapeHTML(bizAlerts.headline)}</strong>
        <small>${escapeHTML(bizAlerts.subline)}</small>
      </span>
      <span style="opacity:0.7; font-size:0.75rem;">Abrir ›</span>
    </button>
  ` : "";

  return `
    <div class="phone-home-body">
      <div class="phone-widget">
        <div class="phone-widget-top">
          <div>
            <div class="phone-widget-city">${escapeHTML(player.city)}</div>
            <div class="phone-widget-meta">${escapeHTML(player.country)} · ${dateLabel}</div>
          </div>
          <div class="phone-widget-avatar">${renderAvatarImgHTML(player, false, player.name)}</div>
        </div>
        <div class="phone-widget-bottom">
          <div class="phone-widget-stat">
            <span>Saldo</span>
            <strong>${money(player.bank)}</strong>
          </div>
          <div class="phone-widget-stat">
            <span>Modelo</span>
            <strong>${escapeHTML(model.name.replace("StarPhone ", ""))}</strong>
          </div>
        </div>
      </div>

      ${pushBannerHtml}

      <div class="phone-app-grid">
        <button type="button" class="phone-app-tile" data-phone-app="business">
          <span class="phone-app-icon app-ic-biz">🏢${bizBadge ? `<em class="phone-app-badge">${bizBadge}</em>` : ""}</span>
          <span class="phone-app-label">Empresas</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="instastar">
          <span class="phone-app-icon app-ic-insta">📸${instaBadge ? `<em class="phone-app-badge">${instaBadge}</em>` : ""}</span>
          <span class="phone-app-label">InstaStar</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="faisca">
          <span class="phone-app-icon app-ic-spark">💘</span>
          <span class="phone-app-label">Faísca</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="bank">
          <span class="phone-app-icon app-ic-bank">🏦</span>
          <span class="phone-app-label">Banco</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="invest">
          <span class="phone-app-icon app-ic-invest">📈</span>
          <span class="phone-app-label">Bolsa</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="news">
          <span class="phone-app-icon app-ic-news">📰${newsCount > 0 ? `<em class="phone-app-badge">${Math.min(9, newsCount)}</em>` : ""}</span>
          <span class="phone-app-label">Notícias</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="notes">
          <span class="phone-app-icon app-ic-notes">📝</span>
          <span class="phone-app-label">Notas</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="calculator">
          <span class="phone-app-icon app-ic-calc">🧮</span>
          <span class="phone-app-label">Calc</span>
        </button>

        <button type="button" class="phone-app-tile" data-phone-app="settings">
          <span class="phone-app-icon app-ic-settings">⚙️</span>
          <span class="phone-app-label">Ajustes</span>
        </button>
      </div>

      <div class="phone-dock">
        <button type="button" class="phone-dock-btn" data-phone-app="calls" aria-label="Chamadas">
          <span class="phone-app-icon app-ic-calls">📞</span>
          <span class="phone-app-label">Ligar</span>
        </button>
        <button type="button" class="phone-dock-btn" data-phone-app="messages" aria-label="Mensagens">
          <span class="phone-app-icon app-ic-msgs">💬${msgBadge ? `<em class="phone-app-badge">${msgBadge}</em>` : ""}</span>
          <span class="phone-app-label">Mensagens</span>
        </button>
        <button type="button" class="phone-dock-btn" data-phone-app="contacts" aria-label="Contactos">
          <span class="phone-app-icon app-ic-contacts">👥</span>
          <span class="phone-app-label">Contactos</span>
        </button>
        <button type="button" class="phone-dock-btn" data-phone-app="camera" aria-label="Câmara">
          <span class="phone-app-icon app-ic-camera">📷</span>
          <span class="phone-app-label">Câmara</span>
        </button>
      </div>
    </div>
  `;
}

function phoneAppHeaderHTML(title, backAction = "home", rightHtml = "") {
  const backLabel = backAction === "messages" ? "← Mensagens" : "← Início";
  return `
    <div class="phone-app-header">
      <button type="button" class="phone-nav-back" data-phone-back="${backAction}">${backLabel}</button>
      <div class="phone-app-title">${escapeHTML(title)}</div>
      <div class="phone-app-right">${rightHtml}</div>
    </div>
  `;
}

/* =========================================
   APP 1: MENSAGENS (INBOX & CHAT COMPLETO)
========================================= */

function renderPhoneMessagesInboxHTML(player, ph) {
  const all = getAllPhoneContacts();
  const filter = ph.messagesFilter || "all";

  let list = all.filter(c => {
    if (filter === "recent") return (c.phoneHistory || []).length > 0;
    if (filter === "romance") return getPhoneContactCategory(c) === "romance" || (c.romanticInterest || 0) >= 25;
    if (filter === "schoolwork") return ["school", "work"].includes(getPhoneContactCategory(c));
    return true;
  });

  // Ordenar: quem já tem mensagens primeiro, depois por relação
  list.sort((a, b) => {
    const aHas = (a.phoneHistory || []).length > 0 ? 1 : 0;
    const bHas = (b.phoneHistory || []).length > 0 ? 1 : 0;
    if (aHas !== bHas) return bHas - aHas;
    return (b.relationship || 0) - (a.relationship || 0);
  });

  const rowsHtml = list.length === 0
    ? `<div class="phone-empty">Sem conversas nesta categoria ainda.</div>`
    : list.map(c => {
        const lastMsg = (c.phoneHistory || []).slice(-1)[0];
        const preview = lastMsg
          ? `${lastMsg.from === "me" ? "Tu: " : ""}${lastMsg.text}`
          : `${c.relation} · Toca para iniciar conversa`;
        const moodInfo = typeof getPhoneMoodBadgeInfo === "function" ? getPhoneMoodBadgeInfo(c.phoneContext?.mood) : null;
        return `
          <button type="button" class="phone-thread-row" data-open-chat="${escapeHTML(c.id)}">
            <div class="phone-thread-avatar">${renderAvatarImgHTML(c, false, c.name)}</div>
            <div class="phone-thread-info">
              <div class="phone-thread-top">
                <strong>${escapeHTML(c.name)} ${escapeHTML(c.surname)}</strong>
                <span class="phone-thread-rel">${escapeHTML(c.relation)}</span>
              </div>
              <div class="phone-thread-preview">${escapeHTML(preview)}</div>
            </div>
            ${moodInfo && (c.phoneHistory || []).length > 0 ? `<span class="phone-thread-chevron">›</span>` : `<span class="phone-thread-chevron">›</span>`}
          </button>
        `;
      }).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Mensagens", "home")}
      <div class="phone-filter-strip">
        <button type="button" class="phone-seg-btn${filter === "all" ? " active" : ""}" data-msg-filter="all">Todos</button>
        <button type="button" class="phone-seg-btn${filter === "recent" ? " active" : ""}" data-msg-filter="recent">Recentes</button>
        <button type="button" class="phone-seg-btn${filter === "romance" ? " active" : ""}" data-msg-filter="romance">Romance</button>
        <button type="button" class="phone-seg-btn${filter === "schoolwork" ? " active" : ""}" data-msg-filter="schoolwork">Esc./Trab.</button>
      </div>
      <div class="phone-app-body phone-list-body">
        ${rowsHtml}
      </div>
    </div>
  `;
}

function renderPhoneChatHTML(player, ph) {
  const member = typeof findPersonById === "function" ? findPersonById(ph.activeChatMemberId) : null;
  if (!member || !member.alive) {
    ph.activeApp = "messages";
    return renderPhoneMessagesInboxHTML(player, ph);
  }

  ensurePersonStats(member);
  member.phoneHistory ??= [];
  const activeMode = ph.activeChatMode || "message";
  const personCountry = member.country || player.country;
  const personCity = member.city || player.city;
  const isAbroad = personCountry !== player.country;
  const isBlood = isBloodFamily(member);
  const isRomantic = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation);
  const canSpicyPhoto = !isBlood && player.age >= 18 && member.age >= 18 && (isRomantic || isNonPartnerRomanceRole(member) || isPastPerson(member));

  const intents = getAvailablePhoneIntents(member, player);
  let activeIntent = member.phoneContext?.activeIntent || "casual";
  if (!intents.some(i => i.id === activeIntent)) {
    activeIntent = "casual";
    member.phoneContext.activeIntent = "casual";
  }
  const moodInfo = getPhoneMoodBadgeInfo(member.phoneContext?.mood);

  const historyHtml = member.phoneHistory.length === 0
    ? `<div class="phone-bubble system">Sem mensagens com ${escapeHTML(member.name)} ainda. Escolhe uma intenção ou escreve abaixo.</div>`
    : member.phoneHistory.map(item => {
        if (item.type === "system") {
          return `<div class="phone-bubble system">${escapeHTML(item.text)}</div>`;
        }
        const side = item.from === "me" ? "me" : "them";
        const photoHtml = item.photo ? `
          <div class="phone-photo-preview">
            <div class="phone-photo-thumb">
              ${item.photo.usePlayerAvatar ? renderAvatarImgHTML(player, false, player.name) : `<span>${escapeHTML(item.photo.icon || "📸")}</span>`}
            </div>
            <small style="font-weight: 600;">${escapeHTML(item.photo.label)}</small>
          </div>
        ` : "";
        return `
          <div class="phone-bubble ${side}">
            ${photoHtml}
            <div>${escapeHTML(item.text)}</div>
            <span class="phone-bubble-meta">${item.age}a</span>
          </div>
        `;
      }).join("");

  const metersHtml = isBlood ? "" : `
    <div class="phone-chat-stats">
      <span>Amizade <strong>${member.relationship}%</strong></span>
      <span aria-hidden="true">·</span>
      <span>Intimidade <strong>${member.intimacy}%</strong></span>
      <span aria-hidden="true">·</span>
      <span>Interesse <strong>${member.romanticInterest}%</strong></span>
    </div>
  `;

  let controlsHtml = "";
  if (activeMode === "message") {
    const suggestions = getContextualPhoneSuggestions(member, activeIntent);
    const hasPendingContext = Boolean(member.phoneContext?.pendingTopic);
    controlsHtml = `
      <div class="phone-chat-controls">
        <div class="phone-intent-tabs">
          ${intents.map(it => `<button type="button" class="phone-intent-btn${it.id === activeIntent ? " active" : ""}" data-os-intent="${it.id}">${it.label}</button>`).join("")}
        </div>
        <div class="phone-suggest-header">
          <small class="phone-muted-xs">${hasPendingContext ? "↩️ Responder · " : ""}${moodInfo.label}</small>
          <button type="button" class="phone-tiny-btn" id="phoneOsRefreshSuggestBtn">${hasPendingContext ? "✨ Novo assunto" : "🔄 Outras"}</button>
        </div>
        <div class="phone-suggest-list phone-os-suggest-list">
          ${suggestions.map(q => `<button type="button" class="phone-suggest-btn" data-os-quick-msg="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join("")}
        </div>
        <div class="phone-compose-row">
          <input type="text" id="phoneOsMsgInput" maxlength="140" placeholder="Mensagem...">
          <button type="button" class="phone-send-btn" id="phoneOsSendBtn">Enviar</button>
        </div>
      </div>
    `;
  } else if (activeMode === "photo") {
    controlsHtml = `
      <div class="phone-chat-controls">
        <div class="phone-action-stack">
          <button type="button" class="phone-os-btn primary" data-os-photo="selfie">🤳 Enviar Selfie Tua</button>
          <button type="button" class="phone-os-btn" data-os-photo="city">🌆 Foto de ${escapeHTML(player.city)}</button>
          <button type="button" class="phone-os-btn" data-os-photo="food">☕ Foto de Café / Jantar</button>
          ${canSpicyPhoto ? `<button type="button" class="phone-os-btn danger" data-os-photo="spicy">🔥 Foto Ousada (18+)</button>` : ""}
        </div>
      </div>
    `;
  } else {
    controlsHtml = `
      <div class="phone-chat-controls">
        <div class="phone-action-stack">
          <button type="button" class="phone-os-btn primary" id="phoneOsVoiceCallBtn">📞 Chamada de Voz</button>
          <button type="button" class="phone-os-btn" id="phoneOsVideoCallBtn">📹 Videochamada</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="phone-app-shell phone-chat-shell">
      <div class="phone-app-header phone-chat-topbar">
        <button type="button" class="phone-nav-back" data-phone-back="messages">←</button>
        <div class="phone-chat-peer">
          <div class="phone-chat-avatar">${renderAvatarImgHTML(member, false, member.name)}</div>
          <div class="phone-chat-peer-txt">
            <strong>${escapeHTML(member.name)} ${escapeHTML(member.surname)}</strong>
            <small>${escapeHTML(member.relation)} · ${isAbroad ? escapeHTML(personCountry) : escapeHTML(personCity)}</small>
          </div>
        </div>
        <button type="button" class="phone-tiny-btn" id="phoneOsOpenProfileBtn" title="Ver Perfil">Perfil</button>
      </div>

      ${metersHtml}

      <div class="phone-filter-strip">
        <button type="button" class="phone-seg-btn${activeMode === "message" ? " active" : ""}" data-os-chat-mode="message">💬 Msg</button>
        <button type="button" class="phone-seg-btn${activeMode === "photo" ? " active" : ""}" data-os-chat-mode="photo">📸 Fotos</button>
        <button type="button" class="phone-seg-btn${activeMode === "call" ? " active" : ""}" data-os-chat-mode="call">📞 Ligar</button>
      </div>

      <div class="phone-os-chat-log" id="phoneOsChatLog">${historyHtml}</div>

      ${controlsHtml}
    </div>
  `;
}

/* =========================================
   APP 2: TELEFONE / CHAMADAS
========================================= */

function renderPhoneCallsHTML(player, ph) {
  const sub = ph.callsSubTab || "recent";
  const contacts = getAllPhoneContacts();

  let activeBanner = "";
  if (ph.activeCallCard) {
    const c = ph.activeCallCard;
    const peer = findPersonById(c.memberId);
    activeBanner = `
      <div class="phone-call-summary">
        <div class="phone-call-avatar">${peer ? renderAvatarImgHTML(peer, false, peer.name) : "📞"}</div>
        <strong>${escapeHTML(c.name)}</strong>
        <small>${c.isVideo ? "📹 Videochamada" : "📞 Chamada de voz"} · ${c.duration} min</small>
        <p>"${escapeHTML(c.reply)}"</p>
        <small class="phone-call-gain">${escapeHTML(c.gainText)}</small>
      </div>
    `;
  }

  let bodyHtml = "";
  if (sub === "recent") {
    if (!ph.recentCalls.length) {
      bodyHtml = `<div class="phone-empty">Sem chamadas registadas ainda. Abre o separador Contactos para ligar a alguém.</div>`;
    } else {
      bodyHtml = ph.recentCalls.slice(0, 15).map(rc => `
        <div class="phone-call-row">
          <div class="phone-call-row-txt">
            <strong>${rc.isVideo ? "📹" : "📞"} ${escapeHTML(rc.name)}</strong>
            <small>${escapeHTML(rc.relation)} · ${rc.duration} min · ${rc.age} anos</small>
          </div>
          <div class="phone-call-row-btns">
            <button type="button" class="phone-icon-circle" data-call-voice="${escapeHTML(rc.memberId)}" title="Ligar">📞</button>
            <button type="button" class="phone-icon-circle" data-call-video="${escapeHTML(rc.memberId)}" title="Videochamada">📹</button>
          </div>
        </div>
      `).join("");
    }
  } else {
    bodyHtml = contacts.length === 0
      ? `<div class="phone-empty">Sem contactos disponíveis.</div>`
      : contacts.map(c => `
        <div class="phone-call-row">
          <div class="phone-thread-avatar">${renderAvatarImgHTML(c, false, c.name)}</div>
          <div class="phone-call-row-txt">
            <strong>${escapeHTML(c.name)} ${escapeHTML(c.surname)}</strong>
            <small>${escapeHTML(c.relation)} · Relação ${Math.round(c.relationship || 0)}%</small>
          </div>
          <div class="phone-call-row-btns">
            <button type="button" class="phone-icon-circle" data-call-voice="${escapeHTML(c.id)}" title="Chamada de voz">📞</button>
            <button type="button" class="phone-icon-circle" data-call-video="${escapeHTML(c.id)}" title="Videochamada">📹</button>
          </div>
        </div>
      `).join("");
  }

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Telefone", "home")}
      <div class="phone-filter-strip">
        <button type="button" class="phone-seg-btn${sub === "recent" ? " active" : ""}" data-calls-sub="recent">Recentes</button>
        <button type="button" class="phone-seg-btn${sub === "contacts" ? " active" : ""}" data-calls-sub="contacts">Contactos</button>
      </div>
      <div class="phone-app-body">
        ${activeBanner}
        ${bodyHtml}
      </div>
    </div>
  `;
}

/* =========================================
   APP 3: CONTACTOS
========================================= */

function renderPhoneContactsHTML(player, ph) {
  const filter = ph.contactsFilter || "all";
  const q = (ph.contactsQuery || "").trim().toLowerCase();
  const contacts = getAllPhoneContacts().filter(c => {
    if (filter !== "all" && getPhoneContactCategory(c) !== filter) return false;
    if (q) {
      const full = `${c.name} ${c.surname} ${c.relation}`.toLowerCase();
      if (!full.includes(q)) return false;
    }
    return true;
  });

  const rowsHtml = contacts.length === 0
    ? `<div class="phone-empty">Nenhum contacto encontrado.</div>`
    : contacts.map(c => `
      <div class="phone-contact-card">
        <div class="phone-thread-avatar">${renderAvatarImgHTML(c, false, c.name)}</div>
        <div class="phone-contact-info">
          <strong>${escapeHTML(c.name)} ${escapeHTML(c.surname)}</strong>
          <small>${escapeHTML(c.relation)} · ${c.age}a · ${Math.round(c.relationship || 0)}%</small>
        </div>
        <div class="phone-call-row-btns">
          <button type="button" class="phone-icon-circle" data-open-chat="${escapeHTML(c.id)}" title="Mensagem">💬</button>
          <button type="button" class="phone-icon-circle" data-call-voice="${escapeHTML(c.id)}" title="Ligar">📞</button>
        </div>
      </div>
    `).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML(`Contactos (${contacts.length})`, "home")}
      <div class="phone-search-wrap">
        <input type="text" id="phoneContactsSearch" value="${escapeHTML(ph.contactsQuery || "")}" placeholder="🔍 Procurar contacto...">
      </div>
      <div class="phone-filter-strip">
        <button type="button" class="phone-seg-btn${filter === "all" ? " active" : ""}" data-contact-filter="all">Todos</button>
        <button type="button" class="phone-seg-btn${filter === "family" ? " active" : ""}" data-contact-filter="family">Família</button>
        <button type="button" class="phone-seg-btn${filter === "romance" ? " active" : ""}" data-contact-filter="romance">Amor</button>
        <button type="button" class="phone-seg-btn${filter === "school" ? " active" : ""}" data-contact-filter="school">Escola</button>
        <button type="button" class="phone-seg-btn${filter === "work" ? " active" : ""}" data-contact-filter="work">Trab.</button>
      </div>
      <div class="phone-app-body phone-list-body">
        ${rowsHtml}
      </div>
    </div>
  `;
}

/* =========================================
   APP 4: INSTASTAR (REDES SOCIAIS & FAMA)
========================================= */

function renderPhoneInstaStarHTML(player) {
  const sm = typeof ensureSocialMediaState === "function" ? ensureSocialMediaState() : null;
  if (!sm) return "";

  if (player.age < 13) {
    return `
      <div class="phone-app-shell">
        ${phoneAppHeaderHTML("InstaStar", "home")}
        <div class="phone-app-body">
          <div class="phone-card">
            <strong>📸 InstaStar (13+)</strong>
            <p class="phone-muted-sm">Precisas de ter pelo menos 13 anos para criar o teu perfil público e começar a ganhar seguidores.</p>
          </div>
        </div>
      </div>
    `;
  }

  if (!sm.active) {
    return `
      <div class="phone-app-shell">
        ${phoneAppHeaderHTML("InstaStar", "home")}
        <div class="phone-app-body">
          <div class="phone-card" style="text-align:center;">
            <div style="font-size:2.2rem; margin-bottom:6px;">📸</div>
            <strong>Cria a tua conta InstaStar</strong>
            <p class="phone-muted-sm" style="margin:6px 0 12px;">Partilha carros exóticos, casas, treinos e viagens, ganha seguidores e fecha patrocínios pagos!</p>
            <button type="button" class="phone-os-btn primary" onclick="createSocialMediaAccount()">✨ Criar Perfil Público</button>
          </div>
        </div>
      </div>
    `;
  }

  const postsHtml = (SOCIAL_MEDIA_POST_TYPES || []).map(pt => `
    <button type="button" class="phone-os-btn" style="text-align:left;" ${sm.postedThisPeriod ? "disabled" : ""} onclick="publishSocialPost('${pt.id}')">
      <strong>${escapeHTML(pt.label)}</strong>
      <small style="display:block; opacity:0.75; font-weight:400;">${escapeHTML(pt.desc)}</small>
    </button>
  `).join("");

  const sponsorsHtml = (SOCIAL_MEDIA_SPONSORS || []).map(sp => {
    const unlocked = sm.followers >= sp.minFollowers;
    return `
      <div class="phone-kv-card">
        <div style="min-width:0; flex:1;">
          <strong>${escapeHTML(sp.name)} · +${money(sp.payout)}</strong>
          <small>Mín. ${sp.minFollowers.toLocaleString("pt-PT")} seg.</small>
        </div>
        <button type="button" class="phone-tiny-btn primary" ${!unlocked || sm.sponsoredThisPeriod || sm.scandalActive ? "disabled" : ""} onclick="acceptSocialSponsor('${sp.id}')">${unlocked ? "Aceitar" : "🔒"}</button>
      </div>
    `;
  }).join("");

  const feedHtml = (sm.recentPosts || []).length > 0
    ? sm.recentPosts.slice(0, 6).map(p => `<div class="phone-feed-item">${escapeHTML(p.text)} <small>${p.age}a</small></div>`).join("")
    : `<div class="phone-empty">Sem publicações ainda.</div>`;

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("InstaStar", "home")}
      <div class="phone-app-body">
        <div class="phone-insta-profile">
          <div class="phone-insta-avatar">${renderAvatarImgHTML(player, false, player.name)}</div>
          <div class="phone-insta-metrics">
            <div><strong>${sm.postsCount}</strong><span>Posts</span></div>
            <div><strong>${sm.followers.toLocaleString("pt-PT")}</strong><span>Seguidores</span></div>
            <div><strong>${Math.round(sm.fame)}%</strong><span>Fama</span></div>
          </div>
        </div>
        <div class="phone-insta-handle">${escapeHTML(sm.handle)} ${sm.verified ? "☑️" : ""}</div>

        ${sm.scandalActive ? `
          <div class="phone-alert-danger">
            <strong>🔥 Polémica Ativa</strong>
            <p>Os patrocínios estão suspensos até publicares um pedido de desculpas.</p>
            <button type="button" class="phone-os-btn danger" style="margin-top:6px;" onclick="apologizeForScandal()">🎙️ Pedir Desculpas</button>
          </div>
        ` : ""}

        <div class="phone-section-label">Publicar ${sm.postedThisPeriod ? "(Já publicaste neste período)" : ""}</div>
        <div class="phone-action-stack">${postsHtml}</div>

        <div class="phone-section-label">Patrocínios & Marcas</div>
        <div class="phone-action-stack">${sponsorsHtml}</div>

        <div class="phone-section-label">Feed Recente</div>
        <div class="phone-action-stack">${feedHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 5: FAÍSCA · ENCONTROS (18+)
========================================= */

function renderPhoneSparkHTML(player, ph) {
  if (player.age < 18) {
    return `
      <div class="phone-app-shell">
        ${phoneAppHeaderHTML("Faísca", "home")}
        <div class="phone-app-body">
          <div class="phone-card" style="text-align:center;">
            <div style="font-size:2rem;">💘</div>
            <strong>App Faísca (18+)</strong>
            <p class="phone-muted-sm">Disponível apenas a partir dos 18 anos.</p>
          </div>
        </div>
      </div>
    `;
  }

  const sp = ph.spark;
  if (!sp.selectedSex) {
    sp.selectedSex = typeof getCompatibleRomanceSex === "function" ? getCompatibleRomanceSex(player) : "Feminino";
  }
  if (!sp.candidate && typeof buildSparkProfile === "function") {
    sp.candidate = buildSparkProfile(sp.selectedSex);
    sp.stage = "swipe";
  }
  const cand = sp.candidate;

  let contentHtml = "";
  if (sp.stage === "miss") {
    contentHtml = `
      <div class="phone-spark-card">
        <div class="phone-spark-avatar">${renderAvatarImgHTML(cand, false, cand.name)}</div>
        <strong>Sem correspondência</strong>
        <p class="phone-muted-sm">${escapeHTML(cand.name)} não devolveu o interesse desta vez.</p>
        <button type="button" class="phone-os-btn primary" id="phoneSparkNextBtn">➡️ Ver Próximo Perfil</button>
      </div>
    `;
  } else if (sp.stage === "match") {
    contentHtml = `
      <div class="phone-spark-card">
        <div class="phone-spark-avatar match">${renderAvatarImgHTML(cand, false, cand.name)}</div>
        <strong style="color:#16a34a;">💘 Deu Match!</strong>
        <p class="phone-muted-sm">Tu e <strong>${escapeHTML(cand.name)} ${escapeHTML(cand.surname)}</strong> (${cand.age}a) têm interesse mútuo!</p>
        <div class="phone-action-stack" style="margin-top:10px;">
          <button type="button" class="phone-os-btn primary" id="phoneSparkMessageMatchBtn">💬 Enviar Mensagem Agora</button>
          <button type="button" class="phone-os-btn" id="phoneSparkIntimateBtn">💋 Marcar Encontro Íntimo</button>
          <button type="button" class="phone-os-btn" id="phoneSparkAddFriendBtn">🤝 Adicionar aos Amigos</button>
          <button type="button" class="phone-os-btn" id="phoneSparkNextBtn">➡️ Continuar na Faísca</button>
        </div>
      </div>
    `;
  } else {
    contentHtml = `
      <div class="phone-filter-strip" style="margin-bottom:8px;">
        <button type="button" class="phone-seg-btn${sp.selectedSex === "Masculino" ? " active" : ""}" data-phone-spark-sex="Masculino">👨 Masculino</button>
        <button type="button" class="phone-seg-btn${sp.selectedSex === "Feminino" ? " active" : ""}" data-phone-spark-sex="Feminino">👩 Feminino</button>
      </div>
      <div class="phone-spark-card">
        <div class="phone-spark-avatar">${renderAvatarImgHTML(cand, false, cand.name)}</div>
        <h4>${escapeHTML(cand.name)} ${escapeHTML(cand.surname)}, ${cand.age}</h4>
        <small class="phone-muted-xs">📍 ${escapeHTML(player.city)} · ${escapeHTML(cand.sex)}</small>
        <p class="phone-spark-bio">"${escapeHTML(cand.bio)}"</p>
        <div class="phone-spark-btns">
          <button type="button" class="phone-spark-pass" id="phoneSparkPassBtn">✕ Passar</button>
          <button type="button" class="phone-spark-like" id="phoneSparkLikeBtn">💚 Gosto</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Faísca · Encontros", "home")}
      <div class="phone-app-body">
        ${contentHtml}
      </div>
    </div>
  `;
}

/* =========================================
   APP 6: BANCO MOBILE
========================================= */

function renderPhoneBankHTML(player) {
  const bankName = player.bankAccount ? player.bankAccount.bankName : "Sem conta bancária";
  const history = (game.financeHistory || []).slice(0, 14);
  const histHtml = history.length === 0
    ? `<div class="phone-empty">Sem movimentos registados.</div>`
    : history.map(h => `
      <div class="phone-feed-item">
        <span>${escapeHTML(h.message)}</span>
        <small>${h.age}a</small>
      </div>
    `).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Banco Mobile", "home")}
      <div class="phone-app-body">
        <div class="phone-bank-card">
          <div class="phone-bank-top">
            <span>${escapeHTML(bankName)}</span>
            <strong>VISA</strong>
          </div>
          <div class="phone-bank-balance">${money(player.bank)}</div>
          <div class="phone-bank-bottom">
            <span>${escapeHTML(player.name)} ${escapeHTML(player.surname)}</span>
            <span>Dívida: ${money(player.debt)}</span>
          </div>
        </div>

        <div class="phone-action-stack" style="margin-top:10px;">
          <button type="button" class="phone-os-btn primary" id="phoneOpenFullBankBtn">🏦 Abrir Gestão Bancária Completa</button>
        </div>

        <div class="phone-section-label">Últimos Movimentos</div>
        <div class="phone-action-stack">${histHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 6B: EMPRESAS & NOTIFICAÇÕES PUSH
========================================= */

function getPhoneBusinessAlerts() {
  const businesses = game?.businesses || [];
  let pendingClaims = 0;
  let waitingBuyers = 0;
  let lowCashCount = 0;
  let totalTreasury = 0;

  businesses.forEach(b => {
    const t = typeof ensureBusinessTreasury === "function" ? ensureBusinessTreasury(b) : (Number(b.treasury) || 0);
    totalTreasury += t;
    if (t < 2000) lowCashCount++;
    const ops = b.ops;
    if (ops) {
      pendingClaims += (ops.pendingClaims || []).length;
      waitingBuyers += (ops.buyersQueue || []).length;
    }
  });

  const totalUrgent = pendingClaims + lowCashCount;
  let headline = "";
  let subline = "";
  if (pendingClaims > 0) {
    headline = `${pendingClaims} reclamação(ões) de garantia pendente(s)`;
    subline = waitingBuyers > 0 ? `E ${waitingBuyers} cliente(s) à espera nas tuas empresas` : "Toca para resolver agora pelo telemóvel";
  } else if (lowCashCount > 0) {
    headline = `Tesouraria baixa em ${lowCashCount} empresa(s)`;
    subline = "Injeta capital para a equipa continuar a operar";
  } else if (waitingBuyers > 0) {
    headline = `${waitingBuyers} cliente(s) interessado(s) à espera`;
    subline = "Aprova vendas rapidamente na app Empresas";
  }

  return { pendingClaims, waitingBuyers, lowCashCount, totalUrgent, totalTreasury, headline, subline };
}

function renderPhoneBusinessHTML(player) {
  const businesses = game?.businesses || [];
  const alerts = getPhoneBusinessAlerts();

  if (businesses.length === 0) {
    return `
      <div class="phone-app-shell">
        ${phoneAppHeaderHTML("Empresas", "home")}
        <div class="phone-app-body">
          <div class="phone-empty">
            Ainda não tens nenhuma empresa.<br>
            Abre o separador <strong>Carreira → Empresas</strong> para criar o teu primeiro negócio!
          </div>
          <button type="button" class="phone-os-btn primary" id="phoneOpenCareerBizBtn" style="margin-top:10px;">💼 Ir para Empresas</button>
        </div>
      </div>
    `;
  }

  const cardsHtml = businesses.map(b => {
    const ops = typeof ensureBusinessInteractiveState === "function" ? ensureBusinessInteractiveState(b) : (b.ops || { inventory: [], buyersQueue: [], pendingClaims: [], starRating: 4.4 });
    const treasury = typeof ensureBusinessTreasury === "function" ? ensureBusinessTreasury(b) : (Number(b.treasury) || 0);
    const claims = ops.pendingClaims || [];
    const buyers = ops.buyersQueue || [];
    const brCount = Array.isArray(b.branches) ? b.branches.length : 0;
    const frCount = Number(b.franchises) || 0;

    const claimsRows = claims.slice(0, 2).map(c => {
      const effCost = b.hasInsurance ? Math.round(c.repairCost * 0.35) : c.repairCost;
      return `
        <div class="phone-biz-mini-row urgent">
          <div style="min-width:0; flex:1;">
            <strong>⚠️ ${escapeHTML(c.customerName)}</strong>
            <div style="opacity:0.8;">${escapeHTML(c.itemLabel)} · -${money(effCost)}</div>
          </div>
          <div style="display:flex; gap:4px;">
            <button type="button" class="primary-btn" style="padding:4px 7px; font-size:0.68rem;" data-phone-claim-honor="${b.id}::${c.id}">Honrar</button>
            <button type="button" class="danger-btn" style="padding:4px 7px; font-size:0.68rem;" data-phone-claim-refuse="${b.id}::${c.id}">Recusar</button>
          </div>
        </div>
      `;
    }).join("");

    const sectorCfg = typeof getBusinessSectorConfig === "function" ? getBusinessSectorConfig(b.typeId) : null;
    const isServiceSector = sectorCfg?.mode === "service";
    const invLabel = sectorCfg?.shortLabel || (b.typeId === "dealership" ? "Parque" : "Stock");
    const invCount = isServiceSector ? ops.inventory.filter(it => it.active !== false).length : ops.inventory.length;

    const buyerRows = buyers.slice(0, 2).map(by => `
      <div class="phone-biz-mini-row">
        <div style="min-width:0; flex:1;">
          <strong>🤝 ${escapeHTML(by.name)}</strong>
          <div style="opacity:0.8;">${escapeHTML(by.targetLabel || "Proposta")} · ${money(by.offerTotal || 0)}</div>
        </div>
        <button type="button" class="primary-btn" style="padding:4px 8px; font-size:0.7rem;" data-phone-buyer-sell="${b.id}::${by.id}">✅ Fechar</button>
      </div>
    `).join("");

    return `
      <div class="phone-biz-card">
        <div class="phone-biz-header">
          <div style="min-width:0;">
            <strong style="font-size:0.84rem;">${escapeHTML(b.name)}</strong>
            <div style="font-size:0.7rem; opacity:0.78;">★ ${(Number(ops.starRating) || 4.4).toFixed(1)} · ${escapeHTML(invLabel)} ${invCount}${brCount > 0 ? ` · 🏬${brCount}` : ""}${frCount > 0 ? ` · 🌐${frCount}` : ""}${b.hasInsurance ? " · 🛡️" : ""}</div>
          </div>
          <strong class="${treasury < 2000 ? "delta-neg" : "delta-pos"}" style="font-size:0.8rem; white-space:nowrap;">${money(treasury)}</strong>
        </div>
        ${claimsRows}
        ${buyerRows}
        ${claims.length === 0 && buyers.length === 0 ? `<div style="font-size:0.72rem; opacity:0.72;">Tudo calmo neste momento.</div>` : ""}
        <div class="phone-biz-actions">
          <button type="button" class="secondary-btn" data-phone-biz-inject="${b.id}">➕ +5k€ Caixa</button>
          <button type="button" class="primary-btn" data-phone-biz-open="${b.id}">⚙️ Abrir Gestão</button>
        </div>
      </div>
    `;
  }).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Empresas", "home")}
      <div class="phone-app-body">
        <div class="phone-bank-card" style="background: linear-gradient(135deg, #0f172a 0%, #1d4ed8 100%);">
          <div class="phone-bank-top">
            <span>Tesouraria Global</span>
            <strong>${businesses.length} emp.</strong>
          </div>
          <div class="phone-bank-balance">${money(alerts.totalTreasury)}</div>
          <div class="phone-bank-bottom">
            <span>🤝 ${alerts.waitingBuyers} clientes</span>
            <span>⚠️ ${alerts.pendingClaims} garantias</span>
          </div>
        </div>
        <div class="phone-action-stack" style="margin-top:10px; gap:8px;">
          ${cardsHtml}
        </div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 7: BOLSA & CRIPTO
========================================= */

function renderPhoneInvestHTML(player) {
  const invState = typeof ensureInvestmentsState === "function" ? ensureInvestmentsState() : game.investments;
  const invVal = typeof getTotalInvestmentsValue === "function" ? getTotalInvestmentsValue() : 0;
  const rentedCount = (game.properties || []).filter(p => p.status === "rented_out").length;
  const landCount = (game.landPlots || []).length;
  const assetsMap = invState?.assets || {};
  const catalog = typeof getAllInvestmentCatalogEntries === "function" ? getAllInvestmentCatalogEntries() : [];
  const activePositions = Object.entries(assetsMap)
    .filter(([, st]) => st && (Number(st.ownedUnits) || 0) > 0.0001)
    .map(([id, st]) => {
      const meta = catalog.find(a => a.id === id);
      const units = Number(st.ownedUnits) || 0;
      const price = Number(st.price) || meta?.basePrice || 0;
      const val = Math.round(units * price);
      const avg = Number(st.avgBuyPrice) || price;
      const pct = avg > 0 ? Math.round(((price - avg) / avg) * 100) : 0;
      return { id, meta, units, val, pct };
    })
    .sort((a, b) => b.val - a.val);

  const posHtml = activePositions.length === 0
    ? `<div class="phone-empty">Sem posições ativas em Ações, Cripto ou NFTs.</div>`
    : activePositions.slice(0, 10).map(pos => {
        const sign = pos.pct >= 0 ? "+" : "";
        const toneColor = pos.pct >= 0 ? "#16a34a" : "#dc2626";
        const unitsTxt = pos.units >= 10 ? pos.units.toFixed(1) : pos.units.toFixed(3);
        return `
          <div class="phone-kv-card">
            <div style="min-width:0; flex:1;">
              <strong>${pos.meta?.icon ? `${pos.meta.icon} ` : ""}${escapeHTML(pos.meta?.name || pos.id)}</strong>
              <small>${unitsTxt} un. · <span style="color:${toneColor}; font-weight:600;">${sign}${pos.pct}%</span></small>
            </div>
            <strong>${money(pos.val)}</strong>
          </div>
        `;
      }).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Bolsa & Cripto", "home")}
      <div class="phone-app-body">
        <div class="phone-card">
          <div class="phone-kv-row"><span>Carteira Financeira</span><strong>${money(invVal)}</strong></div>
          <div class="phone-kv-row"><span>Imóveis a Arrendar</span><strong>${rentedCount}</strong></div>
          <div class="phone-kv-row"><span>Terrenos</span><strong>${landCount}</strong></div>
          <div class="phone-kv-row"><span>Património Total</span><strong>${money(getTotalWealth())}</strong></div>
        </div>
        <button type="button" class="phone-os-btn primary" style="margin:8px 0;" id="phoneOpenFullInvestBtn">📈 Negociar no Mercado Completo</button>
        <div class="phone-section-label">As Tuas Posições (${activePositions.length})</div>
        <div class="phone-action-stack">${posHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 8: NOTÍCIAS (STARNEWS)
========================================= */

function renderPhoneNewsHTML(player) {
  const news = (game.localNews || []).slice(0, 18);
  const wEvent = game.worldMarketEvent;
  const itemsHtml = news.length === 0
    ? `<div class="phone-empty">Sem notícias locais ainda.</div>`
    : news.map(n => `
      <div class="phone-news-card">
        <div class="phone-news-meta">${escapeHTML(n.category)} · ${n.year || game.year}</div>
        <div class="phone-news-title">${escapeHTML(n.title)}</div>
      </div>
    `).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML(`StarNews · ${player.city}`, "home")}
      <div class="phone-app-body">
        ${wEvent ? `
          <div class="phone-card" style="margin-bottom:8px;">
            <strong>🌍 Mercado Global: ${escapeHTML(wEvent.title || wEvent.label || "Tendência em curso")}</strong>
            <small class="phone-muted-xs" style="display:block; margin-top:2px;">${wEvent.monthsLeft ? `Impacto ativo · ~${wEvent.monthsLeft} ${wEvent.monthsLeft === 1 ? "mês restante" : "meses restantes"}` : escapeHTML(wEvent.desc || "")}</small>
          </div>
        ` : ""}
        <div class="phone-action-stack">${itemsHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 9: CÂMARA & GALERIA
========================================= */

function renderPhoneCameraHTML(player, ph) {
  const hasCar = (game.vehicles || []).length > 0;
  const hasPet = (game.pets || []).length > 0;
  const hasHouse = (game.properties || []).length > 0;
  const gal = ph.gallery || [];

  const galHtml = gal.length === 0
    ? `<div class="phone-empty">A tua galeria está vazia. Tira a primeira foto acima!</div>`
    : `<div class="phone-gallery-grid">` + gal.slice(0, 12).map(p => `
      <div class="phone-gallery-item">
        <div class="phone-gallery-thumb">
          ${p.usePlayerAvatar ? renderAvatarImgHTML(player, false, player.name) : `<span>${p.icon}</span>`}
        </div>
        <small>${escapeHTML(p.label)} · ${p.age}a</small>
      </div>
    `).join("") + `</div>`;

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Câmara & Galeria", "home")}
      <div class="phone-app-body">
        <div class="phone-camera-viewfinder">
          <div class="phone-camera-preview">${renderAvatarImgHTML(player, false, player.name)}</div>
          <small>📍 ${escapeHTML(player.city)}, ${escapeHTML(player.country)} · ${game.year}</small>
        </div>
        <div class="phone-action-stack" style="margin:8px 0;">
          <button type="button" class="phone-os-btn primary" data-take-photo="selfie">🤳 Tirar Selfie</button>
          <button type="button" class="phone-os-btn" data-take-photo="city">🌆 Fotografar ${escapeHTML(player.city)}</button>
          ${hasCar ? `<button type="button" class="phone-os-btn" data-take-photo="car">🚗 Fotografar ${escapeHTML(game.vehicles[0].name)}</button>` : ""}
          ${hasHouse ? `<button type="button" class="phone-os-btn" data-take-photo="house">🏡 Fotografar ${escapeHTML(game.properties[0].title)}</button>` : ""}
          ${hasPet ? `<button type="button" class="phone-os-btn" data-take-photo="pet">🐾 Fotografar ${escapeHTML(game.pets[0].name)}</button>` : ""}
        </div>
        <div class="phone-section-label">Galeria (${gal.length})</div>
        ${galHtml}
      </div>
    </div>
  `;
}

/* =========================================
   APP 10: NOTAS PESSOAIS
========================================= */

function renderPhoneNotesHTML(ph) {
  const notes = ph.notes || [];
  const listHtml = notes.length === 0
    ? `<div class="phone-empty">Ainda sem notas. Guarda objetivos, ideias ou lembretes aqui.</div>`
    : notes.map(n => `
      <div class="phone-note-card">
        <div style="flex:1; min-width:0;">
          <strong>${escapeHTML(n.text)}</strong>
          <small>${n.age} anos · ${n.year}</small>
        </div>
        <button type="button" class="phone-tiny-btn danger" data-del-note="${escapeHTML(n.id)}">✕</button>
      </div>
    `).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Notas", "home")}
      <div class="phone-app-body">
        <div class="phone-compose-row" style="margin-bottom:10px;">
          <input type="text" id="phoneNoteInput" maxlength="120" placeholder="Escrever nova nota...">
          <button type="button" class="phone-send-btn" id="phoneAddNoteBtn">+</button>
        </div>
        <div class="phone-action-stack">${listHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   APP 11: CALCULADORA FUNCIONAL
========================================= */

function renderPhoneCalculatorHTML(ph) {
  const disp = ph.calc?.display ?? "0";
  const keys = [
    ["C", "fn"], ["±", "fn"], ["%", "fn"], ["÷", "op"],
    ["7", "num"], ["8", "num"], ["9", "num"], ["×", "op"],
    ["4", "num"], ["5", "num"], ["6", "num"], ["−", "op"],
    ["1", "num"], ["2", "num"], ["3", "num"], ["+", "op"],
    ["0", "num wide"], [".", "num"], ["=", "op"]
  ];
  return `
    <div class="phone-app-shell phone-calc-shell">
      ${phoneAppHeaderHTML("Calculadora", "home")}
      <div class="phone-calc-screen" id="phoneCalcDisplay">${escapeHTML(String(disp))}</div>
      <div class="phone-calc-grid">
        ${keys.map(([k, cls]) => `<button type="button" class="phone-calc-btn ${cls}" data-calc-key="${escapeHTML(k)}">${escapeHTML(k)}</button>`).join("")}
      </div>
    </div>
  `;
}

/* =========================================
   APP 12: DEFINIÇÕES & LOJA DE TELEMÓVEIS
========================================= */

function renderPhoneSettingsHTML(player, ph, currentModel) {
  const wpHtml = (PHONE_WALLPAPERS || []).map(w => `
    <button type="button" class="phone-wp-swatch${w.id === ph.wallpaperId ? " active" : ""}" style="background:${w.css};" data-phone-wp="${w.id}" title="${escapeHTML(w.name)}">
      <span>${escapeHTML(w.name.split(" ")[0])}</span>
    </button>
  `).join("");

  const modelsHtml = (PHONE_MODELS || []).map(m => {
    const owned = ph.ownedModels.includes(m.id);
    const active = ph.modelId === m.id;
    return `
      <div class="phone-kv-card">
        <div style="flex:1; min-width:0;">
          <strong>${escapeHTML(m.name)}</strong>
          <small>${escapeHTML(m.frameLabel)} · ${escapeHTML(m.desc)}</small>
        </div>
        <button type="button" class="phone-tiny-btn${active ? "" : " primary"}" ${active ? "disabled" : ""} data-phone-model="${m.id}">
          ${active ? "Ativo" : owned ? "Usar" : money(m.price)}
        </button>
      </div>
    `;
  }).join("");

  return `
    <div class="phone-app-shell">
      ${phoneAppHeaderHTML("Definições", "home")}
      <div class="phone-app-body">
        <div class="phone-card">
          <div class="phone-kv-row"><span>Modelo Atual</span><strong>${escapeHTML(currentModel.name)}</strong></div>
          <div class="phone-kv-row"><span>Acabamento</span><strong>${escapeHTML(currentModel.frameLabel)}</strong></div>
        </div>

        <div class="phone-section-label">Aparência do Sistema</div>
        <div class="phone-action-stack">
          <button type="button" class="phone-os-btn" id="phoneToggleDarkBtn">${ph.darkMode ? "☀️ Mudar para Modo Claro" : "🌙 Mudar para Modo Escuro"}</button>
          <button type="button" class="phone-os-btn" id="phoneToggleSilentBtn">${ph.silentMode ? "🔔 Desativar Modo Silêncio" : "🔕 Ativar Modo Silêncio"}</button>
        </div>

        <div class="phone-section-label">Fundo do Ecrã</div>
        <div class="phone-wp-grid">${wpHtml}</div>

        <div class="phone-section-label">Loja de Smartphones</div>
        <div class="phone-action-stack">${modelsHtml}</div>
      </div>
    </div>
  `;
}

/* =========================================
   EVENT HANDLERS DO SISTEMA TELEMÓVEL
========================================= */

function executePhoneCall(memberId, isVideo = false, stayInApp = "calls") {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || !player) return;
  if (typeof isPlayerInPrison === "function" && isPlayerInPrison()) { showToast("Indisponível na prisão."); return; }

  ensurePersonStats(member);
  const ph = ensurePhoneState();
  const isBlood = isBloodFamily(member);
  const personCountry = member.country || player.country;
  const isAbroad = personCountry !== player.country;

  const label = isVideo ? "📹 Videochamada" : "📞 Chamada de voz";
  const duration = randomNumber(5, 38);
  appendPhoneHistory(member, { from: "system", type: "system", text: `${label} (${duration} min)` });
  const reply = buildPhoneReply(member, "call");
  appendPhoneHistory(member, { from: "them", type: "text", text: reply });

  const relGain = isVideo ? randomNumber(5, 9) : randomNumber(3, 7);
  const intGain = isBlood ? 0 : (isVideo ? randomNumber(3, 6) : randomNumber(2, 4));
  member.relationship = clamp(member.relationship + relGain);
  member.intimacy = clamp((member.intimacy || 0) + intGain);
  player.happiness = clamp(player.happiness + (isVideo ? 5 : 3));
  syncWorkOrBizPersonToFamily(member);

  ph.recentCalls.unshift({
    memberId: member.id,
    name: `${member.name} ${member.surname}`,
    relation: member.relation,
    isVideo,
    duration,
    age: player.age
  });
  ph.recentCalls = ph.recentCalls.slice(0, 20);

  const gainText = `Amizade +${relGain}%${intGain > 0 ? ` · Intimidade +${intGain}%` : ""}`;
  if (stayInApp === "calls") {
    ph.activeCallCard = {
      memberId: member.id,
      name: `${member.name} ${member.surname}`,
      isVideo,
      duration,
      reply,
      gainText
    };
  }

  addEvent(`Fizeste uma ${isVideo ? "videochamada" : "chamada"} de ${duration} min com ${member.name}${isAbroad ? ` (${personCountry})` : ""}. 📞`, "positive");
  saveGame();
  renderGame();
  showToast(`${label} · ${gainText}`);
}

function handlePhoneCalcPress(key) {
  const ph = ensurePhoneState();
  const c = ph.calc;
  if (key === "C") {
    c.display = "0";
    c.prev = null;
    c.op = null;
    c.resetNext = false;
  } else if (key === "±") {
    const val = parseFloat(c.display);
    if (!isNaN(val)) c.display = String(-val);
  } else if (key === "%") {
    const val = parseFloat(c.display);
    if (!isNaN(val)) c.display = String(Number((val / 100).toPrecision(10)));
  } else if (["+", "−", "×", "÷"].includes(key)) {
    c.prev = parseFloat(c.display);
    c.op = key;
    c.resetNext = true;
  } else if (key === "=") {
    if (c.op !== null && c.prev !== null) {
      const cur = parseFloat(c.display);
      let res = cur;
      if (c.op === "+") res = c.prev + cur;
      else if (c.op === "−") res = c.prev - cur;
      else if (c.op === "×") res = c.prev * cur;
      else if (c.op === "÷") res = cur === 0 ? "Erro" : c.prev / cur;
      c.display = typeof res === "number" ? String(Number(res.toPrecision(10))) : res;
      c.prev = null;
      c.op = null;
      c.resetNext = true;
    }
  } else {
    if (c.resetNext || c.display === "Erro") {
      c.display = key === "." ? "0." : key;
      c.resetNext = false;
    } else if (key === ".") {
      if (!c.display.includes(".")) c.display += ".";
    } else {
      c.display = c.display === "0" ? key : (c.display.length < 12 ? c.display + key : c.display);
    }
  }
  const dispEl = $("phoneCalcDisplay");
  if (dispEl) dispEl.textContent = String(c.display);
}

function bindPhoneOSHandlers() {
  const mount = $("phoneDeviceMount");
  if (!mount || !game) return;
  const ph = ensurePhoneState();
  const player = game.player;

  $("phoneHomeBarBtn")?.addEventListener("click", phoneGoHome);

  mount.querySelectorAll("[data-phone-app]").forEach(btn => {
    btn.onclick = () => {
      ph.activeApp = btn.dataset.phoneApp;
      ph.activeCallCard = null;
      renderPhoneOS();
    };
  });

  mount.querySelectorAll("[data-phone-back]").forEach(btn => {
    btn.onclick = () => {
      ph.activeApp = btn.dataset.phoneBack || "home";
      ph.activeCallCard = null;
      renderPhoneOS();
    };
  });

  // Messages inbox filter & open thread
  mount.querySelectorAll("[data-msg-filter]").forEach(btn => {
    btn.onclick = () => { ph.messagesFilter = btn.dataset.msgFilter; renderPhoneOS(); };
  });

  mount.querySelectorAll("[data-open-chat]").forEach(btn => {
    btn.onclick = () => {
      ph.activeChatMemberId = btn.dataset.openChat;
      ph.activeChatMode = "message";
      ph.activeApp = "chat";
      renderPhoneOS();
    };
  });

  // Calls tab
  mount.querySelectorAll("[data-calls-sub]").forEach(btn => {
    btn.onclick = () => { ph.callsSubTab = btn.dataset.callsSub; renderPhoneOS(); };
  });

  mount.querySelectorAll("[data-call-voice]").forEach(btn => {
    btn.onclick = () => executePhoneCall(btn.dataset.callVoice, false, "calls");
  });

  mount.querySelectorAll("[data-call-video]").forEach(btn => {
    btn.onclick = () => executePhoneCall(btn.dataset.callVideo, true, "calls");
  });

  // Contacts tab
  mount.querySelectorAll("[data-contact-filter]").forEach(btn => {
    btn.onclick = () => { ph.contactsFilter = btn.dataset.contactFilter; renderPhoneOS(); };
  });

  $("phoneContactsSearch")?.addEventListener("input", e => {
    ph.contactsQuery = e.target.value;
    renderPhoneOS();
    const inp = $("phoneContactsSearch");
    if (inp) { inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  });

  // Chat screen bindings
  if (ph.activeApp === "chat") {
    const chatLog = $("phoneOsChatLog");
    if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;

    const member = findPersonById(ph.activeChatMemberId);
    if (member && member.alive) {
      $("phoneOsOpenProfileBtn")?.addEventListener("click", () => {
        if (typeof openFamilyInteractionModal === "function") openFamilyInteractionModal(member.id);
      });

      mount.querySelectorAll("[data-os-chat-mode]").forEach(btn => {
        btn.onclick = () => { ph.activeChatMode = btn.dataset.osChatMode; renderPhoneOS(); };
      });

      mount.querySelectorAll("[data-os-intent]").forEach(btn => {
        btn.onclick = () => {
          member.phoneContext ??= { activeIntent: "casual", suggestSeed: 0, pendingTopic: null };
          member.phoneContext.activeIntent = btn.dataset.osIntent;
          member.phoneContext.pendingTopic = null;
          saveGame();
          renderPhoneOS();
        };
      });

      $("phoneOsRefreshSuggestBtn")?.addEventListener("click", () => {
        member.phoneContext ??= { activeIntent: "casual", suggestSeed: 0, pendingTopic: null };
        if (member.phoneContext.pendingTopic) {
          member.phoneContext.pendingTopic = null;
        } else {
          member.phoneContext.suggestSeed = (Number(member.phoneContext.suggestSeed) || 0) + 3;
        }
        saveGame();
        renderPhoneOS();
      });

      const sendOsMsg = (text, forcedIntent = null) => {
        const clean = (text || "").trim();
        if (!clean) return;
        const intentToUse = forcedIntent || classifyTypedMessageIntent(clean, member);
        appendPhoneHistory(member, { from: "me", type: "text", text: clean });
        const outcome = processPhoneMessageOutcome(member, intentToUse, clean);
        appendPhoneHistory(member, { from: "them", type: "text", text: outcome.reply });
        syncWorkOrBizPersonToFamily(member);
        addEvent(`Enviaste uma mensagem para ${member.name} (${member.relation}). 💬`, outcome.relDelta < 0 ? "negative" : "positive");
        saveGame();
        renderGame();
        showToast(outcome.toastNote);
      };

      $("phoneOsSendBtn")?.addEventListener("click", () => sendOsMsg($("phoneOsMsgInput")?.value || "", null));
      $("phoneOsMsgInput")?.addEventListener("keydown", e => {
        if (e.key === "Enter") { e.preventDefault(); sendOsMsg($("phoneOsMsgInput")?.value || "", null); }
      });

      const activeIntent = member.phoneContext?.activeIntent || "casual";
      mount.querySelectorAll("[data-os-quick-msg]").forEach(btn => {
        btn.onclick = () => sendOsMsg(btn.dataset.osQuickMsg, activeIntent);
      });

      mount.querySelectorAll("[data-os-photo]").forEach(btn => {
        btn.onclick = () => {
          const kind = btn.dataset.osPhoto;
          const isBlood = isBloodFamily(member);
          const isTeacher = isTeacherPerson(member);
          const isRomantic = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation);
          const meta = {
            selfie: { icon: "🤳", label: "Selfie", text: "Olha como estou hoje!", usePlayerAvatar: true },
            city: { icon: "🌆", label: `Vista de ${player.city}`, text: `Tirei esta foto em ${player.city}!`, usePlayerAvatar: false },
            food: { icon: "☕", label: "Café & Refeição", text: "A aproveitar uma pausa por aqui!", usePlayerAvatar: false },
            spicy: { icon: "🔥", label: "Foto Ousada", text: "Só para os teus olhos 😉", usePlayerAvatar: false }
          }[kind];
          if (!meta) return;

          appendPhoneHistory(member, {
            from: "me", type: "photo", text: meta.text,
            photo: { icon: meta.icon, label: meta.label, usePlayerAvatar: meta.usePlayerAvatar }
          });
          const reply = buildPhoneReply(member, "photo", kind);
          appendPhoneHistory(member, { from: "them", type: "text", text: reply });

          if (kind === "spicy" && (((isTeacher || isBossPerson(member)) && member.intimacy < 60) || (!isRomantic && (member.romanticInterest || 0) < 40))) {
            member.relationship = clamp(member.relationship - 5);
            member.romanticInterest = clamp((member.romanticInterest || 0) - 6);
            member.phoneContext.mood = "annoyed";
            showToast(`${member.name} não gostou da foto ousada (-5% amizade)`);
          } else {
            const gain = kind === "spicy" ? randomNumber(5, 8) : randomNumber(3, 6);
            member.relationship = clamp(member.relationship + gain);
            member.intimacy = clamp((member.intimacy || 0) + (kind === "spicy" ? 5 : 2));
            if (kind === "spicy" && !isBlood) {
              member.romanticInterest = clamp((member.romanticInterest || 0) + randomNumber(6, 11));
              member.phoneContext.mood = "flirty";
            }
            player.happiness = clamp(player.happiness + 3);
            showToast(`Foto enviada · Amizade +${gain}%`);
          }
          syncWorkOrBizPersonToFamily(member);
          addEvent(`Enviaste uma foto (${meta.label}) para ${member.name}. 📸`, "positive");
          saveGame();
          renderGame();
        };
      });

      $("phoneOsVoiceCallBtn")?.addEventListener("click", () => executePhoneCall(member.id, false, "chat"));
      $("phoneOsVideoCallBtn")?.addEventListener("click", () => executePhoneCall(member.id, true, "chat"));
    }
  }

  // Faísca dating bindings
  mount.querySelectorAll("[data-phone-spark-sex]").forEach(btn => {
    btn.onclick = () => {
      ph.spark.selectedSex = btn.dataset.phoneSparkSex;
      ph.spark.candidate = buildSparkProfile(ph.spark.selectedSex);
      ph.spark.stage = "swipe";
      renderPhoneOS();
    };
  });

  $("phoneSparkPassBtn")?.addEventListener("click", () => {
    ph.spark.candidate = buildSparkProfile(ph.spark.selectedSex);
    ph.spark.stage = "swipe";
    renderPhoneOS();
  });

  $("phoneSparkLikeBtn")?.addEventListener("click", () => {
    const matchChance = clamp(0.62 + ((player.happiness - 50) * 0.002) + ((player.health - 50) * 0.001), 0.45, 0.85);
    ph.spark.stage = Math.random() <= matchChance ? "match" : "miss";
    renderPhoneOS();
  });

  $("phoneSparkNextBtn")?.addEventListener("click", () => {
    ph.spark.candidate = buildSparkProfile(ph.spark.selectedSex);
    ph.spark.stage = "swipe";
    renderPhoneOS();
  });

  $("phoneSparkIntimateBtn")?.addEventListener("click", () => {
    if (ph.spark.candidate && typeof openIntimacyProtectionModal === "function") {
      openIntimacyProtectionModal(ph.spark.candidate, { isCasual: true });
    }
  });

  const addSparkCandidateToFriends = () => {
    const cand = ph.spark.candidate;
    if (!cand) return null;
    let existing = findPersonById(cand.id);
    if (!existing) {
      existing = createFamilyMember({
        id: cand.id,
        name: cand.name,
        surname: cand.surname,
        relation: "Amigo/a",
        age: cand.age,
        sex: cand.sex,
        maritalStatus: "Solteiro/a",
        relationship: randomNumber(58, 76),
        romanticInterest: randomNumber(42, 68),
        avatarCustom: cand.avatarCustom
      });
      game.family.push(existing);
      addEvent(`Deu match na Faísca com ${cand.name} ${cand.surname} e adicionaste aos Contactos! 💘`, "positive");
    }
    ph.spark.candidate = buildSparkProfile(ph.spark.selectedSex);
    ph.spark.stage = "swipe";
    saveGame();
    renderGame();
    return existing;
  };

  $("phoneSparkAddFriendBtn")?.addEventListener("click", () => {
    const added = addSparkCandidateToFriends();
    if (added) showToast(`${added.name} adicionado/a aos Contactos!`);
  });

  $("phoneSparkMessageMatchBtn")?.addEventListener("click", () => {
    const added = addSparkCandidateToFriends();
    if (added) {
      openPhoneChatForPerson(added.id, "message");
    }
  });

  // Bank & Invest deep links
  $("phoneOpenFullBankBtn")?.addEventListener("click", () => {
    if (typeof showTab === "function") showTab("patrimonyTab");
    if (typeof openPatrimonySub === "function") openPatrimonySub("subBank");
  });

  $("phoneOpenFullInvestBtn")?.addEventListener("click", () => {
    if (typeof showTab === "function") showTab("patrimonyTab");
    if (typeof openPatrimonySub === "function") openPatrimonySub("subInvestments");
  });

  // Camera
  mount.querySelectorAll("[data-take-photo]").forEach(btn => {
    btn.onclick = () => {
      const kind = btn.dataset.takePhoto;
      const itemMap = {
        selfie: { icon: "🤳", label: "Selfie", usePlayerAvatar: true },
        city: { icon: "🌆", label: player.city, usePlayerAvatar: false },
        car: { icon: "🚗", label: game.vehicles?.[0]?.name || "Carro", usePlayerAvatar: false },
        house: { icon: "🏡", label: game.properties?.[0]?.title || "Casa", usePlayerAvatar: false },
        pet: { icon: "🐾", label: game.pets?.[0]?.name || "Animal", usePlayerAvatar: false }
      };
      const meta = itemMap[kind];
      if (!meta) return;
      ph.gallery.unshift({ id: createId("photo"), ...meta, age: player.age, year: game.year });
      ph.gallery = ph.gallery.slice(0, 24);
      const model = (PHONE_MODELS || []).find(m => m.id === ph.modelId);
      if (model && model.fameBonus > 0 && typeof grantSocialFame === "function") {
        grantSocialFame(Math.max(1, Math.floor(model.fameBonus / 2)));
      }
      player.happiness = clamp(player.happiness + 1);
      saveGame();
      renderPhoneOS();
      showToast(`📸 Foto guardada na Galeria!`);
    };
  });

  // Notes
  const saveNote = () => {
    const inp = $("phoneNoteInput");
    const txt = (inp?.value || "").trim();
    if (!txt) return;
    ph.notes.unshift({ id: createId("note"), text: txt, age: player.age, year: game.year });
    ph.notes = ph.notes.slice(0, 30);
    saveGame();
    renderPhoneOS();
    showToast("📝 Nota guardada!");
  };
  $("phoneAddNoteBtn")?.addEventListener("click", saveNote);
  $("phoneNoteInput")?.addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); saveNote(); }
  });
  mount.querySelectorAll("[data-del-note]").forEach(btn => {
    btn.onclick = () => {
      ph.notes = ph.notes.filter(n => n.id !== btn.dataset.delNote);
      saveGame();
      renderPhoneOS();
    };
  });

  // Calculator
  mount.querySelectorAll("[data-calc-key]").forEach(btn => {
    btn.onclick = () => handlePhoneCalcPress(btn.dataset.calcKey);
  });

  // Settings
  $("phoneToggleDarkBtn")?.addEventListener("click", () => {
    ph.darkMode = !ph.darkMode;
    saveGame();
    renderPhoneOS();
  });

  $("phoneToggleSilentBtn")?.addEventListener("click", () => {
    ph.silentMode = !ph.silentMode;
    saveGame();
    renderPhoneOS();
    showToast(ph.silentMode ? "🔕 Modo silêncio ativado" : "🔔 Som restaurado");
  });

  mount.querySelectorAll("[data-phone-wp]").forEach(btn => {
    btn.onclick = () => {
      ph.wallpaperId = btn.dataset.phoneWp;
      saveGame();
      renderPhoneOS();
      showToast("Fundo do ecrã atualizado!");
    };
  });

  mount.querySelectorAll("[data-phone-model]").forEach(btn => {
    btn.onclick = () => {
      const model = (PHONE_MODELS || []).find(m => m.id === btn.dataset.phoneModel);
      if (!model) return;
      if (ph.ownedModels.includes(model.id)) {
        ph.modelId = model.id;
        saveGame();
        renderPhoneOS();
        showToast(`A usar ${model.name}!`);
        return;
      }
      if (player.bank < model.price) {
        showToast(`Precisas de ${money(model.price)} para comprar ${model.name}.`);
        return;
      }
      player.bank -= model.price;
      ph.ownedModels.push(model.id);
      ph.modelId = model.id;
      player.happiness = clamp(player.happiness + 8);
      if (model.fameBonus > 0 && typeof grantSocialFame === "function") grantSocialFame(model.fameBonus);
      addFinanceEvent(`Compra de telemóvel (${model.name}): -${money(model.price)}.`);
      addEvent(`📱 Compraste o novo ${model.name} (${model.frameLabel})!`, "positive");
      saveGame();
      renderGame();
      showToast(`📱 Compraste ${model.name}!`);
    };
  });

  // App Empresas (Notificações & Gestão Rápida pelo Telemóvel)
  $("phoneOpenCareerBizBtn")?.addEventListener("click", () => {
    showTab("careerTab");
    if (typeof openCareerSub === "function") openCareerSub("subBusiness");
  });

  mount.querySelectorAll("[data-phone-claim-honor]").forEach(btn => {
    btn.onclick = () => {
      const [bizId, claimId] = String(btn.dataset.phoneClaimHonor || "").split("::");
      if (bizId && claimId && typeof resolveBusinessWarrantyClaim === "function") {
        resolveBusinessWarrantyClaim(bizId, claimId, "honor");
      }
    };
  });

  mount.querySelectorAll("[data-phone-claim-refuse]").forEach(btn => {
    btn.onclick = () => {
      const [bizId, claimId] = String(btn.dataset.phoneClaimRefuse || "").split("::");
      if (bizId && claimId && typeof resolveBusinessWarrantyClaim === "function") {
        resolveBusinessWarrantyClaim(bizId, claimId, "refuse");
      }
    };
  });

  mount.querySelectorAll("[data-phone-buyer-sell]").forEach(btn => {
    btn.onclick = () => {
      const [bizId, buyerId] = String(btn.dataset.phoneBuyerSell || "").split("::");
      if (bizId && buyerId && typeof acceptBusinessBuyerOffer === "function") {
        acceptBusinessBuyerOffer(bizId, buyerId);
      }
    };
  });

  mount.querySelectorAll("[data-phone-biz-inject]").forEach(btn => {
    btn.onclick = () => {
      const bizId = btn.dataset.phoneBizInject;
      if (bizId && typeof transferBusinessTreasury === "function") {
        transferBusinessTreasury(bizId, "inject", 5000);
      }
    };
  });

  mount.querySelectorAll("[data-phone-biz-open]").forEach(btn => {
    btn.onclick = () => {
      const bizId = btn.dataset.phoneBizOpen;
      if (bizId && typeof openBusinessConsole === "function") {
        openBusinessConsole(bizId);
      }
    };
  });
}
