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
  const stats = new Statistik({storage: {sql}}, {});
  const env = {STATISTIK_KODE: "test", STATISTIK_ORIGIN: ORIGIN2 + ", " + ORIGIN,
    STATS: {idFromName: s => s, get: () => ({fetch: (r, init) => stats.fetch(new Request(r, init))})}};
  const send = (e, {ip = "1.2.3.4", ua = "Edge", origin = ORIGIN} = {}) => statsRoute(new Request("https://test/haendelse",
    {method: "POST", headers: {Origin: origin, "CF-Connecting-IP": ip, "User-Agent": ua}, body: JSON.stringify(e)}), env);
  const side = async (sti = "") => (await statsRoute(new Request("https://test/statistik" + sti,
    {headers: {Authorization: "Basic " + btoa("admin:test")}}), env)).text();
  return {db, sql, env, send, side};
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
  assert.ok(html.includes(iDag + ": 2 spil (1 gennemført, 1 opgivet)"), "tooltip for dagens søjle");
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
  const alt = JSON.stringify(["taelling", "salt", "besoegende", "spil"].map(t => m.db.prepare("SELECT * FROM " + t).all()));
  assert.doesNotMatch(alt, /203\.0\.113\.77|MinHemmeligeBrowser/);
});
