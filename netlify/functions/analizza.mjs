/* =========================================================
   Analisi gratuita di un sito: /api/analizza?url=esempio.it
   Scarica la pagina iniziale, fa i controlli e risponde in JSON.
   Non salva niente: né l'indirizzo, né la pagina, né l'IP di chi chiede.
   La velocità misurata da Google (PageSpeed) la chiede il browser
   del visitatore, perché richiede più dei 10 secondi di una funzione.
   ========================================================= */
import { scarica, primaRisposta, normalizzaUrl, ErroreAnalisi } from "./lib/fetch-sicuro.mjs";
import { analizza, punteggio, isSocial } from "./lib/controlli.mjs";
import { trovaProfili } from "../../sito/assets/presenza.mjs";

export const config = { path: "/api/analizza" };

/* Limite semplice per non farsi usare come robot: 8 analisi al minuto per indirizzo IP.
   Vive nella memoria della funzione, quindi è indicativo, non assoluto. */
const visite = new Map();
function troppe(ip) {
  const now = Date.now();
  const list = (visite.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now);
  visite.set(ip, list);
  if (visite.size > 5000) visite.clear();
  return list.length > 8;
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
});

const conTimeout = (p, ms) => Promise.race([p, new Promise(r => setTimeout(() => r(null), ms))]);

async function haSitemap(origin) {
  try {
    const s = await scarica(new URL("/sitemap.xml", origin), { timeoutMs: 2500, maxBytes: 4096 });
    if (s.status === 200 && /<(urlset|sitemapindex)\b/i.test(s.body)) return true;
    const r = await scarica(new URL("/robots.txt", origin), { timeoutMs: 2000, maxBytes: 16384 });
    return r.status === 200 && /^\s*sitemap\s*:/im.test(r.body);
  } catch (e) { return null; }
}

async function httpPortaAHttps(host) {
  try {
    const r = await primaRisposta(new URL(`http://${host}/`), { timeoutMs: 2500 });
    if (r.status >= 300 && r.status < 400 && r.headers.location) return /^https:\/\//i.test(new URL(r.headers.location, `http://${host}/`).href);
    return false;
  } catch (e) { return null; }
}

export async function esegui(input, { ip = "?" } = {}) {
  if (troppe(ip)) throw new ErroreAnalisi("troppe_richieste");
  return analisiCompleta(input);
}

/* L'analisi vera e propria, senza limite di richieste: la usa anche lo strumento Prospezione */
export async function analisiCompleta(input) {
  const u = normalizzaUrl(input);
  if (isSocial(u.hostname)) throw new ErroreAnalisi("social");

  let page;
  try {
    page = await scarica(u, { timeoutMs: 7000 });
  } catch (e) {
    // Chi scrive "esempio.it" senza https: se https non risponde, riprova in http
    if (u.protocol === "https:" && !/^https:/i.test(String(input).trim()) && e.code !== "bloccato") page = await scarica(new URL(u.href.replace(/^https:/, "http:")), { timeoutMs: 5000 });
    else throw e;
  }
  const final = new URL(page.finalUrl);
  if (isSocial(final.hostname)) throw new ErroreAnalisi("social");
  if (page.status >= 400) throw new ErroreAnalisi("errore_http", String(page.status));
  if (!/html/i.test(String(page.headers["content-type"] || "text/html"))) throw new ErroreAnalisi("non_html");

  const [sitemap, httpsRedirect] = await Promise.all([
    conTimeout(haSitemap(final.origin), 2800),
    final.protocol === "https:" ? conTimeout(httpPortaAHttps(final.host), 2800) : Promise.resolve(null)
  ]);

  const res = analizza({
    finalUrl: page.finalUrl, headers: page.headers, html: page.body, bytes: page.bytes,
    ms: page.ms, truncated: page.truncated, sitemap, httpRedirectsToHttps: httpsRedirect
  });
  return { ...res, score: punteggio(res.checks), profili: trovaProfili(page.body, page.finalUrl), analyzedAt: new Date().toISOString() };
}

export default async (req, context) => {
  if (req.method !== "GET") return json({ error: "metodo" }, 405);
  const url = new URL(req.url).searchParams.get("url");
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "?";
  try {
    return json(await esegui(url, { ip }));
  } catch (e) {
    const code = e instanceof ErroreAnalisi ? e.code : (e && e.code === "bloccato" ? "bloccato" : "irraggiungibile");
    const status = { url_non_valido: 400, bloccato: 400, social: 422, non_html: 422, errore_http: 422, troppe_richieste: 429 }[code] || 502;
    return json({ error: code, detail: code === "errore_http" ? e.message : undefined }, status);
  }
};
