// Linguagem do roteiro: cada ATO guarda trilhas dos lutadores, trocas de golpes, cameras, efeitos, sons, legendas e o
// ritmo do tempo. O roteiro e escrito em "tempo de acao"; a camera lenta converte para o tempo do filme.
import * as THREE from './lib/three.js';
import { Faixa } from './lutador.js';
import { GOLPES, POSES, espelhada, junta } from './golpes.js';
import { CURVAS, prende, mistura, degrau } from './rig.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const NOME = { n: 'breu', b: 'bronze', c1: 'breu', c2: 'breu' };

// ------------------------------------------------------------------ valor que muda com o tempo
export class Trilha {
  constructor(v0 = 0) { this.v0 = v0; this.k = []; }
  em(t, v, e = 'io') { this.k.push({ t, v, e }); this.ok = false; return this; }
  val(t) {
    const k = this.k; if (!k.length) return this.v0; if (!this.ok) { k.sort((a, b) => a.t - b.t); this.ok = true; }
    if (t < k[0].t) return Array.isArray(k[0].v) ? (this.zero ||= k[0].v.map(() => 0)) : this.v0; let i = k.length - 1; while (i > 0 && k[i].t > t) i--;
    if (i === k.length - 1) return k[i].v; const a = k[i], b = k[i + 1], s = CURVAS[b.e](prende((t - a.t) / (b.t - a.t), 0, 1));
    return Array.isArray(a.v) ? a.v.map((x, j) => mistura(x, b.v[j], s)) : mistura(a.v, b.v, s);
  }
}

// ------------------------------------------------------------------ como cada defesa ou pancada se comporta
const DEF = {
  bloqueio: { a: .11, rec: .20, livre: .22, tipo: 'bloq' }, bloqueioE: { a: .11, rec: .14, livre: .18, tipo: 'bloq' }, bloqueioD: { a: .11, rec: .14, livre: .18, tipo: 'bloq' }, bloqueioBaixo: { a: .11, rec: .14, livre: .20, tipo: 'bloq' },
  escudo: { a: .20, rec: .55, livre: .55, tipo: 'bloq' },
  esquivaE: { a: .12, rec: .06, livre: .14, tipo: 'esq' }, esquivaD: { a: .12, rec: .06, livre: .14, tipo: 'esq' }, abaixa: { a: .13, rec: 0, livre: .16, tipo: 'esq' }, reclina: { a: .16, rec: .10, livre: .40, tipo: 'esq' },
  recuo: { a: .14, rec: .95, livre: .24, tipo: 'esq' }, mortal: { a: .22, rec: 2.5, livre: .62, tipo: 'esq', arco: 1.25, dv: .74 }, pula: { a: .30, rec: .2, livre: .52, tipo: 'esq', arco: 1.25, dv: .86 },
  leva_alto: { a: 0, rec: .46, livre: .46, tipo: 'dor' }, leva_altoE: { a: 0, rec: .46, livre: .46, tipo: 'dor' }, leva_medio: { a: 0, rec: .55, livre: .52, tipo: 'dor' }, leva_baixo: { a: 0, rec: .30, livre: .50, tipo: 'dor' },
  cambaleia: { a: 0, rec: .8, livre: 1.1, tipo: 'dor' }, desliza: { a: 0, rec: 2.4, livre: .62, tipo: 'dor', dv: .55 }, capota: { a: 0, rec: 3.6, livre: .86, tipo: 'dor', arco: 1.3, dv: .72 },
  voa: { a: 0, rec: 5.5, livre: 1.2, tipo: 'dor', arco: 1.15, dv: .88 }, sobe: { a: 0, rec: .8, livre: 1.0, tipo: 'dor', arco: 3.0, dv: 1.05 }, nada: { a: 0, rec: 0, livre: .1, tipo: 'nada' },
};
// pernas soltas para quando a luta acontece no ar
const soltas = (m, i) => { const k = i % 2 ? 1 : -1, a = [.10, .34 + .08 * k, .22 * k + .08, 46, 14, 0], b = [.12, .26 - .08 * k, -.24 * k, 58, 14, 0], r = {}; if (m !== 'pL' && m !== 'jL') r.pL = a; if (m !== 'pR' && m !== 'jR') r.pR = b; return r; };
// pes presos num apoio pequeno: num chute, so a perna de base muda
const apoio = (P, m) => !m || !/^[pj][LR]$/.test(m) ? P : { [m[1] === 'L' ? 'pR' : 'pL']: [.02, 0, 0, 4, 26] };
const TOPO = { alto: ['cabeca', .02, .10], medio: ['peito', -.05, .13], gancho: ['cabeca', -.08, .08], baixo: ['canelaL', 0, .06] };

