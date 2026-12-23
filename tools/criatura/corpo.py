# relevo do corpo: pele colada nos ossos. Tudo e funcao da posicao (espaco da criatura, metros), medido nas articulacoes do molde.
import numpy as np, mh
from molde import suave, N as uni
from scipy.interpolate import PchipInterpolator as Pc
from scipy.spatial import cKDTree
g2 = lambda d, w: np.exp(-(d / w) ** 2)
def alisa(m, M, V):
    """L0: some com mamilos, umbigo, virilha e nadegas do corpo humano (a criatura e lisa ali)"""
    c = m.b['g'] == 0; F, FU, UV = m.b['f'][c], m.b['fuv'][c], m.b['uv']; vu = {}; [vu.setdefault(int(a), int(b)) for a, b in zip(F.ravel(), FU.ravel())]; ids = np.array(list(vu)); q = UV[[vu[i] for i in ids.tolist()]]
    for u, v, k in ((.325, .698, 8), (.435, .698, 8), (.380, .565, 7)): i = int(ids[np.argmin(np.hypot(q[:, 0] - u, q[:, 1] - v))]); V = M.membrana(V, set().union(*M.aneis(i, k)))
    x, y, z = V.T; t = m.WM['pelve'] + m.WM['coxaE'] + m.WM['coxaD'] + m.WM['spine05'] > .5; f = t & (np.abs(x) < .060) & (y > 1.14) & (y < 1.37); V = M.membrana(V, np.where(f)[0].tolist(), 1)
    # bacia seca: nadegas e coxas murchas
    x, y, z = V.T; w = (m.WM['pelve'] + m.WM['coxaE'] + m.WM['coxaD']).clip(0, 1); V = V.copy()
    for s in (1, -1): V[:, 2] += w * np.exp(-((x - s * .085) / .075) ** 2 - ((y - 1.235) / .10) ** 2) * suave(.02, -.05, z) * .034; V[:, 0] -= s * w * np.exp(-((x - s * .19) / .05) ** 2 - ((y - 1.33) / .10) ** 2) * .016
    V[:, 2] -= w * np.exp(-(x / .10) ** 2 - ((y - 1.30) / .09) ** 2) * suave(.03, .10, z) * .030; return V
