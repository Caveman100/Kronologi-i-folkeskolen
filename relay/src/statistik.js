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

import { DurableObject } from "cloudflare:workers";

// Spiltilstande og skærme, der må registreres (nøgle → tekst på dashboardet).
const TILSTANDE = {online: "Online Duel", lokal: "Duel på samme skærm", mestring: "Mestring", overlevelse: "Overlevelse", oev: "Øv fejl"};
const SKAERME = {quiz: "Quiz", laer: "Lær", duel: "Duel", online: "Online", indstillinger: "Indstillinger"};
const PERIODER = {"7": "7 dage", "30": "30 dage", "90": "90 dage", all: "Hele perioden"};
const MAKS_BYTES = 512; // en hændelse er altid lille
// Danske regioner (ISO 3166-2-koder, som Cloudflare giver i cf.regionCode).
const REGIONER = {"84": "Region Hovedstaden", "85": "Region Sjælland", "83": "Region Syddanmark", "82": "Region Midtjylland", "81": "Region Nordjylland"};
// Hvis Cloudflare kun giver regionens engelske navn.
const REGION_NAVNE = {"Capital Region": "84", "Zealand": "85", "South Denmark": "83", "Central Jutland": "82", "North Denmark": "81"};
// Højst så mange forskellige henvisninger/kilder pr. dag; resten tælles som "Andre".
const MAKS_FORSKELLIGE = 100;

// Kilder (?kilde= i links), der må tælles. Andre værdier tælles som "andet", så et link ikke kan
// gemme fx et skolenavn eller et elevnavn. Listen kan ændres med STATISTIK_KILDER i wrangler.toml.
const STANDARD_KILDER = "nyhedsbrev,facebook,linkedin,instagram,emu,aula,mail,qr,foredrag";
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

// Læs højst MAKS_BYTES fra en forespørgsel.
async function laesKrop(req) {
  if (!req.body || Number(req.headers.get("content-length")) > MAKS_BYTES) return null;
  const reader = req.body.getReader();
  const dele = [];
  let laengde = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) break;
    laengde += value.length;
    if (laengde > MAKS_BYTES) { void reader.cancel(); return null; }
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

