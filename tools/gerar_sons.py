#!/usr/bin/env python3
"""Gera os sons de O Ouvinte por sintese (nada gravado de terceiros): chuva, vento, trovoes, a casa
rangendo, passos, o Ouvinte (respiracao, rosnado, urros, grito, estalos), sussurros, vidro, tiro,
sustos e a trilha (piano, cordas, caixinha de musica e tambores).

Saida: assets/som/<nome>.mp3 e assets/som/sons.json (pontos de loop e categoria de cada som).
Uso:  python3 tools/gerar_sons.py            (tudo)
      python3 tools/gerar_sons.py chuva urro1 (so esses)
Os loops sao gravados com uma folga repetida nas duas pontas: o jogo toca de loop[0] a loop[1]
(segundos), entao o atraso do decodificador de MP3 nao abre buraco na emenda.
"""
import json
import math
import os
import subprocess
import sys
import tempfile
import zlib
from multiprocessing import Pool

import numpy as np
from scipy import signal
from scipy.io import wavfile

SR = 44100
SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'som')
FOLGA = 0.25  # segundos repetidos antes e depois do loop
SONS = {}


def som(nome, cat='efeito', loop=False, kbps=96, estereo=False):
    def reg(f):
        SONS[nome] = dict(f=f, cat=cat, loop=loop, kbps=kbps, estereo=estereo)
        return f
    return reg


def acaso(nome):
    return np.random.default_rng(zlib.crc32(nome.encode()))


# ------------------------------------------------------------------ utilidades de sinal
def n_(seg):
    return int(round(seg * SR))


def tempo(n):
    return np.arange(n) / SR


def filtro(x, tipo, f, ordem=2):
    sos = signal.butter(ordem, f, btype=tipo, fs=SR, output='sos')
    return signal.sosfilt(sos, x, axis=-1)


def ressoa(x, f, q, g=1.0):
    """Ressonador passa-faixa (pico 0 dB)."""
    w = 2 * math.pi * min(f, SR * 0.45) / SR
    al = math.sin(w) / (2 * q)
    return signal.lfilter([al * g, 0, -al * g], [1 + al, -2 * math.cos(w), 1 - al], x, axis=-1)


def modos(x, lista):
    return sum(ressoa(x, f, q, g) for f, q, g in lista)


def espectral(n, r, forma, canais=None):
    """Ruido periodico (emenda perfeita) com espectro |forma(f)|."""
    shape = (n,) if canais is None else (canais, n)
    X = np.fft.rfft(r.standard_normal(shape), axis=-1)
    f = np.fft.rfftfreq(n, 1 / SR)
    f[0] = 1e-3
    y = np.fft.irfft(X * forma(f), n, axis=-1)
    return y / (y.std(axis=-1, keepdims=True) + 1e-12)


def rosa(n, r, canais=None):
    return espectral(n, r, lambda f: (f > 18) / np.sqrt(f), canais)


def marrom(n, r, canais=None):
    return espectral(n, r, lambda f: (f > 12) / f, canais)


def curva(n, r, fmax, periodica=True):
    """Curva lenta aleatoria (desvio ~1) com energia so abaixo de fmax Hz."""
    if periodica:
        return espectral(n, r, lambda f: np.exp(-(f / fmax) ** 2))
    m = n + n_(2 / fmax)
    return espectral(m, r, lambda f: np.exp(-(f / fmax) ** 2))[:n]


def circular(x, N):
    """Dobra o que passou de N de volta no comeco (cauda de eco num loop)."""
    y = x[..., :N].copy()
    resto = x[..., N:]
    while resto.shape[-1]:
        m = min(N, resto.shape[-1])
        y[..., :m] += resto[..., :m]
        resto = resto[..., m:]
    return y


def mix(*partes):
    """Soma sinais de tamanhos diferentes (mono ou estereo)."""
    est = any(p.ndim == 2 for p in partes)
    n = max(p.shape[-1] for p in partes)
    out = np.zeros((2, n) if est else n)
    for p in partes:
        if est and p.ndim == 1:
            out[:, :len(p)] += p
        else:
            out[..., :p.shape[-1]] += p
    return out


def pos(x, t0, total):
    """Coloca x a partir de t0 (s) num buffer de total amostras (corta o que passar)."""
    i = n_(t0)
    out = np.zeros(x.shape[:-1] + (total,))
    m = max(0, min(x.shape[-1], total - i))
    if m:
        out[..., i:i + m] = x[..., :m]
    return out


def colar(buf, x, t0):
    i = n_(t0)
    if i >= buf.shape[-1]:
        return
    m = min(x.shape[-1], buf.shape[-1] - i)
    if buf.ndim == 2 and x.ndim == 1:
        buf[:, i:i + m] += x[:m]
    else:
        buf[..., i:i + m] += x[..., :m]


def panear(x, p):
    """mono -> estereo (p de -1 esquerda a 1 direita, potencia constante)."""
    a = (p + 1) * math.pi / 4
    return np.stack([x * math.cos(a), x * math.sin(a)])


def env(n, ataque, queda, forma=1.0):
    t = tempo(n)
    e = np.minimum(1, t / max(ataque, 1e-4)) * np.exp(-np.maximum(0, t - ataque) / max(queda, 1e-4))
    return e ** forma


def fade(x, ini=0.003, fim=0.01):
    x = x.copy()
    a, b = n_(ini), n_(fim)
    if a:
        x[..., :a] *= np.linspace(0, 1, a)
    if b:
        x[..., -b:] *= np.linspace(1, 0, b)
    return x


def sat(x, drive):
    return np.tanh(x * drive) / math.tanh(drive)


def ir(seg, r, canais=1, escuro=0.5, cedo=8):
    n = n_(seg)
    t = tempo(n)
    out = []
    for _ in range(canais):
        w = r.standard_normal(n)
        lo, hi = filtro(w, 'lowpass', 900), filtro(w, 'highpass', 900)
        e = lo * np.exp(-6.9 * t / seg) + hi * np.exp(-6.9 * t / (seg * (1 - escuro * 0.8)))
        e *= np.clip(t / 0.012, 0, 1)
        for _k in range(cedo):  # reflexoes iniciais
            d = r.uniform(0.003, 0.045)
            e[n_(d)] += r.choice([-1, 1]) * r.uniform(0.6, 1.6) * (1 - d * 10)
        out.append(e / np.sqrt((e ** 2).sum()))
    return np.array(out) if canais > 1 else out[0]


def reverb(x, seg, molhado, r, escuro=0.5, estereo=None):
    """Eco de sala. x mono ou estereo; estereo=True abre um som mono em dois canais."""
    if estereo is None:
        estereo = x.ndim == 2
    h = ir(seg, r, 2 if estereo else 1, escuro)
    if estereo:
        xs = x if x.ndim == 2 else np.stack([x, x])
        w = np.stack([signal.fftconvolve(xs[c], h[c]) for c in range(2)])
        seco = np.pad(xs, ((0, 0), (0, w.shape[-1] - xs.shape[-1])))
    else:
        w = signal.fftconvolve(x, h)
        seco = np.pad(x, (0, len(w) - len(x)))
    return seco * (1 - molhado * 0.4) + w * molhado


def normal(x, pico=0.89):
    m = np.max(np.abs(x))
    return x * (pico / m) if m > 0 else x


def rms_alvo(x, db):
    r = np.sqrt(np.mean(x ** 2))
    y = x * (10 ** (db / 20) / (r + 1e-12))
    m = np.max(np.abs(y))
    return y * (0.95 / m) if m > 0.95 else y


# ------------------------------------------------------------------ vozes (fonte da glote + formantes)
VOGAIS = {  # F1, F2, F3, F4 (voz adulta)
    'a': (730, 1090, 2440, 3400), 'o': (570, 840, 2410, 3300), 'u': (300, 870, 2240, 3200),
    'e': (530, 1840, 2480, 3500), 'i': (270, 2290, 3010, 3700), 'y': (500, 1500, 2500, 3500),
}
LARG = (80, 100, 140, 200)


def glote(f0, r, jitter=0.01, aspereza=0.0, brilho=0.6):
    """Pulsos da glote (Rosenberg, derivada) com tremor e duplicacao de periodo (voz rouca)."""
    n = len(f0)
    trem = curva(n, r, 40, periodica=False) * jitter
    fase = np.cumsum(f0 * (1 + trem) / SR)
    ph = fase % 1.0
    tp, tn = 0.42, 0.16
    g = np.where(ph < tp, 0.5 * (1 - np.cos(np.pi * ph / tp)), np.where(ph < tp + tn, np.cos(np.pi * (ph - tp) / (2 * tn)), 0.0))
    d = np.diff(g, prepend=0.0)
    ciclo = np.floor(fase).astype(np.int64)
    amp = 1 + aspereza * np.where(ciclo % 2 == 0, 1.0, -0.85)  # um ciclo forte, outro fraco: sub-harmonico
    amp *= 1 + r.standard_normal(ciclo.max() + 2)[ciclo] * (0.08 + aspereza * 0.25)
    y = d * amp
    y = filtro(y, 'lowpass', 1500 + brilho * 5000, 1)
    return y / (np.abs(y).max() + 1e-12)


def formantes(x, F, escala=1.0, bloco=96, larg=LARG, ganhos=(1.0, 0.7, 0.45, 0.3)):
    """Filtro de trato vocal variando no tempo. F: lista de 4 curvas (ou constantes) em Hz."""
    n = len(x)
    y = np.zeros(n)
    for k in range(4):
        fk = np.broadcast_to(np.asarray(F[k], dtype=float), (n,)) * escala
        bw = larg[k] * (0.7 + 0.3 * escala)
        rr = math.exp(-math.pi * bw / SR)
        zi = np.zeros(2)
        out = np.empty(n)
        for i in range(0, n, bloco):
            w = 2 * math.pi * min(fk[i], SR * 0.45) / SR
            a = [1, -2 * rr * math.cos(w), rr * rr]
            b0 = (1 - rr) * math.sqrt(1 - 2 * rr * math.cos(2 * w) + rr * rr)
            out[i:i + bloco], zi = signal.lfilter([b0], a, x[i:i + bloco], zi=zi)
        y += out * ganhos[k]
    return y


def trajeto(n, pontos):
    """Curva por pontos [(t 0..1, valor)] interpolada em escala log."""
    ts = np.array([p[0] for p in pontos]) * (n - 1)
    vs = np.log(np.array([p[1] for p in pontos], dtype=float))
    return np.exp(np.interp(np.arange(n), ts, vs))


def vogal_traj(n, seq):
    """seq [(t 0..1, 'a'), ...] -> 4 curvas de formante."""
    return [trajeto(n, [(t, VOGAIS[v][k]) for t, v in seq]) for k in range(4)]


# ------------------------------------------------------------------ instrumentos
def midi(nome):
    notas = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
    s = 1 if '#' in nome else (-1 if 'b' in nome[1:] else 0)
    return 12 * (int(nome[-1]) + 1) + notas[nome[0]] + s


def hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


_CACHE_PIANO = {}


def piano(m, dur, vel):
    """Piano por modelo aditivo: parciais inarmonicas, duas cordas desafinadas, abafador e martelo."""
    chave = (m, round(dur, 2), round(vel, 2))
    if chave in _CACHE_PIANO:
        return _CACHE_PIANO[chave]
    r = np.random.default_rng(m * 1000 + int(vel * 100))
    f = hz(m)
    B = 0.00008 * (f / 261.6) ** 1.1 + 0.00003
    tau1 = 3.2 * (261.6 / f) ** 0.55
    n = n_(min(dur + 0.6, tau1 * 3.0 + 0.3))
    t = tempo(n)
    y = np.zeros(n)
    K = int(min(28, 9000 / f))
    for k in range(1, K + 1):
        fk = k * f * math.sqrt(1 + B * k * k)
        if fk > 12000:
            break
        a = (1 / k ** 0.85) * math.exp(-(k - 1) * (0.55 - 0.38 * vel) * 0.45)
        tk = tau1 / (1 + 0.22 * (k - 1) * (f / 261.6) ** 0.3)
        nk = min(n, n_(tk * 5))
        tt = t[:nk]
        dec = 0.65 * np.exp(-tt / (tk * 0.28)) + 0.35 * np.exp(-tt / tk)
        dt = fk * 0.0006 * (0.5 + r.random())
        y[:nk] += a * dec * (np.sin(2 * np.pi * fk * tt + r.random() * 6.28) + 0.8 * np.sin(2 * np.pi * (fk + dt) * tt + r.random() * 6.28))
    if dur < n / SR:  # abafador ao soltar a tecla
        i = n_(dur)
        y[i:] *= np.exp(-(t[i:] - dur) / 0.11)
    mart = filtro(r.standard_normal(n_(0.006)), 'lowpass', 1200 + vel * 2500) * np.linspace(1, 0, n_(0.006)) * 0.25
    y[:len(mart)] += mart
    y *= vel ** 1.3
    y[:n_(0.002)] *= np.linspace(0, 1, n_(0.002))
    _CACHE_PIANO[chave] = y
    return y


