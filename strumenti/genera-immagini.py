# Genera le immagini per Fiverr (copertine dei gig) e per il portfolio di Malt/Upwork.
# Ogni immagine è una pagina HTML servita da localhost:8765 (così le demo vere si caricano negli iframe),
# fotografata con Edge senza interfaccia e poi salvata in JPG.
import os, subprocess, sys, time, shutil

SITO = r"C:\Users\Simone\Documents\Portfolio\sito"
OUT = r"C:\Users\Simone\Documents\Portfolio\immagini"
TMP = os.path.join(SITO, "_img")
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
PROFILE = os.path.join(os.environ["TEMP"], "img-profile")

LOGO = """<svg viewBox="0 0 8 8" shape-rendering="crispEdges"><rect width="8" height="8" fill="#5847C9"/><path d="M2 2h4v1H3v1h3v2H2V5h3V4H2z" fill="#fff"/></svg>"""

CSS = """
:root { --ink:#23213A; --soft:#5F5C78; --purple:#5847C9; --a:#22A45D; --b:#E5484D; --x:#2E6BE0; --y:#F2BE00; }
* { box-sizing: border-box; }
html, body { margin: 0; overflow: hidden; }
body { font-family: "Archivo", sans-serif; color: var(--ink); position: relative;
  background:
    radial-gradient(circle, rgba(88,71,201,.16) 1.6px, transparent 1.8px) 0 0 / 26px 26px,
    radial-gradient(circle at 10% 0%, rgba(88,71,201,.24), transparent 45%),
    radial-gradient(circle at 100% 100%, color-mix(in srgb, var(--c) 22%, transparent), transparent 50%),
    linear-gradient(160deg, #ECE8FF, #FBF6FF 48%, #E3F6EE); }
.brand { position: absolute; display: flex; align-items: center; gap: 12px; font-weight: 900; font-variation-settings: "wdth" 115; }
.brand svg { border-radius: 8px; }
.face { position: absolute; border-radius: 50%; display: grid; place-items: center; font-weight: 900; color: #fff; background: var(--c); border: 3px solid var(--ink); box-shadow: inset 0 -8px 0 rgba(0,0,0,.22), 0 7px 0 var(--ink); }
.face.dark { color: var(--ink); }
h1 { position: absolute; margin: 0; font-weight: 900; font-variation-settings: "wdth" 125; line-height: .98; letter-spacing: -.03em; }
.lead { position: absolute; margin: 0; color: var(--soft); line-height: 1.35; }
ul.checks { position: absolute; margin: 0; padding: 0; list-style: none; display: grid; gap: 12px; font-weight: 800; }
ul.checks li { display: flex; align-items: center; gap: 12px; }
ul.checks li::before { content: ""; width: 16px; height: 16px; flex: none; background: var(--c); border: 2px solid var(--ink); border-radius: 3px; }
.pill { position: absolute; font-weight: 800; background: var(--y); border: 2px solid var(--ink); border-radius: 999px; padding: 4px 16px; }
/* Finestra del browser */
.win { position: absolute; background: #fff; border: 3px solid var(--ink); border-radius: 16px; overflow: hidden; box-shadow: 10px 10px 0 var(--ink); }
.bar { height: 34px; display: flex; align-items: center; gap: 7px; padding: 0 12px; border-bottom: 3px solid var(--ink); background: #EEEBFA; }
.bar i { width: 11px; height: 11px; border-radius: 50%; border: 2px solid var(--ink); }
.bar span { margin-left: 8px; flex: 1; background: #fff; border: 2px solid #CFCDDB; border-radius: 999px; font: 13px "JetBrains Mono", monospace; padding: 1px 12px; color: var(--soft); }
/* Telefono */
.phone { position: absolute; background: var(--ink); border-radius: 38px; padding: 12px; box-shadow: 10px 10px 0 rgba(35,33,58,.25); }
.phone .scr { border-radius: 28px; }
/* Ritaglio di una pagina: l'iframe è grande quanto la pagina vera e viene rimpicciolito */
.crop { position: relative; overflow: hidden; background: #fff; }
.crop iframe { position: absolute; left: 0; top: 0; border: 0; transform-origin: 0 0; }
.plain { position: absolute; overflow: hidden; border-radius: 18px; }
.col { position: absolute; }
.col > * { position: static !important; }
"""

