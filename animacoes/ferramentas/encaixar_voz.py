#!/usr/bin/env python3
"""Encaixa uma narracao gravada (ElevenLabs ou outra voz) na historia: acha onde cada pedaco de legenda e falado,
refaz as pausas do roteiro e grava narracao.flac + tempo.json (as cenas seguem esses tempos sozinhas).

Uso: python3 ferramentas/encaixar_voz.py historias/01-gravidade --guia pasta_da_guia voz.mp3 [voz2.mp3 ...]
     python3 ferramentas/encaixar_voz.py historias/01-gravidade --texto        (mostra o texto para colar no ElevenLabs)

Um arquivo pode ter a historia inteira ou um trecho dela (na ordem do roteiro). "guia" e a narracao feita pelo narrar.py
(narracao.flac + tempo.json): serve so para reconhecer as palavras, a voz dela nao entra no resultado.
No roteiro, "/.4 fogo" pede .4 s de silencio antes de "fogo" (o golpe cai nesse silencio e a palavra sai limpa).
  --vel 1.06    acelera a voz sem mudar o tom          --folga .30   maior silencio dentro de uma fala
"""
import argparse, json, os, re, subprocess
import numpy as np
from scipy import signal
from scipy.fft import dct

SR = 24000  # so para achar as palavras; o corte e feito em HQ, na gravacao original
HQ = 48000
pedaco = lambda p: re.sub(r'^\.\d+\s+', '', p.strip()); silencio = lambda p: float((re.match(r'\.\d+', p.strip()) or ['0'])[0])
passa = lambda x, f, t='highpass', o=2: signal.sosfiltfilt(signal.butter(o, f, t, fs=SR, output='sos'), x)


def ler(arq, extra=(), sr=SR):
    r = subprocess.run(['ffmpeg', '-v', 'error', '-i', arq, *extra, '-f', 'f32le', '-ar', str(sr), '-ac', '1', '-'], capture_output=True, check=True)
    return np.frombuffer(r.stdout, '<f4').astype(float)


