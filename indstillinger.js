/* ==========================================================================
   INDSTILLINGER FOR SPILLET  (indstillinger.js)
   ==========================================================================

   Her kan du ændre, hvordan spillet opfører sig, uden at rode i selve koden.
   Det svarer til en ordbog (dict i Python, list i R): navn: værdi.

   Regler for at redigere:
   - Tider er i millisekunder: 1000 = 1 sekund.
   - Gem filen og genindlæs siden (Ctrl+F5).
   - Står noget galt, kan du se fejlen i browserens konsol (tryk F12).

   Farver, billeder og kortstørrelser står i css/indstillinger.css.
   ========================================================================== */

window.EPOKE_INDSTILLINGER = {

  /* ----- Tider ----- */

  // Hvor længe resultatet ("Rigtigt!" / "Forkert") vises efter et svar,
  // før turen automatisk går videre. (Før: 4800)
  visResultatMs: 2000,

  // Det samme, når man spiller alene (Quiz, Overlevelse, Øv fejl). (Før: 10000)
  visResultatAleneMs: 2000,

  // Må man gå videre med det samme ved at klikke eller trykke på en tast,
  // når man spiller alene? true = ja, false = nej (turen skifter kun af sig selv).
  klikVidereAlene: true,

  // Afstand i pixels mellem resultatboksen ("Rigtigt!" / "Forkert plads")
  // og kortene på tidslinjen. Boksen står lige over kortene.
  resultatAfstandPx: 10,

  // Hvor længe boksen "Det er turen til ..." vises, når turen skifter
  // (kun når der er 2 eller flere spillere).
  turBoksMs: 2200,

  // Infoboksen ved siden af et kort (beskrivelsen af begivenheden).
  // Med mus: boksen vises, når musen har holdt stille over kortet så længe.
  kortInfoHoverMs: 300,
  // På touchskærm: boksen vises, når man holder fingeren på kortet så længe.
  // Den forsvinder igen, når man slipper. Fingeren må gerne flytte sig lidt.
  // Dobbeltklik eller dobbelttryk på et kort åbner (i) med kilder og video.
  kortInfoLangtTrykMs: 450,

  // Hvor længe de små beskeder nederst på skærmen vises.
  beskedMs: 2600,

  // Hvor længe beskeden "... byttede ... for ..." vises, når nogen bytter kort.
  byttebeskedMs: 4200,

  // Når man trækker et kort ud til kanten af tidslinjen, ruller den.
  // Tallet er hvor mange pixels den ruller pr. skærmopdatering (ca. 60 pr. sekund),
  // altså 5 = ca. 300 pixels i sekundet. Før rullede den ca. 3. Højere tal = hurtigere.
  tidslinjeRulPx: 5,

  /* ----- Kortenes størrelse ----- */

  // Hvor store kortene er i spillet, i procent af standardstørrelsen
  // (100 = standard, 120 = 20 % bredere, 80 = 20 % smallere).
  // Er der ikke plads på skærmen, gør spillet selv kortene mindre, så de
  // passer; et højt tal virker derfor kun, hvis skærmen er stor nok.
  kortStoerrelse: {
    egne: 100,        // dine egne kort på hånden
    tidslinje: 100,   // kortene på tidslinjen
    modspiller: 90,  // modspillernes kort (100 = ca. 80 % af arealet af dine egne)
  },

  /* ----- Nyt spil ----- */

  // Antal kort, hver spiller starter med på hånden i Duel (standard; spilleren
  // kan selv ændre det under "Indstillinger" på forsiden, og browseren husker det).
  kortPaaHaanden: 5,

  // Antal byttekort pr. spiller (bruges kun med 2 eller flere spillere).
  byttekort: 1,

  // Må man svare med et årstal på kortet? (true = ja, false = nej)
  gaetAarstal: true,

  // Antal kort på hånden i Quiz, både Mestring og Overlevelse (standard;
  // spilleren kan selv ændre det under "Indstillinger" på forsiden).
  quizKortPaaHaanden: 3,

  // Hvor mange kort man højst kan vælge at have på hånden under "Indstillinger".
  maksKortPaaHaanden: 10,

  // Antal forsøg pr. kort i Quiz (tilstanden "Spil"). Efter sidste forkerte
  // forsøg lyser den rigtige plads grønt.
  quizForsoeg: 3,

  // Hvilken slags quiz "Spil" starter, indtil spilleren selv vælger under
  // "Indstillinger" på forsiden (browseren husker valget):
  //   "mestring"    = 3 forsøg pr. kort, nå 100 % (scoren tæller i "Din fremgang")
  //   "overlevelse" = én fejl, og det er slut
  quizTilstand: "mestring",

  /* ----- Forside, spillebord og menuer ----- */

  // false = forsiden med rammen og titelbilledet.
  // true = forsiden er en kollage af udklip fra kortbillederne på sort baggrund.
  kollageForside: false,

  // Forsiden kan også vise "storhed", "lundbye" eller "oprindelig".
  forsideMotiv: "oedelaeggelse",
  forsideFilterStyrke: 40, // Omkring menuen med "oedelaeggelse" eller "storhed", fra 0 til 100 procent.

  // Standard for kortsæt, som ikke har deres eget motiv nedenfor. "oprindelig" bruger den tidligere bordplade.
  spilMotiv: "vildmark",
  spilMotivEfterKortsaet: {
    "kanon-del2": "oedelaeggelse",
    "kanon-del3": "oedelaeggelse",
    "tidsaldre-del2": "oedelaeggelse",
    "tidsaldre-del3": "oedelaeggelse",
    "koldkrig-del1": "oedelaeggelse",
    "koldkrig-del2": "oedelaeggelse",
    koldkrig: "oedelaeggelse",
  },
  // Billedfilter og feltdæmpning står i procent (0–100), lysstyrke i procent (−100 til 100).
  spilMotivFiltre: {
    vildmark: { billedfilter: 1, lysstyrke: -15, toning: "sortnet-bronze", daempning: 75 },//urtilstands billedet
    oedelaeggelse: { billedfilter: 1, lysstyrke: -34, toning: "sortnet-bronze", daempning: 80 },//destruction billedet
  },

  // Menuflader: "klassisk", "knaekket-hvid", "varmt-pergament" eller "lyst-hoer".
  // De kan sammenlignes på den lokale forhåndsvisning i docs/billedmockup/.
  menuPapir: "varmt-pergament",

  /* ----- Kortsæt ----- */

  // true = sættet kan vælges, false = sættet er skjult i spillets menuer.
  // Dette går forud for spillerens gemte valg under "Indstillinger".
  aktiveKortsaet: {
    "kanon-del1": true,      // Historiekanon, del 1 (kun Quiz)
    "kanon-del2": true,      // Historiekanon, del 2 (kun Quiz)
    "kanon-del3": true,      // Historiekanon, del 3 (kun Quiz)
    kanon: true,             // Hele Historiekanon
    "tidsaldre-del1": true,  // Danmarks perioder, del 1 (kun Quiz)
    "tidsaldre-del2": true,  // Danmarks perioder, del 2 (kun Quiz)
    "tidsaldre-del3": true,  // Danmarks perioder, del 3 (kun Quiz)
    tidsaldre: true,        // Hele Danmarks perioder
    "koldkrig-del1": true,   // Den kolde krig, del 1 (kun Quiz)
    "koldkrig-del2": true,   // Den kolde krig, del 2 (kun Quiz)
    koldkrig: true,          // Hele Den kolde krig
  },

  // Kortsæt, der kan slås til og fra under "Indstillinger" på forsiden.
  // true = vist fra start, false = skjult fra start. Når en spiller slår et
  // sæt til eller fra, husker browseren valget, og det går forud for tallet her.
  // Sættets fil skal også stå i index.html. (Ubrugte sæt som Jul ligger i mappen not_in_use_files ved siden af projektet.)
  valgfrieKortsaet: {},

  // Kortene på tidslinjen fra start trækkes tilfældigt for hvert spil (lige så
  // mange som startCards i sætfilen, spredt over hele perioden). Sæt i denne
  // liste bruger i stedet altid de faste startCards fra sætfilen.
  fasteStartkort: [],

  /* ----- Lyd ----- */

  // Er lyden (musik og lydeffekter) slået til, første gang man åbner spillet?
  // true = til, false = fra. Når en spiller selv trykker på lydknappen, husker
  // browseren valget, og det går forud for denne indstilling.
  // (Browsere spiller først lyd, når man har klikket eller trykket på siden.)
  lydTilSomStandard: true,

  // Musikkens lydstyrke, fra 0 (slukket) til 1 (fuld styrke).
  musikStyrke: 0.3,

  // Første gang musikken starter, begynder den svagt og bliver gradvist
  // kraftigere. Her står hvor svagt (andel af musikStyrke) og hvor længe.
  musikStartStyrke: 0.3,
  musikIndfadningMs: 5000,

  // Forsidemusikken ("Fiddle De Dee") spiller én gang, når forsiden vises, og
  // fader ind. Når et spil starter, fader den ud, og spillets musik tager over.
  // Når den er færdig, spiller den almindelige musik videre i menuerne.
  forsideMusikStyrke: 0.23,        // lydstyrke 0 til 1 (før: 0.28)
  forsideMusikStartStyrke: 0.4,    // starter svagt: andel af forsideMusikStyrke
  forsideMusikIndfadningMs: 8000,  // hvor længe indfadningen varer (ms)
  forsideMusikUdfadningMs: 2500,   // hvor længe udfadningen varer, når spillet starter (ms)
  forsideMusikStartSek: 34.2,      // hvor i nummeret den starter (sekunder)

  // Lydeffekternes styrke (bruges kun, hvis der ligger lydfiler i mappen lyde/).
  lydeffektStyrke: 0.7,

  /* ----- Video i (?)-boksen ----- */

  // Kort med feltet "video" viser en YouTube-video i (?)-boksen (js/video.js).
  // Videoen hentes først, når eleven trykker på den. false = vis ingen videoer.
  visVideoer: true,

  // Hvor videoen hentes fra. youtube-nocookie.com er YouTubes udgave uden
  // sporings-cookies, før videoen startes.
  videoAdresse: "https://www.youtube-nocookie.com/embed/",

  /* ----- Online-spil ----- */

  // Adressen på den server (relay), der forbinder spillerne i et online spil.
  // Den kører som en Cloudflare Worker; koden ligger i mappen relay/.
  relayAdresse: "wss://epoke-relay.hebsgaard-per.workers.dev/room",

  /* ----- Spilstatistik ----- */

  // Sender anonym statistik (besøg, skærme, startede og gennemførte spil) til
  // relayen, som viser den på /statistik. Intet gemmes i elevens browser.
  // false = send ingenting.
  statistik: true,

  // Hvor statistikken sendes hen (samme Cloudflare Worker som relayen).
  statistikAdresse: "https://epoke-relay.hebsgaard-per.workers.dev/haendelse",

  // Der sendes kun statistik, når spillet er åbnet fra en af disse adresser,
  // så test på din egen computer ikke tæller med. Adresserne skal også stå i
  // STATISTIK_ORIGIN i relay/wrangler.toml.
  statistikKunFra: [
    "https://kronologi.hebsgaard-per.workers.dev",  // Cloudflare (linket, der deles)
    "https://caveman100.github.io",                // GitHub Pages
    "https://test-kronologi.hebsgaard-per.workers.dev",  // testudgaven (tæller kun i test-relayen)
  ],

  /* ----- Feedback og kontakt ----- */

  // Feedbackknapperne (forsiden, kortets (i)-boks og resultatet) sender hertil (samme relay
  // som statistikken). Svarene står under "Feedback" på /statistik. Testudgaven sender også
  // hertil; dens forslag er markeret "Test". js/feedback.js.
  feedbackAdresse: "https://epoke-relay.hebsgaard-per.workers.dev/feedback",

  // E-mailen, der vises under "Kontakt" på forsiden. Tom = knappen skjules.
  kontaktEmail: "foerellerefter@gmail.com",

  /* ----- Testudgaven ----- */

  // Grenen "test" udgives automatisk på testAdresse. Dér bruger spillet test-relayen
  // (relay/wrangler-test.toml), så online-spil og statistik fra test holdes adskilt.
  testAdresse: "test-kronologi.hebsgaard-per.workers.dev",
  testRelay: "epoke-relay-test.hebsgaard-per.workers.dev",
};