// Indgang fra Workeren for /haendelse og /statistik.
export async function statsRoute(req, env) {
  const url = new URL(req.url);
  const lager = () => env.STATS.get(env.STATS.idFromName("spilstatistik"));

  if (url.pathname === "/statistik") {
    if (!env.STATISTIK_KODE) return new Response("Statistik er ikke sat op.", {status: 503, headers: ingenCache});
    if (!ens(req.headers.get("Authorization") || "", "Basic " + btoa("admin:" + env.STATISTIK_KODE)))
      return new Response("Log ind for at se statistik.", {status: 401, headers: {...ingenCache, "WWW-Authenticate": 'Basic realm="Epoke"'}});
    if (req.method !== "GET") return new Response(null, {status: 405});
    return lager().fetch(req);
  }

  // /haendelse: kun fra det udgivne spil (STATISTIK_ORIGIN i wrangler.toml, kommasepareret).
  const origin = req.headers.get("Origin") || "";
  const tilladte = (env.STATISTIK_ORIGIN || "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!tilladte.includes(origin) || req.method !== "POST") return new Response(null, {status: 403});
  const svarHoveder = {"Access-Control-Allow-Origin": origin};
  const kilder = (env.STATISTIK_KILDER ?? STANDARD_KILDER).split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const e = tjekHaendelse(await laesKrop(req), kilder);
  if (!e) return new Response(null, {status: 400, headers: svarHoveder});
  // Netadresse og browsertype bruges kun til dagens hash og gemmes aldrig som de er.
  e.ip = req.headers.get("CF-Connecting-IP") || "";
  e.ua = (req.headers.get("User-Agent") || "").slice(0, 300);
  // Land og region (kun ved besøg). Cloudflare giver "XX" for ukendt og "T1" for Tor.
  if (e.type === "besoeg") {
    const cf = req.cf || {};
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
  }

  // Læg afsluttede døgns besøgende sammen til ét tal, og slet hashes og salt.
  rydOp(idag) {
    this.sql.exec("INSERT INTO taelling SELECT dag, 'unikke', count(*) FROM besoegende WHERE dag < ? GROUP BY dag " +
      "ON CONFLICT(dag, hvad) DO UPDATE SET antal = antal + excluded.antal", idag);
    this.sql.exec("DELETE FROM besoegende WHERE dag < ?", idag);
    this.sql.exec("DELETE FROM spillere WHERE dag < ?", idag);
    this.sql.exec("DELETE FROM salt WHERE dag < ?", idag);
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
    this.rydOp(idag);
    if (req.method === "POST") return this.gem(await req.json(), idag);
    return this.dashboard(new URL(req.url).searchParams.get("periode"), idag);
  }

  async gem(e, idag) {
    // Dagens salt: tilfældigt, kun kendt i dag.
    let salt = this.sql.exec("SELECT vaerdi FROM salt WHERE dag = ?", idag).toArray()[0]?.vaerdi;
    if (!salt) {
      salt = crypto.randomUUID();
      this.sql.exec("INSERT INTO salt VALUES (?, ?)", idag, salt);
      await this.saetOprydning(idag);
    }
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(salt + "|" + e.ip + "|" + e.ua));
    const hash = btoa(String.fromCharCode(...new Uint8Array(digest)));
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
    const fra = periode === "all" ? "0000" : new Date(Date.parse(idag) - (Number(periode) - 1) * 86400000).toISOString().slice(0, 10);
    const q = (sql, ...args) => this.sql.exec(sql, ...args).toArray();
    const spilTal = "count(*) AS startet, coalesce(sum(slut), 0) AS slut, coalesce(sum(pladser), 0) AS pladser";

    // Tællere for perioden. Dagens unikke ligger stadig som hashes.
    const taellinger = Object.fromEntries(q("SELECT hvad, sum(antal) AS n FROM taelling WHERE dag BETWEEN ? AND ? GROUP BY hvad", fra, idag).map(r => [r.hvad, r.n]));
    const unikkeIdag = q("SELECT count(*) AS n FROM besoegende WHERE dag = ?", idag)[0].n;
    const unikke = (taellinger.unikke || 0) + unikkeIdag;
    const [total] = q("SELECT " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ?", fra, idag);
    const tilstande = q("SELECT tilstand, " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY tilstand", fra, idag);
    // Kortsæt grupperes efter id og vises med det navn, sættet havde i det nyeste spil
    // (så et sæt, der har skiftet navn, står én gang med sit nye navn).
    const nyesteNavn = "(SELECT s2.saet_navn FROM spil s2 WHERE s2.saet = spil.saet AND s2.saet_navn IS NOT NULL ORDER BY CAST(s2.runde AS INTEGER) DESC LIMIT 1)";
    const saet = q("SELECT saet, " + nyesteNavn + " AS navn, " + spilTal + " FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY saet ORDER BY startet DESC, saet LIMIT 20", fra, idag);

    // Én række pr. dag med aktivitet.
    const dage = {};
    const dagRaekke = d => dage[d] ??= {dag: d, besoeg: 0, unikke: 0, startet: 0, slut: 0};
    for (const r of q("SELECT dag, hvad, antal FROM taelling WHERE dag BETWEEN ? AND ? AND hvad IN ('besoeg', 'unikke')", fra, idag)) dagRaekke(r.dag)[r.hvad] = r.antal;
    if (unikkeIdag) dagRaekke(idag).unikke = unikkeIdag;
    for (const r of q("SELECT dag, count(*) AS startet, sum(slut) AS slut FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ? GROUP BY dag", fra, idag))
      Object.assign(dagRaekke(r.dag), {startet: r.startet, slut: r.slut});
    const dagListe = Object.values(dage).sort((a, b) => b.dag.localeCompare(a.dag));

    const opgivet = r => r.startet - r.slut;
    const tabel = (hoveder, raekker) => raekker.length
      ? "<section><table><thead><tr>" + hoveder.map(h => "<th>" + h + "</th>").join("") + "</tr></thead><tbody>" +
        raekker.map(r => '<tr><th scope="row">' + r[0] + "</th>" + r.slice(1).map(c => "<td>" + c + "</td>").join("") + "</tr>").join("") + "</tbody></table></section>"
      : "<p>Ingen registreringer i perioden.</p>";
    // Tabellen ligger sammenklappet under hver graf ("Vis tal").
    const visTal = (hoveder, raekker) => "<details><summary>Vis tal</summary>" + tabel(hoveder, raekker) + "</details>";
    const spilKolonner = ["Startet", "Gennemført", "Opgivet", "Spillerpladser"];
    const spilCeller = r => [tal(r.startet), tal(r.slut), tal(opgivet(r)), tal(r.pladser)];
    const tom = {startet: 0, slut: 0, pladser: 0};

    // Alle dage i perioden (også dage uden aktivitet), ældste først. Graferne viser højst de seneste
    // MAKS_GRAFDAGE dage (så "Hele perioden" altid har de nyeste dage med); tabellerne viser alle dage.
    const MAKS_GRAFDAGE = 400;
    const tidligst = new Date(Date.parse(idag) - (MAKS_GRAFDAGE - 1) * 86400000).toISOString().slice(0, 10);
    const foerste = fra === "0000" ? (dagListe.at(-1)?.dag || idag) : fra;
    const start = foerste < tidligst ? tidligst : foerste;
    const grafNote = foerste < tidligst ? '<p class="note">Grafen viser de seneste ' + MAKS_GRAFDAGE + " dage. Alle dage står under &quot;Vis tal&quot;.</p>" : "";
    const alleDage = [];
    for (let t = Date.parse(start); t <= Date.parse(idag); t += 86400000) {
      const d = new Date(t).toISOString().slice(0, 10);
      alleDage.push(dage[d] || {dag: d, besoeg: 0, unikke: 0, startet: 0, slut: 0});
    }
    const kortDato = d => d.slice(5).split("-").reverse().join("/");

    // Spil fordelt på ugedage (mandag først).
    const UGEDAGE = ["Mandag", "Tirsdag", "Onsdag", "Torsdag", "Fredag", "Lørdag", "Søndag"];
    const ugedag = UGEDAGE.map(navn => ({navn, startet: 0}));
    for (const r of dagListe) ugedag[(new Date(r.dag + "T12:00:00Z").getUTCDay() + 6) % 7].startet += r.startet;

    // Besøg og spil fordelt på timer i døgnet (dansk tid). Spillenes time regnes ud fra rundens id,
    // som er tidspunktet, hvor kortene blev givet; besøgenes time tælles fra december 2026.
    // Nye besøgende/spillere: hver person én gang pr. dag, i den time de første gang kom/startede et spil.
    // Gentagne besøg = alle besøg i timen minus de nye (aldrig under 0).
    const timer = Array.from({length: 24}, (_, t) => {
      const k = toCifre(t), besoeg = taellinger["time:" + k] || 0, nye = taellinger["nybes:" + k] || 0;
      return {t, besoeg, nye, gentagne: Math.max(0, besoeg - nye), nyeSpillere: taellinger["nyspil:" + k] || 0, startet: 0};
    });
    for (const r of q("SELECT runde FROM spil WHERE tilstand IS NOT NULL AND dag BETWEEN ? AND ?", fra, idag)) timer[time(Number(r.runde))].startet++;
    const timeRaekker = timer.map(r => ({...r, etiket: toCifre(r.t), tip: "Kl. " + toCifre(r.t) + "-" + toCifre((r.t + 1) % 24)}));

    const tilstandRaekker = Object.entries(TILSTANDE).map(([k, navn]) => ({navn, ...(tilstande.find(r => r.tilstand === k) || tom)}));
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
    const regionRaekker = [...Object.entries(REGIONER).map(([k, navn]) => ({navn, n: regionTal[k] || 0})),
      ...(regionTal["?"] ? [{navn: "Ukendt region", n: regionTal["?"]}] : [])];
    const henvRaekker = gruppe("henv:", k => k === "-" ? "Direkte eller ukendt" : html(k));
    const kildeRaekker = gruppe("kilde:", html);
    // Lange navne forkortes i graferne (hele navnet står i tabellen).
    const kort22 = rr => rr.slice(0, 10).map(r => ({...r, navn: r.navn.length > 24 ? r.navn.slice(0, 22) + "…" : r.navn}));
    const lilleGraf = rr => rr.length ? vandret(kort22(rr), [{navn: "Besøg", noegle: "n", farve: GROEN}], 170, 380) : "";
    const fraGraf = (hoved, rr) => lilleGraf(rr) + visTal([hoved, "Besøg"], rr.slice(0, 30).map(r => [r.navn, tal(r.n)]));

    const spilSerier = [{navn: "Gennemført", noegle: "slut", farve: GROEN}, {navn: "Opgivet", noegle: "opgivet", farve: ORANGE}];
    const besoegSerier = [{navn: "Nye besøgende", noegle: "nye", farve: GROEN}, {navn: "Gentagne besøg", noegle: "gentagne", farve: ORANGE}];
    const medOpgivet = r => ({...r, opgivet: opgivet(r)});

    const nav = Object.entries(PERIODER).map(([v, navn]) => "<a " + (v === periode ? 'aria-current="page" ' : "") + 'href="?periode=' + v + '">' + navn + "</a>").join(" ");
    const kort = [[tal(taellinger.besoeg || 0), "Besøg"], [tal(unikke), "Unikke besøgende*"], [tal(total.startet), "Startede spil"],
      [total.startet ? Math.round(100 * total.slut / total.startet) + " %" : "–", "Gennemført"]]
      .map(([v, t]) => "<div><strong>" + v + "</strong>" + t + "</div>").join("");

    const side = `<!doctype html><html lang="da"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Spilstatistik · Epoke</title>
<style>*{box-sizing:border-box}body{max-width:62rem;margin:auto;padding:clamp(1rem,5vw,4rem);background:#faf8f2;color:#23372e;font:1rem/1.5 system-ui}h1{font:bold clamp(2.4rem,7vw,4.2rem) Georgia;margin:.4em 0}h2{margin:2.8rem 0 .4rem}nav,.kort{display:flex;flex-wrap:wrap;gap:.6rem}a{padding:.35rem .7rem;color:#294a38}a[aria-current]{background:#284e3d;color:white;border-radius:.3rem}.kort{margin:2rem 0}.kort div{flex:1;background:#e8eee6;padding:1rem;min-width:9rem}.kort strong{display:block;font:bold 2.4rem Georgia}table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;border-bottom:1px solid #c7d1c5;padding:.5rem}th:first-child{text-align:left}section{overflow-x:auto}p{max-width:60ch}.note{color:#4d5f55;font-size:.9rem}svg{display:block;width:100%;height:auto;overflow:visible}svg text{font:12px system-ui;fill:#4d5f55}svg .vaerdi{fill:#23372e}.maerke:hover{opacity:.8}.hover:hover{fill:#23372e;fill-opacity:.06}details{margin:.6rem 0}summary{cursor:pointer;color:#294a38;font-size:.9rem}.forklaring{display:flex;gap:1.2rem;font-size:.9rem;margin:.2rem 0 .6rem}.forklaring i{display:inline-block;width:.8rem;height:.8rem;border-radius:2px;margin-right:.35rem;vertical-align:-.05rem}.forklaring i.linje{height:3px;width:1rem;vertical-align:.2rem}.to{display:grid;grid-template-columns:repeat(auto-fit,minmax(24rem,1fr));gap:0 3rem}</style>
<main><h1>Spilstatistik</h1><nav aria-label="Periode">${nav}</nav><div class="kort">${kort}</div>
<p class="note">* Unikke besøgende tælles pr. dag og lægges sammen, så samme person tæller én gang for hver dag, de besøger siden. Flere elever bag samme skolenet med samme slags computer kan tælle som én. Opgivet omfatter også spil, der stadig er i gang. Land, region og henvisning tælles fra december 2026. Hold musen over graferne for at se tallene.</p>

<h2>Besøg pr. dag</h2>${forklaring([{navn: "Besøg", farve: GROEN}, {navn: "Unikke besøgende", farve: ORANGE}], true)}
${linjer(alleDage, [{navn: "Besøg", noegle: "besoeg", farve: GROEN}, {navn: "Unikke besøgende", noegle: "unikke", farve: ORANGE}], kortDato)}${grafNote}
${visTal(["Dato", "Besøg", "Unikke besøgende"], dagListe.filter(r => r.besoeg || r.unikke).map(r => [r.dag, tal(r.besoeg), tal(r.unikke)]))}

<h2>Spil pr. dag</h2>${forklaring(spilSerier)}
${soejler(alleDage.map(r => ({...medOpgivet(r), etiket: kortDato(r.dag), tip: r.dag})), spilSerier, "spil")}${grafNote}
${visTal(["Dato", "Startede spil", "Gennemført", "Opgivet"], dagListe.filter(r => r.startet).map(r => [r.dag, tal(r.startet), tal(r.slut), tal(opgivet(r))]))}

<h2>Spiltilstande</h2>${forklaring(spilSerier)}
${vandret(tilstandRaekker.map(medOpgivet), spilSerier)}
${visTal(["Tilstand", ...spilKolonner], tilstandRaekker.map(r => [r.navn, ...spilCeller(r)]))}

<h2>Mest brugte kortsæt og quizzer</h2>${saetRaekker.length ? forklaring(spilSerier) + vandret(saetRaekker.slice(0, 10).map(medOpgivet), spilSerier) : ""}
${visTal(["Kortsæt", ...spilKolonner], saetRaekker.map(r => [r.navn, ...spilCeller(r)]))}

<div class="to"><div><h2>Besøg på skærmene</h2>
${vandret(skaermRaekker, [{navn: "Visninger", noegle: "n", farve: GROEN}], 100, 380)}
${visTal(["Skærm", "Visninger"], skaermRaekker.map(r => [r.navn, tal(r.n)]))}</div>
<div><h2>Spil pr. ugedag</h2>
${soejler(ugedag.map(r => ({...r, etiket: r.navn.slice(0, 3), tip: r.navn})), [{navn: "Startede spil", noegle: "startet", farve: GROEN}], "spil", true, 380)}
${visTal(["Ugedag", "Startede spil"], ugedag.map(r => [r.navn, tal(r.startet)]))}</div></div>

<p class="note">Klokkeslæt er dansk tid. Spil har klokkeslæt fra starten; besøg tælles pr. time fra december 2026. Nye besøgende og nye spillere: hver person tælles én gang pr. dag, i den time de første gang åbner spillet eller starter et spil (tælles fra december 2026).</p>
<div class="to"><div><h2>Besøg pr. time</h2>${forklaring(besoegSerier)}
${soejler(timeRaekker, besoegSerier, "besøg", false, 380)}
${visTal(["Klokkeslæt", "Besøg", "Nye besøgende", "Gentagne besøg"], timeRaekker.map(r => [r.tip, tal(r.besoeg), tal(r.nye), tal(r.gentagne)]))}</div>
<div><h2>Nye spillere pr. time</h2>
${soejler(timeRaekker, [{navn: "Nye spillere", noegle: "nyeSpillere", farve: GROEN}], "nye spillere", false, 380)}
${visTal(["Klokkeslæt", "Nye spillere"], timeRaekker.map(r => [r.tip, tal(r.nyeSpillere)]))}</div>
<div><h2>Spil pr. time</h2>
${soejler(timeRaekker, [{navn: "Startede spil", noegle: "startet", farve: GROEN}], "spil", false, 380)}
${visTal(["Klokkeslæt", "Startede spil"], timeRaekker.map(r => [r.tip, tal(r.startet)]))}</div></div>

<h2>Hvor kommer besøgene fra?</h2>
<p class="note">Land og region slås op ud fra netadressen og er ret sikre; skolers net kan dog gå gennem en udbyder i en anden region. Henvisning er den side, man klikkede sig ind fra (mange sider, fx Aula, skjuler den). Kilde er <code>?kilde=</code> i de links, du selv deler, fx <code>?kilde=nyhedsbrev</code>.</p>
<div class="to"><div><h3>Lande</h3>${fraGraf("Land", landRaekker)}</div>
<div><h3>Regioner i Danmark</h3>${fraGraf("Region", regionRaekker)}</div>
<div><h3>Henvisninger</h3>${fraGraf("Kom fra", henvRaekker)}</div>
<div><h3>Kilder fra dine links</h3>${kildeRaekker.length ? fraGraf("Kilde", kildeRaekker) : "<p>Ingen besøg med <code>?kilde=</code> i perioden.</p>"}</div></div>
</main></html>`;
    return new Response(side, {headers: {...ingenCache, "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'"}});
  }
}

/* ---------- Grafer (SVG, tegnet på serveren; ingen JavaScript i browseren) ----------
   Farverne er tjekket for at kunne skelnes, også af farveblinde, på den lyse baggrund.
   Hold musen over en søjle eller en dag for at se tallene (SVG <title>). */
const GROEN = "#1f7a52", ORANGE = "#d4772c", GITTER = "#d9e0d6";
const tal = n => Number(n).toLocaleString("da-DK");

// Pæn øverste værdi for en akse: 1, 2, 5, 10, 20, 50 ...
function paenTop(maks) {
  for (let m = 1; ; m *= 10) for (const b of [1, 2, 5]) if (b * m >= maks) return b * m;
}

// Farveforklaring over en graf.
function forklaring(serier, somLinjer = false) {
  return '<div class="forklaring">' + serier.map(s => '<span><i' + (somLinjer ? ' class="linje"' : "") +
    ' style="background:' + s.farve + '"></i>' + s.navn + "</span>").join("") + "</div>";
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
  let svg = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Vandret søjlediagram. Tallene kan ses under Vis tal.">`;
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

// Linjediagram over dage. raekker: [{dag, <noegle>: tal}], ældste først.
function linjer(raekker, serier, kortDato) {
  const B = 760, H = 230, V = 40, top0 = 10, bund = 26, hoejreLuft = 130, plotB = B - V - hoejreLuft, plotH = H - top0 - bund;
  const top = paenTop(Math.max(1, ...raekker.flatMap(r => serier.map(s => r[s.noegle] || 0))));
  const n = raekker.length;
  const x = i => V + (n > 1 ? i / (n - 1) * plotB : plotB / 2);
  const y = v => top0 + plotH - v / top * plotH;
  let svg = `<svg viewBox="0 0 ${B} ${H}" role="img" aria-label="Linjediagram. Tallene kan ses under Vis tal.">`;
  for (const v of [0, top / 2, top]) svg += `<line x1="${V}" x2="${V + plotB}" y1="${y(v)}" y2="${y(v)}" stroke="${GITTER}"/><text x="${V - 6}" y="${y(v) + 4}" text-anchor="end">${tal(v)}</text>`;
  // Et usynligt felt pr. dag giver en tooltip med begge tal.
  const felt = n > 1 ? plotB / (n - 1) : plotB;
  raekker.forEach((r, i) => {
    const tekst = r.dag + ": " + serier.map(s => tal(r[s.noegle] || 0) + " " + s.navn.toLowerCase()).join(", ");
    svg += `<rect class="hover" x="${x(i) - felt / 2}" y="${top0}" width="${felt}" height="${plotH}" fill="transparent"><title>${tekst}</title></rect>`;
  });
  for (const s of serier) {
    const punkter = raekker.map((r, i) => x(i).toFixed(1) + "," + y(r[s.noegle] || 0).toFixed(1)).join(" ");
    svg += `<polyline points="${punkter}" fill="none" stroke="${s.farve}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>`;
    if (n) svg += `<circle cx="${x(n - 1)}" cy="${y(raekker.at(-1)[s.noegle] || 0)}" r="4" fill="${s.farve}" stroke="#faf8f2" stroke-width="2" pointer-events="none"/>`;
  }
  // Navne for enden af linjerne; skubbes fra hinanden, hvis de ligger for tæt.
  const ender = serier.map(s => ({s, y: y(raekker.at(-1)?.[s.noegle] || 0)})).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ender.length; i++) if (ender[i].y - ender[i - 1].y < 14) ender[i].y = ender[i - 1].y + 14;
  for (const e of ender) svg += `<text class="vaerdi" x="${x(n - 1) + 10}" y="${e.y + 4}">${e.s.navn}</text>`;
  const hver = Math.max(1, Math.ceil(n / 8));
  raekker.forEach((r, i) => {
    if (i % hver === 0) svg += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${kortDato(r.dag)}</text>`;
  });
  return svg + "</svg>";
}
