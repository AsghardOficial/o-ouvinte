# gerar.py — modela os objetos e guarda cada um em <pasta>/<nome>.npz:  blender -b -P tools/moveis/gerar.py -- <pasta> nome nome ... (sem nomes = todos)
import sys, os, time, importlib
AQ = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, AQ); import numpy as np, base
a = sys.argv[sys.argv.index('--') + 1:]; pasta = a[0]; os.makedirs(pasta, exist_ok=True); L = {}
for arq in sorted(f[:-3] for f in os.listdir(AQ) if f.startswith('pecas_') and f.endswith('.py')):
    md = importlib.import_module(arq); L.update(getattr(md, 'TODOS', {k: v for k, v in vars(md).items() if callable(v) and getattr(v, '__module__', '') == arq and getattr(v, '__code__', None) and v.__code__.co_argcount == 0}))
for n in (a[1:] or list(L)):
    if n not in L: print('??', n, sorted(L)); continue
    t = time.time(); base.limpa(); base.R = np.random.default_rng(abs(hash(n)) % 1000 if False else sum(map(ord, n))); r = L[n]()
    for m in (r if isinstance(r, list) else [r]):
        P = m.pronto(int(os.environ.get('RAIOS', '48'))); d = {'n': len(P), 'pontos': np.array([k + '=' + ','.join('%.5f' % x for x in v) for k, v in m.pontos.items()] or [''])}
        for i, p in enumerate(P): d.update({f'{i}_{k}': np.asarray(p[k], np.float32 if k != 'F' else np.int32) for k in 'VNUCF'}); d[f'{i}_g'] = p['g'] + '|' + p['m'] + '|' + ('1' if p['atlas'] else '0')
        np.savez_compressed(os.path.join(pasta, m.nome + '.npz'), **d); V = np.concatenate([p['V'] for p in P if p['g'] == 'fixo'] or [P[0]['V']]); print('##', m.nome, 'tris', sum(len(p['F']) for p in P), 'verts', sum(len(p['V']) for p in P), 'partes', len(P), 'cx', np.round(V.min(0), 3), np.round(V.max(0), 3), 'ao %.2f' % np.mean(np.concatenate([p['C'] for p in P])), '%.1fs' % (time.time() - t), flush=True)
