# Epoke-relay (Cloudflare Worker)

Online-spil sender alle beskeder gennem denne lille server på almindelig HTTPS (port 443),
så spillet også virker på skolenet og bag firewalls, der blokerer WebRTC.

- Én Durable Object pr. rum (4-bogstavskode). Intet gemmes og intet logges; rummet forsvinder, når værten går.
- Kører på Cloudflares gratis plan.
- Kun sider i `ALLOWED_ORIGINS` (i `wrangler.toml`) samt localhost må bruge den.
- Spillet finder relayen via `window.EPOKE_RELAY_URL` i `index.html`.

## Læg den op (første gang)

1. Opret en gratis konto på https://dash.cloudflare.com/sign-up
2. Åbn en terminal i denne mappe (`relay/`) og log ind: `npx wrangler login`
3. Læg den op: `npx wrangler deploy --config wrangler.toml`
   Husk `--config wrangler.toml`: uden den finder Wrangler spillets `wrangler.jsonc` i mappen ovenover og udgiver spillet (`kronologi`) i stedet for relayen.
   Første gang beder Cloudflare dig vælge et navn til dit `workers.dev`-underdomæne.
4. Wrangler skriver adressen, fx `https://epoke-relay.ditnavn.workers.dev`.
   Sæt `window.EPOKE_RELAY_URL` i `index.html` til `wss://epoke-relay.ditnavn.workers.dev/room` (nu: `epoke-relay.hebsgaard-per.workers.dev`).

Ændringer i `src/index.js` lægges op med `npx wrangler deploy --config wrangler.toml` igen. Der skal stå `Deployed epoke-relay` til sidst; står der `kronologi`, er det spillet, der blev udgivet.

**Test-relayen** (`epoke-relay-test`, til testudgaven på grenen `test`) har samme kode men sin egen database. Den udgives med `npx wrangler deploy --config wrangler-test.toml`; der skal stå `Deployed epoke-relay-test`. Udgiv begge, når koden i `src/` ændres.

I Windows PowerShell skal man skrive `npx.cmd` i stedet for `npx` (ellers blokerer PowerShell kommandoen).

## Test lokalt

```
npx wrangler dev --port 8787
```

Servér også selve spillet på localhost, og åbn det med `?relay=ws://localhost:8787/room` i adressen.
`?relay=off` bruger den gamle PeerJS-forbindelse.

## Beskyttelse mod misbrug

- Hver gæst har en hemmelig nøgle i sin browser. Relayen laver spillerens id ud fra nøglen, så ingen kan overtage en andens plads ved at kende id'et.
- Højst 300 nye forbindelser i minuttet fra samme netadresse (`ROOM_LIMIT` i `wrangler.toml`). Loftet er højt, fordi en hel skole ofte deler én netadresse. Får elever beskeden "For mange forsøg", kan tallet hæves dér.
- En gæst må højst sende små beskeder (4 KB) og omkring 20 i sekundet; resten droppes. Kun kendte handlinger sendes videre til værten, og værten tjekker selv, at det er gæstens tur.

## Spilstatistik

### 1. Opret adgangskoden i Cloudflare

