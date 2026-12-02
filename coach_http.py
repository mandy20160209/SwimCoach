"""Shared local and hosted HTTP boundary; keys and fixes stay on the server."""
import json
import logging
import urllib.error
from http.server import BaseHTTPRequestHandler

from coach_ai import ask_coach
from keygen import KeygenError


class CoachHandler(BaseHTTPRequestHandler):
    def log_message(self, *_):
        return

    def send_json(self, code, body):
        problem = body.get('error')
        if isinstance(problem, dict) and 'fix' in problem:
            logging.warning('SwimCoach fix: %s', problem['fix'])
            body = {**body, 'error': {'message': problem['message']}}
        data = json.dumps(body).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(data)

    def prepare_env(self):
        pass

    def do_POST(self):
        if self.path != '/api/coach':
            self.send_json(404, {'error': {'message': 'That page is not part of SwimCoach.'}})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
            if length <= 0 or length > 3000000:
                self.send_json(413, {'error': {'message': 'Please use a smaller photo or question.'}})
                return
            body = json.loads(self.rfile.read(length).decode('utf-8'))
            self.prepare_env()
            self.send_json(200, ask_coach(body))
        except KeygenError as error:
            self.send_json(503, {'error': {'message': error.message, 'fix': error.fix}})
        except (urllib.error.URLError, TimeoutError):
            self.send_json(502, {'error': {'message': 'I cannot answer right now. Check your internet connection and try again.',
                'fix': 'Check the MindDo key service, model availability, and internet connection.'}})
        except (ValueError, UnicodeError) as error:
            self.send_json(400, {'error': {'message': str(error) if not isinstance(error, json.JSONDecodeError) else 'Please send a valid swimming question.'}})
        except Exception:
            self.send_json(500, {'error': {'message': 'Something went wrong. Check your internet connection and try again.'}})
