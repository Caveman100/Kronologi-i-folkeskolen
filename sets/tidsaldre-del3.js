// Kortsæt til spillet Epoke: Danmarks perioder, del 3 af 3 (kun i Quiz).
// Kortene kommer fra sets/tidsaldre.js (reuse), så teksterne og kilderne står dér.
// Ankerkortet ligger på tidslinjen fra start. Det er ikke et periodekort, så alle delens kort bliver spurgt.
// Delene og den store quiz ligger i Quiz-kategorien "Danmarks perioder". Se LÆS-MIG.md.
registerSet({
  id: "tidsaldre-del3",
  name: "Danmarks perioder del 3",
  description: "Fra Grundloven til i dag",
  quizCategory: "Danmarks perioder",
  quizIcon: "3",
  kunQuiz: true,          // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["maanen"],   // Månelandingen (fra Den kolde krig)
  reuse: ["nationalstaten", "industrialisering", "velfaerdssamfund", "mellemkrigstid", "besaettelse", "kold-krig", "informationssamfund"],
  cards: []
});
