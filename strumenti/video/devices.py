# Rigenera le composizioni browser + telefono delle demo con lo sfondo trasparente, per il video
import os, subprocess, shutil
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "genera-immagini.py"), encoding="utf-8").read()
exec(src[:src.index("jobs = {}")])          # riusa CSS, crop(), win(), phone(), duo(), report()
from PIL import Image
OUTV = os.path.join(os.path.dirname(os.path.abspath(__file__)), "assets")
items = {
  "nuvola": duo("/lavori/gelateria/", "/lavori/gelateria/", "nuvola-gelateria.it"),
  "casa-sullo-stretto": duo("/lavori/casa-sullo-stretto/", "/lavori/casa-sullo-stretto/", "casasullostretto.it"),
  "cantina-sul-mare": duo("/lavori/degustazione/", "/lavori/degustazione/", "cantinasulmare.it"),
  "studio-verza": duo("/lavori/studio-verza/", "/lavori/studio-verza/", "studioverza.it"),
  "sales-report": report(1),
}
os.makedirs(TMP, exist_ok=True)
for name, visual in items.items():
    html = page(1600, 1000, "a", visual).replace("<body ", '<body class="clear" ').replace("</style>", "html, body.clear { background: transparent !important; }</style>")
    open(os.path.join(TMP, f"dev-{name}.html"), "w", encoding="utf-8").write(html)
    png = os.path.join(OUTV, f"{name}.png")
    shutil.rmtree(PROFILE, ignore_errors=True)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", f"--user-data-dir={PROFILE}",
                    "--force-device-scale-factor=1", "--window-size=1600,1000", "--virtual-time-budget=8000",
                    "--default-background-color=00000000", f"--screenshot={png}", f"http://127.0.0.1:8767/_img/dev-{name}.html"],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=120)
    im = Image.open(png); print(name, im.mode, im.size, im.getpixel((5, 5)))
shutil.rmtree(TMP, ignore_errors=True)
