#!/usr/bin/env python3
"""Monta a narracao de uma historia colando pedacos de gravacoes (voz nova e falas ja gravadas), sem mexer no som deles.

Uso: python3 ferramentas/montar_falas.py historias/02-trovao [--provisorio]
Le falas.json: {"fontes": {"nome": "arquivo de audio"}, "final": segundos, "falas": [[id, [[texto, silencio_antes, fonte, ini, fim], ...]], ...]}
  - fonte "=n4.0" pega a fala n4, pedaco 0, da historia 01 (narracao.flac + tempo.json dela)
  - ini/fim em segundos dentro da fonte; sem eles (ou com --provisorio) o tempo e estimado pelo tamanho do texto
Grava tempo.json e narracao.flac (48 kHz). So corta, iguala o volume e cola com bordas de 8 ms: nada de esticar ou mudar o tom.
"""
import json, os, re, sys
import numpy as np
from scipy import signal
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from encaixar_voz import ler, HQ  # noqa: E402

H = sys.argv[1].rstrip('/'); PROV = '--provisorio' in sys.argv; J = json.load(open(f'{H}/falas.json')); BASE = os.path.join(os.path.dirname(H), '01-gravidade')
T1 = {f['id']: f for f in json.load(open(f'{BASE}/tempo.json'))['falas']}; cache = {}
sos = signal.butter(2, 60, 'highpass', fs=HQ, output='sos')


def audio(nome):
    if nome not in cache: cache[nome] = ler(nome, sr=HQ)
    return cache[nome]


def apara(x, corte=-46, folga=.03):
    """tira o silencio das pontas"""
    n = 240; m = len(x) // n; e = 20 * np.log10(np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)) + 1e-7); q = np.flatnonzero(e > max(corte, e.max() - 38)); f = int(folga * HQ)
    return x[max(0, q[0] * n - f):min(len(x), (q[-1] + 1) * n + f)] if len(q) else x


def forca(x):
    """volume so de onde ha voz"""
    n = 960; m = len(x) // n; r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1)); return np.sqrt((r[r > r.max() * .15] ** 2).mean())


def trecho(fonte, a, b):
    if fonte.startswith('='):
        i, k = fonte[1:].rsplit('.', 1); f, k = T1[i], int(k); a = f['pedacos'][k]['ini'] - .03; b = f['pedacos'][k + 1]['ini'] - .015 if k + 1 < len(f['pedacos']) else f['fim'] + .12; x = audio(f'{BASE}/narracao.flac')
    else: x = audio(os.path.expandvars(J['fontes'][fonte]))
    return apara(signal.sosfiltfilt(sos, x[int(a * HQ):int(b * HQ)]))


t, saida, partes = 0., [], []
for ident, ps in J['falas']:
    o = {'id': ident, 'pedacos': []}
    for p in ps:
        txt, antes, fonte, a, b = (p + [None] * 5)[:5]; t += antes; real = fonte and (fonte.startswith('=') or (a is not None and not PROV)); x = trecho(fonte, a, b) if real else None
        d = len(x) / HQ if real else .22 + len(re.sub(r'[*]', '', txt)) / 15.5
        o['pedacos'].append({'txt': txt, 'ini': round(t, 3)}); o.setdefault('ini', round(t, 3)); t += d; o['fim'] = round(t, 3)
        if real: partes.append((o['pedacos'][-1]['ini'], x))
    saida.append(o)
dur = round(t + J['final'], 2); y = np.zeros(int(dur * HQ) + HQ); alvo = .075
for ini, x in partes:
    x = x * (alvo / forca(x)); b = int(.008 * HQ); x[:b] *= np.linspace(0, 1, b); x[-b:] *= np.linspace(1, 0, b); i = int(ini * HQ); y[i:i + len(x)] += x
y = y[:int(dur * HQ)]; pico = np.abs(y).max(); y *= min(1, .89 / max(pico, 1e-9)); print(f'{dur:.2f} s, {len(partes)} pedacos com voz, pico {np.abs(y).max():.2f}')
json.dump({'duracao': dur, 'falas': saida}, open(f'{H}/tempo.json', 'w'), ensure_ascii=False, indent=1)
import subprocess  # noqa: E402
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(HQ), '-ac', '1', '-i', '-', f'{H}/narracao.flac'], input=(np.clip(y, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
