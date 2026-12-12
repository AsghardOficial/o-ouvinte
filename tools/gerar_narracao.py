#!/usr/bin/env python3
"""Gera a narracao do modo historia com voz neural (Kokoro-82M, Apache-2.0) rodando offline no onnxruntime.

Saida: assets/voz/<voz>/<id>.mp3 e assets/voz/voz.json (duracao de cada fala).
 - narrador: as mesmas falas em duas vozes (alex = masculina, dora = feminina); o jogador escolhe nas configuracoes
 - fitas cassete: vozes dos personagens (Artur, Helena, Clara, Davi e o Ouvinte imitando), com chiado de fita

Precisa do modelo (kokoro-v1.0.int8.onnx) e das vozes (voices-v1.0.bin) numa pasta indicada por KOKORO_DIR.
Uso:  KOKORO_DIR=/caminho python3 tools/gerar_narracao.py [ids...]
"""
import json
import os
import subprocess
import sys
import tempfile
import time

import numpy as np
from scipy import signal
from scipy.io import wavfile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from g2p_ptbr import fonemizar  # noqa: E402

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SAIDA = os.path.join(RAIZ, 'assets', 'voz')
SR = 24000

# Vocabulario de entrada do Kokoro-82M (tokenizer.json de onnx-community/Kokoro-82M-v1.0-ONNX)
VOCAB = {';': 1, ':': 2, ',': 3, '.': 4, '!': 5, '?': 6, '—': 9, '…': 10, '"': 11, '(': 12, ')': 13, '“': 14, '”': 15,
         ' ': 16, '̃': 17, 'ʣ': 18, 'ʥ': 19, 'ʦ': 20, 'ʨ': 21, 'ᵝ': 22, 'ꭧ': 23, 'A': 24, 'I': 25, 'O': 31,
         'Q': 33, 'S': 35, 'T': 36, 'W': 39, 'Y': 41, 'ᵊ': 42, 'a': 43, 'b': 44, 'c': 45, 'd': 46, 'e': 47, 'f': 48,
         'h': 50, 'i': 51, 'j': 52, 'k': 53, 'l': 54, 'm': 55, 'n': 56, 'o': 57, 'p': 58, 'q': 59, 'r': 60, 's': 61,
         't': 62, 'u': 63, 'v': 64, 'w': 65, 'x': 66, 'y': 67, 'z': 68, 'ɑ': 69, 'ɐ': 70, 'ɒ': 71, 'æ': 72, 'β': 75,
         'ɔ': 76, 'ɕ': 77, 'ç': 78, 'ɖ': 80, 'ð': 81, 'ʤ': 82, 'ə': 83, 'ɚ': 85, 'ɛ': 86, 'ɜ': 87, 'ɟ': 90, 'ɡ': 92,
         'ɥ': 99, 'ɨ': 101, 'ɪ': 102, 'ʝ': 103, 'ɯ': 110, 'ɰ': 111, 'ŋ': 112, 'ɳ': 113, 'ɲ': 114, 'ɴ': 115, 'ø': 116,
         'ɸ': 118, 'θ': 119, 'œ': 120, 'ɹ': 123, 'ɾ': 125, 'ɻ': 126, 'ʁ': 128, 'ɽ': 129, 'ʂ': 130, 'ʃ': 131, 'ʈ': 132,
         'ʧ': 133, 'ʊ': 135, 'ʋ': 136, 'ʌ': 138, 'ɣ': 139, 'ɤ': 140, 'χ': 142, 'ʎ': 143, 'ʒ': 147, 'ʔ': 148, 'ˈ': 156,
         'ˌ': 157, 'ː': 158, 'ʰ': 162, 'ʲ': 164, '↓': 169, '→': 171, '↗': 172, '↘': 173, 'ᵻ': 177}

