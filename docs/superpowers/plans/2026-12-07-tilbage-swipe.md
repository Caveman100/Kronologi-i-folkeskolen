# Tilbage-swipe virker som Esc – plan

**Mål:** På telefonen smider et tilbage-swipe aldrig én ud af spillet ved et uheld. Det virker som Esc, og i spillet spørger det, før man forlader det.

**Sådan:** Den eksisterende tilbage-kode sidst i `js/spil.js` ("Browserens/telefonens tilbage-knap …") genbruges. Historikken har stadig ét ekstra "sikkerhedstrin", når man ikke er på forsiden. I popstate lægges trinnet tilbage. Derefter lukkes den øverste `dialog[open]`, ellers sendes et Esc-tryk. `js/escape-tilbage.js` og spillets egne Esc-lyttere klarer resten:
- i spillet: lukker regler, zoom, info-boks og kortbytte; er intet åbent, spørger den "Forlad spillet?"
- i menuerne: trykker på skærmens egen "← Tilbage" (ét niveau op)
- på forsiden: browserens normale tilbage (forlader siden)

**Browserens advarsel** ("Forlad websted?", `beforeunload`) gælder alle igangværende spil, når spilskærmen vises, ikke kun værten.

## Beslutninger (fra /grill)
- Intet åbent i spillet → spørg "Forlad spillet?" (A)
- Menuer → ét niveau op via skærmens "← Tilbage"-knap (A)
- Browserens advarsel i alle spil, også solo og quiz (A)
- Test: Node + headless Edge, derefter Android over hjemmets Wi-Fi før push
- iPhone sendes utestet; testes senere

## Trin
- [ ] Ret popstate-lytteren i `js/spil.js` (læsbar del, efter `leaveTable`)
- [ ] Udvid `beforeunload`-betingelsen i den minificerede linje (lille, præcis strengudskiftning)
- [ ] `node --check js/spil.js`
- [ ] Headless Edge: spil, quiz og menuer + `history.back()`; ingen JS-fejl
- [ ] Lokal server til test på Android over Wi-Fi
- [ ] Commit og push efter godkendelse

## Risici
- To hurtige swipes i Chrome kan springe sikkerhedstrinnet over (sat uden et tryk). Browserens advarsel fanger det.
- iPhone Safari viser ikke `beforeunload`; der er sikkerhedstrinnet den eneste beskyttelse.
