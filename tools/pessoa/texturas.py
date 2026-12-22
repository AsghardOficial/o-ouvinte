# texturas da pessoa: pele neutra (o jogo tinge com o tom escolhido), poros, roupas neutras, relevo
import os, numpy as np, scipy.ndimage as nd, mh, atlas as at, cc
S = mh.D + '/'
rng = np.random.default_rng(7)
def lum(a): return a[..., 0] * .2126 + a[..., 1] * .7152 + a[..., 2] * .0722
def ruido(S0, s, sem=0):  # ruido suave de desvio 1
    r = np.random.default_rng(sem).standard_normal((S0, S0)).astype(np.float32); r = nd.gaussian_filter(r, s, mode='wrap'); return r / r.std()
def neutro(a, m, alvo=.42, sat=1., lim=2.3):
    """divide pela cor media (em luz linear): sobra so a variacao (bochecha, labio, costura); a cor vem do material"""
    med = a[m][:, :3].mean(0); r = a[..., :3] / med; l = lum(r)[..., None]; r = l + (r - l) * sat; return np.clip(r, 0, lim) * alvo, med
def grupos_pele(p):
    """pedacos da pele pelo lugar no uv original: 1 cabeca, 2/3 maos, 4 boca por dentro, 5/6 fundo dos olhos, 7/8 bracos, 9 gola"""
    u = p['UV'][p['FU']].mean(1); x = p['V'][p['F']].mean(1)[:, 0]; g = np.where(x < -.2, 7, np.where(x > .2, 8, 9)); dentro = lambda a, b, c, d: (u[:, 0] > a) & (u[:, 0] < b) & (u[:, 1] > c) & (u[:, 1] < d)
    g[dentro(.755, .93, 0, .14)] = 4; g[dentro(0, .08, .54, .64) & (np.abs(x) < .1)] = 5; g[dentro(.08, .16, .54, .64) & (np.abs(x) < .1)] = 6; g[dentro(.355, .56, 0, .2)] = 2; g[dentro(.565, .77, 0, .2) & (np.abs(x) > .2)] = 3; g[dentro(.636, 1, .14, .83) & (p['V'][p['F']].mean(1)[:, 1] > 1.35)] = 1
    return g
PESO = {1: 2.0, 2: 2.15, 3: 2.15, 4: .5, 5: .35, 6: .35, 7: .9, 8: .9, 9: .8}
def pele(p, pasta, tam=2048):
    g = grupos_pele(p); at.repacotar(p, 2048, folga=8, peso=lambda i, q, f: PESO[int(i)], giro=False, grupos=g); T = at.tri(p['F']); Tu = at.tri(p['FU']); tt = np.concatenate([Tu, T], 1); print('escala pele', round(p['atlas']['escala'], 3), 'grupos', dict(zip(*np.unique(g, return_counts=True))))
    m, pos = at.rasterizar(p['UV'], tt, 1024, p['V'].astype(np.float32)); pos = pos.repeat(2, 0).repeat(2, 1); m = m.repeat(2, 0).repeat(2, 1); gm, gr = at.rasterizar(p['UV'], np.concatenate([Tu, Tu], 1), 1024, np.zeros((len(p['UV']), 1), np.float32)); reg = np.zeros((2048, 2048), np.uint8)
    for i, (a, b, x, y, esc, _g) in zip(np.unique(g), p['atlas']['copias']):
        w, h = (b - a) * esc; reg[int(y - 8):int(y + h + 8), int(x - 8):int(x + w + 8)] = i
    src = at.abre(S + 'skins/textures/young_lightskinned_male_diffuse.png')[..., :3]; a, cheio = at.copiar(p, src, 2048, folga=8); m2 = nd.binary_dilation(m, iterations=10) & cheio
    cabeca = reg == 1; maos = (reg == 2) | (reg == 3); rosto = m & cabeca & (pos[..., 2] > .07) & (pos[..., 1] > 1.5); n, med = neutro(a, rosto, .42, .9)
    for i in (2, 3, 7, 8, 9):  # maos, bracos e gola com o mesmo tom do rosto
        q = reg == i; mi = a[q & m].mean(0) if (q & m).any() else med; n[q] *= (med / mi) ** .8 * np.array([1.02, 1., .99])
    l = lum(np.clip(a, 1e-4, 1)); L = np.log(l); fino = nd.gaussian_filter(L, .8) - nd.gaussian_filter(L, 5); medio = nd.gaussian_filter(L, 2.5) - nd.gaussian_filter(L, 14)
    por = ruido(2048, 1.15, 1) - ruido(2048, 2.6, 2) * .6; por = -np.clip(-por - .55, 0, 2.2); lin = ruido(2048, 1.0, 3)
    x, y, z = pos[..., 0], pos[..., 1], pos[..., 2]; frente = np.clip((z - .06) / .05, 0, 1) * cabeca
    fp = np.where(cabeca, .55 + .75 * frente * np.exp(-((y - 1.565) / .05) ** 2), .45)
    h = fino * np.where(maos, 2.6, 1.2) + medio * np.where(maos, 2.2, .7) + por * .055 * fp + lin * .016
    nor = at.normal_de_altura(h.astype(np.float32), 3.2)
    verm = np.clip((n[..., 0] / np.maximum(.02, n[..., 1]) - 1.22) * 2.6, 0, 1) * cabeca * np.exp(-((y - 1.535) / .02) ** 2) * (np.abs(x) < .034)   # labios
    tz = np.exp(-(x / .022) ** 2) * frente; rug = .60 - .12 * tz - .2 * verm - .05 * frente + por * -.03 + ruido(2048, 6, 5) * .015 + np.where(maos, .04, 0)
    n = n * (1 + por[..., None] * .035 + ruido(2048, 9, 6)[..., None] * .012)
    # o que nao e usado vira a cor media (nao vai nada alem de rosto, maos, bracos e gola)
    cor = at.espalhar(n.astype(np.float32), m2, 20); nm = at.espalhar(nor.astype(np.float32), m2, 6); nm /= np.linalg.norm(nm, axis=2, keepdims=True); r = at.espalhar(rug.astype(np.float32)[..., None], m2, 20)
    im = {'pele_cor': (cor, True, 90), 'pele_nor': (nm * .5 + .5, False, 88), 'pele_rug': (np.repeat(r, 3, 2), False, 80)}
    return grava(im, pasta), dict(alvo=.42, media=[round(float(v), 4) for v in med])
