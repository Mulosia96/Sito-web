#!/usr/bin/env node
/* =========================================================
   Prospezione: trova attività in una città, valuta il loro sito
   e salva un file da importare nel CRM (Importa → Aziende).

   Esempi:
     npm run prospezione -- --citta "Reggio Calabria" --settore bnb
     npm run prospezione -- --citta Vasto --settore ristorante --max 40
     npm run prospezione -- --citta Milano --settore nutrizionista --senza-analisi
     npm run prospezione -- --citta Scilla --tag tourism=guest_house

   Guida completa: strumenti/prospezione/LEGGIMI.md
   ========================================================= */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { SETTORI, queryOverpass, daElemento, deduplica, soloSocial, problemiPrincipali, righe, csv, COLONNE, inParallelo } from "./lib.mjs";
import { analisiCompleta } from "../../netlify/functions/analizza.mjs";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const OVERPASS = process.env.OVERPASS_URL || "https://overpass-api.de/api/interpreter";
const UA = "Prospezione/1.0 (strumento personale; +https://simonemulonia.netlify.app/)";

export function leggiArgomenti(argv) {
  const a = { max: 60, livello: 8, parallelo: 3, analisi: true };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i], v = argv[i + 1];
    if (k === "--citta") { a.citta = v; i++; }
    else if (k === "--settore") { a.settore = v; i++; }
    else if (k === "--tag") { a.tag = v; i++; }
    else if (k === "--max") { a.max = Math.max(1, Math.min(500, Number(v) || 60)); i++; }
    else if (k === "--livello") { a.livello = Number(v); i++; }
    else if (k === "--uscita") { a.uscita = v; i++; }
    else if (k === "--senza-analisi") a.analisi = false;
    else if (k === "--aiuto" || k === "--help" || k === "-h") a.aiuto = true;
    else throw new Error(`Opzione sconosciuta: ${k}`);
  }
  return a;
}

const AIUTO = `Prospezione: trova attività su OpenStreetMap e valuta il loro sito.

  --citta "Nome"      comune da cercare (obbligatorio), scritto come su OpenStreetMap
  --settore nome      uno tra: ${Object.keys(SETTORI).join(", ")}
  --tag chiave=valore filtro OpenStreetMap libero, al posto di --settore (es. shop=bakery)
  --max 60            quante attività al massimo (fino a 500)
  --livello 8         8 = comune, 6 = provincia, 4 = regione
  --senza-analisi     non apre i siti, solo l'elenco
  --uscita file.csv   dove salvare (di solito strumenti/prospezione/risultati/)
`;

export async function cercaAttivita(args, { fetchImpl = fetch } = {}) {
  const query = queryOverpass(args);
  const res = await fetchImpl(OVERPASS, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": UA },
    body: new URLSearchParams({ data: query }).toString()
  });
  if (res.status === 429 || res.status === 504) throw new Error("OpenStreetMap (Overpass) è occupato: riprova tra qualche minuto.");
  if (!res.ok) throw new Error(`OpenStreetMap (Overpass) ha risposto con errore ${res.status}.`);
  const data = await res.json();
  if (data.remark && /error|timed out/i.test(data.remark)) throw new Error(`OpenStreetMap: ${data.remark}`);
  return deduplica((data.elements || []).map(daElemento));
}

export async function valuta(a) {
  if (!a.sito) return { ...a, stato: a.social ? "solo_social" : "senza_sito" };
  if (soloSocial(a.sito)) return { ...a, stato: "solo_social", social: a.social || a.sito, sito: "" };
  try {
    const r = await analisiCompleta(a.sito);
    return { ...a, stato: "analizzato", punteggio: r.score.total, problemi: problemiPrincipali(r.checks) };
  } catch (e) {
    if (e.code === "social") return { ...a, stato: "solo_social", social: a.sito, sito: "" };
    if (e.code === "bloccato" || e.code === "url_non_valido") return { ...a, stato: "non_analizzato" };
    return { ...a, stato: "non_raggiungibile" };
  }
}

const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function esegui(args, { log = console.log, fetchImpl = fetch, oggi = new Date().toISOString().slice(0, 10) } = {}) {
  const settoreLabel = args.tag ? args.tag : SETTORI[args.settore] ? SETTORI[args.settore].label : args.settore;
  log(`Cerco ${settoreLabel} a ${args.citta} su OpenStreetMap…`);
  let attivita = await cercaAttivita(args, { fetchImpl });
  if (!attivita.length) {
    log("Nessuna attività trovata. Controlla che il nome della città sia scritto come su OpenStreetMap, o prova --livello 6 (provincia).");
    return { file: null, attivita: [] };
  }
  if (attivita.length > args.max) { log(`Trovate ${attivita.length}, tengo le prime ${args.max} (cambia con --max).`); attivita = attivita.slice(0, args.max); }
  else log(`Trovate ${attivita.length} attività.`);

  if (args.analisi) {
    const conSito = attivita.filter(a => a.sito && !soloSocial(a.sito)).length;
    log(`Analizzo ${conSito} siti (qualche secondo ciascuno)…`);
    let fatti = 0;
    attivita = await inParallelo(attivita, args.parallelo, async (a) => {
      const r = await valuta(a);
      if (a.sito && !soloSocial(a.sito)) { fatti++; if (fatti % 5 === 0 || fatti === conSito) log(`  ${fatti}/${conSito}`); }
      return r;
    });
  } else {
    attivita = attivita.map(a => ({ ...a, stato: a.sito ? (soloSocial(a.sito) ? "solo_social" : "non_analizzato") : (a.social ? "solo_social" : "senza_sito") }));
  }

  const dati = righe(attivita, { settoreLabel, oggi, cittaDefault: args.citta });
  const file = args.uscita || path.join(QUI, "risultati", `${oggi}-${slug(args.tag || args.settore)}-${slug(args.citta)}.csv`);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, csv(COLONNE, dati));

  const conta = (p) => dati.filter(r => r[10] === p).length;
  log(`\nFatto: ${dati.length} attività. Priorità alta ${conta("alta")}, media ${conta("media")}, bassa ${conta("bassa")}.`);
  log(`File: ${file}`);
  log("Nel CRM: Importa → Aziende → scegli il file. Le colonne si collegano da sole.");
  log("Ricorda: primo contatto di persona o al telefono, dopo aver controllato il Registro pubblico delle opposizioni.");
  return { file, attivita };
}

// Avvio da riga di comando
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let args;
  try { args = leggiArgomenti(process.argv.slice(2)); } catch (e) { console.error(e.message + "\n\n" + AIUTO); process.exit(1); }
  if (args.aiuto || !args.citta || (!args.settore && !args.tag)) { console.log(AIUTO); process.exit(args.aiuto ? 0 : 1); }
  esegui(args).catch(e => { console.error(`Errore: ${e.message}`); process.exit(1); });
}
