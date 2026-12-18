#!/usr/bin/env python3
"""Sons do poder do Gato (skin exclusiva): o grito, a carga do poder, a explosao e o Ouvinte morrendo.

O grito usa o Kokoro-82M (onnx) com uma voz generica do jogo: a palavra final e esticada (PSOLA) e vira grito
(tom mais agudo, saturacao, presenca, voz dobrada e eco). Os outros sons sao sintetizados; a morte do Ouvinte
reaproveita o urro e o gemido gravados. Saida: assets/som/*.mp3 (depois: python3 tools/montar_sons.py).
Uso:  KOKORO_DIR=/caminho python3 tools/gerar_sons_gato.py
"""
# ======== grito ========
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gerar_narracao as gn
from scipy.io import wavfile
from scipy import signal
SR = gn.SR
SOM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'som')
K = gn.Kokoro(os.environ['KOKORO_DIR'])
VOZ = {'pm_alex': 0.8, 'pm_santa': 0.2}

def marcas(seg, f0):
    """picos de cada periodo (para recortar graos alinhados)"""
    T = int(SR / f0); ms = []; i = int(np.argmax(np.abs(seg[:T])))
    while i < len(seg) - T // 2:
        a, b = max(0, i - T // 5), min(len(seg), i + T // 5); j = a + int(np.argmax(seg[a:b])); ms.append(j); i = j + T
    return ms, T

def sustentar(fonte, f0_fonte, contorno, dur, amp):
    """PSOLA: graos de 2 periodos da vogal (alternando entre varios) colados no ritmo do tom pedido"""
    ms, T = marcas(fonte, f0_fonte)
    graos = []
    for m in ms[1:-1]:
        a, b = m - T, m + T
        if a < 0 or b > len(fonte): continue
        graos.append(fonte[a:b] * np.hanning(2 * T))
    n = int(dur * SR); y = np.zeros(n + 4 * T); t = 0.0; k = 0
    rng = np.random.default_rng(3)
    while t < n:
        f = contorno(t / SR) * (1 + rng.normal(0, 0.004))
        ts = t / SR; pos = (len(graos) - 1) * (0.5 + 0.5 * np.sin(2 * np.pi * 0.63 * ts + 0.9 * np.sin(2 * np.pi * 0.21 * ts)))
        i0 = int(pos); i1 = min(len(graos) - 1, i0 + 1); w = pos - i0
        g = graos[i0] * (1 - w) + graos[i1] * w
        i = int(t); y[i:i + len(g)] += g * amp(t / SR)
        t += SR / f
    return y[:n + 2 * T]

def tom(x, semitons):
    fa = 2 ** (semitons / 12); return signal.resample(x, int(round(len(x) / fa)))

# 1) "Caralho" (o ultimo 'o' vira a vogal sustentada)
car = gn.aparar(K.falar('kˌaɾˈaʎʊ!', VOZ, 1.04))
ini_v = int(0.47 * SR); fim_v = int(0.56 * SR)
fonte = car[ini_v:fim_v]
f_base = 107.0
def contorno(t):  # sobe no grito, segura tremendo, cai no fim
    sobe = min(1, t / 0.28); cai = max(0, (t - 1.25) / 0.35)
    f = f_base * (1 + 0.42 * (sobe * sobe * (3 - 2 * sobe))) * (1 - 0.16 * min(1, cai))
    vib = 1 + 0.018 * np.sin(2 * np.pi * 5.6 * t) * min(1, max(0, (t - 0.35) / 0.3))
    return f * vib
def amp(t):
    return (0.85 + 0.35 * min(1, t / 0.25)) * (1 - 0.35 * max(0, (t - 1.3) / 0.3)) 
sus = sustentar(fonte, f_base, contorno, 1.6, amp)
# emenda: o comeco do grito em cima do fim da palavra (cruzamento de 40 ms)
corte = int(0.50 * SR); cf = int(0.04 * SR)
a = car[:corte + cf].copy(); a[-cf:] *= np.linspace(1, 0, cf)
s2 = sus.copy(); s2[:cf] *= np.linspace(0, 1, cf); s2[-int(0.12 * SR):] *= np.linspace(1, 0, int(0.12 * SR)) ** 1.5
caralho = np.concatenate([a[:-cf], a[-cf:] + s2[:cf], s2[cf:]])
# 2) "Claude!" com mais forca (um pouco mais agudo)
cl = gn.aparar(K.falar('klˈɔːd!', VOZ, 1.0))
cl = tom(cl, 1.5)
x = np.concatenate([caralho, np.zeros(int(0.07 * SR)), cl * 1.15])
# 3) voz de grito: mais aguda, saturada, com presenca, dobrada e com eco de sala
x = tom(x, 2.5)
x = x / np.max(np.abs(x))
x = np.tanh(x * 1.7) / np.tanh(1.7)
x = gn.passa(x, 'highpass', 110, 2)
x = gn.eq(x, ('peak', 950, 0.9, 2.5), ('peak', 2600, 1.0, 5.0), ('highshelf', 6500, 0.7, -2.0))
dobra = signal.resample(x, int(len(x) * 1.006)); dobra = np.concatenate([np.zeros(int(0.018 * SR)), dobra])[:len(x)]
x = x + 0.45 * dobra
x = gn.compressor(x, -20, 3.0)
x = np.concatenate([x, np.zeros(int(0.9 * SR))])
x = gn.sala(x, 1.1, 0.32)
x = gn.nivelar(x, -14.5, 0.95)
gn.gravar_mp3(x, os.path.join(SOM, 'gato_grito.mp3'), 96)
print('gato_grito', round(len(x) / SR, 2), 's')


# ======== efeitos ========
import os, sys, subprocess, tempfile, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gerar_narracao as gn
from scipy.io import wavfile
from scipy import signal
SR = 48000
SOM = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'som')
gn.SR = SR  # os filtros do gerador usam a taxa do modulo
rng = np.random.default_rng(11)
t_ = lambda d: np.arange(int(d * SR)) / SR
def passa(x, tipo, f, ordem=4): return signal.sosfilt(signal.butter(ordem, f, tipo, fs=SR, output='sos'), x)
def ler(mp3):
    w = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', mp3, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(w, np.int16).astype(np.float64) / 32767
