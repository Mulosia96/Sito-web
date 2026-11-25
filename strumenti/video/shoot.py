# Fotografa la home a tempi precisi (tempo virtuale del browser): serve per i fotogrammi dell'intro arcade
import subprocess, sys, os, shutil
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "frames")
os.makedirs(OUT, exist_ok=True)
def shot(ms, name, url="http://127.0.0.1:8767/?lang=en", w=1920, h=1080):
    prof = os.path.join(os.environ["TEMP"], "shoot-profile")
    shutil.rmtree(prof, ignore_errors=True)
    subprocess.run([EDGE, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--no-first-run", f"--user-data-dir={prof}",
                    "--force-device-scale-factor=1", f"--window-size={w},{h}", f"--virtual-time-budget={ms}",
                    f"--screenshot={os.path.join(OUT, name)}", url], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=60)
if __name__ == "__main__":
    for ms in map(int, sys.argv[1:]):
        shot(ms, f"test-{ms}.png"); print("ok", ms)