def mfcc(x, passo, janela=800, n_mel=36, n_c=13):
    """timbre do som a cada "passo" amostras, sem a cor da voz (media e desvio tirados)"""
    n = max(1, 1 + (len(x) - 1) // passo); y = np.pad(x, (janela // 2, janela)); w = np.hanning(janela)
    F = np.abs(np.fft.rfft(np.stack([y[i * passo:i * passo + janela] * w for i in range(n)]), 1024)) ** 2; f = np.fft.rfftfreq(1024, 1 / SR)
    hz = 700 * (10 ** (np.linspace(0, 2595 * np.log10(1 + 8000 / 700), n_mel + 2) / 2595) - 1)
    fb = np.maximum(0, np.minimum((f[None] - hz[:-2, None]) / (hz[1:-1] - hz[:-2])[:, None], (hz[2:, None] - f[None]) / (hz[2:] - hz[1:-1])[:, None]))
    L = np.log(F @ fb.T + 1e-7); C = dct(L, axis=1, norm='ortho')[:, :n_c]; fala = L.mean(1) > np.percentile(L.mean(1), 25)
    C = (C - C[fala].mean(0)) / (C[fala].std(0) + 1e-5); C[:, 0] *= 1.3
    return np.concatenate([C, np.gradient(C, axis=0) * 1.5], 1)


def dtw(A, B, pena=.6, banda=None):
    """caminho que casa A com B (por diagonais, rapido); devolve para cada quadro de B o quadro de A"""
    n, m = len(A), len(B); INF = 1e18; a2, b2 = (A ** 2).sum(1), (B ** 2).sum(1)
    ant2, ant1 = np.full(n + 1, INF), np.full(n + 1, INF); ant2[0] = 0; volta = []
    for k in range(2, n + m + 1):  # i + j = k, com i e j de 1 em diante
        i0, i1 = max(1, k - m), min(n, k - 1); i = np.arange(i0, i1 + 1); j = k - i; at = np.full(n + 1, INF)
        if banda: ok = np.abs(i / n - j / m) < banda; i, j = i[ok], j[ok]
        if len(i):
            d = np.sqrt(np.maximum(a2[i - 1] + b2[j - 1] - 2 * (A[i - 1] * B[j - 1]).sum(1), 0)); op = np.stack([ant2[i - 1], ant1[i - 1] + pena, ant1[i] + pena]); q = op.argmin(0); at[i] = d + op[q, np.arange(len(i))]
            v = np.zeros(n + 1, np.int8); v[i] = q; volta.append(v)
        else: volta.append(None)
        ant2, ant1 = ant1, at
    i, j, mapa = n, m, np.zeros(m, int)
    while i > 0 and j > 0:
        mapa[j - 1] = i - 1; q = volta[i + j - 2][i] if volta[i + j - 2] is not None else 0
        if q != 2: i -= 1
        if q != 1: j -= 1
    return mapa


def energia(x, passo=120):
    n = len(x) // passo; return 20 * np.log10(np.sqrt((x[:n * passo].reshape(n, passo) ** 2).mean(1)) + 1e-6)


def fala_em(x, a, b, corte, passo=120):
    """primeiro e ultimo instante com voz entre a e b (s)"""
    e = energia(x[int(a * SR):int(b * SR)], passo); q = np.flatnonzero(e > corte)
    return (a, b) if not len(q) else (a + q[0] * passo / SR, a + (q[-1] + 1) * passo / SR)


def achar(voz, guia, tempo, pi):
    """instante de cada pedaco (falas em ordem) dentro da gravacao"""
    G = int(.04 * SR); mapa = dtw(mfcc(voz, G), mfcc(guia, G)); t = lambda s: mapa[np.clip(int(s * SR / G), 0, len(mapa) - 1)] * G / SR
    grosso = [t(p) for p in pi]; f = int(.008 * SR); saida = []
    for k, p in enumerate(pi):  # segunda passada: 1,2 s em volta de cada emenda, bem mais fino
        a0, a1 = max(0, grosso[k] - .7), min(len(voz) / SR, grosso[k] + .7); b0, b1 = max(0, p - .55), min(len(guia) / SR, p + .55)
        g0, g1 = max(0, t(b0)), min(len(voz) / SR, t(b1) + .04); g0, g1 = max(a0, g0), min(a1, max(g1, g0 + .2))
        A, B = voz[int(g0 * SR):int(g1 * SR)], guia[int(b0 * SR):int(b1 * SR)]
        m = dtw(mfcc(A, f), mfcc(B, f)); saida.append(g0 + m[np.clip(int((p - b0) * SR / f), 0, len(m) - 1)] * f / SR)
    return saida


def assentar(voz, ts, corte):
    """a emenda vai para o silencio (ou o ponto mais baixo) mais perto, e o pedaco comeca onde a voz volta"""
    P = 120; e = np.convolve(energia(voz, P), np.ones(5) / 5, 'same'); r = []
    for t in ts:
        k = int(t * SR / P); a, b = max(0, k - 44), min(len(e), k + 34); j = np.arange(a, b)
        if a >= b: r.append((t, t)); continue
        c = a + int(np.argmin(e[a:b] + np.abs(j - k) * .22)); ini = fim = c
        while fim < len(e) - 1 and e[fim] < corte: fim += 1
        while ini > 0 and e[ini] < corte: ini -= 1
        r.append((ini * P / SR, fim * P / SR))
    return r


def grava_voz(y, arq):
    """so tira o ronco abaixo de 60 Hz e acerta o volume: nada de esticar, mudar o tom ou saturar (isso deixa a voz robotizada)"""
    y = signal.sosfiltfilt(signal.butter(2, 60, 'high', fs=HQ, output='sos'), y); y = y * .15 / np.sqrt((y[np.abs(y) > .01] ** 2).mean()); y *= min(1, .97 / np.abs(y).max())
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(HQ), '-ac', '1', '-i', '-', '-sample_fmt', 's16', arq], input=y.astype('<f4').tobytes(), check=True)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('pasta'); ap.add_argument('vozes', nargs='*'); ap.add_argument('--guia'); ap.add_argument('--texto', action='store_true'); ap.add_argument('--vel', type=float, default=1.); ap.add_argument('--folga', type=float, default=.30); ap.add_argument('--saida'); o = ap.parse_args()
    rot = json.load(open(os.path.join(o.pasta, 'roteiro.json'), encoding='utf-8')); saida = o.saida or o.pasta; os.makedirs(saida, exist_ok=True)
    if o.texto:
        print('\n\n'.join(' '.join(pedaco(p) for p in x.replace('*', '').split('/')) for _, x, _ in rot['falas'])); return
    guia, tempo = ler(os.path.join(o.guia, 'narracao.flac')), json.load(open(os.path.join(o.guia, 'tempo.json'), encoding='utf-8')); G = {f['id']: f for f in tempo['falas']}
    falas = [(i, [pedaco(p) for p in x.split('/')], pa) for i, x, pa in rot['falas']]; quieto = {(i, k): silencio(p) for i, x, _ in rot['falas'] for k, p in enumerate(x.split('/'))}; todos = [(i, k) for i, ps, _ in falas for k in range(len(ps))]; assert all(len(G[i]['pedacos']) == len(ps) for i, ps, _ in falas), 'a guia e de outro roteiro: rode o narrar.py antes'
    junta = lambda sr: np.concatenate([np.zeros(int(.3 * sr))] + [np.concatenate([ler(v, ['-af', f'atempo={o.vel}'] if o.vel != 1 else [], sr), np.zeros(int(.35 * sr))]) for v in o.vozes]); X = junta(HQ); x = junta(SR); x = passa(x, 70); x *= .1 / np.sqrt((x[np.abs(x) > .01] ** 2).mean()); e = energia(x); corte = max(np.percentile(e, 3) + 9, np.percentile(e, 80) - 30)
    ts = achar(x, guia, tempo, [G[i]['pedacos'][k]['ini'] for i, k in todos]); em = assentar(x, ts, corte); em[0] = (0., fala_em(x, 0, len(x) / SR, corte)[0]); n = {q: j for j, q in enumerate(todos)}
    t, out, novas = .35, [np.zeros(int(.35 * HQ))], []; rampa = lambda y, a=.004, b=.012: y * np.minimum(1, np.minimum(np.arange(len(y)) / (a * HQ), np.arange(len(y))[::-1] / (b * HQ)))
    ate = 0.
    for q, (i, ps, pausa) in enumerate(falas):
        j0 = n[(i, 0)]; a = em[j0][1] - .015; b = em[j0 + len(ps)][0] + .05 if j0 + len(ps) < len(em) else len(x) / SR; a, b = fala_em(x, max(0, a - .03), b, corte - 4); a = max(0, a - .02); b = min(len(x) / SR, b + .06)
        s = energia(x[int(ate * SR):int(a * SR)]) > corte  # fala que ficou entre o fim da frase anterior e o comeco desta (um "Tu" solto): volta para esta frase
        if s.sum() * 120 / SR > .05: a2 = max(ate, ate + np.flatnonzero(s)[0] * 120 / SR - .02); print(f'   {i}: recuperado {a - a2:.2f} s no comeco da frase'); a = a2
        ate = b
        cortes, marca = [a], [0.]; pos = 0.; partes = []
        for k in range(1, len(ps)):
            s0, s1 = em[j0 + k]; s0, s1 = max(s0, cortes[-1] + .05), max(s1, cortes[-1] + .06)
            quer = quieto[(i, k)]; tem = s1 - s0
            if tem > max(o.folga, quer) or tem < quer:  # corta o silencio longo demais, ou abre espaco para o golpe
                v = quer or o.folga; c0, c1 = min(v * .55, tem * .5), min(v * .45, tem * .5); partes.append(np.concatenate([rampa(X[int(cortes[-1] * HQ):int((s0 + c0) * HQ)]), np.zeros(int(max(0, v - c0 - c1) * HQ))])); pos += len(partes[-1]) / HQ; cortes.append(s1 - c1); marca.append(pos + c1)
            else: marca.append(pos + s1 - cortes[-1])
        partes.append(X[int(cortes[-1] * HQ):int(b * HQ)]); y = np.concatenate([rampa(p) for p in partes]); d = len(y) / HQ
        novas.append({'id': i, 'ini': round(t, 3), 'fim': round(t + d, 3), 'pedacos': [{'txt': p, 'ini': round(t + m, 3)} for p, m in zip(ps, marca)]}); z = int(pausa * HQ); out += [y, np.zeros(z)]; t += d + z / HQ
        print(f"{i} {novas[-1]['ini']:7.2f} -> {novas[-1]['fim']:7.2f}  " + ' | '.join(f"{p['ini'] - novas[-1]['ini']:.2f} {p['txt']}" for p in novas[-1]['pedacos']))
    grava_voz(np.concatenate(out), os.path.join(saida, 'narracao.flac'))
    json.dump({'duracao': round(t, 3), 'falas': novas}, open(os.path.join(saida, 'tempo.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1); print(f'duracao {t:.1f} s; antes {tempo["duracao"]:.1f} s')
    json.dump([[*q, round(u, 3)] for q, u in zip(todos, [w[1] for w in em])], open(os.path.join(saida, 'emendas.json'), 'w')) if o.saida else None


if __name__ == '__main__':
    main()
