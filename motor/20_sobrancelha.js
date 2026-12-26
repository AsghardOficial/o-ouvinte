// sobrancelha.js — a sobrancelha de pelo desenhado do editor de rosto. O desenho dos fios vem de assets/pessoa/tex/*/sobrancelha.webp (tools/pessoa/sobrancelha.py: 16 quadros);
// o tamanho, o arco, a grossura de cada pedaco e o lugar sao conta daqui. A tira e colada na pele do rosto de cada um: cada ponto dela mora dentro de um triangulo da pele,
// entao anda junto com a testa, com os olhos e com as expressoes. Quem nunca mexeu na sobrancelha continua com a malha original (nada muda).
J.sobrancelha = (() => {
  const st = () => J.pessoa.estado, lim = (x, a, c) => x < a ? a : x > c ? c : x, sv = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, dois = (x, menos, mais) => x < 0 ? x * menos : x * mais;
  const T0 = -0.05, T1 = 1.07, SM = 1.4, MEIA = 4.5, NL = 5; // (iguais aos do desenho: comeco e fim do quadro, borda, meia largura em mm)
  // cada estilo: q (quadro da imagem), g (grossura natural), quina (arco em angulo), junto (comeca no meio do rosto)
  const EST = [
    { q: 0 }, { q: 1, g: 0.80 }, { q: 2, g: 0.95 }, { q: 3, g: 0.80 }, { q: 4, g: 0.86 }, { q: 5, g: 0.82 }, { q: 6, g: 0.80 }, { q: 7, g: 0.80 }, { q: 8, g: 0.80, junto: true }, { q: 9, g: 0.82 }, { q: 10, g: 0.90 }, { q: 11, g: 0.84 }, { q: 12, g: 0.92 }, { q: 13, g: 0.72 }, { q: 14, g: 0.80 }, { q: 15 },
    { q: 3, g: 0.80, quina: 0.85 }, { q: 1, g: 0.80, quina: 0.85 }, { q: 13, g: 0.62, quina: 0.9 }, { q: 12, g: 0.95, junto: true }, { q: 2, g: 0.95, quina: 0.7 }
  ];
  const usa = f => { const mn = st().man; if (!mn || !mn.tex.sobrancelha) return false; for (const k in f) if (f[k] && J.forma.CHAVES[k] && J.forma.CHAVES[k].sobr) return true; return false; };
  const val = (f, k, l) => J.forma.noLado(f, k, l) / 100;

  // ---------- a pele da frente do rosto, em casinhas: em que triangulo cai o ponto (x, y) ----------
  let MP = null; const CX = -0.084, CY = 1.572, CC = 0.004, NX = 42, NY = 26;
  function mapa() {
    const g = st().partes.pele.geo; if (MP && MP.g === g) return MP; const X = g.attributes.position.array, I = g.index.array, cel = Array.from({ length: NX * NY }, () => []);
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3; if (X[a + 2] < 0.03 || X[a + 1] < CY || X[a + 1] > CY + NY * CC || Math.abs(X[a]) > 0.084) continue; if ((X[b] - X[a]) * (X[c + 1] - X[a + 1]) - (X[b + 1] - X[a + 1]) * (X[c] - X[a]) <= 1e-10) continue; // (so o que olha para a frente)
      const x0 = Math.floor((Math.min(X[a], X[b], X[c]) - CX) / CC), x1 = Math.floor((Math.max(X[a], X[b], X[c]) - CX) / CC), y0 = Math.floor((Math.min(X[a + 1], X[b + 1], X[c + 1]) - CY) / CC), y1 = Math.floor((Math.max(X[a + 1], X[b + 1], X[c + 1]) - CY) / CC); for (let y = Math.max(0, y0); y <= Math.min(NY - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(NX - 1, x1); x++) cel[y * NX + x].push(a, b, c);
    }
    return MP = { g, X, cel };
  }
  // os tres pontos da pele e o peso de cada um (o triangulo mais a frente); saida em o[0..5]
  const acha = (M, x, y, o) => {
    const X = M.X, cx = lim(Math.floor((x - CX) / CC), 0, NX - 1), cy = lim(Math.floor((y - CY) / CC), 0, NY - 1); let zm = -1, perto = 9;
    for (let r = 0; r < 3 && zm < 0; r++) for (let j = Math.max(0, cy - r); j <= Math.min(NY - 1, cy + r); j++) for (let i = Math.max(0, cx - r); i <= Math.min(NX - 1, cx + r); i++) {
      const L = M.cel[j * NX + i]; for (let t = 0; t < L.length; t += 3) {
        const a = L[t], b = L[t + 1], c = L[t + 2], ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], d = ux * vy - uy * vx, px = x - X[a], py = y - X[a + 1], w1 = (px * vy - py * vx) / d, w2 = (ux * py - uy * px) / d, w0 = 1 - w1 - w2, fora = Math.max(0, -w0, -w1, -w2);
        if (fora < 1e-4) { const z = X[a + 2] * w0 + X[b + 2] * w1 + X[c + 2] * w2; if (z > zm) { zm = z; o[0] = a; o[1] = b; o[2] = c; o[3] = w0; o[4] = w1; o[5] = w2; } } else if (zm < 0 && fora < perto) { perto = fora; const s = Math.max(0, w0) + Math.max(0, w1) + Math.max(0, w2); o[0] = a; o[1] = b; o[2] = c; o[3] = Math.max(0, w0) / s; o[4] = Math.max(0, w1) / s; o[5] = Math.max(0, w2) / s; }
      }
    }
  };

  // ---------- a tira ----------
  const NC = () => J.leve ? 14 : 22, CAM = 4; // colunas; ate 4 camadas (o volume dos fios)
  function linhaDe(f, l) { // o desenho de um lado (l: 1 = esquerdo): centro e meia largura em cada ponto
    const e = EST[Math.round(J.forma.noLado(f, 'sx', l))] || EST[0], sd = dois(val(f, 'sd', l), 5, 4.5), sg = val(f, 'sg', l), xa = (e.junto ? 0.6 : 11.5) + sd * (e.junto ? 0.3 : 1), xb = 54.75 + sd * 0.55 + dois(val(f, 's10', l), 15, 7.5), yi = 1608.5 + dois(val(f, 's16', l), 3.6, 4.6), yo = 1610.5 + dois(val(f, 's17', l), 6.4, 5.4), arco = 4.3 + dois(val(f, 's11', l), 5.2, 6.4), tp = lim(0.665 + dois(val(f, 's12', l), 0.24, 0.14), 0.4, 0.82), pt = Math.log(0.5) / Math.log(tp);
    const G = (e.g || 1) * (1 + dois(sg, 0.5, 0.55)), ws = G * (1 + dois(val(f, 's13', l), 0.58, 0.72)), wm = G * (1 + dois(val(f, 's14', l), 0.52, 0.62)), wt = G * (1 + dois(val(f, 's15', l), 0.66, 1.5)), quina = e.quina || 0;
    const y = t => { const u = lim(t, 0, 1), a = Math.sin(Math.PI * Math.pow(u, pt)), b = u < tp ? u / tp : (1 - u) / (1 - tp); return yi + (yo - yi) * t + arco * (a + (b - a) * quina) - (t < 0 ? 0 : 0); };
    return { q: e.q, x: t => xa + (xb - xa) * t, y, m: t => { const a = sv(0, 0.46, t), b = sv(0.50, 0.98, t); return MEIA * (ws * (1 - a) + wm * a * (1 - b) + wt * b); } };
  }
  function nova(exp) { // a geometria vazia (o mesmo tamanho para todo mundo)
    const nc = NC(), nv = 2 * CAM * nc * NL, g = new THREE.BufferGeometry(), I = new Uint16Array(2 * CAM * (nc - 1) * (NL - 1) * 6), poe = (n, a, q, nor) => { const b = new THREE.BufferAttribute(a, q, nor); b.usage = THREE.DynamicDrawUsage; g.setAttribute(n, b); }; let k = 0;
    for (let c = 0; c < CAM; c++) for (let l = 0; l < 2; l++) for (let i = 0; i < nc - 1; i++) for (let j = 0; j < NL - 1; j++) { const a = ((c * 2 + l) * nc + i) * NL + j, b = a + NL; if (l) { I[k++] = a; I[k++] = a + 1; I[k++] = b; I[k++] = b; I[k++] = a + 1; I[k++] = b + 1; } else { I[k++] = a; I[k++] = b; I[k++] = a + 1; I[k++] = b; I[k++] = b + 1; I[k++] = a + 1; } } // (o lado direito e espelho: o triangulo vira junto)
    poe('position', new Float32Array(nv * 3), 3); poe('normal', new Int8Array(nv * 4), 4, true); poe('uv', new Float32Array(nv * 2), 2); poe('color', new Uint8Array(nv * 4).fill(255), 4, true); poe('skinIndex', new Uint8Array(nv * 4), 4); poe('skinWeight', new Uint8Array(nv * 4), 4, true); g.setIndex(new THREE.BufferAttribute(I, 1)); const b = st().partes.sobr.geo; g.boundingSphere = b.boundingSphere; g.boundingBox = b.boundingBox;
    if (exp) { g.morphTargetsRelative = true; const n = exp.length, mk = () => Array.from({ length: n }, () => new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.morphAttributes.position = mk(); g.morphAttributes.normal = mk(); } return g;
  }
  const o6 = [0, 0, 0, 0, 0, 0], W = new Map();
  function encher(g, F, exp) {
    const f = F.f, M = mapa(), base = M.g.attributes, Y = J.forma.posicoes('pele', F), N0 = base.normal.array, C0 = base.color.array, SI = base.skinIndex.array, SW = base.skinWeight.array, nc = NC(), A = g.attributes, X = A.position.array, N = A.normal.array, U = A.uv.array, C = A.color.array, si = A.skinIndex.array, sw = A.skinWeight.array;
    const vol = val(f, 's18', 0), den = val(f, 's19', 0), cam = lim(Math.round(2 + dois(vol, 1, 2) + Math.max(0, den)), 1, CAM), alto = 0.00055 + dois(vol, 0.00035, 0.00085); // (volume: quantas camadas de fio e a que altura da pele)
    for (let l = 0; l < 2; l++) {
      const L = linhaDe(f, l), s = l ? 1 : -1, col = L.q % 2, lin = L.q >> 1;
      for (let i = 0; i < nc; i++) {
        const t = T0 + (T1 - T0) * i / (nc - 1), cx = L.x(t), cy = L.y(t), dx = L.x(t + 0.02) - L.x(t - 0.02), dy = L.y(t + 0.02) - L.y(t - 0.02), h = Math.hypot(dx, dy) || 1, m = L.m(t);
        for (let j = 0; j < NL; j++) {
          const r = -SM + 2 * SM * j / (NL - 1), px = lim(cx - dy / h * r * m, 0.2, 68) / 1000 * s, py = (cy + dx / h * r * m) / 1000; acha(M, px, py, o6); const [a, b, c, wa, wb, wc] = o6, y3 = q => q / 3 * 4;
          let nx = 0, ny = 0, nz = 0, ao = 0; W.clear(); for (const [v, w] of [[a, wa], [b, wb], [c, wc]]) { const q = y3(v); nx += N0[q] * w; ny += N0[q + 1] * w; nz += N0[q + 2] * w; ao += C0[q] * w; for (let e = 0; e < 4; e++) if (SW[q + e]) W.set(SI[q + e], (W.get(SI[q + e]) || 0) + SW[q + e] * w); } const nh = 127 / (Math.hypot(nx, ny, nz) || 1); nx *= nh; ny *= nh; nz *= nh;
          const P = [...W].sort((p, q) => q[1] - p[1]).slice(0, 4), soma = P.reduce((p, q) => p + q[1], 0) || 1;
          for (let k = 0; k < CAM; k++) {
            const v = ((k * 2 + l) * nc + i) * NL + j, o = v * 3, alt = (0.00022 + alto * k) / 127; X[o] = Y[a] * wa + Y[b] * wb + Y[c] * wc + nx * alt; X[o + 1] = Y[a + 1] * wa + Y[b + 1] * wb + Y[c + 1] * wc + ny * alt; X[o + 2] = Y[a + 2] * wa + Y[b + 2] * wb + Y[c + 2] * wc + nz * alt; N[v * 4] = nx; N[v * 4 + 1] = ny; N[v * 4 + 2] = nz; C[v * 4] = C[v * 4 + 1] = C[v * 4 + 2] = ao;
            U[v * 2] = (col + lim((t + (k ? (k % 2 ? 0.011 : -0.009) * k : 0) - T0) / (T1 - T0), 0.004, 0.996)) / 2; U[v * 2 + 1] = 1 - (lin + (SM - r) / (2 * SM)) / 8; let resto = 255; for (let e = 3; e >= 0; e--) { const w = P[e] ? e ? Math.round(P[e][1] / soma * 255) : resto : 0; si[v * 4 + e] = P[e] ? P[e][0] : 0; sw[v * 4 + e] = w; resto -= w; }
            if (exp) for (let z = 0; z < exp.length; z++) { const D = exp[z].array, S = g.morphAttributes.position[z].array; for (let e = 0; e < 3; e++) S[o + e] = D[a + e] * wa + D[b + e] * wb + D[c + e] * wc; }
          }
        }
      }
    }
    g.setDrawRange(0, 2 * cam * (nc - 1) * (NL - 1) * 6); for (const n in A) A[n].needsUpdate = true; if (exp) for (const a of g.morphAttributes.position) a.needsUpdate = true;
  }
  const expDe = nome => { const p = nome.includes('@e') && st().partes['pele@e']; return p && p.geo.morphAttributes.position || null; };
  // a peca pronta para vestir (20_forma.js chama). A mesma forma usa a mesma peca
  function peca(nome, F) {
    const n = nome + F.k + '~', S = st().partes; if (S[n]) return n; const exp = expDe(nome), g = nova(exp); g.userData.forma = F.k; encher(g, F, exp); S[n] = { geo: g, grupos: S.sobr.grupos, info: S.sobr.info, de: 'sobr', pelos: true, exp }; F.nomes.push(n); return n;
  }
  const refazer = (p, F) => { if (usa(F.f)) encher(p.geo, F, p.exp); };
  // a cor e a forca do pelo (o material e um so para os dois lados)
  const tinta = f => usa(f) ? { opacidade: lim(0.92 + dois(val(f, 's19', 0), 0.56, 0.08), 0, 1), tom: val(f, 's20', 0) } : null;
  return { EST, usa, peca, refazer, tinta, linhaDe };
})();
