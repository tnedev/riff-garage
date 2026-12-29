"""Local server for the game: python3 server.py [port], then open http://localhost:8792.
The last play is saved next to this file, so missed notes can be investigated."""
import http.server, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8792
SAVE = {"/save/report": "last_report.json", "/save/sample": "last_sample.wav", "/save/play": "last_play.json", "/save/playaudio": "last_play.pcm"}

class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=HERE, **k)
    def end_headers(self):
        self.send_header("Cache-Control", "no-store"); super().end_headers()
    def do_POST(self):
        n = int(self.headers.get("Content-Length", 0))
        ok = self.headers.get("Origin") in (f"http://localhost:{PORT}", f"http://127.0.0.1:{PORT}")
        if self.path not in SAVE or not ok or n > 10_000_000:
            return self.send_error(403)
        with open(os.path.join(HERE, SAVE[self.path]), "wb") as f: f.write(self.rfile.read(n))
        self.send_response(204); self.end_headers()

http.server.ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
