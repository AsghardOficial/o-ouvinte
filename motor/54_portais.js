// portais.js — so desenha os comodos que a camera consegue ver.
// A casa e um conjunto de comodos ligados por passagens: portas, arcos, lados sem parede e a escada.
// Da camera, a visao atravessa cada passagem aberta e vai ficando mais estreita (um retangulo na tela); o que sobra atras de
// parede ou de porta fechada nem vai para a placa de video. Assim a casa pode ficar cheia de coisas sem pesar no celular.
J.portais = (() => {
  const FORA = 1 << 30, VP = new THREE.Matrix4(), P4 = Array.from({ length: 12 }, () => new THREE.Vector4()), Q4 = Array.from({ length: 12 }, () => new THREE.Vector4());
  // o: { comodos: [[andar, x0, z0, x1, z1, nome]], vaos: [{ c, horiz, fixo, a, b, h, porta }], muros: [{ c, horiz, fixo, a, b }], esc: { x0, x1, z0, z1 }, andar, alto }
  function criar(o) {
    const salas = o.comodos.map((r, i) => ({ i, bit: 1 << i, c: r[0], x0: r[1], z0: r[2], x1: r[3], z1: r[4], nome: r[5], saidas: [] })), E = o.esc, AN = o.andar;
    const acha = (c, x, z) => { for (const s of salas) if (s.c === c && x >= s.x0 && x <= s.x1 && z >= s.z0 && z <= s.z1) return s; return null; };
    const escada = { i: salas.length, bit: 1 << salas.length, c: 9, nome: 'Escada', saidas: [] }, TODAS = (1 << (salas.length + 1)) - 1;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // passagem entre A (lado menor do eixo) e B (lado maior)
    function liga(A, B, eixo, pos, pts, porta, tag) {
      const cx = { x: [Infinity, -Infinity], y: [Infinity, -Infinity], z: [Infinity, -Infinity] }; pts.forEach(p => ['x', 'y', 'z'].forEach(e => { cx[e][0] = Math.min(cx[e][0], p[e]); cx[e][1] = Math.max(cx[e][1], p[e]); }));
      const p = { eixo, pos, pts, porta, tag, cx, outros: ['x', 'y', 'z'].filter(e => e !== eixo) };
      A.saidas.push({ p, para: B, lado: -1 }); B.saidas.push({ p, para: A, lado: 1 }); return p;
    }
    const emPe = (horiz, fixo, a, b, y0, y1) => horiz ? [V(a, y0, fixo), V(b, y0, fixo), V(b, y1, fixo), V(a, y1, fixo)] : [V(fixo, y0, a), V(fixo, y0, b), V(fixo, y1, b), V(fixo, y1, a)];
    for (const v of o.vaos) {
      const m = (v.a + v.b) / 2, A = v.horiz ? acha(v.c, m, v.fixo - 0.3) : acha(v.c, v.fixo - 0.3, m), B = v.horiz ? acha(v.c, m, v.fixo + 0.3) : acha(v.c, v.fixo + 0.3, m), y = v.c * AN;
      if (A && B && A !== B) liga(A, B, v.horiz ? 'z' : 'x', v.fixo, emPe(v.horiz, v.fixo, v.a, v.b, y, y + v.h), v.porta || null);
    }
    // lados sem parede entre dois comodos vizinhos (hall com o corredor, os dois lados do porao)
    for (const A of salas) for (const B of salas) {
      if (A === B || A.c !== B.c) continue; const y = A.c * AN;
      for (const horiz of [false, true]) {
        const fixo = horiz ? A.z1 : A.x1; if (Math.abs(fixo - (horiz ? B.z0 : B.x0)) > 0.02) continue;
        const a = Math.max(horiz ? A.x0 : A.z0, horiz ? B.x0 : B.z0), b = Math.min(horiz ? A.x1 : A.z1, horiz ? B.x1 : B.z1); if (b - a < 0.3) continue;
        let livres = [[a, b]]; for (const m of o.muros) if (m.c === A.c && m.horiz === horiz && Math.abs(m.fixo - fixo) < 0.02) livres = livres.flatMap(([p, q]) => m.b <= p || m.a >= q ? [[p, q]] : [[p, m.a], [m.b, q]].filter(t => t[1] - t[0] > 0.3));
        livres.forEach(([p, q]) => liga(A, B, horiz ? 'z' : 'x', fixo, emPe(horiz, fixo, p, q, y, y + o.alto), null));
      }
    }
    // a escada: sobe do corredor (lado sul) para o andar de cima e desce (lado norte) para o porao
    const mx = (E.x0 + E.x1) / 2, mz = (E.z0 + E.z1) / 2, cor = acha(0, mx, mz), cima = acha(1, mx, mz), porao = acha(-1, mx, mz);
    liga(escada, cor, 'z', E.z1, emPe(true, E.z1, E.x0, E.x1, 0, o.alto), null, 'sul'); liga(cor, escada, 'z', E.z0, emPe(true, E.z0, E.x0, E.x1, 0, o.alto), null, 'norte');
    liga(escada, cima, 'y', AN - 0.1, [V(E.x0, AN - 0.1, E.z0), V(E.x1, AN - 0.1, E.z0), V(E.x1, AN - 0.1, E.z1), V(E.x0, AN - 0.1, E.z1)], null, 'topo');
    liga(escada, porao, 'z', E.z1, emPe(true, E.z1, E.x0, E.x1, -AN, 0), null, 'fundo');
    const PAR = { sul: 'topo', topo: 'sul', norte: 'fundo', fundo: 'norte' }; // os degraus tapam o resto: quem entra por um lado so ve a saida dele

    // retangulo que a passagem ocupa na tela, cortado pelo retangulo que ja se via; null = nao aparece
    function projeta(pts, r) {
      let n = pts.length, A = P4, B = Q4; for (let i = 0; i < n; i++) A[i].set(pts[i].x, pts[i].y, pts[i].z, 1).applyMatrix4(VP);
      let m = 0; const W0 = 0.03; for (let i = 0; i < n; i++) { const p = A[i], q = A[(i + 1) % n], dp = p.w - W0, dq = q.w - W0; if (dp >= 0) B[m++].copy(p); if ((dp >= 0) !== (dq >= 0)) B[m++].copy(p).lerp(q, dp / (dp - dq)); }
      if (m < 3) return null; let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < m; i++) { const w = Math.max(B[i].w, 1e-4), x = B[i].x / w, y = B[i].y / w; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      x0 = Math.max(x0 - 0.01, r[0]); y0 = Math.max(y0 - 0.01, r[1]); x1 = Math.min(x1 + 0.01, r[2]); y1 = Math.min(y1 + 0.01, r[3]); return x1 > x0 && y1 > y0 ? [x0, y0, x1, y1] : null;
    }
    const aberta = p => !p.porta || Math.abs(p.porta.ang) + Math.abs(p.porta.pivo.rotation.y) > 0.015 || p.porta.alvo !== 0;
    const pilha = [], jaVi = salas.map(() => []).concat([[]]);
    let mascara = TODAS | FORA;
    function visita(s, r, veio, prof, olho) {
      mascara |= s.bit; const j = jaVi[s.i]; for (const q of j) if (q[0] <= r[0] && q[1] <= r[1] && q[2] >= r[2] && q[3] >= r[3]) return; j.push(r); if (prof > 9) return;
      for (const e of s.saidas) {
        const p = e.p; if (p === veio || !aberta(p)) continue; if (s === escada && veio && veio.tag && PAR[veio.tag] !== p.tag) continue;
        const d = olho[p.eixo] - p.pos, [u, w] = p.outros, junto = Math.abs(d) < 0.45 && olho[u] > p.cx[u][0] - 0.35 && olho[u] < p.cx[u][1] + 0.35 && olho[w] > p.cx[w][0] - 0.35 && olho[w] < p.cx[w][1] + 0.35;
        if (junto) { visita(e.para, r, p, prof + 1, olho); continue; }
        if (d * e.lado < 0) continue; const q = projeta(p.pts, r); if (q) visita(e.para, q, p, prof + 1, olho);
      }
    }
    // quais comodos esta camera ve agora
    function ve(cam) {
      const c = cam.position, an = Math.max(-1, Math.min(1, Math.round((c.y - 1.5) / AN))), s = acha(an, c.x, c.z); if (!s) return salas.reduce((m, q) => q.c === an ? m | q.bit : m, escada.bit);
      VP.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); mascara = 0; jaVi.forEach(j => { j.length = 0; }); const tudo = [-1.02, -1.02, 1.02, 1.02];
      if (c.x > E.x0 && c.x < E.x1 && c.z > E.z0 - 0.3 && c.z < E.z1 + 0.3) { for (const q of an === 1 ? [cima, escada, cor] : an === 0 ? [cor, escada, cima, porao] : [porao, escada, cor]) visita(q, tudo, null, 0, c); }
      else visita(s, tudo, null, 0, c);
      return mascara;
    }
    // comodos ligados a este (sem olhar para onde a camera aponta): para a sombra das lampadas e para escolher as luzes
    function ligados(x, y, z, soAbertas) { const s = acha(Math.max(-1, Math.min(1, Math.round((y - 1.5) / AN))), x, z); if (!s) return TODAS; let m = s.bit; for (const e of s.saidas) if (!soAbertas || aberta(e.p)) { m |= e.para.bit; if (e.para === escada) for (const f of escada.saidas) m |= f.para.bit; } return m; }
    // os comodos m e os que estao ligados a eles por uma passagem aberta (a sombra do monstro entra pela porta antes dele)
    function vizinhos(m) { let r = m; for (const s of salas) if (m & s.bit) for (const e of s.saidas) if (aberta(e.p)) r |= e.para.bit; if (m & escada.bit) for (const e of escada.saidas) r |= e.para.bit; return r; }
    // em quais comodos esta caixa encosta (0 = do lado de fora da casa)
    function deCaixa(x0, x1, y0, y1, z0, z1, f) {
      f = f === undefined ? 0.012 : f; let m = 0;
      if (x0 > E.x0 - 0.05 && x1 < E.x1 + 0.05 && z0 > E.z0 - 0.1 && z1 < E.z1 + 0.1 && y1 < AN + 0.1) { if (y0 > -AN - 0.3) m = escada.bit; if (y1 < 0.3) m |= porao.bit; if (y0 > -0.4) m |= y1 > AN - 0.6 ? cima.bit : 0; return m; }
      for (const s of salas) { const b = s.c * AN; if (x1 - f > s.x0 && x0 + f < s.x1 && z1 - f > s.z0 && z0 + f < s.z1 && y1 > b - 0.19 && y0 < b + o.alto + 0.17) m |= s.bit; }
      if (m & cor.bit && x1 > E.x0 && x0 < E.x1 && z1 > E.z0 && z0 < E.z1) m |= escada.bit; return m;
    }
    const cx = new THREE.Box3(), deObjeto = q => { cx.setFromObject(q); return cx.isEmpty() ? TODAS | FORA : deCaixa(cx.min.x, cx.max.x, cx.min.y, cx.max.y, cx.min.z, cx.max.z); };
    const dePonto = (x, y, z, r, h) => deCaixa(x - r, x + r, y - 0.2, y + (h || 2.6), z - r, z + r, 0);
    return { salas, escada, acha, ve, ligados, vizinhos, deCaixa, deObjeto, dePonto, TODAS, FORA, nomes: m => salas.filter(s => m & s.bit).map(s => s.nome + (s.c > 0 ? '+' : s.c < 0 ? '-' : '')).join(', ') + (m & escada.bit ? ', Escada' : '') + (m & FORA ? ', fora' : '') };
  }
  return { criar };
})();
// junta as pecas paradas de um grupo (um desenho por material); as coordenadas continuam as do grupo. pula(o) = deixa essa peca (e o que tem dentro) como esta
J.juntarGrupo = function (g, pula) {
  const por = new Map(), inv = new THREE.Matrix4(), mm = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3(); g.updateWorldMatrix(true, true); inv.copy(g.matrixWorld).invert();
  (function anda(o) {
    if (o !== g && (o.userData.dinamico || (pula && pula(o)))) return; o.children.forEach(anda);
    if (o === g || !o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible || o.children.length || Array.isArray(o.material) || o.material.transparent || o.material.vertexColors || o.renderOrder) return;
    const k = o.material.uuid + (o.castShadow ? 's' : '') + (o.receiveShadow ? 'r' : ''); if (!por.has(k)) por.set(k, []); por.get(k).push(o);
  })(g);
  por.forEach(l => {
    if (l.length < 2) return; const pecas = l.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, n = q.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); if (!q.attributes.normal) q.computeVertexNormals();
      mm.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(mm); const vira = mm.determinant() < 0;
      for (let i = 0; i < n; i++) { const j = vira ? i - i % 3 + (2 - i % 3) : i; v.fromBufferAttribute(q.attributes.position, j).applyMatrix4(mm); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; v.fromBufferAttribute(q.attributes.normal, j).applyMatrix3(nm).normalize(); N[i * 3] = v.x; N[i * 3 + 1] = v.y; N[i * 3 + 2] = v.z; if (q.attributes.uv) { U[i * 2] = q.attributes.uv.getX(j); U[i * 2 + 1] = q.attributes.uv.getY(j); } }
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(N, 3)); b.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return b; });
    const me = new THREE.Mesh(J.juntarGeos(pecas), l[0].material); me.castShadow = l[0].castShadow; me.receiveShadow = l[0].receiveShadow; l.forEach(o => o.parent.remove(o)); g.add(me);
  });
  return g;
};
