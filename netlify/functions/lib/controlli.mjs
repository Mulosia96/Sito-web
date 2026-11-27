/* =========================================================
   I controlli dell'analisi gratuita del sito.
   Riceve i fatti raccolti (pagina scaricata, intestazioni, tempi)
   e restituisce un elenco di controlli con il loro esito.
   I testi per il visitatore stanno nella pagina analisi.html:
   qui ci sono solo identificativi, pesi e numeri.

   Esito: "ok" (punti pieni), "warn" (punti parziali), "ko" (zero punti).
   Un controllo che non si può fare non compare nell'elenco,
   così non pesa sul punteggio.
   ========================================================= */

export const CATEGORIE = ["sicurezza", "telefono", "google", "velocita", "contatti"];

/* ---------- Lettura dell'HTML senza librerie ---------- */
const decode = (s) => String(s)
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&copy;/gi, "©")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)));

function attrs(tag) {
  const out = {};
  const re = /([^\s"'<>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  const inner = tag.replace(/^<\s*[\w:-]+/, "").replace(/\/?>$/, "");
  let m;
  while ((m = re.exec(inner))) {
    const k = m[1].toLowerCase();
    if (!(k in out)) out[k] = decode(m[2] ?? m[3] ?? m[4] ?? "");
  }
  return out;
}

export function preparaHtml(html) {
  const raw = String(html || "");
  const jsonLd = [];
  raw.replace(/<script\b[^>]*type\s*=\s*["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi, (_, body) => { jsonLd.push(body); return ""; });
  // Senza commenti, script e stili: resta il markup visibile
  const clean = raw
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style\s*>/gi, " ")
    .replace(/<noscript\b[\s\S]*?<\/noscript\s*>/gi, " ");
  const tags = (name) => (clean.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || []).map(attrs);
  const text = decode(clean.replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
  // Gli script esterni servono per i contenuti misti
  const scripts = (raw.match(/<script\b[^>]*>/gi) || []).map(attrs);
  const pairs = (name) => {
    const out = [];
    const re = new RegExp(`<${name}\\b([^>]*)>([\\s\\S]*?)<\\/${name}\\s*>`, "gi");
    let m;
    while ((m = re.exec(clean))) out.push({ attrs: attrs(`<${name}${m[1]}>`), text: decode(m[2].replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim() });
    return out;
  };
  return { raw, clean, text, tags, pairs, scripts, jsonLd };
}

const meta = (doc, name) => {
  const m = doc.tags("meta").find(a => (a.name || "").toLowerCase() === name || (a.property || "").toLowerCase() === name);
  return m ? (m.content || "").trim() : null;
};

const BUSINESS_TYPES = /"@type"\s*:\s*\[?\s*"(LocalBusiness|Organization|Corporation|Restaurant|FoodEstablishment|CafeOrCoffeeShop|BarOrPub|Bakery|LodgingBusiness|Hotel|BedAndBreakfast|Store|ProfessionalService|MedicalBusiness|Physician|Dentist|HealthAndBeautyBusiness|BeautySalon|HairSalon|SportsActivityLocation|AutoRepair|HomeAndConstructionBusiness|LegalService|Attorney|AccountingService|RealEstateAgent|TravelAgency|EntertainmentBusiness|Winery|Person|Product|WebSite)"/i;

const SOCIAL_HOSTS = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linktr\.ee|tiktok\.com|wa\.me|business\.site|google\.com|maps\.app\.goo\.gl)$/i;
export const isSocial = (host) => SOCIAL_HOSTS.test(String(host || ""));

/* ---------- I controlli ---------- */
export function analizza(f) {
  const now = f.now || new Date();
  const doc = preparaHtml(f.html);
  const final = new URL(f.finalUrl);
  const https = final.protocol === "https:";
  const h = Object.fromEntries(Object.entries(f.headers || {}).map(([k, v]) => [k.toLowerCase(), Array.isArray(v) ? v.join(", ") : String(v)]));
  const checks = [];
  const add = (id, cat, weight, status, data = {}, earned) => {
    const e = earned ?? (status === "ok" ? weight : status === "warn" ? Math.round(weight / 2) : 0);
    checks.push({ id, cat, weight, status, earned: Math.max(0, Math.min(weight, e)), data });
  };

  /* Sicurezza */
  add("https", "sicurezza", 10, https ? "ok" : "ko");
  if (https && f.httpRedirectsToHttps !== null && f.httpRedirectsToHttps !== undefined) add("redirect_https", "sicurezza", 5, f.httpRedirectsToHttps ? "ok" : "ko");
  if (https) {
    const insecure = [
      ...doc.tags("img").map(a => a.src), ...doc.tags("iframe").map(a => a.src), ...doc.tags("source").map(a => a.src),
      ...doc.scripts.map(a => a.src), ...doc.tags("link").filter(a => /stylesheet/i.test(a.rel || "")).map(a => a.href)
    ].filter(s => s && /^http:\/\//i.test(s.trim()));
    add("contenuti_misti", "sicurezza", 5, insecure.length ? "ko" : "ok", { n: insecure.length });
  }

  /* Telefono */
  const vp = meta(doc, "viewport");
  if (vp === null) add("viewport", "telefono", 14, "ko");
  else add("viewport", "telefono", 14, /width\s*=\s*device-width/i.test(vp) ? "ok" : "warn");
  if (vp !== null) {
    const noZoom = /user-scalable\s*=\s*(no|0)\b/i.test(vp) || (() => { const m = vp.match(/maximum-scale\s*=\s*([\d.]+)/i); return m ? Number(m[1]) < 2 : false; })();
    add("zoom", "telefono", 6, noZoom ? "ko" : "ok");
  }

  /* Google */
  const titles = doc.pairs("title");
  const title = titles.length ? titles[0].text : "";
  if (!title) add("titolo", "google", 5, "ko");
  else add("titolo", "google", 5, title.length < 10 || title.length > 65 ? "warn" : "ok", { len: title.length, text: title.slice(0, 120) });

  const desc = meta(doc, "description");
  if (!desc) add("descrizione", "google", 5, "ko");
  else add("descrizione", "google", 5, desc.length < 50 || desc.length > 170 ? "warn" : "ok", { len: desc.length });

  const h1 = doc.pairs("h1");
  add("h1", "google", 4, h1.length === 1 ? "ok" : h1.length === 0 ? "ko" : "warn", { n: h1.length });

  const imgs = doc.tags("img");
  if (imgs.length) {
    const missing = imgs.filter(a => !("alt" in a)).length;
    const ratio = missing / imgs.length;
    add("alt", "google", 4, missing === 0 ? "ok" : ratio <= .2 ? "warn" : "ko", { missing, total: imgs.length });
  }

  const htmlTag = doc.tags("html")[0] || {};
  add("lingua", "google", 2, (htmlTag.lang || "").trim() ? "ok" : "ko");

  const ld = doc.jsonLd.join("\n");
  add("dati_strutturati", "google", 3, doc.jsonLd.length && BUSINESS_TYPES.test(ld) ? "ok" : doc.jsonLd.length ? "warn" : "ko");

  if (f.sitemap === true || f.sitemap === false) add("sitemap", "google", 2, f.sitemap ? "ok" : "warn");

  const robots = `${meta(doc, "robots") || ""} ${meta(doc, "googlebot") || ""} ${h["x-robots-tag"] || ""}`;
  add("indicizzazione", "google", 4, /noindex/i.test(robots) ? "ko" : "ok");

  const ogT = meta(doc, "og:title"), ogI = meta(doc, "og:image");
  add("social", "google", 2, ogT && ogI ? "ok" : ogT || ogI ? "warn" : "ko");

  /* Velocità */
  const ms = Math.round(f.ms || 0);
  add("risposta", "velocita", 6, ms < 800 ? "ok" : ms < 2000 ? "warn" : "ko", { ms });
  const kb = Math.round((f.bytes || 0) / 1024);
  add("peso", "velocita", 4, kb < 150 ? "ok" : kb < 500 ? "warn" : "ko", { kb });
  if ((f.bytes || 0) >= 4096) add("compressione", "velocita", 3, /gzip|br|deflate|zstd/i.test(h["content-encoding"] || "") ? "ok" : "ko");
  if (imgs.length > 5) {
    const lazy = imgs.filter(a => (a.loading || "").toLowerCase() === "lazy" || "data-src" in a || "data-lazy-src" in a).length;
    add("immagini_lazy", "velocita", 2, lazy ? "ok" : "warn", { total: imgs.length, lazy }, lazy ? 2 : 0);
  }

  /* Contatti e regole */
  const anchors = doc.tags("a");
  const hrefs = anchors.map(a => (a.href || "").trim());
  const hasTel = hrefs.some(x => /^tel:/i.test(x));
  const hasWa = hrefs.some(x => /^(https?:\/\/)?(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com|chat\.whatsapp\.com)\b|^whatsapp:/i.test(x));
  const phoneText = /(\+39[\s.]?)?\b(3\d{2}|0\d{1,3})[\s.\/-]?\d{3,4}[\s.-]?\d{3,4}\b/.test(doc.text);
  add("telefono_cliccabile", "contatti", 5, hasTel || hasWa ? "ok" : phoneText ? "warn" : "ko", { whatsapp: hasWa, tel: hasTel });

  const hasForm = /<form\b/i.test(doc.clean);
  const hasMail = hrefs.some(x => /^mailto:/i.test(x));
  add("scrivere", "contatti", 3, hasForm || hasMail ? "ok" : "ko", { form: hasForm, mail: hasMail });

  const privacy = doc.pairs("a").some(a => /privacy|informativa|cookie|iubenda/i.test(`${a.attrs.href || ""} ${a.text}`)) || /iubenda|cookiebot|cookieyes|complianz/i.test(f.html || "");
  add("privacy", "contatti", 4, privacy ? "ok" : "ko");

  const years = [];
  doc.text.replace(/(?:©|\(c\)|copyright)[^0-9]{0,30}((?:19|20)\d{2})(?:\s*[-–—]\s*((?:19|20)\d{2}))?/gi, (_, a, b) => { years.push(Number(b || a)); return ""; });
  if (years.length) {
    const year = Math.max(...years);
    add("aggiornato", "contatti", 3, year >= now.getFullYear() - 1 ? "ok" : "warn", { year }, year >= now.getFullYear() - 1 ? 3 : 0);
  }

  const piva = /(p(?:artita)?\.?\s*i\.?\s*v\.?\s*a\.?|vat(?:\s*(?:number|no\.?|id))?|c\.?\s*f\.?\s*(?:e|\/)\s*p\.?\s*iva)\s*[:.\-n°#]*\s*(it\s*)?\d{11}\b/i.test(doc.text);
  add("partita_iva", "contatti", 2, piva ? "ok" : "warn", {}, piva ? 2 : 0);

  const generator = meta(doc, "generator");
  return {
    finalUrl: final.href,
    title: title.slice(0, 120),
    generator: generator ? generator.slice(0, 60) : null,
    truncated: !!f.truncated,
    checks
  };
}

/* Punteggio: punti ottenuti sui punti dei controlli che si sono potuti fare */
export function punteggio(checks) {
  const sum = (arr, k) => arr.reduce((n, c) => n + c[k], 0);
  const tot = sum(checks, "weight");
  const byCat = Object.fromEntries(CATEGORIE.map(cat => {
    const cs = checks.filter(c => c.cat === cat);
    const w = sum(cs, "weight");
    return [cat, w ? Math.round(sum(cs, "earned") / w * 100) : null];
  }));
  return { total: tot ? Math.round(sum(checks, "earned") / tot * 100) : 0, byCat };
}
