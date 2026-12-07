# Projektnoter (details moved out of CLAUDE.md)

Reference for Claude: details, history and the user's past decisions. CLAUDE.md holds the rules; read this file only when a task touches the topic.

## Sources and content, details

- Faktalink (DBC Digital, written for folkeskolen) has one article per canon point: `https://faktalink.dk/emner/historiekanon-<n>-...`. Its ordinary articles (outside the Historiekanon series, e.g. `https://faktalink.dk/emner/den-kolde-krig`) count as good as Lex (user, 2026-12-04): either may be the main source or the second "Læs mere" link, cited as `Efternavn, F. (år, måned). Titel. Faktalink.` Faktalink is fine because every pupil has a library/UNI-Login (user, 2026-12-03).
- `sources`: link the main source; add a second only when it carries something important, such as the year.
- General titles, examples: "Vikingerne angriber Lindisfarne" became "Vikingetiden begynder" (the `desc` still says the raid on Lindisfarne in 793 was the first Viking raid on England). Sometimes a well-known name (Gandhi, Magna Carta) beats a vague title. "Islam grundlægges" moved the card from 622 to about 610 so the title fits the year.
- Jul images without a free licence were replaced by the card back.

## Deployment and repo, details

- GitHub Pages: https://caveman100.github.io/Kronologi-i-folkeskolen/ (`.nojekyll`). The Cloudflare site deploys through Workers Builds. The user may buy a domain later.
- The relay is deployed by neither GitHub nor Cloudflare Builds; only by hand from `relay/`.
- Set files reference `LÆS-MIG.md` in their first lines. New sets go before `sets/jul.js` in `index.html`, or wherever they belong in the menu.
- When adding a comment to `js/spil.js`, probe with a backtick inside the comment to make sure it isn't inside a template literal.

## Files in detail

