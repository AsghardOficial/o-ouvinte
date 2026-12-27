// O filme: carrega tudo, sabe que ato esta passando em cada instante e desenha o quadro. irPara(T) funciona em qualquer ponto.
import * as THREE from './lib/three.js';
import { G, prepararRuido } from './ruido.js';
import { baixarModelo } from './modelo.js';
import { Lutador } from './lutador.js';
import { Motor, VISUAL } from './motor.js';
import { Camera } from './camera.js';
import { Efeitos } from './efeitos.js';
import { CURVAS, prende } from './rig.js';

export const QUALIDADES = {
  alta: { nome: 'Alta', alt: 1080, msaa: 4, sombra: 2048, reflexo: .5, dof: true, mov: true, niveis: 6 },
  media: { nome: 'Média', alt: 810, msaa: 2, sombra: 1536, reflexo: .42, dof: true, mov: true, niveis: 6 },
  leve: { nome: 'Leve', alt: 576, msaa: 0, sombra: 1024, reflexo: .34, dof: false, mov: false, niveis: 5, leve: true },
};
// Degraus que o player usa com o filme andando: desce um quando o aparelho nao acompanha, sobe quando sobra. Nao precisa recarregar nada.
export const DEGRAUS = [
  { alt: 1080, msaa: 4, sombra: 2048, reflexo: .5, dof: true, mov: true, niveis: 6 },
  { alt: 900, msaa: 4, sombra: 2048, reflexo: .45, dof: true, mov: true, niveis: 6 },
  { alt: 756, msaa: 2, sombra: 1536, reflexo: .42, dof: true, mov: true, niveis: 6 },
  { alt: 630, msaa: 2, sombra: 1024, reflexo: .38, dof: true, mov: true, niveis: 6 },
  { alt: 540, msaa: 2, sombra: 1024, reflexo: .34, dof: false, mov: true, niveis: 5 },
  { alt: 432, msaa: 0, sombra: 768, reflexo: .30, dof: false, mov: false, niveis: 5 },
  { alt: 324, msaa: 0, sombra: 512, reflexo: .26, dof: false, mov: false, niveis: 5 },
];
const pausa = () => new Promise(r => setTimeout(r));

