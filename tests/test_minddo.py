import io
import json
import unittest
import urllib.error
from unittest.mock import patch, MagicMock

import keygen
import server
from api.coach import handler


class MindDoTests(unittest.TestCase):
    def tearDown(self):
        keygen.clear_key()

    def test_lookup_preserves_service_error_without_retry(self):
        payload = json.dumps({'error': {'message': 'Token expired', 'fix': 'Replace the MindDo token'}}).encode()
        error = urllib.error.HTTPError('https://minddo.example', 403, 'Forbidden', {}, io.BytesIO(payload))
        with patch.dict('os.environ', KEYGEN_URL='https://minddo.example', KEYGEN_TOKEN='test-token'), patch('urllib.request.urlopen', side_effect=error) as lookup:
            with self.assertRaises(keygen.KeygenError) as raised:
                keygen.getKey()
            self.assertEqual(raised.exception.message, 'Token expired')
            self.assertEqual(raised.exception.fix, 'Replace the MindDo token')
            self.assertEqual(lookup.call_count, 1)

    def test_both_servers_log_fix_and_send_only_message(self):
        for cls in (server.Handler, handler):
            instance = object.__new__(cls)
            instance.wfile = io.BytesIO()
            instance.send_response = MagicMock()
            instance.send_header = MagicMock()
            instance.end_headers = MagicMock()
            with self.assertLogs(level='WARNING') as logs:
                instance.send_json(503, {'error': {'message': 'Token expired', 'fix': 'Replace token'}})
            self.assertEqual(json.loads(instance.wfile.getvalue()), {'error': {'message': 'Token expired'}})
            self.assertEqual(len(logs.output), 1)
            self.assertIn('Replace token', logs.output[0])

    def test_cache_until_expiration(self):
        response = MagicMock()
        response.__enter__.return_value.read.return_value = json.dumps({'apiKey': 'test-key', 'expiresAt': 2000000010}).encode()
        with patch.dict('os.environ', KEYGEN_URL='https://minddo.example', KEYGEN_TOKEN='test-token'), patch('time.time', return_value=2000000000) as clock, patch('urllib.request.urlopen', return_value=response) as lookup:
            self.assertEqual(keygen.getKey(), 'test-key')
            clock.return_value = 2000000009
            self.assertEqual(keygen.getKey(), 'test-key')
            self.assertEqual(lookup.call_count, 1)
            clock.return_value = 2000000010
            with self.assertRaises(keygen.KeygenError):
                keygen.getKey()
            self.assertEqual(lookup.call_count, 2)


if __name__ == '__main__':
    unittest.main()
