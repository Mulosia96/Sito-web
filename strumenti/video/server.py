# Server locale per il video: serve i file della cartella e salva quello che il browser carica con POST /upload?name=...
import http.server, os, urllib.parse, sys
ROOT = os.path.dirname(os.path.abspath(__file__))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def do_POST(self):
        q = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
        name = os.path.basename(q.get("name", ["upload.bin"])[0])
        data = self.rfile.read(int(self.headers["Content-Length"]))
        open(os.path.join(ROOT, "out", name), "wb").write(data)
        self.send_response(200); self.end_headers(); self.wfile.write(b"ok")
    def log_message(self, *a): pass
os.makedirs(os.path.join(ROOT, "out"), exist_ok=True)
http.server.ThreadingHTTPServer(("127.0.0.1", 8766), H).serve_forever()
