/* ==========================================================================
   QUIZ  (js/quiz.js)
   ==========================================================================
   Quizdelen: spil alene og nå 100 % i hver quiz (inspireret af Seterra).

   En quiz er ét kortsæt. Kategorierne samler sættene:
     quizCategory: "Alinea"   i sætfilen lægger sættet i kategorien "Alinea".
                              Uden quizCategory er sættet sin egen kategori.
     quizIcon: "⚜"            tegnet i det runde segl. Uden quizIcon bruges
                              sættets første bogstav.
   Sæt med menu: false er ikke med.
     kunQuiz: true            sættet vises kun i Quiz, ikke i "Vælg kortsæt"
                              (bruges til dele af en quiz, fx sets/kanon-del1.js).
     ankre: ["jesus"]         kort fra andre sæt, der ligger på bordet fra start i
                              Quiz, så alle sættets egne kort bliver spurgt.
   Procenten i en kategori og i "Din fremgang" er rigtige ud af alle kortene
   tilsammen, i den quiztilstand der er valgt under Indstillinger.

   Skærmene: scr-quiz (kategorier) → scr-quizcat (quizzer i en kategori)
   → scr-quizset (quizsiden med Spil, Lær og højeste score).
   "Spil" starter den quiztilstand, der er valgt under Indstillinger:
   Mestring (tilstand A) eller Overlevelse (B). "Øv fejl" tilbydes kun på
   slutskærmen lige efter et spil med fejl.
   En kategori med kun én quiz springer direkte til quizsiden.

   Scorerne gemmes i browseren (localStorage) under "htl-quiz-<sæt-id>":
     { a: {right, exact, total, ms},   bedste resultat i Spil (tilstand A)
       b: {placed, total},             bedste resultat i Overlevelse (B)
       topA: [...], topB: [...] }      de 5 bedste resultater i hver tilstand, med dato (d)
   a og b bruges til procenterne; topA/topB vises som "Dine 5 bedste" på quizsiden.
   Alle nøgler laves af scoreKey(), så profiler (flere elever på samme
   computer) senere kun kræver en ændring dét ene sted.
   ========================================================================== */
