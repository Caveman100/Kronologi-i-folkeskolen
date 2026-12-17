// Tests for spilstatistikken. Kør fra relay/: node --test test/statistik.test.mjs
// (kræver Node med node:sqlite). Worker-koden køres med en lokal SQLite-database.
import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFileSync} from "node:fs";

const kilde = readFileSync(new URL("../src/statistik.js", import.meta.url), "utf8")
  .replace('import { DurableObject } from "cloudflare:workers";', "class DurableObject {}");
const {Statistik, statsRoute} = await import("data:text/javascript;base64," + Buffer.from(kilde).toString("base64"));

const ORIGIN = "https://caveman100.github.io";
const ORIGIN2 = "https://kronologi.hebsgaard-per.workers.dev";
const iDag = new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Copenhagen"}).format(Date.now());

function nytMiljoe() {
  const db = new DatabaseSync(":memory:");
  const sql = {exec(q, ...args) {
    const st = db.prepare(q);
    const rows = st.all(...args);
    rows.toArray = () => rows;
    return rows;
  }};
  const alarmer = [];
  const stats = new Statistik({storage: {sql, setAlarm: t => alarmer.push(t)}}, {});
  const env = {STATISTIK_KODE: "test", STATISTIK_ORIGIN: ORIGIN2 + ", " + ORIGIN,
    STATS: {idFromName: s => s, get: () => ({fetch: (r, init) => stats.fetch(new Request(r, init))})}};
  // cf: det, Cloudflare selv slår op ud fra netadressen (land, region).
  const send = (e, {ip = "1.2.3.4", ua = "Edge", origin = ORIGIN, cf} = {}) => {
    const req = new Request("https://test/haendelse",
      {method: "POST", headers: {Origin: origin, "CF-Connecting-IP": ip, "User-Agent": ua}, body: JSON.stringify(e)});
    if (cf) Object.defineProperty(req, "cf", {value: cf});
    return statsRoute(req, env);
  };
  const side = async (sti = "") => (await statsRoute(new Request("https://test/statistik" + sti,
    {headers: {Authorization: "Basic " + btoa("admin:test")}}), env)).text();
  return {db, sql, env, send, side, stats, alarmer};
}

test("Hændelser tælles: besøg, unikke pr. dag, skærme, spil og gennemførte", async () => {
  const m = nytMiljoe();
  const runde = Date.now();
  for (const [e, hvem] of [
    [{type: "besoeg"}, {}],
    [{type: "besoeg"}, {}],                      // samme person igen
    [{type: "besoeg"}, {ip: "5.6.7.8"}],         // anden person
    [{type: "skaerm", skaerm: "laer"}, {}],
    [{type: "skaerm", skaerm: "laer"}, {}],
    [{type: "skaerm", skaerm: "online"}, {}],
    [{type: "start", runde, tilstand: "mestring", saet: "kanon-del1", saetNavn: "Historiekanon 1", pladser: 1}, {}],
    [{type: "start", runde, tilstand: "mestring", saet: "kanon-del1", saetNavn: "Historiekanon 1", pladser: 1}, {}], // dublet
    [{type: "start", runde: runde - 5, tilstand: "lokal", saet: "classic", saetNavn: "<b>Klassisk</b>", pladser: 3}, {}],
    [{type: "slut", runde}, {}],
  ]) assert.equal((await m.send(e, hvem)).status, 204);

  const html = await m.side();
  assert.match(html, /<strong>3<\/strong>Besøg/);
  assert.match(html, /<strong>2<\/strong>Unikke besøgende/);
  assert.match(html, /<strong>2<\/strong>Startede spil/);
  assert.match(html, /<strong>50 %<\/strong>Gennemført/);
  assert.match(html, /<th scope="row">Lær<\/th><td>2<\/td>/);
  assert.match(html, /<th scope="row">Online<\/th><td>1<\/td>/);
  assert.match(html, /<th scope="row">Mestring<\/th><td>1<\/td><td>1<\/td><td>0<\/td><td>1<\/td>/);
  assert.match(html, /<th scope="row">Duel på samme skærm<\/th><td>1<\/td><td>0<\/td><td>1<\/td><td>3<\/td>/);
  assert.match(html, /&lt;b&gt;Klassisk&lt;\/b&gt;/, "kortsættets navn skal escapes");
  assert.doesNotMatch(html, /<b>Klassisk/);
  assert.match(html, /<svg /);
  assert.ok(html.includes(iDag + ": 2 startede spil, 1 gennemført, 1 duel på samme skærm, 1 mestring"), "tooltip for dagens spil, også pr. spiltype");
  assert.ok(html.includes("Mestring: 1 (1 gennemført, 0 opgivet)"), "tooltip for spiltilstand");
  assert.ok(html.includes("<polyline"), "linjediagram over besøg");
});

