// maofp.js — as maos em primeira pessoa: o braco de verdade do personagem (pele, dedos, manga da roupa, luva), cortado do
// corpo completo. Cada braco fica solto: a mao vai para onde a cena mandar e o antebraco sai dela para o lado do cotovelo.
J.pessoa.bracosFP = (() => {
  const P = J.pessoa, V = (x, y, z) => new THREE.Vector3(x, y, z), PI = Math.PI, lim = (x, a, c) => Math.max(a, Math.min(c, x)), LB = 0.2342, LA = 0.2463, cortes = new WeakMap();
  // so os triangulos da malha que andam com os ossos do conjunto (o resto do corpo nem vai para a placa de video)
  function cortar(geo, ossos, conj, chave) {
    let c = cortes.get(geo); if (!c) cortes.set(geo, c = {}); if (c[chave] !== undefined) return c[chave]; const mapa = ossos.map(o => conj.has(o)), si = geo.attributes.skinIndex.array, sw = geo.attributes.skinWeight.array, nv = geo.attributes.position.count, dentro = new Uint8Array(nv), pesos = new sw.constructor(sw);
    for (let i = 0; i < nv; i++) { let s = 0, t = 0; for (let k = 0; k < 4; k++) { const w = sw[i * 4 + k]; t += w; if (mapa[si[i * 4 + k]]) s += w; } dentro[i] = s >= t * 0.5 ? 1 : 0;
      if (s > 0 && s < t) { let m = 0, soma = 0; for (let k = 0; k < 4; k++) { const j = i * 4 + k; pesos[j] = mapa[si[j]] ? (sw.BYTES_PER_ELEMENT < 4 ? Math.round(sw[j] * t / s) : sw[j] * t / s) : 0; soma += pesos[j]; if (pesos[j] > pesos[i * 4 + m]) m = k; } pesos[i * 4 + m] += t - soma; } } // (o ombro solta do tronco: sem isso a manga estica ate o corpo, que fica em outro lugar)
    const I = geo.index.array, L = []; for (let i = 0; i < I.length; i += 3) if (dentro[I[i]] && dentro[I[i + 1]] && dentro[I[i + 2]]) L.push(I[i], I[i + 1], I[i + 2]);
    if (!L.length) return c[chave] = null; const g = new THREE.BufferGeometry(); for (const a in geo.attributes) g.setAttribute(a, a === 'skinWeight' ? new THREE.BufferAttribute(pesos, 4, geo.attributes[a].normalized) : geo.attributes[a]); g.setIndex(new THREE.BufferAttribute(new (nv > 65535 ? Uint32Array : Uint16Array)(L), 1)); g.boundingSphere = geo.boundingSphere; g.boundingBox = geo.boundingBox; return c[chave] = g;
  }
  // b: visual; lados: [1] (so a esquerda), [0] ou [0, 1]; sk: skin exclusiva (usa so as cores dela)
  function criar(b, lados, sk) {
    const ex = J.peca('extra', b.extra), bx = Object.assign({}, b, { chapeu: 'chapeu0', extra: ex && ex.tipo === 'garras' && !sk ? b.extra : 'extra1', cabelo: 'cab0', crianca: false, skin: 'skin0' }, sk ? { forma: null } : {}); // (a skin tem o corpo dela; sem skin, o corpo que a pessoa montou)
    if (sk && sk.tipo === 'ogato' && J.gato) { bx.peleObj = J.gato.PELE; bx.roupaObj = J.gato.ROUPA; } else if (sk) { bx.peleObj = { cor: sk.mao, olho: 0x406080, cabelo: 0x201810 }; bx.roupaObj = { id: 'roupaSkin', cor: sk.manga, calca: sk.manga, peca: 'moletom' }; }
    const bn = P.criar(bx, { relaxado: true }), g = new THREE.Group(), chave = lados.join(''), conj = new Set(); if (bn.luzGrupo.parent) bn.luzGrupo.parent.remove(bn.luzGrupo);
    lados.forEach(i => { bn.bracos[i].ombro.traverse(o => conj.add(o)); });
    function limpar() { // tira tudo o que nao e braco
      const sai = []; bn.grupo.traverse(m => {
        if (!m.isMesh || m.userData.fp) return; let dentro = false; for (let o = m; o; o = o.parent) if (conj.has(o)) dentro = true;
        if (m.isSkinnedMesh) { const c = cortar(m.geometry, m.skeleton.bones, conj, chave); if (c) { m.geometry = c; m.userData.fp = true; m.frustumCulled = false; } else sai.push(m); } else if (dentro) { m.userData.fp = true; m.frustumCulled = false; } else sai.push(m);
      }); sai.forEach(m => m.parent && m.parent.remove(m));
    }
    const veste = () => { limpar(); bn.grupo.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); }; veste(); bn.aoVestir = veste; g.add(bn.grupo);
    // cada braco solto: o ombro sai do tronco e vira filho da raiz
    const q = () => new THREE.Quaternion(), q1 = q(), q2 = q(), q3 = q(), m1 = new THREE.Matrix4(), a = V(), c = V(), d = V(), e = V();
    const L = lados.map(i => {
      const B = bn.bracos[i], raiz = new THREE.Group(); bn.grupo.add(raiz); raiz.add(B.ombro); B.ombro.position.set(0, 0, 0); const M = bn.pele.maos[i];
      // W: punho; Qm: giro da mao (dedos para -Y, polegar para +Z, palma para +X na direita e -X na esquerda); f: do cotovelo para o punho; u: do ombro para o cotovelo
      function posar(W, Qm, f, u, torce) {
        a.copy(f).normalize(); c.set(0, 0, 1).applyQuaternion(Qm); c.addScaledVector(a, -c.dot(a)); if (c.lengthSq() < 1e-4) c.set(0, 1, 0).addScaledVector(a, -a.y); c.normalize(); // (o antebraco gira junto com a mao: a pele do punho nao torce)
        d.copy(a).negate(); e.crossVectors(d, c); q1.setFromRotationMatrix(m1.makeBasis(e, d, c)); if (torce) q1.multiply(q3.setFromAxisAngle(V(0, 1, 0), torce)); // q1: giro do antebraco
        a.copy(u || f).normalize(); q2.setFromUnitVectors(c.set(0, -1, 0).applyQuaternion(q1), a).multiply(q1); // q2: giro do braco de cima
        B.ombro.quaternion.copy(q2); B.cot.quaternion.copy(q2).invert().multiply(q1); q3.copy(q1).slerp(Qm, 0.5); B.pulso.quaternion.copy(q1).invert().multiply(q3); B.mao.quaternion.copy(q3).invert().multiply(Qm);
        raiz.quaternion.set(0, 0, 0, 1); raiz.position.copy(W).add(d.set(0, 0.02, 0).applyQuaternion(q3)).sub(d.set(0, 0.02, 0).applyQuaternion(Qm)).addScaledVector(d.set(0, 1, 0).applyQuaternion(q1), LB).addScaledVector(d.set(0, 1, 0).applyQuaternion(q2), LA);
      }
      // braco inteiro a partir do ombro S (a conta de sempre, J.braco): o cotovelo cai para baixo e para fora ou para o lado do polo, o pulso nunca entorta, e se a mao
      // vai longe demais o ombro vai junto. op: { T: { p, q } (o tronco, se ele estiver inclinado), livre, piv, gira, forcaPolo, obst, solto }
      const H1 = V(), Q1 = q(), S1 = V(), po1 = V(), qi1 = q(), g1 = { e: V(), c: V(), a: 0, b: 0, m: 0 }, res = { H: V(), Q: q(), t: 0 }, mem = {}; function doOmbro(W, Qm, S, polo, op) {
        op = op || {}; const T = op.T; H1.copy(W).sub(d.set(0, 0.02, 0).applyQuaternion(Qm)); Q1.copy(Qm); S1.copy(S); if (polo) po1.copy(polo); let gi = null; if (op.gira) { gi = g1; g1.e.copy(op.gira.e); g1.c.copy(op.gira.c); g1.a = op.gira.a; g1.b = op.gira.b; g1.m = op.gira.m || 0; }
        if (T) { qi1.copy(T.q).invert(); H1.sub(T.p).applyQuaternion(qi1); S1.sub(T.p).applyQuaternion(qi1); Q1.premultiply(qi1); if (polo) po1.applyQuaternion(qi1); if (gi) { g1.e.applyQuaternion(qi1); g1.c.sub(T.p).applyQuaternion(qi1); } }
        const r = J.braco.resolve(i, S1, H1, Q1, { LA: LA * (op.estica || 1), LB: LB * (op.estica || 1), hm: 0.02, polo: polo ? po1 : null, forcaPolo: op.forcaPolo, arco: op.arco, livre: op.livre, piv: op.piv || null, gira: gi, obst: op.obst || null, solto: op.solto === undefined ? !T : op.solto, mem }); B.ombro.quaternion.copy(r.qO); B.cot.quaternion.copy(r.qC); B.pulso.quaternion.copy(r.qP); B.mao.quaternion.copy(r.qM);
        if (op.piv) d.copy(op.piv).applyQuaternion(r.Qg).add(r.Hg).sub(e.copy(op.piv).applyQuaternion(r.Q)).sub(r.H); else d.copy(r.Hg).sub(r.H); raiz.position.copy(r.S).add(d); res.H.copy(r.H).add(d); res.Q.copy(r.Q); res.t = r.t; if (T) { raiz.position.applyQuaternion(T.q).add(T.p); raiz.quaternion.copy(T.q); res.H.applyQuaternion(T.q).add(T.p); res.Q.premultiply(T.q); } else raiz.quaternion.set(0, 0, 0, 1); return res;
      }
      return { i, raiz, B, M, posar, doOmbro, mem };
    });
    return { grupo: g, bn, lados: L, lado: i => L.find(l => l.i === i) };
  }

  // fecha os dedos em volta de um cano (p: um ponto do eixo, d: direcao, r: raio; no espaco da mao) ate cada parte encostar
  const GROSSO = [0.0088, 0.0080, 0.0068], VAI = [1.55, 1.85, 1.2], JUNTA = [0.6, 0.7, 0.7, 0.55];
  function agarrar(l, p, d, r, aperta) {
    const { B, M } = l, v = V(), w = V(), inv = new THREE.Matrix4(), dist = o => { w.copy(o).sub(p); return Math.sqrt(Math.max(0, w.lengthSq() - Math.pow(w.dot(d), 2))); }; aperta = aperta === undefined ? 0.0012 : aperta; const A = [];
    for (let k = 0; k < 4; k++) {
      const an = [0, 0, 0], D = M.dedos[k], comp = [D[1].position.length(), D[2].position.length(), 0.0225]; const junta = JUNTA[k];
      for (let f = 0; f < 3; f++) for (let n = 0; n <= 60; n++) {
        an[f] = VAI[f] * n / 60; M.dedo(k, an[0], an[1], an[2], junta); D[0].updateMatrix(); D[1].updateMatrix(); D[2].updateMatrix(); inv.copy(D[0].matrix); for (let z = 1; z <= f; z++) inv.multiply(D[z].matrix);
        let toca = false; for (const s of f === 2 ? [0.5, 0.95] : [0.55, 1]) { v.set(0, -comp[f] * s, 0).applyMatrix4(inv); if (dist(v) < r + GROSSO[f] - aperta) toca = true; } if (toca) break;
      }
      A.push(an);
    }
    void B; return A;
  }
  // leva a polpa do polegar ate um ponto (no espaco da mao), sem entrar no cano. procura os 5 angulos aos poucos
  const LIM = [[-0.35, 0.9], [-0.05, 0.95], [-0.20, 1.1], [-0.9, 0.9], [-0.8, 0.8]];
  function polegarEm(l, alvo, p, d, r, x0) {
    const { M } = l, T = M.pol, m = new THREE.Matrix4(), v = V(), w = V(), x = (x0 || [0.1, 0.25, 0.15, 0, 0]).slice(), dist = o => { w.copy(o).sub(p); return Math.sqrt(Math.max(0, w.lengthSq() - Math.pow(w.dot(d), 2))); };
    const custo = q => {
      M.polegar(q[0], q[1], q[2], [q[3], q[4]]); let s = 0; T[0].updateMatrix(); T[1].updateMatrix(); T[2].updateMatrix(); m.multiplyMatrices(T[0].matrix, T[1].matrix); const L1 = T[2].position.length();
      for (const k of [0.4, 0.8]) s += Math.pow(Math.max(0, r + 0.0100 - dist(v.set(0, -L1 * k, 0).applyMatrix4(m))) * 1000, 2); m.multiply(T[2].matrix); s += Math.pow(Math.max(0, r + 0.0078 - dist(v.set(0, -0.012, 0).applyMatrix4(m))) * 1000, 2);
      v.set(0, -0.0185, 0.0078).applyMatrix4(m); s += v.distanceToSquared(alvo) * 1e6; return s + 1.2 * (q[3] * q[3] + q[4] * q[4]) + 0.6 * (q[1] - 0.3) * (q[1] - 0.3) + 0.6 * (q[2] - 0.2) * (q[2] - 0.2);
    };
    let melhor = custo(x); for (let passo = 0.24; passo > 0.004; passo *= 0.6) for (let volta = 0; volta < 5; volta++) for (let k = 0; k < 5; k++) for (const s of [-1, 1]) { const y = x.slice(); y[k] = lim(y[k] + s * passo, LIM[k][0], LIM[k][1]); const c = custo(y); if (c < melhor) { melhor = c; x[k] = y[k]; } }
    custo(x); return { x, erro: Math.sqrt(melhor) };
  }
  // procura os valores (dentro dos limites) que deixam o custo menor, andando um pouquinho em cada um
  function procurar(custo, x, L, passo) { let m = custo(x); for (passo = passo || 0.3; passo > 0.003; passo *= 0.62) for (let v = 0; v < 5; v++) for (let k = 0; k < x.length; k++) for (const s of [-1, 1]) { const y = x.slice(); y[k] = lim(y[k] + s * passo, L[k][0], L[k][1]); const c = custo(y); if (c < m) { m = c; x[k] = y[k]; } } custo(x); return { x, erro: Math.sqrt(m) }; }
  // onde esta a polpa do dedo k (4: polegar) e para onde ela olha, no espaco da mao
  function polpa(l, k, p, n) { const T = k === 4 ? l.M.pol : l.M.dedos[k], m = new THREE.Matrix4(); T.forEach(o => o.updateMatrix()); m.multiplyMatrices(T[0].matrix, T[1].matrix).multiply(T[2].matrix); p.set(0, k === 4 ? -0.0185 : -0.0150, k === 4 ? 0.0078 : 0.0062).applyMatrix4(m); if (n) n.set(0, 0, 1).transformDirection(m); return p; }
  // leva a polpa do dedo k ate o alvo, de preferencia olhando para `olha`
  function dedoEm(l, k, alvo, olha, x0) {
    const p = V(), n = V(); if (k === 4) return procurar(q => { l.M.polegar(q[0], q[1], q[2], [q[3], q[4]]); polpa(l, 4, p, n); return p.distanceToSquared(alvo) * 1e6 + (olha ? 9 * (1 - n.dot(olha)) : 0) + 0.8 * (q[3] * q[3] + q[4] * q[4]) + 0.4 * (q[1] - 0.25) * (q[1] - 0.25) + 0.4 * (q[2] - 0.2) * (q[2] - 0.2); }, (x0 || [0.1, 0.25, 0.2, 0, 0]).slice(), [[-0.5, 1.0], [-0.1, 1.0], [-0.25, 1.1], [-1.2, 1.2], [-1.0, 1.0]]);
    return procurar(q => { l.M.dedo(k, q[0], q[1], q[2], q[3]); polpa(l, k, p, n); return p.distanceToSquared(alvo) * 1e6 + (olha ? 9 * (1 - n.dot(olha)) : 0) + 1.5 * (q[2] - q[1] * 0.6) * (q[2] - q[1] * 0.6) + 0.5 * (q[3] - 0.7) * (q[3] - 0.7); }, (x0 || [0.6, 0.7, 0.4, 0.7]).slice(), [[-0.2, 1.5], [0, 1.8], [0, 1.2], [-0.3, 1.6]]);
  }
  return { criar, agarrar, polegarEm, cortar, JUNTA, dedoEm, polpa, procurar };
})();

