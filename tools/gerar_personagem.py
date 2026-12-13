#!/usr/bin/env python3
"""Esculpe o explorador realista (corpo, rosto, maos, jaqueta, calca e botas) e a mao da lanterna em primeira pessoa.

Saida: assets/personagem/explorador_<nivel>.bin (formato MLH1, lido por J.hd no index.html)
  malha 'corpo': com pesos nos ossos do J.criarBoneco (corpo, tronco, cab, pernas, bracos) e nos dedos criados no JS;
  malha 'mao1p': a mao esquerda segurando a lanterna (vista em primeira pessoa), sem ossos.
Cada malha vem separada por regiao (pele, cabelo, roupa, camiseta, calca, cinto, metal, bota, sola): o jogo pinta
cada regiao com a cor da roupa escolhida na loja.
Uso: python3 tools/gerar_personagem.py [alta|baixa]
"""
import math
import os
import sys
import time

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from escultura import (Escultura, Osso, Rx, Ry, Rz, caixa, cilindrica, compactar, dividir_regioes, escrever, norma, pesos, rot_de,
                       ruido3, sd_caixa, sd_capsula, sd_elipsoide, smax, unit, uvs)

SAIDA = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'personagem')
REGIOES = ['pele', 'cabelo', 'roupa', 'camiseta', 'calca', 'cinto', 'metal', 'bota', 'sola']
R = {n: i for i, n in enumerate(REGIOES)}
TILE = {R['pele']: 0.09, R['cabelo']: 0.11, R['roupa']: 0.2, R['camiseta']: 0.14, R['calca']: 0.2,
        R['cinto']: 0.12, R['metal']: 0.08, R['bota']: 0.16, R['sola']: 0.1}

BRACO = 0.5    # ombro.rotation.z = s * BRACO na amarracao (bracos afastados do corpo)
PERNA = 0.05   # quadril.rotation.z = s * PERNA
LADOS = (-1, 1)  # indice 0 = s -1 (braco da lanterna), igual ao JS

# dedos: z (frente = indicador), y da junta, comprimentos das 3 falanges, raio, abertura
DEDOS = [
    (0.026, -0.090, (0.040, 0.024, 0.020), 0.0084, 0.07),
    (0.0085, -0.094, (0.044, 0.027, 0.021), 0.0087, 0.02),
    (-0.009, -0.092, (0.041, 0.026, 0.020), 0.0082, -0.03),
    (-0.025, -0.086, (0.033, 0.020, 0.018), 0.0072, -0.09),
]
POLEGAR = (0.04, 0.031, 0.025)


def quat(Rm):
    """Matriz de rotacao -> quaternion (x, y, z, w)."""
    m = Rm
    t = m[0, 0] + m[1, 1] + m[2, 2]
    if t > 0:
        s = math.sqrt(t + 1.0) * 2
        return [(m[2, 1] - m[1, 2]) / s, (m[0, 2] - m[2, 0]) / s, (m[1, 0] - m[0, 1]) / s, 0.25 * s]
    if m[0, 0] > m[1, 1] and m[0, 0] > m[2, 2]:
        s = math.sqrt(1.0 + m[0, 0] - m[1, 1] - m[2, 2]) * 2
        return [0.25 * s, (m[0, 1] + m[1, 0]) / s, (m[0, 2] + m[2, 0]) / s, (m[2, 1] - m[1, 2]) / s]
    if m[1, 1] > m[2, 2]:
        s = math.sqrt(1.0 + m[1, 1] - m[0, 0] - m[2, 2]) * 2
        return [(m[0, 1] + m[1, 0]) / s, 0.25 * s, (m[1, 2] + m[2, 1]) / s, (m[0, 2] - m[2, 0]) / s]
    s = math.sqrt(1.0 + m[2, 2] - m[0, 0] - m[1, 1]) * 2
    return [(m[0, 2] + m[2, 0]) / s, (m[1, 2] + m[2, 1]) / s, 0.25 * s, (m[1, 0] - m[0, 1]) / s]


# ------------------------------------------------------------------ esqueleto (pose de amarracao)
def esqueleto():
    B = {}
    ordem = []

    def osso(nome, pai, pos, rot=None):
        B[nome] = Osso(nome, B[pai] if pai else None, pos, rot)
        ordem.append(nome)
        return B[nome]

    osso('corpo', None, (0, 0, 0))
    osso('tronco', 'corpo', (0, 0.92, 0))
    osso('cab', 'corpo', (0, 1.6, 0))
    for i, s in enumerate(LADOS):
        osso(f'quadril{i}', 'corpo', (s * 0.095, 0.9, 0), Rz(s * PERNA))
        osso(f'joelho{i}', f'quadril{i}', (0, -0.4, 0))
        osso(f'tornoz{i}', f'joelho{i}', (0, -0.37, 0))
    for i, s in enumerate(LADOS):
        osso(f'ombro{i}', 'tronco', (s * 0.205, 0.43, 0), Rz(s * BRACO))
        osso(f'cot{i}', f'ombro{i}', (0, -0.27, 0))
        osso(f'pulso{i}', f'cot{i}', (0, -0.24, 0))
        osso(f'mao{i}', f'pulso{i}', (0, -0.02, 0))
        # dedos: eixo local y para o pulso, z para a palma (palma olha para dentro, -s em x), x = eixo da dobra
        quadro = np.stack([[0, 0, s], [0, 1, 0], [-s, 0, 0]], 1).astype(np.float64)
        for k, (z, y, L, r, ab) in enumerate(DEDOS):
            osso(f'd{i}{k}0', f'mao{i}', (s * 0.002, y, z), quadro @ Rz(s * ab))
            osso(f'd{i}{k}1', f'd{i}{k}0', (0, -L[0], 0))
            osso(f'd{i}{k}2', f'd{i}{k}1', (0, -L[1], 0))
        dirT = unit((-s * 0.5, -0.62, 0.6))       # o polegar desce para a frente e para a palma
        ly = -dirT
        palma = np.array([-s, 0.0, 0.0])
        lz = unit(palma - ly * (palma @ ly))
        lx = np.cross(ly, lz)
        osso(f'p{i}0', f'mao{i}', (-s * 0.006, -0.022, 0.024), np.stack([lx, ly, lz], 1))
        osso(f'p{i}1', f'p{i}0', (0, -POLEGAR[0], 0))
        osso(f'p{i}2', f'p{i}1', (0, -POLEGAR[1], 0))
    return B, ordem


B, ORDEM = esqueleto()
O = lambda nome, p: B[nome].mundo(p)
C = lambda p: O('cab', p)
T = lambda p: O('tronco', p)


