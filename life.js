"use strict";

/* =========================================
   STARLIFE · VIDA — escola, carreira, família, relações, atividades, saúde, morte e avançar ano
========================================= */

function getCurrentEducationStage(age) {
  return educationStages.find(stage => age >= stage.start && age <= stage.end) || null;
}

function initializeEducation(player) {
  player.intelligence ??= randomNumber(35, 85);
  player.schoolGrade ??= 12;
  player.education ??= "Sem escolaridade";
  player.educationLevel ??= 0;
  player.degreeArea ??= null;
  player.degreeLevelsByArea ??= {};
  player.universityCourse ??= null;
  player.universityArea ??= null;
  player.universityDegreeLevel ??= 3;
  player.universityProgress ??= 0;
  player.completedDegrees ??= [];

  // Compatibilidade com saves antigos que já tinham curso concluído sem degreeArea
  if (!player.degreeArea && player.educationLevel >= 3 && typeof player.education === "string") {
    const matched = universityCourses.find(c =>
      player.education.includes(c.name) ||
      player.education.includes(c.masterName) ||
      player.education.includes(c.phdName)
    );
    if (matched) {
      player.degreeArea = matched.area;
      player.degreeLevelsByArea[matched.area] = Math.max(
        Number(player.degreeLevelsByArea[matched.area]) || 0,
        Number(player.educationLevel) || 3
      );
    }
  } else if (player.degreeArea && player.educationLevel >= 3) {
    player.degreeLevelsByArea[player.degreeArea] = Math.max(
      Number(player.degreeLevelsByArea[player.degreeArea]) || 0,
      Number(player.educationLevel) || 3
    );
  }

  player.studiedThisYear ??= false;
  player.workedHardThisYear ??= false;
  player.askedRaiseThisYear ??= false;
  player.jobPerformance ??= 50;
  player.retired ??= false;
  player.careerId ??= null;
  player.careerArea ??= null;
  player.careerRank ??= 0;
  player.employer ??= "";
  player.careerExperience ??= {};
  player.yearsInCurrentJob ??= 0;
  player.didLifestyleActionThisYear ??= false;
  player.gymTrainedThisYear ??= false;
  player.socialHappinessCountThisYear ??= 0;
  player.orientation ??= "Heterossexual";
  player.metPersonThisYear ??= false;
  player.hadChildThisYear ??= false;
  player.pendingPregnancy ??= null;
  player.didCasualThisYear ??= false;
  player.didLoverThisYear ??= false;
  player.hasHealthInsurance ??= false;
  player.prisonYears ??= 0;
  player.criminalRecord ??= false;
  player.cleanYears ??= 0;
  player.jackpotWon ??= false;
}

function getCourseByArea(area) {
  return universityCourses.find(c => c.area === area) || null;
}

function getAreaDegreeLevel(player, area) {
  if (!player || !area) return 0;
  const fromMap = Number(player.degreeLevelsByArea?.[area]) || 0;
  if (fromMap > 0) return fromMap;
  if (player.degreeArea === area) return Number(player.educationLevel) || 0;
  return 0;
}

function getExperienceInArea(area) {
  if (!game?.player?.careerExperience) return 0;
  return Number(game.player.careerExperience[area]) || 0;
}

function getCareerAvgCountrySalary(career, rankIndex = 0, eduLevel = 2) {
  if (!career) return 0;
  const countryFactor = getCountrySalaryFactor();
  const rankMult = career.ranks?.[rankIndex]?.mult || 1.0;
  const eduBonus = career.category === "professional"
    ? (eduLevel >= 5 ? 1.28 : eduLevel === 4 ? 1.15 : 1.0)
    : (eduLevel >= 3 ? 1.08 : 1.0);
  return Math.max(4000, Math.round((career.baseSalary * countryFactor * rankMult * eduBonus) / 100) * 100);
}

function pickRandomCompanyForArea(area, city) {
  const pool = CAREER_COMPANIES[area] || CAREER_COMPANIES.retalho;
  const base = randomFrom(pool);
  const roll = Math.random();
  if (roll < 0.25 && city) return `${base} · ${city}`;
  if (roll < 0.42 && ["direito", "gestao", "arquitetura"].includes(area)) {
    return `${randomFrom(sampleSurnames)} & ${base}`;
  }
  return base;
}

function generateYearlyCareerOffers() {
  if (!game || !game.player) return;
  const player = game.player;
  const city = player.city || "Lisboa";
  const offers = [];

  CAREER_CATALOG.forEach(career => {
    const areaPool = [...(CAREER_COMPANIES[career.area] || CAREER_COMPANIES.retalho)];
    const exp = getExperienceInArea(career.area);
    const startRank = exp >= 7 ? 2 : exp >= 3 ? 1 : 0;

    for (let i = 0; i < 2; i++) {
      let companyName = pickRandomCompanyForArea(career.area, city);
      if (areaPool.length > 0) {
        const pickIdx = randomNumber(0, areaPool.length - 1);
        const rawName = areaPool.splice(pickIdx, 1)[0];
        companyName = Math.random() < 0.28 ? `${rawName} (${city})` : rawName;
      }
      const variance = 0.94 + Math.random() * 0.14;
      const relevantEdu = career.category === "professional"
        ? Math.max(career.minEdu, getAreaDegreeLevel(player, career.requiredArea))
        : (player.educationLevel ?? 0);
      const avgSalary = getCareerAvgCountrySalary(career, startRank, relevantEdu);
      const offeredSalary = Math.round((avgSalary * variance) / 100) * 100;

      offers.push({
        id: createId("offer"),
        careerId: career.id,
        category: career.category,
        area: career.area,
        company: companyName,
        city,
        rankIndex: startRank,
        avgSalary,
        offeredSalary,
        closedThisYear: false
      });
    }
  });

  game.careerOffers = offers;
}

function processSchoolYear() {
  const player = game.player;
  const stage = getCurrentEducationStage(player.age);
  if (!stage || player.age > 17) return;
  const base = (player.intelligence / 100) * 12 + 6;
  player.schoolGrade = clamp(Math.round(base + randomNumber(-2, 2)), 5, 20);
  if (player.age === 14) { player.education = "Ensino básico"; player.educationLevel = 1; }
  if (player.age === 17) { player.education = "Ensino secundário"; player.educationLevel = 2; }
}

function studyHarder() {
  const player = game.player;
  if (player.studiedThisYear) { showToast("Já estudaste bastante este ano."); return; }
  player.studiedThisYear = true;
  player.intelligence = clamp(player.intelligence + 2);
  player.schoolGrade = clamp(player.schoolGrade + 1, 0, 20);
  addEvent("Estudaste com afinco. 📖");
  saveGame();
  renderGame();
}

function workHarder() {
  const player = game.player;
  if (!player.job || player.retired) { showToast("Precisas de um emprego ativo."); return; }
  if (player.workedHardThisYear) { showToast("Já deste o teu melhor este ano no trabalho."); return; }
  player.workedHardThisYear = true;
  player.jobPerformance = clamp((player.jobPerformance ?? 50) + randomNumber(10, 18));
  player.happiness = clamp(player.happiness - 2);
  addEvent(`Trabalhaste arduamente como ${player.job}${player.employer ? ` na ${player.employer}` : ""}. 💪`, "positive");
  showToast("Desempenho profissional aumentou!");
  saveGame();
  renderGame();
}

function applyPromotionOrRaise(isRequested = false) {
  const player = game.player;
  const career = CAREER_CATALOG.find(c => c.id === player.careerId)
    || CAREER_CATALOG.find(c => c.ranks.some(r => r.title === player.job));

  if (career) {
    let currentRank = Number(player.careerRank);
    if (!Number.isFinite(currentRank)) {
      const idx = career.ranks.findIndex(r => r.title === player.job);
      currentRank = idx >= 0 ? idx : 0;
    }

    if (currentRank < career.ranks.length - 1) {
      const nextRank = currentRank + 1;
      const nextRankObj = career.ranks[nextRank];
      const relevantEdu = career.category === "professional"
        ? Math.max(career.minEdu, getAreaDegreeLevel(player, career.requiredArea))
        : (player.educationLevel ?? 2);
      const marketTarget = getCareerAvgCountrySalary(career, nextRank, relevantEdu);
      const minBumpSalary = Math.round((player.salary * 1.18) / 100) * 100;
      const newSalary = Math.max(minBumpSalary, marketTarget);

      player.careerId = career.id;
      player.careerArea = career.area;
      player.careerRank = nextRank;
      player.job = nextRankObj.title;
      player.salary = newSalary;
      player.jobPerformance = 58;
      addEvent(`🎉 Foste promovido/a a ${player.job}${player.employer ? ` (${player.employer})` : ""}! Novo salário: ${money(player.salary)}/ano.`, "positive");
      if (isRequested) showToast(`Promoção aprovada: ${player.job}!`);
      return true;
    }

    const meritRate = 1 + (randomNumber(7, 13) / 100);
    player.salary = Math.round((player.salary * meritRate) / 100) * 100;
    player.jobPerformance = 60;
    addEvent(`📈 Recebeste um aumento salarial de mérito! Novo salário: ${money(player.salary)}/ano.`, "positive");
    if (isRequested) showToast(`Aumento aprovado: ${money(player.salary)}/ano!`);
    return true;
  }

  // Fallback para empregos de saves antigos
  player.salary = Math.round((player.salary * 1.12) / 100) * 100;
  player.jobPerformance = 58;
  addEvent(`📈 Recebeste um aumento salarial! Novo salário: ${money(player.salary)}/ano.`, "positive");
  if (isRequested) showToast(`Aumento aprovado: ${money(player.salary)}/ano!`);
  return true;
}

function requestPromotionOrRaise() {
  const player = game.player;
  if (!player.job || player.retired) { showToast("Precisas de estar empregado/a."); return; }
  if (player.askedRaiseThisYear) { showToast("Já pediste uma revisão salarial este ano."); return; }
  player.askedRaiseThisYear = true;

  const perf = player.jobPerformance ?? 50;
  const years = player.yearsInCurrentJob ?? 0;
  const chance = clamp((perf - 45) * 0.014 + Math.min(0.25, years * 0.05), 0.1, 0.88);

  if (perf >= 62 && Math.random() < chance) {
    applyPromotionOrRaise(true);
  } else {
    player.jobPerformance = clamp(perf - 4);
    addEvent(`Pediste aumento na ${player.employer || "empresa"}, mas a chefia pediu mais resultados primeiro.`, "neutral");
    showToast("Pedido recusado. Melhora o desempenho este ano!");
  }
  saveGame();
  renderGame();
}

function quitCurrentJob() {
  const player = game.player;
  if (!player.job || player.retired) return;
  openConfirmModal({
    title: "🚪 Demitir-se",
    message: `Queres mesmo deixar o cargo de ${player.job}${player.employer ? ` na ${player.employer}` : ""}?`,
    confirmText: "Sim, Demitir-me",
    confirmClass: "danger-btn",
    onConfirm: () => {
      addEvent(`Demitiste-te do cargo de ${player.job}${player.employer ? ` (${player.employer})` : ""}.`, "neutral");
      player.job = "";
      player.salary = 0;
      player.careerId = null;
      player.careerArea = null;
      player.careerRank = 0;
      player.employer = "";
      player.yearsInCurrentJob = 0;
      saveGame();
      renderGame();
      showToast("Demissão apresentada.");
    }
  });
}

function processCareerYear() {
  const player = game.player;
  if (!player.job || player.retired) return;

  // Regista experiência anual na área atual
  const expArea = player.careerArea || "retalho";
  player.careerExperience ??= {};
  player.careerExperience[expArea] = (Number(player.careerExperience[expArea]) || 0) + 1;
  player.yearsInCurrentJob = (Number(player.yearsInCurrentJob) || 0) + 1;

  // Reforma automática aos 67 anos
  if (player.age >= 67) {
    const pension = Math.max(6000, Math.round(player.salary * 0.65));
    player.retired = true;
    player.job = "Reformado/a";
    player.employer = "";
    player.salary = pension;
    addEvent(`Reformaste-te aos 67 anos! Pensão anual: ${money(pension)}. 🧓`, "positive");
    return;
  }

  // Chance anual de promoção / aumento baseada no desempenho
  const perf = player.jobPerformance ?? 50;
  if (perf >= 72 && Math.random() < 0.42) {
    applyPromotionOrRaise(false);
  } else {
    player.jobPerformance = clamp(perf - 3);
  }
}

function enrollUniversity(area, targetLevel = 3) {
  const player = game.player;
  const course = getCourseByArea(area);
  if (!course) return;
  if (player.age < 18 || player.educationLevel < 2) { showToast("Precisas do ensino secundário."); return; }
  if (player.universityCourse) { showToast("Já estás a frequentar um curso superior."); return; }

  const areaLevel = getAreaDegreeLevel(player, course.area);
  if (targetLevel === 3 && areaLevel >= 3) {
    showToast(`Já concluíste a Licenciatura em ${course.name}. Podes avançar para Mestrado ou Doutoramento!`);
    return;
  }
  if (targetLevel === 4 && areaLevel < 3) {
    showToast(`Precisas primeiro da Licenciatura em ${course.name}.`);
    return;
  }
  if (targetLevel === 4 && areaLevel >= 4) {
    showToast(`Já concluíste o Mestrado em ${course.masterName}.`);
    return;
  }
  if (targetLevel === 5 && areaLevel < 4) {
    showToast(`Precisas primeiro do Mestrado em ${course.masterName}.`);
    return;
  }
  if (targetLevel === 5 && areaLevel >= 5) {
    showToast(`Já atingiste o Doutoramento em ${course.phdName}.`);
    return;
  }

  const cost = targetLevel === 5 ? course.phdCost : targetLevel === 4 ? course.masterCost : course.cost;
  const label = targetLevel === 5
    ? `Doutoramento em ${course.phdName}`
    : targetLevel === 4
      ? `Mestrado em ${course.masterName}`
      : `Licenciatura em ${course.name}`;

  if (player.bank < cost) { showToast(`Precisas de ${money(cost)} para pagar o 1.º ano de propinas.`); return; }

  player.bank -= cost;
  player.universityCourse = label;
  player.universityArea = course.area;
  player.universityDegreeLevel = targetLevel;
  player.universityProgress = 0;
  addFinanceEvent(`Propinas (${label}): -${money(cost)}.`);
  addEvent(`Matriculaste-te em ${label}! 🎓`, "positive");
  saveGame();
  renderGame();
}

function processFurtherEducation() {
  const player = game.player;
  if (!player.universityCourse) return;
  const course = getCourseByArea(player.universityArea)
    || universityCourses.find(c => player.universityCourse.includes(c.name));
  const targetLevel = Number(player.universityDegreeLevel) || 3;
  const duration = targetLevel === 5
    ? (course?.phdDuration || 3)
    : targetLevel === 4
      ? (course?.masterDuration || 2)
      : (course?.duration || 4);
  const cost = targetLevel === 5
    ? (course?.phdCost || 3800)
    : targetLevel === 4
      ? (course?.masterCost || 3000)
      : (course?.cost || 2500);

  player.universityProgress++;

  if (player.universityProgress >= duration) {
    player.education = player.universityCourse;
    player.educationLevel = Math.max(player.educationLevel || 0, targetLevel);
    player.degreeLevelsByArea ??= {};
    if (course) {
      player.degreeArea = course.area;
      player.degreeLevelsByArea[course.area] = Math.max(
        Number(player.degreeLevelsByArea[course.area]) || 0,
        targetLevel
      );
    }
    player.completedDegrees ??= [];
    if (!player.completedDegrees.includes(player.education)) {
      player.completedDegrees.push(player.education);
    }

    // Se já trabalha na área, ganha bónus salarial pela nova qualificação
    if (player.job && !player.retired && course && player.careerArea === course.area && targetLevel >= 4) {
      player.salary = Math.round((player.salary * 1.15) / 100) * 100;
      addEvent(`📈 A tua formação (${player.education}) valeu-te um aumento salarial para ${money(player.salary)}/ano!`, "positive");
    }

    const finishedTitle = player.universityCourse;
    player.universityCourse = null;
    player.universityArea = null;
    player.universityDegreeLevel = 3;
    player.universityProgress = 0;

    addEvent(`🎓 Concluíste ${finishedTitle}! Já podes candidatar-te a carreiras desta área no Mercado de Trabalho.`, "positive");
    generateYearlyCareerOffers();
  } else {
    player.bank -= cost;
    addFinanceEvent(`Propinas (${player.universityCourse}): -${money(cost)}.`);
  }
}

