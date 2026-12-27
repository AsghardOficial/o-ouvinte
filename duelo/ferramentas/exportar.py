"""Exporta os lutadores para dados/*.json (cabecalho JSON + vetores compactos).
Uso: python exportar.py [breu] [bronze]"""
import base64
import json, os, struct, sys
import numpy as np
import escultura as E

AQUI = os.path.dirname(os.path.abspath(__file__))
SAIDA = os.path.join(AQUI, '..', 'dados')


def salvar(arq, partes, ossos, extra):
    m = E.juntar(partes)
    v, n = m['v'].astype(np.float32), m['n']
    lo, hi = v.min(0), v.max(0)
    q = np.round((v - lo) / (hi - lo) * 65535).astype(np.uint16)
    nn = np.round(np.clip(n, -1, 1) * 32767).astype(np.int16)
    # 4 ossos mais fortes
    W = m['w']
    i = np.argsort(-W, 1)[:, :4]
    w = np.take_along_axis(W, i, 1)
    w /= w.sum(1, keepdims=True)
    w8 = np.floor(w * 255).astype(int)
    w8[:, 0] += 255 - w8.sum(1)
    cor = np.concatenate([np.clip(m['c'], 0, 1), np.clip(m['ao'], 0, 1)[:, None]], 1)
    cor = np.round(cor * 255).astype(np.uint8)
    mt = m['m'].copy()
    mt[:, 1:] = np.clip(mt[:, 1:], 0, 1) * 255
    mt = np.round(mt).astype(np.uint8)
    uv = np.round(np.clip(m['uv'], 0, 1) * 65535).astype(np.uint16)
    f = m['f'].astype(np.uint32 if len(v) > 65535 else np.uint16)
    nomes = list(ossos)
    vet, bufs, off = {}, [], 0
    for k, a in (('pos', q), ('nor', nn), ('osso', i.astype(np.uint8)), ('peso', w8.astype(np.uint8)), ('cor', cor),
                 ('mat', mt), ('uv', uv), ('idx', f.reshape(-1))):
        b = np.ascontiguousarray(a).tobytes()
        b += b'\0' * (-len(b) % 4)
        vet[k] = [str(a.dtype), off, int(a.size)]
        bufs.append(b)
        off += len(b)
    cab = dict(lo=lo.tolist(), hi=hi.tolist(), n=len(v), vet=vet,
               ossos=[[o, nomes.index(p) if p else -1, [round(float(x), 5) for x in c]] for o, (p, c) in ossos.items()],
               partes=[], **extra)
    base = 0
    for p in partes:
        cab['partes'].append([p['nome'], base * 3, len(p['f']) * 3])
        base += len(p['f'])
    j = json.dumps(cab, separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    os.makedirs(SAIDA, exist_ok=True)
    tudo = b'DUEL' + struct.pack('<I', len(j)) + j + b''.join(bufs)
    with open(os.path.join(SAIDA, arq), 'w') as a:      # base64 dentro de JSON: abre em qualquer hospedagem
        json.dump({'formato': 'malha e esqueleto em binario, base64; quem le e js/modelo.js', 'dados': base64.b64encode(tudo).decode()}, a)
    print(arq, 'vert', len(v), 'tri', len(m['f']), 'KB', (8 + len(j) + off) // 1024)


if __name__ == '__main__':
    quais = [a for a in sys.argv[1:] if not a.startswith('-')] or ['bronze', 'breu']
    for q in quais:
        mod = __import__(q)
        for suf, det in (('', 1.), ('_leve', .30)):
            if suf and '-rapido' in sys.argv:
                continue
            E.DET = det
            salvar(q + suf + '.json', mod.montar(det), mod.OSSOS, dict(medidas=mod.MEDIDAS))
