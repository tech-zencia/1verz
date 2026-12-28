"""Local server for the game: python tools/serve.py [port].  Same as python -m http.server, but the browser has to ask
for a fresh copy each time, so that old and new files never mix after a change."""
import sys, os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
class S(ThreadingHTTPServer):
    request_queue_size = 256            # room for forty files asked for at once
    daemon_threads = True
class H(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    timeout = 60
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache, must-revalidate'); super().end_headers()
if __name__ == '__main__':
    os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
    S(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8137), H).serve_forever()