def caixinha(m, vel, r, desafina=0.0):
    """Lingueta de caixinha de musica: modos de barra presa + estalo do pino."""
    f = hz(m) * 2 ** (desafina / 1200)
    n = n_(2.2)
    t = tempo(n)
    wow = 1 + 0.003 * np.sin(2 * np.pi * 0.6 * t + r.random() * 6)
    fase = 2 * np.pi * f * np.cumsum(wow) / SR
    y = np.sin(fase) * np.exp(-t / 0.9) + 0.12 * np.sin(fase * 3.01) * np.exp(-t / 0.25) \
        + 0.25 * np.sin(fase * 5.93) * np.exp(-t / 0.07) + 0.06 * np.sin(fase * 11.2) * np.exp(-t / 0.03)
    clic = filtro(r.standard_normal(n_(0.003)), 'bandpass', [3000, 7000]) * 0.15
    y[:len(clic)] += clic
    return y * vel


def serra(f, n, r, vozes=5, cents=10, vib=0.0, vib_ini=0.4):
    """Varias serras levemente desafinadas (naipe de cordas/metais)."""
    t = tempo(n)
    y = np.zeros(n)
    fv = np.broadcast_to(np.asarray(f, dtype=float), (n,))
    v = 1 + vib * np.sin(2 * np.pi * 5.3 * t + r.random() * 6) * np.clip(t / vib_ini, 0, 1)
    for _ in range(vozes):
        d = 2 ** (r.uniform(-cents, cents) / 1200)
        fase = np.cumsum(fv * d * v) / SR + r.random()
        y += 2 * (fase % 1) - 1
    return y / vozes


def cordas(ms, dur, vel, r, ataque=0.9, solta=1.4, brilho=2600, vib=0.0035, abertura=0.8):
    """Naipe de cordas sustentado (estereo)."""
    n = n_(dur + solta)
    t = tempo(n)
    e = np.clip(t / ataque, 0, 1) ** 1.6 * np.where(t > dur, np.exp(-(t - dur) / (solta / 3)), 1)
    out = np.zeros((2, n))
    for i, m in enumerate(ms):
        for lado in (-1, 1):
            x = serra(hz(m), n, r, 4, 9, vib)
            x = filtro(x, 'lowpass', brilho, 2)
            out += panear(x * e, lado * abertura * r.uniform(0.4, 1))
    arco = filtro(r.standard_normal(n), 'bandpass', [1800, 5000]) * e * 0.03
    out += np.stack([arco, arco])
    return out * vel / max(1, len(ms)) ** 0.5


def spiccato(m, vel, r, dur=0.11):
    n = n_(dur + 0.15)
    t = tempo(n)
    x = serra(hz(m), n, r, 3, 7)
    x = filtro(x, 'lowpass', 2800, 2)
    e = np.clip(t / 0.006, 0, 1) * np.exp(-t / (dur * 0.45))
    ruido = filtro(r.standard_normal(n), 'bandpass', [2000, 6000]) * np.exp(-t / 0.012) * 0.15
    return (x * e + ruido) * vel


def taiko(vel, r, f0=72, grave=1.0):
    n = n_(1.3)
    t = tempo(n)
    f = f0 * (1 + 0.6 * np.exp(-t / 0.03))
    corpo = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (0.32 * grave))
    corpo += 0.35 * np.sin(2 * np.pi * np.cumsum(f * 1.58) / SR) * np.exp(-t / 0.12)
    pele = filtro(r.standard_normal(n), 'lowpass', 1600) * np.exp(-t / 0.03) * 0.8
    return sat((corpo + pele) * vel, 1.4)


def boom(vel, r, f0=46, dur=2.2):
    n = n_(dur)
    t = tempo(n)
    f = f0 * (1 + 1.2 * np.exp(-t / 0.05))
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (dur * 0.3))
    s += filtro(r.standard_normal(n), 'lowpass', 400) * np.exp(-t / 0.15) * 0.6
    s += filtro(r.standard_normal(n), 'highpass', 2000) * np.exp(-t / 0.02) * 0.4
    return sat(s * vel, 1.6)


def metal(f, dur, r, modos_=(1, 2.76, 5.40, 8.93), decai=0.5):
    n = n_(dur)
    t = tempo(n)
    y = np.zeros(n)
    for i, k in enumerate(modos_):
        y += np.sin(2 * np.pi * f * k * t * (1 + r.uniform(-0.004, 0.004))) * np.exp(-t / (decai / (1 + i * 0.9))) / (1 + i * 0.6)
    return y


# ------------------------------------------------------------------ o tema da familia Moura (valsa em la menor)
TEMA_A = [
    [('E5', 1), ('A4', 1), ('C5', 1)], [('B4', 2), ('A4', 1)], [('E5', 1), ('F5', 1), ('E5', 1)], [('D5', 3)],
    [('D5', 1), ('G4', 1), ('B4', 1)], [('C5', 2), ('B4', 1)], [('A4', 1), ('C5', 1), ('B4', 1)], [('G#4', 3)],
    [('E5', 1), ('A4', 1), ('C5', 1)], [('B4', 2), ('A4', 1)], [('E5', 1), ('A5', 1), ('G5', 1)], [('F5', 2), ('E5', 1)],
    [('D5', 1), ('F5', 1), ('E5', 1)], [('C5', 2), ('B4', 1)], [('A4', 1), ('B4', 1), ('G#4', 1)], [('A4', 3)],
]
ACORDES_A = [
    ('A2', 'E3', 'C4'), ('G#2', 'E3', 'B3'), ('A2', 'E3', 'C4'), ('D3', 'F3', 'A3'),
    ('G2', 'D3', 'B3'), ('C3', 'E3', 'G3'), ('F2', 'C3', 'A3'), ('E2', 'B2', 'G#3'),
    ('A2', 'E3', 'C4'), ('G#2', 'E3', 'B3'), ('C3', 'G3', 'E4'), ('F2', 'C3', 'A3'),
    ('D3', 'A3', 'F4'), ('E2', 'A3', 'C4'), ('E2', 'D3', 'G#3'), ('A2', 'E3', 'A3'),
]
TEMA_B = [
    [('F5', 1), ('E5', 1), ('D5', 1)], [('C5', 2), ('A4', 1)], [('D5', 1), ('C5', 1), ('Bb4', 1)], [('A4', 3)],
    [('Bb4', 1), ('D5', 1), ('F5', 1)], [('E5', 2), ('D5', 1)], [('C#5', 1), ('E5', 1), ('G5', 1)], [('F5', 2), ('E5', 1)],
    [('D5', 1), ('B4', 1), ('G#4', 1)], [('A4', 3)],
]
ACORDES_B = [
    ('F2', 'C3', 'A3'), ('F2', 'C3', 'A3'), ('G2', 'D3', 'Bb3'), ('D2', 'A2', 'F3'),
    ('Bb1', 'F2', 'D3'), ('Bb1', 'F2', 'D3'), ('A1', 'G2', 'C#3'), ('D2', 'A2', 'F3'),
    ('E2', 'D3', 'G#3'), ('A2', 'E3', 'C4'),
]


class Partitura:
    """Junta instrumentos num buffer estereo; tudo e somado na hora certa."""

    def __init__(self, total, r):
        self.buf = np.zeros((2, n_(total) + n_(6)))
        self.r = r

    def por(self, x, t0, pan=0.0, ganho=1.0):
        if x.ndim == 1:
            x = panear(x, pan)
        colar(self.buf, x * ganho, t0)


def melodia(P, compassos, t0, bat, vel=0.6, transp=0, inst='piano', pan=0.25, desafina=None, legato=1.0):
    t = t0
    for ci, comp in enumerate(compassos):
        for nome, b in comp:
            m = midi(nome) + transp
            d = b * bat
            v = vel * (1.08 if b >= 2 else 1.0) * P.r.uniform(0.92, 1.05)
            if inst == 'piano':
                P.por(piano(m, d * legato, v), t + P.r.uniform(0, 0.012), pan + (m - 66) * 0.012)
            elif inst == 'caixa':
                dz = desafina(t) if desafina else 0
                P.por(caixinha(m, v, P.r, dz), t, pan)
            t += d
    return t


def acomp(P, acordes, t0, bat, vel=0.35, so_baixo=False, pan=-0.25):
    for ci, (b, x, y) in enumerate(acordes):
        tc = t0 + ci * 3 * bat
        P.por(piano(midi(b), 3 * bat, vel * 1.1), tc, pan - 0.1)
        if not so_baixo:
            P.por(piano(midi(x), 2 * bat, vel * 0.8), tc + bat, pan)
            P.por(piano(midi(y), bat * 1.2, vel * 0.75), tc + 2 * bat, pan + 0.1)


# ------------------------------------------------------------------ CLIMA
@som('chuva', cat='clima', loop=True, kbps=112, estereo=True)
def s_chuva(r):
    N = n_(36)
    # leito de chiado (rosa, 350 Hz a 9 kHz), com a forca da chuva mudando devagar
    leito = espectral(N, r, lambda f: 1 / np.sqrt(f) / (1 + (330 / f) ** 4) / (1 + (f / 9500) ** 3), 2)
    forca = 1 + 0.22 * curva(N, r, 0.08)
    out = leito * forca * 0.32
    # gotas: bolhas (Minnaert) com chirp, em estereo, convolucao circular (emenda perfeita)
    F = np.fft.rfft
    for c in range(2):
        for k in range(10):
            f = 1700 * 1.17 ** k
            nk = n_(0.03)
            t = tempo(nk)
            ker = np.sin(2 * np.pi * f * t * (1 + 18 * t)) * np.exp(-t / (0.004 + 0.008 / (1 + k * 0.3)))
            imp = np.zeros(N)
            q = int(70 * 36 / (1 + k * 0.25))
            idx = r.integers(0, N, q)
            np.add.at(imp, idx, r.pareto(2.5, q) * 0.25 * forca[idx])
            out[c] += np.fft.irfft(F(imp) * F(np.pad(ker, (0, N - nk))), N)
        # tic-tic de gota na janela / folhas (estalinhos secos)
        imp = np.zeros(N)
        q = 36 * 160
        idx = r.integers(0, N, q)
        imp[idx] = r.standard_normal(q) * 0.35
        out[c] += filtro(np.concatenate([imp[-2000:], imp]), 'bandpass', [2500, 9000])[2000:]
        # pingos grossos no telhado (baques)
        imp = np.zeros(N)
        q = 36 * 9
        idx = r.integers(0, N, q)
        imp[idx] = r.uniform(0.3, 1, q)
        ker = filtro(r.standard_normal(n_(0.05)), 'lowpass', 700) * np.exp(-tempo(n_(0.05)) / 0.012)
        out[c] += np.fft.irfft(F(imp) * F(np.pad(ker, (0, N - len(ker)))), N) * 0.6
    # calha pingando (esquerda e direita em ritmos diferentes)
    for c, per in ((0, 0.83), (1, 1.37)):
        t = r.uniform(0, per)
        nk = n_(0.25)
        tk = tempo(nk)
        while t < 36:
            f = r.uniform(900, 1500)
            ping = np.sin(2 * np.pi * f * tk * (1 + 3 * tk)) * np.exp(-tk / 0.05) + filtro(r.standard_normal(nk), 'highpass', 3000) * np.exp(-tk / 0.01) * 0.5
            i = n_(t)
            seg = np.zeros(N)
            m = min(nk, N - i)
            seg[i:i + m] = ping[:m]
            if m < nk:
                seg[:nk - m] = ping[m:]
            out[c] += seg * r.uniform(0.15, 0.35)
            t += per * r.uniform(0.85, 1.2)
    out = filtro(out, 'highpass', 60)
    # sutil eco de fora (circular para nao estragar a emenda)
    h = ir(0.6, r, 2, 0.6)
    out = np.stack([circular(signal.fftconvolve(out[c], h[c]), N) for c in range(2)]) * 0.35 + out * 0.8
    return rms_alvo(out, -20)


