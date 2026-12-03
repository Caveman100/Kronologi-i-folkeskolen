// Test af relayens rum: en plads kan kun genvindes med den hemmelige nøgle. Kør fra relay/: node --test test/rum.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const src = readFileSync(new URL("../src/index.js", import.meta.url), "utf8")
  .replace('import { DurableObject } from "cloudflare:workers";', "class DurableObject { constructor(ctx, env){ this.ctx = ctx; this.env = env; } }")
  .replace('import { statsRoute } from "./statistik.js";', "const statsRoute = null;")
  .replace('export { Statistik } from "./statistik.js";', "");
globalThis.WebSocketRequestResponsePair = class {};
globalThis.WebSocket = {OPEN: 1};
const {Room} = await import("data:text/javascript;base64," + Buffer.from(src).toString("base64"));

function sock(tag, att) {
  return {tag, att, readyState: 1, sent: [], closed: null,
    serializeAttachment(a) { this.att = a; }, deserializeAttachment() { return this.att; },
    send(m) { this.sent.push(JSON.parse(m)); }, close(c, r) { this.closed = r; this.readyState = 3; }};
}
test("en anden forbindelse kan ikke overtage en plads med et offentligt id", async () => {
  const socks = [];
  const ctx = {setWebSocketAutoResponse() {}, getWebSockets: t => socks.filter(s => s.tag === t && s.readyState === 1)};
  const room = new Room(ctx, {});
  const host = sock("host", {role: "host", code: "ABCD", id: null}); socks.push(host);
  const a = sock("guest", {role: "guest", code: "ABCD", id: null}); socks.push(a);
  await room.webSocketMessage(a, JSON.stringify({role: "guest", pid: "pA", key: "hemmelig-noegle-a-1234567890", name: "A"}));
  const idA = a.sent[0].id;
  assert.ok(idA && idA !== "pA");
  // Angriber kender idA og pA fra spillerlisten
  const b = sock("guest", {role: "guest", code: "ABCD", id: null}); socks.push(b);
  await room.webSocketMessage(b, JSON.stringify({role: "guest", pid: idA, key: idA, name: "B"}));
  assert.notEqual(b.sent[0].id, idA);
  assert.equal(a.closed, null, "A er stadig forbundet");
  const c = sock("guest", {role: "guest", code: "ABCD", id: null}); socks.push(c);
  await room.webSocketMessage(c, JSON.stringify({role: "guest", pid: "pA", name: "C"}));
  assert.notEqual(c.sent[0].id, idA);
  // A genindlæser siden med samme nøgle: får samme plads, gammel forbindelse lukkes
  const a2 = sock("guest", {role: "guest", code: "ABCD", id: null}); socks.push(a2);
  await room.webSocketMessage(a2, JSON.stringify({role: "guest", pid: "pA", key: "hemmelig-noegle-a-1234567890", name: "A"}));
  assert.equal(a2.sent[0].id, idA);
  assert.equal(a.closed, "replaced");
  await room.webSocketMessage(a2, JSON.stringify({act: {a: "place", slot: 1}}));
  assert.deepEqual(host.sent.at(-1), {type: "action", id: idA, act: {a: "place", slot: 1}});
});

function rum() {
  const socks = [];
  const ctx = {setWebSocketAutoResponse() {}, getWebSockets: t => socks.filter(s => s.tag === t && s.readyState === 1)};
  const room = new Room(ctx, {});
  const host = sock("host", {role: "host", code: "ABCD", id: null}); socks.push(host);
  const g = sock("guest", {role: "guest", code: "ABCD", id: null}); socks.push(g);
  return {room, host, g};
}

test("kun kendte handlinger i rimelig størrelse sendes videre til værten", async () => {
  const {room, host, g} = rum();
  await room.webSocketMessage(g, JSON.stringify({role: "guest", key: "noegle-1234567890-abcdef"}));
  const n = host.sent.length;
  for (const act of [null, "place", [1], {a: "next"}, {a: "skip"}, {a: "__proto__"}, {}])
    await room.webSocketMessage(g, JSON.stringify({act}));
  await room.webSocketMessage(g, JSON.stringify({act: {a: "place", pad: "x".repeat(5000)}}));
  assert.equal(host.sent.length, n, "intet sendt videre");
  await room.webSocketMessage(g, JSON.stringify({act: {a: "place", slot: 2}}));
  assert.equal(host.sent.length, n + 1);
});

test("en gæst, der sender for mange beskeder, bliver bremset", async () => {
  const {room, host, g} = rum();
  await room.webSocketMessage(g, JSON.stringify({role: "guest", key: "noegle-1234567890-abcdef"}));
  const n = host.sent.length;
  for (let i = 0; i < 500; i++) await room.webSocketMessage(g, JSON.stringify({act: {a: "hover", slot: 1}}));
  const sendt = host.sent.length - n;
  assert.ok(sendt >= 55 && sendt < 100, "omkring 60 sendt, resten droppet: " + sendt);
});

test("for mange nye forbindelser fra samme netadresse afvises med 429", async () => {
  const src2 = src.replace("export default", "export const worker =");
  const {worker} = await import("data:text/javascript;base64," + Buffer.from(src2).toString("base64"));
  const env = {ROOM_LIMIT: {limit: async ({key}) => ({success: key !== "9.9.9.9"})}};
  const req = new Request("https://relay/room?code=ABCD", {headers: {Upgrade: "websocket", "CF-Connecting-IP": "9.9.9.9"}});
  assert.equal((await worker.fetch(req, env)).status, 429);
});
