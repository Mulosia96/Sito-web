/* Prove di social, scheda Google e richiesta della bozza: npm test */
import { test } from "node:test";
import assert from "node:assert/strict";
import { trovaProfili, reteDi, riassumiScheda, controlliPresenza } from "../sito/assets/presenza.mjs";
import { pulisciRicerca, cercaScheda } from "../netlify/functions/scheda-google.mjs";
import { preparaRichiesta, inviaAlCrm, corpoPerIlCrm } from "../netlify/functions/richiesta.mjs";

const byId = (r) => Object.fromEntries(r.checks.map(c => [c.id, c]));

test("profili social trovati nella pagina, senza i pulsanti di condivisione", () => {
  const html = `<a href="https://www.facebook.com/pizzeriadamario/">FB</a>
    <a href='https://m.facebook.com/sharer/sharer.php?u=x'>Condividi</a>
    <a href="https://instagram.com/damario">IG</a><a href="https://www.instagram.com/p/abc">post</a>
    <a href="https://twitter.com/intent/tweet?text=x">tw</a>
    <a href="/chi-siamo">Chi siamo</a><a href="https://www.youtube.com/watch?v=1">video</a>
    <a href="https://www.tiktok.com/@damario">TikTok</a>`;
  assert.deepEqual(trovaProfili(html, "https://damario.it/"), {
    facebook: "https://www.facebook.com/pizzeriadamario",
    instagram: "https://instagram.com/damario",
    tiktok: "https://www.tiktok.com/@damario"
  });
  assert.equal(reteDi("javascript:alert(1)"), null);
  assert.equal(reteDi("https://facebook.com/"), null);
});

const PLACE = {
  displayName: { text: "Pizzeria Da Mario" }, formattedAddress: "Via Roma 1, Milano",
  rating: 4.6, userRatingCount: 48, websiteUri: "https://damario.it/", nationalPhoneNumber: "02 123456",
  regularOpeningHours: { weekdayDescriptions: ["lunedì: 12–15"] }, photos: new Array(10).fill({}),
  businessStatus: "OPERATIONAL", googleMapsUri: "https://maps.google.com/?cid=1"
};

test("scheda Google completa e sito con due social: tutto a posto", () => {
  const r = controlliPresenza({ haSito: true, profili: { facebook: "x", instagram: "y" }, scheda: riassumiScheda(PLACE) });
  for (const c of r.checks) assert.equal(c.status, "ok", c.id);
  assert.equal(r.score, 100);
});

test("solo Facebook, scheda povera: i problemi giusti", () => {
  const s = riassumiScheda({ displayName: { text: "B&B Mare" }, rating: 4.9, userRatingCount: 3, photos: [{}] });
  const r = controlliPresenza({ haSito: false, soloSocial: "facebook.com/bbmare", profili: null, scheda: s });
  const c = byId(r);
  assert.equal(c.sito_proprio.status, "warn");
  assert.equal(c.profili_collegati, undefined);
  assert.equal(c.scheda_sito.status, "ko");
  assert.equal(c.scheda_orari.status, "ko");
  assert.equal(c.scheda_foto.status, "warn");
  assert.equal(c.recensioni.status, "ko");
  assert.ok(r.score < 50);
});

test("scheda non trovata e scheda non controllata", () => {
  assert.equal(byId(controlliPresenza({ haSito: false, profili: null, scheda: null })).scheda_google.status, "ko");
  assert.equal(byId(controlliPresenza({ haSito: true, profili: {} })).scheda_google, undefined);
});

test("ricerca della scheda: testo pulito, chiave mai nel browser", async () => {
  assert.equal(pulisciRicerca("  <b>Bar</b>\n Sport  Vasto "), "b Bar /b Sport Vasto");
  assert.equal(pulisciRicerca("ab"), null);
  assert.deepEqual(await cercaScheda("Bar Sport Vasto", { key: "" }), { error: "non_configurato" });
  let sent;
  const fetchImpl = async (url, init) => { sent = { url, init }; return new Response(JSON.stringify({ places: [PLACE] }), { status: 200 }); };
  const r = await cercaScheda("Pizzeria Da Mario Milano", { key: "k", fetchImpl });
  assert.equal(sent.init.headers["X-Goog-Api-Key"], "k");
  assert.match(sent.init.headers["X-Goog-FieldMask"], /places\.userRatingCount/);
  assert.equal(JSON.parse(sent.init.body).pageSize, 1);
  assert.equal(r.scheda.recensioni, 48);
  const q = await cercaScheda("x y z", { key: "k", fetchImpl: async () => new Response("", { status: 429 }) });
  assert.deepEqual(q, { error: "quota" });
});