# ------------------------------------------------------------------ o corpo
def esculpir_corpo():
    E = Escultura('explorador')
    E.tile = TILE
    vert = cilindrica((0, 0, 0), (0, 2, 0), 0.17, (0, 0, -1))   # costura na frente (ziper)

    # ---------- cabeca (rosto realista)
    g = E.grupo('cabeca', R['pele'], ['cab'], cilindrica(C((0, -0.2, 0)), C((0, 0.2, 0)), 0.08, (0, 0, 1)), 0.012)
    g.elip(C((0, 0.035, -0.012)), (0.073, 0.09, 0.098), k=0.03)          # cranio
    g.elip(C((0, 0.045, 0.04)), (0.066, 0.058, 0.048), k=0.03)           # testa
    g.elip(C((0, 0.02, -0.06)), (0.065, 0.07, 0.055), k=0.03)            # nuca
    g.elip(C((0, 0.023, 0.071)), (0.058, 0.013, 0.018), k=0.015)         # arcada das sobrancelhas
    g.elip(C((0, -0.03, 0.05)), (0.046, 0.04, 0.045), k=0.025)            # maxila
    g.elip(C((0, -0.058, 0.066)), (0.03, 0.024, 0.024), k=0.015)          # boca (volume)
    g.elip(C((0, -0.075, 0.02)), (0.047, 0.025, 0.05), k=0.02)           # embaixo do queixo
    g.elip(C((0, -0.0905, 0.068)), (0.0255, 0.0185, 0.0195), k=0.015)    # queixo (mais curto e mais largo: rosto menos comprido)
    for s in LADOS:
        g.elip(C((s * 0.012, -0.093, 0.064)), (0.012, 0.013, 0.014), k=0.012)  # queixo quadrado (duas bossas)
    for s in LADOS:
        g.elip(C((s * 0.047, -0.012, 0.052)), (0.024, 0.016, 0.028), k=0.018)   # macas
        g.cap(C((s * 0.05, -0.008, 0.04)), C((s * 0.066, -0.004, 0.0)), 0.009, k=0.015)  # arco zigomatico
        g.elip(C((s * 0.037, -0.036, 0.047)), (0.0235, 0.026, 0.026), k=0.022)      # bochechas
        g.elip(C((s * 0.046, -0.05, 0.03)), (0.02, 0.024, 0.026), k=0.024)         # coxim da bochecha (tira o ar chupado)
        g.cap(C((s * 0.057, -0.02, -0.006)), C((s * 0.032, -0.087, 0.054)), 0.0145, 0.016, k=0.022)  # mandibula
        g.elip(C((s * 0.054, -0.052, -0.01)), (0.0135, 0.021, 0.018), k=0.022)    # angulo da mandibula
    # nariz
    g.cap(C((0, 0.014, 0.083)), C((0, -0.024, 0.099)), 0.0062, 0.0078, k=0.01)
    g.elip(C((0, -0.012, 0.086)), (0.0115, 0.022, 0.013), k=0.012)
    g.elip(C((0, -0.029, 0.1)), (0.0102, 0.0092, 0.0096), k=0.007)
    for s in LADOS:
        g.elip(C((s * 0.0122, -0.036, 0.09)), (0.0082, 0.0072, 0.0082), k=0.005)   # asas do nariz
        g.sub(lambda P, s=s: sd_elipsoide(P, C((s * 0.0072, -0.0378, 0.0938)), np.array([0.0024, 0.0012, 0.0032]), Rx(0.55) @ Ry(s * 0.35)), 0.0015)
    # boca
    g.elip(C((0, -0.0553, 0.087)), (0.0212, 0.0074, 0.0102), k=0.004)
    g.elip(C((0, -0.0666, 0.0852)), (0.019, 0.0092, 0.0112), k=0.004)
    g.sub(lambda P: sd_elipsoide(P, C((0, -0.0602, 0.094)), np.array([0.0202, 0.0009, 0.012])), 0.0012)       # linha da boca
    g.sub(lambda P: sd_elipsoide(P, C((0, -0.076, 0.087)), np.array([0.015, 0.0028, 0.005])), 0.006)
    for s in LADOS:
        g.sub(lambda P, s=s: sd_elipsoide(P, C((s * 0.0202, -0.06, 0.083)), np.array([0.0028, 0.0022, 0.004])), 0.002)
    # olhos: orbita aberta para o globo (que o JS poe), palpebras com fenda amendoada
    for s in LADOS:
        Ec = C((s * 0.032, 0.0, 0.062))
        g.sub(lambda P, Ec=Ec: norma(P - Ec) - 0.0148, 0.003)
        g.sub(lambda P, s=s: sd_elipsoide(P, C((s * 0.032, 0.003, 0.076)), np.array([0.019, 0.0115, 0.012])), 0.006)
        Re = Ry(s * 0.1)

        def palpebra(P, Ec=Ec, Re=Re, s=s):
            q = (P - Ec) @ Re
            casca = np.abs(norma(q) - 0.0162) - 0.0021
            x = q[..., 0] * s
            y = q[..., 1] - 0.0006 - x * 0.06
            fenda = (np.sqrt((x / 0.0128) ** 2 + (y / 0.0057) ** 2) - 1) * 0.0057
            frente = -q[..., 2] - 0.002
            return smax(smax(casca, -fenda, 0.0012), frente, 0.002)

        g.add(palpebra, 0.0025)
    # orelhas
    for s in LADOS:
        Ec = C((s * 0.0765, -0.008, -0.016))
        ne = unit((s, 0, 0.35))
        yl = unit(np.array([0, math.cos(0.26), -math.sin(0.26)]) - ne * (ne @ np.array([0, math.cos(0.26), -math.sin(0.26)])))
        fl = np.cross(ne, yl) * s
        Rr = np.stack([ne, yl, fl], 1)
        P_ = lambda u, v, w, Ec=Ec, ne=ne, yl=yl, fl=fl: Ec + ne * u + yl * v + fl * w
        g.elip(P_(0.002, 0, 0), (0.0062, 0.03, 0.019), Rr, k=0.004)
        g.elip(P_(-0.004, 0.0, 0.006), (0.006, 0.014, 0.01), Rr, k=0.008)                # raiz
        g.elip(P_(0.001, -0.025, 0.002), (0.0055, 0.0085, 0.007), Rr, k=0.004)            # lobulo
        g.sub(lambda P, P_=P_, Rr=Rr: sd_elipsoide(P, P_(0.0055, -0.006, 0.003), np.array([0.0048, 0.0125, 0.0088]), Rr), 0.002)  # concha
        g.sub(lambda P, P_=P_, Rr=Rr: sd_elipsoide(P, P_(0.006, 0.009, -0.003), np.array([0.003, 0.016, 0.0075]), Rr), 0.0015)   # escafa
        g.elip(P_(0.003, -0.008, 0.0125), (0.003, 0.004, 0.003), Rr, k=0.002)            # trago


    # ---------- cabelo curto penteado para tras com franja de lado
    g = E.grupo('cabelo', R['cabelo'], ['cab'], cilindrica(C((0, 0.03, 0.2)), C((0, 0.03, -0.2)), 0.09, (0, 1, 0)), 0.004)
    g.elip(C((0, 0.047, -0.014)), (0.081, 0.099, 0.107), k=0.02)
    g.elip(C((0, 0.088, -0.004)), (0.07, 0.05, 0.088), k=0.03)
    g.elip(C((0, 0.017, -0.062)), (0.07, 0.075, 0.06), k=0.02)             # cobre a nuca
    g.elip(C((0.006, 0.096, 0.03)), (0.062, 0.032, 0.058), k=0.03)          # volume do topete penteado para tras
    nos = np.array([0, 0.55, 0.95, 1.2, 1.45, 1.62, 1.95, 2.25, 2.6, math.pi])
    alt = np.array([0.074, 0.069, 0.058, 0.004, -0.012, 0.03, 0.03, -0.012, -0.05, -0.068])

    def linha_cabelo(P):
        q = P - C((0, 0, 0))
        az = np.abs(np.arctan2(q[..., 0], q[..., 2]))
        return (q[..., 1] - np.interp(az, nos, alt)) * 0.9

    g.sub(linha_cabelo, 0.006)
    g.sub(lambda P: sd_elipsoide(P, C((0, 0.035, -0.012)), np.array([0.071, 0.088, 0.096])) + 0.0018, 0.004)  # nao entra na pele
    for a, b, r in (((0.03, 0.099, 0.06), (-0.036, 0.08, 0.083), 0.0115), ((0.0, 0.102, 0.068), (-0.052, 0.072, 0.07), 0.0095),
                    ((0.046, 0.091, 0.05), (0.064, 0.068, 0.058), 0.0085), ((0.012, 0.106, 0.04), (-0.06, 0.088, 0.045), 0.012)):
        g.add(lambda P, a=a, b=b, r=r: sd_capsula(P, C(a), C(b), r, r * 0.55), 0.008)

    def mechas(P):
        # tufos penteados para tras: largura e fundura variam (nao ficam iguais como trilhos), fios finos por cima,
        # e perto da linha do cabelo tudo afina (a borda nao fica serrilhada)
        q = P - C((0, 0.0, 0))
        ang = np.arctan2(q[..., 1] - 0.0, q[..., 0])
        t = np.sin(ang * 30 + ruido3(P, 22, 5) * 4.5)
        tufo = np.sign(t) * np.abs(t) ** 0.6 * (0.65 + 0.35 * ruido3(P, 14, 9))
        borda = np.clip(linha_cabelo(P) / 0.012, 0, 1)
        return ((tufo * 0.0013 + np.sin(ang * 140 + ruido3(P, 90, 6) * 4) * 0.0003) * (0.3 + 0.7 * borda)
                + ruido3(P, 30, 8) * 0.0014)
    g.desloc.append(mechas)

    # ---------- pescoco
    g = E.grupo('pescoco', R['pele'], ['cab', 'tronco'], cilindrica(T((0, 0.3, 0)), C((0, 0, 0)), 0.05, (0, 0, 1)), 0.015)
    g.cap(T((0, 0.43, -0.008)), C((0, -0.07, -0.012)), 0.058, 0.053, k=0.02)
    for s in LADOS:
        g.cap(C((s * 0.045, -0.035, -0.03)), T((s * 0.014, 0.47, 0.04)), 0.0095, 0.008, k=0.018)  # esternocleidomastoideo
    g.elip(C((0, -0.128, 0.04)), (0.008, 0.012, 0.007), k=0.012)                                       # gogo

    # ---------- jaqueta
    g = E.grupo('jaqueta', R['roupa'], ['tronco', 'ombro0', 'ombro1'], vert, 0.012)
    g.anel(T((0, 0.04, 0.0)), 0.171, 0.123, 0.0135, k=0.014)                # barra canelada
    g.elip(T((0, 0.12, -0.002)), (0.168, 0.13, 0.12), k=0.05)
    g.elip(T((0, 0.3, 0.006)), (0.186, 0.175, 0.13), k=0.06)
    g.elip(T((0, 0.41, -0.006)), (0.19, 0.075, 0.11), k=0.05)
    for s in LADOS:
        g.cap(T((s * 0.05, 0.49, -0.012)), T((s * 0.19, 0.445, -0.01)), 0.048, 0.052, k=0.04)   # trapezio
        g.elip(T((s * 0.08, 0.33, 0.052)), (0.08, 0.066, 0.052), k=0.045)                       # peito (jaqueta caindo reta, sem 'musculo')
        g.elip(T((s * 0.085, 0.33, -0.055)), (0.085, 0.11, 0.06), k=0.04)                      # omoplata

    g.sub(lambda P: (P[..., 1] - T((0, 0.026, 0))[1]), 0.004)                 # a jaqueta acaba acima do cinto
    g.sub(lambda P: np.maximum((T((0, 0.36, 0))[1] + np.abs(P[..., 0]) * 1.55 - P[..., 1]) / 1.85, 0.035 - P[..., 2]), 0.003)  # decote em V
    for s in LADOS:  # lapelas dos bolsos
        p0 = T((s * 0.095, 0.112, 0.0))
        n = unit((s * 0.44, 0, 0.9))
        c = p0 + np.array([0, 0, 0.099]) + n * 0.003
        Rb = rot_de((0, 0, 1), n)
        g.box(c, (0.05, 0.017, 0.0032), 0.0028, Rb, k=0.003)

    # gola alta separada (aberta na frente com pontas arredondadas)
    gg = E.grupo('gola', R['roupa'], ['tronco', 'cab'], vert, 0.012)

    def gola(P):
        q = (P - T((0, 0.49, -0.014))) @ Rx(0.12)
        rr = np.sqrt(q[..., 0] ** 2 + (q[..., 2] / 0.92) ** 2)
        casca = np.abs(rr - 0.076) - 0.0068 + q[..., 1] * 0.07
        alt = np.abs(q[..., 1]) - 0.034
        az = np.abs(np.arctan2(q[..., 0], q[..., 2]))
        abre = (0.62 - az) * 0.07   # positivo na abertura da frente
        return smax(smax(casca, alt, 0.005), abre, 0.006)
    gg.func(gola, T((0, 0.49, 0)), 0.12, k=0.0)
    gg.desloc.append(lambda P: ruido3(P, 30, 26) * 0.0008)

    def dobras_jaqueta(P):
        q = P - T((0, 0, 0))
        lado = np.clip((np.abs(q[..., 0]) - 0.1) / 0.06, 0, 1) * np.clip((0.22 - q[..., 1]) / 0.1, 0, 1)
        ziper = np.exp(-(q[..., 0] / 0.0035) ** 2) * (q[..., 2] > 0.05) * (q[..., 1] < 0.37) * (q[..., 1] > 0.03)
        lateral = np.exp(-(np.arctan2(q[..., 2] + 0.01, np.abs(q[..., 0])) / 0.035) ** 2) * (q[..., 1] < 0.4) * (q[..., 1] > 0.05)
        pala = np.exp(-((q[..., 1] - 0.395) / 0.0028) ** 2) * (q[..., 2] < -0.04)
        cadarco = ((np.abs(q[..., 0]) > 0.0045) & (np.abs(q[..., 0]) < 0.0095)) * (q[..., 2] > 0.05) * (q[..., 1] < 0.37) * (q[..., 1] > 0.03)
        return (np.sin(q[..., 1] / 0.032 * 2 * math.pi + ruido3(P, 18, 9) * 2.5) * 0.0018 * lado + ziper * 0.0016
                - lateral * 0.0009 - pala * 0.0008 + cadarco * 0.0006
                + ruido3(P, 16, 10) * 0.0014 + ruido3(P, 40, 11) * 0.0003)
    g.desloc.append(dobras_jaqueta)

    # ---------- camiseta (aparece no decote)
    g = E.grupo('camiseta', R['camiseta'], ['tronco'], vert, 0.006)
    g.elip(T((0, 0.36, 0.02)), (0.12, 0.12, 0.1), k=0.02)
    g.elip(T((0, 0.43, 0.01)), (0.075, 0.07, 0.07), k=0.02)
    g.anel(T((0, 0.478, -0.004)), 0.056, 0.055, 0.0042, Rx(0.3), k=0.006)

    # ---------- bracos (mangas) e maos
    for i, s in enumerate(LADOS):
        om, co, pu = f'ombro{i}', f'cot{i}', f'pulso{i}'
        g = E.grupo(f'manga{i}', R['roupa'], [om, 'tronco', co], cilindrica(O(om, (0, 0, 0)), O(co, (0, 0, 0)), 0.055, (s, 0, 0)), 0.02)
        g.elip(O(om, (0, -0.035, -0.003)), (0.063, 0.08, 0.065), B[om].R, k=0.03)
        g.cap(O(om, (0, -0.03, 0)), O(om, (0, -0.27, 0)), 0.055, 0.048, k=0.03)
        g.elip(O(om, (0, -0.14, 0.01)), (0.048, 0.09, 0.048), B[om].R, k=0.03)
        g.elip(O(co, (0, 0, -0.008)), (0.048, 0.05, 0.05), B[co].R, k=0.03)
        g.desloc.append(lambda P: ruido3(P, 20, 12) * 0.0016 + ruido3(P, 45, 13) * 0.0003)
        g = E.grupo(f'antebraco{i}', R['roupa'], [co, om, pu], cilindrica(O(co, (0, 0, 0)), O(pu, (0, 0, 0)), 0.045, (s, 0, 0)), 0.02)
        g.cap(O(co, (0, 0, 0)), O(pu, (0, 0.0, 0)), 0.049, 0.041, k=0.03)
        g.elip(O(co, (0, -0.07, 0.005)), (0.05, 0.08, 0.047), B[co].R, k=0.03)
        g.anel(O(pu, (0, 0.012, 0)), 0.04, 0.041, 0.0095, B[pu].R, k=0.006)          # punho
        g.sub(lambda P, pu=pu: B[pu].local(P)[..., 1] + 0.003, 0.002)

        def rugas_manga(P, co=co, pu=pu):
            qc = B[co].local(P)
            qp = B[pu].local(P)
            cotov = np.exp(-((qc[..., 1] + 0.01) / 0.05) ** 2) * np.clip(qc[..., 2] / 0.03, 0, 1)
            punho = np.exp(-((qp[..., 1] - 0.045) / 0.035) ** 2)
            return (np.sin(qc[..., 1] / 0.022 * 2 * math.pi + ruido3(P, 30, 14) * 2) * 0.0024 * cotov
                    + np.sin(qp[..., 1] / 0.017 * 2 * math.pi + ruido3(P, 40, 15) * 1.5) * 0.0018 * punho
                    + ruido3(P, 22, 16) * 0.0014)
        g.desloc.append(rugas_manga)
        # mao: punho de pele, palma, eminencias, nos
        mo = f'mao{i}'
        H = lambda p, mo=mo: O(mo, p)
        g = E.grupo(f'mao{i}', R['pele'], [pu, mo, co] + [f'd{i}{k}0' for k in range(4)] + [f'p{i}0'], caixa(H((0, -0.05, 0))), 0.006)
        g.elip(O(pu, (0, 0.008, 0)), (0.0195, 0.036, 0.027), B[pu].R, k=0.01)
        g.elip(O(mo, (s * 0.002, -0.022, 0.0)), (0.017, 0.022, 0.03), B[mo].R, k=0.012)
        g.box(H((0, -0.05, 0.002)), (0.0125, 0.042, 0.035), 0.011, B[mo].R, k=0.012)
        g.elip(H((s * 0.004, -0.055, 0)), (0.013, 0.04, 0.036), B[mo].R, k=0.01)
        g.elip(H((-s * 0.009, -0.038, 0.02)), (0.011, 0.024, 0.014), B[mo].R, k=0.008)    # tenar
        g.elip(H((-s * 0.007, -0.052, -0.022)), (0.009, 0.03, 0.011), B[mo].R, k=0.008)   # hipotenar
        for k, (z, y, L, r, ab) in enumerate(DEDOS):
            g.elip(H((s * 0.006, y + 0.006, z)), (0.0085, 0.008, 0.0085), B[mo].R, k=0.006)  # nos
        for k, (z, y, L, r, ab) in enumerate(DEDOS):
            b0, b1, b2 = (f'd{i}{k}{f}' for f in range(3))
            gd = E.grupo(f'dedo{i}{k}', R['pele'], [b0, b1, b2, mo], caixa(O(b1, (0, 0, 0))), 0.005)
            gd.cap(O(b0, (0, 0, 0)), O(b0, (0, -L[0], 0)), r * 1.05, r * 0.95, k=0.004)
            gd.elip(O(b0, (0, 0.002, -0.003)), (r * 1.12, r * 1.1, r * 1.0), B[b0].R, k=0.004)
            gd.cap(O(b1, (0, 0, 0)), O(b1, (0, -L[1], 0)), r * 0.95, r * 0.88, k=0.003)
            gd.elip(O(b1, (0, 0, -0.0006)), (r * 1.04, r * 0.95, r * 1.0), B[b1].R, k=0.003)
            gd.cap(O(b2, (0, 0, 0)), O(b2, (0, -L[2] + r * 0.75, 0)), r * 0.87, r * 0.8, k=0.003)
            gd.elip(O(b2, (0, -L[2] + r * 0.8, 0.0008)), (r * 0.8, r * 0.9, r * 0.78), B[b2].R, k=0.003)
            gd.box(O(b2, (0, -L[2] * 0.6, -r * 0.7)), (r * 0.62, L[2] * 0.33, 0.0009), 0.0007, B[b2].R, k=0.0012)  # unha
        p0, p1, p2 = (f'p{i}{f}' for f in range(3))
        gp = E.grupo(f'polegar{i}', R['pele'], [p0, p1, p2, mo], caixa(O(p1, (0, 0, 0))), 0.008)
        gp.cap(O(p0, (0, 0, 0)), O(p0, (0, -POLEGAR[0], 0)), 0.0125, 0.0105, k=0.006)
        gp.elip(O(p0, (0, -0.016, 0.004)), (0.013, 0.02, 0.012), B[p0].R, k=0.008)
        gp.cap(O(p1, (0, 0, 0)), O(p1, (0, -POLEGAR[1], 0)), 0.0098, 0.0092, k=0.004)
        gp.elip(O(p1, (0, 0, -0.0006)), (0.0105, 0.009, 0.0105), B[p1].R, k=0.003)
        gp.cap(O(p2, (0, 0, 0)), O(p2, (0, -POLEGAR[2] + 0.007, 0)), 0.0092, 0.0085, k=0.003)
        gp.elip(O(p2, (0, -POLEGAR[2] + 0.0075, 0.001)), (0.0084, 0.0095, 0.0082), B[p2].R, k=0.003)
        gp.box(O(p2, (0, -POLEGAR[2] * 0.58, -0.0064)), (0.0058, 0.0085, 0.0009), 0.0007, B[p2].R, k=0.0012)

    # ---------- calca, cinto e botas
    g = E.grupo('quadril', R['calca'], ['corpo', 'quadril0', 'quadril1', 'tronco'], cilindrica((0, 0.6, 0), (0, 1.1, 0), 0.15, (0, 0, 1)), 0.02)
    g.elip((0, 0.905, -0.005), (0.164, 0.11, 0.117), k=0.04)
    for s in LADOS:
        g.elip((s * 0.06, 0.86, -0.045), (0.08, 0.085, 0.075), k=0.04)
        g.box((s * 0.07, 0.85, -0.112), (0.045, 0.05, 0.004), 0.004, rot_de((0, 0, 1), unit((s * 0.25, 0.1, -1))), k=0.003)  # bolso de tras
    g.elip((0, 0.815, 0.008), (0.05, 0.035, 0.052), k=0.03)

    def costuras_calca(P):
        x, y, z = P[..., 0], P[..., 1], P[..., 2]
        frente = z > 0.02
        bolso = 0.0
        for s in LADOS:  # boca do bolso: curva do cos ate a lateral
            u = np.clip((s * x - 0.095) / 0.06, 0, 1)
            yc = 0.892 - 0.068 * u ** 0.8
            bolso = bolso + np.exp(-((y - yc) / 0.0024) ** 2) * (s * x > 0.093) * (s * x < 0.158)
        bx = np.abs(x - 0.018 + np.clip((0.86 - y) / 0.04, 0, 1) * 0.018)
        braguilha = np.exp(-(bx / 0.0022) ** 2) * (y < 0.894) * (y > 0.815) * (x > -0.004)
        return -(bolso * frente) * 0.0011 - braguilha * frente * 0.0008
    g.desloc.append(costuras_calca)

    def faixa(P, y0, a, b, esp, alt):
        q = P - np.array([0, y0, 0])
        e = np.sqrt((q[..., 0] / a) ** 2 + (q[..., 2] / b) ** 2)
        rad = (e - 1) * (a + b) * 0.5
        return smax(np.abs(rad) - esp, np.abs(q[..., 1]) - alt, 0.0025)

    g = E.grupo('cinto', R['cinto'], ['corpo', 'tronco'], cilindrica((0, 0.6, 0), (0, 1.1, 0), 0.15, (0, 0, -1)), 0.002)
    g.func(lambda P: faixa(P, 0.912, 0.1665, 0.1215, 0.0042, 0.0165), (0, 0.912, 0), 0.2, k=0.0)
    for s in LADOS:
        for ang in (0.7, 1.9):
            c = np.array([s * math.sin(ang) * 0.17, 0.912, math.cos(ang) * 0.125])
            n = unit((c[0] / 0.17 ** 2, 0, c[2] / 0.125 ** 2))
            g.box(c + n * 0.003, (0.0055, 0.021, 0.0035), 0.0015, rot_de((0, 0, 1), n), k=0.0015)   # passadores
    g = E.grupo('fivela', R['metal'], ['corpo', 'tronco'], caixa((0, 0.912, 0.13)), 0.002)
    g.box((0, 0.912, 0.1275), (0.03, 0.022, 0.0035), 0.003, k=0.0)
    g.sub(lambda P: sd_caixa(P, np.array([0.004, 0.912, 0.131]), np.array([0.019, 0.013, 0.003]), 0.002), 0.001)
    g.box((0.004, 0.912, 0.1295), (0.002, 0.014, 0.0022), 0.001, k=0.001)                            # pino
    for i, s in enumerate(LADOS):
        q_, j_, t_ = f'quadril{i}', f'joelho{i}', f'tornoz{i}'
        g = E.grupo(f'coxa{i}', R['calca'], [q_, 'corpo', j_], cilindrica(O(q_, (0, 0, 0)), O(j_, (0, 0, 0)), 0.07, (s, 0, 0)), 0.025)
        g.cap(O(q_, (0, 0.02, 0)), O(q_, (0, -0.4, 0)), 0.082, 0.06, k=0.03)
        g.elip(O(q_, (0, -0.16, 0.012)), (0.072, 0.15, 0.07), B[q_].R, k=0.03)
        g.elip(O(q_, (0, -0.2, -0.015)), (0.065, 0.14, 0.065), B[q_].R, k=0.03)

        def rugas_coxa(P, q_=q_):
            q = B[q_].local(P)
            virilha = np.exp(-((q[..., 1] + 0.06) / 0.06) ** 2) * np.clip(q[..., 2] / 0.04, 0, 1)
            return (np.sin(q[..., 1] / 0.03 * 2 * math.pi + q[..., 0] * 30 + ruido3(P, 25, 18) * 2) * 0.0022 * virilha
                    + ruido3(P, 14, 19) * 0.002 + ruido3(P, 36, 20) * 0.00035)
        g.desloc.append(rugas_coxa)
        g = E.grupo(f'canela{i}', R['calca'], [j_, q_, t_], cilindrica(O(j_, (0, 0, 0)), O(t_, (0, 0, 0)), 0.055, (s, 0, 0)), 0.025)
        g.elip(O(j_, (0, 0.0, 0.008)), (0.058, 0.06, 0.058), B[j_].R, k=0.025)
        g.cap(O(j_, (0, 0, 0)), O(j_, (0, -0.33, 0)), 0.057, 0.0545, k=0.03)
        g.elip(O(j_, (0, -0.12, -0.018)), (0.055, 0.1, 0.055), B[j_].R, k=0.03)
        g.anel(O(t_, (0, 0.116, 0.006)), 0.061, 0.064, 0.0105, B[t_].R, k=0.012)
        g.sub(lambda P, t_=t_: B[t_].local(P)[..., 1] - 0.104, 0.003)

        def rugas_canela(P, j_=j_, t_=t_):
            qj = B[j_].local(P)
            qt = B[t_].local(P)
            joelho = np.exp(-((qj[..., 1] + 0.02) / 0.05) ** 2) * np.clip(-qj[..., 2] / 0.03, 0, 1)
            barra = np.exp(-((qt[..., 1] - 0.17) / 0.06) ** 2)
            return (np.sin(qj[..., 1] / 0.024 * 2 * math.pi + ruido3(P, 30, 21) * 2) * 0.0022 * joelho
                    + np.sin(qt[..., 1] / 0.034 * 2 * math.pi + qt[..., 0] * 55 + ruido3(P, 14, 22) * 4) * 0.0019 * barra * (0.5 + 0.5 * ruido3(P, 10, 27))
                    + ruido3(P, 15, 23) * 0.0018 + ruido3(P, 36, 24) * 0.00035)
        g.desloc.append(rugas_canela)
        A = lambda p, t_=t_: O(t_, p)
        g = E.grupo(f'bota{i}', R['bota'], [t_, j_], caixa(A((0, -0.05, 0.05))), 0.004)
        g.cap(A((0, 0.12, 0)), A((0, -0.03, -0.005)), 0.052, 0.055, k=0.02)
        g.elip(A((0, -0.07, -0.035)), (0.046, 0.042, 0.05), B[t_].R, k=0.02)
        g.cap(A((0, -0.068, -0.01)), A((0, -0.078, 0.13)), 0.048, 0.042, k=0.03)
        g.elip(A((0, -0.083, 0.145)), (0.047, 0.033, 0.05), B[t_].R, k=0.02)
        g.elip(A((0, -0.035, 0.06)), (0.038, 0.04, 0.055), B[t_].R, k=0.02)
        g.anel(A((0, -0.012, -0.004)), 0.056, 0.059, 0.003, B[t_].R, k=0.003)           # costura do cano

        def couro(P, t_=t_):
            q = B[t_].local(P)
            cad = np.clip(1 - np.abs(q[..., 0]) / 0.018, 0, 1) * (q[..., 2] > 0.02) * (q[..., 2] < 0.12) * (q[..., 1] > -0.07)
            return (np.maximum(np.sin(q[..., 2] / 0.017 * 2 * math.pi), 0.3) - 0.3) * 0.0018 * cad + ruido3(P, 60, 25) * 0.0005
        g.desloc.append(couro)
        g = E.grupo(f'sola{i}', R['sola'], [t_], caixa(A((0, -0.11, 0.05))), 0.002)
        g.func(lambda P, t_=t_: smax(sd_elipsoide(P, A((0, -0.108, 0.05)), np.array([0.056, 0.03, 0.129]), B[t_].R),
                                     np.abs(B[t_].local(P)[..., 1] + 0.108) - 0.0125, 0.004), A((0, -0.108, 0.05)), 0.14, k=0.0)
        g.box(A((0, -0.1, -0.05)), (0.05, 0.02, 0.035), 0.008, B[t_].R, k=0.004)       # salto

    return E


