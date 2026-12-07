// Kortsæt til spillet Epoke: Historiekanon, del 1 af 3 (kun i Quiz).
// Kortene kommer fra sets/kanon.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et kanonkort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Historiekanon". Se LÆS-MIG.md og docs/beslutninger-quiz.md.
registerSet({
  id: "kanon-del1",
  name: "Historiekanon del 1",
  description: "Fra stenalderen til 1600-tallet",
  quizCategory: "Historiekanon",
  quizIcon: "1",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["jesus"],   // Jesu fødsel (fra Ankerkort)
  reuse: ["ertebolle", "solvognen", "tutankhamon", "augustus", "harald-blaatand", "absalon", "kalmarunionen", "columbus", "reformation", "christian4"],
  cards: []
});
