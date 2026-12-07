#!/usr/bin/env node
/* =========================================================
   Pagine per settore (e per città): le crea da settori.json.
   Uso: npm run pagine-settore
   - sito/siti-per-<settore>.html per ogni settore
   - sito/siti-per-<settore>-<città>.html per ogni città di "citta"
     (le città le scegli guardando lo Studio di mercato del CRM)
   - sito/siti-per-settore.html con l'elenco
   - la sitemap aggiornata tra i segni <!-- settori --> ... <!-- /settori -->
   Le pagine sono solo in italiano: servono a farsi trovare su Google in Italia.
   Guida: strumenti/pagine-settore/LEGGIMI.md
   ========================================================= */
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const QUI = path.dirname(fileURLToPath(import.meta.url));
const SITO = path.resolve(QUI, "../../sito");
const BASE = "https://simonemulonia.netlify.app/";

const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export const slug = (s) => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const maiuscola = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export function nomeFile(settore, citta) {
  return `siti-per-${settore.slug}${citta ? `-${slug(citta)}` : ""}.html`;
}

export function pagina(settore, citta = null) {
  const file = nomeFile(settore, citta);
  const dove = citta ? ` a ${citta}` : "";
  const titolo = `Siti web per ${settore.nome}${dove}`;
  const descr = `${maiuscola(settore.chi)}${dove}: sito, scheda Google e social che portano clienti. Analisi gratuita della tua presenza online e bozza gratis.`.slice(0, 160);
  const analisi = `analisi.html?utm_source=pagina-${settore.slug}${citta ? `-${slug(citta)}` : ""}`;
  const li = (arr) => arr.map(x => `<li>${esc(x)}</li>`).join("\n          ");
  const contatto = `contatti.html?servizio=pacchetto&messaggio=${encodeURIComponent(`Mi interessa il pacchetto sito + CRM + social per ${settore.nome}${dove}.`)}&utm_source=pagina-${settore.slug}`;
  const anche = (settore.anche || []).map(x => `<li>${esc(x)}</li>`).join("\n        ");
  const demo = [settore.esempio, ...(settore.altri || [])].map(e => `<a class="sect-demo" href="${esc(e.href)}" target="_blank" rel="noopener"><strong>${esc(e.nome)}</strong><span>${esc(e.cosa || "")}</span><em>Apri la demo</em></a>`).join("\n        ");
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titolo)} — Simone Mulonia</title>
<meta name="description" content="${esc(descr)}">
<meta name="color-scheme" content="light">
<link rel="canonical" href="${BASE}${file}">
<meta property="og:title" content="${esc(titolo)} — Simone Mulonia">
<meta property="og:description" content="${esc(descr)}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Simone Mulonia">
<meta property="og:locale" content="it_IT">
<meta property="og:url" content="${BASE}${file}">
<meta property="og:image" content="${BASE}og.jpg">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Crect width='8' height='8' fill='%235847C9'/%3E%3Cpath d='M2 2h4v1H3v1h3v2H2V5h3V4H2z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/fonts/site.css">
<link rel="stylesheet" href="assets/style.css">
<style>
  .sect-list { margin: 0; padding-left: 1.25rem; display: grid; gap: .6rem; font-size: 1.05rem; max-width: 46rem; }
  .sect-cols { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(1.5rem, 4vw, 3rem); }
  .sect-box { background: var(--shell); border: 2px solid var(--ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--ink); padding: 1.5rem; }
  .sect-box h2 { margin-top: 0; font-size: 1.5rem; }
  .sect-for { margin: 0 0 .6rem; }
  .sect-chips { list-style: none; margin: 0 0 2rem; padding: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
  .sect-chips li { border: 2px solid var(--ink); border-radius: 999px; padding: .25rem .85rem; background: #fff; font-weight: 600; font-size: .95rem; }
  .sect-demos { display: grid; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); gap: 1rem; }
  .sect-demo { display: grid; gap: .35rem; text-decoration: none; color: var(--ink); background: var(--shell); border: 2px solid var(--ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--ink); padding: 1.25rem 1.4rem; transition: transform .15s, box-shadow .15s; }
  .sect-demo:hover { transform: translate(-2px, -2px); box-shadow: 8px 8px 0 var(--ink); }
  .sect-demo strong { font-size: 1.35rem; }
  .sect-demo em { font-style: normal; font-weight: 800; text-decoration: underline; }
  .sect-pack { display: grid; grid-template-columns: 1fr 1fr; gap: clamp(1.5rem, 4vw, 3rem); align-items: start; background: var(--shell); border: 2px solid var(--ink); border-radius: 18px; box-shadow: 6px 6px 0 var(--ink); padding: clamp(1.25rem, 3vw, 2rem); }
  .sect-pack h2 { margin-top: 0; }
  .sect-note { font-weight: 700; }
  .sect-ticks { list-style: none; padding: 0; }
  .sect-ticks li { padding-left: 1.6rem; position: relative; }
  .sect-ticks li::before { content: "✓"; position: absolute; left: 0; font-weight: 900; }
  @media (max-width: 800px) { .sect-cols, .sect-pack { grid-template-columns: 1fr; } }
</style>
</head>
<body>
<!-- Pagina creata da strumenti/pagine-settore/genera.mjs: le modifiche vanno in settori.json -->
<main>
  <section class="page-hero" style="--c: var(--a)">
    <div class="wrap ph-grid">
      <span class="face big" aria-hidden="true">A</span>
      <div>
        <h1>${esc(titolo)}</h1>
        <p class="intro">${esc(settore.intro)}</p>
      </div>
      <div class="ph-price">
        <span class="free">Analisi gratuita</span>
        <span class="launch">Bozza gratis, prezzi di lancio</span>
        <a class="btn btn-primary" href="${analisi}">Analizza gratis sito, social e Google</a>
        <a class="ph-check" href="${contatto}">Oppure chiedi il pacchetto</a>
      </div>
    </div>
  </section>

  <section class="band band-white" style="--c: var(--a)">
    <div class="wrap">
      ${anche ? `<p class="sect-for"><strong>Per chi è:</strong></p>
      <ul class="sect-chips">
        ${anche}
      </ul>` : ""}
      <div class="sect-cols">
        <div class="sect-box">
          <h2>Il problema, di solito</h2>
          <ul class="sect-list">
            ${li(settore.problemi)}
          </ul>
        </div>
        <div class="sect-box">
          <h2>Cosa ti preparo</h2>
          <ul class="sect-list">
            ${li(settore.cosa)}
          </ul>
        </div>
      </div>
    </div>
  </section>

  <section class="band band-clear" id="demo">
    <div class="wrap">
      <div class="section-head">
        <h2>Guarda un esempio.</h2>
        <p>Siti completi, da provare come farebbe un tuo cliente, anche dal telefono. Attività di fantasia, funzioni vere.</p>
      </div>
      <div class="sect-demos">
        ${demo}
      </div>
    </div>
  </section>

  ${settore.pacchetto ? `<section class="band band-white" id="pacchetto" style="--c: var(--a)">
    <div class="wrap">
      <div class="sect-pack">
        <div>
          <h2>Il pacchetto per ${esc(settore.nome)}.</h2>
          <p>Sito, scheda Google, CRM e social insieme, con un canone mensile chiaro e una sola persona a cui chiedere. Lo avviamo una volta, poi lo seguo io ogni mese.</p>
          <p class="sect-note">Preventivo gratuito. Prezzi di lancio per i primi clienti.</p>
          <a class="btn btn-primary" href="${contatto}">Chiedi il preventivo del pacchetto</a>
        </div>
        <ul class="sect-list sect-ticks">
          ${li(settore.pacchetto)}${settore.suite ? `
          <li data-suite hidden>${esc(settore.suite)}</li>` : ""}
        </ul>
      </div>
    </div>
  </section>` : ""}

  <section class="band band-clear">
    <div class="wrap">
      <div class="section-head">
        <h2>Come funziona.</h2>
        <p>Tre passi, e paghi solo se la bozza ti piace.</p>
      </div>
      <ol class="sect-list">
        <li><strong>Analisi gratuita.</strong> Scrivi il tuo sito o il nome dell'attività: in pochi secondi vedi cosa funziona e cosa no, su sito, social e Google.</li>
        <li><strong>Bozza gratis.</strong> Ti preparo una bozza con il tuo nome e le tue foto, da vedere prima di decidere.</li>
        <li><strong>Online.</strong> Se ti piace, la completo e la metto online, con la scheda Google sistemata. Poi, con il pacchetto, la seguo io ogni mese.</li>
      </ol>
    </div>
  </section>

  <section class="band band-white">
    <div class="wrap">
      <div class="section-head"><h2>Domande frequenti.</h2></div>
      <div class="faq">
        ${settore.domande.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join("\n        ")}
      </div>
    </div>
  </section>

  <section class="band band-clear">
    <div class="wrap">
      <div class="quote-band" style="--c: var(--a)">
        <div>
          <h2>Vediamo come sei messo?</h2>
          <p>L'analisi è gratuita e non serve registrarsi. Se vuoi, alla fine chiedi la bozza gratis.</p>
        </div>
        <a class="btn btn-yellow" href="${analisi}">Fai l'analisi gratuita</a>
      </div>
    </div>
  </section>
</main>


<script src="config.js"></script>
<script src="assets/site.js"></script>
<script>
Site.page({ id: "settori", title: { it: ${JSON.stringify(`${titolo} — Simone Mulonia`)}, en: ${JSON.stringify(`${titolo} — Simone Mulonia`)} } });
// La suite Studio compare nel pacchetto solo quando è in vendita (config.js, suite.disponibile)
if (window.CONFIG && CONFIG.suite && CONFIG.suite.disponibile) document.querySelectorAll("[data-suite]").forEach(el => el.hidden = false);
</script>
</body>
</html>
`;
}

export function indice(dati) {
  const voci = dati.settori.map(s => {
    const citta = (dati.citta || []).map(c => `<a href="${nomeFile(s, c)}">${esc(c)}</a>`).join(" · ");
    return `<li><a href="${nomeFile(s)}"><strong>${esc(s.breve || maiuscola(s.nome))}</strong></a><br><span>${esc(maiuscola(s.chi))}.</span>${citta ? `<br><small>${citta}</small>` : ""}</li>`;
  }).join("\n          ");
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Siti web per settore — Simone Mulonia</title>
<meta name="description" content="Sito, scheda Google, CRM e social pensati per il tuo settore: ospitalità, ristorazione, attività locali e professionisti.">
<meta name="color-scheme" content="light">
<link rel="canonical" href="${BASE}siti-per-settore.html">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 8 8' shape-rendering='crispEdges'%3E%3Crect width='8' height='8' fill='%235847C9'/%3E%3Cpath d='M2 2h4v1H3v1h3v2H2V5h3V4H2z' fill='%23fff'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/fonts/site.css">
<link rel="stylesheet" href="assets/style.css">
<style>.sect-index { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(18rem, 1fr)); gap: 1rem; } .sect-index li { background: var(--shell); border: 2px solid var(--ink); border-radius: 14px; box-shadow: 5px 5px 0 var(--ink); padding: 1.15rem 1.3rem; } .sect-index strong { font-size: 1.3rem; }</style>
</head>
<body>
<!-- Pagina creata da strumenti/pagine-settore/genera.mjs -->
<main>
  <section class="page-hero" style="--c: var(--a)">
    <div class="wrap">
      <h1>Siti web per il tuo settore</h1>
      <p class="intro">Ogni attività ha i suoi clienti e i suoi problemi. Scegli la tua e guarda cosa ti preparerei, con un sito di esempio da provare.</p>
    </div>
  </section>
  <section class="band band-white">
    <div class="wrap">
      <ul class="sect-index">
          ${voci}
      </ul>
      <p style="margin-top:1.5rem">Lavori in un altro settore? Va bene lo stesso: <a href="siti.html">guarda i siti web</a> o <a href="contatti.html?servizio=sito">scrivimi</a>.</p>
    </div>
  </section>
</main>
<script src="config.js"></script>
<script src="assets/site.js"></script>
<script>Site.page({ id: "settori", title: { it: "Siti web per settore — Simone Mulonia", en: "Websites by sector — Simone Mulonia" } });</script>
</body>
</html>
`;
}