def crop(src, view_w, view_h, scale, x=0, y=0, frame_h=None, click=None):
    """Ritaglio largo view_w x view_h (px finali) di una pagina larga frame_w = view_w/scale, dal punto (x, y)."""
    fw = round(view_w / scale)
    fh = frame_h or round(view_h / scale) + y
    return (f'<div class="crop scr" style="width:{view_w}px;height:{view_h}px">'
            f'<iframe src="{src}" scrolling="no" style="width:{fw}px;height:{fh}px;transform:scale({scale}) translate({-x}px,{-y}px)"></iframe></div>')

def crop_el(src, page_w, sel, view_w, max_h, click=None, pad=18, frame_h=3200):
    """Ritaglio di un elemento della pagina: la pagina è impaginata larga page_w, l'elemento viene
    cercato al caricamento, inquadrato con un margine e scalato per riempire view_w. Animazioni spente."""
    js = ("(function(f){var d=f.contentDocument;var st=d.createElement('style');"
          "st.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';d.head.appendChild(st);"
          + (f"d.getElementById('{click}').click();" if click else "") +
          f"var r=d.querySelector('{sel}').getBoundingClientRect();var s={view_w}/(r.width+{2*pad});"
          f"f.style.transform='scale('+s+') translate('+(-(r.left-{pad}))+'px,'+(-(r.top-{pad}))+'px)';"
          f"f.parentNode.style.height=Math.min({max_h},(r.height+{2*pad})*s)+'px';}})(this)")
    return (f'<div class="crop scr" style="width:{view_w}px;height:{max_h}px">'
            f'<iframe src="{src}" scrolling="no" style="width:{page_w}px;height:{frame_h}px" onload="{js}"></iframe></div>')

def win(left, top, w, h, src, scale, url, inner=None):
    return (f'<div class="win" style="left:{left}px;top:{top}px;width:{w + 6}px">'
            f'<div class="bar"><i></i><i></i><i></i><span>{url}</span></div>{inner or crop(src, w, h, scale)}</div>')

def phone(left, top, w, h, src):
    return f'<div class="phone" style="left:{left}px;top:{top}px">{crop(src, w, h, w / 390)}</div>'

def page(W, H, color, body):
    return f"""<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="../assets/fonts/site.css"><style>{CSS} html,body{{width:{W}px;height:{H}px}}</style></head>
<body style="--c:var(--{color})">{body}</body></html>"""

# ---------- Copertine dei gig Fiverr (1280 x 769, in inglese) ----------
def cover(key, title, lead, checks, visual):
    color = key.lower()
    dark = " dark" if key == "Y" else ""
    body = f"""
<div class="brand" style="left:60px;top:52px;font-size:24px">{LOGO.replace('<svg', '<svg width="38" height="38"')}Simone Mulonia</div>
<div class="col" style="left:60px;top:148px;width:540px">
  <div class="face{dark}" style="width:112px;height:112px;font-size:52px;margin-bottom:34px">{key}</div>
  <h1 style="font-size:66px;margin-bottom:22px">{title}</h1>
  <p class="lead" style="font-size:25px;width:500px;margin-bottom:34px">{lead}</p>
  <ul class="checks" style="font-size:23px">{''.join(f'<li>{c}</li>' for c in checks)}</ul>
</div>
{visual}"""
    return page(1280, 769, color, body)

COVERS = {
  "gig-1-landing-page": cover("B", "Landing pages", "One page, one goal: sell, collect leads or fill an event.",
      ["Copy that converts", "Perfect on mobile", "Fast and hand-coded"],
      win(600, 120, 600, 470, "/lavori/degustazione/", 0.47, "your-event.com") + phone(1020, 300, 210, 420, "/lavori/studio-verza/")),
  "gig-2-website": cover("A", "Websites", "For a business, a studio, a portfolio or an event.",
      ["Custom design", "Mobile first", "Easy to update"],
      win(600, 120, 600, 470, "/lavori/casa-sullo-stretto/", 0.47, "your-business.com") + phone(1020, 300, 210, 420, "/lavori/gelateria/")),
  "gig-3-bug-fixing": cover("X", "Bug fixing", "HTML, CSS and JavaScript problems, found and fixed.",
      ["Broken layouts", "Forms and buttons", "Slow pages"],
      f'<div class="plain" style="left:630px;top:92px">{crop_el("/?lang=en", 1280, "#game", 580, 600, pad=0)}</div>'),
  "gig-4-automation": cover("Y", "Scripts &amp; automations", "Excel, Google Sheets and CSV work, done in one click.",
      ["Clean data", "Automatic reports", "Python and Apps Script"],
      win(620, 96, 600, 0, None, 0, "sales-report.py", inner=crop_el("/automazioni.html?lang=en", 900, "#rep", 600, 590, click="repRun"))),
}

