// Kortsæt til spillet Epoke: Historiekanon, del 3 af 3 (kun i Quiz).
// Kortene kommer fra sets/kanon.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et kanonkort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Historiekanon". Se LÆS-MIG.md og docs/beslutninger-quiz.md.
registerSet({
  id: "kanon-del3",
  name: "Historiekanon del 3",
  description: "Fra 1900-tallet til 2000-tallet",
  quizCategory: "Historiekanon",
  quizIcon: "3",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["maanen"],   // Månelandingen (fra Den kolde krig)
  reuse: ["valgret", "genforeningen", "kanslergade", "joedeaktionen", "menneskerettigheder", "rigsfaellesskabet", "oliekrisen", "berlinmuren", "maastricht", "911"],
  cards: []
});
