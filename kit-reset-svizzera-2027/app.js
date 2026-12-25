/* Kit Reset Svizzera 2027 — interfaccia. Nessuna chiamata di rete: solo localStorage e download locali. */
(function () {
  "use strict";

  var Data = window.KitResetData;
  var L = window.KitResetLogic;
  var STORE_KEY = "kit-reset-svizzera-2027:v1";

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  function uid(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  /* ---------------- Stato + persistenza ---------------- */

  function defaultLetter() {
    return { lang: "it", type: "generico", senderName: "", senderAddress: "", senderNpaCity: "", contractNumber: "", recipient: "", effectMode: "scadenza", effectDate: "", place: "", date: todayISO(), registered: true, confirmation: true };
  }

  function defaultState() {
    return {
      version: 1,
      subscriptions: Data.PRESET_SUBSCRIPTIONS.map(function (p) { return Object.assign({}, p); }),
      letter: defaultLetter(),
      canton: "TI",
      checklist: {},
      tracker: L.createTracker()
    };
  }

  function loadState() {
    var base = defaultState();
    try {
      var raw = window.localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var saved = JSON.parse(raw);
      if (Array.isArray(saved.subscriptions)) base.subscriptions = saved.subscriptions.map(L.normalizeSubscription);
      if (saved.letter && typeof saved.letter === "object") base.letter = Object.assign(defaultLetter(), saved.letter);
      if (saved.canton && Data.CANTONS.some(function (c) { return c.id === saved.canton; })) base.canton = saved.canton;
      if (saved.checklist && typeof saved.checklist === "object") base.checklist = saved.checklist;
      if (saved.tracker) base.tracker = L.importTracker(saved.tracker);
    } catch (e) {
      /* stato corrotto: si riparte dai valori predefiniti */
    }
    return base;
  }

  var state = loadState();

  function saveState() {
    try { window.localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage non disponibile */ }
  }

  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.hidden = true; }, 2400);
  }

  function download(filename, content, mime) {
    var blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 500);
  }

  /* ---------------- Navigazione ---------------- */

  function showTab(name) {
    $$(".tab").forEach(function (t) { t.classList.toggle("is-active", t.dataset.tab === name); });
    $$(".panel").forEach(function (p) { p.classList.toggle("is-active", p.id === "panel-" + name); });
    try { history.replaceState(null, "", "#" + name); } catch (e) { /* file:// */ }
    window.scrollTo(0, 0);
  }

  $$(".tab").forEach(function (t) { t.addEventListener("click", function () { showTab(t.dataset.tab); }); });

  /* ---------------- Modulo 1: abbonamenti ---------------- */

  function optionList(select, items) {
    select.innerHTML = items.map(function (i) { return '<option value="' + esc(i.id) + '">' + esc(i.label) + "</option>"; }).join("");
  }

  function catLabel(id) {
    var c = Data.CATEGORIES.filter(function (x) { return x.id === id; })[0];
    return c ? c.label : "Altro";
  }

  function renderSubscriptions() {
    var list = $("#abb-list");
    if (!state.subscriptions.length) {
      list.innerHTML = '<p class="muted">Nessun abbonamento. Aggiungine uno qui sotto o ripristina i preset.</p>';
    } else {
      list.innerHTML = state.subscriptions.map(function (s) {
        var annual = L.annualCents(s.amount, s.frequency);
        var opts = function (items, cur) { return items.map(function (i) { return '<option value="' + i.id + '"' + (i.id === cur ? " selected" : "") + ">" + esc(i.label) + "</option>"; }).join(""); };
        return '<div class="sub status-' + esc(s.status) + '" data-id="' + esc(s.id) + '">' +
          '<div class="sub-top"><div><div class="sub-name">' + esc(s.name) + '</div><div class="sub-cat">' + esc(catLabel(s.category)) + "</div></div>" +
          '<div class="sub-month">' + L.formatCHF(Math.round(annual / 12)) + " / mese · " + L.formatCHF(annual) + " / anno</div></div>" +
          '<div class="sub-fields">' +
          '<label>Importo CHF<input type="number" min="0" step="0.05" inputmode="decimal" data-field="amount" value="' + esc(s.amount) + '"></label>' +
          '<label>Frequenza<select data-field="frequency">' + opts(Data.FREQUENCIES, s.frequency) + "</select></label>" +
          '<label>Stato<select data-field="status">' + opts(Data.STATUSES, s.status) + "</select></label>" +
          (s.status === "riduci" ? '<label>Nuovo importo (CHF, stessa frequenza)<input type="number" min="0" step="0.05" inputmode="decimal" data-field="reducedAmount" value="' + (s.reducedAmount === null ? "" : esc(s.reducedAmount)) + '"></label>' : "") +
          "</div>" +
          '<div class="sub-actions">' +
          (s.status === "disdici" || s.status === "riduci" ? '<button type="button" class="btn btn-sm btn-primary" data-action="letter">Genera lettera di disdetta</button>' : '<button type="button" class="btn btn-sm" data-action="letter">Genera lettera di disdetta</button>') +
          '<button type="button" class="btn btn-sm btn-ghost btn-danger" data-action="remove">Rimuovi</button>' +
          "</div></div>";
      }).join("");
    }
    renderSubscriptionSummary();
  }

  function renderSubscriptionSummary() {
    var r = L.computeSubscriptions(state.subscriptions);
    $("#kpi-current-month").textContent = L.formatCHF(r.currentMonthlyCents);
    $("#kpi-current-year").textContent = L.formatCHF(r.currentAnnualCents) + " / anno";
    $("#kpi-save-month").textContent = L.formatCHF(r.savingMonthlyCents);
    $("#kpi-save-year").textContent = L.formatCHF(r.savingAnnualCents);
    $("#kpi-save-3y").textContent = L.formatCHF(r.saving3YearsCents);
    $("#kpi-after-month").textContent = L.formatCHF(r.afterMonthlyCents);
    $("#kpi-after-year").textContent = L.formatCHF(r.afterAnnualCents) + " / anno";

    var bars = $("#abb-bars");
    if (!r.categories.length) { bars.innerHTML = '<p class="muted">Nessun dato.</p>'; return; }
    var max = r.categories[0].annualCents || 1;
    bars.innerHTML = r.categories.map(function (c) {
      var w = (c.annualCents / max) * 100;
      var saveShare = c.annualCents > 0 ? (c.savingAnnualCents / c.annualCents) * w : 0;
      return '<div class="bar-row"><span>' + esc(catLabel(c.category)) + " · " + Math.round(c.share * 100) + '%</span><span>' + L.formatCHF(c.annualCents) + " / anno" +
        (c.savingAnnualCents > 0 ? ' · <span class="save-amt">−' + L.formatCHF(c.savingAnnualCents) + "</span>" : "") + "</span>" +
        '<div class="bar-track"><div class="bar-fill" data-w="' + w.toFixed(1) + '"></div><div class="bar-save" data-w="' + saveShare.toFixed(1) + '" data-left="' + (w - saveShare).toFixed(1) + '"></div></div></div>';
    }).join("") + '<p class="bar-legend"><span class="dot dot-spend"></span>spesa attuale<span class="dot dot-save"></span>quota risparmiata con Riduci/Disdici</p>';
    $$(".bar-fill", bars).forEach(function (el) { el.style.width = el.dataset.w + "%"; });
    $$(".bar-save", bars).forEach(function (el) { el.style.width = el.dataset.w + "%"; el.style.left = el.dataset.left + "%"; });
  }

  $("#abb-list").addEventListener("change", function (ev) {
    var field = ev.target.dataset.field;
    if (!field) return;
    var row = ev.target.closest(".sub");
    var s = state.subscriptions.filter(function (x) { return x.id === row.dataset.id; })[0];
    if (!s) return;
    if (field === "amount") s.amount = L.toCents(ev.target.value) / 100;
    else if (field === "reducedAmount") s.reducedAmount = ev.target.value === "" ? null : L.toCents(ev.target.value) / 100;
    else s[field] = ev.target.value;
    saveState();
    if (field === "status") renderSubscriptions(); else { renderSubscriptions(); }
  });

  $("#abb-list").addEventListener("click", function (ev) {
    var btn = ev.target.closest("button[data-action]");
    if (!btn) return;
    var row = btn.closest(".sub");
    var s = state.subscriptions.filter(function (x) { return x.id === row.dataset.id; })[0];
    if (!s) return;
    if (btn.dataset.action === "remove") {
      state.subscriptions = state.subscriptions.filter(function (x) { return x.id !== s.id; });
      saveState();
      renderSubscriptions();
    } else if (btn.dataset.action === "letter") {
      prefillLetter(s);
    }
  });

  $("#btn-reset-presets").addEventListener("click", function () {
    if (!window.confirm("Ripristinare i preset di esempio? Le modifiche agli abbonamenti andranno perse.")) return;
    state.subscriptions = Data.PRESET_SUBSCRIPTIONS.map(function (p) { return Object.assign({}, p); });
    saveState();
    renderSubscriptions();
  });

  var addForm = $("#form-add-sub");
  optionList($("#add-category"), Data.CATEGORIES);
  optionList($("#add-frequency"), Data.FREQUENCIES);
  optionList($("#add-status"), Data.STATUSES);
  $("#add-status").addEventListener("change", function () { $("#add-reduced-wrap").hidden = this.value !== "riduci"; });
  addForm.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var fd = new FormData(addForm);
    var category = fd.get("category");
    var sub = L.normalizeSubscription({
      id: uid("u"),
      name: fd.get("name"),
      category: category,
      amount: fd.get("amount"),
      frequency: fd.get("frequency"),
      status: fd.get("status"),
      reducedAmount: fd.get("status") === "riduci" && fd.get("reducedAmount") !== "" ? fd.get("reducedAmount") : null,
      letterType: L.categoryToLetterType(category)
    });
    state.subscriptions.push(sub);
    saveState();
    addForm.reset();
    $("#add-reduced-wrap").hidden = true;
    renderSubscriptions();
    toast("Abbonamento aggiunto");
  });

  /* ---------------- Modulo 2: lettere ---------------- */

  var letterForm = $("#form-letter");
  optionList($("#letter-type"), Data.LETTER_TYPES);

  function writeLetterForm() {
    var l = state.letter;
    $$("[name]", letterForm).forEach(function (el) {
      if (el.type === "radio") el.checked = l[el.name] === el.value;
      else if (el.type === "checkbox") el.checked = !!l[el.name];
      else el.value = l[el.name] === undefined || l[el.name] === null ? "" : l[el.name];
    });
  }

  function readLetterForm() {
    var l = state.letter;
    $$("[name]", letterForm).forEach(function (el) {
      if (el.type === "radio") { if (el.checked) l[el.name] = el.value; }
      else if (el.type === "checkbox") l[el.name] = el.checked;
      else l[el.name] = el.value;
    });
  }

  var currentLetter = null;
  function renderLetter() {
    currentLetter = L.generateLetter(state.letter);
    $("#letter-preview").textContent = currentLetter.text;
    var st = $("#letter-status");
    st.textContent = currentLetter.complete ? "Segnaposto: nessuno" : "Segnaposto residui";
    st.classList.toggle("warn", !currentLetter.complete);
  }

  letterForm.addEventListener("input", function () { readLetterForm(); saveState(); renderLetter(); });
  letterForm.addEventListener("change", function () { readLetterForm(); saveState(); renderLetter(); });
  letterForm.addEventListener("submit", function (e) { e.preventDefault(); });

  function prefillLetter(sub) {
    state.letter.recipient = sub.name;
    state.letter.type = sub.letterType || L.categoryToLetterType(sub.category);
    if (state.letter.senderNpaCity && !state.letter.place) state.letter.place = state.letter.senderNpaCity.replace(/^\d{4}\s*/, "");
    saveState();
    writeLetterForm();
    renderLetter();
    showTab("lettere");
    toast("Lettera precompilata per: " + sub.name);
  }

  $("#btn-copy-letter").addEventListener("click", function () {
    var text = currentLetter.text;
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      var ok = false;
      try { ok = document.execCommand("copy"); } catch (e) { ok = false; }
      ta.remove();
      toast(ok ? "Testo copiato" : "Copia non riuscita: seleziona il testo a mano");
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(function () { toast("Testo copiato"); }, fallback);
    } else fallback();
  });

  $("#btn-download-letter").addEventListener("click", function () {
    download(L.letterFilename(currentLetter, state.letter.recipient), currentLetter.text + "\n", "text/plain;charset=utf-8");
  });

  function printAs(mode) {
    document.body.classList.remove("print-letter", "print-checklist", "print-tracker");
    document.body.classList.add(mode);
    window.print();
  }
  $("#btn-print-letter").addEventListener("click", function () { printAs("print-letter"); });
  window.addEventListener("afterprint", function () { document.body.classList.remove("print-letter", "print-checklist", "print-tracker"); });

  /* ---------------- Modulo 3: checklist ---------------- */

  var cantonSelect = $("#canton-select");
  cantonSelect.innerHTML = Data.CANTONS.map(function (c) { return '<option value="' + c.id + '">' + esc(c.id === "ALTRO" ? c.name : c.id + " · " + c.name) + "</option>"; }).join("");

  function renderChecklist() {
    cantonSelect.value = state.canton;
    var canton = L.cantonById(state.canton);
    $("#canton-authority").textContent = "Riferimento: " + canton.authority + ". " + Data.VERIFY_CANTON + ".";
    $("#print-canton").textContent = "Cantone: " + canton.name + " (" + canton.id + ") · " + canton.authority;
    var items = L.checklistForCanton(state.canton);
    $("#check-list").innerHTML = items.map(function (it) {
      var key = state.canton + ":" + it.id;
      var st = state.checklist[key] || "aperto";
      var seg = Data.CHECK_STATUSES.map(function (s) {
        return '<label><input type="radio" name="chk-' + esc(key) + '" value="' + s.id + '"' + (s.id === st ? " checked" : "") + ' data-key="' + esc(key) + '">' + esc(s.label) + "</label>";
      }).join("");
      return '<article class="check-item state-' + esc(st) + '" data-id="' + esc(it.id) + '"><h3>' + esc(it.title) + "</h3>" +
        "<p>" + esc(it.description) + "</p>" +
        '<p class="docs"><strong>Giustificativi da preparare:</strong> ' + esc(it.documents) + "</p>" +
        "<p><strong>Confederazione:</strong> " + esc(it.federal) + "</p>" +
        "<p><strong>Cantone " + esc(canton.id) + ":</strong> " + esc(it.cantonal) + "</p>" +
        '<div class="seg" role="radiogroup" aria-label="Stato: ' + esc(it.title) + '">' + seg + "</div></article>";
    }).join("");
    var p = L.checklistProgress(state.checklist, state.canton);
    $("#check-percent").textContent = p.percent + "%";
    $("#check-progress-bar").style.width = p.percent + "%";
    $("#check-progress").setAttribute("aria-valuenow", String(p.percent));
    $("#check-summary").textContent = p.counts.raccolto + " raccolti · " + p.counts.verificare + " da verificare · " + p.counts.na + " non applicabili · " + p.counts.aperto + " da fare (su " + p.total + "). Completamento = raccolti + non applicabili.";
  }

  cantonSelect.addEventListener("change", function () { state.canton = this.value; saveState(); renderChecklist(); });
  $("#check-list").addEventListener("change", function (ev) {
    var key = ev.target.dataset.key;
    if (!key) return;
    state.checklist[key] = ev.target.value;
    saveState();
    renderChecklist();
  });
  $("#btn-export-check").addEventListener("click", function () {
    download("checklist-deduzioni-2026-" + state.canton + ".csv", L.checklistToCSV(state.checklist, state.canton), "text/csv;charset=utf-8");
  });
  $("#btn-print-check").addEventListener("click", function () { printAs("print-checklist"); });
  $("#btn-reset-check").addEventListener("click", function () {
    if (!window.confirm("Azzerare gli stati della checklist per " + state.canton + "?")) return;
    Object.keys(state.checklist).forEach(function (k) { if (k.indexOf(state.canton + ":") === 0) delete state.checklist[k]; });
    saveState();
    renderChecklist();
  });

  /* ---------------- Modulo 4: tracker ---------------- */

  function renderTracker() {
    var t = state.tracker;
    var head = '<thead><tr><th class="habit-col">Abitudine</th>';
    for (var d = 1; d <= L.DAYS; d++) head += '<th scope="col">' + d + "</th>";
    head += "</tr></thead>";
    var body = "<tbody>";
    t.habits.forEach(function (h) {
      body += '<tr><td class="habit-name">' + esc(h.label) + "</td>";
      for (var d2 = 1; d2 <= L.DAYS; d2++) {
        var on = !!(t.checks[d2] && t.checks[d2][h.id]);
        body += '<td class="' + (L.isDayComplete(t, d2) ? "day-complete" : "") + '"><input type="checkbox" data-day="' + d2 + '" data-habit="' + esc(h.id) + '"' + (on ? " checked" : "") + ' aria-label="' + esc(h.label) + ", giorno " + d2 + '"></td>';
      }
      body += "</tr>";
    });
    body += '<tr><td class="habit-name"><strong>CHF risparmiati</strong></td>';
    for (var d3 = 1; d3 <= L.DAYS; d3++) {
      var v = t.savingsCents[d3] || 0;
      body += '<td><input class="saving" type="number" min="0" step="0.05" inputmode="decimal" data-saving-day="' + d3 + '" value="' + (v ? (v / 100).toFixed(2) : "") + '" aria-label="CHF risparmiati giorno ' + d3 + '"></td>';
    }
    body += "</tr></tbody>";
    $("#tracker-table").innerHTML = head + body;

    $("#habit-list").innerHTML = t.habits.map(function (h) {
      return "<li><span>" + esc(h.label) + '</span><button type="button" class="btn btn-sm btn-ghost btn-danger" data-remove-habit="' + esc(h.id) + '">Rimuovi</button></li>';
    }).join("") || '<li class="muted">Nessuna abitudine: aggiungine una.</li>';
    renderTrackerStats();
  }

  /* Aggiorna solo la colonna del giorno, senza ricostruire la tabella (mantiene il focus). */
  function refreshDayColumn(day) {
    var complete = L.isDayComplete(state.tracker, day);
    $$('#tracker-table input[type="checkbox"][data-day="' + day + '"]').forEach(function (cb) {
      cb.parentElement.classList.toggle("day-complete", complete);
    });
  }

  function renderTrackerStats() {
    var s = L.trackerStats(state.tracker);
    $("#trk-streak").textContent = String(s.streak);
    $("#trk-completed").textContent = s.completedDays + " / 30";
    $("#trk-saved").textContent = L.formatCHF(s.savedCents);
    $("#trk-habits").textContent = s.habitPercent + "%";
  }

  $("#tracker-table").addEventListener("change", function (ev) {
    var el = ev.target;
    if (el.dataset.habit) {
      state.tracker = L.toggleCheck(state.tracker, Number(el.dataset.day), el.dataset.habit, el.checked);
      saveState();
      refreshDayColumn(Number(el.dataset.day));
      renderTrackerStats();
    } else if (el.dataset.savingDay) {
      state.tracker = L.setDaySaving(state.tracker, Number(el.dataset.savingDay), el.value);
      saveState();
      renderTrackerStats();
    }
  });

  $("#habit-list").addEventListener("click", function (ev) {
    var id = ev.target.dataset.removeHabit;
    if (!id) return;
    state.tracker = L.removeHabit(state.tracker, id);
    saveState();
    renderTracker();
  });

  $("#form-add-habit").addEventListener("submit", function (ev) {
    ev.preventDefault();
    var input = this.elements.label;
    try {
      state.tracker = L.addHabit(state.tracker, input.value);
      input.value = "";
      saveState();
      renderTracker();
    } catch (e) { toast(e.message); }
  });

  $("#btn-export-tracker").addEventListener("click", function () {
    download("tracker-30-giorni-kit-reset.json", L.exportTracker(state.tracker), "application/json");
  });

  $("#import-tracker").addEventListener("change", function () {
    var file = this.files && this.files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      try {
        state.tracker = L.importTracker(String(reader.result));
        saveState();
        renderTracker();
        toast("Tracker importato");
      } catch (e) { toast("Import non riuscito: file non valido"); }
    };
    reader.readAsText(file);
    this.value = "";
  });

  $("#btn-reset-tracker").addEventListener("click", function () {
    if (!window.confirm("Azzerare il tracker 30 giorni? Le abitudini tornano a quelle iniziali.")) return;
    state.tracker = L.createTracker();
    saveState();
    renderTracker();
  });

  /* ---------------- Offerta e checkout placeholder ---------------- */

  var offerDialog = $("#offer-dialog");
  var checkoutDialog = $("#checkout-dialog");
  function openDialog(d) { if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", ""); }
  function closeDialog(d) { if (typeof d.close === "function") d.close(); else d.removeAttribute("open"); }

  $("#btn-offer").addEventListener("click", function () { openDialog(offerDialog); });
  $("#btn-offer-2").addEventListener("click", function () { openDialog(offerDialog); });
  $$("[data-close]").forEach(function (b) { b.addEventListener("click", function () { closeDialog(b.closest("dialog")); }); });

  /*
   * Pagamento CHF 39 tramite link di pagamento ospitato (Stripe Payment Link, con TWINT se attivato su Stripe).
   * I link si impostano in pagamento-config.js. Se un link manca, il pulsante mostra "Pagamento in attivazione"
   * e non effettua alcuna chiamata esterna.
   */
  var payCfg = window.KIT_RESET_PAGAMENTO || {};
  function safePayUrl(u) {
    if (typeof u !== "string" || !u.trim()) return null;
    try {
      var url = new URL(u.trim());
      return url.protocol === "https:" ? url.href : null;
    } catch (e) { return null; }
  }
  window.KitResetCheckout = {
    mode: "link-pagamento",
    live: !!(safePayUrl(payCfg.stripePaymentLink) || safePayUrl(payCfg.twintPaymentLink)),
    priceCHF: Data.OFFER.priceCHF,
    currency: "CHF",
    providers: {
      stripe: { label: "Carta (Stripe)", enabled: !!safePayUrl(payCfg.stripePaymentLink), endpoint: safePayUrl(payCfg.stripePaymentLink) },
      twint: { label: "TWINT", enabled: !!safePayUrl(payCfg.twintPaymentLink || payCfg.stripePaymentLink), endpoint: safePayUrl(payCfg.twintPaymentLink) || safePayUrl(payCfg.stripePaymentLink) }
    },
    lastOpened: null,
    open: function (method) {
      var provider = this.providers[method];
      if (!provider) throw new Error("Metodo sconosciuto: " + method);
      this.lastOpened = { method: method, at: new Date().toISOString(), live: !!provider.endpoint };
      closeDialog(offerDialog);
      if (provider.endpoint) {
        window.location.assign(provider.endpoint);
        return { demo: false, live: true, method: method, url: provider.endpoint };
      }
      $("#checkout-demo-label").textContent = "Pagamento in attivazione";
      $("#checkout-method").textContent = "Metodo scelto: " + provider.label + ". Il pagamento online sarà disponibile a breve.";
      openDialog(checkoutDialog);
      return { demo: true, live: false, method: method };
    },
    startStripe: function () { return this.open("stripe"); },
    startTwint: function () { return this.open("twint"); }
  };

  $("#btn-pay-stripe").addEventListener("click", function () { window.KitResetCheckout.startStripe(); });
  $("#btn-pay-twint").addEventListener("click", function () { window.KitResetCheckout.startTwint(); });

  /* ---------------- Avvio ---------------- */

  var initial = (location.hash || "").replace("#", "");
  if (["abbonamenti", "lettere", "fisco", "tracker"].indexOf(initial) >= 0) showTab(initial);
  renderSubscriptions();
  writeLetterForm();
  renderLetter();
  renderChecklist();
  renderTracker();
})();