1. Åbn din adgangskodeadministrator. Opret et login med navnet **Epoke statistik** og brugernavnet `admin`. Lad den generere en tilfældig adgangskode på fx 24 bogstaver (A–Z, a–z) og tal. Gem den, og kopiér adgangskoden.
2. Log ind på [Cloudflare](https://dash.cloudflare.com/). Vælg **Workers & Pages → epoke-relay → Settings**.
3. Find **Variables and Secrets**, klik **Add**, og vælg typen **Secret**.
4. Skriv præcis `STATISTIK_KODE` i **Variable name**. Indsæt din genererede adgangskode i **Value**.
5. Klik **Deploy** for at gemme koden hos Cloudflare. Hvis du senere glemmer den, kan du redigere samme secret og indsætte en ny kode. [Cloudflares vejledning](https://developers.cloudflare.com/workers/configuration/secrets/#via-the-dashboard)

### 2. Udgiv relayen med statistikken

Åbn PowerShell i mappen `relay` (højreklik på mappen → **Åbn i terminal**). Hvis du ikke er logget ind, kør først `npx.cmd wrangler login` og godkend i browseren. Udgiv derefter:

```powershell
npx.cmd wrangler deploy --config wrangler.toml
```

Hvis Wrangler foreslår at oprette et nyt projekt, står du i den forkerte mappe. Afbryd med **Ctrl+C**.

Udgiv relayen **før** de ændrede spilfiler pushes til GitHub Pages.

### 3. Se dashboardet

Åbn `https://<din-relay>.workers.dev/statistik` (samme adresse som `relayAdresse` i `indstillinger.js`, men med `https://` og `/statistik`) i et privat browservindue. Skriv `admin` som brugernavn og koden fra trin 1 som adgangskode. Datoer følger dansk tid.

### Læsekode til Claude (valgfri)

Så Claude kan læse statistikken uden din egen kode:

1. Lav en ny tilfældig kode i din adgangskodeadministrator (fx **Epoke statistik – Claude**).
2. I Cloudflare (**epoke-relay → Settings → Variables and Secrets → Add → Secret**): navn `STATISTIK_KODE_CLAUDE`, værdi = koden. Klik **Deploy**.
3. På din PC: søg på "miljøvariabler" i Start → **Rediger miljøvariabler for din konto** → **Ny**: navn `STATISTIK_KODE_CLAUDE`, værdi = samme kode. Brug ikke `setx` i en terminal (koden havner i terminalens historik). Genstart VS Code.

Claude henter så med brugernavnet `claude` og ser kun variablens navn. Adgangen lukkes ved at slette secret'en i Cloudflare; din `admin`-login er uberørt.

### Hvad tælles, og hvad gemmes?

Spillet sender kun, når det er åbnet fra en af adresserne i `statistikKunFra` i `indstillinger.js` (det udgivne spil; de samme adresser skal stå i `STATISTIK_ORIGIN` i `wrangler.toml`), så test på din egen computer tæller ikke med. Det kan slås fra med `statistik: false`.

- **Besøg:** hver gang siden åbnes, og i hvilken time på døgnet (dansk tid; tælles fra december 2026).
- **Nye besøgende og nye spillere pr. time:** hver person tælles én gang pr. dag, i den time de første gang åbner spillet eller starter et spil. Det bruger samme daglige hash som unikke besøgende; listen over dagens spillere slettes også lige efter midnat, så kun antallet pr. time er tilbage.
- **Unikke besøgende:** tælles pr. dag på serveren ud fra en hash af netadresse, browsertype og et tilfældigt salt, der skiftes hver dag. Lige efter midnat (dansk tid) gemmes kun antallet, og hashes og salt slettes, også selv om ingen besøger siden. For en periode lægges dagstallene sammen. Flere elever bag samme skolenet med samme slags computer kan tælle som én.
- **Hvor fra:** for hvert besøg landet og, i Danmark, regionen (Cloudflare slår dem op ud fra netadressen; byen gemmes ikke), hoveddomænet på den side, man klikkede sig ind fra (fx `google.com`; `minskole.aula.dk` gemmes som `aula.dk`; mange sider, fx Aula, skjuler det), og `?kilde=` fra links, du selv deler (fx `https://kronologi.hebsgaard-per.workers.dev/?kilde=nyhedsbrev`). Kun kilder, der står i `STATISTIK_KILDER` i `wrangler.toml`, tælles med navn; andre tælles som "andet". Vil du bruge en ny kilde, så tilføj den dér og deploy relayen. Kun antal gemmes. Højst 100 forskellige domæner og kilder pr. dag; resten tælles som "Andre".
- **Skærme:** visninger af Quiz, Lær, Online (Opret/Deltag) og Indstillinger samt klik på Duel.
- **Spil:** spiltilstand, kortsæt og antal spillere, når et spil starter, og om det blev gennemført. Online tæller værten runden én gang. Et spil, der aldrig slutter, tæller som opgivet. Start og slut må gerne nå frem i omvendt rækkefølge. Dashboardet viser også, i hvilken time spillene blev startet. Kortsæt tælles efter id og vises med det navn, sættet havde i det nyeste spil, så et sæt, der skifter navn, kun står én gang.

- **Robotter:** besøg fra browsere, der kalder sig en robot eller et værktøj (fx Googlebot, HeadlessChrome), og fra store datacentre (Hetzner, OVH, Amazon, Google, Microsoft m.fl.; listen `DATACENTRE` i `src/statistik.js`) tælles kun som et samlet antal øverst på dashboardet. Spillet sender heller intet, når browseren styres af et program (`navigator.webdriver`).
- **Dashboardet** passer på én skærm: nøgletal øverst og fire kort med valgknapper. Perioden øverst kan være I dag, 7, 30 eller 90 dage eller hele perioden. "Over tid" kan vise pr. dag eller pr. time og har sit eget tidsrum (1 dag, 3 dage, 1 uge, 1 måned, 6 måneder eller 1 år, talt tilbage fra i dag; perioden øverst gælder resten af siden). Pr. time viser højst de seneste 7 dage. Ved Spil kan "Vælg linjer" slå startede og gennemførte spil og hver spiltype til og fra; aksen følger den største valgte linje. Siden har kun ét lille script (lukker menuen ved klik udenfor eller Esc); resten virker uden JavaScript. "Hvornår?" kan vise besøg, spillere eller spil pr. time eller pr. ugedag, i alt eller som snit pr. dag. "Vis tal" lægger tabellen oven på grafen.

Der gemmes intet i elevens browser (ingen nøgle, cookie eller localStorage), og netadresse og browsertype gemmes aldrig, som de er. Eneste undtagelse er til dig selv: åbner du spillet én gang med `?statistik=fra`, husker din browser at sende intet (`htl-statistik-fra`), så dine egne test ikke tælles med. `?statistik=til` slår det til igen.

Kør testene (statistik og rum) med `node --test test/` fra denne mappe (Node med `node:sqlite`).
