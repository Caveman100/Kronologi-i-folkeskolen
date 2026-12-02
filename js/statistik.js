/* Spilstatistik: sender små, anonyme hændelser til relayen, som viser dem på /statistik.
   Der gemmes INTET i browseren (ingen nøgle, ingen cookies, intet i localStorage).
   Unikke besøgende tælles på serveren pr. dag; se relay/src/statistik.js.

   Hændelser:
     besoeg   siden er åbnet
     skaerm   en af skærmene Quiz, Lær, Online eller Indstillinger er vist, eller der er klikket på Duel
     start    et spil er startet (spiltilstand, kortsæt og antal spillere)
     slut     et spil er gennemført (et spil, der startes men ikke slutter, tæller som opgivet)

   Slås til og fra med "statistik" i indstillinger.js. Er man offline, sendes intet. */
(() => {
  const INDST = window.EPOKE_INDSTILLINGER || {};
  // statistikKunFra kan være én adresse eller en liste af adresser.
  const fra = [].concat(INDST.statistikKunFra || []);
  const til = INDST.statistik !== false && fra.includes(location.origin) && INDST.statistikAdresse;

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

  send({type: "besoeg"});
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", foelgSkaerme);
  else foelgSkaerme();
})();
