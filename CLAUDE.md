# CLAUDE.md

**Før eller efter?** is a Danish chronology card game for folkeskolen: players place event cards in order on a shared timeline. The name may still change, so keep it easy to swap. Earlier names: "Historiens Tidslinje" (renamed to avoid the commercial game *Timeline*) and "Epoke"; internal code names such as `EpokeQuiz`, `EPOKE_INDSTILLINGER` and `epoke*` stay. Never call the game "Timeline" or "Tidslinje"; "tidslinjen" as an ordinary noun is fine. Leave the internal PeerJS prefix `v3-historiens-tidslinje-dk-` in the bundle alone. All user-facing text, card content and commit messages are in Danish.

**Ask when in doubt**, and offer two concrete options with a recommendation. Always ask (showing the current text and your proposed text) before changing any card wording: titles, descriptions, sources, labels. Ask about important technical dilemmas, explaining the dilemma; don't ask about routine technical steps. Never guess on content (texts, sources, images) or touch the Jul set.

**Scope:** content work covers only the three in-game sets (Historiekanon `kanon*`, Danmarks perioder `tidsaldre*`, Den kolde krig `koldkrig*`) and `sets/anker.js`, unless the user names another set.

Static site, no build step. Live at the Cloudflare Worker `kronologi` (https://kronologi.hebsgaard-per.workers.dev; `wrangler.jsonc` serves the folder, `.assetsignore` keeps `relay/`, `docs/`, `CLAUDE.md` etc. off the web), deployed on every push; also on GitHub Pages (`Caveman100/Kronologi-i-folkeskolen`). Don't rename the GitHub user or Cloudflare subdomain. A new published address must go into `statistikKunFra` (`indstillinger.js`) and `ALLOWED_ORIGINS` + `STATISTIK_ORIGIN` (`relay/wrangler.toml`, then redeploy the relay). Keep changes edition-friendly (school edition now; casual online and museum editions later): branding and content apart from game logic.

Details, history and past decisions: `docs/projektnoter.md`. Quiz decisions: `docs/beslutninger-quiz.md`.

## Layout

The user knows Python/R, not much HTML/CSS/JS: Danish comments, tunables in settings files, and keep `LÆS-MIG.md` (the user's overview) current when structure changes.

- `index.html`: HTML only (screens `scr-*`, dialogs, `<script>` tags). The order of `sets/*.js` tags is the "Vælg kortsæt" order; the first shown set is the default. `#wiki-credits` ("Kilder") is one very long line of hard-coded HTML; only read it with a narrow Grep. Items with `data-billedkilde="<cardId>"` feed that card's (i) box, so keep them.
- `indstillinger.js`: `window.EPOKE_INDSTILLINGER`, all tunables (timings, hand sizes, card sizes, music, relay URL, statistics). The bundle reads `INDST.<name> ?? <default>`. Put new tunables here.
- `css/indstillinger.css` (the `:root` variables), `css/spil.css` (numbered "DEL" sections, later overrides earlier: never reorder, edit the last matching rule), `css/quiz.css`, `css/skrifttyper.css`. URLs in `css/` are relative to `css/`.
- `js/kortsaet.js`: set registry (`window.TimelineSets`, `registerSet`), readable.
- `js/spil.js`: **minified esbuild bundle** (source not in repo), with a Danish table of contents and name glossary at the top. Readable hand-written parts: relay client, drag and drop, the quiz block "QUIZ: SPIL (TILSTAND A) OG ØV FEJL" (`window.EpokeGame`), and everything from `leaveTable` to the end.
- Readable helpers: `js/quiz.js` (quiz screens, scores, `window.EpokeQuiz`), `js/kort-info.js` (hover info box: `desc`), `js/video.js` (YouTube in the (i) dialog, loads only on click, via youtube-nocookie), `js/resultat-boks.js`, `js/statistik.js`, `js/sne.js`, `js/tur-boks.js`.
- `sets/*.js`: card sets. `images/<setId>/`: card images. `music/`: MP3s (credited in Kilder).
- `relay/`: Cloudflare Worker for online play and statistics. Deploy separately: in `relay/`, run `npx wrangler deploy --config wrangler.toml` (without `--config` it redeploys the game instead).
- On this PC, Windows "Controlled folder access" may block node.exe/git.exe from creating files in the project folder.

## Card sets

Set options: `id`, `name`, `description`, `cards`, `startCards`, `images`. Optional: `include`, `reuse` (single cards from other sets, no duplicates), `ankre` (Quiz-only anchor cards from *other* sets that lie on the table at the start), `kunQuiz`, `menu: false`, `quizCategory`, `quizIcon`, `label` (set-level card label, `""` = none), `menuColor`, `menuStyle: "home"`, `combine`, `inTotal`, `background`, `snow`, `music`, `credits`. Full list with explanations: `docs/projektnoter.md`.

- `sets/kanon.js` (30 Historiekanon cards, split into `kanon-del1..3.js` for Quiz), `sets/tidsaldre*.js`, `sets/koldkrig*.js`. Quiz parts: ~8–12 cards, own file with `reuse` + `kunQuiz` + one `ankre` card, placed before the big set in `index.html`; the big quiz uses all its parts' anchors.
- `sets/anker.js` ("Ankerkort", part of the base game, `menu: false`, `label: ""`): anchor cards that belong to none of the three in-game sets. Pick anchors in a large gap between the part's cards.

Card fields: `id`, `year`, `title` required; ids unique across all sets; negative year = BC. `desc` (shown before the card is placed, so **never the year**), `tip` (only `Kilder:` + one APA reference per line, `\n`), `sources` (1–2 "Læs mere" links; **link titles without the year**), `video` (`{id, title, channel}`), `era` (card colours; known: Forhistorisk tid, Oldtidens Egypten, Antikken, Middelalderen, Renæssancen, Opdagelsernes tid, Videnskabernes tid, Oplysningstiden, 1800-tallet, 1900-tallet, 2000-tallet), `approx: true`, `image`, `emoji`, `canon`, `label`, `category: "Maleri"`. Don't add `prompt`; `wikiTitle`/`wiki` only on cards without `sources`.

To add a set: `sets/<id>.js` + `images/<id>/` + a `<script>` line in `index.html`, and update `LÆS-MIG.md`.

## Content rules for cards

**Unused sets live outside the repo.** Jul, Classic (Historie), Alinea 7–9, Total and Art were moved on 2026-12-08 to `../not_in_use_files/` (same `sets/`, `images/`, `music/` layout). Don't commit unused images or files. The Jul set stays off-limits: don't change it unless the user explicitly asks.

- **Open licences only** (public domain, CC0, CC BY, CC BY-SA) for images, music and copied text. Cited sources must be free to open; a login every Danish pupil has (UNI-Login, library login, e.g. Faktalink) is fine, a paid login is not.
- **A source for everything**, shown in each card's `tip`. Linked sources leave the URL out of the reference text.
- **APA everywhere**, on cards and in the Kilder dialog.
- **Source tiers:** S: EMU's Historiekanon page, https://emu.dk/grundskole/historie/historiekanon/historiekanon (first source on every canon card; CC BY-NC-SA, so write in your own words), Faktalink's Historiekanon articles (second link on canon cards: `Efternavn, F. (år, måned). Historiekanon N: Titel. Faktalink.`; keep a Lex reference in `tip` only where the card states a fact the Faktalink article lacks), Børne- og Undervisningsministeriet, EMU incl. the history faghæfte, https://emu.dk/sites/default/files/2023-06/gsk_historie_fagh%C3%A6fte_2023.pdf, DST, CFU, Danish educational publishers. A: museums, Lex.dk, ordinary Faktalink articles (as good as Lex), foreign official authorities. B: Wikipedia, only when nothing better exists. Lex and Faktalink: cite and link, never copy.
- **Stay close to the sources**, in simple language for pupils. Style: before → now → why it matters (see memory).
- **General titles, concrete descriptions** where it doesn't bend history (e.g. "Vikingetiden begynder", with Lindisfarne in `desc`); the title must still fit the year. Propose title changes one card at a time.

## Working here

- Run: open `index.html` or `python -m http.server`. No linter or package manager.
- **Screenshot before keeping any visual change**: before/after PNGs from headless Edge/Chrome, give the full paths, wait for approval, revert if rejected.
- **Test every non-trivial change** and report results: (1) Node: load `js/kortsaet.js` + all `sets/*.js`; every set builds a deck, start cards and anchors exist, no duplicate ids, required fields present, image files exist. (2) Headless browser: start the changed set (e.g. `EpokeGame.startQuiz('<setId>')`), open some (i) dialogs, no JS errors. Pure wording changes need only (1). Say so if a test can't run.
- New or replaced images: free licence, credit in `tip` (and in `#wiki-credits` for the in-game sets).
- Edit `js/spil.js` only with small targeted string replacements, never inside a template literal or string; check with `node --check`.
- `js/spil.js` and the `#wiki-credits` line are huge: use narrow Grep or Read with offset/limit. When reading `sets/*.js`, fetch only the fields you need.
- Online play: if you change the relay protocol, change `relay/src/index.js` and `RelayHost`/`RelayGuest` together and deploy the Worker before pushing; keep the guest action lists in step.
- CSS refactors: verify "no visual change" by diffing `getComputedStyle` dumps, not just screenshots.