# ---------------------------------------------------------------- roteiro
# Narrador: [id, texto falado] (a legenda do jogo continua com o texto original)
NARRADOR = [
    # prologo
    ('p00', 'Mil novecentos e oitenta e sete.'),
    ('p01', 'No fim da Rua das Acácias, a família Moura vivia numa casa grande, de janelas sempre acesas.'),
    ('p02', 'Artur, Helena… e a pequena Clara.'),
    ('p03', 'Artur era radioamador. Passava as noites no porão, procurando vozes no meio do chiado.'),
    ('p04', 'Uma noite… alguma coisa respondeu. Com a voz dele.'),
    ('p05', 'Ela aprendia. Imitava cada voz da casa. E ouvia tudo.'),
    ('p06', 'A família criou regras. Depois que escurecer, ninguém fala.'),
    ('p07', 'Ninguém nunca foi encontrado.'),
    ('p08', 'Hoje.'),
    ('p09', 'Seu irmão Davi entrou na casa dos Moura por causa de uma aposta.'),
    ('p10', 'Ele não voltou.'),
    # epilogo
    ('e01', 'Vocês ficaram debaixo do poste até o dia clarear.'),
    ('e02', 'O Davi não disse uma palavra. Nem você.'),
    ('e03', 'De manhã, a polícia entrou na casa dos Moura.'),
    ('e04', 'Não acharam nada. Nem a parede quebrada. Nem os bilhetes.'),
    ('e05', 'Uma semana depois, o rádio do Davi ligou sozinho.'),
    ('e06', 'No meio do chiado, uma melodia. A música da caixinha da Clara.'),
    ('e07', 'E uma voz de menina, bem baixinho:'),
    ('e07b', 'Depois… silêncio.'),
    ('e08', 'A casa dos Moura continua lá.'),
    ('e09', 'Em silêncio.'),
    ('e10', 'Escutando.'),
    # capitulos: titulo, abertura (3 falas) e final
    ('c1t', 'Capítulo um. A casa dos Moura.'),
    ('c2t', 'Capítulo dois. O rádio.'),
    ('c3t', 'Capítulo três. Silêncio.'),
    ('c4t', 'Capítulo quatro. O quintal.'),
    ('c1a', 'Ontem à noite, seu irmão Davi entrou na casa abandonada dos Moura por causa de uma aposta.'),
    ('c1b', 'Ele não voltou.'),
    ('c1c', 'Dizem que, desde que a família sumiu, em mil novecentos e oitenta e sete, alguma coisa mora lá dentro. Uma coisa que escuta.'),
    ('c1f', 'O rádio do Davi ainda funciona. Ele está vivo, em algum lugar desta casa.'),
    ('c2a', 'O rádio chia na sua mão. No meio do chiado, às vezes, a voz do Davi.'),
    ('c2b', 'Ele odeia música… quando a caixinha toca, ele vai atrás dela.'),
    ('c2c', 'O rádio precisa de pilhas para você entender onde ele está.'),
    ('c2f', 'Atrás da porta da caldeira, um choro abafado. O Davi está do outro lado da parede.'),
    ('c3a', 'A parede de tijolos do porão é nova. O Davi está do outro lado.'),
    ('c3b', 'Quebrar a parede vai fazer barulho. Muito barulho.'),
    ('c3c', 'Quando ele vier, se esconda. E não diga nada.'),
    ('c3f', 'Vocês saíram. Atrás de vocês, a casa dos Moura fica em silêncio… e escuta.'),
    ('c4a', 'A porta da frente bateu atrás de vocês. A chuva não para.'),
    ('c4b', 'O portão da rua está acorrentado. Lá fora, o poste aceso parece tão perto.'),
    ('c4c', 'No galpão dos fundos deve ter alguma ferramenta. E o Ouvinte também saiu da casa.'),
    ('c4f', 'Vocês atravessaram o portão. Na rua, debaixo do poste, o Davi aperta a sua mão. Atrás de vocês, a casa dos Moura volta ao silêncio.'),
    # filmes dos capitulos (animacoes antes de cada capitulo)
    ('k1a', 'Ontem à noite.'),
    ('k1b', 'Os amigos do Davi apostaram que ninguém teria coragem de entrar na casa dos Moura.'),
    ('k1c', 'O Davi disse que tinha.'),
    ('k1d', 'Ele entrou sozinho, pela janela do porão, com uma lanterna e o rádio.'),
    ('k1e', 'Os outros ficaram no portão, contando os minutos.'),
    ('k1f', 'Lá embaixo, alguém sussurrava. Sussurrava o nome dele.'),
    ('k1g', 'Então… a lanterna apagou.'),
    ('k1h', 'Hoje, a bicicleta dele ainda está caída no portão.'),
    ('k1i', 'Agora, é a sua vez de entrar.'),
    ('k2a', 'Você ligou o rádio do Davi. Só chiado.'),
    ('k2b', 'Até que, no meio do chiado, veio a voz dele. Baixinha. Cortada.'),
    ('k2c', 'O Davi estava preso em algum lugar lá embaixo, falando num rádio velho do Artur.'),
    ('k2d', 'E ele tinha descoberto uma coisa.'),
    ('k2e', 'O Ouvinte não suporta música.'),
    ('k2f', 'Quando a caixinha da Clara toca, ele vai atrás dela. E esquece todo o resto.'),
    ('k3a', 'Trinta e um de outubro de mil novecentos e oitenta e sete.'),
    ('k3b', 'Na última noite, Artur emparedou a passagem do porão. Tijolo por tijolo.'),
    ('k3c', 'Ele achou que o cimento ia prender o silêncio lá dentro.'),
    ('k3e', 'Do outro lado da parede, o Davi bateu três vezes. Bem devagar.'),
    ('k3f', 'Quebrar a parede ia fazer barulho.'),
    ('k3g', 'E lá em cima, alguma coisa esperava qualquer barulho.'),
    ('k4a', 'Vocês correram para fora, de mãos dadas.'),
    ('k4b', 'A chuva escondia o barulho dos passos.'),
    ('k4c', 'Mas o portão estava acorrentado.'),
    ('k4d', 'E o poste da rua, tão perto, parecia do outro lado do mundo.'),
    ('k4e', 'Atrás da casa, a porta dos fundos rangeu.'),
    ('k4f', 'O Ouvinte também saiu. E lá fora, no escuro, ele ouve ainda melhor.'),
]
# a fala da Clara no fim secreto (voz de menina, sussurrada)
EXTRAS = [('e07c', 'clara_sussurro', 'Obrigada por escutar.')]

