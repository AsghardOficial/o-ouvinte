#!/usr/bin/env python3
"""Troca so o comeco da narracao por uma gravacao nova, sem mexer no tempo do resto (os quadros ja renderizados continuam valendo).
Uso: python3 ferramentas/trocar_comeco.py historias/01-gravidade BASE voz.mp3 palavras.json --ate c1 --vaos "n1:1=0,n2:0=.3,..."
BASE = pasta com narracao.flac + tempo.json da historia inteira (encaixar_voz.py --saida BASE). palavras.json = lista "words" que o ElevenLabs
devolve com a gravacao ([{text,start,end}]). --vaos: silencio extra (s) antes de cada pedaco, frase:pedaco=segundos."""
import argparse, json, os, re, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from encaixar_voz import HQ, ler, grava_voz, pedaco
a = argparse.ArgumentParser(); [a.add_argument(k) for k in ('pasta', 'base', 'voz', 'palavras')]; a.add_argument('--ate', default='c1'); a.add_argument('--vaos', default=''); o = a.parse_args()
rot = json.load(open(f'{o.pasta}/roteiro.json', encoding='utf-8'))['falas']; T = json.load(open(f'{o.base}/tempo.json', encoding='utf-8')); B = ler(f'{o.base}/narracao.flac', sr=HQ); X = ler(o.voz, sr=HQ)
W = json.load(open(o.palavras, encoding='utf-8')); n = max(i for i, w in enumerate(W) if ']' in w['text']) + 1 if any(']' in w['text'] for w in W) else 0; W = W[n:]
novas = rot[:[r[0] for r in rot].index(o.ate)]; vaos = {k: float(v) for k, v in (p.split('=') for p in o.vaos.split(',') if p)}; fim = next(f['ini'] for f in T['falas'] if f['id'] == o.ate)
env = np.sqrt(np.convolve(X ** 2, np.ones(480) / 480, 'same')); ps = []; i = 0  # onde comeca cada pedaco na gravacao: a primeira palavra dele, no ponto mais quieto antes dela
for q, x, _ in novas:
    for k, p in enumerate(x.split('/')):
        s = W[i]['start']; ant = W[i - 1]['end'] if i else 0; u, v = int(max(ant - .06, s - .30, 0) * HQ), int((s + .05) * HQ); c = u + int(np.argmin(env[u:v:48])) * 48 if i else int(max(0, s - .05) * HQ)
        z = c + int(np.argmax(env[c:c + HQ // 2] > .012)); ps.append((q, k, pedaco(p), c, max(c, z - int(.02 * HQ)))); i += len(pedaco(p).split())
assert i == len(W), f'o roteiro tem {i} palavras e a gravacao {len(W)}'
t = int(.35 * HQ); out = [np.zeros(t)]; falas = []; r = int(.006 * HQ)
for j, (q, k, txt, c, z) in enumerate(ps):
    e = ps[j + 1][3] if j + 1 < len(ps) else len(X); y = X[c if j else z:e].copy(); ini0 = c if j else z; y[:r] *= np.linspace(0, 1, r); y[-r:] *= np.linspace(1, 0, r); s = np.zeros(int(vaos.get(f'{q}:{k}', 0) * HQ)); out += [s, y]; t += len(s); at = t + z - ini0; t += len(y)
    d = np.flatnonzero(env[ini0:e] > .012); f = round((t - len(y) + d[-1]) / HQ, 3)
    if k == 0: falas.append({'id': q, 'ini': round(at / HQ, 3), 'fim': f, 'pedacos': []})
    falas[-1]['pedacos'].append({'txt': txt, 'ini': round(at / HQ, 3)}); falas[-1]['fim'] = f
C = np.concatenate(out); C *= .15 / np.sqrt((C[np.abs(C) > .01] ** 2).mean()); L = int((fim - .02) * HQ); print('\n'.join(f"{f['id']} {f['ini']:6.2f} -> {f['fim']:6.2f}  " + ' | '.join(f"{p['ini']:.2f} {p['txt']}" for p in f['pedacos']) for f in falas)); print(f'fala nova acaba em {falas[-1]["fim"]:.2f}; {o.ate} comeca em {fim:.2f}'); assert falas[-1]['fim'] < fim - .15, 'nao coube: diminua os vaos'
Y = B.copy(); Y[:L] = 0; m = min(L, len(C)); Y[:m] = C[:m]; grava_voz(Y, f'{o.pasta}/narracao.flac'); T['falas'] = falas + T['falas'][[f['id'] for f in T['falas']].index(o.ate):]
json.dump(T, open(f'{o.pasta}/tempo.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
