// Kortsæt til spillet Epoke: Den kolde krig, del 2 af 2 (kun i Quiz).
// Kortene kommer fra sets/koldkrig.js og de sæt, den genbruger fra (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start og bliver ikke spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Den kolde krig". Se LÆS-MIG.md.
registerSet({
  id: "koldkrig-del2",
  name: "Den kolde krig del 2",
  description: "Fra rumkapløbet til Sovjetunionens fald",
  quizCategory: "Den kolde krig",
  quizIcon: "2",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["oliekrisen"],   // Den første energikrise (fra Historiekanon)
  reuse: ["sputnik", "muren-bygges", "cubakrisen", "maanen", "vietnamkrigen-slutter", "afghanistan", "tjernobyl", "berlinmuren", "tyskland-genforenes", "sovjet-oploeses"],
  cards: []
});