def gravar(nome, x):
    x = x / max(1e-9, np.max(np.abs(x))) * 0.95
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp: wavfile.write(tmp.name, SR, (np.clip(x, -1, 1) * 32767).astype(np.int16))
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', '96k', os.path.join(SOM, nome + '.mp3')], check=True); os.unlink(tmp.name)
    print(nome, round(len(x) / SR, 2), 's')
def reverb(x, dec, mol):
    n = int(dec * SR); tt = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-6.9 * tt / dec); ir = passa(ir, 'lowpass', 4000, 2); ir[:int(0.02 * SR)] = 0; ir /= np.sqrt(np.sum(ir ** 2))
    y = np.concatenate([x, np.zeros(n)]); return y + signal.fftconvolve(y, ir)[:len(y)] * mol

# ---------------- carga do poder: zumbido que sobe, vento girando, faiscas e um grave pulsando
d = 3.4; t = t_(d); k = t / d
f = 110 * (4.2 ** (k ** 1.6)); fase = 2 * np.pi * np.cumsum(f) / SR
vib = 1 + 0.03 * np.sin(2 * np.pi * (4 + 10 * k) * t) * k
zum = (np.sin(fase * vib) + 0.5 * np.sin(2 * fase * vib + 0.3) + 0.25 * np.sin(3 * fase)) * (0.15 + 0.85 * k ** 1.3)
ru = rng.standard_normal(len(t)); vento = np.zeros_like(ru)
for i0 in range(0, len(t), 2400):  # banda que sobe aos poucos (filtro por blocos)
    c = 300 * (12 ** (i0 / len(t))); seg = ru[max(0, i0 - 4800):i0 + 2400]
    v = signal.sosfilt(signal.butter(2, [c * 0.7, c * 1.4], 'bandpass', fs=SR, output='sos'), seg)[-min(2400, len(t) - i0):]
    vento[i0:i0 + len(v)] = v
