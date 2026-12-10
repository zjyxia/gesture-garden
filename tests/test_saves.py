import io
import json
import tempfile
import unittest
from email.message import Message
from pathlib import Path
from unittest.mock import patch

import game_server


class SaveTests(unittest.TestCase):
    def request(self, method, path, data=None):
        handler = object.__new__(game_server.GameHandler)
        handler.path = path
        handler.headers = Message()
        body = json.dumps(data).encode() if data is not None else b''
        handler.headers['Content-Type'] = 'application/json'
        handler.headers['Content-Length'] = str(len(body))
        handler.rfile = io.BytesIO(body)
        result = []
        handler.json_response = lambda status, payload: result.append((status, payload))
        getattr(handler, method)()
        return result[0]

    def test_three_slots_persist_overwrite_and_reopen(self):
        with tempfile.TemporaryDirectory() as directory, patch.object(game_server, 'ROOT', Path(directory)):
            status, slots = self.request('read_saves', '/api/saves')
            self.assertEqual(status, 200)
            self.assertEqual(len(slots), 3)
            self.assertTrue(all(not slot['exists'] for slot in slots))
            for slot in range(1, 4):
                state = dict(version=2, day=slot, elapsed=20, inventory={'tomato': slot})
                self.assertEqual(self.request('write_save', f'/api/saves/{slot}', state)[0], 200)
            replacement = dict(version=2, day=9, elapsed=30, inventory={'tomato': 7})
            self.request('write_save', '/api/saves/2', replacement)
            for slot, day in [(1, 1), (2, 9), (3, 3)]:
                status, saved = self.request('read_saves', f'/api/saves/{slot}')
                self.assertEqual((status, saved['day']), (200, day))
                self.assertEqual(json.loads((Path(directory) / f'save-slot-{slot}.json').read_text())['day'], day)
            self.assertFalse(list(Path(directory).glob('save-pending-*')))
            self.assertEqual(self.request('write_save', '/api/saves/2', {'day': -1})[0], 400)
            self.assertEqual(self.request('read_saves', '/api/saves/2')[1], replacement)

    def test_launcher_uses_free_port_when_old_server_remains(self):
        class Server:
            server_port = 8124
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def serve_forever(self): pass
        with patch('sys.argv', ['game_server.py']), patch.object(game_server, 'ThreadingHTTPServer', side_effect=[OSError(10048, 'occupied'), Server()]) as constructor:
            game_server.main()
            self.assertEqual(constructor.call_args_list[0].args[0], ('127.0.0.1', 8123))
            self.assertEqual(constructor.call_args_list[1].args[0], ('127.0.0.1', 8124))


if __name__ == '__main__':
    unittest.main()
