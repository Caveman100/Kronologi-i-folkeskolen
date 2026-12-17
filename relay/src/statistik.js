// Epoke spilstatistik: tager imod små hændelser fra spillet og viser et dashboard på /statistik.
//
// Privatliv: spillet gemmer INTET i elevens browser. Unikke besøgende tælles her på serveren
// med en hash af netadresse + browsertype + et tilfældigt "salt", der skiftes hver dag.
// Når et døgn er slut, bliver dagens hashes lagt sammen til ét tal og slettet sammen med saltet
// (af en alarm lige efter midnat, også hvis ingen besøger siden), så ingen besøgende kan genkendes bagefter eller følges fra dag til dag.
// Derfor er "unikke besøgende" for en periode summen af de daglige tal.
//
// Hændelser (POST /haendelse, JSON):
//   {type:"besoeg", henvisning?, kilde?}                siden er åbnet
//       henvisning: hoveddomænet på siden, man kom fra (fx "google.com"; underdomæner fjernes);
//       kilde: ?kilde= fra linket, kun hvis den står i STATISTIK_KILDER (ellers "andet").
//       Land og dansk region slår Cloudflare selv op ud fra netadressen (req.cf); kun antal gemmes.
//       Timen (dansk tid) tælles også, som "time:19" pr. dag, til grafen "Besøg pr. time".
//   Hver persons første hændelse i døgnet tælles som "nybes:19" (ny besøgende i den time), og
//   første start i døgnet som "nyspil:19" (ny spiller). Kun antal gemmes; dagens hashes slettes efter midnat.
//   {type:"skaerm", skaerm:"laer"}                      en skærm er vist (se SKAERME)
//   {type:"start", runde, tilstand, saet, saetNavn, pladser}   et spil er startet
//   {type:"slut", runde}                                spillet er gennemført
//
// Feedback (POST /feedback, JSON): {sted:"forside"|"kort"|"resultat", farve?:"roed"|"gul"|"groen", tekst?, kort?, kortTitel?}
//   Gemmes uden netadresse. Højst FEEDBACK_PR_NET forslag pr. døgn pr. netværk (dagens hash af netadressen).
//   Læses på /feedback med samme login som /statistik.

import { DurableObject } from "cloudflare:workers";

// Spiltilstande og skærme, der må registreres (nøgle → tekst på dashboardet).
const TILSTANDE = {online: "Online Duel", lokal: "Duel på samme skærm", mestring: "Mestring", overlevelse: "Overlevelse", oev: "Øv fejl"};
const SKAERME = {quiz: "Quiz", laer: "Lær", duel: "Duel", online: "Online", indstillinger: "Indstillinger"};
const PERIODER = {"1": "I dag", "7": "7 dage", "30": "30 dage", "90": "90 dage", all: "Hele perioden"};
// Grafen "Over tid" har sit eget tidsrum, talt tilbage fra i dag (nøgle = antal dage). Uafhængigt af perioden øverst.
const TIDSRUM = {"1": "1 dag", "3": "3 dage", "7": "1 uge", "30": "1 måned", "183": "6 måneder", "365": "1 år"};
// Baggrundsmaleriet hentes fra det udgivne spil.
const STATISTIK_BAGGRUND = "https://kronologi.hebsgaard-per.workers.dev/images/the-savage-state.jpg";
const MAKS_BYTES = 512; // en hændelse er altid lille
const MAKS_FEEDBACK_BYTES = 8192, MAKS_FEEDBACK_TEGN = 1000;
const FEEDBACK_PR_NET = 300; // forslag pr. døgn pr. netværk (en hel skole deler ofte én netadresse)
const FARVER = {roed: "Rød", gul: "Gul", groen: "Grøn"};
const STEDER = {forside: "Forsiden", kort: "Kortets (i)", resultat: "Resultatet"};
// Danske regioner (ISO 3166-2-koder, som Cloudflare giver i cf.regionCode).
const REGIONER = {"84": "Region Hovedstaden", "85": "Region Sjælland", "83": "Region Syddanmark", "82": "Region Midtjylland", "81": "Region Nordjylland"};
// Hvis Cloudflare kun giver regionens engelske navn.
const REGION_NAVNE = {"Capital Region": "84", "Zealand": "85", "South Denmark": "83", "Central Jutland": "82", "North Denmark": "81"};
// Højst så mange forskellige henvisninger/kilder pr. dag; resten tælles som "Andre".
const MAKS_FORSKELLIGE = 100;

// Kilder (?kilde= i links), der må tælles. Andre værdier tælles som "andet", så et link ikke kan
// gemme fx et skolenavn eller et elevnavn. Listen kan ændres med STATISTIK_KILDER i wrangler.toml.
const STANDARD_KILDER = "nyhedsbrev,facebook,linkedin,instagram,emu,aula,mail,qr,foredrag";
// Robotter tælles ikke med (kun som et samlet antal): browsertyper, der siger, de er en robot eller et værktøj,
// og netværk, der tilhører store datacentre, hvor crawlere kører (fx Hetzner i Finland, Google og Amazon i USA).
// Almindelige internetudbydere og VPN som iCloud Privat videresending står ikke på listen.
const ROBOT_BROWSER = /(?<!cu)bot\b|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|python|curl|wget|httpclient|java\/|go-http|phantom|selenium|puppeteer|playwright/i;
const DATACENTRE = new Set([
  24940, 213230, // Hetzner
  16276,         // OVH
  14061,         // DigitalOcean
  16509, 14618,  // Amazon (AWS)
  15169, 396982, // Google, Google Cloud
  8075,          // Microsoft (Azure)
  63949,         // Linode/Akamai Cloud
  51167,         // Contabo
  20473,         // Vultr
  31898,         // Oracle Cloud
  45102, 132203, // Alibaba, Tencent
  12876,         // Scaleway
  60781, 28753,  // Leaseweb
]);
// Domæner, hvor hoveddomænet har tre led (fx "bbc.co.uk").
const TO_LEDS_ENDELSER = /\.(co|com|org|net|ac|gov|edu)\.[a-z]{2}$/;

// Kun hoveddomænet: "minskole.aula.dk" bliver "aula.dk", så underdomæner (fx en skoles) ikke gemmes.
export function hovedDomaene(h) {
  const led = String(h).toLowerCase().replace(/\.$/, "").split(".").filter(Boolean);
  return led.slice(TO_LEDS_ENDELSER.test("." + led.join(".")) ? -3 : -2).join(".");
}

// Dato som "2026-11-30" i dansk tid.
const datoFormat = new Intl.DateTimeFormat("sv-SE", {timeZone: "Europe/Copenhagen"});
const dag = tid => datoFormat.format(tid);
// Timen (0-23) i dansk tid, til graferne over tidspunkt på døgnet.
const timeFormat = new Intl.DateTimeFormat("en-GB", {timeZone: "Europe/Copenhagen", hour: "numeric", hourCycle: "h23"});
const time = tid => Number(timeFormat.format(tid)) % 24;
const toCifre = n => String(n).padStart(2, "0");
const ingenCache = {"Cache-Control": "no-store"};

// Undgå at tekst fra hændelser kan blive til HTML på dashboardet.
const html = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);

// Tjek at en hændelse har præcis den form, vi forventer. Returnerer null ved fejl.
function tjekHaendelse(e, kilder) {
  if (!e || typeof e !== "object") return null;
  if (e.type === "besoeg") {
    // Henvisning og kilde er frivillige; en forkert værdi droppes bare.
    const b = {type: "besoeg"};
    if (typeof e.henvisning === "string" && /^[a-z0-9.-]{1,80}$/.test(e.henvisning)) b.henvisning = hovedDomaene(e.henvisning) || undefined;
    if (typeof e.kilde === "string" && /^[a-z0-9æøå-]{1,30}$/.test(e.kilde)) b.kilde = kilder.includes(e.kilde) ? e.kilde : "andet";
    return b;
  }
  if (e.type === "skaerm") return Object.hasOwn(SKAERME, e.skaerm) ? {type: "skaerm", skaerm: e.skaerm} : null;
  // Rundens id er det tidspunkt (ms), hvor kortene blev givet.
  const runde = Number.isFinite(e.runde) && e.runde > Date.UTC(2020, 0, 1) && e.runde < Date.now() + 86400000;
  if (e.type === "slut") return runde ? {type: "slut", runde: String(e.runde)} : null;
  if (e.type !== "start" || !runde || !Object.hasOwn(TILSTANDE, e.tilstand)) return null;
  if (typeof e.saet !== "string" || !/^[a-z0-9-]{1,40}$/.test(e.saet)) return null;
  if (!Number.isInteger(e.pladser) || e.pladser < 1 || e.pladser > 6) return null;
  const navn = typeof e.saetNavn === "string" ? e.saetNavn.slice(0, 60) : e.saet;
  return {type: "start", runde: String(e.runde), tilstand: e.tilstand, saet: e.saet, saetNavn: navn, pladser: e.pladser};
}

// Tjek et feedbackforslag. Mindst en farve eller en tekst. Returnerer null ved fejl.
function tjekFeedback(f) {
  if (!f || typeof f !== "object" || !Object.hasOwn(STEDER, f.sted)) return null;
  const farve = Object.hasOwn(FARVER, f.farve) ? f.farve : null;
  const tekst = typeof f.tekst === "string" ? f.tekst.trim().slice(0, MAKS_FEEDBACK_TEGN) : "";
  if (!farve && !tekst) return null;
  const kort = f.sted === "kort" && typeof f.kort === "string" && /^[\w-]{1,60}$/.test(f.kort) ? f.kort : null;
  const kortTitel = kort && typeof f.kortTitel === "string" ? f.kortTitel.slice(0, 120) : null;
  return {sted: f.sted, farve, tekst, kort, kortTitel};
}