// base da mao: dedos apontando para F e palma virada para N (i 0: direita, 1: esquerda)
J.pessoa.bracosFP.base = (() => { const x = new THREE.Vector3(), y = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(); return (i, F, N, q) => { y.copy(F).normalize().negate(); x.copy(N).multiplyScalar(i ? -1 : 1); x.addScaledVector(y, -x.dot(y)).normalize(); z.crossVectors(x, y); return (q || new THREE.Quaternion()).setFromRotationMatrix(m.makeBasis(x, y, z)); }; })();

// Mao esquerda segurando a lanterna (canto de baixo da tela). Devolve o mesmo que o J.criarMaoLanterna antigo e mais:
// animar(dt, t, e): aperta o botao com o polegar, treme de medo, balanca correndo, recolhe perto da parede; ponta(v): onde sai a luz
J.pessoa.maoLanterna = function (b, sk) {
  const P = J.pessoa, F = P.bracosFP, V = (x, y, z) => new THREE.Vector3(x, y, z), lp = J.peca('lanterna', b.lanterna), R = F.criar(b, [1], sk), E = R.lado(1), C = P.maoLanterna.POSE;
  const g = new THREE.Group(), eixo = new THREE.Group(), dentro = new THREE.Group(); g.add(eixo); eixo.add(dentro); // (eixo: o cotovelo; tudo gira em volta dele, como um braco)
  const Lz = P.lanterna(lp, { seg: 44 }), lg = new THREE.Group(); while (Lz.grupo.children.length) lg.add(Lz.grupo.children[0]); lg.traverse(m => { if (m.isMesh) { m.frustumCulled = false; const t = m.material; if (t.isMeshStandardMaterial && t.metalness > 0.5 && J.ambiente3D) { t.envMap = J.ambiente3D; t.envMapIntensity = 0.9; } } });
  dentro.add(R.grupo, lg); const vidro = new THREE.Mesh(new THREE.CircleGeometry(0.0264, 40), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.12, roughness: 0.04, metalness: 0 })); vidro.material.userData.lin = vidro.material.userData.corLin = vidro.material.userData.hdFeito = true; vidro.position.z = 0.1328; vidro.renderOrder = 3; lg.add(vidro);
  const halo = J.halo ? J.halo(lp.luz, 0.15) : null; if (halo) { halo.position.set(0, 0, 0.140); halo.material.opacity = 0.16; lg.add(halo); }
  let pol = null, dedos = null;
  function montar() {
    const esc = C.esc; lg.scale.setScalar(esc); const dir = V(...C.mira).normalize(); lg.quaternion.setFromUnitVectors(V(0, 0, 1), dir); lg.rotateZ(C.gira); lg.position.set(...C.cano);
    // onde o cano passa na mao (espaco da mao esquerda: palma para -X, dedos para -Y, polegar para +Z)
    const fi = C.obliquo, dm = V(Math.sin(C.enviesa), -Math.sin(fi), Math.cos(fi)).normalize(), tm = E.B.mao.scale.x, raio = 0.0172 * esc / tm, pmL = V(-(raio + C.palma), C.alto, C.lado), pm = pmL.clone().multiplyScalar(tm); // (tm: o tamanho da mao montada; pmL e raio: na medida da propria mao)
    // giro da mao: leva dm para a mira da lanterna; o resto (em volta do cano) e C.rola
    const up = V(-1, 0, 0).addScaledVector(dm, dm.x).normalize(), m = new THREE.Matrix4(), base = (z, x) => m.makeBasis(x, V().crossVectors(z, x), z).clone(), palmaMundo = V(Math.cos(C.rola), Math.sin(C.rola), 0); palmaMundo.addScaledVector(dir, -palmaMundo.dot(dir)).normalize();
    const Qm = new THREE.Quaternion().setFromRotationMatrix(base(dir, palmaMundo).multiply(base(dm, up).transpose())), punho = V(...C.cano).sub(pm.clone().add(V(0, -0.02, 0)).applyQuaternion(Qm)); // (a mao comeca 2 cm depois do punho)
    E.posar(punho, Qm, V(...C.antebraco), V(...C.braco), C.torce); dedos = F.agarrar(E, pmL, dm, raio); dedos.forEach((a, k) => E.M.dedo(k, a[0] + C.folga[k][0], a[1] + C.folga[k][1], a[2] + C.folga[k][2], F.JUNTA[k]));
    // o polegar descansa em cima do botao (ponto da lanterna levado para o espaco da mao)
    const alvo = V(C.botao[0], C.botao[1], C.botao[2]).multiplyScalar(esc).applyQuaternion(lg.quaternion).add(lg.position).sub(punho).applyQuaternion(Qm.clone().invert()).add(V(0, 0.02, 0)).divideScalar(tm); montar.pol = pol = F.polegarEm(E, alvo, pmL, dm, raio, C.pol0);
    const cot = punho.clone().addScaledVector(V(...C.antebraco).normalize(), -0.2342); eixo.position.copy(cot); dentro.position.copy(cot).negate(); eixo.userData.p = cot;
  }
  montar(); const cor = { setHex: h => { Lz.lente.material.color.setHex(h).convertSRGBToLinear().multiplyScalar(1.15); return cor; } };
  const A = { ap: 1, some: 0, perto: 0, corre: 0, medo: 0, aberto: 0, vx: 0, vy: 0 }, vai = (k, alvo, v, dt) => { A[k] += (alvo - A[k]) * Math.min(1, dt * v); };
  function animar(dt, t, e) {
    vai('some', e.some ? 1 : 0, e.some ? 10 : 6.5, dt); vai('perto', e.perto || 0, 7, dt); vai('corre', e.corre || 0, 5, dt); vai('medo', e.medo || 0, 2.2, dt); vai('vx', Math.max(-0.5, Math.min(0.5, e.viraX || 0)), 12, dt); vai('vy', Math.max(-0.5, Math.min(0.5, e.viraY || 0)), 12, dt); // (vira: a mao aponta a lanterna para alguem bem na frente)
    const x = pol.x, u = A.ap; A.ap = Math.min(1, A.ap + dt / 0.26); const ap = u < 0.45 ? Math.sin(u / 0.45 * Math.PI) : 0, solta = u > 0.45 && u < 1 ? Math.sin((u - 0.45) / 0.55 * Math.PI) : 0;
    E.M.polegar(x[0] + 0.03 * ap - 0.06 * solta, x[1] + 0.05 * ap - 0.10 * solta, x[2] + 0.20 * ap - 0.16 * solta, [x[3], x[4]]); if (Lz.botao) Lz.botao.position.y = 0.0185 - 0.0014 * ap;
    // com medo a mao aperta mais e treme (dois tremores rapidos somados, nunca iguais)
    const m = A.medo * (e.mexe === undefined ? 1 : e.mexe), tx = (Math.sin(t * 57) + Math.sin(t * 83 + 1)) * 0.5, ty = (Math.sin(t * 63 + 2) + Math.sin(t * 91)) * 0.5, r = e.ritmo || 0, co = A.corre, s = A.some, pe = A.perto;
    const ap2 = 0.035 * A.medo + 0.03 * ap; dedos.forEach((a, k) => E.M.dedo(k, a[0] + C.folga[k][0] + ap2 * 0.4 + 0.012 * Math.sin(t * 0.9 + k), a[1] + C.folga[k][1] + ap2, a[2] + C.folga[k][2] + ap2, F.JUNTA[k]));
    eixo.position.copy(eixo.userData.p); eixo.position.x += Math.sin(r) * 0.018 * co - 0.05 * s + tx * 0.0007 * m; eixo.position.y += -0.035 * co - 0.34 * s - 0.03 * pe + Math.abs(Math.cos(r)) * 0.018 * co + ty * 0.0008 * m; eixo.position.z += Math.cos(r) * 0.035 * co + 0.10 * s + 0.13 * pe;
    eixo.rotation.set(0.75 * A.vx - 0.45 * s - 0.03 * co + 0.05 * Math.cos(r) * co + 0.10 * pe + ty * 0.006 * m, 0.75 * A.vy + 0.10 * co + 0.07 * Math.sin(r) * co - 0.10 * pe + tx * 0.006 * m, 0.16 * co + 0.05 * Math.sin(r) * co + 0.10 * s + tx * 0.004 * m);
  }
  animar(0.0001, 0, {});
  return { grupo: g, lente: { color: cor }, halo, corLuz: lp.luz, forca: lp.forca || 1, bateria: lp.bateria || 1, hd: true, novo: true, lg, R, E, montar, animar, A, apertar() { A.ap = 0; }, ponta(v) { lg.updateWorldMatrix(true, false); return lg.localToWorld(v.set(0, 0, 0.136)); } };
};
J.pessoa.maoLanterna.POSE = { esc: 1.22, cano: [-0.205, -0.195, -0.385], mira: [0.07, 0.055, -1], gira: 0.62, obliquo: 0.82, enviesa: 0, palma: 0.0145, alto: -0.083, lado: -0.004, rola: 1.02, antebraco: [0.40, 0.27, -0.88], braco: [-0.35, -0.75, -0.55], torce: 0,
  folga: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], botao: [0.002, 0.0205, 0.046], pol0: null };