# tamanho das arestas depois de simplificar: (minimo, maximo) em metros, por grupo
ARESTA = {'dedo': (0.0009, 0.002), 'gola': (0.002, 0.006), 'cabeca': (0.0011, 0.0024), 'cabelo': (0.0016, 0.0032), 'pescoco': (0.002, 0.0045), 'mao': (0.0011, 0.0024),
          'dedo': (0.0009, 0.002), 'polegar': (0.0009, 0.002), 'jaqueta': (0.0035, 0.009), 'camiseta': (0.003, 0.007),
          'manga': (0.0035, 0.009), 'antebraco': (0.003, 0.008), 'quadril': (0.004, 0.01), 'cinto': (0.0015, 0.004),
          'fivela': (0.001, 0.003), 'coxa': (0.004, 0.011), 'canela': (0.0035, 0.01), 'bota': (0.0025, 0.007), 'sola': (0.002, 0.006),
          'palma': (0.0009, 0.0018), 'punho': (0.0015, 0.004)}


def fazer_alvo(E, k):
    base = [ARESTA[next(p for p in sorted(ARESTA, key=len, reverse=True) if g.nome.startswith(p))] for g in E.grupos]
    lo = np.array([b[0] for b in base]) * k
    hi = np.array([b[1] for b in base]) * k

    def alvo(V, N, LAB):
        return lo[LAB], hi[LAB]
    return alvo


