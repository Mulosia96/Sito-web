/* =========================================================
   Server per provare il sito sul PC, compresa l'analisi gratuita dei siti.
   Avvio: npm run dev   poi apri http://localhost:8765/analisi.html
   (python -m http.server serve solo le pagine: l'analisi lì non risponde)
   ========================================================= */
import http from "node:http";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import handler from "../netlify/functions/analizza.mjs";
import scheda from "../netlify/functions/scheda-google.mjs";
import richiesta from "../netlify/functions/richiesta.mjs";

const API = { "/api/analizza": handler, "/api/scheda-google": scheda, "/api/richiesta": richiesta };

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../sito");
const PORT = Number(process.env.PORT || 8765);
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".json": "application/json", ".svg": "image/svg+xml", ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp", ".woff2": "font/woff2", ".xml": "application/xml", ".txt": "text/plain" };

http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  if (API[url.pathname]) {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const body = req.method === "POST" ? Buffer.concat(chunks) : undefined;
    const out = await API[url.pathname](new Request(url, { method: req.method, body, headers: { "Content-Type": req.headers["content-type"] || "" } }), { ip: req.socket.remoteAddress });
    res.writeHead(out.status, Object.fromEntries(out.headers));
    return res.end(await out.text());
  }
  let file = path.normalize(path.join(ROOT, decodeURIComponent(url.pathname)));
  if (!file.startsWith(ROOT)) { res.writeHead(403); return res.end(); }
  try {
    if ((await fs.stat(file)).isDirectory()) file = path.join(file, "index.html");
    const body = await fs.readFile(file);
    res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" });
    res.end(body);
  } catch (e) {
    res.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    res.end(await fs.readFile(path.join(ROOT, "404.html")).catch(() => "Pagina non trovata"));
  }
}).listen(PORT, () => console.log(`Sito in prova: http://localhost:${PORT}/analisi.html`));