test("Forkerte hændelser, forkert afsender og manglende login afvises", async () => {
  const m = nytMiljoe();
  assert.equal((await m.send({type: "besoeg"}, {origin: "https://evil.example"})).status, 403);
  assert.equal((await m.send({type: "besoeg"}, {origin: "https://kronologi.hebsgaard-per.workers.dev.evil.example"})).status, 403);
  assert.equal((await m.send({type: "besoeg"}, {origin: ""})).status, 403);
  // Begge udgivne adresser må sende, og svaret nævner afsenderens egen adresse.
  for (const o of [ORIGIN, ORIGIN2]) {
    const svar = await m.send({type: "besoeg"}, {origin: o});
    assert.equal(svar.status, 204, o);
    assert.equal(svar.headers.get("Access-Control-Allow-Origin"), o);
  }
  for (const e of [{type: "ukendt"}, {type: "skaerm", skaerm: "hjem"},
    {type: "start", runde: Date.now(), tilstand: "x", saet: "kanon", pladser: 1},
    {type: "start", runde: Date.now(), tilstand: "lokal", saet: "<script>", pladser: 1},
    {type: "start", runde: Date.now(), tilstand: "lokal", saet: "kanon", pladser: 9},
    {type: "start", runde: 5, tilstand: "lokal", saet: "kanon", pladser: 1}])
    assert.equal((await m.send(e)).status, 400, JSON.stringify(e));
  const stor = await statsRoute(new Request("https://test/haendelse", {method: "POST", headers: {Origin: ORIGIN},
    body: JSON.stringify({type: "besoeg", fyld: "x".repeat(600)})}), m.env);
  assert.equal(stor.status, 400);
  assert.equal((await statsRoute(new Request("https://test/statistik"), m.env)).status, 401);
  const forkert = await statsRoute(new Request("https://test/statistik", {headers: {Authorization: "Basic " + btoa("admin:forkert")}}), m.env);
  assert.equal(forkert.status, 401);
  // Claudes læsekode: virker kun, når den er sat, og kun med brugernavnet "claude".
  const claude = (bruger, kode) => statsRoute(new Request("https://test/statistik", {headers: {Authorization: "Basic " + btoa(bruger + ":" + kode)}}), m.env);
  assert.equal((await claude("claude", "undefined")).status, 401);
  m.env.STATISTIK_KODE_CLAUDE = "laes";
  assert.equal((await claude("claude", "laes")).status, 200);
  assert.equal((await claude("admin", "laes")).status, 401);
  assert.equal((await claude("claude", "test")).status, 401);
});

test("Gårsdagens besøgende lægges sammen, og hashes og salt slettes", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"});
  // Lad som om, dagens data er fra i går.
  m.db.exec("UPDATE besoegende SET dag = '2020-01-02'; UPDATE salt SET dag = '2020-01-02'; UPDATE taelling SET dag = '2020-01-02'");
  await m.send({type: "besoeg"}); // første hændelse i et nyt døgn rydder op
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM besoegende WHERE dag < ?").get(iDag).n, 0);
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM salt WHERE dag < ?").get(iDag).n, 0);
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE dag = '2020-01-02' AND hvad = 'unikke'").get().antal, 1);
  // Samme person i dag tæller igen (nyt salt), og hele perioden viser begge dage.
  assert.match(await m.side("?periode=all"), /<strong>2<\/strong>Unikke besøgende/);
  assert.match(await m.side("?periode=7"), /<strong>1<\/strong>Unikke besøgende/);
});