LIMIAR = {'alta': 0.2, 'baixa': 0.36}


def segmentos():
    s = {}
    s['corpo'] = (np.array([0, 0.82, 0]), np.array([0, 0.95, 0]), 0.12)
    s['tronco'] = (np.array([0, 0.97, 0]), np.array([0, 1.38, 0]), 0.12)
    s['cab'] = (C((0, -0.06, 0)), C((0, 0.1, 0)), 0.08)
    for i in range(2):
        s[f'quadril{i}'] = (O(f'quadril{i}', (0, 0, 0)), O(f'quadril{i}', (0, -0.4, 0)), 0.07)
        s[f'joelho{i}'] = (O(f'joelho{i}', (0, 0, 0)), O(f'joelho{i}', (0, -0.37, 0)), 0.05)
        s[f'tornoz{i}'] = (O(f'tornoz{i}', (0, 0, 0)), O(f'tornoz{i}', (0, -0.08, 0.15)), 0.06)
        s[f'ombro{i}'] = (O(f'ombro{i}', (0, 0, 0)), O(f'ombro{i}', (0, -0.27, 0)), 0.05)
        s[f'cot{i}'] = (O(f'cot{i}', (0, 0, 0)), O(f'cot{i}', (0, -0.24, 0)), 0.04)
        s[f'pulso{i}'] = (O(f'pulso{i}', (0, 0.012, 0)), O(f'pulso{i}', (0, -0.02, 0)), 0.02)
        s[f'mao{i}'] = (O(f'mao{i}', (0, -0.008, 0)), O(f'mao{i}', (0, -0.08, 0)), 0.028)
        for k, (z, y, L, r, ab) in enumerate(DEDOS):
            for f in range(3):
                b = f'd{i}{k}{f}'
                s[b] = (O(b, (0, 0, 0)), O(b, (0, -L[f], 0)), r * 1.1)
        for f in range(3):
            b = f'p{i}{f}'
            s[b] = (O(b, (0, 0, 0)), O(b, (0, -POLEGAR[f], 0)), 0.012)
    return s


