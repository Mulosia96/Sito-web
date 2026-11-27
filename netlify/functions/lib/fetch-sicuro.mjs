/* =========================================================
   Scarica una pagina di un sito qualsiasi in modo sicuro.
   - Solo http e https, porte 80 e 443, niente utente e password nell'indirizzo.
   - Ogni collegamento controlla l'indirizzo IP nel momento in cui si collega:
     niente reti private, niente localhost, niente servizi interni del cloud.
   - Redirect seguiti a mano, al massimo 5, ognuno ricontrollato.
   - Tempo massimo e dimensione massima della risposta.
   ========================================================= */
import http from "node:http";
import https from "node:https";
import dns from "node:dns";
import net from "node:net";
import zlib from "node:zlib";

export class ErroreAnalisi extends Error {
  constructor(code, message) { super(message || code); this.code = code; }
}

const UA = "Mozilla/5.0 (compatible; AnalisiSito/1.0; +https://simonemulonia.netlify.app/analisi.html)";

/* ---------- Indirizzi IP pubblici ---------- */
function v4ToInt(ip) { return ip.split(".").reduce((n, p) => (n << 8) + Number(p), 0) >>> 0; }
const V4_BLOCKED = [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.0.2.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15],
  ["198.51.100.0", 24], ["203.0.113.0", 24], ["224.0.0.0", 4], ["240.0.0.0", 4]
].map(([base, bits]) => [v4ToInt(base), bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0]);

function isPublicV4(ip) {
  const n = v4ToInt(ip);
  return !V4_BLOCKED.some(([base, mask]) => ((n & mask) >>> 0) === base);
}

function expandV6(ip) {
  let s = ip.toLowerCase().split("%")[0];
  // Un IPv4 in coda (::ffff:1.2.3.4) diventa due gruppi esadecimali
  const m = s.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (m) {
    const n = v4ToInt(m[1]);
    s = s.slice(0, -m[1].length) + ((n >>> 16).toString(16)) + ":" + ((n & 0xffff).toString(16));
  }
  const [head, tail] = s.split("::");
  const h = head ? head.split(":") : [];
  const t = tail !== undefined ? (tail ? tail.split(":") : []) : [];
  const fill = tail !== undefined ? Array(8 - h.length - t.length).fill("0") : [];
  return [...h, ...fill, ...t].map(x => parseInt(x || "0", 16));
}

function isPublicV6(ip) {
  const g = expandV6(ip);
  if (g.length !== 8 || g.some(Number.isNaN)) return false;
  if (g.every(x => x === 0)) return false;                                   // ::
  if (g.slice(0, 7).every(x => x === 0) && g[7] === 1) return false;         // ::1
  const v4 = `${g[6] >> 8}.${g[6] & 255}.${g[7] >> 8}.${g[7] & 255}`;
  if (g.slice(0, 5).every(x => x === 0) && g[5] === 0xffff) return isPublicV4(v4); // ::ffff:a.b.c.d
  if (g.slice(0, 6).every(x => x === 0)) return isPublicV4(v4);              // ::a.b.c.d (vecchio formato)
  if (g[0] === 0x64 && g[1] === 0xff9b) return isPublicV4(v4);               // 64:ff9b::/96 (NAT64)
  if ((g[0] & 0xfe00) === 0xfc00) return false;                              // fc00::/7 privati
  if ((g[0] & 0xffc0) === 0xfe80) return false;                              // fe80::/10 link-local
  if ((g[0] & 0xff00) === 0xff00) return false;                              // ff00::/8 multicast
  if (g[0] === 0x2001 && g[1] === 0x0db8) return false;                      // documentazione
  if (g[0] === 0x2002) return isPublicV4(`${g[1] >> 8}.${g[1] & 255}.${g[2] >> 8}.${g[2] & 255}`); // 6to4
  return true;
}

export function isPublicIp(ip) {
  const v = net.isIP(ip);
  if (v === 4) return isPublicV4(ip);
  if (v === 6) return isPublicV6(ip);
  return false;
}

/* ---------- Indirizzo scritto dal visitatore ---------- */
export function normalizzaUrl(input) {
  let s = String(input || "").trim();
  if (!s || s.length > 2000) throw new ErroreAnalisi("url_non_valido");
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(s)) s = "https://" + s;
  let u;
  try { u = new URL(s); } catch (e) { throw new ErroreAnalisi("url_non_valido"); }
  controllaUrl(u);
  u.hash = "";
  return u;
}

/* Solo per le prove automatiche: porte e risoluzione dei nomi sostituibili */
export const _test = { porte: new Set(["", "80", "443"]), lookup: null };

export function controllaUrl(u) {
  if (u.protocol !== "http:" && u.protocol !== "https:") throw new ErroreAnalisi("url_non_valido");
  if (u.username || u.password) throw new ErroreAnalisi("url_non_valido");
  if (!_test.porte.has(u.port)) throw new ErroreAnalisi("bloccato");
  const host = u.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host) throw new ErroreAnalisi("url_non_valido");
  if (net.isIP(host)) { if (!isPublicIp(host)) throw new ErroreAnalisi("bloccato"); return; }
  if (!host.includes(".")) throw new ErroreAnalisi("url_non_valido");
  if (host === "localhost" || /\.(localhost|local|internal|lan|home|intranet|corp)$/.test(host)) throw new ErroreAnalisi("bloccato");
}