test("richiesta della bozza: controlli e dati per il CRM", async () => {
  assert.deepEqual(preparaRichiesta({ nome: "Anna", email: "anna@x", privacy: true }), { errore: "email" });
  assert.deepEqual(preparaRichiesta({ nome: "Anna", email: "anna@esempio.it" }), { errore: "privacy" });
  assert.deepEqual(preparaRichiesta({ nome: "Anna", email: "anna@esempio.it", privacy: true, "bot-field": "x" }), { errore: "spam" });
  const { lead } = preparaRichiesta({
    nome: " Anna Rossi ", email: "Anna@Esempio.it", privacy: "si", marketing: false, attivita: "B&B Mare",
    sito: "https://bbmare.it/", punteggio: "43", presenza: 120, problemi: ["Un sito tuo", "Recensioni"], ref: "mario-7", origine: "instagram"
  });
  assert.equal(lead.email, "anna@esempio.it");
  assert.equal(lead.name, "Anna Rossi");
  assert.equal(lead.siteScore, 43);
  assert.equal(lead.presenceScore, 100);
  assert.equal(lead.referralCode, "MARIO-7");
  assert.equal(lead.source, "instagram");
  assert.deepEqual(lead.consents, { email_marketing: false });

  assert.deepEqual(await inviaAlCrm(lead, { url: "", formId: "" }), { crm: false });
  const formId = "0b7c5a52-1f4e-4c55-9f3a-2d0b6f1e9a10";
  let sent;
  const out = await inviaAlCrm(lead, { url: "https://crm.esempio.it", formId, fetchImpl: async (u, init) => { sent = { u: String(u), init }; return new Response("{}", { status: 200 }); } });
  assert.deepEqual(out, { crm: true });
  assert.equal(sent.u, `https://crm.esempio.it/api/forms/${formId}/submit`);
  const body = JSON.parse(sent.init.body);
  assert.equal(body.values["custom:punteggio_sito"], "43");
  assert.equal(body.values["custom:codice_passaparola"], "MARIO-7");
  assert.equal(body.values["custom:provenienza"], "instagram");
  assert.equal(body.consentEmail, false);
  assert.equal(body.website, undefined, "website è la trappola anti-spam del CRM");
  assert.equal(corpoPerIlCrm({ ...lead, siteScore: null, problems: [] }).values["custom:punteggio_sito"], undefined);
});

test("pagine per settore: nomi, link all'analisi e sitemap", async () => {
  const { pagina, nomeFile, sitemap, slug } = await import("../strumenti/pagine-settore/genera.mjs");
  const s = { slug: "bnb", nome: "B&B e case vacanza", chi: "B&B", intro: "x", problemi: ["a"], cosa: ["b"], esempio: { href: "lavori/x/", nome: "X" }, domande: [["D?", "R."]] };
  assert.equal(slug("Reggio Calabria"), "reggio-calabria");
  assert.equal(nomeFile(s, "Reggio Calabria"), "siti-per-bnb-reggio-calabria.html");
  const html = pagina(s, "Reggio Calabria");
  assert.match(html, /<h1>Siti web per B&amp;B e case vacanza a Reggio Calabria<\/h1>/);
  assert.match(html, /analisi\.html\?utm_source=pagina-bnb-reggio-calabria/);
  const xml = "<urlset>\n</urlset>";
  const once = sitemap(xml, ["a.html"], "2026-12-07");
  const twice = sitemap(once, ["a.html", "b.html"], "2026-12-08");
  assert.equal((twice.match(/<!-- settori -->/g) || []).length, 1);
  assert.match(twice, /b\.html<\/loc><lastmod>2026-12-08/);
});

test("pagine per settore: pacchetto senza prezzo, suite nascosta, demo e reindirizzamenti", async () => {
  const { pagina, redirects } = await import("../strumenti/pagine-settore/genera.mjs");
  const s = { slug: "ristorazione", nome: "ristoranti e pizzerie", chi: "ristoranti", intro: "x", anche: ["Pizzerie"], problemi: ["a"], cosa: ["b"], pacchetto: ["Sito con menù"], suite: "App Studio", esempio: { href: "lavori/pizzeria/", nome: "Lievito Lento", cosa: "pizzeria" }, altri: [{ href: "lavori/y/", nome: "Y" }], domande: [["D?", "R."]] };
  const html = pagina(s);
  assert.match(html, /id="pacchetto"/);
  assert.doesNotMatch(html, /€/, "il pacchetto non mostra prezzi");
  assert.match(html, /<li data-suite hidden>App Studio<\/li>/);
  assert.match(html, /contatti\.html\?servizio=pacchetto&amp;messaggio=|contatti\.html\?servizio=pacchetto&messaggio=/);
  assert.match(html, /href="lavori\/pizzeria\/" target="_blank"/);
  assert.match(html, /href="lavori\/y\/"/);
  assert.match(html, /<li>Pizzerie<\/li>/);
  const once = redirects("/a /b 301\n", { bnb: "ospitalita" });
  const twice = redirects(once, { bnb: "ospitalita", artigiani: "attivita-locali" });
  assert.match(twice, /^\/a \/b 301\n/);
  assert.equal((twice.match(/# settori/g) || []).length, 1);
  assert.match(twice, /\/siti-per-artigiani\.html  \/siti-per-attivita-locali\.html  301/);
});