def tons(E, V, N, LAB, REG):
    """Tom por vertice (multiplica a cor do material): labios, bochechas, olheiras, unhas, cilios; costuras."""
    tom = np.ones((len(V), 3))
    pele = REG == R['pele']
    q = B['cab'].local(V)
    x, y, z = q[:, 0], q[:, 1], q[:, 2]
    tom[pele] *= 0.94
    labios = np.exp(-((x / 0.0205) ** 2 + ((y + 0.061) / 0.0098) ** 2)) * (z > 0.078)
    tom *= 1 - labios[:, None] * np.array([0.1, 0.3, 0.27])
    boch = sum(np.exp(-(norma(V - C((s * 0.043, -0.032, 0.07))) / 0.02) ** 2) for s in LADOS)
    tom *= 1 - boch[:, None] * np.array([0.0, 0.08, 0.08])
    nariz = np.exp(-(norma(V - C((0, -0.033, 0.115))) / 0.012) ** 2)
    tom *= 1 - nariz[:, None] * np.array([0.0, 0.07, 0.07])
    olh = sum(np.exp(-(((x - s * 0.033) / 0.016) ** 2 + ((y + 0.013) / 0.006) ** 2)) * (z > 0.06) for s in LADOS)
    tom *= 1 - olh[:, None] * np.array([0.1, 0.13, 0.1])
    for s in LADOS:  # linha dos cilios (em cima da fenda)
        Ec = C((s * 0.032, 0.0, 0.062))
        qe = (V - Ec) @ Ry(s * 0.1)
        xe = qe[:, 0] * s
        ye = qe[:, 1] - 0.0006 - xe * 0.06
        e = np.sqrt((xe / 0.0128) ** 2 + (ye / 0.0057) ** 2)
        cil = np.exp(-((e - 1.05) / 0.12) ** 2) * (ye > -0.001) * (qe[:, 2] > 0.004) * (norma(qe) < 0.02)
        tom *= 1 - cil[:, None] * np.array([0.62, 0.64, 0.64])
        cl = np.exp(-((e - 1.0) / 0.16) ** 2) * (ye < -0.001) * (qe[:, 2] > 0.004) * (norma(qe) < 0.02)
        tom *= 1 - cl[:, None] * np.array([0.25, 0.3, 0.3])
    orelha = sum(np.exp(-(norma(V - C((s * 0.08, -0.008, -0.016))) / 0.022) ** 2) for s in LADOS)
    tom *= 1 - orelha[:, None] * np.array([0.0, 0.15, 0.15]) * pele[:, None]
    # pele viva: rubor nas macas e na ponta do nariz, testa um pouco mais clara, olheira de leve
    rubor = sum(np.exp(-(norma(V - C((s * 0.045, -0.025, 0.068))) / 0.03) ** 2) for s in LADOS) * pele
    tom *= 1 - rubor[:, None] * np.array([0.0, 0.085, 0.095])
    pn = np.exp(-(norma(V - C((0, -0.03, 0.104))) / 0.012) ** 2) * pele
    tom *= 1 - pn[:, None] * np.array([0.0, 0.08, 0.07])
    testa = np.clip((y - 0.035) / 0.03, 0, 1) * (z > 0.03) * pele
    tom *= 1 + testa[:, None] * np.array([0.03, 0.03, 0.025])
    # sobrancelhas: pelos finos em volta do miolo (some aos poucos nas bordas e na ponta de fora)
    axb = np.abs(x)
    tb = np.clip((axb - 0.01) / 0.048, 0, 1)
    ybr = 0.0268 + 0.0055 * np.sin(tb * math.pi * 0.85) - tb * 0.002
    db = (y - ybr) / (0.0042 * (1 - 0.45 * tb) + 0.0011)
    sob = (np.exp(-db ** 2) * np.clip((axb - 0.005) / 0.006, 0, 1) * np.clip((0.066 - axb) / 0.01, 0, 1)
           * (z > 0.05) * pele)
    pelos = 0.84 + 0.16 * ruido3(V, 70, 31)                     # leve variacao (pelos mais ralos aqui e ali)
    tom *= 1 - np.clip(sob * pelos * 1.35, 0, 0.94)[:, None] * np.array([0.8, 0.83, 0.85])
    # sombra de barba (barba feita de ontem): buco, queixo e mandibula, acinzentada; some nos labios
    ylim = -0.042 + np.clip(np.abs(x) - 0.033, 0, 0.04) * 1.15   # a linha da barba sobe pela mandibula ate a costeleta
    yb = np.clip((ylim - y) / 0.011, 0, 1) * np.clip((y + 0.135) / 0.02, 0, 1)
    lado = np.clip((z + 0.012) / 0.03, 0, 1) * np.clip((0.074 - np.abs(x)) / 0.012, 0, 1)
    barba = yb * lado * (1 - np.clip(labios * 2.2, 0, 1)) * pele
    barba *= 0.75 + 0.25 * np.sin(V[:, 0] * 2100 + V[:, 1] * 1700) * np.sin(V[:, 2] * 1900)
    tom *= 1 - barba[:, None] * np.array([0.29, 0.25, 0.165])
    # cabelo: fios mais claros e mais escuros (o mesmo desenho das mechas) e raiz mais escura perto da pele
    cab = REG == R['cabelo']
    ang = np.arctan2(y, x)
    fio = np.sin(ang * 30 + ruido3(V, 22, 5) * 4.5) * 0.5 + 0.5
    fio2 = np.sin(ang * 120 + ruido3(V, 80, 6) * 3) * 0.5 + 0.5
    luz = 0.78 + 0.26 * fio + 0.12 * fio2
    tom[cab] *= luz[cab, None]
    # a cor por vertice multiplica a cor LINEAR do material: na pele os tons acima (pensados no olho, em sRGB)
    # quase sumiam na tela. Convertendo, rubor, labios, olheira e barba aparecem do jeito que foram pensados.
    tom[pele] = tom[pele] ** 2.2
    for i in range(2):  # nos dos dedos avermelhados e unhas claras
        for k, (zz, yy, L, r, ab) in enumerate(DEDOS):
            for f in range(2):
                d = norma(V - O(f'd{i}{k}{f + 1}', (0, 0, 0)))
                tom *= 1 - (np.exp(-(d / 0.009) ** 2) * pele)[:, None] * np.array([0.0, 0.07, 0.07])
            qb = B[f'd{i}{k}2'].local(V)
            unha = (np.abs(qb[:, 0]) < r * 0.62) * (qb[:, 2] < -r * 0.45) * (qb[:, 1] < -L[2] * 0.25) * (qb[:, 1] > -L[2] - 0.002)
            tom[unha & pele] = np.array([1.0, 0.93, 0.9])
        qb = B[f'p{i}2'].local(V)
        unha = (np.abs(qb[:, 0]) < 0.0058) * (qb[:, 2] < -0.0045) * (qb[:, 1] < -0.006) * (qb[:, 1] > -POLEGAR[2] - 0.002)
        tom[unha & pele] = np.array([1.0, 0.93, 0.9])
    # roupa: costuras e bordas um pouco mais escuras
    qt = B['tronco'].local(V)
    cost = np.exp(-((np.abs(qt[:, 0]) - 0.0) / 0.0025) ** 2) * (qt[:, 2] < -0.08) * (REG == R['roupa'])
    tom *= 1 - cost[:, None] * 0.25
    return tom


