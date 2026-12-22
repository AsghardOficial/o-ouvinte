# texturas: separa as ilhas de uv de uma peca, empacota num quadrado novo e copia so os pixels usados
import numpy as np
from PIL import Image
import scipy.ndimage as nd
import scipy.sparse as sp, scipy.sparse.csgraph as csg
LIN = lambda s: np.where(s <= .04045, s / 12.92, ((s + .055) / 1.055) ** 2.4)
SRGB = lambda l: np.where(l <= .0031308, l * 12.92, 1.055 * np.clip(l, 0, None) ** (1 / 2.4) - .055)
def abre(p, lin=True):
    a = np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255; a[..., :3] = LIN(a[..., :3]) if lin else a[..., :3]; return a.astype(np.float32)
def ilhas(FU, n):
    e = np.concatenate([FU[:, [0, 1]], FU[:, [1, 2]], FU[:, [2, 3]]]); return csg.connected_components(sp.coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), (n, n)), directed=False)[1]
def tri(q): return np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]])
def rasterizar(uv, T, S, attrs=None):
    """desenha os triangulos (uv 0..1, v para cima) num quadro SxS; devolve mascara e atributos interpolados"""
    m = np.zeros((S, S), bool); A = None if attrs is None else np.zeros((S, S, attrs.shape[1]), np.float32); P = np.stack([uv[:, 0] * S, (1 - uv[:, 1]) * S], 1) - .5
    for k, t in enumerate(T):
        p = P[t[:3]] if attrs is None else P[t[:3]]
        x0, y0 = np.floor(p.min(0)).astype(int); x1, y1 = np.ceil(p.max(0)).astype(int) + 1; x0, y0 = max(0, x0), max(0, y0); x1, y1 = min(S, x1), min(S, y1)
        if x1 <= x0 or y1 <= y0: continue
        X, Y = np.meshgrid(np.arange(x0, x1), np.arange(y0, y1)); a, b, c = p; d = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])
        if abs(d) < 1e-9: continue
        w1 = ((X - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (Y - a[1])) / d; w2 = ((b[0] - a[0]) * (Y - a[1]) - (X - a[0]) * (b[1] - a[1])) / d; w0 = 1 - w1 - w2
        i = (w0 >= -.02) & (w1 >= -.02) & (w2 >= -.02); m[y0:y1, x0:x1] |= i
        if A is not None:
            v = w0[..., None] * attrs[t[3]] + w1[..., None] * attrs[t[4]] + w2[..., None] * attrs[t[5]]; A[y0:y1, x0:x1][i] = v[i]
    return m, A
def empacotar(tam, S, folga):
    """retangulos livres (melhor encaixe): tam = [(l, a)] com escala 1; acha a maior escala que cabe em SxS"""
    ordem = sorted(range(len(tam)), key=lambda i: -max(tam[i]) - .1 * min(tam[i]))
    def tenta(k):
        livres = [(0., 0., float(S), float(S))]; pos = {}
        for i in ordem:
            w, h = tam[i][0] * k + folga * 2, tam[i][1] * k + folga * 2; melhor = None
            for (x, y, W, H) in livres:
                if W >= w and H >= h:
                    n = (min(W - w, H - h), max(W - w, H - h))
                    if melhor is None or n < melhor[0]: melhor = (n, x, y)
            if melhor is None: return None
            _, x, y = melhor; pos[i] = (x, y); novos = []
            for (a, b, W, H) in livres:
                if x >= a + W or x + w <= a or y >= b + H or y + h <= b: novos.append((a, b, W, H)); continue
                if x > a: novos.append((a, b, x - a, H))
                if x + w < a + W: novos.append((x + w, b, a + W - x - w, H))
                if y > b: novos.append((a, b, W, y - b))
                if y + h < b + H: novos.append((a, y + h, W, b + H - y - h))
            livres = [r for j, r in enumerate(novos) if r[2] > 4 and r[3] > 4 and not any(j != q and t[0] <= r[0] and t[1] <= r[1] and t[0] + t[2] >= r[0] + r[2] and t[1] + t[3] >= r[1] + r[3] and (t != r or q < j) for q, t in enumerate(novos))]
        return pos
    bom = None
    for k in np.geomspace(6., .1, 160):
        bom = tenta(k)
        if bom: return k, bom
def repacotar(p, S, folga=6, peso=None, fixo=None, giro=True, grupos=None):
    """p: peca (F, FU, UV). Muda UV/FU da peca e devolve as copias [(origem u0,v0,u1,v1, destino x,y, escala px por uv, girado, mascara)]"""
    n = len(p['UV']); il = ilhas(p['FU'], n)[p['FU'][:, 0]] if grupos is None else grupos; ids = np.unique(il); caixas = []
    for i in ids:
        uv = p['UV'][np.unique(p['FU'][il == i])]; a, b = uv.min(0), uv.max(0); k = 1. if peso is None else peso(i, p, il == i); caixas.append((a, b, k))
    tam = [];
    for a, b, k in caixas:
        w, h = (b - a) * 1024 * k; g = giro and w > h * 1.15; tam.append((h, w, True) if g else (w, h, False))
    if fixo: e, pos = fixo
    else: e, pos = empacotar([(w, h) for w, h, _ in tam], S, folga)
    nUV, nFU, cop = [], np.zeros_like(p['FU']), []; base = 0
    for j, i in enumerate(ids):
        a, b, k = caixas[j]; esc = 1024 * k * e; x, y = pos[j]; x += folga; y += folga; f = il == i; u, inv = np.unique(p['FU'][f], return_inverse=True); uv = (p['UV'][u] - a) * esc
        w, h = (b - a) * esc
        if tam[j][2]: q = np.stack([x + uv[:, 1], S - (y + uv[:, 0])], 1)   # gira 90 graus
        else: q = np.stack([x + uv[:, 0], S - (y + h - uv[:, 1])], 1)
        nUV.append(q / S); nFU[f] = inv.reshape(-1, 4) + base; base += len(u); cop.append((a, b, x, y, esc, tam[j][2]))
    p['UV'] = np.concatenate(nUV); p['FU'] = nFU; p['atlas'] = dict(S=S, copias=cop, escala=e); return p
def girar_normal(n):  # normal map girado 90 graus: os eixos u,v da textura giram junto
    r = n.copy(); return r
def copiar(p, img, S=None, ordem=3, fundo=None, normal=False, folga=6):
    """monta a imagem nova (SxSxC) a partir da original usando as copias do atlas"""
    at = p['atlas']; S0 = at['S']; S = S or S0; r = S / S0; H, W = img.shape[:2]; C = img.shape[2]; o = np.zeros((S, S, C), np.float32); cheio = np.zeros((S, S), bool)
    for a, b, x, y, esc, g in at['copias']:
        w, h = (b - a) * esc; F = folga
        X0, Y0 = int(np.floor((x - F) * r)), int(np.floor((y - F) * r)); X1, Y1 = int(np.ceil((x + (h if g else w) + F) * r)), int(np.ceil((y + (w if g else h) + F) * r)); X0, Y0 = max(0, X0), max(0, Y0); X1, Y1 = min(S, X1), min(S, Y1)
        px, py = np.meshgrid((np.arange(X0, X1) + .5) / r - x, (np.arange(Y0, Y1) + .5) / r - y)
        if g: u, v = a[0] + py / esc, a[1] + px / esc
        else: u, v = a[0] + px / esc, a[1] + (h - py) / esc
        k = max(1., (W / esc) / r * .5); src = img if k <= 1.01 else np.stack([nd.gaussian_filter(img[..., c], k * .6) for c in range(C)], 2)
        co = [np.clip((1 - v) * H - .5, 0, H - 1), np.clip(u * W - .5, 0, W - 1)]
        q = np.stack([nd.map_coordinates(src[..., c], co, order=ordem, mode='nearest') for c in range(C)], 2)
        if normal and g: # giro de 90: du_novo = dv_velho, dv_novo = -du_velho
            nx, ny = q[..., 0] * 2 - 1, q[..., 1] * 2 - 1; q[..., 0], q[..., 1] = (ny * .5 + .5), (-nx * .5 + .5)
        o[Y0:Y1, X0:X1] = q; cheio[Y0:Y1, X0:X1] = True
    return o, cheio
def espalhar(img, m, borda=24):
    """fora da mascara repete a cor da borda mais perto (as mipmaps nao puxam cor errada) e depois vira a cor media"""
    d, (iy, ix) = nd.distance_transform_edt(~m, return_indices=True); o = img[iy, ix]; med = img[m].mean(0); k = np.clip((d - borda) / borda, 0, 1)[..., None]; return o * (1 - k) + med * k
def salvar(p, a, q=88, lin=True, alfa=False):
    a = np.array(a, np.float32); a[..., :3] = SRGB(np.clip(a[..., :3], 0, 1)) if lin else np.clip(a[..., :3], 0, 1); im = Image.fromarray((np.clip(a[..., :4 if alfa else 3], 0, 1) * 255 + .5).astype(np.uint8)); im.save(p, quality=q, method=6)
def normal_de_altura(h, forca):
    gx = nd.sobel(h, 1, mode='nearest') / 8; gy = nd.sobel(h, 0, mode='nearest') / 8; n = np.stack([-gx * forca, gy * forca, np.ones_like(h)], 2); return n / np.linalg.norm(n, axis=2, keepdims=True)
