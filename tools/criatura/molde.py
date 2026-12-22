# O Ouvinte novo: parte do corpo humano livre (MakeHuman, CC0), bem magro, e estica cada osso ate as medidas da criatura.
# Os ossos da criatura continuam com os mesmos nomes e posicoes do jogo (quadril, tronco, peito, pescoco, cabeca, mandibula, coxa, canela, ombro, ante, f1, f2...).
import sys, os, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'pessoa'))
import mh, corpo1, numpy as np
N = lambda v: np.asarray(v, float) / np.linalg.norm(v)
suave = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((np.asarray(x, float) - a) / (b - a), 0, 1))
def quadro(d, z):  # -Y = direcao do osso, Z = o lado para onde ele dobra
    Y = -N(d); Z = np.asarray(z, float); Z = N(Z - Y * np.dot(Z, Y)); return np.stack([np.cross(Y, Z), Y, Z], 1)
def quat(R):
    t = np.trace(R)
    if t > 0: s = np.sqrt(t + 1) * 2; q = [(R[2, 1] - R[1, 2]) / s, (R[0, 2] - R[2, 0]) / s, (R[1, 0] - R[0, 1]) / s, s / 4]
    else:
        i = int(np.argmax(np.diag(R))); j, k = (i + 1) % 3, (i + 2) % 3; s = np.sqrt(1 + R[i, i] - R[j, j] - R[k, k]) * 2; q = [0] * 4; q[i] = s / 4; q[j] = (R[j, i] + R[i, j]) / s; q[k] = (R[k, i] + R[i, k]) / s; q[3] = (R[k, j] - R[j, k]) / s
    return [round(float(x), 6) for x in q]
LADO = {'E': ('r-', -1), 'D': ('l-', 1)}   # E = -x (direita dela), D = +x
# medidas da criatura (metros)
QUADRIL, OMBRO, PESC, CAB = np.array([0, 1.3, 0]), np.array([.25, .86, 0]), np.array([0, .95, .02]), np.array([0, .30, .13])
COXA, CANELA, BRACO, ANTE = .68, .66, .82, .86
GCAB, GMAO, GPE = 1.40, 1.30, 1.42
FAL = [(.108, .088, .070), (.122, .100, .078), (.116, .094, .074), (.092, .072, .062)]   # falanges: indicador, medio, anelar, mindinho
FORMA = [  # receita do corpo: (alvo, quanto)
    ('macrodetails/caucasian-male-old', .55), ('macrodetails/caucasian-male-young', .45),
    ('macrodetails/universal-male-old-minmuscle-minweight', .62), ('macrodetails/universal-male-young-minmuscle-minweight', .50)]
def dois(n, k): return [('%s-%s' % (l, n) if '/' not in n else n.replace('/', '/%s-' % l), k) for l in 'lr']
ROSTO = [('head/head-fat-decr', 1.2), ('head/head-age-incr', .7), ('head/head-back-scale-depth-incr', .8), ('forehead/forehead-temple-decr', 1.6), ('forehead/forehead-scale-vert-incr', .5),
    *dois('cheek/cheek-volume-decr', 1.5), *dois('cheek/cheek-inner-decr', 1.3), *dois('cheek/cheek-bones-incr', 1.0),
    ('nose/nose-scale-depth-decr', 1.9), ('nose/nose-volume-decr', 1.2), ('nose/nose-point-width-decr', 1.0), ('nose/nose-width1-decr', .8), ('nose/nose-width2-decr', .8), ('nose/nose-point-up', 1.1), ('nose/nose-trans-backward', .6),
    ('mouth/mouth-scale-horiz-incr', 2.2), ('mouth/mouth-lowerlip-volume-decr', 1.5), ('mouth/mouth-upperlip-volume-decr', 1.5), ('mouth/mouth-philtrum-volume-decr', 1.),
    ('expression/units/caucasian/eye-left-closure', 1.0), ('expression/units/caucasian/eye-right-closure', 1.0),
    ('neck/neck-scale-horiz-decr', .8), ('neck/neck-scale-depth-decr', .6), ('chin/chin-width-decr', .6)]