// Læs højst maks bytes fra en forespørgsel.
async function laesKrop(req, maks = MAKS_BYTES) {
  if (!req.body || Number(req.headers.get("content-length")) > maks) return null;
  const reader = req.body.getReader();
  const dele = [];
  let laengde = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    laengde += value.length;
    if (laengde > maks) { void reader.cancel(); return null; }
    dele.push(value);
  }
  const bytes = new Uint8Array(laengde);
  let i = 0;
  for (const d of dele) { bytes.set(d, i); i += d.length; }
  try { return JSON.parse(new TextDecoder().decode(bytes)); } catch { return null; }
}

// Sammenlign to tekster uden at afsløre via svartiden, hvor langt de ligner hinanden.
function ens(a, b) {
  if (a.length !== b.length) return false;
  let forskel = 0;
  for (let i = 0; i < a.length; i++) forskel |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return forskel === 0;
}

// Indgang fra Workeren for /haendelse, /statistik og /feedback.
export async function statsRoute(req, env) {
  const url = new URL(req.url);
  const lager = () => env.STATS.get(env.STATS.idFromName("spilstatistik"));

  // /statistik og visning af feedback (GET /feedback) kræver login.
  if (url.pathname === "/statistik" || (url.pathname === "/feedback" && req.method === "GET")) {
    if (!env.STATISTIK_KODE) return new Response("Statistik er ikke sat op.", {status: 503, headers: ingenCache});
    // Ekstra læsekode til Claude (STATISTIK_KODE_CLAUDE, bruger "claude"), så den kan lukkes uden at røre admin-koden.
    const login = req.headers.get("Authorization") || "";
    const okAdmin = ens(login, "Basic " + btoa("admin:" + env.STATISTIK_KODE));
    const okClaude = !!env.STATISTIK_KODE_CLAUDE && ens(login, "Basic " + btoa("claude:" + env.STATISTIK_KODE_CLAUDE));
    if (!okAdmin && !okClaude)
      return new Response("Log ind for at se statistik.", {status: 401, headers: {...ingenCache, "WWW-Authenticate": 'Basic realm="Epoke"'}});
    if (req.method !== "GET") return new Response(null, {status: 405});
    return lager().fetch(req);
  }

  // /haendelse: kun fra det udgivne spil (STATISTIK_ORIGIN i wrangler.toml, kommasepareret).
  const origin = req.headers.get("Origin") || "";
  const tilladte = (env.STATISTIK_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  // Testudgaven (FEEDBACK_TEST_ORIGIN) må kun sende feedback hertil; den markeres som "test".
  const fraTest = url.pathname === "/feedback" && !!env.FEEDBACK_TEST_ORIGIN && origin === env.FEEDBACK_TEST_ORIGIN.trim();
  if ((!tilladte.includes(origin) && !fraTest) || req.method !== "POST") return new Response(null, {status: 403});
  const svarHoveder = {"Access-Control-Allow-Origin": origin};
  if (url.pathname === "/feedback") {
    const f = tjekFeedback(await laesKrop(req, MAKS_FEEDBACK_BYTES));
    if (!f) return new Response(null, {status: 400, headers: svarHoveder});
    // Robotter: lad som om det lykkedes, men gem intet.
    if (ROBOT_BROWSER.test(req.headers.get("User-Agent") || "") || DATACENTRE.has(Number(req.cf?.asn))) return new Response(null, {status: 204, headers: svarHoveder});
    f.ip = req.headers.get("CF-Connecting-IP") || ""; // kun til dagens hash; gemmes aldrig
    f.udgave = fraTest ? "test" : null;
    const svar = await lager().fetch("https://internal/feedback", {method: "POST", body: JSON.stringify(f)});
    return new Response(null, {status: svar.status, headers: svarHoveder});
  }
  const kilder = (env.STATISTIK_KILDER ?? STANDARD_KILDER).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const e = tjekHaendelse(await laesKrop(req), kilder);
  if (!e) return new Response(null, {status: 400, headers: svarHoveder});
  // Netadresse og browsertype bruges kun til dagens hash og gemmes aldrig som de er.
  e.ip = req.headers.get("CF-Connecting-IP") || "";
  e.ua = (req.headers.get("User-Agent") || "").slice(0, 300);
  const cf = req.cf || {};
  e.robot = ROBOT_BROWSER.test(e.ua) || DATACENTRE.has(Number(cf.asn));
  // Land og region (kun ved besøg). Cloudflare giver "XX" for ukendt og "T1" for Tor.
  if (e.type === "besoeg") {
    e.land = /^[A-Z][A-Z0-9]$/.test(cf.country || "") ? cf.country : "";
    e.region = e.land === "DK" ? (REGIONER[cf.regionCode] ? cf.regionCode : REGION_NAVNE[cf.region] || "") : "";
  }
  const svar = await lager().fetch("https://internal/haendelse", {method: "POST", body: JSON.stringify(e)});
  return new Response(null, {status: svar.status, headers: svarHoveder});
}

// Én Durable Object med en lille SQLite-database til al statistik.
export class Statistik extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.lager = ctx.storage;
    // Første udgave gemte en nøgle pr. browser. Den tabel bruges ikke mere.
    this.sql.exec("DROP TABLE IF EXISTS deltagelse");
    // Tællere pr. dag: "besoeg", "unikke", "skaerm:laer" osv.
    this.sql.exec("CREATE TABLE IF NOT EXISTS taelling (dag TEXT, hvad TEXT, antal INTEGER, PRIMARY KEY(dag, hvad))");
    // Dagens salt og dagens besøgende (hash). Slettes, når døgnet er gået.
    this.sql.exec("CREATE TABLE IF NOT EXISTS salt (dag TEXT PRIMARY KEY, vaerdi TEXT)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS besoegende (dag TEXT, hash TEXT, PRIMARY KEY(dag, hash))");
    // Dagens besøgende, der har startet mindst ét spil (samme hash). Slettes også, når døgnet er gået.
    this.sql.exec("CREATE TABLE IF NOT EXISTS spillere (dag TEXT, hash TEXT, PRIMARY KEY(dag, hash))");
    // Ét spil pr. række. slut = 1, når spillet er gennemført.
    this.sql.exec("CREATE TABLE IF NOT EXISTS spil (runde TEXT PRIMARY KEY, dag TEXT, tilstand TEXT, saet TEXT, saet_navn TEXT, pladser INTEGER, slut INTEGER DEFAULT 0)");
    this.sql.exec("CREATE INDEX IF NOT EXISTS spil_dag ON spil(dag)");
    // Feedback fra spillet (uden netadresse) og dagens antal pr. netværk (hash; slettes, når døgnet er gået).
    this.sql.exec("CREATE TABLE IF NOT EXISTS feedback (id INTEGER PRIMARY KEY, tid INTEGER, sted TEXT, farve TEXT, kort TEXT, kort_titel TEXT, tekst TEXT)");
    // udgave = "test" for feedback fra testudgaven (kolonnen kom til senere, så den tilføjes, hvis den mangler).
    try { this.sql.exec("ALTER TABLE feedback ADD COLUMN udgave TEXT"); } catch {}
    this.sql.exec("CREATE TABLE IF NOT EXISTS feedback_net (dag TEXT, hash TEXT, antal INTEGER, PRIMARY KEY(dag, hash))");
  }

  // Læg afsluttede døgns besøgende sammen til ét tal, og slet hashes og salt.
  rydOp(idag) {
    this.sql.exec("INSERT INTO taelling SELECT dag, 'unikke', count(*) FROM besoegende WHERE dag < ? GROUP BY dag " +
      "ON CONFLICT(dag, hvad) DO UPDATE SET antal = antal + excluded.antal", idag);
    this.sql.exec("DELETE FROM besoegende WHERE dag < ?", idag);
    this.sql.exec("DELETE FROM spillere WHERE dag < ?", idag);
    this.sql.exec("DELETE FROM salt WHERE dag < ?", idag);
    this.sql.exec("DELETE FROM feedback_net WHERE dag < ?", idag);
    // Slut-hændelser, hvis start aldrig kom frem, slettes efter to døgn.
    this.sql.exec("DELETE FROM spil WHERE tilstand IS NULL AND dag < ?", new Date(Date.parse(idag) - 86400000).toISOString().slice(0, 10));
  }

  // Alarm lige efter midnat (dansk tid), så gårsdagens hashes og salt slettes, også selv om ingen
  // besøger siden. Dansk tid skifter altid på et helt klokkeslæt, så vi finder den første hele time,
  // hvor datoen er en anden end i dag.
  saetOprydning(idag) {
    if (!this.lager?.setAlarm) return; // fx i testene
    let t = Math.ceil(Date.now() / 3600000) * 3600000;
    while (dag(t) === idag) t += 3600000;
    return this.lager.setAlarm(t + 60000);
  }

  async alarm() {
    const idag = dag(Date.now());
    this.rydOp(idag);
    // Er der allerede besøgende i dag, skal deres hashes også ryddes op i nat.
    if (this.sql.exec("SELECT 1 FROM salt WHERE dag = ?", idag).toArray().length) await this.saetOprydning(idag);
  }

  taelOp(d, hvad) {
    this.sql.exec("INSERT INTO taelling VALUES (?, ?, 1) ON CONFLICT(dag, hvad) DO UPDATE SET antal = antal + 1", d, hvad);
  }

  // Som taelOp, men en ny værdi tælles som "Andre" (*), når der allerede er MAKS_FORSKELLIGE i dag.
  // Så kan ingen fylde databasen med opdigtede domæner.
  taelOpBegraenset(d, praefiks, vaerdi) {
    const findes = this.sql.exec("SELECT 1 FROM taelling WHERE dag = ? AND hvad = ?", d, praefiks + vaerdi).toArray().length;
    const antal = findes ? 0 : this.sql.exec("SELECT count(*) AS n FROM taelling WHERE dag = ? AND hvad LIKE ?", d, praefiks + "%").toArray()[0].n;
    this.taelOp(d, praefiks + (antal >= MAKS_FORSKELLIGE ? "*" : vaerdi));
  }

  async fetch(req) {
    const idag = dag(Date.now());
    // Ryd kun op, når dagens salt mangler (døgnets første kald). Før skete det ved hvert kald,
    // og oprydningen læser alle gemte spil, så Cloudflares grænse for læste rækker blev næsten nået.
    if (!this.sql.exec("SELECT 1 FROM salt WHERE dag = ?", idag).toArray().length) this.rydOp(idag);
    if (new URL(req.url).pathname === "/feedback") return req.method === "POST" ? this.gemFeedback(await req.json(), idag) : this.feedbackSide();
    if (req.method === "POST") return this.gem(await req.json(), idag);
    return this.dashboard(new URL(req.url).searchParams.get("periode"), idag);
  }

  // Hash af tekst med dagens salt (tilfældigt, kun kendt i dag og slettet efter midnat).
  async dagensHash(idag, tekst) {
    let salt = this.sql.exec("SELECT vaerdi FROM salt WHERE dag = ?", idag).toArray()[0]?.vaerdi;
    if (!salt) {
      salt = crypto.randomUUID();
      this.sql.exec("INSERT INTO salt VALUES (?, ?)", idag, salt);
      await this.saetOprydning(idag);
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "|" + tekst));
    return btoa(String.fromCharCode(...new Uint8Array(digest)));
  }

  async gemFeedback(f, idag) {
    const hash = await this.dagensHash(idag, "feedback|" + f.ip);
    const antal = this.sql.exec("SELECT antal FROM feedback_net WHERE dag = ? AND hash = ?", idag, hash).toArray()[0]?.antal || 0;
    if (antal >= FEEDBACK_PR_NET) return new Response(null, {status: 429});
    this.sql.exec("INSERT INTO feedback_net VALUES (?, ?, 1) ON CONFLICT(dag, hash) DO UPDATE SET antal = antal + 1", idag, hash);
    this.sql.exec("INSERT INTO feedback (tid, sted, farve, kort, kort_titel, tekst, udgave) VALUES (?, ?, ?, ?, ?, ?, ?)",
      Date.now(), f.sted, f.farve, f.kort, f.kortTitel, f.tekst, f.udgave ?? null);
    return new Response(null, {status: 204});
  }

  // De nyeste forslag som HTML-felter: tid, (Test), hvorfra, kort og teksten.
  feedbackListe(antal) {
    const tidFormat = new Intl.DateTimeFormat("da-DK", {timeZone: "Europe/Copenhagen", dateStyle: "short", timeStyle: "short"});
    return this.sql.exec("SELECT * FROM feedback ORDER BY id DESC LIMIT ?", antal).toArray().map(r => [
      tidFormat.format(r.tid) + (r.udgave === "test" ? ' <span class="test">Test</span>' : ""),
      STEDER[r.sted] || "",
      r.kort ? html(r.kort_titel || "") + " <code>" + html(r.kort) + "</code>" : "",
      html(r.tekst || (r.farve ? FARVER[r.farve] : "")),
    ]);
  }

  // Siden med feedback, nyeste først (højst 500).
  feedbackSide() {
    const raekker = this.feedbackListe(500).map(c => "<tr><td>" + c.join("</td><td>") + "</td></tr>").join("");
    const side = `<!DOCTYPE html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Feedback</title>
<style>body{margin:0;padding:16px 24px;background:#141b18;color:#e4ece7;font:15px/1.45 system-ui}h1{font:bold 1.6rem Georgia;margin:0 0 4px}
a{color:#8fd1b0}table{width:100%;border-collapse:collapse;margin-top:12px}th,td{text-align:left;vertical-align:top;border-bottom:1px solid #2a3530;padding:6px 8px}
th{color:#b9cbc0}td:first-child{white-space:nowrap;color:#93a69b}td:last-child{white-space:pre-wrap;overflow-wrap:anywhere}code{color:#f2c08a;font-size:.85em}
.test{background:#f2a65a;color:#141b18;border-radius:4px;padding:0 5px;font-size:.75rem;font-weight:700}</style>
<h1>Feedback</h1><a href="/statistik">← Spilstatistik</a>
${raekker ? "<table><thead><tr><th>Tid</th><th>Fra</th><th>Kort</th><th>Forslag</th></tr></thead><tbody>" + raekker + "</tbody></table>" : "<p>Ingen feedback endnu.</p>"}
</html>`;
    return new Response(side, {headers: {...ingenCache, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
  }

  async gem(e, idag) {
    // Robotter: kun et samlet antal besøg, ingen hash og ingen andre tal.
    if (e.robot) {
      if (e.type === "besoeg") this.taelOp(idag, "robot");
      return new Response(null, {status: 204});
    }
    const hash = await this.dagensHash(idag, e.ip + "|" + e.ua);
    const timeNu = toCifre(time(Date.now()));
    // Første hændelse fra denne person i dag: tæl en ny besøgende i denne time.
    if (!this.sql.exec("SELECT 1 FROM besoegende WHERE dag = ? AND hash = ?", idag, hash).toArray().length) {
      this.sql.exec("INSERT INTO besoegende VALUES (?, ?)", idag, hash);
      this.taelOp(idag, "nybes:" + timeNu);
    }
    // Første spil fra denne person i dag: tæl en ny spiller i denne time.
    if (e.type === "start" && !this.sql.exec("SELECT 1 FROM spillere WHERE dag = ? AND hash = ?", idag, hash).toArray().length) {
      this.sql.exec("INSERT INTO spillere VALUES (?, ?)", idag, hash);
      this.taelOp(idag, "nyspil:" + timeNu);
    }

    if (e.type === "besoeg") {
      this.taelOp(idag, "besoeg");
      this.taelOp(idag, "time:" + timeNu); // kun timen, fx "time:19"
      this.taelOp(idag, "land:" + (e.land || "XX"));
      if (e.land === "DK") this.taelOp(idag, "region:" + (e.region || "?"));
      this.taelOpBegraenset(idag, "henv:", e.henvisning || "-"); // "-" = direkte eller ukendt
      if (e.kilde) this.taelOpBegraenset(idag, "kilde:", e.kilde);
    }
    if (e.type === "skaerm") this.taelOp(idag, "skaerm:" + e.skaerm);
    // Start og slut kan nå frem i vilkårlig rækkefølge. Kommer slut først, laves rækken uden
    // tilstand; den udfyldes, når start kommer. Rækker uden tilstand tælles ikke på dashboardet.
    if (e.type === "start")
      this.sql.exec("INSERT INTO spil (runde, dag, tilstand, saet, saet_navn, pladser) VALUES (?, ?, ?, ?, ?, ?) " +
        "ON CONFLICT(runde) DO UPDATE SET tilstand = excluded.tilstand, saet = excluded.saet, saet_navn = excluded.saet_navn, pladser = excluded.pladser " +
        "WHERE spil.tilstand IS NULL", e.runde, dag(Number(e.runde)), e.tilstand, e.saet, e.saetNavn, e.pladser);
    if (e.type === "slut")
      this.sql.exec("INSERT INTO spil (runde, dag, slut) VALUES (?, ?, 1) ON CONFLICT(runde) DO UPDATE SET slut = 1",
        e.runde, dag(Number(e.runde)));
    return new Response(null, {status: 204});
  }

  dashboard(valg, idag) {
    const periode = valg && Object.hasOwn(PERIODER, valg) ? valg : "30";
    // Datoen n dage tilbage, når i dag tæller som den første.
    const dagFra = n => new Date(Date.parse(idag) - (n - 1) * 86400000).toISOString().slice(0, 10);
    const fra = periode === "all" ? "0000" : dagFra(Number(periode));
    const q = (sql, ...args) => this.sql.exec(sql, ...args).toArray();
    const spilTal = "count(*) AS startet, coalesce(sum(slut), 0) AS slut, coalesce(sum(pladser), 0) AS pladser";

    // Tællere for perioden. Dagens unikke ligger stadig som hashes.
    const taellinger = Object.fromEntries(q("SELECT hvad, sum(antal) AS n FROM taelling WHERE dag BETWEEN ? AND ? GROUP BY hvad", fra, idag).map(r => [r.hvad, r.n]));
    const unikkeIdag = q("SELECT count(*) AS n FROM besoegende WHERE dag = ?", idag)[0].n;
    const unikke = (taellinger.unikke || 0) + unikkeIdag;
    const sumAf = praefiks => Object.entries(taellinger).reduce((a, [k, n]) => a + (k.startsWith(praefiks) ? n : 0), 0);
    const spillere = sumAf("nyspil:");
    const [total] = q("SELECT " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ?", fra, idag);
    const tilstande = q("SELECT tilstand, " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY tilstand", fra, idag);
    // Kortsæt grupperes efter id og vises med det navn, sættet havde i det nyeste spil
    // (så et sæt, der har skiftet navn, står én gang med sit nye navn).
    const nyesteNavn = "(SELECT s2.saet_navn FROM spil s2 WHERE s2.saet = spil.saet AND s2.saet_navn IS NOT NULL ORDER BY CAST(s2.runde AS INTEGER) DESC LIMIT 1)";
    const saet = q("SELECT saet, " + nyesteNavn + " AS navn, " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY saet ORDER BY startet DESC, saet LIMIT 20", fra, idag);

    // Én række pr. dag med aktivitet, i perioden og mindst så langt tilbage som det længste tidsrum i "Over tid".
    // dagListe har kun periodens dage.
    const dage = {};
    const tomDag = d => ({dag: d, besoeg: 0, unikke: 0, spillere: 0, startet: 0, slut: 0});
    const dagRaekke = d => dage[d] ??= tomDag(d);
    const fraDage = [fra, dagFra(Math.max(...Object.keys(TIDSRUM)))].sort()[0];
    for (const r of q("SELECT dag, hvad, antal FROM taelling WHERE dag BETWEEN ? AND ? AND hvad IN ('besoeg', 'unikke')", fraDage, idag)) dagRaekke(r.dag)[r.hvad] = r.antal;
    for (const r of q("SELECT dag, sum(antal) AS n FROM taelling WHERE dag BETWEEN ? AND ? AND hvad LIKE 'nyspil:%' GROUP BY dag", fraDage, idag)) dagRaekke(r.dag).spillere = r.n;
    if (unikkeIdag) dagRaekke(idag).unikke = unikkeIdag;
    // Spil pr. dag, i alt og pr. spiltype (fx mestring: 3).
    for (const r of q("SELECT dag, tilstand, count(*) AS startet, sum(slut) AS slut FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY dag, tilstand", fraDage, idag)) {
      const d = dagRaekke(r.dag);
      d.startet += r.startet;
      d.slut += r.slut;
      if (Object.hasOwn(TILSTANDE, r.tilstand)) d[r.tilstand] = r.startet;
    }
    const dagListe = Object.values(dage).filter(r => r.dag >= fra).sort((a, b) => b.dag.localeCompare(a.dag));

    const opgivet = r => r.startet - r.slut;
    const tabel = (hoveder, raekker) => raekker.length
      ? "<table><thead><tr>" + hoveder.map(h => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" +
        raekker.map(r => '<tr><th scope="row">' + r[0] + "</th>" + r.slice(1).map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table>"
      : "<p>Ingen registreringer i perioden.</p>";
    // "Vis tal" lægger tabellen oven på grafen i samme kort, så siden ikke bliver længere.
    const visTal = (hoveder, raekker) => '<details class="tal"><summary><span>Vis tal</span><span>Skjul tal</span></summary><div class="tabel">' + tabel(hoveder, raekker) + "</div></details>";
    const spilKolonner = ["Startet", "Gennemført", "Opgivet", "Spillerpladser"];
    const spilCeller = r => [tal(r.startet), tal(r.slut), tal(opgivet(r)), tal(r.pladser)];
    const tom = {startet: 0, slut: 0, pladser: 0};

    const foerste = fra === "0000" ? (dagListe.at(-1)?.dag || idag) : fra;
    // Alle datoer fra d0 til d1, ældste først.
    const dageFra = (d0, d1 = idag) => { const ud = []; for (let t = Date.parse(d0); t <= Date.parse(d1); t += 86400000) ud.push(new Date(t).toISOString().slice(0, 10)); return ud; };
    const kortDato = d => d.slice(5).split("-").reverse().join("/");

    // Gennemsnit pr. dag: hver serie deles med antal dage fra dens første registrering i perioden
    // (besøg pr. time og nye spillere tælles først fra december 2026, så ældre dage tæller ikke med).
    const foersteMed = sql => q(sql + " AND dag BETWEEN ? AND ?", fra, idag)[0]?.d || idag;
    const fraDag = {
      besoeg: foersteMed("SELECT min(dag) AS d FROM taelling WHERE hvad = 'besoeg'"),
      besoegTime: foersteMed("SELECT min(dag) AS d FROM taelling WHERE hvad LIKE 'time:%'"),
      spillere: foersteMed("SELECT min(dag) AS d FROM taelling WHERE hvad LIKE 'nyspil:%'"),
      spil: foersteMed("SELECT min(dag) AS d FROM spil WHERE tilstand IS NOT NULL"),
    };
    const antalDage = d => dageFra(d).length;

    // Ugedage (mandag først): i alt og gennemsnit pr. ugedag.
    const UGEDAGE = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
    const ugedagNr = d => (new Date(d + "T12:00:00Z").getUTCDay() + 6) % 7;
    const ugedage = UGEDAGE.map(navn => ({navn, besoeg: 0, unikke: 0, spillere: 0, startet: 0, slut: 0}));
    for (const r of dagListe) for (const k of ["besoeg", "unikke", "spillere", "startet", "slut"]) ugedage[ugedagNr(r.dag)][k] += r[k];
    // Hvor mange af hver ugedag, der er gået, siden en serie begyndte.
    const antalUgedage = d0 => { const n = [0, 0, 0, 0, 0, 0, 0]; for (const d of dageFra(d0)) n[ugedagNr(d)]++; return n; };
    const ugeAntal = {besoeg: antalUgedage(fraDag.besoeg), spillere: antalUgedage(fraDag.spillere), spil: antalUgedage(fraDag.spil)};

    // Besøg, spillere og spil fordelt på timer i døgnet (dansk tid). Spillenes time regnes ud fra rundens id,
    // som er tidspunktet, hvor kortene blev givet; besøgenes time tælles fra december 2026.
    // Nye besøgende/spillere: hver person én gang pr. dag, i den time de første gang kom/startede et spil.
    // Gentagne besøg = alle besøg i timen minus de nye (aldrig under 0).
    const timer = Array.from({length: 24}, (_, t) => {
      const k = toCifre(t), besoeg = taellinger["time:" + k] || 0, nye = taellinger["nybes:" + k] || 0;
      return {t, besoeg, nye, gentagne: Math.max(0, besoeg - nye), nyeSpillere: taellinger["nyspil:" + k] || 0, startet: 0, slut: 0};
    });
    for (const r of q("SELECT runde, slut FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ?", fra, idag)) {
      const t = timer[time(Number(r.runde))];
      t.startet++;
      t.slut += r.slut ? 1 : 0;
    }
    const timeRaekker = timer.map(r => ({...r, opgivet: r.startet - r.slut, etiket: toCifre(r.t), tip: "Kl. " + toCifre(r.t) + "-" + toCifre((r.t + 1) % 24)}));
    const ugeRaekker = ugedage.map(r => ({...r, opgivet: r.startet - r.slut, gentagne: Math.max(0, r.besoeg - r.unikke), etiket: r.navn.slice(0, 3), tip: r.navn}));

    const tilstandRaekker = Object.entries(TILSTANDE).map(([k, navn]) => ({navn, ...(tilstande.find(r => r.tilstand === k) || tom)})).sort((a, b) => b.startet - a.startet);
    const saetRaekker = saet.map(r => ({...r, navn: html(r.navn || r.saet)}));
    const skaermRaekker = Object.entries(SKAERME).map(([k, navn]) => ({navn, n: taellinger["skaerm:" + k] || 0}));
    // Hvor besøgene kommer fra: alle tællere med et bestemt præfiks, størst først.
    const gruppe = (praefiks, navn) => Object.entries(taellinger).filter(([k]) => k.startsWith(praefiks))
      .map(([k, n]) => ({noegle: k.slice(praefiks.length), n})).sort((a, b) => b.n - a.n || a.noegle.localeCompare(b.noegle))
      .map(r => ({...r, navn: r.noegle === "*" ? "Andre" : navn(r.noegle)}));
    const landeNavne = new Intl.DisplayNames(["da"], {type: "region"});
    const landNavn = k => k === "XX" ? "Ukendt" : k === "T1" ? "Tor-netværket" : (() => { try { return landeNavne.of(k); } catch { return k; } })();
    const landRaekker = gruppe("land:", landNavn);
    const regionTal = Object.fromEntries(gruppe("region:", k => k).map(r => [r.noegle, r.n]));
    const regionRaekker = [...Object.entries(REGIONER).map(([k, navn]) => ({navn: navn.replace("Region ", ""), fuld: navn, n: regionTal[k] || 0})),
      ...(regionTal["?"] ? [{navn: "Ukendt", fuld: "Ukendt region", n: regionTal["?"]}] : [])];
    const henvRaekker = gruppe("henv:", k => k === "-" ? "Direkte eller ukendt" : html(k));
    const kildeRaekker = gruppe("kilde:", html);

    // Graferne i de smalle kort er tegnet 380 bredt, så teksten får samme størrelse som i de brede (760).
    const SMAL = 380, ETIKET = 140;
    const kort20 = rr => rr.slice(0, 8).map(r => ({...r, navn: r.navn.length > 20 ? r.navn.slice(0, 19) + "…" : r.navn}));
    const spilSerier = [{navn: "Gennemført", noegle: "slut", farve: GROEN}, {navn: "Opgivet", noegle: "opgivet", farve: ORANGE}];
    const besoegSerier = [{navn: "Unikke besøgende", noegle: "nye", farve: GROEN}, {navn: "Gentagne besøg", noegle: "gentagne", farve: ORANGE}];
    const medOpgivet = r => ({...r, opgivet: opgivet(r)});
    const listeGraf = (rr, serier = [{navn: "Besøg", noegle: "n", farve: GROEN}]) => rr.length ? vandret(kort20(rr), serier, ETIKET, SMAL) : '<p class="tomt">Ingen registreringer i perioden.</p>';

    // Faneblade uden JavaScript: radioknapper, og CSS viser det panel, der passer til de valgte knapper.
    const regler = [];
    // Færdige CSS-regler til linjer, der kan til- og fravælges (se linjer()).
    const valgRegler = [];
    // grupper: [navn, etiket, valg, valgt fra start (ellers det første)]. En tekst i listen er færdig HTML (fx en dropdown).
    const kortMedValg = (id, titel, grupper, paneler) => {
      const radioer = ([navn, etiket, valg, std = valg[0][0]]) => '<div class="valg" role="radiogroup" aria-label="' + etiket + '">' +
        valg.map(([v, tekst]) => '<input type="radio" name="' + id + "-" + navn + '" id="' + id + "-" + navn + "-" + v + '"' + (v === std ? " checked" : "") + '>' +
          '<label for="' + id + "-" + navn + "-" + v + '">' + tekst + "</label>").join("") + "</div>";
      const knapper = grupper.map(g => typeof g === "string" ? g : radioer(g)).join("");
      // Én CSS-regel pr. kombination af valg, fx #hvornaar:has(#hvornaar-hvad-spil:checked):has(...) .p-spil-time-snit
      const kombi = grupper.filter(g => typeof g !== "string").reduce((acc, [navn, , valg]) => acc.flatMap(a => valg.map(([v]) => [...a, [navn, v]])), [[]]);
      for (const k of kombi) regler.push("#" + id + k.map(([navn, v]) => ":has(#" + id + "-" + navn + "-" + v + ":checked)").join("") + " .p-" + k.map(([, v]) => v).join("-"));
      return '<section class="kort" id="' + id + '"><div class="kort-top"><h2>' + titel + "</h2>" + knapper + "</div>" +
        Object.entries(paneler).map(([noegle, indhold]) => '<div class="panel p-' + noegle + '">' + indhold + "</div>").join("") + "</section>";
    };

    // Over tid pr. time: time for time frem til timen lige nu, højst de seneste MAKS_TIMEDAGE døgn.
    // Unikke besøgende i en time = dem, der kom første gang den dag i netop den time ("nybes:19").
    const MAKS_TIMEDAGE = 7;
    const timeDage = dageFra(dagFra(MAKS_TIMEDAGE + 1)); // én dag ekstra, så 7 × 24 timer når tilbage fra timen nu
    const nuTime = time(Date.now());
    const timeTid = {};
    const timeTidRaekke = (d, t) => timeTid[d + " " + toCifre(t)] ??= {besoeg: 0, unikke: 0, startet: 0, slut: 0};
    for (const r of q("SELECT dag, hvad, antal FROM taelling WHERE dag BETWEEN ? AND ? AND (hvad LIKE 'time:%' OR hvad LIKE 'nybes:%')", timeDage[0], idag)) {
      const [k, t] = r.hvad.split(":");
      timeTidRaekke(r.dag, Number(t))[k === "time" ? "besoeg" : "unikke"] = r.antal;
    }
    for (const r of q("SELECT runde, slut, tilstand FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ?", timeDage[0], idag)) {
      const rr = timeTidRaekke(dag(Number(r.runde)), time(Number(r.runde)));
      rr.startet++;
      rr.slut += r.slut ? 1 : 0;
      if (Object.hasOwn(TILSTANDE, r.tilstand)) rr[r.tilstand] = (rr[r.tilstand] || 0) + 1;
    }
    const timeListe = timeDage.flatMap(d => Array.from({length: d === idag ? nuTime + 1 : 24}, (_, t) => ({
      ...timeTidRaekke(d, t), d, t, tip: kortDato(d) + " kl. " + toCifre(t)})));
    const timeTabel = (tl, kol, noegler) => visTal(["Tidspunkt", ...kol], tl.filter(r => noegler.some(k => r[k])).reverse().map(r => [r.tip, ...noegler.map(k => tal(r[k] || 0))]));
    const spilLinjer = [{navn: "Startede spil", noegle: "startet", farve: GROEN}, {navn: "Gennemført", noegle: "slut", farve: ORANGE}];

    // Spil over tid: "Vælg linjer" slår startede, gennemførte og hver spiltype til og fra (kun CSS, ingen genindlæsning).
    // Spiltyperne er stiplede, så de ikke forveksles med de to samlede linjer.
    const spilTyper = Object.entries(TILSTANDE).map(([noegle, navn]) => ({navn, noegle, farve: SPILTYPE_FARVER[noegle], stiplet: true}));
    const alleSpilLinjer = [...spilLinjer, ...spilTyper];
    const afkryds = s => '<label><input type="checkbox" id="overtid-serie-' + s.noegle + '"' + (spilLinjer.includes(s) ? " checked" : "") + ">" + streg(s) + s.navn + "</label>";
    const linjeValg = '<details class="linjevalg"><summary>Vælg linjer</summary><div class="menu" role="group" aria-label="Linjer i grafen">' +
      "<b>Alle spil</b>" + spilLinjer.map(afkryds).join("") + "<b>Spiltyper</b>" + spilTyper.map(afkryds).join("") + "</div></details>";
    for (const s of alleSpilLinjer) valgRegler.push("#overtid:not(:has(#overtid-serie-" + s.noegle + ":checked)) .s-" + s.noegle + "{display:none}");
    const spilKol = [{navn: "Startede spil", noegle: "startet"}, {navn: "Gennemført", noegle: "slut"}, {navn: "Opgivet", noegle: "opgivet"}, ...spilTyper];

    // Over tid: ét panel pr. kombination af Vis, Fordelt på og Tidsrum.
    const besoegLinjer = [{navn: "Besøg", noegle: "besoeg", farve: GROEN}, {navn: "Unikke besøgende", noegle: "unikke", farve: ORANGE}];
    const overTidPaneler = {};
    for (const n of Object.keys(TIDSRUM)) {
      const dageI = dageFra(dagFra(Number(n))).map(d => dage[d] || tomDag(d));
      const nyesteFoerst = [...dageI].reverse();
      // Pr. time: de seneste n døgn (højst MAKS_TIMEDAGE). Ved 1 og 3 dage står der også klokkeslæt under aksen.
      const trin = {1: 3, 3: 6}[n] || 24;
      const tl = timeListe.slice(-24 * Math.min(n, MAKS_TIMEDAGE)).map(r => ({...r, etiket: r.t % trin ? "" : r.t ? toCifre(r.t) : kortDato(r.d)}));
      const timeNote = n > MAKS_TIMEDAGE ? '<p class="note">Pr. time viser højst de seneste ' + MAKS_TIMEDAGE + " dage.</p>" : "";
      overTidPaneler["besoeg-time-" + n] = forklaring(besoegLinjer, true) + linjer(tl, besoegLinjer, kortDato) + timeNote +
        timeTabel(tl, ["Besøg", "Unikke besøgende"], ["besoeg", "unikke"]);
      overTidPaneler["spil-time-" + n] = forklaring(alleSpilLinjer, true) + linjer(tl, alleSpilLinjer, kortDato, {id: "overtid", panel: "spil-time-" + n, regler: valgRegler}) + timeNote +
        timeTabel(tl.map(medOpgivet), spilKol.map(k => k.navn), spilKol.map(k => k.noegle));
      overTidPaneler["besoeg-dag-" + n] = forklaring(besoegLinjer, true) + linjer(dageI, besoegLinjer, kortDato) +
        visTal(["Dato", "Besøg", "Unikke besøgende", "Nye spillere"], nyesteFoerst.filter(r => r.besoeg || r.unikke || r.spillere).map(r => [r.dag, tal(r.besoeg), tal(r.unikke), tal(r.spillere)]));
      overTidPaneler["spil-dag-" + n] = forklaring(alleSpilLinjer, true) + linjer(dageI, alleSpilLinjer, kortDato, {id: "overtid", panel: "spil-dag-" + n, regler: valgRegler}) +
        visTal(["Dato", ...spilKol.map(k => k.navn)], nyesteFoerst.filter(r => r.startet).map(medOpgivet).map(r => [r.dag, ...spilKol.map(k => tal(r[k.noegle] || 0))]));
    }
    const overTid = kortMedValg("overtid", "Over tid", [["hvad", "Vis", [["besoeg", "Besøg"], ["spil", "Spil"]]], linjeValg, ["dim", "Fordelt på", [["dag", "Pr. dag"], ["time", "Pr. time"]]],
      ["tid", "Tidsrum", Object.entries(TIDSRUM), "30"]], overTidPaneler);

    // Hvornår: pr. time eller pr. ugedag, for besøg, spillere eller spil, i alt eller i gennemsnit pr. dag.
    const snit = (n, dage) => dage ? Math.round(n / dage * 10) / 10 : 0;
    const hvornaarPaneler = {};
    const serieValg = {
      besoeg: {serier: [{navn: "Unikke besøgende", noegle: "nye", farve: GROEN}], tabel: [{navn: "Besøg", noegle: "besoeg"}, ...besoegSerier], enhed: "unikke besøgende", fraDag: fraDag.besoegTime, navn: "Besøg pr. time", om: "Hver person tæller én gang pr. dag",
        uge: {serier: [{navn: "Unikke besøgende", noegle: "unikke", farve: GROEN}],
          tabel: [{navn: "Besøg", noegle: "besoeg"}, {navn: "Unikke besøgende", noegle: "unikke"}, {navn: "Gentagne besøg", noegle: "gentagne"}], antal: ugeAntal.besoeg, fra: fraDag.besoeg, navn: "Besøg"}},
      spillere: {serier: [{navn: "Unikke spillere", noegle: "nyeSpillere", farve: GROEN}], om: "Hver person tæller én gang pr. dag", enhed: "spillere", fraDag: fraDag.spillere,
        navn: "Spillere", uge: {serier: [{navn: "Unikke spillere", noegle: "spillere", farve: GROEN}], antal: ugeAntal.spillere, fra: fraDag.spillere, navn: "Spillere"}},
      spil: {serier: spilSerier, tabel: [{navn: "Startede spil", noegle: "startet"}, ...spilSerier], enhed: "spil", fraDag: fraDag.spil, navn: "Spil", om: "Alle spil, også flere fra samme person", uge: {serier: spilSerier, antal: ugeAntal.spil, fra: fraDag.spil, navn: "Spil"}},
    };
    // Er en serie først begyndt at blive talt inde i perioden, står det over grafen, så 0 ikke ligner "ingen".
    const ugedagLang = d => UGEDAGE[ugedagNr(d)].toLowerCase();
    const startNote = (navn, d, mangler = []) => d > foerste ? '<span class="note">' + navn + " er talt fra " + ugedagLang(d) + " " + kortDato(d) +
      (mangler.length ? ". Ikke talt endnu: " + mangler.join(", ") : "") + ".</span>" : "";
    // Forklaringen siger altid, om tallene er unikke personer eller alle besøg/spil.
    const legende = (serier, om, note) => forklaring(serier).replace(/<\/div>$/, '<span class="om">' + om + "</span>" + note + "</div>");
    for (const [hvad, s] of Object.entries(serieValg)) {
      const uMangler = UGEDAGE.filter((_, i) => !s.uge.antal[i]).map(n => n.toLowerCase());
      const tNote = startNote(s.navn, s.fraDag), uNote = startNote(s.uge.navn, s.uge.fra, uMangler);
      for (const maal of ["snit", "alt"]) {
        const iSnit = maal === "snit";
        // Pr. time: del med antal dage siden seriens første registrering.
        const td = antalDage(s.fraDag);
        const tKol = s.tabel || s.serier;
        const tRaekker = timeRaekker.map(r => iSnit ? {...r, ...Object.fromEntries(tKol.map(x => [x.noegle, snit(r[x.noegle], td)]))} : r);
        // Pr. ugedag: del med antal af netop den ugedag.
        const uKol = s.uge.tabel || s.uge.serier;
        const uRaekker = ugeRaekker.map((r, i) => iSnit ? {...r, ...Object.fromEntries(uKol.map(x => [x.noegle, snit(r[x.noegle], s.uge.antal[i])]))} : r);
        const enhed = s.enhed + (iSnit ? " pr. dag i snit" : "");
        // I snit-tabellerne står det hele tal først, fx "2 (0,4 pr. dag)", så kommatallet forklarer sig selv.
        const celle = (alt, v) => iSnit ? tal(alt) + " (" + tal(v) + " pr. dag)" : tal(v);
        const tTabel = visTal(["Klokkeslæt", ...tKol.map(x => x.navn)], tRaekker.map((r, i) => [r.tip, ...tKol.map(x => celle(timeRaekker[i][x.noegle], r[x.noegle]))]));
        const uTabel = visTal(["Ugedag", ...uKol.map(x => x.navn)], uRaekker.map((r, i) => [r.tip, ...uKol.map(x => s.uge.antal[i] ? celle(ugeRaekker[i][x.noegle], r[x.noegle]) : "–")]));
        hvornaarPaneler[hvad + "-time-" + maal] = legende(s.serier, s.om, tNote) + soejler(tRaekker, s.serier, enhed, false) + tTabel;
        hvornaarPaneler[hvad + "-uge-" + maal] = legende(s.uge.serier, s.om, uNote) + soejler(uRaekker, s.uge.serier, enhed, true) + uTabel;
      }
    }
    const hvornaar = kortMedValg("hvornaar", "Hvornår?", [
      ["hvad", "Vis", [["besoeg", "Besøgende"], ["spillere", "Spillere"], ["spil", "Spil"]]],
      ["dim", "Fordelt på", [["time", "Pr. time"], ["uge", "Pr. ugedag"]]],
      ["maal", "Tal", [["alt", "I alt"], ["snit", "Snit pr. dag"]]],
    ], hvornaarPaneler);

    const hvad = kortMedValg("hvad", "Hvad spilles?", [["hvad", "Vis", [["tilstand", "Spiltyper"], ["saet", "Kortsæt"], ["skaerm", "Skærme"]]]], {
      tilstand: forklaring(spilSerier) + listeGraf(tilstandRaekker.map(medOpgivet), spilSerier) +
        visTal(["Tilstand", ...spilKolonner], tilstandRaekker.map(r => [r.navn, ...spilCeller(r)])),
      saet: forklaring(spilSerier) + listeGraf(saetRaekker.map(medOpgivet), spilSerier) +
        visTal(["Kortsæt", ...spilKolonner], saetRaekker.map(r => [r.navn, ...spilCeller(r)])),
      skaerm: '<div class="forklaring">Visninger af skærmene</div>' + listeGraf(skaermRaekker, [{navn: "Visninger", noegle: "n", farve: GROEN}]) +
        visTal(["Skærm", "Visninger"], skaermRaekker.map(r => [r.navn, tal(r.n)])),
    });

    const fraListe = (hoved, rr) => listeGraf(rr) + visTal([hoved, "Besøg"], rr.slice(0, 30).map(r => [r.fuld || r.navn, tal(r.n)]));
    const hvorfra = kortMedValg("hvorfra", "Hvor fra?", [["hvad", "Vis", [["land", "Lande"], ["region", "Regioner"], ["henv", "Henvisning"], ["kilde", "Dine links"]]]], {
      land: '<div class="forklaring">Besøg pr. land</div>' + fraListe("Land", landRaekker),
      region: '<div class="forklaring">Besøg fra Danmark pr. region</div>' + fraListe("Region", regionRaekker),
      henv: '<div class="forklaring">Siden, man klikkede sig ind fra</div>' + fraListe("Kom fra", henvRaekker),
      kilde: '<div class="forklaring"><code>?kilde=</code> i de links, du selv deler</div>' + (kildeRaekker.length ? fraListe("Kilde", kildeRaekker) : "<p class=\"tomt\">Ingen besøg med <code>?kilde=</code> i perioden.</p>"),
    });

    const nav = Object.entries(PERIODER).map(([v, navn]) => "<a " + (v === periode ? 'aria-current="page" ' : "") + 'href="?periode=' + v + '">' + navn + "</a>").join("");
    const prDag = (n, d) => "≈ " + tal(snit(n, antalDage(d))) + " pr. dag";
    const robot = taellinger.robot || 0;
    // Feedback fra både den offentlige udgave og testudgaven (markeret "Test"); de nyeste 100.
    const feedbackAntal = q("SELECT count(*) AS n FROM feedback")[0].n;
    const feedback = this.feedbackListe(100);
    const noegletal = [
      [tal(taellinger.besoeg || 0), "Besøg", prDag(taellinger.besoeg || 0, fraDag.besoeg)],
      [tal(unikke), "Unikke besøgende*", prDag(unikke, fraDag.besoeg)],
      [tal(spillere), "Spillere*", prDag(spillere, fraDag.spillere)],
      [tal(total.startet), "Startede spil", prDag(total.startet, fraDag.spil)],
      [total.startet ? Math.round(100 * total.slut / total.startet) + " %" : "–", "Gennemført", tal(total.slut) + " af " + tal(total.startet) + " spil"],
    ].map(([v, t, u]) => "<div><strong>" + v + "</strong>" + t + "<small>" + u + "</small></div>").join("");

    // Engangskode, så kun sidens eget lille script må køre (Content-Security-Policy nedenfor).
    const nonce = crypto.randomUUID();
    const side = `<!doctype html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spilstatistik · Epoke</title>
<style>
*{box-sizing:border-box}
:root{color-scheme:dark}
body{margin:0;isolation:isolate;background:#100e0c;color:#e4ece7;font:15px/1.4 system-ui}
body::before{
  content:"";position:fixed;inset:0;z-index:-1;pointer-events:none;
  background:linear-gradient(180deg,#100e0cd4,#100e0cdd 55%,#100e0cf2),
    url("${STATISTIK_BAGGRUND}") center 40%/cover
}
.side{display:flex;flex-direction:column;gap:12px;padding:14px 20px;max-width:1700px;margin:auto}
header{display:flex;align-items:center;gap:18px;flex-wrap:wrap}
h1{font:bold 1.7rem Georgia;margin:0}
nav{display:flex;gap:2px;background:#1f2925;border-radius:7px;padding:3px}
nav a{padding:4px 11px;color:#b9cbc0;text-decoration:none;border-radius:5px;font-size:.9rem}
nav a[aria-current]{background:#2f7a57;color:#fff}
.robot{font-size:.85rem;color:#8a9c92}
.om{margin-left:auto;position:relative}
.om summary{cursor:pointer;color:#8fd1b0;font-size:.9rem}
.om.feedback+.om{margin-left:0}
.feedback[open] div{max-height:75vh;overflow:auto}
.fb{white-space:pre-wrap;overflow-wrap:anywhere;border-bottom:1px solid #34413b;padding-bottom:8px}
.fb small{display:block;color:#93a69b;white-space:normal}.fb code{color:#f2c08a}.feedback a{color:#8fd1b0}
.test{background:#f2a65a;color:#141b18;border-radius:4px;padding:0 5px;font-size:.75rem;font-weight:700}
.om[open] div{position:absolute;right:0;top:1.8rem;z-index:5;width:min(34rem,90vw);background:#1f2925;border:1px solid #34413b;border-radius:8px;padding:4px 16px;box-shadow:0 8px 24px #0008;font-size:.88rem}
.noegletal{display:grid;grid-template-columns:repeat(5,1fr);gap:12px}
.noegletal div{background:#1b2420;border:1px solid #2a3530;border-radius:10px;padding:9px 14px;font-size:.9rem;color:#b9cbc0}
.noegletal strong{display:block;font:bold 1.9rem/1.1 Georgia;color:#f2f7f4}
.noegletal small{display:block;color:#859890;font-size:.78rem}
.gitter{display:grid;grid-template-columns:2fr 1fr;gap:12px}
.kort{position:relative;display:flex;flex-direction:column;background:#1b2420;border:1px solid #2a3530;border-radius:10px;padding:10px 14px 8px;min-width:0}
.kort-top{display:flex;align-items:center;gap:8px 12px;flex-wrap:wrap;margin-bottom:4px}
h2{font:bold 1.1rem Georgia;margin:0 auto 0 0}
.valg{display:flex;background:#121815;border-radius:6px;padding:2px}
.valg input{position:absolute;opacity:0;pointer-events:none}
.valg label{padding:2px 9px;border-radius:4px;font-size:.82rem;cursor:pointer;color:#a9bbb0;white-space:nowrap}
.valg input:checked+label{background:#2f7a57;color:#fff}
.valg input:focus-visible+label{outline:2px solid #f2a65a;outline-offset:1px}
.panel{display:none;flex-direction:column;flex:1;min-height:0}
${regler.join(",\n")}{display:flex}
${valgRegler.join("\n")}
.linjevalg{position:relative}
#overtid:has(#overtid-hvad-besoeg:checked) .linjevalg{display:none}
.linjevalg summary{list-style:none;cursor:pointer;background:#121815;border-radius:6px;padding:3px 10px;font-size:.82rem;color:#e4ece7;white-space:nowrap}
.linjevalg summary::-webkit-details-marker{display:none}
.linjevalg summary::after{content:" ▾";color:#8fd1b0}
.linjevalg[open] summary{background:#2f7a57;color:#fff}.linjevalg[open] summary::after{content:" ▴";color:#fff}
.linjevalg summary:focus-visible{outline:2px solid #f2a65a;outline-offset:1px}
.linjevalg .menu{position:absolute;left:0;top:calc(100% + 4px);z-index:6;display:grid;gap:1px;padding:6px 8px 8px;background:#1f2925;border:1px solid #34413b;border-radius:8px;box-shadow:0 8px 24px #0008;white-space:nowrap;font-size:.85rem}
.linjevalg .menu b{font-size:.72rem;font-weight:600;text-transform:uppercase;letter-spacing:.04em;color:#859890;margin:6px 4px 2px}
.linjevalg .menu b:first-child{margin-top:0}
.linjevalg label{display:flex;align-items:center;gap:8px;padding:3px 6px;border-radius:4px;cursor:pointer}
.linjevalg label:hover{background:#2a3530}
.linjevalg input{accent-color:#2f7a57;margin:0}
.linjevalg i.linje{display:inline-block;height:3px;width:1.1rem;flex:none}
svg .niv{display:none}
svg .linjer{transition:transform .3s}
.panel>svg{flex:1;min-height:0;width:100%}
svg{display:block;overflow:visible}
svg text{font:12px system-ui;fill:#93a69b}svg .vaerdi{fill:#e4ece7}
.maerke:hover{opacity:.8}.hover:hover{fill:#fff;fill-opacity:.05}
.forklaring{display:flex;gap:1.1rem;font-size:.82rem;color:#93a69b;min-height:1.2rem;margin:2px 0 4px}
.forklaring i{display:inline-block;width:.75rem;height:.75rem;border-radius:2px;margin-right:.35rem;vertical-align:-.05rem}
.forklaring i.linje{height:3px;width:1rem;vertical-align:.2rem}
.note{color:#859890;font-size:.8rem;margin:2px 0}
.forklaring .om{color:#7f9188;font-style:italic}
.forklaring .note{margin:0 0 0 auto;text-align:right}
.tomt{color:#859890;font-size:.9rem}
.tal{align-self:flex-end;font-size:.82rem}
.tal summary{cursor:pointer;color:#8fd1b0;list-style:none}
.tal summary::-webkit-details-marker{display:none}
.tal:not([open]) summary span+span,.tal[open] summary span:first-child{display:none}
.tal[open] summary{position:absolute;right:14px;bottom:8px;z-index:3}
.panel:has(.tal[open])>:not(.tal){visibility:hidden}
.tabel{position:absolute;inset:44px 10px 30px;overflow:auto;background:#1b2420;z-index:2;border-top:1px solid #2a3530}
table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums;font-size:.85rem}
th,td{text-align:right;border-bottom:1px solid #2a3530;padding:3px 8px}th:first-child{text-align:left}
thead th{position:sticky;top:0;background:#1b2420;color:#b9cbc0}
code{color:#f2c08a}
@media (min-width:1000px) and (min-height:640px){
  body{height:100vh;overflow:hidden}.side{height:100vh}
  .gitter{flex:1;min-height:0;grid-template-rows:1fr 1fr}
  .kort{min-height:0;overflow:hidden}
}
@media (max-height:820px){.side{gap:8px;padding-block:8px}.noegletal div{padding:5px 12px}.noegletal strong{font-size:1.45rem}h1{font-size:1.4rem}}
@media (max-width:999px),(max-height:639px){
  .gitter{grid-template-columns:1fr}.noegletal{grid-template-columns:repeat(auto-fit,minmax(9rem,1fr))}
  .panel>svg{flex:none;height:auto}.kort{min-height:0}.tabel{position:static;max-height:60vh}.panel:has(.tal[open])>:not(.tal){display:none}
}
</style>
<div class="side"><header><h1>Spilstatistik</h1><nav aria-label="Periode">${nav}</nav>
${robot ? '<span class="robot">' + tal(robot) + " besøg fra robotter er sorteret fra</span>" : ""}
<details class="om feedback"><summary>Feedback (${tal(feedbackAntal)})</summary><div>
${feedback.length ? feedback.map(c => '<p class="fb"><small>' + c[0] + " · " + c[1] + (c[2] ? " · " + c[2] : "") + "</small>" + c[3] + "</p>").join("") : "<p>Ingen feedback endnu.</p>"}
<p><a href="/feedback">Se alle som tabel</a></p></div></details>
<details class="om"><summary>Om tallene</summary><div>
<p>* Unikke besøgende og spillere tælles pr. dag og lægges sammen, så samme person tæller én gang for hver dag, de kommer. Flere elever bag samme skolenet med samme slags computer kan tælle som én. Opgivet omfatter også spil, der stadig er i gang.</p>
<p>Snit pr. dag: tallene deles med antal dage (eller antal af den ugedag) siden første registrering i perioden. Besøg pr. time og spillere tælles fra december 2026; land, region og henvisning også.</p>
<p>Besøg fra robotter (søgemaskiner, forhåndsvisninger og servere i datacentre) tælles ikke med, kun som antallet øverst. Det gælder fra december 2026.</p>
<p>Land og region slås op ud fra netadressen; skolers net kan gå gennem en udbyder i en anden region. Henvisning er den side, man klikkede sig ind fra (mange sider, fx Aula, skjuler den). Klokkeslæt er dansk tid. Hold musen over graferne for at se tallene.</p>
<p>Over tid har sit eget tidsrum (talt tilbage fra i dag) og følger ikke perioden øverst. Pr. time viser højst de seneste ${MAKS_TIMEDAGE} dage. Under Spil kan "Vælg linjer" også vise hver spiltype (stiplet); aksen følger den største valgte linje.</p>
</div></details></header>
<div class="noegletal">${noegletal}</div>
<main class="gitter">${overTid}${hvad}${hvornaar}${hvorfra}</main></div>
<script nonce="${nonce}">
// Lukker "Vælg linjer" ved klik uden for menuen eller med Esc. Resten af siden virker uden JavaScript.
const luk = e => { for (const d of document.querySelectorAll(".linjevalg[open]")) if (e.key === "Escape" || !d.contains(e.target)) d.open = false; };
addEventListener("click", luk);
addEventListener("keydown", luk);
</script></html>`;
    return new Response(side, {headers: {...ingenCache, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src ${STATISTIK_BAGGRUND}; frame-ancestors 'none'`}});
  }
}

/* ---------- Grafer (SVG, tegnet på serveren; valg og skift klares med CSS) ----------
   Mørkt tema: grøn og orange har forskellig lysstyrke, så de også kan skelnes af farveblinde.
   Hold musen over en søjle eller en dag for at se tallene (SVG <title>). */
const GROEN = "#36b38a", ORANGE = "#f2a65a", GITTER = "#2c3833";
// Spiltyperne i "Over tid", i samme rækkefølge som TILSTANDE. Tjekket for farveblindhed og kontrast mod kortets mørke baggrund.
const SPILTYPE_FARVER = {online: "#338ced", lokal: "#e24d8b", mestring: "#d28e05", overlevelse: "#9887ef", oev: "#eb6263"};
const tal = n => Number(n).toLocaleString("da-DK");

// Pæn øverste værdi for en akse: 1, 2, 5, 10, 20, 50 ...
function paenTop(maks) {
  for (let m = 1; ; m *= 10) for (const b of [1, 2, 5]) if (b * m >= maks) return b * m;
}

// Lille streg i linjens farve (stiplet for spiltyperne), til forklaringer og "Vælg linjer".
const streg = s => '<i class="linje" style="background:' + (s.stiplet ? "repeating-linear-gradient(90deg," + s.farve + " 0 5px,transparent 5px 8px)" : s.farve) + '"></i>';

// Farveforklaring over en graf. Hver del har klassen s-<noegle>, så en fravalgt linje også forsvinder herfra.
function forklaring(serier, somLinjer = false) {
  return '<div class="forklaring">' + serier.map(s => '<span class="s-' + s.noegle + '">' + (somLinjer ? streg(s) : '<i style="background:' + s.farve + '"></i>') +
    '<b style="color:' + s.farve + '">' + s.navn + "</b></span>").join("") + "</div>";
}

// Søjle med afrundet ende (4 px) væk fra aksen. retning: "op" eller "hoejre".
function soejle(x, y, b, h, retning, rund, farve, titel) {
  if (b <= 0 || h <= 0) return "";
  let d;
  if (retning === "op") {
    const r = rund ? Math.min(4, b / 2, h) : 0;
    d = `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + b - r}Q${x + b},${y} ${x + b},${y + r}V${y + h}Z`;
  } else {
    const r = rund ? Math.min(4, h / 2, b) : 0;
    d = `M${x},${y}H${x + b - r}Q${x + b},${y} ${x + b},${y + r}V${y + h - r}Q${x + b},${y + h} ${x + b - r},${y + h}H${x}Z`;
  }
  return `<path class="maerke" fill="${farve}" d="${d}"><title>${titel}</title></path>`;
}

// Tekst til tooltip: "navn: 12 spil (9 gennemført, 3 opgivet)".
function tipTekst(navn, sum, enhed, r, serier) {
  return navn + ": " + tal(sum) + (enhed ? " " + enhed : "") +
    (serier.length > 1 ? " (" + serier.map(s => tal(r[s.noegle] || 0) + " " + s.navn.toLowerCase()).join(", ") + ")" : "");
}

// Lodrette (evt. stablede) søjler. raekker: [{etiket, tip, <noegle>: tal}]. visAlle: skriv alle etiketter.
// B er tegningens bredde: 760 til fuld bredde, 380 til en halv (så teksten får samme størrelse).
function soejler(raekker, serier, enhed, visAlle = false, B = 760) {
  const H = B < 500 ? 190 : 210, V = 40, top0 = 10, bund = 26, plotB = B - V - 4, plotH = H - top0 - bund;
  const sum = r => serier.reduce((a, s) => a + (r[s.noegle] || 0), 0);
  const top = paenTop(Math.max(1, ...raekker.map(sum)));
  const y = v => top0 + plotH - v / top * plotH;
  const bredde = plotB / Math.max(1, raekker.length), sb = Math.max(1, Math.min(bredde - 2, 60));
  let svg = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Søjlediagram. Tallene kan ses under Vis tal.">`;
  for (const v of [0, top / 2, top]) svg += `<line x1="${V}" x2="${B - 4}" y1="${y(v)}" y2="${y(v)}" stroke="${GITTER}"/><text x="${V - 6}" y="${y(v) + 4}" text-anchor="end">${tal(v)}</text>`;
  raekker.forEach((r, i) => {
    const x = V + i * bredde + (bredde - sb) / 2;
    const tekst = tipTekst(r.tip, sum(r), enhed, r, serier);
    svg += `<rect class="hover" x="${V + i * bredde}" y="${top0}" width="${bredde}" height="${plotH}" fill="transparent"><title>${tekst}</title></rect>`;
    const synlige = serier.filter(s => r[s.noegle] > 0);
    let base = 0;
    synlige.forEach((s, j) => {
      const v = r[s.noegle], y1 = y(base + v), y0 = y(base);
      // 2 px luft mellem stablede dele.
      const h = y0 - y1 - (j > 0 ? 2 : 0);
      svg += soejle(x, y1, sb, Math.max(1, h), "op", j === synlige.length - 1, s.farve, tekst);
      base += v;
    });
  });
  const hver = visAlle ? 1 : Math.max(1, Math.ceil(raekker.length / 8));
  raekker.forEach((r, i) => {
    if (i % hver === 0) svg += `<text x="${V + i * bredde + bredde / 2}" y="${H - 8}" text-anchor="middle">${r.etiket}</text>`;
  });
  return svg + "</svg>";
}

// Vandrette (evt. stablede) søjler med navnet til venstre og summen for enden.
function vandret(raekker, serier, V = 210, B = 760) {
  const rH = 30, sbH = 18, top0 = 4, H = top0 + raekker.length * rH + 4, plotB = B - V - 50;
  const sum = r => serier.reduce((a, s) => a + (r[s.noegle] || 0), 0);
  const maks = Math.max(1, ...raekker.map(sum));
  let svg = `<svg viewBox="0 0 ${B} ${H}" preserveAspectRatio="xMidYMin meet" role="img" aria-label="Vandret søjlediagram. Tallene kan ses under Vis tal.">`;
  raekker.forEach((r, i) => {
    const y = top0 + i * rH, n = sum(r);
    const tekst = tipTekst(r.navn, n, "", r, serier);
    svg += `<rect class="hover" x="0" y="${y}" width="${B}" height="${rH}" fill="transparent"><title>${tekst}</title></rect>`;
    svg += `<text x="${V - 10}" y="${y + rH / 2 + 4}" text-anchor="end">${r.navn}</text>`;
    const synlige = serier.filter(s => r[s.noegle] > 0);
    let x = V;
    synlige.forEach((s, j) => {
      const b = (r[s.noegle] / maks) * plotB - (j < synlige.length - 1 ? 2 : 0);
      svg += soejle(x, y + (rH - sbH) / 2, Math.max(1, b), sbH, "hoejre", j === synlige.length - 1, s.farve, tekst);
      x += (r[s.noegle] / maks) * plotB;
    });
    svg += `<text class="vaerdi" x="${x + 6}" y="${y + rH / 2 + 4}">${tal(n)}</text>`;
  });
  svg += `<line x1="${V}" x2="${V}" y1="${top0}" y2="${H - 4}" stroke="${GITTER}"/>`;
  return svg + "</svg>";
}

// Linjediagram over tid. raekker: [{dag, <noegle>: tal}], ældste først. Har rækkerne tip og etiket
// (pr. time), bruges de som tooltip og som tekst under aksen (tom etiket = ingen tekst).
// valg = {id, panel, regler}: linjerne kan slås til og fra med afkrydsningsfelterne #<id>-serie-<noegle>.
// Aksen følger da den største valgte linje: linjerne tegnes efter den største af dem alle og strækkes op
// med CSS (scaleY), og tallene på aksen findes i én udgave pr. mulig top. CSS-reglerne lægges i valg.regler.
function linjer(raekker, serier, kortDato, valg) {
  const B = 760, H = 230, V = 40, top0 = 10, bund = 26, hoejreLuft = valg ? 12 : 130, plotB = B - V - hoejreLuft, plotH = H - top0 - bund;
  // Hver linjes egen top på aksen; den største gælder, når alle linjer vises.
  const toppe = serier.map(s => paenTop(Math.max(1, ...raekker.map(r => r[s.noegle] || 0))));
  const top = Math.max(...toppe);
  const n = raekker.length;
  const x = i => V + (n > 1 ? i / (n - 1) * plotB : plotB / 2);
  const y = v => top0 + plotH - v / top * plotH;
  let svg = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Linjediagram. Tallene kan ses under Vis tal.">`;
  for (const v of [0, top / 2, top]) svg += `<line x1="${V}" x2="${V + plotB}" y1="${y(v)}" y2="${y(v)}" stroke="${GITTER}"/>` +
    (valg && v ? "" : `<text x="${V - 6}" y="${y(v) + 4}" text-anchor="end">${tal(v)}</text>`);
  if (valg) {
    // Én udgave af aksens tal pr. top. Den vises, når en linje med netop den top er valgt, og ingen med en større top er.
    const felter = noegler => noegler.map(k => "#" + valg.id + "-serie-" + k + ":checked").join(",");
    [...new Set(toppe)].sort((a, b) => b - a).forEach((t, j) => {
      svg += `<g class="niv n${j}">` + [1, 2].map(del => `<text x="${V - 6}" y="${y(top / 2 * del) + 4}" text-anchor="end">${tal(t / 2 * del)}</text>`).join("") + "</g>";
      const stoerre = serier.filter((s, i) => toppe[i] > t).map(s => s.noegle);
      const vaelg = "#" + valg.id + (stoerre.length ? ":not(:has(" + felter(stoerre) + "))" : "") +
        ":has(" + felter(serier.filter((s, i) => toppe[i] === t).map(s => s.noegle)) + ") .p-" + valg.panel;
      valg.regler.push(vaelg + " .n" + j + "{display:inline}" + (t < top ? vaelg + " .linjer{transform:scaleY(" + top / t + ")}" : ""));
    });
  }
  // Et usynligt felt pr. dag giver en tooltip med tallene (med valg kun dem, der ikke er 0).
  const felt = n > 1 ? plotB / (n - 1) : plotB;
  raekker.forEach((r, i) => {
    const vis = valg ? serier.filter(s => r[s.noegle]) : serier;
    const tekst = (r.tip ?? r.dag) + ": " + (vis.length ? vis.map(s => tal(r[s.noegle] || 0) + " " + s.navn.toLowerCase()).join(", ") : "ingen");
    svg += `<rect class="hover" x="${x(i) - felt / 2}" y="${top0}" width="${felt}" height="${plotH}" fill="transparent"><title>${tekst}</title></rect>`;
  });
  // Med valg ligger linjerne i en gruppe, der strækkes fra 0-linjen. Stregen holder sin tykkelse (non-scaling-stroke).
  if (valg) svg += `<g class="linjer" style="transform-origin:0 ${y(0)}px">`;
  for (const s of serier) {
    const punkter = raekker.map((r, i) => x(i).toFixed(1) + "," + y(r[s.noegle] || 0).toFixed(1));
    if (n === 1) punkter.push(punkter[0]); // ét punkt tegnes som en prik
    svg += `<polyline class="s-${s.noegle}" points="${punkter.join(" ")}" fill="none" stroke="${s.farve}" stroke-width="${n === 1 ? 8 : valg ? 2.5 : 2}"` +
      (s.stiplet ? ' stroke-dasharray="6 4"' : "") + (valg ? ' vector-effect="non-scaling-stroke"' : "") + ` stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
    if (n && !valg) svg += `<circle cx="${x(n - 1)}" cy="${y(raekker.at(-1)[s.noegle] || 0)}" r="4" fill="${s.farve}" stroke="#1b2420" stroke-width="2" pointer-events="none"/>`;
  }
  if (valg) svg += "</g>";
  // Navne for enden af linjerne; skubbes fra hinanden, hvis de ligger for tæt. Med valg står navnene i forklaringen.
  const ender = valg ? [] : serier.map(s => ({s, y: y(raekker.at(-1)?.[s.noegle] || 0)})).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ender.length; i++) if (ender[i].y - ender[i - 1].y < 14) ender[i].y = ender[i - 1].y + 14;
  for (const e of ender) svg += `<text class="vaerdi" x="${x(n - 1) + 10}" y="${e.y + 4}">${e.s.navn}</text>`;
  const hver = Math.max(1, Math.ceil(n / 8));
  raekker.forEach((r, i) => {
    const etiket = r.etiket ?? (i % hver === 0 ? kortDato(r.dag) : "");
    if (etiket) svg += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${etiket}</text>`;
  });
  return svg + "</svg>";
}
