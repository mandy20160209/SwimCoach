from coach_http import CoachHandler


class handler(CoachHandler):
    # Vercel injects KEYGEN_URL / KEYGEN_TOKEN. Never read local .env files here.
    def do_GET(self):
        self.send_json(200, {'ok': True, 'service': 'SwimCoach AI'})