// Mao direita em primeira pessoa: aparece so quando faz alguma coisa (pega um item, empurra a porta, puxa a gaveta, aperta,
// joga a garrafa) e some de novo. Com a espingarda, fica segurando a arma.
J.pessoa.maoDireitaFP = function (b, sk) {
  const P = J.pessoa, F = P.bracosFP, V = (x, y, z) => new THREE.Vector3(x, y, z), R = F.criar(b, [0], sk), E = R.lado(0), g = new THREE.Group(); g.add(R.grupo); g.visible = false;
  // cada quadro: [t, punho, dedos para, palma para, [indicador, medio, anelar, minimo], [polegar a, b, c, giro y, giro z]] no espaco da camera
  const FORA = [[0.33, -0.44, -0.22], [-0.25, 0.45, -0.85], [-0.75, -0.55, 0.2]], ABERTA = [0.10, 0.14, 0.20, 0.26], FECHADA = [0.62, 0.70, 0.76, 0.80], POL_A = [-0.10, 0.10, 0.05, -0.2, 0.2], POL_F = [0.35, 0.45, 0.50, 0.1, 0.1], TEND = [0.55, 0.60, 0.65, 0.70];
  const G = {
    pegar: { d: 0.62, k: [[0, ...FORA, ABERTA, POL_A], [0.15, [0.135, -0.205, -0.47], [-0.22, 0.10, -0.97], [-0.62, -0.77, 0.05], ABERTA, POL_A], [0.27, [0.125, -0.205, -0.50], [-0.25, 0.06, -0.97], [-0.60, -0.80, 0.05], FECHADA, POL_F], [0.40, [0.17, -0.25, -0.40], [-0.32, 0.30, -0.90], [-0.75, -0.62, 0.05], FECHADA, POL_F], [0.62, ...FORA, FECHADA, POL_F]] },
    porta: { d: 0.66, k: [[0, ...FORA, TEND, POL_A], [0.15, [0.17, -0.20, -0.44], [-0.10, 0.82, -0.56], [-0.12, -0.56, -0.82], ABERTA, POL_A], [0.34, [0.13, -0.17, -0.56], [-0.05, 0.86, -0.51], [-0.10, -0.51, -0.86], [0.02, 0.03, 0.05, 0.08], POL_A], [0.44, [0.14, -0.18, -0.54], [-0.08, 0.80, -0.60], [-0.12, -0.58, -0.80], [0.06, 0.08, 0.12, 0.18], POL_A], [0.66, ...FORA, TEND, POL_A]] },
    gaveta: { d: 0.70, k: [[0, ...FORA, ABERTA, POL_A], [0.16, [0.115, -0.205, -0.49], [-0.16, 0.12, -0.97], [-0.38, -0.92, -0.05], [0.42, 0.46, 0.50, 0.55], POL_A], [0.24, [0.112, -0.21, -0.505], [-0.16, 0.06, -0.98], [-0.38, -0.92, 0.0], [0.66, 0.70, 0.74, 0.78], [0.1, 0.3, 0.3, 0, 0]], [0.44, [0.14, -0.235, -0.36], [-0.16, 0.16, -0.97], [-0.40, -0.91, -0.08], [0.66, 0.70, 0.74, 0.78], [0.1, 0.3, 0.3, 0, 0]], [0.70, ...FORA, TEND, POL_A]] },
    usar: { d: 0.66, k: [[0, ...FORA, TEND, POL_F], [0.16, [0.12, -0.19, -0.44], [-0.20, 0.22, -0.95], [-0.55, -0.80, -0.10], [0.06, 0.78, 0.86, 0.92], POL_F], [0.27, [0.105, -0.175, -0.505], [-0.18, 0.18, -0.97], [-0.55, -0.80, -0.08], [0.02, 0.78, 0.86, 0.92], POL_F], [0.40, [0.125, -0.19, -0.45], [-0.20, 0.24, -0.95], [-0.55, -0.80, -0.10], [0.10, 0.78, 0.86, 0.92], POL_F], [0.66, ...FORA, TEND, POL_F]] },
    jogar: { d: 0.52, k: [[0, [0.30, -0.06, -0.24], [-0.15, 0.95, 0.20], [-0.55, 0.05, -0.85], FECHADA, POL_F], [0.10, [0.17, -0.05, -0.50], [-0.12, 0.62, -0.78], [-0.30, -0.70, -0.62], [0.20, 0.24, 0.30, 0.36], POL_A], [0.22, [0.08, -0.17, -0.54], [-0.30, -0.10, -0.95], [-0.50, -0.86, 0.10], [0.16, 0.20, 0.28, 0.34], POL_A], [0.52, ...FORA, TEND, POL_A]] }
  };
  for (const n in G) for (const k of G[n].k) { k.q = F.base(0, V(...k[2]), V(...k[3])); k.p = V(...k[1]); }
  const W = V(), Q = new THREE.Quaternion(), OMB = V(0.23, -0.36, 0.06), POLO = V(0.45, -0.9, 0.15), c = [0, 0, 0, 0], p5 = [0, 0, 0, 0, 0], lig = x => x * x * (3 - 2 * x); let at = null, tG = 0, arma = null;
  function pose(l, t) {
    let i = 0; while (i < l.length - 2 && l[i + 1][0] <= t) i++; const A = l[i], B = l[i + 1], x = Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))), k = i === 0 ? 1 - Math.pow(1 - x, 2.4) : lig(x);
    W.copy(A.p).lerp(B.p, k); Q.copy(A.q).slerp(B.q, k); for (let j = 0; j < 4; j++) c[j] = A[4][j] + (B[4][j] - A[4][j]) * k; for (let j = 0; j < 5; j++) p5[j] = A[5][j] + (B[5][j] - A[5][j]) * k;
    E.doOmbro(W, Q, OMB, POLO); for (let j = 0; j < 4; j++) E.M.dedo(j, c[j] * 1.35, c[j] * 1.65, c[j] * 1.05, 0.7); E.M.polegar(p5[0], p5[1], p5[2], [p5[3], p5[4]]);
  }
  return {
    grupo: g, R, E, G, gesto(tipo) { if (arma || !G[tipo]) return false; at = G[tipo]; tG = 0; pose(at.k, 0); g.visible = true; return true; },
    animar(dt) { if (arma || !at) return; tG += dt; if (tG >= at.d) { at = null; g.visible = false; return; } pose(at.k, tG); }, pose, get ativa() { return !!at; }, palma(v) { E.B.mao.updateWorldMatrix(true, false); return E.B.mao.localToWorld(v.set(0.035, -0.085, 0.004)); },
    segurar(ga, cfgA) { // prende o braco na arma: os dedos fecham em volta da coronha e o indicador vai para o gatilho
      arma = ga; at = null; g.visible = true; ga.add(g); const tm = E.B.mao.scale.x, raio = cfgA.r / tm, pmL = V(...cfgA.pm); pmL.x += Math.sign(pmL.x) * (raio - cfgA.r); const pm = pmL.clone().multiplyScalar(tm), dm = V(...cfgA.dm).normalize(), q = F.base(0, V(...cfgA.F), V(...cfgA.N)), w = V(...cfgA.eixo).sub(pm.clone().add(V(0, -0.02, 0)).applyQuaternion(q)); E.posar(w, q, V(...cfgA.f), V(...cfgA.u)); const a = F.agarrar(E, pmL, dm, raio); a.forEach((x, k) => E.M.dedo(k, x[0], x[1], x[2], F.JUNTA[k])); if (cfgA.indicador) E.M.dedo(0, ...cfgA.indicador); E.M.polegar(...cfgA.polegar);
    }
  };
};

