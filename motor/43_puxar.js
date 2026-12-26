// puxar.js — o botao "Puxar" do editor de rosto (42_construa.js): bolinhas em cima do rosto que a pessoa arrasta com o dedo ou com o mouse.
// Cada bolinha mora num ponto da pele e mexe nas mesmas reguas da direita: de lado mexe numa, para cima e para baixo em outra. Com o rosto virado,
// arrastar de lado vira "para dentro e para fora". Os numeros sao quantos milimetros aquele ponto anda com a regua em -100 e em +100 (medidos na malha).
J.puxar = (() => {
  // parte: [x, y, z do ponto (mm, no lado esquerdo do rosto), { x: para fora, y: para cima, z: para a frente }]. solto: o ponto nao e da pele (o desenho da sobrancelha), entao ele anda por conta
  const PONTOS = {
    rosto: [[0, 1709, 12, { y: ['ca', -9, 10] }], [72, 1635, 30, { x: ['cl', -5.4, 6.5] }], [60, 1577, 100, { x: ['r13', -8.1, 8.1] }], [55, 1523, 55, { x: ['r14', -6.9, 6.5] }], [0, 1492, 129, { x: ['r19', -12.9, 12.9], y: ['r15', 9.5, -9.5], z: ['r17', -8.7, 9.8] }], [0, 1624, -64, { z: ['r11', 10, -13] }]],
    testa: [[0, 1682, 114, { y: ['t10', -6.7, 7.8], z: ['t16', -7.3, 8.4] }], [0, 1650, 133, { z: ['t14', -4, 6] }], [50, 1652, 110, { x: ['t11', -7.4, 6.9] }], [30, 1655, 127, { z: ['t15', -3.7, 6.1] }], [60, 1628, 93, { x: ['t18', -6.5, 6.1], z: ['t19', -4.1, 3.6] }], [32, 1626, 132, { z: ['t20', -5.2, 7.9] }], [0, 1612, 136, { z: ['t21', -4.5, 5.9] }], [50, 1615, 121, { z: ['t22', -4.4, 5.4] }]],
    sobrancelha: [[12.5, 1608.5, 134, { x: ['sd', -5, 4.5], y: ['s16', -3.6, 4.6] }, 'solto'], [40, 1614, 126, { x: ['s12', -10, 6], y: ['s11', -5.2, 6.4] }, 'solto'], [54.5, 1610.5, 112, { x: ['s10', -15, 7.5], y: ['s17', -6.4, 5.4] }, 'solto'], [28, 1624, 132, { y: ['sa', -3.1, 2.4] }]],
    olhos: [[45, 1598, 116, { x: ['o10', -2.5, 2.6] }], [16, 1597, 123, { y: ['oi', -2.3, 2.5] }], [30, 1608, 125, { y: ['o11', -2.1, 3] }], [30, 1584, 118, { x: ['od', -2.9, 3.9], y: ['oy', -1.8, 3.2], z: ['o14', -5.3, 4.3] }]],
    nariz: [[0, 1598, 134, { z: ['n11', -3.5, 4.1] }], [0, 1582, 144, { z: ['nk', -2.9, 3.7] }], [7, 1586, 139, { x: ['nb', -1.8, 2.6] }], [0, 1564, 155, { x: ['n15', -4.9, 4.9], y: ['nx', -11.7, 3.9], z: ['np', -8.1, 6.1] }], [15, 1560, 137, { x: ['nl', -4, 2.8], y: ['n13', -4.5, 3.6] }], [0, 1550, 143, { y: ['nc', 5.3, -4] }]],
    boca: [[26, 1532, 120, { x: ['bl', -3.2, 3.3], y: ['bc', -2.9, 3.4] }], [0, 1541, 143, { y: ['bs', -3, 1.6], z: ['bf', -2.1, 1.6] }], [0, 1530, 137, { y: ['ba', -5.2, 3.7] }], [0, 1519, 136, { y: ['bi', 2, -2.9], z: ['b15', -4.1, 4.6] }]],
    orelhas: [[83, 1605, 24, { x: ['e15', -4.5, 5.4], y: ['e12', -5.7, 5.9], z: ['e10', 6.3, -6.8] }], [86, 1586, 20, { x: ['ea', -7.6, 7.9], z: ['e11', 2.8, -3] }], [74, 1555, 33, { x: ['e16', -3.3, 6.2], y: ['el', 4, -5.7] }], [74, 1577, 38, { y: ['ey', -7.1, 6.1], z: ['e13', -6.6, 6.2] }]],
    bochechas: [[44, 1573, 119, { y: ['c10', -7.2, 8], z: ['c11', -5.4, 6.4] }], [64, 1576, 86, { x: ['c22', -4.9, 6.3] }], [51, 1549, 104, { x: ['bv', -5, 6.9] }], [47, 1525, 98, { x: ['c17', -4.7, 5.5], y: ['c18', -4.4, 3] }], [65, 1556, 55, { x: ['c16', -3.3, 3.6] }], [35, 1536, 119, { x: ['c15', -2.6, 2.8] }]],
    queixo: [[0, 1492, 129, { x: ['q20', -7.6, 7.6], y: ['qa', 4.2, -7.8], z: ['qf', -6.8, 8.4] }], [22, 1495, 115, { x: ['ql', -3.1, 7.8] }], [0, 1513, 132, { y: ['q15', -4.3, 3.8], z: ['q14', 2.7, -3.6] }], [0, 1481, 93, { y: ['q18', 9.2, -12.1] }]],
    maxilar: [[53, 1518, 50, { x: ['m11', -5.4, 6.4], y: ['m10', -7.9, 7.9], z: ['m12', 7.9, -8.9] }], [40, 1501, 88, { x: ['m18', -4.5, 5.2], y: ['m14', 5.5, -6.1] }], [61, 1544, 70, { x: ['m17', -3.1, 4.2] }], [0, 1492, 129, { x: ['m22', -5.6, 5.6], y: ['m20', 10.7, -10.2] }], [0, 1456, 73, { z: ['m23', -1.6, 6.4] }], [46, 1497, 44, { x: ['m25', -5.3, 5.8] }]]
  };
  // quantos mm o ponto anda com a regua em v, e a conta de volta
  const anda = ([, a, b], v) => v < 0 ? -v / 100 * a : v / 100 * b, valor = ([, a, b], mm) => mm * b >= 0 ? mm / b * 100 : -mm / a * 100;
  const SETA = { x: 'M3 12h18M6.500 8.500L3 12l3.500 3.500M17.500 8.500L21 12l-3.500 3.500', y: 'M12 3v18M8.500 6.500L12 3l3.500 3.500M8.500 17.500L12 21l3.500-3.500' };

  // o: { raiz (a tela), antes (elemento que fica por cima), ler(regua), por(regua, valor), comeca(), mudou(regua...), acaba(), lado(), nome(regua) }
  function criar(o) {
    const el = (c, t) => { const e = document.createElement(t || 'div'); e.className = c; return e; }, cx = el('mtPontos oculto'), leg = el('mtPuxa oculto'); o.raiz.insertBefore(cx, o.antes); o.raiz.append(leg);
    let parte = '', ligado = false, L = [], bn = null, malha = null, osso = null, inv = null, pega = null, q = [0, 0, 1, 1];
    const m = new THREE.Matrix4(), v = new THREE.Vector3(), w = new THREE.Vector3(), n = new THREE.Vector3(), T = { x: new THREE.Vector3(), y: new THREE.Vector3(), z: new THREE.Vector3() };
    function montar() {
      larga(); cx.innerHTML = ''; L = []; const st = J.pessoa.estado, g = st.partes.pele && st.partes.pele.geo; if (!ligado || !PONTOS[parte] || !g) return; const X = g.attributes.position.array, N = g.attributes.normal.array, so = o.lado();
      for (const [x, y, z, ex, solto] of PONTOS[parte]) for (const s of x > 1 ? [-1, 1] : [0]) {
        if (so >= 0 && s !== (so ? 1 : -1)) continue; const a = (s || 1) * x / 1000, b = y / 1000, c = z / 1000; let p = 0, pd = 9;
        // (para fora: a direcao de um ovo do tamanho da cabeca; nas orelhas, o lado)
        const f = parte === 'orelhas' ? [s, 0, 0] : [a / 0.075, (b - 1.590) / 0.130, (c - 0.020) / 0.100], fl = Math.hypot(...f); f[0] /= fl; f[1] /= fl; f[2] /= fl;
        for (let i = 0; i < X.length; i += 3) { const d = (X[i] - a) ** 2 + (X[i + 1] - b) ** 2 + (X[i + 2] - c) ** 2; if (d < pd) { const j = i / 3 * 4; if (parte !== 'orelhas' && N[j] * f[0] + N[j + 1] * f[1] + N[j + 2] * f[2] < 0.3 * Math.hypot(N[j], N[j + 1], N[j + 2])) continue; pd = d; p = i; } }
        const e = el('mtPto', 'button'); e.type = 'button'; e.setAttribute('aria-label', 'Puxar: ' + Object.values(ex).map(q => o.nome(q[0])).join(', ')); e.style.visibility = 'hidden'; cx.append(e); const P = { e, s, ex, solto, i: p, d: [a - X[p], b - X[p + 1], c - X[p + 2]], n: parte === 'orelhas' ? f : [N[p / 3 * 4], N[p / 3 * 4 + 1], N[p / 3 * 4 + 2]], f, x: 0, y: 0, ve: false, j: {} }; e.__ponto = P; L.push(P);
      }
    }
    const some = () => L.forEach(P => { if (P.ve) { P.ve = false; P.e.style.visibility = 'hidden'; } });
    // a cada quadro (o palco chama depois de arrumar a camera): poe as bolinhas em cima do rosto
    function quadro(cam, W, H) {
      if (!ligado || !L.length) return; const b = J.palcoLoja.bn, pl = b && b.pele; if (pl !== bn) { bn = pl; /* (ao mudar o formato o palco pode trocar o corpo inteiro e manter o boneco) */ malha = pl ? b.pele.malhas.find(x => x.isSkinnedMesh && x.material === b.pele.mPele) : null; if (malha) { const i = J.pessoa.estado.esq.ossos.indexOf('cab'); osso = malha.skeleton.bones[i]; inv = malha.skeleton.boneInverses[i]; } } if (!malha) { some(); return; }
      osso.updateWorldMatrix(true, false); m.multiplyMatrices(osso.matrixWorld, inv).multiply(malha.bindMatrix); m.extractBasis(T.x, T.y, T.z); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
      const X = malha.geometry.attributes.position.array, r = o.palco(), z = o.raiz.getBoundingClientRect(), f = H / 2 / Math.tan(cam.fov * Math.PI / 360); q = [r.left - z.left, r.top - z.top, r.width, r.height];
      for (const P of L) {
        v.set(X[P.i] + P.d[0], X[P.i + 1] + P.d[1], X[P.i + 2] + P.d[2]); if (P.solto) for (const k in P.ex) { const a = anda(P.ex[k], o.ler(P.ex[k][0], P.s)) / 1000; v[k] += k === 'x' ? a * (P.s || 1) : a; } v.applyMatrix4(m);
        n.set(P.n[0], P.n[1], P.n[2]).transformDirection(m); w.copy(cam.position).sub(v).normalize(); let frente = n.dot(w) > (parte === 'orelhas' ? -0.4 : -0.12); n.set(P.f[0], P.f[1], P.f[2]).transformDirection(m); frente = P === pega || (frente && n.dot(w) > (parte === 'orelhas' ? -0.4 : -0.22)); /* (os da beirada do rosto contam: sao os que a pessoa quer puxar) */ w.copy(v).applyMatrix4(cam.matrixWorldInverse); const px = f / Math.max(0.01, -w.z) / 1000; // (pixels de cada mm naquela distancia)
        // para onde cada eixo da cabeca aponta na tela
        let ha = '', va = ''; for (const k in P.ex) { n.copy(T[k]).normalize().transformDirection(cam.matrixWorldInverse); P.j[k] = [n.x * px, n.y * px]; } const jx = P.j.x ? Math.abs(P.j.x[0]) / px : 0, jz = P.j.z ? Math.abs(P.j.z[0]) / px : 0; if (P.s ? jz > jx && jz > 0.3 : jz > 0.3) ha = 'z'; else if (jx > 0.3) ha = 'x'; if (P.j.y) va = 'y'; if (P !== pega) { P.ha = ha; P.va = va; }
        v.project(cam); P.x = q[0] + (v.x + 1) / 2 * q[2]; P.y = q[1] + (1 - v.y) / 2 * q[3]; const ve = frente && !!(P.ha || P.va); if (ve !== P.ve) { P.ve = ve; P.e.style.visibility = ve ? 'visible' : 'hidden'; } if (ve) P.e.style.transform = 'translate(' + P.x.toFixed(1) + 'px,' + P.y.toFixed(1) + 'px)';
      }
      if (pega) legenda(pega);
    }
    function legenda(P) { const lw = leg.offsetWidth / 2 + 8, W = o.raiz.clientWidth; leg.style.transform = 'translate(' + Math.max(lw, Math.min(W - lw, P.x)).toFixed(1) + 'px,' + (P.y < 120 ? P.y + 58 : P.y - 44).toFixed(1) + 'px) translate(-50%,-50%)'; }
    // gestos: pega sempre a bolinha mais perto do dedo (as areas de toque se encostam)
    let ini = null, dono = -1;
    cx.addEventListener('pointerdown', ev => {
      if (ev.button || pega || !ev.target.__ponto) return; ev.preventDefault(); ev.stopPropagation(); const z = o.raiz.getBoundingClientRect(), mx = ev.clientX - z.left, my = ev.clientY - z.top; let P = ev.target.__ponto; for (const Q of L) if (Q.ve && Math.hypot(Q.x - mx, Q.y - my) < Math.hypot(P.x - mx, P.y - my)) P = Q;
      pega = P; dono = ev.pointerId; ini = { x: ev.clientX, y: ev.clientY, ja: false, j: JSON.parse(JSON.stringify(P.j)), v: {} }; for (const k of [P.ha, P.va]) if (k) ini.v[k] = o.ler(P.ex[k][0], P.s); P.e.classList.add('pega'); cx.classList.add('puxando'); J.palcoLoja.parado = 2; ini.min = ev.pointerType === 'mouse' ? 28 : 46;
      leg.innerHTML = ''; for (const [k, s] of [[P.ha, 'x'], [P.va, 'y']]) if (k) { const t = document.createElement('span'); t.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + SETA[s] + '"/></svg>'; t.append(o.nome(P.ex[k][0])); leg.append(t); } leg.classList.remove('oculto'); legenda(P); try { P.e.setPointerCapture(ev.pointerId); } catch (x) {}
    });
    cx.addEventListener('pointermove', ev => {
      const P = pega; if (!P || ev.pointerId !== dono) return; let dx = ev.clientX - ini.x, dy = ini.y - ev.clientY; if (!ini.ja) { if (Math.hypot(dx, dy) < 4) return; ini.ja = true; o.comeca(); } const mudou = [];
      if (!P.s && P.ha === 'x' && P.va) dx = Math.sign(dx) * Math.max(0, Math.abs(dx) - 16); // (no meio do rosto, de lado e "torto": so entorta quem puxa mesmo de lado)
      const poe = (k, mm) => { const a = P.ex[k], era = o.ler(a[0], P.s); if (k === 'x' && P.s) mm *= P.s; o.por(a[0], valor(a, anda(a, ini.v[k]) + mm), P.s); if (o.ler(a[0], P.s) !== era) mudou.push(a[0]); };
      // (o rosto anda poucos milimetros: numa tela pequena o dedo anda mais do que a bolinha, senao qualquer toque ia ate o fim da regua)
      const mm = (k, d, j) => { const a = P.ex[k], vai = Math.abs(j) * (Math.abs(a[1]) + Math.abs(a[2])) / 2; return d / j * Math.min(1, vai / ini.min); };
      if (P.ha) poe(P.ha, mm(P.ha, dx, ini.j[P.ha][0])); if (P.va) poe(P.va, mm(P.va, dy, ini.j[P.va][1])); if (mudou.length) o.mudou(mudou);
    });
    function larga(ev) { if (!pega || (ev && ev.pointerId !== dono)) return; const u = ini, P = pega; pega = ini = null; dono = -1; P.e.classList.remove('pega'); cx.classList.remove('puxando'); leg.classList.add('oculto'); if (J.palcoLoja.parado) J.palcoLoja.parado = 1; if (u.ja) o.acaba(); }
    cx.addEventListener('pointerup', larga); cx.addEventListener('pointercancel', larga); cx.addEventListener('contextmenu', ev => ev.preventDefault());
    return { por(p) { if (p === parte) return; parte = p; montar(); }, refazer: montar, ligar(sim) { if (sim === ligado) return; ligado = sim; J.palcoLoja.parado = sim ? 1 : 0; J.palcoLoja.depois = sim ? quadro : null; cx.classList.toggle('oculto', !sim); bn = null; montar(); }, get ligado() { return ligado; }, get pontos() { return L; }, tem: p => !!PONTOS[p] };
  }
  return { PONTOS, criar, anda, valor };
})();
