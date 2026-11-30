// Kortsæt til spillet Epoke: Danmarks perioder, del 1 af 3 (kun i Quiz).
// Kortene kommer fra sets/tidsaldre.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et periodekort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Danmarks perioder". Se LÆS-MIG.md.
registerSet({
  id: "tidsaldre-del1",
  name: "Danmarks perioder – del 1",
  description: "Oldtiden: fra jægerstenalderen til vikingetiden",
  quizCategory: "Danmarks perioder",
  quizIcon: "1",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["solvognen"],   // Solvognen (fra Historiekanon)
  reuse: ["jaegerstenalder", "bondestenalder", "bronzealder", "aeldre-jernalder", "romersk-jernalder", "yngre-jernalder", "vikingetid"],
  cards: []
});
