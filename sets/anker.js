// Kortsæt til spillet Epoke: Ankerkort, en del af grundsættet.
// Kort, der ikke hører til Historiekanon, Danmarks perioder eller Den kolde krig, men bruges som
// ankerkort i Quiz-delene (de ligger på tidslinjen fra start, så alle sættets egne kort bliver spurgt).
// Andre sæt kan også genbruge kortene med "reuse".
// Billederne ligger i images/anker/.
registerSet({
  id: "anker",
  name: "Ankerkort",
  description: "Forbindelseskort mellem Quiz-dele",
  menu: false,     // vises hverken i "Vælg kortsæt" eller i Quiz
  label: "",       // kortene får ingen etiket nederst
  cards: [
    {"id": "jesus", "year": -4, "approx": true, "title": "Jesus fødes", "desc": "Jesus fødes. Hans liv og lære bliver grundlaget for kristendommen.", "tip": "Kilder:\nMüller, M. (2026, 25. februar). Jesus Kristus. Lex.\nBillede: Paris Orlando. Adoration of the sheperds - Matthias Stomer [Billede]. Wikimedia Commons. Offentligt domæne.", "era": "Antikken", "canon": false, "emoji": "⭐", "image": "jesus.jpg", "sources": [{"title": "Jesus Kristus – lex.dk", "url": "https://lex.dk/Jesus_Kristus"}]},
    {"id": "stavnsbaand-indfoeres", "billedPosition": "center 0%", "year": 1733, "title": "Stavnsbåndet indføres", "desc": "Unge bondekarle stikker tit af fra godset, når de skal være soldater. Samtidig er der krise i landbruget, og godsejerne mangler folk til at drive gårdene. Nu bestemmer kongen, at mænd fra bondestanden ikke må forlade det gods, hvor de er født, uden godsejerens tilladelse. Kvinderne er ikke bundet. For de unge mænd betyder det, at de skal blive, hvor godsejeren har brug for dem.", "tip": "Kilder:\nStavnsbåndsforordningen. (2026, 13. marts). I Danmarkshistorien. Lex.dk.\nDahl, C. L. (2024, januar). Historiekanon 13: Stavnsbåndets ophævelse. Faktalink.\nBillede: Johann Salomon Wahl. Christian VI, King of Denmark [Billede]. Wikimedia Commons. Offentligt domæne.", "sources": [{"title": "Stavnsbåndsforordningen – Danmarkshistorien", "url": "https://danmarkshistorien.lex.dk/Stavnsb%C3%A5ndsforordningen,_4._februar_1733"}, {"title": "Stavnsbåndets ophævelse – faktalink.dk", "url": "https://faktalink.dk/emner/historiekanon-13-stavnsbandets-ophaevelse"}], "video": {"id": "Gh45di3agYQ", "title": "Stavnsbåndets ophævelse", "channel": "Sidse Kjær"}, "era": "Oplysningstiden", "emoji": "⛓️", "image": "stavnsbaand-indfoeres.jpg"},
    {"id": "ww2", "year": 1939, "title": "Anden Verdenskrig begynder", "desc": "Tyskland angriber Polen den 1. september. Storbritannien og Frankrig svarer igen ved at erklære Tyskland krig.", "tip": "Kilder:\nLammers, K. C., & Rasmussen, P. H. (2026, 8. juni). 2. Verdenskrig. Lex.\nBillede: Hans Sönnke, Bundesarchiv. Bundesarchiv Bild 183-51909-0003, Polen, Schlagbaum, deutsche Soldaten [Billede]. Wikimedia Commons. CC BY-SA 3.0 de.", "era": "1900-tallet", "canon": false, "emoji": "✈️", "image": "ww2.jpg", "sources": [{"title": "2. Verdenskrig – lex.dk", "url": "https://lex.dk/2._Verdenskrig"}]}
  ]
});
