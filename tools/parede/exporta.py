# exporta.py — a queda simulada (simula.py) vira motor/30_parede_dados.js: posicoes e giros em 30 quadros por segundo.
# uso: python3 tools/parede/exporta.py sim.json texturas.json
import json, sys, base64, math, os
import numpy as np
S = json.load(open(sys.argv[1])); TX = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else {}
PASSO = 2; EP, EQ = 8000.0, 32000.0
I16, faixas, bat = [], [], []
for c in S['corpos']:
    n = c['n']
    if n < 0: continue
    T = np.array(S['traj'][n]); p, q = T[:, :3], T[:, 3:]
    for k in range(1, len(q)):                      # o mesmo giro sempre com o mesmo sinal (para misturar sem dar a volta)
        if np.dot(q[k], q[k - 1]) < 0: q[k] = -q[k]
    q /= np.linalg.norm(q, axis=1)[:, None]
    mexe = np.linalg.norm(np.diff(p, axis=0), axis=1) + 0.06 * np.linalg.norm(np.diff(q, axis=0), axis=1)
    ini = int(np.argmax(mexe > 1e-5)); fim = len(mexe) - int(np.argmax(mexe[::-1] > 4e-5)); a = max(0, ini - ini % PASSO); b = min(len(p) - 1, fim + PASSO); idx = list(range(a, b, PASSO)) + [len(p) - 1]
    faixas.append([a // PASSO, len(idx), len(I16) // 7])
    for k in idx: I16.extend([int(round(v * EP)) for v in p[k]] + [int(round(v * EQ)) for v in q[k]])
    # pancadas: onde a velocidade muda de repente
    v = np.diff(p, axis=0) * S['fps']; dv = np.linalg.norm(np.diff(v, axis=0) + np.array([0, 9.81 / S['fps'], 0]), axis=1); ult = -99
    for k in range(ini + 5, len(dv)):
        if dv[k] > 1.1 and k - ult > 8: ult = k; bat.append([round((k + 1) / S['fps'], 3)] + [round(float(x), 2) for x in p[k + 1]] + [round(float(min(1, dv[k] / 5)), 2)])
bat.sort(); jun = []
for e in bat:                                       # junta as que caem quase juntas
    if jun and e[0] - jun[-1][0] < 0.045: jun[-1][4] = round(min(1, math.hypot(jun[-1][4], e[4])), 2)
    else: jun.append(e)
A = np.array(I16); assert np.abs(A).max() < 32768, np.abs(A).max()
KK = {'i': 0, 'm': 1, 'a': 2, 'b': 3}; corpos, n = [], 0
for c in S['corpos']:
    f = -1
    if c['n'] >= 0: f = n; n += 1
    corpos.append([KK[c['k']], c['r'], c['c'], c['g']] + [round(v, 4) for v in c['p']] + [round(v, 4) for v in c['q']] + [f, round(c['t0'], 3) if c['t0'] is not None else 0])
out = {'L': S['L'], 'H': S['H'], 'D': S['D'], 'J': S['J'], 'W': S['W'], 'ZC': S['ZC'], 'corte': S['corte'], 'qps': S['fps'] / PASSO, 'fim': len(S['traj'][0]) / S['fps'], 'ep': EP, 'eq': EQ, 'golpes': S['golpes'], 'p0': S['p0'], 'tarde': list(S['tarde'].values()), 'corpos': corpos, 'faixas': faixas, 'pancadas': jun}
b64 = base64.b64encode(A.astype('<i2').tobytes()).decode()
raiz = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
with open(os.path.join(raiz, 'motor/30_parede_dados.js'), 'w') as f:
    f.write('// parede_dados.js — queda dos tijolos do porao, simulada (tools/parede: nao editar a mao)\nJ.PAREDE_DADOS = ' + json.dumps(out, separators=(',', ':')) + ';\nJ.PAREDE_DADOS.traj = \'' + b64 + '\';\nJ.PAREDE_DADOS.tex = ' + json.dumps(TX, separators=(',', ':')) + ';\n')
print('corpos', len(corpos), 'caem', n, 'pancadas', len(jun), 'KB', len(b64) // 1024)