def notas(E, V):
    """Nota de cada vertice para cada regiao (menor = dentro). Ziper e sobrancelhas sao regioes por regra."""
    D = E.distancias(V)
    S = np.full((len(V), len(REGIOES)), np.inf)
    for gi, g in enumerate(E.grupos):
        S[:, g.regiao] = np.minimum(S[:, g.regiao], D[:, gi])
    gi = {g.nome: i for i, g in enumerate(E.grupos)}
    qt = B['tronco'].local(V)
    zona = (qt[:, 2] > 0.05) & (qt[:, 1] > 0.028) & (qt[:, 1] < 0.37)
    fz = np.where(zona, (np.abs(qt[:, 0]) - 0.0042) * 0.5, np.inf)
    S[:, R['metal']] = np.minimum(S[:, R['metal']], D[:, gi['jaqueta']] + fz)
    q = B['cab'].local(V)
    ax = np.abs(q[:, 0])
    t = np.clip((ax - 0.01) / 0.048, 0, 1)
    yb = 0.0268 + 0.0055 * np.sin(t * math.pi * 0.85) - t * 0.002
    esp = 0.0026 * (1 - 0.6 * t) + 0.0005
    ponta = np.maximum(0.009 - ax, ax - 0.059)
    zona = (q[:, 2] > 0.05)
    fb = np.where(zona, np.maximum(np.abs(q[:, 1] - yb) - esp, ponta) * 0.5, np.inf)
    return S


