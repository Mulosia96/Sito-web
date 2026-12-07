/* =========================================================
   Presenza online oltre al sito: profili social e scheda Google.
   - trovaProfili: i collegamenti ai social presenti nella pagina del sito.
   - riassumiScheda: i dati utili della scheda Google (Places API, nuova).
   - controlliPresenza: i controlli "Social e Google", con gli stessi esiti
     dei controlli del sito (ok, warn, ko) ma un punteggio separato:
     il punteggio del sito resta quello di sempre.
   Non salva niente: tutto resta nella risposta al visitatore.
   ========================================================= */

export const RETI = ["facebook", "instagram", "tiktok", "linkedin", "youtube", "x"];

const HOST_RETE = [
  [/(^|\.)(facebook\.com|fb\.com|fb\.me)$/i, "facebook"],
  [/(^|\.)instagram\.com$/i, "instagram"],
  [/(^|\.)tiktok\.com$/i, "tiktok"],
  [/(^|\.)linkedin\.com$/i, "linkedin"],
  [/(^|\.)(youtube\.com|youtu\.be)$/i, "youtube"],
  [/(^|\.)(twitter\.com|x\.com)$/i, "x"]
];

/* Percorsi che non sono un profilo: pulsanti "condividi", plugin, login */
const NON_PROFILO = /^\/(sharer|share|intent|dialog|plugins|login|tr|hashtag|search|watch|embed|p\/|reel\/|explore|home)(\b|\/|\.php)/i;

export function reteDi(href) {
  let u;
  try { u = new URL(String(href).trim()); } catch (e) { return null; }
  if (!/^https?:$/.test(u.protocol)) return null;
  const rete = HOST_RETE.find(([re]) => re.test(u.hostname));
  if (!rete) return null;
  const path = u.pathname.replace(/\/+$/, "");
  if (!path || NON_PROFILO.test(u.pathname + "/")) return null;
  return { rete: rete[1], url: `https://${u.hostname.replace(/^(m|mobile)\./, "www.")}${path}` };
}

/** I profili social collegati dalla pagina: uno per rete, il primo che si trova. */
export function trovaProfili(html, baseUrl) {
  const out = {};
  const re = /<a\b[^>]*?href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi;
  let m;
  while ((m = re.exec(String(html || "")))) {
    let href = (m[1] ?? m[2] ?? m[3] ?? "").replace(/&amp;/g, "&");
    try { href = new URL(href, baseUrl).href; } catch (e) { continue; }
    const p = reteDi(href);
    if (p && !out[p.rete]) out[p.rete] = p.url;
  }
  return out;
}

/** I dati utili di un luogo restituito da Places API (nuova). */
export function riassumiScheda(place) {
  if (!place) return null;
  const hours = place.regularOpeningHours;
  return {
    nome: place.displayName && place.displayName.text ? String(place.displayName.text).slice(0, 120) : "",
    indirizzo: String(place.formattedAddress || "").slice(0, 200),
    voto: typeof place.rating === "number" ? place.rating : null,
    recensioni: typeof place.userRatingCount === "number" ? place.userRatingCount : 0,
    sito: place.websiteUri ? String(place.websiteUri).slice(0, 300) : null,
    telefono: !!place.nationalPhoneNumber,
    orari: !!(hours && (hours.weekdayDescriptions || hours.periods || []).length),
    foto: Array.isArray(place.photos) ? place.photos.length : 0,
    stato: place.businessStatus || "OPERATIONAL",
    mappa: place.googleMapsUri || null
  };
}

/**
 * Controlli "Social e Google".
 * @param {{ profili?: Record<string,string>|null, scheda?: ReturnType<typeof riassumiScheda>|null|undefined,
 *           haSito: boolean, soloSocial?: string|null }} f
 *   profili: null se il sito non è stato letto; scheda: undefined se non controllata, null se non trovata.
 */
export function controlliPresenza(f) {
  const checks = [];
  const add = (id, weight, status, data = {}) =>
    checks.push({ id, cat: "presenza", weight, status, earned: status === "ok" ? weight : status === "warn" ? Math.round(weight / 2) : 0, data });

  add("sito_proprio", 25, f.haSito ? "ok" : f.soloSocial ? "warn" : "ko", { social: f.soloSocial || null });

  if (f.profili) {
    const reti = Object.keys(f.profili);
    add("profili_collegati", 10, reti.length >= 2 ? "ok" : reti.length === 1 ? "warn" : "ko", { reti, profili: f.profili });
  }

  if (f.scheda !== undefined) {
    const s = f.scheda;
    if (!s) add("scheda_google", 25, "ko");
    else {
      add("scheda_google", 25, s.stato === "OPERATIONAL" ? "ok" : "warn", { nome: s.nome, indirizzo: s.indirizzo, mappa: s.mappa, stato: s.stato });
      add("scheda_sito", 10, s.sito ? "ok" : "ko", { sito: s.sito });
      add("scheda_orari", 5, s.orari ? "ok" : "ko");
      add("scheda_telefono", 5, s.telefono ? "ok" : "ko");
      add("scheda_foto", 5, s.foto >= 5 ? "ok" : s.foto > 0 ? "warn" : "ko", { n: s.foto });
      add("recensioni", 15, s.recensioni >= 20 && (s.voto ?? 0) >= 4.2 ? "ok" : s.recensioni >= 5 ? "warn" : "ko", { n: s.recensioni, voto: s.voto });
    }
  }
  const w = checks.reduce((n, c) => n + c.weight, 0);
  return { checks, score: w ? Math.round(checks.reduce((n, c) => n + c.earned, 0) / w * 100) : 0 };
}
