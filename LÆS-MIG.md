# Epoke – før eller efter?

Et kortspil om kronologi til folkeskolen. Spillerne lægger begivenheder i rigtig rækkefølge på en fælles tidslinje.
Spillet er en almindelig hjemmeside uden server og uden byggetrin: filerne her er præcis dem, der ligger på nettet.

**Linket, der deles:** https://kronologi.hebsgaard-per.workers.dev (Cloudflare). Spillet ligger også stadig på https://caveman100.github.io/Kronologi-i-folkeskolen/ (GitHub Pages). Begge opdateres af sig selv, når du pusher til GitHub. Se afsnittet **Udgivelse** nederst.

Denne fil giver et overblik til dig, der kan programmere (fx Python eller R), men ikke kender HTML, CSS og JavaScript så godt.

## De tre sprog på 30 sekunder

| Sprog | Hvad det gør | Svarer nogenlunde til |
|---|---|---|
| **HTML** (`index.html`) | Sidens indhold og opbygning: skærme, knapper, dialoger | Strukturen i et dokument |
| **CSS** (`css/`) | Udseendet: farver, størrelser, placering, skrifttyper | Et tema i ggplot2 eller matplotlib |
| **JavaScript** (`js/`, `sets/`, `indstillinger.js`) | Opførslen: regler, klik, online-spil, lyd | Python-/R-kode |

Browseren læser `index.html`, som henter CSS- og JavaScript-filerne i en bestemt rækkefølge.

## Hvor ligger hvad?

```
index.html              Sidens opbygning (HTML). Henter alle de andre filer.
indstillinger.js        ★ Tider, antal kort, lydstyrke, online-adresse
manifest.webmanifest    Gør spillet til en app, der kan installeres (navn, fuld skærm, farver, ikoner; related_applications skal pege på den rigtige adresse)
css/
  indstillinger.css     ★ Farver, skrifttyper, billeder, kortstørrelser
  spil.css              Resten af designet, delt op i 23 afsnit
  quiz.css              Udseendet af Quiz-skærmene og fremgangen på forsiden
  malerier.css          Maleriernes beskæring og toning på forsiden og spillebordet
  skrifttyper.css       Indlæser skrifttyperne fra fonts/
fonts/                  Skrifttyperne (Cinzel, EB Garamond, IM Fell English)
js/
  kortsaet.js           Registret, som kortsættene melder sig ind i
  spil.js               Selve spillet (det meste er "minificeret", se nedenfor)
  sne.js                Sne til kortsæt med snow: true
  tur-boks.js           Boksen "Det er turen til ..."
  kort-info.js          Boksen med kortets beskrivelse ved hover / langt tryk; dobbeltklik åbner (i)
  video.js              YouTube-videoen i (?)-boksen (kort med feltet "video"; titlen vises først, når kortet er lagt)
  resultat-boks.js      Sætter boksen "Rigtigt!"/"Forkert plads" lige over tidslinjens kort
  quiz.js               Quiz-menuerne, quizsiden, Se tidslinjen og de gemte scorer
  fuldskaerm.js         Fuldskærm-knappen i menuerne og i spillet (skjult, når spillet er installeret som app)
  installer-app.js      Knappen "Installer som app" på forsiden (kun telefoner/tablets på workers.dev) og vejledningen til iPhone og Android
  escape-tilbage.js     Esc eller klik i det mørke går ét trin tilbage i menuerne og lukker (i)- og Kilder-boksen.
                        Telefonens tilbage-swipe gør det samme (koden står i spil.js efter leaveTable)
  orddeling.js          Deler lange ord i korttitlerne med bindestreg (fx Ertebøllekul-turen)
  statistik.js          Sender anonym spilstatistik til relayen (se relay/README.md)
  feedback.js           Feedbackboksen (forsiden, kortets (i)-boks, resultatet) og Kontakt
sets/*.js               ★ Kortsættene: ét sæt pr. fil
images/<sæt>/           Billeder til kortene i hvert sæt
images/*.jpg            Baggrunde, bord og kortbagside
images/app/             App-ikonet (180, 192, 512 og en mindre udgave til Androids runde ikoner)
music/                  Musik (MP3)
relay/                  Serveren til online-spil (Cloudflare Worker; deployes for sig)
wrangler.jsonc          Lægger spillet på Cloudflare (kronologi.hebsgaard-per.workers.dev)
.assetsignore           Filer, der IKKE kommer på nettet hos Cloudflare (fx relay/, docs/, CLAUDE.md)
```

★ = de filer, man oftest retter i.

## Sådan prøver du spillet på din egen computer

