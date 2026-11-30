// Kortsæt til spillet Epoke: Danmarks perioder, del 2 af 3 (kun i Quiz).
// Kortene kommer fra sets/tidsaldre.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et periodekort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Danmarks perioder". Se LÆS-MIG.md.
registerSet({
  id: "tidsaldre-del2",
  name: "Danmarks perioder – del 2",
  description: "Fra middelalderen til guldalderen",
  quizCategory: "Danmarks perioder",
  quizIcon: "2",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["columbus"],   // Columbus når Amerika (fra Historiekanon)
  reuse: ["middelalder", "renaessance", "enevaelde", "oplysningstid", "guldalder"],
  cards: []
});