// As duas maos para cenas de perto (as pilhas no radio), com o mesmo formato do J.maosFP antigo: cada lado tem `ante` (antebraco:
// +Y vai do pulso para o cotovelo), `mao` (origem no pulso, dedos para -Y, palma para +Z) e `ctl`. sincronizar() leva os bracos
// de verdade ate esses dois. pinca(r): os dedos segurando pela ponta um cilindro de raio r que sai da palma (eixo +Z)
J.pessoa.maosFP = function (b, sk) {
  const F = J.pessoa.bracosFP, R = F.criar(b, [0, 1], sk), g = R.grupo, V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lados = [0, 1].map(i => {
    const E = R.lado(i), ante = new THREE.Group(), mao = new THREE.Group(), qy = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), i ? Math.PI / 2 : -Math.PI / 2), qi = qy.clone().invert(), Q = new THREE.Quaternion(), f = V(); g.add(ante, mao);
    const tm = E.B.mao.scale.x, paraOsso = v => v.clone().applyQuaternion(qi).add(V(0, 0.02, 0)).divideScalar(tm), paraMao = v => v.clone().multiplyScalar(tm).sub(V(0, 0.02, 0)).applyQuaternion(qy), dirOsso = v => v.clone().applyQuaternion(qi); // (espaco `mao` <-> osso da mao)
    const ctl = { pose(c, p) { for (let k = 0; k < 4; k++) { const v = c[Math.min(k, c.length - 1)]; if (typeof v === 'number') E.M.dedo(k, v * 1.15, v * 1.45, v * 0.95, F.JUNTA[k]); else E.M.dedo(k, v[0], v[1], v[2], v[3]); } if (p) { if (p.length === 5) E.M.polegar(p[0], p[1], p[2], [p[3], p[4]]); else E.M.polegar(0.1 + 0.35 * (p[1] || 0), 0.15 + 0.35 * p[0], 0.1 + 0.5 * p[0], [0, 0]); } } };
    return { ante, mao, ctl, lado: i ? -1 : 1, E, paraOsso, paraMao, dirOsso, sincronizar() { Q.copy(mao.quaternion).multiply(qy); f.set(0, -1, 0).applyQuaternion(ante.quaternion); E.posar(mao.position, Q, f, f); },
      pontas(c, p) { ctl.pose(c, p); const v = V(); return { dedos: [0, 1, 2, 3].map(k => paraMao(F.polpa(E, k, v))), pol: paraMao(F.polpa(E, 4, v)) }; },
      // dedos em alvos (no espaco `mao`): lista de [k, alvo, para onde a polpa olha]; devolve a pose { d, p }
      tocar(base, alvos) { const d = base.d.map(x => typeof x === 'number' ? [x * 1.15, x * 1.45, x * 0.95, 0.7] : x.slice()); let p = base.p.slice(), er = 0; for (const [k, alvo, olha, x0] of alvos) { const r = F.dedoEm(E, k, paraOsso(alvo), olha ? dirOsso(olha) : null, x0); er = Math.max(er, r.erro); if (k === 4) p = r.x; else d[k] = r.x; } return { d, p, erro: er }; } };
  });
  const D = lados[0];
  return { grupo: g, dir: D, esq: lados[1], novo: true, R, sincronizar() { lados.forEach(l => l.sincronizar()); },
    pinca(r, z, centro) { const c = centro || V(-0.016, -0.092, 0), Z = z === undefined ? 0.052 : z, em = (a, h) => V(c.x + Math.cos(a) * r, c.y + Math.sin(a) * r, Z + (h || 0)), para = a => V(-Math.cos(a), -Math.sin(a), 0), A = { i: -2.05, m: -1.02, p: 1.45 }; const o = D.tocar({ d: [0.5, 0.56, 0.84, 0.9], p: [0.3, 0.4, 0.3, 0, 0] }, [[0, em(A.i), para(A.i)], [1, em(A.m), para(A.m)], [4, em(A.p, -0.002), para(A.p)]]); o.centro = V(c.x, c.y, Z); return o; } };
};

