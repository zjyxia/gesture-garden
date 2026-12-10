import io
import json
import sys
import threading
import unittest
from email.message import Message
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch
from urllib.error import HTTPError
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import game_server
import mara_chat

class ChatTests(unittest.TestCase):
    def handler(self, path, data=None, key='', origin='http://127.0.0.1:8123'):
        h=object.__new__(game_server.GameHandler)
        h.path=path
        h.server=SimpleNamespace(server_port=8123,api_key=key,chat_lock=threading.Lock())
        raw=json.dumps(data or {}).encode()
        h.headers=Message()
        for name,value in [('Host','127.0.0.1:8123'),('Origin',origin),('Content-Type','application/json'),('Content-Length',str(len(raw)))]: h.headers[name]=value
        h.rfile=io.BytesIO(raw)
        h.json_response=lambda status,result:setattr(h,'result',(status,result))
        h.send_error=lambda status:setattr(h,'result',(status,{}))
        return h

    def test_key_stays_server_side(self):
        h=self.handler('/api/config/key',{'key':'test-only-not-a-real-key'})
        h.do_POST()
        self.assertEqual(h.result,(200,{'saved':True,'storage':'session'}))
        h.path='/api/health';h.do_GET()
        self.assertTrue(h.result[1]['configured'])
        self.assertNotIn('test-only',json.dumps(h.result))

    def test_missing_key_and_untrusted_origin(self):
        h=self.handler('/api/mara/chat',{'message':'Hello'})
        h.do_POST();self.assertEqual(h.result,(503,{'error':'missing_key'}))
        h=self.handler('/api/config/key',{'key':'test'},origin='https://other.example')
        h.do_POST();self.assertEqual(h.result[0],403)

    def test_api_route_and_upstream_error(self):
        h=self.handler('/api/mara/chat',{'message':'Hello','history':[],'context':{}},key='test')
        with patch('game_server.chat',return_value={'reply':'Good to see you.','disclosures':[]}) as call:
            h.do_POST();self.assertEqual(h.result[0],200)
            self.assertEqual(call.call_args.args[1]['message'],'Hello')
        h.rfile.seek(0)
        with patch('game_server.chat',side_effect=HTTPError('',401,'Unauthorized',{},None)):
            h.do_POST();self.assertEqual(h.result,(502,{'error':'deepseek_401'}))

    def test_static_files_exclude_backend_and_secrets(self):
        for path in ['/game_server.py','/mara_chat.py','/.git/config','/restaurant/../game_server.py','/restaurant/mara-profile.txt']:
            self.assertFalse(self.handler(path).public_path(),path)
        self.assertTrue(self.handler('/restaurant/app.js').public_path())

    def test_original_chat_contract_and_disclosures(self):
        envelope={'choices':[{'finish_reason':'stop','message':{'content':json.dumps({'reply':'I am a bicycle mechanic.','disclosures':[{'id':'job','quote':'bicycle mechanic'},{'id':'sister','quote':'invented quote'}]})}}]}
        with patch('mara_chat.urlopen',return_value=io.BytesIO(json.dumps(envelope).encode())) as upstream:
            result=mara_chat.chat('test-only',{'message':'What do you do?','history':[],'context':{'scene':{'closedToday':True}}})
        self.assertEqual(result['disclosures'],[{'id':'job','quote':'bicycle mechanic'}])
        request=upstream.call_args.args[0]
        self.assertEqual(request.full_url,'https://api.deepseek.com/chat/completions')
        payload=json.loads(request.data)
        self.assertEqual(payload['model'],'deepseek-flash')
        self.assertIn('Reply in natural English.',payload['messages'][0]['content'])
        self.assertEqual(payload['messages'][-1]['content'],'What do you do?')

    def test_invalid_reply_retries_once(self):
        envelope={'choices':[{'finish_reason':'stop','message':{'content':'invalid'}}]}
        with patch('mara_chat.urlopen',side_effect=lambda *a,**k:io.BytesIO(json.dumps(envelope).encode())) as upstream:
            with self.assertRaises(mara_chat.ChatReplyError): mara_chat.chat('test',{'message':'Hello'})
        self.assertEqual(upstream.call_count,2)

if __name__=='__main__': unittest.main()
