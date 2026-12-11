/* Fuldskærm-knapperne (øverst til højre i menuerne og i spillet).
   Et tryk skifter mellem fuld skærm og almindeligt vindue.
   Browsere uden fuldskærm (fx Safari på iPhone) får ikke knapperne at se.
   CSS: css/spil.css DEL 27. */
(function () {
  // Flyt den samme knapgruppe mellem forsidens ramme og vinduets hjørne.
  var forside = document.getElementById("scr-home");
  var ramme = forside.querySelector(".hero");
  var menuKnapper = document.getElementById("menu-knapper");
  function placerMenuKnapper() {
    var placering = forside.classList.contains("show") ? ramme : document.body;
    if (menuKnapper.parentElement !== placering) placering.append(menuKnapper);
  }
  placerMenuKnapper();
  new MutationObserver(placerMenuKnapper).observe(forside, { attributes: true, attributeFilter: ["class"] });

  var knapper = document.querySelectorAll(".fuldskaerm-knap");
  // "Tilbage til fuld skærm" i spillet: kun på telefoner/tablets, når browseren selv forlod fuld skærm
  var igen = document.getElementById("btn-fuld-igen");
  var touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
  var varFuld = false, selvAfsluttet = false;
  var rod = document.documentElement;
  // Installeret som app (fra manifest.webmanifest) er spillet allerede i fuld skærm, så knappen er overflødig
  var somApp = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
  var kanFuldskaerm = !somApp && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);

  if (!kanFuldskaerm) {
    knapper.forEach(function (k) { k.hidden = true; });
    return;
  }

  function erFuldskaerm() {
    return !!(document.fullscreenElement || document.webkitFullscreenElement);
  }

  function skift() {
    if (erFuldskaerm()) {
      selvAfsluttet = true;
      (document.exitFullscreen || document.webkitExitFullscreen).call(document);
    } else {
      var p = (rod.requestFullscreen || rod.webkitRequestFullscreen).call(rod);
      if (p && p.catch) p.catch(function () {});
    }
  }

  // Ikon og tekst følger, om skærmen er fuld (også når man trykker Esc).
  function opdater() {
    var fuld = erFuldskaerm();
    knapper.forEach(function (k) {
      k.classList.toggle("on", fuld);
      k.setAttribute("aria-pressed", String(fuld));
      k.title = fuld ? "Afslut fuld skærm" : "Fuld skærm";
    });
    if (igen) {
      if (fuld) igen.hidden = true;
      else if (varFuld && !selvAfsluttet && touch) igen.hidden = false;
    }
    varFuld = fuld;
    selvAfsluttet = false;
  }

  knapper.forEach(function (k) { k.addEventListener("click", skift); });
  if (igen) igen.addEventListener("click", function () { igen.hidden = true; if (!erFuldskaerm()) skift(); });
  document.addEventListener("fullscreenchange", opdater);
  document.addEventListener("webkitfullscreenchange", opdater);
  opdater();
})();
