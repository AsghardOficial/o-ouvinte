#!/usr/bin/env python3
# monta sons.mp3 (todos os sons, musicas e vozes de assets/ num arquivo so, ao lado do index.html)
# e atualiza o MANIFESTO_SONS dentro do index.html. Precisa do ffmpeg.
# Efeitos e vozes: mono 48k/32k. Musicas: estereo 72k. Fica o menor entre o original e o comprimido.
import os, json, struct, subprocess, tempfile, re, base64
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'assets')
MUSICAS = {'som/menu.mp3', 'som/cap1.mp3', 'som/cap2.mp3', 'som/cap3.mp3', 'som/cap4.mp3', 'som/prologo.mp3', 'som/epilogo.mp3', 'som/perseguicao.mp3', 'som/tensao.mp3', 'p2/som/tema_p2.mp3'}
arqs = []
for d in ['som', 'voz', 'p2/som', 'p2/voz']:
    for raiz, _, fs in os.walk(os.path.join(A, d)):
        arqs += [os.path.relpath(os.path.join(raiz, f), A) for f in sorted(fs) if f.endswith('.mp3')]
arqs.sort()
tmp = tempfile.mkdtemp()
def comprimir(rel):
    o = os.path.join(tmp, rel.replace('/', '__'))
    a = ['-ac', '2', '-ar', '44100', '-b:a', '72k'] if rel in MUSICAS else ['-ac', '1', '-ar', '24000', '-b:a', '32k'] if '/voz/' in '/' + rel else ['-ac', '1', '-ar', '32000', '-b:a', '48k']
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', os.path.join(A, rel)] + a + [o], check=True)
    b = open(os.path.join(A, rel), 'rb').read(); c = open(o, 'rb').read()
    return rel, c if len(c) < len(b) else b
with ThreadPoolExecutor(8) as ex: res = dict(ex.map(comprimir, arqs))
idx, dados = {}, bytearray()
for rel in arqs: idx[rel] = [len(dados), len(res[rel])]; dados += res[rel]
h = json.dumps(idx, separators=(',', ':')).encode()
pacote = struct.pack('<I', len(h)) + h + bytes(dados)
m = json.load(open(os.path.join(A, 'manifesto.json')))
for n, s in m['sons'].items(): s['bytes'] = idx['som/' + s['arquivo']][1]
red = json.dumps({'versao': m['versao'], 'soSons': True, 'texturas': {}, 'monstro': {}, 'personagem': {}, 'sons': m['sons'], 'voz': m['voz']}, separators=(',', ':'), ensure_ascii=False)
p = os.path.join(R, 'index.html'); s = open(p, encoding='utf-8').read()
s, n = re.subn(r'window\.MANIFESTO_SONS = \{.*?\};\n', lambda _: 'window.MANIFESTO_SONS = ' + red + ';\n', s, count=1, flags=re.S)
s, n2 = re.subn(r'<script>window\.SONS_B64 = "[^"]*";</script>\n', lambda _: '<script>window.SONS_B64 = "' + base64.b64encode(pacote).decode() + '";</script>\n', s, count=1, flags=re.S)
assert n == 1 and n2 == 1; open(p, 'w', encoding='utf-8').write(s)
print(len(arqs), 'sons ->', round(len(pacote) / 1e6, 1), 'MB, embutidos no index.html')