/* Risolve il nome e accetta solo indirizzi pubblici: usato da ogni collegamento */
export function lookupSicuro(hostname, options, callback) {
  if (typeof options === "function") { callback = options; options = {}; }
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) return callback(err);
    if (!addresses.length) return callback(new ErroreAnalisi("irraggiungibile"));
    if (addresses.some(a => !isPublicIp(a.address))) return callback(new ErroreAnalisi("bloccato"));
    if (options && options.all) return callback(null, addresses);
    const first = (options && options.family) ? addresses.find(a => a.family === options.family) || addresses[0] : addresses[0];
    callback(null, first.address, first.family);
  });
}

/* ---------- Una singola richiesta, senza seguire i redirect ---------- */
function richiesta(u, { method = "GET", timeoutMs = 7000, maxBytes = 2_000_000, lookup = _test.lookup || lookupSicuro } = {}) {
  return new Promise((resolve, reject) => {
    const lib = u.protocol === "https:" ? https : http;
    const t0 = Date.now();
    let finito = false;
    const fine = (fn, v) => { if (!finito) { finito = true; clearTimeout(timer); fn(v); } };
    const req = lib.request(u, {
      method,
      lookup,
      headers: { "User-Agent": UA, "Accept": "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "Accept-Encoding": "gzip, deflate, br", "Accept-Language": "it-IT,it;q=0.9,en;q=0.6" }
    }, (res) => {
      const ms = Date.now() - t0;
      const headers = res.headers;
      if (method === "HEAD" || (res.statusCode >= 300 && res.statusCode < 400)) {
        res.resume();
        return fine(resolve, { status: res.statusCode, headers, body: "", bytes: 0, ms, truncated: false });
      }
      const enc = String(headers["content-encoding"] || "").toLowerCase().trim();
      let stream = res;
      if (enc === "gzip" || enc === "x-gzip") stream = res.pipe(zlib.createGunzip());
      else if (enc === "deflate") stream = res.pipe(zlib.createInflate());
      else if (enc === "br") stream = res.pipe(zlib.createBrotliDecompress());
      const chunks = []; let bytes = 0, truncated = false;
      stream.on("data", (c) => {
        if (truncated) return;
        bytes += c.length;
        if (bytes > maxBytes) { truncated = true; chunks.push(c.subarray(0, c.length - (bytes - maxBytes))); bytes = maxBytes; res.destroy(); stream.emit("end"); return; }
        chunks.push(c);
      });
      stream.on("end", () => {
        const buf = Buffer.concat(chunks);
        const charset = (String(headers["content-type"] || "").match(/charset=([\w-]+)/i) || [])[1];
        const body = /^(iso-8859-1|latin1|windows-1252)$/i.test(charset || "") ? buf.toString("latin1") : buf.toString("utf8");
        fine(resolve, { status: res.statusCode, headers, body, bytes: buf.length, ms, totalMs: Date.now() - t0, truncated });
      });
      stream.on("error", (e) => fine(reject, new ErroreAnalisi("irraggiungibile", e.message)));
    });
    const timer = setTimeout(() => { req.destroy(); fine(reject, new ErroreAnalisi("timeout")); }, timeoutMs);
    req.on("error", (e) => {
      if (e instanceof ErroreAnalisi) return fine(reject, e);
      if (/CERT|SSL|TLS|self.signed|altname/i.test(e.code || e.message)) return fine(reject, new ErroreAnalisi("certificato", e.message));
      fine(reject, new ErroreAnalisi("irraggiungibile", e.message));
    });
    req.end();
  });
}

/* ---------- Richiesta che segue i redirect, ricontrollando ogni tappa ---------- */
export async function scarica(url, opts = {}) {
  let u = url instanceof URL ? url : normalizzaUrl(url);
  const redirects = [];
  const t0 = Date.now();
  for (let i = 0; i <= 5; i++) {
    const res = await richiesta(u, opts);
    if (res.status >= 300 && res.status < 400 && res.headers.location) {
      if (i === 5) throw new ErroreAnalisi("troppi_redirect");
      let next;
      try { next = new URL(res.headers.location, u); } catch (e) { throw new ErroreAnalisi("irraggiungibile"); }
      controllaUrl(next);
      redirects.push(next.href);
      u = next;
      continue;
    }
    return { ...res, finalUrl: u.href, redirects, elapsed: Date.now() - t0 };
  }
  throw new ErroreAnalisi("troppi_redirect");
}

/* Prima tappa soltanto: serve per sapere dove porta la versione http del sito */
export async function primaRisposta(url, opts = {}) {
  const u = url instanceof URL ? url : normalizzaUrl(url);
  return richiesta(u, { ...opts, method: "GET", maxBytes: 1 });
}