@som('vento', cat='clima', loop=True, kbps=96, estereo=True)
def s_vento(r):
    N = n_(36)
    P = n_(1.0)
    w = r.standard_normal((2, N))
    ext = np.concatenate([w[:, -P:], w, w[:, :P]], 1)
    nper, hop = 2048, 512
    fc = 360 * 2 ** (0.55 * curva(N, r, 0.12))
    raj = np.clip(0.55 + 0.45 * curva(N, r, 0.07), 0.1, 1.5)
    fc_e = np.concatenate([fc[-P:], fc, fc[:P]])
    raj_e = np.concatenate([raj[-P:], raj, raj[:P]])
    out = []
    for c in range(2):
        f, tt, X = signal.stft(ext[c], SR, nperseg=nper, noverlap=nper - hop, boundary=None, padded=False)
        idx = np.clip((tt * SR).astype(int), 0, len(fc_e) - 1)
        fcs = fc_e[idx] * (1 + 0.04 * c)
        g = raj_e[idx]
        lf = np.log2(np.maximum(f[:, None], 1) / fcs[None, :])
        mask = g * np.exp(-(lf / 0.11) ** 2) * 1.0 + g * 0.35 * np.exp(-((lf - 1) / 0.08) ** 2) \
            + (0.2 + 0.5 * g) * (1 / (1 + (f[:, None] / 450) ** 2)) + 0.05 * g * (f[:, None] > 2000)
        _, y = signal.istft(X * mask, SR, nperseg=nper, noverlap=nper - hop, boundary=False)
        y = np.pad(y, (0, max(0, ext.shape[1] - len(y))))[:ext.shape[1]]
        out.append(y[P:P + N])
    return rms_alvo(np.array(out), -22)


@som('casa', cat='clima', loop=True, kbps=80, estereo=True)
def s_casa(r):
    """O silencio da casa: grave quase inaudivel, a estrutura assentando e um pingo longe."""
    N = n_(44)
    out = marrom(N, r, 2) * 0.05
    out = filtro(out, 'lowpass', 180)
    buf = np.zeros((2, N + n_(4)))
    for t0 in (5.5, 17.0, 29.5, 38.0):
        d = r.uniform(1.0, 2.2)
        x = rangido(d, r.uniform(9, 14), r.uniform(18, 30), [(140, 5, 1), (260, 6, 0.8), (410, 8, 0.5), (690, 9, 0.25)], r)
        colar(buf, panear(x * r.uniform(0.25, 0.45), r.uniform(-0.8, 0.8)), t0)
    for i in range(7):
        t0 = 2 + i * 6.1 + r.uniform(-0.6, 0.6)
        nk = n_(0.3)
        tk = tempo(nk)
        ping = np.sin(2 * np.pi * r.uniform(1100, 1600) * tk * (1 + 2 * tk)) * np.exp(-tk / 0.06) * 0.12
        colar(buf, panear(ping, 0.6), t0)
    eco = np.stack([signal.fftconvolve(buf[c], ir(2.2, r, 1, 0.7)) for c in range(2)])
    buf = mix(buf, eco * 0.6)
    out = out + circular(buf, N)
    return rms_alvo(out, -30)


def trovao(r, perto):
    total = n_(8)
    buf = np.zeros((2, total))
    if perto:  # o estalo do raio
        n = n_(0.5)
        t = tempo(n)
        cr = filtro(r.standard_normal(n), 'highpass', 1200) * np.exp(-t / 0.035)
        for _ in range(9):
            i = n_(r.uniform(0.0, 0.35))
            cr[i:i + n_(0.01)] += filtro(r.standard_normal(n_(0.01)), 'bandpass', [1500, 6000]) * r.uniform(0.6, 1.4)
        colar(buf, panear(cr * 0.9, r.uniform(-0.4, 0.4)), 0.02)
    for _ in range(80):
        atraso = (0.05 if perto else 0.4) + min(5.5, r.exponential(1.0 if perto else 1.6))
        d = r.uniform(0.25, 1.6)
        n = n_(d)
        t = tempo(n)
        x = filtro(marrom(n, r), 'lowpass', r.uniform(120, 500 if perto else 300), 2)
        x *= np.clip(t / r.uniform(0.02, 0.25), 0, 1) * np.exp(-t / (d * 0.35))
        a = math.exp(-atraso / 2.2) * r.uniform(0.4, 1.0)
        colar(buf, panear(x * a, r.uniform(-0.9, 0.9)), atraso)
    buf = reverb(buf, 3.0, 0.25, r, 0.7)[:, :total]
    return fade(normal(buf, 0.92), 0.001, 0.8)


@som('trovao1', cat='clima', kbps=96, estereo=True)
def s_trovao1(r):
    return trovao(r, True)


@som('trovao2', cat='clima', kbps=96, estereo=True)
def s_trovao2(r):
    return trovao(r, False)


@som('trovao3', cat='clima', kbps=96, estereo=True)
def s_trovao3(r):
    return trovao(r, True)


# ------------------------------------------------------------------ MADEIRA
def rangido(dur, f_ini, f_fim, modos_, r, irreg=0.35, ruido=0.15):
    """Atrito gruda-solta: pulsos irregulares excitando os modos da madeira."""
    n = n_(dur)
    t = tempo(n)
    taxa = trajeto(n, [(0, f_ini), (0.5, (f_ini * f_fim) ** 0.5 * r.uniform(0.8, 1.25)), (1, f_fim)])
    taxa *= np.exp(curva(n, r, 6, periodica=False) * irreg)
    fase = np.cumsum(taxa / SR)
    imp = np.zeros(n)
    k = np.nonzero(np.diff(np.floor(fase)) > 0)[0]
    imp[k] = r.uniform(0.5, 1.0, len(k))
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.6 * (0.6 + 0.4 * np.abs(curva(n, r, 3, periodica=False)))
    x = modos(imp * e, modos_) + filtro(r.standard_normal(n), 'bandpass', [600, 3000]) * e * ruido
    return fade(x / (np.abs(x).max() + 1e-12))


TABUA = [(320, 12, 1), (690, 15, 0.8), (1150, 18, 0.6), (1900, 20, 0.4), (2800, 22, 0.25)]


@som('tabua1')
def s_tabua1(r):
    return normal(reverb(rangido(0.55, 70, 40, TABUA, r), 0.8, 0.2, r))


@som('tabua2')
def s_tabua2(r):
    return normal(reverb(rangido(0.9, 35, 90, [(f * 0.85, q, g) for f, q, g in TABUA], r), 0.8, 0.2, r))


@som('tabua3')
def s_tabua3(r):
    return normal(reverb(rangido(1.3, 25, 55, [(f * 0.7, q, g) for f, q, g in TABUA], r, irreg=0.5), 1.0, 0.22, r))


@som('porta_range')
def s_porta_range(r):
    # dobradica: guincho afinado que sobe e oscila, mais o corpo da porta
    gui = rangido(2.3, 180, 520, [(880, 25, 1), (1760, 30, 0.6), (2640, 30, 0.35), (3900, 30, 0.2)], r, irreg=0.25, ruido=0.05)
    corpo = rangido(2.3, 40, 70, [(150, 6, 1), (330, 8, 0.6)], r)
    return normal(reverb(gui * 0.8 + corpo * 0.35, 1.3, 0.3, r))


@som('porta_bate')
def s_porta_bate(r):
    n = n_(1.6)
    t = tempo(n)
    imp = np.zeros(n)
    imp[0] = 1
    for d, a in ((0.07, 0.35), (0.13, 0.2), (0.21, 0.12)):  # batente tremendo
        imp[n_(d)] += a
    pancada = modos(imp, [(85, 4, 1.2), (140, 6, 1), (230, 7, 0.8), (380, 8, 0.5), (520, 9, 0.35)])
    pancada += filtro(r.standard_normal(n), 'lowpass', 320) * np.exp(-t / 0.06) * 0.8
    trinco = metal(3100, 0.25, r, decai=0.08) * 0.25
    x = pancada / np.abs(pancada).max()
    x[n_(0.01):n_(0.01) + len(trinco)] += trinco
    return normal(sat(reverb(x, 1.3, 0.32, r), 1.3))


@som('batidas')
def s_batidas(r):
    n = n_(1.5)
    imp = np.zeros(n)
    for i, d in enumerate((0.0, 0.38, 0.76)):
        imp[n_(d)] = 1 - i * 0.08
    x = modos(imp, [(110, 5, 1), (190, 6, 0.8), (300, 7, 0.6), (450, 8, 0.4), (1200, 10, 0.15)])
    return normal(reverb(x, 1.1, 0.3, r))


@som('arrasto')
def s_arrasto(r):
    x = rangido(2.3, 15, 45, [(90, 4, 1), (180, 5, 0.8), (340, 6, 0.6), (620, 7, 0.3)], r, irreg=0.6, ruido=0.6)
    x = filtro(x, 'lowpass', 1400)
    return normal(reverb(x, 1.4, 0.35, r))


@som('gaveta')
def s_gaveta(r):
    n = n_(0.75)
    t = tempo(n)
    corre = rangido(0.42, 60, 110, [(640, 6, 1), (1300, 8, 0.6), (2100, 9, 0.3)], r, irreg=0.6, ruido=0.5)
    x = np.zeros(n)
    x[:len(corre)] += corre * 0.7
    imp = np.zeros(n)
    imp[n_(0.43)] = 1
    for _ in range(5):
        imp[n_(0.43 + r.uniform(0.01, 0.2))] += r.uniform(0.1, 0.3)
    x += modos(imp, [(140, 5, 1), (310, 7, 0.6), (2300, 12, 0.2)]) * 0.8
    return normal(reverb(x * np.minimum(1, t / 0.01), 0.7, 0.2, r))


def passo(r, pesado=False, rangir=False):
    n = n_(0.75 if rangir else 0.4)
    t = tempo(n)
    x = np.zeros(n)
    esc = r.uniform(0.9, 1.12)
    for d, a in ((0.0, 1.0), (r.uniform(0.045, 0.085), r.uniform(0.35, 0.6))):  # calcanhar e ponta
        i = n_(d)
        tt = t[:n - i]
        f = (60 if pesado else 105) * esc * (1 + 0.8 * np.exp(-tt / 0.012))
        tom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-tt / (0.07 if pesado else 0.045))
        abafado = filtro(r.standard_normal(n - i), 'lowpass', 160 if pesado else 260) * np.exp(-tt / (0.05 if pesado else 0.03))
        baque = tom * 0.45 + abafado * 2.2
        sola = filtro(r.standard_normal(n - i), 'bandpass', [1500, 6000]) * np.exp(-tt / 0.003) * (0.05 if pesado else 0.15)
        imp = np.zeros(n - i)
        imp[0] = 1
        tabua = modos(imp, [(180 * esc, 8, 1), (410 * esc, 10, 0.7), (730 * esc, 12, 0.5), (1260 * esc, 14, 0.3), (2100 * esc, 16, 0.18)])
        x[i:] += a * (baque * (1.3 if pesado else 0.8) + tabua * 1.6 + sola)
    raspa = filtro(r.standard_normal(n), 'bandpass', [900, 4000]) * np.exp(-np.maximum(0, t - 0.05) / 0.03) * (t > 0.04) * 0.08
    x += raspa
    if pesado:  # garras batendo na madeira
        for k in range(3):
            i = n_(0.012 + k * r.uniform(0.012, 0.03))
            x[i:i + n_(0.01)] += filtro(r.standard_normal(n_(0.01)), 'bandpass', [2800, 6500]) * np.exp(-tempo(n_(0.01)) / 0.002) * 0.9
    if rangir:
        c = rangido(0.35, r.uniform(40, 70), r.uniform(25, 60), TABUA, r) * 0.35
        x[n_(0.1):n_(0.1) + len(c)] += c
    return normal(reverb(fade(x, 0.0005, 0.05), 0.5, 0.12, r))


for _i in range(6):
    som(f'passo{_i + 1}')(lambda r, i=_i: passo(r, rangir=i >= 4))
for _i in range(3):
    som(f'passo_monstro{_i + 1}')(lambda r, i=_i: passo(r, pesado=True, rangir=i == 2))


# ------------------------------------------------------------------ QUINTAL (capitulo 4): grama molhada, chuva ao ar livre, zinco, portao, balanco
def filtro_laco(x, tipo, f):
    """Filtra um loop sem abrir degrau na emenda (aquece o filtro com o fim do proprio loop)."""
    P = min(x.shape[-1], n_(1.0))
    return filtro(np.concatenate([x[..., -P:], x], -1), tipo, f)[..., P:]


def eco_laco(x, seg, molhado, r, escuro=0.5):
    N = x.shape[-1]
    h = ir(seg, r, 2, escuro)
    w = np.stack([circular(signal.fftconvolve(x[c], h[c]), N) for c in range(2)])
    return x * (1 - molhado * 0.4) + w * molhado


