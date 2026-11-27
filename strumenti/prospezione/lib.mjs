/* =========================================================
   Prospezione: trova attività su OpenStreetMap, valuta il loro sito
   e prepara un file da importare nel CRM (Aziende).
   Qui ci sono le parti senza rete, facili da provare.

   Regole del piano (GDPR e Codice privacy):
   - si salvano solo dati dell'attività: nome, settore, indirizzo,
     telefono pubblico dell'attività, sito; niente email (le email
     promozionali non richieste sono vietate anche verso le aziende);
   - ogni riga dice fonte e data, e ricorda di cancellarla dopo 12 mesi
     se non diventa cliente;
   - il primo contatto è di persona o al telefono, dopo aver controllato
     il Registro pubblico delle opposizioni.
   ========================================================= */

/* Settori pronti: nome per il CRM e filtri OpenStreetMap */
export const SETTORI = {
  bnb: { label: "B&B e case vacanza", filtri: ['["tourism"="guest_house"]', '["tourism"="apartment"]'] },
  hotel: { label: "Hotel", filtri: ['["tourism"="hotel"]'] },
  agriturismo: { label: "Agriturismi", filtri: ['["tourism"="chalet"]', '["agritourism"="yes"]'] },
  ristorante: { label: "Ristoranti", filtri: ['["amenity"="restaurant"]'] },
  pizzeria: { label: "Pizzerie", filtri: ['["amenity"~"^(restaurant|fast_food)$"]["cuisine"~"pizza"]'] },
  bar: { label: "Bar e caffè", filtri: ['["amenity"~"^(cafe|bar|pub)$"]'] },
  gelateria: { label: "Gelaterie", filtri: ['["amenity"="ice_cream"]', '["shop"="ice_cream"]'] },
  lido: { label: "Lidi e stabilimenti", filtri: ['["leisure"="beach_resort"]'] },
  parrucchiere: { label: "Parrucchieri", filtri: ['["shop"="hairdresser"]'] },
  estetista: { label: "Centri estetici", filtri: ['["shop"="beauty"]'] },
  palestra: { label: "Palestre e studi fitness", filtri: ['["leisure"="fitness_centre"]', '["leisure"="sports_centre"]["sport"~"yoga|pilates|fitness"]'] },
  fisioterapista: { label: "Fisioterapisti", filtri: ['["healthcare"="physiotherapist"]'] },
  dentista: { label: "Dentisti", filtri: ['["amenity"="dentist"]', '["healthcare"="dentist"]'] },
  nutrizionista: { label: "Nutrizionisti e dietisti", filtri: ['["healthcare:speciality"~"nutrition|dietetics"]', '["healthcare"="nutrition_counselling"]'] },
  artigiano: { label: "Artigiani", filtri: ['["craft"]'] },
  negozio: { label: "Negozi", filtri: ['["shop"]["shop"!~"^(supermarket|convenience|vacant|kiosk)$"]["brand"!~"."]'] },
  cantina: { label: "Cantine", filtri: ['["craft"="winery"]', '["shop"="wine"]'] }
};

/* Stringa sicura dentro le virgolette della query Overpass */
const q = (s) => String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"');

export function queryOverpass({ citta, settore, tag, livello = 8, timeout = 60 }) {
  if (!citta || !String(citta).trim()) throw new Error("Manca la città (--citta).");
  let filtri;
  if (tag) {
    const m = String(tag).match(/^([\w:]+)=([\w:;-]+)$/);
    if (!m) throw new Error("Il filtro --tag va scritto come chiave=valore, per esempio shop=bakery.");
    filtri = [`["${m[1]}"="${m[2]}"]`];
  } else {
    const s = SETTORI[settore];
    if (!s) throw new Error(`Settore sconosciuto: ${settore}. Settori pronti: ${Object.keys(SETTORI).join(", ")}.`);
    filtri = s.filtri;
  }
  const lv = Number(livello);
  if (![4, 6, 7, 8, 9, 10].includes(lv)) throw new Error("--livello deve essere 8 (comune), 6 (provincia) o 4 (regione).");
  const body = filtri.map(f => `  nwr${f}["name"](area.zona);`).join("\n");
  return `[out:json][timeout:${Number(timeout)}];
area["boundary"="administrative"]["admin_level"="${lv}"]["name"="${q(String(citta).trim())}"]->.zona;
(
${body}
);
out center tags;`;
}

const pulisci = (s) => String(s ?? "").replace(/[\r\n\t]+/g, " ").replace(/\s{2,}/g, " ").trim();

function primoTelefono(t) {
  const raw = t.phone || t["contact:phone"] || t["contact:mobile"] || t.mobile || "";
  // "+39" diventa "0039": il CRM lo riconosce e Excel non lo scambia per una formula
  return pulisci(String(raw).split(";")[0]).replace(/^\+/, "00");
}

function sitoWeb(t) {
  const raw = t.website || t["contact:website"] || t.url || "";
  return pulisci(String(raw).split(";")[0]);
}

function social(t) {
  return pulisci(t["contact:facebook"] || t.facebook || t["contact:instagram"] || t.instagram || "");
}

