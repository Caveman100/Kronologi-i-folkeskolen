/* Knappen "📲 Installer som app" på forsiden.
   Vises kun:
   - på spillets hjemmeadresse (workers.dev; localhost til test), ikke på GitHub Pages,
   - på telefoner og tablets (touch som hovedinput; ikke pc'er med touchskærm),
   - når spillet ikke allerede kører som installeret app.
   Android: knappen vises altid; den åbner Chromes egen installér-boks, når Chrome
   tilbyder den, og ellers vejledningen. Er appen allerede installeret på telefonen,
   skjules knappen (getInstalledRelatedApps + related_applications i manifestet).
   iPhone/iPad: knappen åbner vejledningen <dialog id="app-dialog"> i index.html.
   Appens navn, ikoner og farver står i manifest.webmanifest. */
(function () {
  var knap = document.getElementById("btn-app");
  var vejledning = document.getElementById("app-dialog");
  if (!knap) return;

  var host = location.hostname;
  var hjem = /\.workers\.dev$/.test(host) || host === "localhost" || host === "127.0.0.1";
  var touch = matchMedia("(hover: none) and (pointer: coarse)").matches;
  var somApp = matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches || navigator.standalone === true;
  if (!hjem || !touch || somApp) return;

  // iPadOS udgiver sig for at være en Mac, men har touch
  var ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var tilbud = null; // Chromes installér-boks, gemt til knappen trykkes

  knap.hidden = false;
  var trin = document.getElementById(ios ? "app-trin-ios" : "app-trin-android");
  var andre = document.getElementById(ios ? "app-trin-android" : "app-trin-ios");
  if (trin) trin.hidden = false;
  if (andre) andre.hidden = true;
  if (!ios) {
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      tilbud = e;
    });
    // Allerede installeret som app på denne telefon: ingen grund til knappen
    if (navigator.getInstalledRelatedApps) {
      navigator.getInstalledRelatedApps().then(function (apps) {
        if (apps && apps.length) knap.hidden = true;
      }).catch(function () {});
    }
  }
  window.addEventListener("appinstalled", function () { knap.hidden = true; tilbud = null; });

  knap.addEventListener("click", function () {
    if (tilbud) {
      tilbud.prompt();
      tilbud = null;   // boksen kan kun bruges én gang; næste tryk viser vejledningen
    } else if (vejledning) {
      vejledning.showModal();
    }
  });
})();
