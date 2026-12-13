"""Dev server that never lets the browser keep a stale file.

python -m http.server answers If-Modified-Since with 304, so Chrome holds on
to an old index.html and never sees a bumped ?v=. The symptom is a change
that "does nothing", or worse, new CSS running against old JS, which reads as
"clicks don't work". Disabling caching outright costs nothing on localhost.
"""
import http.server, socketserver, sys

class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def send_head(self):
        # SimpleHTTPRequestHandler answers 304 from these before any header of
        # ours is written, so the only way to refuse a conditional request is
        # to drop it on the way in.
        for h in ('If-Modified-Since', 'If-None-Match'):
            if h in self.headers:
                del self.headers[h]
        return super().send_head()

class Threaded(socketserver.ThreadingTCPServer):
    """http.server.test() serves one request at a time, so a page that asks
    for index.html, four scripts, three stylesheets and Leaflet at once gets
    its later connections reset. In the browser that looks like a broken
    build: the console shows ERR_CONNECTION_RESET and the board renders
    empty, because board.js never arrived. One thread per request fixes it.
    """
    daemon_threads = True
    allow_reuse_address = True

if __name__ == '__main__':
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8788
    with Threaded(('127.0.0.1', port), NoCache) as httpd:
        print('serving on http://127.0.0.1:%d' % port)
        httpd.serve_forever()
