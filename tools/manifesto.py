#!/usr/bin/env python3
"""Escreve assets/manifesto.json: lista de texturas, monstro e sons com o tamanho de cada arquivo
(o jogo usa para mostrar o progresso do download)."""
import json
import os

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets')


def main():
    man = {'versao': 1, 'texturas': {}, 'monstro': {}, 'personagem': {}, 'sons': {}}
    tex_info = json.load(open(os.path.join(RAIZ, 'tex', 'texturas.json')))
    for nome, info in sorted(tex_info.items()):
        e = {'media': info['media'], 'rug': info['rug'], 'aspecto': info.get('aspecto', 1), 'bytes': {}}
        if info.get('tingir'):
            e['tingir'] = True
        for niv in ('4k', '2k', '1k', '512'):
            b = {}
            for k in ('cor', 'nor', 'rug'):
                p = os.path.join(RAIZ, 'tex', niv, f'{nome}_{k}.jpg')
                if os.path.exists(p):
                    b[k] = os.path.getsize(p)
            if len(b) == 3:
                e['bytes'][niv] = b
        man['texturas'][nome] = e
    for niv in ('ultra', 'alta', 'baixa'):
        p = os.path.join(RAIZ, 'monstro', f'ouvinte_{niv}.bin')
        if os.path.exists(p):
            man['monstro'][niv] = {'arquivo': f'ouvinte_{niv}.bin', 'bytes': os.path.getsize(p)}
    for niv in ('alta', 'baixa'):
        p = os.path.join(RAIZ, 'personagem', f'explorador_{niv}.bin')
        if os.path.exists(p):
            man['personagem'][niv] = {'arquivo': f'explorador_{niv}.bin', 'bytes': os.path.getsize(p)}
    vj = os.path.join(RAIZ, 'voz', 'voz.json')  # narrador e fitas gravadas (baixam sob demanda)
    if os.path.exists(vj):
        man['voz'] = json.load(open(vj))
    som = os.path.join(RAIZ, 'som')
    if os.path.isdir(som):
        info = {}
        ip = os.path.join(som, 'sons.json')
        if os.path.exists(ip):
            info = json.load(open(ip))
        for arq in sorted(os.listdir(som)):
            if arq.endswith(('.mp3', '.ogg', '.m4a')):
                nome = os.path.splitext(arq)[0]
                man['sons'][nome] = {'arquivo': arq, 'bytes': os.path.getsize(os.path.join(som, arq)), **info.get(nome, {})}
    with open(os.path.join(RAIZ, 'manifesto.json'), 'w') as f:
        json.dump(man, f, indent=1, ensure_ascii=False)
    tot = 0
    for d, _, fs in os.walk(RAIZ):
        tot += sum(os.path.getsize(os.path.join(d, x)) for x in fs)
    print(f'manifesto: {len(man["texturas"])} texturas, {len(man["monstro"])} monstros, {len(man["personagem"])} personagens, {len(man["sons"])} sons; assets = {tot / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
