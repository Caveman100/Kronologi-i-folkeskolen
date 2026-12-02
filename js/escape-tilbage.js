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
})();