function renderSchoolAndUniversitySubmenu() {
  const player = game.player;
  const container = $("schoolSectionContainer");
  if (!container) return;
  const stage = getCurrentEducationStage(player.age);

  let html = `
    <div class="panel" style="margin-top: 6px;">
      <h3>📚 Estatísticas Escolares</h3>
      <div class="info-row"><span>Etapa atual</span><strong>${escapeHTML(stage?.name || player.education)}</strong></div>
      <div class="info-row"><span>Média</span><strong>${player.schoolGrade}/20</strong></div>
      <div class="info-row"><span>Inteligência</span><strong>${player.intelligence}%</strong></div>
    </div>
  `;

  if (player.age >= 6 && player.age <= 18) {
    html += `<div class="panel"><h3>Atividades de Estudante</h3><button class="primary-btn full-width" id="studyBtn" ${player.studiedThisYear ? "disabled" : ""}>${player.studiedThisYear ? "📖 Já estudaste este ano" : "📖 Estudar Mais"}</button></div>`;
  }

  if (player.age >= 18 && player.educationLevel >= 2) {
    const activeCourse = getCourseByArea(player.universityArea);
    const activeDuration = player.universityCourse
      ? (player.universityDegreeLevel === 5 ? (activeCourse?.phdDuration || 3) : player.universityDegreeLevel === 4 ? (activeCourse?.masterDuration || 2) : (activeCourse?.duration || 4))
      : 0;

    html += `<div class="panel"><h3>🏛️ Ensino Superior & Pós-Graduação</h3>`;

    if (player.universityCourse) {
      html += `<div class="event-item positive" style="margin-bottom: 10px;">🎓 A frequentar: <strong>${escapeHTML(player.universityCourse)}</strong> (${player.universityProgress}/${activeDuration} anos)</div>`;
    } else if (player.degreeArea) {
      const ownCourse = getCourseByArea(player.degreeArea);
      const ownAreaLevel = getAreaDegreeLevel(player, player.degreeArea);
      if (ownCourse && ownAreaLevel === 3) {
        html += `
          <div style="margin-bottom: 12px; padding: 12px; background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 12px;">
            <strong style="display:block; margin-bottom: 4px;">🎓 Próximo Nível: Mestrado</strong>
            <div style="font-size: 0.9rem; font-weight: 600;">Mestrado em ${escapeHTML(ownCourse.masterName)}</div>
            <small class="muted">${money(ownCourse.masterCost)}/ano · ${ownCourse.masterDuration} anos · Desbloqueia cargos sénior e salários mais altos</small>
            <button type="button" class="primary-btn full-width" style="margin-top: 8px;" data-uni-area="${ownCourse.area}" data-uni-level="4">Inscrever em Mestrado</button>
          </div>
        `;
      } else if (ownCourse && ownAreaLevel === 4) {
        html += `
          <div style="margin-bottom: 12px; padding: 12px; background: #f5f3ff; border: 1px solid #ddd6fe; border-radius: 12px;">
            <strong style="display:block; margin-bottom: 4px;">🏛️ Grau Máximo: Doutoramento</strong>
            <div style="font-size: 0.9rem; font-weight: 600;">Doutoramento em ${escapeHTML(ownCourse.phdName)}</div>
            <small class="muted">${money(ownCourse.phdCost)}/ano · ${ownCourse.phdDuration} anos · Desbloqueia investigação, cátedra e direção executiva</small>
            <button type="button" class="primary-btn full-width" style="margin-top: 8px;" data-uni-area="${ownCourse.area}" data-uni-level="5">Inscrever em Doutoramento</button>
          </div>
        `;
      } else if (ownAreaLevel >= 5) {
        html += `<div class="event-item positive" style="margin-bottom: 10px;">🏅 Atingiste o grau académico máximo (${escapeHTML(player.education)})!</div>`;
      }
    }

    html += `<p class="muted" style="margin-bottom: 6px;">${player.degreeArea ? "Licenciaturas & outras áreas:" : "Escolhe a tua Licenciatura:"}</p>`;
    html += universityCourses.map(c => {
      const lvl = getAreaDegreeLevel(player, c.area);
      let actionHtml = "";
      if (!player.universityCourse) {
        if (lvl === 0) {
          actionHtml = `<button type="button" class="small-btn full-width" data-uni-area="${c.area}" data-uni-level="3">Inscrever em Licenciatura</button>`;
        } else if (lvl === 3) {
          actionHtml = `<button type="button" class="small-btn full-width" data-uni-area="${c.area}" data-uni-level="4">🎓 Avançar para Mestrado (${money(c.masterCost)}/ano)</button>`;
        } else if (lvl === 4) {
          actionHtml = `<button type="button" class="small-btn full-width" data-uni-area="${c.area}" data-uni-level="5">🏛️ Avançar para Doutoramento (${money(c.phdCost)}/ano)</button>`;
        } else {
          actionHtml = `<div style="font-size:0.78rem; font-weight:700; color:var(--success-color);">🏅 Doutoramento concluído</div>`;
        }
      }
      return `
        <div style="margin-top: 8px; padding: 10px; background: var(--bg-color); border: 1px solid var(--border-color); border-radius: 10px;">
          <strong>${escapeHTML(c.name)} ${lvl >= 3 ? "✅" : ""}</strong>
          <small style="display:block; color: var(--text-muted); margin: 2px 0 6px;">${escapeHTML(c.desc)} · Lic: ${money(c.cost)}/ano (${c.duration}a)</small>
          ${actionHtml}
        </div>
      `;
    }).join("");

    html += `</div>`;
  }

  container.innerHTML = html;
  if ($("studyBtn")) $("studyBtn").onclick = studyHarder;
  container.querySelectorAll("[data-uni-area]").forEach(b => {
    b.onclick = () => enrollUniversity(b.dataset.uniArea, Number(b.dataset.uniLevel) || 3);
  });
}

function getInterviewPromptForCareer(career) {
  const area = career.area;
  const bank = {
    medicina: {
      q: "Um paciente chega às urgências com sintomas graves e equipa reduzida. Como reages?",
      opts: [
        { text: "Faço triagem rápida baseada em protocolos clínicos e coordeno a equipa.", score: 18 },
        { text: "Peço exames gerais primeiro e aguardo confirmação.", score: 8 },
        { text: "Passo o caso a outro colega para evitar responsabilidade.", score: -14 }
      ]
    },
    direito: {
      q: "O cliente exige uma estratégia arriscada que roça o limite legal. O que respondes?",
      opts: [
        { text: "Explico os riscos jurídicos e apresento alternativas sólidas dentro da lei.", score: 18 },
        { text: "Digo que vou analisar o código antes de prometer qualquer coisa.", score: 9 },
        { text: "Aceito tudo desde que os honorários sejam pagos à frente.", score: -15 }
      ]
    },
    tecnologia: {
      q: "O sistema principal sofreu uma falha crítica em produção antes de um lançamento. Qual é o teu plano?",
      opts: [
        { text: "Reverto o deploy, isolo a causa nos logs e implemento testes preventivos.", score: 18 },
        { text: "Reinicio o servidor e monitorizo se o erro volta a ocorrer.", score: 7 },
        { text: "Culpo a equipa anterior pela arquitetura do sistema.", score: -15 }
      ]
    },
    engenharia: {
      q: "Detetas um desvio estrutural numa obra a duas semanas da entrega. O que fazes?",
      opts: [
        { text: "Paro a frente crítica, recalculo cargas e proponho reforço técnico imediato.", score: 18 },
        { text: "Aviso por email e sigo o cronograma para não atrasar.", score: 6 },
        { text: "Ignoro porque ainda está dentro da margem visual.", score: -16 }
      ]
    },
    gestao: {
      q: "Os custos operacionais subiram 15% este trimestre e a margem está a cair. Como atuas?",
      opts: [
        { text: "Audito centros de custo, renegocio contratos-chave e priorizo linhas rentáveis.", score: 18 },
        { text: "Corto benefícios gerais de toda a equipa de forma imediata.", score: 6 },
        { text: "Espero pelo próximo trimestre para ver se recupera sozinho.", score: -14 }
      ]
    },
    psicologia: {
      q: "Um caso complexo mostra estagnação após várias sessões. Como reorientas o acompanhamento?",
      opts: [
        { text: "Revejo objetivos em conjunto, aplico nova abordagem baseada em evidência e avalio contexto.", score: 18 },
        { text: "Repito os mesmos exercícios até haver resposta.", score: 7 },
        { text: "Encerro o acompanhamento sem encaminhamento.", score: -15 }
      ]
    },
    arquitetura: {
      q: "O cliente quer reduzir o orçamento em 30% sem perder identidade espacial. Qual é a tua solução?",
      opts: [
        { text: "Otimizo materiais locais, simplifico vãos mantendo luz natural e funcionalidade.", score: 18 },
        { text: "Corto apenas acabamentos exteriores à última hora.", score: 8 },
        { text: "Entrego exatamente o mesmo projeto e deixo derrapar na obra.", score: -14 }
      ]
    },
    enfermagem: {
      q: "Durante um turno agitado notas alteração súbita nos sinais vitais de um doente. O que fazes?",
      opts: [
        { text: "Estabilizo de imediato, registo parâmetros e aciono a equipa médica com prioridade.", score: 18 },
        { text: "Volto a medir passado meia hora para confirmar.", score: 6 },
        { text: "Deixo nota apenas para o turno seguinte.", score: -16 }
      ]
    },
    comunicacao: {
      q: "Uma crise mediática negativa acaba de rebentar nas redes sociais da marca. Como respondes?",
      opts: [
        { text: "Publico nota transparente com factos, plano de correção e porta-voz alinhado.", score: 18 },
        { text: "Apago os comentários críticos e evito declarações.", score: 5 },
        { text: "Respondo de forma irónica para gerar polémica.", score: -15 }
      ]
    },
    educacao: {
      q: "Uma turma apresenta desmotivação e disparidade grande de aprendizagem. Como intervéns?",
      opts: [
        { text: "Diferencio estratégias pedagógicas, crio metas claras e acompanho alunos em dificuldade.", score: 18 },
        { text: "Mantenho o ritmo padrão e aumento o volume de testes.", score: 7 },
        { text: "Reduzo as exigências ao mínimo para evitar reprovações.", score: -14 }
      ]
    }
  };
  return bank[area] || {
    q: `Porque acreditas ser a pessoa certa para liderar resultados em ${career.ranks[0].title}?`,
    opts: [
      { text: "Combino preparação sólida, foco em metas e trabalho em equipa consistente.", score: 16 },
      { text: "Tenho disponibilidade total e aprendo rapidamente as rotinas.", score: 9 },
      { text: "Procuro apenas um salário estável sem grandes pressões.", score: -12 }
    ]
  };
}

function finalizeCareerHire(career, rankIndex, company, finalSalary) {
  const player = game.player;
  player.retired = false;
  player.careerId = career.id;
  player.careerArea = career.area;
  player.careerRank = rankIndex;
  player.job = career.ranks[rankIndex]?.title || career.ranks[0].title;
  player.employer = company;
  player.salary = finalSalary;
  player.jobPerformance = 58;
  player.yearsInCurrentJob = 0;
  player.workedHardThisYear = false;
  player.askedRaiseThisYear = false;

  addEvent(`🤝 Foste contratado/a como ${player.job} na ${company} com salário de ${money(finalSalary)}/ano!`, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
  showToast(`Contratado/a na ${company}!`);
}

function openJobInterviewModal(offerId) {
  if (!game) return;
  const player = game.player;
  const offer = (game.careerOffers || []).find(o => o.id === offerId);
  const career = CAREER_CATALOG.find(c => c.id === offer?.careerId);
  if (!offer || !career) return;

  if (player.prisonYears > 0) { showToast("Não podes ir a entrevistas enquanto estás na prisão."); return; }
  if (player.age < 16) { showToast("Precisas de ter pelo menos 16 anos."); return; }
  if (offer.closedThisYear) { showToast("Esta empresa já encerrou o teu processo este ano."); return; }

  const eduLvl = player.educationLevel ?? 0;
  const areaEduLvl = career.category === "professional"
    ? getAreaDegreeLevel(player, career.requiredArea)
    : eduLvl;

  if (career.category === "professional") {
    if (areaEduLvl < 3) {
      const reqCourse = getCourseByArea(career.requiredArea);
      showToast(`Esta carreira exige formação em ${reqCourse?.name || career.requiredArea}.`);
      return;
    }
    if (areaEduLvl < career.minEdu) {
      showToast(`Exige ${career.minEdu === 5 ? "Doutoramento" : "Mestrado"} na área.`);
      return;
    }
  } else if (eduLvl < career.minEdu) {
    showToast("Não tens a escolaridade mínima exigida para esta vaga.");
    return;
  }

  if (player.criminalRecord && career.minEdu >= 2) {
    showToast("Candidatura recusada automaticamente devido ao registo criminal.");
    return;
  }

  const expYears = getExperienceInArea(career.area);
  const rankTitle = career.ranks[offer.rankIndex]?.title || career.ranks[0].title;
  const prompt = getInterviewPromptForCareer(career);
  const shuffledOpts = [...prompt.opts].sort(() => Math.random() - 0.5);

  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Entrevista de Emprego">
      <h3>🎙️ Entrevista · ${escapeHTML(offer.company)}</h3>
      <p class="muted" style="margin-bottom: 10px;">${escapeHTML(rankTitle)} · 📍 ${escapeHTML(offer.city)} · Experiência na área: <strong>${expYears} ${expYears === 1 ? "ano" : "anos"}</strong></p>
      <div class="event-item" style="margin-bottom: 12px;">"${escapeHTML(prompt.q)}"</div>
      <div class="button-list" id="interviewChoices">
        ${shuffledOpts.map((opt, idx) => `
          <button type="button" class="secondary-btn full-width" style="text-align: left;" data-int-idx="${idx}">${escapeHTML(opt.text)}</button>
        `).join("")}
      </div>
      <button type="button" class="small-btn full-width" style="margin-top: 10px;" onclick="closeCustomModal()">Desistir</button>
    </div>
  `;
  modal.classList.remove("hidden");

  $("interviewChoices")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-int-idx]");
    if (!btn) return;
    const picked = shuffledOpts[Number(btn.dataset.intIdx)];
    const baseScore = 62 + Math.round((player.intelligence - 50) * 0.25) + Math.min(18, expYears * 3);
    const interviewScore = clamp(baseScore + (picked?.score || 0), 20, 100);

    if (interviewScore < 50) {
      offer.closedThisYear = true;
      addEvent(`❌ A entrevista na ${offer.company} (${rankTitle}) não correu bem e não avançaste.`, "negative");
      saveGame();
      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <h3>❌ Entrevista Não Superada</h3>
          <p class="muted" style="margin: 10px 0;">A equipa da <strong>${escapeHTML(offer.company)}</strong> considerou que a tua resposta não correspondeu ao esperado para ${escapeHTML(rankTitle)}.</p>
          <button type="button" class="primary-btn full-width" onclick="closeCustomModal()">Fechar</button>
        </div>
      `;
      return;
    }

    openSalaryNegotiationStep(offer, career, rankTitle, expYears, interviewScore);
  });
}