# Fitas cassete: lista de trechos (papel, texto) ou ('pausa', segundos) / ('chiado', segundos)
FITAS = {
    'f1': [('chiado', 0.8), ('clara', 'Pronto, pronto… posso fazer o pedido?'), ('pausa', 1.4),
           ('ouvinte_clara', '…parabéns… pra você…'), ('chiado', 0.8)],
    'f2': [('chiado', 0.6), ('artur', 'Aqui é pê ípsilon dois, á, érre, ême, chamando. Alguém na escuta? Câmbio.'), ('chiado', 1.6),
           ('ouvinte_artur', 'Aqui é pê ípsilon dois, á, érre, ême, chamando. Alguém na escuta? Câmbio.'), ('pausa', 1.0),
           ('artur_nervoso', 'Helena… vem ouvir isso. Ele está aprendendo.'), ('chiado', 0.6)],
    'f3': [('chiado', 0.5), ('helena', 'Gravo isso porque não posso mais falar alto. O Artur não sobe do porão.'), ('pausa', 0.5),
           ('helena', 'Ontem a Clara riu no jantar… e as luzes apagaram.'), ('pausa', 0.7),
           ('helena', 'Eu ouvi alguma coisa respirar dentro da parede. Respirava no mesmo ritmo que eu.'), ('chiado', 0.6)],
    'f4': [('chiado', 0.5), ('artur', 'Caixinha de música ligada às vinte e três e dez. Ele para. Vira a cabeça na direção do som, como um cachorro.'),
           ('pausa', 0.7), ('artur', 'Ficou quarenta minutos parado, escutando. Quando a corda acabou… ele gritou.'), ('pausa', 0.3),
           ('artur', 'Com a voz da Clara.'), ('chiado', 0.6)],
    'f5': [('chiado', 0.5), ('clara', 'Você gosta dessa música? É da minha caixinha. Se você prometer ficar quietinho, eu toco de novo amanhã.'),
           ('respira', 2.2), ('clara', 'Combinado.'), ('chiado', 0.6)],
    'f6': [('chiado', 0.4), ('artur_nervoso', 'Emparedei a passagem. A Helena e a Clara estão no carro.'), ('pausa', 0.5),
           ('artur_nervoso', 'Se alguém achar isso: ele não veio de longe. Ele veio do silêncio entre as estações.'), ('pausa', 0.4),
           ('artur_nervoso', 'Ele não quer machucar. Ele só quer ouvir. Tudo. Para sempre.'), ('estalos', 1.2)],
    'f7': [('chiado', 0.4), ('davi', 'Se eu sumir, é culpa da aposta. Tem uma fita no porão com a minha voz falando coisas que eu ainda não falei.'),
           ('pausa', 0.6), ('davi', 'Mano, se você estiver ouvindo isso: não grita. Ele aprende os nomes.'), ('chiado', 0.6)],
    'f8': [('chiado', 1.6), ('ouvinte', '…obri… gado… por… escutar…'), ('chiado', 1.0)],
}