def graos(n, r, taxa, banda, dur_grao=0.003, env_=None):
    """Chiado granular: estalinhos curtos (capim quebrando, folhas, gotas miudas)."""
    imp = np.zeros(n)
    q = max(1, int(taxa * n / SR))
    idx = r.integers(0, n, q)
    imp[idx] = r.standard_normal(q)
    if env_ is not None:
        imp *= env_
    ng = max(8, n_(dur_grao))
    ker = r.standard_normal(ng) * np.exp(-tempo(ng) / (dur_grao / 3))
    return filtro(signal.fftconvolve(imp, ker)[:n], 'bandpass', banda)


def bolha(f, dur, r, sobe=8.0):
    """Gota caindo na agua (Minnaert): seno que sobe um pouco e morre rapido."""
    n = n_(dur)
    t = tempo(n)
    return np.sin(2 * np.pi * f * t * (1 + sobe * t)) * np.exp(-t / (dur / 4)) * np.minimum(1, t / 0.0004)


def passo_grama(r, pesado=False):
    n = n_(0.85 if pesado else 0.6)
    t = tempo(n)
    x = np.zeros(n)
    esc = r.uniform(0.9, 1.1)
    for d, a in ((0.0, 1.0), (r.uniform(0.06, 0.1), r.uniform(0.4, 0.65))):  # calcanhar e ponta
        i = n_(d)
        m = n - i
        tt = t[:m]
        baque = filtro(r.standard_normal(m), 'lowpass', (110 if pesado else 190) * esc) * np.exp(-tt / (0.06 if pesado else 0.035))
        e = np.exp(-tt / (0.09 if pesado else 0.06)) * np.minimum(1, tt / 0.004)
        capim = graos(m, r, 4000 if pesado else 2500, [1200, 6500], 0.0015, e)  # capim amassando (estalinhos)
        agua = filtro(r.standard_normal(m), 'bandpass', [350, 1600]) * e * (0.5 + 0.5 * np.abs(curva(m, r, 40, periodica=False)))  # agua espremida
        x[i:] += a * (baque * (16.0 if pesado else 9.0) + capim * 0.8 + agua * 0.9)
    for _ in range(r.integers(3, 8 if pesado else 6)):  # gotinhas que espirram
        colar(x, bolha(r.uniform(1800, 4200), r.uniform(0.02, 0.05), r) * r.uniform(0.05, 0.16), r.uniform(0.005, 0.18))
    lev, i = n_(0.25 if pesado else 0.18), n_(0.3 if pesado else 0.22)  # o pe saindo do barro
    if i + lev <= n:
        tl = tempo(lev)
        jan = np.sin(np.pi * tl / (lev / SR)) ** 2
        x[i:i + lev] += filtro(r.standard_normal(lev), 'bandpass', [300, 1200]) * jan * (0.35 if pesado else 0.18)
        x[i:i + lev] += graos(lev, r, 1500, [1500, 6000], 0.0015, jan) * 0.3
    if pesado:  # garras rasgando o capim
        for k in range(3):
            j, L = n_(0.01 + k * r.uniform(0.02, 0.05)), n_(0.07)
            if j + L <= n:
                x[j:j + L] += graos(L, r, 14000, [2000, 6500], 0.0015, np.exp(-tempo(L) / 0.025)) * 0.6
    return normal(reverb(fade(x, 0.0005, 0.04), 0.35, 0.06, r))  # ao ar livre: quase sem eco


for _i in range(6):
    som(f'passo_grama{_i + 1}')(lambda r, i=_i: passo_grama(r))
for _i in range(3):
    som(f'passo_monstro_grama{_i + 1}')(lambda r, i=_i: passo_grama(r, pesado=True))


def coaxar(dur, taxa, f0, r):
    """Sapo: trinado de pulsos graves."""
    n = n_(dur)
    t = tempo(n)
    fase = np.cumsum(np.full(n, taxa) * (1 + 0.05 * np.sin(2 * np.pi * 0.7 * t)) / SR)
    pul = np.sin(np.pi * (fase % 1)) ** 6
    tom = sum(np.sin(2 * np.pi * f0 * k * t * (1 - 0.02 * t / dur) + r.uniform(0, 6)) / k ** 1.3 for k in range(1, 6))
    e = np.minimum(1, t / 0.15) * np.minimum(1, (dur - t) / 0.3)
    return tom * pul * e


@som('quintal', cat='clima', loop=True, kbps=112, estereo=True)
def s_quintal(r):
    """Chuva ao ar livre: chiado aberto, gotas no capim e nas folhas, pingos grossos das arvores, a calha
    escorrendo, o vento nas copas e sapos longe."""
    S = 40
    N = n_(S)
    F = np.fft.rfft
    forca = 1 + 0.2 * curva(N, r, 0.06)
    out = espectral(N, r, lambda f: 1 / np.sqrt(f) / (1 + (480 / f) ** 3) / (1 + (f / 12000) ** 2), 2) * forca * 0.3
    for c in range(2):  # gotas miudas no capim e nas folhas
        imp = np.zeros(N)
        q = S * 900
        idx = r.integers(0, N, q)
        imp[idx] = r.standard_normal(q) * forca[idx]
        ker = r.standard_normal(n_(0.003)) * np.exp(-tempo(n_(0.003)) / 0.0008)
        y = np.fft.irfft(F(imp) * F(np.pad(ker, (0, N - len(ker)))), N)
        out[c] += filtro_laco(y, 'bandpass', [2200, 9000]) * 0.5
    # vento nas copas (folhas chiando em rajadas)
    raj = np.maximum(0.05, 0.35 + 0.65 * curva(N, r, 0.05))
    out += espectral(N, r, lambda f: (f > 700) / (1 + (f / 6000) ** 2) / np.sqrt(f), 2) * raj * 0.16
    # a calha da casa escorrendo (esquerda): agua corrida e bolhinhas
    gl = np.zeros(N + n_(0.3))
    t0 = 0.0
    while t0 < S:
        colar(gl, bolha(r.uniform(280, 900), r.uniform(0.02, 0.06), r, sobe=r.uniform(4, 14)) * r.uniform(0.2, 1), t0)
        t0 += r.exponential(0.03)
    gl = filtro_laco(circular(gl, N), 'lowpass', 2500) * 0.06
    gl += espectral(N, r, lambda f: np.exp(-(np.log2(np.maximum(f, 1) / 900) / 0.9) ** 2)) * (0.6 + 0.3 * curva(N, r, 3)) * 0.02
    out += panear(gl, -0.6)
    # pingos grossos caindo das arvores (nas folhas e nas pocas)
    buf = np.zeros((2, N + n_(1)))
    for _ in range(int(S * 3.5)):
        t0, p = r.uniform(0, S), r.uniform(-0.9, 0.9)
        if r.random() < 0.5:
            x = bolha(r.uniform(500, 1400), r.uniform(0.04, 0.09), r, sobe=r.uniform(2, 6)) * r.uniform(0.04, 0.12)
        else:
            L = n_(0.03)
            x = filtro(r.standard_normal(L), 'bandpass', [700, 2600]) * np.exp(-tempo(L) / 0.006) * r.uniform(0.15, 0.35)
        colar(buf, panear(x, p), t0)
    out += circular(buf, N)
    # sapos longe (cururu grave e uma perereca aguda)
    sap = np.zeros((2, N + n_(4)))
    for p, f0, taxa, per in ((-0.7, r.uniform(380, 460), 13, 8.5), (0.65, r.uniform(520, 600), 17, 11.0)):
        t0 = r.uniform(0, 3)
        while t0 < S:
            colar(sap, panear(coaxar(r.uniform(1.4, 2.6), taxa * r.uniform(0.95, 1.05), f0, r), p), t0)
            t0 += per * r.uniform(0.7, 1.3)
    t0 = 1.0
    while t0 < S:
        for k in range(r.integers(2, 5)):
            L = n_(0.05)
            tl = tempo(L)
            cr = np.sin(2 * np.pi * r.uniform(2300, 2700) * tl) * np.sin(np.pi * (tl * 90 % 1)) ** 4 * np.sin(np.pi * tl / (L / SR))
            colar(sap, panear(cr * 0.5, 0.2), t0 + k * 0.14)
        t0 += r.uniform(4, 9)
    sap = reverb(filtro(sap, 'lowpass', 3000), 1.6, 0.55, r, 0.7)
    out += circular(sap, N) * 0.05
    out = eco_laco(out, 0.5, 0.12, r)  # a casa e o muro devolvem um pouco
    return rms_alvo(filtro_laco(out, 'highpass', 70), -21)


@som('chuva_zinco', cat='clima', loop=True, kbps=112, estereo=True)
def s_chuva_zinco(r):
    """Debaixo do telhado de zinco do galpao: chuva tamborilando na chapa e uma goteira no chao."""
    S = 24
    N = n_(S)
    F = np.fft.rfft
    forca = 1 + 0.18 * curva(N, r, 0.1)
    out = espectral(N, r, lambda f: 1 / np.sqrt(f) / (1 + (900 / f) ** 2) / (1 + (f / 10000) ** 3), 2) * forca * 0.3
    for c in range(2):
        for k in range(9):
            f = 1500 * 1.16 ** k * r.uniform(0.95, 1.05)
            nk = n_(0.09)
            t = tempo(nk)
            ker = sum(np.sin(2 * np.pi * f * m * t + r.uniform(0, 6)) * np.exp(-t / (0.035 / (1 + i * 0.8))) / (1 + i) for i, m in enumerate((1, 1.58, 2.31, 3.07)))
            ker = ker + filtro(r.standard_normal(nk), 'bandpass', [250, 800]) * np.exp(-t / 0.02) * 2.5  # a chapa batendo
            ker *= np.minimum(1, t / 0.0005)
            imp = np.zeros(N)
            q = int(S * 70)
            idx = r.integers(0, N, q)
            np.add.at(imp, idx, r.pareto(2.2, q) * 0.12 * forca[idx])
            out[c] += np.fft.irfft(F(imp) * F(np.pad(ker, (0, N - nk))), N)
    out += espectral(N, r, lambda f: np.exp(-(np.log2(np.maximum(f, 1) / 220) / 0.7) ** 2), 2) * 0.12 * forca  # ronco grave da chapa
    buf = np.zeros((2, N + n_(1)))
    t0 = 0.4
    while t0 < S:  # goteira na poca do chao
        colar(buf, panear(bolha(r.uniform(900, 1300), 0.08, r, 3) * 0.35, 0.35), t0)
        t0 += r.uniform(1.1, 1.6)
    out += circular(buf, N)
    out = eco_laco(out, 0.45, 0.25, r, 0.3)  # sala pequena de madeira
    return rms_alvo(filtro_laco(out, 'highpass', 70), -19)


@som('portao')
def s_portao(r):
    """Portao de ferro: a corrente correndo, o cadeado caindo, a dobradica enferrujada e o portao batendo."""
    n = n_(3.6)
    x = np.zeros(n)
    for ini in (0.0, 0.16, 0.34):  # corrente sacudindo e escorregando
        for _ in range(r.integers(4, 8)):
            colar(x, metal(r.uniform(1300, 3800), 0.4, r, (1, 2.76, 5.4, 8.9), r.uniform(0.06, 0.2)) * r.uniform(0.25, 0.7), ini + r.uniform(0, 0.12))
    L = n_(0.5)
    x[:L] += filtro(r.standard_normal(L), 'bandpass', [1500, 5000]) * np.exp(-tempo(L) / 0.15) * 0.08
    cai = metal(720, 0.6, r, (1, 2.4, 4.1, 6.3), 0.25) * 0.8  # o cadeado batendo no chao
    cai[:n_(0.05)] += filtro(r.standard_normal(n_(0.05)), 'lowpass', 400) * np.exp(-tempo(n_(0.05)) / 0.01) * 1.5
    colar(x, cai, 0.62)
    gui = rangido(1.5, 280, 620, [(880, 30, 1), (1760, 35, 0.5), (2640, 35, 0.3)], r, irreg=0.18, ruido=0.03)  # dobradica guinchando
    range_ = rangido(1.5, 60, 120, [(520, 20, 1), (1240, 25, 0.7), (1980, 28, 0.45)], r, irreg=0.4, ruido=0.05)  # ferrugem rangendo
    vibra = rangido(1.5, 30, 50, [(180, 8, 1), (360, 10, 0.6)], r) * 0.3
    colar(x, (gui * 0.6 + range_ * 0.45 + vibra), 0.95)
    bate = metal(260, 1.2, r, (1, 2.32, 4.25, 6.63, 9.1), 0.6) * 0.9  # bate no batente
    for _ in range(4):
        colar(bate, metal(r.uniform(1500, 3500), 0.3, r, (1, 2.76, 5.4), 0.08) * 0.3, r.uniform(0.02, 0.2))
    colar(x, bate, 2.45)
    return normal(reverb(fade(x, 0.0005, 0.05), 0.6, 0.12, r))