export class Filme {
  constructor(canvas, q) {
    this.q = q; this.motor = new Motor(canvas, q); this.cena = new THREE.Scene(); this.cena.fog = new THREE.FogExp2('#101820', .01);
    const s = this.sol = new THREE.DirectionalLight('#fff', 2); s.castShadow = true; s.shadow.mapSize.set(q.sombra, q.sombra); s.shadow.bias = -.0005; s.shadow.normalBias = .02; s.shadow.radius = 2.5; this.cena.add(s, s.target);
    this.hemi = new THREE.HemisphereLight('#446', '#111', .5); this.cena.add(this.hemi); this.chave = new THREE.DirectionalLight('#fff', 1); this.cena.add(this.chave, this.chave.target);   // luz principal: acompanha a camera
    this.camera = new Camera(); this.cam = this.camera.c; this.fig = {}; this.cens = {}; this.atos = []; this.dur = 0; this.t = -1; this.T = -1; this.iato = -1; this.v = VISUAL(); this.trauma = 0;
  }
  async carregar(roteiro, prog = () => { }) {
    const suf = this.q.leve ? '_leve' : '', base = this.base || '';
    prog(.02, 'Moendo a tinta'); await pausa(); prepararRuido();
    const baixa = (n) => baixarModelo(`${base}dados/${n}${suf}.json`);
    prog(.06, 'Chamando os lutadores'); const [mn, mb, ms] = await Promise.all([baixa('breu'), baixa('bronze'), baixa('serpente')]); this.modelos = { serpente: ms };
    this.fig.n = new Lutador('breu', mn, this.cena); this.fig.b = new Lutador('bronze', mb, this.cena);
    for (const c of ['c1', 'c2']) { this.fig[c] = new Lutador('breu', mn, this.cena, { simples: true }); this.fig[c].mostrar(false); }
    prog(.20, 'Afinando os sinos'); await pausa(); this.efeitos = new Efeitos(this.cena, this.q);
    const { CENARIOS, ATOS } = roteiro, ks = Object.keys(CENARIOS).filter(k => !this.so || this.so.has(k)); let i = 0;
    for (const k of ks) { prog(.24 + .40 * i++ / ks.length, CENARIOS[k].aviso || 'Erguendo o cenário'); await pausa(); this.cens[k] = new CENARIOS[k](this); }
    prog(.66, 'Ensaiando a luta'); const rigs = { breu: this.fig.n.rig, bronze: this.fig.b.rig };
    let T0 = 0; for (const m of ATOS) { await pausa(); const a = m(m.resta ? 600 - T0 : undefined); a.F = this.fig; a.finalizar(rigs); if (!a.dur) throw new Error('ato sem tempo: ' + a.nome); a.T0 = T0; T0 += a.dur; this.atos.push(a); } this.dur = this.fim = T0;
    if (roteiro.CAPA) { const a = roteiro.CAPA(); a.F = this.fig; a.finalizar(rigs); a.T0 = T0; this.atos.push(a); this.capa = a; this.fim = T0 + a.dur; }      // a tela inicial mora depois do fim do filme
    prog(.72, 'Acendendo as lanternas'); await this.aquecer(prog); prog(1, 'Pronto'); return this;
  }
  async aquecer(prog) {      // compila os shaders de cada cenario antes de comecar, para nao engasgar
    if (this.semAquecer) return; const r = this.motor.r, vis = []; let i = 0; const n = Object.keys(this.cens).length; this.motor.tamanho(64, 36);
    this.efeitos.g.traverse(o => { if (o.isMesh && !o.visible) { vis.push(o); o.visible = true; } }); const F = Object.values(this.fig); F.forEach(L => L.mostrar(true));
    for (const k in this.cens) { const c = this.cens[k]; for (const j in this.cens) this.cens[j].g.visible = false; c.g.visible = true; this.luzes(c.luz); try { r.setRenderTarget(this.motor.base); await r.compileAsync(this.cena, this.cam); } catch (e) { } prog(.74 + .24 * ++i / n, 'Acendendo as lanternas'); await pausa(); c.g.visible = false; }
    vis.forEach(o => { o.visible = false; }); r.setRenderTarget(null);
    for (const a of this.atos) { this.irPara(a.T0 + Math.min(a.dur * .5, 30)); await pausa(); }        // um quadro minusculo de cada ato: manda texturas e malhas para a placa antes da estreia
  }
  // troca a qualidade com o filme andando
  degrau(d, w, h) {
    const q = this.q, muda = q.msaa !== d.msaa || q.niveis !== d.niveis; Object.assign(q, d); const s = this.sol.shadow; if (s.mapSize.x !== d.sombra) { s.mapSize.set(d.sombra, d.sombra); s.map?.dispose(); s.map = null; }
    const k = Math.min(1, d.alt * Math.sqrt(16 / 9 / (w * h))); this.motor.tamanho(w * k, h * k, muda); this.cam.aspect = w / h; this.motor.corte = true;
  }
  luzes(L) {
    const c = this.cena; this.sol.color.set(L.solCor); this.sol.intensity = L.solI; this.hemi.color.set(L.ceu); this.hemi.groundColor.set(L.chao); this.hemi.intensity = L.hemiI; if (L.env) c.environment = L.env; c.environmentIntensity = L.envI;
    this.chave.color.set(L.chaveCor); this.chave.intensity = L.chaveI; c.fog.color.set(L.fog); c.fog.density = L.fogD; G.uRimCor.value.setRGB(...L.rimCor); G.uRimDir.value.set(...L.rimDir).normalize(); this.dirSol = L.sol;
  }
  achar(T) { let i = this.atos.length - 1; while (i > 0 && this.atos[i].T0 > T) i--; return i; }
  _trocar(i) {
    const a = this.ato = this.atos[i]; this.iato = i; for (const k in this.cens) this.cens[k].g.visible = false; this._cen(a.cenario);
    for (const q in this.fig) { const L = this.fig[q]; if (a.fig[q]) { L.usar(a.fig[q], q === 'b' ? this.fig.n : this.fig.b); L.mostrar(true); } else L.mostrar(false); }
    this.motor.corte = true;
  }
  _cen(k) { const c = this.cens[k]; if (!c) throw new Error('cenario ' + k); if (this.cen !== c) { if (this.cen) this.cen.g.visible = false; this.cen = c; c.limpar && c.limpar(); } c.g.visible = true; if (c.preparaAto && c._ato !== this.ato) { c._ato = this.ato; c.preparaAto(this.ato); } }
  irPara(T) { this.T = -99; return this.quadro(T, true); }
  // avanca ate o instante T (segundos de filme) e desenha
  quadro(T, forca) {
    T = prende(T, 0, this.fim - 1e-3); const i = this.achar(T), novo = i !== this.iato; if (novo) this._trocar(i);
    const a = this.ato, Tl = T - a.T0, t = a.acao(Tl); let dt = t - this.t;
    if (novo || forca || this.T < 0 || T < this.T - .001 || T - this.T > .5 || dt < 0) {       // pulo: ensaia rapidinho o segundo anterior
      const pre = Math.min(t, 1.6), n = Math.max(1, Math.ceil(pre * 40)); this.efeitos.limpar(); this.cen.limpar && this.cen.limpar(); for (const q in a.fig) { this.fig[q].flash = null; }
      let s = t - pre; this._lembra(a, s); this.t = s - 1e-6; this._passo(s, 0, a.filme(s), true); for (let k = 1; k <= n; k++) { const u = t - pre + pre * k / n; this._passo(u, u - this.t, a.filme(u)); }
      this.motor.corte = true;
    } else if (dt > 0) { const n = Math.min(8, Math.ceil(dt / .034)), s0 = this.t; for (let k = 1; k <= n; k++) { const u = s0 + dt * k / n; this._passo(u, u - this.t, a.filme(u)); } } else this._passo(t, 0, Tl);
    this.T = T; this.t = t; this._imagem(t, Tl, a); return this;
  }
  // marcas no chao e efeitos longos reaparecem mesmo quando se pula para o meio de um capitulo
  _lembra(a, s) {
    for (const e of a.eventos) {
      if (e.t >= s) break; const v = e.tipo === 'quebra' ? 999 : e.tipo === 'cardume' ? e.dur ?? 0 : e.vida || 0; if (v < 1.2 || e.t + v <= s || !/^(marca|sinoLuz|coroa|esfera|anel|cardume|quebra)$/.test(e.tipo)) continue; let p = e.p;
      if (typeof p === 'string') { const [q, o] = p.split('.'), F = a.fig[q]; if (!F) continue; F.raizEm(e.t, tmp2); const y = F.yawEm(e.t), fr = o === 'frente' ? .7 : 0; p = [tmp2.x + Math.sin(y) * fr, tmp2.y + (o === 'pe' ? 0 : 1.15), tmp2.z + Math.cos(y) * fr]; }
      this.efeitos.evento({ ...e, p, n: typeof e.n === 'string' ? [0, 1, 0] : e.n, segue: false }, this);
    }
  }
  _passo(t, dt, Tl, ini) {
    const a = this.ato, t0 = this.t; this.t = t; G.uTempo.value = t; const v = (n, d) => a.tr[n] ? a.tr[n].val(t) : d;
    if (a.cenas) { let k = a.cenario; for (const [x, c] of a.cenas) if (t >= x) k = c; if (this.cens[k] !== this.cen) this._cen(k); }
    for (const q in a.fig) { const L = this.fig[q]; const vis = v('vis_' + q, q[0] === 'c' ? 0 : 1) > .5; if (vis !== L.visivel) { L.mostrar(vis); if (vis) L._re = true; } if (!vis) continue;
      L.cansaco = v('can_' + q, 0); L.vento.set(...v('vento', [0, 0, 0])); L.chao = this.cen.chao(L.pos.x, L.pos.z, L.pos.y); L.alvoOlhar = null; const ol = a.tr['olhar_' + q]; if (ol) { const o = ol.val(t); if (o && o[3] !== 0) L.alvoOlhar = (L._ao ||= new THREE.Vector3()).set(o[0], o[1], o[2]); }
      L.avaliar(t); const u = L.u; u.uEnergia.value = v('en_' + q, .06); u.uTinta.value = v('tin_' + q, q[0] === 'c' ? 1 : 0); u.uDissolver.value = v('dis_' + q, 0); u.uDano.value = v('dano_' + q, 0); u.uRachado.value = v('rach_' + q, 0); u.uMascara.value = v('masc_' + q, 0); u.uCorte.value = v('chifre_' + q, 9); u.uRim.value = v('rim_' + q, 1); L.escalaX = v('esc_' + q, 1); L.raiz.scale.setScalar(L.escalaX); }
    for (const q in a.fig) { const L = this.fig[q]; if (!L.visivel) continue; if (ini || L._re || (L._p0 && L._p0.distanceTo(L.pos) > 1.1)) { L.reiniciarFisica(t); L._re = false; L.fisica(1e-4, t); } else L.fisica(dt, t); (L._p0 ||= new THREE.Vector3()).copy(L.pos); }
    const ev = a.eventos; let k = this._ie || 0; if (ini || k >= ev.length || (k > 0 && ev[k - 1].t > t0)) { k = 0; } while (k < ev.length && ev[k].t <= t0) k++; for (; k < ev.length && ev[k].t <= t; k++) this.efeitos.evento(ev[k], this); this._ie = k;
    this.cen.atualizar(t, Tl, dt, this); this.efeitos.atualizar(t, dt, this);
  }
  // filme pausado: quem assiste arrasta e olha a cena de qualquer lado
  _girar(c, a) {
    const o = this.giro, d = prende(this.camera.foco, 1.3, 9), P = tmp.set(0, 0, -d).applyQuaternion(c.quaternion).add(c.position), v = tmp2.copy(c.position).sub(P);
    const lado = tmp3.set(1, 0, 0).applyQuaternion(c.quaternion).setY(0).normalize(), R = q1.setFromAxisAngle(CIMA, o.az), el0 = Math.asin(prende(v.y / d, -1, 1)), el = prende(el0 + o.el, Math.max(-.12, Math.min(el0, 0)), 1.35) - el0;
    R.multiply(q2.setFromAxisAngle(lado, -el)); v.applyQuaternion(R).multiplyScalar(o.zoom); c.position.copy(P).add(v); const piso = a.pisoCam ?? .12; if (c.position.y < piso) c.position.y = piso;
    c.quaternion.premultiply(R); c.updateMatrixWorld();
  }
  _imagem(t, Tl, a) {
    { const h = .02, d = a.acao(Tl + h) - a.acao(Math.max(0, Tl - h)); this.ritmo = d / (Math.min(Tl, h) + h); }
    const V = this.v, base = VISUAL(), lk = this.cen.visual || {}; for (const k in base) V[k] = lk[k] ?? base[k]; for (const k in a.tr) if (k in base && t >= a.tr[k].k[0].t) V[k] = a.tr[k].val(t);
    let tr = 0; for (const p of a.pulsos) { if (p.T > Tl) break; const d = (Tl - p.T) / p.dur; if (d >= 1) continue; const x = p.e === 'segura' ? p.v : p.v * (1 - d) ** 2; if (p.nome === 'tremor') tr = Math.max(tr, x); else if (p.e === 'segura') V[p.nome] = x; else V[p.nome] += x; }
    tr += a.tr.tremer ? a.tr.tremer.val(t) : 0;
    for (const q in a.fig) { const L = this.fig[q], fl = L.flash; let x = 0; if (fl) { const d = Tl - (fl.T ??= a.filme(fl.t)); if (d < .16 && d >= 0) x = fl.f * (1 - d / .16); else if (d > .2) L.flash = null; } L.u.uFlash.value = x; }
    this.camera.aplicar(a, t, Tl, this.fig, tr); if (this.camera.cortou) this.motor.corte = true; const c = this.cam; if (this.giro) this._girar(c, a);
    V.foco = G.uFoco.value = this.camera.foco; V.abertura = V.abertura || this.camera.abertura; this.motor.zona = this.camera.zona;
    if (this.camera.plano?.corte === false) this.motor.corte = false;
    // passagem entre atos
    const P = a.entra, S = a.sai, resta = a.dur - Tl; if (P && Tl < P.dur) { if (P.tipo === 'fade') V.fade = Math.max(V.fade, 1 - Tl / P.dur), V.fadeCor = P.cor || [0, 0, 0]; else { V.cortina = 1.0001 + .9999 * CURVAS.io(Tl / P.dur); V.cortinaTipo = P.tipo; } } if (S && resta < S.dur) { if (S.tipo === 'fade') V.fade = Math.max(V.fade, 1 - resta / S.dur), V.fadeCor = S.cor || [0, 0, 0]; else { V.cortina = Math.max(.0001, CURVAS.io(1 - resta / S.dur) * .9999); V.cortinaTipo = S.tipo; } }
    // sol e sombras acompanham a acao
    const L = this.cen.luz; this.luzes(L); if (this.cen.clarao) { this.hemi.intensity += this.cen.clarao * 3; this.cena.environmentIntensity *= 1 + this.cen.clarao * 1.6; }
    let dSol = L.sol; const pn = this.cen.penumbra; if (pn) { const k = pn.k, f = pn.luz; dSol = [Math.sin(pn.az) * .9, .55, -Math.cos(pn.az) * .9]; this.sol.intensity = 9 * f; this.hemi.intensity *= k + f * .16; this.chave.intensity *= k + f * .10; this.cena.environmentIntensity *= k + f * .30; G.uRimCor.value.multiplyScalar(.10 + f * 1.5); G.uRimDir.value.set(...dSol).normalize(); }
    const alvo = this.sol.target.position, F = this.fig; if (this.cen.focoLuz) alvo.set(...this.cen.focoLuz); else { alvo.copy(F.n.visivel ? F.n.pos : F.b.pos); if (F.n.visivel && F.b.visivel) alvo.lerpVectors(F.n.pos, F.b.pos, .5); alvo.y += .8; } const sep = F.n.visivel && F.b.visivel ? F.n.pos.distanceTo(F.b.pos) : 0, R = prende(L.sombraR + Math.max(0, sep - 4) * .5, 3, 16);
    const d = tmp.set(...dSol).normalize(), tx = R * 2 / this.q.sombra * 4; alvo.set(Math.round(alvo.x / tx) * tx, Math.round(alvo.y / tx) * tx, Math.round(alvo.z / tx) * tx); this.sol.position.copy(alvo).addScaledVector(d, 30); const sc = this.sol.shadow.camera; if (sc.right !== R) { sc.left = sc.bottom = -R; sc.right = sc.top = R; sc.near = 4; sc.far = 60; sc.updateProjectionMatrix(); }
    const kd = L.chaveDir || [-.55, .62, .70]; tmp.set(...kd).applyQuaternion(c.quaternion); tmp.y = Math.max(tmp.y, .15); this.chave.target.position.copy(alvo); this.chave.position.copy(alvo).addScaledVector(tmp.normalize(), 20);
    // onde esta a fonte de luz na tela, para os raios
    const fz = this.cen.fonteLuz; if (fz && V.raios > 0) { const p = tmp.set(...fz(t)).normalize().multiplyScalar(300).add(c.position); const w = p.clone().applyMatrix4(c.matrixWorldInverse).z < 0; p.project(c); const di = Math.max(Math.abs(p.x), Math.abs(p.y)); this.motor.solTela.set(p.x * .5 + .5, p.y * .5 + .5, w ? prende(1.9 - di, 0, 1) : 0); }
    this.efeitos.ondasTela(t, Tl, c, this.motor.choques);
    const so = this.motor.sons; so.forEach(s => { s.w = -1; }); if (V.sonar > 0) { let n = 0; for (const s of a.sonar || []) { const d = t - s.t; if (d < 0 || d > (s.vida || 3.2) || n > 5) continue; const p = this.efeitos.ponto(s.p, F, tmp); so[n].set(p.x, p.y, p.z, d * (s.v || 9)); this.motor.sonsF[n] = (s.f ?? 1) * prende((s.vida || 3.2) - d, 0, 1); n++; } }
    this.motor.fatorMov = prende((1 / 60) / Math.max(.008, this.dtR || 1 / 60), .3, 1.2);
    if (this.cen.preparar) this.cen.preparar(this, c, V); this.motor.desenhar(this.cena, c, V, Tl + a.T0, this.cen.antes ? (r, cam) => this.cen.antes(r, cam, this) : null);
  }
}
const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), tmp3 = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion();