# papeis: voz base (mistura de estilos), velocidade, deslocamento de tom (semitons) e efeito
PAPEIS = {
    'alex': {'voz': {'pm_alex': 1.0}, 'vel': 0.9},
    'dora': {'voz': {'pf_dora': 1.0}, 'vel': 0.9},
    'artur': {'voz': {'pm_santa': 0.6, 'pm_alex': 0.4}, 'vel': 0.95, 'tom': -1.0},
    'artur_nervoso': {'voz': {'pm_santa': 0.5, 'pm_alex': 0.5}, 'vel': 1.08, 'tom': -0.5},
    'helena': {'voz': {'pf_dora': 1.0}, 'vel': 0.88, 'efeito': 'sussurro'},
    'clara': {'voz': {'pf_dora': 1.0}, 'vel': 0.95, 'tom': 4.0},
    'clara_sussurro': {'voz': {'pf_dora': 1.0}, 'vel': 0.8, 'tom': 4.0, 'efeito': 'sussurro'},
    'davi': {'voz': {'pm_alex': 1.0}, 'vel': 1.05, 'tom': 3.0, 'efeito': 'meio_sussurro'},
    'ouvinte': {'voz': {'pm_alex': 0.5, 'pf_dora': 0.5}, 'vel': 0.55, 'tom': -3.0, 'efeito': 'ouvinte'},
    'ouvinte_artur': {'voz': {'pm_santa': 0.6, 'pm_alex': 0.4}, 'vel': 0.92, 'tom': -1.6, 'efeito': 'ouvinte_leve'},
    'ouvinte_clara': {'voz': {'pf_dora': 1.0}, 'vel': 0.62, 'tom': 2.5, 'efeito': 'ouvinte'},
}


# ---------------------------------------------------------------- sintese
class Kokoro:
    def __init__(self, pasta):
        import onnxruntime as ort
        opc = ort.SessionOptions()
        opc.intra_op_num_threads = int(os.environ.get('THREADS', '4'))
        self.s = ort.InferenceSession(os.path.join(pasta, 'kokoro-v1.0.int8.onnx'), opc, providers=['CPUExecutionProvider'])
        self.vozes = np.load(os.path.join(pasta, 'voices-v1.0.bin'))

    def estilo(self, mistura, n):
        return sum(self.vozes[v][min(n, 509)] * p for v, p in mistura.items()).astype(np.float32)

    def falar(self, fonemas, mistura, vel):
        ids = [VOCAB[c] for c in fonemas if c in VOCAB]
        if len(ids) > 500:
            raise ValueError('fala longa demais: ' + fonemas[:60])
        a = self.s.run(None, {'tokens': np.array([[0] + ids + [0]], dtype=np.int64), 'style': self.estilo(mistura, len(ids)),
                              'speed': np.array([vel], dtype=np.float32)})[0]
        return np.asarray(a, dtype=np.float64).reshape(-1)


def frases(texto):
    """quebra em frases (o modelo entoa melhor frase a frase), mantendo a pontuacao."""
    out, atual = [], ''
    i = 0
    while i < len(texto):
        ch = texto[i]
        atual += ch
        if ch in '.!?' or (ch == '…' and i + 1 < len(texto) and texto[i + 1] == ' ' and i + 2 < len(texto) and texto[i + 2].isupper()):
            if atual.strip():
                out.append(atual.strip())
            atual = ''
        i += 1
    if atual.strip():
        out.append(atual.strip())
    return out


