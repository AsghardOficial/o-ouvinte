"""Ajusta o volume de cada fala do narrador ao da trilha naquele instante (grava "g" em voz.json).
   python nivelar_voz.py trilha.wav ../../som/voz"""
import sys, json, subprocess
from base import *
import soundfile as sf
y = sf.read(sys.argv[1], dtype='float32')[0].T; P = sys.argv[2]; L = json.load(open(P + '/voz.json')); s = signal.butter(2, [300 / (SR / 2), 3500 / (SR / 2)], 'band', output='sos')
def fala(x): x = np.atleast_2d(x); z = np.stack([signal.sosfilt(s, c) for c in x]); return 10 * np.log10((z ** 2).sum(0).mean() * (2 if len(x) == 1 else 1) + 1e-9)       # so a faixa em que a voz se entende
for c in L:
    v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{P}/{c["arq"]}', '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float); v = v[:-N(.9)]; a = N(c['T']); d = fala(v) - fala(y[:, a:a + len(v)]); g = float(np.clip(9 - d, -6.5, 3.4)); c['g'] = round(10 ** (g / 20), 2); print(f"{c['T']:7.2f} sobra {d:5.1f} dB  ajuste {g:5.1f}  fica {d + g:5.1f}  {c['txt'][:40]}")
json.dump(L, open(P + '/voz.json', 'w'), ensure_ascii=False, separators=(',', ':'))
