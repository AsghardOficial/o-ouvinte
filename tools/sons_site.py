#!/usr/bin/env python3
# Prepara os sons que o site baixa (cada som num arquivo; nada mais fica dentro do index.html):
#   assets/sons1/...   a versao normal (a mesma mistura que ja se ouvia: volumes nivelados)
#   assets/sons1l/...  a versao leve do Modo desempenho: mono, 22 kHz, 32k (musicas 40k)
# e anota os tamanhos no assets/manifesto.json (bytes e leve). Precisa do ffmpeg.
# uso: python3 tools/sons_site.py            (so refaz o que falta)
# Som novo ou trocado: ponha em assets/som, apague o de mesmo nome das duas pastas... e use OUTRO nome de pasta
# (PASTA abaixo) se ele ja estava publicado, porque o navegador guarda o antigo.
import json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); A = os.path.join(R, 'assets')
PASTA, LEVE = 'sons1', 'sons1l'
def lista():
    for d in ('som', 'voz', 'p2/som', 'p2/voz'):
        for raiz, _, fs in os.walk(os.path.join(A, d)):
            for f in sorted(fs):
                if f.endswith('.mp3'): yield os.path.relpath(os.path.join(raiz, f), A)
def dur(p):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p], capture_output=True, text=True).stdout or 0)
def faz(rel):
    n, l = os.path.join(A, PASTA, rel), os.path.join(A, LEVE, rel)
    if not os.path.exists(n): os.makedirs(os.path.dirname(n), exist_ok=True); open(n, 'wb').write(open(os.path.join(A, rel), 'rb').read())
    if not os.path.exists(l):
        os.makedirs(os.path.dirname(l), exist_ok=True); longo = dur(n) > 20
        subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', n, '-map', '0:a', '-map_metadata', '-1', '-ac', '1', '-ar', '22050', '-b:a', '40k' if longo else '32k', l], check=True)
        if os.path.getsize(l) >= os.path.getsize(n): open(l, 'wb').write(open(n, 'rb').read())
    return rel, os.path.getsize(n), os.path.getsize(l)
if __name__ == '__main__':
    with ThreadPoolExecutor(4) as ex: res = {r: (a, b) for r, a, b in ex.map(faz, list(lista()))}
    c = os.path.join(A, 'manifesto.json'); m = json.load(open(c, encoding='utf-8'))
    for k, v in m['sons'].items(): v['bytes'], v['leve'] = res['som/' + v['arquivo']]
    m['pastaSons'] = [PASTA, LEVE]
    json.dump(m, open(c, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(res), 'sons;', 'normal %.1f MB, leve %.1f MB' % tuple(sum(v[i] for v in res.values()) / 1e6 for i in (0, 1)))
