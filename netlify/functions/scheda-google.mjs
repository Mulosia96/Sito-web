/* =========================================================
   Scheda Google di un'attività: /api/scheda-google?q=Pizzeria Da Mario Milano
   Cerca l'attività con Google Places API (nuova) e risponde con i dati
   utili per i controlli "Social e Google" (voto, recensioni, orari, foto, sito).
   - La chiave sta solo nelle variabili di Netlify (GOOGLE_PLACES_API_KEY),
     mai nel browser. Senza chiave risponde 503 "non_configurato" e la pagina
     salta questa parte.
   - Non salva niente: né la ricerca, né la risposta, né l'IP.
   - Il tetto vero dei costi è la quota giornaliera impostata nella Google
     Cloud Console (vedi netlify/LEGGIMI.md): qui c'è solo un freno per IP.
   ========================================================= */
import { riassumiScheda } from "../../sito/assets/presenza.mjs";

export const config = { path: "/api/scheda-google" };

const ENDPOINT = "https://places.googleapis.com/v1/places:searchText";
const CAMPI = [
  "places.displayName", "places.formattedAddress", "places.rating", "places.userRatingCount",
  "places.websiteUri", "places.nationalPhoneNumber", "places.regularOpeningHours",
  "places.photos", "places.businessStatus", "places.googleMapsUri"
].join(",");

const visite = new Map();
function troppe(ip) {
  const now = Date.now();
  const list = (visite.get(ip) || []).filter(t => now - t < 60_000);
  list.push(now);
  visite.set(ip, list);
  if (visite.size > 5000) visite.clear();
  return list.length > 4;
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
});

/** Pulisce la ricerca scritta dal visitatore: solo testo, al massimo 120 caratteri. */
export function pulisciRicerca(q) {
  const s = String(q || "").replace(/[\u0000-\u001f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
  return s.length >= 3 ? s : null;
}

export async function cercaScheda(q, { key = process.env.GOOGLE_PLACES_API_KEY, fetchImpl = fetch } = {}) {
  if (!key) return { error: "non_configurato" };
  const res = await fetchImpl(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key, "X-Goog-FieldMask": CAMPI },
    body: JSON.stringify({ textQuery: q, languageCode: "it", regionCode: "IT", pageSize: 1 }),
    signal: AbortSignal.timeout(8000)
  });
  if (res.status === 429) return { error: "quota" };
  if (!res.ok) return { error: "servizio" };
  const data = await res.json();
  const place = (data.places || [])[0];
  return { scheda: riassumiScheda(place) };
}

export default async (req, context) => {
  if (req.method !== "GET") return json({ error: "metodo" }, 405);
  const q = pulisciRicerca(new URL(req.url).searchParams.get("q"));
  if (!q) return json({ error: "ricerca" }, 400);
  if (!process.env.GOOGLE_PLACES_API_KEY) return json({ error: "non_configurato" }, 503);
  const ip = (context && context.ip) || req.headers.get("x-nf-client-connection-ip") || "?";
  if (troppe(ip)) return json({ error: "troppe_richieste" }, 429);
  try {
    const r = await cercaScheda(q);
    if (r.error) return json(r, r.error === "quota" ? 429 : 502);
    return json(r);
  } catch (e) {
    return json({ error: "servizio" }, 502);
  }
};
