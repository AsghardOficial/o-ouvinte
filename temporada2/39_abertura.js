// Temporada 2 — o filme de abertura do Capitulo 1, no cenario de verdade (12_fora.js):
// 1. a estrada na chuva: uma lanterna sai da neblina... e o raio mostra o que vem atras  2. os dois correndo de maos dadas
// 3. ela pula em cima do carro batido e escuta: o trovao cobre os passos deles  4. a poca, e depois o shopping inteiro num clarao
// 5. do lado de dentro do vidro: a porta acorrentada, e o trovao para  6. ela ouve a corrente.
// Tudo no espaco do mundo. Usa as ferramentas de cena do motor (J.encena); o resultado so depende do tempo de cada tomada.
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.abertura = (() => {
  const K = J.encena, { V, lim, mix, sv, entre, golpe } = K, PI = Math.PI, HP = PI / 2, som = K.som, mist = J.cenaPorta.mist, sdP = J.cenaPorta.sons, sdD = J.cenaDavi.sons;
  const cor = (r, g, b) => new THREE.Color(r, g, b), LANTERNA = cor(1.0, 0.93, 0.80), FRIO = cor(0.50, 0.66, 1.0), QUENTE = cor(1.0, 0.86, 0.70), pulso = (t, a, d) => { const k = (t - a) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * PI) * Math.sin(k * PI); }, fr = x => x - Math.floor(x);

  // ---------- sons ----------
  const sd = {
    poca(p, f) { const o = som.sai(p, 1.8, 0.9), t = som.ag(), F = f || 1; som.ruido(o, t, 0.05, 1100, 0.8, 0.55 * F, 'bandpass'); som.ruido(o, t + 0.015, 0.20, 3400, 0.6, 0.42 * F, 'bandpass'); som.tom(o, t, 'sine', 150, 70, 0.30 * F, 0.002, 0.08); for (let i = 0; i < 6 * F; i++) { const q = t + 0.05 + Math.random() * 0.30; som.tom(o, q, 'sine', 900 + Math.random() * 1500, 1600 + Math.random() * 1200, 0.05 * F, 0.002, 0.03); } },
    corrente(p, f, n) { const o = som.sai(p, 2.0, 0.9), t = som.ag(), F = f || 1; for (let i = 0; i < (n || 16); i++) { const q = t + Math.pow(Math.random(), 1.25) * 0.42; som.ruido(o, q, 0.014, 3000 + Math.random() * 3200, 7, 0.62 * F, 'bandpass'); som.tom(o, q, 'triangle', 1900 + Math.random() * 1700, 0, 0.13 * F, 0.001, 0.035 + Math.random() * 0.04); } som.ruido(o, t, 0.05, 700, 1, 0.5 * F, 'bandpass'); },
    vidro(p, f) { const o = som.sai(p, 2.2, 0.8), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 118, 62, 0.95 * F, 0.002, 0.26); som.tom(o, t, 'triangle', 262, 205, 0.32 * F, 0.002, 0.30); som.ruido(o, t, 0.05, 900, 0.8, 0.8 * F, 'bandpass'); [0.05, 0.11, 0.18].forEach((d, i) => som.ruido(o, t + d, 0.03, 380 + i * 120, 2, (0.42 - i * 0.1) * F, 'bandpass')); },
    lata(p, f) { const o = som.sai(p, 4, 0.7), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 96, 34, 1.4 * F, 0.002, 0.42); som.tom(o, t, 'triangle', 212, 120, 0.55 * F, 0.002, 0.22); som.ruido(o, t, 0.14, 520, 0.8, 1.4 * F, 'bandpass'); som.ruido(o, t, 0.05, 2300, 1.2, 0.9 * F, 'bandpass'); [[417, .16], [683, .10], [1130, .07]].forEach(([h, g]) => som.tom(o, t + 0.01, 'sine', h, h * 0.97, g * F, 0.002, 0.42)); [0.20, 0.44, 0.72].forEach((d, i) => som.range(p, 0.18 + i * 0.05, 0.22 * F)); },
    grave(f) { const a = som.A(); if (!a) return; const t = som.ag(), F = f || 1; som.tom(a.sfx, t, 'sine', 58, 27, 0.95 * F, 0.006, 1.5); som.tom(a.sfx, t, 'triangle', 87, 41, 0.22 * F, 0.006, 0.9); }
  };
  J.audio.rotear(sd, { passos: 'poca', sustos: 'grave' });

  // ---------- poses dela no espaco dela: x = lado, y = altura, z = frente (a bacia fica em cima da origem) ----------
  const vira = a => { const m = v => [-v[0], v[1], v[2]], r = {}; for (const k in a) r[k] = k === 'f' ? a[k] : m(a[k]); return r; }, par = a => [a, vira(a)];
  const POSE = {
    pe: { q: [0, 1.29, 0], r: [0.05, 0, 0], t: [0.20, 0, 0], p: [0.08, 0, 0], c: [0.10, 0, 0], b: 0.05, m: par({ em: [0.47, 0.64, 0.14], d: [0.05, -1, 0.06], n: [-1, 0, 0.1], c: [0.75, -0.2, -0.7], f: [0.28, 0.40] }), l: [{ em: [0.20, 0.075, 0.06], c: [0.3, 0.1, 1] }, { em: [-0.21, 0.075, -0.05], c: [-0.3, 0.1, 1] }] },
    ar: { q: [0, 0, 0], r: [1.12, 0, 0], t: [-0.10, 0, 0], p: [-0.48, 0, 0], c: [-0.42, 0, 0], b: 0.55, m: par({ em: [0.40, 0.18, 1.55], d: [0.1, -0.1, 1], n: [0, -1, 0], c: [0.95, 0.35, -0.2], f: [0.22, 0.34] }), l: par({ em: [0.26, -0.42, -0.72], c: [0.6, 0.1, 1] }) },
    // em cima do teto do carro: pes no meio, maos agarradas na calha
    teto: { q: [0, 1.86, -0.12], r: [0.78, 0, 0], t: [0.40, 0, 0], p: [-0.52, 0, 0], c: [-0.50, 0, 0], b: 0.10, m: par({ em: [0.56, 1.31, 0.60], d: [0.12, -0.62, 0.80], n: [0, -0.85, -0.5], c: [0.95, 0.5, -0.2], f: [0.42, 0.70] }), l: par({ em: [0.38, 1.50, -0.06], c: [0.85, 0.45, 0.8] }) },
escuta: { q: [0, 1.96, -0.20], r: [0.60, 0, 0], t: [0.30, 0, 0], p: [-0.40, 0, 0], c: [-0.34, 0, 0], b: 0.06, m: [{ em: [0.34, 1.425, 0.44], d: [0.20, -0.10, 1], n: [0, -1, 0], c: [0.95, 0.35, -0.3], f: [0.08, 0.16] }, { em: [-0.46, 1.40, 0.54], d: [-0.28, -0.22, 1], n: [0, -1, -0.1], c: [-0.95, 0.45, -0.2], f: [0.20, 0.34] }], l: [{ em: [0.44, 1.50, -0.16], c: [0.95, 0.55, 0.45] }, { em: [-0.30, 1.50, 0.10], c: [-0.70, 0.80, 0.75] }] }
  };
  // galope: os dois pes empurram, ela voa esticada, as duas maos recebem e puxam o chao. s = metros andados
  const PASSO = 3.0, AP = 0.30;
  function galope(s, o) {
    o = o || {}; const ph = s / PASSO, R = AP * PASSO / 2, C = a => Math.cos((ph - a) * 2 * PI); const passo = (f0, larg, z0, alt) => { const u = fr(ph - f0), no = u < AP, k = no ? u / AP : (u - AP) / (1 - AP); return { x: larg + (no ? 0 : 0.06 * Math.sin(k * PI)), z: z0 + (no ? mix(R, -R, k) : mix(-R, R, sv(k))), y: no ? 0 : alt * Math.sin(Math.min(1, k * 1.12) * PI), ar: no ? 0 : Math.sin(k * PI) }; };
    const M = [1, -1].map((s2, i) => { const q = passo(i ? 0.62 : 0.52, 0.34, 0.98, 0.34); return { em: [s2 * q.x, 0.015 + Math.max(0, q.y), q.z], d: [s2 * 0.16, -0.06 - 0.75 * q.ar, 1 - 0.55 * q.ar], n: [0, -1, -0.5 * q.ar], c: [s2 * 0.95, 0.55, -0.35], f: [0.12 + 0.35 * q.ar, 0.20 + 0.45 * q.ar] }; }), L = [1, -1].map((s2, i) => { const q = passo(i ? 0.10 : 0, 0.24, 0.14, 0.30); return { em: [s2 * q.x, 0.085 + Math.max(0, q.y), q.z], c: [s2 * 0.45, 0.35, 1] }; });
    const y = 0.93 + 0.085 * C(0.62), rx = 1.06 - 0.20 * C(0.06), tx = 0.10 + 0.24 * C(0.96), falta = 0.24 - rx - tx - (o.olha || 0);
    return { q: [0, y, 0], r: [rx, 0, 0.05 * C(0.3)], t: [tx, 0.05 * C(0.55), 0], p: [falta * 0.48, 0, 0], c: [falta * 0.52, 0, 0.05 * C(0.1)], b: o.b === undefined ? 0.35 : o.b, m: M, l: L };
  }
  // da pose para o mundo: gira em ry, leva para (x, y0, z)
  function noMundo(P, x, z, ry, y0) { const c = Math.cos(ry), s = Math.sin(ry), h = y0 || 0, p = v => [x + v[0] * c + v[2] * s, v[1] + h, z - v[0] * s + v[2] * c], d = v => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; return Object.assign({}, P, { q: p(P.q), r: [P.r[0], P.r[1] + ry, P.r[2]], m: P.m.map(m => Object.assign({}, m, { em: p(m.em), d: d(m.d), n: d(m.n), c: d(m.c) })), l: P.l.map(l => ({ em: p(l.em), c: d(l.c) })) }); }
  function veste(B, P) { B.corpo(P.q, P.r[0], P.r[1], P.r[2]); B.tronco(P.t, P.p, P.c); B.boca(P.b || 0); for (let i = 0; i < 2; i++) { const k = B.lado[i] > 0 ? 0 : 1; B.perna(i, P.l[k]); B.braco(i, P.m[k]); } }

  // correr por uma linha em velocidade constante: [[x, z], ...] (t = 0 no primeiro ponto); devolve o mesmo que K.percurso
  function corrida(P, vel) {
    const n = P.length, un = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; }, u = un(P[0], P[1]), w = un(P[n - 2], P[n - 1]), Q = [[P[0][0] - u[0] * vel, P[0][1] - u[1] * vel], ...P, [P[n - 1][0] + w[0] * vel * 2, P[n - 1][1] + w[1] * vel * 2]], KK = []; let t = 0;
    Q.forEach((q, i) => { const a = i ? un(Q[i - 1], q) : u, b = i < Q.length - 1 ? un(q, Q[i + 1]) : w; if (i) t += Math.hypot(q[0] - Q[i - 1][0], q[1] - Q[i - 1][1]) / vel; KK.push([t, q[0], q[1], Math.atan2(a[0] + b[0], a[1] + b[1])]); }); const f = K.percurso(KK); return t2 => f(t2 + 1);
  }

  // ---------- respingos: gotas que sobem, fazem o arco e caem (a conta e toda na placa de video) ----------
  function respingos(max) {
    const N = max, g = new THREE.BufferGeometry(), a = n => new THREE.BufferAttribute(new Float32Array(N * 4 * n), n).setUsage(THREE.DynamicDrawUsage), p = a(3), v = a(3), q = a(4), ix = []; for (let i = 0; i < N; i++) { const b = i * 4; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } g.setAttribute('position', p); g.setAttribute('vel', v); g.setAttribute('q', q); g.setIndex(ix); g.setDrawRange(0, 0); let n = 0;
    const m = K.pronto(new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, pxM: { value: 0.002 }, cor: { value: cor(0.2, 0.26, 0.36) }, lan: { value: V() }, lanC: { value: cor(0, 0, 0) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 vel; attribute vec4 q; uniform float uT, pxM; uniform vec3 cor, lan, lanC; varying vec3 vC; varying float vA, vS, vL; void main(){ float t = uT - q.z; vec3 p = position + vel * t; p.y -= 4.905 * t * t; vec3 w = vel; w.y -= 9.81 * t; if ( t < 0.0 || p.y < 0.004 ) { gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); vA = 0.0; return; } vec3 d = normalize( w + vec3( 0.0, 0.001, 0.0 ) ), o = p - cameraPosition; float z = length( o ), larg = q.w, wd = max( larg, pxM * z * 0.8 ); vec3 l = normalize( cross( d, o ) ); p += l * q.x * wd + d * q.y * ( larg * 1.6 + length( w ) * 0.0062 ); vA = larg / wd * smoothstep( 0.35, 1.15, z ); vS = q.y; vL = q.x; vec3 e = p - lan; vC = cor + lanC / ( 0.4 + dot( e, e ) * 0.9 ); gl_Position = projectionMatrix * viewMatrix * vec4( p, 1.0 ); }',
      fragmentShader: 'varying vec3 vC; varying float vA, vS, vL; void main(){ float r = 1.0 - vL * vL * 0.7 - vS * vS; if ( r <= 0.0 ) discard; gl_FragColor = vec4( vC * ( 0.7 + 1.1 * smoothstep( 0.55, 1.0, r ) ), vA * smoothstep( 0.0, 0.4, r ) * 0.55 );\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })), me = new THREE.Mesh(g, m); me.frustumCulled = false; me.renderOrder = 5;
    return { malha: me, limpar() { n = 0; g.setDrawRange(0, 0); },
      // uma pisada: t = quando, (x, z) onde, f = forca, dx, dz = para onde o pe empurra
      pisa(t, x, z, f, dx, dz, qtd) { for (let i = 0; i < qtd && n < N; i++, n++) { const a2 = Math.random() * 6.283, r = 0.04 + Math.random() * 0.09, h = (0.5 + Math.random() * 1.7) * f, e = (0.35 + Math.random() * 1.15) * f, lg = 0.0009 + Math.random() * Math.random() * 0.0034, t0 = t + Math.random() * 0.03; for (let j = 0; j < 4; j++) { const k = n * 4 + j; p.setXYZ(k, x + Math.cos(a2) * r, 0.01, z + Math.sin(a2) * r); v.setXYZ(k, Math.cos(a2) * e + (dx || 0) * f, h, Math.sin(a2) * e + (dz || 0) * f); q.setXYZW(k, j & 1 ? 1 : -1, j > 1 ? 1 : -1, t0, lg); } } g.setDrawRange(0, n * 6); p.needsUpdate = v.needsUpdate = q.needsUpdate = true; },
      quadro(t, cam, claro, lan, forca) { const u = m.uniforms; u.uT.value = t; const h = J._renderer ? J._renderer.domElement.height : 1000; u.pxM.value = 2 / (cam.projectionMatrix.elements[5] * h); u.cor.value.setRGB(0.055 + 0.8 * claro, 0.075 + 0.95 * claro, 0.115 + 1.2 * claro); if (lan) u.lan.value.copy(lan); const f = forca || 0; u.lanC.value.setRGB(1.0 * f, 0.93 * f, 0.80 * f); }, descartar() { g.dispose(); m.dispose(); if (me.parent) me.parent.remove(me); } };
  }

  // h: { cena, monstro, casa (o shopping), bProt, bDavi, escDavi, ehHost, camera }
  function montar(h) {
    const casa = h.casa, F = casa.fora, porta = casa.extras.portaFrente, M = h.monstro && !h.monstro.morto ? h.monstro : null, treme = !!J.cfg.d.tremor, LEVE = J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte), eD = h.escDavi || 0.78;
    const palco = new THREE.Group(); palco.name = 'cenaAbertura'; h.cena.add(palco); palco.updateMatrixWorld(true); const b = h.bProt || {}, ch = JSON.stringify(b) + (J.pessoa.pronto ? 'n' : 'v'), gB = J.poseAnim && J.poseAnim.guardado, A = K.ator(b, { bn: gB && gB.ch === ch && !gB.bn.grupo.parent ? gB.bn : null }), D = K.ator(h.bDavi || {}, { escala: eD }); palco.add(A.raiz, D.raiz); [A, D].forEach(a => { if (J.corrigirCores) J.corrigirCores(a.raiz); });
    const lz = K.luzes(palco), L = lz.L, lg = J.pessoa.lanterna(J.peca('lanterna', b.lanterna), { seg: 28 }).grupo; palco.add(lg); if (J.corrigirCores) J.corrigirCores(lg); lg.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
    const lente = K.pronto(new THREE.SpriteMaterial({ map: J.textura(128, 128, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,248,232,1)'); g.addColorStop(0.07, 'rgba(255,244,222,.85)'); g.addColorStop(0.16, 'rgba(255,232,196,.26)'); g.addColorStop(0.42, 'rgba(255,220,176,.07)'); g.addColorStop(1, 'rgba(255,214,160,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })), brilhoL = new THREE.Sprite(lente); brilhoL.position.set(0, 0, 0.14); lg.add(brilhoL);
    const gM = M ? { ativo: M.ativo } : null, B = M ? K.bicho(M, palco) : null; let poseM = null, mostraM = false; if (M) J.poseCriatura = (M2, dt, t) => { if (poseM) poseM(B, t); };
    const G = respingos(LEVE ? 260 : 640), po = J.po3D ? J.po3D.criar(LEVE ? 40 : 90) : null; palco.add(G.malha); if (po) palco.add(po.malha);
    const T = [], relogio = [], nova = s => { relogio.push(T.reduce((a, q) => a + q.dur, 0)); T.push(s); }, trilha = (R, i, KK) => K.trilhaMao(R, i, KK, palco), daRaiz = (R, x, y, z) => V(x, y, z).applyQuaternion(R.raiz.quaternion).add(R.raiz.position), segL = { pega: { cabo: 0.0172, p: [0, 0, -0.012], d: [0, 0, 1], lado: [-0.80, 0.60, 0] }, ob: lg }; let tG = 0;
    // a lanterna em p, apontada para a; g = tamanho do brilho da lente (visto de frente)
    const aponta = (p, a, f, g) => { lg.position.copy(p); lg.quaternion.setFromUnitVectors(V(0, 0, 1), a.clone().sub(p).normalize()); L.foco.p.copy(V(0, 0, 0.135).applyQuaternion(lg.quaternion).add(p)); L.foco.a.copy(a); L.foco.i = f; brilhoL.visible = f > 0.1 && g > 0; brilhoL.scale.setScalar(g); };
    const estado = o => {
      A.raiz.visible = o.a !== false; D.raiz.visible = o.d !== false; A.dePerto(!!o.perto, false); lg.visible = o.lant !== false && A.raiz.visible; A.corte(); D.corte(); A.medo(o.medo === undefined ? 0.75 : o.medo); D.medo(o.medoD === undefined ? 1 : o.medoD); A.boca(0.12); D.boca(0.12); A.esforco(o.esforco === undefined ? 0.35 : o.esforco); A.alivio(0); A.choro(0); D.esforco(0); D.alivio(0); D.choro(o.choroD === undefined ? 0.35 : o.choroD); D.lagrimas(0.85, 0.85, 0.8); brilhoL.visible = false;
      L.foco.cor.copy(LANTERNA); L.foco.ang = o.ang || 0.60; L.foco.pen = 0.95; L.foco.i = 0; L.ponto.cor.copy(FRIO); L.ponto.i = 0; J.feixeCena = o.feixe !== false && !LEVE; J.poeiraCena = 0; mostraM = !!o.m; poseM = null; G.limpar(); if (po) po.limpar(); lente.opacity = 1; F.luar(o.luar || null);
    };
    const irmaos = (t, p, d, op) => { op = op || {}; A.pose(Object.assign({ t: tG + t, x: p.x, y: 0, z: p.z, ry: p.ry, fase: p.fase, mov: p.mov, corrida: p.corrida }, op.a || {})); D.pose(Object.assign({ t: tG + t, x: d.x, y: 0, z: d.z, ry: d.ry, fase: d.fase / eD + 0.9, mov: d.mov, corrida: d.corrida }, op.d || {})); };
    const maos = p => { if (A.novo && D.novo && J.pessoa.maosDadas) J.pessoa.maosDadas(A.bn, 0, D.bn, 1, p === undefined ? 1 : p); };
    const raio = (f, atraso, alvo) => { F.raio(f, alvo); if (atraso !== undefined) setTimeout(() => { if (vivo) J.audio.som('trovao', undefined, Math.min(1, f)); }, atraso * 1000); }; let vivo = true;
    // as pisadas dos dois (metros por passo -> tempos), com agua e som
    const pisadas = (p, dur, o) => { const E = [], f0 = p(0).fase, k0 = Math.ceil((f0 - (o.fase || 0)) / PI); for (let k = k0; k < k0 + 60; k++) { const alvo = k * PI + (o.fase || 0); let a = 0, c = dur; if (p(dur).fase < alvo) break; for (let i = 0; i < 22; i++) { const m = (a + c) / 2; if (p(m).fase < alvo) a = m; else c = m; } const q = p(a), s = k & 1 ? 1 : -1; E.push({ t: a, x: q.x + Math.cos(q.ry) * s * 0.09 * (o.esc || 1) + Math.sin(q.ry) * 0.12, z: q.z - Math.sin(q.ry) * s * 0.09 * (o.esc || 1) + Math.cos(q.ry) * 0.12, ry: q.ry }); } return E; };
    const molha = (E, f, n) => E.forEach(e => G.pisa(e.t, e.x, e.z, f, Math.sin(e.ry) * 0.7, Math.cos(e.ry) * 0.7, LEVE ? Math.ceil(n / 2) : n)), sons = (E, f) => E.map(e => [e.t, () => { som.nome('passo', V(e.x, 0, e.z), f); sd.poca(V(e.x, 0, e.z), f * 0.6); }]);
    // as patas dela batendo no chao
    const patas = (s0, vel, dur, onde, f) => { const E = []; for (const f0 of [0, 0.10, 0.52, 0.62]) for (let k = Math.ceil(s0 / PASSO - f0); ; k++) { const t = ((k + f0) * PASSO - s0) / vel; if (t > dur) break; if (t >= 0) E.push([t, () => { const p = onde(t); sdP.unha(p, 0.75 * f); som.tom(som.sai(p, 3.2, 0.8), som.ag(), 'sine', 88, 38, 0.75 * f, 0.002, 0.13); }]); } return E; };

    // ===== 1. a estrada: a lanterna sai da neblina, e o raio mostra o que vem atras =====
    nova((() => {
      const vel = 5.5, X0 = -84, pA = corrida([[X0, 55.55], [X0 + 60, 55.55]], vel), pD = corrida([[X0 - 0.22, 56.05], [X0 + 60, 56.05]], vel), R = 3.35, mE = trilha(A, 1, [[0, segL]]), eA = pisadas(pA, 5.2, {}), eD2 = pisadas(pD, 5.2, { esc: eD, fase: 0.9 });
      const cm = K.camera([[0, -46.2, 0.24, 53.75, -80, 3.0, 57.9, 35], [1.4, -46.2, 0.24, 53.76, -80, 2.8, 57.5, 33], [3.3, -46.9, 0.27, 53.85, -78, 2.55, 55.9, 25], [5.2, -46.9, 0.32, 53.95, -70, 1.95, 55.6, 27]], palco, { mao: 0.006 });
      return { dur: 5.2, titulo: 'TEMPORADA 2', texto: 'Capítulo 1 — Solar das Acácias', cam: cm, ini() { estado({ m: 1, ang: 0.50 }); if (J.audio.climaJogo) J.audio.climaJogo(true); molha(eA, 0.8, 8); molha(eD2, 0.6, 6); },
        ev: [[0.35, () => sd.grave(0.8)], [1.05, () => raio(0.35, 1.6)], [R, () => raio(1.25, undefined, [-122, 45.5])], [R + 0.05, () => sdP.susto(0.32)], [R + 0.55, () => J.audio.som('trovao', undefined, 1)], [4.4, () => sdD.rosna(V(-64, 1, 56), 1.4, 0.8)], ...sons(eA, 0.9), ...sons(eD2, 0.6)],
        quadro(t, dt) {
          const p = pA(t), d = pD(t); irmaos(t, p, d); const osc = Math.sin(p.fase); aponta(daRaiz(A, 0.26, 1.10 + 0.03 * Math.sin(p.fase * 2), 0.34), daRaiz(A, 0.1 + 0.55 * osc, 0.75 + 0.25 * Math.cos(p.fase), 7), 0.85, 0.95 + 0.55 * Math.max(0, 1 - Math.abs(osc))); A.mao(1, mE(t)); maos(); A.olhar(V(-40, 1.3, 55.6), dt); D.olhar(V(-40, 1.0, 56), dt); A.boca(0.35 + 0.12 * Math.sin(t * 13)); D.boca(0.42 + 0.10 * Math.sin(t * 15));
          // o raio pisca tres vezes: no primeiro clarao ela esta de pe, no segundo ja esta mais perto, no terceiro vem de quatro
          const e = t - R; mostraM = e >= -0.02; poseM = B2 => { if (e < 0.12) veste(B2, noMundo(Object.assign({}, POSE.pe, { c: [0.10, 0, 0.42] }), -70.6, 54.05, HP, 0)); else if (e < 0.27) veste(B2, noMundo(Object.assign({}, POSE.pe, { c: [0.0, 0, -0.30], t: [0.34, 0, 0] }), -69.2, 54.10, HP, 0)); else { const s = 1.4 + (e - 0.27) * 6.6; veste(B2, noMundo(galope(s, { b: 0.4 }), -68.4 + (e - 0.27) * 6.6, 54.15, HP, 0)); } };
        } };
    })());

    // ===== 2. os dois de frente, de maos dadas; o Davi olha para tras =====
    nova((() => {
      const vel = 5.4, X0 = -61, DUR = 4.5, pA = corrida([[X0, 55.50], [X0 + 60, 55.50]], vel), pD = corrida([[X0 - 0.10, 55.98], [X0 + 60, 55.98]], vel), mE = trilha(A, 1, [[0, segL]]), eA = pisadas(pA, DUR, {}), eD2 = pisadas(pD, DUR, { esc: eD, fase: 0.9 });
      const xM = t => X0 - 15.5 + vel * t + 1.55 * t, v2 = V(), a2 = V(), rnd = () => (Math.random() - 0.5) * 2;
      const cam = (camera, t) => { const k = entre(t, 0, DUR), q = tG + t, m = treme ? 1 : 0.35, x = pA(t).x, af = mix(2.35, 1.95, k); v2.set(x + af + 0.05 * Math.sin(q * 1.7), 1.74 + 0.022 * Math.sin(q * 6.1) * m + 0.018 * Math.sin(q * 11) * m, 55.52 + 0.10 * Math.sin(q * 0.9)); a2.set(x - 1.2, 1.43 + 0.012 * Math.sin(q * 6.1 + 0.6) * m, 55.90 + 0.03 * Math.sin(q * 1.3)); v2.y += rnd() * 0.004 * m; camera.position.copy(v2); camera.up.set(0.0, 1, 0.012 * Math.sin(q * 3.1) * m); camera.lookAt(a2); const f = mix(41, 36, k); if (Math.abs(camera.fov - f) > 0.01) { camera.fov = f; camera.updateProjectionMatrix(); } camera.up.set(0, 1, 0); camera.updateMatrixWorld(); };
      return { dur: DUR, texto: '[Você] "Não olha pra trás, Davi! Só corre!"', cam, ini() { estado({ m: 1, ang: 0.62, perto: 0, medo: 0.7, esforco: 0.5 }); molha(eA, 0.7, 7); molha(eD2, 0.6, 5); },
        ev: [[0.05, () => sdP.arfa(V(X0 + 3, 1.4, 55.7), 1.1, 9)], [1.35, () => raio(1.1, 0.7, [-128, 66])], [1.55, () => sdD.choro(V(X0 + 9, 1.1, 56), { n: 1, f: 0.5 })], [2.0, () => { if (M && M.emissor && M.emissor.urro) M.emissor.urro(); }], [3.6, () => raio(0.55, 1.1)], ...sons(eA, 0.8), ...sons(eD2, 0.55), ...patas(0, vel + 1.55, DUR, t => V(xM(t) + 6, 0, 57.2), 0.8)],
        quadro(t, dt) {
          const p = pA(t), d = pD(t), tras = pulso(t, 1.30, 1.75); irmaos(t, p, d, { d: {} }); const osc = Math.sin(p.fase); aponta(daRaiz(A, 0.27, 1.04 + 0.03 * Math.sin(p.fase * 2), 0.32), daRaiz(A, 0.75 + 0.35 * osc, 0.35 + 0.15 * Math.cos(p.fase), 5), 1.9, 0.62); A.mao(1, mE(t)); maos();
          A.olhar(t > 2.05 && t < 2.75 ? V(d.x, 1.05, d.z) : V(p.x + 12, 1.35, 55.3), dt, 1, { vel: 9 }); D.olhar(tras > 0.12 ? V(d.x - 6, 1.7, 58.6) : V(d.x + 9, 1.25, 55.8), dt, 1, { vel: 9, gira: 0.9 });
          const fala = t > 2.0 && t < 3.9 ? 0.14 + 0.50 * Math.abs(Math.sin((t - 2.0) * 9.2)) * (0.6 + 0.4 * Math.sin(t * 4.1)) : 0.34 + 0.10 * Math.sin(t * 12); A.boca(fala); D.boca(0.32 + 0.10 * Math.sin(t * 14) + 0.35 * pulso(t, 1.5, 1.0)); D.medo(1);
          poseM = B2 => { const s = (vel + 1.55) * t, x = xM(t); veste(B2, noMundo(galope(s, { b: 0.35 + 0.4 * entre(t, 1.9, 2.4), olha: 0.05 }), x, 57.35, HP - 0.02, 0)); };
          const br = F.clarao; L.ponto.cor.copy(QUENTE); L.ponto.p.set(p.x + 1.8, 1.55, 54.6); L.ponto.d = 4.6; L.ponto.i = 0.58 + 0.9 * br;
        } };
    })());

    // ===== 3. o carro batido: ela cai em cima do teto, para... e so escuta trovao =====
    const CAR = F.carros[F.carros.length - 1].grupo, cry = CAR.rotation.y, naCar = (x, z) => [CAR.position.x + x * Math.cos(cry) + z * Math.sin(cry), CAR.position.z - x * Math.sin(cry) + z * Math.cos(cry)], TT = naCar(0, -0.2), RT = cry + HP, y0C = CAR.position.y; let dip = 0; const carro = (t, t0, f) => { const e = t - t0; dip = e < 0 ? 0 : -0.085 * f * Math.exp(-e * 5) * Math.cos(e * 15) - 0.022; CAR.position.y = y0C + dip; CAR.rotation.x = e < 0 ? 0 : 0.012 * f * Math.exp(-e * 4) * Math.sin(e * 13); };
    nova((() => {
      const vel = 5.4, X0 = -56.6, DUR = 6.2, pA = corrida([[X0, 55.62], [X0 + 60, 55.62]], vel), pD = corrida([[X0 - 0.15, 56.10], [X0 + 60, 56.10]], vel), mE = trilha(A, 1, [[0, segL]]), eA = pisadas(pA, 2.2, {}), eD2 = pisadas(pD, 2.2, { esc: eD, fase: 0.9 }), CAI = 1.72, SOLTA = 1.24, P0 = [-60.9, 57.35];
      const cm = K.camera([[0, -47.3, 0.44, 54.35, -53.6, 1.05, 57.6, 43], [1.5, -47.3, 0.44, 54.35, -53.0, 1.30, 58.0, 43], [2.4, -47.5, 0.46, 54.5, -53.05, 1.62, 58.1, 41], [DUR, -48.5, 0.58, 55.15, -53.05, 2.02, 58.1, 37]], palco, { mao: 0.008, treme: t => treme ? 0.006 + 0.10 * golpe(t, CAI, 6) : 0 });
      return { dur: DUR, texto: 'Ele não enxerga. Ele escuta. E, naquele segundo, só existia o trovão.', cam: cm, ini() { estado({ m: 1, ang: 0.60, medo: 0.75 }); molha(eA, 1.0, 14); molha(eD2, 0.8, 9); G.pisa(CAI, TT[0] + 0.5, TT[1] - 0.4, 0.01, 0, 0, 0); if (po) for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; po.nuvem({ t: CAI + Math.random() * 0.02, p: V(TT[0] + Math.cos(a) * 0.45, 1.42, TT[1] + Math.sin(a) * 0.5), v: V(Math.cos(a) * 1.1, 0.25 + Math.random() * 0.5, Math.sin(a) * 1.1), r0: 0.05, r1: 0.26 + Math.random() * 0.14, dur: 0.8 + Math.random() * 0.4, a: 0.20, sobe: -0.3 }); } },
        ev: [[0.02, () => sdP.arfa(V(X0 + 4, 1.4, 55.7), 1, 3)], [SOLTA, () => sdD.garra(V(P0[0], 0, P0[1]), 1)], [CAI, () => { sd.lata(V(TT[0], 1.4, TT[1]), 1.25); sdP.unha(V(TT[0], 1.4, TT[1]), 1.2); som.cacos(V(TT[0], 1.2, TT[1]), 7); if (navigator.vibrate) try { navigator.vibrate(60); } catch (e) {} }], [2.55, () => raio(1.3, 0.25, [-112, 118])], [2.95, () => J.audio.som('trovao', undefined, 1)], [3.3, () => { if (M && M.emissor && M.emissor.estalo) M.emissor.estalo(); }], [4.25, () => raio(0.7, 0.35)], [4.9, () => sdP.osso(V(TT[0], 2, TT[1]), 0.6)], ...sons(eA, 1), ...sons(eD2, 0.7)],
        quadro(t, dt) {
          const p = pA(t), d = pD(t); irmaos(t, p, d); const osc = Math.sin(p.fase); aponta(daRaiz(A, 0.26, 1.08 + 0.03 * Math.sin(p.fase * 2), 0.34), daRaiz(A, 0.2 + 0.4 * osc, 0.6, 6), 2.2, 0.5); A.mao(1, mE(t)); maos(); A.olhar(V(p.x + 10, 1.3, 55.4), dt); D.olhar(V(d.x + 10, 1.1, 55.8), dt); A.boca(0.4); D.boca(0.45); if (t > 2.6) { A.raiz.visible = D.raiz.visible = lg.visible = false; L.foco.i = 0; }
          carro(t, CAI, 1);
          poseM = B2 => {
            if (t < SOLTA) { const v = 9.4, x = P0[0] - (SOLTA - t) * v; veste(B2, noMundo(galope(PASSO * 0.42 - (SOLTA - t) * v, { b: 0.4 }), x, P0[1] - 0.10 * (SOLTA - t), HP - 0.04, 0)); return; }
            const res = 0.014 * Math.sin((t - CAI) * 4.2);
            if (t < CAI) { const u = (t - SOLTA) / (CAI - SOLTA), x = mix(P0[0], TT[0], u), z = mix(P0[1], TT[1], u), y = mix(0.95, 1.86, u) + 0.62 * Math.sin(u * PI) * (1 - 0.2 * u), ry = mix(HP, RT, sv(u)), g0 = galope(PASSO * 0.42, { b: 0.4 }), ar = Object.assign({}, POSE.ar, { q: [0, y, 0], m: POSE.ar.m.map(m => Object.assign({}, m, { em: [m.em[0], m.em[1] + y, m.em[2]] })), l: POSE.ar.l.map(l => ({ em: [l.em[0], l.em[1] + y, l.em[2]], c: l.c })) }); let P = mist(g0, ar, entre(u, 0, 0.35)); P = mist(P, POSE.teto, entre(u, 0.55, 1)); veste(B2, noMundo(P, x, z, ry, 0)); return; }
            const amassa = golpe(t, CAI, 7), sobe = entre(t, 2.75, 3.95), tomba = 0.55 * entre(t, 3.15, 3.7) - 0.95 * entre(t, 4.55, 5.0), viraC = 0.30 * entre(t, 3.3, 3.9) - 0.75 * entre(t, 4.45, 5.05), P1 = mist(POSE.teto, POSE.escuta, sobe), tic = 0.05 * Math.sin(t * 34) * pulso(t, 4.4, 0.35);
            P1.q = [P1.q[0], P1.q[1] - 0.20 * amassa + res, P1.q[2]]; P1.t = [P1.t[0] + 0.12 * amassa + res, 0.25 * viraC, 0]; P1.p = [P1.p[0], 0.45 * viraC, 0.35 * tomba]; P1.c = [P1.c[0] + 0.25 * amassa, 0.50 * viraC + tic, 0.75 * tomba + tic]; P1.b = 0.10 + 0.10 * pulso(t, 3.4, 1.4); veste(B2, noMundo(P1, TT[0], TT[1], RT - 0.52 * sobe, dip));
          };
          L.ponto.p.set(-49.6, 1.9, 55.4); L.ponto.d = 6.5; L.ponto.i = 0.42 * entre(t, 1.6, 2.4);
        } };
    })());

    // ===== 4. a poca =====
    const PC = [-15.6, 52.6], naPoca = e => Math.hypot((e.x - PC[0]) / 2.1, (e.z - PC[1]) / 1.6) < 1;
    nova((() => {
      const vel = 5.2, DUR = 1.55, pA = corrida([[-19.0, 54.25], [-15.35, 52.35], [-10.2, 47.4]], vel), pD = corrida([[-19.4, 53.95], [-15.75, 51.92], [-10.7, 47.0]], vel), mE = trilha(A, 1, [[0, segL]]), eA = pisadas(pA, DUR, {}), eD2 = pisadas(pD, DUR, { esc: eD, fase: 0.9 });
      const cm = K.camera([[0, -17.6, 0.12, 53.55, -14.2, 0.30, 51.4, 44], [DUR, -17.3, 0.13, 53.35, -13.0, 0.52, 50.2, 42]], palco, { mao: 0.008, treme: t => treme ? 0.012 * pulso(t, 0.35, 0.8) : 0 });
      return { dur: DUR, cam: cm, ini() { carro(-1, 0, 0); estado({ m: 0, ang: 0.56, medo: 0.7 }); [eA, eD2].forEach((E, i) => E.forEach(e => { const n = naPoca(e); G.pisa(e.t, e.x, e.z, n ? 1.45 - 0.3 * i : 0.7, Math.sin(e.ry) * 0.5, Math.cos(e.ry) * 0.5, Math.round((n ? 95 : 7) / (LEVE ? 2.5 : 1))); if (n && po) for (let k = 0; k < 4; k++) { const a = Math.random() * 6.283; po.nuvem({ t: e.t, p: V(e.x, 0.06, e.z), v: V(Math.cos(a) * 0.9, 0.7 + Math.random() * 0.5, Math.sin(a) * 0.9), r0: 0.03, r1: 0.20, dur: 0.55, a: 0.16, sobe: -0.6 }); } })); },
        ev: eA.concat(eD2).map(e => [e.t, () => { som.nome('passo', V(e.x, 0, e.z), 0.9); sd.poca(V(e.x, 0, e.z), naPoca(e) ? 1.6 : 0.5); }]),
        quadro(t, dt) { const p = pA(t), d = pD(t); irmaos(t, p, d); aponta(daRaiz(A, 0.26, 1.08 + 0.03 * Math.sin(p.fase * 2), 0.34), daRaiz(A, 0.1 + 0.4 * Math.sin(p.fase), 0.45, 5), 2.4, 0.4); A.mao(1, mE(t)); maos(); A.olhar(V(0, 2.2, 31), dt); D.olhar(V(0, 1.6, 31), dt); L.ponto.p.set(-15.9, 0.75, 53.4); L.ponto.d = 5; L.ponto.i = 0.95; } };
    })());

    // ===== 4b. o shopping inteiro num clarao =====
    nova((() => {
      const vel = 5.2, DUR = 4.1, pA = corrida([[-13.0, 50.1], [-10.2, 47.4], [-3.4, 38.6], [-1.0, 33.2]], vel), pD = corrida([[-13.4, 49.7], [-10.7, 47.0], [-3.9, 38.2], [-1.45, 32.8]], vel), mE = trilha(A, 1, [[0, segL]]), eA = pisadas(pA, 3.9, {}), eD2 = pisadas(pD, 3.9, { esc: eD, fase: 0.9 }), R = 1.25, C0 = 2.55;
      const cm = K.camera([[0, 2.6, 0.85, 60.1, -1.2, 9.9, 31, 61], [DUR, 1.9, 1.75, 58.4, -0.7, 11.2, 31, 60]], palco, { mao: 0.010 });
      return { dur: DUR, texto: 'O único lugar com paredes por perto era o shopping abandonado.', cam: cm, ini() { estado({ m: 0, ang: 0.56, medo: 0.7 }); molha(eA, 0.7, 5); molha(eD2, 0.6, 4); },
        ev: [[R, () => { raio(1.35, undefined, [-60, 4]); sd.grave(1); }], [R + 1.0, () => J.audio.som('trovao', undefined, 1)], [C0, () => som.faisca(V(4, 6, 40), 1.5)], [C0 + 0.4, () => som.faisca(V(4, 6, 40), 1.1)], ...sons(eA, 0.55), ...sons(eD2, 0.4)],
        quadro(t, dt) {
          const p = pA(t), d = pD(t); irmaos(t, p, d); const osc = Math.sin(p.fase); aponta(daRaiz(A, 0.26, 1.08 + 0.03 * Math.sin(p.fase * 2), 0.34), daRaiz(A, 0.1 + 0.4 * osc, 0.6, 7), 3.8, 0); A.mao(1, mE(t)); maos(); A.olhar(V(0, 2.2, 31), dt); D.olhar(V(0, 1.6, 31), dt);
          const c = t - C0; F.letreiro(c < 0 || c > 1.25 ? 0 : (c < 0.10 ? 1.4 : c < 0.17 ? 0.1 : c < 0.30 ? 1.1 : c < 0.40 ? 0 : c < 0.52 ? 1.7 : c < 0.95 ? 0.75 + 0.25 * Math.sin(c * 90) : 0.6 * (1.25 - c) / 0.3));
        } };
    })());

    // ===== 5. do lado de dentro do vidro: a corrente, e o trovao que para =====
    nova((() => {
      const ZF = porta.pos.z, DUR = 6.4, BATE = 1.02, pA = K.percurso([[0, -1.55, ZF + 5.4, PI - 0.16], [0.80, -0.72, ZF + 1.35, PI - 0.10], [BATE, -0.60, ZF + 0.68, PI], [1.5, -0.58, ZF + 0.62, PI - 0.16], [DUR, -0.56, ZF + 0.60, PI - 0.20]]), pD = K.percurso([[0, -1.05, ZF + 5.9, PI - 0.16], [0.95, 0.30, ZF + 1.40, PI - 0.18], [1.28, 0.62, ZF + 0.70, PI], [2.3, 0.64, ZF + 0.70, PI + 0.05], [2.95, 0.66, ZF + 0.84, PI + 1.9], [4.35, 0.66, ZF + 0.84, PI + 2.0], [4.95, 0.60, ZF + 0.74, PI + 0.62], [DUR, 0.60, ZF + 0.74, PI + 0.55]]);
      const vidro = (x, y, i) => ({ em: [x, y, ZF + 0.030], d: [i ? 0.10 : -0.10, 1, 0.02], n: [0, 0, -1], f: 'aberta', c: [i ? -0.8 : 0.8, -0.9, 0.5] }), P = [1.95, 2.42, 2.90, 3.5], puxa = t => P.reduce((a, q) => a + golpe(t, q, 9) * Math.sin(Math.max(0, t - q) * 26), 0), corr = { em: [0.045, 1.075, ZF + 0.165], d: [-0.55, -0.30, -0.78], n: [-0.70, 0.25, 0.30], f: 'concha', c: [0.85, -0.6, 0.55], mexe: t => [0, 0.012 * puxa(t), 0.045 * Math.abs(puxa(t))] };
      const mA = trilha(A, 0, [[BATE - 0.30, 0], [BATE, vidro(-0.36, 1.46, 0)], [1.45, vidro(-0.36, 1.44, 0)], [1.80, corr], [3.9, corr], [4.35, vidro(-0.34, 1.40, 0)]]), mE = trilha(A, 1, [[0, segL]]), mD = [0, 1].map(i => trilha(D, i, [[1.05, 0], [1.32, vidro(i ? 0.46 : 0.82, 1.12, i)], [2.35, vidro(i ? 0.46 : 0.82, 1.11, i)], [2.75, 0], [4.45, 0], [5.0, i ? { em: [-0.12, 1.02, ZF + 0.56], d: [-0.9, 0.2, -0.2], n: [0, -0.4, -1], f: 'concha', c: [-0.4, -0.9, 0.4] } : 0]]));
      const cm = K.camera([[0, 0.02, 1.24, ZF - 2.45, -0.04, 1.24, ZF + 1, 46], [BATE, 0.03, 1.25, ZF - 2.30, -0.02, 1.26, ZF + 1, 45], [2.6, 0.06, 1.28, ZF - 1.95, 0.02, 1.27, ZF + 1, 44], [DUR, 0.12, 1.31, ZF - 1.42, 0.10, 1.30, ZF + 1, 42]], palco, { mao: 0.006, treme: t => treme ? 0.05 * golpe(t, BATE, 8) + 0.012 * Math.abs(puxa(t)) : 0 });
      return { dur: DUR, texto: 'A porta estava acorrentada. [Davi] "Mano… o trovão parou."', cam: cm, ini() { estado({ m: 0, ang: 0.60, medo: 0.85, esforco: 0.6 }); L.foco.i = 0; },
        ev: [[0.02, () => { for (let k = 0; k < 5; k++) setTimeout(() => { if (vivo) som.nome('passo', V(-0.5, 0, ZF + 4 - k), 0.7); }, k * 170); }], [BATE, () => { sd.vidro(V(0, 1.4, ZF), 1.2); sd.corrente(V(0, 1, ZF), 0.7); porta.bate(1); }], [1.32, () => { sd.vidro(V(0.6, 1.1, ZF), 0.6); porta.bate(0.6); }], [1.2, () => sdP.arfa(V(0, 1.4, ZF + 0.5), 0.9, 10)], ...P.map((q, i) => [q, () => { sd.corrente(V(0, 1.05, ZF), 1.1 + 0.1 * i, 18); som.ruido(som.sai(V(0, 1.2, ZF), 2), som.ag(), 0.06, 340, 1, 0.8, 'lowpass'); porta.bate(0.55); }]), [2.30, () => raio(1.15, 0.5)]],
        quadro(t, dt) {
          const p = pA(t), d = pD(t), px = puxa(t), q0 = t > BATE ? 1 : 0; irmaos(t, p, d, { a: q0 ? { tronco: [0.10 + 0.05 * px + 0.10 * golpe(t, BATE, 7) + 0.012 * Math.sin(t * 9), 0, 0.03 * px] } : {}, d: t > 1.3 ? { tronco: [0.08 + 0.015 * Math.sin(t * 10), 0, 0] } : {} });
          const k = entre(t, 0.55, BATE), lp = daRaiz(A, 0.27, 1.10, 0.34).lerp(V(-0.90, 1.25, ZF + 0.36), k), la = daRaiz(A, 0.1, 0.7, 5).lerp(V(mix(-0.10, 0.02, entre(t, 1.5, 2.0)), mix(1.15, 1.02, entre(t, 1.5, 2.0)), ZF - (t > 1.5 ? 0.10 : 2.6)), k); aponta(lp, la, mix(2.2, 1.5, k), mix(0.9, 0.42, k)); A.mao(1, mE(t)); A.mao(0, mA(t)); if (t < 0.85) maos(1 - entre(t, 0.60, 0.85)); D.mao(0, mD[0](t)); D.mao(1, mD[1](t));
          A.olhar(t < 1.4 ? V(0.2, 1.45, ZF - 4) : t < 4.0 ? V(0, 1.05, ZF) : t < 5.0 ? V(0.55, 1.15, ZF + 0.8) : V(0.6, 1.9, ZF + 20), dt, 1, { vel: 8 }); D.olhar(t < 2.4 ? V(0.4, 1.3, ZF - 3) : t < 4.55 ? V(-8, 1.5, ZF + 22) : V(-0.25, 1.55, ZF + 0.6), dt, 1, { vel: 7 }); A.boca(t < 4 ? 0.30 + 0.10 * Math.sin(t * 11) + 0.25 * Math.abs(px) : 0.14); A.esforco(t < 3.9 ? 0.55 + 0.4 * Math.abs(px) : 0.05); A.medo(t < 4.6 ? 0.8 : 1.1); D.boca(t > 4.75 && t < 6.0 ? 0.12 + 0.34 * Math.abs(Math.sin((t - 4.75) * 7.5)) : 0.22 + 0.06 * Math.sin(t * 9));
          const br = F.clarao; L.ponto.cor.copy(QUENTE); L.ponto.p.set(0.02, 1.98, ZF + 0.22); L.ponto.d = 3.2; L.ponto.i = 1.55 * entre(t, 0.5, 1.1) * (1 - 0.5 * br);
        } };
    })());

    // ===== 6. ela ouviu =====
    nova((() => {
      const OUVE = 0.55, SALTA = 1.98, DUR = 2.62, cm = K.camera([[0, -50.72, 2.00, 56.72, -52.22, 2.60, 58.12, 37], [OUVE, -50.74, 2.00, 56.74, -52.22, 2.60, 58.12, 36], [SALTA - 0.1, -50.95, 1.96, 56.94, -52.18, 2.60, 58.10, 34], [SALTA + 0.25, -50.75, 1.50, 56.70, -51.6, 2.55, 57.7, 52], [DUR, -50.72, 1.22, 56.66, -50.40, 2.95, 56.95, 64]], palco, { mao: 0.005, treme: t => treme ? 0.020 * pulso(t, 1.25, 0.8) + 0.05 * golpe(t, SALTA, 6) : 0 });
      const ouvindo = Object.assign({}, POSE.escuta);
      return { dur: DUR, texto: 'E a corrente fez barulho demais.', cam: cm, ini() { estado({ a: false, d: false, m: 1 }); carro(9, 0, 0); }, ev: [[0.10, () => sd.corrente(V(0, 1, 31), 6, 14)], [OUVE, () => sdP.osso(V(TT[0], 2.2, TT[1]), 1.1)], [1.22, () => { if (M && M.emissor && M.emissor.urro) M.emissor.urro(); sdP.susto(J.cfg.d.sustoSuave ? 0.3 : 0.65); raio(1.2, 0.15); }], [SALTA, () => { sdD.garra(V(TT[0], 1.4, TT[1]), 1.2); sd.lata(V(TT[0], 1.4, TT[1]), 0.7); }]],
        quadro(t) {
          const v = entre(t, OUVE, OUVE + 0.09), v2 = entre(t, OUVE + 0.34, OUVE + 0.46), abre = entre(t, 1.12, 1.32), u = lim((t - SALTA) / 0.62, 0, 1), res = 0.012 * Math.sin(t * 5); if (u > 0) carro(t, SALTA, 0.9);
          poseM = B2 => {
            const P1 = mist(ouvindo, POSE.teto, entre(t, 1.45, SALTA - 0.04)), tr = 0.03 * Math.sin(t * 43) * abre * (1 - u); const gir = mix(1.10, 0.52 * (1 - entre(t, 1.40, SALTA - 0.04)), v); P1.t = [P1.t[0] + res, 0.18 * gir, 0]; P1.p = [P1.p[0] - 0.03 * v2 - 0.08 * abre, 0.32 * gir, 0.20 * (1 - v)]; P1.c = [P1.c[0] - 0.03 * v2 - 0.10 * abre + tr, 0.50 * gir + tr, 0.55 * (1 - v) - 0.40 * v + 0.40 * v2]; P1.b = 0.06 + 0.98 * abre;
            const ry = RT - 0.52 * (1 - entre(t, 1.40, SALTA - 0.04)); if (u <= 0) { veste(B2, noMundo(P1, TT[0], TT[1], ry, dip)); return; }
            const y = 1.86 + 0.80 * Math.sin(Math.min(1, u * 1.15) * PI * 0.62), ar = Object.assign({}, POSE.ar, { b: 1, q: [0, y, 0], m: POSE.ar.m.map(m => Object.assign({}, m, { em: [m.em[0], m.em[1] + y, m.em[2]] })), l: POSE.ar.l.map(l => ({ em: [l.em[0], l.em[1] + y, l.em[2]], c: l.c })) }), P = mist(P1, ar, entre(u, 0, 0.42)); veste(B2, noMundo(P, TT[0] + 4.6 * u, TT[1] - 2.9 * u, mix(RT, RT + 0.02, u), 0));
          };
          L.ponto.p.set(-50.6, 2.5, 55.6); L.ponto.d = 5.5; L.ponto.i = 0.60; if (B) L.foco.i = 0;
        } };
    })());

    const S = { tomadas: T, luz: lz, palco, antes(k, t) { tG = relogio[k]; F.forcar = 1; F.sombraViva = !LEVE; if (M) { M.destinoRede = null; M.vel = 0; M.estado = 'ouvindo'; M.pausa = 9; } void t; },
      depois(k, t, dt, cam) { if (M) M.ativo = mostraM; const br = F.clarao, acesa = lg.visible && L.foco.i > 0.1; G.quadro(t, cam, br, acesa ? L.foco.p : null, acesa ? 0.35 : 0); if (po) { const cl = V().setFromMatrixPosition(cam.matrixWorld); po.quadro(t, () => [0.07 + 0.5 * br, 0.095 + 0.6 * br, 0.15 + 0.8 * br], cl); } },
      fim() { carro(-1, 0, 0); F.letreiro(0); F.luar(null); F.forcar = null; F.sombraViva = false; J.poseCriatura = null; J.feixeCena = false; J.poeiraCena = 0; if (B) B.volta(); if (M) { if (h.ehHost) { M.teleportar(V(-40, 0, 55.6)); M.ativo = true; } else M.ativo = gM.ativo; M.vel = 0; M.pausa = 0; if (M.anim && M.anim.replanta) M.anim.replanta(); } },
      limpar() { vivo = false; A.soltar(); D.soltar(); if (A.novo && J.poseAnim && !(gB && gB.bn === A.bn)) J.poseAnim.guardado = { ch, bn: A.bn }; G.descartar(); if (po) po.descartar(); h.cena.remove(palco); lente.map.dispose(); lente.dispose(); if (h.aoAcabar) h.aoAcabar(); } };
    const c = K.cena(S); Object.assign(c, { A, D, palco, L, estado }); lz.ligar(); c.op = { fadeIni: 1.4, limpar: () => c.limpar() }; return c;
  }
  // se alguma coisa falhar na montagem, nada fica pendurado no jogo
  function criar(h) { try { return montar(h); } catch (e) { console.error('abertura', e); J.luzCena = null; J.feixeCena = false; J.poseCriatura = null; if (h.casa && h.casa.fora) { h.casa.fora.forcar = null; h.casa.fora.luar(null); } const l = h.cena.getObjectByName('cenaAbertura'); if (l) h.cena.remove(l); return null; } }
  return { criar, montar, galope, noMundo, veste, POSE, sons: sd };
})();
