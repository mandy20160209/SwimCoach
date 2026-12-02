import io
import json
import unittest
from unittest.mock import MagicMock, patch

from api.coach import handler
from keygen import clear_key


class VercelTests(unittest.TestCase):
    def tearDown(self):
        clear_key()

    def make_handler(self):
        request = {'question': 'What should I ask my swimming teacher?', 'level': 'new', 'thoughtFirst': True}
        data = json.dumps(request).encode()
        instance = object.__new__(handler)
        instance.path = '/api/coach'
        instance.headers = {'Content-Length': str(len(data))}
        instance.rfile = io.BytesIO(data)
        instance.send_json = MagicMock()
        return instance

    def test_hosted_handler_uses_environment_and_returns_only_the_answer(self):
        instance = self.make_handler()
        lookup = MagicMock()
        lookup.__enter__.return_value.read.return_value = json.dumps({'apiKey': 'synthetic-ai-key', 'expiresAt': 4102444800}).encode()
        answer = MagicMock()
        answer.__enter__.return_value.read.return_value = json.dumps({'output_text': 'Ask a qualified teacher to watch your body position.'}).encode()
        with patch.dict('os.environ', {'KEYGEN_URL': 'https://minddo.example', 'KEYGEN_TOKEN': 'synthetic-token'}, clear=True), patch('server.load_env', side_effect=AssertionError('Hosted route read a local file')) as local_env, patch('urllib.request.urlopen', side_effect=[lookup, answer]) as network:
            instance.do_POST()
        local_env.assert_not_called()
        key_request = network.call_args_list[0].args[0]
        self.assertEqual(key_request.full_url, 'https://minddo.example/api/lookup-key')
        self.assertEqual(key_request.get_header('Authorization'), 'Bearer synthetic-token')
        ai_request = network.call_args_list[1].args[0]
        self.assertEqual(ai_request.get_header('Authorization'), 'Bearer synthetic-ai-key')
        instance.send_json.assert_called_once_with(200, {'answer': 'Ask a qualified teacher to watch your body position.'})

    def test_hosted_route_does_not_fall_back_to_local_env(self):
        instance = self.make_handler()
        with patch.dict('os.environ', {}, clear=True), patch('urllib.request.urlopen') as network, patch('server.load_env') as local_env:
            instance.do_POST()
        network.assert_not_called()
        local_env.assert_not_called()
        self.assertEqual(instance.send_json.call_args.args[0], 503)
        self.assertEqual(instance.send_json.call_args.args[1]['error']['message'], 'The AI key service is not configured.')
