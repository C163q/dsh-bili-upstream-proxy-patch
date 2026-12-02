"""Install a local tarball into a disposable DSH Web profile and trace a session request."""
import argparse
from contextlib import contextmanager
import http.client
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import select
import shutil
import socket
import signal
import subprocess
import tempfile
import threading
import time
from urllib.parse import urlsplit
from uuid import uuid4

ROOT = Path(__file__).resolve().parents[1]
PACKAGE = json.loads((ROOT / 'package.json').read_text())['name']


def wait_for(probe, description, timeout=30):
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        value = probe()
        if value:
            return value
        time.sleep(.1)
    raise RuntimeError('Timed out waiting for ' + description)


@contextmanager
def proxy(model_address):
    connections = []

    class Handler(BaseHTTPRequestHandler):
        def do_CONNECT(self):
            if self.path != model_address:
                self.send_error(502)
                return
            connections.append(self.path)
            host, port = model_address.split(':')
            with socket.create_connection((host, int(port)), timeout=5) as upstream:
                self.send_response(200, 'Connection established')
                self.end_headers()
                peers = {upstream: self.connection, self.connection: upstream}
                while True:
                    readable, _, _ = select.select(list(peers), [], [], 5)
                    if not readable:
                        return
                    for src in readable:
                        data = src.recv(65536)
                        if not data:
                            return
                        peers[src].sendall(data)

        def log_message(self, *_):
            pass

    with ThreadingHTTPServer(('127.0.0.1', 0), Handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'http://127.0.0.1:{server.server_port}', connections
        finally:
            server.shutdown()


@contextmanager
def model_server():
    requests = []

    class Handler(BaseHTTPRequestHandler):
        def do_POST(self):
            body = json.loads(self.rfile.read(int(self.headers['content-length'])))
            requests.append(body['model'])
            self.send_response(200)
            self.send_header('Content-Type', 'text/event-stream')
            self.end_headers()
            chunk = {'id': 'test', 'model': body['model'], 'choices': [
                {'index': 0, 'delta': {'role': 'assistant', 'content': 'OK'}, 'finish_reason': 'stop'}
            ]}
            self.wfile.write(('data: ' + json.dumps(chunk) + '\n\ndata: [DONE]\n\n').encode())

        def log_message(self, *_):
            pass

    # DSH adds 127.0.0.1 to the child's NO_PROXY automatically. A second loopback
    # address lets the test turn the match on and off without external DNS.
    with ThreadingHTTPServer(('127.0.0.2', 0), Handler) as server:
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            yield f'127.0.0.2:{server.server_port}', requests
        finally:
            server.shutdown()


def prompt(url, cwd):
    parsed = urlsplit(url)
    conn = http.client.HTTPConnection(parsed.hostname, parsed.port, timeout=10)
    try:
        conn.request('GET', parsed.path + '?' + parsed.query)
        reply = conn.getresponse()
        cookie = reply.getheader('set-cookie').split(';')[0]
        reply.read()

        def rpc(method, request):
            body = dict(type='client-request', rpcId=str(uuid4()), method=method,
                        payload={'args': {'request': request}})
            conn.request('POST', '/api/' + method, json.dumps(body),
                         {'content-type': 'application/json', 'Cookie': cookie})
            result = json.load(conn.getresponse())['result']
            if not result['ok']:
                raise RuntimeError(result['error'])
            return result['value']

        sid = rpc('session/create', {'cwd': str(cwd)})['sessionId']
        rpc('session/selectModel', dict(sessionId=sid, provider='openrouter', model='openai/gpt-6.1-sol'))
        rpc('session/prompt', dict(sessionId=sid, requestId=str(uuid4()), mode='queue',
                                   content=[{'type': 'text', 'text': 'Reply OK.'}]))
        return sid
    finally:
        conn.close()


def verify(root, args):
    home = root / 'home'
    profile = home / 'profiles/web'
    profile.mkdir(parents=True)
    (profile / 'cordis.yml').write_text('[]\n')
    (profile / 'package.json').write_text(json.dumps({
        'name': 'verification-web', 'private': True,
        'dependencies': {'billion-context': 'link:' + str(args.bili)},
        'dsh': {'profile': {'bundles': ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', 'billion-context']}}
    }))
    env = {k: os.environ[k] for k in ('PATH', 'HOME') if k in os.environ}
    env.update({f'XDG_{key}_HOME': str(root / key.lower()) for key in ('CONFIG', 'DATA', 'STATE', 'CACHE')})
    env.update(DSH_HOME=str(home), DSH_TELEMETRY_DISABLED='1', ACP_AUTO_UPDATE='0',
               BILI_ADVISORY_CHECK='0', BILI_RELEASE_NOTES_CHECK='0', OPENROUTER_API_KEY='local-test')
    subprocess.run(['npm', 'pack', '--cache', str(root / 'cache/npm'), '--pack-destination', str(root)],
                   cwd=ROOT, env=env, stdout=subprocess.DEVNULL, check=True)
    subprocess.run([args.dsh, 'plugin', '--profile', 'web', 'add', str(next(root.glob('*.tgz')))],
                   env=env, cwd=root, check=True)
    bundles = json.loads((profile / 'package.json').read_text())['dsh']['profile']['bundles']
    assert bundles[-2:] == ['billion-context', PACKAGE], bundles
    patch = """
- id: llm-pi-ai
  config:
    providers:
      openrouter:
        apiKeyEnv: OPENROUTER_API_KEY
        baseURL: http://MODEL_ADDRESS/api/v1
        models: [{ id: openai/gpt-6.1-sol, contextWindow: 1050000, maxTokens: 128000 }]
        retryPolicy: { mode: normal, maxRetries: 0 }
"""
    cfg = root / 'config/billion-context/billion-context.json'
    cfg.parent.mkdir(parents=True, exist_ok=True)
    log = root / 'state/billion-context/bili.log'
    with (model_server() as (target, requests), proxy(target) as (auto, auto_hits),
          proxy(target) as (manual, manual_hits)):
        (profile / 'cordis.patch.yml').write_text(patch.replace('MODEL_ADDRESS', target))
        for mode, bypass in [('auto', False), ('manual', False), ('direct', False), ('auto', True)]:
            cfg.write_text(json.dumps(dict(upstreamProxyMode=mode, upstreamProxy=manual)))
            offset = log.stat().st_size if log.exists() else 0
            auto_hits.clear()
            manual_hits.clear()
            requests.clear()
            local_env = dict(env, HTTPS_PROXY=auto, HTTP_PROXY=auto,
                             NO_PROXY='localhost,127.0.0.1' + (',127.0.0.2' if bypass else ''))
            output = root / 'web.log'
            with output.open('w') as stdout:
                host = subprocess.Popen([args.dsh, 'web', '--no-open', '--port', '0'],
                                        env=local_env, cwd=root, stdout=stdout, stderr=stdout)
                try:
                    def startup():
                        if host.poll() is not None:
                            raise RuntimeError('DSH exited during startup')
                        return re.search(r'dsh web: (http://\S+)', output.read_text())
                    url = wait_for(startup, 'DSH Web').group(1)
                    def current_log():
                        with log.open('rb') as f:
                            f.seek(offset)
                            return f.read().decode(errors='replace')
                    def ready():
                        return log.exists() and re.search(r'acp-proxy .*?\(pid (\d+).*? listening on', current_log())
                    pid = int(wait_for(ready, 'managed bili').group(1))
                    sid = prompt(url, root)
                    wait_for(lambda: 'openai/gpt-6.1-sol' in requests, 'model POST')
                    if mode == 'manual' or (mode == 'auto' and not bypass):
                        expected, other = (manual_hits, auto_hits) if mode == 'manual' else (auto_hits, manual_hits)
                        wait_for(lambda: target in expected, 'model CONNECT on the selected proxy')
                        assert target not in other
                        source = 'web-manual' if mode == 'manual' else 'HTTP_PROXY'
                    else:
                        source = 'no-proxy' if bypass else 'direct'
                        assert target not in auto_hits + manual_hits
                    wait_for(lambda: any(sid in line and '[upstream-proxy]' in line
                                         and f'(source={source})' in line
                                         for line in current_log().splitlines()), 'bili route source')
                    assert len(re.findall(r'acp-proxy .*?\(pid \d+.*? listening on', current_log())) == 1
                finally:
                    host.send_signal(signal.SIGTERM)
                    try:
                        host.wait(timeout=18)
                    except subprocess.TimeoutExpired:
                        host.kill()
                        host.wait()
                        raise
                wait_for(lambda: not Path(f'/proc/{pid}').exists(), 'relay cleanup')
                print(mode, 'NO_PROXY match' if bypass else '', 'passed', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--dsh', default=shutil.which('dsh'), required=not shutil.which('dsh'))
    parser.add_argument('--bili', type=Path, required=True, help='Installed billion-context package directory')
    args = parser.parse_args()
    args.bili = args.bili.resolve(strict=True)
    with tempfile.TemporaryDirectory(prefix='dsh-bili-profile-') as directory:
        verify(Path(directory), args)