def aparar(x, lim_db=-46, margem=0.03):
    """corta silencio no comeco e no fim."""
    env = np.sqrt(np.maximum(signal.convolve(x ** 2, np.ones(240) / 240, mode="same"), 0))
    lim = 10 ** (lim_db / 20) * max(1e-6, np.max(np.abs(x)))
    idx = np.where(env > lim)[0]
    if not len(idx):
        return x
    a = max(0, idx[0] - int(margem * SR))
    b = min(len(x), idx[-1] + int(margem * 2 * SR))
    y = x[a:b].copy()
    f = int(0.008 * SR)
    y[:f] *= np.linspace(0, 1, f)
    y[-f:] *= np.linspace(1, 0, f)
    return y


def sintetizar(K, texto, papel):
    P = PAPEIS[papel]
    tom = P.get('tom', 0.0)
    fator = 2 ** (tom / 12)
    partes = []
    for fr in frases(texto):
        fon = fonemizar(fr)
        a = aparar(K.falar(fon, P['voz'], P['vel'] / fator))
        partes.append(a)
        partes.append(np.zeros(int(0.32 * SR)))
    x = np.concatenate(partes[:-1]) if partes else np.zeros(1)
    if abs(tom) > 0.01:  # muda tom e formantes juntos (reamostragem): voz de crianca / mais grave
        n = int(round(len(x) / fator))
        x = signal.resample(x, n)
    ef = P.get('efeito')
    if ef == 'sussurro':
        x = 0.85 * sussurro(x) + 0.22 * x
    elif ef == 'meio_sussurro':
        x = 0.5 * sussurro(x) + 0.7 * x
    elif ef in ('ouvinte', 'ouvinte_leve'):
        x = voz_ouvinte(x, ef == 'ouvinte_leve')
    return x


# ---------------------------------------------------------------- efeitos
def biquad(tipo, f, q=0.707, ganho_db=0.0):
    A = 10 ** (ganho_db / 40)
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    cw = np.cos(w)
    if tipo == 'peak':
        b = [1 + al * A, -2 * cw, 1 - al * A]
        a = [1 + al / A, -2 * cw, 1 - al / A]
    elif tipo == 'lowshelf':
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) - (A - 1) * cw + sa), 2 * A * ((A - 1) - (A + 1) * cw), A * ((A + 1) - (A - 1) * cw - sa)]
        a = [(A + 1) + (A - 1) * cw + sa, -2 * ((A - 1) + (A + 1) * cw), (A + 1) + (A - 1) * cw - sa]
    elif tipo == 'highshelf':
        sa = 2 * np.sqrt(A) * al
        b = [A * ((A + 1) + (A - 1) * cw + sa), -2 * A * ((A - 1) + (A + 1) * cw), A * ((A + 1) + (A - 1) * cw - sa)]
        a = [(A + 1) - (A - 1) * cw + sa, 2 * ((A - 1) - (A + 1) * cw), (A + 1) - (A - 1) * cw - sa]
    else:
        raise ValueError(tipo)
    return np.array(b) / a[0], np.array(a) / a[0]


def eq(x, *bandas):
    for bd in bandas:
        b, a = biquad(*bd)
        x = signal.lfilter(b, a, x)
    return x


def passa(x, tipo, f, ordem=4):
    sos = signal.butter(ordem, f, tipo, fs=SR, output='sos')
    return signal.sosfilt(sos, x)


def compressor(x, lim_db=-22, razao=2.5, ataque=0.006, solta=0.12):
    env = np.abs(x)
    ka, ks = np.exp(-1 / (ataque * SR)), np.exp(-1 / (solta * SR))
    e = signal.lfilter([1 - ks], [1, -ks], env)  # envelope suave (aproximacao rapida)
    e = np.maximum(e, signal.lfilter([1 - ka], [1, -ka], env) * 0.0)
    db = 20 * np.log10(np.maximum(e, 1e-6))
    gan = np.where(db > lim_db, (lim_db - db) * (1 - 1 / razao), 0.0)
    return x * 10 ** (gan / 20)


def sala(x, dec=0.55, mol=0.1, r=None):
    """reverb curta de sala (resposta ao impulso sintetica): da corpo sem embolar."""
    r = r or np.random.default_rng(7)
    n = int(dec * SR)
    t = np.arange(n) / SR
    ir = r.standard_normal(n) * np.exp(-6.9 * t / dec)
    ir = passa(ir, 'lowpass', 5200, 2)
    ir[: int(0.012 * SR)] = 0
    ir /= np.sqrt(np.sum(ir ** 2))
    molhado = signal.fftconvolve(x, ir)[: len(x)]
    return x + molhado * mol