function openSalaryNegotiationStep(offer, career, rankTitle, expYears, interviewScore) {
  const player = game.player;
  const modal = $("customModal");
  if (!modal) return;

  const initialOffer = offer.offeredSalary;
  const maxSlider = Math.round((initialOffer * 1.55) / 100) * 100;
  const stepVal = Math.max(100, Math.round((initialOffer * 0.02) / 100) * 100);

  // Teto realista da empresa: cresce claramente com a experiência na área, grau académico na área e prestação na entrevista
  const areaEdu = career.category === "professional"
    ? getAreaDegreeLevel(player, career.requiredArea)
    : (player.educationLevel ?? 0);
  const expMargin = Math.min(0.30, expYears * 0.038);
  const eduMargin = areaEdu >= 5 ? 0.10 : areaEdu === 4 ? 0.05 : 0;
  const intMargin = interviewScore >= 85 ? 0.07 : interviewScore >= 72 ? 0.03 : 0;
  const maxAcceptable = Math.round((initialOffer * (1.07 + expMargin + eduMargin + intMargin)) / 100) * 100;

  let askedSalary = Math.round((initialOffer * 1.08) / 100) * 100;

  const renderNegotiationUI = () => {
    const ratio = askedSalary / initialOffer;
    const safeLimit = 1.07 + Math.min(0.18, expYears * 0.025);
    const stretchLimit = 1.18 + Math.min(0.28, expYears * 0.038);

    let riskHtml = `<span style="color: var(--success-color); font-weight: 700;">🟢 Realista para a tua experiência (${expYears} anos)</span>`;
    if (ratio > stretchLimit) {
      riskHtml = `<span style="color: var(--danger-color); font-weight: 700;">🔴 Muito acima da tua experiência (${expYears} anos) — risco de recusa</span>`;
    } else if (ratio > safeLimit) {
      riskHtml = `<span style="color: #d97706; font-weight: 700;">🟡 Negociação exigente — depende da entrevista</span>`;
    }

    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Negociação Salarial">
        <h3>🤝 Proposta & Negociação</h3>
        <p class="muted" style="margin-bottom: 10px;"><strong>${escapeHTML(offer.company)}</strong> aprovou a tua entrevista para <strong>${escapeHTML(rankTitle)}</strong>!</p>

        <div class="panel" style="padding: 12px; margin-bottom: 12px; background: var(--bg-color);">
          <div class="info-row"><span>País / Média de Mercado</span><strong>${escapeHTML(player.country)} · ${money(offer.avgSalary)}/ano</strong></div>
          <div class="info-row"><span>A tua experiência na área</span><strong>${expYears} ${expYears === 1 ? "ano" : "anos"}</strong></div>
          <div class="info-row"><span>Proposta inicial</span><strong style="color: var(--accent-color);">${money(initialOffer)}/ano</strong></div>
        </div>

        <label style="display:block; font-size: 0.85rem; font-weight: 700; margin-bottom: 6px;">
          Contraproposta salarial: <span id="negAskedLabel" style="color: var(--accent-color);">${money(askedSalary)}/ano</span>
        </label>
        <input type="range" id="negSalarySlider" min="${initialOffer}" max="${maxSlider}" step="${stepVal}" value="${askedSalary}" style="width: 100%; margin-bottom: 8px;">
        <div id="negRiskHint" style="font-size: 0.82rem; margin-bottom: 12px;">${riskHtml}</div>

        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="negCounterBtn">🤝 Propor ${money(askedSalary)}/ano</button>
          <button type="button" class="secondary-btn full-width" id="negAcceptBaseBtn">✅ Aceitar Proposta Inicial (${money(initialOffer)})</button>
          <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Recusar Vaga</button>
        </div>
      </div>
    `;

    const slider = $("negSalarySlider");
    const counterBtn = $("negCounterBtn");
    const labelEl = $("negAskedLabel");
    const riskEl = $("negRiskHint");

    slider?.addEventListener("input", () => {
      askedSalary = Number(slider.value);
      if (labelEl) labelEl.textContent = `${money(askedSalary)}/ano`;
      if (counterBtn) counterBtn.textContent = `🤝 Propor ${money(askedSalary)}/ano`;
      const curRatio = askedSalary / initialOffer;
      if (riskEl) {
        if (curRatio > stretchLimit) {
          riskEl.innerHTML = `<span style="color: var(--danger-color); font-weight: 700;">🔴 Muito acima da tua experiência (${expYears} anos) — risco de recusa</span>`;
        } else if (curRatio > safeLimit) {
          riskEl.innerHTML = `<span style="color: #d97706; font-weight: 700;">🟡 Negociação exigente — depende da entrevista</span>`;
        } else {
          riskEl.innerHTML = `<span style="color: var(--success-color); font-weight: 700;">🟢 Realista para a tua experiência (${expYears} anos)</span>`;
        }
      }
    });

    $("negAcceptBaseBtn")?.addEventListener("click", () => {
      finalizeCareerHire(career, offer.rankIndex, offer.company, initialOffer);
    });

    counterBtn?.addEventListener("click", () => {
      if (askedSalary <= maxAcceptable) {
        finalizeCareerHire(career, offer.rankIndex, offer.company, askedSalary);
        return;
      }

      if (askedSalary <= maxAcceptable * 1.15) {
        const compromise = Math.round(((initialOffer + maxAcceptable) / 2) / 100) * 100;
        modal.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <h3>💬 Contraproposta da Empresa</h3>
            <p class="muted" style="margin: 10px 0;">A <strong>${escapeHTML(offer.company)}</strong> não conseguiu chegar aos ${money(askedSalary)} para a tua experiência atual (${expYears} anos), mas subiu a oferta para <strong>${money(compromise)}/ano</strong>.</p>
            <div class="modal-buttons">
              <button type="button" class="primary-btn full-width" id="acceptCompromiseBtn">✅ Aceitar ${money(compromise)}/ano</button>
              <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Recusar Oferta</button>
            </div>
          </div>
        `;
        $("acceptCompromiseBtn")?.addEventListener("click", () => {
          finalizeCareerHire(career, offer.rankIndex, offer.company, compromise);
        });
        return;
      }

      offer.closedThisYear = true;
      addEvent(`❌ A ${offer.company} retirou a proposta após pedires ${money(askedSalary)}/ano (${expYears} anos de experiência).`, "negative");
      saveGame();
      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <h3>❌ Proposta Retirada</h3>
          <p class="muted" style="margin: 10px 0;">A <strong>${escapeHTML(offer.company)}</strong> considerou que ${money(askedSalary)}/ano ultrapassa o orçamento para quem tem ${expYears} ${expYears === 1 ? "ano" : "anos"} de experiência.</p>
          <button type="button" class="primary-btn full-width" onclick="closeCustomModal(); renderGame();">Voltar às Vagas</button>
        </div>
      `;
    });
  };

  renderNegotiationUI();
}

function generateName(sex) {
  if (sex === "Feminino") return randomFrom(sampleFemaleNames);
  if (sex === "Masculino") return randomFrom(sampleMaleNames);
  return randomFrom([...sampleFemaleNames, ...sampleMaleNames]);
}

function getCompatibleRomanceSex(player = game?.player) {
  const sex = player?.sex || "Masculino";
  const orientation = player?.orientation || "Heterossexual";
  if (orientation === "Homossexual") return sex;
  if (orientation === "Bissexual") return Math.random() < 0.5 ? "Masculino" : "Feminino";
  return sex === "Feminino" ? "Masculino" : "Feminino";
}

function sexFromRelation(relation) {
  if (relation === "Mãe" || relation === "Avó" || relation === "Namorada" || relation === "Esposa" || relation === "Filha") return "Feminino";
  if (relation === "Pai" || relation === "Avô" || relation === "Namorado" || relation === "Marido" || relation === "Filho") return "Masculino";
  return Math.random() < 0.5 ? "Feminino" : "Masculino";
}

function createFamilyMember(data) {
  const id = data.id || createId("person");
  const age = Number(data.age) || 0;
  const sex = data.sex && data.sex !== "Outro" ? data.sex : sexFromRelation(data.relation);
  const relation = data.relation || "Outro";
  return {
    id,
    name: data.name || "Sem nome",
    surname: data.surname || "",
    relation,
    age,
    sex,
    maritalStatus: data.maritalStatus || data.relationshipStatus || "",
    alive: true,
    relationship: data.relationship ?? randomNumber(70, 95),
    maxAge: Math.max(randomNumber(78, 102), age + randomNumber(1, 8)),
    job: "",
    salary: 0,
    inPast: Boolean(data.inPast || ["Ex-Cônjuge", "Ex-Parceiro/a", "Ex-Amante", "Encontro Casual"].includes(relation)),
    intimateThisYear: Boolean(data.intimateThisYear),
    sti: data.sti || null,
    stiKnown: Boolean(data.stiKnown),
    avatarCustom: data.avatarCustom || createNpcAvatarCustom(sex, id, data.preferredSkin || null)
  };
}

function isPastPerson(person) {
  return Boolean(
    person?.inPast ||
    ["Ex-Cônjuge", "Ex-Parceiro/a", "Ex-Amante", "Encontro Casual"].includes(person?.relation)
  );
}

function isStiIllness(ill) {
  if (!ill) return false;
  if (ill.isSti) return true;
  return Array.isArray(stiIllnesses) && stiIllnesses.some(s => s.name === ill.name);
}

function getActiveOfficialPartner() {
  if (!game || !Array.isArray(game.family)) return null;
  return game.family.find(f => f.alive && ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(f.relation)) || null;
}

function getActiveLover() {
  if (!game || !Array.isArray(game.family)) return null;
  return game.family.find(f => f.alive && f.relation === "Amante") || null;
}

function isOrientationCompatible(player, candidate) {
  const ori = player?.orientation || "Heterossexual";
  if (ori === "Bissexual") return true;
  if (ori === "Homossexual") return candidate.sex === player.sex;
  return candidate.sex !== player.sex;
}

function askFriendToDate(memberId) {
  const player = game.player;
  const member = game.family.find(f => f.id === memberId && f.alive);
  if (!member || member.relation !== "Amigo/a") return;
  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (player.age < 16 || member.age < 16) { showToast("O namoro está disponível a partir dos 16 anos."); return; }
  if (player.age < 18 && member.age >= 18) { showToast("Não podes namorar adultos enquanto fores menor."); return; }

  const activePartner = getActiveOfficialPartner();
  if (activePartner) {
    showToast(`Já tens uma relação com ${activePartner.name}. Termina essa relação primeiro!`);
    return;
  }

  if (!isOrientationCompatible(player, member)) {
    showToast(`A tua orientação (${player.orientation || "Heterossexual"}) não é compatível com ${member.name}.`);
    return;
  }

  if ((member.relationship || 0) < 45) {
    showToast(`Aproxima-te mais de ${member.name} (precisas de pelo menos 45% de amizade).`);
    return;
  }

  member.relation = member.sex === "Feminino" ? "Namorada" : "Namorado";
  member.maritalStatus = "Em relacionamento";
  member.inPast = false;
  member.relationship = clamp(member.relationship + 8);
  player.happiness = clamp(player.happiness + 8);
  addEvent(`Tu e ${member.name} ${member.surname} começaram a namorar! 💘`, "positive");
  showToast(`Agora namoras com ${member.name}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function askFriendToBeLover(memberId) {
  const player = game.player;
  const member = game.family.find(f => f.id === memberId && f.alive);
  if (!member || member.relation !== "Amigo/a") return;
  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (player.age < 18 || member.age < 18) { showToast("Disponível apenas para maiores de 18 anos."); return; }

  const activeLover = getActiveLover();
  if (activeLover) {
    showToast(`Já tens um caso secreto com ${activeLover.name}. Termina esse caso primeiro!`);
    return;
  }

  if ((member.relationship || 0) < 50) {
    showToast(`Precisas de pelo menos 50% de relação com ${member.name} para propor um caso secreto.`);
    return;
  }

  member.relation = "Amante";
  member.maritalStatus = "Caso secreto";
  member.inPast = false;
  member.relationship = clamp(member.relationship + 6);
  player.happiness = clamp(player.happiness + 6);
  addEvent(`Iniciaste um caso secreto com ${member.name} ${member.surname} (Amante)! 🔥`, "neutral");
  showToast(`Novo caso secreto com ${member.name}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function createVenueFriendCandidate(player, forcedSex = null) {
  const sex = forcedSex || (Math.random() < 0.5 ? "Feminino" : "Masculino");
  let age;
  if (player.age < 18) {
    const minA = Math.max(8, player.age - 2);
    const maxA = Math.min(17, player.age + 2);
    age = randomNumber(minA, Math.max(minA, maxA));
  } else {
    age = clamp(player.age + randomNumber(-6, 7), 18, 80);
  }
  const id = createId("friend");
  const name = generateName(sex);
  const surname = randomFrom(sampleSurnames);
  return createFamilyMember({
    id,
    name,
    surname,
    relation: "Amigo/a",
    age,
    sex,
    maritalStatus: "Solteiro/a",
    relationship: randomNumber(52, 74)
  });
}

function triggerVenueRandomEvent(venueType) {
  const player = game.player;
  const modal = $("customModal");
  if (!modal) return;

  const venueInfo = {
    bar: {
      title: "🍺 Noite no Bar",
      intros: [
        "Ao balcão, meteste conversa sobre música e bebidas com alguém simpático/a.",
        "Num torneio improvisado de setas no bar, fizeste dupla com uma pessoa bem-disposta.",
        "Estavam os dois à espera na fila para pedir uma bebida e começaram a rir do mesmo comentário."
      ],
      events: [
        {
          text: "O bar lançou um quiz relâmpago de cultura geral com prémio para a melhor mesa!",
          choices: [
            { text: "🧠 Participar com garra", effect: () => {
              if (Math.random() < 0.55) {
                const prize = 60;
                player.bank += prize;
                player.happiness = clamp(player.happiness + 6);
                addFinanceEvent(`Prémio de quiz no bar: +${money(prize)}.`);
                addEvent(`Ganhaste o quiz do bar e recebeste ${money(prize)}! 🧠🍺`, "positive");
                showToast(`Ganhaste ${money(prize)}!`);
              } else {
                player.happiness = clamp(player.happiness + 2);
                addEvent("Ficaste em segundo no quiz do bar, mas foi uma noite divertida! 🍺", "neutral");
              }
            }},
            { text: "🍻 Só observar e relaxar", effect: () => {
              player.happiness = clamp(player.happiness + 2);
              addEvent("Relaxaste ao som da banda ao vivo no bar. 🎶", "positive");
            }}
          ]
        }
      ]
    },
    club: {
      title: "🪩 Noite na Discoteca",
      intros: [
        "Na pista de dança, alguém pediu para dançar contigo ao som do melhor remix da noite.",
        "Junto à cabine do DJ, trocaste impressões animadas com alguém cheio/a de energia.",
        "Na zona lounge da discoteca, ofereceste lugar a alguém que acabou por puxar conversa contigo."
      ],
      events: [
        {
          text: "O segurança chamou pessoas aleatórias da fila para entrar na zona VIP!",
          choices: [
            { text: "✨ Entrar na zona VIP", effect: () => {
              player.happiness = clamp(player.happiness + 7);
              addEvent("Passaste uma noite incrível na zona VIP da discoteca! 🪩✨", "positive");
              showToast("Noite VIP incrível!");
            }},
            { text: "💃 Ficar na pista principal", effect: () => {
              player.happiness = clamp(player.happiness + 4);
              addEvent("Dançaste até de madrugada na pista principal! 💃", "positive");
            }}
          ]
        }
      ]
    },
    football: {
      title: "⚽ Dia de Jogo no Estádio",
      intros: [
        "Num golo aos 90 minutos, abraçaste quem estava na cadeira ao lado e começaram logo a conversar sobre a época.",
        "Ao intervalo, na fila das bifanas, meteste conversa com outro/a adepto/a fanático/a.",
        "Comentaste um lance polémico do árbitro com alguém da bancada que concordou a 100% contigo."
      ],
      events: [
        {
          text: "Aos 89 minutos há grande penalidade decisiva para a tua equipa!",
          choices: [
            { text: "📣 Gritar e apoiar sem parar", effect: () => {
              const won = Math.random() < 0.68;
              player.happiness = clamp(player.happiness + (won ? 8 : -2));
              addEvent(won ? "GOOOLO! A tua equipa venceu nos descontos e o estádio explodiu! ⚽🎉" : "Falhou o penálti mesmo no fim... que frustração na bancada! ⚽", won ? "positive" : "negative");
            }},
            { text: "🤝 Comentar tática com calma", effect: () => {
              player.happiness = clamp(player.happiness + 3);
              addEvent("Viste o jogo com espírito desportivo e boa disposição. ⚽", "positive");
            }}
          ]
        }
      ]
    },
    gym: {
      title: "💪 Encontro no Ginásio",
      intros: [
        "Na zona de pesos livres, alguém pediu-te ajuda para alternar séries e acabaram a conversar.",
        "Depois de uma aula intensa, partilhaste dicas de treino com um/a colega do ginásio.",
        "Na zona de alongamentos, começaram a falar sobre objetivos de treino e rotina diária."
      ],
      events: [
        {
          text: "Um treinador desafiou-te a tentar o teu recorde pessoal no treino de hoje.",
          choices: [
            { text: "🔥 Dar o máximo", effect: () => {
              player.health = clamp(player.health + 2);
              player.happiness = clamp(player.happiness + 4);
              addEvent("Superaste o teu recorde pessoal no ginásio! 🏋️‍♂️", "positive");
              showToast("Recorde batido!");
            }},
            { text: "🧘 Manter ritmo seguro", effect: () => {
              player.health = clamp(player.health + 1);
              addEvent("Fizeste um treino seguro e consistente. 💪", "positive");
            }}
          ]
        }
      ]
    }
  };

  const cfg = venueInfo[venueType] || venueInfo.bar;
  const isFriendEncounter = Math.random() < 0.74;

  if (isFriendEncounter) {
    const candidate = createVenueFriendCandidate(player);
    const intro = randomFrom(cfg.intros);
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(cfg.title)}">
        <div class="modal-avatar">${renderAvatarImgHTML(candidate, false, candidate.name)}</div>
        <h3 style="text-align: center;">${escapeHTML(cfg.title)}</h3>
        <p class="muted" style="text-align: center; margin: 8px 0 12px;">${escapeHTML(intro)}</p>
        <div class="panel" style="padding: 10px 12px; margin-bottom: 12px; background: var(--bg-color);">
          <div class="info-row"><span>Nome</span><strong>${escapeHTML(candidate.name)} ${escapeHTML(candidate.surname)}</strong></div>
          <div class="info-row"><span>Género / Idade</span><strong>${escapeHTML(candidate.sex)} · ${candidate.age} anos</strong></div>
        </div>
        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="venueAcceptFriendBtn">🤝 Fazer Amizade</button>
          <button type="button" class="secondary-btn full-width" id="venueSkipFriendBtn">👋 Apenas cumprimentar</button>
        </div>
      </div>
    `;
    modal.classList.remove("hidden");

    $("venueAcceptFriendBtn").onclick = () => {
      game.family.push(candidate);
      player.happiness = clamp(player.happiness + 4);
      addEvent(`Conheceste ${candidate.name} ${candidate.surname} (${candidate.age} anos) em "${cfg.title}" e ficaram amigos! 🤝`, "positive");
      closeCustomModal();
      saveGame();
      renderGame();
      showToast(`${candidate.name} adicionado/a aos Amigos!`);
    };

    $("venueSkipFriendBtn").onclick = () => {
      closeCustomModal();
      saveGame();
      renderGame();
    };
    return;
  }

  const ev = randomFrom(cfg.events);
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(cfg.title)}">
      <h3>${escapeHTML(cfg.title)}</h3>
      <p style="margin: 10px 0 14px; line-height: 1.45;">${escapeHTML(ev.text)}</p>
      <div class="modal-buttons" id="venueEventBtns"></div>
    </div>
  `;
  modal.classList.remove("hidden");
  const btns = $("venueEventBtns");
  ev.choices.forEach((c, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = `${idx === 0 ? "primary-btn" : "secondary-btn"} full-width`;
    b.textContent = c.text;
    b.onclick = () => {
      c.effect();
      closeCustomModal();
      saveGame();
      renderGame();
    };
    btns.appendChild(b);
  });
}

function visitSocialVenue(venueType) {
  const player = game.player;
  if (player.prisonYears > 0) { showToast(`Estás na prisão (${player.prisonYears} ano(s) restantes).`); return; }

  const rules = {
    bar: { minAge: 18, cost: 18, label: "bar" },
    club: { minAge: 18, cost: 30, label: "discoteca" },
    football: { minAge: 10, cost: 25, label: "jogo de futebol" }
  };
  const cfg = rules[venueType];
  if (!cfg) return;

  if (player.age < cfg.minAge) {
    showToast(`Precisas de ter pelo menos ${cfg.minAge} anos para ir a este local.`);
    return;
  }
  if (player.bank < cfg.cost) {
    showToast(`Precisas de ${money(cfg.cost)}.`);
    return;
  }

  player.bank -= cfg.cost;
  addFinanceEvent(`Saída (${cfg.label}): -${money(cfg.cost)}.`);
  if ((player.socialHappinessCountThisYear || 0) < 4) {
    player.socialHappinessCountThisYear = (player.socialHappinessCountThisYear || 0) + 1;
    player.happiness = clamp(player.happiness + 3);
  }
  triggerVenueRandomEvent(venueType);
}

function showEventNotificationModal(title, message, btnText = "Continuar") {
  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}">
      <h3>${escapeHTML(title)}</h3>
      <p style="margin-top: 8px; line-height: 1.45;">${escapeHTML(message)}</p>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="eventNotifyCloseBtn">${escapeHTML(btnText)}</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
  $("eventNotifyCloseBtn").onclick = () => {
    closeCustomModal();
    saveGame();
    renderGame();
  };
}

function openIntimacyProtectionModal(person, { isCasual = false } = {}) {
  const player = game.player;
  if (!person) return;
  if (player.age < 18 || person.age < 18) {
    showToast("Disponível apenas para maiores de 18 anos.");
    return;
  }
  if (!isCasual && person.intimateThisYear) {
    showToast(`Já tiveste um momento íntimo com ${person.name} este ano.`);
    return;
  }

  const title = isCasual ? "💋 Encontro Íntimo Casual" : "❤️ Relação Íntima";
  const subtitle = isCasual
    ? `Conheceste ${person.name} ${person.surname} (${person.age} anos) e há química entre vocês.`
    : `Vais ter uma relação íntima com ${person.name} (${person.relation}). Escolhe como queres prosseguir:`;

  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(title)}">
      <div class="modal-avatar">${renderAvatarImgHTML(person, false, person.name)}</div>
      <h3 style="text-align: center;">${escapeHTML(title)}</h3>
      <p class="muted" style="text-align: center; margin-bottom: 12px;">${escapeHTML(subtitle)}</p>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="intimateProtectedBtn">🛡️ Com proteção</button>
        <button type="button" class="danger-btn full-width" id="intimateUnprotectedBtn">🔥 Sem proteção</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  const resolveIntimacy = useProtection => {
    let targetPerson = person;
    if (isCasual) {
      player.didCasualThisYear = true;
      targetPerson = createFamilyMember({
        id: person.id,
        name: person.name,
        surname: person.surname,
        relation: "Encontro Casual",
        age: person.age,
        sex: person.sex,
        maritalStatus: "Encontro íntimo",
        relationship: randomNumber(35, 62),
        inPast: true,
        intimateThisYear: true,
        avatarCustom: person.avatarCustom
      });
      game.family.push(targetPerson);
    } else {
      targetPerson.intimateThisYear = true;
      const gain = randomNumber(useProtection ? 8 : 10, useProtection ? 14 : 16);
      targetPerson.relationship = clamp(targetPerson.relationship + gain);
    }

    const happinessBoost = useProtection ? 8 : 12;
    player.happiness = clamp(player.happiness + happinessBoost);
    player.health = clamp(player.health + 1);
    addEvent(
      `Tiveste uma relação íntima ${useProtection ? "com proteção" : "sem proteção"} com ${targetPerson.name} ${targetPerson.surname}. ❤️`,
      "positive"
    );

    // Risco de desconfiança se houver parceiro/a oficial e não for o próprio
    const isOfficial = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(targetPerson.relation);
    if (!isOfficial) {
      const officialPartner = game.family.find(f => f.alive && ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(f.relation));
      const discoveryChance = isCasual ? (useProtection ? 0.14 : 0.22) : 0.18;
      if (officialPartner && Math.random() < discoveryChance) {
        officialPartner.relationship = clamp(officialPartner.relationship - 28);
        addEvent(`⚠️ ${officialPartner.name} desconfiou do teu envolvimento com ${targetPerson.name}!`, "negative");
      }
    }

    const notifications = [];

    if (!useProtection) {
      // 50/50 para gravidez (teste positivo agora, nascimento no próximo ano)
      if (targetPerson.sex !== player.sex && !player.hadChildThisYear && !player.pendingPregnancy && player.age <= 45 && targetPerson.age <= 45) {
        if (Math.random() < 0.5) {
          player.hadChildThisYear = true;
          player.pendingPregnancy = {
            partnerId: targetPerson.id,
            partnerName: targetPerson.name,
            partnerSurname: targetPerson.surname,
            preferredSkin: player.avatarCustom?.skinTone || targetPerson.avatarCustom?.skinTone || null
          };
          const pregMsg = `🤰 Teste de gravidez positivo! A relação sem proteção com ${targetPerson.name} resultou numa gravidez. O bebé nascerá no próximo ano!`;
          addEvent(pregMsg, "positive");
          notifications.push(pregMsg);
        }
      }

      // Contágio parceiro -> jogador (se parceiro já tiver IST, risco muito elevado; senão risco base)
      const hadPlayerStiBefore = Boolean(player.illness && isStiIllness(player.illness));
      if (!player.illness && Array.isArray(stiIllnesses) && stiIllnesses.length > 0) {
        const partnerHasSti = Boolean(targetPerson.sti);
        const stiChance = partnerHasSti
          ? 0.65
          : (isCasual ? 0.28 : (targetPerson.relation === "Amante" || targetPerson.relation === "Encontro Casual") ? 0.18 : 0.08);
        if (Math.random() < stiChance) {
          const chosen = partnerHasSti ? targetPerson.sti : randomFrom(stiIllnesses);
          player.illness = {
            name: chosen.name,
            severity: chosen.severity || "Média",
            cost: chosen.cost || 180,
            healthImpact: chosen.healthImpact || 6,
            specialty: chosen.specialty || "familyDoctor",
            symptom: chosen.symptom || "sintomas genitais",
            isSti: true
          };
          const stiMsg = `🩺 Contraíste uma doença sexualmente transmissível: ${chosen.name} (${player.illness.symptom}). Faz um Teste de IST ou procura tratamento no Centro Médico!`;
          addEvent(`⚠️ ${stiMsg}`, "negative");
          notifications.push(stiMsg);
        }
      }

      // Contágio jogador -> parceiro quando o jogador já tinha uma IST ativa
      if (hadPlayerStiBefore && !targetPerson.sti) {
        if (Math.random() < 0.55) {
          targetPerson.sti = { ...player.illness, isSti: true };
          targetPerson.stiKnown = true;
          const transmittedMsg = `⚠️ Transmitiste ${player.illness.name} a ${targetPerson.name} durante a relação sem proteção!`;
          addEvent(transmittedMsg, "negative");
          notifications.push(transmittedMsg);

          if (isOfficial && Math.random() < 0.75) {
            targetPerson.relationship = clamp(targetPerson.relationship - 25);
            player.happiness = clamp(player.happiness - 8);
            const upsetMsg = `💔 ${targetPerson.name} ficou furioso/a por lhe teres transmitido uma IST e perdeu confiança em ti (-25% relação).`;
            addEvent(upsetMsg, "negative");
            notifications.push(upsetMsg);
          }
        }
      }
    }

    closeCustomModal();
    saveGame();
    renderGame();

    if (notifications.length > 0) {
      showEventNotificationModal("⚠️ Acontecimento", notifications.join("\n\n"));
    } else {
      showToast(useProtection ? `Relação protegida · Felicidade +${happinessBoost}%` : `Relação sem proteção · Felicidade +${happinessBoost}%`);
    }
  };

  $("intimateProtectedBtn").onclick = () => resolveIntimacy(true);
  $("intimateUnprotectedBtn").onclick = () => resolveIntimacy(false);
}

const SPARK_BIOS = [
  "Adora concertos ao vivo, viagens espontâneas e café da manhã.",
  "Entre ginásio e séries, procuro boa conversa e boas gargalhadas.",
  "Cozinho bem aos fins de semana e adoro passeios ao fim da tarde.",
  "Sempre pronto/a para um copo após o trabalho ou um plano diferente.",
  "Amo música, cinema e conhecer sítios novos pela cidade.",
  "Sem pressas, mas com vontade de conhecer alguém interessante."
];

function buildSparkProfile(sex) {
  const player = game.player;
  const age = clamp(player.age + randomNumber(-6, 7), 18, 75);
  const name = generateName(sex);
  const surname = randomFrom(sampleSurnames);
  const id = createId("faisca");
  return {
    id,
    name,
    surname,
    age,
    sex,
    bio: randomFrom(SPARK_BIOS),
    relation: "Encontro Casual",
    avatarCustom: createNpcAvatarCustom(sex, id)
  };
}

function openSparkDatingApp() {
  const player = game.player;
  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (player.age < 18) { showToast("App Faísca disponível apenas a partir dos 18 anos."); return; }

  const modal = $("customModal");
  if (!modal) return;

  let selectedSex = getCompatibleRomanceSex(player);
  let candidate = buildSparkProfile(selectedSex);

  const renderSwipeCard = () => {
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="App Faísca Encontros">
        <h3 style="text-align:center; margin-bottom: 4px;">💘 Faísca · Encontros</h3>
        <p class="muted" style="text-align:center; margin-bottom: 10px;">Escolhe quem queres conhecer em ${escapeHTML(player.city)}</p>

        <div class="spark-gender-row">
          <button type="button" class="spark-gender-btn${selectedSex === "Masculino" ? " active" : ""}" data-spark-sex="Masculino">👨 Masculino</button>
          <button type="button" class="spark-gender-btn${selectedSex === "Feminino" ? " active" : ""}" data-spark-sex="Feminino">👩 Feminino</button>
        </div>

        <div class="spark-card">
          <div class="spark-avatar">${renderAvatarImgHTML(candidate, false, candidate.name)}</div>
          <h4 style="margin-bottom: 2px;">${escapeHTML(candidate.name)} ${escapeHTML(candidate.surname)}, ${candidate.age}</h4>
          <small style="display:block; color:var(--text-muted); margin-bottom: 8px;">📍 ${escapeHTML(player.city)} · ${escapeHTML(candidate.sex)}</small>
          <p class="muted" style="font-size: 0.84rem; line-height: 1.4;">"${escapeHTML(candidate.bio)}"</p>
        </div>

        <div class="spark-actions">
          <button type="button" class="spark-pass-btn" id="sparkPassBtn">✕ Não tenho interesse</button>
          <button type="button" class="spark-like-btn" id="sparkLikeBtn">💚 Tenho interesse</button>
        </div>

        <button type="button" class="small-btn full-width" style="margin-top: 10px;" onclick="closeCustomModal()">Fechar</button>
      </div>
    `;
    modal.classList.remove("hidden");

    modal.querySelectorAll("[data-spark-sex]").forEach(btn => {
      btn.onclick = () => {
        selectedSex = btn.dataset.sparkSex;
        candidate = buildSparkProfile(selectedSex);
        renderSwipeCard();
      };
    });

    $("sparkPassBtn").onclick = () => {
      candidate = buildSparkProfile(selectedSex);
      renderSwipeCard();
    };

    $("sparkLikeBtn").onclick = () => {
      const matchChance = clamp(0.62 + ((player.happiness - 50) * 0.002) + ((player.health - 50) * 0.001), 0.45, 0.85);
      if (Math.random() > matchChance) {
        modal.innerHTML = `
          <div class="modal-card" role="dialog" aria-modal="true">
            <div class="modal-avatar">${renderAvatarImgHTML(candidate, false, candidate.name)}</div>
            <h3 style="text-align:center;">Sem correspondência</h3>
            <p class="muted" style="text-align:center; margin: 8px 0 14px;">${escapeHTML(candidate.name)} não devolveu o interesse desta vez.</p>
            <div class="modal-buttons">
              <button type="button" class="primary-btn full-width" id="sparkNextAfterMissBtn">➡️ Ver Próximo Perfil</button>
              <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
            </div>
          </div>
        `;
        $("sparkNextAfterMissBtn").onclick = () => {
          candidate = buildSparkProfile(selectedSex);
          renderSwipeCard();
        };
        return;
      }

      modal.innerHTML = `
        <div class="modal-card" role="dialog" aria-modal="true">
          <div class="modal-avatar">${renderAvatarImgHTML(candidate, false, candidate.name)}</div>
          <h3 style="text-align:center; color: var(--success-color);">💘 Deu Match!</h3>
          <p class="muted" style="text-align:center; margin: 8px 0 14px;">Tu e <strong>${escapeHTML(candidate.name)} ${escapeHTML(candidate.surname)}</strong> (${candidate.age} anos) têm interesse mútuo!</p>
          <div class="modal-buttons">
            <button type="button" class="primary-btn full-width" id="sparkIntimateNowBtn">💋 Marcar Encontro Íntimo</button>
            <button type="button" class="secondary-btn full-width" id="sparkAddFriendBtn">🤝 Adicionar aos Amigos</button>
            <button type="button" class="small-btn full-width" id="sparkContinueBtn">➡️ Continuar na Faísca</button>
          </div>
        </div>
      `;

      $("sparkIntimateNowBtn").onclick = () => {
        openIntimacyProtectionModal(candidate, { isCasual: true });
      };

      $("sparkAddFriendBtn").onclick = () => {
        const friendMember = createFamilyMember({
          id: candidate.id,
          name: candidate.name,
          surname: candidate.surname,
          relation: "Amigo/a",
          age: candidate.age,
          sex: candidate.sex,
          maritalStatus: "Solteiro/a",
          relationship: randomNumber(58, 76),
          avatarCustom: candidate.avatarCustom
        });
        game.family.push(friendMember);
        addEvent(`Deu match na Faísca com ${candidate.name} ${candidate.surname} e adicionaste aos Amigos! 🤝💘`, "positive");
        saveGame();
        renderGame();
        closeCustomModal();
        showToast(`${candidate.name} adicionado/a aos Amigos!`);
      };

      $("sparkContinueBtn").onclick = () => {
        candidate = buildSparkProfile(selectedSex);
        renderSwipeCard();
      };
    };
  };

  renderSwipeCard();
}

