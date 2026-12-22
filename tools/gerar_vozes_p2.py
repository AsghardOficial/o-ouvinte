#!/usr/bin/env python3
"""Gera as vozes da Parte 2 (A Torre de Kestrel Ridge) com o Kokoro-82M, offline.

Le as falas e as fitas direto de parte2/80_dados.js (via node) e grava:
 - assets/p2/voz/<id>.mp3          uma fala (voz limpa; o jogo aplica o efeito de radio/telefone na hora)
 - assets/p2/voz/fita_<id>.mp3     cada fita de Michael, ja com som de cassete
 - assets/p2/info.json             duracao das falas e inicio/fim de cada trecho das fitas (para as legendas)

Cada personagem tem um timbre (mistura de vozes, tom e velocidade): o prefixo do id diz quem fala.
Uso:  KOKORO_DIR=/caminho python3 tools/gerar_vozes_p2.py [ids...]
"""
import json
import os
import subprocess
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gerar_narracao as gn  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SAIDA = os.path.join(RAIZ, 'assets', 'p2', 'voz')
SR = gn.SR

# timbres: Ethan (24), Robert (46, grave e seco), Daniel (32), Thomas (48, mais lento), Clara (irma),
# Michael (29, nas fitas e no radio) e a voz desconhecida
gn.PAPEIS.update({
    'p2_ethan': {'voz': {'pm_alex': 1.0}, 'vel': 0.97, 'tom': 0.3},
    'p2_robert': {'voz': {'pm_santa': 0.75, 'pm_alex': 0.25}, 'vel': 0.9, 'tom': -1.8},
    'p2_daniel': {'voz': {'pm_santa': 0.4, 'pm_alex': 0.6}, 'vel': 0.93, 'tom': -0.7},
    'p2_thomas': {'voz': {'pm_santa': 1.0}, 'vel': 0.86, 'tom': -2.6},
    'p2_clara': {'voz': {'pf_dora': 1.0}, 'vel': 1.0, 'tom': 1.6},
    'p2_michael': {'voz': {'pm_alex': 0.7, 'pm_santa': 0.3}, 'vel': 0.92, 'tom': -0.3},
    'p2_voz': {'voz': {'pm_santa': 0.8, 'pm_alex': 0.2}, 'vel': 0.78, 'tom': -3.6},
})
PREFIXO = {'e': 'p2_ethan', 'r': 'p2_robert', 'd': 'p2_daniel', 't': 'p2_thomas', 'c': 'p2_clara', 'm': 'p2_michael', 'x': 'p2_voz'}


def ler_dados():
    js = r"""
    global.J = { p2: { FALAS: {}, ITENS: {}, DOCS: {}, estado: { dia: 1, flags: {} }, ui: {} } };
    require(process.argv[1]);
    console.log(JSON.stringify({ falas: J.p2.FALAS, fitas: J.p2.FITAS }));
    """
    out = subprocess.run(['node', '-e', js, os.path.join(RAIZ, 'parte2', '80_dados.js')], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def voz_perto(x):
    """voz de quem esta na mesma sala: corpo, presenca e uma sala de madeira pequena."""
    x = gn.passa(x, 'highpass', 70, 2)
    x = gn.eq(x, ('lowshelf', 180, 0.7, 1.5), ('peak', 450, 1.1, -1.5), ('peak', 3000, 1.0, 1.5))
    x = gn.compressor(x, -24, 2.0)
    x = gn.sala(x, 0.3, 0.05)
    return gn.nivelar(x, -19)


def voz_estranha(x):
    """a voz desconhecida: grave, perto demais, um pouco de sussurro por baixo."""
    x = 0.75 * x + 0.35 * gn.sussurro(x)
    x = gn.eq(gn.passa(x, 'highpass', 60, 2), ('lowshelf', 200, 0.7, 4), ('peak', 2500, 1, -2))
    return gn.nivelar(gn.sala(x, 0.2, 0.04), -20)


def main():
    pasta = os.environ.get('KOKORO_DIR')
    if not pasta:
        sys.exit('defina KOKORO_DIR (pasta com kokoro-v1.0.int8.onnx e voices-v1.0.bin)')
    so = set(sys.argv[1:])
    dados = ler_dados()
    K = gn.Kokoro(pasta)
    ip = os.path.join(RAIZ, 'assets', 'p2', 'info.json')
    info = json.load(open(ip)) if os.path.exists(ip) else {}
    info.setdefault('falas', {})
    info.setdefault('fitas', {})
    t0 = time.time()
    for fid, (quem, texto) in dados['falas'].items():
        if so and fid not in so:
            continue
        papel = PREFIXO[fid[0]]
        x = gn.sintetizar(K, texto, papel)
        x = voz_estranha(x) if papel == 'p2_voz' else voz_perto(x)
        info['falas'][fid] = gn.gravar_mp3(x, os.path.join(SAIDA, fid + '.mp3'), 56)
        print(f'{fid} ({quem}): {info["falas"][fid]}s  [{time.time() - t0:.0f}s]', flush=True)
    for fid, fita in dados['fitas'].items():
        if so and fid not in so:
            continue
        r = np.random.default_rng(int.from_bytes(fid.encode(), 'little') % 2 ** 32)
        partes, tempos, t = [], [], 0.0
        ini = gn.ruido_fita(1.1, r, 'estalos')
        partes.append(ini)
        t += len(ini) / SR
        for i, (_, quem, texto) in enumerate(fita['trechos']):
            v = gn.sintetizar(K, texto, 'p2_michael')
            v = gn.nivelar(gn.eq(gn.passa(v, 'highpass', 80, 2), ('peak', 380, 1.0, -1.5)), -20)
            tempos.append([round(t, 2), round(t + len(v) / SR, 2)])
            partes.append(v)
            t += len(v) / SR
            pausa = gn.ruido_fita(0.9 if i < len(fita['trechos']) - 1 else 1.4, r, 'respira' if i == 1 else 'nada')
            partes.append(pausa)
            t += len(pausa) / SR
        x = gn.nivelar(gn.fita(np.concatenate(partes), r), -21)
        gn.gravar_mp3(x, os.path.join(SAIDA, 'fita_' + fid + '.mp3'), 56)
        info['fitas'][fid] = tempos
        print(f'fita {fid}: {round(t, 1)}s  [{time.time() - t0:.0f}s]', flush=True)
    os.makedirs(os.path.dirname(ip), exist_ok=True)
    with open(ip, 'w') as f:
        json.dump(info, f, ensure_ascii=False, separators=(',', ':'))


if __name__ == '__main__':
    main()
