/* Spilstatistik: sender små, anonyme hændelser til relayen, som viser dem på /statistik.
   Der gemmes INTET i elevernes browser (ingen nøgle, ingen cookies, intet i localStorage).
   Unikke besøgende tælles på serveren pr. dag; se relay/src/statistik.js.

   Undtagelse, kun for den, der laver spillet: åbn spillet én gang med ?statistik=fra, så
   tælles denne browser ikke med (gemmes som "htl-statistik-fra"). ?statistik=til slår det til igen.
   Det skal gøres i hver browser og på hver enhed, man tester på.

   Hændelser:
     besoeg   siden er åbnet; med hoveddomænet på siden, man kom fra (fx "google.com"; "minskole.aula.dk" sendes
              som "aula.dk"), og ?kilde= fra linket (serveren tæller kun kilder fra sin liste; andre bliver "andet")
              (land og region slår serveren selv op, så de sendes ikke herfra)
     skaerm   en af skærmene Quiz, Se tidslinjen (laer), Online eller Indstillinger er vist, eller der er klikket på Duel
     start    et spil er startet (spiltilstand, kortsæt og antal spillere)
     slut     et spil er gennemført (et spil, der startes men ikke slutter, tæller som opgivet)

   Slås til og fra med "statistik" i indstillinger.js. Er man offline, sendes intet. */
(() => {
  const INDST = window.EPOKE_INDSTILLINGER || {};
  // statistikKunFra kan være én adresse eller en liste af adresser.
  const fra = [].concat(INDST.statistikKunFra || []);

  // ?statistik=fra / ?statistik=til: tæl ikke (eller igen) denne browser med. Se øverst.
  const NOEGLE = "htl-statistik-fra";
  const valg = new URLSearchParams(location.search).get("statistik");
  let selvFra = false;
  try {
    if (valg === "fra") localStorage.setItem(NOEGLE, "1");
    if (valg === "til") localStorage.removeItem(NOEGLE);
    selvFra = localStorage.getItem(NOEGLE) === "1";
  } catch { /* uden localStorage tælles man med som alle andre */ }
  if (valg === "fra" || valg === "til") {
    // Fjern ?statistik= fra adressen, så linket ikke deles videre ved en fejl.
    const u = new URL(location.href);
    u.searchParams.delete("statistik");
    history.replaceState(history.state, "", u.pathname + u.search + u.hash);
    alert(selvFra ? "Statistik er slået fra i denne browser. Dine besøg og spil tælles ikke med."
      : "Statistik er slået til igen i denne browser.");
  }

  // navigator.webdriver: browseren styres af et program (test eller robot), så den tælles ikke.
  const til = INDST.statistik !== false && !selvFra && !navigator.webdriver && fra.includes(location.origin) && INDST.statistikAdresse;

  function send(haendelse) {
    if (!til || !navigator.onLine) return;
    try {
      // keepalive: hændelsen kommer også frem, hvis siden lukkes lige bagefter.
      fetch(INDST.statistikAdresse, {method: "POST", body: JSON.stringify(haendelse),
        credentials: "omit", referrerPolicy: "no-referrer", keepalive: true}).catch(() => {});
    } catch { /* Statistik må aldrig stoppe spillet. */ }
  }

  // Hvilke skærme (id i index.html) der tælles, og hvad de hedder i statistikken.
  // Duel har ingen egen skærm: knappen på forsiden går direkte til valg af kortsæt,
  // så den tælles som et klik på knappen (id "home-play").
  const SKAERME = {"scr-quiz": "quiz", "scr-learn": "laer",
    "scr-host": "online", "scr-join": "online", "scr-settings": "indstillinger"};

  function foelgSkaerme() {
    document.getElementById("home-play")?.addEventListener("click", () => send({type: "skaerm", skaerm: "duel"}));
    for (const [id, navn] of Object.entries(SKAERME)) {
      const el = document.getElementById(id);
      if (!el) continue;
      let vist = el.classList.contains("show");
      // Spillet viser en skærm ved at give den klassen "show".
      new MutationObserver(() => {
        const nu = el.classList.contains("show");
        if (nu && !vist) send({type: "skaerm", skaerm: navn});
        vist = nu;
      }).observe(el, {attributes: true, attributeFilter: ["class"]});
    }
  }

  // Kaldes af spillet (js/spil.js) hver gang spillebordet tegnes.
  // state.v er rundens id: tidspunktet, hvor kortene blev givet.
  const startet = new Set(), slut = new Set();
  window.epokeStatistik = (state, rolle) => {
    if (!state || rolle === "guest") return; // online tæller værten runden for alle
    const runde = state.v;
    if (!startet.has(runde)) {
      startet.add(runde);
      const s = state.settings || {};
      let tilstand = rolle === "local" ? "lokal" : "online";
      if (s.mode === "infinite") tilstand = "overlevelse";
      if (s.mode === "quiz") tilstand = s.practice ? "oev" : "mestring";
      const saet = window.TimelineSets?.get(s.set);
      send({type: "start", runde, tilstand, saet: s.set, saetNavn: saet?.name || s.set,
        pladser: (state.players || []).length});
    }
    if (state.phase === "end" && !slut.has(runde)) {
      slut.add(runde);
      send({type: "slut", runde});
    }
  };

  // Hvor kom man fra? Kun hoveddomænet sendes (de sidste to led, fx "aula.dk"; tre ved fx "bbc.co.uk"),
  // aldrig hele adressen eller underdomæner, der kan pege på en bestemt skole.
  function besoeg() {
    const b = {type: "besoeg"};
    try {
      const h = new URL(document.referrer).hostname.toLowerCase();
      const led = h.split(".").filter(Boolean);
      const hoved = led.slice(/\.(co|com|org|net|ac|gov|edu)\.[a-z]{2}$/.test("." + h) ? -3 : -2).join(".");
      if (h && h !== location.hostname && hoved) b.henvisning = hoved.slice(0, 80);
    } catch { /* ingen henvisning */ }
    // ?kilde=nyhedsbrev i et link, du selv deler.
    const k = (new URLSearchParams(location.search).get("kilde") || "").toLowerCase()
      .replace(/[^a-z0-9æøå-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 30);
    if (k) b.kilde = k;
    return b;
  }

  send(besoeg());
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", foelgSkaerme);
  else foelgSkaerme();
})();