# ------------------------------------------------------------------ mao da lanterna (primeira pessoa)
def esculpir_mao1p():
    """Mao esquerda fechada em volta do cabo (eixo z, raio 0.033), polegar por cima; antebraco com manga indo para tras."""
    E = Escultura('mao1p')
    E.tile = TILE
    RAIO = 0.033
    # palma do lado esquerdo do cabo (normal +x), nos em cima-esquerda; os dedos dao a volta por cima e descem pela direita
    g = E.grupo('palma', R['pele'], [], caixa((-0.045, -0.02, 0.03)), 0.008)
    g.box((-0.047, -0.022, 0.033), (0.013, 0.04, 0.036), 0.011, Rz(-0.25), k=0.012)
    g.elip((-0.052, -0.02, 0.033), (0.013, 0.038, 0.036), Rz(-0.25), k=0.01)
    g.elip((-0.04, -0.05, -0.003), (0.014, 0.024, 0.014), Rz(-0.4), k=0.01)   # tenar (perto do polegar, na frente)
    g.elip((-0.04, -0.035, 0.066), (0.012, 0.03, 0.012), Rz(-0.25), k=0.01)   # hipotenar
    g.elip((-0.055, -0.068, 0.04), (0.021, 0.026, 0.03), Rz(-0.5), k=0.02)    # pulso
    # dedos: cada um em arco em volta do cabo
    fz = [0.0, 0.021, 0.041, 0.059]
    comp = [(0.040, 0.024, 0.020), (0.044, 0.027, 0.021), (0.041, 0.026, 0.020), (0.033, 0.020, 0.018)]
    rads = [0.0086, 0.0089, 0.0084, 0.0074]
    for k in range(4):
        r = rads[k]
        rho = RAIO + r * 0.95
        a = math.radians(150)   # junta dos nos
        z = fz[k]
        pts = [np.array([math.cos(a) * (rho + 0.006), math.sin(a) * (rho + 0.006), z])]
        gd = E.grupo(f'dedo{k}', R['pele'], [], caixa((0, 0, z)), 0.004)
        gd.elip(pts[0] + np.array([-0.002, 0.002, 0]), (r * 1.02, r * 1.0, r * 0.98), k=0.006)
        for f, L in enumerate(comp[k]):
            a -= L / rho
            p = np.array([math.cos(a) * rho, math.sin(a) * rho, z + f * 0.0015])
            rr0 = r * (1.04 - f * 0.08)
            gd.cap(pts[-1], p if f < 2 else pts[-1] + (p - pts[-1]) * (1 - r * 0.8 / L), rr0, rr0 * 0.92, k=0.003)
            gd.elip(pts[-1], (rr0 * 1.05, rr0 * 1.05, rr0 * 1.02), k=0.003)
            pts.append(p)
        tip = pts[-1]
        gd.elip(tip - (tip - pts[-2]) * 0.18, (r * 0.82, r * 0.82, r * 0.86), k=0.003)
        # unha: no lado de fora do arco (radial)
        rad = unit(np.array([tip[0], tip[1], 0]))
        tg = unit(tip - pts[-2])
        cn = (tip + pts[-2]) / 2 + rad * r * 0.72
        Rn = np.stack([np.cross(tg, rad), tg, rad], 1)
        gd.box(cn, (r * 0.6, comp[k][2] * 0.32, 0.0009), 0.0007, Rn, k=0.0012)
        g.elip(pts[0] + np.array([-0.003, -0.002, 0]), (0.008, 0.0075, 0.008), k=0.01)
    # polegar por cima do cabo, apontando para a frente (-z)
    gp = E.grupo('polegar', R['pele'], [], caixa((-0.02, 0.04, -0.02)), 0.006)
    t0 = np.array([-0.048, -0.034, 0.004])
    t1 = np.array([-0.043, -0.016, -0.024])
    t2 = np.array([-0.041, -0.007, -0.05])
    t3 = np.array([-0.038, -0.002, -0.073])
    gp.cap(t0, t1, 0.0135, 0.0108, k=0.006)
    gp.elip((t0 + t1) / 2 + np.array([-0.004, -0.004, 0.003]), (0.014, 0.022, 0.013), rot_de((0, 1, 0), t1 - t0), k=0.01)
    gp.cap(t1, t2, 0.0102, 0.0094, k=0.004)
    gp.elip(t1, (0.011, 0.011, 0.011), k=0.004)
    gp.cap(t2, t3 + (t2 - t3) * 0.25, 0.0093, 0.0086, k=0.003)
    gp.elip(t3 + (t2 - t3) * 0.2, (0.0086, 0.008, 0.0095), k=0.003)
    tg = unit(t3 - t2)
    up = unit(np.array([t3[0], t3[1], 0.0]))
    up = unit(up - tg * (up @ tg))
    gp.box((t2 + t3) / 2 + up * 0.0068, (0.0058, 0.0085, 0.0009), 0.0007, np.stack([np.cross(up, tg), tg, up], 1), k=0.0012)
    # antebraco de pele curto e a manga
    a0, a1 = np.array([-0.062, -0.078, 0.05]), np.array([-0.12, -0.2, 0.34])
    eixo = unit(a1 - a0)
    gb = E.grupo('punho', R['pele'], [], cilindrica(a0, a1, 0.03, (0, 0, -1)), 0.012)
    gb.cap(a0, a0 + eixo * 0.07, 0.025, 0.03, k=0.01)
    gm = E.grupo('manga', R['roupa'], [], cilindrica(a0, a1, 0.045, (1, 0, 0)), 0.006)
    gm.cap(a0 + eixo * 0.055, a1, 0.042, 0.052, k=0.01)
    Rm = rot_de((0, 1, 0), eixo)
    gm.anel(a0 + eixo * 0.06, 0.042, 0.043, 0.009, Rm, k=0.006)
    gm.sub(lambda P: (P - (a0 + eixo * 0.052)) @ eixo, 0.002)

    def rugas(P):
        q = (P - a0) @ eixo
        return np.sin(q / 0.022 * 2 * math.pi + ruido3(P, 30, 30) * 2.2) * 0.0022 * np.exp(-((q - 0.12) / 0.07) ** 2) \
            + ruido3(P, 20, 31) * 0.0016
    gm.desloc.append(rugas)
    # o cabo da lanterna e oco aqui: a mao nao entra no cilindro
    E.subs.append((lambda P: np.sqrt(P[..., 0] ** 2 + P[..., 1] ** 2) - RAIO, 0.002))
    return E