class Molde:
    def __init__(s, rosto=True, extra=()):
        s.b = b = mh.malha(mh.D + '/3dobjs/base.npz'); V = b['v'].copy(); s.faltou = []
        def soma(n, k):
            a = mh.alvo(n)
            if a is None: s.faltou.append(n); return
            V[a[0]] += a[1] * 1e-3 * k
        for n, k in FORMA: soma(n, k)
        P = V[np.unique(b['f'][b['g'] == 0])]; y0 = P[:, 1].min(); s.E = 1.75 / (P[:, 1].max() - y0); s.y0 = y0; s.G = lambda p: (np.asarray(p) - [0, y0, 0]) * s.E
        s.J0 = corpo1.juntas(b, s.G(V))      # juntas do corpo (antes do rosto: mexer no rosto nao muda o esqueleto)
        for n, k in list(ROSTO if rosto else ()) + list(extra): soma(n, k)
        s.V0 = s.G(V); s.pesos_mh(); s.esqueleto()
    # ---------- pesos do MakeHuman juntados nas partes que cada osso da criatura leva ----------
    def pesos_mh(s):
        w = json.load(open(mh.D + '/rigs/default_weights.mhw'))['weights']; sk = json.load(open(mh.D + '/rigs/default.mhskel'))['bones']; n = len(s.V0); s.sk = sk; W = {}
        def cadeia(b):
            o = [b]
            while sk[b]['parent']: b = sk[b]['parent']; o.append(b)
            return o
        def p(o, ii, ww, k=1.):
            if o not in W: W[o] = np.zeros(n)
            np.add.at(W[o], ii, ww * k)
        for nome, l in w.items():
            if not l: continue
            a = np.array(l, float); ii = a[:, 0].astype(int); ww = a[:, 1]; r = nome.split('.')[0]; L = {'R': 'E', 'L': 'D'}.get(nome[-1]) if '.' in nome else ''; c = [x.split('.')[0] for x in cadeia(nome)]
            if r in ('root', 'pelvis'): p('pelve', ii, ww)
            elif r in ('spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'breast', 'clavicle'): p(r if r[0] == 's' else 'spine01', ii, ww)
            elif r == 'shoulder01': p('spine01', ii, ww, .45); p('ombro' + L, ii, ww, .55)
            elif r.startswith('upperarm'): p('ombro' + L, ii, ww)
            elif r.startswith('lowerarm'): p('ante' + L, ii, ww)
            elif r == 'wrist' or r.startswith('metacarpal'): p('mao' + L, ii, ww)
            elif r.startswith('finger'): d, f = int(r[6]), int(r[8]); p('p%d%s' % (f, L) if d == 1 else 'f%d%s%d' % (f, L, d - 2), ii, ww)   # f<falange><lado><0 indicador..3 mindinho>
            elif r.startswith('upperleg'): p('coxa' + L, ii, ww)
            elif r.startswith('lowerleg'): p('canela' + L, ii, ww)
            elif r == 'foot': p('pe' + L, ii, ww)
            elif r.startswith('toe'): p('dpe' + L, ii, ww)
            elif r in ('neck01', 'neck02', 'neck03'): p(r, ii, ww)
            elif 'jaw' in c: p('mandibula', ii, ww)
            else: p('cabeca', ii, ww)
        t = sum(W.values()); W['pelve'] = W['pelve'] + (t < 1e-6); t = np.maximum(sum(W.values()), 1e-9); s.WM = {k: v / t for k, v in W.items()}
    # ---------- quadros dos ossos no corpo humano (R0, T0) e na criatura (mesma orientacao, posicao nova) ----------
    def esqueleto(s):
        J = s.J0; R, T0, T = {}, {}, {}; I = np.eye(3); s.R, s.T0, s.T = R, T0, T
        for L, (l, sg) in LADO.items():
            sh, el, ha = J[l + 'shoulder'], J[l + 'elbow'], J[l + 'hand']; Ro = quadro(el - sh, ha - el); Y = -N(ha - el); X = Ro[:, 0]; Rc = np.stack([X, Y, np.cross(X, Y)], 1)
            K = [J[l + 'finger-%d-1' % f] for f in (2, 3, 4, 5)]; d = N((K[1] + K[2]) / 2 - ha); lat = K[0] - K[3]   # do mindinho para o indicador
            dorso = np.cross(lat, d) * (1 if sg > 0 else -1); Rm = quadro(d, dorso)
            R['ombro' + L], R['ante' + L], R['mao' + L] = Ro, Rc, Rm; T0['ombro' + L], T0['ante' + L], T0['mao' + L] = sh, el, ha
            T['ombro' + L] = QUADRIL + OMBRO * [sg, 1, 1]; T['ante' + L] = T['ombro' + L] - Ro[:, 1] * BRACO; T['mao' + L] = T['ante' + L] - Rc[:, 1] * ANTE
            n = -Rm[:, 2]  # palma
            for k in range(4):
                q = [J[l + 'finger-%d-%d' % (k + 2, f)] for f in (1, 2, 3, 4)]; t = T['mao' + L] + (q[0] - ha) * GMAO
                for f in range(3): nm = 'f%d%s%d' % (f + 1, L, k); R[nm] = quadro(q[f + 1] - q[f], -n); T0[nm] = q[f]; T[nm] = t.copy(); t = t + N(q[f + 1] - q[f]) * FAL[k][f]
                T0['pt%s%d' % (L, k)] = q[3]; T['pt%s%d' % (L, k)] = t
            q = [J[l + 'finger-1-%d' % f] for f in (1, 2, 3, 4)]; t = T['mao' + L] + (q[0] - ha) * GMAO
            for f in range(3): nm = 'p%d%s' % (f + 1, L); R[nm] = quadro(q[f + 1] - q[f], -n); T0[nm] = q[f]; T[nm] = t.copy(); t = t + (q[f + 1] - q[f]) * (GMAO, GMAO * 1.25, GMAO * 1.25)[f]
            T0['pp' + L] = q[3]; T['pp' + L] = t
            h, k_, a = J[l + 'upper-leg'], J[l + 'knee'], J[l + 'ankle']; Rq = quadro(k_ - h, (0, 0, 1)); Y = -N(a - k_); X = N(Rq[:, 0] - Y * (Rq[:, 0] @ Y)); Rk = np.stack([X, Y, np.cross(X, Y)], 1)
            pe = np.mean([J[l + 'toe-%d-1' % i] for i in (2, 3)], 0) - a; ang = np.arctan2(pe[0], pe[2]); c, z = np.cos(ang), np.sin(ang); Rt = np.array([[c, 0, z], [0, 1, 0], [-z, 0, c]]); b = np.mean([J[l + 'toe-%d-1' % i] for i in (1, 2, 3)], 0)
            R['coxa' + L], R['canela' + L], R['pe' + L], R['dpe' + L] = Rq, Rk, Rt, Rt; T0['coxa' + L], T0['canela' + L], T0['pe' + L], T0['dpe' + L] = h, k_, a, b
            T['coxa' + L] = QUADRIL + [sg * .13, 0, 0]; T['canela' + L] = T['coxa' + L] - Rq[:, 1] * COXA; T['pe' + L] = T['canela' + L] - Rk[:, 1] * CANELA; T['dpe' + L] = T['pe' + L] + (b - a) * GPE
        h = (J['l-upper-leg'] + J['r-upper-leg']) / 2; s.uq = h[1]
        for n in ('quadril', 'tronco', 'peito'): R[n] = I; T0[n] = h; T[n] = QUADRIL.copy()
        s.upesc = 1.47; R['pescoco'] = I; T0['pescoco'] = np.array([0, s.upesc, .02]); T['pescoco'] = QUADRIL + PESC; R['cabeca'] = I; T0['cabeca'] = J['head']; T['cabeca'] = T['pescoco'] + CAB
        jj = s.V0[s.sk_junta('jaw')].mean(0); R['mandibula'] = I; T0['mandibula'] = jj * [0, 1, 1]; T['mandibula'] = T['cabeca'] + (T0['mandibula'] - T0['cabeca']) * GCAB
    def sk_junta(s, nome):
        sk = json.load(open(mh.D + '/rigs/default.mhskel')); return sk['joints'][sk['bones'][nome]['head']]
    # ---------- a deformacao ----------
    def tronco(s, P, W):  # tronco, pescoco e cabeca: seccoes horizontais que escorregam por uma coluna nova (corcunda, barriga funda)
        I = lambda u, x, y: np.interp(u, x, y)
        from scipy.interpolate import PchipInterpolator as Pc
        u = P[:, 1]; q = s.uq
        us = [q - .30, q - .08, q, q + .06, q + .16, q + .27, q + .37, q + .475, s.upesc, 1.60]
        Y = Pc(us, [-.40, -.115, 0, .10, .30, .50, .67, .86, .95, 1.25], extrapolate=True)(u)
        zc = Pc(us, [-.004, -.004, -.004, .004, .004, .012, .010, .008, .012, .041], extrapolate=True)(u)
        zt = Pc(us, [0, 0, 0, -.005, -.02, -.055, -.07, -.03, .02, .15], extrapolate=True)(u)
        gx = Pc(us, [1.15, 1.13, 1.12, 1.12, 1.16, 1.24, 1.28, 1.345, 1.24, 1.12], extrapolate=True)(u); gz = Pc(us, [1.25, 1.25, 1.22, 1.16, 1.18, 1.46, 1.52, 1.42, 1.25, 1.12], extrapolate=True)(u)
        A = np.stack([P[:, 0] * gx, QUADRIL[1] + Y, (P[:, 2] - zc) * gz + zt], 1)
        B = (P - s.T0['cabeca']) * GCAB + s.T['cabeca']
        k = W[:, None]; return A * (1 - k) + B * k
    @staticmethod
    def estica(d, L, T, g0, g1, meio=(.16, .34, .66, .84)):  # ao longo do osso: perto das juntas mantem a forma; o miolo estica
        t = np.linspace(0, 1, 600); a, b, c, e = meio; bmp = suave(a, b, t) * (1 - suave(c, e, t)); base = g0 + (g1 - g0) * t; A = (T / L - base.mean()) / bmp.mean(); f = np.concatenate([[0], np.cumsum((base + A * bmp)[:-1] + np.diff(base + A * bmp) / 2) / 599]); f *= T / L / f[-1]
        x = d / L; return np.where(x < 0, d * g0, np.where(x > 1, T + (d - L) * g1, np.interp(x, t, f) * L)), np.clip(x, 0, 1)
    def osso(s, P, nome, L, T, g0, g1, fino=0., torce=None):
        R = s.R[nome]; q = (P - s.T0[nome]) @ R; d, x = s.estica(-q[:, 1], L, T, g0, g1); g = (g0 + (g1 - g0) * x) * (1 - fino * suave(.1, .4, x) * (1 - suave(.6, .92, x)))
        return s.T[nome] + np.stack([q[:, 0] * g, -d, q[:, 2] * g], 1) @ R.T
    def deforma(s, P=None):
        P = s.V0 if P is None else P; W = s.WM; n = len(P); o = np.zeros_like(P); cab = np.zeros(n)
        for k, f in (('neck02', .30), ('neck03', .80), ('cabeca', 1), ('mandibula', 1)): cab += W.get(k, 0) * f
        eixo = sum(W[k] for k in ('pelve', 'spine05', 'spine04', 'spine03', 'spine02', 'spine01', 'neck01', 'neck02', 'neck03', 'cabeca', 'mandibula') if k in W)
        o += eixo[:, None] * s.tronco(P, np.clip(cab / np.maximum(eixo, 1e-6), 0, 1)); D = lambda a, b: float(np.linalg.norm(s.T0[a] - s.T0[b]))
        for L in 'ED':
            def soma(nome, X): o[:] += W[nome][:, None] * X
            soma('ombro' + L, s.osso(P, 'ombro' + L, D('ombro' + L, 'ante' + L), BRACO, 1.36, 1.26, .16)); soma('ante' + L, s.osso(P, 'ante' + L, D('ante' + L, 'mao' + L), ANTE, 1.26, 1.20, .06))
            soma('mao' + L, (P - s.T0['mao' + L]) * GMAO + s.T['mao' + L])
            for k in range(4):
                pts = ['f%d%s%d' % (f, L, k) for f in (1, 2, 3)] + ['pt%s%d' % (L, k)]
                for f in range(3): g = (1.12, 1.06, 1.0, .95); soma(pts[f], s.osso(P, pts[f], D(pts[f], pts[f + 1]), FAL[k][f], g[f], g[f + 1], .14))
            pts = ['p1' + L, 'p2' + L, 'p3' + L, 'pp' + L]
            for f in range(3): soma(pts[f], s.osso(P, pts[f], D(pts[f], pts[f + 1]), float(np.linalg.norm(s.T[pts[f]] - s.T[pts[f + 1]])), 1.2 - f * .06, 1.14 - f * .06, .08))
            soma('coxa' + L, s.osso(P, 'coxa' + L, D('coxa' + L, 'canela' + L), COXA, 1.25, 1.42, .10)); soma('canela' + L, s.osso(P, 'canela' + L, D('canela' + L, 'pe' + L), CANELA, 1.42, 1.36, .06))
            soma('pe' + L, (P - s.T0['pe' + L]) * GPE + s.T['pe' + L]); q = (P - s.T0['dpe' + L]) @ s.R['dpe' + L]; q = q * [1.36, 1.3, 1.0]; q[:, 2] = np.where(q[:, 2] > 0, q[:, 2] * 1.95, q[:, 2] * GPE); soma('dpe' + L, q @ s.R['dpe' + L].T + s.T['dpe' + L])
        return o
if __name__ == '__main__':
    m = Molde(rosto="--semrosto" not in sys.argv); print('faltou', m.faltou); V = m.deforma(); F = m.b['f'][m.b['g'] == 0]; iv, F2 = np.unique(F, return_inverse=True); print('altura', V[iv].min(0).round(3), V[iv].max(0).round(3)); np.savez(sys.argv[1], corpo_V=V[iv], corpo_F=F2.reshape(-1, 4))