test("Ingen IP-adresse eller browsertype gemmes i databasen", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"}, {ip: "203.0.113.77", ua: "MinHemmeligeBrowser"});
  await m.send({type: "start", runde: Date.now(), tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1}, {ip: "203.0.113.77", ua: "MinHemmeligeBrowser"});
  const alt = JSON.stringify(["taelling", "salt", "besoegende", "spillere", "spil"].map(t => m.db.prepare("SELECT * FROM " + t).all()));
  assert.doesNotMatch(alt, /203\.0\.113\.77|MinHemmeligeBrowser/);
});

test("Land, dansk region, henvisning og kilde tælles pr. besøg", async () => {
  const m = nytMiljoe();
  for (const [e, cf] of [
    [{type: "besoeg", henvisning: "google.com"}, {country: "DK", regionCode: "82", city: "Aarhus"}],
    [{type: "besoeg", henvisning: "google.com", kilde: "nyhedsbrev"}, {country: "DK", regionCode: "82"}],
    [{type: "besoeg", kilde: "nyhedsbrev"}, {country: "DK", region: "Capital Region"}],   // kun engelsk navn
    [{type: "besoeg"}, {country: "DK"}],                                                // region ukendt
    [{type: "besoeg", henvisning: "<script>", kilde: "Ugyldig Kilde"}, {country: "SE", regionCode: "AB"}],
    [{type: "besoeg"}, undefined],                                                      // intet cf
  ]) assert.equal((await m.send(e, {cf})).status, 204, JSON.stringify(e));

  const t = Object.fromEntries(m.db.prepare("SELECT hvad, antal FROM taelling").all().map(r => [r.hvad, r.antal]));
  assert.equal(t["land:DK"], 4);
  assert.equal(t["land:SE"], 1);
  assert.equal(t["land:XX"], 1);
  assert.equal(t["region:82"], 2);
  assert.equal(t["region:84"], 1);
  assert.equal(t["region:?"], 1);
  assert.equal(t["region:AB"], undefined, "kun danske regioner");
  assert.equal(t["henv:google.com"], 2);
  assert.equal(t["henv:-"], 4, "ugyldig henvisning tælles som direkte");
  assert.equal(t["kilde:nyhedsbrev"], 2);
  assert.ok(!Object.keys(t).some(k => /script|Ugyldig|Aarhus/.test(k)), "ugyldige værdier og by gemmes ikke");

  const html = await m.side();
  assert.match(html, /<th scope="row">Danmark<\/th><td>4<\/td>/);
  assert.match(html, /<th scope="row">Sverige<\/th><td>1<\/td>/);
  assert.match(html, /<th scope="row">Ukendt<\/th><td>1<\/td>/);
  assert.match(html, /<th scope="row">Region Midtjylland<\/th><td>2<\/td>/);
  assert.match(html, /<th scope="row">Region Nordjylland<\/th><td>0<\/td>/);
  assert.match(html, /<th scope="row">Ukendt region<\/th><td>1<\/td>/);
  assert.match(html, /<th scope="row">google\.com<\/th><td>2<\/td>/);
  assert.match(html, /<th scope="row">Direkte eller ukendt<\/th><td>4<\/td>/);
  assert.match(html, /<th scope="row">nyhedsbrev<\/th><td>2<\/td>/);
});

test("Højst 100 forskellige henvisninger pr. dag; resten bliver til Andre", async () => {
  const m = nytMiljoe();
  for (let i = 0; i < 103; i++) await m.send({type: "besoeg", henvisning: "side" + i + ".dk"});
  await m.send({type: "besoeg", henvisning: "side5.dk"}); // en kendt tælles stadig for sig selv
  const n = m.db.prepare("SELECT count(*) AS n FROM taelling WHERE hvad LIKE 'henv:%'").get().n;
  assert.equal(n, 101, "100 domæner + Andre");
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE hvad = 'henv:*'").get().antal, 3);
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE hvad = 'henv:side5.dk'").get().antal, 2);
  assert.match(await m.side(), /<th scope="row">Andre<\/th><td>3<\/td>/);
});

