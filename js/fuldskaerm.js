/* Fuldskærm-knapperne (øverst til højre i menuerne og i spillet).
   Et tryk skifter mellem fuld skærm og almindeligt vindue.
   Browsere uden fuldskærm (fx Safari på iPhone) får ikke knapperne at se.
   CSS: css/spil.css DEL 27. */
(function () {
  var knapper = document.querySelectorAll(".fuldskaerm-knap");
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
  }

  knapper.forEach(function (k) { k.addEventListener("click", skift); });
  document.addEventListener("fullscreenchange", opdater);
  document.addEventListener("webkitfullscreenchange", opdater);
  opdater();
})();