export class Ato {
  constructor(nome, cenario, o = {}) {
    Object.assign(this, { nome, cenario, titulo: o.titulo, sub: o.sub, fig: {}, eventos: [], sons: [], cams: [], ritmos: [], tr: {}, pulsos: [], leg: [], t: 0, giro: 0 });
    for (const q of ['n', 'b', ...(o.clones || [])]) this.fig[q] = new Faixa(NOME[q]);
    this.fig.n.op = this.fig.b; this.fig.b.op = this.fig.n; for (const q of o.clones || []) this.fig[q].op = this.fig.b;
    this.clones = o.clones || []; for (const q in this.fig) this.fig[q].todos = this.fig;
  }
  // ------------------------------------------------ poses, golpes e caminho
  spec(q, p, extra) { const s = typeof p === 'string' ? POSES[NOME[q]][p] : p; if (!s) throw new Error(`pose ${p} de ${q}?`); return extra ? junta(s, extra) : s; }
  espelha(s) { return espelhada(s); }
  corta(q, t) { const f = this.fig[q]; f.K = f.K.filter(k => k.t <= t + .012); return f; }
  pose(q, t, p, e = 'io', extra) { this.fig[q].chave(t, this.spec(q, p, extra), e); this.fig[q].livre = Math.max(this.fig[q].livre, t); return this; }
  golpe(q, t, nome, o = {}) {        // devolve o instante do contato
    const gp = GOLPES[NOME[q]][nome]; if (!gp) throw new Error(`golpe ${nome} de ${q}?`);
    const f = this.corta(q, t), v = o.v || 1, ate = o.ate ?? 9, ar = o.ar ?? this._ar;
    gp.k.forEach(([dt, sp, e], i) => { if (dt > ate) return; let s = sp; if (ar && !/^(voa|sobe|capota|mortal|mortalF|deita)$/.test(nome)) s = junta(s, soltas(gp.m, i)); if (this._pes && this._pes[q]) s = junta(s, apoio(this._pes[q], gp.m)); f.chave(t + dt / v, o.extra ? junta(s, o.extra) : s, e); });
    f.livre = t + Math.min(gp.dur, ate) / v; const c = t + (gp.h ?? gp.dur) / v; if (gp.h) f.batidas.push(c);
    if (gp.h && o.som !== false) this._somAtaque(q, nome, gp, t, c, v, o);
    return c;
  }
  _somAtaque(q, nome, gp, t, c, v, o) {
    if (gp.m === 'lam') { this.som(c - .10, 'corte', { vol: .5 * (o.vol ?? 1), tom: 1 + Math.sin(t * 7) * .12 }); this.eventos.push({ t: c - .14 / v, tipo: 'rastro', q, dur: .26 / v }); }
    else if (gp.m) this.som(c - .10, gp.dur > .8 ? 'vento_forte' : 'vento', { vol: .45 * (o.vol ?? 1), tom: q === 'b' ? .9 : 1.15 });
    if (gp.m && q === 'b' && gp.m !== 'cab') this.eventos.push({ t: c - .15 / v, tipo: 'rastro', q, m: gp.m, dur: .24 / v });
    if (gp.m && gp.m !== 'lam' && q !== 'b') this.eventos.push({ t: c - .15 / v, tipo: 'rastro', q, m: gp.m, dur: .24 / v });
  }
  poe(q, t, x, z, o = {}) {          // coloca num lugar (sem caminho)
    const f = this.fig[q]; f.passo(t, x, z, { e: 'segura', ...o }); f.pos = { x, z, y: o.y ?? 0 }; return this;
  }
  vai(q, t0, t1, x, z, o = {}) {     // anda de onde esta ate (x,z)
    const f = this.fig[q], p = f.pos; if (!o.segue && t0 > (f.R.at(-1)?.t ?? -9) + .01) f.passo(t0, p.x, p.z, { y: p.y, f: o.f0 ?? f.R.at(-1)?.f ?? 'op', e: 'lin', v: 0 });
    f.passo(t1, x, z, { e: o.e || 'io', y: o.y ?? p.y, arco: o.arco, f: o.f }); if (o.queda) f.R.at(-1).queda = true; f.pos = { x, z, y: o.y ?? p.y }; return this;
  }
  corre(q, t0, t1, x, z, o = {}) {   // corrida com passadas do tamanho certo
    const f = this.corta(q, t0), p = f.pos, d = Math.hypot(x - p.x, z - p.z), n = Math.max(2, Math.round(d / (o.passo ?? 1.25))), dt = (t1 - t0) / n, a = this.spec(q, 'corre1', o.extra), b = this.spec(q, 'corre2', o.extra);
    const E1 = espelhada(a), E2 = espelhada(b);
    for (let i = 0; i < n; i++) { const s = i % 2; f.chave(t0 + dt * (i + .35), s ? E1 : a, 'cr').K.at(-1).ciclo = 1; f.chave(t0 + dt * (i + .85), s ? E2 : b, 'cr').K.at(-1).ciclo = 1; this.som(t0 + dt * (i + .35), this.piso || 'passo', { vol: .30, tom: q === 'b' ? .85 : 1.15 }); this.eventos.push({ t: t0 + dt * (i + .35), tipo: 'pisada', q, pe: s ? 'R' : 'L', f: .5 }); }
    this.vai(q, t0, t1, x, z, { e: o.e || 'io', f: o.f || 'mov', f0: o.f || 'mov', ...o }); f.livre = t1; return t1;
  }
  // corre em circulo em volta de um ponto (angulos em graus, 0 = +x, 90 = +z)
  circula(q, t0, t1, c, r, a0, a1, o = {}) {
    const f = this.corta(q, t0), g = Math.PI / 180, L = Math.abs(a1 - a0) * g * (Array.isArray(r) ? (r[0] + r[1]) / 2 : r), n = Math.max(2, Math.round(L / (o.passo ?? 1.25))), dt = (t1 - t0) / n, a = this.spec(q, 'corre1', o.extra), b = this.spec(q, 'corre2', o.extra), E1 = espelhada(a), E2 = espelhada(b);
    for (let i = 0; i < n; i++) { const s = i % 2; f.chave(t0 + dt * (i + .35), s ? E1 : a, 'cr').K.at(-1).ciclo = 1; f.chave(t0 + dt * (i + .85), s ? E2 : b, 'cr').K.at(-1).ciclo = 1; this.som(t0 + dt * (i + .35), this.piso || 'passo', { vol: .3, tom: q === 'b' ? .85 : 1.15 }); this.ev(t0 + dt * (i + .35), 'pisada', { q, pe: s ? 'R' : 'L', f: .5 }); }
    const m = Math.max(3, Math.ceil(Math.abs(a1 - a0) / 24)), P = k => { const s = k / m, an = (a0 + (a1 - a0) * s) * g, R = Array.isArray(r) ? mistura(r[0], r[1], s) : r; return [c[0] + Math.cos(an) * R, c[1] + Math.sin(an) * R]; };
    const p0 = f.pos; if (t0 > (f.R.at(-1)?.t ?? -9) + .01) f.passo(t0, p0.x, p0.z, { y: p0.y, f: 'mov', e: 'lin', v: 1 }); for (let k = o.entra ? 1 : 0; k <= m; k++) { const [x, z] = P(k); f.passo(t0 + (t1 - t0) * k / m + (k || o.entra ? 0 : .01), x, z, { y: Array.isArray(o.y) ? mistura(o.y[0], o.y[1], k / m) : o.y ?? p0.y, f: 'mov', e: 'cr' }); f.pos = { x, z, y: Array.isArray(o.y) ? o.y[1] : o.y ?? p0.y }; } f.livre = t1; return t1;
  }
  // caminho livre pelo ar: [[t, x, y, z], ...], curva suave
  voo(q, pts, o = {}) { const f = this.fig[q], p = f.pos; if (!o.segue && pts[0][0] > (f.R.at(-1)?.t ?? -9) + .011) { f.passo(pts[0][0] - .01, p.x, p.z, { y: p.y, f: f.R.at(-1)?.f ?? 'op', e: 'lin', v: 0 }); f.R.at(-1).espera = true; } pts.forEach(([t, x, y, z, k], i) => f.passo(t, x, z, { y, f: k ?? o.f ?? 'mov', e: 'cr' })); const u = pts.at(-1); f.pos = { x: u[1], y: u[2], z: u[3] }; f.livre = Math.max(f.livre, u[0]); return this; }
  anda(q, t0, t1, x, z, o = {}) {    // caminhada com os pes plantados de verdade
    const f = this.corta(q, t0), p = f.pos, d = Math.hypot(x - p.x, z - p.z), n = Math.max(2, Math.round(d / (o.passo ?? .62))), dt = (t1 - t0) / n, L = d / n / 2, base = this.spec(q, o.pose || 'parado', o.extra);
    for (let i = 0; i <= n; i++) {
      const s = i % 2 ? 1 : -1, fim = i === 0 || i === n, l = fim ? 0 : L, bal = fim ? 0 : 1;
      const A = [.03, 0, s > 0 ? l : -l, s > 0 ? 0 : (fim ? 0 : 26), 8], B = [.03, 0, s > 0 ? -l : l, s > 0 ? (fim ? 0 : 26) : 0, 8];
      const e = { h: [0, (base.h?.[1] ?? 0) - .035 * bal, 0], hr: [(base.hr?.[0] ?? 0) + 2, -s * 7 * bal, 0], pL: A, pR: B };
      if (!o.bracos) Object.assign(e, { s: [(base.s?.[0] ?? 0), s * 9 * bal, 0], L: [.24, -.88, .10 - s * .26 * bal], R: [.24, -.88, .10 + s * .26 * bal] });
      f.chave(t0 + dt * i, junta(base, e), 'cr');
      if (i) { this.som(t0 + dt * i, o.som || this.piso || 'passo', { vol: .5, tom: 1 + (o.nota ? i * .06 : 0) }); this.eventos.push({ t: t0 + dt * i, tipo: 'pisada', q, pe: s > 0 ? 'L' : 'R', f: o.anel ?? .8 }); }
    }
    this.vai(q, t0, t1, x, z, { e: 'lin', f: o.f || 'mov', f0: o.f || 'mov' }); f.livre = t1; return t1;
  }