class Relevo:
    def __init__(s, m): s.m = m
    def cil(s, P, nome, L):  # (t ao longo do osso, angulo em volta: 0 = lado para onde dobra, raio)
        q = (P - s.m.T[nome]) @ s.m.R[nome]; return -q[:, 1] / L, np.arctan2(q[:, 0], q[:, 2]), np.hypot(q[:, 0], q[:, 2]), q
    @staticmethod
    def dif(a, b): return (a - b + np.pi) % (2 * np.pi) - np.pi
    def linha(s, P, pts, passo=.004):  # distancia (3D) ate uma linha que passa por esses pontos; e a posicao 0..1 nela
        pts = np.asarray(pts, float); d = np.r_[0, np.cumsum(np.linalg.norm(np.diff(pts, axis=0), axis=1))]; n = max(4, int(d[-1] / passo)); t = np.linspace(0, d[-1], n); L = np.stack([Pc(d, pts[:, k])(t) if len(pts) > 2 else np.interp(t, d, pts[:, k]) for k in range(3)], 1); a, i = cKDTree(L).query(P, distance_upper_bound=.09); a = np.where(np.isfinite(a), a, .09); return a, np.where(i < n, i, 0) / (n - 1)
    def cola(s, P, N, pts2, lado):  # pontos (x, y) -> pele da frente (lado=1) ou das costas (-1)
        k = np.where((N[:, 2] * lado > .15) & (P[:, 1] > 1.1) & (P[:, 1] < 2.45) & (np.abs(P[:, 0]) < .33) & s.tr)[0]; t = cKDTree(P[k][:, :2]); o = []
        for p in pts2: d, i = t.query(p, 6); w = 1 / (d + 1e-4); o.append([p[0], p[1], (P[k][i][:, 2] * w).sum() / w.sum()])
        return o
    def tronco(s, P, N, W):
        x, y, z = P.T; ax = np.abs(x); tr = sum(W[k] for k in ('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01')) + .55 * W['neck01']; tr = np.clip(tr, 0, 1); s.tr = tr > .4; h = np.zeros(len(P)); om = W['ombroE'] + W['ombroD']; co = W['coxaE'] + W['coxaD']
        zc = Pc([1.0, 1.26, 1.32, 1.44, 1.56, 1.62, 1.68, 1.74, 1.80, 1.86, 1.92, 1.98, 2.04, 2.10, 2.16, 2.22, 2.4], [.05, .05, .047, .023, .022, .018, .008, 0, -.012, -.028, -.035, -.04, -.04, -.032, -.018, .004, .02])(np.clip(y, 1.0, 2.4)); al = np.degrees(np.arctan2(ax, z - zc))
        A = [0, 12, 25, 40, 60, 90, 120, 150, 180]; de = Pc(A, [-.072, -.084, -.112, -.134, -.125, -.092, -.052, -.016, 0])(al); mar = Pc(A, [1.805, 1.785, 1.735, 1.675, 1.625, 1.590, 1.600, 1.632, 1.655])(al)
        # costelas: a pele e sugada entre elas
        ES = .0475; p = (y - de - 2.172) / ES; d = np.abs(p - np.round(p)); vale = suave(.17, .46, d); dentro = suave(-.012, .012, y - mar) * (1 - suave(2.085, 2.150, y - .20 * np.maximum(ax - .06, 0)));
        amp = Pc(A, [.0010, .0032, .0058, .0088, .0105, .0105, .0085, .0060, .0008])(al) * (1 - .60 * suave(1.96, 2.06, y) * (1 - suave(80, 100, al))) * (1 + .22 * np.sin(np.round(p) * 2.7 + np.sign(x) * 1.1)); h -= tr * dentro * vale * amp * (1 - .55 * om.clip(0, 1)); h += tr * dentro * (1 - vale) * amp * .22
        h += tr * dentro * np.exp(-((al - 21) / 5.5) ** 2) * g2(d, .26) * .0042 * (y > 1.80)                                         # contas onde a costela encontra o esterno
        h += tr * g2(y - mar - .004, .011) * Pc(A, [.002, .006, .009, .010, .009, .005, .002, 0, 0])(al)                              # beirada de baixo das costelas
        # barriga chupada
        b = suave(1.33, 1.47, y) * suave(.004, -.070, y - mar); h -= tr * b * Pc(A, [.040, .040, .038, .033, .024, .014, .006, .001, 0])(al); h -= tr * b * g2(ax, .008) * .003 * (al < 40)
        # espinha
        for k in range(18):
            yk = 2.262 - .0505 * k; B = np.interp(k, [0, 3, 8, 12, 17], [.017, .013, .0165, .0145, .008]); h += tr * (al > 120) * g2(x, .0125) * g2(y - yk, .0145) * B
        c = tr * (al > 100) * suave(1.30, 1.40, y); h += c * g2(x, .012) * .004; h -= c * g2(ax - .036, .0145) * .0125; h += c * g2(ax - .066, .014) * .0035 * (1 - suave(1.75, 1.9, y))
        # omoplata alada, clavicula, bacia
        for sg in (1, -1):
            lado = suave(-.004, .010, x * sg)
            d, t = s.linha(P, s.cola(P, N, [(sg * .078, 2.150), (sg * .070, 2.085), (sg * .078, 1.99), (sg * .100, 1.895), (sg * .118, 1.872)], -1)); h += lado * tr * g2(d, .0125) * .0185 * suave(0, .12, t); dentro_ = (x * sg - np.interp(y, [1.88, 1.99, 2.085, 2.15], [.104, .080, .071, .078])); h -= lado * tr * (al > 90) * g2(dentro_ + .022, .016) * suave(1.86, 1.93, y) * (1 - suave(2.12, 2.18, y)) * .007
            h += lado * (al > 90) * suave(.0, .02, dentro_) * suave(1.885, 1.95, y) * (1 - suave(2.10, 2.17, y)) * (1 - suave(.17, .21, ax)) * .0060
            d, t = s.linha(P, s.cola(P, N, [(sg * .074, 2.092), (sg * .125, 2.128), (sg * .180, 2.175), (sg * .222, 2.212)], -1)); h += lado * g2(d, .0115) * .0135; h -= lado * (al > 80) * np.exp(-((ax - .135) / .035) ** 2 - ((y - 2.172) / .020) ** 2) * .010 - lado * 0
            d, t = s.linha(P, s.cola(P, N, [(sg * .020, 2.168), (sg * .060, 2.172), (sg * .110, 2.190), (sg * .165, 2.208), (sg * .215, 2.222)], 1)); h += lado * g2(d, .0100) * .0150
            h -= lado * (1 - suave(80, 110, al)) * np.exp(-((ax - .092) / .042) ** 2 - ((y - 2.222) / .020) ** 2) * .021; h -= lado * (al < 90) * np.exp(-((ax - .135) / .035) ** 2 - ((y - 2.142) / .024) ** 2) * .011
            f = s.cola(P, N, [(sg * .118, 1.420), (sg * .146, 1.462)], 1); c = s.cola(P, N, [(sg * .120, 1.490), (sg * .050, 1.446)], -1); lat = P[(np.abs(y - 1.497) < .012) & (x * sg > .10) & s.tr]; q = lat[np.argmax(lat[:, 0] * sg)] if len(lat) else np.array([sg * .17, 1.497, .02]); d, t = s.linha(P, f + [[q[0], 1.500, q[2]]] + c)
            h += lado * tr * g2(d, .0200) * .0150 * (1 - .4 * suave(.6, 1, t)); h -= lado * (al < 75) * np.exp(-((ax - .085) / .036) ** 2 - ((y - 1.400) / .055) ** 2) * .016; h -= lado * np.exp(-((y - 1.395) / .050) ** 2) * suave(50, 80, al) * (1 - suave(125, 155, al)) * .017
            h += lado * np.exp(-(((x - sg * .185) / .03) ** 2 + ((y - 1.265) / .040) ** 2 + ((z - .02) / .035) ** 2)) * .014                 # cabeca do femur
        h += tr * (al < 30) * g2(ax, .016) * suave(1.80, 1.86, y) * (1 - suave(2.10, 2.16, y)) * .0030; h -= tr * (al < 40) * np.exp(-(x / .012) ** 2 - ((y - 2.185) / .016) ** 2) * .012; return h
    def pescoco(s, P, N, W):
        T = s.m.T; a, b = T['pescoco'] + [0, -.02, -.01], T['cabeca'] + [0, -.045, -.035]; e = uni(b - a); L = np.linalg.norm(b - a); q = P - a; t = q @ e / L; f = np.cross([1., 0, 0], e); w = (W['neck01'] + W['neck02'] + W['neck03'] + .35 * W['cabeca'] + .3 * W['spine01']).clip(0, 1); px, pz = q[:, 0], q @ f; pz = pz if (f[2] > 0) else -pz; r = np.hypot(px, pz); th = np.abs(np.arctan2(px, pz)); h = np.zeros(len(P))
        k = w * suave(-.10, .10, t) * (1 - suave(.92, 1.12, t)); tc = np.interp(t, [0, .5, 1], [.35, .95, 1.55]); h += k * g2(r * (th - tc), .0095) * .0120; h -= k * g2(r * (th - tc + .42), .010) * .0075; h -= k * g2(r * (th - tc - .48), .013) * .0070      # esternocleido e os buracos dos lados
        for c, am, la in ((.17, .0045, .0042), (2.25, .005, .008)): h += k * g2(r * (th - c), la) * am
        h += k * np.exp(-((t - .56) / .10) ** 2) * g2(r * th, .013) * .0095                                                         # gogo
        for j in range(5): h += k * g2(r * (np.pi - th), .0125) * g2((t - (.02 + j * .19)) * L, .0145) * (.0135 - j * .0015)
        for j in range(9): h -= k * (th < .5) * g2(r * th, .010) * g2((t - (.10 + j * .042)) * L, .0032) * .0012                        # aneis da traqueia
        return h
    def braco(s, P, N, W, L):
        T, h = s.m.T, np.zeros(len(P)); g = 1 if L == 'D' else -1; B, A = .82, .86; dif = s.dif
        t, a, r, _ = s.cil(P, 'ombro' + L, B); w = W['ombro' + L]; k = w * suave(.10, .28, t) * (1 - suave(.86, .97, t)); h -= w * np.sin(np.clip((t - .06) / .86, 0, 1) * np.pi) * .0045; tz = .10 * np.sin(t * 9 + g); h += k * g2(r * dif(a, tz), .0125) * np.sin(np.clip((t - .15) / .75, 0, 1) * np.pi) * .0125; h += k * g2(r * dif(a, np.pi + tz), .0130) * np.sin(np.clip((t - .12) / .8, 0, 1) * np.pi) * .0095; h += k * g2(r * dif(a, .62 * g), .0050) * suave(.45, .62, t) * .0050
        for c in (1.35, -1.35, 2.25, -2.25): h -= k * g2(r * dif(a, c + .8 * tz), .0088) * (.0078 if abs(c) < 2 else .0045)
        h -= w * suave(.02, .15, t) * (1 - suave(.25, .45, t)) * np.exp(-(dif(a, g * np.pi / 2) / .8) ** 2) * .008                         # deltoide seco
        u, b, q, Q = s.cil(P, 'ante' + L, A); wa = W['ante' + L]; ju = (w + wa).clip(0, 1); y = Q[:, 1]
        h += ju * np.exp(-((y - .004) / .026) ** 2) * g2(q * dif(b, np.pi), .017) * .0190; h -= ju * np.exp(-((y - .012) / .034) ** 2) * (g2(q * (np.abs(dif(b, np.pi)) - 1.05), .010) * .0075)
        for c in (np.pi / 2, -np.pi / 2): h += ju * np.exp(-((y - .010) / .022) ** 2) * g2(q * dif(b, c), .016) * .0105
        k = wa * suave(.03, .12, u) * (1 - suave(.90, .985, u)); mg = 1 if L == 'E' else -1; h -= k * np.sin(np.clip((u - .05) / .9, 0, 1) * np.pi) * .0030; h += k * g2(q * dif(b, np.pi - .25 * mg), .0066) * .0098; h -= k * g2(q * dif(b, np.pi - .25 * mg + .62), .0078) * .0098; h -= k * g2(q * dif(b, np.pi - .25 * mg - .66), .0085) * .0098; h += k * suave(.42, .16, u) * g2(q * dif(b, 1.25 * mg), .013) * .0080; h += k * g2(q * dif(b, .95 * mg + .15 * np.sin(u * 8)), .0050) * .0050
        for c in (-.42, -.05, .34): h += k * suave(.30, .55, u) * g2(q * dif(b, c + .10 * np.sin(u * 11 + c * 7)), .0036) * .0046          # tendoes do lado de dentro
        h -= k * suave(.40, .62, u) * g2(q * np.abs(dif(b, 0)), .030) * .0025
        return h
    def mao(s, P, N, W, L):
        T, R = s.m.T, s.m.R; h = np.zeros(len(P)); wm = W['mao' + L]; wa = W['ante' + L]; w = (wm + wa).clip(0, 1); Rm, To = R['mao' + L], T['mao' + L]; q = (P - To) @ Rm; cima = suave(-.15, .35, N @ Rm[:, 2]); baixo = suave(.0, .5, -(N @ Rm[:, 2])); wf = sum(W['f1%s%d' % (L, k)] for k in range(4)); wt = (wm + wf + .6 * wa).clip(0, 1); K = []
        dorso = lambda p, f=.02: p + Rm[:, 2] * f
        for k in range(4):
            mc = T['f1%s%d' % (L, k)]; pts = [dorso(To + Rm @ [(1.5 - k) * -.0 , .10, 0]), dorso(To + (mc - To) * .10), dorso(To + (mc - To) * .55), dorso(mc)]; d, t = s.linha(P, pts, .003); K.append(mc); e = np.maximum(d ** 2 - 0, 0); ql = (P - To) @ Rm; al_ = np.clip(-ql[:, 1] / max(1e-3, -((mc - To) @ Rm)[1]), -1.2, 1.25); xl = ((mc - To) @ Rm)[0] * np.clip(al_, 0.04, 1.2); dx = ql[:, 0] - xl
            h += wt * cima * g2(dx, .0040) * suave(-1.1, -.2, al_) * (1 - suave(.94, 1.12, al_)) * .0052; h += wt * cima * np.exp(-((ql[:, 0] - ((mc - To) @ Rm)[0]) / .0088) ** 2 - ((ql[:, 1] - ((mc - To) @ Rm)[1]) / .0115) ** 2) * .0072
        for k in range(3): a, b = (K[k] - To) @ Rm, (K[k + 1] - To) @ Rm; c = (a + b) / 2; al_ = np.clip(-q[:, 1] / max(1e-3, -c[1]), 0, 1.3); h -= wt * cima * g2(q[:, 0] - c[0] * np.maximum(al_, .1), .0065) * suave(.18, .50, al_) * (1 - suave(.92, 1.10, al_)) * .0068
        for sg in (1, -1): p = To + Rm @ [sg * .024, .012, .006]; h += w * np.exp(-((P - p) ** 2).sum(1) / .0155 ** 2) * .0085                 # ossinhos do pulso
        for c in (-.010, .0, .010): ax_ = q[:, 0] - c * suave(-.02, .10, q[:, 1]) - c * .4; h += w * baixo * g2(ax_, .0034) * suave(-.03, .02, q[:, 1]) * (1 - suave(.13, .22, q[:, 1])) * .0055
        for k in range(4):  # nos dos dedos
            for f in (2, 3): nm = 'f%d%s%d' % (f, L, k); wk = (W[nm] + W['f%d%s%d' % (f - 1, L, k)]).clip(0, 1); u = (P - T[nm]) @ R[nm]; h += wk * np.exp(-(u[:, 1] / .0125) ** 2) * (.0021 + .0024 * suave(-.2, .6, N @ R[nm][:, 2])) * (1.1 if f == 2 else .85)
            for f, Lf in zip((1, 2, 3), (.108, .09, .07)): nm = 'f%d%s%d' % (f, L, k); u = -((P - T[nm]) @ R[nm])[:, 1] / Lf; h -= W[nm] * np.exp(-((u - .5) / .26) ** 2) * .0011
        for f in (2, 3): nm = 'p%d%s' % (f, L); u = (P - T[nm]) @ R[nm]; h += (W[nm] + W['p%d%s' % (f - 1, L)]).clip(0, 1) * np.exp(-(u[:, 1] / .013) ** 2) * .0026
        return h
    def perna(s, P, N, W, L):
        T, h, dif = s.m.T, np.zeros(len(P)), s.dif; C, K = .68, .66; t, a, r, _ = s.cil(P, 'coxa' + L, C); w = W['coxa' + L]; k = w * suave(.12, .3, t) * (1 - suave(.84, .97, t))
        h -= w * np.sin(np.clip((t - .10) / .82, 0, 1) * np.pi) * .0060; h += k * g2(r * dif(a, .08 * np.sin(t * 8)), .0160) * .0095; h += k * suave(.35, .60, t) * (g2(r * dif(a, .52), .0085) + g2(r * dif(a, -.52), .0085)) * .0060
        for c in (.95, -.95, 1.9, -1.9): h -= k * g2(r * dif(a, c), .0120) * (.0100 if abs(c) < 1 else .0070)
        for c in (np.pi - .75, np.pi + .75): h += w * suave(.45, .8, t) * g2(r * dif(a, c), .0085) * .0080 * (1 - suave(1.02, 1.08, t))
        u, b, q, Q = s.cil(P, 'canela' + L, K); wc = W['canela' + L]; ju = (w + wc).clip(0, 1); y = Q[:, 1]; rp = np.sqrt((q * dif(b, 0)) ** 2 + (y - .018) ** 2); h += ju * suave(-.1, .5, np.cos(b)) * np.exp(-(rp / .034) ** 2.4) * .0095; h -= ju * suave(-.1, .5, np.cos(b)) * g2(rp - .054, .016) * .0048
        for c in (np.pi / 2, -np.pi / 2): h += ju * np.exp(-((y - .012) / .032) ** 2) * g2(q * dif(b, c), .022) * .0095
        h -= ju * np.exp(-((y - .005) / .040) ** 2) * g2(q * dif(b, np.pi), .018) * .0120
        k = wc * suave(.06, .14, u) * (1 - suave(.86, .97, u)); h += k * g2(q * dif(b, .06), .0060) * .0105; h += k * suave(.55, .20, u) * (g2(q * dif(b, 2.35), .010) + g2(q * dif(b, -2.35), .010)) * .0085; h -= k * (g2(q * dif(b, 1.55), .010) + g2(q * dif(b, -1.55), .010)) * .0060; h -= k * g2(q * dif(b, .75), .012) * .0065; h -= k * g2(q * dif(b, -.70), .012) * .0065; h -= k * np.exp(-((u - .32) / .20) ** 2) * g2(q * dif(b, np.pi), .035) * .0130
        k = wc * suave(.55, .78, u); f = (k + W['pe' + L] * (y > -K - .02)).clip(0, 1); h += f * g2(q * dif(b, np.pi), .0070) * .0065; h -= f * suave(.6, .8, u) * (g2(q * dif(b, np.pi - .95), .0085) + g2(q * dif(b, np.pi + .95), .0085)) * .0075
        wp = (W['pe' + L] + W['canela' + L]).clip(0, 1); To, Rp = T['pe' + L], s.m.R['pe' + L]; o = (P - To) @ Rp
        for sg in (1, -1): h += wp * np.exp(-(((o[:, 0] - sg * .034) / .017) ** 2 + ((o[:, 1] - .002) / .019) ** 2 + ((o[:, 2] - .004) / .021) ** 2)) * .0105
        cima = suave(.0, .5, N[:, 1]); wd = (W['pe' + L] + W['dpe' + L]).clip(0, 1)
        for j in range(5): xj = (j - 2) * .0165 * (1 if L == 'D' else 1); al_ = np.clip((o[:, 2] - .035) / .17, 0, 1.4); h += wd * cima * g2(o[:, 0] - xj * (.35 + .85 * al_), .0040) * suave(.02, .2, al_) * (1 - suave(1.0, 1.35, al_)) * .0048
        for j in range(4): xj = (j - 1.5) * .0165; al_ = np.clip((o[:, 2] - .035) / .17, 0, 1.4); h -= wd * cima * g2(o[:, 0] - xj * (.35 + .85 * al_), .0055) * suave(.35, .6, al_) * (1 - suave(.95, 1.15, al_)) * .0050
        return h
    def murcha(s, P, N, W, ruido):  # dobrinhas de pele que sobrou: atravessadas, caindo para o lado de baixo
        h = np.zeros(len(P)); T, R = s.m.T, s.m.R
        for L in 'ED':
            for nm, C, fo in (('ombro', .82, 1.), ('ante', .86, .8), ('coxa', .68, .9), ('canela', .66, .9)):
                w = W[nm + L]; q = (P - T[nm + L]) @ R[nm + L]; t = -q[:, 1]; a = np.arctan2(q[:, 0], q[:, 2]); k = w * suave(.02, .10, t) * (1 - suave(C - .10, C - .02, t)); e = np.stack([np.cos(a) * 1.7 + 9 * ord(L), t * 62 + 2.2 * np.cos(a + 1) , np.sin(a) * 1.7], 1); n = ruido(e, 211); g = ruido(np.stack([np.cos(a) * 1.1, t * 9, np.sin(a) * 1.1 + ord(L)], 1), 213); h -= k * fo * (1 - np.abs(n)) ** 4 * suave(-.35, .45, g) * .0030; h += k * ruido(np.stack([np.cos(a) * 2.6, t * 7, np.sin(a) * 2.6 + 3 * ord(L)], 1), 217) * .0026
        return h
    def tudo(s, P, N, W):
        h = s.tronco(P, N, W) + s.pescoco(P, N, W)
        for L in 'ED': h += s.braco(P, N, W, L) + s.mao(P, N, W, L) + s.perna(P, N, W, L)
        return h