test("Slut før start: spillet tæller stadig som gennemført", async () => {
  const m = nytMiljoe();
  const runde = Date.now();
  assert.equal((await m.send({type: "slut", runde})).status, 204);
  // En slut uden start tæller ikke som et spil.
  assert.match(await m.side(), /<strong>0<\/strong>Startede spil/);
  assert.equal((await m.send({type: "start", runde, tilstand: "mestring", saet: "kanon", saetNavn: "Historiekanon", pladser: 1})).status, 204);
  await m.send({type: "start", runde, tilstand: "lokal", saet: "classic", saetNavn: "X", pladser: 2}); // dublet ændrer intet
  const r = m.db.prepare("SELECT * FROM spil").all();
  assert.equal(r.length, 1);
  assert.equal(r[0].slut, 1);
  assert.equal(r[0].tilstand, "mestring");
  const html = await m.side();
  assert.match(html, /<strong>1<\/strong>Startede spil/);
  assert.match(html, /<strong>100 %<\/strong>Gennemført/);
  // Slut-rækker, hvis start aldrig kom, slettes efter to døgn.
  await m.send({type: "slut", runde: runde - 1});
  m.db.exec("UPDATE spil SET dag = '2020-01-02' WHERE tilstand IS NULL");
  await m.stats.alarm(); // oprydningen kører ved døgnskiftet, ikke ved hvert kald
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM spil").get().n, 1);
});

test("Oprydningen sættes som alarm efter midnat og kører uden besøg", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"});
  await m.send({type: "besoeg"});
  assert.equal(m.alarmer.length, 1, "én alarm pr. døgn");
  const t = m.alarmer[0];
  const dag = d => new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Copenhagen"}).format(d);
  assert.notEqual(dag(t), iDag, "alarmen ligger i morgen");
  assert.equal(dag(t - 3600000), iDag, "og lige efter midnat");
  // Lad som om, dagens data er fra i går, og kør alarmen uden nogen ny hændelse.
  m.db.exec("UPDATE besoegende SET dag = '2020-01-02'; UPDATE salt SET dag = '2020-01-02'");
  await m.stats.alarm();
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM besoegende").get().n, 0);
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM salt").get().n, 0);
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE dag = '2020-01-02' AND hvad = 'unikke'").get().antal, 1);
});

test("Henvisning gemmes kun som hoveddomæne, og ukendte kilder bliver til andet", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg", henvisning: "minskole.aula.dk", kilde: "skolenavn-7b"});
  await m.send({type: "besoeg", henvisning: "www.bbc.co.uk", kilde: "facebook"});
  const t = Object.fromEntries(m.db.prepare("SELECT hvad, antal FROM taelling").all().map(r => [r.hvad, r.antal]));
  assert.equal(t["henv:aula.dk"], 1);
  assert.equal(t["henv:bbc.co.uk"], 1);
  assert.equal(t["kilde:andet"], 1);
  assert.equal(t["kilde:facebook"], 1);
  assert.ok(!Object.keys(t).some(k => /minskole|skolenavn/.test(k)));
  // Listen kan ændres i wrangler.toml.
  m.env.STATISTIK_KILDER = "skolenavn-7b";
  await m.send({type: "besoeg", kilde: "skolenavn-7b"});
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE hvad = 'kilde:skolenavn-7b'").get().antal, 1);
});