@som('balanco', cat='efeito', loop=True)
def s_balanco(r):
    """Uma ida e volta do balanco (4,833 s, o periodo do balanco no jogo): o gancho rangendo nas duas pontas."""
    T = 2 * math.pi / 1.3
    N = n_(T)
    buf = np.zeros(N + n_(1.5))
    for t0, f0, f1, k in ((0.15, 420, 650, 1.0), (T / 2 + 0.15, 600, 380, 0.88)):
        g = rangido(r.uniform(0.75, 0.95), f0, f1, [(1100 * k, 40, 1), (2200 * k, 40, 0.5), (3300 * k, 40, 0.25)], r, irreg=0.15, ruido=0.03)
        c = rangido(0.6, 20, 30, [(380, 8, 1), (820, 10, 0.4)], r) * 0.25  # a corrente rocando
        colar(buf, g * 0.8 + np.pad(c, (0, max(0, len(g) - len(c))))[:len(g)], t0)
        colar(buf, metal(r.uniform(2400, 3200), 0.3, r, (1, 2.76, 5.4), 0.06) * 0.15, t0 + 0.4)
    y = circular(reverb(buf, 0.5, 0.1, r), N)
    return rms_alvo(filtro_laco(y, 'highpass', 120), -22)


# ------------------------------------------------------------------ O OUVINTE
def respiro(dur, r, entra, rouco=0.5, escala=0.75):
    n = n_(dur)
    t = tempo(n)
    if entra:
        e = np.clip(t / (dur * 0.7), 0, 1) ** 1.5 * np.clip((dur - t) / 0.08, 0, 1)
        F = vogal_traj(n, [(0, 'u'), (1, 'y')])
    else:
        e = np.clip(t / 0.12, 0, 1) * np.exp(-t / (dur * 0.45))
        F = vogal_traj(n, [(0, 'y'), (1, 'o')])
    ar = formantes(r.standard_normal(n), F, escala) * 0.6 + filtro(r.standard_normal(n), 'bandpass', [1800, 5500]) * 0.25
    # chocalho da garganta (fry): pulsos irregulares a ~30 Hz
    fry = np.abs(glote(np.full(n, 31.0), r, jitter=0.12, aspereza=0.6))
    ar *= 1 - rouco + rouco * np.clip(fry * 3, 0, 1.5)
    if not entra:
        voz = formantes(glote(np.full(n, 52.0) * (1 - 0.1 * t / dur), r, 0.03, 0.7), F, escala) * 0.5
        ar += voz * np.exp(-t / 0.5)
        for _ in range(int(dur * 6)):  # saliva estalando
            i = r.integers(0, n - 200)
            ar[i:i + 120] += filtro(r.standard_normal(120), 'bandpass', [2000, 4500]) * 0.25 * np.hanning(120)
    return ar * e


@som('respiracao', cat='monstro', loop=True)
def s_respiracao(r):
    N = n_(5.6)
    buf = np.zeros(N + n_(2))
    colar(buf, respiro(2.0, r, True), 0.15)
    colar(buf, respiro(2.7, r, False), 2.45)
    y = circular(reverb(buf, 0.7, 0.18, r), N)
    return rms_alvo(filtro(y, 'highpass', 50), -20)


@som('rosnado', cat='monstro', loop=True)
def s_rosnado(r):
    N = n_(4.0)
    n = 2 * N
    t = tempo(n)
    # tudo periodico em N: o rosnado emenda sem costura
    ciclos = round(52 * N / SR)
    f0 = np.full(n, ciclos * SR / N) * (1 + 0.06 * np.sin(2 * np.pi * t * SR / N) + 0.025 * np.sin(2 * np.pi * 3 * t * SR / N))
    src = glote(f0, r, 0.0, 0.75, 0.5)
    trem = 1 + 0.45 * np.sin(2 * np.pi * (round(11 * N / SR) * SR / N) * t)
    F = [np.full(n, v) * (1 + 0.05 * np.sin(2 * np.pi * 2 * t * SR / N + k)) for k, v in enumerate(VOGAIS['o'])]
    x = formantes(src * trem, F, 0.7)
    ruido = np.tile(rosa(N, r), 2)
    x = x / np.abs(x).max() + formantes(ruido, F, 0.7) * 0.03
    x = sat(x * 1.2, 2.2)
    x = filtro(x, 'highpass', 35)
    return normal(x[N:])


def urro(r, pico, dur=3.0, vog=(('a', 0.0), ('a', 0.55), ('o', 1.0)), esc=0.72, grave=0.55):
    n = n_(dur)
    t = tempo(n)
    f0 = trajeto(n, [(0, 85), (0.1, pico * 0.8), (0.22, pico), (0.6, pico * 0.85), (0.85, pico * 0.55), (1, 70)])
    f0 *= 1 + 0.03 * np.sin(2 * np.pi * 7 * t) * np.clip(t / 0.5, 0, 1)
    F = vogal_traj(n, [(p, v) for v, p in vog])
    vozes = formantes(glote(f0, r, 0.025, 0.35, 0.8), F, esc) \
        + 0.55 * formantes(glote(f0 * 1.47, r, 0.03, 0.2, 0.9), F, esc) \
        + 0.8 * formantes(glote(f0 * 0.5, r, 0.05, 0.8, 0.5), F, esc * 0.9)
    vozes /= np.abs(vozes).max()
    ar = formantes(r.standard_normal(n), F, esc) * 0.35 + filtro(r.standard_normal(n), 'bandpass', [2500, 6000]) * 0.07
    e = np.clip(t / 0.12, 0, 1) * np.clip((dur - t) / (dur * 0.35), 0, 1) ** 0.8
    x = filtro(sat((vozes + ar) * e * 1.6, 2.0), 'lowpass', 7000)
    # camada grave (o peito do bicho): mesma coisa mais lenta e mais grave
    baixo = signal.resample(x, int(n / grave))[:n] if grave else 0
    y = x + 0.6 * baixo
    return normal(reverb(filtro(y, 'highpass', 40), 1.6, 0.28, r))


@som('urro1', cat='monstro')
def s_urro1(r):
    return urro(r, 330, 3.0)


@som('urro2', cat='monstro')
def s_urro2(r):
    return urro(r, 420, 2.4, (('e', 0.0), ('a', 0.4), ('u', 1.0)), esc=0.8)


@som('urro3', cat='monstro')
def s_urro3(r):
    return urro(r, 240, 3.4, (('o', 0.0), ('a', 0.5), ('o', 1.0)), esc=0.65, grave=0.5)


@som('grito', cat='monstro')
def s_grito(r):
    """O grito do susto: guincho agudo, rasgado, com uma pancada grave por baixo."""
    dur = 1.7
    n = n_(dur)
    t = tempo(n)
    f0 = trajeto(n, [(0, 500), (0.08, 980), (0.4, 1150), (0.8, 850), (1, 620)])
    f0 *= 1 + 0.045 * np.sin(2 * np.pi * 11 * t) + 0.02 * curva(n, r, 30, periodica=False)
    F = vogal_traj(n, [(0, 'a'), (0.6, 'e'), (1, 'a')])
    v = formantes(glote(f0, r, 0.03, 0.45, 1.0), F, 1.15) + 0.6 * formantes(glote(f0 * 1.06, r, 0.04, 0.3, 1.0), F, 1.2)
    v /= np.abs(v).max()
    chiado = filtro(r.standard_normal(n), 'bandpass', [2800, 7500]) * 0.45
    e = np.clip(t / 0.03, 0, 1) * np.clip((dur - t) / 0.6, 0, 1)
    x = sat((v + chiado) * e * 2, 3.0)
    x = mix(x * 0.8, boom(1.0, r, 42, 1.6) * 0.9)
    return normal(reverb(x, 1.4, 0.25, r))


@som('estalo', cat='monstro')
def s_estalo(r):
    """Ossos estalando quando ele se contorce."""
    n = n_(1.0)
    x = np.zeros(n)
    t = 0.02
    while t < 0.8:
        i = n_(t)
        k = n_(0.03)
        tk = tempo(k)
        cr = filtro(r.standard_normal(k), 'bandpass', [r.uniform(1200, 2200), r.uniform(3500, 6000)]) * np.exp(-tk / 0.004)
        cr += np.sin(2 * np.pi * r.uniform(120, 220) * tk) * np.exp(-tk / 0.008) * 0.8
        x[i:i + k] += cr[:n - i] * r.uniform(0.5, 1)
        for _ in range(r.integers(4, 12)):  # esfarelado
            j = i + r.integers(0, n_(0.04))
            if j + 40 < n:
                x[j:j + 40] += r.standard_normal(40) * np.hanning(40) * r.uniform(0.05, 0.25)
        t += r.uniform(0.04, 0.16)
    return normal(reverb(filtro(x, 'highpass', 90), 0.6, 0.15, r))


def gemido(r, dur, f_ini, f_fim):
    n = n_(dur)
    t = tempo(n)
    f0 = trajeto(n, [(0, f_ini), (0.3, f_ini * 1.08), (1, f_fim)]) * (1 + 0.03 * np.sin(2 * np.pi * 4.5 * t))
    F = vogal_traj(n, [(0, 'u'), (0.5, 'o'), (1, 'u')])
    v = formantes(glote(f0, r, 0.04, 0.5, 0.4), F, 0.75)
    v = v / np.abs(v).max() + formantes(r.standard_normal(n), F, 0.75) * 0.08
    e = np.clip(t / 0.25, 0, 1) * np.clip((dur - t) / (dur * 0.5), 0, 1)
    return normal(reverb(sat(v * e * 1.3, 1.6), 1.2, 0.25, r))


@som('gemido1', cat='monstro')
def s_gemido1(r):
    return gemido(r, 2.2, 88, 58)


@som('gemido2', cat='monstro')
def s_gemido2(r):
    return gemido(r, 1.6, 75, 64)


@som('farejar', cat='monstro')
def s_farejar(r):
    n = n_(1.5)
    x = np.zeros(n)
    for k in range(4):
        d = r.uniform(0.07, 0.1)
        m = n_(d)
        tk = tempo(m)
        sn = formantes(r.standard_normal(m), [260, 1100, 2300, 3300], 0.9) * 0.5 + filtro(r.standard_normal(m), 'bandpass', [1800, 6500]) * 0.6
        colar(x, sn * np.sin(np.pi * tk / d) ** 1.5 * (1 - k * 0.1), 0.05 + k * 0.17)
    m = n_(0.45)
    tk = tempo(m)
    bufo = formantes(r.standard_normal(m), VOGAIS['u'], 0.8) * np.clip(tk / 0.02, 0, 1) * np.exp(-tk / 0.12)
    colar(x, bufo * 1.2, 0.85)
    return normal(reverb(x, 0.6, 0.15, r))


@som('arranhao', cat='monstro')
def s_arranhao(r):
    n = n_(1.7)
    x = np.zeros(n)
    for k in range(3):
        a = rangido(1.1, r.uniform(500, 800), r.uniform(300, 600), [(1700, 4, 1), (2900, 5, 0.8), (4300, 6, 0.6), (650, 5, 0.4)], r, irreg=0.7, ruido=0.9)
        colar(x, a * r.uniform(0.6, 1), 0.05 + k * 0.06)
    return normal(reverb(filtro(x, 'highpass', 200), 0.7, 0.18, r))


# ------------------------------------------------------------------ OUTROS SONS
def sussurro(r, dur=3.0):
    n = n_(dur)
    out = np.zeros(n)
    for voz in range(2):
        t = 0.05 + voz * r.uniform(0.25, 0.5)
        esc = r.uniform(0.95, 1.15)
        while t < dur - 0.3:
            for _s in range(r.integers(2, 5)):  # uma "palavra"
                cons = r.choice(['s', 'x', 'f', 'h', 't', 'k'])
                cd = {'s': 0.09, 'x': 0.1, 'f': 0.07, 'h': 0.06, 't': 0.03, 'k': 0.035}[cons]
                m = n_(cd)
                ruido = r.standard_normal(m)
                faixa = {'s': [4500, 9000], 'x': [2000, 4500], 'f': [1500, 7000], 'h': [600, 3500], 't': [3000, 8000], 'k': [1200, 3500]}[cons]
                c = filtro(ruido, 'bandpass', faixa) * np.hanning(m) * (0.5 if cons in 'sx' else 0.35)
                colar(out, c * (1 - voz * 0.4), t)
                t += cd * 0.8
                vd = r.uniform(0.09, 0.22)
                m = n_(vd)
                v1, v2 = r.choice(list('aeiou'), 2)
                F = vogal_traj(m, [(0, v1), (1, v2)])
                vv = formantes(r.standard_normal(m), F, esc, ganhos=(0.4, 0.8, 0.6, 0.35)) * np.hanning(m) ** 0.7
                colar(out, vv * (1 - voz * 0.4) * 0.8, t)
                t += vd
            t += r.uniform(0.12, 0.35)
    return normal(reverb(filtro(out, 'highpass', 300), 1.5, 0.4, r))