def tons_mao1p(V, REG):
    tom = np.ones((len(V), 3))
    tom[REG == R['pele']] *= 0.94
    return tom


# ------------------------------------------------------------------ montagem
def gerar(nivel):
    t0 = time.time()
    hb, hc, hm, k = {'alta': (0.0034, 0.0012, 0.0011, 1.0), 'baixa': (0.0055, 0.0022, 0.002, 2.1)}[nivel]
    E = esculpir_corpo()
    E.alvo = fazer_alvo(E, k)
    E.limiar = LIMIAR[nivel]
    finos = [dict(nome='cabeca', h=hc, T=np.zeros(3), R=np.eye(3), lo=(-0.16, 1.475, -0.17), hi=(0.16, 1.85, 0.2), eixo=1, valor=1.485, sentido=1)]
    for i in range(2):
        pu = B[f'pulso{i}']
        finos.append(dict(nome=f'mao{i}', h=hm, T=pu.T, R=pu.R, lo=(-0.075, -0.26, -0.1), hi=(0.075, 0.045, 0.11), eixo=1, valor=0.045, sentido=-1))
    V, F = E.malha(hb, finos, 'corpo/')
    n0 = len(V)
    V, F, rt = dividir_regioes(V, F, notas(E, V))
    V[n0:] = E.assentar(V[n0:])
    N = E.normais(V)
    _, LAB = E.lotes(V, rotulo=True)
    REG = np.argmin(notas(E, V), 1)
    AO = E.oclusao(V, N, passos=(0.003, 0.008, 0.016, 0.03, 0.05))
    tom = tons(E, V, N, LAB, REG)
    COR = np.round(np.clip(tom * AO[:, None], 0, 1) * 255).astype(np.uint8)
    seg = segmentos()
    SKI, SKW = pesos(V, LAB, E.grupos, seg, ORDEM)
    cant, U, rt = uvs(E, V, F, LAB, rt, TILE)
    dados, grupos = compactar(V, N, COR, SKI, SKW, cant, U, rt)
    print(f'  corpo: {len(dados["posicao"])} vertices, {len(dados["indice"])} triangulos ({time.time() - t0:.0f}s)', flush=True)
    repouso = {}
    for n in ORDEM:
        o = B[n]
        repouso[n] = [round(float(v), 6) for v in list(o.pos) + quat(o.rot)]
    corpo = {'nome': 'corpo', 'dados': dados, 'grupos': grupos, 'regioes': REGIOES, 'ossos': ORDEM, 'repouso': repouso,
             'amarracao': {'braco': BRACO, 'perna': PERNA}, 'dedos': [[d[2][0], d[2][1], d[2][2]] for d in DEDOS], 'polegar': list(POLEGAR),
             'olhos': [[round(float(v), 5) for v in B['cab'].local(C((s * 0.032, 0.0, 0.062)))] for s in LADOS], 'raioOlho': 0.0122}
    # mao em primeira pessoa
    M = esculpir_mao1p()
    hp = {'alta': 0.0009, 'baixa': 0.0016}[nivel]
    M.alvo = fazer_alvo(M, k * 0.8)
    M.limiar = LIMIAR[nivel]
    V2, F2 = M.malha(hp, [], 'mao1p/')
    S2 = np.full((len(V2), len(REGIOES)), np.inf)
    D2 = M.distancias(V2)
    for gi, g in enumerate(M.grupos):
        S2[:, g.regiao] = np.minimum(S2[:, g.regiao], D2[:, gi])
    n0 = len(V2)
    V2, F2, rt2 = dividir_regioes(V2, F2, S2)
    V2[n0:] = M.assentar(V2[n0:])
    N2 = M.normais(V2)
    _, LAB2 = M.lotes(V2, rotulo=True)
    REG2 = np.array([g.regiao for g in M.grupos])[LAB2]
    AO2 = M.oclusao(V2, N2, passos=(0.003, 0.007, 0.013, 0.024, 0.04))
    COR2 = np.round(np.clip(tons_mao1p(V2, REG2) * AO2[:, None], 0, 1) * 255).astype(np.uint8)
    cant2, U2, rt2 = uvs(M, V2, F2, LAB2, rt2, TILE)
    dados2, grupos2 = compactar(V2, N2, COR2, None, None, cant2, U2, rt2)
    print(f'  mao1p: {len(dados2["posicao"])} vertices, {len(dados2["indice"])} triangulos ({time.time() - t0:.0f}s)', flush=True)
    mao = {'nome': 'mao1p', 'dados': dados2, 'grupos': grupos2, 'regioes': REGIOES}
    escrever(os.path.join(SAIDA, f'explorador_{nivel}.bin'), [corpo, mao], {'tile': {REGIOES[k]: v for k, v in TILE.items()}})


if __name__ == '__main__':
    for nivel in (sys.argv[1:] or ['alta', 'baixa']):
        print('nivel', nivel, flush=True)
        gerar(nivel)