test("Besøg og spil fordeles på timer i dansk tid", async () => {
  const m = nytMiljoe();
  const dkTime = t => Number(new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Copenhagen", hour: "numeric", hourCycle: "h23"}).format(t)) % 24;
  const tt = n => String(n).padStart(2, "0");
  const timeNu = dkTime(Date.now());
  await m.send({type: "besoeg"});
  await m.send({type: "besoeg"});
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE hvad = ?").get("time:" + tt(timeNu)).antal, 2);
  // Et spil, der blev startet for 5 timer siden, tælles i sin egen time (ud fra rundens id).
  const runde = Date.now() - 5 * 3600000;
  const timeForRunde = dkTime(runde);
  assert.equal(timeForRunde, (timeNu + 19) % 24, "5 timer tidligere (uden skift til/fra sommertid)");
  await m.send({type: "start", runde, tilstand: "mestring", saet: "kanon", saetNavn: "Historiekanon", pladser: 1});
  const html = await m.side();
  assert.match(html, /<h2>Hvornår\?<\/h2>/);
  assert.match(html, /class="panel p-besoeg-time-alt"/);
  assert.ok(html.includes('<th scope="row">Kl. ' + tt(timeNu) + "-" + tt((timeNu + 1) % 24) + "</th><td>2</td>"), "besøg i denne time");
  assert.ok(html.includes('<th scope="row">Kl. ' + tt(timeForRunde) + "-" + tt((timeForRunde + 1) % 24) + "</th><td>1</td>"), "spillet i sin time");
});

test("Nye besøgende og nye spillere tælles én gang pr. person pr. dag, i deres første time", async () => {
  const m = nytMiljoe();
  const tt = n => String(n).padStart(2, "0");
  const k = tt(Number(new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Copenhagen", hour: "numeric", hourCycle: "h23"}).format(Date.now())) % 24);
  const runde = Date.now();
  await m.send({type: "besoeg"});                      // A: ny besøgende
  await m.send({type: "besoeg"});                      // A igen: gentaget besøg
  await m.send({type: "besoeg"}, {ip: "9.9.9.9"});     // B: ny besøgende
  await m.send({type: "start", runde, tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1});          // A: ny spiller
  await m.send({type: "start", runde: runde - 1, tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1}); // A igen: ikke ny
  const t = Object.fromEntries(m.db.prepare("SELECT hvad, antal FROM taelling").all().map(r => [r.hvad, r.antal]));
  assert.equal(t["nybes:" + k], 2);
  assert.equal(t["nyspil:" + k], 1);
  assert.equal(t["time:" + k], 3);
  const html = await m.side();
  assert.match(html, /class="panel p-spillere-time-alt"/);
  assert.match(html, /<strong>1<\/strong>Spillere\*/);
  assert.ok(html.includes("<td>3</td><td>2</td><td>1</td>"), "besøg, nye besøgende og gentagne besøg i timen");
  // Efter midnat slettes listen over dagens spillere, og samme person er ny igen.
  m.db.exec("UPDATE besoegende SET dag = '2020-01-02'; UPDATE spillere SET dag = '2020-01-02'; UPDATE salt SET dag = '2020-01-02'");
  await m.stats.alarm();
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM spillere").get().n, 0);
  await m.send({type: "start", runde: runde - 2, tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1});
  assert.equal(m.db.prepare("SELECT antal FROM taelling WHERE hvad = ?").get("nyspil:" + k).antal, 2);
});

test("Et kortsæt, der har skiftet navn, står én gang med det nyeste navn", async () => {
  const m = nytMiljoe();
  const nu = Date.now();
  await m.send({type: "start", runde: nu - 3000, tilstand: "mestring", saet: "kanon-del1", saetNavn: "Historiekanon – del 1", pladser: 1});
  await m.send({type: "start", runde: nu - 2000, tilstand: "mestring", saet: "kanon-del1", saetNavn: "Historiekanon del 1", pladser: 1});
  // En gammel hændelse, der kommer frem sent, ændrer ikke navnet.
  await m.send({type: "start", runde: nu - 9000, tilstand: "mestring", saet: "kanon-del1", saetNavn: "Zzz gammelt navn", pladser: 1});
  const html = await m.side();
  assert.match(html, /<th scope="row">Historiekanon del 1<\/th><td>3<\/td>/);
  assert.doesNotMatch(html, /Historiekanon – del 1|Zzz gammelt navn/);
});

test("Over tid har sit eget tidsrum, uafhængigt af perioden øverst", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"});
  const dagFor = n => new Date(Date.parse(iDag) - n * 86400000).toISOString().slice(0, 10);
  m.db.exec(`INSERT INTO taelling VALUES ('${dagFor(100)}', 'besoeg', 7), ('2020-01-05', 'besoeg', 9)`);
  const html = await m.side("?periode=7");
  const panel = navn => html.split('class="panel p-' + navn + '"')[1].split('class="panel ')[0];
  assert.match(html, /id="overtid-tid-30" checked/, "1 måned er valgt fra start");
  assert.match(html, /<strong>1<\/strong>Besøg/, "nøgletallene følger stadig perioden");
  assert.ok(panel("besoeg-dag-183").includes('<th scope="row">' + dagFor(100) + "</th><td>7</td>"), "6 måneder når 100 dage tilbage");
  assert.ok(!panel("besoeg-dag-30").includes(dagFor(100)), "1 måned gør ikke");
  assert.ok(!html.includes("2020-01-05"), "ældre end 1 år vises ikke");
  const punkter = navn => panel(navn).match(/<rect class="hover"/g).length;
  assert.equal(punkter("besoeg-dag-365"), 365);
  assert.equal(punkter("spil-time-1"), 24, "1 dag pr. time = de seneste 24 timer");
  assert.equal(punkter("besoeg-time-3"), 72);
  assert.equal(punkter("besoeg-time-365"), 7 * 24, "pr. time højst 7 dage");
  assert.match(panel("besoeg-time-365"), /Pr\. time viser højst de seneste 7 dage/);
  assert.doesNotMatch(panel("besoeg-time-7"), /viser højst/);
});

test("Vælg linjer: startede og gennemførte fra start, spiltyperne kan tilvælges, og aksen følger den største valgte", async () => {
  const m = nytMiljoe();
  const nu = Date.now();
  for (let i = 0; i < 30; i++) await m.send({type: "start", runde: nu - i, tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1});
  await m.send({type: "start", runde: nu - 100, tilstand: "online", saet: "kanon", saetNavn: "H", pladser: 2});
  await m.send({type: "slut", runde: nu - 100});
  const html = await m.side("?periode=1");
  assert.match(html, /<a aria-current="page" href="\?periode=1">I dag<\/a>/);
  assert.match(html, /id="overtid-serie-startet" checked/);
  assert.match(html, /id="overtid-serie-slut" checked/);
  assert.match(html, /id="overtid-serie-mestring">/, "spiltyperne er fravalgt fra start");
  assert.match(html, /#overtid:not\(:has\(#overtid-serie-online:checked\)\) \.s-online\{display:none\}/);
  const panel = html.split('class="panel p-spil-dag-30"')[1].split('class="panel ')[0];
  assert.ok(panel.includes(": 31 startede spil, 1 gennemført, 1 online duel, 30 mestring</title>"));
  // Toppe: startet og mestring 50, resten 1. Kun linjer med top 1 valgt: aksen går til 1 (50 gange større).
  assert.ok(html.includes("#overtid:not(:has(#overtid-serie-startet:checked,#overtid-serie-mestring:checked)):has(#overtid-serie-slut:checked,#overtid-serie-online:checked,#overtid-serie-lokal:checked,#overtid-serie-overlevelse:checked,#overtid-serie-oev:checked) .p-spil-dag-30 .linjer{transform:scaleY(50)}"));
  assert.match(html, /Vis tal.*<th>Startede spil<\/th><th>Gennemført<\/th><th>Opgivet<\/th><th>Online Duel<\/th>/s);
  // Kun sidens eget script må køre.
  const res = await statsRoute(new Request("https://test/statistik", {headers: {Authorization: "Basic " + btoa("admin:test")}}), m.env);
  const nonce = res.headers.get("Content-Security-Policy").match(/'nonce-([^']+)'/)[1];
  assert.ok((await res.text()).includes('<script nonce="' + nonce + '">'));
});

test("Robotter tælles kun som et samlet antal: browsertype eller datacenter", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"}, {ua: "Mozilla/5.0 (compatible; Googlebot/2.1)", cf: {country: "US"}});
  await m.send({type: "besoeg"}, {ip: "65.21.0.1", ua: "Mozilla/5.0 Chrome/131", cf: {country: "FI", asn: 24940}}); // Hetzner
  await m.send({type: "start", runde: Date.now(), tilstand: "mestring", saet: "kanon", saetNavn: "H", pladser: 1}, {ua: "HeadlessChrome/120"});
  await m.send({type: "besoeg"}, {ua: "Mozilla/5.0 (Linux; Android 12; CUBOT X50) Chrome/120", cf: {country: "DK", asn: 3292}}); // telefon, TDC
  const t = Object.fromEntries(m.db.prepare("SELECT hvad, antal FROM taelling").all().map(r => [r.hvad, r.antal]));
  assert.equal(t.robot, 2);
  assert.equal(t.besoeg, 1);
  assert.equal(t["land:DK"], 1);
  assert.equal(t["land:US"], undefined);
  assert.equal(t["land:FI"], undefined);
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM spil").get().n, 0, "robottens spil tælles ikke");
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM besoegende").get().n, 1, "ingen hash for robotter");
  assert.match(await m.side(), /2 besøg fra robotter er sorteret fra/);
});

test("I alt er valgt fra start", async () => {
  const html = await nytMiljoe().side();
  assert.match(html, /id="hvornaar-maal-alt" checked/);
});

test("Snit pr. dag deler med antal dage siden første registrering", async () => {
  const m = nytMiljoe();
  const igaar = new Date(Date.parse(iDag) - 86400000).toISOString().slice(0, 10);
  m.db.exec(`INSERT INTO taelling VALUES ('${igaar}', 'besoeg', 4), ('${igaar}', 'time:10', 4), ('${igaar}', 'nybes:10', 4)`);
  m.db.exec(`INSERT INTO taelling VALUES ('${iDag}', 'besoeg', 2), ('${iDag}', 'time:10', 2), ('${iDag}', 'nybes:10', 2)`);
  const html = await m.side();
  // 6 besøg kl. 10 over 2 dage: 6 i alt, 3 i snit.
  assert.match(html, /<strong>6<\/strong>Besøg<small>≈ 3 pr\. dag<\/small>/);
  const panel = navn => html.split('class="panel p-' + navn + '"')[1].split('class="panel ')[0];
  assert.ok(panel("besoeg-time-alt").includes('<th scope="row">Kl. 10-11</th><td>6</td>'));
  assert.ok(panel("besoeg-time-snit").includes('<th scope="row">Kl. 10-11</th><td>6 (3 pr. dag)</td>'));
});

test("En serie, der først tælles inde i perioden, viser hvornår, og utalte ugedage står som –", async () => {
  const m = nytMiljoe();
  const dagFor = n => new Date(Date.parse(iDag) - n * 86400000).toISOString().slice(0, 10);
  for (let n = 6; n >= 0; n--) m.db.exec(`INSERT INTO taelling VALUES ('${dagFor(n)}', 'besoeg', 10)`);
  for (let n = 4; n >= 0; n--) m.db.exec(`INSERT INTO taelling VALUES ('${dagFor(n)}', 'nyspil:10', 2)`); // spillere kun de sidste 5 dage
  const html = await m.side("?periode=7");
  const panel = navn => html.split('class="panel p-' + navn + '"')[1].split('class="panel ')[0];
  const ugedag = d => ["søndag", "mandag", "tirsdag", "onsdag", "torsdag", "fredag", "lørdag"][new Date(d + "T12:00:00Z").getUTCDay()];
  const fraTekst = "Spillere er talt fra " + ugedag(dagFor(4));
  assert.ok(panel("spillere-uge-alt").includes(fraTekst), "noten nævner startdagen");
  assert.ok(panel("spillere-uge-alt").includes("Ikke talt endnu: " + ugedag(dagFor(6)) + ", " + ugedag(dagFor(5))) ||
    panel("spillere-uge-alt").includes("Ikke talt endnu: " + ugedag(dagFor(5)) + ", " + ugedag(dagFor(6))), "de to utalte ugedage");
  assert.ok(panel("spillere-uge-alt").includes("<td>–</td>"));
  // Besøg er talt hele perioden: ingen note.
  assert.doesNotMatch(panel("besoeg-uge-alt"), /er talt fra/);
});

test("Hvornår viser kun unikke besøgende i grafen, også pr. ugedag; tabellen har alle tal", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"});
  await m.send({type: "besoeg"});                  // samme person igen
  await m.send({type: "besoeg"}, {ip: "9.9.9.9"}); // anden person
  const html = await m.side();
  const panel = navn => html.split('class="panel p-' + navn + '"')[1].split('class="panel ')[0];
  const ugedag = ["Søndag", "Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag"][new Date(iDag + "T12:00:00Z").getUTCDay()];
  for (const p of ["besoeg-time-alt", "besoeg-uge-alt"]) {
    assert.ok(panel(p).includes("<b style=\"color:") && panel(p).includes(">Unikke besøgende</b>"), p);
    assert.ok(!panel(p).split("<details")[0].includes("Gentagne besøg"), "kun unikke i grafen: " + p);
  }
  assert.ok(panel("besoeg-uge-alt").includes('<th scope="row">' + ugedag + "</th><td>3</td><td>2</td><td>1</td>"), "besøg, unikke og gentagne på dagens ugedag");
  assert.ok(panel("spillere-uge-alt").includes("Unikke spillere"));
  assert.ok(panel("spil-uge-alt").includes("Alle spil, også flere fra samme person"));
});

