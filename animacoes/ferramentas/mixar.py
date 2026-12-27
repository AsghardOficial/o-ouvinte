#!/usr/bin/env python3
"""Cria a trilha e os efeitos de uma historia e mistura com a narracao.  python3 ferramentas/mixar.py 01-gravidade --saida audio.wav
Le narracao.flac, tempo.json e planos.json (feito por renderizar.mjs --planos arquivo.json) e chama efeitos() e musica() do som.py da historia."""
import argparse, importlib.util, json, os, re, subprocess, sys, time
AQUI = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(AQUI, '..', 'motor'))
import numpy as np, som  # noqa: E402,E401
from scipy.io import wavfile  # noqa: E402
a = argparse.ArgumentParser(); a.add_argument('historia'); a.add_argument('--saida', default='audio.wav'); a.add_argument('--lufs', type=float, default=-14.); a.add_argument('--partes', action='store_true'); a.add_argument('--guarda', help='arquivo .npz com as pistas prontas (refaz so a mistura)'); o = a.parse_args()
H = os.path.join(AQUI, '..', 'historias', o.historia); t0 = time.time(); T = json.load(open(f'{H}/tempo.json')); PL = json.load(open(f'{H}/planos.json')); P = {p[0]: p[1] for p in PL}; FL = {f['id']: f for f in T['falas']}
F = lambda i, k=0: FL[i]['pedacos'][k]['ini']; e = importlib.util.spec_from_file_location('trilha', f'{H}/som.py'); m = importlib.util.module_from_spec(e); e.loader.exec_module(m)
m.B = {p[0]: [q[0] for q in p[3]] for p in PL if len(p) > 3}; m.V = [q for p in PL if len(p) > 4 for q in p[4]]; m.FIM = {p[0]: p[2] for p in PL}  # golpes, chicotes de camera e fim de cada plano
M = som.Mesa(T['duracao'])
if o.guarda and os.path.exists(o.guarda):
    z = np.load(o.guarda)
    for k in M.p: M.p[k], M.e[k] = z['p_' + k].astype(float), z['e_' + k].astype(float)
    M.cortes = [tuple(x) for x in z['cortes']] if 'cortes' in z else []
else:
    m.efeitos(M, P, F); m.musica(M, P, F)
    if o.guarda: np.savez(o.guarda, **{f'{t}_{k}': getattr(M, t)[k].astype(np.float32) for t in 'pe' for k in M.p}, cortes=np.array(M.cortes).reshape(-1, 3))
v = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{H}/narracao.flac', '-f', 's16le', '-ar', str(som.SR), '-ac', '1', '-'], capture_output=True, check=True).stdout, '<i2').astype(float) / 32768; v = som.nivela(som.amacia(v))
limpa = [(F(i, k) - .03, (FL[i]['pedacos'][k + 1]['ini'] if k + 1 < len(FL[i]['pedacos']) else FL[i]['fim']) + .02, q) for i, k, q in getattr(m, 'LIMPA', [])]  # palavras que caem junto de um golpe
y, fundo = M.mistura(v, limpa=limpa, vol=getattr(m, 'VOLUMES', (.52, .80, .30)))
def lufs(x): wavfile.write(o.saida, som.SR, (np.clip(x, -1, 1) * 32767).astype(np.int16)); r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', o.saida, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr; return float(re.findall(r'I:\s+(-?[\d.]+) LUFS', r)[-1]), float(re.findall(r'Peak:\s+(-?[\d.]+)', r)[-1])
db = lambda x: 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-9); print('volume medio (dB): voz %.1f  fundo %.1f  ' % (db(v * .8), db(fundo)) + '  '.join(f'{k} {db(q):.1f}' for k, q in M.p.items()))
g = 1.
for _ in range(3): L, pk = lufs(som.limita(som.borda(y, .01, .25) * g, .82)); print(f'{L:.1f} LUFS, pico {pk:.1f} dB'); g *= 10 ** ((o.lufs - L) / 20) if abs(L - o.lufs) > .3 else 1
if o.partes: wavfile.write(o.saida.replace('.wav', '_fundo.wav'), som.SR, (som.limita(fundo) * 32767).astype(np.int16))
print(f'pronto em {time.time() - t0:.0f} s: {o.saida}')