- **index.html screens:** `scr-home`, `scr-settings`, `scr-quiz`, `scr-quizcat`, `scr-quizset`, `scr-learn`, `scr-local`, `scr-host`, `scr-join`, `scr-wait`, `scr-game`; overlays `ov-rules`, `deck-menu`, `year-dialog`, quit dialog.
- **Kilder dialog (`#wiki-credits`):** since 2026-12-03 it lists only Historiekanon (texts, videos, images) and Danmarks perioder (plus Den kolde krig); the removed credits for other sets are in `docs/kilder-arkiv.html`. Set `credits` are injected only for sets that are on in `aktiveKortsaet`. Berlinblokaden's image credit stays in the Den kolde krig section although the card lives in `sets/klasse9.js` (user's choice).
- **indstillinger.js:** hand sizes are chosen under Indstillinger and stored as `htl-haand-duel` / `htl-haand-quiz` via `EpokeQuiz.handSize` (defaults `kortPaaHaanden` 5 for Duel via the `R.hand` getter, `quizKortPaaHaanden` 3, max `maksKortPaaHaanden`); `kortStoerrelse` {egne, tidslinje, modspiller} in % becomes `--skala-*`, multiplied into `--hw/--tw/--ow`; the `?relay=` handling sets `window.HIST_RELAY` and `window.EPOKE_RELAY_URL`.
- **css:** `css/skrifttyper.css` (`@font-face` → `fonts/*.woff2`); `spil.css` has 31 DEL sections so far; `applyLook` turns a set's `background` into an absolute URL because CSS URLs are relative to `css/`.
- **js/spil.js glossary:** `k` state, `B` act, `Ne` reducer, `I` render. Readable relay parts: `roomSocket`, `keepAlive`, `RelayHost`, `RelayGuest`, `advanceWhenReady`. `window.EpokeGame` exposes `startQuiz`, `startSurvival`, `card`, `info`, `fit`, `year`, `screen`. `cardSetName(t)` returns `t.set` when it is not null (so `""` shows no label), else a fallback. Older full versions (`tidslinje-wiki_*.html`) are in the parent folder outside the repo.
- **js/resultat-boks.js:** centres the result box (`#controls:has(.verdict)`) just above the timeline cards via `--res-top` (gap `resultatAfstandPx`; moves to the top when there's no room). CSS: `spil.css` DEL 26.
- **js/kort-info.js:** info box on hover (`kortInfoHoverMs`) or touch long-press (`kortInfoLangtTrykMs`; the release click is swallowed). Shows `desc` plus any `tip` text before `Kilder:`, in the card's frame colours (DEL 24). On Se tidslinjen the whole row is the hover target. The (i) dialog (`openInfo`) shows title, the `tip` part from `Kilder:` (Jul: `more` once revealed) and the "Læs mere" links.
- **js/video.js:** `window.epokeVideo(dialog, card, revealed)` puts the video at the top of the (i) dialog, above card, description and sources (user's choice 2026-12-03; description kept because touch has no hover and YouTube may be blocked). Shown on every card, also before placing (user wants pupils to see videos during play), but the video title shows only once the card is revealed, because titles often give the year away; before that: "Se en video om emnet". YouTube's own player always shows the title once started. The iframe is removed when the dialog closes. Settings `visVideoer`, `videoAdresse`; CSS DEL 29.
- **music/:** `fiddle-de-dee.mp3` (Shane Ivers, CC BY 4.0) plays once from 34.2 s with fade-in on the home screen, through the menus, fading out when a game starts (`forsideMusik*`); `the-old-tower-inn.mp3` (RandomMind, CC0) loops during games and in menus after the home track ends. A set's own `music` (Jul) replaces it in that set's games.
- **UI textures** directly in `images/`: `bord*.jpg`, `egetrae.jpg`, `kortbagside.jpg`, `titel.jpg`, `baggrund.jpg`.

## Statistics

Anonymous; nothing is stored in pupils' browsers. Exception for the maker only: `?statistik=fra` stores `htl-statistik-fra` so that browser sends nothing; `?statistik=til` removes it (user's choice 2026-12-04). `js/statistik.js` sends `besoeg`, `skaerm`, `start`, `slut` to `/haendelse` on the relay, only when the origin is in `statistikKunFra`. The bundle calls `window.epokeStatistik(state, role)` on every render; online guests send no game events. `relay/src/statistik.js` (Durable Object `Statistik`, SQLite): unique visitors per day from a hash of IP + user agent + daily salt, folded into a daily count; hashes, salt and the daily tables `besoegende`/`spillere` are deleted just after midnight by a DO alarm. Referrers kept only as main domain (`aula.dk`); `?kilde=` values only if in `STATISTIK_KILDER`, else `andet`. Visits per hour (Danish time, `time:HH`; games take their hour from the round id), new visitors/players per hour (`nybes:HH` / `nyspil:HH`). Sets grouped by id with the newest name. Dashboard `/statistik` (secret `STATISTIK_KODE`, var `STATISTIK_ORIGIN`). Tests: `relay/test/statistik.test.mjs`.

## Online play

4-letter room code from the relay; players can rejoin with the same code. WebSocket over 443 through the Cloudflare relay (works behind school firewalls). `?relay=ws://localhost:8787/room` for local `wrangler dev`; `?relay=off` falls back to PeerJS (WebRTC); the two can't find each other. Security: guest public id derived from a private key the guest keeps (`htl-relaynoegle`); per-IP connection limit `ROOM_LIMIT` (300/min, a whole school may share one IP); guest message size and rate limits; only known action types forwarded. Host checks `cleanHello` and `guestActionOk` (only the player whose turn it is) before the reducer; guests validate state in `readGuestMessage`.

## Set options in full

- `startCards`: how many lie on the table at the start; each game draws that many at random, one per equal slice of the year-sorted deck (`pickStartCards`); sets in `fasteStartkort` (Jul) keep the listed ids; Øv fejl never uses missed cards as start cards.
- `combine: true`: no own cards, pulls in every set except `inTotal: false`. Total and Art are commented out in `index.html`.
- `include: ["<setId>"]` (Classic includes `kanon`); `reuse: ["<cardId>"]` (used by `klasse*.js`, Classic).
- `menuColor: "r, g, b"`: muted tint on the set's button and Quiz row (`set-accent`); a Quiz category row uses its first set's look; Alinea uses `189, 91, 0`.
- `menuStyle: "home"`: leather home-screen look in "Vælg kortsæt" (Historiekanon, Historie); not in Quiz.
- `quizCategory` (Alinea sets: `"Alinea"`), `quizIcon` (default first letter), `kunQuiz: true` (quiz parts).
- `ankre`: `TimelineSets.anchors()` drops and logs ids that are missing or in the set's own deck; never used in Duel or online.
- `background`, `snow`, `music`, `credits: {music, html}`.
- Optional sets: `valgfrieKortsaet` in `indstillinger.js` (currently `{ jul: false }`), player choice stored as `htl-saet-<id>`; hidden sets are left out of menus (`TimelineSets.shown`). `sets/jul.js` is always loaded.
- Bundle hard-codes some approximate ids: buddha, pyramiderne, solvognen, harald-blaatand, jesus, tutankhamon.
- `tip` used to hold hints; removed from all sets except Jul, whose cards also have `more` (shown in place of `tip` after reveal). `prompt` (image-generation prompt) was removed 2026-12-04 at the user's request. `sources` without a second link unless it adds something important; cards without `sources` show the Wikipedia link.

## Card set history

- **Den kolde krig:** `sets/koldkrig.js` + `koldkrig-del1..2.js`, anchors ww2 and oliekrisen, quizIcon ☭; own cards plus berlinmuren from `kanon.js`. On 2026-12-04 the user moved oktoberrevolutionen, maanen (from Classic) and jerntaeppet, nato, koreakrigen, warszawapagten, muren-bygges, cubakrisen, sovjet-oploeses (from Alinea 9) into it (images in `images/koldkrig/`); Classic and Alinea 9 reuse them. Berlinblokaden was moved back to `sets/klasse9.js` the same day. Alinea's cold war course inspired the set, but its portal needs a paid login, so it is never cited.
- **Danmarks perioder:** `sets/tidsaldre.js` + `tidsaldre-del1..3.js`, one card per Danish period start after Nationalmuseet and Lex.dk, anchors solvognen, columbus, maanen.
- **Historiekanon:** `kanon-del1..3.js`, anchors jesus, stavnsbaand-indfoeres, maanen.
- **Ankerkort** (2026-12-07): `sets/anker.js` got stavnsbaand-indfoeres (from Alinea 7; replaced napoleon as anchor of Historiekanon del 2 because napoleon sat between 1803 and 1807) and ww2 (from Classic). Images moved to `images/anker/`.

## Videos

- Canon cards use the YouTube videos Faktalink embeds in its Historiekanon articles (user, 2026-12-03: Faktalink's choice is good enough, whoever uploaded it). Exceptions the user picked: joedeaktionen (Nationalmuseet, "Billet til friheden"), systemskiftet (3FsHistorie, "1900 Systemskiftet"), absalon ("Absalons borg under Christiansborg slot"). stavnsbaand-indfoeres uses the same video as stavnsbaand.
- Den kolde krig (2026-12-04): only channels that stand behind their content (DR/P3 Essensen, TV2 ØST, NATO's Danish timeline, DFI, Illustreret Videnskab, NASA, Imperial War Museums, Smithsonian, DW, National Geographic, HISTORY, ITN, Westminster College); English accepted where no good Danish video exists. maanen: NASA "Apollo 11: Landing on the Moon". The user later picked livelier ones: HISTORY (marshallhjaelpen; nato and warszawapagten share one), Simple History (sputnik), AlbertHistory (koreakrigen), Unknown Frequencies (vietnamkrigen-slutter), Imperial War Museums (atomalderen).

## UI decisions

- Home screen title "Før eller efter?" (the "Epoke" heading was dropped there; `<title>` unchanged). Buttons: Quiz ("Mester historien"), Indstillinger link, Duel, Opret online spil, Deltag med kode. "Din fremgang" sits at the top of the Quiz screen.
- Quiz modes: Mestring (`"quiz"`: several cards in hand, `quizForsoeg` 3 tries per card kept in `k.quiz.cards[id]` = `{tries, tried, force}`, red ✕ stored as neighbour ids, green gap after the last miss, year never shown after a miss, only first tries count, typed year decides the gap and an exact year gives ★; ranking % right, exact years, time) and Overlevelse (`"infinite"` + `fromQuiz`, one mistake ends it, best placed/total per set). Default `quizTilstand` = Overlevelse, stored as `htl-quizTilstand`. Øv fejl only after a Mestring game with misses, never changes the saved %. Scores: `htl-quiz-<setId>` = `{a:{right,exact,total,ms}, b:{placed,total}, m:[missed ids]}` via `scoreKey()`. Category % and "Din fremgang" are card-weighted. Live % top left (`quizLive`, `#quiz-live`).
- "Se tidslinjen" (never "Lær" in the UI; code still says `learn`): all cards with year and full `desc`; tapping opens the (i) dialog. Video cards get a ▶ in the timeline dot (flat leather-red circle, centred CSS triangle, `.learn-dot-video`, 2026-12-04); it opens the dialog without autoplay. Every quiz end screen has a "Se tidslinjen" button.
- Card info button `.pc-q` shows "i" (since 2026-12-04): dark brown `#2b2018`, gold border, red on hover, ≥24 px (28 px on touch), tooltip "Se kilder og video" / "Se kilder" (`kortKildeTekst`, `window.epokeKortVideo`).
- Years from year 0 shown without "e.Kr."; BC keeps "f.Kr.". Menu buttons share the home-screen shadow `0 2px 8px rgba(0,0,0,.5)` (DEL 31, `.quiz-row`).
- Optional year-guess dialog in the 2-player game. Each set changes the look through body classes `set-<id>`, `set-bg`, `set-snow` and `--set-bg`.