  // ------------------------------------------------ trocas de golpes: 'b.jab>bloqueioE  n.corte1>esquivaD!  ...'
  // sufixos: ! forte  !! arrasador  +0.3 espera antes  *0.2 camera lenta  @20 gira o eixo em graus  ^1.3 velocidade
  troca(t, texto, o = {}) {
    let ant = null, tc = t; const rit = o.ritmo || 1; const saida = []; const total = texto.trim().split(/\s+/).length; this._ar = o.ar; this._pes = o.pes;
    for (const tk of texto.trim().split(/\s+/)) {
      const m = tk.match(/^(\w+)\.(\w+)>(\w+)(.*)$/); if (!m) throw new Error('troca: ' + tk);
      const [, q, gn, rn, sf] = m, d = o.contra || (q === 'n' || q[0] === 'c' ? 'b' : (o.alvo || 'n')), gp = GOLPES[NOME[q]][gn], R = DEF[rn], fa = this.fig[q], fd = this.fig[d];
      if (!gp || !R) throw new Error('troca: ' + tk);
      const pega = (r, x) => { const k = sf.match(r); return k ? +k[1] : x; };
      const forte = /!!/.test(sf) ? 2 : /!/.test(sf) ? 1 : 0, espera = pega(/\+([\d.]+)/, 0), lento = pega(/\*([\d.]+)/, 0), gira = pega(/@(-?\d+)/, o.gira ?? 14), v = pega(/\^([\d.]+)/, rit);
      let ini = ant ? tc + (ant.q === q ? .12 : DEF[ant.rn].livre) / rit + espera : Math.max(t, fa.livre - .25) + espera;
      const h = gp.h / v; let c = ini + h;
      // posicoes no contato
      const pa = fa.pos, pd = fd.pos; let dx = pd.x - pa.x, dz = pd.z - pa.z; const D = Math.hypot(dx, dz) || 1; let an = Math.atan2(dx / D, dz / D) + gira * Math.PI / 180 * (o.sentido ?? 1);
      const ux = Math.sin(an), uz = Math.cos(an), alc = (gp.alc ?? 1.1) + (R.tipo === 'esq' && rn !== 'pula' ? .06 : 0) + (o.longe || 0);
      let cx = 0, cz = 0; const nk = saida.length, alt = o.alt ? (typeof o.alt === 'function' ? o.alt(nk, c) : mistura(o.alt[0], o.alt[1], nk / Math.max(1, total - 1))) : null; if (o.centro) { const mx = pd.x - ux * alc / 2, mz = pd.z - uz * alc / 2; cx = prende((o.centro[0] - mx) * .22, -.3, .3); cz = prende((o.centro[1] - mz) * .22, -.3, .3); }
      const fx = o.fixo || o.parado, ex = fx ? pd.x : pd.x + ux * .06 + cx, ez = fx ? pd.z : pd.z + uz * .06 + cz, ax = fx ? pa.x : ex - ux * alc, az = fx ? pa.z : ez - uz * alc, y = alt ?? pd.y, ya = o.ya ?? alt ?? pa.y;
      this.golpe(q, ini, gn, { v });
      if (R.tipo === 'bloq' && gp.m !== 'cab') { const kc = gp.k.filter(k => k[0] <= gp.h + .001).at(-1)[1], PQ = this._pes && this._pes[q], sp = this._ar ? junta(kc, soltas(gp.m, 0)) : PQ ? junta(kc, apoio(PQ, gp.m)) : kc; fa.K = fa.K.filter(k => k.t <= c + .004); fa.chave(c + .10, sp, 'io'); fa.chave(c + .38, this._ar ? junta(POSES[NOME[q]].guarda, soltas(null, 1)) : PQ ? junta(POSES[NOME[q]].guarda, PQ) : POSES[NOME[q]].guarda, 'io'); fa.livre = c + .30; }      // bloqueado: a arma para no contato
      const salta = /^(voadora|queda_corte)$/.test(gn); if (!o.parado) this.vai(q, Math.max(ini, (fa.R.at(-1)?.t ?? -9) + .02), c, ax, az, { f: d[0] === 'c' ? d : 'op', e: salta || o.ya !== undefined ? 'lin' : 'io', segue: o.ya !== undefined && !saida.length, y: ya, arco: salta && !o.ar ? .75 : 0 });
      if (gn === 'voadora') fa.livre = c + .2;
      // reacao
      if (rn !== 'nada') {
        const rt = Math.max(c - R.a, ini + .02), rg = GOLPES[NOME[d]][rn] ; this._reacao(d, rt, c, rn, R);
        if (!o.parado) this.vai(d, Math.max(rt - .02, (fd.R.at(-1)?.t ?? -9) + .02), c, ex, ez, { e: 'io', y });
        const rec = fx ? 0 : R.rec * (forte ? 1 + .35 * forte : 1), dv = R.dv ?? .24; if (rec) this.vai(d, c + .001, c + dv, ex + ux * rec, ez + uz * rec, { e: R.arco ? 'lin' : 'out', y, arco: R.arco, f: 'op' });
        if (rn === 'voa') { this.golpe(d, c + dv, 'deita'); this.vai(d, c + dv, c + dv + .55, ex + ux * (rec + 1.1), ez + uz * (rec + 1.1), { e: 'out', y }); this.eventos.push({ t: c + dv, tipo: 'queda', q: d, f: 1 }); fd.livre = c + dv + .6; }
        if (R.arco && rn !== 'voa') this.eventos.push({ t: c + dv, tipo: 'pouso', q: d, f: .6 });
      }
      this.impacto(c, q, d, gn, rn, forte, { lento });
      if (lento) this.lento(c - .16, c + .20, lento);
      saida.push({ t: c, q, d }); ant = { q, rn }; tc = c;
    }
    this.t = tc; this.contatosT = saida; this._ar = false; this._pes = null; return tc;
  }
  _reacao(q, t, c, rn, R) {
    const f = this.corta(q, t), N = NOME[q], ar = this._ar, J = (sp, i) => ar && !/^(voa|sobe|capota|mortal)$/.test(rn) ? junta(sp, soltas(null, i)) : this._pes && this._pes[q] ? junta(sp, this._pes[q]) : sp;
    if (R.tipo === 'bloq' && rn !== 'escudo') {
      const p = J(POSES[N][rn], 0), g = J(POSES[N].guarda, 1); f.chave(c - .012, p, 'out'); const [hx, hy, hz] = p.h; f.chave(c + .055, junta(p, { h: [hx, hy - .035, hz - .07], s: [(p.s?.[0] ?? 0) + 7, p.s?.[1] ?? 0, p.s?.[2] ?? 0] }), 'out'); f.chave(c + .20, p, 'io'); f.chave(c + .42, g, 'io'); f.livre = c + .3;
    } else { const gp = GOLPES[N][rn]; gp.k.forEach(([dt, sp, e], i) => f.chave(t + dt, J(sp, i), e)); f.livre = t + gp.dur; }
  }
  impacto(t, q, d, gn, rn, forte = 0, o = {}) {      // tudo o que acontece quando um golpe encosta
    const gp = GOLPES[NOME[q]][gn], R = DEF[rn], fa = this.fig[q], fd = this.fig[d], arma = gp.m === 'lam';
    if (R.tipo === 'nada') return;
    const mao = gp.m === 'R' || gp.m === 'L' ? gp.m : null, alt = TOPO[gp.alt] ? gp.alt : 'medio';
    if (R.tipo === 'esq') { this.pulso(t, 'tremor', .05 + .05 * forte, .3); return; }
    const alvoBloq = rn === 'bloqueioD' ? 'maoR' : 'maoL';
    const ponto = (F, out) => {        // onde o golpe pega, no mundo
      const A = F[q], D = F[d];
      if (R.tipo === 'bloq') { if (arma) return out.lerpVectors(A.baseLamina, A.pontaLamina, .55); return D.osso(alvoBloq, out); }
      const [os, dy, r] = TOPO[alt]; D.osso(os, out); const p = A.osso('peito', tmp1); tmp2.subVectors(p, out).setY(0).normalize(); out.y += dy; return out.addScaledVector(tmp2, r);
    };
    if (mao || gp.m === 'RL') for (const S of gp.m === 'RL' ? ['L', 'R'] : [mao]) fa.contato(t, S, (out) => { const F = this.F; if (!F) return null; const D = F[d]; if (R.tipo === 'bloq') { D.osso(alvoBloq, out); return out; } ponto(F, out); if (gp.m === 'RL') out.addScaledVector(tmp3.set(1, 0, 0).applyQuaternion(F[q].raiz.quaternion), S === 'L' ? .10 : -.10); return out; }, { f: .92 });
    if (arma && R.tipo === 'bloq' && d === 'b') for (const S of rn === 'bloqueio' ? ['L', 'R'] : [rn === 'bloqueioD' ? 'R' : 'L']) fd.contato(t, S, (out) => { const F = this.F; if (!F) return null; const A = F[q]; out.lerpVectors(A.baseLamina, A.pontaLamina, S === 'L' ? .50 : .62); return out; }, { f: .85, a: .09, b: .12, dur: .05 });
    fd.tremores.push({ t, f: R.tipo === 'bloq' ? .35 + .3 * forte : .7 + .5 * forte, dor: R.tipo === 'dor' ? 1 : 0 }); fa.tremores.push({ t, f: .22 + .15 * forte, dor: 0 });
    const cor = q === 'b' ? 'ouro' : 'violeta', met = R.tipo === 'bloq';
    this.eventos.push({ t, tipo: 'impacto', q, d, ponto, forte, met, arma, cor });
    this.som(t, met ? (arma || q === 'b' ? 'metal' : 'bloqueio') : arma ? 'talho' : forte ? 'soco_forte' : 'soco', { vol: .62 + .2 * forte, tom: q === 'b' ? .94 : 1.06, i: this.eventos.length });
    if (q === 'b' && (forte || (R.tipo === 'dor' && gp.m !== 'pR'))) this.som(t, forte > 1 ? 'sino_grande' : 'sino', { vol: .35 + .25 * forte, tom: 1 });
    const T = R.tipo === 'dor' ? .16 : .08; this.pulso(t, 'tremor', T + .22 * forte, .35 + .25 * forte); this.pulso(t, 'aberr', .002 + .006 * forte, .25 + .1 * forte);
    if (R.tipo === 'dor' || forte) this.para(t + .012, R.tipo === 'dor' ? .055 + .05 * forte : .03 + .05 * forte);
    if (forte) { this.pulso(t, 'flash', .10 + .10 * forte, .14); this.pulso(t, 'linhas', .5 + .3 * forte, .30); this.eventos.push({ t, tipo: 'choque', ponto, f: .5 * forte, dur: .5 }); }
    if (forte > 1) this.pulso(t, 'impacto', q === 'b' ? 2 : 3, .085, 'segura');
  }