test("Over tid kan vises pr. time: besøg og unikke i den time, de skete", async () => {
  const m = nytMiljoe();
  await m.send({type: "besoeg"});
  await m.send({type: "besoeg"});
  await m.send({type: "besoeg"}, {ip: "9.9.9.9"});
  const html = await m.side("?periode=30");
  assert.match(html, /class="panel p-besoeg-time-30"/);
  assert.match(html, /class="panel p-spil-dag-30"/);
  const t = String(Number(new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Copenhagen", hour: "numeric", hourCycle: "h23"}).format(Date.now())) % 24).padStart(2, "0");
  const dato = iDag.slice(5).split("-").reverse().join("/");
  assert.ok(html.includes("<title>" + dato + " kl. " + t + ": 3 besøg, 2 unikke besøgende</title>"));
  assert.match(html, /Pr\. time viser højst de seneste 7 dage/);
});

test("Feedback gemmes uden netadresse, vises med login og begrænses pr. netværk", async () => {
  const m = nytMiljoe();
  const fb = (f, {ip = "198.51.100.7", origin = ORIGIN} = {}) => statsRoute(new Request("https://test/feedback",
    {method: "POST", headers: {Origin: origin, "CF-Connecting-IP": ip, "User-Agent": "Edge"}, body: JSON.stringify(f)}), m.env);
  assert.equal((await fb({sted: "kort", farve: "roed", tekst: "<b>Forkert</b> kilde", kort: "kanon-01", kortTitel: "Guldhornene"})).status, 204);
  assert.equal((await fb({sted: "forside", farve: "groen"})).status, 204);
  // Ugyldigt: intet indhold, ukendt sted, forkert afsender.
  assert.equal((await fb({sted: "forside", tekst: "   "})).status, 400);
  assert.equal((await fb({sted: "andet", tekst: "x"})).status, 400);
  assert.equal((await fb({sted: "forside", tekst: "x"}, {origin: "https://ond.example"})).status, 403);
  // Kort-id gemmes kun fra (i)-boksen.
  await fb({sted: "resultat", tekst: "Sjovt", kort: "kanon-01"});
  assert.equal(m.db.prepare("SELECT kort FROM feedback WHERE sted = 'resultat'").get().kort, null);
  assert.doesNotMatch(JSON.stringify(m.db.prepare("SELECT * FROM feedback").all().concat(m.db.prepare("SELECT * FROM feedback_net").all())), /198\.51\.100\.7/);
  // Siden kræver login og viser teksten sikkert.
  assert.equal((await statsRoute(new Request("https://test/feedback"), m.env)).status, 401);
  const side = await (await statsRoute(new Request("https://test/feedback", {headers: {Authorization: "Basic " + btoa("admin:test")}}), m.env)).text();
  assert.match(side, /&lt;b&gt;Forkert&lt;\/b&gt; kilde/);
  assert.match(side, /Guldhornene <code>kanon-01<\/code>/);
  // Højst 300 pr. netværk pr. døgn; et andet netværk kan stadig sende.
  m.db.exec("UPDATE feedback_net SET antal = 300");
  assert.equal((await fb({sted: "forside", tekst: "nr. 301"})).status, 429);
  assert.equal((await fb({sted: "forside", tekst: "andet net"}, {ip: "203.0.113.9"})).status, 204);
  // Dagens tællere ryddes op efter midnat.
  m.db.exec("UPDATE feedback_net SET dag = '2020-01-02'");
  await m.stats.alarm();
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM feedback_net").get().n, 0);
  assert.equal(m.db.prepare("SELECT count(*) AS n FROM feedback").get().n, 4);
  // Testudgaven må sende feedback (markeres "Test" og vises på statistiksiden), men ikke statistik.
  const TEST = "https://test-kronologi.example";
  assert.equal((await fb({sted: "forside", tekst: "fra test"}, {origin: TEST})).status, 403);
  m.env.FEEDBACK_TEST_ORIGIN = TEST;
  assert.equal((await fb({sted: "forside", tekst: "fra test"}, {origin: TEST, ip: "192.0.2.1"})).status, 204);
  assert.equal((await m.send({type: "besoeg"}, {origin: TEST})).status, 403);
  const stat = await m.side();
  assert.match(stat, /Feedback \(5\)/);
  assert.match(stat, /<span class="test">Test<\/span> · Forsiden<\/small>fra test/);
  assert.match(stat, /&lt;b&gt;Forkert&lt;\/b&gt; kilde/);
});