for _i in range(3):
    som(f'sussurro{_i + 1}')(lambda r: sussurro(r))


@som('risada')
def s_risada(r):
    """Risadinha de crianca, longe, no escuro."""
    n = n_(2.2)
    x = np.zeros(n)
    t = 0.05
    f = 470
    for k in range(6):
        h = n_(0.045)
        colar(x, filtro(r.standard_normal(h), 'bandpass', [1000, 4000]) * np.hanning(h) * 0.3, t)
        t += 0.035
        d = r.uniform(0.08, 0.11)
        m = n_(d)
        f0 = np.linspace(f, f * 0.9, m)
        F = vogal_traj(m, [(0, 'e'), (1, 'i')])
        v = formantes(glote(f0, r, 0.02, 0.05, 0.7), F, 1.3) + formantes(r.standard_normal(m), F, 1.3) * 0.05
        colar(x, v / (np.abs(v).max() + 1e-9) * np.hanning(m) ** 0.6 * (1 - k * 0.08), t)
        t += d + r.uniform(0.04, 0.08)
        f *= 0.95
    x = filtro(x, 'lowpass', 3200)
    return normal(reverb(x, 2.2, 0.55, r))


def vidro(r, grande):
    n = n_(2.2 if grande else 1.4)
    x = np.zeros(n)
    t = tempo(n)
    baque = np.sin(2 * np.pi * 140 * t) * np.exp(-t / 0.05) * (0.8 if grande else 0.5)
    x += baque + filtro(r.standard_normal(n), 'lowpass', 500) * np.exp(-t / 0.03) * 0.6
    x += filtro(r.standard_normal(n), 'highpass', 3000) * np.exp(-t / (0.12 if grande else 0.07)) * 1.2
    for k in range(70 if grande else 34):
        tt = 0.005 + r.exponential(0.25 if grande else 0.15)
        if tt > n / SR - 0.2:
            continue
        f = r.uniform(2400, 8500)
        p = metal(f, 0.2, r, (1, 2.32, 4.1), decai=r.uniform(0.02, 0.09))
        colar(x, p * r.uniform(0.15, 0.5) * math.exp(-tt * 1.5), tt)
    return normal(reverb(x, 0.9, 0.2, r))


@som('vidro_garrafa')
def s_vidro_garrafa(r):
    return vidro(r, False)


@som('vidro_grande')
def s_vidro_grande(r):
    return vidro(r, True)


@som('tiro')
def s_tiro(r):
    n = n_(2.2)
    t = tempo(n)
    estalo = filtro(r.standard_normal(n), 'highpass', 1500) * np.exp(-t / 0.006) * 1.5
    corpo = filtro(r.standard_normal(n), 'lowpass', 900) * np.exp(-t / 0.08)
    grave = np.sin(2 * np.pi * np.cumsum(62 * (1 + 2 * np.exp(-t / 0.02))) / SR) * np.exp(-t / 0.22) * 1.4
    x = sat(estalo + corpo + grave, 2.0)
    return normal(reverb(x, 1.8, 0.45, r, 0.6))


@som('tombo')
def s_tombo(r):
    n = n_(1.4)
    x = np.zeros(n)
    for d, a, f in ((0.0, 1.0, 55), (0.13, 0.55, 75), (0.27, 0.35, 90)):
        tt = tempo(n - n_(d))
        b = np.sin(2 * np.pi * np.cumsum(f * (1 + np.exp(-tt / 0.015))) / SR) * np.exp(-tt / 0.12)
        imp = np.zeros(len(tt))
        imp[0] = 1
        b += modos(imp, [(180, 6, 1), (410, 8, 0.6), (760, 9, 0.35)]) * 0.8
        colar(x, b * a, d)
    for _ in range(8):  # ossos batendo
        i = n_(r.uniform(0.02, 0.4))
        x[i:i + 80] += filtro(r.standard_normal(80), 'bandpass', [1500, 4000]) * np.hanning(80) * 0.3
    return normal(reverb(sat(x, 1.3), 1.0, 0.25, r))


@som('pagina')
def s_pagina(r):
    n = n_(0.7)
    t = tempo(n)
    e = np.sin(np.pi * np.clip(t / 0.6, 0, 1)) ** 2
    imp = (r.random(n) < 0.02) * r.standard_normal(n)
    x = filtro(imp, 'highpass', 1500) * e + filtro(r.standard_normal(n), 'bandpass', [2000, 8000]) * e * 0.15
    return normal(reverb(x, 0.4, 0.1, r))


@som('chaves')
def s_chaves(r):
    n = n_(1.0)
    x = np.zeros(n)
    for chacoalho in (0.0, 0.18, 0.33):
        for _ in range(r.integers(3, 6)):
            tt = chacoalho + r.uniform(0, 0.08)
            colar(x, metal(r.uniform(1800, 4800), 0.5, r, (1, 2.76, 5.4, 8.9), r.uniform(0.12, 0.35)) * r.uniform(0.3, 0.8), tt)
    return normal(reverb(x, 0.6, 0.15, r))


@som('martelo')
def s_martelo(r):
    n = n_(0.7)
    imp = np.zeros(n)
    imp[0] = 1
    x = mix(modos(imp, [(150, 5, 1), (330, 7, 0.7), (620, 8, 0.4)]), metal(2150, 0.6, r, (1, 2.3, 3.4, 5.2), 0.12) * 0.4)
    return normal(reverb(x, 0.9, 0.25, r))


@som('estatica')
def s_estatica(r):
    n = n_(3.0)
    t = tempo(n)
    x = filtro(r.standard_normal(n), 'bandpass', [300, 4000]) * (0.6 + 0.4 * np.abs(curva(n, r, 4, periodica=False)))
    estalos = (r.random(n) < 0.002) * r.standard_normal(n) * 4
    x += filtro(estalos, 'highpass', 800)
    assobio = np.sin(2 * np.pi * np.cumsum(trajeto(n, [(0, 1800), (0.5, 900), (1, 1300)])) / SR) * 0.15
    F = vogal_traj(n, [(i / 8, v) for i, v in enumerate('aoeiuaoea')])
    voz = formantes(glote(trajeto(n, [(0, 130), (0.5, 110), (1, 125)]), r, 0.03), F) * (np.sin(2 * np.pi * 3.5 * t) > 0) * 0.2
    x = x + assobio + voz / (np.abs(voz).max() + 1e-9) * 0.25
    return fade(normal(x), 0.05, 0.3)


@som('fita')
def s_fita(r):
    """Gravador cassete: tecla PLAY afundando, motor pegando e o chiado da fita."""
    n = n_(1.6)
    t = tempo(n)
    imp = np.zeros(n)
    imp[0] = 1
    imp[n_(0.06)] = 0.6
    clunk = modos(imp, [(220, 6, 1), (900, 9, 0.6), (2600, 12, 0.4)])
    motor = np.sin(2 * np.pi * np.cumsum(trajeto(n, [(0, 40), (0.3, 120), (1, 118)])) / SR) * 0.05 * (t > 0.1)
    chiado = filtro(r.standard_normal(n), 'highpass', 3000) * np.clip((t - 0.2) / 0.3, 0, 1) * 0.12
    return normal(clunk + motor + chiado)


def susto(r, tipo):
    total = 4.0
    buf = np.zeros((2, n_(total + 3)))
    if tipo == 1:  # sobe e PANCADA
        n = n_(0.7)
        tt = tempo(n)
        sobe = filtro(r.standard_normal(n), 'highpass', 2500) * (tt / 0.7) ** 3
        colar(buf, np.stack([sobe, sobe]) * 0.5, 0)
        colar(buf, np.stack([boom(1.0, r, 44, 2.5)] * 2), 0.7)
        stab = cordas([midi('A5'), midi('Bb5'), midi('E6'), midi('F6')], 0.15, 1.0, r, ataque=0.01, solta=2.2, brilho=6000, vib=0.006)
        colar(buf, stab * 0.9, 0.7)
    elif tipo == 2:  # violinos guinchando
        for k in range(6):
            n = n_(2.6)
            tt = tempo(n)
            f = trajeto(n, [(0, r.uniform(1400, 2000)), (1, r.uniform(700, 1100))])
            x = serra(f * (1 + 0.012 * np.sin(2 * np.pi * r.uniform(6, 9) * tt)), n, r, 3, 15)
            x = filtro(x, 'bandpass', [900, 7000]) * np.clip(tt / 0.02, 0, 1) * np.exp(-tt / 1.0)
            colar(buf, panear(x, r.uniform(-0.8, 0.8)) * 0.5, r.uniform(0, 0.12))
        colar(buf, np.stack([boom(0.7, r, 50, 1.5)] * 2), 0.0)
    else:  # metais graves crescendo e corte seco
        n = n_(1.4)
        tt = tempo(n)
        for m in ('A1', 'E2', 'A2', 'Bb2', 'D#3'):
            x = serra(hz(midi(m)), n, r, 4, 12)
            B = np.stack([filtro(x, 'lowpass', f) for f in (150, 400, 1000, 2600)])  # filtro abrindo
            p = np.clip((tt / 1.4) ** 2 * 3, 0, 3)
            i0 = np.floor(p).astype(int)
            i1 = np.minimum(i0 + 1, 3)
            fr = p - i0
            y = B[i0, np.arange(n)] * (1 - fr) + B[i1, np.arange(n)] * fr
            colar(buf, panear(y * (tt / 1.4) ** 1.5, r.uniform(-0.5, 0.5)) * 0.4, 0)
        colar(buf, np.stack([boom(1.0, r, 40, 2.5)] * 2), 1.4)
    y = reverb(buf, 3.0, 0.35, r, 0.6)[:, :n_(total + 2)]
    return fade(normal(sat(y, 1.2)), 0.002, 1.5)


for _i in range(3):
    som(f'susto{_i + 1}', estereo=True, kbps=112)(lambda r, i=_i: susto(r, i + 1))


# ------------------------------------------------------------------ MUSICA
@som('caixinha', cat='musica', loop=True, kbps=96)
def s_caixinha(r):
    """A caixinha de musica da Sofia (objeto da casa): o tema A, oito compassos, sem fim."""
    bat = 60 / 84
    N = n_(8 * 3 * bat + 2 * 3 * bat)
    P = Partitura(N / SR + 3, r)
    melodia(P, TEMA_A[:8], 0.0, bat, 0.5, 12, 'caixa', 0.0)
    for ci, ac in enumerate(ACORDES_A[:8]):
        P.por(caixinha(midi(ac[0]) + 24, 0.18, r), ci * 3 * bat, 0)
    y = P.buf[0] + P.buf[1]
    y = reverb(y, 1.2, 0.25, r)
    return normal(circular(y, N))


