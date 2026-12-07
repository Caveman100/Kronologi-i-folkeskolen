/* Knappen "📲 Installer som app" på forsiden.
   Vises kun:
   - på spillets hjemmeadresse (workers.dev; localhost til test), ikke på GitHub Pages,
   - på telefoner og tablets (touch som hovedinput; ikke pc'er med touchskærm),
   - når spillet ikke allerede kører som installeret app.
   Android: knappen åbner Chromes egen installér-boks (og vises først, når Chrome tilbyder det).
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

  if (ios) {
    knap.hidden = false;
  } else {
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      tilbud = e;
      knap.hidden = false;
    });
  }
  window.addEventListener("appinstalled", function () { knap.hidden = true; tilbud = null; });

  knap.addEventListener("click", function () {
    if (tilbud) {
      tilbud.prompt();
      // Boksen kan kun bruges én gang; knappen kommer igen, hvis Chrome tilbyder det på ny
      tilbud = null;
      knap.hidden = true;
    } else if (ios && vejledning) {
      vejledning.showModal();
    }
  });
})();
