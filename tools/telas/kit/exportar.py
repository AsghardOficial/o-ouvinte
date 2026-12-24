#!/usr/bin/env python3
# PNG do kit -> interface/pecas/*.webp no tamanho certo. uso: exportar.py <pasta dos png> <pasta de saida>
import sys, os
from PIL import Image
# nome: (escala em relacao ao desenho, qualidade)
T = dict(tecla=(1.5, 84), tecla2=(1.5, 84), acesa=(1.5, 84), forte=(1.5, 84), forte2=(1.5, 84), painel=(1.6, 82), quadro=(1.6, 84), disco=(2, 86), disco2=(2, 86), chave0=(2, 86), chave1=(2, 86), olho=(1.6, 86), campo=(1.4, 84), regua=(1.4, 84), regua0=(1.4, 84), mostrador=(1.3, 82), fader=(2, 86), botao=(1.4, 86), lamp0=(2, 86), lampA=(2, 86), lampV=(2, 86), lampG=(2, 86), letreiro=(2, 86), placa=(1.5, 84), moeda=(1.2, 88), sirene=(1.9, 86))
W = dict(tecla=212, tecla2=212, acesa=212, forte=392, forte2=392, painel=312, quadro=132, disco=88, disco2=88, chave0=74, chave1=74, olho=112, campo=212, regua=332, regua0=332, mostrador=946, fader=44, botao=76, lamp0=24, lampA=24, lampV=24, lampG=24, letreiro=640, placa=150, moeda=76, sirene=132)
import numpy as np
# tom: a baquelite sai do Blender um pouco cinza; aqui ela fica marrom quente (o latao, que ja tem cor viva, nao muda)
TOM = dict(acesa=((.93, .70, .44), 1.25), tecla=((1.04, .86, .725), 1.20), tecla2=((1.04, .86, .725), 1.24), painel=((1.06, .86, .72), 1.10), botao=((1.04, .87, .74), 1.12), regua0=((1.04, .87, .74), 1.15), campo=((1.10, .92, .80), 1.0), chave0=((1.05, .87, .74), 1.1))
def tom(im, mul, gam):
    a = np.asarray(im).astype(np.float32) / 255; c = a[..., :3]; s = c.max(-1, keepdims=True) - c.min(-1, keepdims=True); m = np.clip((s - .10) / .12, 0, 1); d = np.clip(np.power(c, gam) * np.array(mul, np.float32), 0, 1); a = a.copy(); a[..., :3] = c * m + d * (1 - m); return Image.fromarray((a * 255).round().astype('uint8'), 'RGBA')
def sem_risco(im): # tira o vinco do meio da tampa estufada
    a = np.asarray(im).astype(np.float32).copy(); h, w = a.shape[:2]; y0 = h // 2; k = max(3, h // 45); x0, x1 = int(h * .30), w - int(h * .30)
    for y in range(y0 - k, y0 + k + 1): t = (y - (y0 - k - 1)) / (2 * k + 2); a[y, x0:x1] = a[y0 - k - 1, x0:x1] * (1 - t) + a[y0 + k + 1, x0:x1] * t
    return Image.fromarray(a.round().astype('uint8'), 'RGBA')
def vazado(im): # o campo de escrever: fica so o fio de latao e a sombra da borda; o miolo e a cor do fundo da pagina
    from scipy import ndimage as nd
    a = np.asarray(im).astype(np.float32).copy(); al = a[..., 3] > 128; d = nd.distance_transform_edt(np.pad(al, 1))[1:-1, 1:-1] / (im.width / 212); f = np.clip((d - 3.2) / 7.0, 0, 1); f = f * f * (3 - 2 * f); sat = a[..., :3].max(-1) - a[..., :3].min(-1); miolo = np.clip((d - 2.4) / 1.2, 0, 1)
    a[..., :3] *= (1 - miolo * .82)[..., None]; a[..., 3] *= 1 - f; return Image.fromarray(a.round().astype('uint8'), 'RGBA')
def recorta(im, masc): # o letreiro e uma chapa em relevo: a mascara deixa so as letras
    r = np.asarray(im).copy(); r[..., 3] = np.minimum(r[..., 3], np.asarray(Image.open(masc).convert('L').resize(im.size, Image.LANCZOS))); return Image.fromarray(r, 'RGBA')
de, para = sys.argv[1] + '/', sys.argv[2] + '/'; os.makedirs(para, exist_ok=True); tot = 0
for n, (k, q) in T.items():
    a = de + n + '.png'
    if not os.path.exists(a): print('falta', n); continue
    im = Image.open(a).convert('RGBA'); im = recorta(im, de + 'letreiro_masc.png') if n == 'letreiro' else im; im = sem_risco(im) if n in ('tecla', 'tecla2', 'acesa', 'regua0') else im; im = tom(im, *TOM[n]) if n in TOM else im; im = vazado(im) if n == 'campo' else im; w = round(W[n] * k); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im.save(para + n + '.webp', quality=q, alpha_quality=92, method=6); t = os.path.getsize(para + n + '.webp'); tot += t
    if len(sys.argv) > 3: print(n, im.size, t // 1024, 'KB')
print('total', tot // 1024, 'KB')
