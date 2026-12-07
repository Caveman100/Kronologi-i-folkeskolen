// Kortsæt til spillet Epoke: Historiekanon, del 2 af 3 (kun i Quiz).
// Kortene kommer fra sets/kanon.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et kanonkort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Historiekanon". Se LÆS-MIG.md og docs/beslutninger-quiz.md.
registerSet({
  id: "kanon-del2",
  name: "Historiekanon del 2",
  description: "Fra 1600-tallet til 1900-tallet",
  quizCategory: "Historiekanon",
  quizIcon: "2",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["stavnsbaand-indfoeres"],   // Stavnsbåndet indføres (fra Ankerkort)
  reuse: ["westfalen", "enevaelden", "stavnsbaand", "franske-revolution", "slavehandel", "bombardementet", "grundloven", "dybbol", "faelleden", "systemskiftet"],
  cards: []
});