# ---------- Portfolio Malt (italiano) e Upwork (inglese): 1600 x 1200 ----------
def portfolio(title, subtitle, label, color, visual):
    body = f"""
{visual}
<div style="position:absolute;left:0;right:0;bottom:0;height:200px;background:#fff;border-top:3px solid var(--ink)"></div>
<div class="brand" style="right:64px;bottom:76px;font-size:26px">{LOGO.replace('<svg', '<svg width="40" height="40"')}Simone Mulonia</div>
<h1 style="left:64px;bottom:96px;font-size:62px">{title}</h1>
<p class="lead" style="left:64px;bottom:50px;font-size:28px">{subtitle}</p>
<span class="pill" style="left:64px;top:56px;font-size:22px">{label}</span>"""
    return page(1600, 1200, color, body)

def duo(desktop, mobile, url):
    return win(110, 140, 1060, 780, desktop, 0.83, url) + phone(1190, 300, 300, 600, mobile)

PORTFOLIO = [
  ("nuvola", "Nuvola", ("Sito per una gelateria", "Website for an ice cream shop"), "a", duo("/lavori/gelateria/", "/lavori/gelateria/", "nuvola-gelateria.it")),
  ("casa-sullo-stretto", "Casa sullo Stretto", ("Sito per un B&amp;B a Reggio Calabria", "Website for a B&amp;B in southern Italy"), "a", duo("/lavori/casa-sullo-stretto/", "/lavori/casa-sullo-stretto/", "casasullostretto.it")),
  ("studio-verza", "Studio Verza", ("Landing page per una nutrizionista", "Landing page for a nutritionist"), "b", duo("/lavori/studio-verza/", "/lavori/studio-verza/", "studioverza.it")),
  ("cantina-sul-mare", "Cantina sul Mare", ("Landing page per una serata di degustazione", "Landing page for a wine tasting event"), "b", duo("/lavori/degustazione/", "/lavori/degustazione/", "cantinasulmare.it")),
]
LABEL = ("Progetto dimostrativo", "Demo project")

def report(lang):
    q = "?lang=en" if lang == 1 else ""
    return win(250, 120, 1100, 0, None, 0, "report-vendite.py" if lang == 0 else "sales-report.py",
               inner=crop_el(f"/automazioni.html{q}", 1000, "#rep", 1100, 820, click="repRun"))

jobs = {}
for name, html in COVERS.items():
    jobs[("fiverr", name)] = (1280, 769, html)
for i, folder in enumerate(["portfolio-malt-it", "portfolio-upwork-en"]):
    for slug, title, subs, color, visual in PORTFOLIO:
        jobs[(folder, slug)] = (1600, 1200, portfolio(title, subs[i], LABEL[i], color, visual))
    jobs[(folder, "report-vendite" if i == 0 else "sales-report")] = (1600, 1200, portfolio(
        "Report vendite automatico" if i == 0 else "Automatic sales report",
        "Da un file di ordini a grafico, totali ed email in un clic" if i == 0 else "From an orders file to chart, totals and email in one click",
        LABEL[i], "y", report(i)))

only = sys.argv[1:]  # opzionale: genera solo i nomi indicati
os.makedirs(TMP, exist_ok=True)
shutil.rmtree(PROFILE, ignore_errors=True)  # niente cache: le demo devono essere quelle aggiornate
from PIL import Image  # noqa
for (folder, name), (W, H, html) in jobs.items():
    if only and name not in only: continue
    os.makedirs(os.path.join(OUT, folder), exist_ok=True)
    src = os.path.join(TMP, f"{folder}-{name}.html")
    open(src, "w", encoding="utf-8").write(html)
    png = os.path.join(os.environ["TEMP"], f"img-{folder}-{name}.png")
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", f"--user-data-dir={PROFILE}",
                    "--force-device-scale-factor=1", f"--window-size={W},{H}", "--virtual-time-budget=8000",
                    f"--screenshot={png}", f"http://localhost:8765/_img/{folder}-{name}.html"],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    img = Image.open(png).convert("RGB")
    out = os.path.join(OUT, folder, f"{name}.jpg")
    img.save(out, "JPEG", quality=88, optimize=True)
    os.remove(png)
    print(f"{folder}/{name}.jpg  {img.size[0]}x{img.size[1]}  {os.path.getsize(out) // 1024} KB")