@som('menu', cat='musica', loop=True, kbps=128, estereo=True)
def s_menu(r):
    """Tema principal (menu e creditos): caixinha, piano, cordas e o grave da casa."""
    bat = 60 / 72
    C = 3 * bat
    N = n_(56 * C)
    P = Partitura(N / SR + 4, r)
    nb = 56
    # drone da casa: la grave o tempo todo, respirando
    n = N
    t = tempo(n)
    dr = sum(serra(hz(m), n, r, 3, 6) for m in (33, 45)) * 0.5
    dr = filtro(dr, 'lowpass', 220, 2) * (0.6 + 0.4 * np.sin(2 * np.pi * t / (N / SR) * 3) ** 2)
    P.buf[:, :N] += np.stack([dr, dr]) * 0.10
    # 0-3: caixinha distante
    melodia(P, TEMA_A[:4], 0.0, bat, 0.32, 12, 'caixa', 0.35, desafina=lambda tt: -8 * math.sin(tt))
    # 4-19: piano com o tema A
    melodia(P, TEMA_A, 4 * C, bat, 0.62)
    acomp(P, ACORDES_A, 4 * C, bat, 0.3)
    for ci, ac in enumerate(ACORDES_A[8:]):
        P.por(cordas([midi(ac[0]) + 12, midi(ac[1]) + 12, midi(ac[2]) + 12], C, 0.08, r, ataque=1.4), (12 + ci) * C)
    # 20-29: tema B, cordas crescendo
    melodia(P, TEMA_B, 20 * C, bat, 0.66)
    acomp(P, ACORDES_B, 20 * C, bat, 0.34)
    for ci, ac in enumerate(ACORDES_B):
        P.por(cordas([midi(ac[0]) + 12, midi(ac[1]) + 12, midi(ac[2]) + 12], C, 0.1 + ci * 0.012, r, ataque=1.0), (20 + ci) * C)
        P.por(cordas([midi(ac[0])], C, 0.12, r, ataque=0.6, brilho=900, abertura=0.2), (20 + ci) * C)
    # 30-45: tema A de novo: cordas cantam a melodia, piano dobra uma oitava acima
    tt = 30 * C
    for comp in TEMA_A:
        for nome, b in comp:
            P.por(cordas([midi(nome)], b * bat, 0.16, r, ataque=0.25, solta=0.9, brilho=3200, abertura=0.4), tt)
            tt += b * bat
    melodia(P, TEMA_A, 30 * C, bat, 0.42, 12, pan=0.4)
    acomp(P, ACORDES_A, 30 * C, bat, 0.3)
    # 46-51: a caixinha volta, desafinando (a corda acabando)
    melodia(P, TEMA_A[:6], 46 * C, bat, 0.42, 12, 'caixa', 0.2, desafina=lambda tt: -40 * max(0.0, (tt - 46 * C) / (6 * C)) ** 1.5 - 6 * math.sin(tt * 1.7))
    acomp(P, ACORDES_A[:6], 46 * C, bat, 0.24, so_baixo=True)
    # 52-55: so o grave e duas notas de piano no fundo
    for k, cc in enumerate((52, 54)):
        P.por(piano(midi('A1'), 2 * C, 0.4 - k * 0.1), cc * C, -0.2)
    y = reverb(P.buf, 2.8, 0.38, r, 0.55)
    y = circular(y, N)
    return normal(filtro(y, 'highpass', 30), 0.85)


@som('perseguicao', cat='musica', loop=True, kbps=128, estereo=True)
def s_perseguicao(r):
    bpm = 132
    s16 = 60 / bpm / 4
    C = 16 * s16
    nb = 24
    N = n_(nb * C)
    P = Partitura(N / SR + 4, r)
    raizes = ['A2', 'A2', 'F2', 'E2', 'A2', 'A2', 'Bb2', 'E2']
    ost = [0, 0, 12, 0, 0, 12, 0, 7, 0, 0, 12, 0, 0, 12, 7, 12]
    for b in range(nb):
        raiz = midi(raizes[b % 8])
        t0 = b * C
        for i, o in enumerate(ost):  # ostinato de cordas curtas
            v = 0.5 if i % 4 == 0 else 0.34
            P.por(spiccato(raiz + o, v, r), t0 + i * s16, -0.35)
            P.por(spiccato(raiz + o + 12, v * 0.55, r), t0 + i * s16 + 0.004, 0.35)
        for i, v in ((0, 1.0), (6, 0.7), (8, 0.9), (11, 0.6), (14, 0.75)):  # tambores
            P.por(taiko(v, r), t0 + i * s16, r.uniform(-0.2, 0.2), 0.8)
        if b % 4 == 3:
            for i in (12, 13, 14, 15):
                P.por(taiko(0.5 + (i - 12) * 0.12, r, 95), t0 + i * s16, 0.3, 0.6)
        if b % 8 == 0:
            P.por(boom(0.9, r, 41, 2.0), t0, 0, 0.7)
            P.por(cordas([midi('A1'), midi('E2'), midi('A2'), midi('Bb2')], C * 1.2, 0.5, r, ataque=0.05, solta=1.2, brilho=1400, vib=0.0, abertura=0.3), t0)
        if b >= 8 and b % 4 == 0:  # golpes agudos dissonantes
            P.por(cordas([midi('A5'), midi('Bb5'), midi('E6')], 0.25, 0.35, r, ataque=0.01, solta=0.8, brilho=5000, vib=0.006), t0)
        if b >= 16:  # tremolo agudo
            n = n_(C)
            tt = tempo(n)
            x = serra(hz(raiz + 36), n, r, 4, 12) * (0.6 + 0.4 * np.sin(2 * np.pi * 16 * tt))
            P.por(panear(filtro(x, 'lowpass', 5000) * 0.06, 0.5), t0)
        if b % 8 in (6, 7):  # subida antes da virada
            n = n_(C)
            tt = tempo(n)
            k = (b % 8 - 6 + tt / C) / 2
            x = filtro(r.standard_normal(n), 'highpass', 1500) * k ** 2 * 0.12
            P.por(np.stack([x, x]), t0)
    y = reverb(P.buf, 1.6, 0.22, r, 0.5)
    y = circular(y, N)
    return normal(sat(filtro(y, 'highpass', 30), 1.15), 0.8)


@som('tensao', cat='musica', loop=True, kbps=96, estereo=True)
def s_tensao(r):
    N = n_(48)
    t = tempo(N)
    P = Partitura(48 + 4, r)
    # cluster grave respirando (periodico)
    for m, fase in ((33, 0.0), (34, 2.0), (40, 4.0)):
        x = filtro(serra(hz(m), N, r, 4, 8), 'lowpass', 300)
        e = 0.5 + 0.5 * np.sin(2 * np.pi * t / 48 * 2 + fase)
        P.buf[:, :N] += panear(x * e * 0.12, (m - 36) * 0.15)
    # brilho agudo que bate (duas senoides quase iguais)
    e = np.clip(np.sin(2 * np.pi * t / 48), 0, 1) ** 2
    P.buf[:, :N] += np.stack([np.sin(2 * np.pi * 1760 * t), np.sin(2 * np.pi * 1767 * t)]) * e * 0.012
    for t0 in (3.0, 15.0, 27.0, 39.0):  # nota grave do piano, sozinha
        P.por(piano(midi('A1'), 3, 0.45), t0, -0.3)
    for t0 in (21.0,):  # metal arranhado com arco
        n = n_(7)
        tt = tempo(n)
        x = metal(220, 7, r, (1, 2.76, 5.4, 8.93), 3.0) * np.clip(tt / 2.5, 0, 1) * np.clip((7 - tt) / 2, 0, 1)
        P.por(x * 0.08, t0, 0.4)
    y = reverb(P.buf, 3.0, 0.4, r, 0.6)
    y = circular(y, N)
    return rms_alvo(filtro(y, 'highpass', 28), -21)


@som('prologo', cat='musica', kbps=128, estereo=True)
def s_prologo(r):
    """Trilha do prologo (sincronizada com a animacao: cenas em 0, 15, 30, 45 e o golpe em 61 s)."""
    total = 72
    P = Partitura(total, r)
    bat = 60 / 84
    C = 3 * bat  # 2.14 s
    # 0-15: a caixinha limpa e cordas mornas (1987, a familia feliz)
    melodia(P, TEMA_A[:7], 0.0, bat, 0.45, 12, 'caixa', 0.1)
    for ci, ac in enumerate(ACORDES_A[:7]):
        P.por(cordas([midi(x) + 12 for x in ac], C, 0.07, r, ataque=1.2), ci * C)
    # 15-30: o piano entra
    t1 = 15.0
    melodia(P, TEMA_A[:7], t1, bat, 0.55)
    acomp(P, ACORDES_A[:7], t1, bat, 0.3)
    # 30-45: a caixinha desafina e o grave chega
    t2 = 30.0
    melodia(P, TEMA_A[8:15], t2, bat, 0.42, 12, 'caixa', 0.2, desafina=lambda tt: -60 * max(0.0, (tt - 30) / 15) ** 1.3)
    n = n_(31)
    tt = tempo(n)
    dr = filtro(sum(serra(hz(m), n, r, 4, 8) for m in (33, 34, 40)), 'lowpass', 260) * np.clip(tt / 12, 0, 1) * 0.16
    P.por(np.stack([dr, dr]), t2)
    # 45-61: coracao acelerando e cordas subindo em cluster
    t3 = 45.0
    tb = t3
    k = 0
    while tb < 60.6:
        P.por(taiko(0.35 + 0.4 * (tb - t3) / 16, r, 55, 0.6), tb, 0, 0.8)
        P.por(taiko(0.25 + 0.3 * (tb - t3) / 16, r, 48, 0.6), tb + 0.18, 0, 0.6)
        tb += 1.0 - 0.6 * (tb - t3) / 16
        k += 1
    n = n_(16)
    tt = tempo(n)
    for m in (57, 58, 63, 64, 69, 70):
        x = serra(hz(m) * (1 + 0.06 * tt / 16), n, r, 3, 10) * (0.5 + 0.5 * np.sin(2 * np.pi * 13 * tt))
        P.por(panear(filtro(x, 'lowpass', 4000) * (tt / 16) ** 2 * 0.09, r.uniform(-0.7, 0.7)), t3)
    # 61: o golpe. depois, uma nota de caixinha fora do tom
    P.por(np.stack([boom(1.0, r, 38, 4.0)] * 2), 61.0)
    P.por(cordas([midi('A4'), midi('Bb4'), midi('E5'), midi('F5')], 0.2, 0.9, r, ataque=0.01, solta=3.5, brilho=5000), 61.0)
    P.por(caixinha(midi('E6'), 0.35, r, -70), 66.0, 0.3)
    y = reverb(P.buf, 3.2, 0.4, r, 0.55)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.88), 0.01, 2.0)


@som('epilogo', cat='musica', kbps=128, estereo=True)
def s_epilogo(r):
    """Final: o tema em do maior, cordas mornas, terminando em la maior (a casa enfim em silencio)."""
    total = 62
    P = Partitura(total, r)
    bat = 60 / 66
    C = 3 * bat
    # tema A transposto para do maior (sobe uma terca menor) com cordas
    melodia(P, TEMA_A[:8], 0.0, bat, 0.5, 3)
    acomp(P, [(a, b, c) for a, b, c in ACORDES_A[:8]], 0.0, bat, 0.26)
    for ci, ac in enumerate(ACORDES_A[:8]):
        P.por(cordas([midi(x) + 15 for x in ac], C, 0.09, r, ataque=1.5), ci * C)
    t1 = 8 * C
    melodia(P, TEMA_A[8:15], t1, bat, 0.45, 0, 'caixa', 0.2)
    acomp(P, ACORDES_A[8:15], t1, bat, 0.22)
    for ci, ac in enumerate(ACORDES_A[8:15]):
        P.por(cordas([midi(x) + 12 for x in ac], C, 0.1, r, ataque=1.2), t1 + ci * C)
    tf = t1 + 7 * C
    for m in ('A2', 'E3', 'A3', 'C#4', 'E4'):  # la maior: o fim
        P.por(piano(midi(m), 5, 0.4), tf + (midi(m) - 45) * 0.03)
    P.por(cordas([midi(x) for x in ('A3', 'C#4', 'E4', 'A4')], 6, 0.14, r, ataque=2.0, solta=4), tf)
    P.por(caixinha(midi('A5'), 0.3, r), tf + 2.5, 0.3)
    y = reverb(P.buf, 3.4, 0.42, r, 0.5)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.85), 0.01, 3.0)


def drone(P, t0, dur, notas, ganho, corte=260, entra=4.0, sai=2.0):
    """Zumbido grave de serras filtradas (tensao parada)."""
    n = n_(dur)
    tt = tempo(n)
    x = filtro(sum(serra(hz(m), n, P.r, 4, 8) for m in notas), 'lowpass', corte)
    e = np.clip(tt / entra, 0, 1) * np.clip((dur - tt) / sai, 0, 1)
    P.por(np.stack([x * e * ganho, x * e * ganho]), t0)


def coracao(P, t0, t1, ini, fim, vel0=0.3, vel1=0.6):
    """Batidas de coracao (taiko abafado), acelerando de 'ini' para 'fim' segundos por batida."""
    tb = t0
    while tb < t1:
        u = (tb - t0) / max(0.01, t1 - t0)
        v = vel0 + (vel1 - vel0) * u
        P.por(taiko(v, P.r, 52, 0.6), tb, 0, 0.8)
        P.por(taiko(v * 0.7, P.r, 46, 0.6), tb + 0.2, 0, 0.6)
        tb += ini + (fim - ini) * u


