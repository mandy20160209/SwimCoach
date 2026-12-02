#!/usr/bin/env python3
import os
import pathlib
from http.server import ThreadingHTTPServer
from coach_http import CoachHandler

ROOT = pathlib.Path(__file__).resolve().parent
ASSETS = {'/index.html', '/styles.css', '/app.js', '/storage.js', '/sample-posture.svg'}


def load_env():
    path = ROOT / '.env'
    if not path.exists():
        return {}
    values = {}
    for line in path.read_text(encoding='utf-8').splitlines():
        if '=' in line and not line.strip().startswith('#'):
            key, value = line.split('=', 1)
            values[key.strip()] = value.strip().strip(chr(34)).strip(chr(39))
    return values


class Handler(CoachHandler):
    def prepare_env(self):
        for name, value in load_env().items():
            if os.environ.get(name, 'paste-here') == 'paste-here':
                os.environ[name] = value

    def do_GET(self):
        if self.path == '/health':
            self.send_json(200, {'ok': True})
            return
        requested = self.path.split('?', 1)[0]
        if requested == '/':
            requested = '/index.html'
        file_path = (ROOT / requested.lstrip('/')).resolve()
        if requested not in ASSETS or ROOT not in file_path.parents or not file_path.is_file():
            self.send_error(404)
            return
        types = {'.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
                 '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml'}
        data = file_path.read_bytes()
        self.send_response(200)
        self.send_header('Content-Type', types[file_path.suffix])
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8080'))
    httpd = ThreadingHTTPServer(('127.0.0.1', port), Handler)
    print('SwimCoach running at http://127.0.0.1:%d' % port, flush=True)
    httpd.serve_forever()
