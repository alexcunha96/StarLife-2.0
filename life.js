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
  player.secondaryArea ??= null;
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
  player.prisonMonths ??= player.prisonYears > 0 ? player.prisonYears * 12 : 0;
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
  if (stage && player.age <= 17) {
    if (player.age >= 15 && !player.secondaryArea && typeof SECONDARY_SCHOOL_AREAS !== "undefined") {
      player.secondaryArea = SECONDARY_SCHOOL_AREAS[0].id;
    }
    const base = (player.intelligence / 100) * 12 + 6;
    player.schoolGrade = clamp(Math.round(base + randomNumber(-2, 2)), 5, 20);
    if (player.age === 14) { player.education = "Ensino básico"; player.educationLevel = 1; }
    if (player.age === 17) { player.education = "Ensino secundário"; player.educationLevel = 2; }
  }
  ensureSchoolRoster(false, true);
}

function studyHarder() {
  const player = game.player;
  const step = getAdvanceMonths();
  if (player.studiedThisYear) { showToast(step < 12 ? "Já estudaste neste período." : "Já estudaste bastante este ano."); return; }
  player.studiedThisYear = true;
  const intelGain = step >= 6 ? 2 : 1;
  player.intelligence = clamp(player.intelligence + intelGain);
  player.schoolGrade = clamp(player.schoolGrade + 1, 0, 20);
  addEvent("Estudaste com afinco. 📖");
  saveGame();
  renderGame();
}

function workHarder() {
  const player = game.player;
  const step = getAdvanceMonths();
  if (!player.job || player.retired) { showToast("Precisas de um emprego ativo."); return; }
  if (player.workedHardThisYear) { showToast(step < 12 ? "Já deste o teu melhor neste período." : "Já deste o teu melhor este ano no trabalho."); return; }
  player.workedHardThisYear = true;
  const scale = Math.max(0.35, step / 12);
  const perfGain = Math.max(4, Math.round(randomNumber(10, 18) * scale));
  player.jobPerformance = clamp((player.jobPerformance ?? 50) + perfGain);
  player.happiness = clamp(player.happiness - (step >= 6 ? 2 : 1));
  addEvent(`Trabalhaste arduamente como ${player.job}${player.employer ? ` na ${player.employer}` : ""}. 💪`, "positive");
  showToast(`Desempenho profissional +${perfGain}%!`);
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
  const workRoster = ensureWorkRoster();
  const activeBosses = workRoster.filter(w => w.alive && w.workRole === "boss");
  const avgBossRel = activeBosses.length > 0
    ? activeBosses.reduce((sum, b) => sum + (b.relationship || 50), 0) / activeBosses.length
    : 50;
  const bossBonus = clamp((avgBossRel - 50) * 0.003, -0.05, 0.15);
  const chance = clamp((perf - 45) * 0.014 + Math.min(0.25, years * 0.05) + bossBonus, 0.08, 0.92);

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
      ensureWorkRoster(true);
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
    ensureWorkRoster(true);
    addEvent(`Reformaste-te aos 67 anos! Pensão anual: ${money(pension)}. 🧓`, "positive");
    return;
  }

  // Rotação anual de colegas e superiores no emprego atual
  const workRoster = ensureWorkRoster(false, true);
  const activeBosses = workRoster.filter(w => w.alive && w.workRole === "boss");
  const avgBossRel = activeBosses.length > 0
    ? activeBosses.reduce((sum, b) => sum + (b.relationship || 50), 0) / activeBosses.length
    : 50;
  const bossBonus = clamp((avgBossRel - 50) * 0.002, -0.04, 0.12);

  // Chance anual de promoção / aumento baseada no desempenho e relação com chefia
  const perf = player.jobPerformance ?? 50;
  if (perf >= 72 && Math.random() < (0.42 + bossBonus)) {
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
  ensureSchoolRoster(true);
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

    ensureSchoolRoster(true);
    addEvent(`🎓 Concluíste ${finishedTitle}! Já podes candidatar-te a carreiras desta área no Mercado de Trabalho.`, "positive");
    generateYearlyCareerOffers();
  } else {
    player.bank -= cost;
    addFinanceEvent(`Propinas (${player.universityCourse}): -${money(cost)}.`);
    ensureSchoolRoster(false, true);
  }
}

function getCurrentSchoolContext(player = game?.player) {
  if (!player || (Number(player.prisonMonths) || 0) > 0) return { active: false };

  if (player.universityCourse) {
    const areaId = player.universityArea || "tecnologia";
    const course = getCourseByArea(areaId);
    const subjPool = (typeof SCHOOL_SUBJECTS_BY_AREA !== "undefined" && SCHOOL_SUBJECTS_BY_AREA[areaId])
      || (typeof SCHOOL_SUBJECTS_BY_AREA !== "undefined" ? SCHOOL_SUBJECTS_BY_AREA.basic : ["Seminário da Área"]);
    return {
      active: true,
      isUni: true,
      isSecondary: false,
      stageName: player.universityCourse,
      areaId,
      areaLabel: course ? `Ensino Superior · ${course.name}` : player.universityCourse,
      subjects: subjPool,
      rosterKey: `uni_${areaId}`,
      minStudentAge: Math.max(18, player.age - 2),
      maxStudentAge: Math.min(30, player.age + 4)
    };
  }

  const stage = getCurrentEducationStage(player.age);
  if (!stage || player.age < 6 || player.age > 17) return { active: false };

  if (player.age >= 15 && typeof SECONDARY_SCHOOL_AREAS !== "undefined") {
    const areaObj = SECONDARY_SCHOOL_AREAS.find(a => a.id === player.secondaryArea) || SECONDARY_SCHOOL_AREAS[0];
    player.secondaryArea = areaObj.id;
    return {
      active: true,
      isUni: false,
      isSecondary: true,
      stageName: stage.name,
      areaId: areaObj.id,
      areaLabel: `Secundário · ${areaObj.name}`,
      subjects: areaObj.subjects,
      rosterKey: `sec_${areaObj.id}`,
      minStudentAge: 15,
      maxStudentAge: 17
    };
  }

  const basicPool = typeof SCHOOL_SUBJECTS_BY_AREA !== "undefined" ? SCHOOL_SUBJECTS_BY_AREA.basic : ["Português", "Matemática"];
  return {
    active: true,
    isUni: false,
    isSecondary: false,
    stageName: stage.name,
    areaId: "basic",
    areaLabel: `${stage.name} · Formação Geral`,
    subjects: basicPool,
    rosterKey: player.age >= 10 ? "basic_2" : "basic_1",
    minStudentAge: Math.max(6, player.age - 1),
    maxStudentAge: Math.min(14, player.age + 1)
  };
}

function findPersonById(memberId) {
  if (!game || !memberId) return null;
  const fromFamily = (game.family || []).find(f => f.id === memberId);
  if (fromFamily) return fromFamily;
  const fromSchool = (game.schoolRoster || []).find(s => s.id === memberId);
  if (fromSchool) return fromSchool;
  const fromWork = (game.workRoster || []).find(w => w.id === memberId);
  if (fromWork) return fromWork;
  for (const b of (game.businesses || [])) {
    const emp = (b.employees || []).find(e => e.id === memberId);
    if (emp) return emp;
  }
  return null;
}

function syncWorkOrBizPersonToFamily(person) {
  if (!game || !person) return;
  if (!person.schoolRole && !person.wasTeacher && !person.workRole && !person.wasBoss && !person.bizId) return;
  game.family ??= [];
  const existing = game.family.find(f => f.id === person.id);
  const shouldSync = Boolean(
    (person.phoneHistory && person.phoneHistory.length > 0) ||
    (person.romanticInterest || 0) >= 12 ||
    (person.intimacy || 0) >= 18 ||
    (person.relationship || 0) >= 35 ||
    ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(person.relation) ||
    isPastPerson(person)
  );
  if (shouldSync && !existing) {
    game.family.push(person);
  }
}

function syncSchoolPersonToFamily(person) {
  syncWorkOrBizPersonToFamily(person);
}

function ensureSchoolRoster(forceRefresh = false, rotateYear = false) {
  if (!game || !game.player) return [];
  game.schoolRoster ??= [];
  const ctx = getCurrentSchoolContext(game.player);

  if (!ctx.active) {
    game.schoolRoster = [];
    game.schoolRosterKey = "";
    game.schoolRosterYear = game.year;
    (game.family || []).forEach(f => {
      if (f.schoolRole) f.inCurrentSchool = false;
    });
    return [];
  }

  const sameKey = game.schoolRosterKey === ctx.rosterKey && game.schoolRoster.length > 0;
  const yearChanged = Boolean(rotateYear && game.schoolRosterYear !== game.year);

  if (!forceRefresh && sameKey && !yearChanged) {
    game.schoolRoster.forEach(p => {
      p.inCurrentSchool = true;
      ensurePersonStats(p);
    });
    return game.schoolRoster;
  }

  const familyIds = new Set((game.family || []).map(f => f.id));
  const preservedFromFamily = [];
  (game.family || []).forEach(f => {
    if (!f.alive || !f.schoolRole) return;
    if (f.schoolRosterKey !== ctx.rosterKey) {
      f.inCurrentSchool = false;
      return;
    }
    const isBonded = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(f.relation)
      || (f.phoneHistory && f.phoneHistory.length > 0)
      || (f.relationship || 0) >= 65
      || (f.romanticInterest || 0) >= 40;
    let keepThisYear = true;
    if (yearChanged) {
      if (isBonded) {
        keepThisYear = true;
      } else if (f.schoolRole === "teacher") {
        keepThisYear = Math.random() < 0.35;
      } else {
        keepThisYear = Math.random() < 0.55;
      }
    }
    if (keepThisYear) {
      f.inCurrentSchool = true;
      ensurePersonStats(f);
      preservedFromFamily.push(f);
    } else {
      f.inCurrentSchool = false;
    }
  });

  // Se é apenas viragem de ano na mesma etapa/área, mantém 1-2 colegas aleatórios além dos ligados
  let carryoverStudents = [];
  if (!forceRefresh && sameKey && yearChanged) {
    const unbondedStudents = game.schoolRoster.filter(p => p.alive && p.schoolRole === "student" && !familyIds.has(p.id));
    carryoverStudents = unbondedStudents.filter(() => Math.random() < 0.25).slice(0, 2);
  }

  const roster = [...preservedFromFamily, ...carryoverStudents];
  const existingStudents = roster.filter(p => p.schoolRole === "student").length;
  const existingTeachers = roster.filter(p => p.schoolRole === "teacher").length;
  const personalities = typeof SCHOOL_PERSONALITIES !== "undefined" ? SCHOOL_PERSONALITIES : ["Simpático/a", "Exigente"];

  const targetStudents = Math.max(0, 8 - existingStudents);
  for (let i = 0; i < targetStudents; i++) {
    const sex = i % 2 === 0 ? "Feminino" : "Masculino";
    const sAge = randomNumber(ctx.minStudentAge, Math.max(ctx.minStudentAge, ctx.maxStudentAge));
    const subject = ctx.subjects[(i + randomNumber(0, ctx.subjects.length - 1)) % ctx.subjects.length];
    const student = createFamilyMember({
      id: createId("school_stu"),
      name: generateName(sex),
      surname: randomFrom(sampleSurnames),
      relation: "Colega de Turma",
      age: sAge,
      sex,
      maritalStatus: "Solteiro/a",
      relationship: randomNumber(32, 62),
      intimacy: randomNumber(8, 22),
      romanticInterest: randomNumber(0, 14),
      schoolRole: "student",
      schoolRosterKey: ctx.rosterKey,
      schoolAreaLabel: ctx.areaLabel,
      schoolSubject: subject,
      schoolPersonality: randomFrom(personalities),
      inCurrentSchool: true
    });
    roster.push(student);
  }

  const targetTeachers = Math.max(0, 5 - existingTeachers);
  for (let i = 0; i < targetTeachers; i++) {
    const sex = i % 2 === 0 ? "Feminino" : "Masculino";
    const tAge = randomNumber(27, 61);
    const subject = ctx.subjects[(i + randomNumber(0, ctx.subjects.length - 1)) % ctx.subjects.length];
    const teacher = createFamilyMember({
      id: createId("school_prof"),
      name: generateName(sex),
      surname: randomFrom(sampleSurnames),
      relation: "Professor/a",
      age: tAge,
      sex,
      maritalStatus: Math.random() < 0.45 ? "Solteiro/a" : "Reservado/a",
      relationship: randomNumber(22, 46),
      intimacy: randomNumber(0, 8),
      romanticInterest: randomNumber(0, 5),
      schoolRole: "teacher",
      wasTeacher: true,
      schoolRosterKey: ctx.rosterKey,
      schoolAreaLabel: ctx.areaLabel,
      schoolSubject: subject,
      schoolPersonality: randomFrom(personalities),
      inCurrentSchool: true
    });
    roster.push(teacher);
  }

  game.schoolRoster = roster;
  game.schoolRosterKey = ctx.rosterKey;
  game.schoolRosterYear = game.year;
  return roster;
}

function getCurrentWorkContext(player = game?.player) {
  if (!player || !player.job || player.retired || (Number(player.prisonMonths) || 0) > 0) {
    return { active: false };
  }
  const area = player.careerArea || "retalho";
  const employer = player.employer || "Empresa Local";
  return {
    active: true,
    area,
    employer,
    job: player.job,
    rank: Number(player.careerRank) || 0,
    rosterKey: `${area}::${employer}`
  };
}

function ensureWorkRoster(forceRefresh = false, rotateYear = false) {
  if (!game || !game.player) return [];
  game.workRoster ??= [];
  const ctx = getCurrentWorkContext(game.player);

  if (!ctx.active) {
    game.workRoster = [];
    game.workRosterKey = "";
    game.workRosterYear = game.year;
    (game.family || []).forEach(f => {
      if (f.workRole || f.wasBoss) f.inCurrentWork = false;
    });
    return [];
  }

  const sameKey = game.workRosterKey === ctx.rosterKey && game.workRoster.length > 0;
  const yearChanged = Boolean(rotateYear && game.workRosterYear !== game.year);

  if (!forceRefresh && sameKey && !yearChanged) {
    game.workRoster.forEach(p => {
      p.inCurrentWork = true;
      ensurePersonStats(p);
    });
    return game.workRoster;
  }

  const familyIds = new Set((game.family || []).map(f => f.id));
  const preservedFromFamily = [];
  (game.family || []).forEach(f => {
    if (!f.alive || (!f.workRole && !f.wasBoss)) return;
    if (f.workRosterKey !== ctx.rosterKey) {
      f.inCurrentWork = false;
      return;
    }
    const isBonded = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(f.relation)
      || (f.phoneHistory && f.phoneHistory.length > 0)
      || (f.relationship || 0) >= 60
      || (f.romanticInterest || 0) >= 35;
    let keepThisYear = true;
    if (yearChanged && !isBonded) {
      keepThisYear = f.workRole === "boss" ? Math.random() < 0.65 : Math.random() < 0.55;
    }
    if (keepThisYear) {
      f.inCurrentWork = true;
      ensurePersonStats(f);
      preservedFromFamily.push(f);
    } else {
      f.inCurrentWork = false;
    }
  });

  let carryover = [];
  if (!forceRefresh && sameKey && yearChanged) {
    const keepCols = game.workRoster.filter(p => p.alive && p.workRole === "colleague" && !familyIds.has(p.id) && Math.random() < 0.45).slice(0, 2);
    const keepBosses = game.workRoster.filter(p => p.alive && p.workRole === "boss" && !familyIds.has(p.id) && Math.random() < 0.55).slice(0, 1);
    carryover = [...keepCols, ...keepBosses];
  }

  const roster = [...preservedFromFamily, ...carryover];
  const existingCols = roster.filter(p => p.workRole === "colleague").length;
  const existingBosses = roster.filter(p => p.workRole === "boss").length;

  const colRolePool = (typeof WORK_COLLEAGUE_ROLES_BY_AREA !== "undefined" && WORK_COLLEAGUE_ROLES_BY_AREA[ctx.area])
    || [ctx.job, "Colega de Equipa", "Especialista", "Assistente Técnico/a"];
  const bossTitlePool = typeof WORK_BOSS_TITLES !== "undefined"
    ? WORK_BOSS_TITLES
    : ["Chefe de Equipa", "Coordenador/a", "Diretor/a"];
  const personalities = typeof SCHOOL_PERSONALITIES !== "undefined" ? SCHOOL_PERSONALITIES : ["Extrovertido/a", "Exigente"];

  const targetCols = Math.max(0, 6 - existingCols);
  for (let i = 0; i < targetCols; i++) {
    const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
    const cAge = randomNumber(Math.max(18, game.player.age - 8), Math.min(64, game.player.age + 14));
    const col = createFamilyMember({
      id: createId("work_col"),
      name: generateName(sex),
      surname: randomFrom(sampleSurnames),
      relation: "Colega de Trabalho",
      age: cAge,
      sex,
      maritalStatus: Math.random() < 0.6 ? "Solteiro/a" : "Reservado/a",
      relationship: randomNumber(34, 62),
      intimacy: randomNumber(8, 22),
      romanticInterest: randomNumber(0, 14),
      workRole: "colleague",
      workTitle: randomFrom(colRolePool),
      workEmployer: ctx.employer,
      workRosterKey: ctx.rosterKey,
      workPersonality: randomFrom(personalities),
      inCurrentWork: true
    });
    roster.push(col);
  }

  const targetBosses = Math.max(0, 3 - existingBosses);
  for (let i = 0; i < targetBosses; i++) {
    const sex = Math.random() < 0.5 ? "Feminino" : "Masculino";
    const bAge = randomNumber(29, 63);
    const boss = createFamilyMember({
      id: createId("work_boss"),
      name: generateName(sex),
      surname: randomFrom(sampleSurnames),
      relation: "Chefe / Superior",
      age: bAge,
      sex,
      maritalStatus: Math.random() < 0.45 ? "Solteiro/a" : "Reservado/a",
      relationship: randomNumber(24, 48),
      intimacy: randomNumber(2, 10),
      romanticInterest: randomNumber(0, 6),
      workRole: "boss",
      wasBoss: true,
      workTitle: bossTitlePool[(i + ctx.rank) % bossTitlePool.length],
      workEmployer: ctx.employer,
      workRosterKey: ctx.rosterKey,
      workPersonality: randomFrom(personalities),
      inCurrentWork: true
    });
    roster.push(boss);
  }

  game.workRoster = roster;
  game.workRosterKey = ctx.rosterKey;
  game.workRosterYear = game.year;
  return roster;
}

function openWorkRosterModal(role = "colleague") {
  const ctx = getCurrentWorkContext(game?.player);
  if (!ctx.active) {
    showToast("Precisas de ter um emprego ativo para ver a equipa.");
    return;
  }

  const roster = ensureWorkRoster();
  const isBossList = role === "boss";
  const people = roster.filter(p => p.alive && p.workRole === role);
  const modal = $("customModal");
  if (!modal) return;

  const listHtml = people.length === 0
    ? `<p class="muted" style="text-align:center; padding: 12px 0;">Nenhum contacto disponível nesta lista.</p>`
    : `<div class="people-list" style="max-height: 55vh; overflow-y: auto;">` + people.map(p => {
        ensurePersonStats(p);
        const roleSub = `${p.workTitle || p.relation} · ${p.age} anos`;
        const extraTag = p.workPersonality ? ` · ${p.workPersonality}` : "";
        return `
          <div class="person-card house-card" onclick="openFamilyInteractionModal('${p.id}', { backToWorkRole: '${role}' })" style="flex-direction: column; align-items: stretch; gap: 6px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="person-avatar">${renderAvatarImgHTML(p, false, p.name)}</div>
              <div style="flex:1; min-width:0;">
                <strong>${escapeHTML(p.name)} ${escapeHTML(p.surname)}</strong>
                <small style="display:block; color:var(--text-muted);">${escapeHTML(roleSub)}${escapeHTML(extraTag)}</small>
                <small style="display:block; color:var(--text-muted);">🤝 ${p.relationship}% · 🔐 Intimidade ${p.intimacy}% · 💘 Interesse ${p.romanticInterest}%</small>
              </div>
              <span class="small-btn">Interagir ›</span>
            </div>
          </div>
        `;
      }).join("") + `</div>`;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${isBossList ? "Chefes & Superiores" : "Colegas de Trabalho"}">
      <h3>${isBossList ? "👔 Chefes & Superiores" : "👥 Colegas de Trabalho"}</h3>
      <div class="school-area-badge">🏢 ${escapeHTML(ctx.employer)} · ${escapeHTML(ctx.job)}</div>
      <p class="muted" style="margin-bottom: 10px; font-size: 0.82rem;">
        ${isBossList
          ? "Superiores diretos e diretores da empresa. Uma boa relação aumenta as hipóteses de promoção e aumento salarial."
          : "Colegas da tua equipa. Colabora em projetos, envia mensagens por telemóvel ou envolve-te além do escritório."}
      </p>
      ${listHtml}
      <button type="button" class="secondary-btn full-width" style="margin-top: 12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function renderWorkPeopleSection() {
  const container = $("workPeopleContainer");
  if (!container || !game?.player) return;
  const ctx = getCurrentWorkContext(game.player);
  if (!ctx.active) {
    container.innerHTML = "";
    return;
  }

  const roster = ensureWorkRoster();
  const colCount = roster.filter(p => p.alive && p.workRole === "colleague").length;
  const bossCount = roster.filter(p => p.alive && p.workRole === "boss").length;

  container.innerHTML = `
    <div class="panel" style="margin: 0 0 8px;">
      <h4 style="margin-bottom: 6px;">🏢 Equipa & Chefia</h4>
      <div class="school-area-badge">📌 ${escapeHTML(ctx.employer)}</div>
      <p class="muted" style="font-size: 0.82rem;">Interage separadamente com os teus colegas ou com a chefia:</p>
      <div class="school-people-btns">
        <button type="button" class="school-role-btn" id="openWorkColleaguesBtn">
          <strong>👥 Colegas de Trabalho</strong>
          <small>${colCount} colegas na equipa</small>
        </button>
        <button type="button" class="school-role-btn" id="openWorkBossesBtn">
          <strong>👔 Chefes & Superiores</strong>
          <small>${bossCount} superiores</small>
        </button>
      </div>
    </div>
  `;

  $("openWorkColleaguesBtn")?.addEventListener("click", () => openWorkRosterModal("colleague"));
  $("openWorkBossesBtn")?.addEventListener("click", () => openWorkRosterModal("boss"));
}

function setSecondaryStudyArea(areaId) {
  if (!game || !game.player) return;
  game.player.secondaryArea = areaId;
  ensureSchoolRoster(true);
  const areaObj = typeof SECONDARY_SCHOOL_AREAS !== "undefined"
    ? SECONDARY_SCHOOL_AREAS.find(a => a.id === areaId)
    : null;
  if (areaObj) {
    addEvent(`Escolheste a área de ${areaObj.name} no Ensino Secundário! 📚`, "positive");
    showToast(`Área alterada para ${areaObj.name}`);
  }
  saveGame();
  renderGame();
}