Dobbeltklik på `index.html`, eller start en lille webserver i mappen (det svarer bedst til GitHub Pages):

```
python -m http.server
```

Åbn derefter <http://localhost:8000> i browseren. Efter en ændring: gem filen og tryk **Ctrl+F5** i browseren.

Coles *Destruction* vises på forsiden med 40 % dæmpning omkring menuen. På spillebordet bruger Historiekanon del 1, Hele Historiekanon, Danmarks perioder del 1 og Danmarks perioder samlet *The Savage State*. De nyere dele og alle kortsæt i Den kolde krig bruger *Destruction*. Begge bruger 1 % billedfilter og Sortnet bronze. *The Savage State* har −15 % lysstyrke og 75 % ekstra feltdæmpning. *Destruction* har −34 % lysstyrke og 80 % ekstra feltdæmpning. Vælg `forsideMotiv: "lundbye"` i `indstillinger.js` for at bruge Lundbyes *Aftenlandskab med får på en kæmpehøj*, eller vælg `kollageForside: true` for at vise en kollage af kortbilleder.

Åbn [forhåndsvisningen af motiver og farver](http://localhost:8000/docs/billedmockup/) på den lokale webserver for at sammenligne billeder og farver. På fanen **Tidslinje** kan du vælge et filter inden for guldrammen og justere det med **Dæmp feltet**. På fanen **Menufarver** kan du sammenligne spillets varme pergament med de andre papirtyper. Spillets valg af motiv, toning og papir står samlet under **Forside, spillebord og menuer** i `indstillinger.js`.

I selve spillet kan du justere dæmpningen via **Indstillinger → Tidslinjen → Dæmp feltet · Destruction**. Spillet gemmer dit valg i browseren. Standardværdien står i `spilMotivFiltre.oedelaeggelse.daempning` i `indstillinger.js`.

De andre forsideforslag kan åbnes med `index.html#tidslinjen`, `index.html#montren` eller `index.html#montren-midte`. Layoutet ligger i `css/forside-forslag.css`, og billederne og deres kilder ligger i `images/forside/forslag/`.

Går noget galt, så tryk **F12** og se fanen **Console**. Fejl står med rødt.

## Typiske ændringer

| Jeg vil ... | Ret i | Hvad |
|---|---|---|
| ændre hvor længe resultatet vises efter et svar | `indstillinger.js` | `visResultatMs` (millisekunder) |
| ændre hvor længe resultatet vises, når man spiller alene (Quiz, Overlevelse) | `indstillinger.js` | `visResultatAleneMs` (millisekunder) og `klikVidereAlene` (må et klik eller en tast gå videre før?) |
| ændre hvor længe "Det er turen til ..." vises | `indstillinger.js` | `turBoksMs` |
| give spillerne flere eller færre kort | `indstillinger.js` (standarden; spillerne kan selv vælge under Indstillinger) | `kortPaaHaanden` (Duel), `quizKortPaaHaanden` (Mestring og Overlevelse), `maksKortPaaHaanden` |
| ændre antallet af byttekort | `indstillinger.js` | `byttekort` |
| slå årstalsgæt fra | `indstillinger.js` | `gaetAarstal: false` |
| ændre antal forsøg pr. kort i Quiz | `indstillinger.js` | `quizForsoeg` |
| samle kortsæt i én Quiz-kategori | `sets/<sæt>.js` | `quizCategory: "Navn"` (og evt. `quizIcon`) |
| dele en quiz op i mindre dele | ny fil `sets/<sæt>-delN.js` | se "Quizzer i dele" herunder |
| skrue op eller ned for musikken | `indstillinger.js` | `musikStyrke` (0 til 1) |
| bestemme om lyden er slået til, første gang man åbner spillet | `indstillinger.js` | `lydTilSomStandard` (true/false) |
| skrue op eller ned for forsidemusikken | `indstillinger.js` | `forsideMusikStyrke` (0 til 1) |
| skifte mellem kollage-forsiden og forsiden med titelbillede | `indstillinger.js` | `kollageForside` (true/false) |
| vælge motiv, toning og menupapir | `indstillinger.js` | `forsideMotiv`, `forsideFilterStyrke` (0–100), `spilMotiv`, `spilMotivEfterKortsaet`, `spilMotivFiltre`, `menuPapir` |
| ændre en farve | `css/indstillinger.css` | fx `--gold` |
| gøre kortene større eller mindre | `indstillinger.js` | `kortStoerrelse` (procent; de præcise grænser står i `css/indstillinger.css`: `--hw`, `--tw`, `--ow`) |
| skifte baggrund eller kortbagside | `css/indstillinger.css` | `--img-baggrund`, `--img-kortbagside` |
| rette et kort | `sets/<sæt>.js` | kortets linje |
| skjule eller vise et kortsæt | `indstillinger.js` | `aktiveKortsaet` |

## Kortsættene (`sets/*.js`)

Hver fil kalder `registerSet({...})` med en "ordbog" (som en `dict` i Python eller en navngiven `list` i R):

```js
registerSet({
  id: "klasse7",                       // unikt navn uden mellemrum
  name: "7. klasse",                   // vises i menuen
  description: "...",                  // lille tekst under navnet i menuen
  startCards: ["kort-id"],             // antal kort på tidslinjen fra start (de trækkes tilfældigt hvert spil; se fasteStartkort i indstillinger.js)
  cards: [
    { id: "dampmaskinen", year: 1769, title: "Watts dampmaskine", desc: "...", tip: "Kilder:\n...", image: "dampmaskinen.jpg", era: "Videnskabernes tid" },
  ],
});
```

- **Påkrævet** på hvert kort: `id` (unikt på tværs af *alle* sæt), `year` (negativt tal = før Kristus) og `title`.
- `desc` er beskrivelsen. Den vises i boksen ved siden af kortet, når man holder musen over det (eller holder fingeren på det på en touchskærm). Den kan læses, før kortet er lagt, så **skriv aldrig årstallet i `desc`**.
- `tip` indeholder `Kilder:` efterfulgt af én APA-reference pr. linje (`\n` = ny linje). Står der noget før `Kilder:` (fx "I historiekanonen: ..."), vises det i boksen ved siden af kortet. På Historiekanon- og periodekort vises det også sammen med beskrivelsen i (?).
- `image` er et filnavn i `images/<sæt-id>/`. Husk at tilføje billedets kreditering i dialogen "Kilder" nederst i `index.html`.
- `billedPosition` styrer, hvor billedet beskæres, når det fylder rammen. Standard er midten. Brug fx `"center 15%"` til et portræt, hvor ansigtet sidder højt i billedet.
- `era` bestemmer kortets farver: Forhistorisk tid, Oldtidens Egypten, Antikken, Middelalderen, Renæssancen, Opdagelsernes tid, Videnskabernes tid, Oplysningstiden, 1800-tallet, 1900-tallet eller 2000-tallet.
- `sources` er links til kortets informationskilder. På Historiekanon- og periodekort står de under "Information" i (?), og billedlinket hentes fra det link i `#wiki-credits`, der har kortets id i `data-billedkilde`. På de øvrige kort vises de første to links under "Læs mere".

Nyt sæt: lav `sets/<id>.js` og mappen `images/<id>/`, og tilføj `<script src="sets/<id>.js"></script>` i `index.html` sammen med de andre. Rækkefølgen dér er rækkefølgen i menuen, og det første sæt er standard.

Alle felter og reglerne for kilder står i `CLAUDE.md`.

## Quiz (spil alene)

Forsiden har knapperne **Quiz**, **Indstillinger**, **Duel** (2 spillere på samme skærm), **Opret online spil** og **Deltag med kode**. Øverst i Quiz står spillerens samlede fremgang.

Under `aktiveKortsaet` i `indstillinger.js` kan hvert sæt slås til med `true` eller skjules med `false`. Det gælder både Quiz og **Vælg kortsæt**. Sæt, der står under `valgfrieKortsaet`, kan spilleren også slå til og fra under **Indstillinger** på forsiden; browseren husker valget.

**Ubrugte kortsæt** (Jul, Historie/Classic, Alinea 7–9, Total og Art) ligger med deres billeder og musik i mappen `not_in_use_files` ved siden af projektmappen (samme mappestruktur: `sets/`, `images/`, `music/`). De er ikke i git eller på nettet. Et sæt tages i brug igen ved at flytte filerne tilbage og tilføje `<script>`-linjen i `index.html`.

- En quiz er ét kortsæt. Kortsæt med samme `quizCategory` (fx `"Alinea"`) samles i én kategori; ellers er sættet sin egen kategori. `quizIcon` er tegnet i det runde segl.
- På quizsiden: **Spil** og **Se tidslinjen** (alle kort i rækkefølge med hele teksten; kort med video har en ▶, der starter videoen). **Spil** starter den quiztype, der er valgt under **Indstillinger** på forsiden: **Mestring** (3 forsøg pr. kort, og efter en fejl må man spille et andet kort i stedet; kun første forsøg tæller; et skrevet årstal er rigtigt, hvis det hører til på den rigtige plads, og et præcist årstal giver ★) eller **Overlevelse** (én fejl og det er slut). Standarden er Overlevelse og står i `indstillinger.js` (`quizTilstand`).
- **Øv fejl** (kun de kort, man fejlede) tilbydes på slutskærmen lige efter et spil, hvor man har lavet fejl.
- Scorerne gemmes i browseren under `htl-quiz-<sæt-id>`. Slet dem i konsollen (F12) med `localStorage.clear()`.
- Procenten i en kategori og i "Din fremgang" er **rigtige ud af alle kortene tilsammen**, i den quiztype der er valgt under Indstillinger. Eksempel: Historiekanon har 10 + 10 + 10 + 30 = 60 kort, så 10 rigtige i Del 1 giver 16 %.
- Under spillet står to **live-tal** øverst til venstre, hver med sin forklaring under: **✓ rigtige** (farven går fra rød ved 0 % over gul til grøn ved 100 %; `--live-0`, `--live-50`, `--live-100` i `css/indstillinger.css`) og **★ præcise årstal** (guld). I Overlevelse står der "kort lagt", og tallet stiger med hvert lagt kort. I Mestring falder det ved hvert forkert forsøg, som i Seterra. Tiden står nederst til højre (kun Mestring). Bjælken "Hånden til ..." vises ikke i quizspil (kun i Øv fejl).
- Selve reglerne står i `js/spil.js` under overskriften `QUIZ: SPIL (TILSTAND A) OG ØV FEJL`. Alle valgene og de fravalgte alternativer står i `docs/beslutninger-quiz.md`.

### Quizzer i dele (fx Historiekanon del 1–3)

En stor quiz kan deles op i små dele på ca. 8–12 kort, så eleverne hurtigt kan nå 100 %. Hver del er sin egen fil, fx `sets/kanon-del1.js`:

```js
registerSet({
  id: "kanon-del1",
  name: "Historiekanon del 1: år 5000 f.Kr.–1600",   // årstallene rundet til hele århundreder/årtusinder
  description: "Fra stenalderen til ca. 1600",
  quizCategory: "Historiekanon",   // samme kategori som den store quiz
  quizIcon: "1",
  kunQuiz: true,                   // vises kun i Quiz, ikke i "Vælg kortsæt"
  ankre: ["jesus"],                // ankerkort: ligger på bordet fra start
  reuse: ["ertebolle", "solvognen", ...],   // delens kort (fra det store sæt)
  cards: []
});
```

- **Ankerkortet** er et kort fra et *andet* sæt, som ligger på tidslinjen fra start. Det må ikke være et af emnets egne kort, for så ville det aldrig blive spurgt. Vælg et kort, der ligger i et stort hul mellem delens kort, så det deler tidslinjen tydeligt.
- **Sættet Ankerkort** (`sets/anker.js`, billeder i `images/anker/`) er en del af grundsættet. Her ligger ankerkort, der ikke hører til Historiekanon, Danmarks perioder eller Den kolde krig: indtil videre *Jesus fødes* (Historiekanon del 1), *Stavnsbåndet indføres* (Historiekanon del 2) og *Anden Verdenskrig begynder* (Den kolde krig del 1). Sættet vises ikke i menuerne (`menu: false`), og kortene har ingen etiket nederst (`label: ""`). Andre sæt kan genbruge kortene med `reuse`.
- Den store quiz får delenes ankre samlet (`ankre: ["jesus", "stavnsbaand-indfoeres", "maanen"]` i `sets/kanon.js`), så alle 30 kort bliver spurgt.
- Ankre bruges kun i Quiz. I Duel og online spil bruges de almindelige `startCards`.
- Delenes `<script>`-linjer står i `index.html` lige *før* det store sæt, så delene kommer først i Quiz.
- Delt indtil videre: Historiekanon (3 dele), Danmarks perioder (3 dele) og Den kolde krig (2 dele, `sets/koldkrig-del1.js` og `-del2.js`).
- **Den kolde krig** har 16 af sine 17 kort i `sets/koldkrig.js` (billeder i `images/koldkrig/`); Murens fald hentes fra `sets/kanon.js`.

## Om `js/spil.js` (den "minificerede" kode)

Det meste af spillet er oprindeligt skrevet som flere filer og derefter presset sammen af et værktøj (esbuild). Derfor står det på få, meget lange linjer, og variablerne hedder ting som `k`, `B` og `I`. Den oprindelige kildekode findes ikke længere.

- Øverst i filen står en **indholdsfortegnelse** og en **ordliste**, der forklarer de vigtigste korte navne. For eksempel er `k` spillets tilstand, og `B({a:"place", slot:2})` lægger kortet på plads 2.
- Senere tilføjelser er skrevet i hånden og kan læses. De er markeret med overskrifter som `TURENS GANG (læsbar kode)`.
- De fleste tal, man vil ændre, er flyttet ud i `indstillinger.js`, så man ikke behøver at røre filen.
- Skal noget alligevel ændres i de minificerede linjer: lav små, præcise rettelser og test bagefter.

## Test efter en ændring

1. Åbn spillet, og spil et par ture i det kortsæt, du har ændret.
2. Hold musen over et par kort, og tjek beskrivelsen i boksen. Tryk på infoknappen (i) nederst i hjørnet af kortet, og tjek kilderne.
3. Se i konsollen (F12), at der ikke står røde fejl. Linjer med `404` for `lyde/...`, `images/avatarer/...` og `images/segl...` er normale: spillet prøver at finde valgfrie filer, som ikke findes.
4. Har du ændret et sæt, så tjek konsollen for "Kort-id findes to gange" eller "mangler id, year eller title".

## Online-spil

Online-spil går via en lille server (en "relay") hos Cloudflare, som ligger i mappen `relay/` og deployes for sig selv (se `relay/README.md`). Adressen står i `indstillinger.js` (`relayAdresse`). Ændres beskederne mellem spil og relay, skal både `relay/src/index.js` og relay-delen af `js/spil.js` ændres, og relayen skal deployes, før den nye `index.html` lægges op.

**Spilstatistik.** `js/statistik.js` sender anonyme tal (besøg, land og dansk region, hvilken side folk kom fra, `?kilde=` i dine egne links, skærme, startede og gennemførte spil og hvilket kortsæt) til relayen, som viser dem på et dashboard med login på `/statistik`. Intet gemmes i elevernes browser. Statistikken slås til og fra med `statistik` i `indstillinger.js`. Dine egne besøg og test tælles ikke med, hvis du én gang åbner spillet med `?statistik=fra` i adressen (fx `https://kronologi.hebsgaard-per.workers.dev/?statistik=fra`). Det skal gøres i hver browser og på hver enhed, du bruger; `?statistik=til` slår det til igen. Opsætning og hvad der tælles: se `relay/README.md`.

**Feedback og kontakt.** `js/feedback.js` sender forslag (en tekst) til relayen; de står under **Feedback** øverst på `/statistik` (og som tabel på `/feedback`). Testudgaven sender til samme sted, og dens forslag er markeret **Test**. Intet gemmes i browseren, og relayen tager højst 300 forslag pr. døgn fra samme netværk. Adressen står i `feedbackAdresse`, og e-mailen under Kontakt i `kontaktEmail` (`indstillinger.js`).

## Udgivelse

Spillet ligger to steder, og begge opdateres af sig selv, når du pusher til GitHub:

| Adresse | Hvem viser den | Styres af |
|---|---|---|
| https://kronologi.hebsgaard-per.workers.dev (linket, der deles) | Cloudflare | `wrangler.jsonc` og `.assetsignore` |
| https://caveman100.github.io/Kronologi-i-folkeskolen/ | GitHub Pages | `.nojekyll` |

Efter et push kan der gå et par minutter, før ændringen ses. Tryk **Ctrl+F5**, hvis browseren viser den gamle udgave.

### Testudgaven (grenen `test`)

Du arbejder til daglig på grenen `test`. Den udgives af sig selv på **https://test-kronologi.hebsgaard-per.workers.dev**, når den pushes, og linket kan sendes til testspillere. Grenen `main` er den udgave, lærerne bruger.

- **Udgiv til lærerne:** flet `test` ind i `main` og push `main`.
- **Nødrettelse:** ret direkte på `main`, push, og flet derefter `main` ind i `test`.
- På testadressen bruger spillet sin egen relay, `epoke-relay-test` (`testAdresse` og `testRelay` i `indstillinger.js`). Online-spil og statistik fra test blandes derfor ikke med lærernes. Test-relayen udgives fra mappen `relay` med `npx.cmd wrangler deploy --config wrangler-test.toml`, og dens statistik ligger på https://epoke-relay-test.hebsgaard-per.workers.dev/statistik.
- GitHub Pages viser kun `main`.

Kommer der en ny adresse til (fx et eget domæne), skal den skrives tre steder, og relayen skal udgives igen (`npx.cmd wrangler deploy --config wrangler.toml` i mappen `relay`):
- `statistikKunFra` i `indstillinger.js`
- `ALLOWED_ORIGINS` og `STATISTIK_ORIGIN` i `relay/wrangler.toml`