def reduz(a, k):  # metade do tamanho por media de blocos
    while k > 1: a = a.reshape(a.shape[0] // 2, 2, a.shape[1] // 2, 2, -1).mean((1, 3)); k //= 2
    return a
def grava(im, pasta, niveis=((1, '2k'), (2, '1k'), (4, '512'))):
    tb = {}
    for n, v in im.items():
        a, lin, q = v[:3]; alfa = len(v) > 3 and v[3]
        for k, nome in niveis:
            os.makedirs(os.path.join(pasta, nome), exist_ok=True); f = os.path.join(pasta, nome, n + '.webp'); b = reduz(a, k)
            if n.endswith('_nor'): c = b * 2 - 1; b = c / np.maximum(1e-6, np.linalg.norm(c, axis=2, keepdims=True)) * .5 + .5
            at.salvar(f, b, q, lin, alfa); tb.setdefault(n, {})[nome] = os.path.getsize(f)
    return tb
def roupa(p, nome, arq, pasta, S0=2048, limpa=None, conf=None):
    """conf: por regiao -> (alvo, saturacao)"""
    at.repacotar(p, S0, folga=7); T = np.concatenate([at.tri(p['FU']), at.tri(p['FU'])], 1); RG = np.repeat(p['reg'][None], 1, 0)[0]; m = np.zeros((S0 // 2, S0 // 2), bool); mr = {}
    for r in np.unique(p['reg']): mr[r] = at.rasterizar(p['UV'], np.concatenate([at.tri(p['FU'][p['reg'] == r])] * 2, 1), S0 // 2)[0]; m |= mr[r]
    B = S + 'clothes/%s/%s' % (arq, arq); src = at.abre(B + '_diffuse.png')[..., :3]
    if limpa: src = limpa(src)
    a, _ = at.copiar(p, src, S0, folga=7); up = lambda q: q.repeat(2, 0).repeat(2, 1); M = up(m) & (lum(a) > .0035); M = nd.binary_erosion(M, iterations=1); cor = np.full_like(a, .42); info = {}
    if os.path.exists(B + '_normal.png'): nn = at.abre(B + '_normal.png', False)[..., :3]; nr = at.copiar(p, nn, S0, ordem=1, normal=True, folga=7)[0] * 2 - 1
    else: L = np.log(np.clip(lum(a), 1e-3, 1)); nr = at.normal_de_altura((nd.gaussian_filter(L, 1.2) - nd.gaussian_filter(L, 12)).astype(np.float32), 2.2)
    aom = at.copiar(p, at.abre(B + '_ao.png', False)[..., :3], S0, ordem=1, folga=7)[0][..., :1] if os.path.exists(B + '_ao.png') else np.ones((S0, S0, 1), np.float32)
    dono = np.full((S0, S0), -1); dist = np.full((S0, S0), 1e9)
    for r in mr:
        d = nd.distance_transform_edt(~up(mr[r])); q = d < dist; dono[q] = r; dist[q] = d[q]
    for r in mr:
        alvo, sat, contr = (conf or {}).get(int(r), (.42, .5, 1.)); q = dono == r; n, med = neutro(a, up(mr[r]) & M, alvo, sat); n = alvo * (n / alvo) ** contr; cor[q] = n[q]; info[int(r)] = dict(alvo=alvo, media=[round(float(v), 4) for v in med])
    cor *= .35 + .65 * np.clip(aom, 0, 1) ** .8 if aom.mean() < .999 else 1
    cor = at.espalhar(cor.astype(np.float32), M, 20); nr[..., 2] = np.maximum(nr[..., 2], .05); nm = at.espalhar(nr.astype(np.float32), M, 8); nm /= np.linalg.norm(nm, axis=2, keepdims=True)
    return grava({nome + '_cor': (cor, True, 86), nome + '_nor': (nm * .5 + .5, False, 84)}, pasta), info

def cabelo(nome, pasta):
    import glob
    a = at.abre(sorted(glob.glob(S + 'hair/%s/*.png' % nome), key=lambda f: ('normal' in f, len(f)))[0]); al = a[..., 3]; m = al > .5; l = lum(a[..., :3]); r = np.clip(l / max(1e-4, l[m].mean()), 0, 3.2) ** .85 * .30
    if al.min() > .99: al = np.where(l > .0008, 1., 0.).astype(np.float32)   # textura sem transparencia
    c = at.espalhar(np.repeat(r[..., None], 3, 2).astype(np.float32), m, 40); o = np.concatenate([c, al[..., None]], 2); o = np.concatenate([o[..., :3] , np.clip(o[..., 3:] * 1.15, 0, 1)], 2)
    return grava({'cabelo_' + nome: (o, True, 84, True)}, pasta, ((2, '1k'), (4, '512')))
def pelos(pasta):  # sobrancelha em cima, cilios embaixo
    from PIL import Image
    ab = lambda f: np.asarray(Image.open(S + f).convert('RGBA').resize((1024, 512), Image.LANCZOS), np.float32) / 255
    o = np.concatenate([ab('eyebrows/eyebrow010/eyebrow010.png'), ab('eyelashes/eyelashes01/eyelashes01.png')]); o[..., :3] = .5; o[..., 3] = np.clip(o[..., 3] * 1.25, 0, 1); return grava({'pelos': (o, False, 88, True)}, pasta, ((2, '1k'), (4, '512')))
def boca(pasta):  # dentes na esquerda, lingua na direita
    from PIL import Image
    ab = lambda f: np.asarray(Image.open(S + f).convert('RGB').resize((256, 256), Image.LANCZOS), np.float32) / 255
    return grava({'boca': (np.concatenate([ab('teeth/materials/teeth.png'), ab('tongue/tongue01/tongue01_diffuse.png')], 1), False, 86)}, pasta, ((1, '1k'), (2, '512')))
def bota(p, pasta):
    a = at.abre(S + 'clothes/shoes01/shoes01_diffuse.png')[..., :3]; n = at.abre(S + 'clothes/shoes01/shoes01_normal.png', False)[..., :3] * 2 - 1; l = lum(a)[..., None]; a = l + (a - l) * .8
    return grava({'bota_cor': (a, True, 86), 'bota_nor': (n * .5 + .5, False, 84)}, pasta, ((1, '1k'), (2, '512')))
def sem_logo(src, caixas):
    """tira o desenho da camiseta: cor do tecido em volta (o relevo das dobras fica no mapa de relevo)"""
    from scipy.ndimage import gaussian_filter
    o = src.copy(); H, W = src.shape[:2]
    for x0, y0, x1, y1 in caixas:
        a, b, c, d = int(x0 * W), int(x1 * W), int(y0 * H), int(y1 * H); q = o[c:d, a:b]; med = np.median(q.reshape(-1, 3), 0); q[:] = med * (1 + (lum(q)[..., None] / max(1e-4, lum(med[None])[0]) - 1).clip(-.12, .12))
    return o
