/* =========================================================
   Simone Mulonia — codice condiviso da tutte le pagine
   Ogni pagina chiama Site.page({ id, en, str, init, refresh }).
   ========================================================= */
(function () {
  const CONFIG = window.CONFIG || {};
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const PAGES = [
    { id: "home", href: "./" },
    { id: "siti", href: "siti.html", face: "A", c: "var(--a)" },
    { id: "social", href: "social.html", face: "R", c: "var(--purple)" },
    { id: "crm", href: "crm.html" },
    { id: "settori", href: "siti-per-settore.html" },
    // "Altri servizi": in un menu a tendina, pensati soprattutto per freelance e aziende con un sito già fatto
    { id: "landing", href: "landing.html", face: "B", c: "var(--b)", altri: true },
    { id: "bug", href: "bug.html", face: "X", c: "var(--x)", altri: true },
    { id: "automazioni", href: "automazioni.html", face: "Y", c: "var(--y)", dark: true, altri: true },
    { id: "chi-sono", href: "chi-sono.html" },
    { id: "contatti", href: "contatti.html" }
  ];
  const ACH = ["hunter", "memory", "copy", "debug", "speed", "snake", "spam", "process", "tourist", "explorer", "polyglot", "retro"];
  const ACH_ICON = { hunter: "B", memory: "M", copy: "C", debug: "D", speed: "S", snake: "~", spam: "!", process: "P", tourist: "T", explorer: "E", polyglot: "L", retro: "★" };

  /* ---------- Testi condivisi ---------- */
  const SHARED = {
    it: {
      nav: { home: "Home", siti: "Siti web", landing: "Landing page", bug: "Bug", automazioni: "Automazioni", social: "Social", crm: "CRM", settori: "Per il tuo settore", "chi-sono": "Chi sono", contatti: "Contatti" }, altri: "Altri servizi",
      navLong: { siti: "Siti web", landing: "Landing page", bug: "Correzione bug", automazioni: "Script e automazioni", social: "Gestione social" },
      sub: { types: "Per chi", process: "Il processo", demo: "Le demo", game: "Minigioco", quote: "Preventivo", form: "Scrivimi", faq: "Domande", about: "Chi sono", method: "Metodo" },
      menu: "Menu", menuClose: "Chiudi il menu", achBtn: "Obiettivi", achTitle: "Obiettivi", achMore: "Vedi il tabellone e il premio",
      langBtn: "EN", langAria: "Switch to English", unlocked: "Obiettivo sbloccato",
      privacy: "Privacy", analisi: "Analisi gratuita del sito", crm: "CRM per attività", hint: "Psst: c'è un codice segreto",
      rewardTitle: "Partita completata!", rewardIntro: "Hai sbloccato tutti gli obiettivi. Questo è il tuo premio:",
      rewardUse: "Usa il premio", rewardCopy: "Copia il codice", rewardCopied: "Copiato", rewardClose: "Chiudi",
      step: (i, n) => `Tappa ${i} di ${n}`, prev: "Indietro", next: "Avanti", quote: "Richiedi un preventivo", restart: "Ricomincia",
      dev: { label: "Dispositivo", desktop: "Computer", phone: "Telefono" }, newTab: "Apri in una nuova scheda", loading: "Caricamento della demo…",
      ach: {
        hunter: ["Cacciatore di bug", "Home: schiaccia a mano tutti i bug della pagina"],
        memory: ["Memoria di ferro", "Siti web: completa il memory"],
        copy: ["Copywriter", "Landing page: almeno 4 risposte giuste nella sfida A/B"],
        debug: ["Debugger", "Bug: trova almeno 4 righe sbagliate su 5"],
        speed: ["Mano svelta", "Automazioni: trova tutte le email sbagliate senza errori"],
        snake: ["Serpente affamato", "Chi sono: fai almeno 10 punti a Snake"],
        spam: ["Filtro antispam", "Contatti: fai almeno 10 punti ad Acchiappa lo spam"],
        process: ["Dall'inizio alla fine", "Segui uno dei processi fino all'ultima tappa"],
        tourist: ["Turista", "Usa una delle demo dei siti"],
        explorer: ["Esploratore", "Visita tutte le pagine del menu"],
        polyglot: ["Poliglotta", "Cambia la lingua del sito"],
        retro: ["Vecchia scuola", "Trova il codice segreto: c'è un indizio in fondo alla pagina"]
      }
    },
    en: {
      nav: { home: "Home", siti: "Websites", landing: "Landing pages", bug: "Bugs", automazioni: "Automations", social: "Social", crm: "CRM", settori: "For your sector", "chi-sono": "About", contatti: "Contact" }, altri: "Other services",
      navLong: { siti: "Websites", landing: "Landing pages", bug: "Bug fixing", automazioni: "Scripts and automations", social: "Social media management" },
      sub: { types: "Who it's for", process: "The process", demo: "Demos", game: "Mini-game", quote: "Quote", form: "Write to me", faq: "Questions", about: "About", method: "Method" },
      menu: "Menu", menuClose: "Close menu", achBtn: "Achievements", achTitle: "Achievements", achMore: "See the board and the prize",
      langBtn: "IT", langAria: "Passa all'italiano", unlocked: "Achievement unlocked",
      privacy: "Privacy", analisi: "Free website check", crm: "CRM for businesses", hint: "Psst: there's a secret code",
      rewardTitle: "Game complete!", rewardIntro: "You unlocked every achievement. Here's your prize:",
      rewardUse: "Claim the prize", rewardCopy: "Copy the code", rewardCopied: "Copied", rewardClose: "Close",
      step: (i, n) => `Step ${i} of ${n}`, prev: "Back", next: "Next", quote: "Get a quote", restart: "Start over",
      dev: { label: "Device", desktop: "Desktop", phone: "Phone" }, newTab: "Open in a new tab", loading: "Loading the demo…",
      ach: {
        hunter: ["Bug hunter", "Home: squash every bug on the page by hand"],
        memory: ["Iron memory", "Websites: finish the memory game"],
        copy: ["Copywriter", "Landing pages: at least 4 right answers in the A/B challenge"],
        debug: ["Debugger", "Bugs: spot at least 4 wrong lines out of 5"],
        speed: ["Quick hands", "Automations: find every bad email with no mistakes"],
        snake: ["Hungry snake", "About: score at least 10 in Snake"],
        spam: ["Spam filter", "Contact: score at least 10 in Catch the spam"],
        process: ["Start to finish", "Follow one of the processes to the last step"],
        tourist: ["Tourist", "Use one of the website demos"],
        explorer: ["Explorer", "Visit every page in the menu"],
        polyglot: ["Polyglot", "Switch the site language"],
        retro: ["Old school", "Find the secret code: there's a hint at the bottom of the page"]
      }
    }
  };

  /* ---------- Stato ---------- */
  let lang = "it";
  let page = { id: "home", en: {}, str: { it: {}, en: {} } };
  const IT = {}, IT_PH = {}, IT_ARIA = {};
  const langListeners = [];
  const achListeners = [];
  let unlocked = new Set();
  try { unlocked = new Set(JSON.parse(store.get("achievements") || "[]").filter(id => ACH.includes(id))); } catch (e) {}

  function t(key) {
    const own = page.str[lang] && page.str[lang][key];
    return own !== undefined ? own : SHARED[lang][key];
  }
  const pick = (k) => (lang === "en" && page.en[k] !== undefined ? page.en[k] : IT[k]);

  function collect(root) {
    root.querySelectorAll("[data-i18n]").forEach(el => { if (!(el.dataset.i18n in IT)) IT[el.dataset.i18n] = el.innerHTML; });
    root.querySelectorAll("[data-i18n-ph]").forEach(el => { if (!(el.dataset.i18nPh in IT_PH)) IT_PH[el.dataset.i18nPh] = el.placeholder; });
    root.querySelectorAll("[data-i18n-aria]").forEach(el => { if (!(el.dataset.i18nAria in IT_ARIA)) IT_ARIA[el.dataset.i18nAria] = el.getAttribute("aria-label"); });
  }
  function translate(root = document) {
    root.querySelectorAll("[data-i18n]").forEach(el => { const v = pick(el.dataset.i18n); if (v !== undefined) el.innerHTML = v; });
    root.querySelectorAll("[data-i18n-ph]").forEach(el => { const k = el.dataset.i18nPh; el.placeholder = lang === "en" && page.en[k] ? page.en[k] : IT_PH[k]; });
    root.querySelectorAll("[data-i18n-aria]").forEach(el => { const k = el.dataset.i18nAria; el.setAttribute("aria-label", lang === "en" && page.en[k] ? page.en[k] : IT_ARIA[k]); });
  }

  /* ---------- Effetti ---------- */
  const COLORS = ["#22A45D", "#E5484D", "#2E6BE0", "#F2BE00", "#5847C9"];
  function burst(x, y, n = 18, colors = COLORS) {
    if (reduceMotion) return;
    for (let i = 0; i < n; i++) {
      const p = document.createElement("span");
      p.className = "confetti";
      const ang = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
      p.style.left = `${x - 4}px`; p.style.top = `${y - 4}px`;
      p.style.background = colors[i % colors.length];
      p.style.setProperty("--dx", `${Math.cos(ang) * dist}px`);
      p.style.setProperty("--dy", `${Math.sin(ang) * dist + 40}px`);
      p.style.setProperty("--rot", `${Math.round(Math.random() * 360)}deg`);
      p.style.setProperty("--t", `${.6 + Math.random() * .5}s`);
      document.body.append(p);
      setTimeout(() => p.remove(), 1300);
    }
  }
  function burstAt(el, n, colors) {
    const r = el.getBoundingClientRect();
    burst(r.left + r.width / 2, r.top + r.height / 2, n, colors);
  }
  function drawPixels(svg, rows, palette) {
    const ns = "http://www.w3.org/2000/svg";
    svg.innerHTML = "";
    rows.forEach((row, y) => [...row].forEach((ch, x) => {
      if (!palette[ch]) return;
      const r = document.createElementNS(ns, "rect");
      r.setAttribute("x", x); r.setAttribute("y", y); r.setAttribute("width", 1); r.setAttribute("height", 1);
      r.setAttribute("fill", palette[ch]);
      svg.append(r);
    }));
  }
  // Icone in pixel art 8x8: X = colore principale, Y = giallo, W = lilla
  const ICONS = {
    process: ["........", "......XX", "......X.", "....XXX.", "....X...", "..XXX...", "..X.....", "XXX....."],
    demo: ["XXXXXXXX", "X......X", "X.YY...X", "X.YYWW.X", "X......X", "XXXXXXXX", "...XX...", "..XXXX.."],
    game: ["........", ".XXXXXX.", "XX.XXYXX", "X...XXWX", "XX.XXYXX", "XXXXXXXX", "XX....XX", "........"],
    quote: ["XXXXXXXX", "XX....XX", "X.X..X.X", "X..XX..X", "X......X", "XXXXXXXX", "........", "........"],
    types: ["XXX.XXX.", "XYX.XWX.", "XXX.XXX.", "........", "XXX.XXX.", "XWX.XYX.", "XXX.XXX.", "........"],
    faq: ["..XXXX..", ".XX..XX.", ".....XX.", "....XX..", "...XX...", "...XX...", "........", "...XX..."],
    about: ["..XXXX..", "..XYYX..", "..XXXX..", "...XX...", ".XXXXXX.", "X.XXXX.X", "..X..X..", "..X..X.."],
    target: ["..XXXX..", ".X....X.", "X..XX..X", "X.XYYX.X", "X.XYYX.X", "X..XX..X", ".X....X.", "..XXXX.."],
    pencil: ["......YY", ".....XYY", "....XXX.", "...XXX..", "..XXX...", ".XXX....", "WXX.....", "WW......"],
    chart: ["........", "......Y.", "......Y.", "...X..Y.", "...X..Y.", "W..X..Y.", "W..X..Y.", "XXXXXXXX"],
    shop: ["XXXXXXXX", "XYXYXYXY", "XXXXXXXX", "X......X", "X.XX.YYX", "X.XX.YYX", "X.XX...X", "XXXXXXXX"],
    bed: ["........", "X.......", "X.YY....", "XXXXXXXX", "X......X", "XXXXXXXX", "X......X", "........"],
    heart: [".XX..XX.", "XXXXXXXX", "XXXXXXXX", "XXXXXXXX", ".XXXXXX.", "..XXXX..", "...XX...", "........"],
    cart: ["X.......", ".XXXXXXX", ".X.....X", ".XXXXXXX", ".X......", ".XXXXXX.", "..Y..Y..", "........"],
    cone: ["..XXXX..", ".XYYYYX.", ".XYYYYX.", "..XXXX..", "..XWWX..", "...WW...", "...WW...", "........"],
    people: [".XX..XX.", ".XX..XX.", "........", "XXX..XXX", "XXX..XXX", "XXX..XXX", "........", "........"],
    camera: ["........", "..XXX...", "XXXXXXXX", "X..YY..X", "X.Y..Y.X", "X..YY..X", "XXXXXXXX", "........"],
    briefcase: ["...XX...", "..X..X..", "XXXXXXXX", "X......X", "XXXYYXXX", "X......X", "XXXXXXXX", "........"]
  };
  function paintIcons(root = document) {
    root.querySelectorAll("[data-pxicon]").forEach(svg => {
      if (!svg.getAttribute("viewBox")) svg.setAttribute("viewBox", "0 0 8 8");
      svg.classList.add("px");
      drawPixels(svg, ICONS[svg.dataset.pxicon] || [], { X: svg.dataset.pxcolor || "#FFFFFF", Y: "#F2BE00", W: "#C9C4F2" });
    });
  }

  // Sfondo: luci colorate che fluttuano piano e una griglia di pixel (come uno schermo LED)
  // attraversata da onde di luce nei colori dei quattro tasti. Il cursore accende i pixel vicini.
  function backgroundFx() {
    const layer = document.createElement("div");
    layer.className = "bg-fx"; layer.setAttribute("aria-hidden", "true");
    layer.innerHTML = `<span class="glow g1"></span><span class="glow g2"></span><span class="glow g3"></span><span class="glow g4"></span><canvas></canvas>`;
    document.body.prepend(layer);
    const cv = layer.querySelector("canvas"), ctx = cv.getContext("2d");
    if (!ctx) return;

    const BASE = "#5847C9", WAVE = ["#22A45D", "#E5484D", "#2E6BE0", "#F2BE00"];
    const GAP = 26, DOT = 3, TAU = Math.PI * 2;
    let w = 0, h = 0, cols = 0, rows = 0, mx = -1e4, my = -1e4, raf = 0, last = 0, nextSpark = 0;
    const sparks = [];

    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = innerWidth; h = innerHeight;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      cols = Math.ceil(w / GAP) + 1; rows = Math.ceil(h / GAP) + 1;
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const x = c * GAP + 4, y = r * GAP + 4;
          // Onda diagonale lenta: ogni cresta ha il colore di un tasto diverso
          const phase = c * .2 + r * .13 - t * .35;
          const crest = Math.max(0, Math.sin(phase)) ** 2 * (.6 + .4 * Math.sin(c * .04 - r * .07 + t * .15));
          let a = .07, s = DOT, color = BASE;
          if (crest > .08) { a = .07 + crest * .38; s += crest * 1.5; color = WAVE[((Math.floor((phase + Math.PI / 2) / TAU) % 4) + 4) % 4]; }
          const dx = x - mx, dy = y - my, d2 = dx * dx + dy * dy;
          if (d2 < 19600) { const k = 1 - Math.sqrt(d2) / 140; a += k * .4; s += k * 2.5; }
          ctx.globalAlpha = Math.min(a, .6);
          ctx.fillStyle = color;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
      }
      // Pixel che si accendono e si spengono qua e là
      for (let i = sparks.length - 1; i >= 0; i--) {
        const sp = sparks[i], p = (t - sp.born) / 1.8;
        if (p >= 1) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = Math.sin(p * Math.PI) * .6;
        ctx.fillStyle = sp.color;
        ctx.fillRect(sp.c * GAP + 4 - 3, sp.r * GAP + 4 - 3, 6, 6);
      }
      ctx.globalAlpha = 1;
    }

    // Le zone con data-calm (per esempio il gioco in home) restano senza pixel che brillano
    function inCalmZone(x, y) {
      return [...document.querySelectorAll("[data-calm]")].some(el => {
        const b = el.getBoundingClientRect();
        return x > b.left - 40 && x < b.right + 40 && y > b.top - 40 && y < b.bottom + 40;
      });
    }

    function loop(now) {
      raf = requestAnimationFrame(loop);
      if (now - last < 33) return; // circa 30 fotogrammi al secondo bastano
      last = now;
      const t = now / 1000;
      if (t > nextSpark) {
        const c = Math.floor(Math.random() * cols), r = Math.floor(Math.random() * rows);
        if (!inCalmZone(c * GAP + 4, r * GAP + 4)) sparks.push({ c, r, color: WAVE[Math.floor(Math.random() * 4)], born: t });
        nextSpark = t + .25 + Math.random() * .5;
      }
      draw(t);
    }

    size();
    if (reduceMotion) { draw(0); addEventListener("resize", () => { size(); draw(0); }); return; }

    let resizeTimer;
    addEventListener("resize", () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(size, 150); });
    addEventListener("pointermove", e => { if (e.pointerType === "mouse") { mx = e.clientX; my = e.clientY; } }, { passive: true });
    document.addEventListener("pointerleave", () => { mx = my = -1e4; });
    document.addEventListener("visibilitychange", () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(loop);
    });
    raf = requestAnimationFrame(loop);
  }

  // Sotto-menu delle sezioni della pagina, con la sezione attiva evidenziata
  function subnav() {
    const sections = [...document.querySelectorAll("[data-sub]")];
    if (sections.length < 2) return;
    const bar = document.createElement("nav");
    bar.className = "subnav"; bar.setAttribute("aria-label", "Sezioni");
    bar.innerHTML = `<ul>${sections.map(s => `<li><a href="#${s.id}" style="--c:${s.dataset.subColor || "var(--purple)"}"><span data-t="sub.${s.dataset.sub}"></span></a></li>`).join("")}</ul>`;
    const hero = document.querySelector("main > .page-hero");
    if (hero) hero.after(bar); else document.querySelector("main").prepend(bar);
    document.documentElement.style.scrollPaddingTop = "8.5rem";
    const links = [...bar.querySelectorAll("a")];
    const io = new IntersectionObserver((entries) => {
      entries.forEach(en => {
        if (!en.isIntersecting) return;
        links.forEach(a => a.classList.toggle("is-active", a.getAttribute("href") === `#${en.target.id}`));
        const active = bar.querySelector(".is-active");
        if (active) bar.firstElementChild.scrollTo({ left: active.offsetLeft - 16, behavior: reduceMotion ? "auto" : "smooth" });
      });
    }, { rootMargin: "-40% 0px -55% 0px" });
    sections.forEach(s => io.observe(s));
  }

  const BUG_SVG =`<svg viewBox="0 0 12 12" class="px" aria-hidden="true"><path d="M3 1h1v1H3zM8 1h1v1H8zM4 2h4v1H4z" fill="#23213A"/><path d="M3 3h6v1H3zM2 4h8v5H2zM3 9h6v1H3z" fill="#E5484D"/><path d="M5.5 4h1v6h-1zM3 5h1v1H3zM8 5h1v1H8zM3 7h1v1H3zM8 7h1v1H8z" fill="#23213A"/><path d="M1 5h1v1H1zM10 5h1v1h-1zM1 7h1v1H1zM10 7h1v1h-1zM0 6h1v1H0zM11 6h1v1h-1z" fill="#23213A"/></svg>`;
  const LOGO_SVG = `<svg viewBox="0 0 8 8" class="px" aria-hidden="true"><rect width="8" height="8" fill="#5847C9"/><path d="M2 2h4v1H3v1h3v2H2V5h3V4H2z" fill="#fff"/></svg>`;
  const TROPHY_SVG = `<svg viewBox="0 0 8 8" width="16" height="16" class="px" aria-hidden="true"><path d="M1 1h6v1h1v2H7v1H6v1H5v1h1v1H2V7h1V6H2V5H1V4H0V2h1z" fill="#F2BE00"/><path d="M1 2h1v2H1zM6 2h1v2H6z" fill="#E6E5EC"/></svg>`;

  /* ---------- Struttura comune: intestazione, menu, footer ---------- */
  function renderChrome() {
    const item = (p, t = "nav") => `<li><a href="${p.href}" data-page="${p.id}">${p.face ? `<span class="k${p.dark ? " dark" : ""}" style="--c:${p.c}" aria-hidden="true">${p.face}</span>` : ""}<span data-t="${t}.${p.id}"></span></a></li>`;
    const main = PAGES.filter(p => !["home", "contatti", "chi-sono"].includes(p.id) && !p.altri);
    const altri = PAGES.filter(p => p.altri);
    const linkItems = main.map(p => item(p)).join("")
      + `<li class="nav-more"><button type="button" class="nav-more-btn" aria-expanded="false" aria-controls="navMore"><span data-t="altri"></span></button><ul class="nav-more-list" id="navMore" hidden>${altri.map(p => item(p, "navLong")).join("")}</ul></li>`
      + PAGES.filter(p => p.id === "chi-sono").map(p => item(p)).join("");
    const mobileItems = PAGES.filter(p => !p.altri).map(p => item(p, p.face ? "navLong" : "nav")).join("")
      + `<li class="mobile-sep"><span data-t="altri"></span></li>` + altri.map(p => item(p, "navLong")).join("");

    const header = document.createElement("header");
    header.className = "nav"; header.id = "nav";
    header.innerHTML = `<div class="wrap">
        <a class="brand" href="./">${LOGO_SVG}<span>Simone Mulonia</span></a>
        <ul class="nav-links">${linkItems}</ul>
        <div class="nav-actions">
          <button class="pill" id="trophyBtn" type="button" aria-expanded="false" aria-controls="achPanel">${TROPHY_SVG}<span class="trophy-count" id="trophyCount"></span><span class="sr-only" data-t="achBtn"></span></button>
          <button class="pill lang-pill" id="langBtn" type="button"></button>
          <a class="btn btn-primary btn-sm nav-cta" href="contatti.html" data-page="contatti"><span data-t="nav.contatti"></span></a>
          <button class="pill menu-btn" id="menuBtn" type="button" aria-expanded="false" aria-controls="mobileMenu"><span data-t="menu"></span></button>
        </div>
      </div>`;
    const mobile = document.createElement("div");
    mobile.className = "mobile-menu"; mobile.id = "mobileMenu"; mobile.hidden = true;
    mobile.innerHTML = `<ul>${mobileItems}</ul>`;
    const panel = document.createElement("div");
    panel.className = "ach-panel"; panel.id = "achPanel"; panel.hidden = true;
    panel.innerHTML = `<h2 data-t="achTitle"></h2><ul class="ach-list" id="achList"></ul><a class="more" href="./#obiettivi" data-t="achMore"></a>`;
    const toasts = document.createElement("div");
    toasts.className = "toasts"; toasts.id = "toasts"; toasts.setAttribute("aria-live", "polite");

    const footer = document.createElement("footer");
    footer.className = "site-footer";
    footer.innerHTML = `<div class="wrap">
        <nav aria-label="Footer">${PAGES.map(p => `<a href="${p.href}"><span data-t="nav.${p.id}"></span></a>`).join("")}<a href="analisi.html"><span data-t="analisi"></span></a><a href="privacy.html" id="privacyFooter"><span data-t="privacy"></span></a></nav>
        <span>© <span id="year"></span> Simone Mulonia</span>
        <span class="konami-hint" title="Konami code"><span class="sr-only" data-t="hint"></span><span aria-hidden="true">↑ ↑ ↓ ↓ ← → ← → B A</span></span>
      </div>`;

    const reward = document.createElement("dialog");
    reward.className = "reward"; reward.id = "rewardDialog";
    reward.innerHTML = `<div class="reward-top"><strong data-t="rewardTitle"></strong></div>
      <div class="reward-body">
        <p data-t="rewardIntro"></p>
        <p id="rewardText" style="font-weight:700"></p>
        <div class="reward-code" id="rewardCode"></div>
        <div class="reward-actions">
          <a class="btn btn-primary" id="rewardUse" href="contatti.html"><span data-t="rewardUse"></span></a>
          <button class="btn btn-light" id="rewardCopy" type="button"><span data-t="rewardCopy"></span></button>
          <button class="btn btn-light" id="rewardClose" type="button"><span data-t="rewardClose"></span></button>
        </div>
      </div>`;

    document.body.prepend(header, mobile, panel, toasts);
    document.body.append(footer, reward);

    document.querySelectorAll("[data-page]").forEach(a => { if (a.dataset.page === page.id) a.setAttribute("aria-current", "page"); });
    document.getElementById("year").textContent = new Date().getFullYear();

    // Menu mobile
    const menuBtn = document.getElementById("menuBtn");
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      mobile.hidden = !mobile.hidden;
      menuBtn.setAttribute("aria-expanded", String(!mobile.hidden));
      panel.hidden = true;
    });
    // Menu a tendina "Altri servizi"
    const moreBtn = header.querySelector(".nav-more-btn");
    const moreList = document.getElementById("navMore");
    if (moreList.querySelector('[aria-current="page"]')) moreBtn.classList.add("is-current");
    const closeMore = () => { moreList.hidden = true; moreBtn.setAttribute("aria-expanded", "false"); };
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      moreList.hidden = !moreList.hidden;
      moreBtn.setAttribute("aria-expanded", String(!moreList.hidden));
    });
    document.addEventListener("click", (e) => { if (!moreList.hidden && !moreList.contains(e.target)) closeMore(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !moreList.hidden) { closeMore(); moreBtn.focus(); } });
    // Pannello obiettivi
    const trophyBtn = document.getElementById("trophyBtn");
    trophyBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      panel.hidden = !panel.hidden;
      trophyBtn.setAttribute("aria-expanded", String(!panel.hidden));
      mobile.hidden = true;
    });
    document.addEventListener("click", (e) => {
      if (!panel.hidden && !panel.contains(e.target)) { panel.hidden = true; trophyBtn.setAttribute("aria-expanded", "false"); }
      if (!mobile.hidden && !mobile.contains(e.target)) { mobile.hidden = true; menuBtn.setAttribute("aria-expanded", "false"); }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (!panel.hidden) { panel.hidden = true; trophyBtn.focus(); }
      if (!mobile.hidden) { mobile.hidden = true; menuBtn.focus(); }
    });
    document.getElementById("langBtn").addEventListener("click", () => {
      setLang(lang === "it" ? "en" : "it");
      unlock("polyglot");
    });
    // Premio
    document.getElementById("rewardClose").addEventListener("click", () => reward.close());
    document.getElementById("rewardCopy").addEventListener("click", async (e) => {
      const btn = e.currentTarget;
      try { await navigator.clipboard.writeText(CONFIG.reward.code); btn.firstElementChild.textContent = t("rewardCopied"); } catch (err) {}
    });

    addEventListener("scroll", () => header.classList.toggle("is-scrolled", scrollY > 8), { passive: true });
  }

  function updateChrome() {
    document.querySelectorAll("[data-t]").forEach(el => {
      const [a, b] = el.dataset.t.split(".");
      const v = b ? t(a)[b] : t(a);
      if (typeof v === "string") el.textContent = v;
    });
    const lb = document.getElementById("langBtn");
    lb.textContent = t("langBtn");
    lb.setAttribute("aria-label", t("langAria"));
    document.getElementById("menuBtn").setAttribute("aria-label", t("menu"));
    document.getElementById("privacyFooter").href = lang === "en" ? "privacy.html?lang=en" : "privacy.html";
    const reward = CONFIG.reward || {};
    document.getElementById("rewardText").textContent = reward[lang] || "";
    document.getElementById("rewardCode").textContent = reward.code || "";
    document.getElementById("rewardUse").href = `contatti.html?premio=${encodeURIComponent(reward.code || "")}`;
    renderAch();
  }

  /* ---------- Obiettivi e premio ---------- */
  function renderAch() {
    document.getElementById("trophyCount").textContent = `${unlocked.size}/${ACH.length}`;
    document.getElementById("achList").innerHTML = achItems();
  }
  function achItems() {
    return ACH.map(id => {
      const [name, desc] = t("ach")[id];
      const on = unlocked.has(id);
      return `<li class="${on ? "" : "locked"}"><span class="ach-icon" aria-hidden="true">${on ? ACH_ICON[id] : "?"}</span><span>${esc(name)}<small>${esc(desc)}</small></span></li>`;
    }).join("");
  }
  function unlock(id) {
    if (unlocked.has(id) || !ACH.includes(id)) return;
    unlocked.add(id);
    store.set("achievements", JSON.stringify([...unlocked]));
    renderAch();
    const [name] = t("ach")[id];
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.innerHTML = `<span class="ach-icon" aria-hidden="true">${ACH_ICON[id]}</span><span><b>${esc(t("unlocked"))}</b>${esc(name)}</span>`;
    document.getElementById("toasts").append(toast);
    setTimeout(() => toast.remove(), 4200);
    burstAt(document.getElementById("trophyBtn"), 14);
    achListeners.forEach(fn => fn());
    if (unlocked.size === ACH.length) setTimeout(showReward, 1400);
  }
  function showReward() {
    const d = document.getElementById("rewardDialog");
    if (!d.open) d.showModal();
    burst(innerWidth / 2, innerHeight / 3, 70);
  }

  /* ---------- Lingua ---------- */
  function setLang(next) {
    lang = next === "en" ? "en" : "it";
    document.documentElement.lang = lang;
    if (page.title) document.title = page.title[lang];
    translate();
    updateChrome();
    store.set("lang", lang);
    langListeners.forEach(fn => fn(lang));
  }

  /* ---------- Codice Konami ---------- */
  const KONAMI = ["arrowup", "arrowup", "arrowdown", "arrowdown", "arrowleft", "arrowright", "arrowleft", "arrowright", "b", "a"];
  let kPos = 0;
  document.addEventListener("keydown", (e) => {
    if (e.target.closest?.("input, textarea, select")) return;
    const k = (e.key || "").toLowerCase();
    kPos = k === KONAMI[kPos] ? kPos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kPos === KONAMI.length) {
      kPos = 0;
      const on = document.body.classList.toggle("retro");
      store.set("retro", on ? "1" : "0");
      burst(innerWidth / 2, innerHeight / 3, 60);
      unlock("retro");
    }
  });

  /* ---------- Processo passo per passo ---------- */
  function stepper(root, opts = {}) {
    const bar = root.querySelector(".steps-bar");
    const url = root.querySelector(".stage-url");
    const body = root.querySelector(".stage-body");
    const count = root.querySelector(".step-count");
    const title = root.querySelector(".step-info h3");
    const desc = root.querySelector(".step-desc");
    const nav = root.querySelector(".step-nav");
    const src = [...root.querySelectorAll(".step-src > [data-step]")];
    let i = 0;
    let timers = [];

    // Effetti delle tappe: testo che si scrive da solo e liste che si spuntano
    function effects() {
      body.querySelectorAll("[data-typing]").forEach(el => {
        if (reduceMotion) return;
        const full = el.textContent;
        let k = 0;
        el.textContent = ""; el.classList.add("typing");
        const id = setInterval(() => {
          k += 3; el.textContent = full.slice(0, k);
          if (k >= full.length) { clearInterval(id); el.classList.remove("typing"); }
        }, 22);
        timers.push(() => clearInterval(id));
      });
      body.querySelectorAll("[data-checklist] li").forEach((li, j) => {
        const id = setTimeout(() => li.classList.add("on"), 350 + j * 450);
        timers.push(() => clearTimeout(id));
      });
    }

    function render(scroll) {
      timers.forEach(stop => stop()); timers = [];
      const s = src[i];
      bar.innerHTML = src.map((x, j) =>
        `<li><button type="button" data-j="${j}" class="${j < i ? "done" : ""}" ${j === i ? 'aria-current="step"' : ""}>${x.querySelector(".s-title").innerHTML}</button></li>`).join("");
      url.textContent = s.dataset.url || "";
      body.innerHTML = s.querySelector(".s-visual").innerHTML;
      count.textContent = t("step")(i + 1, src.length);
      title.innerHTML = s.querySelector(".s-title").innerHTML;
      desc.innerHTML = s.querySelector(".s-desc").innerHTML;
      const last = i === src.length - 1;
      nav.innerHTML =
        `<button class="btn btn-light btn-sm" type="button" data-go="-1" ${i === 0 ? "disabled" : ""}>${esc(t("prev"))}</button>` +
        (last
          ? `<a class="btn btn-primary btn-sm" href="${opts.quoteHref || "contatti.html"}">${esc(t("quote"))}</a><button class="btn btn-light btn-sm" type="button" data-go="restart">${esc(t("restart"))}</button>`
          : `<button class="btn btn-primary btn-sm" type="button" data-go="1">${esc(t("next"))}</button>`);
      if (last) unlock("process");
      effects();
      if (opts.onStep) opts.onStep(i, body, s, (stop) => timers.push(stop));
      if (scroll && innerWidth < 900) root.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    }
    bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { i = Number(b.dataset.j); render(); } });
    nav.addEventListener("click", (e) => {
      const b = e.target.closest("[data-go]"); if (!b) return;
      i = b.dataset.go === "restart" ? 0 : Math.max(0, Math.min(src.length - 1, i + Number(b.dataset.go)));
      render(true);
    });
    langListeners.push(() => render());
    render();
    return { go(n) { i = n; render(); }, get index() { return i; } };
  }

  /* ---------- Anteprima di una demo ---------- */
  function preview(root) {
    const stage = root.querySelector(".frame-stage");
    const seg = root.querySelector(".seg");
    const link = root.querySelector(".preview-link");
    let frame = null;
    function setDevice(d) {
      seg.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.device === d)));
      stage.classList.toggle("is-phone", d === "phone");
    }
    function load() {
      if (frame) return;
      frame = document.createElement("iframe");
      frame.src = root.dataset.src;
      frame.title = root.dataset.title || "Demo";
      stage.append(frame);
    }
    seg.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { setDevice(b.dataset.device); unlock("tourist"); } });
    link.href = root.dataset.src;
    link.addEventListener("click", () => unlock("tourist"));

    // Più demo nella stessa anteprima: le schede cambiano il sito mostrato
    const tabs = root.querySelector(".demo-tabs");
    if (tabs) {
      tabs.addEventListener("click", (e) => {
        const b = e.target.closest("button"); if (!b) return;
        tabs.querySelectorAll("button").forEach(x => x.setAttribute("aria-pressed", String(x === b)));
        root.dataset.src = b.dataset.src;
        root.dataset.title = b.dataset.title;
        root.querySelector(".preview-head h3").textContent = b.dataset.title;
        link.href = b.dataset.src;
        if (b.dataset.device) setDevice(b.dataset.device);
        if (frame) { frame.src = b.dataset.src; frame.title = b.dataset.title; } else load();
        unlock("tourist");
      });
    }
    // Usare la demo (clic dentro l'iframe) toglie il focus alla pagina
    addEventListener("blur", () => { setTimeout(() => { if (frame && document.activeElement === frame) unlock("tourist"); }, 0); });
    setDevice(root.dataset.device || (innerWidth < 700 ? "phone" : "desktop"));
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: "300px" });
      io.observe(root);
      // Rete di sicurezza: se l'osservatore non scatta, la demo si carica comunque
      setTimeout(() => { load(); io.disconnect(); }, 5000);
    } else load();
  }

  /* ---------- Intro arcade ----------
     Il sito vero, rimpicciolito, appare nello schermo di un cabinato; poi cabinato e sito si
     ingrandiscono con la stessa curva, così il sito resta sempre "dentro" lo schermo finché lo
     schermo diventa la finestra. Parte solo se lo script in <head> della home ha messo intro-pending. */
  function intro() {
    const root = document.documentElement;
    if (!root.classList.contains("intro-pending")) return;
    const vw = innerWidth, vh = innerHeight;
    // Lo schermo ha le stesse proporzioni della finestra: così il sito in miniatura ci sta preciso
    const k = vw > vh ? Math.min(.4, 540 / vw) : .5;
    const sw = Math.round(vw * k), sh = Math.round(vh * k), zoom = vw / sw;
    scrollTo(0, 0);
    root.style.setProperty("--zoom", zoom);
    root.style.setProperty("--inv", 1 / zoom);

    const el = document.createElement("div");
    el.className = "arcade-intro";
    el.innerHTML = `
      <div class="cab" aria-hidden="true" style="--sw:${sw}px;--sh:${sh}px">
        <i class="cab-hole"></i>
        <div class="cab-top"><div class="cab-marquee"><span>SIMONE MULONIA</span></div></div>
        <i class="cab-side l"></i><i class="cab-side r"></i>
        <div class="cab-bot">
          <div class="cab-panel"><span class="stick"></span><span class="cab-keys"><i style="--c:var(--y);--d:.6s"></i><i style="--c:var(--x);--d:.5s"></i><i style="--c:var(--b);--d:.4s"></i><i style="--c:var(--a);--d:.3s"></i></span></div>
          <div class="cab-coin"><i></i><i></i></div>
        </div>
        <i class="cab-bezel"></i>
        <div class="crt"><i class="crt-half t"></i><i class="crt-half b"></i><span class="crt-text">PRESS START</span><i class="crt-flash"></i><i class="crt-lines"></i></div>
      </div>
      <button class="intro-skip" type="button">${lang === "en" ? "Skip" : "Salta"}</button>`;
    root.append(el);
    root.classList.add("intro-run");
    root.classList.remove("intro-pending");

    let done = false;
    const finish = (fast) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      removeEventListener("keydown", onKey, true);
      const cleanup = () => {
        el.remove();
        scrollTo(0, 0); // un tasto premuto per saltare non deve far scorrere la pagina
        root.classList.remove("intro-run");
        root.style.removeProperty("--zoom"); root.style.removeProperty("--inv");
      };
      if (fast) { root.classList.remove("intro-run"); el.classList.add("is-leaving"); setTimeout(cleanup, 260); }
      else cleanup();
    };
    const onKey = (e) => { e.preventDefault(); e.stopPropagation(); finish(true); };
    const timer = setTimeout(() => finish(false), 2750);
    el.addEventListener("click", () => finish(true));
    addEventListener("keydown", onKey, true);
  }

  /* ---------- Avvio della pagina ---------- */
  function pageInit(cfg) {
    try { sessionStorage.setItem("sm-session", "1"); } catch (e) {}
    page = Object.assign({ en: {}, str: { it: {}, en: {} } }, cfg);
    page.str = { it: Object.assign({}, cfg.str && cfg.str.it), en: Object.assign({}, cfg.str && cfg.str.en) };
    renderChrome();
    backgroundFx();
    subnav();
    paintIcons();
    collect(document);
    document.querySelectorAll("template").forEach(tp => collect(tp.content));
    if (store.get("retro") === "1") document.body.classList.add("retro");

    // Passaparola e provenienza: ?ref=CODICE e ?utm_source=... valgono 90 giorni (si mandano con i moduli)
    try {
      const q = new URLSearchParams(location.search);
      const ref = (q.get("ref") || "").replace(/[^A-Za-z0-9-]/g, "").slice(0, 40);
      const src = (q.get("utm_source") || "").replace(/[^A-Za-z0-9_.-]/g, "").slice(0, 60);
      if (ref) store.set("ref", JSON.stringify({ v: ref.toUpperCase(), at: Date.now() }));
      if (src) store.set("origine", JSON.stringify({ v: src.toLowerCase(), at: Date.now() }));
    } catch (e) {}

    // Pagine visitate
    let visited = [];
    try { visited = JSON.parse(store.get("visited") || "[]"); } catch (e) {}
    if (!visited.includes(page.id)) { visited.push(page.id); store.set("visited", JSON.stringify(visited)); }

    let initial = "it";
    try { initial = new URLSearchParams(location.search).get("lang") || store.get("lang") || (navigator.language.toLowerCase().startsWith("it") ? "it" : "en"); } catch (e) {}
    lang = initial === "en" ? "en" : "it";
    if (cfg.init) cfg.init(Site);
    setLang(lang);
    intro();
    if (cfg.refresh) langListeners.push(cfg.refresh);
    if (PAGES.every(p => visited.includes(p.id))) setTimeout(() => unlock("explorer"), 800);
  }

  /* Valore salvato da ?ref= o ?utm_source=, se non più vecchio di 90 giorni */
  function remembered(key) {
    try {
      const o = JSON.parse(store.get(key) || "null");
      return o && Date.now() - o.at < 90 * 86400000 ? o.v : "";
    } catch (e) { return ""; }
  }

  const Site = {
    page: pageInit, remembered, t, pick, translate, esc, store, burst, burstAt, drawPixels, paintIcons, ICONS, unlock, stepper, preview, showReward,
    BUG_SVG, CONFIG, reduceMotion, ACH, ACH_ICON,
    get lang() { return lang; },
    isUnlocked: (id) => unlocked.has(id),
    unlockedCount: () => unlocked.size,
    achItems,
    onLang: (fn) => langListeners.push(fn),
    onAch: (fn) => achListeners.push(fn)
  };
  window.Site = Site;
})();
