/* Prove dell'analisi dei siti: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import zlib from "node:zlib";
import { isPublicIp, normalizzaUrl, lookupSicuro, scarica, _test } from "../netlify/functions/lib/fetch-sicuro.mjs";
import { analizza, punteggio } from "../netlify/functions/lib/controlli.mjs";
import { esegui } from "../netlify/functions/analizza.mjs";

const byId = (res) => Object.fromEntries(res.checks.map(c => [c.id, c]));

test("indirizzi IP: pubblici sì, privati e interni no", () => {
  for (const ip of ["8.8.8.8", "151.101.1.69", "2a00:1450:4002:402::200e"]) assert.equal(isPublicIp(ip), true, ip);
  for (const ip of ["127.0.0.1", "10.1.2.3", "172.20.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "0.0.0.0",
    "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1", "64:ff9b::a9fe:a9fe", "2002:7f00:1::", "not-an-ip"]) assert.equal(isPublicIp(ip), false, ip);
});

test("indirizzo scritto dal visitatore", () => {
  assert.equal(normalizzaUrl("esempio.it").href, "https://esempio.it/");
  assert.equal(normalizzaUrl("  http://www.esempio.it/chi-siamo#x ").href, "http://www.esempio.it/chi-siamo");
  for (const bad of ["", "ftp://esempio.it", "javascript:alert(1)", "http://user:pw@esempio.it", "localhost", "http://intranet", "esempio"]) {
    assert.throws(() => normalizzaUrl(bad), /url_non_valido|bloccato/, bad);
  }
  for (const blocked of ["http://127.0.0.1/", "http://169.254.169.254/latest", "http://[::1]/", "http://esempio.it:8080/", "http://server.local/"]) {
    assert.throws(() => normalizzaUrl(blocked), /bloccato/, blocked);
  }
});

test("la risoluzione dei nomi rifiuta indirizzi interni", async () => {
  await new Promise((resolve) => lookupSicuro("localhost", {}, (err) => { assert.equal(err && err.code, "bloccato"); resolve(); }));
});

const PAGINA_BUONA = `<!doctype html><html lang="it"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Pizzeria Da Mario — Pizza al taglio a Milano</title>
<meta name="description" content="Pizza al taglio e da asporto ad Affori, Milano. Ordina su WhatsApp e ritira in negozio senza attesa.">
<meta property="og:title" content="Pizzeria Da Mario"><meta property="og:image" content="https://esempio.it/og.jpg">
<script type="application/ld+json">{"@context":"https://schema.org","@type":"Restaurant","name":"Da Mario"}</script>
</head><body><h1>Pizzeria Da Mario</h1><img src="/a.jpg" alt="Pizza">
<a href="https://wa.me/393331234567">WhatsApp</a> <a href="mailto:info@esempio.it">Email</a>
<a href="/privacy.html">Privacy</a><footer>© 2026 Da Mario · P.IVA 01234567890</footer></body></html>`;

const PAGINA_VECCHIA = `<html><head><title>Home</title><meta name="viewport" content="width=1024, user-scalable=no">
<script src="http://cdn.esempio.it/jquery.js"></script></head>
<body><h1>Benvenuti</h1><h1>Chi siamo</h1>${'<img src="x.jpg">'.repeat(8)}
<p>Chiamaci al 0965 123456</p><p>Copyright 2014 Ditta Rossi</p><meta name="robots" content="noindex"></body></html>`;

test("una pagina curata prende il massimo", () => {
  const res = analizza({ finalUrl: "https://esempio.it/", headers: { "content-encoding": "br" }, html: PAGINA_BUONA, bytes: 9000, ms: 300, sitemap: true, httpRedirectsToHttps: true, now: new Date("2026-11-27") });
  const c = byId(res);
  for (const c1 of res.checks) assert.equal(c1.status, "ok", c1.id);
  assert.equal(c.dati_strutturati.status, "ok");
  assert.equal(punteggio(res.checks).total, 100);
});

test("una pagina vecchia mostra i problemi giusti", () => {
  const res = analizza({ finalUrl: "https://esempio.it/", headers: {}, html: PAGINA_VECCHIA, bytes: 700 * 1024, ms: 2500, sitemap: false, httpRedirectsToHttps: false, now: new Date("2026-11-27") });
  const c = byId(res);
  assert.equal(c.redirect_https.status, "ko");
  assert.equal(c.contenuti_misti.status, "ko");
  assert.equal(c.contenuti_misti.data.n, 1);
  assert.equal(c.viewport.status, "warn");
  assert.equal(c.zoom.status, "ko");
  assert.equal(c.titolo.status, "warn");
  assert.equal(c.descrizione.status, "ko");
  assert.equal(c.h1.status, "warn");
  assert.equal(c.alt.status, "ko");
  assert.equal(c.lingua.status, "ko");
  assert.equal(c.dati_strutturati.status, "ko");
  assert.equal(c.sitemap.status, "warn");
  assert.equal(c.indicizzazione.status, "ko");
  assert.equal(c.risposta.status, "ko");
  assert.equal(c.peso.status, "ko");
  assert.equal(c.compressione.status, "ko");
  assert.equal(c.immagini_lazy.status, "warn");
  assert.equal(c.telefono_cliccabile.status, "warn");
  assert.equal(c.scrivere.status, "ko");
  assert.equal(c.privacy.status, "ko");
  assert.equal(c.aggiornato.status, "warn");
  assert.equal(c.aggiornato.data.year, 2014);
  assert.equal(c.partita_iva.status, "warn");
  const s = punteggio(res.checks);
  assert.ok(s.total < 30, `punteggio ${s.total}`);
});

test("un sito senza https non riceve i controlli che lo presuppongono", () => {
  const res = analizza({ finalUrl: "http://esempio.it/", headers: {}, html: PAGINA_BUONA, bytes: 9000, ms: 300, sitemap: null, httpRedirectsToHttps: null });
  const c = byId(res);
  assert.equal(c.https.status, "ko");
  assert.equal(c.redirect_https, undefined);
  assert.equal(c.contenuti_misti, undefined);
  assert.equal(c.sitemap, undefined);
});

test("dall'inizio alla fine: redirect, compressione, sitemap", async (t) => {
  const server = http.createServer((req, res) => {
    if (req.url === "/") { res.writeHead(301, { Location: "/home" }); return res.end(); }
    if (req.url === "/home") { res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Encoding": "gzip" }); return res.end(zlib.gzipSync(PAGINA_BUONA + `<!-- ${"riempitivo ".repeat(600)} -->`)); }
    if (req.url === "/sitemap.xml") { res.writeHead(200, { "Content-Type": "application/xml" }); return res.end("<urlset></urlset>"); }
    res.writeHead(404); res.end();
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const port = String(server.address().port);
  _test.porte.add(port);
  _test.lookup = (host, opts, cb) => { if (typeof opts === "function") cb = opts; return opts && opts.all ? cb(null, [{ address: "127.0.0.1", family: 4 }]) : cb(null, "127.0.0.1", 4); };
  t.after(() => { server.close(); _test.porte.delete(port); _test.lookup = null; });

  const page = await scarica(`http://sito-di-prova.it:${port}/`);
  assert.equal(page.finalUrl, `http://sito-di-prova.it:${port}/home`);
  assert.equal(page.redirects.length, 1);
  assert.match(page.body, /Pizzeria Da Mario/);

  const res = await esegui(`http://sito-di-prova.it:${port}/`, { ip: "prova" });
  const c = byId(res);
  assert.equal(c.https.status, "ko");
  assert.equal(c.sitemap.status, "ok");
  assert.equal(c.compressione.status, "ok");
  assert.equal(res.title, "Pizzeria Da Mario — Pizza al taglio a Milano");
  assert.ok(res.score.total > 50);
});

test("le pagine dei social non si analizzano", async () => {
  await assert.rejects(esegui("https://www.facebook.com/pizzeria", { ip: "prova2" }), { code: "social" });
});