export function sitemap(xml, files, oggi) {
  const block = `<!-- settori -->\n${files.map(f => `  <url><loc>${BASE}${f}</loc><lastmod>${oggi}</lastmod><priority>0.7</priority></url>`).join("\n")}\n  <!-- /settori -->`;
  if (/<!-- settori -->[\s\S]*?<!-- \/settori -->/.test(xml)) return xml.replace(/<!-- settori -->[\s\S]*?<!-- \/settori -->/, block);
  return xml.replace("</urlset>", `  ${block}\n</urlset>`);
}

export function redirects(testo, vecchie) {
  const righe = Object.entries(vecchie).map(([da, a]) => `/siti-per-${da}.html  /siti-per-${a}.html  301`);
  const block = `# settori (creato da strumenti/pagine-settore/genera.mjs)\n${righe.join("\n")}\n# /settori`;
  const re = /# settori \(creato[^\n]*\n[\s\S]*?# \/settori/;
  if (re.test(testo)) return testo.replace(re, block);
  return (testo ? testo.replace(/\n?$/, "\n") : "") + block + "\n";
}

async function main() {
  const dati = JSON.parse(await fs.readFile(path.join(QUI, "settori.json"), "utf8"));
  const files = ["siti-per-settore.html"];
  await fs.writeFile(path.join(SITO, "siti-per-settore.html"), indice(dati));
  for (const s of dati.settori) {
    for (const c of [null, ...(dati.citta || [])]) {
      const f = nomeFile(s, c);
      await fs.writeFile(path.join(SITO, f), pagina(s, c));
      files.push(f);
    }
  }
  // Pagine di settori tolti o uniti: si cancellano e si reindirizzano (301) alla pagina nuova
  const vecchie = dati.vecchie || {};
  for (const da of Object.keys(vecchie)) await fs.rm(path.join(SITO, `siti-per-${da}.html`), { force: true });
  const rdPath = path.join(SITO, "_redirects");
  let rd = ""; try { rd = await fs.readFile(rdPath, "utf8"); } catch {}
  await fs.writeFile(rdPath, redirects(rd, vecchie));
  const smPath = path.join(SITO, "sitemap.xml");
  const oggi = new Date().toISOString().slice(0, 10);
  await fs.writeFile(smPath, sitemap(await fs.readFile(smPath, "utf8"), files, oggi));
  console.log(`Create ${files.length} pagine e aggiornata la sitemap.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main().catch(e => { console.error(e.message); process.exit(1); });