vento *= (0.2 + 0.8 * k) * (1 + 0.5 * np.sin(2 * np.pi * (1.5 + 5 * k) * t))
sub = np.sin(2 * np.pi * 42 * t) * (0.5 + 0.5 * np.sin(2 * np.pi * (2 + 6 * k) * t)) * k * 0.8
fa = np.zeros_like(t)
for _ in range(140):
    a = int((rng.random() ** 0.6) * (len(t) - 3000)); n = int(SR * (0.01 + 0.03 * rng.random()))
    fa[a:a + n] += np.sin(2 * np.pi * rng.uniform(3000, 9000) * np.arange(n) / SR) * np.exp(-np.arange(n) / (n / 4)) * (0.3 + 0.7 * a / len(t))
x = zum * 0.5 + vento * 2.2 + sub + fa * 0.35
x = np.tanh(x * 1.3); x[:int(0.05 * SR)] *= np.linspace(0, 1, int(0.05 * SR))
gravar('gato_carga', reverb(x, 0.9, 0.25)[:int((d + 0.5) * SR)])

# ---------------- explosao: estalo, estrondo grave, corpo de ruido, cacos caindo e eco longo
d = 4.2; t = t_(d)
estalo = passa(rng.standard_normal(len(t)), 'highpass', 1800, 2) * np.exp(-t / 0.012)
fb = 95 * np.exp(-t / 0.5) + 30; fase = 2 * np.pi * np.cumsum(fb) / SR
boom = (np.sin(fase) + 0.35 * np.sin(2 * fase)) * np.exp(-t / 0.75) * np.minimum(1, t / 0.004)
boom = np.tanh(boom * 2.2)
corpo = passa(rng.standard_normal(len(t)), 'lowpass', 700, 2); corpo = passa(corpo, 'lowpass', 900, 2)
corpo *= np.exp(-t / 1.0) * np.minimum(1, t / 0.01)
ronco = passa(rng.standard_normal(len(t)), 'lowpass', 160, 4) * np.exp(-t / 1.8) * 3
cacos = np.zeros_like(t)
for _ in range(260):
    a = int(SR * (0.08 + 3.0 * rng.random() ** 1.8)); n = int(SR * (0.004 + 0.02 * rng.random()))
    if a + n >= len(t): continue
    s = passa(rng.standard_normal(n + 64), 'bandpass', [1500, 7000], 2)[64:] * np.exp(-np.arange(n) / (n / 3))
    cacos[a:a + n] += s * (1 - a / len(t)) * rng.uniform(0.2, 1)
x = estalo * 1.2 + boom * 1.6 + corpo * 1.4 + ronco + cacos * 0.5
x = np.tanh(x * 1.1)
gravar('explosao', reverb(x, 2.4, 0.45)[:int((d + 1.2) * SR)])

# ---------------- o Ouvinte morrendo: o urro vai perdendo forca e ficando grave, depois um gemido no fim
u = ler(os.path.join(SOM, 'urro2.mp3')); g = ler(os.path.join(SOM, 'gemido1.mp3'))
def desacelera(x, r0, r1):  # taxa de leitura que cai de r0 para r1 (tom e velocidade caindo juntos)
    n = len(x); rs = np.linspace(r0, r1, n); pos = np.cumsum(rs); pos = pos[pos < n - 1]
    return np.interp(pos, np.arange(n), x)
grito_alto = desacelera(u, 1.35, 0.95)[:int(1.6 * SR)]
grito_alto *= np.linspace(1, 0.3, len(grito_alto))
morre = desacelera(u, 1.0, 0.45)
gem = desacelera(g, 0.8, 0.6) * 0.8
n = int(1.2 * SR) + len(morre) + len(gem)
x = np.zeros(n)
x[:len(grito_alto)] += grito_alto * 0.9
x[int(0.3 * SR):int(0.3 * SR) + len(morre)] += morre
i = int(0.3 * SR) + int(len(morre) * 0.82); x[i:i + len(gem)] += gem
n = min(n, int(6.2 * SR)); x = x[:n]
env = np.ones(n); fim = int(n * 0.62); env[fim:] = np.linspace(1, 0, n - fim) ** 2
x *= env
gravar('ouvinte_morte', reverb(passa(x, 'highpass', 60, 2), 1.6, 0.35)[:int(7.2 * SR)])
