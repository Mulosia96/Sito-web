/* =========================================================
   Richiesta di bozza gratuita dopo l'analisi: POST /api/richiesta
   Manda la richiesta al CRM (POST /api/v1/leads) se nelle variabili di
   Netlify ci sono CRM_URL e CRM_SITE_KEY. Senza CRM risponde lo stesso "ok":
   la richiesta arriva comunque a Simone per email con i moduli di Netlify
   (il browser la manda anche lì, modulo "bozza").
   La chiave del CRM resta qui, mai nel browser.
   ========================================================= */

export const config = { path: "/api/richiesta" };

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status,
  headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }
});

const testo = (v, max = 200) => String(v ?? "").replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/** Controlla e pulisce i dati del modulo. Restituisce { errore } oppure { lead } pronto per il CRM. */
export function preparaRichiesta(b) {
  if (!b || typeof b !== "object") return { errore: "dati" };
  if (testo(b["bot-field"])) return { errore: "spam" };
  const email = testo(b.email, 200).toLowerCase();
  if (!EMAIL.test(email)) return { errore: "email" };
  const nome = testo(b.nome, 120);
  if (!nome) return { errore: "nome" };
  if (b.privacy !== true && b.privacy !== "si") return { errore: "privacy" };
  const num = (v) => Number.isFinite(Number(v)) && v !== "" && v !== null ? Math.max(0, Math.min(100, Math.round(Number(v)))) : null;
  const problemi = Array.isArray(b.problemi) ? b.problemi.slice(0, 6).map(p => testo(p, 120)).filter(Boolean) : [];
  return {
    lead: {
      name: nome,
      email,
      phone: testo(b.telefono, 40) || undefined,
      company: testo(b.attivita, 160) || undefined,
      website: testo(b.sito, 300) || undefined,
      siteScore: num(b.punteggio),
      presenceScore: num(b.presenza),
      problems: problemi,
      referralCode: testo(b.ref, 40).toUpperCase() || undefined,
      source: testo(b.origine, 80) || "analisi",
      consents: { email_marketing: b.marketing === true || b.marketing === "si" },
      consentText: "Voglio ricevere consigli e novità via email da Simone Mulonia (posso cancellarmi quando voglio)",
      requestText: "Richiesta di bozza gratuita dopo l'analisi del sito"
    }
  };
}

export async function inviaAlCrm(lead, { url = process.env.CRM_URL, key = process.env.CRM_SITE_KEY, fetchImpl = fetch } = {}) {
  if (!url || !key) return { crm: false };
  const res = await fetchImpl(new URL("/api/v1/leads", url), {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
    body: JSON.stringify(lead),
    signal: AbortSignal.timeout(8000)
  });
  return { crm: res.ok };
}

export default async (req) => {
  if (req.method !== "POST") return json({ error: "metodo" }, 405);
  let body;
  try { body = await req.json(); } catch (e) { return json({ error: "dati" }, 400); }
  const r = preparaRichiesta(body);
  if (r.errore === "spam") return json({ ok: true });
  if (r.errore) return json({ error: r.errore }, 400);
  try {
    const out = await inviaAlCrm(r.lead);
    return json({ ok: true, ...out });
  } catch (e) {
    // Il CRM non risponde: la richiesta è comunque arrivata per email con il modulo di Netlify
    return json({ ok: true, crm: false });
  }
};