/* Åbnet fra testadressen: brug test-relayen til online-spil og statistik. */
(function () {
  var I = window.EPOKE_INDSTILLINGER;
  if (location.hostname !== I.testAdresse) return;
  I.relayAdresse = "wss://" + I.testRelay + "/room";
  I.statistikAdresse = "https://" + I.testRelay + "/haendelse";
})();


/* Online-forbindelsen kan skiftes via adressen, når spillet åbnes på localhost:
     index.html?relay=ws://localhost:8787/room   bruger en lokal relay (wrangler dev)
     index.html?relay=off                        bruger den gamle PeerJS-forbindelse
   Online-spil går normalt via relayen på HTTPS-port 443, så det også virker på skolenet. */
(function () {
  var local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
  var p = local ? new URLSearchParams(location.search).get("relay") : null;
  if (p !== "off" && p !== "ws://localhost:8787/room") p = null;
  window.HIST_RELAY = p !== "off";
  window.EPOKE_RELAY_URL = p && p !== "off" ? p : window.EPOKE_INDSTILLINGER.relayAdresse;
})();


/* kortStoerrelse sendes videre til CSS'en (css/indstillinger.css) som
   --skala-egne, --skala-tidslinje og --skala-modspiller. */
(function () {
  var k = window.EPOKE_INDSTILLINGER.kortStoerrelse || {};
  ["egne", "tidslinje", "modspiller"].forEach(function (navn) {
    var pct = Number(k[navn]);
    if (!(pct > 0)) { if (k[navn] != null) console.error("kortStoerrelse." + navn + " skal være et tal over 0, fx 100"); return; }
    document.documentElement.style.setProperty("--skala-" + navn, String(pct / 100));
  });
})();

/* Valgene for forsiden og menuerne sendes videre til CSS'en. */
(function () {
  var udseende = window.EPOKE_INDSTILLINGER;
  var rod = document.documentElement;
  if (udseende.kollageForside === true) document.body.classList.add("kollage-forside");
  if (["storhed", "oedelaeggelse", "lundbye"].includes(udseende.forsideMotiv)) rod.dataset.forsidemotiv = udseende.forsideMotiv;
  if (["storhed", "oedelaeggelse"].includes(udseende.forsideMotiv)) {
    rod.dataset.forsidefilteromraade = "menuen";
    rod.style.setProperty("--forsidefilter-styrke", udseende.forsideFilterStyrke / 100);
  }
  rod.dataset.menupapir = udseende.menuPapir;
})();
