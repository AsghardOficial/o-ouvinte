// movimento.js — o corpo da criatura em movimento: pes e maos que grudam onde pisam, peso, espinha, cabeca de bicho, bracos soltos.
// O corpo e sempre animado num "chao virtual" (VP); quem diz onde esse chao esta no mundo (chao, parede, teto, a quina) e o motor/48_paredes.js, em M.sup.
// Tudo o que da para mudar passa por z (uma mesa de botoes): os 100 jeitos de andar, escalar, escutar e espiar (motor/36_estilos.js) mexem em z antes de ele chegar nos ossos.
// M.modo (motor/49_mente.js): '' em pe, 'quatro' galopa/rasteja, 'chao' orelha colada no chao, 'alto' estica o corpo todo, 'parado' morta em pe, 'raiva' quebra tudo e congela, 'espia' atras do batente,
// 'armario' orelha na porta do esconderijo, 'murro'/'abre' bate nela ou arranca, 'teto'/'parede'/'quina' grudada, 'sobe'/'desce' escalando, 'cheira' o rosto dela a um palmo do seu, 'grita' na sua cara
window.J = window.J || {};
(() => {
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), QT = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4();
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const EX = V(1, 0, 0), EY = V(0, 1, 0), volta = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }, frac = x => x - Math.floor(x);
  const COXA = 0.68, CANELA = 0.66, PLANTA = 0.206, BOLA_Y = 0.045; // medidas dos ossos (iguais as do esqueleto)
  // mola de segunda ordem (com passo fixo): da peso e atraso aos bracos, a cabeca e as orelhas
  class Mola { constructor(x) { this.x = x || 0; this.v = 0; } vai(alvo, w, z, dt) { let r = Math.min(dt, 0.12); while (r > 1e-5) { const h = Math.min(r, 0.012); this.v += (w * w * (alvo - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; r -= h; } return this.x; } }

  // ---------- z: a mesa de botoes ----------
  // cad ciclo do passo, bal tempo no ar, pl/pf abre/adianta os pes, al/am altura do passo (pe/mao), ab abre a ponta do pe, pon na ponta dos pes, seco passo de estalo, pend pe mole no ar, es um pe adiante do outro,
  // ml maos mais abertas, fk/fs ordem dos membros, yaw corpo virado em relacao ao rumo, hx/hy/hz bacia, rx/rz corpo inteiro inclinado, qx/qy/qz bacia girando, inc/ty/tz tronco, nx/ny/nz pescoco, mira para onde o rosto aponta
  // (+ = chao), h0/h1 limites, hk/hd cabeca direta, cy/cz/cx cabeca, lv quanto a cabeca olha em volta sozinha, comp cabeca firme enquanto o corpo torce, boca, ore orelhas, jo joelhos abertos, vib tremor, bw rapidez dos bracos, par mao na parede, pg mao no lugar que a cabeca dela mandou (batente, armario)
  const NUM = ['cad', 'bal', 'pl', 'pf', 'al', 'am', 'ab', 'pon', 'seco', 'pend', 'es', 'ml', 'fk', 'yaw', 'hx', 'hy', 'hz', 'rx', 'rz', 'qx', 'qy', 'qz', 'inc', 'ty', 'tz', 'nx', 'ny', 'nz', 'mira', 'h0', 'h1', 'hk', 'hd', 'cy', 'cz', 'cx', 'lv', 'comp', 'boca', 'ore', 'jo', 'vib', 'bw', 'par', 'pg'];
  const VET = ['pe', 'hq', 'b', 'd']; // [lado][...]: pe [x,z,y,tornozelo], hq mao no chao [x,z,y,solta], b braco [frente(-)/tras(+), abre, cotovelo(-), punho, torcao], d dedos [falange, ponta, peso, um dedo esticado]
  const novoM = () => ({ k: 0, ref: 0, p: [0, 0, 0], d: [0, 0, 1], n: [0, -1, 0], c: [0.8, -0.5, -0.3], f: [0.4, 0.5] }); // mao com lugar certo. ref: 0 no chao do corpo, 1 na cabeca, 2 no ombro, 3 no peito (gira com ele), 4 na cabeca (gira com ela)
  const novoZ = () => { const z = {}; for (const k of NUM) z[k] = 0; z.pe = [[0, 0, 0, 0], [0, 0, 0, 0]]; z.hq = [[0, 0, 0, 0], [0, 0, 0, 0]]; z.b = [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]; z.d = [[0, 0, 0, 0], [0, 0, 0, 0]]; z.arr = [0, 0]; z.fs = [0, 0.5, 0.25, 0.75]; z.m = [novoM(), novoM()]; return z; };

  function animador(M, X) { // X: { casa, grupo, corpo, quadril, tronco, peito, pescoco, cabeca, mandibula, pernas, bracos, dedos, orelhas, hd, inc() }
    const { casa, grupo, corpo, quadril, tronco, peito, pescoco, cabeca, mandibula, pernas, bracos, dedos, hd } = X, hA = hd ? hd.hA : 0.075, R = Math.random, sen = Math.sin;
    const VP = { x: M.pos.x, y: M.pos.y, z: M.pos.z, ry: M.ry }; let su = null; // su: a parede ou o teto (null = no chao)
    const G = { vp: VP, yaw: 0, f: 0, v: 0, vx: 0, vz: 0, ac: 0, x: M.pos.x, z: M.pos.z, ry: M.ry, giro: 0, anda: false, y: 0, baixa: 0, W: { caca: 0, ouv: 0, proc: 0, come: 0, post: 0, q: 0, po: 0, chao: 0, alto: 0, espia: 0, arm: 0, bote: 0, manca: 0, raiva: 0, chei: 0 }, chIn: 0, chZ: 0, chY: 0, gal: 0, tEst: 0, tOlha: 0, olhaY: 0, olhaZ: 0, olhaX: 0, olhaW: 0, estalo: 0, tFlick: [1, 1.7], quadro: -1,
      mq: new Mola(), mp: new Mola(), alc: new Mola(0.5), alcA: 1, tAlc: 1, decl: 0, chac: 0, tChac: 3, par: [0, 0], parD: [1, 1], cy: new Mola(), cz: new Mola(), cx: new Mola(), leque: [new Mola(0.3), new Mola(0.3)], flick: [new Mola(), new Mola()], br: [0, 1].map(() => ({ x: new Mola(-0.6), z: new Mola(), e: new Mola(-0.4), p: new Mola(), tw: new Mola() })), estadoAnt: '', z0: novoZ(), zf: null, novoZ };
    G.zf = G.z0; G.z0.al = G.z0.am = G.z0.cad = G.z0.es = 1;
    const pe = () => ({ p: V(), de: V(), para: V(), n: V(0, 1, 0), qn: QT(), ar: false, k: 0, ini: 0, yaw: 0, yawDe: 0, fi: 0, fi0: 0, dedo: 0, rol: 0, alto: 0 }), P = [pe(), pe()], H = [pe(), pe()], TODOS = [...P, ...H]; let solto = true, RY = M.ry;
    M.pisadas = 0; M.tapas = 0;
    const base = () => VP.y, alt = (x, z, y) => { if (su) return su.alt(x, z); const h = casa.alturaChao ? casa.alturaChao(x, z, y) : y; return isFinite(h) && Math.abs(h - y) < 1.1 ? h : y; };
    const assenta = p => { if (su) { su.nrm(p.p.x, p.p.z, p.n); p.qn.setFromUnitVectors(EY, p.n); } else { p.n.set(0, 1, 0); p.qn.set(0, 0, 0, 1); } };
    const esc = () => grupo.scale.y || 1, S = V(), A = V(), Dv = V(), C = V(), U = V(), F = V(), Xv = V(), Yv = V(), Zv = V(), qP = QT(), qW = QT(), qa = QT(), qb = QT(), qc = QT(), qT = QT(), mm = M4(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), PO = V(), AL = [V(), V()], AM = V(), PEGA = [0, 1].map(() => ({ p: V(), d: V(), n: V() }));
    // onde o pe (ou a mao) i descansa: ao lado do quadril, no rumo do corpo; de quatro, os pes vao para tras e as maos para a frente; na ponte (barriga para cima), o contrario
    const lugar = (i, o, l, f) => { const e = esc(), sn = Math.sin(RY), cs = Math.cos(RY), s = (i ? 1 : -1) * l * e; f *= e; return o.set(VP.x + cs * s + sn * f, 0, VP.z - sn * s + cs * f); };
    const casaPe = (i, o, frente) => { const z = G.zf, q = G.W.q, po = G.W.po, a = G.anda ? 0 : 1; return lugar(i, o, mix(mix(0.135 + 0.045 * a, 0.20 + 0.10 * G.W.chao, q), 0.24, po) + z.pl + z.pe[i][0], frente + a * z.es * (i ? 0.10 : -0.07) * (1 - q * 0.4) - (0.52 - 0.10 * G.W.chao) * q + 0.30 * po + z.pf + z.pe[i][1]); };
    const casaMao = (i, o, frente) => { const z = G.zf, po = G.W.po; return lugar(i, o, mix(0.33 + 0.12 * G.W.chao - (su ? 0 : 0.10 * Math.max(M.post.lado, M.post.porta)) - 0.09 * G.W.come, 0.34, po) + z.ml + z.hq[i][0], frente + mix(0.50 + 0.10 * G.W.chao + (G.anda ? 0 : (i ? -0.09 : 0.10)), -1.02, po) + z.hq[i][1]); };
    const finca = (p, i, casa_, y) => { casa_(i, p.p, 0); p.p.y = alt(p.p.x, p.p.z, y); assenta(p); p.yaw = RY + (i ? 1 : -1) * 0.13; p.ar = false; p.fi = p.dedo = p.rol = p.alto = 0; };
    const replanta = () => { for (let i = 0; i < 2; i++) { finca(P[i], i, casaPe, base()); finca(H[i], i, casaMao, base()); } solto = false; };
    // (encostou: avisa ONDE no mundo, a direcao da superficie e o rumo dos dedos; os passos, o sangue e a poeira usam)
    const TQ = { p: V(), n: V(), d: V(), sup: 'chao' }, toque = p => { TQ.p.copy(p.p); TQ.n.copy(p.n); TQ.d.set(Math.sin(p.yaw), 0, Math.cos(p.yaw)); TQ.sup = su ? su.tipo : 'chao'; if (su) { TQ.p.applyMatrix4(su.H); TQ.d.applyQuaternion(p.qn).applyQuaternion(su.q); TQ.n.applyQuaternion(su.q); } return TQ; };
    const pisa = (i, mao) => { assenta(mao ? H[i] : P[i]); if (mao) { if (Math.max(G.W.q, G.W.po) > 0.5 && G.zf.hq[i][3] < 0.5) { M.tapas++; G.ultMao = i; const q = toque(H[i]); (G.pMao || (G.pMao = V())).copy(q.p); if (M.aoTocar) M.aoTocar(i, q, G.v); } return; } M.pisadas++; G.ultimo = i; const q = toque(P[i]); (G.pPe || (G.pPe = V())).copy(q.p); if (M.aoPisar) M.aoPisar(i, q, G.v); };
    // o lugar de cada membro no ciclo: em pe (um pe, o outro), de quatro devagar (um membro de cada vez) e galopando (os dois pes, depois as duas maos)
    const fase = (i, mao) => { const and = mao ? 0.27 + i * 0.5 : i * 0.5, gal = mao ? 0.50 + i * 0.13 : i * 0.10, f = mix(mao ? 0.25 + i * 0.5 : i * 0.5, mix(and, gal, G.gal), Math.max(G.W.q, G.W.po)); return mix(f, G.zf.fs[mao * 2 + i], G.zf.fk); };

    // passos: andando, os membros seguem um ciclo (no ar, ou grudado no chao); parado, so da um passinho quando o corpo girou ou saiu do lugar
    function passos(dt) {
      const e = esc(), v = G.v / e, q = Math.max(G.W.q, G.W.po), z = G.zf; G.anda = G.anda ? v > 0.10 : v > 0.20; G.gal += (sv(v, 1.9, 2.9) - G.gal) * Math.min(1, dt * 5);
      const longe = P.some((p, i) => { casaPe(i, A, 0); return Math.hypot(A.x - p.p.x, A.z - p.p.z) > 1.9 * e || Math.abs(p.p.y - base()) > 1.3; }); if (solto || longe || M.fixo) { replanta(); if (M.fixo) return; }
      const cic = mix(1.12 + 0.46 * v, 0.95 + 0.38 * v, q) * e * Math.max(0.12, z.cad), bal = lim(mix(mix(0.37, 0.57, sv(v, 1.7, 4.4)), mix(0.32, 0.56, G.gal), q) + z.bal, 0.12, 0.86); G.bal = bal;
      if (G.anda) {
        if (!G.andava) { const at = P.map((p, i) => { casaPe(i, A, 0); return (p.p.x - A.x) * G.vx + (p.p.z - A.z) * G.vz; }); G.f = at[0] <= at[1] ? 0 : 0.5; } // comeca com o pe que ficou para tras
        G.f = frac(G.f + G.v * dt / cic);
      }
      G.andava = G.anda;
      for (let i = 0; i < 2; i++) membro(P[i], i, 0, dt, e, v, cic, bal * (1 + (i ? -0.12 : 0.20) * G.W.manca));
      for (let i = 0; i < 2; i++) { const p = H[i]; if (q < 0.02) { finca(p, i, casaMao, base()); continue; } casaMao(i, A, 0); if (Math.hypot(A.x - p.p.x, A.z - p.p.z) > 1.7 * e) finca(p, i, casaMao, base()); membro(p, i, 1, dt, e, v, cic, bal); }
    }
    function membro(p, i, mao, dt, e, v, cic, bal) {
      const z = G.zf, s = i ? 1 : -1, q = Math.max(G.W.q, G.W.po), casa_ = mao ? casaMao : casaPe, abre = (mao ? 0.30 : 0.13) + (mao ? 0 : z.ab), corre = sv(v, 2.4, 4.4), cai = mao ? 0 : G.W.manca * (i ? 0 : 1), fb = mao ? 0.24 : Math.max((0.52 + 0.14 * G.W.chao) * G.W.q, z.pon * 0.95, z.pe[i][3]);
      if (!mao && z.arr[i] > 0.5) { // perna morta: vem raspando atras do corpo
        casa_(i, p.para, 0); p.para.y = alt(p.para.x, p.para.z, base()); const k = Math.min(1, dt * (3 + 5 * v)); p.p.lerp(p.para, k); p.yaw += volta(RY + s * 0.10 - p.yaw) * k; p.ar = false; p.rol = p.alto = p.dedo = 0; p.fi += (z.pe[i][3] - p.fi) * Math.min(1, dt * 9); assenta(p); return;
      }
      if (G.anda) {
        const ph = frac(G.f + fase(i, mao) + 1);
        if (ph < bal) {
          if (!p.ar) { p.ar = true; p.ini = ph / bal; p.de.copy(p.p); p.yawDe = p.yaw; p.fi0 = p.fi; }
          p.k = lim((ph / bal - p.ini) / Math.max(0.12, 1 - p.ini), 0, 1); const vn = Math.max(0.2, G.v), falta = (bal - ph) * cic / vn, av = Math.min(0.60 * e, (1 - bal) * cic * 0.5);
          casa_(i, p.para, 0.02); p.para.x += G.vx * falta + G.vx / vn * av; p.para.z += G.vz * falta + G.vz / vn * av; p.rol = 0;
        } else { if (p.ar) { p.p.copy(p.para); p.ar = false; pisa(i, mao); } p.rol = (ph - bal) / (1 - bal); }
      } else {
        p.rol = 0; casa_(i, p.para, 0);
        if (!p.ar) { const o = (mao ? H : P)[1 - i], er = Math.hypot(p.para.x - p.p.x, p.para.z - p.p.z) / e, ey = Math.abs(volta(RY + s * abre - p.yaw)); casa_(1 - i, A, 0); const ero = Math.hypot(A.x - o.p.x, A.z - o.p.z) / e; if (!o.ar && (er > 0.17 || ey > 0.42) && er + ey * 0.4 >= ero) { p.ar = true; p.k = 0; p.de.copy(p.p); p.yawDe = p.yaw; p.fi0 = p.fi; } }
        if (p.ar) { p.k = Math.min(1, p.k + dt / (mao ? 0.30 : 0.36)); if (p.k >= 1) { p.p.copy(p.para); p.p.y = alt(p.p.x, p.p.z, base()); p.ar = false; pisa(i, mao); if (!mao && M.pisadas > 0) M.pisadas--; } }
      }
      if (p.ar) { // no ar: levanta o calcanhar, dobra o joelho e procura o chao com a ponta para cima
        const k = z.seco > 0.01 ? mix(p.k, sv(p.k, 0.36, 0.64), z.seco) : p.k, h = k * k * (3 - 2 * k); p.para.y = alt(p.para.x, p.para.z, base()); p.yaw = p.yawDe + volta(RY + s * (abre - 0.07 * corre) - p.yawDe) * h; p.p.lerpVectors(p.de, p.para, h); const arco = Math.sin(PI * Math.pow(k, mix(0.8, 0.62, corre)));
        if (su) { p.n.lerp(su.nrm(p.p.x, p.p.z, A), Math.min(1, dt * 14)).normalize(); p.qn.setFromUnitVectors(EY, p.n); }
        if (mao) { p.alto = arco * mix(0.13, 0.30, G.gal) * z.am * e + Math.max(0, Math.max(p.de.y, p.para.y) - p.p.y) * 0.9 * Math.sin(PI * k); p.fi = mix(p.fi0 || 0, fb, sv(k, 0.55, 1)) + Math.sin(PI * lim(k * 1.15, 0, 1)) * 0.95; p.dedo = arco; }
        else {
          p.alto = arco * (G.anda ? mix(0.085, mix(0.36, 0.30, q), corre) * (1 - 0.72 * cai) * z.al : 0.06) * e + Math.max(0, Math.max(p.de.y, p.para.y) - p.p.y) * 0.9 * Math.sin(PI * k);
          p.fi = mix(p.fi0 || 0, fb * 0.8, sv(k, 0.05, 0.6)) + Math.sin(PI * lim(k * 1.5, 0, 1)) * (0.75 * corre + 0.34 * cai) - 0.26 * (G.anda ? 1 - q * 0.8 : 0.3) * (1 - cai) * (1 - z.pend) * Math.sin(PI * sv(k, 0.45, 1.25)) + z.pend * arco * 0.85; p.dedo = -Math.max(0, p.fi) * 0.4 * (1 - k); }
      } else { if (su) { su.nrm(p.p.x, p.p.z, p.n); p.qn.setFromUnitVectors(EY, p.n); } p.alto = mao ? z.hq[i][2] * e : z.pe[i][2] * e; const sobe = sv(p.rol, 0.58, 1.0) * (mao ? 0.62 : mix(0.62, 0.95, corre)); p.fi += (Math.max(fb, G.anda ? sobe : 0) - p.fi) * Math.min(1, dt * 26); p.dedo = mao ? 0 : -Math.max(0, p.fi) * (p.alto > 0.02 ? 0.3 : 1); }
    }
    // tornozelo do pe i no mundo: girando sobre a "bola" do pe quando o calcanhar sobe
    const tornozelo = (i, o) => { const p = P[i], e = esc(), f = Math.max(0, p.fi), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), h = hA - BOLA_Y, fr = (PLANTA * (1 - Math.cos(f)) + h * Math.sin(f)) * e, al = (BOLA_Y + PLANTA * Math.sin(f) + h * Math.cos(f)) * e; o.set(sn * fr, p.alto + al, cs * fr); if (su) o.applyQuaternion(p.qn); return o.add(p.p); };
    // dois ossos (perna: sg 1, o joelho dobra para tras; braco: sg -1, o cotovelo dobra para a frente). Alvo e polo no mundo; a rotacao do primeiro osso sai em qa
    function dobra(a, La, Lb, alvo, polo, sg) {
      const e = esc(); La *= e; Lb *= e; a.parent.getWorldQuaternion(qP); S.copy(a.position).applyMatrix4(a.parent.matrixWorld);
      Dv.copy(alvo).sub(S); const d = lim(Dv.length(), 0.15 * e, La + Lb - 0.004 * e); Dv.normalize(); const x = (La * La - Lb * Lb + d * d) / (2 * d), h = Math.sqrt(Math.max(1e-6, La * La - x * x));
      C.copy(polo).addScaledVector(Dv, -polo.dot(Dv)); if (C.lengthSq() < 1e-6) C.set(0, 0, 1); C.normalize().multiplyScalar(h).addScaledVector(Dv, x); U.copy(C).normalize(); F.copy(Dv).multiplyScalar(d).sub(C).normalize(); const kn = Math.acos(lim(U.dot(F), -1, 1));
      Yv.copy(U).negate(); Zv.copy(F).addScaledVector(U, -F.dot(U)); if (Zv.lengthSq() < 1e-7) Zv.copy(polo).negate(); Zv.normalize(); if (sg > 0) Zv.negate(); Xv.crossVectors(Yv, Zv); qW.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)); qa.copy(qP).invert().multiply(qW); return sg * kn;
    }
    // o braco i alcanca um ponto (pulso no mundo) com a mao numa direcao (d: dedos, n: para onde olha a palma), com o peso k
    function alcanca(i, k, pulso, d, n, polo, f1, f2) {
      if (k < 0.004) return; const b = bracos[i], ex = dobra(b.ombro, 0.82, 0.86, pulso, polo, -1); tronco.getWorldQuaternion(qc); b.ombro.quaternion.slerp(qa, k); b.ante.rotation.x = mix(b.ante.rotation.x, ex, k);
      qc.multiply(b.ombro.quaternion).multiply(b.ante.quaternion); Yv.copy(d).normalize().negate(); Zv.copy(n).negate(); Zv.addScaledVector(Yv, -Zv.dot(Yv)); if (Zv.lengthSq() < 1e-6) Zv.set(0, 1, 0); Zv.normalize(); Xv.crossVectors(Yv, Zv); qT.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)).premultiply(qc.invert());
      const an = qT.angleTo(qb.identity()); if (an > 1.75) qT.copy(qb.identity().slerp(qT, 1.75 / an)); b.ante.ponta.quaternion.slerp(qT, k); if (f1 === undefined) return;
      for (let j = 0; j < 4; j++) { const dd = dedos[i * 4 + j], v = 1 + 0.14 * sen(j * 2.3 + i); dd.f1.rotation.x = mix(dd.f1.rotation.x, f1 * v, k); dd.f2.rotation.x = mix(dd.f2.rotation.x, f2 * v, k); }
    }
    // pe nivelado com o chao (ou com a parede), ou solto, se a canela esta deitada; nas cenas, acompanha a pose que a cena mandou
    const qPe = QT(), qN = QT(), vD = V(), vU = V();
    function nivela(i) {
      const alvo = hd ? hd.pes[i] : pernas[i].canela.ponta, base = hd ? pernas[i].canela.ponta : pernas[i].canela, p = P[i], cena = !!J.poseCriatura || !!M.emPose || G.quadro !== M._quadro || M.queda > 0.02, sp = !cena && M.sup && M.sup.ativo ? M.sup : null; let yaw = p.yaw, fi = p.fi, dedo = p.dedo;
      base.getWorldQuaternion(qPe); vD.set(0, -1, 0).applyQuaternion(qPe); const teto = cena && vD.y > 0.12; if (sp) vU.copy(p.n).applyQuaternion(sp.q); else vU.set(0, 1, 0); const emPe = sv(teto ? vD.y : -vD.dot(vU), 0.10, 0.50);
      if (cena) { vD.set(0, 0, 1).applyQuaternion(teto ? qPe : grupo.quaternion); yaw = Math.atan2(vD.x, vD.z) + (teto ? 0 : (i ? 1 : -1) * 0.13); fi = 0; dedo = 0; }
      qN.setFromEuler(eu.set(fi, yaw, teto ? PI : 0, 'YXZ')); if (sp) qN.premultiply(p.qn).premultiply(sp.q); if (hd) qN.multiply(hd.pe0[i]); qN.premultiply(qPe.invert());
      const r0 = hd ? hd.rel0[i] : qb.set(0, 0, 0, 1), an = qN.angleTo(r0), mx = 1.05 + 0.35 * Math.max(G.W.q, G.W.po) * (cena ? 0 : 1); if (an > mx) qN.copy(qb.copy(r0).slerp(qN, mx / an));
      qPe.copy(r0).multiply(qW.setFromAxisAngle(EX, 0.45)); alvo.quaternion.copy(qPe).slerp(qN, emPe); if (hd) hd.pontas[i].rotation.x = dedo * emPe;
    }
    if (hd) hd.ligar(nivela);
    // o leque de orelhas do lado i: l = aberto (1) ou colado para tras (0); f = tremelique; tr = vibracao de quem escuta
    function orelha(i, l, f, tr) {
      const s = i ? 1 : -1, [o1, o2, o3] = hd.orelhas[i], fecha = 1 - l;
      o1.rotation.set(-0.24 * fecha + f * 0.10, s * (fecha * 0.52 - 0.10 * l + f * 0.26 + tr), s * (-0.10 * l - f * 0.12)); o2.rotation.set(0.16 * fecha, s * (fecha * 0.70 - 0.20 * l + f * 0.34 + tr * 2), s * (0.34 * fecha - 0.16 * l - f * 0.16)); o3.rotation.set(0.10 * fecha, s * (fecha * 0.55 - 0.22 * l + f * 0.40 - tr * 2), s * (0.50 * fecha - 0.24 * l + f * 0.18));
    }
    const leque = (l, t) => { if (hd) for (let i = 0; i < 2; i++) orelha(i, l, 0, Math.sin(t * 38 + i * 2) * 0.014 * l); };
    const crac = f => { if (M.aoEstalar) M.aoEstalar(f); };

    // para onde a cabeca vai: congela, vira de estalo para o som, deita devagar para um lado (quase 90 graus) e, de repente, estala para o outro
    function olhar(dt, est, ouv, proc, caca, Ln) {
      G.tOlha -= dt; const fo = M.foco, rumoF = fo ? lim(volta(Math.atan2(fo.x - M.pos.x, fo.z - M.pos.z) - M.ry), -1.25, 1.25) : 0, s1 = R() < 0.5 ? -1 : 1; G.rumoF = rumoF;
      if (G.tOlha <= 0) {
        const y0 = G.olhaY, z0 = G.olhaZ; G.passoO = (G.passoO || 0) + 1;
        if (M.modo === 'grita') { G.olhaW = 26; G.olhaY = 0; G.olhaZ = 0; G.olhaX = 0; G.tOlha = 0.1; G.chac = Math.max(G.chac, 0.30); }
        else if (M.modo === 'cheira') { G.ladoC = G.ladoC ? -G.ladoC : s1; const sec = R() < 0.22; G.olhaW = sec ? 24 : 1.7; G.olhaY = G.ladoC * (0.12 + 0.22 * R()); G.olhaZ = -G.ladoC * (0.30 + 0.45 * R()); G.olhaX = (R() * 2 - 1) * 0.10; G.tOlha = sec ? 0.5 + R() * 0.5 : 1.3 + R() * 0.9; } // cheira um lado do rosto, depois o outro
        else if (M.modo === 'parado') { G.olhaW = 0.9; G.olhaY = (R() * 2 - 1) * 0.18; G.olhaZ = s1 * (0.10 + 0.30 * R()); G.olhaX = 0.16 + 0.10 * R(); G.tOlha = 2.6 + R() * 3; if (R() < 0.20) { G.chac = 0.42; crac(0.6); } } // morta em pe: a cabeca pendurada, e um tranco de vez em quando
        else if (M.modo === 'armario' || M.modo === 'murro' || M.modo === 'abre') { G.ladoA = G.ladoA ? -G.ladoA : s1; G.olhaW = 1.9; G.olhaY = G.ladoA * 1.08; G.olhaZ = -G.ladoA * 0.30; G.olhaX = 0.04; G.tOlha = 2.4 + R() * 1.5; } // uma orelha na madeira, depois a outra
        else if (est === 'ouvindo' || M.modo === 'espia' || M.modo === 'alto') {
          if (G.passoO % 2) { G.olhaW = 1.5 + R() * 0.7; G.olhaZ = (z0 > 0.05 ? -1 : z0 < -0.05 ? 1 : s1) * (0.80 + 0.50 * R()); G.olhaY = lim(y0 * 0.6 + (R() * 2 - 1) * 0.35, -1.1, 1.1); G.olhaX = (R() * 2 - 1) * 0.16; G.tOlha = 1.5 + R() * 1.3; } // deita devagar
          else { G.olhaW = 27; G.olhaZ = -z0 * (0.25 + 0.5 * R()); G.olhaY = R() < 0.55 ? rumoF : (R() * 2 - 1) * 1.0; G.olhaX = (R() * 2 - 1) * 0.20; G.tOlha = 0.55 + R() * 1.1; } // estala
        } else if (est === 'cacando') { G.olhaW = 20; G.olhaY = rumoF * 0.8; G.olhaZ = s1 * (0.05 + 0.18 * R()); G.olhaX = 0; G.tOlha = 0.25 + R() * 0.5; if (R() < 0.22) G.chac = 0.42; } // sacode a cabeca inteira
        else if (est === 'investigando' || est === 'procurando') { G.olhaW = R() < 0.45 ? 22 : 4; G.olhaY = R() < 0.4 ? rumoF : (R() * 2 - 1) * 0.95; G.olhaZ = s1 * R() * 0.55; G.olhaX = (R() * 2 - 1) * 0.16; G.tOlha = 0.6 + R() * 1.4; }
        else { G.olhaW = R() < 0.30 ? 24 : 1.8; G.olhaY = (R() * 2 - 1) * 0.50; G.olhaZ = s1 * (0.10 + 0.45 * R()); G.olhaX = 0.10 + (R() * 2 - 1) * 0.16; G.tOlha = 1.2 + R() * 3.0; } // vagando: a cabeca pende, morta
        if (G.olhaW > 15 && est !== 'cacando') { const m = (Math.abs(G.olhaY - y0) + Math.abs(G.olhaZ - z0)) * G.zf.lv; if (m > 0.55) crac(lim(m / 1.8, 0.35, 1)); }
        if (R() < 0.6) { const k = R() < 0.5 ? 0 : 1; G.flick[k].v += 9 + R() * 8; }
      }
    }
    // mudou de superficie: os pes e as maos continuam grudados no mesmo ponto do mundo
    function muda(s) { for (const p of TODOS) { p.p.applyMatrix4(s.delta); p.de.applyMatrix4(s.delta); p.yaw += s.dYaw; p.yawDe += s.dYaw; if (!su) { p.n.set(0, 1, 0); p.qn.set(0, 0, 0, 1); } } if (s.dYaw) { const c = Math.cos(s.dYaw), n = Math.sin(s.dYaw), x = G.vx; G.vx = x * c + G.vz * n; G.vz = -x * n + G.vz * c; } if (s.salta) { G.x = VP.x; G.z = VP.z; G.ry = VP.ry; } }

    const CT = { op: [0, 0], av: [0, 0], g: 0, G, M, R, crac }; // o que os jeitos enxergam
    function pose(dt, t, v, Q) {
      if (hd && hd.cabelo) hd.cabelo.soma(dt); const est = M.estado, W = G.W, vai = (k, alvo, r) => (W[k] += (alvo - W[k]) * Math.min(1, dt * r)), e = esc(), idt = 1 / Math.max(dt, 1e-3), modo = Q > 0.01 ? '' : M.modo || '', ps = M.post, Ln = 1 - Q;
      const sp = M.sup; su = sp && sp.ativo ? sp : null; if (su) { VP.x = su.vp.x; VP.y = su.vp.y; VP.z = su.vp.z; VP.ry = su.vp.ry; } else { VP.x = M.pos.x; VP.y = M.pos.y; VP.z = M.pos.z; VP.ry = M.ry; } if (sp && sp.mudou) muda(sp);
      const noAr = su ? su.ar : 0; if (noAr > 0.03) solto = true; const EST = J.estilos, jeito = EST ? EST.atual(M, G, Q, dt) : null, posJ = jeito && jeito.pos;
      const caca = vai('caca', est === 'cacando' ? 1 : 0, 5), ouv = vai('ouv', est === 'ouvindo' && modo !== 'parado' && modo !== 'sobe' && modo !== 'desce' && !(modo === 'raiva' && M._tModo < 1.7) ? 1 : 0, 7), raiva = vai('raiva', modo === 'raiva' && M._tModo < 1.6 ? 1 : 0, 9), proc = vai('proc', est === 'investigando' || est === 'procurando' ? 1 : 0, 4), come = vai('come', est === 'comendo' ? 1 : 0, 6);
      const chao = vai('chao', modo === 'chao' ? 1 : 0, 3.2), alto = vai('alto', modo === 'alto' ? 1 : 0, 2.6), espia = vai('espia', modo === 'espia' ? 1 : 0, 3.4), arm = vai('arm', modo === 'armario' || modo === 'murro' || modo === 'abre' ? 1 : 0, 3.6), morta = modo === 'parado' ? 1 : 0, chei = vai('chei', modo === 'cheira' || modo === 'grita' ? 1 : 0, 2.6), gri = modo === 'grita' ? 1 : 0;
      const perto = M.perto === undefined ? 99 : M.perto, bote = vai('bote', est === 'cacando' && perto < 2.7 && !(M.reacao > 0) && !su ? 1 : 0, perto < 2.7 ? 7 : 3);
      const podeQ = !(hd && hd.taco) && Q < 0.01; let querQ = podeQ && (modo === 'quatro' || modo === 'chao' || su || est === 'comendo' || ((modo === 'cheira' || modo === 'grita') && M.modoId === 1)) ? (est === 'cacando' && !su ? sv(ps.frente === undefined ? 2 : ps.frente, 0.65, 1.15) : 1) : 0; if (posJ && podeQ && est !== 'comendo') querQ = posJ === 'quatro' ? querQ || 1 : 0;
      W.q = lim(G.mq.vai(querQ, querQ > W.q ? 8.5 : 9.5, 1, dt), 0, 1); W.po = lim(G.mp.vai(posJ === 'ponte' && podeQ ? 1 : 0, 6.5, 1, dt), 0, 1); const q = W.q, po = W.po, qq = Math.max(q, po), q1 = 1 - qq;
      G.tEst += dt; if (est !== G.estadoAnt) { G.tEst = 0; if (est === 'ouvindo') { G.estalo = 0.75; G.tOlha = 0.10; G.passoO = 1; } if (est === 'cacando') { G.cx.v -= 6; G.leque.forEach(l => { l.v += 5; }); G.tOlha = 0; G.chac = 0.35; } G.estadoAnt = est; }
      // velocidade de verdade (suave), aceleracao e giro
      const vx = (VP.x - G.x) * idt, vz = (VP.z - G.z) * idt, kv = Math.min(1, dt * 9), v0 = G.v; G.x = VP.x; G.z = VP.z; if (Math.hypot(vx, vz) < 12) { G.vx += (vx - G.vx) * kv; G.vz += (vz - G.vz) * kv; } G.v = Math.hypot(G.vx, G.vz); G.ac += (lim((G.v - v0) * idt, -8, 8) - G.ac) * Math.min(1, dt * 6);
      G.giro += (lim(volta(VP.ry - G.ry) * idt, -4, 4) - G.giro) * Math.min(1, dt * 7); G.ry = VP.ry;
      const vn = G.v / e, a = sv(vn, 0.08, 0.9), corre = sv(vn, 2.4, 4.4), Es = M.espreita * q1, manca = vai('manca', (est === 'vagando' || est === 'procurando') && vn < 2 && qq < 0.1 && !jeito ? 1 : 0, 3), vao = ps.porta * sv(ps.cabeca, 0.75, 1.3);
      { const d = volta(G.zf.yaw * Ln - G.yaw); G.yaw = volta(G.yaw + lim(d * Math.min(1, dt * 6), -5.5 * dt, 5.5 * dt)); } RY = VP.ry + G.yaw; grupo.rotation.y = RY; if (su) { grupo.position.set(VP.x, VP.y + Q * 0.13, VP.z); su.grav(RY); }
      passos(dt); const g = G.f * 2 * PI, bal = G.bal || 0.4, gal = G.gal * a, fg = x => Math.cos(2 * PI * (G.f - x));
      // avanco de cada pe em relacao ao quadril (-1 atras .. 1 na frente): os bracos e o tronco respondem a ele
      const sn = sen(RY), cs = Math.cos(RY), av = P.map(p => lim(((p.p.x - VP.x) * sn + (p.p.z - VP.z) * cs) / (0.55 * e) + 0.95 * q - 0.55 * po, -1, 1) * a), dif = (av[1] - av[0]) * 0.5;

      // ================= os valores de base =================
      const z = G.z0; z.cad = z.al = z.am = z.es = z.lv = z.bw = z.par = z.pg = 1; z.comp = 0.8; z.bal = z.pl = z.pf = z.ab = z.pon = z.seco = z.pend = z.ml = z.fk = z.yaw = z.rx = z.rz = z.ny = z.nz = z.hk = z.hd = z.cy = z.cz = z.cx = z.vib = 0; z.h0 = -1.15; z.h1 = 0.6; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.25; z.fs[3] = 0.75; for (let i = 0; i < 2; i++) { z.pe[i].fill(0); z.hq[i].fill(0); z.d[i].fill(0); z.arr[i] = 0; z.m[i].k = 0; }
      // ---- respiracao: funda e lenta parado, curta cacando; escutando, prende o ar
      G.resp = (G.resp || 0) + dt * mix(1.55, 5.6, Math.max(caca, corre * 0.8)) * (1 - ouv * 0.72); const rs = sen(G.resp) * mix(0.022, 0.044, caca) * (1 - ouv * 0.7); peito.scale.set(1 + rs, 1 + rs * 0.12, 1 + rs * 1.5);
      // ---- quadril: gira com a perna da frente, cai para o lado do pe que esta no ar, sobe e desce a cada passo; mancando, desaba para o lado da perna ruim
      const apoio = P[0].ar && !P[1].ar ? 1 : P[1].ar && !P[0].ar ? -1 : 0; G.lado = (G.lado || 0) + (apoio - (G.lado || 0)) * Math.min(1, dt * mix(6, 13, corre));
      const parado = (1 - a) * Ln, troca = sen(t * 0.43 + 1.3) + 0.4 * sen(t * 0.19), psT = su ? 0 : 1, agacha = Math.max(ps.teto, ps.descer * 0.3, ps.porta * 0.75 * (1 - 0.45 * espia)) * q1 * psT, ruim = Math.max(0, -G.lado) * manca * a;
      M.agacha = Q < 0.01 ? agacha : 0; G.decl += (lim(((H[0].p.y + H[1].p.y) - (P[0].p.y + P[1].p.y)) * 0.5 / (1.05 * e), -0.9, 0.9) * (1 - 2 * po) - G.decl) * Math.min(1, dt * 7);
      const bob = Math.cos(4 * PI * (G.f - (corre > 0.5 ? 0 : bal * 0.5))) * mix(0.022, 0.050, corre) * a;
      const hy1 = -0.050 - 0.030 * a - 0.075 * caca - 0.045 * corre - 0.150 * Es - 0.255 * M.agacha - 0.05 * ouv + bob + rs * 0.12 * parado - 0.055 * ruim + 0.075 * alto - 0.10 * arm - 0.12 * espia - 0.10 * bote - 0.06 * chei;
      const medio = lim((P[0].p.y + P[1].p.y) * 0.5 - base(), -0.7, 0.7) * 0.9, medioS = su ? lim((P[0].p.y + P[1].p.y + H[0].p.y + H[1].p.y) * 0.25 - base(), -0.7, 0.7) : medio, hyQ = mix(-0.40 + 0.03 * sen(4 * PI * G.f) * a, -0.36 + 0.055 * Math.cos(4 * PI * (G.f - 0.03)), gal) - 0.13 * chao - 0.26 * come + medioS, hyP = -0.42 + 0.03 * sen(4 * PI * G.f) * a + medioS;
      z.hy = mix(mix(mix(hy1, hyQ, q), hyP, po), 0, Q);
      z.qy = dif * mix(0.24, 0.34, qq) + lim(G.giro * 0.05, -0.2, 0.2); z.qz = G.lado * mix(0.055, 0.10, manca) * a * q1 + troca * 0.030 * parado + (qq > 0.01 ? qq * (1 - gal) * a * 0.12 * sen(g) : 0);
      z.qx = mix(mix(0.05 + 0.09 * caca + 0.10 * Es, mix(0.62 + 0.10 * chao, 0.60 + 0.30 * fg(0.90), gal), q), -1.02, po);
      const fr = su || ps.frente === undefined ? 2.8 : ps.frente; z.hx = G.lado * mix(0.050, 0.022, corre) * a * q1 + troca * 0.030 * parado; z.hz = mix(mix(-0.045 * Es - 0.03 * caca - 0.05 * M.agacha, -0.50 + 0.06 * chao, q), -0.10, po); const rec = lim(1.30 - fr, 0, 0.45) * (1 - chei) * q;
      // ---- tronco curvado (perto da parede ele se endireita; na porta se dobra); de quatro, deitado para a frente, com a espinha que encolhe e estica no galope
      const inc0 = X.inc(), incAnim = inc0 + 0.05 * a + 0.27 * caca + 0.24 * Es - 0.06 * ouv + sen(G.resp + 0.6) * 0.016 + lim(G.ac * 0.030, -0.14, 0.16) * a + 0.13 * manca * a - 0.40 * alto + 0.10 * arm - 0.10 * espia - 0.16 * bote;
      let inc = incAnim;
      let incL = 9; if (Q < 0.01) { if (!su) { incL = mix(Math.max(0.12, Math.asin(lim((ps.cabeca - 0.62) / 0.98, 0, 1))), 2, Math.max(vao, espia)); inc = Math.min(incAnim, incL); inc -= (inc - inc0 * 0.35) * Math.max(ps.descer * 0.5, ps.teto * 0.75) * (1 - vao); inc += vao * 0.20 * (1 - espia); } } else inc = mix(inc, -0.04, Q);
      const incQ = mix(1.36 + 0.05 * sen(4 * PI * G.f) * a, 1.27 + 0.17 * fg(0.28), gal) + 0.58 * chao + 0.42 * come - Math.atan(G.decl) * 0.9 - 0.05 * sen(G.resp); z.inc = mix(mix(inc, incQ, q) + raiva * (0.20 + 0.42 * sen(t * 11)) + G.chIn * chei * q1, -1.62 - 0.05 * sen(4 * PI * G.f) * a + Math.atan(G.decl) * 0.9, po);
      z.ty = -dif * mix(0.40, 0.60, qq) - z.qy * 0.6 * Ln; z.tz = (-z.qz * 1.5 - G.lado * 0.03 * a - lim(G.giro * vn * 0.018, -0.12, 0.12)) * q1 - z.qz * 1.8 * qq + ruim * 0.14 * q1;
      // cacando em pe: um braco se estica para agarrar enquanto o outro arma o bote; o tronco torce junto
      G.tAlc -= dt; if (G.tAlc <= 0) { G.tAlc = 0.75 + R() * 0.9; G.alcA = 1 - G.alcA; } const alc = lim(G.alc.vai(G.alcA, 9, 0.75, dt), -0.1, 1.1), cE = caca * q1; z.ty -= (alc * 2 - 1) * 0.34 * cE * (1 - bote);
      const lE = M.ladoEspia || 1; z.tz -= lE * 0.46 * espia * q1; z.ty += lE * 0.10 * espia * q1;
      // ---- cabeca
      olhar(dt, est, ouv, proc, caca, Ln);
      if (R() < dt * (proc > 0.5 ? 0.40 : ouv > 0.5 ? 0.10 : 0.20) * Ln * G.zf.lv) { G.cy.v += (R() < 0.5 ? -1 : 1) * (7 + R() * 7); G.cz.v += (R() * 2 - 1) * 9; G.cx.v += (R() * 2 - 1) * 5; G.flick.forEach(f => { f.v += 8 + R() * 8; }); }
      if ((est === 'ouvindo' || est === 'procurando') && M.fareja <= 0 && R() < dt * 0.16) M.fareja = 1.5; if (modo === 'cheira' && M.fareja <= 0 && (G.tFar = (G.tFar || 0) - dt) <= 0) { M.fareja = 0.75; G.tFar = R() < 0.4 ? 0.9 + R() * 0.7 : 0.12; } M.fareja = Math.max(0, M.fareja - dt); const fj = M.fareja > 0 ? sen(M.fareja / 1.5 * PI) : 0;
      let px = 0.20 + 0.18 * Es + 0.10 * caca - 0.06 * ouv - 0.10 * fj + 0.16 * manca - 0.16 * alto + 0.04 * espia; px -= px * ps.aperto * 0.8 * psT; z.nx = mix(mix(px, mix(lim(0.62 - z.inc, -0.95, 0.4), 0.60, Math.max(chao, come * 0.55)), q), -0.62, po);
      z.mira = mix(mix(mix(0.10, 0.03, Math.max(ouv, caca)) + 0.05 * Es + 0.30 * manca * (1 - proc) + 0.10 * alto + 0.42 * morta, -0.05 + 0.30 * proc * (1 - chei), q) * (1 - chei), 1.05 + 0.28 * sen(t * 9.5), come) - fj * 0.42 + sen(t * 24) * 0.035 * fj; // para onde o rosto aponta, no mundo (positivo = para baixo)
      z.hk = po; z.hd = -0.92; z.nz = -lE * 0.30 * espia * q1; z.cz = -lE * 0.55 * espia * q1;
      // ---- queixo: estala quando para para escutar; escancara cacando
      G.estalo = Math.max(0, G.estalo - dt); const est3 = G.estalo > 0 ? Math.pow(Math.abs(sen(G.estalo * 17)), 3) * 0.20 : 0;
      z.boca = mix(mix(0.035 + 0.05 * Math.max(0, sen(G.resp)) + est3 + fj * 0.05 + proc * 0.07 + 0.10 * alto + 0.16 * chao, 0.52 + 0.13 * sen(t * 7.3) + 0.06 * sen(t * 23) + 0.16 * gal * q + (0.38 + 0.08 * sen(t * 33)) * bote, Math.max(caca, raiva)) + 0.25 * raiva + chei * (gri ? 0.86 + 0.10 * sen(t * 47) : 0.10 + 0.09 * sen(t * 0.9) + 0.02 * sen(t * 21)), 0.16 + 0.55 * Math.abs(sen(t * 8.5)), come);
      z.ore = mix(mix(0.42, 0.82, proc), 1, Math.max(ouv, espia, arm)) * (1 - Math.max(caca, gri)) + 0.04 * caca;
      // ---- bracos: compridos e soltos; os alvos sao no MUNDO (o braco e filho do tronco: curvar o tronco tambem gira o braco)
      const ab = Math.max(ps.aperto * psT, lim((M.virando - 0.35) / 0.6, 0, 1)) * (1 - bote * 0.7);
      for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, op = av[1 - i], ga = sen(2 * PI * G.f + (i ? 0 : PI) + 0.5), al = i ? alc : 1 - alc, morto = i ? 0 : manca; let ox = -0.10 - 0.42 * op * (1 - 0.6 * morto), oz = 0.13 + 0.05 * a, ex = -0.30 - 0.20 * Math.max(0, op) - 0.05 * a + 0.20 * morto, pu = 0.16 + 0.10 * op, tw = 0.85;
        const m2 = (k, x, zz, el, w, tt) => { if (k < 1e-3) return; ox = mix(ox, x, k); oz = mix(oz, zz, k); ex = mix(ex, el, k); pu = mix(pu, w, k); tw = mix(tw, tt, k); };
        m2(Es, -0.72 + 0.14 * sen(t * 0.9 + i * 2.4) - 0.16 * op, 0.20, -1.06 + 0.16 * sen(t * 0.7 + i), -0.42, 0.25);     // espreitando: maos na frente, tateando o ar
        m2(ouv * (1 - alto), -0.26 - 0.16 * i, 0.12, -1.55 + 0.22 * i, 1.00, 0.60);                                        // escutando: bracos recolhidos, maos moles penduradas na frente do peito
        m2(alto, 0.04, 0.10, -0.10, 0.05, 0.75);                                                                           // esticado: bracos mortos ao lado do corpo
        m2(corre * (1 - caca), -0.55 - 0.45 * op, 0.20, -0.95, 0.10, 0.4);
        m2(cE, mix(0.26 + 0.28 * ga, -1.22 + 0.16 * ga, al), mix(0.42, 0.02, al), mix(-1.75, -0.34 - 0.16 * ga, al), mix(0.30, -0.30, al), mix(0.55, 0.12, al)); // cacando: um agarra, o outro arma
        m2(bote, -1.12 + 0.10 * sen(t * 17 + i * 2), 0.52 - 0.22 * sen(t * 6 + i), -0.74 + 0.16 * sen(t * 13 + i), -0.42, -0.15);  // bote: os dois bracos abertos, fechando em cima de voce
        m2(raiva, -1.75 + 1.05 * sen(t * 13 + i * PI), 0.42, -0.75 + 0.45 * sen(t * 13 + i * PI + 1), 0.2, 0.2);                 // raiva: esmurra o ar, as paredes, o que tiver
        const bl = op * 0.14, pr = (x, el, k) => { if (k > 1e-3) { ox = mix(ox, x, k); ex = mix(ex, el, k); } };
        pr(-0.12 - bl, -0.5, ab * q1); if (psT) { pr(-0.45 - bl * 0.5, -1.0, ps.subir * 0.85); pr(-0.05 - bl, -0.35, ps.descer * 0.5); pr(-0.35, -1.25, vao * 0.9); oz *= 1 - Math.max(ps.lado, ps.porta) * 0.88; oz += 0.16 * ps.descer * (1 - ps.lado); } // rente a parede, subindo, descendo, agachado na porta
        const B = z.b[i]; B[0] = ox; B[1] = oz + rs * 0.9; B[2] = ex; B[3] = pu; B[4] = tw; void s;
      }
      z.jo = mix(mix(0.20 + 0.34 * Es + 0.30 * M.agacha + 0.12 * caca + 0.25 * arm + 1.3 * espia, mix(0.95, 0.42, gal) + 0.35 * chao, q), 0.55, po);

      // ================= o jeito dele (50 de andar, 15 de parede, 15 de escutar, 15 de espiar) =================
      const c = CT; c.dt = dt; c.t = t; c.g = G.f; c.a = a; c.v = vn; c.corre = corre; c.gal = gal; c.op[0] = av[1]; c.op[1] = av[0]; c.av[0] = av[0]; c.av[1] = av[1]; c.rs = rs; c.resp = G.resp; c.q = q; c.po = po; c.caca = caca; c.ouv = ouv; c.proc = proc; c.perto = perto; c.tm = M._tModo || 0; c.te = G.tEst; c.su = su; c.apoio = G.lado; c.dif = dif; c.alc = alc; c.e = e; c.inc0 = inc0; c.foco = G.rumoF || 0; c.lE = lE;
      const f = EST ? EST.mistura(jeito, z, c, Math.max(bote * 0.9, Q, su ? 0 : Math.max(ps.porta, ps.teto) * (modo === 'espia' ? 0 : 0.75))) : z; G.zf = f;
      if (!su && f !== z && q1 > 0.02) f.inc = mix(f.inc, Math.min(f.inc, incL), q1); // (com a parede na cara, nenhum jeito enfia a cabeca nela)
      const vib = f.vib * Ln, tv = k => sen(t * (41 + k * 7.3) + k * 2.1) * vib;

      // ---- bacia, tronco e cabeca
      corpo.position.x = f.hx * Ln + tv(1) * 0.006; corpo.position.z = (f.hz - rec) * Ln + G.chZ * chei; corpo.rotation.set(f.rx * Ln, 0, f.rz * Ln); quadril.rotation.set(f.qx * Ln, f.qy * Ln, f.qz * Ln);
      tronco.rotation.set(f.inc - quadril.rotation.x - corpo.rotation.x, f.ty * Ln + tv(2) * 0.04, f.tz * (Q < 0.01 ? 1 : Ln) + tv(3) * 0.05);
      G.chac = Math.max(0, G.chac - dt); if (raiva > 0.5 && G.chac < 0.1) G.chac = 0.42; const ch = G.chac > 0 ? sen(Math.min(1, G.chac / 0.42) * PI) : 0, wc = G.olhaW || 6, cy = (G.cy.vai(G.olhaY * Ln, wc, 0.68, dt)) * f.lv + f.cy * Ln + ch * sen(t * 52) * 0.42 + tv(4) * 0.10, cz = (G.cz.vai(G.olhaZ * Ln, wc, 0.62, dt)) * f.lv + (M.inclinacaoExtra || 0) + ch * sen(t * 47 + 1) * 0.34 + tv(5) * 0.12, cxm = G.cx.vai(G.olhaX * Ln, wc, 0.65, dt) * f.lv + f.cx * Ln;
      const kz = mix(0.25, 0.34, ouv); pescoco.rotation.set(f.nx * Ln, cy * 0.35 + f.ny * Ln, cz * kz + f.nz); const hx = mix(lim(f.mira - (f.inc + f.nx) * Ln, f.h0, f.h1), f.hd, f.hk);
      cabeca.rotation.set(hx * Ln + cxm + sen(t * 31) * 0.012 * (caca + 0.3 * ouv), cy * 0.75 - (tronco.rotation.y + quadril.rotation.y) * f.comp * Ln, cz * mix(0.85, 0.72, ouv) + f.cz - (tronco.rotation.z + quadril.rotation.z + corpo.rotation.z) * f.comp * Ln * (1 - espia * q1) + Q * 0.65);
      mandibula.rotation.x = f.boca * Ln + Q * (0.42 + sen(t * 1.3) * 0.1); guardaCabeca(dt, espia, Q, chao, come, e);

      // ---- orelhas: o leque abre para escutar, tremula, e gruda para tras na hora de cacar
      if (hd) for (let i = 0; i < 2; i++) {
        G.tFlick[i] -= dt; if (G.tFlick[i] <= 0) { G.tFlick[i] = mix(3.5, 1.1, Math.max(ouv, proc)) * (0.4 + R()); G.flick[i].v += 6 + R() * 7; }
        orelha(i, G.leque[i].vai(f.ore * Ln, 9, 0.6, dt), G.flick[i].vai(0, 26, 0.32, dt), ouv * sen(t * 38 + i * 2) * 0.012);
      }
      if (X.orelhas) X.orelhas.forEach((o, i) => { o.rotation.y = ouv * sen(t * 6 + i) * 0.25; });

      bracos.forEach((b, i) => {
        const s = b.s, B = G.br[i], [x0, z0, e0, p0, t0] = f.b[i], ox = x0 - f.inc, oz = s * z0, morto = i ? 0 : manca, w = mix(mix(7.2, 9.5, a), 15, Math.max(caca, ab * 0.6)) * (1 - 0.35 * morto) * f.bw, zt = mix(mix(0.42, 0.24, morto), 0.75, Math.max(caca, f.bw > 1.5 ? 1 : 0));
        const sx = B.x.vai(ox + lim(G.ac * 0.035, -0.2, 0.2), w, zt, dt), sz = B.z.vai(oz - s * lim(G.giro * s * 0.05, -0.16, 0.16), w, zt, dt), se = Math.min(-0.04, B.e.vai(e0, w * 1.15, zt, dt)), spu = B.p.vai(p0 - B.x.v * 0.05, w * 1.5, 0.5, dt), st2 = B.tw.vai(s * t0, 8, 0.8, dt);
        b.ombro.rotation.set(mix(sx, 0.06 + 0.05 * sen(t * 1.1 + i * 2), Q) + tv(6 + i) * 0.10, 0, mix(sz, s * (1.0 + i * 0.35 + sen(t * 0.7 + i) * 0.06), Q)); b.ante.rotation.set(mix(se, -0.22, Q), 0, 0); b.ante.ponta.rotation.set(lim(spu, -1.1, 1.25) * Ln + 0.3 * Q + tv(8 + i) * 0.2, st2, 0, 'YXZ');
      });
      // ---- dedos: nunca param; cacando viram gancho, o braco que alcanca abre a mao
      for (let k = 0; k < dedos.length; k++) { const d = dedos[k], i = k >> 2, al = i ? alc : 1 - alc, n = sen(t * 1.9 + d.fase) * 0.55 + sen(t * 4.7 + d.fase * 2.3) * 0.3, on = Math.max(Es, proc * 0.5), pul = sen(t * 9 + i * PI) * 0.5 + 0.5, tq = ouv * (R() < 0.02 ? 0.5 : 0), D = f.d[i], dv = 1 + 0.16 * sen((k & 3) * 2.3 + i);
        d.f1.rotation.x = mix(mix(mix(mix(0.26 + n * 0.12, 0.10 + n * 0.26, on), 0.42 + n * 0.10 + tq, ouv), mix(0.50 + pul * 0.2, -0.05 + n * 0.10, Math.max(al, bote)), caca), D[0] * dv + n * 0.07, D[2]) + Q * 0.2; d.f2.rotation.x = mix(mix(mix(mix(0.36 + n * 0.12, 0.42 + n * 0.22, on), 0.62 + n * 0.10, ouv), mix(0.95, 0.38 + pul * 0.20, Math.max(al, bote)), caca), D[1] * dv + n * 0.07, D[2]) + Q * 0.2; }

      // ---- pernas: o quadril abaixa se o pe ficou longe; cada perna alcanca o seu pe
      const hy = f.hy + G.chY * chei; corpo.position.y = G.y = hy + G.baixa + G.sobe; const fk = Math.max(sv(Q, 0.0, 0.25), noAr * 0.85); grupo.updateMatrixWorld(true);
      if (fk < 1) {
        let falta = 0; for (let i = 0; i < 2; i++) { tornozelo(i, AL[i]); S.copy(pernas[i].coxa.position).applyMatrix4(quadril.matrixWorld); const dh = Math.hypot(AL[i].x - S.x, AL[i].z - S.z), mx = Math.sqrt(Math.max(0.09, Math.pow((COXA + CANELA - 0.012) * e, 2) - dh * dh)), exc = (S.y - AL[i].y) - mx; falta = Math.max(falta, exc / e); }
        G.baixa += lim(-falta, -0.6, 0.02) * (falta > 0 ? Math.min(1, dt * 30) : Math.min(1, dt * 5)); if (falta <= 0) G.baixa += (0 - G.baixa) * Math.min(1, dt * 4); G.baixa = lim(G.baixa, -0.55, 0);
        corpo.position.y = G.y = hy + G.baixa + G.sobe; corpo.updateMatrixWorld(true);
        for (let i = 0; i < 2; i++) { const s = i ? 1 : -1, l = s * f.jo; S.copy(pernas[i].coxa.position).applyMatrix4(quadril.matrixWorld); const bx = qq * (1 - sv((S.y - AL[i].y) / e, 0.15, 0.55)); PO.set(sn + cs * l, 0.12 + 0.35 * q * (1 - gal) + 0.75 * po + 2.6 * bx, cs - sn * l).normalize(); const kn = dobra(pernas[i].coxa, COXA, CANELA, AL[i], PO, 1), cx = pernas[i].coxa, j = pernas[i].canela; cx.quaternion.copy(qa); j.rotation.set(kn, 0, 0); if (fk > 0) { cx.quaternion.slerp(qb.setFromAxisAngle(EX, noAr ? -1.2 - i * 0.3 : -0.35 - i * 0.25), fk); j.rotation.x = mix(kn, noAr ? 1.5 : 0.5 + i * 0.3, fk); } }
      } else { solto = true; pernas.forEach((p, i) => { p.coxa.rotation.set(-0.35 - i * 0.25, 0, (i ? 1 : -1) * 0.12); p.canela.rotation.set(0.5 + i * 0.3, 0, 0); }); }

      // ---- maos com lugar certo: no chao (de quatro), arrastando na parede, agarradas ao batente ou no esconderijo
      if (Q < 0.3) for (let i = 0; i < 2; i++) {
        const s = i ? 1 : -1, lx = cs * s, lz = -sn * s;
        { // arrasta a mao na parede (vagando e procurando)
          const D = i ? ps.parD : ps.parE, quer = !su && f.par > 0.5 && D !== undefined && D > 0.42 && D < 1.02 && (est === 'vagando' || est === 'procurando') && qq < 0.05 && a > 0.3 && Math.abs(G.yaw) < 0.4 && ps.porta < 0.15 && ps.subir < 0.1 && ps.descer < 0.1 && espia < 0.05 && !(hd && hd.taco && i) ? 1 : 0; G.par[i] += (quer - G.par[i]) * Math.min(1, dt * (quer ? 3.2 : 6)); if (quer) G.parD[i] += (D - G.parD[i]) * Math.min(1, dt * 9); const k = G.par[i] * Ln;
          if (k > 0.004) { const pg = PEGA[i], hh = (1.16 + 0.10 * sen(t * 0.7 + i) + 0.02 * sen(t * 9)) * e; pg.d.set(lx * 0.42 - sn * 0.70, 0.42, lz * 0.42 - cs * 0.70).normalize(); pg.n.set(lx * 0.90 + sn * 0.42, -0.05, lz * 0.90 + cs * 0.42).normalize(); pg.p.set(VP.x + lx * (G.parD[i] * e - 0.015) + sn * 0.16 * e, VP.y + hh, VP.z + lz * (G.parD[i] * e - 0.015) + cs * 0.16 * e).addScaledVector(pg.d, -0.30 * e); PO.set(lx * 0.35 - sn * 0.6, -0.9, lz * 0.35 - cs * 0.6); alcanca(i, sv(k, 0, 1), pg.p, pg.d, pg.n, PO, 0.10 + 0.05 * sen(t * 7 + i), 0.34); }
        }
        const kq = sv(qq, 0.05, 0.85) * (1 - noAr * 0.8) * (1 - lim(f.hq[i][3], 0, 1));
        if (kq > 0.004) { // mao no chao, arqueada como aranha (escutando o chao: palma aberta, colada); na ponte, virada para fora
          const p = H[i], ya = p.yaw + po * (PI - s * 0.75), fi = p.fi * (1 - 0.85 * chao), sy = Math.sin(ya), cy2 = Math.cos(ya), hw = mix(0.172 + 0.05 * sv(p.fi, 0.3, 0.9), 0.050, chao), ar = p.ar ? p.dedo : 0; Dv.set(sy * Math.cos(fi), -Math.sin(fi), cy2 * Math.cos(fi)); A.set(-sy * Math.sin(fi), -Math.cos(fi), -cy2 * Math.sin(fi)); AM.set(-sy * 0.12 * e, hw * e + p.alto, -cy2 * 0.12 * e); if (su) { Dv.applyQuaternion(p.qn); A.applyQuaternion(p.qn); AM.applyQuaternion(p.qn); } const d = PEGA[i].d.copy(Dv), n = PEGA[i].n.copy(A); AM.add(p.p);
          S.copy(bracos[i].ombro.position).applyMatrix4(tronco.matrixWorld); const bx = 1 - sv((S.y - AM.y) / e, 0.10, 0.55); PO.set(lx * 0.85 - sn * mix(0.45, 0.10, chao) * (1 - 1.6 * po), 0.40 + 0.60 * chao + 0.7 * po + 2.2 * bx, lz * 0.85 - cs * mix(0.45, 0.10, chao) * (1 - 1.6 * po)); alcanca(i, kq, AM, d, n, PO, mix(mix(-0.44, 0.30, ar), -0.02, chao), mix(mix(0.92, 0.45, ar), 0.06, chao)); }
        const pg = M.pega && M.pega[i], kp = pg ? sv(Math.max(espia, arm, chei) * (pg.k === undefined ? 1 : pg.k), 0, 1) * lim(f.pg, 0, 1) * (modo === 'espia' ? 1 : q1) : 0; // (batente, porta do armario: a inteligencia diz onde)
        if (kp > 0.004) { PO.set(pg.c ? pg.c[0] : lx * 0.8, pg.c ? pg.c[1] : -0.5, pg.c ? pg.c[2] : lz * 0.8); const pp = PEGA[i]; pp.d.set(pg.d[0], pg.d[1], pg.d[2]).normalize(); pp.n.set(pg.n[0], pg.n[1], pg.n[2]).normalize(); pp.p.set(pg.p[0], pg.p[1], pg.p[2]); if (su) { pp.p.applyMatrix4(su.Hi); qb.copy(su.q).invert(); pp.d.applyQuaternion(qb); pp.n.applyQuaternion(qb); PO.applyQuaternion(qb); } alcanca(i, kp, pp.p, pp.d, pp.n, PO, pg.f ? pg.f[0] : 0.5, pg.f ? pg.f[1] : 0.8); }
      }
      if (Q < 0.3 && f.mm) for (const [m2, w] of f.mm) for (let i = 0; i < 2; i++) { const m = m2[i], k = sv(m.k * w, 0, 1) * Ln; if (k > 0.004) maoEm(i, k, m, sn, cs, e); }
      if (Q < 0.1 && noAr < 0.5) { const livre = 1 - Math.max(espia, arm, chei); for (let i = 0; i < 2; i++) guardaMao(i, su || sv(qq, 0.05, 0.85) * (1 - lim(f.hq[i][3], 0, 1)) > 0.5 ? 0 : livre, e); }
      for (let i = 0; i < 2; i++) if (f.d[i][3] > 0.01) { const d = dedos[i ? 5 : 2], k = f.d[i][3]; d.f1.rotation.x = mix(d.f1.rotation.x, -0.16, k); d.f2.rotation.x = mix(d.f2.rotation.x, 0.04, k); } // um dedo so, esticado
      for (let k = 0; k < VQ.length; k++) { const o = VQ[k], a = AQ[k]; if (!fresco && a.w !== 9) { const g = a.angleTo(o.quaternion), m = 21 * dt; if (g > m) o.quaternion.copy(a.rotateTowards(o.quaternion, m)); } a.copy(o.quaternion); } fresco = false;
      // ---- escutando o chao: a orelha encosta no assoalho, o rosto fica de lado, rente ao piso
      if (chao > 0.01 && q > 0.3) { const s = M.ladoChao || 1, k = sv(chao * q, 0.35, 1); pescoco.updateWorldMatrix(true, false); pescoco.getWorldQuaternion(qP); Yv.set(sn, -0.10, cs).normalize(); Zv.set(cs * s, 0.10 + 0.06 * sen(t * 0.8), -sn * s); Zv.addScaledVector(Yv, -Zv.dot(Yv)).normalize(); Xv.crossVectors(Yv, Zv); qT.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)).premultiply(qP.invert()); cabeca.quaternion.slerp(qT, k); }
      // ---- cheirando: o corpo se inclina ate o rosto parar a um palmo do rosto de quem ela achou
      if (chei > 0.02 && M.foco && !su) { cabeca.updateWorldMatrix(true, false); S.setFromMatrixPosition(cabeca.matrixWorld); const alvoY = M.pos.y + (M.modoId === 1 ? 1.02 : 1.60) * e, fr2 = (M.foco.x - S.x) * sn + (M.foco.z - S.z) * cs, er = fr2 - (gri ? 0.46 : 0.56 - 0.10 * fj), ey = S.y - alvoY; G.chZ = lim(G.chZ + lim(er, -0.4, 0.4) * dt * (gri ? 9 : 2.6), -0.30, 0.55); if (q > 0.5) G.chY = lim(G.chY - lim(ey, -0.3, 0.3) * dt * 2.4, -0.30, 0.34); else { G.chIn = lim(G.chIn + lim(ey, -0.4, 0.4) * dt * 3.0, -0.25, 0.75); G.chY += (0 - G.chY) * Math.min(1, dt * 3); } } else { G.chIn *= 1 - Math.min(1, dt * 3); G.chZ *= 1 - Math.min(1, dt * 3); G.chY *= 1 - Math.min(1, dt * 3); }
      M._quadro = (M._quadro | 0) + 1; G.quadro = M._quadro; M.fase = g; if (su) su.aplica(grupo);
      if (!hd) { grupo.updateMatrixWorld(true); nivela(0); nivela(1); }
    }
    const VQ = [bracos[0].ombro, bracos[1].ombro, bracos[0].ante, bracos[1].ante, pernas[0].coxa, pernas[1].coxa, pernas[0].canela, pernas[1].canela], AQ = VQ.map(() => QT()); let fresco = true;
    // a cabeca nao atravessa o batente (espiando, o corpo recua ate ela caber no vao) nem o assoalho
    G.recuo = G.sobe = 0;
    function guardaCabeca(dt, espia, Q, chao, come, e) {
      const b = espia > 0.02 && G.bat, raso = Math.max(chao, come) > 0.1 || Q > 0.01 || J.poseCriatura || M.emPose; if (!b && raso && G.recuo < 1e-3) { G.sobe += (0 - G.sobe) * Math.min(1, dt * 6); return; }
      cabeca.updateWorldMatrix(true, false); A.set(0, 0.02, 0.05).applyMatrix4(cabeca.matrixWorld); const r = 0.135 * e; let quer = 0, cima = 0;
      if (!raso) { const fy = alt(A.x, A.z, base()) + r * 0.95; cima = lim(fy - A.y, 0, 0.5); } G.sobe += (Math.max(cima > 0 ? G.sobe + cima : 0, 0) - G.sobe) * Math.min(1, dt * (cima > 0 ? 24 : 1.5)); G.sobe = lim(G.sobe, 0, 0.6);
      if (b) { if (su) A.applyMatrix4(su.H); const dw = (A.x - b.qx) * b.sx + (A.z - b.qz) * b.sz, dl = Math.min((A.x - b.qx) * b.ox + (A.z - b.qz) * b.oz, b.y + 2.2 - A.y); quer = lim(r + 0.03 - dw + G.recuo, 0, 0.75) * (1 - sv(dl, r * 0.55, r * 1.2)); }
      G.recuo += (quer - G.recuo) * Math.min(1, dt * (quer > G.recuo ? 40 : 7)); if (G.recuo > 1e-3 && G.bat) { Dv.set(G.bat.sx, 0, G.bat.sz); if (su) Dv.applyQuaternion(qb.copy(su.q).invert()); const sn = Math.sin(RY), cs = Math.cos(RY); corpo.position.x += (Dv.x * cs - Dv.z * sn) * G.recuo / e; corpo.position.z += (Dv.x * sn + Dv.z * cs) * G.recuo / e; }
    }
    // as maos tambem nao: raspam no assoalho e escorregam pela parede da frente e dos lados
    const gW = V(), gT = V(), gE = V(), gO = V(), gd = V(), gn = V(), qG = QT();
    function guardaMao(i, par, e) {
      const b = bracos[i], pt = b.ante.ponta, L = 0.235 * e, ps = M.post, sn = Math.sin(VP.ry), cs = Math.cos(VP.ry); pt.updateWorldMatrix(true, false); gW.setFromMatrixPosition(pt.matrixWorld); pt.getWorldQuaternion(qG); gd.set(0, -1, 0).applyQuaternion(qG); gn.set(0, 0, -1).applyQuaternion(qG); gT.copy(gW).addScaledVector(gd, L); gE.copy(gW); gO.copy(gT);
      const fT = alt(gT.x, gT.z, base()) + 0.018 * e, fW = fT + 0.034 * e; let chaoK = 0, wx = 0, wz = 0; if (gT.y < fT) { chaoK = fT - gT.y; gT.y = fT; } if (gW.y < fW) { chaoK = Math.max(chaoK, fW - gW.y); gW.y = fW; }
      if (par > 0.5) { // (no espaco do corpo: lado e frente)
        const f = ps.frente === undefined ? 9 : gT.y - base() > 1.35 ? ps.cabeca : ps.frente, lim1 = (p, m) => { const dx = p.x - VP.x, dz = p.z - VP.z, l = dx * cs - dz * sn, z = dx * sn + dz * cs, l2 = lim(l, -Math.max(0.24, ps.parE >= 1.19 ? 9 : ps.parE - m), Math.max(0.24, ps.parD >= 1.19 ? 9 : ps.parD - m)), z2 = Math.min(z, f >= 2.75 ? 9 : Math.max(0.12, f - m)); if (l2 !== l || z2 !== z) { p.x += (l2 - l) * cs + (z2 - z) * sn; p.z += -(l2 - l) * sn + (z2 - z) * cs; wx = Math.abs(l2 - l) > Math.abs(wx) ? l - l2 : wx; wz = Math.max(wz, z - z2); } }; lim1(gT, 0.03); lim1(gW, 0.055);
      }
      if (M.modo === 'espia' && G.bat) { const q = G.bat, bate = p => { S.copy(p); if (su) S.applyMatrix4(su.H); const dw = (S.x - q.qx) * q.sx + (S.z - q.qz) * q.sz, dl = Math.min((S.x - q.qx) * q.ox + (S.z - q.qz) * q.oz, q.y + 2.2 - S.y); if (dl < 0.012 && dw < 0.035) { Dv.set(q.sx, 0, q.sz); if (su) Dv.applyQuaternion(qb.copy(su.q).invert()); p.addScaledVector(Dv, 0.035 - dw); wz = Math.max(wz, 0.035 - dw); } }; bate(gW); bate(gT); } // (espiando: do lado de ca da parede ate achar a quina)
      const er = gW.distanceTo(gE) + gT.distanceTo(gO); if (er < 0.006) return; Dv.copy(gT).sub(gW); const c = Dv.length(), falta = Math.sqrt(Math.max(0, L * L - c * c)), k = sv(er, 0.004, 0.05); if (Math.max(Math.abs(wx), wz) > chaoK) { Dv.y += falta; A.set(cs * Math.sign(wx) * (Math.abs(wx) > wz ? 1 : 0) + sn * (Math.abs(wx) > wz ? 0 : 1), 0, -sn * Math.sign(wx) * (Math.abs(wx) > wz ? 1 : 0) + cs * (Math.abs(wx) > wz ? 0 : 1)); gn.lerp(A, sv(Math.max(Math.abs(wx), wz), 0, 0.15)); } else { A.set(gn.x, 0, gn.z); if (A.lengthSq() < 0.01) A.set(-sn, 0, -cs); else { A.normalize(); if (A.x * sn + A.z * cs > 0.35) A.negate(); } Dv.addScaledVector(A, falta); }
      gd.copy(Dv).normalize(); if (gn.lengthSq() < 1e-4) gn.set(-sn, 0, -cs); S.setFromMatrixPosition(b.ombro.matrixWorld); PO.setFromMatrixPosition(b.ante.matrixWorld).sub(S.add(gE).multiplyScalar(0.5)); if (PO.lengthSq() < 0.004) PO.set((i ? 1 : -1) * cs * 0.5 - sn, -0.2, -(i ? 1 : -1) * sn * 0.5 - cs); alcanca(i, k, gW, gd, gn, PO); if (chaoK > 0) { pt.updateWorldMatrix(true, false); pt.getWorldQuaternion(qG); A.set(0, -L, 0).applyQuaternion(qG); S.setFromMatrixPosition(pt.matrixWorld); const f2 = fT - S.y - A.y; if (f2 > 0.012) { gW.copy(S); gW.y += Math.min(0.24, f2); PO.setFromMatrixPosition(b.ante.matrixWorld).sub(S.add(gE.setFromMatrixPosition(b.ombro.matrixWorld)).multiplyScalar(0.5)); PO.y += 0.3; alcanca(i, 1, gW, gd, gn, PO); } } // (o pulso nao dobra tanto: entao a mao sobe)
      const pl = k * sv(chaoK > 0 ? -gn.y : 1, 0.05, 0.5); if (pl > 0.01) for (let j = 0; j < 4; j++) { const d = dedos[i * 4 + j]; d.f1.rotation.x = mix(d.f1.rotation.x, -0.06, pl); d.f2.rotation.x = mix(d.f2.rotation.x, 0.10, pl); } // (palma no chao: os dedos se esticam)
    }
    // a mao i num lugar do proprio corpo (rosto, peito, joelho) ou do chao em volta dele
    const mp = V(), md = V(), mn = V(), mc = V(), qR = QT();
    function maoEm(i, k, m, sn, cs, e) {
      const loc = (v, a, o) => o.set(a[0] * cs + a[2] * sn, a[1], -a[0] * sn + a[2] * cs); let osso = null;
      if (m.ref === 3) osso = tronco; else if (m.ref === 4) osso = cabeca;
      if (osso) { osso.updateWorldMatrix(true, false); osso.getWorldQuaternion(qR); mp.set(m.p[0], m.p[1], m.p[2]).applyMatrix4(osso.matrixWorld); md.set(m.d[0], m.d[1], m.d[2]).applyQuaternion(qR); mn.set(m.n[0], m.n[1], m.n[2]).applyQuaternion(qR); mc.set(m.c[0], m.c[1], m.c[2]).applyQuaternion(qR); }
      else { loc(0, m.d, md); loc(0, m.n, mn); loc(0, m.c, mc); loc(0, m.p, mp).multiplyScalar(e); if (m.ref === 1) { cabeca.updateWorldMatrix(true, false); mp.add(S.setFromMatrixPosition(cabeca.matrixWorld)); } else if (m.ref === 2) { tronco.updateWorldMatrix(true, false); mp.add(S.copy(bracos[i].ombro.position).applyMatrix4(tronco.matrixWorld)); } else { mp.x += VP.x; mp.y += VP.y; mp.z += VP.z; } }
      alcanca(i, k, mp, md, mn, mc, m.f[0], m.f[1]);
    }
    // a criatura inteira muda de lugar sem animacao nenhuma perceber (cenas em volta de um ponto, esteira dos testes)
    const desloca = (dx, dz) => { G.x += dx; G.z += dz; for (const p of TODOS) for (const c of [p.p, p.de, p.para]) { c.x += dx; c.z += dz; } if (hd && hd.cabelo && hd.cabelo.desloca) hd.cabelo.desloca(dx, dz); };
    return { pose, G, pes: P, maos: H, leque, desloca, replanta: () => { solto = fresco = true; } };
  }
  Object.assign(J.criatura, { animador, NUM, VET, novoZ, novoM, Mola });
})();
