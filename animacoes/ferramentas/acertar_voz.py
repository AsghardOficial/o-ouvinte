#!/usr/bin/env python3
"""Deixa o jeito da narracao mais calmo e cheio sem mudar o comeco de nenhuma legenda (o render continua valendo).
Uso: python3 ferramentas/acertar_voz.py historias/01-gravidade entrada.flac [--tom -0.5] [--calma 1.14] [--refs voz.wav]
Cada pedaco e esticado para dentro do silencio que vem depois dele (no maximo "calma" vezes); com --refs, o equilibrio
de grave/medio/agudo chega perto do audio de referencia. Grava narracao.flac na pasta da historia."""
import argparse, json, os, subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from scipy import signal
SR = 48000
a = argparse.ArgumentParser(); a.add_argument('pasta'); a.add_argument('entrada'); a.add_argument('--tom', type=float, default=-.5); a.add_argument('--calma', type=float, default=1.14); a.add_argument('--refs'); a.add_argument('--saida'); o = a.parse_args()
le = lambda f, *e: np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', *(['-i', f] if isinstance(f, str) else ['-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-']), *e, '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], input=None if isinstance(f, str) else f.astype('<f4').tobytes(), capture_output=True, check=True).stdout, '<f4').astype(float)
x = le(o.entrada); T = json.load(open(f'{o.pasta}/tempo.json')); ps = [p['ini'] for f in T['falas'] for p in f['pedacos']] + [T['duracao']]
env = np.sqrt(np.maximum(signal.sosfiltfilt(signal.butter(1, 40, fs=SR, output='sos'), x ** 2), 0)); forte = env > np.percentile(env[env > .01], 90) * .05
def pedaco(k):
    i = int((ps[k] - .03) * SR); j = int((ps[k + 1] - .03) * SR); v = np.flatnonzero(forte[i:j]); fim = min(j, i + v[-1] + int(.05 * SR)); vao = (j - fim) / SR; d = (fim - i) / SR
    q = min(o.calma, 1 + max(0, min(vao * .55, vao - .13)) / d); y = le(x[i:fim], '-af', f'rubberband=tempo={1 / q}:pitch={2 ** (o.tom / 12)}:formant=preserved:pitchq=quality:transients=smooth')
    n = 240; y = y[:j - i].copy(); y[:n] *= np.linspace(0, 1, n); y[-n:] *= np.linspace(1, 0, n); return i, y, q
z = np.zeros(len(x))
with ThreadPoolExecutor(3) as e: R = list(e.map(pedaco, range(len(ps) - 1)))
for i, y, q in R: z[i:i + len(y)] += y[:len(z) - i]
if o.refs:
    r = le(o.refs); C = np.array([110, 200, 320, 500, 800, 1260, 2000, 3150, 5000, 8000]); W = lambda s: signal.welch(s[np.abs(s) > 0], SR, nperseg=4096)
    F, A = W(z); _, B = W(r); f = lambda P: np.array([10 * np.log10(P[(F >= c / 1.26) & (F < c * 1.26)].mean()) for c in C]); g = f(B) - f(A); g = np.clip((g - g[2:6].mean()) * .6, -5, 4); print('ajuste por faixa (dB):', dict(zip(C.tolist(), g.round(1).tolist())))
    h = signal.firwin2(4097, np.r_[0, 40, C, 12000, SR / 2] / (SR / 2), 10 ** (np.r_[0, 0, g, g[-1], g[-1]] / 20)); z = signal.fftconvolve(z, h, 'same')
z *= np.sqrt((x[np.abs(x) > .01] ** 2).mean() / (z[np.abs(z) > .01] ** 2).mean()); z = np.tanh(z * 1.02) / 1.02
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-', '-sample_fmt', 's16', o.saida or f'{o.pasta}/narracao.flac'], input=np.clip(z, -1, 1).astype('<f4').tobytes(), check=True); print('esticou em media %.0f%%' % (np.mean([q - 1 for *_, q in R]) * 100))
