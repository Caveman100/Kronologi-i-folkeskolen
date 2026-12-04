/* Esc går ét trin tilbage.
   I menuerne trykker Esc på "← Tilbage"-knappen (class="back") på den skærm,
   der vises, fx Historiekanon - del 1 → Mester kronologien → forsiden.
   I spillet gør Esc det samme som knappen "Forside" (spørger "Til forsiden?").
   Er en dialog, reglerne, en infoboks eller et kortbytte i gang, lukker Esc
   kun det (det klarer browseren og js/spil.js / js/kort-info.js selv). */
(function () {
  // Ting, som Esc skal lukke først, før den går tilbage
  var aabneTing = "dialog[open], #ov-rules.show, #zoom.show, #kort-info.vis, #swap-cancel";

  // Fanges før spillets egen Esc-lytter (capture), så vi ser, om noget var åbent
  window.addEventListener("keydown", function (e) {
    if (e.key !== "Escape" || e.repeat || e.isComposing || e.defaultPrevented) return;
    if (document.querySelector(aabneTing)) return;

    var skaerm = document.querySelector(".screen.show");
    if (!skaerm || skaerm.id === "scr-home") return;

    var knap = skaerm.id === "scr-game"
      ? document.getElementById("btn-quit")
      : skaerm.querySelector(".back");
    if (knap && !knap.hidden && !knap.disabled) {
      e.preventDefault();
      knap.click();
    }
  }, true);

  /* Klik på det mørke uden for menuen virker som Esc / "← Tilbage".
     Gælder kun menuskærmene, ikke spillet og forsiden. Ved "Opret online spil"
     og i venterummet gør det ingenting, så man ikke forlader et rum ved et
     uheld. Både tryk og slip skal ske på det mørke, så et træk, der starter
     inde i menuen (fx når man markerer tekst), ikke tæller. */
  var ikkeHer = ["scr-home", "scr-game", "scr-host", "scr-wait"];
  var trykStart = null;
  document.addEventListener("pointerdown", function (e) { trykStart = e.target; }, true);
  document.addEventListener("click", function (e) {
    var skaerm = e.target;
    var start = trykStart;
    trykStart = null;
    if (e.button !== 0 || skaerm !== start) return;
    if (!skaerm.classList || !skaerm.classList.contains("screen") || !skaerm.classList.contains("show")) return;
    if (ikkeHer.indexOf(skaerm.id) !== -1) return;
    if (document.querySelector(aabneTing)) return;
    var knap = skaerm.querySelector(".back");
    if (knap && !knap.hidden && !knap.disabled) knap.click();
  });
})();