/* Un elemento di OpenStreetMap diventa un'attività. Nessuna email, di proposito. */
export function daElemento(el) {
  const t = el.tags || {};
  const via = [t["addr:street"], t["addr:housenumber"]].filter(Boolean).join(" ");
  return {
    osm: `https://www.openstreetmap.org/${el.type}/${el.id}`,
    nome: pulisci(t.name),
    telefono: primoTelefono(t),
    sito: sitoWeb(t),
    social: social(t),
    indirizzo: pulisci(via),
    citta: pulisci(t["addr:city"]),
    cap: pulisci(t["addr:postcode"]),
    provincia: pulisci(t["addr:province"]).slice(0, 2).toUpperCase(),
    lat: el.center ? el.center.lat : el.lat,
    lon: el.center ? el.center.lon : el.lon
  };
}

export function deduplica(attivita) {
  const visti = new Set();
  return attivita.filter(a => {
    if (!a.nome) return false;
    const k = `${a.nome.toLowerCase()}|${(a.indirizzo || a.telefono || a.sito || "").toLowerCase()}`;
    if (visti.has(k)) return false;
    visti.add(k);
    return true;
  });
}

const SOCIAL = /(^|\.)(facebook\.com|fb\.com|instagram\.com|linktr\.ee|tiktok\.com|business\.site)$/i;
export function soloSocial(url) {
  try { return SOCIAL.test(new URL(/^https?:\/\//i.test(url) ? url : `https://${url}`).hostname); } catch (e) { return false; }
}

/* Etichetta per il CRM e ordine nella lista: chi ha più bisogno di un sito viene prima */
export function priorita(a) {
  if (a.stato === "senza_sito" || a.stato === "solo_social" || a.stato === "non_raggiungibile") return "alta";
  if (a.stato === "analizzato") return a.punteggio < 50 ? "alta" : a.punteggio < 75 ? "media" : "bassa";
  return "media";
}

const STATO_TESTO = {
  senza_sito: "Nessun sito su OpenStreetMap",
  solo_social: "Solo pagina social, nessun sito",
  non_raggiungibile: "Il sito non si apre",
  analizzato: "Sito analizzato",
  non_analizzato: "Sito non analizzato"
};

/* Nomi brevi dei problemi, per la nota nel CRM */
export const PROBLEMI = {
  https: "niente HTTPS", redirect_https: "versione http non reindirizzata", contenuti_misti: "contenuti non protetti",
  viewport: "non adatto al telefono", zoom: "zoom bloccato", titolo: "titolo per Google", descrizione: "descrizione per Google",
  h1: "titolo principale", alt: "immagini senza descrizione", lingua: "lingua non indicata", dati_strutturati: "scheda attività per Google",
  sitemap: "sitemap", indicizzazione: "nascosto a Google (noindex)", social: "anteprima social", risposta: "server lento",
  peso: "pagina pesante", compressione: "nessuna compressione", immagini_lazy: "immagini tutte caricate subito",
  telefono_cliccabile: "telefono non cliccabile", scrivere: "nessun modulo o email", privacy: "manca la privacy",
  aggiornato: "copyright vecchio", partita_iva: "partita IVA non indicata"
};

export function problemiPrincipali(checks, n = 5) {
  return (checks || [])
    .filter(c => c.status !== "ok")
    .sort((a, b) => (b.weight - b.earned) - (a.weight - a.earned))
    .slice(0, n)
    .map(c => PROBLEMI[c.id] || c.id);
}

export function nota(a, oggi) {
  const parti = [`Fonte: OpenStreetMap (© contributori OpenStreetMap, licenza ODbL), ${oggi}. ${a.osm}`];
  if (a.stato === "analizzato") parti.push(`Sito: ${a.punteggio}/100${a.problemi.length ? ` (${a.problemi.join(", ")})` : ""}.`);
  else parti.push(`${STATO_TESTO[a.stato]}${a.social ? `: ${a.social}` : ""}.`);
  parti.push("Primo contatto di persona o al telefono, dopo aver controllato il Registro pubblico delle opposizioni. Niente email o WhatsApp non richiesti.");
  parti.push("Se dice no: etichetta Non disturbare. Se non diventa cliente, cancellare entro 12 mesi da questa data.");
  return parti.join(" ");
}

export const COLONNE = ["Nome azienda", "Settore", "Telefono", "Sito web", "Indirizzo", "Città", "CAP", "Provincia", "Etichette", "Note", "Priorità", "Punteggio sito"];

export function righe(attivita, { settoreLabel, oggi, cittaDefault }) {
  const ordine = { alta: 0, media: 1, bassa: 2 };
  return attivita
    .map(a => ({ ...a, prio: priorita(a) }))
    .sort((x, y) => ordine[x.prio] - ordine[y.prio] || (x.punteggio ?? -1) - (y.punteggio ?? -1) || x.nome.localeCompare(y.nome, "it"))
    .map(a => [
      a.nome, settoreLabel, a.telefono, a.sito || a.social, a.indirizzo, a.citta || cittaDefault, a.cap, a.provincia,
      ["Prospezione", "Da contattare", settoreLabel, `Priorità ${a.prio}`].join(", "),
      nota(a, oggi), a.prio, a.stato === "analizzato" ? String(a.punteggio) : ""
    ]);
}

/* CSV con punto e virgola e BOM: si apre bene in Excel italiano e il CRM lo riconosce */
export function csv(intestazioni, dati) {
  const cella = (v) => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;   // niente formule eseguite all'apertura in Excel
    return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return "﻿" + [intestazioni, ...dati].map(r => r.map(cella).join(";")).join("\r\n") + "\r\n";
}

/* Piccolo gestore di code: al massimo n analisi insieme */
export async function inParallelo(items, n, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; out[k] = await fn(items[k], k); }
  }));
  return out;
}