function startCasualIntimacy() {
  openSparkDatingApp();
}

function proposeMarriage(memberId) {
  const member = game.family.find(f => f.id === memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  if (player.age < 18) { showToast("Precisas de ter 18 anos para casar."); return; }
  if (member.age < 18) { showToast("Não é possível casar com menores de idade."); return; }

  const alreadyMarried = game.family.find(f => f.alive && f.id !== member.id && ["Esposa", "Marido", "Cônjuge"].includes(f.relation));
  if (alreadyMarried) {
    showToast(`Já estás casado/a com ${alreadyMarried.name}!`);
    return;
  }

  if (member.relationship < 70) { showToast("A relação ainda precisa de ser mais forte (70%+)."); return; }

  member.relation = member.sex === "Feminino" ? "Esposa" : (member.sex === "Masculino" ? "Marido" : "Cônjuge");
  member.maritalStatus = "Casado/a";
  member.inPast = false;
  player.happiness = clamp(player.happiness + 15);
  addEvent(`Casaste-te com ${member.name} ${member.surname}! 💍`, "positive");
  showToast(`Casamento com ${member.name}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function adoptChildWithPartner(memberId) {
  const player = game.player;
  const partner = game.family.find(f => f.id === memberId && f.alive);
  if (!partner) return;
  if (player.age < 18) { showToast("Precisas de ter pelo menos 18 anos."); return; }
  if (player.hadChildThisYear) { showToast("Já tiveste ou adotaste um/a filho/a este ano."); return; }
  if (partner.relationship < 50) { showToast("A relação precisa de estar em pelo menos 50%."); return; }

  const childSex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  const childName = generateName(childSex);
  const child = createFamilyMember({
    name: childName,
    surname: player.surname,
    relation: childSex === "Feminino" ? "Filha" : "Filho",
    age: 0,
    sex: childSex,
    maritalStatus: "",
    relationship: 95,
    preferredSkin: player.avatarCustom?.skinTone
  });
  player.hadChildThisYear = true;
  game.family.push(child);
  player.happiness = clamp(player.happiness + 14);
  addEvent(`Tu e ${partner.name} adotaram o/a vosso/a ${child.relation.toLowerCase()}, ${childName}! 👶`, "positive");
  showToast(`Bem-vindo/a ${childName}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function processFamilyYear() {
  if (!game || !Array.isArray(game.family)) return [];
  let childSupport = 0;
  const yearNotices = [];

  // Nascimento de bebé concebido no ano anterior
  if (game.player.pendingPregnancy) {
    const preg = game.player.pendingPregnancy;
    const childSex = Math.random() < 0.5 ? "Feminino" : "Masculino";
    const childName = generateName(childSex);
    const child = createFamilyMember({
      name: childName,
      surname: game.player.surname,
      relation: childSex === "Feminino" ? "Filha" : "Filho",
      age: 0,
      sex: childSex,
      maritalStatus: "",
      relationship: 95,
      preferredSkin: preg.preferredSkin || game.player.avatarCustom?.skinTone
    });
    game.family.push(child);
    game.player.pendingPregnancy = null;
    game.player.happiness = clamp(game.player.happiness + 12);
    const birthMsg = `👶 Nascimento! Nasceu o teu/tua ${child.relation.toLowerCase()}, ${childName} ${game.player.surname}${preg.partnerName ? ` (de ${preg.partnerName})` : ""}!`;
    addEvent(birthMsg, "positive");
    yearNotices.push(birthMsg);
  }

  game.family.forEach(member => {
    member.intimateThisYear = false;
    if (!member.alive) return;
    member.age += 1;
    member.relationship = clamp(member.relationship - randomNumber(0, 2));

    if ((member.relation === "Filho" || member.relation === "Filha") && member.age < 18) {
      childSupport += 1800;
    }

    if (member.sti && !member.stiKnown && !isPastPerson(member) && Math.random() < 0.45) {
      member.stiKnown = true;
      const isOfficial = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(member.relation);
      if (isOfficial) member.relationship = clamp(member.relationship - 12);
      const msg = `🩺 ${member.name} (${member.relation}) fez exames médicos e descobriu que tem ${member.sti.name}. Podes pagar o tratamento nas interações com ${member.name}.`;
      addEvent(msg, "negative");
      yearNotices.push(msg);
    }

    if (member.age >= member.maxAge && Math.random() < 0.25) {
      member.alive = false;
      game.player.happiness = clamp(game.player.happiness - 18);
      addEvent(`🕯️ O teu/tua ${member.relation.toLowerCase()}, ${member.name} ${member.surname}, faleceu aos ${member.age} anos.`, "negative");
    }
  });

  // Se tiver parceiro oficial e amante ao mesmo tempo, há risco anual de descoberta
  const officialPartner = game.family.find(f => f.alive && ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(f.relation));
  const lover = game.family.find(f => f.alive && f.relation === "Amante");
  if (officialPartner && lover && Math.random() < 0.12) {
    officialPartner.relationship = clamp(officialPartner.relationship - 35);
    game.player.happiness = clamp(game.player.happiness - 10);
    addEvent(`⚠️ ${officialPartner.name} descobriu mensagens tuas com ${lover.name}!`, "negative");
  }

  if (childSupport > 0) {
    game.player.bank -= childSupport;
    addFinanceEvent(`Despesas anuais com filhos: ${money(childSupport)}.`);
  }

  return yearNotices;
}

function elopeWithLover(memberId) {
  const lover = game.family.find(f => f.id === memberId && f.relation === "Amante" && f.alive);
  const player = game.player;
  if (!lover) return;
  if (lover.relationship < 60) {
    showToast("A relação precisa de estar em pelo menos 60% para fugirem juntos.");
    return;
  }

  const countryList = Object.keys(worldCountriesDatabase);
  const otherCountries = countryList.filter(c => c !== player.country);
  const newCountry = otherCountries.length ? randomFrom(otherCountries) : player.country;
  const newCities = worldCountriesDatabase[newCountry]?.cities || ["Lisboa"];
  const newCity = randomFrom(newCities);

  let hadSpouse = false;
  game.family.forEach(f => {
    if (!f.alive || f.id === lover.id) return;
    if (["Esposa", "Marido", "Cônjuge"].includes(f.relation)) {
      hadSpouse = true;
      f.relation = "Ex-Cônjuge";
      f.maritalStatus = "Divorciado/a";
      f.inPast = true;
      f.relationship = clamp(f.relationship - 70);
    } else if (["Namorado", "Namorada"].includes(f.relation)) {
      f.relation = "Ex-Parceiro/a";
      f.maritalStatus = "Separado/a";
      f.inPast = true;
      f.relationship = clamp(f.relationship - 55);
    }
  });

  if (hadSpouse && player.bank > 0) {
    const settlement = Math.round(player.bank * 0.25);
    player.bank -= settlement;
    addFinanceEvent(`Partilha/divórcio após fuga: -${money(settlement)}.`);
  }

  const prevCity = player.city;
  player.country = newCountry;
  player.city = newCity;
  lover.relation = lover.sex === "Feminino" ? "Esposa" : "Marido";
  lover.maritalStatus = "Casado/a";
  lover.inPast = false;
  lover.relationship = clamp(lover.relationship + 15);
  player.happiness = clamp(player.happiness + 16);

  generateYearlyMarket();
  generateYearlyCareerOffers();
  addEvent(`✈️ Fugiste com ${lover.name} ${lover.surname} para ${newCity}, ${newCountry}!`, "positive");
  addLocalNews({
    category: "🗞️ Escândalo",
    tone: "negative",
    title: `Escândalo romântico em ${prevCity}: morador/a abandona tudo e foge com ${lover.name} ${lover.surname} para ${newCity}!`
  });
  showToast(`Fugiram para ${newCity}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function endRomanticRelation(memberId) {
  const member = game.family.find(f => f.id === memberId && f.alive);
  if (!member) return;
  const wasMarried = ["Esposa", "Marido", "Cônjuge"].includes(member.relation);
  const wasLover = member.relation === "Amante";
  const label = wasLover ? "Terminar Caso" : (wasMarried ? "Divorciar" : "Terminar Relação");

  openConfirmModal({
    title: `💔 ${label}`,
    message: `Tens a certeza de que queres terminar com ${member.name} ${member.surname}?`,
    confirmText: label,
    confirmClass: "danger-btn",
    onConfirm: () => {
      if (wasMarried) {
        member.relation = "Ex-Cônjuge";
        member.maritalStatus = "Divorciado/a";
        if (game.player.bank > 0) {
          const split = Math.round(game.player.bank * 0.2);
          game.player.bank -= split;
          addFinanceEvent(`Custos de divórcio: -${money(split)}.`);
        }
        addLocalNews({
          category: "💔 Sociedade",
          tone: "neutral",
          title: `Divórcio comentado em ${game.player.city} envolve ${member.name} ${member.surname} e partilha de bens.`
        });
      } else if (wasLover) {
        member.relation = "Ex-Amante";
        member.maritalStatus = "Caso terminado";
      } else {
        member.relation = "Ex-Parceiro/a";
        member.maritalStatus = "Separado/a";
      }
      member.inPast = true;
      member.relationship = clamp(member.relationship - 35);
      game.player.happiness = clamp(game.player.happiness - 8);
      addEvent(`Terminaste a relação com ${member.name} ${member.surname}. 💔`, "negative");
      saveGame();
      renderGame();
    }
  });
}

function reconcileWithEx(memberId) {
  const member = game.family.find(f => f.id === memberId && f.alive);
  const player = game.player;
  if (!member) return;
  if (member.relationship < 55) {
    showToast("A relação precisa de estar em pelo menos 55% para reconciliar.");
    return;
  }

  if (member.relation === "Ex-Amante") {
    const activeLover = getActiveLover();
    if (activeLover && activeLover.id !== member.id) {
      showToast(`Já tens um caso com ${activeLover.name}. Termina-o primeiro!`);
      return;
    }
    member.inPast = false;
    member.relation = "Amante";
    member.maritalStatus = "Caso secreto";
    member.relationship = clamp(member.relationship + 10);
    player.happiness = clamp(player.happiness + 8);
    addEvent(`Reataste o caso secreto com ${member.name} ${member.surname}! 🔥`, "neutral");
    showToast(`Voltaste a envolver-te com ${member.name}!`);
    closeCustomModal();
    saveGame();
    renderGame();
    return;
  }

  const activePartner = getActiveOfficialPartner();
  if (activePartner && activePartner.id !== member.id) {
    showToast(`Já tens uma relação com ${activePartner.name}. Termina-a primeiro!`);
    return;
  }

  member.inPast = false;
  member.relation = member.sex === "Feminino" ? "Namorada" : "Namorado";
  member.maritalStatus = "Em relacionamento";
  member.relationship = clamp(member.relationship + 10);
  player.happiness = clamp(player.happiness + 10);
  addEvent(`Reconciliaste-te com ${member.name} ${member.surname}! 💞`, "positive");
  showToast(`Voltaste com ${member.name}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function openPastModal() {
  if (!game) return;
  const pastPeople = game.family.filter(isPastPerson);
  const modal = $("customModal");

  let listHtml = "";
  if (pastPeople.length === 0) {
    listHtml = `<p class="muted" style="text-align:center; padding: 14px 0;">Ainda não tens ex-parceiros nem encontros íntimos no teu passado.</p>`;
  } else {
    listHtml = `<div class="people-list" style="max-height: 55vh; overflow-y: auto;">`;
    pastPeople.forEach(f => {
      const aliveBadge = f.alive ? `${f.age} anos` : `🕯️ Falecido/a (${f.age} anos)`;
      const marital = f.maritalStatus ? ` · ${escapeHTML(f.maritalStatus)}` : "";
      const barColor = f.relationship > 40 ? "var(--success-color)" : "var(--danger-color)";
      listHtml += `
        <div class="person-card house-card" onclick="openFamilyInteractionModal('${f.id}')" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <div class="person-avatar">${renderAvatarImgHTML(f, false, f.name)}</div>
            <div style="flex: 1;">
              <strong>${escapeHTML(f.name)} ${escapeHTML(f.surname)}</strong>
              <small style="display:block; color: var(--text-muted);">${escapeHTML(f.relation)} · ${aliveBadge}${marital}</small>
            </div>
            ${f.alive ? `<span class="small-btn">Interagir ›</span>` : ""}
          </div>
          ${f.alive ? `
            <div style="display: flex; align-items: center; gap: 8px;">
              <small style="font-size: 0.75rem; color: var(--text-muted);">Relação:</small>
              <div class="bar" style="flex: 1; height: 6px; margin: 0;"><div class="fill" style="width: ${f.relationship}%; background-color: ${barColor};"></div></div>
              <small style="font-size: 0.75rem; font-weight: bold;">${f.relationship}%</small>
            </div>
          ` : ""}
        </div>
      `;
    });
    listHtml += `</div>`;
  }

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Passado">
      <h3>Passado ❤️‍🩹</h3>
      <p class="muted" style="margin-bottom: 8px;">Ex-parceiros/as, ex-amantes e encontros íntimos casuais.</p>
      ${listHtml}
      <button type="button" class="secondary-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function treatPartnerSti(memberId) {
  const member = game.family.find(f => f.id === memberId && f.alive);
  if (!member || !member.sti) return;
  const cost = member.sti.cost || 180;
  if (game.player.bank < cost) {
    showToast(`Precisas de ${money(cost)} para pagar o tratamento.`);
    return;
  }
  game.player.bank -= cost;
  const curedName = member.sti.name;
  member.sti = null;
  member.stiKnown = false;
  member.relationship = clamp(member.relationship + 12);
  game.player.happiness = clamp(game.player.happiness + 4);
  addFinanceEvent(`Tratamento médico de ${member.name}: -${money(cost)}.`);
  addEvent(`Pagaste o tratamento de ${member.name} e curou ${curedName}! 💊`, "positive");
  showToast(`${member.name} ficou curado/a!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function openFamilyInteractionModal(memberId) {
  const member = game.family.find(f => f.id === memberId);
  if (!member) return;

  if (!member.alive) {
    showToast(`${member.name} já faleceu.`);
    return;
  }

  const player = game.player;
  const isFriend = member.relation === "Amigo/a";
  const isPartner = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(member.relation);
  const isLover = member.relation === "Amante";
  const isCasualPast = member.relation === "Encontro Casual";
  const isEx = ["Ex-Parceiro/a", "Ex-Cônjuge", "Ex-Amante"].includes(member.relation);
  const isRomantic = isPartner || isLover || isCasualPast;
  const canAskDate = isFriend && player.age >= 16 && member.age >= 16;
  const canAskLover = isFriend && player.age >= 18 && member.age >= 18;
  const canMarry = isPartner && !["Esposa", "Marido", "Cônjuge"].includes(member.relation) && player.age >= 18 && member.age >= 18;
  const canIntimate = isRomantic && player.age >= 18 && member.age >= 18;
  const canAdopt = isPartner && player.age >= 18 && member.age >= 18 && member.sex === player.sex;
  const hasKnownSti = Boolean(member.sti && member.stiKnown);

  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card">
      <div class="modal-avatar">${renderAvatarImgHTML(member, false, member.name)}</div>
      <h3 style="text-align: center;">${escapeHTML(member.name)} ${escapeHTML(member.surname)}</h3>
      <p class="muted" style="text-align: center;">${escapeHTML(member.relation)} · ${member.age} anos${member.maritalStatus ? " · " + escapeHTML(member.maritalStatus) : ""}</p>
      ${hasKnownSti ? `<p style="text-align:center; color: var(--danger-color); font-size:0.85rem; margin-top:4px; font-weight:600;">🩺 IST ativa: ${escapeHTML(member.sti.name)}</p>` : ""}
      
      <div class="stat-bar" style="margin-top: 12px;">
        <span>Relação: <strong>${member.relationship}%</strong></span>
        <div class="bar"><div class="fill" style="width: ${member.relationship}%; background-color: ${member.relationship > 40 ? 'var(--success-color)' : 'var(--danger-color)'};"></div></div>
      </div>

      <div class="modal-buttons">
        <button class="primary-btn full-width" onclick="interactFamily('${member.id}', 'talk')">💬 Conversar / Passar Tempo</button>
        <button class="secondary-btn full-width" onclick="interactFamily('${member.id}', 'gift')">🎁 Dar Presente</button>
        ${canAskDate ? `<button class="primary-btn full-width" onclick="askFriendToDate('${member.id}')">💘 Pedir em Namoro</button>` : ""}
        ${canAskLover ? `<button class="secondary-btn full-width" onclick="askFriendToBeLover('${member.id}')">🔥 Convidar para Amante</button>` : ""}
        ${canIntimate ? `<button class="primary-btn full-width" onclick="interactFamily('${member.id}', 'intimate')">❤️ Ter Relação Íntima</button>` : ""}
        ${hasKnownSti ? `<button class="secondary-btn full-width" onclick="treatPartnerSti('${member.id}')">💊 Pagar Tratamento (${money(member.sti.cost || 180)})</button>` : ""}
        ${canAdopt ? `<button class="secondary-btn full-width" onclick="adoptChildWithPartner('${member.id}')">👶 Adotar Filho/a</button>` : ""}
        ${canMarry ? `<button class="primary-btn full-width" onclick="proposeMarriage('${member.id}')">💍 Pedir em Casamento</button>` : ""}
        ${isLover ? `<button class="primary-btn full-width" onclick="elopeWithLover('${member.id}')">✈️ Fugir com Amante</button>` : ""}
        ${isEx ? `<button class="primary-btn full-width" onclick="reconcileWithEx('${member.id}')">💞 Tentar Reconciliação</button>` : ""}
        <button class="secondary-btn full-width" onclick="interactFamily('${member.id}', 'money')">💶 Pedir Dinheiro</button>
        ${(isPartner || isLover) ? `<button class="danger-btn full-width" onclick="endRomanticRelation('${member.id}')">💔 ${isLover ? "Terminar Caso" : (["Esposa", "Marido", "Cônjuge"].includes(member.relation) ? "Divorciar" : "Terminar Relação")}</button>` : ""}
        <button class="danger-btn full-width" onclick="interactFamily('${member.id}', 'argue')">💢 Discutir</button>
      </div>

      <button class="small-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function interactFamily(memberId, action) {
  const member = game.family.find(f => f.id === memberId);
  if (!member || !member.alive) return;

  if (action === "talk") {
    const gain = randomNumber(4, 9);
    member.relationship = clamp(member.relationship + gain);
    game.player.happiness = clamp(game.player.happiness + 3);
    addEvent(`Tiveste uma ótima conversa com ${member.name} (${member.relation}).`, "positive");
    showToast(`Relação +${gain}%`);
  }
  else if (action === "gift") {
    if (game.player.bank < 50) {
      showToast("Não tens saldo suficiente.");
      return;
    }
    game.player.bank -= 50;
    const gain = randomNumber(10, 18);
    member.relationship = clamp(member.relationship + gain);
    game.player.happiness = clamp(game.player.happiness + 4);
    addEvent(`Ofereceste um presente a ${member.name}! 🎁`, "positive");
    showToast(`Presente entregue! Relação +${gain}%`);
  }
  else if (action === "intimate") {
    openIntimacyProtectionModal(member, { isCasual: false });
    return;
  }
  else if (action === "money") {
    if (member.age < 18) {
      showToast(`${member.name} ainda é menor de idade.`);
      return;
    }
    if (member.relationship >= 55 && Math.random() < 0.7) {
      const amount = randomNumber(100, 450);
      game.player.bank += amount;
      member.relationship = clamp(member.relationship - 4);
      addFinanceEvent(`${member.name} (${member.relation}) deu-te ${money(amount)}.`);
      addEvent(`${member.name} ajudou-te com ${money(amount)}! 💶`, "positive");
      showToast(`Recebeste ${money(amount)}!`);
    } else {
      member.relationship = clamp(member.relationship - 6);
      showToast(`${member.name} recusou o pedido de dinheiro.`);
    }
  }
  else if (action === "argue") {
    const loss = randomNumber(12, 22);
    member.relationship = clamp(member.relationship - loss);
    game.player.happiness = clamp(game.player.happiness - 6);
    addEvent(`Tiveste uma discussão séria com ${member.name}. 💢`, "negative");
    showToast(`Relação -${loss}%`);
  }

  closeCustomModal();
  saveGame();
  renderGame();
}

function renderFamilyTree() {
  let targetContainer = $("familyTree");
  if (!targetContainer) {
    const panels = document.querySelectorAll("#peopleTab .panel");
    if (panels.length >= 2) {
      targetContainer = panels[1].querySelector("div:last-child") || panels[1];
    }
  }
  if (!targetContainer) return;

  const parents = game.family.filter(f => f.relation === "Mãe" || f.relation === "Pai");
  const children = game.family.filter(f => f.relation === "Filho" || f.relation === "Filha");
  const others = game.family.filter(f => !["Mãe", "Pai", "Filho", "Filha"].includes(f.relation) && !isPastPerson(f));

  const renderBadge = p => `
    <span style="display:inline-flex; align-items:center; background:var(--bg-color); border:1px solid var(--border-color); padding:4px 8px; border-radius:6px; margin:2px; font-size:0.85rem;">
      <span class="tree-avatar">${renderAvatarImgHTML(p, false, p.name)}</span>
      ${p.alive ? "" : "🕯️ "}${escapeHTML(p.name)} (${escapeHTML(p.relation)}, ${p.age}a)
    </span>
  `;

  let html = `<div style="text-align: center; padding: 4px;">`;

  if (parents.length > 0) {
    html += `<div style="margin-bottom: 8px;"><small class="muted" style="display:block; margin-bottom: 4px;">Pais</small>`;
    parents.forEach(p => { html += renderBadge(p); });
    html += `</div><div style="color:var(--accent-color); font-weight:bold;">│</div>`;
  }

  html += `
    <div style="margin: 4px 0;">
      <span style="display:inline-flex; align-items:center; background:var(--accent-color); color:#fff; padding:6px 12px; border-radius:8px; font-weight:bold; font-size:0.9rem;">
        <span class="tree-avatar">${renderAvatarImgHTML(game.player, false, game.player.name)}</span>
        ⭐ ${escapeHTML(game.player.name)} (${game.player.age} anos)
      </span>
    </div>
  `;

  if (children.length > 0) {
    html += `<div style="color:var(--accent-color); font-weight:bold;">│</div><div style="margin-top: 6px;"><small class="muted" style="display:block; margin-bottom: 4px;">Filhos/as</small>`;
    children.forEach(c => { html += renderBadge(c); });
    html += `</div>`;
  }

  if (others.length > 0) {
    html += `<div style="margin-top: 8px;"><small class="muted" style="display:block; margin-bottom: 4px;">Relações & Outros</small>`;
    others.forEach(o => { html += renderBadge(o); });
    html += `</div>`;
  }

  html += `</div>`;
  targetContainer.innerHTML = html;
}

let currentPeopleFilter = "all";

function setPeopleFilter(filter) {
  currentPeopleFilter = filter || "all";
  renderPeople();
}

function matchesPeopleFilter(person, filter) {
  if (filter === "all") return true;
  const rel = person.relation;
  if (filter === "romance") return ["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado", "Amante"].includes(rel);
  if (filter === "friends") return rel === "Amigo/a";
  if (filter === "family") return !["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado", "Amante", "Amigo/a"].includes(rel);
  return true;
}

function getPeopleSortWeight(person) {
  if (!person.alive) return 99;
  const rel = person.relation;
  if (["Esposa", "Marido", "Cônjuge"].includes(rel)) return 1;
  if (["Namorada", "Namorado"].includes(rel)) return 2;
  if (rel === "Amante") return 3;
  if (rel === "Filha" || rel === "Filho") return 4;
  if (rel === "Mãe" || rel === "Pai") return 5;
  if (rel === "Amigo/a") return 7;
  return 6;
}

function renderPeople() {
  const container = $("peopleList");
  if (!container) return;
  container.innerHTML = "";

  const pregNotice = $("pregnancyNotice");
  if (pregNotice) {
    const preg = game.player.pendingPregnancy;
    if (preg) {
      pregNotice.classList.remove("hidden");
      pregNotice.innerHTML = `
        <div class="event-item positive" style="margin: 0;">
          🤰 <strong>Gravidez em curso</strong>${preg.partnerName ? ` (${escapeHTML(preg.partnerName)})` : ""} — O bebé nascerá ao avançares para o próximo ano!
        </div>
      `;
    } else {
      pregNotice.classList.add("hidden");
      pregNotice.innerHTML = "";
    }
  }

  document.querySelectorAll("[data-people-filter]").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.peopleFilter === currentPeopleFilter);
  });

  const pastCount = game.family.filter(isPastPerson).length;
  const pastBtnLabel = $("pastBtnLabel");
  const pastCountMeta = $("pastCountMeta");
  if (pastBtnLabel) {
    pastBtnLabel.textContent = "Passado ❤️‍🩹";
  }
  if (pastCountMeta) {
    pastCountMeta.textContent = pastCount > 0
      ? `${pastCount} ${pastCount === 1 ? "registo guardado" : "registos guardados"} · ex-parceiros e casuais`
      : "Ex-parceiros/as, ex-amantes e encontros casuais";
  }

  const activePeople = game.family
    .filter(f => !isPastPerson(f) && matchesPeopleFilter(f, currentPeopleFilter))
    .slice()
    .sort((a, b) => getPeopleSortWeight(a) - getPeopleSortWeight(b));

  if (activePeople.length === 0) {
    const emptyMsg = currentPeopleFilter === "all"
      ? "Sem familiares ou contactos registados."
      : "Sem contactos nesta categoria.";
    container.innerHTML = `<p class="muted">${emptyMsg}</p>`;
  } else {
    activePeople.forEach(f => {
      const aliveBadge = f.alive ? `${f.age} anos` : `🕯️ Falecido/a (${f.age} anos)`;
      const marital = f.maritalStatus ? ` · ${escapeHTML(f.maritalStatus)}` : "";
      const stiNote = f.alive && f.sti && f.stiKnown ? ` · 🩺 ${escapeHTML(f.sti.name)}` : "";
      const barColor = f.relationship > 40 ? "var(--success-color)" : "var(--danger-color)";
      container.innerHTML += `
        <div class="person-card house-card" onclick="openFamilyInteractionModal('${f.id}')" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <div class="person-avatar">${renderAvatarImgHTML(f, false, f.name)}</div>
            <div style="flex: 1;">
              <strong>${escapeHTML(f.name)} ${escapeHTML(f.surname)}</strong>
              <small style="display:block; color: var(--text-muted);">${escapeHTML(f.relation)} · ${aliveBadge}${marital}${stiNote}</small>
            </div>
            ${f.alive ? `<span class="small-btn">Interagir ›</span>` : ""}
          </div>
          ${f.alive ? `
            <div style="display: flex; align-items: center; gap: 8px;">
              <small style="font-size: 0.75rem; color: var(--text-muted);">Relação:</small>
              <div class="bar" style="flex: 1; height: 6px; margin: 0;"><div class="fill" style="width: ${f.relationship}%; background-color: ${barColor};"></div></div>
              <small style="font-size: 0.75rem; font-weight: bold;">${f.relationship}%</small>
            </div>
          ` : ""}
        </div>
      `;
    });
  }

  renderFamilyTree();
}

function doLifestyleActivity(type) {
  const player = game.player;
  if (player.prisonYears > 0 && type !== "gym") {
    showToast(`Estás na prisão (${player.prisonYears} ano(s) restantes).`);
    return;
  }

  if (type === "gym") {
    if (player.age < 14) { showToast("Ginásio disponível a partir dos 14 anos."); return; }
    const cost = player.prisonYears > 0 ? 0 : 60;
    if (player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
    player.bank -= cost;
    if (cost > 0) addFinanceEvent(`Ginásio: -${money(cost)}.`);
    if (!player.gymTrainedThisYear) {
      player.gymTrainedThisYear = true;
      player.health = clamp(player.health + 8);
      player.happiness = clamp(player.happiness + 4);
      addEvent(player.prisonYears > 0 ? "Treinaste no pátio da prisão! 💪" : "Treinaste no ginásio e melhoraste a forma física! 💪", "positive");
      showToast("Saúde +8%");
    } else {
      addEvent("Foste treinar outra vez ao ginásio! 💪", "positive");
    }
    saveGame();
    renderGame();
    if (!(player.prisonYears > 0) && Math.random() < 0.72) {
      triggerVenueRandomEvent("gym");
    }
    return;
  }

  if (player.didLifestyleActionThisYear) {
    showToast("Já fizeste esta atividade de estilo de vida este ano.");
    return;
  }
  if (type === "vacation") {
    const cost = 350;
    if (player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
    player.bank -= cost;
    player.happiness = clamp(player.happiness + 16);
    player.health = clamp(player.health + 3);
    player.didLifestyleActionThisYear = true;
    addEvent("Tiraste férias e recarregaste baterias! 🏖️", "positive");
    showToast("Felicidade +16%");
  } else if (type === "lottery") {
    if (player.age < 18) { showToast("Precisas de ter 18 anos para jogar na lotaria."); return; }
    const cost = 25;
    if (player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
    player.bank -= cost;
    player.didLifestyleActionThisYear = true;
    const roll = Math.random();
    if (roll < 0.004) {
      const prize = randomNumber(2500, 6000);
      player.bank += prize;
      player.jackpotWon = true;
      player.happiness = clamp(player.happiness + 20);
      addFinanceEvent(`Jackpot na lotaria: +${money(prize)}.`);
      addEvent(`🍀 Jackpot! Ganhaste ${money(prize)} na lotaria!`, "positive");
      addLocalNews({
        category: "🍀 Cidade",
        tone: "positive",
        title: `Sortudo/a de ${player.city} acerta no jackpot da lotaria e arrecada ${money(prize)}!`
      });
      showToast(`Jackpot de ${money(prize)}!`);
    } else if (roll < 0.04) {
      const prize = randomNumber(150, 350);
      player.bank += prize;
      player.happiness = clamp(player.happiness + 8);
      addFinanceEvent(`Prémio de lotaria: +${money(prize)}.`);
      addEvent(`🍀 Ganhaste ${money(prize)} na lotaria!`, "positive");
      showToast(`Prémio de ${money(prize)}!`);
    } else {
      addEvent("Jogaste na lotaria, mas não saiu desta vez. 🎟️", "neutral");
      showToast("Sem prémio desta vez.");
    }
  } else if (type === "crime") {
    if (player.age < 16) { showToast("Disponível a partir dos 16 anos."); return; }
    player.didLifestyleActionThisYear = true;
    if (Math.random() < 0.35) {
      const loot = randomNumber(250, 900);
      player.bank += loot;
      player.happiness = clamp(player.happiness + 6);
      addFinanceEvent(`Golpe bem-sucedido: +${money(loot)}.`);
      addEvent(`O golpe resultou e ganhaste ${money(loot)}! 🕶️`, "positive");
      showToast(`Ganhaste ${money(loot)}!`);
    } else if (player.age >= 18 && Math.random() < 0.5) {
      const years = randomNumber(1, 3);
      const fine = randomNumber(250, 700);
      player.bank -= fine;
      player.prisonYears = years;
      player.criminalRecord = true;
      player.cleanYears = 0;
      if (player.job && !player.retired) {
        player.job = "";
        player.salary = 0;
      }
      player.health = clamp(player.health - 8);
      player.happiness = clamp(player.happiness - 20);
      addFinanceEvent(`Multa judicial: -${money(fine)}.`);
      const jailMsg = `⚖️ Foste condenado/a a ${years} ${years === 1 ? "ano" : "anos"} de prisão e pagaste ${money(fine)} de multa!`;
      addEvent(jailMsg, "negative");
      addLocalNews({
        category: "🚨 Polícia",
        tone: "negative",
        title: `Tribunal de ${player.city} condena ${player.name} ${player.surname} a ${years} ${years === 1 ? "ano" : "anos"} de prisão.`
      });
      saveGame();
      renderGame();
      showEventNotificationModal("⚖️ Condenação Judicial", jailMsg);
      return;
    } else {
      const fine = randomNumber(300, 1100);
      player.bank -= fine;
      player.criminalRecord = true;
      player.cleanYears = 0;
      player.health = clamp(player.health - 10);
      player.happiness = clamp(player.happiness - 12);
      addFinanceEvent(`Multa/perda por atividade ilegal: -${money(fine)}.`);
      addEvent(`Foste apanhado/a e perdeste ${money(fine)}! 🚨`, "negative");
      addLocalNews({
        category: "🚨 Polícia",
        tone: "negative",
        title: `Polícia de ${player.city} detém suspeito/a após tentativa falhada de golpe no centro da cidade.`
      });
      showToast(`Apanhado/a! Perdeste ${money(fine)}.`);
    }
  }

  saveGame();
  renderGame();
}

function triggerRandomEvent() {
  if (!game || !game.player.alive) return;
  const age = game.player.age;
  const validEvents = lifeEventsPool.filter(ev =>
    age >= ev.minAge &&
    age <= ev.maxAge &&
    (!ev.condition || ev.condition())
  );
  if (validEvents.length === 0 || Math.random() > 0.45) return;
  const ev = randomFrom(validEvents);
  const eventText = typeof ev.text === "function" ? ev.text() : ev.text;
  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card">
      <h3>⚠️ Acontecimento</h3>
      <p>${escapeHTML(eventText)}</p>
      <div class="modal-buttons" id="eventOptionsContainer"></div>
    </div>
  `;
  modal.classList.remove("hidden");

  const btnContainer = $("eventOptionsContainer");
  btnContainer.innerHTML = "";
  ev.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.className = `${idx === 0 ? "primary-btn" : "secondary-btn"} full-width`;
    btn.textContent = typeof opt.text === "function" ? opt.text() : opt.text;
    btn.addEventListener("click", () => {
      opt.effect();
      modal.classList.add("hidden");
      saveGame();
      renderGame();
    });
    btnContainer.appendChild(btn);
  });
}

function getIllnessInfo(ill) {
  if (!ill) return null;
  const allIllnesses = [...commonIllnesses, ...(typeof stiIllnesses !== "undefined" ? stiIllnesses : [])];
  const known = allIllnesses.find(i => i.name === ill.name);
  return { ...ill, symptom: ill.symptom || known?.symptom || "mal-estar geral" };
}

function checkRandomIllness() {
  const player = game.player;
  if (player.illness || player.age < 3) return;
  const chance = 0.06 + (player.age * 0.001) - ((player.health - 50) * 0.001);
  if (Math.random() >= chance) return;

  const pool = commonIllnesses
    .filter(i => player.age >= i.minAge)
    .map(i => ({ ill: i, w: Math.max(0, i.weight(player.age)) }))
    .filter(x => x.w > 0);
  if (!pool.length) return;

  let roll = Math.random() * pool.reduce((sum, x) => sum + x.w, 0);
  let chosen = pool[pool.length - 1].ill;
  for (const x of pool) {
    roll -= x.w;
    if (roll <= 0) { chosen = x.ill; break; }
  }

  const { name, severity, cost, healthImpact, specialty, symptom } = chosen;
  player.illness = { name, severity, cost, healthImpact, specialty, symptom };
  addEvent(`⚠️ Foi-te diagnosticado/a: ${name}. Sintomas: ${symptom}. Procura ${specialtyLabels[specialty]}.`, "negative");
}

function processHealthYear() {
  const player = game.player;

  if (player.hasHealthInsurance) {
    if (player.bank >= 220) {
      player.bank -= 220;
      addFinanceEvent("Seguro de saúde anual: -220 €.");
    } else {
      player.hasHealthInsurance = false;
      addEvent("⚠️ O teu seguro de saúde foi cancelado por falta de saldo.", "negative");
    }
  }

  if (player.illness && player.illness.severity === "Baixa" && Math.random() < 0.4) {
    addEvent(`Recuperaste sozinho/a de: ${player.illness.name}. 💪`, "positive");
    player.illness = null;
  }

  checkRandomIllness();

  if (player.illness) {
    player.health = clamp(player.health - player.illness.healthImpact);
  } else {
    const recovery = player.age < 40 ? randomNumber(3, 6) : player.age < 60 ? randomNumber(1, 3) : 0;
    const aging = player.age >= 60 ? randomNumber(1, 3) : 0;
    player.health = clamp(player.health + recovery - aging);
  }

  if (player.health > 0 && player.health < 30) {
    addEvent(`🚨 A tua saúde está em ${Math.round(player.health)}%. Procura ajuda no Centro Médico!`, "negative");
    showToast(`⚠️ Saúde crítica: ${Math.round(player.health)}%`);
  }
}

function getCauseOfDeath() {
  const player = game.player;
  if (player.health <= 0) {
    if (player.illness) return `Complicações de ${player.illness.name}`;
    return player.age >= 60 ? "Fragilidade da idade avançada" : "Saúde debilitada";
  }
  return "Causas naturais (velhice)";
}

function getMedicalCost(rawCost) {
  const factor = game?.player?.hasHealthInsurance ? 0.4 : 1;
  return Math.max(10, Math.round((rawCost || 0) * factor));
}

function renderHealthInsuranceBanner() {
  const meta = $("healthInsuranceStatusMeta");
  const btn = $("toggleHealthInsuranceBtn");
  if (!meta || !btn || !game) return;
  const active = Boolean(game.player.hasHealthInsurance);
  meta.textContent = active
    ? `Ativo (${money(220)}/ano) · 60% de desconto em consultas e cirurgias`
    : `Sem seguro · 60% de desconto por ${money(220)}/ano`;
  btn.textContent = active ? "Cancelar" : "Ativar";
}

function toggleHealthInsurance() {
  if (!game) return;
  const player = game.player;
  if (player.hasHealthInsurance) {
    player.hasHealthInsurance = false;
    addEvent("Cancelaste o teu seguro de saúde.", "neutral");
    showToast("Seguro de saúde cancelado.");
  } else {
    if (player.bank < 220) {
      showToast(`Precisas de ${money(220)} para ativar o seguro.`);
      return;
    }
    player.bank -= 220;
    player.hasHealthInsurance = true;
    addFinanceEvent(`Subscrição de seguro de saúde: -${money(220)}.`);
    addEvent("Ativaste o seguro de saúde (60% de desconto médico)! 🛡️", "positive");
    showToast("Seguro de saúde ativo!");
  }
  renderHealthInsuranceBanner();
  saveGame();
  renderGame();
}

function setMedicalCenterOpen(isOpen) {
  const hub = $("activitiesHub");
  const content = $("medicalCenterContent");
  const actionContainer = $("healthActionContainer");
  if (!hub || !content) return;

  if (isOpen) {
    hub.classList.add("hidden");
    content.classList.remove("hidden");
    renderHealthInsuranceBanner();
  } else {
    content.classList.add("hidden");
    hub.classList.remove("hidden");
    if (actionContainer) actionContainer.innerHTML = "";
  }
}

function openHealthSpecialty(specialty, customNote = "") {
  const container = $("healthActionContainer");
  if (!container || !game) return;
  const ill = game.player.illness;
  const matches = Boolean(ill && ill.specialty === specialty);

  const base = {
    familyDoctor: { title: "👨‍⚕️ Médico de Família", desc: "Consulta de rotina e doenças comuns.", cost: 40 },
    stiTest: { title: "🧪 Teste de IST (Rastreio Sexual)", desc: "Análise clínica confidencial para deteção de infeções sexualmente transmissíveis.", cost: 65 },
    urgency: { title: "🚑 Urgências Hospitalares", desc: "Atendimento imediato.", cost: 100 },
    cardiology: { title: "❤️ Cardiologia", desc: "Tratamento cardiovascular.", cost: 250 },
    orthopedics: { title: "🦴 Ortopedia", desc: "Tratamento de lesões.", cost: 180 },
    psychiatry: { title: "🧠 Psiquiatria", desc: "Saúde mental.", cost: 200 },
    oncology: { title: "🎗️ Oncologia", desc: "Rastreio e tratamento oncológico.", cost: 150 }
  }[specialty] || { title: "Centro Clínico", desc: "Serviços médicos especializados.", cost: 100 };

  let mode = "visit";
  let cost = getMedicalCost(base.cost);
  let label = `Efetuar Consulta (${money(cost)})`;
  let extra = customNote;

  if (specialty === "urgency") {
    mode = "urgency";
    label = `Ir às Urgências (${money(cost)})`;
  } else if (specialty === "stiTest") {
    mode = "stiTest";
    label = `Fazer Teste de IST (${money(cost)})`;
  } else if (matches) {
    mode = "treat";
    cost = getMedicalCost(Math.max(base.cost, ill.cost || base.cost));
    label = `Iniciar Tratamento (${money(cost)})`;
    extra = `<p style="margin-top: 6px;">Diagnóstico atual: <strong style="color: var(--danger-color);">${escapeHTML(ill.name)}</strong></p>`;
  } else if (specialty === "oncology") {
    label = `Fazer Rastreio (${money(cost)})`;
  }

  const canDirectTreatSti = specialty === "stiTest" && ill && isStiIllness(ill);
  const directStiCost = canDirectTreatSti ? getMedicalCost(ill.cost || 150) : 0;
  const canSurgery = matches && ill.severity === "Alta";
  const surgeryCost = canSurgery ? getMedicalCost(Math.round((ill.cost || 3000) * 1.4)) : 0;

  container.innerHTML = `
    <div class="panel" style="margin-top: 12px;">
      <h3>${base.title}</h3>
      <p class="muted">${base.desc}</p>
      ${extra}
      <button class="primary-btn full-width" style="margin-top: 10px;" id="execHealthBtn">${label}</button>
      ${canSurgery ? `<button class="secondary-btn full-width" style="margin-top: 8px;" id="execSurgeryBtn">🏥 Cirurgia Especializada (${money(surgeryCost)})</button>` : ""}
      ${canDirectTreatSti ? `<button class="secondary-btn full-width" style="margin-top: 8px;" id="treatStiDirectBtn">💊 Tratar ${escapeHTML(ill.name)} (${money(directStiCost)})</button>` : ""}
    </div>
  `;
  $("execHealthBtn").onclick = () => executeHealthAction(mode, cost, specialty);
  if (canSurgery && $("execSurgeryBtn")) {
    $("execSurgeryBtn").onclick = () => executeHealthAction("surgery", surgeryCost, specialty);
  }
  if (canDirectTreatSti && $("treatStiDirectBtn")) {
    $("treatStiDirectBtn").onclick = () => executeHealthAction("treat", directStiCost, ill.specialty || "familyDoctor", "stiTest");
  }
}

function executeHealthAction(mode, cost, specialty, returnTab = specialty) {
  const player = game.player;
  if (player.bank < cost) { showToast("Saldo insuficiente."); return; }
  player.bank -= cost;

  const ill = player.illness;
  let customNote = "";

  if (mode === "urgency") {
    player.health = clamp(player.health + 12);
    showToast("Urgência efetuada.");
  } else if (mode === "stiTest") {
    if (ill && isStiIllness(ill)) {
      customNote = `<p style="margin-top: 8px; color: var(--danger-color); font-weight: 600;">Resultado positivo: detetada ${escapeHTML(ill.name)} (${escapeHTML(ill.symptom)}).</p>`;
      addEvent(`🧪 Teste de IST positivo: ${ill.name}.`, "negative");
      showToast(`Teste positivo: ${ill.name}`);
    } else {
      player.happiness = clamp(player.happiness + 2);
      customNote = `<p style="margin-top: 8px; color: var(--success-color); font-weight: 600;">Resultado negativo: nenhuma IST detetada.</p>`;
      addEvent("🧪 Fizeste um Teste de IST: resultado negativo.", "positive");
      showToast("Teste de IST negativo!");
    }
  } else if (mode === "surgery" && ill) {
    addEvent(`🏥 Cirurgia concluída com sucesso! Curaste ${ill.name}.`, "positive");
    player.illness = null;
    player.health = clamp(player.health + 35);
    showToast("Cirurgia bem-sucedida! Saúde +35%");
  } else if (mode === "treat" && ill && ill.specialty === specialty) {
    addEvent(`Curaste com sucesso: ${ill.name}! 🎉`, "positive");
    player.illness = null;
    player.health = clamp(player.health + 25);
    showToast("Tratamento bem-sucedido!");
  } else if (specialty === "familyDoctor") {
    player.health = clamp(player.health + 3);
    if (ill) {
      showToast(`Atenção: tens ${ill.name}. Procura ${specialtyLabels[ill.specialty] || "um especialista"}.`);
    } else {
      showToast("Check-up limpo!");
    }
  } else {
    player.health = clamp(player.health + 2);
    showToast(specialty === "oncology" ? "Rastreio concluído: nada de preocupante." : "Consulta concluída: nada a tratar nesta especialidade.");
  }

  saveGame();
  renderGame();
  openHealthSpecialty(returnTab, customNote);
}

function checkAchievements() {
  if (!game || !game.player) return;
  const p = game.player;
  if (p.job && !p.retired) unlockTrophy("first_job");
  if ((p.educationLevel || 0) >= 3) unlockTrophy("uni_grad");
  if ((game.properties || []).length > 0) unlockTrophy("homeowner");
  if ((game.businesses || []).length > 0) unlockTrophy("entrepreneur");
  if ((game.family || []).some(f => f.alive && ["Esposa", "Marido", "Cônjuge"].includes(f.relation))) unlockTrophy("married");
  if ((game.family || []).some(f => f.relation === "Filho" || f.relation === "Filha")) unlockTrophy("parent");
  if (getTotalWealth() >= 1000000) unlockTrophy("millionaire");
  if (p.jackpotWon) unlockTrophy("jackpot");
  if ((game.generation || 1) > 1) unlockTrophy("legacy");
  if ((p.age || 0) >= 100) unlockTrophy("centenarian");
}

function openAchievementsModal() {
  if (typeof checkAchievements === "function") checkAchievements();
  const unlocked = getUnlockedTrophies();
  const list = typeof achievementsCatalog !== "undefined" ? achievementsCatalog : [];
  const modal = $("customModal");
  if (!modal) return;

  const rowsHtml = list.map(t => {
    const isUnlocked = unlocked.includes(t.id);
    return `
      <div class="trophy-row ${isUnlocked ? "unlocked" : "locked"}">
        <span style="font-size: 1.4rem; flex-shrink: 0;">${isUnlocked ? t.icon : "🔒"}</span>
        <div style="flex: 1; min-width: 0;">
          <strong style="display:block; font-size: 0.92rem;">${escapeHTML(t.title)}</strong>
          <small class="muted">${escapeHTML(t.desc)}</small>
        </div>
        <span style="font-size: 0.85rem; font-weight: 700; color: ${isUnlocked ? "var(--success-color)" : "var(--text-muted)"};">${isUnlocked ? "✓" : "—"}</span>
      </div>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Troféus de Vida">
      <h3>🏆 Troféus de Vida (${unlocked.length}/${list.length})</h3>
      <p class="muted" style="margin-bottom: 10px;">Os teus troféus ficam guardados entre gerações e vidas.</p>
      <div class="people-list" style="max-height: 55vh; overflow-y: auto;">
        ${rowsHtml}
      </div>
      <button type="button" class="secondary-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function clearCriminalRecord() {
  if (!game) return;
  const player = game.player;
  if (player.prisonYears > 0) {
    showToast("Não podes limpar o cadastro enquanto cumpres pena.");
    return;
  }
  const fee = 2500;
  if (player.bank < fee) {
    showToast(`Precisas de ${money(fee)} para pagar os advogados.`);
    return;
  }
  player.bank -= fee;
  player.criminalRecord = false;
  player.cleanYears = 0;
  addFinanceEvent(`Reabilitação jurídica / limpar cadastro: -${money(fee)}.`);
  addEvent("⚖️ Contrataste advogados e limpaste o teu registo criminal!", "positive");
  showToast("Registo criminal limpo!");
  closeCustomModal();
  saveGame();
  renderGame();
}

function openSettingsModal() {
  if (!game) return;
  const player = game.player;
  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Definições">
      <h3>⚙️ Definições & Perfil</h3>
      <div class="form-grid-2" style="margin-top: 10px;">
        <div class="input-group">
          <label>Nome</label>
          <input type="text" id="settingsNameInput" maxlength="25" value="${escapeHTML(player.name)}">
        </div>
        <div class="input-group">
          <label>Apelido</label>
          <input type="text" id="settingsSurnameInput" maxlength="25" value="${escapeHTML(player.surname)}">
        </div>
      </div>
      <div class="input-group">
        <label>Orientação Sexual</label>
        <select id="settingsOrientationSelect">
          <option value="Heterossexual" ${player.orientation === "Heterossexual" ? "selected" : ""}>Heterossexual</option>
          <option value="Homossexual" ${player.orientation === "Homossexual" ? "selected" : ""}>Homossexual</option>
          <option value="Bissexual" ${player.orientation === "Bissexual" ? "selected" : ""}>Bissexual</option>
        </select>
      </div>
      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="saveSettingsProfileBtn">💾 Guardar Alterações</button>
        <button type="button" class="secondary-btn full-width" id="settingsTimeStepBtn">⏱️ Botão de Avanço (${escapeHTML(getAdvanceStepOption().label)})</button>
        <button type="button" class="secondary-btn full-width" id="settingsAvatarBtn">✏️ Editar Avatar</button>
        <button type="button" class="secondary-btn full-width" id="settingsTrophiesBtn">🏆 Troféus de Vida</button>
        ${player.criminalRecord && !player.prisonYears ? `<button type="button" class="secondary-btn full-width" onclick="clearCriminalRecord()">⚖️ Limpar Registo Criminal (${money(2500)})</button>` : ""}
        <button type="button" class="danger-btn full-width" id="settingsResetLifeBtn">✨ Começar Nova Vida</button>
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("saveSettingsProfileBtn").onclick = () => {
    const newName = ($("settingsNameInput")?.value || "").trim();
    const newSurname = ($("settingsSurnameInput")?.value || "").trim();
    if (!newName || !newSurname) {
      showToast("Nome e apelido não podem ficar vazios.");
      return;
    }
    player.name = newName;
    player.surname = newSurname;
    player.orientation = $("settingsOrientationSelect")?.value || player.orientation;
    saveGame();
    renderGame();
    closeCustomModal();
    showToast("Definições guardadas!");
  };

  $("settingsTimeStepBtn").onclick = () => openTimeStepSettingsModal();
  $("settingsAvatarBtn").onclick = () => openAppearanceModal("game");
  $("settingsTrophiesBtn").onclick = () => openAchievementsModal();
  $("settingsResetLifeBtn").onclick = () => {
    openConfirmModal({
      title: "✨ Começar Nova Vida",
      message: "Queres mesmo abandonar esta vida e regressar ao ecrã inicial?",
      confirmText: "Sim, Nova Vida",
      confirmClass: "danger-btn",
      onConfirm: () => {
        localStorage.removeItem(SAVE_KEY);
        location.reload();
      }
    });
  };
}

function openTimeStepSettingsModal() {
  if (!game) return;
  const modal = $("customModal");
  if (!modal) return;
  const activeMonths = getAdvanceMonths();

  const optionsHtml = TIME_STEP_OPTIONS.map(opt => {
    const isActive = opt.months === activeMonths;
    return `
      <button type="button" class="timestep-option-btn${isActive ? " active" : ""}" data-timestep-months="${opt.months}">
        <span class="timestep-option-main">
          <strong>${escapeHTML(opt.btnText)} (${escapeHTML(opt.label)})</strong>
          <small>${escapeHTML(opt.desc)}</small>
        </span>
        <span class="timestep-check">${isActive ? "✓ Ativo" : "Escolher"}</span>
      </button>
    `;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Ritmo de Avanço">
      <h3>⏱️ Botão de Avanço no Jogo</h3>
      <p class="muted" style="margin: 6px 0 12px;">Troca quanto tempo avança cada vez que carregas no botão principal.</p>
      <div class="button-list" id="timeStepOptionsList">
        ${optionsHtml}
      </div>
      <div class="modal-buttons">
        <button type="button" class="secondary-btn full-width" id="backToSettingsBtn">← Voltar às Definições</button>
        <button type="button" class="small-btn full-width" onclick="closeCustomModal()">Fechar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("timeStepOptionsList")?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-timestep-months]");
    if (!btn) return;
    const chosen = setAdvanceMonths(Number(btn.dataset.timestepMonths));
    const opt = getAdvanceStepOption(chosen);
    saveGame();
    renderHome();
    showToast(`Botão alterado para ${opt.btnText}!`);
    openTimeStepSettingsModal();
  });

  $("backToSettingsBtn")?.addEventListener("click", openSettingsModal);
}

function continueLegacyAsChild(childId) {
  if (!game) return;
  const heir = (game.family || []).find(f => f.id === childId && f.alive);
  if (!heir) return;

  const deceased = game.player;
  const livingChildren = game.family.filter(f => f.alive && (f.relation === "Filho" || f.relation === "Filha"));
  const netWealth = Math.max(0, getTotalWealth());
  const share = livingChildren.length > 0 ? Math.round(netWealth / livingChildren.length) : netWealth;

  // Converte família sobrevivente para o ponto de vista do herdeiro
  const updatedFamily = [];
  game.family.forEach(f => {
    if (f.id === heir.id) return;
    const copy = { ...f };
    if (["Esposa", "Marido", "Cônjuge"].includes(f.relation)) {
      copy.relation = f.sex === "Feminino" ? "Mãe" : "Pai";
      copy.maritalStatus = "Viúvo/a";
    } else if (f.relation === "Filho" || f.relation === "Filha") {
      copy.relation = "Irmão/ã";
    } else if (f.relation === "Mãe" || f.relation === "Pai") {
      copy.relation = f.sex === "Feminino" ? "Avó" : "Avô";
    } else if (["Namorado", "Namorada", "Amante"].includes(f.relation) || isPastPerson(f)) {
      return;
    }
    updatedFamily.push(copy);
  });

  const heirAge = heir.age || 0;
  let edu = "Sem escolaridade";
  let eduLvl = 0;
  if (heirAge >= 22) { edu = "Ensino secundário"; eduLvl = 2; }
  else if (heirAge >= 17) { edu = "Ensino secundário"; eduLvl = 2; }
  else if (heirAge >= 14) { edu = "Ensino básico"; eduLvl = 1; }

  const nextPlayer = {
    id: createId("player"),
    name: heir.name,
    surname: heir.surname || deceased.surname,
    sex: heir.sex,
    orientation: "Heterossexual",
    country: deceased.country,
    city: deceased.city,
    avatarCustom: { ...(heir.avatarCustom || createDefaultAvatarCustom(heir.sex, 1)), enabled: true },
    age: heirAge,
    alive: true,
    health: 95,
    happiness: 75,
    education: edu,
    educationLevel: eduLvl,
    job: "",
    salary: 0,
    bank: share + 500,
    debt: 0,
    personalDebt: 0,
    expenses: 0,
    licenses: { carB: false, bikeAM: false, bikeA1: false, bikeA2: false, bikeA: false },
    bankAccount: null,
    activeRental: null,
    illness: null,
    hasHealthInsurance: false,
    prisonYears: 0,
    criminalRecord: false,
    cleanYears: 0,
    jackpotWon: false,
    maxAge: randomNumber(80, 108)
  };

  game = {
    player: nextPlayer,
    family: updatedFamily,
    socialPeople: [],
    events: [],
    financeHistory: [],
    localNews: game.localNews || [],
    properties: [],
    marketListings: [],
    businesses: [],
    vehicles: [],
    generation: (game.generation || 1) + 1,
    year: game.year,
    month: 0,
    salaryPaidMonthsThisYear: 0,
    advanceMonths: getAdvanceMonths(),
    started: true
  };

  initializeEducation(nextPlayer);
  generateYearlyMarket();
  generateYearlyCareerOffers();
  addFinanceEvent(`Herança da ${game.generation - 1}.ª geração: +${money(share)}.`);
  addEvent(`👑 Herdaste o legado de ${deceased.name} ${deceased.surname} (${game.generation}.ª geração) com ${money(share)}!`, "positive");
  addLocalNews({
    category: "👑 Cidade",
    tone: "positive",
    title: `${nextPlayer.name} ${nextPlayer.surname} assume legado familiar em ${nextPlayer.city} após falecimento de ${deceased.name}.`
  });

  $("deathScreen").classList.add("hidden");
  $("gameScreen").classList.remove("hidden");
  showTab("homeTab");
  saveGame();
  renderGame();
}

function triggerDeath(cause = "Causas naturais") {
  const player = game.player;
  player.alive = false;
  player.causeOfDeath = cause;
  checkAchievements();
  localStorage.removeItem(SAVE_KEY);

  $("gameScreen").classList.add("hidden");
  $("deathScreen").classList.remove("hidden");

  $("tombstoneName").textContent = `${player.name} ${player.surname}`;
  $("tombstoneYears").textContent = `${game.year - player.age} - ${game.year} (${player.age} anos)`;
  $("tombstoneQuote").textContent = `"${randomFrom(tombstoneQuotes)}"`;

  $("deathReportStats").innerHTML = `
    <div class="info-row"><span>Causa da morte</span><strong style="color: var(--danger-color);">${escapeHTML(cause)}</strong></div>
    <div class="info-row"><span>Património Final</span><strong>${money(getTotalWealth())}</strong></div>
    <div class="info-row"><span>Profissão</span><strong>${escapeHTML(player.job || "Nenhuma")}</strong></div>
    <div class="info-row"><span>Escolaridade</span><strong>${escapeHTML(player.education)}</strong></div>
    <div class="info-row"><span>Geração</span><strong>${game.generation || 1}.ª</strong></div>
  `;

  const livingChildren = (game.family || []).filter(f => f.alive && (f.relation === "Filho" || f.relation === "Filha"));
  const heirsSection = $("legacyHeirsSection");
  const heirsList = $("legacyHeirsList");
  if (heirsSection && heirsList) {
    if (livingChildren.length > 0) {
      heirsSection.classList.remove("hidden");
      const share = Math.round(Math.max(0, getTotalWealth()) / livingChildren.length);
      heirsList.innerHTML = livingChildren.map(c => `
        <button type="button" class="menu-row" style="border: 1px solid var(--border-color); border-radius: 12px;" onclick="continueLegacyAsChild('${c.id}')">
          <div class="person-avatar">${renderAvatarImgHTML(c, false, c.name)}</div>
          <span class="menu-row-text">
            <strong>${escapeHTML(c.name)} ${escapeHTML(c.surname || player.surname)}</strong>
            <small>${escapeHTML(c.relation)} · ${c.age} anos · Herança: ${money(share)}</small>
          </span>
          <span class="menu-chevron">›</span>
        </button>
      `).join("");
    } else {
      heirsSection.classList.add("hidden");
      heirsList.innerHTML = "";
    }
  }

  $("newLifeBtn").onclick = () => {
    localStorage.removeItem(SAVE_KEY);
    location.reload();
  };
}

function buildLocalNewsActorName() {
  const candidates = (game?.family || []).filter(f => f.alive && f.age >= 16);
  if (candidates.length > 0 && Math.random() < 0.6) {
    const chosen = randomFrom(candidates);
    return `${chosen.name} ${chosen.surname} (${chosen.relation})`;
  }
  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  return `${generateName(sex)} ${randomFrom(sampleSurnames)}`;
}

function buildLocalVipName() {
  const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
  return `${generateName(sex)} ${randomFrom(sampleSurnames)}`;
}

function generateAnnualLocalNews(count = 2) {
  if (!game || typeof localNewsTemplates === "undefined") return;
  const ctx = {
    city: game.player.city || "Lisboa",
    country: game.player.country || "Portugal",
    npc: buildLocalNewsActorName(),
    vip: buildLocalVipName()
  };

  if (count >= 1 && localNewsTemplates.global.length > 0) {
    const globalStory = randomFrom(localNewsTemplates.global)(ctx);
    addLocalNews(globalStory);
  }
  if (count >= 2 && localNewsTemplates.scandals.length > 0) {
    const scandalStory = randomFrom(localNewsTemplates.scandals)({
      ...ctx,
      npc: buildLocalNewsActorName(),
      vip: buildLocalVipName()
    });
    addLocalNews(scandalStory);
  }
}

function openLocalNewsArchiveModal() {
  if (!game) return;
  const list = game.localNews || [];
  const modal = $("customModal");
  if (!modal) return;

  let itemsHtml = "";
  if (list.length === 0) {
    itemsHtml = `<p class="muted">Sem edições arquivadas neste momento.</p>`;
  } else {
    itemsHtml = `<div class="news-feed" style="max-height: 55vh; overflow-y: auto; margin-top: 8px;">`;
    list.forEach(item => {
      const toneClass = item.tone === "negative" ? "tone-negative" : (item.tone === "positive" ? "tone-positive" : "");
      itemsHtml += `
        <div class="news-item">
          <div class="news-meta ${toneClass}">
            <span>${escapeHTML(item.category)}</span>
            <span aria-hidden="true">·</span>
            <span>${escapeHTML(String(item.year || game.year))}</span>
            ${item.city ? `<span aria-hidden="true">·</span><span>${escapeHTML(item.city)}</span>` : ""}
          </div>
          <div class="news-title">${escapeHTML(item.title)}</div>
        </div>
      `;
    });
    itemsHtml += `</div>`;
  }

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Notícias Locais">
      <h3>🗞️ Jornal de ${escapeHTML(game.player.city)}</h3>
      <p class="muted">Últimas notícias globais, acontecimentos e escândalos da cidade.</p>
      ${itemsHtml}
      <button type="button" class="secondary-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function processAnnualRollover() {
  const player = game.player;
  const prevAge = player.age;
  player.age += 1;
  game.year += 1;

  const paidMonths = Number(game.salaryPaidMonthsThisYear) || 0;
  const remainingMonths = Math.max(0, 12 - paidMonths);
  if (!(player.prisonYears > 0) && player.salary > 0 && remainingMonths > 0) {
    player.bank += Math.round((player.salary * remainingMonths) / 12);
  }
  game.salaryPaidMonthsThisYear = 0;

  player.studiedThisYear = false;
  player.workedHardThisYear = false;
  player.askedRaiseThisYear = false;
  player.didLifestyleActionThisYear = false;
  player.gymTrainedThisYear = false;
  player.socialHappinessCountThisYear = 0;
  player.metPersonThisYear = false;
  player.hadChildThisYear = false;
  player.didCasualThisYear = false;
  player.didLoverThisYear = false;

  if (prevAge < 18 && player.age >= 18 && player.avatarCustom?.facialHair !== "none") {
    addEvent("Completaste 18 anos e a barba cresceu! 🧔", "positive");
  }

  const familyNotices = processFamilyYear();

  if (player.prisonYears > 0) {
    player.prisonYears = Math.max(0, player.prisonYears - 1);
    if (player.prisonYears === 0) {
      const freeMsg = "🔓 Cumpriste a tua pena e foste libertado/a da prisão!";
      addEvent(freeMsg, "positive");
      familyNotices.push(freeMsg);
    }
  } else {
    if (player.criminalRecord) {
      player.cleanYears = (player.cleanYears || 0) + 1;
      if (player.cleanYears >= 10) {
        player.criminalRecord = false;
        player.cleanYears = 0;
        addEvent("📜 O teu registo criminal foi limpo após 10 anos de bom comportamento!", "positive");
      }
    }
    processCareerYear();
  }

  processSchoolYear();
  processFurtherEducation();
  processHousingYear();
  processVehiclesYear();
  processBusinessesYear();
  settleFinances();
  processHealthYear();
  generateYearlyMarket();
  generateYearlyCareerOffers();
  generateAnnualLocalNews(2);

  return familyNotices;
}

function advanceYear() {
  if (!game || !game.player.alive) return;
  const player = game.player;
  const stepMonths = getAdvanceMonths();

  game.month = (Number(game.month) || 0) + stepMonths;
  game.salaryPaidMonthsThisYear = Number(game.salaryPaidMonthsThisYear) || 0;

  if (game.month < 12) {
    const unpaidMonths = Math.max(0, 12 - game.salaryPaidMonthsThisYear);
    const payMonths = Math.min(stepMonths, unpaidMonths);
    if (!(player.prisonYears > 0) && player.salary > 0 && payMonths > 0) {
      player.bank += Math.round((player.salary * payMonths) / 12);
      game.salaryPaidMonthsThisYear += payMonths;
    }

    settleFinances();
    if (Math.random() < (stepMonths / 12) * 0.55) {
      generateAnnualLocalNews(1);
    }

    if (player.health <= 0) {
      triggerDeath(getCauseOfDeath());
      return;
    }

    checkAchievements();
    saveGame();
    renderGame();

    if (Math.random() < (stepMonths / 12) * 0.7) {
      triggerRandomEvent();
    }
    return;
  }

  let allNotices = [];
  while (game.month >= 12) {
    game.month -= 12;
    const yearNotices = processAnnualRollover();
    allNotices = allNotices.concat(yearNotices);
    if (player.age >= player.maxAge || player.health <= 0) {
      triggerDeath(getCauseOfDeath());
      return;
    }
  }

  checkAchievements();
  saveGame();
  renderGame();

  if (allNotices.length > 0) {
    showEventNotificationModal("⚠️ Acontecimento", allNotices.join("\n\n"));
  } else {
    triggerRandomEvent();
  }
}
