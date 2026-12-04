// Kortsæt til spillet Epoke: Den kolde krig, del 1 af 2 (kun i Quiz).
// Kortene kommer fra sets/koldkrig.js og de sæt, den genbruger fra (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start og bliver ikke spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Den kolde krig". Se LÆS-MIG.md.
registerSet({
  id: "koldkrig-del1",
  name: "Den kolde krig del 1",
  description: "Fra revolution til rivalisering",
  quizCategory: "Den kolde krig",
  quizIcon: "1",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["ww2"],   // Anden Verdenskrig begynder (fra Historie)
  reuse: ["oktoberrevolutionen", "atomalderen", "jerntaeppet", "marshallhjaelpen", "berlinblokaden", "nato", "koreakrigen", "warszawapagten"],
  cards: []
});