// As lampadas do lugar (e a lanterna dos amigos) tambem iluminam a mao: a camada da mao tem duas luzes que copiam as duas
// lampadas mais fortes que alcancam o jogador, e a claridade geral do cenario
J.luzDaSala = function (cena, camada, casa, ceu) {
  const p = new THREE.Vector3(), d1 = new THREE.Vector3(), d2 = new THREE.Vector3(), vagas = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 6, 1); camada.add(l); return { l, de: null, alvo: 0, v: 0 }; }), base = { i: ceu.intensity, c: ceu.color.clone(), g: ceu.groundColor.clone() };
  let lista = [], tl = 0, n = 0; const soma = { c: new THREE.Color(), g: new THREE.Color() };
  function listar() { lista = []; soma.c.setRGB(0, 0, 0); soma.g.setRGB(0, 0, 0); cena.traverse(o => { if (!o.isLight || o.userData.jogador) return; if (o.isPointLight || o.isSpotLight) lista.push(o); else if (o.isHemisphereLight) { soma.c.add(d3.copy(o.color).multiplyScalar(o.intensity)); soma.g.add(d3.copy(o.groundColor).multiplyScalar(o.intensity)); } else if (o.isAmbientLight) { soma.c.add(d3.copy(o.color).multiplyScalar(o.intensity)); soma.g.add(d3.copy(o.color).multiplyScalar(o.intensity)); } }); }
  const d3 = new THREE.Color(), luma = c => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  function forca(o, olho) { // quanto essa luz clareia o jogador
    if (o.intensity < 0.02) return 0; for (let k = o; k; k = k.parent) if (!k.visible) return 0; o.getWorldPosition(p); const D = o.distance || 40, d = p.distanceTo(olho); if (d > D) return 0; let f = Math.pow(1 - d / D, o.decay || 1);
    if (o.isSpotLight) { o.target.getWorldPosition(d1).sub(p).normalize(); d2.copy(olho).sub(p).normalize(); const c = d1.dot(d2), a = Math.cos(o.angle), b = Math.cos(o.angle * (1 - o.penumbra)), x = Math.max(0, Math.min(1, (c - a) / Math.max(1e-4, b - a))); f *= x * x * (3 - 2 * x); }
    return o.intensity * f * luma(o.color);
  }
  function atualizar(dt, olho) {
    if ((tl -= dt) <= 0) { tl = 1.5; listar(); ceu.intensity = 1; ceu.color.copy(base.c).multiplyScalar(base.i); ceu.groundColor.copy(base.g).multiplyScalar(base.i); if (luma(soma.c) > luma(ceu.color)) { ceu.color.copy(soma.c); ceu.groundColor.copy(soma.g); } }
    if (++n % 8 === 0) {
      let a = null, b = null, fa = 0.015, fb = 0.015; for (const o of lista) { const f = forca(o, olho); if (f > fa) { b = a; fb = fa; a = o; fa = f; } else if (f > fb) { b = o; fb = f; } }
      const quer = [a, b].filter(o => { if (!o) return false; if (!casa || !casa.visao) return true; o.getWorldPosition(p); return casa.visao(p, olho); });
      for (const v of vagas) v.quer = null; for (const o of quer) { const j = vagas.find(v => v.de === o); if (j) j.quer = o; } for (const o of quer) if (!vagas.some(v => v.quer === o)) { const j = vagas.find(v => !v.quer); if (j) j.quer = o; }
    }
    for (const v of vagas) { // troca de lampada: apaga uma antes de acender a outra
      if (v.de !== v.quer) { v.v = Math.max(0, v.v - dt * 5); if (v.v <= 0) v.de = v.quer || null; } else if (v.de) v.v = Math.min(1, v.v + dt * 5);
      if (!v.de) { v.l.intensity = 0; continue; } const o = v.de; o.getWorldPosition(v.l.position); v.l.color.copy(o.color); v.l.distance = o.distance; v.l.decay = o.decay; const f = o.isSpotLight ? forca(o, olho) / Math.max(1e-4, Math.pow(Math.max(0, 1 - v.l.position.distanceTo(olho) / (o.distance || 40)), o.decay || 1) * luma(o.color)) : o.intensity; v.l.intensity = (o.visible ? o.isSpotLight ? f / (1 + 0.5 * f) : f : 0) * v.v;
    }
  }
  return { atualizar, vagas, get lista() { return lista; } };
};