def cluster(P, t0, dur, notas, ganho, trem=13):
    n = n_(dur)
    tt = tempo(n)
    for m in notas:
        x = serra(hz(m) * (1 + 0.04 * tt / dur), n, P.r, 3, 10) * (0.55 + 0.45 * np.sin(2 * np.pi * trem * tt))
        P.por(panear(filtro(x, 'lowpass', 3800) * (tt / dur) ** 2 * ganho, P.r.uniform(-0.7, 0.7)), t0)


def golpe(P, t, nota='A4'):
    P.por(np.stack([boom(1.0, P.r, 38, 4.0)] * 2), t)
    m = midi(nota)
    P.por(cordas([m, m + 1, m + 7, m + 8], 0.2, 0.7, P.r, ataque=0.01, solta=3.0, brilho=5000), t)


def batida_parede(P, t, forca=1.0):
    n = n_(1.4)
    imp = np.zeros(n)
    imp[0] = forca
    x = modos(imp, [(85, 4, 1), (150, 5, 0.8), (260, 6, 0.6), (420, 8, 0.35), (1100, 10, 0.1)])
    P.por(np.stack([x, x]) * 0.9, t)


@som('cap1', cat='musica', kbps=128, estereo=True)
def s_cap1(r):
    """Filme do capitulo 1 (a aposta): cenas em 0, 14, 27, 39 e 47 s; a lanterna apaga em 35.1."""
    total = 53
    P = Partitura(total, r)
    bat = 60 / 80
    C = 3 * bat
    # 0-14: a caixinha de longe e cordas mornas, noite de rua
    melodia(P, TEMA_A[:6], 0.4, bat, 0.32, 12, 'caixa', 0.3)
    for ci, ac in enumerate(ACORDES_A[:6]):
        P.por(cordas([midi(x) for x in ac], C, 0.06, r, ataque=1.4), 0.4 + ci * C)
    # 14-27: a janela do porao: zumbido e notas soltas de piano
    drone(P, 13.6, 14, (33, 40), 0.12)
    for k, m in enumerate(('A2', 'E3', 'C3', 'B2', 'A2', 'G#2')):
        P.por(piano(midi(m), 2.6, 0.32), 14.4 + k * 2.1, -0.2)
    melodia(P, [TEMA_A[0], TEMA_A[1]], 20.0, bat * 1.3, 0.22, 12, 'caixa', 0.4, desafina=lambda tt: -40)
    # 27-35: o porao: cordas subindo em cluster e coracao
    cluster(P, 27.0, 8.1, (57, 58, 63, 64, 69), 0.08)
    coracao(P, 27.4, 35.0, 1.1, 0.5, 0.25, 0.55)
    golpe(P, 35.1)
    # 39-47: hoje: piano sozinho, o tema devagar
    melodia(P, TEMA_A[:3], 39.2, bat * 1.15, 0.42)
    for k, m in enumerate(('A2', 'G#2', 'A2')):
        P.por(piano(midi(m), 3 * bat * 1.15, 0.22), 39.2 + k * 3 * bat * 1.15, -0.3)
    drone(P, 40.0, 7.5, (45, 52), 0.05, 400)
    # 47: a cartela do capitulo
    P.por(np.stack([boom(0.8, r, 40, 3.5)] * 2), 47.4)
    P.por(caixinha(midi('E6'), 0.3, r, -60), 49.2, 0.3)
    y = reverb(P.buf, 3.0, 0.4, r, 0.55)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.86), 0.01, 2.0)


@som('cap2', cat='musica', kbps=128, estereo=True)
def s_cap2(r):
    """Filme do capitulo 2 (o radio): cenas em 0, 12.5, 24.5 e 40 s; a caixinha toca de 24.5 a 39."""
    total = 46.5
    P = Partitura(total, r)
    bat = 60 / 84
    C = 3 * bat
    # 0-12.5: o radio: pulsos graves e um chiado ritmado
    drone(P, 0.0, 12.6, (33, 45), 0.1, 300, 2.0)
    n = n_(12.5)
    tt = tempo(n)
    ch = filtro(r.standard_normal(n), 'bandpass', [900, 3800]) * (0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 1.7 * tt))) * 0.025 * np.clip((12.5 - tt) / 2, 0, 1)
    P.por(np.stack([ch, ch]), 0.0)
    for k in range(6):
        P.por(piano(midi(('E2', 'F2')[k % 2]), 2.0, 0.28), 0.8 + k * 2.0, -0.3)
    # 12.5-24.5: o Davi preso: cordas em re menor, baixas
    for ci, ac in enumerate(ACORDES_B[:5]):
        P.por(cordas([midi(x) for x in ac], C * 1.15, 0.08, r, ataque=1.5), 12.6 + ci * C * 1.15)
    coracao(P, 13.0, 24.0, 1.3, 1.1, 0.18, 0.24)
    # 24.5-39: a caixinha da Clara (limpa) e o grave chegando quando ele aparece
    melodia(P, TEMA_A[:7], 24.6, bat, 0.5, 12, 'caixa', 0.15, desafina=lambda tt: -50 * max(0.0, (tt - 34) / 5) ** 1.4)
    drone(P, 27.2, 12.5, (34, 40, 41), 0.12, 240, 5.0)
    cluster(P, 33.0, 6.6, (64, 65, 70, 71), 0.05, 9)
    # 40: a cartela
    golpe(P, 40.3, 'D4')
    P.por(caixinha(midi('A5'), 0.3, r, -70), 42.2, 0.3)
    y = reverb(P.buf, 3.2, 0.42, r, 0.55)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.86), 0.01, 2.0)


@som('cap3', cat='musica', kbps=128, estereo=True)
def s_cap3(r):
    """Filme do capitulo 3 (silencio): 1987 de 0 a 16 s, batidas na parede em 24.6, 25.8 e 27, o corredor de 29 a 42."""
    total = 48.5
    P = Partitura(total, r)
    bat = 60 / 72
    C = 3 * bat
    # 0-16: 1987, o Artur emparedando: cordas tristes, piano e a colher de pedreiro
    melodia(P, TEMA_A[8:13], 0.6, bat, 0.4)
    for ci, ac in enumerate(ACORDES_A[8:14]):
        P.por(cordas([midi(x) for x in ac], C, 0.08, r, ataque=1.4), 0.6 + ci * C)
    for k in range(12):  # raspar de cimento e tijolo assentando
        t0 = 1.0 + k * 1.2 + r.uniform(-0.1, 0.1)
        nn = n_(0.35)
        ras = filtro(r.standard_normal(nn), 'bandpass', [1200, 4200]) * np.sin(np.linspace(0, np.pi, nn)) * 0.05
        P.por(np.stack([ras, ras]), t0, 0.3)
        imp = np.zeros(n_(0.4))
        imp[0] = 0.3
        P.por(np.stack([modos(imp, [(420, 9, 1), (900, 12, 0.5)])] * 2) * 0.3, t0 + 0.5)
    # 16-29: hoje: quase silencio e as tres batidas, devagar
    drone(P, 16.0, 13.0, (33, 40), 0.06, 220, 3.0)
    for t0 in (24.6, 25.8, 27.0):
        batida_parede(P, t0)
    # 29-42: o corredor: tremolo subindo e coracao acelerando; 40.2: a cabeca vira
    cluster(P, 29.0, 11.2, (56, 57, 62, 63, 68), 0.08)
    coracao(P, 30.0, 40.0, 1.2, 0.45, 0.2, 0.55)
    golpe(P, 40.2, 'G#4')
    # 42: a cartela
    P.por(np.stack([boom(0.7, r, 40, 3.5)] * 2), 42.4)
    P.por(caixinha(midi('C6'), 0.28, r, -50), 44.0, 0.3)
    y = reverb(P.buf, 3.2, 0.42, r, 0.55)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.86), 0.01, 2.0)


@som('cap4', cat='musica', kbps=128, estereo=True)
def s_cap4(r):
    """Filme do capitulo 4 (o quintal): fuga ate 12 s, o portao ate 24, ele sai da casa ate 38."""
    total = 44.5
    P = Partitura(total, r)
    bat = 60 / 132
    # 0-12: a fuga: tambores e spiccato em la menor
    t = 0.3
    k = 0
    while t < 11.6:
        P.por(taiko(0.55 if k % 4 == 0 else 0.32, r, 64 if k % 4 == 0 else 80), t, 0, 0.8)
        m = midi(('A2', 'A2', 'C3', 'A2', 'E3', 'A2', 'D3', 'C3')[k % 8])
        P.por(spiccato(m, 0.22, r), t, -0.2)
        P.por(spiccato(m + 12, 0.14, r), t + bat / 2, 0.2)
        t += bat
        k += 1
    P.por(cordas([midi(x) for x in ('A3', 'C4', 'E4')], 11.0, 0.1, r, ataque=0.6), 0.3)
    # 12-24: o portao acorrentado: tudo cai, sobra a chuva e metal
    drone(P, 12.0, 12.2, (33, 39), 0.1, 260, 1.0)
    for t0 in (15.0, 16.6):
        x = metal(310, 2.2, r, (1, 2.3, 3.9, 6.1), 0.5) * 0.06
        P.por(np.stack([x, x]), t0)
    melodia(P, [TEMA_A[3]], 18.4, 60 / 70, 0.25, 12, 'caixa', 0.3, desafina=lambda tt: -30)
    # 24-38: ele sai pela porta dos fundos: metal com arco, grave e coracao
    n = n_(13)
    tt = tempo(n)
    x = metal(196, 13, r, (1, 2.76, 5.4, 8.93), 3.0) * np.clip(tt / 4, 0, 1) * np.clip((13 - tt) / 2, 0, 1) * 0.08
    P.por(np.stack([x, x]), 24.6)
    drone(P, 24.0, 13.0, (31, 32, 38), 0.12, 230, 4.0)
    coracao(P, 27.0, 36.0, 1.0, 0.55, 0.22, 0.5)
    golpe(P, 36.2, 'F4')
    # 38: a cartela
    P.por(np.stack([boom(0.75, r, 40, 3.5)] * 2), 38.4)
    P.por(caixinha(midi('A5'), 0.3, r, -40), 40.0, 0.3)
    y = reverb(P.buf, 3.0, 0.4, r, 0.55)[:, :n_(total)]
    return fade(normal(filtro(y, 'highpass', 30), 0.86), 0.01, 2.0)

# ------------------------------------------------------------------ gravacao
def gravar(nome):
    d = SONS[nome]
    r = acaso(nome)
    x = np.asarray(d['f'](r), dtype=np.float64)
    if not np.isfinite(x).all():
        raise RuntimeError(f'{nome}: NaN')
    if d['estereo'] and x.ndim == 1:
        x = np.stack([x, x])
    if not d['estereo'] and x.ndim == 2:
        x = x.mean(0)
    info = {'cat': d['cat']}
    if d['loop']:
        p = n_(FOLGA)
        x = np.concatenate([x[..., -p:], x, x[..., :p]], -1)
        info['loop'] = [FOLGA, round(FOLGA + (x.shape[-1] - 2 * p) / SR, 5)]
    else:
        x = fade(x, 0.0005, 0.02)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    pcm = pcm.T if pcm.ndim == 2 else pcm
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        wavfile.write(tmp.name, SR, pcm)
    destino = os.path.join(SAIDA, nome + '.mp3')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', f'{d["kbps"]}k', destino], check=True)
    os.unlink(tmp.name)
    info['dur'] = round(x.shape[-1] / SR, 3)
    print(f'  {nome}: {info["dur"]:.1f} s, {os.path.getsize(destino) / 1e3:.0f} kB', flush=True)
    return nome, info


def main():
    os.makedirs(SAIDA, exist_ok=True)
    nomes = sys.argv[1:] or list(SONS)
    for n in nomes:
        if n not in SONS:
            raise SystemExit(f'som desconhecido: {n}')
    caminho = os.path.join(SAIDA, 'sons.json')
    todos = json.load(open(caminho)) if os.path.exists(caminho) else {}
    # os longos primeiro, para dividir melhor entre os processos
    nomes.sort(key=lambda n: SONS[n]['cat'] != 'musica')
    with Pool(int(os.environ.get('PROCS', os.cpu_count() or 2))) as pool:
        for nome, info in pool.imap_unordered(gravar, nomes):
            todos[nome] = info
    todos = {k: todos[k] for k in sorted(todos) if k in SONS}
    with open(caminho, 'w') as f:
        json.dump(todos, f, indent=1)
    tot = sum(os.path.getsize(os.path.join(SAIDA, k + '.mp3')) for k in todos)
    print(f'{len(todos)} sons, {tot / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
