# monta.py — junta os objetos modelados (npz) em assets/moveis/<arquivo>.bin e atualiza o manifesto:
# python3 tools/moveis/monta.py <pasta dos npz> [arquivo sem .bin] [chave do manifesto: moveis (casa), casa (casa cheia e gavetas), shopping ou torre]
# posicao em 16 bits, normal em 2 bytes, textura em 16 bits, sombra/tinta em 1 ou 3 bytes, indices em delta; tudo comprimido (deflate)
import sys, os, json, zlib, numpy as np
RAIZ = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))); pasta = sys.argv[1]; nome = sys.argv[2] if len(sys.argv) > 2 else 'moveis2'; chave = sys.argv[3] if len(sys.argv) > 3 else 'moveis'
FOLHAS = {'moveis': (('folha', 'folha1'), ('quadros', 'quadros2'), ('folha2', 'folha2')), 'shopping': (('folha3', 'folha3'),), 'torre': (), 'casa': (('folha4', 'folha4'), ('folha4n', 'folha4n'), ('folha5', 'folha5'))}[chave]
def oct8(N):
    n = N / np.abs(N).sum(1, keepdims=True); u = n[:, :2].copy(); b = n[:, 2] < 0; u[b] = (1 - np.abs(n[b][:, 1::-1])) * np.where(n[b, :2] >= 0, 1, -1); return np.round(np.clip(u, -1, 1) * 127).astype(int)
def plano(a, by): # diferenca do anterior, em zigue-zague, um plano por byte
    a = np.asarray(a, np.int64); d = np.diff(np.concatenate([[0], a]))
    if by == 1: return (d & 255).astype(np.uint8).tobytes()
    d = ((d + 32768) & 65535) - 32768; z = np.where(d < 0, -d * 2 - 1, d * 2); return b''.join(((z >> (8 * k)) & 255).astype(np.uint8).tobytes() for k in range(2))
def ordem(F, n): # ordem dos vertices pela primeira vez que aparecem (o indice vira quase sempre "o proximo")
    _, i = np.unique(F.reshape(-1), return_index=True); o = F.reshape(-1)[np.sort(i)]; inv = np.full(n, -1); inv[o] = np.arange(len(o)); return o, inv[F]
def cache(F): # triangulos vizinhos em sequencia (guloso simples por vertice compartilhado)
    n = F.max() + 1; m = len(F); o = np.argsort(F.reshape(-1), kind='stable'); ini = np.searchsorted(F.reshape(-1)[o], np.arange(n + 1)); usado = np.zeros(m, bool); fila = []; saida = []; p = 0
    while len(saida) < m:
        while fila:
            t = fila.pop()
            if usado[t]: continue
            usado[t] = True; saida.append(t)
            for v in F[t]:
                for k in o[ini[v]:ini[v + 1]] // 3:
                    if not usado[k]: fila.append(k)
        while p < m and usado[p]: p += 1
        if p < m: fila.append(p)
    return F[np.array(saida)]
cab, dad, res = {}, [], []
for arq in sorted(f for f in os.listdir(pasta) if f.endswith('.npz')):
    d = np.load(os.path.join(pasta, arq)); P = []; nt = nv = 0
    for i in range(int(d['n'])):
        g, m, at = str(d[f'{i}_g']).split('|'); V, N, U, C, F = [d[f'{i}_{k}'] for k in 'VNUCF']
        if len(V) > 65535: raise SystemExit(arq + ': parte grande demais ' + m)
        o, F = ordem(cache(F), len(V)); V, N, U, C = V[o], N[o], U[o], C[o]; lo, hi = V.min(0), V.max(0); e = np.maximum(hi - lo, 1e-6); q = np.round((V - lo) / e * 65535).astype(int) - 32768
        if at == '1': u0, us = [0, 0], [1, 1]
        else: u0 = U.min(0); us = np.maximum(U.max(0) - u0, 1e-6)
        t = np.round((U - u0) / us * 65535).astype(int) - 32768; O = oct8(N); cinza = float(np.abs(C - C.mean(1, keepdims=True)).max()) < 2e-3; c8 = np.round(np.clip(C, 0, 1) * 255).astype(int); alto = np.maximum.accumulate(np.concatenate([[0], F.reshape(-1)[:-1] + 1])); fi = (alto - F.reshape(-1)).astype(np.int64); assert fi.min() >= 0
        dad += [plano(q[:, k], 2) for k in range(3)] + [plano(O[:, k], 1) for k in range(2)] + [plano(t[:, k], 2) for k in range(2)] + ([plano(c8[:, 0], 1)] if cinza else [plano(c8[:, k], 1) for k in range(3)]) + [(fi & 255).astype(np.uint8).tobytes(), (fi >> 8).astype(np.uint8).tobytes()]
        P.append([g, m, int(at), len(V), len(F), [round(float(x), 5) for x in lo], [round(float(x), 5) for x in e], [round(float(x), 5) for x in u0], [round(float(x), 5) for x in us], 1 if cinza else 3]); nt += len(F); nv += len(V)
    piv = {k: [float(x) for x in v.split(',')] for k, v in (s.split('=') for s in d['pontos'].tolist() if s)}; cab[arq[:-4]] = {'p': P, 'e': piv}; res.append((arq[:-4], nt, nv, len(P)))
h = json.dumps(cab, separators=(',', ':')).encode(); bruto = len(h).to_bytes(4, 'little') + h + b''.join(dad); z = zlib.compressobj(9, zlib.DEFLATED, -15, 9); comp = z.compress(bruto) + z.flush(); os.makedirs(os.path.join(RAIZ, 'assets/moveis'), exist_ok=True); sai = os.path.join(RAIZ, 'assets/moveis', nome + '.bin'); open(sai, 'wb').write(len(bruto).to_bytes(4, 'little') + comp)
mp = os.path.join(RAIZ, 'assets/manifesto.json'); man = json.load(open(mp)); mv = man.setdefault(chave, {}); mv['arquivo'] = nome + '.bin'; mv['bytes'] = len(comp) + 4; mv.update({n: {k: [f'{a}_{k}.webp', os.path.getsize(os.path.join(RAIZ, 'assets/moveis', f'{a}_{k}.webp'))] for k in ('1k', '2k') if os.path.exists(os.path.join(RAIZ, 'assets/moveis', f'{a}_{k}.webp'))} for n, a in FOLHAS}); json.dump(man, open(mp, 'w'), ensure_ascii=False, indent=1)
for r in res: print('%-18s %6d tri %6d vert %2d partes' % r)
print(nome + '.bin', len(comp) // 1024, 'KB de', len(bruto) // 1024, 'KB')
