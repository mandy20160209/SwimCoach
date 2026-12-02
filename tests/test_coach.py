import base64
import io
import json
import unittest
import urllib.error
from unittest.mock import patch, MagicMock

import coach_ai
import coach_http


def question(**extra):
    return {'question': 'How can I learn body position safely?', 'level': 'new', 'thoughtFirst': True, **extra}


class CoachTests(unittest.TestCase):
    def test_brief_and_safety_in_every_request(self):
        payload = coach_ai.build_request(question())
        self.assertTrue(payload['instructions'].startswith((coach_ai.ROOT / 'BRIEF.md').read_text(encoding='utf-8')))
        self.assertIn('Never recommend swimming alone', payload['instructions'])
        self.assertFalse(payload['store'])

    def test_photo_needs_consent_and_supported_image_bytes(self):
        image = 'data:image/png;base64,' + base64.b64encode(b'\x89PNG\r\n\x1a\nexample').decode()
        with self.assertRaisesRegex(ValueError, 'agree'):
            coach_ai.build_request(question(image=image))
        payload = coach_ai.build_request(question(image=image, imageConsent=True))
        self.assertEqual(payload['input'][0]['content'][1]['image_url'], image)
        for invalid in ('https://example.com/image.jpg', 'data:image/svg+xml;base64,AAAA', 'data:image/png;base64,AAAA'):
            with self.assertRaises(ValueError):
                coach_ai.build_request(question(image=invalid, imageConsent=True))

    def test_level_and_thinking_required_before_key_lookup(self):
        with patch('coach_ai.getKey') as lookup:
            for body in (question(level=''), question(thoughtFirst=False), question(mode='posture')):
                with self.assertRaises(ValueError):
                    coach_ai.ask_coach(body)
            lookup.assert_not_called()

    def test_refresh_once_and_keep_key_out_of_response(self):
        rejected = urllib.error.HTTPError('https://api.openai.com/v1/responses', 401, 'Unauthorized', {}, io.BytesIO())
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps({'output': [{'content': [{'type': 'output_text', 'text': 'Ask your coach.'}]}]}).encode()
        with patch('coach_ai.getKey', side_effect=['old-key', 'new-key']) as keys, patch('coach_ai.clear_key'), patch('urllib.request.urlopen', side_effect=[rejected, response]) as requests:
            self.assertEqual(coach_ai.ask_coach(question()), {'answer': 'Ask your coach.'})
            self.assertEqual(keys.call_count, 2)
            self.assertEqual(requests.call_count, 2)
            sent = json.loads(requests.call_args.args[0].data)
            self.assertEqual(sent['input'][0]['content'][0]['type'], 'input_text')
        with patch('coach_ai.getKey', return_value='key'), patch('coach_ai.clear_key'), patch('urllib.request.urlopen', side_effect=rejected) as requests:
            with self.assertRaises(urllib.error.HTTPError):
                coach_ai.ask_coach(question())
            self.assertEqual(requests.call_count, 2)

    def test_post_boundary_passes_validated_answer(self):
        instance = object.__new__(coach_http.CoachHandler)
        data = json.dumps(question()).encode()
        instance.path = '/api/coach'
        instance.headers = {'Content-Length': str(len(data))}
        instance.rfile = io.BytesIO(data)
        instance.send_json = MagicMock()
        with patch('coach_http.ask_coach', return_value={'answer': 'Ask a teacher.'}):
            instance.do_POST()
        instance.send_json.assert_called_once_with(200, {'answer': 'Ask a teacher.'})