(function () {
  var Sets = window.TimelineSets;
  var $ = function (sel) { return document.querySelector(sel); };
  var esc = function (t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* ---- Gemte scorer ---- */
  function scoreKey(setId) { return "htl-quiz-" + setId; }
  function getScore(setId) {
    try { return JSON.parse(localStorage.getItem(scoreKey(setId))) || {}; } catch (e) { return {}; }
  }
  function putScore(setId, score) {
    try { localStorage.setItem(scoreKey(setId), JSON.stringify(score)); } catch (e) {}
  }
  // Er resultat n bedre end det gamle o? Først flest rigtige, så flest præcise årstal, så hurtigst.
  function betterA(n, o) {
    if (!o) return true;
    var nr = n.right / n.total, or = o.right / o.total;
    if (nr !== or) return nr > or;
    var ne = n.exact / n.total, oe = o.exact / o.total;
    if (ne !== oe) return ne > oe;
    return n.ms < o.ms;
  }
  // Overlevelse: først flest kort lagt, så flest præcise årstal.
  function betterB(n, o) {
    if (!o) return true;
    var np = n.placed / n.total, op = o.placed / o.total;
    if (np !== op) return np > op;
    return (n.exact || 0) > (o.exact || 0);
  }

  /* ---- Navn (valgfrit) ----
     Spørges kun på slutskærmen, når et resultat kommer i top 5. Huskes i browseren
     som "htl-navn" og bliver der: det sendes aldrig nogen steder hen. */
  function getName() { try { return localStorage.getItem("htl-navn") || ""; } catch (e) { return ""; } }
  function setName(n) { try { if (n) localStorage.setItem("htl-navn", n); else localStorage.removeItem("htl-navn"); } catch (e) {} }

  /* ---- Top 5 pr. quiz og tilstand ---- */
  var TOP = 5, lastRank = 0, lastEntry = null;
  // Lægger et resultat ind i listen, hvis det er godt nok. Svarer pladsen (1-5) eller 0.
  // En gammel rekord fra før top 5 kom til, bliver første række i listen.
  function addTop(s, key, old, entry, better) {
    var list = (s[key] || (old ? [old] : [])).slice();
    list.push(entry);
    list.sort(function (x, y) { return better(x, y) ? -1 : better(y, x) ? 1 : 0; });
    s[key] = list.slice(0, TOP);
    return s[key].indexOf(entry) + 1;
  }
  function topList(setId, mode) {
    var s = getScore(setId), m = mode || quizMode();
    var list = m === "mestring" ? (s.topA || (s.a ? [s.a] : [])) : (s.topB || (s.b ? [s.b] : []));
    return list.slice(0, TOP);
  }

  // Gemmer et resultat fra Spil (A). Svarer true ved ny rekord. Pladsen i top 5 kan hentes med lastRank().
  function saveA(setId, result) {
    var s = getScore(setId), entry = { right: result.right, exact: result.exact, total: result.total, ms: result.ms, d: Date.now() };
    if (getName()) entry.n = getName();
    lastRank = addTop(s, "topA", s.a, entry, betterA);
    lastEntry = lastRank ? { setId: setId, key: "topA", d: entry.d } : null;
    var rec = betterA(result, s.a);
    if (rec) s.a = { right: result.right, exact: result.exact, total: result.total, ms: result.ms };
    putScore(setId, s); return rec;
  }
  // Gemmer et resultat fra Overlevelse (B). Svarer true ved ny rekord.
  function saveB(setId, result) {
    if (!result.total) { lastRank = 0; return false; }
    var s = getScore(setId), entry = { placed: result.placed, exact: result.exact || 0, total: result.total, d: Date.now() };
    if (getName()) entry.n = getName();
    lastRank = result.placed > 0 ? addTop(s, "topB", s.b, entry, betterB) : 0;
    lastEntry = lastRank ? { setId: setId, key: "topB", d: entry.d } : null;
    var rec = !(s.b && s.b.placed / s.b.total >= result.placed / result.total);
    if (rec) s.b = { placed: result.placed, total: result.total };
    putScore(setId, s); return rec;
  }
  // Husker de kort, man fejlede i sidste spil, så "Øv fejl" kan bruges senere.
  // Efter en øvelse er listen de kort, man stadig fejlede.
  function setMisses(setId, ids) {
    var s = getScore(setId);
    if (ids.length) s.m = ids; else delete s.m;
    putScore(setId, s);
  }
  function misses(setId) {
    var ids = getScore(setId).m || [], deck = {};
    Sets.deckCards(setId).forEach(function (c) { deck[c.id] = 1; });
    return ids.filter(function (id) { return deck[id]; });   // kort, der er fjernet fra sættet, springes over
  }

  /* ---- Quiztilstand: "mestring" eller "overlevelse" ---- */
  // Valget gemmes i browseren; standarden står i indstillinger.js (quizTilstand).
  var MODES = {
    mestring: { name: "Mestring", desc: "3 forsøg pr. kort. Nå 100 % rigtige." },
    overlevelse: { name: "∞ Overlevelse", desc: "Én fejl, og det er slut. Hvor langt kan du nå?" }
  };
  function quizMode() {
    var m = null;
    try { m = localStorage.getItem("htl-quizTilstand"); } catch (e) {}
    if (!MODES[m]) m = (window.EPOKE_INDSTILLINGER || {}).quizTilstand;
    return MODES[m] ? m : "overlevelse";
  }
  function setQuizMode(m) { try { localStorage.setItem("htl-quizTilstand", m); } catch (e) {} }

  /* ---- Kort på hånden: "duel" eller "quiz" (Mestring og Overlevelse) ---- */
  // Valget gemmes i browseren som "htl-haand-duel" / "htl-haand-quiz";
  // standarden står i indstillinger.js (kortPaaHaanden / quizKortPaaHaanden).
  function handMax() { return (window.EPOKE_INDSTILLINGER || {}).maksKortPaaHaanden || 10; }
  function handSize(kind) {
    var I = window.EPOKE_INDSTILLINGER || {}, n = null;
    try { n = parseInt(localStorage.getItem("htl-haand-" + kind), 10); } catch (e) {}
    if (!(n >= 1)) n = kind === "duel" ? (I.kortPaaHaanden ?? 5) : (I.quizKortPaaHaanden ?? I.overlevelseKortPaaHaanden ?? 3);
    return Math.max(1, Math.min(handMax(), n));
  }
  function setHandSize(kind, n) {
    n = Math.max(1, Math.min(handMax(), n));
    try { localStorage.setItem("htl-haand-" + kind, String(n)); } catch (e) {}
    return n;
  }

  /* ---- Quizzer og kategorier ---- */
  // Sæt med menu: false og valgfrie sæt, der er slået fra (fx Jul), er ikke med.
  function quizSets() { return Sets.list().filter(Sets.shown); }
  // Antal kort, der skal lægges (kortene på bordet fra start tæller ikke med).
  // Har sættet ankre (kort fra andre sæt), skal alle sættets egne kort lægges.
  function cardCount(setId) {
    var start = Sets.anchors(setId) || Sets.startCards(setId);
    return Sets.deckCards(setId).filter(function (c) { return start.indexOf(c.id) < 0; }).length;
  }
  function categories() {
    var cats = [], byName = {};
    quizSets().forEach(function (d) {
      var name = d.quizCategory || d.name;
      if (!byName[name]) { byName[name] = { name: name, sets: [] }; cats.push(byName[name]); }
      byName[name].sets.push(d);
    });
    return cats;
  }
  // Andel rigtige og præcise (0–1) for én quiz, i den quiztilstand der er valgt
  // under Indstillinger: Mestring = rigtige i første forsøg, Overlevelse = kort lagt
  // uden fejl (Overlevelse har ingen præcise årstal). Ikke spillet = 0.
  function scoreFor(setId) { var s = getScore(setId); return quizMode() === "mestring" ? s.a : s.b; }
  function progress(setId) {
    var s = getScore(setId);
    if (quizMode() === "mestring") return s.a ? { right: s.a.right / s.a.total, exact: s.a.exact / s.a.total } : { right: 0, exact: 0 };
    return s.b ? { right: s.b.placed / s.b.total, exact: 0 } : { right: 0, exact: 0 };
  }
  // En kategori (eller alle quizzer): rigtige ud af alle kortene tilsammen, så en quiz
  // med mange kort vejer mere. Fx Del 1 med 10/10 i Historiekanon: 10 af 60 kort ≈ 16 %.
  function catProgress(cat) {
    var r = 0, e = 0, n = 0;
    cat.sets.forEach(function (d) { var p = progress(d.id), c = cardCount(d.id); r += p.right * c; e += p.exact * c; n += c; });
    return n ? { right: r / n, exact: e / n } : { right: 0, exact: 0 };
  }

  /* ---- Tegning ---- */
  function pct(x) { return Math.floor(x * 100 + 1e-9); }   // 99,6 % vises som 99 %: kun alt rigtigt er 100 %
  function time(ms) { var s = Math.round(ms / 1000); return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0"); }
  function seal(d) { return '<span class="qr-seal" aria-hidden="true">' + esc(d.quizIcon || (d.name || "?").charAt(0)) + '</span>'; }
  // Bjælken viser kun rigtige. Præcise årstal vises ikke i bjælken, kun som ★ og tal ved siden af.
  function bar(p) {
    var perfect = p.right === 1 && p.exact === 1 ? ' perfect' : '';
    return '<span class="qbar' + perfect + '" aria-hidden="true"><span class="qbar-right" style="width:' + (p.right * 100) + '%"></span></span>';
  }
  // Sæt med menuColor (fx Alineas orange) får samme farve som i "Vælg kortsæt".
  // Andre sæt får det lyse pergament.
  function look(d) {
    if (!d) return "";
    if (d.menuColor) return { cls: " set-accent", style: ' style="--set-accent:' + esc(d.menuColor) + '"' };
    return "";
  }
  function row(attrs, icon, name, sub, p, d) {
    var done = p.right >= 1, perfect = p.right === 1 && p.exact === 1, l = look(d) || { cls: "", style: "" };
    return '<button class="quiz-row' + (done ? ' done' : '') + (perfect ? ' perfect' : '') + l.cls + '"' + l.style + ' ' + attrs + '>' + icon +
      '<span class="qr-main"><span class="qr-name">' + esc(glue(name)) + '</span>' + bar(p) +
      '<span class="qr-sub">' + sub + '</span></span>' +
      '<span class="qr-pct"><b>' + pct(p.right) + ' %</b>' + (p.exact > 0 ? '<small><span class="stj">★</span> ' + pct(p.exact) + ' %</small>' : '') + '</span>' +
      '<span class="qr-chev" aria-hidden="true">›</span></button>';
  }
  // Forklaringslinjen over listerne: hvad procenten og ★ betyder. Står én gang pr. skærm.
  // Overlevelse har ingen præcise årstal i listerne, så der står kun procenten.
  function renderForklaring() {
    var txt = quizMode() === "mestring"
      ? '<span><b>%</b> = rigtige i første forsøg</span><span><span class="stj">★</span> = årstallet ramt præcist</span>'
      : '<span><b>%</b> = kort lagt uden fejl</span>';
    document.querySelectorAll("[data-forklaring]").forEach(function (el) { el.innerHTML = txt; });
  }
  function renderCats() {
    renderForklaring();
    $("#quiz-cats").innerHTML = categories().map(function (cat, i) {
      var n = cat.sets.length, sub = n === 1 ? cardCount(cat.sets[0].id) + " kort" : n + " quizzer";
      // Kategoriens segl og farve: den store quiz (sættet uden kunQuiz), ellers det første sæt
      var main = cat.sets.filter(function (d) { return !d.kunQuiz; })[0] || cat.sets[0];
      return row('data-cat="' + i + '"', seal(main), cat.name, sub, catProgress(cat), main);
    }).join("") || '<p class="muted">Der er ingen aktive kortsæt.</p>';
  }
  var curCat = null, curSet = null;
  function renderCat(i) {
    var cat = categories()[i]; curCat = i; renderForklaring();
    $("#quizcat-title").textContent = cat.name;
    $("#quiz-sets").innerHTML = cat.sets.map(function (d) {
      return row('data-set="' + esc(d.id) + '"', seal(d), d.name, cardCount(d.id) + " kort" + (d.description ? " · " + esc(d.description) : ""), progress(d.id), d);
    }).join("");
  }
  function renderSet(setId) {
    var d = Sets.get(setId), s = getScore(setId), total = cardCount(setId); curSet = setId;
    $("#quizset-title").textContent = glue(d.name);
    $("#quizset-meta").innerHTML = '<span class="quiz-count">' + total + ' kort</span>' + (d.description ? esc(d.description) : "");
    // Dine 5 bedste i den valgte quiztilstand. Det nyeste resultat på listen fremhæves.
    var mode = quizMode(), list = topList(setId, mode), newest = 0;
    list.forEach(function (r) { if (r.d && r.d > newest) newest = r.d; });
    $("#quizset-best-label").textContent = "Dine 5 bedste i " + (mode === "mestring" ? "Mestring" : "Overlevelse");
    $("#quizset-best").innerHTML = list.length ? '<ol class="top5">' + list.map(function (r, i) {
      var who = r.n ? '<span class="t5-who">' + esc(r.n) + '</span>' : '';
      var main = mode === "mestring"
        ? '<b class="t5-score">' + pct(r.right / r.total) + ' %</b><span class="t5-det">' + who + r.right + ' af ' + r.total + ' rigtige · <span class="stj">★</span> ' + r.exact + ' · ⏱ ' + time(r.ms) + '</span>'
        : '<b class="t5-score">' + r.placed + '<small>/' + r.total + '</small></b><span class="t5-det">' + who + 'kort uden fejl' + (r.exact ? ' · <span class="stj">★</span> ' + r.exact : '') + '</span>';
      var nyest = r.d && r.d === newest;
      var dato = r.d ? new Date(r.d).toLocaleDateString("da-DK", { day: "numeric", month: "short" }) : "";
      return '<li class="t5-row' + (nyest ? ' t5-new' : '') + '"><span class="t5-rank" aria-label="Nr. ' + (i + 1) + '">' + (i + 1) + '</span>' + main +
        '<span class="t5-date">' + (nyest ? 'Seneste' : esc(dato)) + '</span></li>';
    }).join("") + '</ol>'
      : '<div class="qb-row qb-empty"><span class="qb-none">Ikke spillet endnu. Tryk Spil for at sætte din første score.</span></div>';
    $("#quiz-play-mode").textContent = MODES[mode].name;
    var single = categories()[curCat] && categories()[curCat].sets.length === 1;
    $("#quizset-back").dataset.screen = single || curCat == null ? "quiz" : "quizcat";
  }

  /* Feltet "Dit navn" på slutskærmen. Kaldes fra js/spil.js lige efter, at resultatet er gemt.
     Vises kun, når resultatet kom i top 5. Navnet gemmes, mens man skriver. */
  function nameField(box) {
    if (!box || !lastRank || !lastEntry) return;
    var e = lastEntry, f = document.createElement("label");
    f.className = "t5-name-field";
    f.innerHTML = '<span>Dit navn på top 5</span><input type="text" maxlength="20" autocomplete="off" spellcheck="false" placeholder="Kan springes over">';
    var inp = f.querySelector("input");
    inp.value = getName();
    inp.addEventListener("input", function () {
      var n = inp.value.trim(); setName(n);
      var s = getScore(e.setId), list = s[e.key] || [];
      list.forEach(function (r) { if (r.d === e.d) { if (n) r.n = n; else delete r.n; } });
      putScore(e.setId, s);
    });
    inp.addEventListener("keydown", function (ev) { ev.stopPropagation(); if (ev.key === "Enter") inp.blur(); });
    var actions = box.querySelector(".end-actions");
    box.insertBefore(f, actions || null);
  }

  // Hold korte slutord sammen med ordet før ("del 1"), så de ikke står alene på en linje.
  // Årstallene i et navn ("år 5000 f.Kr.–1600") holdes også samlet på én linje.
  function glue(t) {
    return String(t || "").replace(/ - /g, "\u00a0- ").replace(/ (\S{1,3})$/, "\u00a0$1")
      .replace(/ år /g, " år\u00a0").replace(/ f\.Kr\./g, "\u00a0f.Kr.").replace(/–/g, "\u2060–\u2060");
  }

  /* ---- Se tidslinjen (skærmen hed før "Lær"; id'erne hedder stadig learn): hele tidslinjen i rigtig rækkefølge ----
     Kort med en video får en ▶ i prikken på tidslinjen. Tryk på ▶ eller et andet sted
     på rækken åbner (?)-boksen, hvor videoen står øverst (js/video.js). CSS: css/quiz.css under "Se tidslinjen". */
  function harVideo(c) {
    return (window.EPOKE_INDSTILLINGER || {}).visVideoer !== false && c.video && c.video.id;
  }
  function renderLearn(setId) {
    var G = window.EpokeGame, d = Sets.get(setId);
    $("#learn-title").textContent = "Se tidslinjen: " + glue(d.name);
    var cards = Sets.deckCards(setId).slice().sort(function (a, b) { return a.year - b.year; });
    $("#learn-hint").textContent = cards.some(harVideo)
      ? "Tryk på kortet for at se en video og kilder om emnet"
      : "Tryk på kortet for at se kilder om emnet";
    $("#learn-list").innerHTML = cards.map(function (c) {
      var yr = String(G ? G.year(c.year) : c.year), v = harVideo(c);
      if (c.approx && yr.indexOf("ca.") < 0) yr = "ca. " + yr;   // omtrentligt årstal
      return '<li><button class="learn-row' + (v ? ' har-video' : '') + '" data-learn="' + esc(c.id) + '">' +
        '<span class="learn-year">' + esc(yr) + '</span>' +
        (v ? '<span class="learn-dot learn-dot-video" title="Se videoen">▶</span>'
           : '<span class="learn-dot" aria-hidden="true"></span>') +
        '<span class="learn-card">' + (G ? G.card(c, { face: "year", style: "--w:96px" }) : "") + '</span>' +
        '<span class="learn-text"><b>' + esc(c.title) + '</b><span>' + esc(c.desc) + '</span></span>' +
        '</button></li>';
    }).join("");
    $("#learn-list").querySelectorAll(".pc-q").forEach(function (b) { b.remove(); });
    if (G) requestAnimationFrame(function () { G.fit($("#learn-list")); });
  }

  /* ---- Indstillinger: kort på hånden, quiztilstand og valgfrie kortsæt (fx Jul) ---- */
  function renderHand(kind) {
    var n = handSize(kind);
    $("#settings-hand-" + kind).innerHTML =
      '<span class="sh-label"><strong>Kort på hånden</strong><small>' + (kind === "duel" ? "Hver spiller starter med så mange kort" : "Gælder både Mestring og Overlevelse") + '</small></span>' +
      '<button type="button" data-hand="' + kind + '" data-d="-1" aria-label="Færre kort"' + (n <= 1 ? " disabled" : "") + '>−</button>' +
      '<output aria-live="polite">' + n + '</output>' +
      '<button type="button" data-hand="' + kind + '" data-d="1" aria-label="Flere kort"' + (n >= handMax() ? " disabled" : "") + '>+</button>';
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest("[data-hand]");
    if (!b) return;
    setHandSize(b.dataset.hand, handSize(b.dataset.hand) + Number(b.dataset.d));
    renderHand(b.dataset.hand);
  });
  var destructionSkyder = $("#settings-destruction-daempning");
  function renderDestructionDaempning() {
    var procent = Sets.destructionDaempning();
    destructionSkyder.value = procent;
    destructionSkyder.setAttribute("aria-valuetext", procent + " procent");
    $("#settings-destruction-procent").textContent = procent + " %";
  }
  destructionSkyder.addEventListener("input", function () {
    Sets.setDestructionDaempning(destructionSkyder.valueAsNumber);
    renderDestructionDaempning();
  });

  function renderSettings() {
    renderDestructionDaempning();
    renderHand("duel"); renderHand("quiz");
    var cur = quizMode();
    $("#settings-quizmode").innerHTML = Object.keys(MODES).map(function (m) {
      return '<label class="settings-set"><input type="radio" name="quizmode" data-quizmode="' + m + '"' + (m === cur ? " checked" : "") + '>' +
        '<span><strong>' + esc(MODES[m].name) + '</strong><small>' + esc(MODES[m].desc) + '</small></span></label>';
    }).join("");
    var ids = Sets.optionalIds();
    $("#settings-sets").innerHTML = ids.length ? ids.map(function (id) {
      var d = Sets.get(id);
      return '<label class="settings-set"><input type="checkbox" data-set-toggle="' + esc(id) + '"' + (Sets.isOn(id) ? " checked" : "") + '>' +
        '<span><strong>' + esc(d.name) + '</strong><small>' + esc(d.description || "") + '</small></span></label>';
    }).join("") : "";
    // Ingen valgfrie kortsæt: skjul hele afsnittet
    $("#settings-sets-label").hidden = !ids.length; $("#settings-sets").hidden = !ids.length;
  }
  document.addEventListener("change", function (e) {
    var t = e.target.closest && e.target.closest("[data-set-toggle]");
    if (t) Sets.setOn(t.dataset.setToggle, t.checked);
    var q = e.target.closest && e.target.closest("[data-quizmode]");
    if (q && q.checked) setQuizMode(q.dataset.quizmode);
  });

  /* ---- Fremgang øverst i Quiz: rigtige ud af alle kortene i alle quizzer ---- */
  function renderHome() {
    var el = $("#home-progress"); if (!el) return;
    var sets = quizSets(), played = sets.some(function (d) { return scoreFor(d.id); });
    var p = catProgress({ sets: sets });
    el.innerHTML = played
      ? '<span class="hp-label">Din fremgang</span>' + bar(p) + '<span class="hp-nums"><b>' + pct(p.right) + ' %</b>' + (p.exact > 0 ? ' · <span class="stj">★</span> ' + pct(p.exact) + ' %' : '') + '</span>'
      : '<span class="hp-label">Din fremgang</span>' + bar(p) + '<span class="hp-nums">Prøv din første quiz</span>';
    el.setAttribute("aria-label", played ? "Din fremgang: " + pct(p.right) + " procent rigtige" : "Prøv din første quiz");
  }

  /* ---- Skift skærm ---- */
  function show(name) {
    if (name === "quiz") renderCats();
    if (name === "quizcat" && curCat != null) renderCat(curCat);
    if (name === "quizset" && curSet) renderSet(curSet);
    if (name === "learn" && curSet) renderLearn(curSet);
    if (name === "quiz") renderHome();
    if (name === "settings") renderSettings();
    // EpokeGame.screen skifter skærm og husker den i browserens historik (tilbage-knappen)
    if (window.EpokeGame) window.EpokeGame.screen(name);
    else document.querySelectorAll(".screen").forEach(function (e) { e.classList.toggle("show", e.id === "scr-" + name); });
    var scr = $("#scr-" + name); if (scr) scr.scrollTop = 0;
  }
  function openSet(setId) { curSet = setId; show("quizset"); }


  // Starter den quiztilstand, der er valgt under Indstillinger
  function startGame() {
    if (!curSet || !window.EpokeGame) return;
    if (quizMode() === "overlevelse") window.EpokeGame.startSurvival(curSet);
    else window.EpokeGame.startQuiz(curSet);
  }
  $("#quiz-play").onclick = startGame;
  $("#quiz-learn").onclick = function () { show("learn"); };
  $("#learn-play").onclick = startGame;

  document.addEventListener("click", function (e) {
    var l = e.target.closest("#learn-list [data-learn]");
    // Tryk på rækken eller på ▶ åbner (?)-boksen med video, beskrivelse og kilder
    if (l) { if (window.EpokeGame) window.EpokeGame.info(l.dataset.learn); return; }
    var go = e.target.closest("[data-screen]");
    if (go) { show(go.dataset.screen); return; }
    var c = e.target.closest("#quiz-cats [data-cat]");
    if (c) {
      var cat = categories()[+c.dataset.cat]; curCat = +c.dataset.cat;
      if (cat.sets.length === 1) openSet(cat.sets[0].id); else show("quizcat");
      return;
    }
    var s = e.target.closest("#quiz-sets [data-set]");
    if (s) openSet(s.dataset.set);
  });

  /* ---- Duel: vis antal spillere i "Vælg kortsæt" med en Skift-knap ----
     Spillerne vælges på skærmen scr-local; her kan man se og skifte dem lige før start. */
  var duelPick = false;
  document.addEventListener("click", function (e) { if (e.target.closest) duelPick = !!e.target.closest("#home-play, #local-start") || (duelPick && !!e.target.closest("#deck-menu")); }, true);
  (function () {
    var dlg = $("#deck-menu"), p = $("#deck-players"); if (!dlg || !p) return;
    new MutationObserver(function () {
      if (!dlg.open) return;
      p.hidden = !duelPick;
      if (duelPick) p.innerHTML = '<span>' + esc(($("#home-count") || {}).textContent || "") + '</span><button type="button" class="link-btn" id="deck-players-change">Skift</button>';
    }).observe(dlg, { attributes: true, attributeFilter: ["open"] });
    p.addEventListener("click", function (e) {
      if (!e.target.closest("#deck-players-change")) return;
      dlg.close("back");
      var b = document.querySelector('#scr-settings [data-go="local"]'); if (b) b.click();
    });
  })();

  // Det, spillet (js/spil.js) og test kan bruge:
  window.EpokeQuiz = { quizMode: quizMode, setQuizMode: setQuizMode, handSize: handSize, setHandSize: setHandSize, scoreKey: scoreKey, getScore: getScore, saveA: saveA, saveB: saveB, topList: topList, lastRank: function () { return lastRank; }, nameField: nameField, setMisses: setMisses, misses: misses, bar: bar, cardCount: cardCount, categories: categories, show: show, openSet: openSet, get current() { return curSet; } };
})();
