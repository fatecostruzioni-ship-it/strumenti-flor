/*
 * Kit Reset Svizzera 2027 — logica pura (nessun DOM, nessuna rete).
 * Usata dal browser (window.KitResetLogic) e dai test Node (module.exports).
 * Gli importi sono gestiti in centesimi interi per evitare errori di virgola mobile.
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./data.js"));
  else root.KitResetLogic = factory(root.KitResetData);
})(typeof self !== "undefined" ? self : this, function (Data) {
  "use strict";

  var FREQ_PER_YEAR = { mensile: 12, trimestrale: 4, annuale: 1 };
  var STATUS_IDS = ["mantieni", "riduci", "disdici"];
  var CHECK_IDS = ["aperto", "raccolto", "verificare", "na"];
  var DAYS = 30;

  function toCents(value) {
    if (value === null || value === undefined || value === "") return 0;
    var n = typeof value === "number" ? value : parseFloat(String(value).replace(/['\u2019\s]/g, "").replace(",", "."));
    if (!isFinite(n) || n < 0) return 0;
    return Math.round(n * 100);
  }

  function roundDiv(a, b) {
    return Math.round(a / b);
  }

  function formatCHF(cents, withSymbol) {
    var neg = cents < 0;
    var abs = Math.abs(Math.round(cents));
    var francs = Math.floor(abs / 100);
    var rp = String(abs % 100);
    if (rp.length < 2) rp = "0" + rp;
    var grouped = String(francs).replace(/\B(?=(\d{3})+(?!\d))/g, "'");
    return (neg ? "-" : "") + (withSymbol === false ? "" : "CHF ") + grouped + "." + rp;
  }

  function annualCents(amount, frequency) {
    var perYear = FREQ_PER_YEAR[frequency];
    if (!perYear) throw new Error("Frequenza non valida: " + frequency);
    return toCents(amount) * perYear;
  }

  function normalizeSubscription(s) {
    var status = STATUS_IDS.indexOf(s.status) >= 0 ? s.status : "mantieni";
    var frequency = FREQ_PER_YEAR[s.frequency] ? s.frequency : "mensile";
    return {
      id: s.id,
      name: String(s.name || "").trim() || "Abbonamento",
      category: s.category || "altro",
      amount: toCents(s.amount) / 100,
      frequency: frequency,
      status: status,
      reducedAmount: s.reducedAmount === null || s.reducedAmount === undefined || s.reducedAmount === "" ? null : toCents(s.reducedAmount) / 100,
      letterType: s.letterType || categoryToLetterType(s.category)
    };
  }

  function categoryToLetterType(category) {
    if (category === "telecom") return "telecom";
    if (category === "fitness") return "fitness";
    if (category === "assicurazioni") return "assicurazione";
    if (category === "streaming" || category === "cloud" || category === "media") return "streaming";
    return "generico";
  }

  /* Risparmio annuo in centesimi per una voce. */
  function savingAnnualCents(s) {
    var current = annualCents(s.amount, s.frequency);
    if (s.status === "disdici") return current;
    if (s.status === "riduci") {
      if (s.reducedAmount === null || s.reducedAmount === undefined) return 0;
      var reduced = annualCents(s.reducedAmount, s.frequency);
      return Math.max(0, current - reduced);
    }
    return 0;
  }

  function computeSubscriptions(list) {
    var items = (list || []).map(normalizeSubscription);
    var currentAnnual = 0;
    var savingAnnual = 0;
    var byCategory = {};
    var counts = { mantieni: 0, riduci: 0, disdici: 0 };
    items.forEach(function (s) {
      var annual = annualCents(s.amount, s.frequency);
      var saving = savingAnnualCents(s);
      currentAnnual += annual;
      savingAnnual += saving;
      counts[s.status] += 1;
      if (!byCategory[s.category]) byCategory[s.category] = { category: s.category, annualCents: 0, savingAnnualCents: 0 };
      byCategory[s.category].annualCents += annual;
      byCategory[s.category].savingAnnualCents += saving;
    });
    var afterAnnual = currentAnnual - savingAnnual;
    var categories = Object.keys(byCategory).map(function (k) {
      var c = byCategory[k];
      c.share = currentAnnual > 0 ? c.annualCents / currentAnnual : 0;
      return c;
    }).sort(function (a, b) { return b.annualCents - a.annualCents; });
    return {
      count: items.length,
      counts: counts,
      currentAnnualCents: currentAnnual,
      currentMonthlyCents: roundDiv(currentAnnual, 12),
      savingAnnualCents: savingAnnual,
      savingMonthlyCents: roundDiv(savingAnnual, 12),
      saving3YearsCents: savingAnnual * 3,
      afterAnnualCents: afterAnnual,
      afterMonthlyCents: roundDiv(afterAnnual, 12),
      categories: categories
    };
  }

  /* ---------------- Lettere ---------------- */

  function clean(v) {
    return String(v === null || v === undefined ? "" : v).replace(/\s+/g, " ").trim();
  }

  function cleanMultiline(v) {
    return String(v === null || v === undefined ? "" : v)
      .split(/\r?\n/)
      .map(function (line) { return line.replace(/\s+/g, " ").trim(); })
      .filter(function (line) { return line !== ""; })
      .join("\n");
  }

  function formatSwissDate(value) {
    var v = clean(value);
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    if (m) return m[3] + "." + m[2] + "." + m[1];
    return v;
  }

  function fillPlaceholders(text, values) {
    return String(text).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, function (match, key) {
      return Object.prototype.hasOwnProperty.call(values, key) ? String(values[key]) : match;
    });
  }

  function hasPlaceholders(text) {
    return /\{\{|\}\}/.test(String(text));
  }

  /*
   * input: { lang, type, senderName, senderAddress, senderNpaCity, contractNumber,
   *          recipient, effectMode: "data" | "scadenza", effectDate, place, date,
   *          registered: bool, confirmation: bool }
   */
  function generateLetter(input) {
    input = input || {};
    var lang = Data.LETTER_LANGS.indexOf(input.lang) >= 0 ? input.lang : "it";
    var type = Data.LETTER_TYPES.some(function (t) { return t.id === input.type; }) ? input.type : "generico";
    var L = Data.LETTERS[lang];
    var fb = L.fallbacks;

    var contract = clean(input.contractNumber) || L.notSpecified;
    var effectDate = formatSwissDate(input.effectDate);
    var useDate = input.effectMode === "data" && effectDate !== "";
    var effect = useDate ? fillPlaceholders(L.effectDate, { data_effetto: effectDate }) : L.effectNext;

    var values = { numero_contratto: contract, mittente_nome: clean(input.senderName) || fb.nome, effetto: effect };

    var lines = [];
    lines.push((clean(input.place) || fb.luogo) + ", " + (formatSwissDate(input.date) || fb.data));
    lines.push("");
    lines.push(clean(input.senderName) || fb.nome);
    lines.push(clean(input.senderAddress) || fb.indirizzo);
    lines.push(clean(input.senderNpaCity) || fb.npa);
    lines.push("");
    lines.push(cleanMultiline(input.recipient) || fb.destinatario);
    if (input.registered) {
      lines.push("");
      lines.push(L.registered);
    }
    lines.push("");
    lines.push(L.subjectPrefix + fillPlaceholders(L.subjects[type], values));
    lines.push("");
    lines.push(L.salutation);
    lines.push("");
    lines.push(fillPlaceholders(L.bodies[type], values));
    lines.push("");
    lines.push(L.billing);
    if (input.confirmation) {
      lines.push("");
      lines.push(L.confirmation);
    }
    lines.push("");
    lines.push(L.closing);
    lines.push("");
    lines.push("");
    lines.push(clean(input.senderName) || fb.nome);

    var text = lines.join("\n");
    return {
      lang: lang,
      type: type,
      text: text,
      complete: !hasPlaceholders(text),
      registered: !!input.registered,
      confirmation: !!input.confirmation
    };
  }

  function letterFilename(letter, recipient) {
    var who = clean(recipient).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "fornitore";
    return "disdetta-" + letter.lang + "-" + letter.type + "-" + who + ".txt";
  }

  /* ---------------- Checklist ---------------- */

  function cantonById(id) {
    for (var i = 0; i < Data.CANTONS.length; i++) if (Data.CANTONS[i].id === id) return Data.CANTONS[i];
    return Data.CANTONS[Data.CANTONS.length - 1];
  }

  function checklistForCanton(cantonId) {
    var canton = cantonById(cantonId);
    return Data.DEDUCTIONS.map(function (d) {
      var note = d.cantonal[canton.id] || d.cantonal._default;
      if (canton.id === "ALTRO" && !d.cantonal.ALTRO) {
        note = Data.VERIFY_CANTON + " oppure le istruzioni IFD 2026 per la sola imposta federale diretta.";
      }
      return {
        id: d.id,
        title: d.title,
        description: d.description,
        documents: d.documents,
        federal: d.federal,
        cantonal: note,
        canton: canton.id
      };
    });
  }

  function checklistProgress(states, cantonId) {
    states = states || {};
    var items = checklistForCanton(cantonId);
    var counts = { aperto: 0, raccolto: 0, verificare: 0, na: 0 };
    items.forEach(function (it) {
      var key = cantonId + ":" + it.id;
      var st = states[key];
      if (CHECK_IDS.indexOf(st) < 0) st = "aperto";
      counts[st] += 1;
    });
    var total = items.length;
    var applicable = total - counts.na;
    var done = counts.raccolto + counts.na;
    return {
      total: total,
      applicable: applicable,
      counts: counts,
      done: done,
      percent: total > 0 ? Math.round((done / total) * 100) : 0,
      percentApplicable: applicable > 0 ? Math.round((counts.raccolto / applicable) * 100) : 100
    };
  }

  function csvEscape(v) {
    var s = String(v === null || v === undefined ? "" : v);
    if (/[";\n\r]/.test(s)) s = '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function checklistToCSV(states, cantonId) {
    states = states || {};
    var canton = cantonById(cantonId);
    var labels = {};
    Data.CHECK_STATUSES.forEach(function (s) { labels[s.id] = s.label; });
    var rows = [["Cantone", "Deduzione", "Stato", "Giustificativi da preparare", "Riferimento federale", "Nota cantonale"]];
    checklistForCanton(cantonId).forEach(function (it) {
      var st = states[cantonId + ":" + it.id];
      if (CHECK_IDS.indexOf(st) < 0) st = "aperto";
      rows.push([canton.id + " - " + canton.name, it.title, labels[st], it.documents, it.federal, it.cantonal]);
    });
    return "\uFEFF" + rows.map(function (r) { return r.map(csvEscape).join(";"); }).join("\r\n") + "\r\n";
  }

  /* ---------------- Tracker 30 giorni ---------------- */

  function createTracker(habits) {
    var hs = (habits && habits.length ? habits : Data.DEFAULT_HABITS).map(function (h) { return { id: h.id, label: h.label }; });
    var checks = {};
    var savings = {};
    for (var d = 1; d <= DAYS; d++) { checks[d] = {}; savings[d] = 0; }
    return { version: 1, habits: hs, checks: checks, savingsCents: savings, nextHabitId: hs.length + 1 };
  }

  function validDay(day) {
    var d = Number(day);
    return Number.isInteger(d) && d >= 1 && d <= DAYS;
  }

  function cloneTracker(t) {
    return JSON.parse(JSON.stringify(t));
  }

  function toggleCheck(tracker, day, habitId, value) {
    if (!validDay(day)) throw new Error("Giorno fuori intervallo: " + day);
    if (!tracker.habits.some(function (h) { return h.id === habitId; })) throw new Error("Abitudine sconosciuta: " + habitId);
    var t = cloneTracker(tracker);
    var cur = !!t.checks[day][habitId];
    var next = value === undefined ? !cur : !!value;
    if (next) t.checks[day][habitId] = true; else delete t.checks[day][habitId];
    return t;
  }

  function setDaySaving(tracker, day, amountCHF) {
    if (!validDay(day)) throw new Error("Giorno fuori intervallo: " + day);
    var t = cloneTracker(tracker);
    t.savingsCents[day] = toCents(amountCHF);
    return t;
  }

  function addHabit(tracker, label) {
    var name = clean(label);
    if (!name) throw new Error("Nome abitudine vuoto");
    var t = cloneTracker(tracker);
    var id = "c" + (t.nextHabitId || t.habits.length + 1);
    t.nextHabitId = (t.nextHabitId || t.habits.length + 1) + 1;
    t.habits.push({ id: id, label: name.slice(0, 60) });
    return t;
  }

  function removeHabit(tracker, habitId) {
    var t = cloneTracker(tracker);
    t.habits = t.habits.filter(function (h) { return h.id !== habitId; });
    for (var d = 1; d <= DAYS; d++) delete t.checks[d][habitId];
    return t;
  }

  function isDayComplete(tracker, day) {
    if (!tracker.habits.length) return false;
    var c = tracker.checks[day] || {};
    return tracker.habits.every(function (h) { return !!c[h.id]; });
  }

  function dayHasActivity(tracker, day) {
    var c = tracker.checks[day] || {};
    return Object.keys(c).some(function (k) { return c[k]; }) || (tracker.savingsCents[day] || 0) > 0;
  }

  /*
   * Streak attuale: giorni completi consecutivi che terminano all'ultimo giorno "attivo"
   * (con almeno una spunta o un risparmio registrato). I giorni futuri vuoti non la azzerano;
   * un giorno attivo ma incompleto la interrompe.
   */
  function trackerStats(tracker) {
    var completed = 0;
    var totalSaved = 0;
    var checksDone = 0;
    var lastActive = 0;
    for (var d = 1; d <= DAYS; d++) {
      if (isDayComplete(tracker, d)) completed += 1;
      totalSaved += tracker.savingsCents[d] || 0;
      var c = tracker.checks[d] || {};
      tracker.habits.forEach(function (h) { if (c[h.id]) checksDone += 1; });
      if (dayHasActivity(tracker, d)) lastActive = d;
    }
    var streak = 0;
    var cursor = lastActive;
    if (cursor && !isDayComplete(tracker, cursor)) cursor -= 1;
    while (cursor >= 1 && isDayComplete(tracker, cursor)) { streak += 1; cursor -= 1; }
    var possible = tracker.habits.length * DAYS;
    return {
      days: DAYS,
      completedDays: completed,
      streak: streak,
      lastActiveDay: lastActive,
      savedCents: totalSaved,
      checksDone: checksDone,
      checksPossible: possible,
      habitPercent: possible > 0 ? Math.round((checksDone / possible) * 100) : 0
    };
  }

  function exportTracker(tracker) {
    return JSON.stringify({ app: "kit-reset-svizzera-2027", kind: "tracker-30-giorni", exportedAt: new Date().toISOString(), tracker: tracker }, null, 2);
  }

  function importTracker(json) {
    var obj = typeof json === "string" ? JSON.parse(json) : json;
    var t = obj && obj.tracker ? obj.tracker : obj;
    if (!t || !Array.isArray(t.habits) || typeof t.checks !== "object" || typeof t.savingsCents !== "object") {
      throw new Error("File tracker non valido");
    }
    var fresh = createTracker(t.habits.filter(function (h) { return h && h.id && h.label; }));
    fresh.habits = t.habits.filter(function (h) { return h && h.id && h.label; }).map(function (h) { return { id: String(h.id), label: String(h.label) }; });
    var ids = {};
    fresh.habits.forEach(function (h) { ids[h.id] = true; });
    for (var d = 1; d <= DAYS; d++) {
      var src = t.checks[d] || t.checks[String(d)] || {};
      Object.keys(src).forEach(function (k) { if (src[k] && ids[k]) fresh.checks[d][k] = true; });
      var sv = t.savingsCents[d] !== undefined ? t.savingsCents[d] : t.savingsCents[String(d)];
      fresh.savingsCents[d] = Number.isFinite(Number(sv)) && Number(sv) > 0 ? Math.round(Number(sv)) : 0;
    }
    fresh.nextHabitId = Number(t.nextHabitId) || fresh.habits.length + 1;
    return fresh;
  }

  return {
    DAYS: DAYS,
    toCents: toCents,
    formatCHF: formatCHF,
    annualCents: annualCents,
    normalizeSubscription: normalizeSubscription,
    categoryToLetterType: categoryToLetterType,
    savingAnnualCents: savingAnnualCents,
    computeSubscriptions: computeSubscriptions,
    formatSwissDate: formatSwissDate,
    fillPlaceholders: fillPlaceholders,
    hasPlaceholders: hasPlaceholders,
    generateLetter: generateLetter,
    letterFilename: letterFilename,
    cantonById: cantonById,
    checklistForCanton: checklistForCanton,
    checklistProgress: checklistProgress,
    checklistToCSV: checklistToCSV,
    createTracker: createTracker,
    toggleCheck: toggleCheck,
    setDaySaving: setDaySaving,
    addHabit: addHabit,
    removeHabit: removeHabit,
    isDayComplete: isDayComplete,
    trackerStats: trackerStats,
    exportTracker: exportTracker,
    importTracker: importTracker
  };
});