def nivelar(x, alvo_db=-19.0, teto=0.89):
    env = np.sqrt(np.maximum(signal.convolve(x ** 2, np.ones(1200) / 1200, mode="same"), 0))
    ativo = env > 10 ** (-40 / 20) * np.max(env)
    rms = np.sqrt(np.mean(x[ativo] ** 2)) if ativo.any() else np.sqrt(np.mean(x ** 2))
    x = x * 10 ** (alvo_db / 20) / max(rms, 1e-6)
    pico = np.max(np.abs(x))
    if pico > teto:  # limitador suave so nos picos
        x = np.tanh(x / teto * 1.1) * teto / np.tanh(1.1)
    return x


def sussurro(x):
    """troca a vibracao das cordas vocais por ar: envelope espectral da fala sobre ruido."""
    f, t, Z = signal.stft(x, SR, nperseg=512, noverlap=384)
    mag = np.abs(Z)
    # alisa o espectro na frequencia (tira os harmonicos, deixa as formantes)
    k = np.hanning(9)
    k /= k.sum()
    mag_s = np.apply_along_axis(lambda m: np.convolve(m, k, mode='same'), 0, mag)
    r = np.random.default_rng(3)
    fase = np.exp(1j * r.uniform(0, 2 * np.pi, mag.shape))
    _, y = signal.istft(mag_s * fase * 1.15, SR, nperseg=512, noverlap=384)
    y = y[: len(x)]
    y = passa(y, 'highpass', 500, 2)
    return y * (np.sqrt(np.mean(x ** 2)) / max(1e-9, np.sqrt(np.mean(y ** 2))))


def voz_ouvinte(x, leve=False):
    """o Ouvinte imitando: tom que oscila, eco de garganta e um rastro ao contrario."""
    n = len(x)
    t = np.arange(n) / SR
    desvio = (0.006 if leve else 0.02) * np.sin(2 * np.pi * 0.7 * t) + (0.003 if leve else 0.012) * np.sin(2 * np.pi * 5.3 * t)
    pos = np.cumsum(1 + desvio)
    pos = pos * (n - 1) / pos[-1]
    y = np.interp(pos, np.arange(n), x)
    # garganta: duas ressonancias graves e um pouco de aspereza
    y = eq(y, ('peak', 260, 1.4, 5 if not leve else 2), ('peak', 1100, 2.0, -4 if not leve else -1.5))
    y = np.tanh(y * (2.2 if not leve else 1.3)) / (2.2 if not leve else 1.3)
    if not leve:
        rev = sala(y[::-1], 1.6, 0.9)[::-1]  # rastro que chega antes da fala (reverb invertida)
        y = 0.75 * y + 0.35 * rev
    return y


def fita(x, r):
    """gravador cassete: banda estreita, saturacao, wow/flutter e chiado."""
    n = len(x)
    t = np.arange(n) / SR
    wow = 0.0025 * np.sin(2 * np.pi * 0.55 * t + r.uniform(0, 6)) + 0.0008 * np.sin(2 * np.pi * 6.1 * t)
    pos = np.clip(np.arange(n) + np.cumsum(wow) * 0 + wow * SR * 0.02, 0, n - 1)
    y = np.interp(pos, np.arange(n), x)
    y = passa(passa(y, 'highpass', 220, 2), 'lowpass', 5200, 4)
    y = eq(y, ('peak', 1800, 0.9, 2.5))
    y = np.tanh(y * 1.8) / 1.8
    chiado = passa(r.standard_normal(n), 'highpass', 2500, 2) * 0.012 + passa(r.standard_normal(n), 'lowpass', 300, 2) * 0.004
    zumbido = 0.002 * np.sin(2 * np.pi * 60 * t)
    return y + chiado + zumbido


