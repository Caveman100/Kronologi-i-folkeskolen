/* ==========================================================================
   KORTSÆT-REGISTRET  (js/kortsaet.js)
   ==========================================================================
   Holder styr på alle kortsæt. Hver fil i sets/ kalder registerSet({...}),
   og spillet (js/spil.js) spørger herefter registret om kort, bunker,
   startkort, menu, musik og udseende via window.TimelineSets.

   Rækkefølgen af <script src="sets/...">-linjerne i index.html bestemmer
   rækkefølgen i menuen "Vælg kortsæt". Det første sæt er standard.

   Hvilke felter et sæt og et kort kan have, er beskrevet i LÆS-MIG.md.
   ========================================================================== */

// Kortbilleder: kort-id -> billedadresse. Spillet slår op her, når et kort tegnes.
window.EMBED = {};

window.TimelineSets = (function () {
  var sets = [];            // alle sæt i den rækkefølge, de er registreret
  var byId = {};            // sæt-id -> sæt
  var setOf = new Map();    // kort -> det sæt, kortet kommer fra
  var audio = {};           // sæt-id -> sættets musik (oprettes først, når den skal spilles)

  // Kaldes af hver sætfil. Udfylder manglende felter og husker sættet.
  function registerSet(def) {
    if (!def || !def.id) { console.error("registerSet: sættet mangler et id", def); return; }
    if (byId[def.id]) { console.error("registerSet: id findes allerede: " + def.id); return; }
    def.name = def.name || def.id;
    def.cards = def.cards || [];
    def.startCards = def.startCards || [];
    def.images = def.images || ("images/" + def.id + "/");
    def.cards.forEach(function (card) {
      if (!card.id || card.year == null || !card.title) { console.error("Kort i sættet " + def.id + " mangler id, year eller title", card); return; }
      // Teksten nederst på kortet: kortets label, ellers sættets label, ellers sættets navn.
      // label: "" (tom tekst) giver et kort helt uden etiket (bruges af sets/anker.js).
      card.set = card.label != null ? card.label : (def.label != null ? def.label : def.name);
      if (card.era == null) card.era = def.name;  // bestemmer kortets farver
      if (card.desc == null) card.desc = "";
      if (card.tip == null) card.tip = "";
      // Billedet: en fuld adresse bruges som den er; ellers ligger filen i sættets billedmappe.
      if (card.image) window.EMBED["kort/" + card.id] = /^(https?:|data:|\/)/.test(card.image) ? card.image : def.images + card.image;
    });
    sets.push(def); byId[def.id] = def;
  }

  // Alle kort fra alle sæt (undtagen "combine"-sæt, der ikke har egne kort).
  // Et kort-id, der findes to gange, springes over og skrives i konsollen (F12).
  var all = null;
  function allCards() {
    if (all) return all;   // beregnes kun én gang
    var seen = {};
    all = [];
    sets.forEach(function (def) {
      if (def.combine) return;
      def.cards.forEach(function (card) {
        if (!card.id || card.year == null || !card.title) return;
        if (seen[card.id]) { console.error("Kort-id findes to gange: " + card.id + " (" + seen[card.id] + " og " + def.id + ")"); return; }
        seen[card.id] = def.id; setOf.set(card, def); all.push(card);
      });
    });
    return all;
  }

  // Find et sæt ud fra id. Ukendt id giver det første sæt, der vises i menuen "Vælg kortsæt".
  function get(id) { return byId[id] || sets.filter(inMenu)[0] || sets[0]; }

  // Valgfrie kortsæt (fx Jul) kan slås til og fra under "Indstillinger" på forsiden.
  // Standarden står i indstillinger.js (valgfrieKortsaet); spillerens eget valg
  // gemmes i browseren som "htl-saet-<id>" og går forud for standarden.
  function isEnabled(id) {
    var aktive = (window.EPOKE_INDSTILLINGER || {}).aktiveKortsaet || {};
    return aktive[id] !== false;
  }
  function optionalIds() {
    var o = (window.EPOKE_INDSTILLINGER || {}).valgfrieKortsaet || {};
    return Object.keys(o).filter(function (id) { return byId[id] && isEnabled(id); });
  }
  function isOn(id) {
    if (!isEnabled(id)) return false;
    var o = (window.EPOKE_INDSTILLINGER || {}).valgfrieKortsaet || {};
    if (!(id in o)) return true;
    try { var v = localStorage.getItem("htl-saet-" + id); if (v !== null) return v === "true"; } catch (e) {}
    return !!o[id];
  }
  function setOn(id, on) { try { localStorage.setItem("htl-saet-" + id, on ? "true" : "false"); } catch (e) {} }
  // Vises sættet i Quiz-menuen?
  function shown(d) { return d.menu !== false && isOn(d.id); }
  // Vises sættet i menuen "Vælg kortsæt" (Duel og online)? Sæt med kunQuiz: true (fx dele af en quiz) gør ikke.
  function inMenu(d) { return shown(d) && !d.kunQuiz; }

  // Kortene i bunken for et sæt: sættets egne kort + kort fra "include"-sæt
  // + enkeltkort fra "reuse". Et "combine"-sæt får alle kort (undtagen sæt med inTotal: false).
  function deckCards(id) {
    var def = get(id);
    if (!def) return [];
    if (def.combine) return allCards().filter(function (c) { return setOf.get(c).inTotal !== false; });
    var inc = def.include || [], reuse = def.reuse || [];
    return allCards().filter(function (c) { var s = setOf.get(c); return s === def || inc.indexOf(s.id) >= 0 || reuse.indexOf(c.id) >= 0; });
  }

  // De kort, der ligger på tidslinjen fra start (startCards i sætfilen, ellers det første kort).
  function startCards(id) {
    var def = get(id);
    if (!def) return [];
    if (def.startCards.length) return def.startCards.slice();
    var deck = deckCards(id);
    return deck.length ? [deck[0].id] : [];
  }

  // Startkortene til ét spil. Der trækkes lige så mange kort, som sættets
  // startCards angiver, men tilfældigt, så det ikke er de samme hver gang.
  // De spredes i tid: bunken sorteres efter årstal og deles i lige store dele,
  // og der tages ét tilfældigt kort fra hver del.
  // Sæt i indstillingen fasteStartkort (fx Jul) bruger altid deres faste startCards.
  // avoid: kort-id'er, der ikke må blive startkort (fx kortene i "Øv fejl").
  function pickStartCards(id, avoid) {
    var def = get(id);
    if (!def) return [];
    var faste = (window.EPOKE_INDSTILLINGER || {}).fasteStartkort || [];
    if (faste.indexOf(def.id) >= 0) return startCards(id);
    var n = startCards(id).length;
    avoid = avoid || [];
    var deck = deckCards(id).filter(function (c) { return avoid.indexOf(c.id) < 0; });
    if (deck.length <= n) return startCards(id);   // for få kort: brug de faste
    deck.sort(function (a, b) { return a.year - b.year; });
    var valgt = [];
    for (var i = 0; i < n; i++) {
      var fra = Math.floor(i * deck.length / n), til = Math.floor((i + 1) * deck.length / n);
      valgt.push(deck[fra + Math.floor(Math.random() * (til - fra))].id);
    }
    return valgt;
  }

  // Ankerkortene (ankre i sætfilen): kort fra andre sæt, der ligger på tidslinjen fra start
  // i Quiz, så alle sættets egne kort bliver spurgt. null = sættet har ingen ankre
  // (så bruges de almindelige startkort). Ankre bruges ikke i Duel og online spil.
  function anchors(id) {
    var def = get(id);
    if (!def || !def.ankre || !def.ankre.length) return null;
    var known = {}, deck = {};
    allCards().forEach(function (c) { known[c.id] = 1; });
    deckCards(id).forEach(function (c) { deck[c.id] = 1; });
    var ok = def.ankre.filter(function (a) {
      if (!known[a]) { console.error("Ankerkortet " + a + " i sættet " + def.id + " findes ikke (er dets sætfil med i index.html?)"); return false; }
      if (deck[a]) { console.error("Ankerkortet " + a + " er selv et kort i sættet " + def.id + " og springes over"); return false; }
      return true;
    });
    return ok.length ? ok : null;
  }

  // Gør tekst sikker at sætte ind i HTML (så fx "<" ikke tolkes som et tag).
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function menuLook(d) {
    if (d.menuStyle === "home") return ' class="set-home"';
    return d.menuColor ? ' class="set-accent" style="--set-accent:' + esc(d.menuColor) + '"' : "";
  }

  // Duel bruger samme Alinea-kategori som Quiz. Online viser sættene enkeltvis.
  function buildMenu(box, view) {
    var menu = sets.filter(inMenu);
    if (view === "alinea") menu = menu.filter(function (d) { return d.quizCategory === "Alinea"; });
    var groupShown = false, first = true;
    box.innerHTML = menu.map(function (d) {
      var look = menuLook(d);
      if (view === "duel" && d.quizCategory === "Alinea") {
        if (groupShown) return "";
        groupShown = true;
        return '<button type="button" data-deck-alinea' + look + '><strong>Alinea</strong><span aria-hidden="true">›</span></button>';
      }
      var checked = first && view !== "alinea" ? " checked" : "";
      first = false;
      var name = view === "alinea" ? d.name.replace(/^Alinea /, "") : d.name;
      return '<label' + look + '><input type="radio" name="cards" value="' + esc(d.id) + '"' + checked + '><span><strong>' + esc(name) + '</strong><small>' + esc(d.description || "") + '</small></span></label>';
    }).join("");
    if (!menu.length) box.innerHTML = '<p>Der er ingen aktive kortsæt.</p>';
  }

  var destructionDaempningNoegle = "htl-destruction-daempning";
  var valgtDestructionDaempning;
  try {
    var gemtDaempning = localStorage.getItem(destructionDaempningNoegle);
    if (/^\d{1,3}$/.test(gemtDaempning) && Number(gemtDaempning) <= 100) {
      valgtDestructionDaempning = Number(gemtDaempning);
    }
  } catch (e) {}

  function destructionDaempning() {
    return valgtDestructionDaempning ?? window.EPOKE_INDSTILLINGER?.spilMotivFiltre?.oedelaeggelse?.daempning ?? 0;
  }

  function setDestructionDaempning(procent) {
    valgtDestructionDaempning = procent;
    try { localStorage.setItem(destructionDaempningNoegle, String(procent)); } catch (e) {}
  }

  function anvendSpillebord(id) {
    var rod = document.documentElement;
    if (rod.hasAttribute("data-tidslinjemockup")) return;
    var indstillinger = window.EPOKE_INDSTILLINGER || {};
    var motiv = indstillinger.spilMotivEfterKortsaet?.[id] ?? indstillinger.spilMotiv;
    var filtre = indstillinger.spilMotivFiltre?.[motiv];
    if (["vildmark", "oedelaeggelse"].includes(motiv)) rod.dataset.spilmotiv = motiv;
    else delete rod.dataset.spilmotiv;
    rod.style.setProperty("--spilfilter-styrke", (filtre?.billedfilter ?? 0) / 100);
    var lys = (filtre?.lysstyrke ?? 0) / 100;
    var lysfilter = "brightness(" + (1 + lys) + ")";
    // Lysning mod hvid undgår klipning af de enkelte farvekanaler.
    if (lys > 0) lysfilter = "invert(1) brightness(" + (1 - lys) + ") invert(1)";
    rod.style.setProperty("--spil-lysfilter", lysfilter);
    rod.dataset.tidslinjetoning = filtre?.toning ?? "klassisk";
    var daempning = motiv === "oedelaeggelse" ? destructionDaempning() : filtre?.daempning ?? 0;
    rod.style.setProperty("--tidslinje-daempning", daempning + "%");
  }

  // Skifter spillebordets udseende og særregler for baggrund og sne efter kortsættet.
  function applyLook(id) {
    var b = document.body, def = id ? get(id) : null;
    anvendSpillebord(def?.id);
    sets.forEach(function (d) { b.classList.remove("set-" + d.id); });
    if (def) b.classList.add("set-" + def.id);
    b.classList.toggle("set-bg", !!(def && def.background));
    b.classList.toggle("set-snow", !!(def && def.snow));
    // Stien gøres til en fuld adresse, så den peger rigtigt, selv om CSS-filen ligger i mappen css/.
    if (def && def.background) document.documentElement.style.setProperty("--set-bg", 'url("' + new URL(def.background, document.baseURI).href + '")');
    // Sættets navn øverst i spilskærmen (kun vist på computer, css/spil.css DEL 37).
    var titel = document.querySelector("#scr-game .spil-titel");
    if (titel) titel.textContent = def ? def.name : "";
  }

  // Sættets egen musik (music i sætfilen), eller null, hvis sættet ikke har nogen.
  function musicFor(id) {
    var def = id ? get(id) : null;
    if (!def || !def.music) return null;
    if (!audio[def.id]) { audio[def.id] = new Audio(def.music); audio[def.id].loop = true; }
    return audio[def.id];
  }
  function allMusic() { return Object.keys(audio).map(function (k) { return audio[k]; }); }
  function pauseAllMusic() { allMusic().forEach(function (a) { a.pause(); }); }

  // Opslag: kort-id -> emoji / Wikipedia-titel.
  function emojis() { var o = {}; allCards().forEach(function (c) { if (c.emoji) o[c.id] = c.emoji; }); return o; }
  function wikiTitles() { var o = {}; allCards().forEach(function (c) { if (c.wikiTitle) o[c.id] = c.wikiTitle; }); return o; }

  // Sætter sættenes credits (credits i sætfilen) ind i dialogen "Kilder", når siden er indlæst.
  function addCredits() {
    var ul = document.getElementById("credits-music"), box = document.getElementById("credits-sets");
    // Kun sæt, der er slået til i aktiveKortsaet (indstillinger.js), får deres kilder vist i "Kilder".
    var aktive = sets.filter(function (d) { return isEnabled(d.id); });
    aktive.slice().reverse().forEach(function (d) { if (d.credits && d.credits.music && ul) ul.insertAdjacentHTML("afterbegin", d.credits.music); });
    aktive.forEach(function (d) { if (d.credits && d.credits.html && box) box.insertAdjacentHTML("beforeend", d.credits.html); });
  }
  document.addEventListener("DOMContentLoaded", addCredits);

  // Det, resten af spillet kan bruge:
  return {
    register: registerSet, list: function () { return sets.slice(); }, get: get,
    shown: shown, inMenu: inMenu, anchors: anchors, optionalIds: optionalIds, isOn: isOn, setOn: setOn, firstId: function () { var d = get(); return d ? d.id : "kanon"; },
    allCards: allCards, deckCards: deckCards, startCards: startCards, pickStartCards: pickStartCards, buildMenu: buildMenu, applyLook: applyLook,
    musicFor: musicFor, allMusic: allMusic, pauseAllMusic: pauseAllMusic, emojis: emojis, wikiTitles: wikiTitles,
    destructionDaempning: destructionDaempning, setDestructionDaempning: setDestructionDaempning
  };
})();

// Sætfilerne kalder blot registerSet({...}).
window.registerSet = window.TimelineSets.register;