  // ------------------------------------------------ tempo, efeitos, sons, cameras
  // Borrao: some numa mancha de tinta e aparece em outro lugar
  borrao(q, t, x, z, o = {}) {
    const f = this.fig[q], d = 'dis_' + q, y = o.y ?? f.pos.y; if (o.some !== false) { this.ev(t, 'fumaca', { p: q + '.peito', f: o.f ?? 1 }); this.fx(d, [t - .02, 0], [t + .10, 1, 'in2']); }
    const c = t + (o.dur ?? .16); f.passo(c - .012, f.pos.x, f.pos.z, { y: f.pos.y, e: 'segura' }); f.passo(c, x, z, { y, f: o.fa ?? 'op', e: 'lin', v: 0 }); f.pos = { x, z, y }; this.fx(d, [c, 1], [c + .16, 0, 'out']); this.ev(c + .01, 'fumaca', { p: q + '.peito', f: o.f ?? 1 }); this.som(t, 'borrao', { vol: .6 }); return c + .02;
  }
  // clone de tinta aparece / se desfaz
  surge(q, t, x, z, o = {}) { const f = this.fig[q]; f.passo(t - .01, x, z, { y: o.y ?? 0, e: 'segura', f: o.fa ?? 'op' }); f.passo(t, x, z, { y: o.y ?? 0, e: 'lin', f: o.fa ?? 'op', v: 0 }); f.pos = { x, z, y: o.y ?? 0 }; this.fx('vis_' + q, [t - .011, 0], [t - .01, 1]); this.fx('dis_' + q, [t - .01, 1], [t + (o.dur ?? .35), 0, 'out']); if (o.fumaca !== false) this.ev(t, 'fumaca', { p: q + '.peito', f: .8 }); if (o.pose) this.pose(q, t - .01, o.pose); return this; }
  desfaz(q, t, dur = .35) { this.fx('dis_' + q, [t, 0], [t + dur, 1, 'in2']); this.fx('vis_' + q, [t + dur, 1], [t + dur + .01, 0]); this.ev(t + .02, 'fumaca', { p: q + '.peito', f: 1.2 }); this.ev(t + .02, 'jorro', { p: q + '.peito', par: 'gota', cor: 'tinta', n: 50, v: [1, 6], vida: [.5, 1.2], tam: [.02, .08], raio: .4 }); return this; }
  // cortes de camera presos aos contatos: [[indice, {plano}], ...]; dt antes do golpe
  planos(lista, c = this.contatosT, dt = .20) { for (const [i, o] of lista) this.cam(c[i].t - (o.dt ?? dt), o); return this; }
  T(i, c = this.contatosT) { return (i < 0 ? c[c.length + i] : c[i]).t; }
  texto(t, dur, o) { this.leg.push({ t, dur, ...o }); return this; }
  nota(t, n, o = {}) { return this.som(t, 'nota', { n, ...o }); }
  passagem(entra, sai) { if (entra) this.entra = entra; if (sai) this.sai = sai; return this; }
  lento(a, b, vel, rampa = .08) { this.ritmos.push({ a, b, vel, r: rampa }); return this; }
  para(a, dur) { const vel = .05; this.ritmos.push({ a, b: a + dur * vel, vel, r: 0 }); return this; }
  montarTempo(fim) {
    this.fimA = fim; const N = Math.ceil(fim * 240), da = fim / N, T = this.TT = new Float64Array(N + 1), rs = this.ritmos.sort((x, y) => x.a - y.a); this.da = da;
    const vel = a => { let v = 1; for (const r of rs) { if (a < r.a - r.r || a > r.b + r.r) continue; const k = r.r ? degrau(r.a - r.r, r.a, a) * (1 - degrau(r.b, r.b + r.r, a)) : 1; v = Math.min(v, Math.exp(Math.log(r.vel) * k)); } return v; };
    // pausas de impacto sao curtinhas: entram como tempo extra exato
    const par = rs.filter(r => r.r === 0), len = rs.filter(r => r.r > 0); rs.length = 0; rs.push(...len);
    for (let i = 0; i < N; i++) T[i + 1] = T[i] + da / vel((i + .5) * da);
    for (const r of par) { const i0 = Math.max(0, Math.floor(r.a / da)), n = 2, ex = (r.b - r.a) / r.vel; for (let i = i0 + 1; i <= N; i++) T[i] += ex * Math.min(1, (i - i0) / n); }
    this.dur = T[N]; return this.dur;
  }
  filme(a) { const T = this.TT, x = prende(a / this.da, 0, T.length - 1), i = Math.min(T.length - 2, Math.floor(x)); return mistura(T[i], T[i + 1], x - i); }
  acao(Tf) { const T = this.TT; let a = 0, b = T.length - 1; if (Tf <= 0) return 0; if (Tf >= T[b]) return this.fimA; while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= Tf) a = m; else b = m; } return (a + (Tf - T[a]) / (T[b] - T[a])) * this.da; }
  ev(t, tipo, o = {}) { this.eventos.push({ t, tipo, ...o }); return this; }
  som(t, nome, o = {}) { this.sons.push({ t, nome, ...o }); return this; }
  pulso(t, nome, v, dur = .3, e = 'out') { this.pulsos.push({ t, nome, v, dur, e }); return this; }
  tri(nome, v0) { return this.tr[nome] ||= new Trilha(v0 ?? (/^vis_[nb]$/.test(nome) ? 1 : 0)); }
  fx(nome, ...ks) { const tr = this.tri(nome); for (const [t, v, e] of ks) tr.em(t, v, e); return this; }
  legenda(t, dur, txt, quem) { this.leg.push({ t, dur, txt, quem }); return this; }
  cam(t, o) { this.cams.push({ t, ...o }); return this; }
  finalizar(rigs) {
    const cortes = this.cams.map(c => c.t); for (const q in this.fig) this.fig[q].alinhar(cortes);
    for (const q in this.fig) this.fig[q].finalizar(rigs[NOME[q]]);
    for (const q in this.fig) this.fig[q].pesPlantados();
    this.eventos.sort((a, b) => a.t - b.t); this.cams.sort((a, b) => a.t - b.t); this.sons.sort((a, b) => a.t - b.t); this.pulsos.sort((a, b) => a.t - b.t);
    for (const p of this.pulsos) p.T = this.filme(p.t);
    this.cams.forEach((c, i) => { c.T0 = this.filme(c.t); c.t1 = this.cams[i + 1]?.t ?? this.fimA; c.T1 = this.filme(c.t1); });
    for (const l of this.leg) { l.T0 = this.filme(l.t); l.T1 = l.T0 + l.dur; }
  }
}
const tmp1 = V(), tmp2 = V(), tmp3 = V();
export { DEF, POSES, GOLPES, junta, espelhada, V };
