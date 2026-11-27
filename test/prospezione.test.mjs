/* Prove dello strumento Prospezione: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { queryOverpass, daElemento, deduplica, priorita, csv, righe, soloSocial, problemiPrincipali, COLONNE } from "../strumenti/prospezione/lib.mjs";
import { leggiArgomenti, esegui } from "../strumenti/prospezione/prospezione.mjs";
import { _test } from "../netlify/functions/lib/fetch-sicuro.mjs";

test("la query cerca nel comune giusto e non si rompe con le virgolette", () => {
  const qy = queryOverpass({ citta: 'Reggio "Calabria"', settore: "bnb" });
  assert.match(qy, /\["admin_level"="8"\]\["name"="Reggio \\"Calabria\\""\]/);
  assert.match(qy, /nwr\["tourism"="guest_house"\]\["name"\]\(area\.zona\);/);
  assert.match(queryOverpass({ citta: "Calabria", tag: "shop=bakery", livello: 4 }), /\["admin_level"="4"\][\s\S]*\["shop"="bakery"\]/);
  assert.throws(() => queryOverpass({ citta: "Vasto", settore: "astronauti" }), /Settore sconosciuto/);
  assert.throws(() => queryOverpass({ citta: "Vasto", tag: 'shop"];out;' }), /chiave=valore/);
  assert.throws(() => queryOverpass({ settore: "bnb" }), /città/);
});

test("da OpenStreetMap si prendono solo dati dell'attività, senza email", () => {
  const a = daElemento({ type: "node", id: 42, lat: 38.1, lon: 15.6, tags: {
    name: "Casa sullo Stretto", phone: "+39 333 123 4567;+39 0965 111", email: "titolare@esempio.it",
    "contact:website": "https://casa.example", "addr:street": "Via Marina", "addr:housenumber": "5", "addr:city": "Reggio Calabria", "addr:postcode": "89100", "addr:province": "rc"
  } });
  assert.equal(a.nome, "Casa sullo Stretto");
  assert.equal(a.telefono, "0039 333 123 4567");
  assert.equal(a.sito, "https://casa.example");
  assert.equal(a.indirizzo, "Via Marina 5");
  assert.equal(a.provincia, "RC");
  assert.equal(a.osm, "https://www.openstreetmap.org/node/42");
  assert.ok(!JSON.stringify(a).includes("titolare@"), "l'email non deve finire nei dati");
});

test("doppioni e senza nome vengono tolti", () => {
  const l = deduplica([{ nome: "Bar Sole", indirizzo: "Via A 1" }, { nome: "bar sole", indirizzo: "via a 1" }, { nome: "", indirizzo: "x" }, { nome: "Bar Sole", indirizzo: "Via B 2" }]);
  assert.equal(l.length, 2);
});

test("priorità: chi non ha un sito viene prima", () => {
  assert.equal(priorita({ stato: "senza_sito" }), "alta");
  assert.equal(priorita({ stato: "solo_social" }), "alta");
  assert.equal(priorita({ stato: "analizzato", punteggio: 40 }), "alta");
  assert.equal(priorita({ stato: "analizzato", punteggio: 60 }), "media");
  assert.equal(priorita({ stato: "analizzato", punteggio: 90 }), "bassa");
  assert.equal(soloSocial("facebook.com/barsole"), true);
  assert.equal(soloSocial("https://www.barsole.it"), false);
});

test("i problemi principali sono quelli che costano più punti", () => {
  const p = problemiPrincipali([
    { id: "lingua", status: "ko", weight: 2, earned: 0 }, { id: "https", status: "ko", weight: 10, earned: 0 },
    { id: "viewport", status: "warn", weight: 14, earned: 7 }, { id: "titolo", status: "ok", weight: 5, earned: 5 }
  ], 2);
  assert.deepEqual(p, ["niente HTTPS", "non adatto al telefono"]);
});

test("CSV per Excel e CRM: punto e virgola, BOM, virgolette, niente formule", () => {
  const out = csv(["A", "B"], [['Bar "Sole"; centro', "=SOMMA(1)"], ["riga\ndue", "ok"]]);
  assert.ok(out.startsWith("﻿A;B\r\n"));
  assert.match(out, /"Bar ""Sole""; centro";'=SOMMA\(1\)/);
  assert.match(out, /"riga\ndue";ok/);
});

test("righe ordinate per priorità, con fonte, data e regole nella nota", () => {
  const r = righe([
    { nome: "Ottimo Sito", stato: "analizzato", punteggio: 92, problemi: [], osm: "o1", sito: "https://a.it", telefono: "", indirizzo: "", citta: "", cap: "", provincia: "" },
    { nome: "Senza Sito", stato: "senza_sito", osm: "o2", sito: "", telefono: "0965 1", indirizzo: "", citta: "", cap: "", provincia: "" }
  ], { settoreLabel: "B&B e case vacanza", oggi: "2026-11-27", cittaDefault: "Reggio Calabria" });
  assert.equal(r[0][0], "Senza Sito");
  assert.equal(r[0][5], "Reggio Calabria");
  assert.match(r[0][8], /Prospezione, Da contattare, B&B e case vacanza, Priorità alta/);
  assert.match(r[0][9], /OpenStreetMap.*ODbL.*2026-11-27/);
  assert.match(r[0][9], /Registro pubblico delle opposizioni/);
  assert.match(r[0][9], /cancellare entro 12 mesi/);
  assert.equal(r[1][11], "92");
  assert.equal(COLONNE.length, r[0].length);
});

test("argomenti da riga di comando", () => {
  assert.deepEqual(leggiArgomenti(["--citta", "Vasto", "--settore", "lido", "--max", "9999", "--senza-analisi"]), { max: 500, livello: 8, parallelo: 3, analisi: false, citta: "Vasto", settore: "lido" });
  assert.throws(() => leggiArgomenti(["--boh"]), /sconosciuta/);
});

test("dall'inizio alla fine: OpenStreetMap finto, siti finti, file CSV", async (t) => {
  const pagina = `<!doctype html><html lang="it"><head><meta name="viewport" content="width=device-width"><title>B&amp;B Il Faro — Scilla</title></head><body><h1>Il Faro</h1></body></html>`;
  const siti = http.createServer((req, res) => { res.writeHead(200, { "Content-Type": "text/html" }); res.end(pagina); });
  await new Promise(r => siti.listen(0, "127.0.0.1", r));
  const port = String(siti.address().port);
  _test.porte.add(port);
  _test.lookup = (h, o, cb) => { if (typeof o === "function") cb = o; return o && o.all ? cb(null, [{ address: "127.0.0.1", family: 4 }]) : cb(null, "127.0.0.1", 4); };
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "prosp-"));
  t.after(() => { siti.close(); _test.porte.delete(port); _test.lookup = null; return fs.rm(dir, { recursive: true, force: true }); });

  let queryInviata = "";
  const fetchFinto = async (url, opts) => {
    queryInviata = new URLSearchParams(opts.body).get("data");
    return { ok: true, status: 200, json: async () => ({ elements: [
      { type: "node", id: 1, tags: { name: "B&B Il Faro", website: `http://ilfaro.it:${port}/`, phone: "0965 123456" } },
      { type: "node", id: 2, tags: { name: "Casa Azzurra", "contact:facebook": "https://facebook.com/casaazzurra" } },
      { type: "way", id: 3, center: { lat: 1, lon: 2 }, tags: { name: "Villa Rosa", email: "privata@esempio.it" } }
    ] }) };
  };
  const logs = [];
  const { file } = await esegui({ citta: "Scilla", settore: "bnb", max: 60, livello: 8, parallelo: 2, analisi: true, uscita: path.join(dir, "out.csv") },
    { log: (m) => logs.push(m), fetchImpl: fetchFinto, oggi: "2026-11-27" });
  assert.match(queryInviata, /"name"="Scilla"/);
  const testo = await fs.readFile(file, "utf8");
  const linee = testo.replace(/^﻿/, "").trim().split("\r\n");
  assert.equal(linee.length, 4);
  assert.match(linee[0], /^Nome azienda;Settore;Telefono;Sito web/);
  assert.match(testo, /B&B Il Faro;B&B e case vacanza;0965 123456;http:\/\/ilfaro\.it/);
  assert.match(testo, /Sito: \d+\/100/);
  assert.match(testo, /Casa Azzurra.*Solo pagina social/);
  assert.ok(!testo.includes("privata@"), "nessuna email nel file");
  assert.ok(logs.some(l => /Priorità alta|Priorità|priorità alta/i.test(l) || /Fatto: 3 attività/.test(l)));
});