function openSchoolRosterModal(role = "student") {
  const ctx = getCurrentSchoolContext(game.player);
  if (!ctx.active) {
    showToast("Não estás a frequentar nenhuma escola ou universidade neste momento.");
    return;
  }

  const roster = ensureSchoolRoster();
  const isTeacherList = role === "teacher";
  const people = roster.filter(p => p.alive && p.schoolRole === role);
  const modal = $("customModal");
  if (!modal) return;

  const listHtml = people.length === 0
    ? `<p class="muted" style="text-align:center; padding: 12px 0;">Nenhum contacto disponível nesta lista.</p>`
    : `<div class="people-list" style="max-height: 55vh; overflow-y: auto;">` + people.map(p => {
        ensurePersonStats(p);
        const roleSub = isTeacherList
          ? `Docente de ${p.schoolSubject || ctx.areaLabel} · ${p.age} anos`
          : `Aluno/a (${p.schoolAreaLabel || ctx.areaLabel}) · ${p.age} anos`;
        const extraTag = p.schoolPersonality ? ` · ${p.schoolPersonality}` : "";
        return `
          <div class="person-card house-card" onclick="openFamilyInteractionModal('${p.id}', { backToSchoolRole: '${role}' })" style="flex-direction: column; align-items: stretch; gap: 6px;">
            <div style="display:flex; align-items:center; gap:10px;">
              <div class="person-avatar">${renderAvatarImgHTML(p, false, p.name)}</div>
              <div style="flex:1; min-width:0;">
                <strong>${escapeHTML(p.name)} ${escapeHTML(p.surname)}</strong>
                <small style="display:block; color:var(--text-muted);">${escapeHTML(roleSub)}${escapeHTML(extraTag)}</small>
                <small style="display:block; color:var(--text-muted);">🤝 ${p.relationship}% · 🔐 Intimidade ${p.intimacy}% · 💘 Interesse ${p.romanticInterest}%</small>
              </div>
              <span class="small-btn">Interagir ›</span>
            </div>
          </div>
        `;
      }).join("") + `</div>`;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${isTeacherList ? "Professores" : "Colegas de Turma"}">
      <h3>${isTeacherList ? "👩‍🏫 Professores" : "🧑‍🎓 Colegas de Turma (Alunos)"}</h3>
      <div class="school-area-badge">📚 ${escapeHTML(ctx.areaLabel)}</div>
      <p class="muted" style="margin-bottom: 10px; font-size: 0.82rem;">
        ${isTeacherList
          ? "Docentes da tua área de estudo. Ganhar confiança e intimidade com um professor exige tempo, conversa e discrição (18+ para romance)."
          : "Colegas que estudam na mesma área que tu. Podes estudar junto, conversar por telemóvel, dar em cima ou namorar."}
      </p>
      ${listHtml}
      <button type="button" class="secondary-btn full-width" style="margin-top: 12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function renderSchoolAndUniversitySubmenu() {
  const player = game.player;
  const container = $("schoolSectionContainer");
  if (!container) return;
  const stage = getCurrentEducationStage(player.age);
  const ctx = getCurrentSchoolContext(player);
  const roster = ctx.active ? ensureSchoolRoster() : [];
  const stuCount = roster.filter(p => p.alive && p.schoolRole === "student").length;
  const profCount = roster.filter(p => p.alive && p.schoolRole === "teacher").length;

  let html = `
    <div class="panel" style="margin-top: 6px;">
      <h3>📚 Estatísticas Escolares</h3>
      <div class="info-row"><span>Etapa atual</span><strong>${escapeHTML(ctx.active ? ctx.stageName : (stage?.name || player.education))}</strong></div>
      ${ctx.active ? `<div class="info-row"><span>Área de Ensino</span><strong>${escapeHTML(ctx.areaLabel)}</strong></div>` : ""}
      <div class="info-row"><span>Média</span><strong>${player.schoolGrade}/20</strong></div>
      <div class="info-row"><span>Inteligência</span><strong>${player.intelligence}%</strong></div>
    </div>
  `;

  if (ctx.active && ctx.isSecondary && typeof SECONDARY_SCHOOL_AREAS !== "undefined") {
    html += `
      <div class="panel">
        <h3>🧭 Área do Ensino Secundário</h3>
        <p class="muted" style="margin-bottom: 8px; font-size: 0.82rem;">Define a tua área de estudos, disciplinas, colegas e professores:</p>
        <select id="secondaryAreaSelect" style="width:100%; min-height:42px; padding:8px 10px; border-radius:10px; border:1px solid var(--border-color); background:var(--bg-color); font-size:0.9rem;">
          ${SECONDARY_SCHOOL_AREAS.map(a => `<option value="${escapeHTML(a.id)}" ${a.id === ctx.areaId ? "selected" : ""}>${escapeHTML(a.name)}</option>`).join("")}
        </select>
      </div>
    `;
  }

  if (ctx.active) {
    html += `
      <div class="panel">
        <h3>🏫 Pessoas na Tua Área</h3>
        <div class="school-area-badge">📌 ${escapeHTML(ctx.areaLabel)}</div>
        <p class="muted" style="font-size: 0.82rem;">Escolhe separadamente se queres interagir com colegas de turma ou com professores:</p>
        <div class="school-people-btns">
          <button type="button" class="school-role-btn" id="openSchoolStudentsBtn">
            <strong>🧑‍🎓 Colegas de Turma</strong>
            <small>${stuCount} alunos na área</small>
          </button>
          <button type="button" class="school-role-btn" id="openSchoolTeachersBtn">
            <strong>👩‍🏫 Professores</strong>
            <small>${profCount} docentes da área</small>
          </button>
        </div>
      </div>
    `;
  }

  if (player.age >= 6 && player.age <= 18) {
    html += `<div class="panel"><h3>Atividades de Estudante</h3><button class="primary-btn full-width" id="studyBtn" ${player.studiedThisYear ? "disabled" : ""}>${player.studiedThisYear ? (getAdvanceMonths() < 12 ? "📖 Já estudaste neste período" : "📖 Já estudaste este ano") : "📖 Estudar Mais"}</button></div>`;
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
  if ($("secondaryAreaSelect")) {
    $("secondaryAreaSelect").onchange = (e) => setSecondaryStudyArea(e.target.value);
  }
  if ($("openSchoolStudentsBtn")) $("openSchoolStudentsBtn").onclick = () => openSchoolRosterModal("student");
  if ($("openSchoolTeachersBtn")) $("openSchoolTeachersBtn").onclick = () => openSchoolRosterModal("teacher");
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
  ensureWorkRoster(true);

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

function isTeacherPerson(person) {
  return Boolean(person?.schoolRole === "teacher" || person?.relation === "Professor/a" || person?.wasTeacher);
}

function isBossPerson(person) {
  return Boolean(person?.workRole === "boss" || person?.relation === "Chefe / Superior" || person?.wasBoss);
}

function isEmployeePerson(person) {
  return Boolean(person?.bizId || person?.bizRole);
}

function isAuthorityPerson(person) {
  return isTeacherPerson(person) || isBossPerson(person);
}

function isBloodFamily(person) {
  return ["Mãe", "Pai", "Filho", "Filha", "Irmão/ã", "Avó", "Avô"].includes(person?.relation);
}

function ensurePersonStats(person) {
  if (!person) return person;
  const isOfficial = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(person.relation);
  const isLover = person.relation === "Amante";
  const isAuth = isAuthorityPerson(person);
  person.relationship = clamp(Number(person.relationship ?? 50));
  if (person.intimacy == null) {
    person.intimacy = isOfficial ? 72 : isLover ? 78 : isAuth ? 5 : (person.relation === "Amigo/a" ? 22 : 35);
  } else {
    person.intimacy = clamp(Number(person.intimacy));
  }
  if (person.romanticInterest == null) {
    person.romanticInterest = isBloodFamily(person) ? 0 : (isOfficial ? 80 : isLover ? 82 : isAuth ? 2 : 10);
  } else {
    person.romanticInterest = clamp(Number(person.romanticInterest));
  }
  person.phoneContext ??= {
    activeIntent: "casual",
    mood: (isOfficial || isLover) ? "flirty" : "neutral",
    suggestSeed: 0,
    lastTone: "neutral"
  };
  return person;
}

function createFamilyMember(data) {
  const id = data.id || createId("person");
  const age = Number(data.age) || 0;
  const sex = data.sex && data.sex !== "Outro" ? data.sex : sexFromRelation(data.relation);
  const relation = data.relation || "Outro";
  const isTeacher = data.schoolRole === "teacher" || relation === "Professor/a";
  const isBoss = data.workRole === "boss" || relation === "Chefe / Superior";
  const isAuth = isTeacher || isBoss;
  const isOfficial = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(relation);
  const isLover = relation === "Amante";
  const isBlood = ["Mãe", "Pai", "Filho", "Filha", "Irmão/ã", "Avó", "Avô"].includes(relation);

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
    intimacy: data.intimacy ?? (isOfficial ? 72 : isLover ? 78 : isAuth ? randomNumber(0, 8) : isBlood ? 55 : randomNumber(10, 26)),
    romanticInterest: data.romanticInterest ?? (isBlood ? 0 : isOfficial ? 80 : isLover ? 82 : isAuth ? randomNumber(0, 5) : randomNumber(2, 16)),
    maxAge: Math.max(randomNumber(78, 102), age + randomNumber(1, 8)),
    job: "",
    salary: 0,
    country: data.country || game?.player?.country || "Portugal",
    city: data.city || game?.player?.city || "Lisboa",
    inPast: Boolean(data.inPast || ["Ex-Cônjuge", "Ex-Parceiro/a", "Ex-Amante", "Encontro Casual"].includes(relation)),
    intimateThisYear: Boolean(data.intimateThisYear),
    phoneHistory: Array.isArray(data.phoneHistory) ? data.phoneHistory : [],
    phoneBoostCountThisYear: Number(data.phoneBoostCountThisYear) || 0,
    phoneContext: data.phoneContext || { activeIntent: "casual", mood: (isOfficial || isLover) ? "flirty" : "neutral", suggestSeed: 0, lastTone: "neutral" },
    schoolRole: data.schoolRole || null,
    wasTeacher: Boolean(data.wasTeacher || isTeacher),
    schoolRosterKey: data.schoolRosterKey || "",
    schoolAreaLabel: data.schoolAreaLabel || "",
    schoolSubject: data.schoolSubject || "",
    schoolPersonality: data.schoolPersonality || "",
    inCurrentSchool: Boolean(data.inCurrentSchool),
    workRole: data.workRole || null,
    wasBoss: Boolean(data.wasBoss || isBoss),
    workTitle: data.workTitle || "",
    workEmployer: data.workEmployer || "",
    workRosterKey: data.workRosterKey || "",
    workPersonality: data.workPersonality || "",
    inCurrentWork: Boolean(data.inCurrentWork),
    bizId: data.bizId || null,
    bizName: data.bizName || "",
    bizRole: data.bizRole || null,
    bizSalary: Number(data.bizSalary) || 0,
    bizPerformance: Number(data.bizPerformance) || 0,
    inCurrentBiz: Boolean(data.inCurrentBiz),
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

function getActiveLovers() {
  if (!game || !Array.isArray(game.family)) return [];
  return game.family.filter(f => f.alive && f.relation === "Amante");
}

function getActiveLover() {
  return getActiveLovers()[0] || null;
}

function isOrientationCompatible(player, candidate) {
  const ori = player?.orientation || "Heterossexual";
  if (ori === "Bissexual") return true;
  if (ori === "Homossexual") return candidate.sex === player.sex;
  return candidate.sex !== player.sex;
}

function isNonPartnerRomanceRole(member) {
  if (!member) return false;
  if (["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante", "Ex-Parceiro/a", "Ex-Cônjuge", "Ex-Amante", "Encontro Casual"].includes(member.relation)) {
    return false;
  }
  if (isBloodFamily(member)) return false;
  return ["Amigo/a", "Colega de Turma", "Professor/a", "Colega de Trabalho", "Chefe / Superior"].includes(member.relation)
    || Boolean(member.bizId);
}

function askFriendToDate(memberId, onDone = null) {
  const player = game.player;
  const member = findPersonById(memberId);
  if (!member || !member.alive || !isNonPartnerRomanceRole(member)) return;
  ensurePersonStats(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isAuth = isTeacher || isBoss;

  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (isTeacher && player.age < 18) {
    showToast("Envolvimento com professores só é possível a partir dos 18 anos no Ensino Superior.");
    return;
  }
  if (isBoss && player.age < 18) {
    showToast("Envolvimento com superiores está disponível a partir dos 18 anos.");
    return;
  }
  if (player.age < 16 || member.age < 16) { showToast("O namoro está disponível a partir dos 16 anos."); return; }
  if (player.age < 18 && member.age >= 18) { showToast("Não podes namorar adultos enquanto fores menor."); return; }

  const activePartner = getActiveOfficialPartner();
  if (activePartner) {
    showToast(`Só podes ter 1 namorado/a ou cônjuge (${activePartner.name}). Termina essa relação primeiro!`);
    return;
  }

  if (!isOrientationCompatible(player, member)) {
    showToast(`A tua orientação (${player.orientation || "Heterossexual"}) não é compatível com ${member.name}.`);
    return;
  }

  const reqRel = isTeacher ? 60 : isBoss ? 58 : 40;
  const reqInt = isTeacher ? 75 : isBoss ? 72 : 30;
  const reqRom = isTeacher ? 75 : isBoss ? 72 : 60;

  if ((member.relationship || 0) < reqRel) {
    showToast(`Aproxima-te mais de ${member.name} (precisas de pelo menos ${reqRel}% de amizade).`);
    return;
  }
  if ((member.intimacy || 0) < reqInt) {
    showToast(isAuth
      ? `${isTeacher ? "Um professor" : "Um superior"} exige intimidade muito alta (${reqInt}%+) antes de aceitar namorar!`
      : `Precisas de mais intimidade com ${member.name} (${reqInt}%+). Conversa e desabafa mais!`);
    return;
  }
  if ((member.romanticInterest || 0) < reqRom) {
    showToast(`${member.name} ainda não tem interesse amoroso suficiente (${member.romanticInterest}% / ${reqRom}%). Dá em cima por mensagem ou ao vivo!`);
    return;
  }

  const acceptChance = isAuth
    ? clamp(0.45 + ((member.romanticInterest - reqRom) * 0.015) + ((member.intimacy - reqInt) * 0.012), 0.40, 0.90)
    : clamp(0.55 + ((member.romanticInterest - 60) * 0.012), 0.50, 0.94);

  if (Math.random() > acceptChance) {
    member.relationship = clamp(member.relationship - 4);
    member.romanticInterest = clamp(member.romanticInterest - 6);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`${member.name} ${member.surname} recusou o pedido de namoro por enquanto.`, "neutral");
    saveGame();
    renderGame();
    showEventNotificationModal(
      "💔 Pedido Recusado",
      isTeacher
        ? `${member.name} hesitou devido aos riscos académicos e pediu mais tempo e discrição.`
        : isBoss
          ? `${member.name} hesitou por questões hierárquicas na empresa e pediu mais discrição.`
          : `${member.name} agradeceu a sinceridade, mas ainda não está pronto/a para namorar neste momento.`
    );
    return;
  }

  member.relation = member.sex === "Feminino" ? "Namorada" : "Namorado";
  member.maritalStatus = isTeacher ? "Relação secreta (Docente)" : isBoss ? "Relação discreta (Chefia)" : "Em relacionamento";
  member.inPast = false;
  member.relationship = clamp(member.relationship + 8);
  member.romanticInterest = clamp(member.romanticInterest + 8);
  syncWorkOrBizPersonToFamily(member);
  player.happiness = clamp(player.happiness + 10);
  addEvent(`Tu e ${member.name} ${member.surname} começaram a namorar! 💘`, "positive");
  if (isTeacher && Math.random() < 0.25) {
    addLocalNews({
      category: "🎓 Campus",
      tone: "negative",
      title: `Rumores no campus sobre proximidade suspeita entre estudante e docente ${member.name} ${member.surname}.`
    });
  } else if (isBoss && Math.random() < 0.22) {
    addLocalNews({
      category: "🏢 Empresas",
      tone: "neutral",
      title: `Comentários internos na ${member.workEmployer || "empresa"} sobre romance discreto envolvendo ${member.name} ${member.surname}.`
    });
  }
  showToast(`${member.name} aceitou! Agora estão a namorar!`);
  if (typeof onDone === "function") {
    saveGame();
    renderGame();
    onDone(true);
    return;
  }
  closeCustomModal();
  saveGame();
  renderGame();
}

function askFriendToBeLover(memberId, onDone = null) {
  const player = game.player;
  const member = findPersonById(memberId);
  if (!member || !member.alive || !isNonPartnerRomanceRole(member)) return;
  ensurePersonStats(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isAuth = isTeacher || isBoss;

  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (player.age < 18 || member.age < 18) { showToast("Disponível apenas para maiores de 18 anos."); return; }

  const reqRel = isTeacher ? 55 : isBoss ? 52 : 35;
  const reqInt = isTeacher ? 78 : isBoss ? 74 : 42;
  const reqRom = isTeacher ? 75 : isBoss ? 72 : 58;

  if ((member.relationship || 0) < reqRel) {
    showToast(`Precisas de pelo menos ${reqRel}% de amizade com ${member.name}.`);
    return;
  }
  if ((member.intimacy || 0) < reqInt) {
    showToast(isAuth
      ? `${isTeacher ? "Professores" : "Superiores"} exigem intimidade muito elevada (${reqInt}%+) para um caso secreto.`
      : `Aproxima-te mais na intimidade (${reqInt}%+) antes de propor um caso.`);
    return;
  }
  if ((member.romanticInterest || 0) < reqRom) {
    showToast(`O interesse amoroso de ${member.name} ainda está baixo (${member.romanticInterest}% / ${reqRom}%). Dá em cima primeiro!`);
    return;
  }

  let acceptChance = isAuth
    ? clamp(0.42 + ((member.romanticInterest - reqRom) * 0.015) + ((member.intimacy - reqInt) * 0.012), 0.35, 0.88)
    : clamp(0.48 + ((member.romanticInterest - 58) * 0.012), 0.42, 0.90);
  if (!isOrientationCompatible(player, member)) {
    acceptChance *= 0.35;
  }

  if (Math.random() > acceptChance) {
    member.relationship = clamp(member.relationship - 6);
    member.romanticInterest = clamp(member.romanticInterest - 8);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`${member.name} ${member.surname} recusou ser teu/tua amante.`, "neutral");
    saveGame();
    renderGame();
    showEventNotificationModal(
      "🔥 Proposta Recusada",
      `${member.name} não aceitou o convite para ser teu/tua amante e afastou-se um pouco.`
    );
    return;
  }

  member.relation = "Amante";
  member.maritalStatus = isTeacher ? "Caso secreto (Docente)" : isBoss ? "Caso secreto (Chefia)" : "Caso secreto";
  member.inPast = false;
  member.relationship = clamp(member.relationship + 6);
  member.romanticInterest = clamp(member.romanticInterest + 8);
  syncWorkOrBizPersonToFamily(member);
  player.happiness = clamp(player.happiness + 8);
  addEvent(`Iniciaste um caso secreto com ${member.name} ${member.surname} (Amante)! 🔥`, "positive");
  showToast(`${member.name} aceitou ser teu/tua amante!`);
  if (typeof onDone === "function") {
    saveGame();
    renderGame();
    onDone(true);
    return;
  }
  closeCustomModal();
  saveGame();
  renderGame();
}

function askFriendForIntimacy(memberId, onComplete = null) {
  const player = game.player;
  const member = findPersonById(memberId);
  if (!member || !member.alive || !isNonPartnerRomanceRole(member)) return;
  ensurePersonStats(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isAuth = isTeacher || isBoss;

  if (player.prisonYears > 0) { showToast("Indisponível enquanto estás na prisão."); return; }
  if (player.age < 18 || member.age < 18) { showToast("Disponível apenas para maiores de 18 anos."); return; }

  const reqRel = isAuth ? 55 : 30;
  const reqInt = isTeacher ? 80 : isBoss ? 76 : 40;
  const reqRom = isTeacher ? 75 : isBoss ? 72 : 50;

  if ((member.relationship || 0) < reqRel || (member.intimacy || 0) < reqInt || (member.romanticInterest || 0) < reqRom) {
    showToast(isAuth
      ? `Com ${isTeacher ? "professores" : "superiores"} precisas de muita intimidade (${reqInt}%+) e interesse amoroso (${reqRom}%+)!`
      : `Precisas de intimidade (${reqInt}%+) e interesse amoroso (${reqRom}%+) com ${member.name}.`);
    return;
  }

  let acceptChance = isAuth
    ? clamp(0.45 + ((member.intimacy - reqInt) * 0.015) + ((member.romanticInterest - reqRom) * 0.015), 0.40, 0.90)
    : clamp(0.52 + ((member.romanticInterest - 50) * 0.011), 0.45, 0.92);
  if (!isOrientationCompatible(player, member)) {
    acceptChance *= 0.35;
  }

  if (Math.random() > acceptChance) {
    member.relationship = clamp(member.relationship - 4);
    member.romanticInterest = clamp(member.romanticInterest - 5);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`${member.name} ${member.surname} não aceitou ter relações íntimas contigo.`, "neutral");
    saveGame();
    renderGame();
    showEventNotificationModal(
      "💬 Proposta Recusada",
      `${member.name} não aceitou avançar para algo íntimo neste momento.`
    );
    return;
  }

  syncWorkOrBizPersonToFamily(member);
  showToast(`${member.name} aceitou! 🔥`);
  openIntimacyProtectionModal(member, { isCasual: false, onComplete });
}

function studyWithSchoolPerson(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  ensurePersonStats(member);
  const isTeacher = isTeacherPerson(member);

  const relGain = randomNumber(4, 8);
  const intGain = isTeacher ? randomNumber(3, 6) : randomNumber(3, 5);
  member.relationship = clamp(member.relationship + relGain);
  member.intimacy = clamp(member.intimacy + intGain);
  player.intelligence = clamp((player.intelligence || 50) + (Math.random() < 0.5 ? 1 : 0));
  player.happiness = clamp(player.happiness + 2);
  syncWorkOrBizPersonToFamily(member);
  addEvent(
    isTeacher
      ? `Tiraste dúvidas e conversaste sobre ${member.schoolSubject || "a disciplina"} com ${member.name}. 📚`
      : `Estudaste em conjunto com ${member.name} na área de ${member.schoolAreaLabel || "estudos"}. 📚`,
    "positive"
  );
  saveGame();
  renderGame();
  showToast(`Amizade +${relGain}% · Intimidade +${intGain}%`);
  openFamilyInteractionModal(member.id, returnCtx);
}

function collaborateWithWorkPerson(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  ensurePersonStats(member);

  const relGain = randomNumber(4, 8);
  const intGain = randomNumber(3, 5);
  const perfGain = randomNumber(3, 6);
  member.relationship = clamp(member.relationship + relGain);
  member.intimacy = clamp(member.intimacy + intGain);
  player.jobPerformance = clamp((player.jobPerformance ?? 50) + perfGain);
  player.happiness = clamp(player.happiness + 2);
  syncWorkOrBizPersonToFamily(member);
  addEvent(`Colaboraste num projeto com ${member.name} (${member.workTitle || "Colega"}) na ${member.workEmployer || "empresa"}. 🤝`, "positive");
  saveGame();
  renderGame();
  showToast(`Amizade +${relGain}% · Desempenho +${perfGain}%`);
  openFamilyInteractionModal(member.id, returnCtx);
}

function askBossFeedback(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  ensurePersonStats(member);

  const relGain = randomNumber(4, 7);
  const intGain = randomNumber(3, 6);
  const perfGain = randomNumber(4, 8);
  member.relationship = clamp(member.relationship + relGain);
  member.intimacy = clamp(member.intimacy + intGain);
  player.jobPerformance = clamp((player.jobPerformance ?? 50) + perfGain);
  player.happiness = clamp(player.happiness + 2);
  syncWorkOrBizPersonToFamily(member);
  addEvent(`Pediste feedback a ${member.name} (${member.workTitle || "Chefia"}) e alinhaste metas. 💼`, "positive");
  saveGame();
  renderGame();
  showToast(`Relação +${relGain}% · Desempenho +${perfGain}%`);
  openFamilyInteractionModal(member.id, returnCtx);
}

function shareSecretWithPerson(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || isBloodFamily(member)) return;
  ensurePersonStats(member);
  const isAuth = isAuthorityPerson(member);

  const intGain = isAuth ? randomNumber(5, 9) : randomNumber(7, 12);
  const relGain = randomNumber(3, 6);
  member.intimacy = clamp(member.intimacy + intGain);
  member.relationship = clamp(member.relationship + relGain);
  if (isOrientationCompatible(player, member) && (member.intimacy || 0) >= 35 && Math.random() < 0.55) {
    member.romanticInterest = clamp(member.romanticInterest + randomNumber(2, 5));
  }
  player.happiness = clamp(player.happiness + 3);
  syncWorkOrBizPersonToFamily(member);
  addEvent(`Tiveste um desabafo sincero com ${member.name}, aumentando a cumplicidade. 🔐`, "positive");
  saveGame();
  renderGame();
  showToast(`Intimidade +${intGain}% · Amizade +${relGain}%`);
  openFamilyInteractionModal(member.id, returnCtx);
}

function flirtWithPerson(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || isBloodFamily(member)) return;
  ensurePersonStats(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isAuth = isTeacher || isBoss;

  if (isTeacher && player.age < 18) {
    showToast("Apenas podes dar em cima de professores a partir dos 18 anos no Ensino Superior.");
    return;
  }
  if (isBoss && player.age < 18) {
    showToast("Disponível apenas a partir dos 18 anos.");
    return;
  }
  if (!isAuth && (player.age < 14 || member.age < 14 || (player.age < 18 && member.age >= 18))) {
    showToast("Não é apropriado dar em cima nesta faixa etária.");
    return;
  }

  let successChance;
  if (isAuth) {
    if (member.intimacy < 30) successChance = 0.16;
    else if (member.intimacy < 55) successChance = 0.38;
    else successChance = clamp(0.55 + ((member.intimacy - 55) * 0.01), 0.50, 0.86);
  } else {
    successChance = clamp(0.45 + ((member.relationship - 35) * 0.006) + (member.intimacy * 0.004), 0.35, 0.90);
  }
  if (!isOrientationCompatible(player, member)) successChance *= 0.25;

  if (Math.random() <= successChance) {
    const romGain = isAuth ? randomNumber(6, 12) : randomNumber(8, 15);
    const intGain = randomNumber(3, 7);
    member.romanticInterest = clamp(member.romanticInterest + romGain);
    member.intimacy = clamp(member.intimacy + intGain);
    member.relationship = clamp(member.relationship + 2);
    member.phoneContext.mood = "flirty";
    player.happiness = clamp(player.happiness + 4);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`Deste em cima de ${member.name} e a reação foi muito recetiva! 😏💘`, "positive");
    showToast(`${member.name} gostou! Interesse +${romGain}%`);
  } else {
    const relLoss = isAuth ? 8 : 4;
    const romLoss = isAuth ? 6 : 4;
    member.relationship = clamp(member.relationship - relLoss);
    member.romanticInterest = clamp(member.romanticInterest - romLoss);
    member.phoneContext.mood = isAuth && member.intimacy < 35 ? "annoyed" : "guarded";
    if (isBoss && member.inCurrentWork) {
      player.jobPerformance = clamp((player.jobPerformance ?? 50) - 5);
    }
    syncWorkOrBizPersonToFamily(member);
    addEvent(
      isTeacher
        ? `${member.name} (Professor/a) cortou a conversa quando tentaste dar em cima por falta de intimidade. 😬`
        : isBoss
          ? `${member.name} (${member.workTitle || "Superior"}) pediu postura profissional quando tentaste dar em cima. 😬`
          : `${member.name} não deu abertura quando deste em cima.`,
      "negative"
    );
    showToast(`${member.name} não gostou da abordagem (-${romLoss}% interesse).`);
  }
  saveGame();
  renderGame();
  openFamilyInteractionModal(member.id, returnCtx);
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

function openIntimacyProtectionModal(person, { isCasual = false, onComplete = null } = {}) {
  const player = game.player;
  if (!person) return;
  if (player.age < 18 || person.age < 18) {
    showToast("Disponível apenas para maiores de 18 anos.");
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
    const alreadyThisYear = Boolean(!isCasual && person.intimateThisYear);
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
      const gain = alreadyThisYear
        ? randomNumber(2, 5)
        : randomNumber(useProtection ? 8 : 10, useProtection ? 14 : 16);
      targetPerson.relationship = clamp(targetPerson.relationship + gain);
    }

    const happinessBoost = alreadyThisYear
      ? (useProtection ? 3 : 5)
      : (useProtection ? 8 : 12);
    player.happiness = clamp(player.happiness + happinessBoost);
    if (!alreadyThisYear) {
      player.health = clamp(player.health + 1);
    }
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
      // 50/50 para gravidez (teste positivo agora, nascimento em 9 meses)
      if (targetPerson.sex !== player.sex && !player.hadChildThisYear && !player.pendingPregnancy && player.age <= 45 && targetPerson.age <= 45) {
        if (Math.random() < 0.5) {
          player.hadChildThisYear = true;
          player.pendingPregnancy = {
            partnerId: targetPerson.id,
            partnerName: targetPerson.name,
            partnerSurname: targetPerson.surname,
            monthsRemaining: 9,
            preferredSkin: player.avatarCustom?.skinTone || targetPerson.avatarCustom?.skinTone || null
          };
          const pregMsg = `🤰 Teste de gravidez positivo! A relação sem proteção com ${targetPerson.name} resultou numa gravidez. O bebé nascerá dentro de 9 meses!`;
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

    if (typeof onComplete === "function") {
      saveGame();
      renderGame();
      if (notifications.length > 0) {
        showEventNotificationModal("⚠️ Acontecimento", notifications.join("\n\n"));
      } else {
        showToast(useProtection ? `Relação protegida · Felicidade +${happinessBoost}%` : `Relação sem proteção · Felicidade +${happinessBoost}%`);
        onComplete();
      }
      return;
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
  const member = findPersonById(memberId);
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

  openWeddingPlannerModal(member.id);
}

function openWeddingPlannerModal(memberId) {
  const member = findPersonById(memberId);
  if (!member || !member.alive) return;
  const modal = $("customModal");
  if (!modal) return;
  const venues = typeof WEDDING_VENUES !== "undefined" ? WEDDING_VENUES : [{ id: "civil", label: "Registo Civil", cost: 350, happiness: 14, fame: 0, desc: "Cerimónia simples." }];
  const regimes = typeof MARITAL_REGIMES !== "undefined" ? MARITAL_REGIMES : [{ id: "comunhao", label: "Comunhão de Adquiridos", divorceSplit: 0.38, trustPenalty: 0, desc: "Partilha de bens." }];
  const state = { venueId: venues[0].id, regimeId: regimes[0].id };

  const renderModal = () => {
    const v = venues.find(x => x.id === state.venueId) || venues[0];
    const r = regimes.find(x => x.id === state.regimeId) || regimes[0];
    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Planear Casamento">
        <h3>💍 Planear Casamento com ${escapeHTML(member.name)}</h3>
        <p class="muted" style="margin: 4px 0 10px;">Escolhe o estilo da cerimónia e o regime de bens (acordo pré-nupcial).</p>
        <h4 style="margin: 8px 0 6px;">📍 Cerimónia</h4>
        <div class="button-list">
          ${venues.map(item => `
            <button type="button" class="secondary-btn full-width${item.id === state.venueId ? " active-choice-btn" : ""}" style="text-align:left;" data-wed-venue="${item.id}">
              <strong>${escapeHTML(item.label)} · ${money(item.cost)}</strong>
              <small style="display:block; font-weight:500; color:var(--text-muted);">${escapeHTML(item.desc)}</small>
            </button>
          `).join("")}
        </div>
        <h4 style="margin: 12px 0 6px;">📜 Regime de Bens</h4>
        <div class="button-list">
          ${regimes.map(item => `
            <button type="button" class="secondary-btn full-width${item.id === state.regimeId ? " active-choice-btn" : ""}" style="text-align:left;" data-wed-regime="${item.id}">
              <strong>${escapeHTML(item.label)}</strong>
              <small style="display:block; font-weight:500; color:var(--text-muted);">${escapeHTML(item.desc)}</small>
            </button>
          `).join("")}
        </div>
        <div class="info-row" style="margin-top:10px;"><span>Custo Total</span><strong>${money(v.cost)}</strong></div>
        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="confirmWeddingBtn">💍 Casar Agora (${money(v.cost)})</button>
          <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Cancelar</button>
        </div>
      </div>
    `;
    modal.querySelectorAll("[data-wed-venue]").forEach(btn => {
      btn.onclick = () => { state.venueId = btn.dataset.wedVenue; renderModal(); };
    });
    modal.querySelectorAll("[data-wed-regime]").forEach(btn => {
      btn.onclick = () => { state.regimeId = btn.dataset.wedRegime; renderModal(); };
    });
    const confirmBtn = $("confirmWeddingBtn");
    if (confirmBtn) {
      confirmBtn.onclick = () => completeWedding(member.id, v.id, r.id);
    }
  };

  renderModal();
  modal.classList.remove("hidden");
}

function completeWedding(memberId, venueId, regimeId) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  const v = (WEDDING_VENUES || []).find(x => x.id === venueId) || { id: "civil", label: "Registo Civil", cost: 350, happiness: 14, fame: 0 };
  const r = (MARITAL_REGIMES || []).find(x => x.id === regimeId) || { id: "comunhao", label: "Comunhão de Adquiridos", divorceSplit: 0.38, trustPenalty: 0 };

  if (player.bank < v.cost) { showToast(`Precisas de ${money(v.cost)} para esta cerimónia.`); return; }

  // Em separação de bens com relação abaixo de 80%, parceiro pode ficar desconfiado mas aceita ou recusa ligeiramente
  if (r.id === "separacao" && member.relationship < 76 && Math.random() < 0.25) {
    member.relationship = clamp(member.relationship - 10);
    addEvent(`${member.name} não gostou da exigência de separação total de bens e adiou o casamento.`, "negative");
    showToast(`${member.name} recusou assinar o acordo pré-nupcial!`);
    closeCustomModal();
    saveGame();
    renderGame();
    return;
  }

  player.bank -= v.cost;
  member.relation = member.sex === "Feminino" ? "Esposa" : (member.sex === "Masculino" ? "Marido" : "Cônjuge");
  member.maritalStatus = "Casado/a";
  member.inPast = false;
  member.maritalRegime = r.id;
  player.maritalRegime = r.id;
  if (r.trustPenalty) member.relationship = clamp(member.relationship + r.trustPenalty);
  syncWorkOrBizPersonToFamily(member);

  player.happiness = clamp(player.happiness + (v.happiness || 15));
  if (v.fame > 0 && typeof grantSocialFame === "function") grantSocialFame(v.fame);
  addFinanceEvent(`Casamento (${v.label}): -${money(v.cost)}.`);
  addEvent(`💍 Casaste-te com ${member.name} ${member.surname} (${v.label} · ${r.label})!`, "positive");
  addLocalNews({
    category: "💍 Sociedade",
    tone: "positive",
    title: `${player.name} ${player.surname} e ${member.name} ${member.surname} celebram casamento em ${player.city}!`
  });
  showToast(`Casamento com ${member.name}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function adoptChildWithPartner(memberId) {
  const player = game.player;
  const partner = findPersonById(memberId);
  if (!partner || !partner.alive) return;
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

function processFamilyPeriod(stepMonths = 12) {
  if (!game || !Array.isArray(game.family)) return [];
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  let childSupport = 0;
  const periodNotices = [];

  // Contagem decrescente de gravidez em curso (9 meses)
  if (game.player.pendingPregnancy) {
    const preg = game.player.pendingPregnancy;
    preg.monthsRemaining = (preg.monthsRemaining ?? 9) - months;
    if (preg.monthsRemaining <= 0) {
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
      periodNotices.push(birthMsg);
    }
  }

  const seenPeriodIds = new Set();
  const resetPersonForPeriod = member => {
    if (!member || seenPeriodIds.has(member.id)) return;
    seenPeriodIds.add(member.id);
    member.intimateThisYear = false;
    member.phoneBoostCountThisYear = 0;
  };

  game.family.forEach(member => {
    resetPersonForPeriod(member);
    if (!member.alive) return;

    if (Math.random() < ratio) {
      member.relationship = clamp(member.relationship - randomNumber(0, 2));
    }

    if ((member.relation === "Filho" || member.relation === "Filha") && member.age < 18) {
      childSupport += 1800 * ratio;
    }

    if (member.sti && !member.stiKnown && !isPastPerson(member) && Math.random() < 0.45 * ratio) {
      member.stiKnown = true;
      const isOfficial = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(member.relation);
      if (isOfficial) member.relationship = clamp(member.relationship - 12);
      const msg = `🩺 ${member.name} (${member.relation}) fez exames médicos e descobriu que tem ${member.sti.name}. Podes pagar o tratamento nas interações com ${member.name}.`;
      addEvent(msg, "negative");
      periodNotices.push(msg);
    }
  });
  (game.schoolRoster || []).forEach(resetPersonForPeriod);
  (game.workRoster || []).forEach(resetPersonForPeriod);
  (game.businesses || []).forEach(b => (b.employees || []).forEach(resetPersonForPeriod));

  // Se tiver parceiro oficial e amante(s) ao mesmo tempo, há risco proporcional de descoberta
  const officialPartner = game.family.find(f => f.alive && ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(f.relation));
  const activeLovers = getActiveLovers();
  const discoveryChance = Math.min(0.32, 0.10 + (activeLovers.length * 0.04)) * ratio;
  if (officialPartner && activeLovers.length > 0 && Math.random() < discoveryChance) {
    const discoveredLover = randomFrom(activeLovers);
    officialPartner.relationship = clamp(officialPartner.relationship - 35);
    game.player.happiness = clamp(game.player.happiness - 10);
    addEvent(`⚠️ ${officialPartner.name} descobriu mensagens tuas com ${discoveredLover.name}!`, "negative");
  }

  const roundedSupport = Math.round(childSupport);
  if (roundedSupport > 0) {
    game.player.bank -= roundedSupport;
    addFinanceEvent(`Despesas com filhos (${months}m): -${money(roundedSupport)}.`);
  }

  return periodNotices;
}

function processFamilyAgingYear() {
  if (!game || !Array.isArray(game.family)) return;
  const agedIds = new Set();
  game.family.forEach(member => {
    if (!member.alive) return;
    agedIds.add(member.id);
    member.age += 1;
    if (member.age >= member.maxAge && Math.random() < 0.25) {
      member.alive = false;
      game.player.happiness = clamp(game.player.happiness - 18);
      addEvent(`🕯️ O teu/tua ${member.relation.toLowerCase()}, ${member.name} ${member.surname}, faleceu aos ${member.age} anos.`, "negative");
    }
  });

  const ageRosterMember = m => {
    if (!m || !m.alive || agedIds.has(m.id)) return;
    agedIds.add(m.id);
    m.age += 1;
  };
  (game.schoolRoster || []).forEach(ageRosterMember);
  (game.workRoster || []).forEach(ageRosterMember);
  (game.businesses || []).forEach(b => (b.employees || []).forEach(ageRosterMember));
}

function processFamilyYear() {
  const notices = processFamilyPeriod(12);
  processFamilyAgingYear();
  return notices;
}

function handleCountryRelocation(prevCountry, newCountry) {
  if (!game || prevCountry === newCountry) return;
  const player = game.player;
  if (player.job && !player.retired) {
    addEvent(`Deixaste o teu emprego de ${player.job} ao mudares-te de ${prevCountry} para ${newCountry}.`, "neutral");
    player.job = "";
    player.salary = 0;
    player.employer = "";
  }
  if (player.activeRental) {
    player.activeRental = null;
  }
  player.bankAccount = null;
  (game.properties || []).forEach(p => {
    if (p.status === "primary") {
      p.status = "rented_out";
    }
  });
}

function elopeWithLover(memberId) {
  const found = findPersonById(memberId);
  const lover = found && found.relation === "Amante" && found.alive ? found : null;
  const player = game.player;
  if (!lover) return;
  if (lover.relationship < 60) {
    showToast("A relação precisa de estar em pelo menos 60% para fugirem juntos.");
    return;
  }

  const modal = $("customModal");
  if (!modal) return;
  const originCountry = player.originCountry || player.country;
  const allCountries = Object.keys(worldCountriesDatabase);
  const countryOptions = [
    originCountry,
    ...allCountries.filter(c => c !== originCountry)
  ];

  const buildCountryOptionsHtml = () => countryOptions.map(c => {
    const label = c === originCountry
      ? `🏠 Ficar no país de origem (${c})`
      : c;
    return `<option value="${escapeHTML(c)}">${escapeHTML(label)}</option>`;
  }).join("");

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Fugir com Amante">
      <div class="modal-avatar">${renderAvatarImgHTML(lover, false, lover.name)}</div>
      <h3 style="text-align: center;">✈️ Fugir com ${escapeHTML(lover.name)}</h3>
      <p class="muted" style="text-align: center; margin: 6px 0 12px;">
        Escolhe se querem ficar no teu país de origem (${escapeHTML(originCountry)}) ou fugir para outro país.
      </p>

      <div class="input-group">
        <label>País de Destino</label>
        <select id="elopeCountrySelect">${buildCountryOptionsHtml()}</select>
      </div>

      <div class="input-group">
        <label>Cidade de Destino</label>
        <select id="elopeCitySelect"></select>
      </div>

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="confirmElopeBtn">✈️ Confirmar Fuga</button>
        <button type="button" class="secondary-btn full-width" onclick="openFamilyInteractionModal('${lover.id}')">← Voltar</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  const updateElopeCities = () => {
    const chosenCountry = $("elopeCountrySelect").value;
    const citySelect = $("elopeCitySelect");
    const cities = worldCountriesDatabase[chosenCountry]?.cities || [player.originCity || player.city || "Lisboa"];
    const filteredCities = chosenCountry === player.country && cities.length > 1
      ? cities.filter(c => c !== player.city)
      : cities;
    const finalCities = filteredCities.length > 0 ? filteredCities : cities;
    citySelect.innerHTML = finalCities.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");
  };

  $("elopeCountrySelect").addEventListener("change", updateElopeCities);
  updateElopeCities();

  $("confirmElopeBtn").onclick = () => {
    const chosenCountry = $("elopeCountrySelect").value || originCountry;
    const chosenCity = $("elopeCitySelect").value || (worldCountriesDatabase[chosenCountry]?.cities?.[0] || "Lisboa");
    executeElopeWithLover(memberId, chosenCountry, chosenCity);
  };
}

function executeElopeWithLover(memberId, newCountry, newCity) {
  const found = findPersonById(memberId);
  const lover = found && found.relation === "Amante" && found.alive ? found : null;
  const player = game.player;
  if (!lover) return;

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

  const prevCountry = player.country;
  const prevCity = player.city;
  handleCountryRelocation(prevCountry, newCountry);

  player.country = newCountry;
  player.city = newCity;
  lover.country = newCountry;
  lover.city = newCity;
  lover.relation = lover.sex === "Feminino" ? "Esposa" : "Marido";
  lover.maritalStatus = "Casado/a";
  lover.inPast = false;
  lover.relationship = clamp(lover.relationship + 15);
  player.happiness = clamp(player.happiness + 16);

  generateYearlyMarket();
  generateYearlyCareerOffers();
  const stayedOrigin = newCountry === (player.originCountry || prevCountry);
  addEvent(
    stayedOrigin
      ? `✈️ Fugiste com ${lover.name} ${lover.surname} para ${newCity} (${newCountry})!`
      : `✈️ Fugiste com ${lover.name} ${lover.surname} para ${newCity}, ${newCountry}!`,
    "positive"
  );
  addLocalNews({
    category: "🗞️ Escândalo",
    tone: "negative",
    title: `Escândalo romântico em ${prevCity}: morador/a abandona tudo e foge com ${lover.name} ${lover.surname} para ${newCity}!`
  });
  showToast(`Fugiram para ${newCity}, ${newCountry}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function getCountryImmigrationMeta(country) {
  if (typeof COUNTRY_IMMIGRATION_META !== "undefined" && COUNTRY_IMMIGRATION_META[country]) {
    return COUNTRY_IMMIGRATION_META[country];
  }
  return { travelCost: 750, minBank: 900, strictness: 0.25 };
}

function evaluateImmigrationVisa(player, targetCountry) {
  const meta = getCountryImmigrationMeta(targetCountry);
  let score = 0.86 - (meta.strictness || 0.22);
  if ((player.educationLevel || 0) >= 3) score += 0.14;
  else if ((player.educationLevel || 0) >= 2) score += 0.05;
  if (player.job || Object.keys(player.careerExperience || {}).length > 0) score += 0.08;
  if (player.bank >= (meta.minBank || 800)) score += 0.08;
  else score -= 0.14;
  if (player.criminalRecord) score -= 0.48;
  return clamp(score, 0.12, 0.96);
}

function openImmigrationModal() {
  if (!game || !game.player) return;
  const player = game.player;
  if (player.prisonYears > 0) {
    showToast(`Estás na prisão (${player.prisonYears} ano(s) restantes).`);
    return;
  }
  if (player.age < 18) {
    showToast("A imigração independente está disponível a partir dos 18 anos.");
    return;
  }

  const originCountry = player.originCountry || player.country;
  const originCity = player.originCity || worldCountriesDatabase[originCountry]?.cities?.[0] || "Lisboa";
  const isEmigrated = player.country !== originCountry;
  const allCountries = Object.keys(worldCountriesDatabase).filter(c => c !== player.country);
  const returnCost = 280;

  const officialPartner = getActiveOfficialPartner();
  const partnerHere = officialPartner && (officialPartner.country || player.country) === player.country ? officialPartner : null;
  const minorChildrenHere = (game.family || []).filter(f =>
    f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age < 18 && (f.country || player.country) === player.country
  );

  const modal = $("customModal");
  if (!modal) return;

  const originCities = worldCountriesDatabase[originCountry]?.cities || [originCity];
  const returnSectionHtml = isEmigrated ? `
    <div class="immigration-card" style="background-color: #eff6ff; border-color: #bfdbfe;">
      <strong style="display:block; margin-bottom: 4px;">🏠 Regressar ao País de Origem</strong>
      <p class="muted" style="margin-bottom: 8px;">Estás imigrado/a em ${escapeHTML(player.country)}. O regresso a ${escapeHTML(originCountry)} tem entrada garantida.</p>
      <div class="input-group" style="margin-bottom: 8px;">
        <label>Cidade em ${escapeHTML(originCountry)}</label>
        <select id="returnCitySelect">
          ${originCities.map(c => `<option value="${escapeHTML(c)}" ${c === originCity ? "selected" : ""}>${escapeHTML(c)}</option>`).join("")}
        </select>
      </div>
      <button type="button" class="primary-btn full-width" id="returnOriginBtn">🏠 Regressar a ${escapeHTML(originCountry)} (${money(returnCost)})</button>
    </div>
  ` : "";

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Imigração e Viagens">
      <h3>🛂 Imigração & País</h3>
      <div class="immigration-card" style="margin-top: 8px;">
        <div class="info-row"><span>País Atual</span><strong>${escapeHTML(player.city)}, ${escapeHTML(player.country)}</strong></div>
        <div class="info-row"><span>País de Origem</span><strong>${escapeHTML(originCountry)}</strong></div>
        <div class="info-row"><span>Situação</span><strong>${isEmigrated ? "🌍 Imigrado/a" : "🏠 No país de origem"}</strong></div>
      </div>

      ${returnSectionHtml}

      <div class="immigration-card">
        <strong style="display:block; margin-bottom: 8px;">✈️ Pedir Visto & Imigrar</strong>
        <div class="input-group">
          <label>País de Destino</label>
          <select id="immCountrySelect">
            ${allCountries.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("")}
          </select>
        </div>
        <div class="input-group">
          <label>Cidade</label>
          <select id="immCitySelect"></select>
        </div>

        <div id="immVisaSummary" class="muted" style="font-size: 0.78rem; margin-bottom: 8px; line-height: 1.4;"></div>

        ${partnerHere ? `
          <label class="checkbox-row" style="margin-bottom: 8px;">
            <input type="checkbox" id="immBringPartner">
            <span>Convidar ${escapeHTML(partnerHere.name)} (${escapeHTML(partnerHere.relation)}) para ir contigo</span>
          </label>
        ` : ""}
        ${minorChildrenHere.length > 0 ? `
          <label class="checkbox-row" style="margin-bottom: 8px;">
            <input type="checkbox" id="immBringChildren" checked>
            <span>Levar filhos menores contigo (${minorChildrenHere.length})</span>
          </label>
        ` : ""}

        <button type="button" class="primary-btn full-width" id="confirmImmigrateBtn">✈️ Pedir Visto e Imigrar</button>
      </div>

      <p class="muted" style="font-size: 0.78rem; margin-bottom: 10px;">
        Nota: Quem ficar noutro país passa a ter interações à distância (Telefone, Fotos, Chamadas e Visitas).
      </p>
      <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");

  const updateImmCitiesAndVisa = () => {
    const targetC = $("immCountrySelect")?.value;
    const citySel = $("immCitySelect");
    if (!targetC || !citySel) return;
    const cities = worldCountriesDatabase[targetC]?.cities || ["Capital"];
    citySel.innerHTML = cities.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("");

    const meta = getCountryImmigrationMeta(targetC);
    const visaPct = Math.round(evaluateImmigrationVisa(player, targetC) * 100);
    const btn = $("confirmImmigrateBtn");
    if (btn) btn.textContent = `✈️ Pedir Visto & Imigrar (${money(meta.travelCost)})`;
    const summaryEl = $("immVisaSummary");
    if (summaryEl) {
      summaryEl.innerHTML = `Viagem & visto: <strong>${money(meta.travelCost)}</strong> · Reserva recom.: <strong>${money(meta.minBank)}</strong> · Prob. aprovação: <strong>${visaPct}%</strong>${player.criminalRecord ? " <span style='color:var(--danger-color);'>(Registo criminal reduz aprovação)</span>" : ""}`;
    }
  };

  $("immCountrySelect")?.addEventListener("change", updateImmCitiesAndVisa);
  updateImmCitiesAndVisa();

  $("returnOriginBtn")?.addEventListener("click", () => {
    const city = $("returnCitySelect")?.value || originCity;
    executeImmigration(originCountry, city, {
      cost: returnCost,
      isReturn: true,
      bringPartner: Boolean($("immBringPartner")?.checked),
      bringChildren: $("immBringChildren") ? Boolean($("immBringChildren").checked) : true
    });
  });

  $("confirmImmigrateBtn")?.addEventListener("click", () => {
    const targetC = $("immCountrySelect")?.value;
    const targetCity = $("immCitySelect")?.value;
    if (!targetC || !targetCity) return;
    const meta = getCountryImmigrationMeta(targetC);
    executeImmigration(targetC, targetCity, {
      cost: meta.travelCost,
      isReturn: false,
      bringPartner: Boolean($("immBringPartner")?.checked),
      bringChildren: $("immBringChildren") ? Boolean($("immBringChildren").checked) : true
    });
  });
}

function executeImmigration(targetCountry, targetCity, { cost = 500, isReturn = false, bringPartner = false, bringChildren = true } = {}) {
  const player = game.player;
  if (!targetCountry || targetCountry === player.country) return;
  if (player.bank < cost) {
    showToast(`Precisas de ${money(cost)} para viagem e documentação.`);
    return;
  }

  if (!isReturn) {
    const approvalChance = evaluateImmigrationVisa(player, targetCountry);
    if (Math.random() > approvalChance) {
      const visaFee = Math.min(cost, 120);
      player.bank -= visaFee;
      addFinanceEvent(`Taxa de visto recusado (${targetCountry}): -${money(visaFee)}.`);
      addEvent(`🛂 O teu pedido de visto para ${targetCountry} foi recusado pelas autoridades de imigração.`, "negative");
      saveGame();
      renderGame();
      showEventNotificationModal(
        "🛂 Visto Recusado",
        `As autoridades de ${targetCountry} recusaram o pedido de visto${player.criminalRecord ? " (o registo criminal pesou na decisão)" : ""}. Perdeste ${money(visaFee)} em taxas administrativas.`
      );
      return;
    }
  }

  const prevCountry = player.country;
  player.bank -= cost;
  addFinanceEvent(isReturn
    ? `Regresso a ${targetCountry}: -${money(cost)}.`
    : `Imigração para ${targetCountry}: -${money(cost)}.`);

  if (bringPartner) {
    const partner = getActiveOfficialPartner();
    if (partner && (partner.country || prevCountry) === prevCountry) {
      partner.country = targetCountry;
      partner.city = targetCity;
      addEvent(`${partner.name} mudou-se contigo para ${targetCity}, ${targetCountry}! ✈️`, "positive");
    }
  }

  if (bringChildren) {
    (game.family || []).forEach(f => {
      if (f.alive && (f.relation === "Filho" || f.relation === "Filha") && f.age < 18 && (f.country || prevCountry) === prevCountry) {
        f.country = targetCountry;
        f.city = targetCity;
      }
    });
  }

  handleCountryRelocation(prevCountry, targetCountry);
  player.country = targetCountry;
  player.city = targetCity;
  player.happiness = clamp(player.happiness + (isReturn ? 8 : 6));

  generateYearlyMarket();
  generateYearlyCareerOffers();
  generateAnnualLocalNews(1);

  addEvent(
    isReturn
      ? `🏠 Regressaste ao teu país de origem: ${targetCity}, ${targetCountry}!`
      : `🛂 Imigraste para ${targetCity}, ${targetCountry}!`,
    "positive"
  );
  showToast(isReturn ? `Bem-vindo/a de volta a ${targetCity}!` : `Mudaste-te para ${targetCity}, ${targetCountry}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function endRomanticRelation(memberId) {
  const member = findPersonById(memberId);
  if (!member || !member.alive) return;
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
        const regimeId = member.maritalRegime || game.player.maritalRegime || "comunhao";
        const regimeInfo = (typeof MARITAL_REGIMES !== "undefined" ? MARITAL_REGIMES : []).find(r => r.id === regimeId);
        const hasLovers = (game.family || []).some(f => f.alive && f.relation === "Amante");
        let splitRate = regimeInfo ? regimeInfo.divorceSplit : 0.25;
        if (hasLovers && regimeId !== "separacao") splitRate = Math.min(0.50, splitRate + 0.12);
        if (game.player.bank > 0) {
          const split = Math.round(game.player.bank * splitRate);
          game.player.bank -= split;
          const regLbl = regimeId === "separacao" ? "Separação de Bens" : (hasLovers ? "Comunhão + Agravamento por Traição" : "Comunhão de Adquiridos");
          addFinanceEvent(`Partilha de divórcio (${regLbl}): -${money(split)}.`);
          addEvent(`⚖️ Divórcio em regime de ${regLbl}: pagaste ${money(split)} na partilha.`, "negative");
        }
        game.player.maritalRegime = null;
        addLocalNews({
          category: "💔 Sociedade",
          tone: "neutral",
          title: `Divórcio comentado em ${game.player.city} envolve ${member.name} ${member.surname} (${regimeId === "separacao" ? "com acordo pré-nupcial" : "com forte partilha de bens"}).`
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
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive) return;
  if (member.relationship < 55) {
    showToast("A relação precisa de estar em pelo menos 55% para reconciliar.");
    return;
  }

  if (member.relation === "Ex-Amante") {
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
  const member = findPersonById(memberId);
  if (!member || !member.alive || !member.sti) return;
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

function getPhoneMoodBadgeInfo(mood = "neutral") {
  const map = {
    flirty: { label: "🔥 Recetivo/a", cls: "flirty" },
    warm: { label: "😊 Próximo/a", cls: "warm" },
    guarded: { label: "🛡️ Cauteloso/a", cls: "guarded" },
    annoyed: { label: "😠 Desconfortável", cls: "annoyed" },
    neutral: { label: "💬 Neutro", cls: "" }
  };
  return map[mood] || map.neutral;
}

function getAvailablePhoneIntents(member, player) {
  ensurePersonStats(member);
  const isBlood = isBloodFamily(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isRomantic = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation);
  const isPast = isPastPerson(member);
  const mood = member.phoneContext?.mood || "neutral";

  const intents = [{ id: "casual", label: "💬 Casual" }];
  if (member.schoolRole || member.wasTeacher) {
    intents.push({ id: "school", label: "📚 Escola" });
  }
  if (member.workRole || member.wasBoss || member.bizId) {
    intents.push({ id: "work", label: "💼 Trabalho" });
  }
  if (!isBlood && player.age >= 12 && member.age >= 12) {
    intents.push({ id: "deep", label: "🔐 Desabafo" });
  }
  const canFlirt = !isBlood && !isPast && !isRomantic && (
    isTeacher
      ? (player.age >= 18)
      : isBoss
        ? (player.age >= 18)
        : (player.age >= 14 && member.age >= 14 && !(player.age < 18 && member.age >= 18))
  );
  if (canFlirt) {
    intents.push({ id: "flirt", label: "😏 Dar em Cima" });
  }
  const canRomantic = !isBlood && !isPast && (isRomantic || (member.romanticInterest || 0) >= 62);
  if (canRomantic) {
    intents.push({ id: "romantic", label: "❤️ Romântico" });
  }
  if (mood === "annoyed" || mood === "guarded") {
    intents.push({ id: "recover", label: "🤝 Desculpar-se" });
  }
  return intents;
}

function getContextualPhoneSuggestions(member, intent = "casual") {
  const bank = typeof PHONE_CONVERSATION_BANK !== "undefined" ? PHONE_CONVERSATION_BANK.starters : null;
  if (!bank) return ["Olá! Tudo bem?", "Como vai o teu dia?", "Temos de combinar algo!"];

  ensurePersonStats(member);
  const isAbroad = (member.country || game?.player?.country) !== game?.player?.country;
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isEmployee = isEmployeePerson(member);
  const isAuth = isTeacher || isBoss;
  const isStudent = member.schoolRole === "student";
  const isColleague = member.workRole === "colleague";
  const isBlood = isBloodFamily(member);
  const mood = member.phoneContext?.mood || "neutral";

  let pool = [];
  if (intent === "casual") {
    if (isTeacher) pool = bank.casual.teacher;
    else if (isBoss && bank.work?.boss) pool = bank.work.boss;
    else if (isEmployee && bank.work?.employee) pool = [...bank.work.employee, ...bank.casual.general.slice(0, 6)];
    else if (isColleague && bank.work?.colleague) pool = [...bank.work.colleague, ...bank.casual.general.slice(0, 6)];
    else if (isStudent) pool = bank.casual.student;
    else if (isAbroad) pool = bank.casual.abroad;
    else if (isBlood) pool = bank.casual.family;
    else pool = bank.casual.general;
  } else if (intent === "school") {
    pool = isTeacher ? bank.school.teacher : bank.school.student;
  } else if (intent === "work") {
    if (isBoss && bank.work?.boss) pool = bank.work.boss;
    else if (isEmployee && bank.work?.employee) pool = bank.work.employee;
    else if (bank.work?.colleague) pool = bank.work.colleague;
    else pool = bank.casual.general;
  } else if (intent === "deep") {
    pool = isTeacher ? bank.deep.teacher : bank.deep.neutral;
  } else if (intent === "flirt") {
    if (mood === "flirty" && (member.romanticInterest || 0) >= 40) {
      pool = isTeacher
        ? [...bank.flirt.after_positive, ...bank.flirt.teacher_bold]
        : [...bank.flirt.after_positive, ...bank.flirt.bold];
    } else if (isTeacher) {
      pool = (member.intimacy >= 50 && member.romanticInterest >= 35)
        ? bank.flirt.teacher_bold
        : bank.flirt.teacher_subtle;
    } else if (isAuth) {
      pool = (member.intimacy >= 48 && member.romanticInterest >= 35)
        ? bank.flirt.bold
        : bank.flirt.subtle;
    } else {
      pool = (member.intimacy >= 42 || member.romanticInterest >= 38)
        ? bank.flirt.bold
        : bank.flirt.subtle;
    }
  } else if (intent === "romantic") {
    pool = isTeacher ? bank.romantic.secret_teacher : bank.romantic.general;
  } else if (intent === "recover") {
    pool = isTeacher ? bank.recover.teacher : bank.recover.general;
  }

  if (!Array.isArray(pool) || pool.length === 0) {
    pool = bank.casual.general;
  }

  // Evita repetir as últimas mensagens enviadas pelo jogador e mostra apenas 3–4 de cada vez
  const recentMine = new Set((member.phoneHistory || []).slice(-10).filter(h => h.from === "me").map(h => h.text));
  let filtered = pool.filter(msg => !recentMine.has(msg));
  if (filtered.length < 3) filtered = pool;

  const seed = Number(member.phoneContext?.suggestSeed) || 0;
  const count = Math.min(4, filtered.length);
  const result = [];
  for (let i = 0; i < count; i++) {
    result.push(filtered[(seed + i) % filtered.length]);
  }
  return result;
}

function classifyTypedMessageIntent(text, member) {
  const lower = (text || "").toLowerCase();
  if (/(desculp|perd[aã]o|limite|exced|mal-entendido|respeito)/i.test(lower)) return "recover";
  if (/(amo-te|paix[aã]o|beij|saudade.*(abra[cç]|beij)|amor|meu amor)/i.test(lower)) {
    return ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation) ? "romantic" : "flirt";
  }
  if (/(giro|gira|bonito|bonita|sorriso|sexy|atra[cç][aã]o|qu[ií]mica|encontro|a s[oó]s|lindo|linda|irresist|dar em cima|😉|🔥|😘)/i.test(lower)) {
    return "flirt";
  }
  if (/(reuni[aã]o|projeto|turno|empresa|chefe|relat[oó]rio|prazo|equipa|sal[aá]rio|b[oó]nus|escrit[oó]rio|cliente|loja)/i.test(lower)) {
    if (member.workRole || member.wasBoss || member.bizId) return "work";
  }
  if (/(aula|mat[eé]ria|exame|teste|trabalho|cadeira|professor|professora|apontamento|estudar|disciplina)/i.test(lower)) {
    return (member.schoolRole || member.wasTeacher) ? "school" : "casual";
  }
  if (/(confi|sentir|futuro|medo|desabafo|segredo|vida pessoal|feliz)/i.test(lower)) {
    return "deep";
  }
  return "casual";
}

function processPhoneMessageOutcome(member, intent, text) {
  ensurePersonStats(member);
  const player = game.player;
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isEmployee = isEmployeePerson(member);
  const isAuth = isTeacher || isBoss;
  const isBlood = isBloodFamily(member);
  const isAbroad = (member.country || player.country) !== player.country;
  const isRomantic = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation);
  const rBank = typeof PHONE_CONVERSATION_BANK !== "undefined" ? PHONE_CONVERSATION_BANK.replies : null;

  member.phoneBoostCountThisYear = (member.phoneBoostCountThisYear || 0) + 1;
  const capped = member.phoneBoostCountThisYear > 6;
  const mult = capped ? 0.5 : 1;

  let relDelta = 0;
  let intDelta = 0;
  let romDelta = 0;
  let reply = "Recebi a tua mensagem!";
  let toastNote = "";

  if (intent === "recover") {
    member.phoneContext.mood = "neutral";
    relDelta = Math.max(1, Math.round(3 * mult));
    reply = rBank
      ? randomFrom(isAuth ? rBank.recover.teacher_accepted : rBank.recover.accepted)
      : "Tudo bem, assunto arrumado.";
    toastNote = `Clima recuperado · Amizade +${relDelta}%`;
  } else if (intent === "flirt" && !isBlood) {
    let successChance;
    if (isAuth) {
      if (member.intimacy < 25) successChance = 0.15;
      else if (member.intimacy < 50) successChance = 0.38;
      else successChance = clamp(0.55 + ((member.intimacy - 50) * 0.009), 0.48, 0.86);
    } else {
      successChance = clamp(0.45 + ((member.relationship - 35) * 0.006) + (member.intimacy * 0.004), 0.35, 0.90);
    }
    if (!isOrientationCompatible(player, member)) successChance *= 0.22;

    const roll = Math.random();
    if (roll < successChance) {
      romDelta = isAuth ? randomNumber(6, 12) : randomNumber(8, 14);
      intDelta = randomNumber(3, 6);
      relDelta = 2;
      member.phoneContext.mood = "flirty";
      reply = rBank
        ? randomFrom(isTeacher ? rBank.flirt.liked_teacher : rBank.flirt.liked_peer)
        : "Gostei da mensagem 😉";
      toastNote = `Gostou! Interesse +${romDelta}% · Intimidade +${intDelta}%`;
    } else if (roll < successChance + 0.25) {
      romDelta = 2;
      intDelta = 1;
      member.phoneContext.mood = "guarded";
      reply = rBank
        ? randomFrom(isTeacher ? rBank.flirt.guarded_teacher : rBank.flirt.guarded_peer)
        : "Vamos com calma 😅";
      toastNote = `Ficou cauteloso/a · Interesse +2%`;
    } else {
      relDelta = isAuth ? -7 : -4;
      romDelta = isAuth ? -8 : -5;
      member.phoneContext.mood = "annoyed";
      if (isBoss && member.inCurrentWork) {
        player.jobPerformance = clamp((player.jobPerformance ?? 50) - 4);
      }
      reply = rBank
        ? randomFrom(isTeacher ? rBank.flirt.disliked_teacher : rBank.flirt.disliked_peer)
        : "Prefiro manter respeito e distância.";
      toastNote = `Não gostou! Interesse ${romDelta}% · Amizade ${relDelta}%`;
    }
  } else if (intent === "romantic" && !isBlood) {
    romDelta = Math.max(2, Math.round(randomNumber(5, 9) * mult));
    intDelta = Math.max(1, Math.round(randomNumber(3, 6) * mult));
    relDelta = Math.max(1, Math.round(randomNumber(3, 5) * mult));
    member.phoneContext.mood = "flirty";
    reply = rBank
      ? randomFrom(isTeacher ? rBank.romantic.secret_teacher : rBank.romantic.warm)
      : "Também penso muito em ti ❤️";
    toastNote = `Interesse +${romDelta}% · Intimidade +${intDelta}%`;
  } else if (intent === "deep" && !isBlood) {
    intDelta = Math.max(2, Math.round((isAuth ? randomNumber(5, 8) : randomNumber(7, 11)) * mult));
    relDelta = Math.max(1, Math.round(randomNumber(2, 5) * mult));
    if (isOrientationCompatible(player, member) && member.intimacy >= 30 && Math.random() < 0.5) {
      romDelta = randomNumber(2, 4);
    }
    if (member.phoneContext.mood !== "annoyed") member.phoneContext.mood = "warm";
    reply = rBank
      ? randomFrom(isTeacher ? rBank.deep.teacher_warm : rBank.deep.warm)
      : "Sinto-me muito à vontade contigo.";
    toastNote = `Intimidade +${intDelta}%${romDelta > 0 ? ` · Interesse +${romDelta}%` : ""}`;
  } else if (intent === "school") {
    relDelta = Math.max(1, Math.round(randomNumber(3, 6) * mult));
    intDelta = Math.max(1, Math.round(randomNumber(2, 5) * mult));
    if (member.phoneContext.mood !== "annoyed") member.phoneContext.mood = "warm";
    reply = rBank
      ? randomFrom(isTeacher ? rBank.school.teacher : rBank.school.student)
      : "Boa ideia! Falamos na próxima aula.";
    toastNote = `Amizade +${relDelta}% · Intimidade +${intDelta}%`;
  } else if (intent === "work") {
    relDelta = Math.max(1, Math.round(randomNumber(3, 6) * mult));
    intDelta = Math.max(1, Math.round(randomNumber(2, 5) * mult));
    if (member.phoneContext.mood !== "annoyed") member.phoneContext.mood = "warm";
    if (rBank?.work) {
      reply = randomFrom(isBoss ? rBank.work.boss : isEmployee ? rBank.work.employee : rBank.work.colleague);
    } else {
      reply = "Combinado! Falamos no escritório.";
    }
    toastNote = `Amizade +${relDelta}% · Intimidade +${intDelta}%`;
  } else {
    relDelta = Math.max(1, Math.round(randomNumber(2, 5) * mult));
    intDelta = isBlood ? 0 : Math.max(1, Math.round(randomNumber(1, 3) * mult));
    if (member.phoneContext.mood === "neutral") member.phoneContext.mood = "warm";
    if (rBank) {
      if (isTeacher) reply = randomFrom(rBank.casual.teacher);
      else if (isBoss && rBank.work?.boss) reply = randomFrom(rBank.work.boss);
      else if (isEmployee && rBank.work?.employee) reply = randomFrom(rBank.work.employee);
      else if (member.workRole === "colleague" && rBank.work?.colleague) reply = randomFrom(rBank.work.colleague);
      else if (member.schoolRole === "student") reply = randomFrom(rBank.casual.student);
      else if (isAbroad) reply = randomFrom(rBank.casual.abroad);
      else if (isBlood) reply = randomFrom(rBank.casual.family);
      else if (isRomantic) reply = randomFrom(rBank.romantic.warm);
      else reply = randomFrom(rBank.casual.general);
    }
    toastNote = `Mensagem enviada · Amizade +${relDelta}%`;
  }

  member.relationship = clamp((member.relationship || 50) + relDelta);
  member.intimacy = clamp((member.intimacy || 0) + intDelta);
  if (!isBlood) {
    member.romanticInterest = clamp((member.romanticInterest || 0) + romDelta);
  }
  player.happiness = clamp(player.happiness + (relDelta >= 0 ? 2 : -1));
  member.phoneContext.suggestSeed = ((member.phoneContext.suggestSeed || 0) + 3) % 997;

  return { reply, toastNote, relDelta, intDelta, romDelta };
}

function buildPhoneReply(member, kind, detail = "") {
  const rel = member.relationship || 50;
  const isRomantic = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge", "Amante"].includes(member.relation);
  const isAbroad = (member.country || game?.player?.country) !== game?.player?.country;
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);

  if (kind === "photo") {
    if (detail === "spicy") {
      if ((isTeacher || isBoss) && (member.intimacy || 0) < 60) {
        return "Isto é totalmente inapropriado! Não me envies fotos dessas.";
      }
      if (isRomantic || rel >= 70 || (member.romanticInterest || 0) >= 65) {
        return randomFrom([
          "Uau... deixaste-me sem palavras! 🔥😘",
          "Que surpresa boa! Quando nos vemos? 😍",
          "Adorei a foto... guarda mais dessas para mim! 😉"
        ]);
      }
      if (!isBloodFamily(member)) {
        return randomFrom([
          "Haha, não esperava isso! Estás atrevido/a hoje 👀",
          "Eita! Prefiro irmos com mais calma 😅"
        ]);
      }
      return "Recebi a tua foto!";
    }
    if (detail === "city") {
      return isAbroad
        ? `Que vista incrível aí por ${game.player.city}! Tenho saudades de ti por cá.`
        : `Adoro essa zona de ${game.player.city}! 📸`;
    }
    if (detail === "food") {
      return randomFrom([
        "Que bom aspeto! Deu-me logo fome 😋",
        "Na próxima temos de ir aí juntos!"
      ]);
    }
    return randomFrom([
      "Ficaste ótimo/a na selfie! 😊",
      "Adorei ver-te! Continua a mandar novidades 📸",
      isRomantic ? "Lindo/a como sempre ❤️" : "Boa foto! Tudo a correr bem?"
    ]);
  }

  if (kind === "call") {
    if (isTeacher) {
      return (member.intimacy || 0) >= 50
        ? "Adorei ouvir a tua voz fora do ambiente das aulas 😊"
        : "Ligação útil sobre a disciplina. Continua o bom trabalho!";
    }
    if (isBoss) {
      return (member.intimacy || 0) >= 50
        ? "Soube muito bem falar contigo fora das formalidades do escritório 😊"
        : "Ótimo alinhamento de equipa! Continua com esse foco.";
    }
    return isAbroad
      ? `Foi tão bom ouvir-te desde ${game.player.country}! Faz muita falta falarmos assim.`
      : `Adorei a conversa! Temos de combinar algo em breve.`;
  }

  return "Recebi a tua mensagem!";
}

function appendPhoneHistory(member, entry) {
  member.phoneHistory ??= [];
  member.phoneHistory.push({
    id: createId("msg"),
    age: game.player.age,
    ...entry
  });
  if (member.phoneHistory.length > 24) {
    member.phoneHistory = member.phoneHistory.slice(-24);
  }
}

function openPhoneModeModal(memberId, activeMode = "message", returnCtx = null) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || !player) return;
  if (player.prisonYears > 0) {
    showToast("Não tens acesso a telemóvel livre na prisão.");
    return;
  }

  ensurePersonStats(member);
  member.phoneHistory ??= [];
  const personCountry = member.country || player.country;
  const personCity = member.city || player.city;
  const isAbroad = personCountry !== player.country;
  const isTeacher = isTeacherPerson(member);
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

  const modal = $("customModal");
  if (!modal) return;

  const historyHtml = member.phoneHistory.length === 0
    ? `<div class="phone-bubble system">Sem mensagens ou chamadas com ${escapeHTML(member.name)} ainda. Escolhe uma intenção abaixo!</div>`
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
    <div class="phone-meters-strip">
      <div class="phone-meter-pill"><span>🤝 Amizade</span><strong>${member.relationship}%</strong></div>
      <div class="phone-meter-pill"><span>🔐 Intimidade</span><strong>${member.intimacy}%</strong></div>
      <div class="phone-meter-pill"><span>💘 Interesse</span><strong>${member.romanticInterest}%</strong></div>
    </div>
  `;

  let controlsHtml = "";
  if (activeMode === "message") {
    const suggestions = getContextualPhoneSuggestions(member, activeIntent);
    controlsHtml = `
      <div class="phone-intent-tabs">
        ${intents.map(it => `<button type="button" class="phone-intent-btn${it.id === activeIntent ? " active" : ""}" data-phone-intent="${it.id}">${it.label}</button>`).join("")}
      </div>
      <div class="phone-suggest-header">
        <small class="muted">Sugestões (${suggestions.length}) · <span class="phone-mood-badge ${moodInfo.cls}">${moodInfo.label}</span></small>
        <button type="button" class="small-btn" id="refreshSuggestBtn" style="min-height:28px; padding:3px 8px; font-size:0.74rem;">🔄 Outras</button>
      </div>
      <div class="phone-suggest-list">
        ${suggestions.map(q => `<button type="button" class="phone-suggest-btn" data-quick-msg="${escapeHTML(q)}">${escapeHTML(q)}</button>`).join("")}
      </div>
      <div class="phone-compose-row" style="margin-top: 8px;">
        <input type="text" id="phoneMsgInput" maxlength="140" placeholder="Ou escreve a tua mensagem...">
        <button type="button" class="primary-btn" id="phoneSendMsgBtn">Enviar</button>
      </div>
    `;
  } else if (activeMode === "photo") {
    controlsHtml = `
      <div class="modal-buttons" style="margin-top: 6px;">
        <button type="button" class="primary-btn full-width" data-send-photo="selfie">🤳 Enviar Selfie Tua</button>
        <button type="button" class="secondary-btn full-width" data-send-photo="city">🌆 Enviar Foto de ${escapeHTML(player.city)}</button>
        <button type="button" class="secondary-btn full-width" data-send-photo="food">☕ Enviar Foto de Café / Jantar</button>
        ${canSpicyPhoto ? `<button type="button" class="danger-btn full-width" data-send-photo="spicy">🔥 Enviar Foto Ousada (18+)</button>` : ""}
      </div>
    `;
  } else {
    controlsHtml = `
      <div class="modal-buttons" style="margin-top: 6px;">
        <button type="button" class="primary-btn full-width" id="phoneVoiceCallBtn">📞 Fazer Chamada de Voz</button>
        <button type="button" class="secondary-btn full-width" id="phoneVideoCallBtn">📹 Fazer Videochamada</button>
      </div>
    `;
  }

  const headerMeta = member.schoolSubject
    ? ` · ${member.schoolSubject}`
    : member.workTitle
      ? ` · ${member.workTitle}`
      : member.bizName
        ? ` · ${member.bizName}`
        : "";

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Modo Telefone">
      <div class="phone-header">
        <button type="button" class="small-btn" id="phoneBackBtn">← Perfil</button>
        <div class="person-avatar" style="width:40px; height:40px;">${renderAvatarImgHTML(member, false, member.name)}</div>
        <div class="phone-header-info">
          <strong>${escapeHTML(member.name)} ${escapeHTML(member.surname)}</strong>
          <small>${escapeHTML(member.relation)}${escapeHTML(headerMeta)} · ${isAbroad ? `🌍 ${escapeHTML(personCity)}, ${escapeHTML(personCountry)}` : "📍 Mesma cidade"}</small>
        </div>
      </div>

      ${metersHtml}

      <div class="segmented-nav">
        <button type="button" class="segmented-btn ${activeMode === "message" ? "active" : ""}" data-phone-tab="message">💬 Mensagem</button>
        <button type="button" class="segmented-btn ${activeMode === "photo" ? "active" : ""}" data-phone-tab="photo">📸 Fotos</button>
        <button type="button" class="segmented-btn ${activeMode === "call" ? "active" : ""}" data-phone-tab="call">📞 Ligar</button>
      </div>

      <div class="phone-chat-log" id="phoneChatLog">${historyHtml}</div>

      ${controlsHtml}

      <button type="button" class="small-btn full-width" style="margin-top: 12px;" onclick="closeCustomModal()">Fechar Telemóvel</button>
    </div>
  `;
  modal.classList.remove("hidden");

  const chatLog = $("phoneChatLog");
  if (chatLog) chatLog.scrollTop = chatLog.scrollHeight;

  $("phoneBackBtn").onclick = () => {
    if (returnCtx === true) openAbroadVisitModal(member.id, true);
    else openFamilyInteractionModal(member.id, returnCtx);
  };

  modal.querySelectorAll("[data-phone-tab]").forEach(btn => {
    btn.onclick = () => openPhoneModeModal(member.id, btn.dataset.phoneTab, returnCtx);
  });

  modal.querySelectorAll("[data-phone-intent]").forEach(btn => {
    btn.onclick = () => {
      member.phoneContext.activeIntent = btn.dataset.phoneIntent;
      saveGame();
      openPhoneModeModal(member.id, "message", returnCtx);
    };
  });

  $("refreshSuggestBtn")?.addEventListener("click", () => {
    member.phoneContext.suggestSeed = (Number(member.phoneContext.suggestSeed) || 0) + 3;
    saveGame();
    openPhoneModeModal(member.id, "message", returnCtx);
  });

  const sendTextMessage = (text, forcedIntent = null) => {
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
    openPhoneModeModal(member.id, "message", returnCtx);
  };

  $("phoneSendMsgBtn")?.addEventListener("click", () => {
    sendTextMessage($("phoneMsgInput")?.value || "", null);
  });

  $("phoneMsgInput")?.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      sendTextMessage($("phoneMsgInput")?.value || "", null);
    }
  });

  modal.querySelectorAll("[data-quick-msg]").forEach(btn => {
    btn.onclick = () => sendTextMessage(btn.dataset.quickMsg, activeIntent);
  });

  modal.querySelectorAll("[data-send-photo]").forEach(btn => {
    btn.onclick = () => {
      const kind = btn.dataset.sendPhoto;
      const meta = {
        selfie: { icon: "🤳", label: "Selfie", text: "Olha como estou hoje!", usePlayerAvatar: true },
        city: { icon: "🌆", label: `Vista de ${player.city}`, text: `Tirei esta foto em ${player.city}!`, usePlayerAvatar: false },
        food: { icon: "☕", label: "Café & Refeição", text: "A aproveitar uma pausa por aqui!", usePlayerAvatar: false },
        spicy: { icon: "🔥", label: "Foto Ousada", text: "Só para os teus olhos 😉", usePlayerAvatar: false }
      }[kind];
      if (!meta) return;

      appendPhoneHistory(member, {
        from: "me",
        type: "photo",
        text: meta.text,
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
      openPhoneModeModal(member.id, "photo", returnCtx);
    };
  });

  const makePhoneCall = isVideo => {
    const label = isVideo ? "📹 Videochamada" : "📞 Chamada de voz";
    const duration = randomNumber(6, 38);
    appendPhoneHistory(member, {
      from: "system",
      type: "system",
      text: `${label} (${duration} min)`
    });
    const reply = buildPhoneReply(member, "call");
    appendPhoneHistory(member, { from: "them", type: "text", text: reply });
    const relGain = isVideo ? randomNumber(5, 9) : randomNumber(3, 7);
    const intGain = isBlood ? 0 : (isVideo ? randomNumber(3, 6) : randomNumber(2, 4));
    member.relationship = clamp(member.relationship + relGain);
    member.intimacy = clamp((member.intimacy || 0) + intGain);
    player.happiness = clamp(player.happiness + (isVideo ? 5 : 3));
    syncWorkOrBizPersonToFamily(member);
    addEvent(`Fizeste uma ${isVideo ? "videochamada" : "chamada"} de ${duration} min com ${member.name}${isAbroad ? ` (${personCountry})` : ""}. 📞`, "positive");
    saveGame();
    renderGame();
    showToast(`${label} · Amizade +${relGain}%${intGain > 0 ? ` · Intimidade +${intGain}%` : ""}`);
    openPhoneModeModal(member.id, "call", returnCtx);
  };

  $("phoneVoiceCallBtn")?.addEventListener("click", () => makePhoneCall(false));
  $("phoneVideoCallBtn")?.addEventListener("click", () => makePhoneCall(true));
}

function openAbroadVisitModal(memberId, alreadyPaid = false) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || !player) return;
  ensurePersonStats(member);
  const personCountry = member.country || player.country;
  const personCity = member.city || player.city;
  const visitCost = 320;

  if (!alreadyPaid) {
    if (player.prisonYears > 0) {
      showToast("Não podes viajar enquanto cumpres pena.");
      return;
    }
    if (player.bank < visitCost) {
      showToast(`Precisas de ${money(visitCost)} para viajar até ${personCountry}.`);
      return;
    }
    player.bank -= visitCost;
    member.relationship = clamp(member.relationship + randomNumber(8, 14));
    member.intimacy = clamp((member.intimacy || 0) + randomNumber(4, 7));
    player.happiness = clamp(player.happiness + 6);
    addFinanceEvent(`Viagem para visitar ${member.name} em ${personCountry}: -${money(visitCost)}.`);
    addEvent(`✈️ Viajaste até ${personCity}, ${personCountry} para visitar ${member.name} (${member.relation})!`, "positive");
    saveGame();
    renderGame();
    showToast(`Chegaste a ${personCity}, ${personCountry}!`);
  }

  const isFriendLike = isNonPartnerRomanceRole(member);
  const isPartner = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(member.relation);
  const isLover = member.relation === "Amante";
  const isRomantic = isPartner || isLover || member.relation === "Encontro Casual";
  const canAskDate = isFriendLike && player.age >= 16 && member.age >= 16;
  const canAskLover = isFriendLike && player.age >= 18 && member.age >= 18;
  const canMarry = isPartner && !["Esposa", "Marido", "Cônjuge"].includes(member.relation) && player.age >= 18 && member.age >= 18;
  const canIntimate = (isRomantic || isFriendLike) && player.age >= 18 && member.age >= 18;

  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Visita no Estrangeiro">
      <div class="modal-avatar">${renderAvatarImgHTML(member, false, member.name)}</div>
      <h3 style="text-align: center;">✈️ Visita em ${escapeHTML(personCity)}, ${escapeHTML(personCountry)}</h3>
      <p class="muted" style="text-align: center;">Estás presencialmente com ${escapeHTML(member.name)} (${escapeHTML(member.relation)}).</p>
      <div class="rel-meters-grid">
        <div class="rel-meter-row"><span class="rel-meter-label">🤝 Amizade</span><div class="bar"><div class="fill" style="width:${member.relationship}%;"></div></div><span class="rel-meter-val">${member.relationship}%</span></div>
        ${!isBloodFamily(member) ? `
          <div class="rel-meter-row"><span class="rel-meter-label">🔐 Intimidade</span><div class="bar"><div class="fill" style="width:${member.intimacy}%; background:#6366f1;"></div></div><span class="rel-meter-val">${member.intimacy}%</span></div>
          <div class="rel-meter-row"><span class="rel-meter-label">💘 Interesse</span><div class="bar"><div class="fill" style="width:${member.romanticInterest}%; background:#e11d48;"></div></div><span class="rel-meter-val">${member.romanticInterest}%</span></div>
        ` : ""}
      </div>

      <div class="modal-buttons">
        <button type="button" class="primary-btn full-width" id="visitTalkBtn">💬 Passar Tempo Juntos</button>
        <button type="button" class="secondary-btn full-width" id="visitGiftBtn">🎁 Entregar Presente (${money(50)})</button>
        ${canAskDate ? `<button type="button" class="primary-btn full-width" id="visitDateBtn">💘 Pedir em Namoro</button>` : ""}
        ${canAskLover ? `<button type="button" class="secondary-btn full-width" id="visitLoverBtn">🔥 Convidar para Amante</button>` : ""}
        ${canIntimate ? `<button type="button" class="primary-btn full-width" id="visitIntimateBtn">❤️ Ter Relação Íntima</button>` : ""}
        ${canMarry ? `<button type="button" class="primary-btn full-width" id="visitMarryBtn">💍 Pedir em Casamento</button>` : ""}
        <button type="button" class="secondary-btn full-width" id="visitPhoneBtn">📱 Modo Telefone</button>
        <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">✈️ Regressar a ${escapeHTML(player.city)}</button>
      </div>
    </div>
  `;
  modal.classList.remove("hidden");

  $("visitTalkBtn").onclick = () => {
    const gain = randomNumber(5, 10);
    member.relationship = clamp(member.relationship + gain);
    member.intimacy = clamp((member.intimacy || 0) + 3);
    player.happiness = clamp(player.happiness + 4);
    addEvent(`Passaste um ótimo momento com ${member.name} durante a visita em ${personCity}.`, "positive");
    saveGame();
    renderGame();
    showToast(`Amizade +${gain}%`);
    openAbroadVisitModal(member.id, true);
  };

  $("visitGiftBtn").onclick = () => {
    if (player.bank < 50) { showToast("Não tens saldo suficiente."); return; }
    player.bank -= 50;
    const gain = randomNumber(10, 18);
    member.relationship = clamp(member.relationship + gain);
    member.intimacy = clamp((member.intimacy || 0) + 4);
    player.happiness = clamp(player.happiness + 4);
    addEvent(`Entregaste um presente a ${member.name} em ${personCity}! 🎁`, "positive");
    saveGame();
    renderGame();
    showToast(`Presente entregue! Amizade +${gain}%`);
    openAbroadVisitModal(member.id, true);
  };

  $("visitDateBtn")?.addEventListener("click", () => askFriendToDate(member.id, () => openAbroadVisitModal(member.id, true)));
  $("visitLoverBtn")?.addEventListener("click", () => askFriendToBeLover(member.id, () => openAbroadVisitModal(member.id, true)));
  $("visitIntimateBtn")?.addEventListener("click", () => {
    if (isFriendLike) askFriendForIntimacy(member.id, () => openAbroadVisitModal(member.id, true));
    else openIntimacyProtectionModal(member, { isCasual: false, onComplete: () => openAbroadVisitModal(member.id, true) });
  });
  $("visitMarryBtn")?.addEventListener("click", () => proposeMarriage(member.id));
  $("visitPhoneBtn").onclick = () => openPhoneModeModal(member.id, "message", true);
}

function invitePersonToMove(memberId) {
  const member = findPersonById(memberId);
  const player = game.player;
  if (!member || !member.alive || !player) return;
  if (member.age < 18) { showToast(`${member.name} é menor de idade.`); return; }
  if (member.relationship < 65) {
    showToast(`A relação precisa de estar em pelo menos 65% para convidar ${member.name} a mudar-se.`);
    return;
  }

  const acceptChance = clamp(0.4 + ((member.relationship - 65) * 0.014), 0.4, 0.9);
  if (Math.random() > acceptChance) {
    member.relationship = clamp(member.relationship - 3);
    addEvent(`${member.name} preferiu permanecer em ${member.country} por agora.`, "neutral");
    saveGame();
    renderGame();
    showToast(`${member.name} recusou mudar-se neste momento.`);
    return;
  }

  member.country = player.country;
  member.city = player.city;
  member.relationship = clamp(member.relationship + 10);
  player.happiness = clamp(player.happiness + 8);
  syncSchoolPersonToFamily(member);
  addEvent(`🛫 ${member.name} ${member.surname} aceitou o teu convite e mudou-se para ${player.city}, ${player.country}!`, "positive");
  showToast(`${member.name} mudou-se para ${player.country}!`);
  closeCustomModal();
  saveGame();
  renderGame();
}

function openFamilyInteractionModal(memberId, returnCtx = null) {
  const member = findPersonById(memberId);
  if (!member) return;

  if (!member.alive) {
    showToast(`${member.name} já faleceu.`);
    return;
  }

  ensurePersonStats(member);
  const player = game.player;
  const personCountry = member.country || player.country;
  const personCity = member.city || player.city;
  const isSameCountry = personCountry === player.country;

  const isBlood = isBloodFamily(member);
  const isTeacher = isTeacherPerson(member);
  const isBoss = isBossPerson(member);
  const isAuth = isTeacher || isBoss;
  const isFriendLike = isNonPartnerRomanceRole(member);
  const isSchoolContact = Boolean(member.schoolRole);
  const isWorkContact = Boolean(member.workRole && member.inCurrentWork);
  const ownedBiz = member.bizId && member.inCurrentBiz
    ? (game.businesses || []).find(b => b.id === member.bizId)
    : null;
  const isPartner = ["Namorado", "Namorada", "Esposa", "Marido", "Cônjuge"].includes(member.relation);
  const isLover = member.relation === "Amante";
  const isCasualPast = member.relation === "Encontro Casual";
  const isEx = ["Ex-Parceiro/a", "Ex-Cônjuge", "Ex-Amante"].includes(member.relation);
  const isRomantic = isPartner || isLover || isCasualPast;

  const canFlirt = !isBlood && !isEx && !isRomantic && (
    isTeacher
      ? player.age >= 18
      : isBoss
        ? player.age >= 18
        : (player.age >= 14 && member.age >= 14 && !(player.age < 18 && member.age >= 18))
  );
  const canAskDate = isFriendLike && player.age >= 16 && member.age >= 16 && (!isAuth || player.age >= 18);
  const canAskLover = isFriendLike && player.age >= 18 && member.age >= 18;
  const canMarry = isPartner && !["Esposa", "Marido", "Cônjuge"].includes(member.relation) && player.age >= 18 && member.age >= 18;
  const canIntimate = (isRomantic || isFriendLike) && player.age >= 18 && member.age >= 18;
  const canAdopt = isPartner && player.age >= 18 && member.age >= 18 && member.sex === player.sex;
  const hasKnownSti = Boolean(member.sti && member.stiKnown);
  const canUsePhone = player.age >= 6 && member.age >= 6;
  const canInviteMove = !isSameCountry && member.age >= 18 && (isPartner || isLover || isFriendLike);

  const subMetaParts = [escapeHTML(member.relation), `${member.age} anos`];
  if (member.schoolSubject) subMetaParts.push(escapeHTML(member.schoolSubject));
  else if (member.workTitle) subMetaParts.push(escapeHTML(member.workTitle));
  else if (member.maritalStatus) subMetaParts.push(escapeHTML(member.maritalStatus));

  let backBtnHtml = "";
  if (returnCtx?.backToSchoolRole) {
    backBtnHtml = `<button type="button" class="small-btn" style="margin-bottom:8px;" onclick="openSchoolRosterModal('${escapeHTML(returnCtx.backToSchoolRole)}')">← Voltar à Escola</button>`;
  } else if (returnCtx?.backToWorkRole) {
    backBtnHtml = `<button type="button" class="small-btn" style="margin-bottom:8px;" onclick="openWorkRosterModal('${escapeHTML(returnCtx.backToWorkRole)}')">← Voltar ao Trabalho</button>`;
  } else if (returnCtx?.backToBizId) {
    backBtnHtml = `<button type="button" class="small-btn" style="margin-bottom:8px;" onclick="openBusinessStaffModal('${escapeHTML(returnCtx.backToBizId)}')">← Voltar à Empresa</button>`;
  }

  let contextBadgeHtml = "";
  if (member.schoolAreaLabel) {
    contextBadgeHtml = `<p class="distance-note">📚 ${escapeHTML(member.schoolAreaLabel)}${member.schoolPersonality ? ` · ${escapeHTML(member.schoolPersonality)}` : ""}</p>`;
  } else if (member.workEmployer) {
    contextBadgeHtml = `<p class="distance-note">💼 ${escapeHTML(member.workTitle || member.relation)} · ${escapeHTML(member.workEmployer)}${member.workPersonality ? ` · ${escapeHTML(member.workPersonality)}` : ""}</p>`;
  } else if (ownedBiz && typeof getBusinessStaffRoleInfo === "function") {
    const rInfo = getBusinessStaffRoleInfo(member.bizRole);
    contextBadgeHtml = `<p class="distance-note">🏢 ${rInfo.icon} ${escapeHTML(rInfo.label)} em ${escapeHTML(ownedBiz.name)} · Custo ${money(member.bizSalary)}/ano</p>`;
  }

  let bizHrButtonsHtml = "";
  if (ownedBiz && typeof getBusinessStaffRoleInfo === "function") {
    const currR = getBusinessStaffRoleInfo(member.bizRole);
    const nextR = currR.promoteTo ? getBusinessStaffRoleInfo(currR.promoteTo) : null;
    const bonusCost = Math.max(150, Math.round((ownedBiz.investment || 1500) * 0.03));
    bizHrButtonsHtml = `
      ${nextR ? `<button class="secondary-btn full-width" id="bizPromoteEmpBtn">⬆️ Promover a ${escapeHTML(nextR.label)}</button>` : ""}
      <button class="secondary-btn full-width" id="bizBonusEmpBtn">💶 Dar Bónus (${money(bonusCost)})</button>
    `;
  }

  const metersHtml = isBlood ? `
    <div class="stat-bar" style="margin-top: 12px;">
      <span>Relação: <strong>${member.relationship}%</strong></span>
      <div class="bar"><div class="fill" style="width: ${member.relationship}%; background-color: ${member.relationship > 40 ? 'var(--success-color)' : 'var(--danger-color)'};"></div></div>
    </div>
  ` : `
    <div class="rel-meters-grid">
      <div class="rel-meter-row"><span class="rel-meter-label">🤝 Amizade</span><div class="bar"><div class="fill" style="width:${member.relationship}%; background:${member.relationship > 40 ? 'var(--success-color)' : 'var(--danger-color)'};"></div></div><span class="rel-meter-val">${member.relationship}%</span></div>
      <div class="rel-meter-row"><span class="rel-meter-label">🔐 Intimidade</span><div class="bar"><div class="fill" style="width:${member.intimacy}%; background:#6366f1;"></div></div><span class="rel-meter-val">${member.intimacy}%</span></div>
      <div class="rel-meter-row"><span class="rel-meter-label">💘 Interesse Amor.</span><div class="bar"><div class="fill" style="width:${member.romanticInterest}%; background:#e11d48;"></div></div><span class="rel-meter-val">${member.romanticInterest}%</span></div>
    </div>
  `;

  const modal = $("customModal");
  modal.innerHTML = `
    <div class="modal-card">
      ${backBtnHtml}
      <div class="modal-avatar">${renderAvatarImgHTML(member, false, member.name)}</div>
      <h3 style="text-align: center;">${escapeHTML(member.name)} ${escapeHTML(member.surname)}</h3>
      <p class="muted" style="text-align: center;">${subMetaParts.join(" · ")}</p>
      ${contextBadgeHtml}
      ${!isSameCountry
        ? `<p class="distance-note">🌍 Em ${escapeHTML(personCity)}, ${escapeHTML(personCountry)} · Estás em ${escapeHTML(player.country)}</p>`
        : ""}
      ${hasKnownSti ? `<p style="text-align:center; color: var(--danger-color); font-size:0.85rem; margin-top:4px; font-weight:600;">🩺 IST ativa: ${escapeHTML(member.sti.name)}</p>` : ""}
      
      ${metersHtml}

      <div class="modal-buttons">
        ${canUsePhone ? `<button class="primary-btn full-width" id="openPhoneBtn">📱 Modo Telefone (Mensagem · Fotos · Ligar)</button>` : ""}
        ${isSameCountry ? `
          ${isSchoolContact ? `<button class="primary-btn full-width" id="studySchoolBtn">📚 ${isTeacher ? "Tirar Dúvidas / Conversar" : "Estudar Juntos"}</button>` : ""}
          ${isWorkContact ? `<button class="primary-btn full-width" id="${isBoss ? "askBossFeedbackBtn" : "collabWorkBtn"}">${isBoss ? "💼 Pedir Feedback & Orientação" : "🤝 Colaborar em Projeto"}</button>` : ""}
          ${bizHrButtonsHtml}
          <button class="primary-btn full-width" id="talkFamBtn">💬 Conversar / Passar Tempo</button>
          ${!isBlood && player.age >= 12 && member.age >= 12 ? `<button class="secondary-btn full-width" id="deepTalkBtn">🔐 Desabafo / Conversa Profunda</button>` : ""}
          ${canFlirt ? `<button class="secondary-btn full-width" id="flirtPersonBtn">😏 Dar em Cima</button>` : ""}
          <button class="secondary-btn full-width" id="giftFamBtn">🎁 Dar Presente (${money(50)})</button>
          ${canAskDate ? `<button class="primary-btn full-width" onclick="askFriendToDate('${member.id}')">💘 Pedir em Namoro</button>` : ""}
          ${canAskLover ? `<button class="secondary-btn full-width" onclick="askFriendToBeLover('${member.id}')">🔥 Convidar para Amante</button>` : ""}
          ${canIntimate ? `<button class="primary-btn full-width" onclick="${isFriendLike ? `askFriendForIntimacy('${member.id}')` : `interactFamily('${member.id}', 'intimate')`}">❤️ Ter Relação Íntima</button>` : ""}
          ${hasKnownSti ? `<button class="secondary-btn full-width" onclick="treatPartnerSti('${member.id}')">💊 Pagar Tratamento (${money(member.sti.cost || 180)})</button>` : ""}
          ${canAdopt ? `<button class="secondary-btn full-width" onclick="adoptChildWithPartner('${member.id}')">👶 Adotar Filho/a</button>` : ""}
          ${canMarry ? `<button class="primary-btn full-width" onclick="proposeMarriage('${member.id}')">💍 Pedir em Casamento</button>` : ""}
          ${isLover ? `<button class="primary-btn full-width" onclick="elopeWithLover('${member.id}')">✈️ Fugir com Amante</button>` : ""}
          ${isEx ? `<button class="primary-btn full-width" onclick="reconcileWithEx('${member.id}')">💞 Tentar Reconciliação</button>` : ""}
          ${!isAuth ? `<button class="secondary-btn full-width" id="moneyFamBtn">💶 Pedir Dinheiro</button>` : ""}
          ${(isPartner || isLover) ? `<button class="danger-btn full-width" onclick="endRomanticRelation('${member.id}')">💔 ${isLover ? "Terminar Caso" : (["Esposa", "Marido", "Cônjuge"].includes(member.relation) ? "Divorciar" : "Terminar Relação")}</button>` : ""}
          <button class="danger-btn full-width" id="argueFamBtn">💢 Discutir</button>
        ` : `
          <button class="primary-btn full-width" onclick="openAbroadVisitModal('${member.id}', false)">✈️ Visitar em ${escapeHTML(personCountry)} (${money(320)})</button>
          <button class="secondary-btn full-width" onclick="interactFamily('${member.id}', 'intl_gift')">📦 Enviar Presente Internacional (${money(75)})</button>
          ${canInviteMove ? `<button class="secondary-btn full-width" onclick="invitePersonToMove('${member.id}')">🛫 Convidar para viver em ${escapeHTML(player.country)}</button>` : ""}
          ${isLover ? `<button class="primary-btn full-width" onclick="elopeWithLover('${member.id}')">✈️ Fugir com Amante</button>` : ""}
          ${isEx ? `<button class="primary-btn full-width" onclick="reconcileWithEx('${member.id}')">💞 Tentar Reconciliação</button>` : ""}
          <button class="secondary-btn full-width" onclick="interactFamily('${member.id}', 'money')">💸 Pedir Transferência Internacional</button>
          ${(isPartner || isLover) ? `<button class="danger-btn full-width" onclick="endRomanticRelation('${member.id}')">💔 ${isLover ? "Terminar Caso" : (["Esposa", "Marido", "Cônjuge"].includes(member.relation) ? "Divorciar" : "Terminar Relação")}</button>` : ""}
        `}
      </div>

      <button class="small-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");

  $("openPhoneBtn")?.addEventListener("click", () => openPhoneModeModal(member.id, "message", returnCtx));
  $("studySchoolBtn")?.addEventListener("click", () => studyWithSchoolPerson(member.id, returnCtx));
  $("collabWorkBtn")?.addEventListener("click", () => collaborateWithWorkPerson(member.id, returnCtx));
  $("askBossFeedbackBtn")?.addEventListener("click", () => askBossFeedback(member.id, returnCtx));
  $("bizPromoteEmpBtn")?.addEventListener("click", () => ownedBiz && promoteBusinessEmployee(ownedBiz.id, member.id, true));
  $("bizBonusEmpBtn")?.addEventListener("click", () => ownedBiz && bonusBusinessEmployee(ownedBiz.id, member.id, true));
  $("deepTalkBtn")?.addEventListener("click", () => shareSecretWithPerson(member.id, returnCtx));
  $("flirtPersonBtn")?.addEventListener("click", () => flirtWithPerson(member.id, returnCtx));
  $("talkFamBtn")?.addEventListener("click", () => interactFamily(member.id, "talk", returnCtx));
  $("giftFamBtn")?.addEventListener("click", () => interactFamily(member.id, "gift", returnCtx));
  $("moneyFamBtn")?.addEventListener("click", () => interactFamily(member.id, "money", returnCtx));
  $("argueFamBtn")?.addEventListener("click", () => interactFamily(member.id, "argue", returnCtx));
}

function interactFamily(memberId, action, returnCtx = null) {
  const member = findPersonById(memberId);
  if (!member || !member.alive) return;
  ensurePersonStats(member);

  if (action === "talk") {
    const gain = randomNumber(4, 9);
    member.relationship = clamp(member.relationship + gain);
    if (!isBloodFamily(member)) member.intimacy = clamp((member.intimacy || 0) + 2);
    game.player.happiness = clamp(game.player.happiness + 3);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`Tiveste uma ótima conversa com ${member.name} (${member.relation}).`, "positive");
    showToast(`Amizade +${gain}%`);
  }
  else if (action === "gift") {
    if (game.player.bank < 50) {
      showToast("Não tens saldo suficiente.");
      return;
    }
    game.player.bank -= 50;
    const gain = randomNumber(10, 18);
    member.relationship = clamp(member.relationship + gain);
    if (!isBloodFamily(member)) member.intimacy = clamp((member.intimacy || 0) + 3);
    game.player.happiness = clamp(game.player.happiness + 4);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`Ofereceste um presente a ${member.name}! 🎁`, "positive");
    showToast(`Presente entregue! Amizade +${gain}%`);
  }
  else if (action === "intl_gift") {
    if (game.player.bank < 75) {
      showToast("Não tens saldo suficiente.");
      return;
    }
    game.player.bank -= 75;
    const gain = randomNumber(9, 15);
    member.relationship = clamp(member.relationship + gain);
    game.player.happiness = clamp(game.player.happiness + 3);
    syncWorkOrBizPersonToFamily(member);
    addFinanceEvent(`Encomenda internacional para ${member.name}: -${money(75)}.`);
    addEvent(`Enviaste uma encomenda com presente para ${member.name} em ${member.country}! 📦`, "positive");
    showToast(`Encomenda enviada! Amizade +${gain}%`);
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
    if (!isBloodFamily(member)) {
      member.romanticInterest = clamp((member.romanticInterest || 0) - 8);
      member.phoneContext.mood = "annoyed";
    }
    game.player.happiness = clamp(game.player.happiness - 6);
    syncWorkOrBizPersonToFamily(member);
    addEvent(`Tiveste uma discussão séria com ${member.name}. 💢`, "negative");
    showToast(`Amizade -${loss}%`);
  }

  saveGame();
  renderGame();
  openFamilyInteractionModal(member.id, returnCtx);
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
  if (filter === "school") return Boolean(person.schoolRole || person.wasTeacher);
  if (filter === "work") return Boolean(person.workRole || person.wasBoss || person.bizId);
  if (filter === "romance") return ["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado", "Amante"].includes(rel);
  if (filter === "friends") return rel === "Amigo/a";
  if (filter === "family") return ["Mãe", "Pai", "Filho", "Filha", "Irmão/ã", "Avó", "Avô"].includes(rel);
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
  if (rel === "Amigo/a") return 6;
  if (rel === "Colega de Turma" || rel === "Colega de Trabalho" || person.bizId) return 7;
  if (rel === "Professor/a" || rel === "Chefe / Superior") return 8;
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
      const mLeft = Math.max(1, Number(preg.monthsRemaining) || 9);
      pregNotice.classList.remove("hidden");
      pregNotice.innerHTML = `
        <div class="event-item positive" style="margin: 0;">
          🤰 <strong>Gravidez em curso</strong>${preg.partnerName ? ` (${escapeHTML(preg.partnerName)})` : ""} — Faltam ${mLeft} ${mLeft === 1 ? "mês" : "meses"} para o nascimento!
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

  let sourceList = game.family;
  if (currentPeopleFilter === "school") {
    const roster = ensureSchoolRoster();
    const seen = new Set();
    const merged = [];
    [...game.family, ...roster].forEach(p => {
      if (p && !seen.has(p.id) && (p.schoolRole || p.wasTeacher)) {
        seen.add(p.id);
        merged.push(p);
      }
    });
    sourceList = merged;
  } else if (currentPeopleFilter === "work") {
    const workRoster = ensureWorkRoster();
    const bizStaff = (game.businesses || []).flatMap(b => {
      if (typeof ensureBusinessEmployees === "function") ensureBusinessEmployees(b);
      return b.employees || [];
    });
    const seen = new Set();
    const merged = [];
    [...game.family, ...workRoster, ...bizStaff].forEach(p => {
      if (p && !seen.has(p.id) && (p.workRole || p.wasBoss || p.bizId)) {
        seen.add(p.id);
        merged.push(p);
      }
    });
    sourceList = merged;
  }

  const activePeople = sourceList
    .filter(f => !isPastPerson(f) && matchesPeopleFilter(f, currentPeopleFilter))
    .slice()
    .sort((a, b) => getPeopleSortWeight(a) - getPeopleSortWeight(b));

  if (activePeople.length === 0) {
    const emptyMsg = currentPeopleFilter === "all"
      ? "Sem familiares ou contactos registados."
      : currentPeopleFilter === "school"
        ? "Ainda sem contactos escolares ativos. Vai a Carreira › Escola & Universidade."
        : currentPeopleFilter === "work"
          ? "Ainda sem colegas, chefes ou funcionários ativos. Vai a Carreira › Emprego ou Empresas."
          : "Sem contactos nesta categoria.";
    container.innerHTML = `<p class="muted">${emptyMsg}</p>`;
  } else {
    activePeople.forEach(f => {
      ensurePersonStats(f);
      const aliveBadge = f.alive ? `${f.age} anos` : `🕯️ Falecido/a (${f.age} anos)`;
      const marital = f.maritalStatus ? ` · ${escapeHTML(f.maritalStatus)}` : "";
      const areaNote = f.schoolSubject
        ? ` · ${escapeHTML(f.schoolSubject)}`
        : f.workTitle
          ? ` · ${escapeHTML(f.workTitle)}`
          : "";
      const personCountry = f.country || game.player.country;
      const distBadge = f.alive && personCountry !== game.player.country ? ` · 🌍 ${escapeHTML(personCountry)}` : "";
      const stiNote = f.alive && f.sti && f.stiKnown ? ` · 🩺 ${escapeHTML(f.sti.name)}` : "";
      const barColor = f.relationship > 40 ? "var(--success-color)" : "var(--danger-color)";
      const extraMetrics = f.alive && !isBloodFamily(f)
        ? `<small style="display:block; font-size:0.73rem; color:var(--text-muted);">🔐 Intimidade ${f.intimacy}% · 💘 Interesse ${f.romanticInterest}%</small>`
        : "";
      container.innerHTML += `
        <div class="person-card house-card" onclick="openFamilyInteractionModal('${f.id}')" style="flex-direction: column; align-items: stretch; gap: 6px;">
          <div style="display: flex; justify-content: space-between; align-items: center; gap: 10px;">
            <div class="person-avatar">${renderAvatarImgHTML(f, false, f.name)}</div>
            <div style="flex: 1;">
              <strong>${escapeHTML(f.name)} ${escapeHTML(f.surname)}</strong>
              <small style="display:block; color: var(--text-muted);">${escapeHTML(f.relation)}${areaNote} · ${aliveBadge}${marital}${distBadge}${stiNote}</small>
              ${extraMetrics}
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

  const stepScale = Math.max(0.35, getAdvanceMonths() / 12);

  if (type === "gym") {
    if (player.age < 14) { showToast("Ginásio disponível a partir dos 14 anos."); return; }
    const cost = player.prisonYears > 0 ? 0 : 60;
    if (player.bank < cost) { showToast(`Precisas de ${money(cost)}.`); return; }
    player.bank -= cost;
    if (cost > 0) addFinanceEvent(`Ginásio: -${money(cost)}.`);
    if (!player.gymTrainedThisYear) {
      player.gymTrainedThisYear = true;
      const hGain = Math.max(2, Math.round(8 * stepScale));
      const hapGain = Math.max(1, Math.round(4 * stepScale));
      player.health = clamp(player.health + hGain);
      player.happiness = clamp(player.happiness + hapGain);
      addEvent(player.prisonYears > 0 ? "Treinaste no pátio da prisão! 💪" : "Treinaste no ginásio e melhoraste a forma física! 💪", "positive");
      showToast(`Saúde +${hGain}%`);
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
    showToast(getAdvanceMonths() < 12 ? "Já fizeste esta atividade neste período." : "Já fizeste esta atividade de estilo de vida este ano.");
    return;
  }
  if (type === "vacation") {
    openVacationModal();
    return;
  } else if (type === "crime") {
    if (player.age < 15) { showToast("Disponível a partir dos 15 anos."); return; }
    openCrimeHubModal();
    return;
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

function checkRandomIllness(ratio = 1) {
  const player = game.player;
  if (player.illness || player.age < 3) return;
  const annualChance = 0.06 + (player.age * 0.001) - ((player.health - 50) * 0.001);
  if (Math.random() >= annualChance * ratio) return;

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

function processHealthPeriod(stepMonths = 12) {
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;

  if (player.hasHealthInsurance) {
    const cost = Math.max(1, Math.round(220 * ratio));
    if (player.bank >= cost) {
      player.bank -= cost;
      addFinanceEvent(`Seguro de saúde (${months}m): -${money(cost)}.`);
    } else {
      player.hasHealthInsurance = false;
      addEvent("⚠️ O teu seguro de saúde foi cancelado por falta de saldo.", "negative");
    }
  }

  if (player.illness && player.illness.severity === "Baixa" && Math.random() < 0.4 * ratio) {
    addEvent(`Recuperaste sozinho/a de: ${player.illness.name}. 💪`, "positive");
    player.illness = null;
  }

  checkRandomIllness(ratio);

  if (player.illness) {
    const impact = Math.max(1, Math.round((player.illness.healthImpact || 4) * ratio));
    player.health = clamp(player.health - impact);
  } else {
    const recAnnual = player.age < 40 ? randomNumber(3, 6) : player.age < 60 ? randomNumber(1, 3) : 0;
    const agingAnnual = player.age >= 60 ? randomNumber(1, 3) : 0;
    const net = (recAnnual - agingAnnual) * ratio;
    const whole = net >= 0 ? Math.floor(net) : Math.ceil(net);
    const frac = Math.abs(net - whole);
    const bonus = Math.random() < frac ? (net >= 0 ? 1 : -1) : 0;
    player.health = clamp(player.health + whole + bonus);
  }

  if (player.health > 0 && player.health < 30) {
    addEvent(`🚨 A tua saúde está em ${Math.round(player.health)}%. Procura ajuda no Centro Médico!`, "negative");
    showToast(`⚠️ Saúde crítica: ${Math.round(player.health)}%`);
  }
}

function processHealthYear() {
  processHealthPeriod(12);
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

function hideAllActivitySubpages() {
  ["medicalCenterContent", "sportsSectionContent", "socialMediaSectionContent", "petsSectionContent"].forEach(id => {
    $(id)?.classList.add("hidden");
  });
}

function setMedicalCenterOpen(isOpen) {
  const hub = $("activitiesHub");
  const content = $("medicalCenterContent");
  const actionContainer = $("healthActionContainer");
  if (!hub || !content) return;

  hideAllActivitySubpages();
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

/* =========================================
   DESPORTO INTERATIVO (SUBSCRIÇÕES, CONTRATOS, TREINOS & COMPETIÇÕES)
========================================= */

function initSportsState() {
  return {
    subscriptions: {},
    equipment: [],
    swimPackCredits: 0,
    stats: {
      fitness: 50,
      strength: 20,
      endurance: 20,
      sessionsTotal: 0
    },
    sessionUsedThisPeriod: {},
    compUsedThisPeriod: {},
    competitions: {},
    sponsors: {},
    marathonsCompleted: 0,
    matchesPlayed: 0
  };
}

function ensureSportsState() {
  if (!game) return initSportsState();
  if (!game.sports || typeof game.sports !== "object") {
    game.sports = initSportsState();
  }
  game.sports.subscriptions ??= {};
  game.sports.equipment ??= [];
  game.sports.swimPackCredits = Number(game.sports.swimPackCredits) || 0;
  game.sports.stats ??= { fitness: 50, strength: 20, endurance: 20, sessionsTotal: 0 };
  game.sports.stats.fitness = clamp(Number(game.sports.stats.fitness) || 50);
  game.sports.stats.strength = clamp(Number(game.sports.stats.strength) || 20);
  game.sports.stats.endurance = clamp(Number(game.sports.stats.endurance) || 20);
  game.sports.stats.sessionsTotal = Number(game.sports.stats.sessionsTotal) || 0;
  game.sports.sessionUsedThisPeriod ??= {};
  game.sports.compUsedThisPeriod ??= {};
  game.sports.competitions ??= {};
  game.sports.sponsors ??= {};
  game.sports.marathonsCompleted = Number(game.sports.marathonsCompleted) || 0;
  game.sports.matchesPlayed = Number(game.sports.matchesPlayed) || 0;
  return game.sports;
}

function getSportById(sportId) {
  if (typeof SPORTS_CATALOG === "undefined") return null;
  return SPORTS_CATALOG.find(s => s.id === sportId) || null;
}

function setSportsOpen(isOpen) {
  const hub = $("activitiesHub");
  const content = $("sportsSectionContent");
  if (!hub || !content) return;

  hideAllActivitySubpages();
  if (isOpen) {
    hub.classList.add("hidden");
    content.classList.remove("hidden");
    renderSportsSection();
  } else {
    content.classList.add("hidden");
    hub.classList.remove("hidden");
  }
}

function getSportActiveSummaryBadge(sport, sportsState) {
  const sub = sportsState.subscriptions[sport.id];
  if (sub) {
    const fidTxt = sub.monthsRemaining > 0 ? ` · ${sub.monthsRemaining}m fid.` : " · Flexível";
    return `<span class="sport-badge active">✓ ${escapeHTML(sub.planLabel)}${fidTxt}</span>`;
  }
  if (sport.id === "swimming" && sportsState.swimPackCredits > 0) {
    return `<span class="sport-badge active">🎟️ ${sportsState.swimPackCredits} entradas</span>`;
  }
  if (sport.id === "running") {
    return `<span class="sport-badge free">🌳 Grátis / Provas</span>`;
  }
  if (sport.id === "cycling") {
    const hasBike = sportsState.equipment.includes("bike_urban") || sportsState.equipment.includes("bike_road_pro");
    return hasBike
      ? `<span class="sport-badge active">🚲 Bicicleta Própria</span>`
      : `<span class="sport-badge">Aluguer / Clube</span>`;
  }
  return `<span class="sport-badge">Avulso ou Plano</span>`;
}

function renderSportsSection() {
  const container = $("sportsContainer");
  if (!container || !game) return;
  const st = ensureSportsState();
  const player = game.player;
  const catalog = typeof SPORTS_CATALOG !== "undefined" ? SPORTS_CATALOG : [];

  const activeSubs = Object.entries(st.subscriptions || {});
  const monthlyTotal = activeSubs.reduce((sum, [, s]) => sum + (Number(s.monthlyCost) || 0), 0);

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <h3>🏅 Condição Física & Contratos</h3>
      <div class="sports-stats-grid" style="margin-top: 8px;">
        <div class="sport-stat-pill"><span>Forma Física</span><strong>${Math.round(st.stats.fitness)}%</strong></div>
        <div class="sport-stat-pill"><span>Força</span><strong>${Math.round(st.stats.strength)}%</strong></div>
        <div class="sport-stat-pill"><span>Resistência</span><strong>${Math.round(st.stats.endurance)}%</strong></div>
        <div class="sport-stat-pill"><span>Treinos</span><strong>${st.stats.sessionsTotal}</strong></div>
      </div>
      <div class="info-row" style="margin-top: 8px;">
        <span>Subscrições Ativas</span>
        <strong>${activeSubs.length} (${money(monthlyTotal)}/mês)</strong>
      </div>
      ${st.marathonsCompleted > 0 || st.matchesPlayed > 0 ? `
        <div class="info-row">
          <span>Marcos Desportivos</span>
          <strong>${st.marathonsCompleted} provas · ${st.matchesPlayed} jogos</strong>
        </div>
      ` : ""}
    </div>
  `;

  if (player.prisonYears > 0) {
    html += `
      <div class="panel" style="margin-bottom: 12px;">
        <p class="muted" style="margin-bottom: 8px;">🔒 Estás na prisão: só podes treinar no pátio da prisão.</p>
        <button type="button" class="primary-btn full-width" onclick="doInteractiveSportSession('gym', 'hypertrophy')">💪 Treinar no Pátio da Prisão (Grátis)</button>
      </div>
    `;
    container.innerHTML = html;
    return;
  }

  html += `<div class="button-list">`;
  catalog.forEach(sport => {
    const locked = player.age < sport.minAge;
    const used = Boolean(st.sessionUsedThisPeriod[sport.id]);
    html += `
      <div class="sport-card${locked ? " locked" : ""}" onclick="openSportDetailModal('${sport.id}')">
        <div class="sport-card-head">
          <div style="display:flex; align-items:center; gap:10px; min-width:0;">
            <span class="sport-icon">${sport.icon}</span>
            <div style="min-width:0;">
              <strong>${escapeHTML(sport.name)}</strong>
              <small style="display:block; color:var(--text-muted);">${escapeHTML(sport.tagline)}</small>
            </div>
          </div>
        </div>
        <div class="sport-card-foot">
          ${locked ? `<span class="sport-badge">🔒 A partir dos ${sport.minAge} anos</span>` : getSportActiveSummaryBadge(sport, st)}
          <span class="sport-action-hint">${locked ? "" : (used ? "✓ Treinado · Gerir ›" : "Treinar & Planos ›")}</span>
        </div>
      </div>
    `;
  });
  html += `</div>`;

  container.innerHTML = html;
}

function openSportDetailModal(sportId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const player = game.player;
  if (player.age < sport.minAge) {
    showToast(`${sport.name} disponível a partir dos ${sport.minAge} anos.`);
    return;
  }
  const st = ensureSportsState();
  const activeSub = st.subscriptions[sport.id] || null;
  const usedThisPeriod = Boolean(st.sessionUsedThisPeriod[sport.id]);
  const hasOwnBike = st.equipment.includes("bike_urban") || st.equipment.includes("bike_road_pro");
  const modal = $("customModal");

  let activeSubHtml = "";
  if (activeSub) {
    const cancelFee = activeSub.monthsRemaining > 0
      ? Math.round(activeSub.monthlyCost * activeSub.monthsRemaining * (activeSub.earlyCancelFeeRate || 0.35))
      : 0;
    activeSubHtml = `
      <div class="sport-active-sub-box">
        <div class="info-row"><span>Plano Ativo</span><strong>${escapeHTML(activeSub.planLabel)}</strong></div>
        <div class="info-row"><span>Mensalidade</span><strong>${money(activeSub.monthlyCost)}/mês</strong></div>
        <div class="info-row"><span>Fidelização Restante</span><strong>${activeSub.monthsRemaining > 0 ? `${activeSub.monthsRemaining} meses` : "Sem fidelização"}</strong></div>
        <button type="button" class="small-btn danger-btn full-width" style="margin-top:8px;" onclick="cancelSportSubscription('${sport.id}')">
          ${cancelFee > 0 ? `Rescindir Contrato (Taxa ${money(cancelFee)})` : "Cancelar Subscrição (Grátis)"}
        </button>
      </div>
    `;
  }

  const plansHtml = sport.plans.map(plan => {
    const isCurrent = activeSub && activeSub.planId === plan.id;
    let btnHtml = "";
    if (plan.billing === "free") {
      btnHtml = `<span class="sport-badge free">Sempre disponível</span>`;
    } else if (plan.billing === "session") {
      btnHtml = `<span class="sport-badge">${money(plan.cost)}/sessão</span>`;
    } else if (plan.billing === "pack10") {
      btnHtml = `<button type="button" class="small-btn" onclick="subscribeToSportPlan('${sport.id}', '${plan.id}')">Comprar (${money(plan.cost)})</button>`;
    } else if (isCurrent) {
      btnHtml = `<span class="sport-badge active">✓ Ativo</span>`;
    } else {
      btnHtml = `<button type="button" class="small-btn" onclick="subscribeToSportPlan('${sport.id}', '${plan.id}')">Subscrever (${money(plan.cost)}/m)</button>`;
    }
    return `
      <div class="sport-plan-card">
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.86rem;">${escapeHTML(plan.label)}</strong>
          <small class="muted">${escapeHTML(plan.desc)}</small>
        </div>
        <div style="flex-shrink:0;">${btnHtml}</div>
      </div>
    `;
  }).join("");

  const equipHtml = (sport.equipment || []).length > 0 ? `
    <h4 style="margin-top: 12px; margin-bottom: 6px;">🎒 Equipamento Desportivo</h4>
    <div class="button-list">
      ${sport.equipment.map(item => {
        const owned = st.equipment.includes(item.id);
        return `
          <div class="sport-plan-card">
            <div style="flex:1; min-width:0;">
              <strong style="display:block; font-size:0.85rem;">${escapeHTML(item.label)}</strong>
              <small class="muted">${escapeHTML(item.bonusDesc)}</small>
            </div>
            ${owned
              ? `<span class="sport-badge active">✓ Teu</span>`
              : `<button type="button" class="small-btn" onclick="buySportEquipment('${sport.id}', '${item.id}')">${money(item.cost)}</button>`}
          </div>
        `;
      }).join("")}
    </div>
  ` : "";

  const sessionsHtml = sport.sessions.map(mode => {
    let sessionCost = Number(mode.cost) || 0;
    if (!mode.isRace && !activeSub) {
      if (sport.id === "swimming" && st.swimPackCredits > 0) {
        sessionCost = 0;
      } else if (sport.id === "cycling" && hasOwnBike) {
        sessionCost = 0;
      } else {
        const dropin = sport.plans.find(p => p.billing === "session");
        if (dropin) sessionCost += dropin.cost;
      }
    }
    const costLabel = sessionCost > 0
      ? money(sessionCost)
      : (sport.id === "swimming" && !activeSub && st.swimPackCredits > 0 ? "1 entrada do caderno" : "Incluído / Grátis");
    const minEndNote = mode.minEndurance && st.stats.endurance < mode.minEndurance
      ? ` · Requer ${mode.minEndurance}% resistência`
      : "";
    return `
      <button type="button" class="secondary-btn full-width" style="text-align:left; display:flex; justify-content:space-between; align-items:center; gap:8px;" ${usedThisPeriod ? "disabled" : ""} onclick="doInteractiveSportSession('${sport.id}', '${mode.id}')">
        <span>
          <strong style="display:block; font-size:0.86rem;">${escapeHTML(mode.label)}</strong>
          <small style="font-weight:500; color:var(--text-muted);">+${mode.health} saúde · +${mode.strength} força · +${mode.endurance} resist.${escapeHTML(minEndNote)}</small>
        </span>
        <span style="font-size:0.78rem; font-weight:700; color:var(--accent-color); white-space:nowrap;">${escapeHTML(costLabel)}</span>
      </button>
    `;
  }).join("");

  let competitionHtml = "";
  if (typeof COMPETITIVE_SPORT_IDS !== "undefined" && COMPETITIVE_SPORT_IDS.includes(sport.id)) {
    const rec = st.competitions[sport.id] || { wins: 0, medals: 0 };
    const rankObj = getSportCompetitionRank(rec.wins);
    const activeSponsor = st.sponsors[sport.id] || null;
    const compUsed = Boolean(st.compUsedThisPeriod[sport.id]);
    const canSignSponsor = rankObj.sponsorMonthly > 0 && (!activeSponsor || activeSponsor.monthly < rankObj.sponsorMonthly);
    competitionHtml = `
      <h4 style="margin-top: 14px; margin-bottom: 6px;">🏆 Competições & Carreira</h4>
      <div class="sport-active-sub-box">
        <div class="info-row"><span>Escalão Atual</span><strong>${escapeHTML(rankObj.label)}</strong></div>
        <div class="info-row"><span>Vitórias · Medalhas</span><strong>${rec.wins} vitórias · 🏅 ${rec.medals}</strong></div>
        <div class="info-row"><span>Patrocínio Desportivo</span><strong>${activeSponsor ? `+${money(activeSponsor.monthly)}/mês` : "Sem patrocínio"}</strong></div>
        <div style="display:flex; flex-direction:column; gap:6px; margin-top:8px;">
          <button type="button" class="primary-btn full-width" ${compUsed ? "disabled" : ""} onclick="enterSportCompetition('${sport.id}')">
            ${compUsed ? "Já competiste neste período" : `🏆 Competir em Torneio ${escapeHTML(rankObj.label)} (${money(rankObj.entryCost)})`}
          </button>
          ${canSignSponsor ? `<button type="button" class="secondary-btn full-width" onclick="signSportSponsorContract('${sport.id}')">✍️ Assinar Patrocínio (+${money(rankObj.sponsorMonthly)}/mês)</button>` : ""}
        </div>
      </div>
    `;
  }

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="${escapeHTML(sport.name)}">
      <h3>${sport.icon} ${escapeHTML(sport.name)}</h3>
      <p class="muted" style="margin: 4px 0 10px;">${escapeHTML(sport.tagline)}</p>
      ${sport.id === "swimming" && st.swimPackCredits > 0 ? `<p class="muted" style="margin-bottom:8px; color:var(--success-color); font-weight:600;">🎟️ Tens ${st.swimPackCredits} entradas pré-pagas na piscina.</p>` : ""}
      ${activeSubHtml}

      <h4 style="margin-top: 10px; margin-bottom: 6px;">🎯 Praticar Agora ${usedThisPeriod ? "(Já treinaste neste período)" : ""}</h4>
      <div class="button-list">${sessionsHtml}</div>

      ${competitionHtml}

      <h4 style="margin-top: 14px; margin-bottom: 6px;">📋 Subscrições, Contratos & Tarifas</h4>
      <div class="button-list">${plansHtml}</div>

      ${equipHtml}

      <button type="button" class="secondary-btn full-width" style="margin-top: 14px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function getSportCompetitionRank(wins = 0) {
  const ranks = typeof SPORTS_COMPETITION_RANKS !== "undefined" ? SPORTS_COMPETITION_RANKS : [
    { level: 0, label: "Amador", minWins: 0, entryCost: 35, prizeMin: 180, prizeMax: 420, sponsorMonthly: 0 }
  ];
  let best = ranks[0];
  ranks.forEach(r => { if (wins >= r.minWins) best = r; });
  return best;
}

function enterSportCompetition(sportId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const st = ensureSportsState();
  if (st.compUsedThisPeriod[sportId]) { showToast("Já competiste nesta modalidade neste período."); return; }
  const rec = st.competitions[sportId] || { wins: 0, medals: 0 };
  const rank = getSportCompetitionRank(rec.wins);
  if (game.player.bank < rank.entryCost) { showToast(`Inscrição custa ${money(rank.entryCost)}.`); return; }

  game.player.bank -= rank.entryCost;
  st.compUsedThisPeriod[sportId] = true;
  addFinanceEvent(`Inscrição torneio ${sport.name} (${rank.label}): -${money(rank.entryCost)}.`);

  const power = (st.stats.fitness * 0.4 + st.stats.strength * 0.3 + st.stats.endurance * 0.3);
  const difficulty = 36 + rank.level * 13;
  const winChance = clamp((power - difficulty + 55) / 100, 0.14, 0.86);
  const roll = Math.random();

  if (roll < winChance * 0.55) {
    const prize = randomNumber(rank.prizeMin, rank.prizeMax);
    rec.wins += 1;
    rec.medals += 1;
    st.competitions[sportId] = rec;
    game.player.bank += prize;
    game.player.happiness = clamp(game.player.happiness + 12);
    if (typeof grantSocialFame === "function") grantSocialFame(3 + rank.level * 3);
    addFinanceEvent(`🥇 Prémio 1.º lugar ${sport.name} (${rank.label}): +${money(prize)}.`);
    addEvent(`🥇 Venceste o torneio ${rank.label} de ${sport.name} e ganhaste ${money(prize)}!`, "positive");
    if (rank.level >= 2) {
      addLocalNews({
        category: "🏆 Desporto",
        tone: "positive",
        title: `${game.player.name} ${game.player.surname} conquista título ${rank.label} de ${sport.name}!`
      });
    }
    showToast(`🥇 1.º Lugar! +${money(prize)}`);
  } else if (roll < winChance) {
    const prize = Math.round(randomNumber(rank.prizeMin, rank.prizeMax) * 0.45);
    rec.medals += 1;
    st.competitions[sportId] = rec;
    game.player.bank += prize;
    game.player.happiness = clamp(game.player.happiness + 6);
    addFinanceEvent(`🥈 Pódio em ${sport.name} (${rank.label}): +${money(prize)}.`);
    addEvent(`🥈 Subiste ao pódio no torneio ${rank.label} de ${sport.name} (+${money(prize)}).`, "positive");
    showToast(`🥈 Pódio! +${money(prize)}`);
  } else {
    game.player.happiness = clamp(game.player.happiness - 2);
    st.stats.endurance = clamp(st.stats.endurance + 2);
    addEvent(`Ficaste fora do pódio no torneio ${rank.label} de ${sport.name}, mas ganhaste experiência.`, "neutral");
    showToast("Sem pódio desta vez. Continua a treinar!");
  }

  saveGame();
  renderGame();
  openSportDetailModal(sportId);
}

function signSportSponsorContract(sportId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const st = ensureSportsState();
  const rec = st.competitions[sportId] || { wins: 0, medals: 0 };
  const rank = getSportCompetitionRank(rec.wins);
  if (rank.sponsorMonthly <= 0) { showToast("Precisas de atingir pelo menos o escalão Regional (2 vitórias)."); return; }
  st.sponsors[sportId] = { label: `Patrocínio ${rank.label} (${sport.name})`, monthly: rank.sponsorMonthly };
  addEvent(`✍️ Assinaste contrato de patrocínio desportivo em ${sport.name}: +${money(rank.sponsorMonthly)}/mês!`, "positive");
  showToast(`Patrocínio ativo: +${money(rank.sponsorMonthly)}/mês!`);
  saveGame();
  renderGame();
  openSportDetailModal(sportId);
}

function subscribeToSportPlan(sportId, planId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const plan = sport.plans.find(p => p.id === planId);
  if (!plan) return;
  const st = ensureSportsState();

  if (plan.billing === "pack10") {
    if (game.player.bank < plan.cost) { showToast(`Precisas de ${money(plan.cost)}.`); return; }
    game.player.bank -= plan.cost;
    st.swimPackCredits += 10;
    addFinanceEvent(`Caderno 10 entradas piscina (${sport.name}): -${money(plan.cost)}.`);
    addEvent(`Compraste um caderno de 10 entradas para ${sport.name}! 🏊`, "positive");
    saveGame();
    renderGame();
    renderSportsSection();
    openSportDetailModal(sportId);
    showToast("+10 entradas na piscina!");
    return;
  }

  if (plan.billing !== "monthly") return;
  const existing = st.subscriptions[sportId];
  if (existing && existing.monthsRemaining > 0 && existing.planId !== planId) {
    showToast(`Tens contrato ativo com ${existing.monthsRemaining} meses de fidelização. Rescinde primeiro.`);
    return;
  }
  if (game.player.bank < plan.cost) {
    showToast(`Precisas de ${money(plan.cost)} para a primeira mensalidade.`);
    return;
  }

  game.player.bank -= plan.cost;
  st.subscriptions[sportId] = {
    planId: plan.id,
    planLabel: plan.label,
    monthlyCost: plan.cost,
    monthsRemaining: plan.fidelityMonths || 0,
    earlyCancelFeeRate: plan.earlyCancelFeeRate || 0
  };
  addFinanceEvent(`Inscrição ${sport.name} (${plan.label}): -${money(plan.cost)}.`);
  addEvent(`Subscreveste "${plan.label}" em ${sport.name}! ${sport.icon}`, "positive");
  saveGame();
  renderGame();
  renderSportsSection();
  openSportDetailModal(sportId);
  showToast(`Inscrito/a em ${sport.name}!`);
}

function cancelSportSubscription(sportId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const st = ensureSportsState();
  const sub = st.subscriptions[sportId];
  if (!sub) return;

  const fee = sub.monthsRemaining > 0
    ? Math.round(sub.monthlyCost * sub.monthsRemaining * (sub.earlyCancelFeeRate || 0.35))
    : 0;

  openConfirmModal({
    title: `${sport.icon} Cancelar ${sport.name}`,
    message: fee > 0
      ? `Ainda tens ${sub.monthsRemaining} meses de fidelização no contrato "${sub.planLabel}". A rescisão antecipada tem uma taxa de ${money(fee)}. Confirmas?`
      : `Cancelar a subscrição "${sub.planLabel}" sem custos?`,
    confirmText: fee > 0 ? `Rescindir (${money(fee)})` : "Cancelar Plano",
    confirmClass: "danger-btn",
    onConfirm: () => {
      if (fee > 0) {
        if (game.player.bank < fee) { showToast(`Precisas de ${money(fee)} para rescindir.`); return; }
        game.player.bank -= fee;
        addFinanceEvent(`Rescisão antecipada ${sport.name}: -${money(fee)}.`);
      }
      delete st.subscriptions[sportId];
      addEvent(`Cancelaste a subscrição de ${sport.name}.`, "neutral");
      saveGame();
      renderGame();
      renderSportsSection();
      showToast("Subscrição cancelada.");
    }
  });
}

function buySportEquipment(sportId, itemId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const item = (sport.equipment || []).find(i => i.id === itemId);
  if (!item) return;
  const st = ensureSportsState();
  if (st.equipment.includes(item.id)) return;
  if (game.player.bank < item.cost) { showToast(`Precisas de ${money(item.cost)}.`); return; }

  game.player.bank -= item.cost;
  st.equipment.push(item.id);
  addFinanceEvent(`Equipamento desportivo (${item.label}): -${money(item.cost)}.`);
  addEvent(`Compraste equipamento desportivo: ${item.label}!`, "positive");
  saveGame();
  renderGame();
  renderSportsSection();
  openSportDetailModal(sportId);
  showToast("Equipamento comprado!");
}

function doInteractiveSportSession(sportId, modeId) {
  const sport = getSportById(sportId);
  if (!sport || !game) return;
  const mode = (sport.sessions || []).find(m => m.id === modeId) || sport.sessions[0];
  if (!mode) return;
  const player = game.player;
  const st = ensureSportsState();

  if (player.prisonYears > 0) {
    if (st.sessionUsedThisPeriod.gym) { showToast("Já treinaste no pátio neste período."); return; }
    st.sessionUsedThisPeriod.gym = true;
    player.health = clamp(player.health + 4);
    player.happiness = clamp(player.happiness + 3);
    st.stats.fitness = clamp(st.stats.fitness + 3);
    st.stats.strength = clamp(st.stats.strength + 3);
    st.stats.sessionsTotal += 1;
    addEvent("Treinaste no pátio da prisão e mantiveste a forma física! 💪", "positive");
    saveGame();
    renderGame();
    renderSportsSection();
    showToast("Treino concluído! Saúde +4%");
    return;
  }

  if (st.sessionUsedThisPeriod[sportId]) {
    showToast("Já praticaste este desporto neste período.");
    return;
  }
  if (mode.minEndurance && st.stats.endurance < mode.minEndurance) {
    showToast(`Precisas de ${mode.minEndurance}% de resistência para esta prova (atual: ${Math.round(st.stats.endurance)}%).`);
    return;
  }

  const activeSub = st.subscriptions[sportId] || null;
  const hasOwnBike = st.equipment.includes("bike_urban") || st.equipment.includes("bike_road_pro");
  let cost = Number(mode.cost) || 0;
  let usedSwimCredit = false;

  if (!mode.isRace && !activeSub) {
    if (sportId === "swimming" && st.swimPackCredits > 0) {
      usedSwimCredit = true;
    } else if (sportId === "cycling" && hasOwnBike) {
      cost += 0;
    } else {
      const dropin = sport.plans.find(p => p.billing === "session");
      if (dropin) cost += dropin.cost;
    }
  }

  if (cost > 0 && player.bank < cost) {
    showToast(`Precisas de ${money(cost)} para esta sessão.`);
    return;
  }

  if (cost > 0) {
    player.bank -= cost;
    addFinanceEvent(`${sport.name} (${mode.label}): -${money(cost)}.`);
  }
  if (usedSwimCredit) {
    st.swimPackCredits = Math.max(0, st.swimPackCredits - 1);
  }

  const isPt = activeSub?.planId === "vip_pt";
  const hasGearBonus = (sportId === "running" && st.equipment.includes("run_shoes"))
    || (sportId === "crossfit" && st.equipment.includes("cf_grips"))
    || (sportId === "football_play" && st.equipment.includes("football_boots"))
    || (sportId === "boxing" && st.equipment.includes("boxing_gloves"))
    || (sportId === "cycling" && st.equipment.includes("bike_road_pro"));

  const stepScale = Math.max(0.55, Math.min(1.15, (getAdvanceMonths() / 12) + 0.35));
  const hGain = Math.max(2, Math.round((mode.health + (isPt ? 2 : 0)) * stepScale));
  const hapGain = Math.max(2, Math.round(mode.happiness * stepScale));
  const strGain = (mode.strength || 0) + (isPt ? 2 : 0) + (hasGearBonus ? 1 : 0);
  const endGain = (mode.endurance || 0) + (hasGearBonus ? 1 : 0);

  player.health = clamp(player.health + hGain);
  player.happiness = clamp(player.happiness + hapGain);
  st.stats.fitness = clamp(st.stats.fitness + 4 + (isPt ? 2 : 0));
  st.stats.strength = clamp(st.stats.strength + strGain);
  st.stats.endurance = clamp(st.stats.endurance + endGain);
  st.stats.sessionsTotal += 1;
  st.sessionUsedThisPeriod[sportId] = true;

  let story = `Concluíste "${mode.label}" em ${sport.name}! (Saúde +${hGain}%, Felicidade +${hapGain}%)`;
  if (sportId === "football_play") {
    st.matchesPlayed += 1;
    const scored = modeId === "attack" ? randomNumber(0, 3) : (Math.random() < 0.4 ? 1 : 0);
    story = scored > 0
      ? `Brilhaste no futebol (${mode.label}) com ${scored} ${scored === 1 ? "golo marcado" : "golos marcados"}! ⚽`
      : `Fizeste um jogo sólido em campo (${mode.label}) com ótima entreajuda! ⚽`;
  } else if (mode.isRace) {
    st.marathonsCompleted += 1;
    const wonPodium = (st.stats.endurance >= 55 && Math.random() < 0.45);
    story = wonPodium
      ? `🏆 Pódio alcançado em ${mode.label}! Terminaste entre os primeiros lugares!`
      : `🏅 Completaste ${mode.label} com sucesso e trouxeste medalha para casa!`;
    addLocalNews({
      category: "🏅 Desporto",
      tone: "positive",
      title: wonPodium
        ? `${player.name} ${player.surname} sobe ao pódio em ${mode.label} em ${player.city}!`
        : `Centenas de atletas participam em ${mode.label} nas ruas de ${player.city}.`
    });
  } else if (sportId === "boxing" && modeId === "amateur_bout") {
    st.matchesPlayed += 1;
    const won = Math.random() < (0.45 + (st.stats.strength / 220));
    story = won
      ? "🥊 Venceste o combate amador por pontos após 3 rounds intensos!"
      : "🥊 Deste tudo no ringue, mas perdeste por decisão dividida. Excelente experiência!";
  }

  // Risco realista de pequena lesão desportiva (reduzido por equipamento)
  const injChance = Math.max(0, (mode.injuryChance || 0) * (hasGearBonus ? 0.55 : 1));
  if (!player.illness && injChance > 0 && Math.random() < injChance) {
    player.illness = {
      name: "Entorse Desportiva",
      severity: "Baixa",
      cost: 120,
      healthImpact: 5,
      specialty: "orthopedics",
      symptom: "dor articular após esforço desportivo"
    };
    addEvent(`⚠️ Sofreste uma Entorse Desportiva durante ${sport.name}. Visita Ortopedia no Centro Médico.`, "negative");
  }

  addEvent(story, "positive");
  closeCustomModal();
  saveGame();
  renderGame();
  renderSportsSection();
  showToast(`Saúde +${hGain}% · Forma ${Math.round(st.stats.fitness)}%`);

  // Possibilidade de conhecer pessoas ou desafio social no ginásio/clube
  if (["gym", "crossfit", "football_play"].includes(sportId) && Math.random() < 0.42) {
    triggerVenueRandomEvent("gym");
  }
}

function processSportsPeriod(stepMonths = 12) {
  if (!game) return;
  const st = ensureSportsState();
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;

  st.sessionUsedThisPeriod = {};
  st.compUsedThisPeriod = {};
  let totalSubCost = 0;
  let totalSponsorIncome = 0;
  let activeCount = 0;

  Object.keys(st.subscriptions).forEach(sportId => {
    const sub = st.subscriptions[sportId];
    const sport = getSportById(sportId);
    if (!sub || !sport) return;

    const bill = Math.round((Number(sub.monthlyCost) || 0) * months);
    if (player.bank >= bill) {
      player.bank -= bill;
      totalSubCost += bill;
      activeCount += 1;
      if (sub.monthsRemaining > 0) {
        sub.monthsRemaining = Math.max(0, sub.monthsRemaining - months);
      }
      st.stats.fitness = clamp(st.stats.fitness + 2 * ratio);
      if (sub.planId === "vip_pt") {
        player.health = clamp(player.health + 2 * ratio);
        st.stats.strength = clamp(st.stats.strength + 2 * ratio);
      }
    } else {
      delete st.subscriptions[sportId];
      addEvent(`⚠️ A tua subscrição de ${sport.name} foi cancelada por falta de saldo.`, "negative");
    }
  });

  Object.values(st.sponsors || {}).forEach(sp => {
    if (sp && sp.monthly > 0) {
      const pay = Math.round(sp.monthly * months);
      player.bank += pay;
      totalSponsorIncome += pay;
    }
  });

  if (totalSubCost > 0) {
    addFinanceEvent(`Subscrições de desporto (${months}m): -${money(totalSubCost)}.`);
  }
  if (totalSponsorIncome > 0) {
    addFinanceEvent(`Patrocínios desportivos (${months}m): +${money(totalSponsorIncome)}.`);
  }
  if (activeCount === 0) {
    st.stats.fitness = clamp(st.stats.fitness - Math.round(4 * ratio), 20, 100);
  }
}

/* =========================================
   VIAGENS & FÉRIAS INTERATIVAS
========================================= */

function openVacationModal() {
  if (!game) return;
  const player = game.player;
  if (player.prisonMonths > 0 || player.prisonYears > 0) {
    showToast("Não podes viajar enquanto cumpres pena de prisão!");
    return;
  }
  if (player.didLifestyleActionThisYear) {
    showToast("Já fizeste férias neste período.");
    return;
  }
  const dests = typeof VACATION_DESTINATIONS !== "undefined" ? VACATION_DESTINATIONS : [];
  const lodgings = typeof VACATION_LODGING_TIERS !== "undefined" ? VACATION_LODGING_TIERS : [];
  const partner = (game.family || []).find(f => f.alive && ["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado"].includes(f.relation));
  const lovers = (game.family || []).filter(f => f.alive && f.relation === "Amante");
  const familyCount = (game.family || []).filter(f => f.alive && ["Mãe", "Pai", "Filho", "Filha", "Irmão/ã"].includes(f.relation)).length;

  const companions = [
    { id: "solo", label: "🧍 Sozinho/a", mult: 1.0, desc: "Liberdade total para descansar ao teu ritmo." }
  ];
  if (partner) {
    companions.push({ id: `partner_${partner.id}`, memberId: partner.id, label: `💑 Com ${partner.name} (${partner.relation})`, mult: 1.65, desc: "Fortalece muito a relação e o romance." });
  }
  if (familyCount > 0) {
    companions.push({ id: "family", label: "👨‍👩‍👧 Com Família", mult: 1.9, desc: "Cria memórias inesquecíveis com os teus familiares." });
  }
  lovers.forEach(lv => {
    companions.push({ id: `lover_${lv.id}`, memberId: lv.id, isSecretLover: true, label: `🔥 Em segredo com ${lv.name} (Amante)`, mult: 1.75, desc: "Escapadela secreta apaixonante — risco de seres descoberto!" });
  });

  const state = { destId: dests[0]?.id || "algarve", lodgingId: "hotel4", compId: companions[0].id };
  const modal = $("customModal");
  if (!modal) return;

  const renderModal = () => {
    const d = dests.find(x => x.id === state.destId) || dests[0];
    const l = lodgings.find(x => x.id === state.lodgingId) || lodgings[1] || lodgings[0];
    const c = companions.find(x => x.id === state.compId) || companions[0];
    const totalCost = Math.round((d?.baseCost || 300) * (l?.mult || 1) * (c?.mult || 1));

    modal.innerHTML = `
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="Agência de Viagens e Férias">
        <h3>✈️ Agência de Viagens & Férias</h3>
        <p class="muted" style="margin:4px 0 10px;">Escolhe destino, alojamento e companhia para a tua próxima escapadela.</p>

        <h4 style="margin:6px 0;">🌍 Destino</h4>
        <div class="country-chip-row" style="margin-bottom:8px;">
          ${dests.map(item => `
            <button type="button" class="country-chip${item.id === state.destId ? " active" : ""}" data-vac-dest="${item.id}">${item.icon} ${escapeHTML(item.name)}</button>
          `).join("")}
        </div>
        <small class="muted" style="display:block; margin-bottom:10px;">${d.icon} <strong>${escapeHTML(d.name)} (${escapeHTML(d.country)})</strong>: ${escapeHTML(d.desc)}</small>

        <h4 style="margin:8px 0 6px;">🏨 Alojamento</h4>
        <div class="re-sub-tabs" style="margin-bottom:8px; flex-wrap:wrap;">
          ${lodgings.map(item => `
            <button type="button" class="re-sub-btn${item.id === state.lodgingId ? " active" : ""}" data-vac-lodg="${item.id}">${escapeHTML(item.label)}</button>
          `).join("")}
        </div>

        <h4 style="margin:8px 0 6px;">👥 Companhia</h4>
        <div class="button-list" style="margin-bottom:10px;">
          ${companions.map(item => `
            <button type="button" class="secondary-btn full-width${item.id === state.compId ? " active-choice-btn" : ""}" style="text-align:left;" data-vac-comp="${item.id}">
              <strong>${escapeHTML(item.label)}</strong>
              <small style="display:block; font-weight:500; color:var(--text-muted);">${escapeHTML(item.desc)}</small>
            </button>
          `).join("")}
        </div>

        <div class="info-row"><span>Orçamento Total</span><strong>${money(totalCost)}</strong></div>
        <div class="modal-buttons">
          <button type="button" class="primary-btn full-width" id="confirmVacationBtn">✈️ Reservar & Viajar (${money(totalCost)})</button>
          <button type="button" class="secondary-btn full-width" onclick="closeCustomModal()">Fechar</button>
        </div>
      </div>
    `;

    modal.querySelectorAll("[data-vac-dest]").forEach(btn => { btn.onclick = () => { state.destId = btn.dataset.vacDest; renderModal(); }; });
    modal.querySelectorAll("[data-vac-lodg]").forEach(btn => { btn.onclick = () => { state.lodgingId = btn.dataset.vacLodg; renderModal(); }; });
    modal.querySelectorAll("[data-vac-comp]").forEach(btn => { btn.onclick = () => { state.compId = btn.dataset.vacComp; renderModal(); }; });
    const goBtn = $("confirmVacationBtn");
    if (goBtn) {
      goBtn.onclick = () => takeInteractiveVacation(d, l, c, totalCost);
    }
  };

  renderModal();
  modal.classList.remove("hidden");
}

function takeInteractiveVacation(dest, lodging, comp, totalCost) {
  const player = game.player;
  if (player.bank < totalCost) { showToast(`Precisas de ${money(totalCost)}.`); return; }
  player.bank -= totalCost;
  player.didLifestyleActionThisYear = true;
  player.lastVacationDest = dest.name;

  const hapGain = Math.min(35, (dest.happiness || 12) + (lodging.hapBonus || 0));
  player.happiness = clamp(player.happiness + hapGain);
  player.health = clamp(player.health + 4);
  if (dest.fame > 0 && typeof grantSocialFame === "function") grantSocialFame(dest.fame);
  addFinanceEvent(`Viagem a ${dest.name} (${lodging.label}): -${money(totalCost)}.`);

  if (comp.id === "family") {
    (game.family || []).filter(f => f.alive && ["Mãe", "Pai", "Filho", "Filha", "Irmão/ã"].includes(f.relation)).forEach(f => {
      f.relationship = clamp(f.relationship + 10);
    });
    addEvent(`${dest.icon} Fizeste umas férias incríveis em ${dest.name} (${lodging.label}) com a tua família!`, "positive");
  } else if (comp.memberId) {
    const person = findPersonById(comp.memberId);
    if (person) {
      person.relationship = clamp(person.relationship + 16);
      if (typeof person.romanticInterest === "number") person.romanticInterest = clamp(person.romanticInterest + 14);
      if (comp.isSecretLover) {
        addEvent(`🔥 Escapadela secreta a ${dest.name} com ${person.name} (${lodging.label})!`, "positive");
        const officialPartner = (game.family || []).find(f => f.alive && ["Esposa", "Marido", "Cônjuge", "Namorada", "Namorado"].includes(f.relation));
        const catchRisk = lodging.id === "private_villa" ? 0.10 : 0.28;
        if (officialPartner && Math.random() < catchRisk) {
          officialPartner.relationship = clamp(officialPartner.relationship - 45);
          player.happiness = clamp(player.happiness - 15);
          addEvent(`📸 Escândalo! ${officialPartner.name} descobriu fotos tuas em ${dest.name} com ${person.name}!`, "negative");
          addLocalNews({
            category: "📸 Sociedade",
            tone: "negative",
            title: `Paparazzi apanham ${player.name} ${player.surname} em viagem romântica secreta em ${dest.name}!`
          });
        }
      } else {
        addEvent(`${dest.icon} Férias românticas em ${dest.name} com ${person.name} (${lodging.label})!`, "positive");
      }
    }
  } else {
    addEvent(`${dest.icon} Viajaste a solo para ${dest.name} (${lodging.label}) e recarregaste energias!`, "positive");
  }

  closeCustomModal();
  saveGame();
  renderGame();
  showToast(`Férias em ${dest.name}! Felicidade +${hapGain}%`);
}

/* =========================================
   REDES SOCIAIS & FAMA (INSTASTAR)
========================================= */

function initSocialMediaState() {
  return {
    active: false,
    handle: "",
    followers: 0,
    fame: 0,
    postsCount: 0,
    verified: false,
    scandalActive: false,
    postedThisPeriod: false,
    sponsoredThisPeriod: false,
    recentPosts: []
  };
}

function ensureSocialMediaState() {
  if (!game) return initSocialMediaState();
  if (!game.socialMedia || typeof game.socialMedia !== "object") {
    game.socialMedia = initSocialMediaState();
  }
  game.socialMedia.followers = Math.max(0, Math.round(Number(game.socialMedia.followers) || 0));
  game.socialMedia.fame = clamp(Number(game.socialMedia.fame) || 0);
  game.socialMedia.recentPosts ??= [];
  return game.socialMedia;
}

function grantSocialFame(amount = 2) {
  const sm = ensureSocialMediaState();
  sm.fame = clamp(sm.fame + amount);
  if (sm.active) {
    sm.followers += Math.round(amount * (45 + sm.followers * 0.012));
    if (sm.followers >= 25000) sm.verified = true;
  }
}

function setSocialMediaOpen(isOpen) {
  const hub = $("activitiesHub");
  const content = $("socialMediaSectionContent");
  if (!hub || !content) return;
  hideAllActivitySubpages();
  if (isOpen) {
    hub.classList.add("hidden");
    content.classList.remove("hidden");
    renderSocialMediaSection();
  } else {
    content.classList.add("hidden");
    hub.classList.remove("hidden");
  }
}

function createSocialMediaAccount() {
  const player = game.player;
  if (player.age < 13) { showToast("Precisas de ter pelo menos 13 anos para criar conta."); return; }
  const sm = ensureSocialMediaState();
  const cleanName = `${player.name}${player.surname}`.toLowerCase().replace(/[^a-z0-9]/g, "") || "starplayer";
  sm.active = true;
  sm.handle = `@${cleanName}_${randomNumber(10, 99)}`;
  sm.followers = Math.max(sm.followers, randomNumber(45, 160));
  addEvent(`📱 Criaste o teu perfil público ${sm.handle} no InstaStar!`, "positive");
  showToast(`Conta ${sm.handle} criada!`);
  saveGame();
  renderGame();
  renderSocialMediaSection();
}

function publishSocialPost(postTypeId) {
  const sm = ensureSocialMediaState();
  if (!sm.active) return;
  if (sm.postedThisPeriod) { showToast("Já publicaste neste período."); return; }
  const postType = (SOCIAL_MEDIA_POST_TYPES || []).find(p => p.id === postTypeId);
  if (!postType) return;
  if (postType.requiresVehicle && !(game.vehicles || []).length) { showToast("Precisas de ter um carro ou mota na garagem."); return; }
  if (postType.requiresProperty && !(game.properties || []).length) { showToast("Precisas de ter pelo menos um imóvel próprio."); return; }

  sm.postedThisPeriod = true;
  sm.postsCount += 1;

  let mult = 1 + (sm.fame / 55) + Math.min(3.5, Math.sqrt(sm.followers) / 60);
  if (postType.id === "car_flex" && (game.vehicles || []).some(v => v.tier === "exotic")) mult *= 2.4;
  if (postType.id === "house_tour" && (game.properties || []).some(p => p.value >= 500000)) mult *= 2.1;
  if (postType.id === "travel" && game.player.lastVacationDest) mult *= 1.5;

  const isControversy = Math.random() < postType.controversyChance;
  const isViral = !isControversy && Math.random() < postType.viralChance;

  if (isControversy) {
    const loss = Math.round(sm.followers * (0.08 + Math.random() * 0.14));
    sm.followers = Math.max(0, sm.followers - loss);
    sm.fame = clamp(sm.fame - 6);
    sm.scandalActive = true;
    game.player.happiness = clamp(game.player.happiness - 10);
    sm.recentPosts.unshift({ text: `⚠️ Polémica após "${postType.label}" (-${loss.toLocaleString("pt-PT")} seg.)`, age: game.player.age });
    addEvent(`🔥 A tua publicação "${postType.label}" gerou uma onda de críticas (-${loss.toLocaleString("pt-PT")} seguidores)!`, "negative");
    addLocalNews({ category: "📱 Redes", tone: "negative", title: `${sm.handle} enfrenta polémica viral e perda de seguidores.` });
    showToast("Polémica nas redes!");
  } else {
    let gain = Math.round(randomNumber(postType.baseFollowers[0], postType.baseFollowers[1]) * mult);
    if (isViral) gain = Math.round(gain * (3.2 + Math.random() * 3.5));
    sm.followers += gain;
    sm.fame = clamp(sm.fame + (isViral ? 7 : 2));
    if (sm.followers >= 25000 && !sm.verified) {
      sm.verified = true;
      addEvent(`☑️ A tua conta ${sm.handle} foi verificada!`, "positive");
    }
    const labelTxt = isViral ? `🚀 VIRAL! "${postType.label}" (+${gain.toLocaleString("pt-PT")} seg.)` : `${postType.label} (+${gain.toLocaleString("pt-PT")} seg.)`;
    sm.recentPosts.unshift({ text: labelTxt, age: game.player.age });
    addEvent(`📱 ${labelTxt}`, "positive");
    showToast(isViral ? `🚀 Viral! +${gain.toLocaleString("pt-PT")} seguidores!` : `+${gain.toLocaleString("pt-PT")} seguidores`);
  }

  sm.recentPosts = sm.recentPosts.slice(0, 8);
  saveGame();
  renderGame();
  renderSocialMediaSection();
}

function acceptSocialSponsor(sponsorId) {
  const sm = ensureSocialMediaState();
  if (!sm.active) return;
  if (sm.scandalActive) { showToast("Resolve a polémica ativa (pedido de desculpas) antes de fechar patrocínios."); return; }
  if (sm.sponsoredThisPeriod) { showToast("Já fizeste uma campanha patrocinada neste período."); return; }
  const sp = (SOCIAL_MEDIA_SPONSORS || []).find(x => x.id === sponsorId);
  if (!sp) return;
  if (sm.followers < sp.minFollowers) { showToast(`Precisas de ${sp.minFollowers.toLocaleString("pt-PT")} seguidores.`); return; }

  sm.sponsoredThisPeriod = true;
  game.player.bank += sp.payout;
  sm.fame = clamp(sm.fame + sp.fameGain);
  addFinanceEvent(`Patrocínio InstaStar (${sp.name}): +${money(sp.payout)}.`);
  addEvent(`🤝 Campanha paga com "${sp.name}" no InstaStar: +${money(sp.payout)}!`, "positive");
  showToast(`Recebeste ${money(sp.payout)}!`);
  saveGame();
  renderGame();
  renderSocialMediaSection();
}

function apologizeForScandal() {
  const sm = ensureSocialMediaState();
  if (!sm.scandalActive) return;
  sm.scandalActive = false;
  sm.fame = clamp(sm.fame + 3);
  addEvent(`🎙️ Publicaste um pedido de desculpas sincero em ${sm.handle}. A polémica acalmou.`, "neutral");
  showToast("Polémica resolvida!");
  saveGame();
  renderGame();
  renderSocialMediaSection();
}

function processSocialMediaPeriod(stepMonths = 12) {
  if (!game) return;
  const sm = ensureSocialMediaState();
  const ratio = Math.max(1, Number(stepMonths) || 12) / 12;
  sm.postedThisPeriod = false;
  sm.sponsoredThisPeriod = false;
  if (!sm.active) return;

  if (sm.followers >= 5000 && !sm.scandalActive) {
    const adRev = Math.round((sm.followers / 1000) * 14 * ratio);
    if (adRev >= 10) {
      game.player.bank += adRev;
      addFinanceEvent(`Monetização InstaStar (${stepMonths}m): +${money(adRev)}.`);
    }
  }
  const drift = sm.scandalActive ? -Math.round(sm.followers * 0.04 * ratio) : Math.round((sm.fame * 8 + sm.followers * 0.025) * ratio);
  sm.followers = Math.max(0, sm.followers + drift);
}

function renderSocialMediaSection() {
  const container = $("socialMediaContainer");
  if (!container || !game) return;
  const sm = ensureSocialMediaState();

  if (!sm.active) {
    container.innerHTML = `
      <div class="panel">
        <h3>📱 InstaStar · Redes Sociais & Fama</h3>
        <p class="muted" style="margin: 6px 0 12px;">Cria o teu perfil público, partilha carros exóticos, casas, treinos e viagens, ganha seguidores e fecha patrocínios pagos com marcas!</p>
        <button type="button" class="primary-btn full-width" onclick="createSocialMediaAccount()">✨ Criar Conta Pública (13+)</button>
      </div>
    `;
    return;
  }

  let html = `
    <div class="panel" style="margin-bottom: 12px;">
      <div style="display:flex; justify-content:space-between; align-items:center;">
        <h3 style="margin:0;">${escapeHTML(sm.handle)} ${sm.verified ? "☑️" : ""}</h3>
        <small class="muted">${sm.postsCount} publicações</small>
      </div>
      <div class="info-row" style="margin-top:8px;"><span>Seguidores</span><strong>${sm.followers.toLocaleString("pt-PT")}</strong></div>
      <div class="info-row"><span>Fama Pública</span><strong>${Math.round(sm.fame)}%</strong></div>
      ${sm.scandalActive ? `
        <div class="event-item negative" style="margin-top:8px;">🔥 Estás no meio de uma polémica pública! Os patrocínios estão suspensos.</div>
        <button type="button" class="secondary-btn full-width" style="margin-top:8px;" onclick="apologizeForScandal()">🎙️ Publicar Pedido de Desculpas</button>
      ` : ""}
    </div>

    <div class="panel" style="margin-bottom: 12px;">
      <h3>📸 Publicar Conteúdo ${sm.postedThisPeriod ? "(Já publicaste neste período)" : ""}</h3>
      <div class="button-list" style="margin-top:8px;">
        ${(SOCIAL_MEDIA_POST_TYPES || []).map(pt => `
          <button type="button" class="secondary-btn full-width" style="text-align:left;" ${sm.postedThisPeriod ? "disabled" : ""} onclick="publishSocialPost('${pt.id}')">
            <strong>${escapeHTML(pt.label)}</strong>
            <small style="display:block; font-weight:500; color:var(--text-muted);">${escapeHTML(pt.desc)}</small>
          </button>
        `).join("")}
      </div>
    </div>

    <div class="panel" style="margin-bottom: 12px;">
      <h3>🤝 Patrocínios & Marcas</h3>
      <div class="button-list" style="margin-top:8px;">
        ${(SOCIAL_MEDIA_SPONSORS || []).map(sp => {
          const unlocked = sm.followers >= sp.minFollowers;
          return `
            <div class="sport-plan-card">
              <div style="flex:1; min-width:0;">
                <strong style="display:block; font-size:0.86rem;">${escapeHTML(sp.name)} · +${money(sp.payout)}</strong>
                <small class="muted">Mín. ${sp.minFollowers.toLocaleString("pt-PT")} seg. · ${escapeHTML(sp.desc)}</small>
              </div>
              <button type="button" class="small-btn" ${!unlocked || sm.sponsoredThisPeriod || sm.scandalActive ? "disabled" : ""} onclick="acceptSocialSponsor('${sp.id}')">${unlocked ? "Aceitar" : "🔒"}</button>
            </div>
          `;
        }).join("")}
      </div>
    </div>
  `;

  if (sm.recentPosts.length > 0) {
    html += `<div class="panel"><h3>🗞️ Feed Recente</h3><div class="events-list" style="margin-top:6px;">`;
    sm.recentPosts.forEach(p => {
      html += `<div class="event-item">${escapeHTML(p.text)}<small>Idade: ${p.age}</small></div>`;
    });
    html += `</div></div>`;
  }

  container.innerHTML = html;
}

/* =========================================
   ANIMAIS DE ESTIMAÇÃO
========================================= */

function ensurePetsState() {
  if (!game) return [];
  if (!Array.isArray(game.pets)) game.pets = [];
  return game.pets;
}

function setPetsOpen(isOpen) {
  const hub = $("activitiesHub");
  const content = $("petsSectionContent");
  if (!hub || !content) return;
  hideAllActivitySubpages();
  if (isOpen) {
    hub.classList.add("hidden");
    content.classList.remove("hidden");
    renderPetsSection();
  } else {
    content.classList.add("hidden");
    hub.classList.remove("hidden");
  }
}

function adoptOrBuyPet(catalogId) {
  const tpl = (PETS_CATALOG || []).find(p => p.id === catalogId);
  if (!tpl || !game) return;
  const player = game.player;
  if (player.age < 10) { showToast("Disponível a partir dos 10 anos."); return; }
  const pets = ensurePetsState();
  if (pets.length >= 4) { showToast("Já tens 4 animais de estimação (limite máximo)."); return; }
  if (player.bank < tpl.price) { showToast(`Precisas de ${money(tpl.price)}.`); return; }

  const defaultNames = ["Max", "Luna", "Boby", "Mia", "Thor", "Kika", "Simba", "Nala", "Rex", "Bolinhas", "Zeus", "Pipoca"];
  player.bank -= tpl.price;
  const petName = randomFrom(defaultNames);
  pets.push({
    id: createId("pet"),
    catalogId: tpl.id,
    name: petName,
    species: tpl.species,
    breed: tpl.breed,
    icon: tpl.icon,
    age: 0,
    ageMonths: 0,
    maxAge: tpl.maxAge,
    health: 95,
    happiness: 90,
    monthlyCost: tpl.monthlyCost,
    vaccinated: true,
    interactedThisPeriod: false
  });
  player.happiness = clamp(player.happiness + tpl.hapBonus);
  addFinanceEvent(`${tpl.source === "Abrigo" ? "Adoção" : "Compra"} de animal (${tpl.breed}): -${money(tpl.price)}.`);
  addEvent(`${tpl.icon} ${tpl.source === "Abrigo" ? "Adotaste" : "Compraste"} um/a ${tpl.breed} chamado/a ${petName}!`, "positive");
  showToast(`${petName} juntou-se à família!`);
  saveGame();
  renderGame();
  renderPetsSection();
}

function interactWithPet(petId, action) {
  const pets = ensurePetsState();
  const pet = pets.find(p => p.id === petId);
  if (!pet) return;
  if (action === "vet") {
    const cost = 65;
    if (game.player.bank < cost) { showToast(`Consulta veterinária custa ${money(cost)}.`); return; }
    game.player.bank -= cost;
    pet.health = 100;
    pet.vaccinated = true;
    addFinanceEvent(`Veterinário (${pet.name}): -${money(cost)}.`);
    addEvent(`🩺 Levaste ${pet.name} ao veterinário. Saúde restaurada para 100%!`, "positive");
    showToast(`${pet.name} saudável!`);
  } else {
    if (pet.interactedThisPeriod) { showToast(`Já brincaste com ${pet.name} neste período.`); return; }
    pet.interactedThisPeriod = true;
    pet.happiness = clamp(pet.happiness + 18);
    game.player.happiness = clamp(game.player.happiness + 5);
    addEvent(`${pet.icon} Passeaste e brincaste com ${pet.name}!`, "positive");
    showToast(`Felicidade +5% com ${pet.name}!`);
  }
  saveGame();
  renderGame();
  renderPetsSection();
}

function processPetsPeriod(stepMonths = 12) {
  if (!game) return;
  const pets = ensurePetsState();
  if (!pets.length) return;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  let totalCost = 0;

  const survivors = [];
  pets.forEach(pet => {
    pet.interactedThisPeriod = false;
    pet.ageMonths = (Number(pet.ageMonths) || (pet.age || 0) * 12) + months;
    pet.age = Math.floor(pet.ageMonths / 12);
    totalCost += Math.round((pet.monthlyCost || 30) * months);
    pet.happiness = clamp((pet.happiness ?? 80) - Math.round(6 * ratio), 20, 100);
    if (pet.age >= pet.maxAge * 0.75) {
      pet.health = clamp((pet.health ?? 80) - Math.round(randomNumber(8, 16) * ratio), 0, 100);
    } else if (Math.random() < 0.12 * ratio) {
      pet.health = clamp((pet.health ?? 90) - 18, 10, 100);
      addEvent(`🩺 ${pet.name} (${pet.breed}) adoeceu e precisa de ir ao veterinário.`, "negative");
    }

    if (pet.age >= pet.maxAge || pet.health <= 0) {
      game.player.happiness = clamp(game.player.happiness - 14);
      addEvent(`🕯️ O teu querido ${pet.breed} ${pet.name} faleceu de velhice aos ${pet.age} anos.`, "negative");
    } else {
      game.player.happiness = clamp(game.player.happiness + 2 * ratio);
      survivors.push(pet);
    }
  });

  game.pets = survivors;
  if (totalCost > 0) {
    game.player.bank -= totalCost;
    addFinanceEvent(`Alimentação e cuidados de animais (${months}m): -${money(totalCost)}.`);
  }
}

function renderPetsSection() {
  const container = $("petsContainer");
  if (!container || !game) return;
  const pets = ensurePetsState();

  let html = "";
  if (pets.length > 0) {
    html += `<div class="panel" style="margin-bottom:12px;"><h3>🐾 Os Teus Animais (${pets.length}/4)</h3><div class="button-list" style="margin-top:8px;">`;
    pets.forEach(pet => {
      html += `
        <div class="person-card" style="flex-direction:column; align-items:stretch; gap:8px;">
          <div>
            <strong>${pet.icon} ${escapeHTML(pet.name)} · ${escapeHTML(pet.breed)}</strong>
            <small style="display:block;">Idade: ${pet.age} anos · Saúde: ${Math.round(pet.health)}% · Felicidade: ${Math.round(pet.happiness)}% · ${money(pet.monthlyCost)}/mês</small>
          </div>
          <div style="display:flex; gap:6px;">
            <button type="button" class="small-btn" style="flex:1;" ${pet.interactedThisPeriod ? "disabled" : ""} onclick="interactWithPet('${pet.id}', 'play')">🎾 Passear / Brincar</button>
            <button type="button" class="small-btn" style="flex:1;" onclick="interactWithPet('${pet.id}', 'vet')">🩺 Veterinário (65 €)</button>
          </div>
        </div>
      `;
    });
    html += `</div></div>`;
  }

  html += `<div class="panel"><h3>🏠 Abrigo & Criadores</h3><p class="muted" style="margin:4px 0 10px;">Adota num abrigo ou escolhe uma raça. Todos têm alimentação mensal e consultas veterinárias.</p><div class="button-list">`;
  (PETS_CATALOG || []).forEach(p => {
    html += `
      <div class="sport-plan-card">
        <div style="flex:1; min-width:0;">
          <strong style="display:block; font-size:0.88rem;">${p.icon} ${escapeHTML(p.breed)} · ${escapeHTML(p.source)}</strong>
          <small class="muted">${escapeHTML(p.desc)} · ${money(p.monthlyCost)}/mês</small>
        </div>
        <button type="button" class="small-btn" onclick="adoptOrBuyPet('${p.id}')">${money(p.price)}</button>
      </div>
    `;
  });
  html += `</div></div>`;
  container.innerHTML = html;
}

/* =========================================
   SUBMUNDO, ADVOGADOS & PRISÃO INTERATIVA
========================================= */

function openCrimeHubModal() {
  if (!game) return;
  const player = game.player;
  if (player.prisonMonths > 0 || player.prisonYears > 0) {
    openPrisonHubModal();
    return;
  }
  const modal = $("customModal");
  if (!modal) return;
  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Submundo e Crime">
      <h3>🕶️ Submundo & Operações de Risco</h3>
      <p class="muted" style="margin:4px 0 10px;">Escolhe o tipo de crime. Se fores apanhado/a, vais a tribunal e podes contratar advogado ou pagar fiança.</p>
      <div class="button-list">
        ${(CRIMES_CATALOG || []).map(c => {
          const locked = player.age < c.minAge;
          return `
            <button type="button" class="secondary-btn full-width" style="text-align:left;" ${locked || player.didLifestyleActionThisYear ? "disabled" : ""} onclick="attemptCrime('${c.id}')">
              <strong>${escapeHTML(c.label)} · Risco ${escapeHTML(c.severity)}</strong>
              <small style="display:block; font-weight:500; color:var(--text-muted);">Lucro: ${money(c.lootMin)}–${money(c.lootMax)} · Pena: ${c.prisonMin}–${c.prisonMax}a${locked ? ` · (${c.minAge}+)` : ""}</small>
            </button>
          `;
        }).join("")}
      </div>
      <button type="button" class="secondary-btn full-width" style="margin-top:12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function attemptCrime(crimeId) {
  const player = game.player;
  const c = (CRIMES_CATALOG || []).find(x => x.id === crimeId);
  if (!c || player.didLifestyleActionThisYear) return;
  player.didLifestyleActionThisYear = true;

  if (Math.random() < c.successChance) {
    const loot = randomNumber(c.lootMin, c.lootMax);
    player.bank += loot;
    player.happiness = clamp(player.happiness + 6);
    addFinanceEvent(`Operação ilícita (${c.label}): +${money(loot)}.`);
    addEvent(`🕶️ ${c.label} correu sem rasto! Lucraste ${money(loot)}.`, "positive");
    closeCustomModal();
    saveGame();
    renderGame();
    showToast(`Ganhaste ${money(loot)}!`);
  } else {
    openTrialModal(c);
  }
}

function openTrialModal(crime) {
  const modal = $("customModal");
  if (!modal) return;
  const fine = randomNumber(crime.fineMin, crime.fineMax);
  const years = Math.max(0, randomNumber(crime.prisonMin, crime.prisonMax));

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Tribunal Criminal">
      <h3>⚖️ Detido/a — Julgamento em Tribunal</h3>
      <p class="muted" style="margin:6px 0 10px;">A polícia apanhou-te em flagrante por <strong>${escapeHTML(crime.label)}</strong>! Risco de <strong>${years > 0 ? `${years} ano(s) de prisão` : "multa pesada"}</strong> e coima de ${money(fine)}.</p>
      <h4 style="margin:8px 0 6px;">👨‍⚖️ Escolhe a tua Defesa</h4>
      <div class="button-list">
        ${(LAWYER_TIERS || []).map(l => `
          <button type="button" class="secondary-btn full-width" style="text-align:left;" onclick="resolveCourtTrial('${crime.id}', '${l.id}', ${fine}, ${years}, false)">
            <strong>${escapeHTML(l.label)} ${l.cost > 0 ? `· ${money(l.cost)}` : ""}</strong>
            <small style="display:block; font-weight:500; color:var(--text-muted);">${escapeHTML(l.desc)}</small>
          </button>
        `).join("")}
        ${crime.bail > 0 ? `
          <button type="button" class="primary-btn full-width" onclick="resolveCourtTrial('${crime.id}', 'public', ${fine}, ${years}, true)">
            💸 Pagar Fiança Imediata (${money(crime.bail)}) — Evita Prisão
          </button>
        ` : ""}
      </div>
    </div>
  `;
  modal.classList.remove("hidden");
}

function resolveCourtTrial(crimeId, lawyerId, fine, rawYears, payBail) {
  const player = game.player;
  const crime = (CRIMES_CATALOG || []).find(x => x.id === crimeId);
  const lawyer = (LAWYER_TIERS || []).find(l => l.id === lawyerId) || LAWYER_TIERS[0];
  if (!crime) return;

  if (payBail) {
    if (player.bank < crime.bail) { showToast(`Sem saldo para a fiança (${money(crime.bail)}).`); return; }
    player.bank -= crime.bail;
    player.criminalRecord = true;
    player.cleanYears = 0;
    addFinanceEvent(`Fiança judicial (${crime.label}): -${money(crime.bail)}.`);
    addEvent(`💸 Pagaste ${money(crime.bail)} de fiança e evitaste a cadeia!`, "neutral");
    closeCustomModal();
    saveGame();
    renderGame();
    showToast("Liberdade sob fiança!");
    return;
  }

  if (lawyer.cost > 0) {
    if (player.bank < lawyer.cost) { showToast(`Sem saldo para ${lawyer.label} (${money(lawyer.cost)}).`); return; }
    player.bank -= lawyer.cost;
    addFinanceEvent(`Honorários (${lawyer.label}): -${money(lawyer.cost)}.`);
  }

  if (Math.random() < lawyer.acquitBonus) {
    addEvent(`⚖️ Absolvição! ${lawyer.label} derrubou a acusação de ${crime.label}!`, "positive");
    closeCustomModal();
    saveGame();
    renderGame();
    showToast("Absolvido/a em tribunal!");
    return;
  }

  const finalYears = rawYears > 0 ? Math.max(1, Math.round(rawYears * (1 - lawyer.sentenceCut))) : 0;
  player.bank -= fine;
  player.criminalRecord = true;
  player.cleanYears = 0;
  addFinanceEvent(`Multa judicial: -${money(fine)}.`);

  if (finalYears > 0 && player.age >= 18) {
    player.prisonYears = finalYears;
    player.prisonMonths = finalYears * 12;
    player.prisonTotalMonths = finalYears * 12;
    player.prisonBehavior = 55;
    if (player.job && !player.retired) { player.job = ""; player.salary = 0; }
    player.health = clamp(player.health - 6);
    player.happiness = clamp(player.happiness - 18);
    addEvent(`⚖️ Condenação: ${finalYears} ano(s) de prisão + multa de ${money(fine)} por ${crime.label}.`, "negative");
    addLocalNews({ category: "🚨 Polícia", tone: "negative", title: `Tribunal condena ${player.name} ${player.surname} a ${finalYears} ano(s) de prisão.` });
  } else {
    player.happiness = clamp(player.happiness - 8);
    addEvent(`⚖️ Pena suspensa + multa de ${money(fine)} por ${crime.label}.`, "negative");
  }

  closeCustomModal();
  saveGame();
  renderGame();
}

function openPrisonHubModal() {
  const player = game.player;
  const pMonths = Number(player.prisonMonths) || 0;
  if (pMonths <= 0) { showToast("Não estás preso/a."); return; }
  const totalM = Number(player.prisonTotalMonths) || pMonths;
  const servedRatio = totalM > 0 ? (totalM - pMonths) / totalM : 0;
  const behavior = clamp(Number(player.prisonBehavior ?? 55));
  const used = Boolean(player.didPrisonActivityThisPeriod);
  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Vida na Prisão">
      <h3>🔒 Estabelecimento Prisional</h3>
      <div class="info-row"><span>Pena Restante</span><strong>${pMonths} meses</strong></div>
      <div class="info-row"><span>Bom Comportamento</span><strong>${Math.round(behavior)}%</strong></div>
      <p class="muted" style="margin:6px 0 10px;">Gere o teu tempo na prisão — bom comportamento permite pedir liberdade condicional após metade da pena.</p>
      <div class="button-list">
        <button type="button" class="secondary-btn full-width" ${used ? "disabled" : ""} onclick="doPrisonActivity('yard')">💪 Treinar no Pátio (+Saúde & Forma)</button>
        <button type="button" class="secondary-btn full-width" ${used ? "disabled" : ""} onclick="doPrisonActivity('workshop')">🔨 Trabalhar na Oficina (+120 € & Comportamento)</button>
        <button type="button" class="secondary-btn full-width" ${used ? "disabled" : ""} onclick="doPrisonActivity('library')">📚 Estudar na Biblioteca (+Comportamento & Felicidade)</button>
        <button type="button" class="primary-btn full-width" ${used || servedRatio < 0.45 ? "disabled" : ""} onclick="doPrisonActivity('parole')">🕊️ Pedir Liberdade Condicional ${servedRatio < 0.45 ? "(Após 50% da pena)" : ""}</button>
        <button type="button" class="danger-btn full-width" ${used ? "disabled" : ""} onclick="doPrisonActivity('escape')">🏃 Tentar Fuga da Prisão (Risco Extremo)</button>
      </div>
      <button type="button" class="secondary-btn full-width" style="margin-top:12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function doPrisonActivity(action) {
  const player = game.player;
  if (!(player.prisonMonths > 0) || player.didPrisonActivityThisPeriod) return;
  player.didPrisonActivityThisPeriod = true;
  player.prisonBehavior = clamp(Number(player.prisonBehavior ?? 55));

  if (action === "yard") {
    player.health = clamp(player.health + 6);
    player.happiness = clamp(player.happiness + 4);
    addEvent("💪 Treinaste no pátio da prisão e mantiveste a forma.", "positive");
  } else if (action === "workshop") {
    player.bank += 120;
    player.prisonBehavior = clamp(player.prisonBehavior + 10);
    addFinanceEvent("Trabalho prisional: +120 €.");
    addEvent("🔨 Trabalhaste na oficina da prisão (+120 € e bom comportamento).", "positive");
  } else if (action === "library") {
    player.happiness = clamp(player.happiness + 6);
    player.prisonBehavior = clamp(player.prisonBehavior + 12);
    addEvent("📚 Passaste o período na biblioteca da prisão a ler e estudar.", "positive");
  } else if (action === "parole") {
    const chance = clamp((player.prisonBehavior - 35) / 80, 0.15, 0.85);
    if (Math.random() < chance) {
      player.prisonMonths = 0;
      player.prisonYears = 0;
      addEvent("🕊️ O juiz concedeu-te liberdade condicional por bom comportamento!", "positive");
      showToast("Libertado/a em condicional!");
    } else {
      addEvent("⚖️ O teu pedido de liberdade condicional foi recusado.", "negative");
      showToast("Pedido recusado.");
    }
  } else if (action === "escape") {
    if (Math.random() < 0.22) {
      player.prisonMonths = 0;
      player.prisonYears = 0;
      addEvent("🏃 Conseguiste fugir da prisão! Agora vives com cadastro ativo.", "positive");
      addLocalNews({ category: "🚨 Polícia", tone: "negative", title: `Fuga cinematográfica! ${player.name} ${player.surname} escapa do estabelecimento prisional!` });
      showToast("Fuga bem-sucedida!");
    } else {
      player.prisonMonths += 24;
      player.prisonYears = Math.ceil(player.prisonMonths / 12);
      player.prisonBehavior = clamp(player.prisonBehavior - 35);
      addEvent("🚨 Foste apanhado/a na tentativa de fuga! +2 anos adicionados à pena.", "negative");
      showToast("Apanhado/a! +2 anos de pena.");
    }
  }

  closeCustomModal();
  saveGame();
  renderGame();
}

/* =========================================
   TESTAMENTO & HERANÇA
========================================= */

function ensureWillState() {
  if (!game) return { mode: "equal", favChildId: null };
  game.will ??= { mode: "equal", favChildId: null };
  return game.will;
}

function computeHeirInheritanceShare(childId) {
  const livingChildren = (game.family || []).filter(f => f.alive && (f.relation === "Filho" || f.relation === "Filha"));
  const netWealth = Math.max(0, getTotalWealth());
  const will = ensureWillState();
  if (will.mode === "charity") return 0;
  if (will.mode === "single" && will.favChildId) {
    return childId === will.favChildId ? netWealth : 0;
  }
  const basePool = will.mode === "spouse_half" ? Math.round(netWealth * 0.5) : netWealth;
  return livingChildren.length > 0 ? Math.round(basePool / livingChildren.length) : basePool;
}

function openWillModal() {
  if (!game) return;
  const will = ensureWillState();
  const children = (game.family || []).filter(f => f.alive && (f.relation === "Filho" || f.relation === "Filha"));
  const modal = $("customModal");
  if (!modal) return;

  modal.innerHTML = `
    <div class="modal-card" role="dialog" aria-modal="true" aria-label="Testamento e Herança">
      <h3>📜 Testamento & Partilha de Herança</h3>
      <p class="muted" style="margin:4px 0 10px;">Património atual estimável: <strong>${money(Math.max(0, getTotalWealth()))}</strong>. Define como será distribuído aos teus herdeiros.</p>
      <div class="button-list">
        <button type="button" class="secondary-btn full-width${will.mode === "equal" ? " active-choice-btn" : ""}" style="text-align:left;" onclick="saveWillSettings('equal', null)">
          <strong>⚖️ Dividir igualmente pelos filhos (${children.length})</strong>
          <small style="display:block; font-weight:500; color:var(--text-muted);">Cada filho recebe uma parte justa do teu património.</small>
        </button>
        <button type="button" class="secondary-btn full-width${will.mode === "spouse_half" ? " active-choice-btn" : ""}" style="text-align:left;" onclick="saveWillSettings('spouse_half', null)">
          <strong>💍 50% para o Cônjuge + 50% para os Filhos</strong>
          <small style="display:block; font-weight:500; color:var(--text-muted);">Protege o teu cônjuge e divide o restante pelos filhos.</small>
        </button>
        ${children.map(c => `
          <button type="button" class="secondary-btn full-width${will.mode === "single" && will.favChildId === c.id ? " active-choice-btn" : ""}" style="text-align:left;" onclick="saveWillSettings('single', '${c.id}')">
            <strong>👑 Deixar 100% a ${escapeHTML(c.name)} ${escapeHTML(c.surname || game.player.surname)}</strong>
            <small style="display:block; font-weight:500; color:var(--text-muted);">Herdeiro/a único/a de toda a fortuna familiar.</small>
          </button>
        `).join("")}
        <button type="button" class="secondary-btn full-width${will.mode === "charity" ? " active-choice-btn" : ""}" style="text-align:left;" onclick="saveWillSettings('charity', null)">
          <strong>🌍 Doar 100% para Caridade</strong>
          <small style="display:block; font-weight:500; color:var(--text-muted);">Os filhos começam do zero mas o teu nome fica na história.</small>
        </button>
      </div>
      <button type="button" class="secondary-btn full-width" style="margin-top:12px;" onclick="closeCustomModal()">Fechar</button>
    </div>
  `;
  modal.classList.remove("hidden");
}

function saveWillSettings(mode, favChildId) {
  const will = ensureWillState();
  will.mode = mode;
  will.favChildId = favChildId || null;
  addEvent("📜 Atualizaste o teu testamento no notário.", "neutral");
  showToast("Testamento atualizado!");
  saveGame();
  openWillModal();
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
  const share = typeof computeHeirInheritanceShare === "function"
    ? computeHeirInheritanceShare(heir.id)
    : Math.max(0, getTotalWealth());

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

  const heirUsesNpcAvatar = !heir.avatarCustom
    || heir.avatarCustom.npcExclusive
    || String(heir.avatarCustom.portraitId || "").startsWith("npc_");
  let nextAvatar = heirUsesNpcAvatar
    ? createDefaultAvatarCustom(heir.sex, 1)
    : { ...heir.avatarCustom, enabled: true };
  if (heirUsesNpcAvatar && typeof getPortraitListForSex === "function") {
    const playerCatalog = getPortraitListForSex(heir.sex);
    const desiredSkin = typeof normalizePortraitSkinTone === "function"
      ? normalizePortraitSkinTone(heir.avatarCustom?.skinTone)
      : heir.avatarCustom?.skinTone;
    const matches = playerCatalog
      .map((item, idx) => ({ item, num: idx + 1 }))
      .filter(x => x.item.skinTone === desiredSkin);
    const picked = matches.length > 0 ? randomFrom(matches).num : randomNumber(1, Math.max(1, playerCatalog.length));
    nextAvatar = createDefaultAvatarCustom(heir.sex, picked);
  }

  const nextPlayer = {
    id: createId("player"),
    name: heir.name,
    surname: heir.surname || deceased.surname,
    sex: heir.sex,
    orientation: "Heterossexual",
    country: heir.country || deceased.country,
    city: heir.city || deceased.city,
    originCountry: heir.country || deceased.country,
    originCity: heir.city || deceased.city,
    avatarCustom: nextAvatar,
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
    prisonMonths: 0,
    criminalRecord: false,
    cleanYears: 0,
    jackpotWon: false,
    maxAge: randomNumber(80, 108)
  };

  game = {
    player: nextPlayer,
    family: updatedFamily,
    socialPeople: [],
    schoolRoster: [],
    schoolRosterKey: "",
    schoolRosterYear: game.year,
    workRoster: [],
    workRosterKey: "",
    workRosterYear: game.year,
    events: [],
    financeHistory: [],
    localNews: game.localNews || [],
    properties: [],
    landPlots: [],
    intlRealEstateListings: {},
    landMarket: {},
    realEstateUi: null,
    marketListings: [],
    businesses: [],
    businessMarket: typeof generateBusinessMarket === "function" ? generateBusinessMarket() : [],
    vehicles: [],
    vehicleMarket: null,
    vehicleUi: { tab: "new_cars" },
    investments: typeof initInvestmentsState === "function" ? initInvestmentsState() : null,
    sports: typeof initSportsState === "function" ? initSportsState() : null,
    socialMedia: typeof initSocialMediaState === "function" ? initSocialMediaState() : null,
    pets: [],
    will: { mode: "equal", favChildId: null },
    worldMarketEvent: null,
    generation: (game.generation || 1) + 1,
    year: game.year,
    month: 0,
    salaryPaidMonthsThisYear: 0,
    advanceMonths: getAdvanceMonths(),
    started: true
  };

  initializeEducation(nextPlayer);
  ensureSchoolRoster();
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
      heirsList.innerHTML = livingChildren.map(c => {
        const heirShare = typeof computeHeirInheritanceShare === "function"
          ? computeHeirInheritanceShare(c.id)
          : Math.round(Math.max(0, getTotalWealth()) / livingChildren.length);
        return `
        <button type="button" class="menu-row" style="border: 1px solid var(--border-color); border-radius: 12px;" onclick="continueLegacyAsChild('${c.id}')">
          <div class="person-avatar">${renderAvatarImgHTML(c, false, c.name)}</div>
          <span class="menu-row-text">
            <strong>${escapeHTML(c.name)} ${escapeHTML(c.surname || player.surname)}</strong>
            <small>${escapeHTML(c.relation)} · ${c.age} anos · Herança (Testamento): ${money(heirShare)}</small>
          </span>
          <span class="menu-chevron">›</span>
        </button>
      `;
      }).join("");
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

function processPeriodStep(stepMonths = 12) {
  const player = game.player;
  const months = Math.max(1, Number(stepMonths) || 12);
  const ratio = months / 12;
  const notices = [];

  // Reajuste de cooldowns interativos por período (1m, 3m, 6m, 12m)
  player.studiedThisYear = false;
  player.workedHardThisYear = false;
  player.askedRaiseThisYear = false;
  player.didLifestyleActionThisYear = false;
  player.gymTrainedThisYear = false;
  player.socialHappinessCountThisYear = 0;
  player.metPersonThisYear = false;
  player.didCasualThisYear = false;
  player.didLoverThisYear = false;
  player.didPrisonActivityThisPeriod = false;

  // Prisão proporcional em meses
  let prisonMonths = Number(player.prisonMonths) || (Number(player.prisonYears) || 0) * 12;
  if (prisonMonths > 0) {
    const freeMonths = Math.max(0, months - prisonMonths);
    prisonMonths = Math.max(0, prisonMonths - months);
    player.prisonMonths = prisonMonths;
    player.prisonYears = Math.ceil(prisonMonths / 12);

    if (freeMonths > 0 && player.salary > 0) {
      const taxInfo = typeof computeAnnualIncomeTax === "function"
        ? computeAnnualIncomeTax(player.salary)
        : { net: player.salary, tax: 0 };
      const freeRatio = freeMonths / 12;
      const netPay = Math.round(taxInfo.net * freeRatio);
      player.bank += netPay;
      if (netPay > 0) {
        addFinanceEvent(`Salário líquido (${freeMonths}m): +${money(netPay)}.`);
      }
    }
    if (prisonMonths === 0) {
      const freeMsg = "🔓 Cumpriste a tua pena e foste libertado/a da prisão!";
      addEvent(freeMsg, "positive");
      notices.push(freeMsg);
    }
  } else if (player.salary > 0) {
    const taxInfo = typeof computeAnnualIncomeTax === "function"
      ? computeAnnualIncomeTax(player.salary)
      : { net: player.salary, tax: 0 };
    const netPay = Math.round(taxInfo.net * ratio);
    const taxPaid = Math.round(taxInfo.tax * ratio);
    player.bank += netPay;
    if (netPay > 0) {
      addFinanceEvent(`Salário líquido (${months}m): +${money(netPay)}${taxPaid > 0 ? ` (IRS -${money(taxPaid)})` : ""}.`);
    }
  }

  const familyNotices = processFamilyPeriod(months);
  familyNotices.forEach(n => notices.push(n));

  processHousingPeriod(months);
  processVehiclesPeriod(months);
  processBusinessesPeriod(months);
  if (typeof processInvestmentsPeriod === "function") {
    processInvestmentsPeriod(months);
  }
  if (typeof processSportsPeriod === "function") {
    processSportsPeriod(months);
  }
  if (typeof processSocialMediaPeriod === "function") {
    processSocialMediaPeriod(months);
  }
  if (typeof processPetsPeriod === "function") {
    processPetsPeriod(months);
  }
  if (typeof processBankAndLivingPeriod === "function") {
    processBankAndLivingPeriod(months);
  }
  settleFinances();
  processHealthPeriod(months);

  return notices;
}

function processAnnualRollover() {
  const player = game.player;
  const prevAge = player.age;
  player.age += 1;
  game.year += 1;
  game.salaryPaidMonthsThisYear = 0;
  player.hadChildThisYear = false;

  if (prevAge < 18 && player.age >= 18 && player.avatarCustom?.facialHair !== "none") {
    addEvent("Completaste 18 anos e a barba cresceu! 🧔", "positive");
  }

  processFamilyAgingYear();

  if (!(player.prisonMonths > 0)) {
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
  generateYearlyMarket();
  if (typeof generateBusinessMarket === "function") {
    game.businessMarket = generateBusinessMarket();
  }
  generateYearlyCareerOffers();
  generateAnnualLocalNews(2);

  return [];
}

function advanceYear() {
  if (!game || !game.player.alive) return;
  const player = game.player;
  const stepMonths = getAdvanceMonths();

  game.month = (Number(game.month) || 0) + stepMonths;

  let allNotices = processPeriodStep(stepMonths);

  if (game.month < 12) {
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

    if (allNotices.length > 0) {
      showEventNotificationModal("⚠️ Acontecimento", allNotices.join("\n\n"));
    } else if (Math.random() < (stepMonths / 12) * 0.7) {
      triggerRandomEvent();
    }
    return;
  }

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