def ruido_fita(seg, r, tipo='chiado'):
    n = int(seg * SR)
    t = np.arange(n) / SR
    if tipo == 'chiado':
        x = passa(r.standard_normal(n), 'bandpass', [400, 6000], 2) * 0.05 * (0.6 + 0.4 * np.sin(2 * np.pi * 3.1 * t) ** 2)
    elif tipo == 'respira':  # uma respiracao longa, perto demais do microfone
        env = np.sin(np.pi * np.clip(t / seg, 0, 1)) ** 1.5
        x = passa(r.standard_normal(n), 'bandpass', [250, 2200], 2) * env * 0.16
        x = eq(x, ('peak', 600, 2, 6))
    elif tipo == 'estalos':
        x = np.zeros(n)
        for k in range(9):
            i = int(r.uniform(0, n - 400))
            x[i:i + 300] += r.standard_normal(300) * np.exp(-np.arange(300) / 40) * r.uniform(0.2, 0.6)
        x = x + passa(r.standard_normal(n), 'bandpass', [400, 6000], 2) * 0.03
    else:
        x = np.zeros(n)
    return x


# ---------------------------------------------------------------- pos-producao
def narrador(x):
    """voz de narrador: calor nos graves, presenca, ar nos agudos, compressao leve e uma sala pequena."""
    x = passa(x, 'highpass', 65, 2)
    x = eq(x, ('lowshelf', 160, 0.7, 2.5), ('peak', 420, 1.2, -2.0), ('peak', 3200, 1.0, 1.8), ('highshelf', 7500, 0.7, 2.0))
    x = compressor(x, -24, 2.2)
    x = sala(x, 0.45, 0.07)
    return nivelar(x)


def gravar_mp3(x, destino, kbps=64):
    os.makedirs(os.path.dirname(destino), exist_ok=True)
    pcm = (np.clip(x, -1, 1) * 32767).astype(np.int16)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
        wavfile.write(tmp.name, SR, pcm)
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp.name, '-codec:a', 'libmp3lame', '-b:a', f'{kbps}k', destino], check=True)
    os.unlink(tmp.name)
    return round(len(x) / SR, 3)


def main():
    pasta = os.environ.get('KOKORO_DIR')
    if not pasta:
        sys.exit('defina KOKORO_DIR (pasta com kokoro-v1.0.int8.onnx e voices-v1.0.bin)')
    so = set(sys.argv[1:])
    K = Kokoro(pasta)
    ip = os.path.join(SAIDA, 'voz.json')
    info = json.load(open(ip)) if os.path.exists(ip) else {}
    info.setdefault('narrador', ['alex', 'dora'])
    info.setdefault('falas', {})
    info.setdefault('fitas', {})
    t0 = time.time()
    for fid, texto in NARRADOR:
        if so and fid not in so:
            continue
        info['falas'].setdefault(fid, {})
        for voz in info['narrador']:
            x = narrador(sintetizar(K, texto, voz))
            info['falas'][fid][voz] = gravar_mp3(x, os.path.join(SAIDA, voz, fid + '.mp3'))
        print(f'{fid}: {info["falas"][fid]}  ({time.time() - t0:.0f}s)', flush=True)
    for fid, papel, texto in EXTRAS:
        if so and fid not in so:
            continue
        x = nivelar(sala(sintetizar(K, texto, papel), 0.9, 0.25), -24)
        d = gravar_mp3(x, os.path.join(SAIDA, 'extra', fid + '.mp3'))
        info['falas'][fid] = {'extra': d}
        print(f'{fid}: {d}', flush=True)
    for fid, trechos in FITAS.items():
        if so and fid not in so:
            continue
        r = np.random.default_rng(int.from_bytes(fid.encode(), 'little') % 2 ** 32)
        partes = []
        for papel, val in trechos:
            if papel in ('pausa', 'chiado', 'respira', 'estalos'):
                partes.append(ruido_fita(val, r, 'nada' if papel == 'pausa' else papel))
                continue
            v = sintetizar(K, val, papel)
            v = eq(passa(v, 'highpass', 80, 2), ('peak', 380, 1.0, -1.5))
            partes.append(nivelar(v, -20))
            partes.append(np.zeros(int(0.25 * SR)))
        x = fita(np.concatenate(partes), r)
        x = nivelar(x, -21)
        info['fitas'][fid] = gravar_mp3(x, os.path.join(SAIDA, 'fitas', fid + '.mp3'), 56)
        print(f'{fid}: {info["fitas"][fid]}s  ({time.time() - t0:.0f}s)', flush=True)
    with open(ip, 'w') as f:
        json.dump(info, f, indent=1, ensure_ascii=False)


if __name__ == '__main__':
    main()
