#!/usr/bin/env python3
"""Narra uma historia e descobre em que instante cada pedaco de legenda e falado.

Uso: KOKORO_DIR=/pasta python3 animacoes/ferramentas/narrar.py animacoes/historias/01-gravidade
Precisa de kokoro-v1.0.onnx (ou .int8.onnx) e voices-v1.0.bin em KOKORO_DIR.
No roteiro: "/" separa os pedacos da legenda, *palavra* fica amarela, o numero e a pausa depois da fala (s).
"/.4 fogo" pede .4 s de silencio antes de "fogo" (so o encaixar_voz.py usa; aqui e ignorado).
Gera: narracao.flac (48 kHz) e tempo.json (inicio e fim de cada fala e de cada pedaco).
"""
import json, os, re, subprocess, sys
import numpy as np
from scipy import signal
from scipy.fft import dct

AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, '..', '..', 'tools'))
import gerar_narracao as gn  # noqa: E402  (voz e tratamento ja usados no jogo)
from g2p_ptbr import fonemizar  # noqa: E402

SR = gn.SR
VEL, VOZ, INICIO = 1.06, {'pm_alex': 1.0}, 0.35


class Voz(gn.Kokoro):
    def __init__(self, pasta):
        import onnxruntime as ort
        nome = next(n for n in ('kokoro-v1.0.onnx', 'kokoro-v1.0.int8.onnx') if os.path.exists(os.path.join(pasta, n)))
        self.s = ort.InferenceSession(os.path.join(pasta, nome), providers=['CPUExecutionProvider'])
        self.vozes = np.load(os.path.join(pasta, 'voices-v1.0.bin'))


def mfcc(x, passo=120, janela=600, n_mel=40, n_c=13):
    f, t, Z = signal.stft(x, SR, nperseg=janela, noverlap=janela - passo, nfft=1024, padded=True)
    P = np.abs(Z) ** 2
    mel = np.linspace(0, 2595 * np.log10(1 + 8000 / 700), n_mel + 2)
    hz = 700 * (10 ** (mel / 2595) - 1)
    fb = np.maximum(0, np.minimum((f[None] - hz[:-2, None]) / (hz[1:-1] - hz[:-2])[:, None], (hz[2:, None] - f[None]) / (hz[2:] - hz[1:-1])[:, None]))
    L = np.log(fb @ P + 1e-7)
    C = dct(L, axis=0, norm='ortho')[:n_c].T
    return (C - C.mean(0)) / (C.std(0) + 1e-5)


def alinhar(inteira, partes):
    """DTW entre a fala inteira e os pedacos falados separados: devolve onde cada pedaco comeca na fala inteira."""
    ini = np.cumsum([0] + [len(p) for p in partes])
    A, B = mfcc(inteira), mfcc(np.concatenate(partes))
    D = np.sqrt(((A[:, None] - B[None]) ** 2).sum(-1))
    n, m = D.shape
    C = np.full((n + 1, m + 1), np.inf); C[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            C[i, j] = D[i - 1, j - 1] + min(C[i - 1, j - 1], C[i - 1, j] + .3, C[i, j - 1] + .3)
    i, j, mapa = n, m, np.zeros(m, int)
    while i > 0 and j > 0:
        mapa[j - 1] = i - 1
        k = np.argmin([C[i - 1, j - 1], C[i - 1, j], C[i, j - 1]])
        if k != 2: i -= 1
        if k != 1: j -= 1
    return [mapa[min(m - 1, int(s / 120))] * 120 / SR for s in ini[:-1]]


def main():
    pasta = sys.argv[1]
    rot = json.load(open(os.path.join(pasta, 'roteiro.json'), encoding='utf-8'))
    K = Voz(os.environ['KOKORO_DIR'])
    extra = rot.get('pronuncia', {})
    t, saida, falas = INICIO, [np.zeros(int(INICIO * SR))], []
    for fid, texto, pausa in rot['falas']:
        texto = re.sub(r'/\s*\.\d+\s+', '/ ', texto)
        limpo = re.sub('[*“”]', '', texto)  # aspas so aparecem na legenda
        pedacos = [p.strip() for p in limpo.split('/')]
        falado = ' '.join(pedacos)
        diz = lambda s: gn.aparar(K.falar(fonemizar(s, extra), VOZ, VEL), margem=0.02)
        frs, x, marcas = gn.frases(falado), [], []
        resto, pos = list(pedacos), 0.0
        for fr in frs:  # frase a frase: a entonacao sai melhor
            meus, ac = [], ''
            while resto and len(ac.replace(' ', '')) < len(fr.replace(' ', '')):
                meus.append(resto.pop(0)); ac += meus[-1]
            a = diz(fr)
            if x:
                x.append(np.zeros(int(.17 * SR))); pos += .17
            ini = alinhar(a, [diz(m) for m in meus]) if len(meus) > 1 else [0.0]
            marcas += [pos + v for v in ini]
            x.append(a); pos += len(a) / SR
        assert len(marcas) == len(pedacos), (fid, marcas, pedacos)
        x = np.concatenate(x)
        rich = [p.strip() for p in texto.split('/')]
        falas.append({'id': fid, 'ini': round(t, 3), 'fim': round(t + len(x) / SR, 3),
                      'pedacos': [{'txt': r, 'ini': round(t + m, 3)} for r, m in zip(rich, marcas)]})
        saida += [x, np.zeros(int(pausa * SR))]
        t += len(x) / SR + int(pausa * SR) / SR
        print(f"{fid} {falas[-1]['ini']:7.2f} -> {falas[-1]['fim']:7.2f}  {[round(m, 2) for m in marcas]}  {fonemizar(falado, extra)}", flush=True)
    x = np.concatenate(saida)
    x = gn.passa(x, 'highpass', 75, 2)
    x = gn.eq(x, ('lowshelf', 170, .7, 2.0), ('peak', 380, 1.0, -2.0), ('peak', 3200, .9, 2.5), ('highshelf', 8000, .7, 2.5))
    x = gn.compressor(x, -24, 3.0)
    x = gn.nivelar(x, -17.5, .92)
    x = signal.resample_poly(x, 2, 1)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', '48000', '-ac', '1', '-i', '-', os.path.join(pasta, 'narracao.flac')],
                   input=(np.clip(x, -1, 1) * 32767).astype('<i2').tobytes(), check=True)
    json.dump({'duracao': round(t, 3), 'falas': falas}, open(os.path.join(pasta, 'tempo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print('duracao', t)


if __name__ == '__main__':
    main()
