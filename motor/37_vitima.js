// vitima.js — o corpo que ela pega, visto de fora (a direcao da cena fica em 37_captura.js): a cabeca vai presa na boca dela, o pescoco
// estica e rasga, a espinha sai inteira por dentro dele, a barriga abre e caem as tripas e os orgaos. Tudo se mexe por fisica simples
// (pontos ligados por fios) no espaco do palco da cena. E sempre um corpo adulto qualquer; o rosto fica dentro da boca dela e nunca aparece.
window.J = window.J || {};
J.vitima = (() => {
  const PI = Math.PI, V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sv = x => { x = lim(x, 0, 1); return x * x * (3 - 2 * x); }, entre = (t, a, b) => sv((t - a) / (b - a));
  const dado = s => () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  // ---------- a carne: uma imagem so (fibras, gordura clara, veias, sangue escuro) e o relevo dela. a cor de cada parte vem dos vertices ----------
  let matC = null;
  function material() {
    if (matC) return matC; const N = 256, G = 64, gr = new Float32Array(G * G), R = dado(4177), H = new Float32Array(N * N), C = new Uint8Array(N * N * 4), D = new Uint8Array(N * N * 4); for (let i = 0; i < G * G; i++) gr[i] = R();
    const ru = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const i0 = ((i % px) + px) % px, i1 = (i0 + 1) % px, j0 = ((j % py) + py) % py * G, j1 = ((j + 1) % py + py) % py * G; return (gr[j0 + i0] * (1 - a) + gr[j0 + i1] * a) * (1 - b) + (gr[j1 + i0] * (1 - a) + gr[j1 + i1] * a) * b; };
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) {
      const u = x / N, v = y / N, w = ru(u * 7, v * 7, 7, 7) - 0.5, fib = ru(u * 34 + w * 3, v * 5, 34, 5) * 0.5 + ru(u * 58 + w * 4, v * 11, 58, 11) * 0.3 + ru(u * 15, v * 4 + 9, 15, 4) * 0.2, cai = 1 - Math.abs(2 * ru(u * 9 + w * 2.2, v * 6 + w * 2, 9, 6) - 1), go = Math.pow(cai, 9), ve = Math.pow(1 - Math.abs(2 * ru(u * 6 + w * 2 + 20, v * 9 - w * 2, 6, 9) - 1), 12), esc = sv((ru(u * 5 + 31, v * 5 + 7, 5, 5) - 0.30) / 0.35), gra = ru(u * 60, v * 60, 60, 60);
      H[k] = fib * 0.55 + go * 0.38 - ve * 0.16 + gra * 0.12; const l = (0.52 + 0.55 * fib + 0.10 * gra) * mix(0.42, 1, esc) * (1 - 0.45 * ve), f = go * 0.62 * esc, j = k * 4; C[j] = 255 * Math.pow(lim(mix(l * 0.62, 0.86, f), 0, 1), 0.4545); C[j + 1] = 255 * Math.pow(lim(mix(l * l * 0.26, 0.70, f), 0, 1), 0.4545); C[j + 2] = 255 * Math.pow(lim(mix(l * l * 0.24, 0.50, f), 0, 1), 0.4545); C[j + 3] = 255;
    }
    for (let y = 0, k = 0; y < N; y++) for (let x = 0; x < N; x++, k++) { const a = H[y * N + (x + 1) % N] - H[y * N + (x + N - 1) % N], b = H[((y + 1) % N) * N + x] - H[((y + N - 1) % N) * N + x], j = k * 4; D[j] = lim(128 - a * 330, 0, 255); D[j + 1] = lim(128 - b * 330, 0, 255); D[j + 2] = 225; D[j + 3] = 255; }
    const tx = (d, sr) => { const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = J.aniso || 4; if (sr) t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t; };
    matC = new THREE.MeshStandardMaterial({ map: tx(C, true), normalMap: tx(D), normalScale: new THREE.Vector2(0.9, 0.9), vertexColors: true, roughness: 0.40, metalness: 0, side: THREE.DoubleSide }); matC.userData.lin = matC.userData.corLin = matC.userData.hdFeito = matC.userData.semRelevo = true; if (J.ambiente3D) { matC.envMap = J.ambiente3D; matC.envMapIntensity = 0.30; } return matC;
  }

  let matG = null; const materialGota = () => matG || (matG = new THREE.MeshLambertMaterial({ color: new THREE.Color(0.40, 0.012, 0.010) }), matG.userData.lin = matG.userData.corLin = matG.userData.hdFeito = matG.userData.semRelevo = true, matG);

  // ---------- pedacos de malha: M aneis de S pontos. f(i, j) -> [x, y, z] (i sobe, j da a volta), g(i, j) -> [r, g, b] ----------
  const novo = () => ({ p: [], n: [], c: [], u: [], i: [] });
  function casca(G, M, S, f, g, uv, aberta) {
    const b = G.p.length / 3, P = []; for (let i = 0; i < M; i++) { const L = []; for (let j = 0; j < S; j++) L.push(f(i, j)); P.push(L); }
    for (let i = 0; i < M; i++) for (let j = 0; j <= S; j++) {
      const q = j % S, a = aberta && q === S - 1 ? P[i][q] : P[i][(q + 1) % S], c = aberta && q === 0 ? P[i][q] : P[i][(q + S - 1) % S], d = P[Math.min(M - 1, i + 1)][q], e = P[Math.max(0, i - 1)][q], o = P[i][q], x1 = d[0] - e[0], y1 = d[1] - e[1], z1 = d[2] - e[2], x2 = a[0] - c[0], y2 = a[1] - c[1], z2 = a[2] - c[2]; let nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; let l = Math.hypot(nx, ny, nz); if (l < 1e-9) { const w = P[i === 0 ? 1 : M - 2]; nx = ny = nz = 0; for (const z of w) { nx += o[0] - z[0]; ny += o[1] - z[1]; nz += o[2] - z[2]; } l = Math.hypot(nx, ny, nz) || 1; } const k = g(i, q);
      G.p.push(o[0], o[1], o[2]); G.n.push(nx / l, ny / l, nz / l); G.c.push(k[0], k[1], k[2]); G.u.push(j / S * uv[0], i / (M - 1) * uv[1]);
      if (i < M - 1 && j < S && !(aberta && j === S - 1)) { const w = b + i * (S + 1) + j; G.i.push(w, w + S + 1, w + 1, w + 1, w + S + 1, w + S + 2); }
    }
  }
  const fecha = G => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(G.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(G.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(G.c, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(G.u, 2)); g.setIndex(G.i); return g; };
  // ponta: um espeto torto de carne (ou de osso) de a ate b
  function ponta(G, a, b, r0, r1, cor0, cor1, S, torto) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(d[0], d[1], d[2]) || 1e-4, t = d.map(x => x / L), h = Math.abs(t[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let x = [t[1] * h[2] - t[2] * h[1], t[2] * h[0] - t[0] * h[2], t[0] * h[1] - t[1] * h[0]]; const lx = Math.hypot(x[0], x[1], x[2]); x = x.map(q => q / lx); const y = [t[1] * x[2] - t[2] * x[1], t[2] * x[0] - t[0] * x[2], t[0] * x[1] - t[1] * x[0]], M = 5; torto = torto || 0;
    casca(G, M, S || 5, (i, j) => { const k = i / (M - 1), r = mix(r0, r1, k) * (i === M - 1 ? 0.35 : 1), an = -j / (S || 5) * 2 * PI, c = Math.cos(an) * r, s = Math.sin(an) * r, o = Math.sin(k * PI * 0.5) * torto * k; return [a[0] + d[0] * k + x[0] * (c + o) + y[0] * s, a[1] + d[1] * k + x[1] * (c + o) + y[1] * s, a[2] + d[2] * k + x[2] * (c + o) + y[2] * s]; }, i => { const k = i / (M - 1); return [mix(cor0[0], cor1[0], k), mix(cor0[1], cor1[1], k), mix(cor0[2], cor1[2], k)]; }, [1, 1]);
  }
  // cores (a imagem ja traz vermelho; numeros altos no verde e no azul clareiam a gordura e o osso)
  const CARNE = [0.62, 0.30, 0.26], ESCURA = [0.20, 0.08, 0.07], OSSO = [0.92, 1.9, 1.35], CARTIL = [0.95, 1.10, 0.95], TRIPA = [0.86, 0.95, 0.80], cor = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  // uma vertebra (y para cima; -z costas) com o disco e um resto de musculo
  function geoVertebra() {
    const G = novo(), R = dado(71), pf = [[-0.0125, 0.0120, 0], [-0.0115, 0.0165, 1], [-0.0070, 0.0150, 1], [0, 0.0128, 0.8], [0.0070, 0.0150, 1], [0.0115, 0.0165, 1], [0.0125, 0.0140, 0], [0.0165, 0.0142, 0], [0.0170, 0.0060, 0]];
    casca(G, pf.length, 12, (i, j) => { const a = -j / 12 * 2 * PI, r = pf[i][1]; return [Math.cos(a) * r * 1.12, pf[i][0], 0.006 + Math.sin(a) * r * 0.86]; }, (i, j) => { const k = 0.55 + 0.45 * R(); return pf[i][2] ? cor(OSSO, k * pf[i][2]) : cor(ESCURA, 1.6 * k); }, [1, 0.35]);
    casca(G, 5, 8, (i, j) => { const a = -j / 8 * 2 * PI, q = i / 4 * PI, r = Math.sin(q); return [Math.cos(a) * r * 0.0125, -Math.cos(q) * 0.0095, -0.0125 + Math.sin(a) * r * 0.0075]; }, () => cor(OSSO, 0.40 + 0.3 * R()), [1, 0.4]);
    ponta(G, [0, 0.001, -0.015], [0, -0.0135, -0.047], 0.0056, 0.0036, cor(OSSO, 0.55), cor(OSSO, 0.95), 6, 0); for (const s of [-1, 1]) { ponta(G, [s * 0.008, 0.001, -0.009], [s * 0.034, 0.004, -0.018], 0.0056, 0.0040, cor(OSSO, 0.5), cor(OSSO, 0.90), 6, 0.002 * s); ponta(G, [s * 0.010, -0.004, -0.004], [s * 0.024, -0.021, 0.004], 0.0050, 0.0012, CARNE, ESCURA, 5, 0.006 * s); }
    return fecha(G);
  }
  // farrapo de musculo pendurado na espinha
  function geoFarrapo() { const G = novo(), R = dado(9); for (let k = 0; k < 5; k++) { const a = k / 5 * 2 * PI + R(), l = 0.03 + 0.045 * R(); ponta(G, [Math.cos(a) * 0.012, 0, Math.sin(a) * 0.010], [Math.cos(a) * (0.020 + 0.016 * R()), -l, Math.sin(a) * (0.018 + 0.012 * R())], 0.0065, 0.0012, CARNE, cor(ESCURA, 1.4), 5, 0.008 * (R() - 0.5)); } return fecha(G); }
  // o toco do pescoco (baixo = no corpo, para cima; cima = na cabeca, para baixo): carne funda, traqueia, beirada de pele rasgada
  function geoToco(s, sem) {
    const G = novo(), R = dado(sem), S = 26, M = 7, r = [0.0585, 0.060, 0.050, 0.037, 0.024, 0.014, 0.006], h = [-0.016, 0.004, 0.007, 0.002, -0.003, -0.020, -0.045], al = Array.from({ length: S }, () => R()), be = Array.from({ length: M * S }, () => R() - 0.5), ry = 0.86;
    casca(G, M, S, (i, j) => { const a = -j / S * 2 * PI, w = i === 1 ? (al[j] - 0.5) * 0.020 : be[i * S + j] * 0.010 * (i > 0 && i < 6 ? 1 : 0), q = r[i] * (1 + be[(i * S + j * 7) % be.length] * 0.10); return [Math.cos(a) * q, s * (h[i] + w), Math.sin(a) * q * ry]; }, (i, j) => i === 0 ? cor(CARNE, 0.5) : i > 4 ? cor(ESCURA, 0.7) : cor(CARNE, 0.6 + 0.8 * al[(j * 5 + i) % S]), [3, 1]);
    casca(G, 5, 12, (i, j) => { const a = -j / 12 * 2 * PI, q = [0.0085, 0.0118, 0.0122, 0.0105, 0.0085][i], y = [-0.02, 0.008, 0.013, 0.012, -0.012][i]; return [Math.cos(a) * q, s * (y + (al[j] - 0.5) * 0.006), 0.026 + Math.sin(a) * q * 0.9]; }, (i) => cor(CARTIL, i === 4 ? 0.12 : 0.62), [1, 0.4]); // traqueia
    for (let k = 0; k < 13; k++) { const a = (k + R() * 0.7) / 13 * 2 * PI, l = 0.014 + 0.034 * R() * R(), c = Math.cos(a), d = Math.sin(a) * ry, dobra = 0.3 + R() * 0.9; ponta(G, [c * 0.056, s * -0.002, d * 0.056], [c * (0.056 + l * dobra), s * (l * (0.9 - dobra)), d * (0.056 + l * dobra)], 0.0085, 0.0012, cor(CARNE, 0.9), cor(ESCURA, 1.6), 5, (R() - 0.5) * 0.01); }
    for (let k = 0; k < 7; k++) { const a = R() * 6.28, q = 0.014 + 0.028 * R(), l = 0.016 + 0.034 * R(); ponta(G, [Math.cos(a) * q, 0, Math.sin(a) * q * ry], [Math.cos(a) * q * 1.3 + (R() - 0.5) * 0.02, s * l, Math.sin(a) * q * ry * 1.3 + (R() - 0.5) * 0.02], 0.0042, 0.0010, CARNE, cor(CARTIL, 0.5), 5, (R() - 0.5) * 0.012); }
    return fecha(G);
  }
  // por dentro da barriga: um buraco fundo e escuro com as costelas marcadas
  function geoFundo() { const G = novo(), R = dado(33), M = 12, S = 16; casca(G, M, S, (i, j) => { const v = i / (M - 1) * 2 - 1, a = PI + j / (S - 1) * PI, w = Math.sqrt(Math.max(0, 1 - v * v * 0.92)), rr = 1 + 0.05 * Math.sin(v * 17) + 0.05 * (R() - 0.5); const x = Math.cos(a) * 0.098 * w * rr; return [x, v * 0.200, 0.122 - 4.2 * x * x - 0.014 * v * v + Math.sin(a) * 0.170 * w * rr]; }, (i, j) => { const k = Math.sin(j / (S - 1) * PI); return cor(CARNE, 0.16 + 0.55 * (1 - k) * (0.6 + 0.4 * Math.sin(i / 11 * 17 * 2))); }, [2, 2], true); return fecha(G); }
  // orgaos: bolas amassadas. T: [rx, ry, rz], f: deforma
  function geoOrgao(T, c0, c1, sem, f) {
    const G = novo(), R = dado(sem), gr = Array.from({ length: 64 }, () => R()), M = 13, S = 18, no = (x, y, z) => { const q = Math.sin(x * 3.1 + gr[0] * 9) * Math.sin(y * 2.7 + gr[1] * 9) * 0.5 + Math.sin(z * 3.7 + x * 1.9 + gr[2] * 9) * 0.35 + Math.sin(y * 6.1 + z * 5.3 + gr[3] * 9) * 0.15; return q; };
    casca(G, M, S, (i, j) => { const q = i / (M - 1) * PI, a = -j / S * 2 * PI, x = Math.sin(q) * Math.cos(a), y = -Math.cos(q), z = Math.sin(q) * Math.sin(a), k = 1 + 0.13 * no(x * 1.4, y * 1.4, z * 1.4), p = [x * k, y * k, z * k]; if (f) f(p); return [p[0] * T[0], p[1] * T[1], p[2] * T[2]]; }, (i, j) => { const k = gr[(i * 7 + j * 3) & 63]; return [mix(c0[0], c1[0], k), mix(c0[1], c1[1], k), mix(c0[2], c1[2], k)]; }, [2, 1.4]); return G;
  }
  const FIGADO = () => fecha(geoOrgao([0.105, 0.052, 0.072], [0.34, 0.14, 0.13], [0.20, 0.09, 0.09], 5, p => { p[1] *= 1 - 0.45 * p[0]; p[2] *= 1 + 0.25 * p[0]; })), BOLSA = () => fecha(geoOrgao([0.082, 0.052, 0.050], [0.80, 0.85, 0.70], [0.62, 0.42, 0.36], 12, p => { p[1] += 0.55 * p[0] * p[0] - 0.2; })), RIM = () => fecha(geoOrgao([0.030, 0.050, 0.024], [0.42, 0.16, 0.15], [0.30, 0.10, 0.10], 21, p => { p[0] += 0.45 * p[1] * p[1]; }));
  const CORACAO = () => { const G = geoOrgao([0.042, 0.055, 0.040], [0.66, 0.30, 0.26], [0.44, 0.17, 0.15], 8, p => { const k = 0.62 + 0.38 * (p[1] * 0.5 + 0.5); p[0] *= k; p[2] *= k; }); ponta(G, [0.008, 0.045, 0.004], [0.020, 0.088, -0.004], 0.013, 0.010, CARTIL, cor(ESCURA, 1.2), 8, 0.01); ponta(G, [-0.014, 0.042, 0], [-0.030, 0.074, 0.008], 0.010, 0.008, cor(CARTIL, 0.8), cor(ESCURA, 1.2), 8, -0.006); return fecha(G); };
  const PULMAO = () => fecha(geoOrgao([0.056, 0.098, 0.044], [0.92, 0.78, 0.70], [0.55, 0.36, 0.34], 17, p => { const k = 0.70 + 0.30 * (0.5 - p[1] * 0.5); p[0] *= k; p[2] *= k; }));

  // ---------- tubos que mudam a cada quadro (tripas, tendoes, nervos): uma malha so ----------
  function tubos(pai, L, S) { // L: [{ n, cor(i) -> [r,g,b], uv }]
    let nv = 0; const idx = []; L.forEach(q => { q.b = nv; for (let i = 0; i < q.n - 1; i++) for (let j = 0; j < S; j++) { const a = nv + i * (S + 1) + j; idx.push(a, a + 1, a + S + 1, a + 1, a + S + 2, a + S + 1); } nv += q.n * (S + 1); });
    const g = new THREE.BufferGeometry(), po = new Float32Array(nv * 3), no = new Float32Array(nv * 3), co = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), cs = [], X = V(), Y = V(), T = V(); for (let j = 0; j <= S; j++) cs.push([Math.cos(j / S * 2 * PI), Math.sin(j / S * 2 * PI)]);
    L.forEach(q => { for (let i = 0; i < q.n; i++) { const c = q.cor(i); for (let j = 0; j <= S; j++) { const k = q.b + i * (S + 1) + j; co[k * 3] = c[0]; co[k * 3 + 1] = c[1]; co[k * 3 + 2] = c[2]; uv[k * 2] = j / S; uv[k * 2 + 1] = i * (q.uv || 0.2); } } });
    const aP = new THREE.BufferAttribute(po, 3), aN = new THREE.BufferAttribute(no, 3); aP.setUsage(THREE.DynamicDrawUsage); aN.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setAttribute('color', new THREE.BufferAttribute(co, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx);
    const me = new THREE.Mesh(g, material()); me.frustumCulled = false; me.castShadow = me.receiveShadow = true; pai.add(me);
    return { malha: me, poe(k, P, r) { // P: pontos, r(i): raio
      const q = L[k], n = q.n; X.set(1, 0, 0); for (let i = 0; i < n; i++) {
        const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], p = P[i]; T.subVectors(b, a); if (T.lengthSq() < 1e-10) T.set(0, -1, 0); T.normalize(); X.addScaledVector(T, -X.dot(T)); if (X.lengthSq() < 1e-4) X.set(T.y, T.z, T.x).addScaledVector(T, -(T.y * T.x + T.z * T.y + T.x * T.z)); X.normalize(); Y.crossVectors(T, X); const R = r(i), dr = lim((r(Math.min(n - 1, i + 1)) - r(Math.max(0, i - 1))) / 0.05, -0.8, 0.8);
        for (let j = 0; j <= S; j++) { const c = cs[j], x = X.x * c[0] + Y.x * c[1], y = X.y * c[0] + Y.y * c[1], z = X.z * c[0] + Y.z * c[1], w = (q.b + i * (S + 1) + j) * 3; po[w] = p.x + x * R; po[w + 1] = p.y + y * R; po[w + 2] = p.z + z * R; no[w] = x - T.x * dr; no[w + 1] = y - T.y * dr; no[w + 2] = z - T.z * dr; }
      } }, manda() { aP.needsUpdate = aN.needsUpdate = true; }, fim() { g.dispose(); if (me.parent) me.parent.remove(me); } };
  }
  // ---------- corda: pontos ligados. fixo(i, p) -> true se aquele ponto esta preso (e ja foi posto em p) ----------
  function corda(n, passo, o) {
    o = o || {}; const P = Array.from({ length: n }, () => V()), A = P.map(() => V()), F = new Uint8Array(n), r = o.raio || 0.015, am = o.freio || 0.992, d = V();
    return { P, A, n, passo, anda(dt, fixo, chao) {
      const g = -9.8 * dt * dt; for (let i = 0; i < n; i++) { const p = P[i], a = A[i]; F[i] = fixo(i, p) ? 1 : 0; if (F[i]) { a.copy(p); continue; } const x = (p.x - a.x) * am, y = (p.y - a.y) * am, z = (p.z - a.z) * am; a.copy(p); p.x += x; p.y += y + g; p.z += z; }
      const liga = (a, b, L, so) => { d.subVectors(P[b], P[a]); const l = d.length() || 1e-6; if (so && l >= L) return; const w = F[a] ? (F[b] ? 0 : 1) : F[b] ? 0 : 0.5; if (!w && F[a] && F[b]) return; const e = (l - L) / l; P[b].addScaledVector(d, -e * (F[a] ? 1 : F[b] ? 0 : 0.5)); P[a].addScaledVector(d, e * (F[b] ? 1 : F[a] ? 0 : 0.5)); };
      for (let v = 0; v < (o.voltas || 10); v++) { for (let i = 1; i < n; i++) liga(i - 1, i, passo); if (o.duro) for (let i = 2; i < n; i++) liga(i - 2, i, passo * o.duro, true); }
      if (chao !== undefined) for (let i = 0; i < n; i++) if (!F[i]) { const p = P[i], a = A[i], y = chao + r * (1 + (o.pilha || 0) * ((i * 0.618) % 1)); if (p.y < y) { p.y = y; a.y = y; a.x += (p.x - a.x) * 0.55; a.z += (p.z - a.z) * 0.55; } }
      if (o.barra) for (let i = 0; i < n; i++) if (!F[i]) o.barra(P[i], A[i]);
    } };
  }

  // ---------- a pele e a roupa manchando (e o rasgo da barriga e do pescoco) ----------
  const GLSL = `varying vec3 vPg; uniform vec4 gA; uniform vec4 gB; float gMol = 0.0;
    float gH( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
    float gN( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( gH( i ), gH( i + vec3( 1, 0, 0 ) ), f.x ), mix( gH( i + vec3( 0, 1, 0 ) ), gH( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( gH( i + vec3( 0, 0, 1 ) ), gH( i + vec3( 1, 0, 1 ) ), f.x ), mix( gH( i + vec3( 0, 1, 1 ) ), gH( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`;
  // gA: x = quanto o sangue do pescoco ja desceu (m), y = raio da mancha da barriga, z = furos das garras, w = cabeca coberta. gB: x = pescoco cortado, y = barriga aberta (0 a 1)
  const SUJA = pele => `{ vec3 q = vPg; float ga = gN( q * 90.0 ), gb = gN( q * 26.0 ), gc = gN( q * vec3( 11.0, 5.0, 11.0 ) ), an = atan( q.x, q.z - 0.012 ), ds = 1.475 - q.y, br = 1.0;
    if ( abs( q.x ) > 0.172 && q.y > 0.80 ) { float sx = sign( q.x ); vec3 dA = vec3( 0.575 * sx, -0.754, 0.323 ), vA = q - vec3( 0.19 * sx, 1.37, 0.0 ); float uA = dot( vA, dA ); vec3 rA = vA - dA * uA; an = atan( dot( rA, vec3( 0.795 * sx, 0.606, 0.0 ) ), rA.z ) + 9.0 * sx; ds = 0.09 + max( uA, 0.0 ); br = 0.85; }
    float fio = gN( vec3( an * 3.4, 3.1, 1.7 ) ) * 0.60 + gN( vec3( an * 11.0, 8.1, 4.0 ) ) * 0.40, de = gA.x * ( 0.10 + 2.3 * fio * fio * fio + 0.10 * gN( vec3( an * 24.0, 2.0, 7.0 ) ) ) * br;
    float mN = gA.x > 0.001 ? smoothstep( de, de - 0.05, ds + 0.012 * gb ) * step( q.y, 1.56 ) : 0.0; mN *= mix( 1.0, 0.30 + 0.70 * smoothstep( 0.34, 0.56, gc * 0.6 + 0.4 * gN( vec3( an * 17.0, q.y * 2.0, 5.0 ) ) ), smoothstep( 0.05, 0.30, ds ) );
    float db = length( vec2( q.x * 1.15, ( q.y - 1.115 ) * 0.78 ) ) + ( gc - 0.5 ) * 0.10, esc2 = gA.y * 1.9 * ( 0.3 + gN( vec3( q.x * 34.0, 2.2, 6.0 ) ) ), mB = gA.y > 0.001 ? step( 0.0, q.z ) * max( smoothstep( gA.y, gA.y * 0.62, db ), smoothstep( esc2, esc2 - 0.06, 1.10 - q.y ) * smoothstep( gA.y * 0.95, gA.y * 0.5, abs( q.x ) ) * step( q.y, 1.12 ) ) : 0.0;
    float mG = 0.0; if ( gA.z > 0.001 ) for ( int i = 0; i < 4; i ++ ) { float k = float( i ); vec3 c = vec3( 0.0, 1.300 - k * 0.032, -0.060 + 0.010 * k ), e = vec3( 0.115 * sign( q.x ), 0.0, 0.0 ) + c; mG = max( mG, smoothstep( 0.050 * gA.z, 0.018 * gA.z, length( ( q - e ) * vec3( 1.0, q.y < e.y ? 0.35 : 1.0, 1.0 ) ) + ( gb - 0.5 ) * 0.016 ) ); e = vec3( ( 0.070 + 0.012 * mod( k, 2.0 ) ) * sign( q.x ), 1.250 - k * 0.030, 0.130 ); mG = max( mG, smoothstep( 0.044 * gA.z, 0.015 * gA.z, length( ( q - e ) * vec3( 1.0, q.y < e.y ? 0.26 : 1.0, 0.8 ) ) + ( gb - 0.5 ) * 0.014 + ( gc - 0.5 ) * 0.02 ) ); }
    float mC = gA.w * smoothstep( 1.50, 1.54, q.y ) * smoothstep( 0.10, 0.42, gc * 0.7 + gb * 0.3 + gA.w * 0.32 - smoothstep( 0.05, -0.08, q.z ) * 0.22 ), s = clamp( max( max( mN, mB ), max( mG, mC ) ), 0.0, 1.0 );
    vec3 sg = mix( vec3( 0.115, 0.0042, 0.0034 ), vec3( 0.030, 0.0014, 0.0012 ), ga * 0.55 + gb * 0.45 ); diffuseColor.rgb = mix( diffuseColor.rgb, sg, s * 0.94 ); gMol = s;
    ${pele ? `if ( gA.w > 0.01 && q.z > 0.075 && q.y > 1.50 ) diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.022, 0.0012, 0.0010 ), min( 1.0, gA.w * 1.6 ) );
    if ( gB.x > 0.5 && q.y > 1.43 && q.y < 1.62 && abs( q.x ) < 0.12 ) { float cy = q.y - 1.505 + 0.50 * ( q.z - 0.020 ), rg = ( gN( vec3( an * 5.0, 1.0, 2.0 ) ) - 0.5 ) * 0.022 + ( gb - 0.5 ) * 0.008, rh = ( gN( vec3( an * 5.0, 6.0, 9.0 ) ) - 0.5 ) * 0.020; if ( cy > -0.013 + rg && cy < 0.015 + rh ) discard; float bo = max( smoothstep( -0.028 + rg, -0.015 + rg, cy ) * step( cy, 0.0 ), smoothstep( 0.030 + rh, 0.017 + rh, cy ) * step( 0.0, cy ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.21, 0.012, 0.009 ) * ( 0.4 + ga ), bo ); gMol = max( gMol, bo ); }` : ''}
    if ( gB.y > 0.001 && q.z > 0.015 && abs( q.x ) < 0.13 ) { float u = ( q.y - 1.125 ) / ( 0.155 * min( 1.0, gB.y * 1.5 ) + 0.001 ), lg = gB.y * 0.066 * sqrt( max( 0.0, 1.0 - u * u ) ) * ( 0.75 + 0.5 * gN( vec3( q.y * 22.0, 4.0, sign( q.x ) ) ) ), ex = abs( q.x + 0.010 * sin( q.y * 31.0 ) ) + ( gb - 0.5 ) * 0.014; if ( abs( u ) < 1.0 ) { if ( ex < lg ) discard; float bo = smoothstep( lg + 0.020, lg + 0.003, ex ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.19, 0.011, 0.008 ) * ( 0.35 + ga ), bo ); gMol = max( gMol, bo ); } }
    }\n`;
  // as medidas sao sempre os MESMOS objetos: o material ja compilado guarda a referencia deles (com objetos novos, na 2a captura nao aparecia sangue)
  const U = { gA: { value: new THREE.Vector4() }, gB: { value: new THREE.Vector4() } };
  function mancha(m, pele) {
    if (m.userData.vitima) return; m.userData.vitima = true; const velho = m.onBeforeCompile, ch = m.customProgramCacheKey ? m.customProgramCacheKey() : '';
    m.onBeforeCompile = (sh, r) => {
      if (velho) velho.call(m, sh, r); sh.uniforms.gA = U.gA; sh.uniforms.gB = U.gB; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPg;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPg = position;');
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL); const alvo = f.indexOf('float aoV = vColor.r;') >= 0 ? 'float aoV = vColor.r;' : '#include <roughnessmap_fragment>'; f = f.replace(alvo, SUJA(pele) + alvo); sh.fragmentShader = f.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.30, gMol * 0.92 );');
    };
    m.customProgramCacheKey = () => ch + '|vit2' + (pele ? 'P' : ''); m.needsUpdate = true;
  }
  // depois de arrancada, a cabeca e o corpo sao duas malhas: o que esticava entre os dois ossos passa a ser so de um ou so do outro
  function separa(m, E, so, tudo) { // so: 'cab' ou 'tronco'; tudo: so troca os ossos (cabelo)
    const g = m.geometry, k = '_sep' + so; if (g.userData[k]) return g.userData[k]; const p = g.attributes.position, si = g.attributes.skinIndex, I = g.index.array, S = si.array.slice(), daCab = new Set([E.ossos.indexOf('cab'), E.ossos.indexOf('maxilar'), 4, 5, 6, 7]), iT = E.ossos.indexOf('tronco'), iC = E.ossos.indexOf('cab'), u = [], alto = i => p.getY(i) - 1.505 + 0.50 * (p.getZ(i) - 0.020), perto = i => Math.abs(p.getX(i)) < 0.14;
    for (let i = 0; i < p.count; i++) { if (!perto(i) || p.getY(i) < 1.36) continue; for (let c = 0; c < 4; c++) { const q = S[i * 4 + c]; if (so === 'cab') { if (!daCab.has(q)) S[i * 4 + c] = iC; } else if (daCab.has(q)) S[i * 4 + c] = iT; } }
    if (!tudo) for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], mi = Math.min(alto(a), alto(b), alto(c)), mx = Math.max(alto(a), alto(b), alto(c)), pe = perto(a); if (so === 'cab' ? pe && mx > -0.002 : !pe || mi < 0.002) u.push(a, b, c); }
    const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setAttribute('skinIndex', new THREE.BufferAttribute(S, 4)); h.setIndex(tudo ? g.index : new THREE.BufferAttribute(new I.constructor(u), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; return (g.userData[k] = h);
  }

  // ---------- as pecas ficam guardadas de uma captura para outra ----------
  let caixa = null; const NV = 21, PASSO = 0.0290, NN = 7, TRIPAS = [72, 54];
  function pecas() {
    if (caixa) return caixa; const m = material(), g = new THREE.Group(), malha = (geo, n) => { const q = new THREE.Mesh(geo, m); q.castShadow = q.receiveShadow = true; q.frustumCulled = false; q.name = n; return q; }, inst = (geo, n, c, mt) => { const q = new THREE.InstancedMesh(geo, mt || m, c); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.castShadow = q.receiveShadow = true; q.name = n; g.add(q); return q; }; g.name = 'vitima';
    const go = novo(); casca(go, 6, 7, (i, j) => { const q = i / 5 * PI, a = -j / 7 * 2 * PI; return [Math.sin(q) * Math.cos(a), -Math.cos(q), Math.sin(q) * Math.sin(a)]; }, () => [0.42, 0.16, 0.14], [0.2, 0.2]);
    const fios = tubos(g, [...TRIPAS.map((n, k) => ({ n, uv: 0.16, cor: i => { const q = 0.5 + 0.5 * Math.sin(i * 0.9 + k * 2) * Math.sin(i * 0.37), d = 0.72 + 0.35 * Math.sin(i * 1.7 + k); return [mix(TRIPA[0], 0.70, q) * d, mix(TRIPA[1], 0.42, q) * d, mix(TRIPA[2], 0.36, q) * d]; } })), ...Array.from({ length: 7 }, (_, k) => ({ n: 7, uv: 0.12, cor: i => k % 3 ? cor(CARNE, 0.9) : cor(CARTIL, 0.55) })), ...Array.from({ length: 3 }, () => ({ n: NN, uv: 0.12, cor: i => cor(CARTIL, 0.75 - 0.05 * i) }))], 8);
    caixa = { g, vert: inst(geoVertebra(), 'espinha', NV), farr: inst(geoFarrapo(), 'farrapos', 9), gotas: inst(fecha(go), 'gotas', J.mobile ? 140 : 260, materialGota()), tocoB: malha(geoToco(1, 3), 'toco'), tocoC: malha(geoToco(-1, 8), 'tocoCabeca'), fundo: malha(geoFundo(), 'fundo'), org: [FIGADO, BOLSA, CORACAO, RIM, PULMAO].map((f, i) => { const q = malha(f(), 'orgao' + i); g.add(q); return q; }), fios }; return caixa;
  }
  let guarda = null;
  function boneco() { // a roupa do proprio jogador; com skin (que nao e gente), um explorador qualquer
    const c = J.cfg.d.boneco, sk = c.skin && c.skin !== 'skin0', b = Object.assign({}, c, sk ? { pele: 'pele0', roupa: 'roupa0', cabelo: 'cab0', tinta: 'tinta0' } : {}, { chapeu: 'chapeu0', skin: 'skin0', crianca: false, forma: null }), ch = JSON.stringify(b); if (guarda && guarda.ch === ch && !guarda.bn.grupo.parent) { guarda.skin = !!sk; return guarda; } const bn = J.criarBoneco(b, { relaxado: true }); bn.comRosto = null; guarda = { ch, bn, b, skin: !!sk }; return guarda;
  }
  const pode = () => !!(J.pessoa && J.pessoa.pronto && J.encena && J.cfg.d.sangue !== false);

  // o: { palco, chao(x, z) (altura do chao no palco), marcas (as marcas de sangue da partida, ou nada), casaMundo }
  function criar(o) {
    if (!pode()) return null; const K = J.encena, gd = boneco(), A = K.ator(gd.b, { bn: gd.bn }); if (!A.novo) { A.soltar(); guarda = null; return null; }
    const X = pecas(), palco = o.palco, hd = A.bn.pele, E = J.pessoa.estado.esq, corpo = new THREE.Group(), gir = new THREE.Group(), PIV = 1.27, SG = o.marcas || null, R = Math.random, chao = o.chao || (() => 0); corpo.name = 'corpoPego';
    palco.add(corpo); corpo.add(gir); gir.position.y = -PIV; gir.add(A.raiz); palco.add(X.g); if (A.bn.mostrar) A.bn.mostrar('acessorio', false);
    const mPele = hd.malhas.find(m => m.material === hd.mPele), ehFio = m => /^fio/.test(m.material.customProgramCacheKey ? m.material.customProgramCacheKey() : ''), touca = hd.malhas.find(ehFio) || null, gTouca = touca && touca.geometry, g0 = mPele.geometry, partes = J.pessoa.estado.partes; hd.malhas.forEach(m => { if (!ehFio(m)) mancha(m.material, m === mPele); m.frustumCulled = false; }); separa(mPele, E, 'tronco'); const daCara = ['sobr', 'cilios', 'dentes', 'lingua', 'olhos'].map(n => partes[n] && partes[n].geo), panos = hd.malhas.filter(m => m !== mPele && !ehFio(m) && !daCara.includes(m.geometry)).map(m => ({ m, g: m.geometry })); panos.forEach(q => separa({ geometry: q.g }, E, 'tronco', true));
    const cabM = new THREE.SkinnedMesh(separa(mPele, E, 'cab'), hd.mPele); cabM.castShadow = cabM.receiveShadow = true; cabM.frustumCulled = false; cabM.bind(hd.esq, new THREE.Matrix4()); cabM.visible = false; A.g.add(cabM);
    A.bn.tronco.add(X.tocoB, X.fundo); X.tocoB.position.set(0, 1.492 - 0.92, 0.006); X.tocoB.rotation.x = 0.40; X.fundo.position.set(0, 1.125 - 0.92, -0.012); X.tocoB.visible = X.fundo.visible = false; A.bn.cab.add(X.tocoC); X.tocoC.position.set(0, 1.522 - 1.6, 0.004 - E.cz); X.tocoC.rotation.x = 0.40; X.tocoC.visible = false;
    const m4 = new THREE.Matrix4(), mi = new THREE.Matrix4(), mP = new THREE.Matrix4(), v1 = V(), v2 = V(), v3 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), qs = V(1, 1, 1), eu = new THREE.Euler(0, 0, 0, 'YXZ'), zero = new THREE.Matrix4().makeScale(0, 0, 0);
    const est = { t: 0, arrancou: false, solto: 0, abriu: false, tA: 0, tB: 0, jato: 0, espirra: 0 }, S = { gA: U.gA.value.set(0, 0, 0, 0), gB: U.gB.value.set(0, 0, 0, 0) };

    // ---------- espinha, nervos, tendoes, tripas, orgaos ----------
    const esp = corda(NV, PASSO, { raio: 0.016, voltas: 14, duro: 1.90, freio: 0.996 }), nerv = [0, 1, 2].map(() => corda(NN, 0.026, { raio: 0.003, voltas: 6, freio: 0.985 })), mInv = new THREE.Matrix4(), vb = V(), barra = (p, a) => { // a frente do corpo: a tripa nao atravessa a roupa (so passa pelo corte)
      vb.copy(p).applyMatrix4(mInv); const y = vb.y + PIV, x = Math.abs(vb.x); if (y > 1.32 || y < 0.36 || x > 0.20 || vb.z < -0.14) return; const u = (y - 1.125) / 0.150, furo = y > 0.98 && Math.abs(u) < 1 && x < 0.062 * S.gB.y * Math.sqrt(1 - u * u), zf = furo ? 0.03 : y > 0.80 ? 0.150 - 1.1 * x * x : x < 0.022 ? 0 : 0.118; if (vb.z >= zf) return; vb.z = zf; vb.applyMatrix4(corpo.matrix); a.lerp(p.copy(vb), 0.35);
    }, tri = TRIPAS.map((n, k) => corda(n, 0.0335, { raio: 0.017, voltas: 9, duro: 1.35, freio: 0.990, pilha: 1.6, barra })), topoC = V(), furo = V(), eixo = V(0, 1, 0), costas = V(0, 0, -1), boca = V();
    const doTronco = (x, y, z, out) => { out.set(x, y - 0.92, z); A.bn.tronco.localToWorld(out); return palco.worldToLocal(out); }, daCabeca = (x, y, z, out) => { out.set(x, y - 1.6, z - E.cz); A.bn.cab.localToWorld(out); return palco.worldToLocal(out); };
    const anel = Array.from({ length: 7 }, (_, k) => { const a = k / 7 * 2 * PI + 0.4; return { x: Math.cos(a) * (0.020 + 0.026 * ((k * 0.37) % 1)), z: Math.sin(a) * (0.018 + 0.022 * ((k * 0.61) % 1)) + 0.004, ate: 0.05 + 0.030 * k * ((k * 0.7) % 1 + 0.5), r: 0.0042 + 0.0022 * ((k * 0.53) % 1), P: Array.from({ length: 7 }, () => V()), A: V(), B: V(), roto: 0 }; });
    // tripas: guardadas dobradas dentro da barriga; vao saindo uma volta de cada vez
    const dentro = (k, i, out) => { const u = i * 0.62 + k * 2.1; return doTronco(0.052 * Math.sin(u), 1.115 + 0.055 * Math.sin(u * 0.37 + k) - 0.02 * k, 0.035 + 0.030 * Math.cos(u * 1.3), out); }, PRESO = [{ 27: 1.4, 41: 9, 55: 9 }, { 12: 9, 25: 1.7, 39: 9 }], saiEm = (k, i) => 0.02 + k * 0.07 + Math.floor(i / 9) * 0.085 + (i % 9) * 0.006 + (PRESO[k][i] || 0);
    const orgs = X.org.map((m, i) => ({ m, q: [0.10, 0.20, 0.34, 0.46, 0.27][i], r: [0.050, 0.046, 0.042, 0.028, 0.050][i], p: V(), v: V(), w: V(), on: false, chao: false, am: 0 }));
    orgs.forEach(q => { q.m.visible = false; q.m.scale.setScalar(1); }); X.vert.visible = X.farr.visible = false; X.fios.malha.visible = false; [...tri, ...anel, ...nerv].forEach((c, k) => X.fios.poe(k, c.P, () => 0)); X.fios.manda();

    // ---------- gotas ----------
    const NG = X.gotas.count, gt = Array.from({ length: NG }, () => ({ on: false, p: V(), v: V(), r: 0.003 })); let prox = 0, marcadas = 0; const wm = V(), up = V(0, 1, 0), dv = V();
    function gota(p, v, r) { const g = gt[prox]; prox = (prox + 1) % NG; g.on = true; g.p.copy(p); g.v.copy(v); g.r = r; g.chao = chao(p.x, p.z); }
    function chuva(p, dir, n, forca, abre, r) { for (let k = 0; k < n; k++) { v3.set((R() - 0.5) * abre, (R() - 0.5) * abre, (R() - 0.5) * abre).addScaledVector(dir, forca * (0.45 + 0.75 * R())); v2.copy(p); v2.x += (R() - 0.5) * 0.03; v2.z += (R() - 0.5) * 0.03; gota(v2, v3, (r || 0.0035) * (0.45 + 1.1 * R() * R())); } }
    function andaGotas(dt) { for (let i = 0; i < NG; i++) { const g = gt[i]; if (g.on) { g.v.y -= 9.8 * dt; g.p.addScaledVector(g.v, dt); if (g.p.y < g.chao) { g.on = false; if (SG && marcadas < 46 && R() < 0.30) { marcadas++; palco.localToWorld(wm.set(g.p.x, g.chao, g.p.z)); const vh = Math.hypot(g.v.x, g.v.z); dv.set(vh > 0.7 ? g.v.x : R() - 0.5, 0, vh > 0.7 ? g.v.z : R() - 0.5).applyQuaternion(palco.quaternion); SG.marca(vh > 0.7 ? J.sangue.PECA.gota2 : J.sangue.PECA.gota, wm, up, dv, g.r * (16 + 12 * R()), { a: 0.95 }); } } } if (!g.on) { X.gotas.setMatrixAt(i, zero); continue; } const l = g.v.length(), e = 1 + Math.min(5.5, l * 0.9); v1.copy(g.v).multiplyScalar(1 / (l || 1)); q1.setFromUnitVectors(up, v1); m4.compose(g.p, q1, v2.set(g.r, g.r * e, g.r)); X.gotas.setMatrixAt(i, m4); } X.gotas.instanceMatrix.needsUpdate = true; }

    // a cabeca dela manda na cabeca da vitima. o: matriz (mundo) de onde deve ficar o osso da cabeca
    function cabecaEm(mundo) { const c = A.bn.cab; c.parent.updateWorldMatrix(true, false); m4.copy(c.parent.matrixWorld).invert().multiply(mundo); m4.decompose(c.position, c.quaternion, c.scale); c.updateMatrixWorld(true); }
    const mR = new THREE.Matrix4(), alvoM = { H: V(), Q: new THREE.Quaternion(), c: V(), w: 0, d: null, p: null, livre: 0 }, ra = {};
    function mao(i, alvo, w) { // alvo no espaco do palco (como em encena.resolve); w: 0 solta
      if (!alvo || w <= 0.001) return; K.resolve(A, i, alvo, est.t, palco, ra); A.raiz.updateWorldMatrix(true, false); mR.copy(A.raiz.matrixWorld).invert().multiply(palco.matrixWorld); alvoM.H.copy(ra.H).applyMatrix4(mR); q2.setFromRotationMatrix(mR); alvoM.Q.copy(ra.Q).premultiply(q2); alvoM.c.copy(ra.c).applyQuaternion(q2); alvoM.w = w; alvoM.d = ra.d; alvoM.p = ra.p; alvoM.livre = 0.03; A.mao(i, alvoM);
    }
    function arranca() { if (est.arrancou) return; est.arrancou = true; est.tA = est.t; mPele.geometry = separa({ geometry: g0 }, E, 'tronco'); if (touca) touca.geometry = separa({ geometry: gTouca }, E, 'cab', true); panos.forEach(q => { q.m.geometry = separa({ geometry: q.g }, E, 'tronco', true); }); cabM.visible = true; S.gB.x = 1; X.tocoB.visible = X.tocoC.visible = X.vert.visible = X.farr.visible = true; est.solto = 0.03; est.jato = 1; X.fios.malha.visible = true; }
    function abre() { if (est.abriu) return; est.abriu = true; est.tB = est.t; X.fundo.visible = true; X.fios.malha.visible = true; tri.forEach((c, k) => c.P.forEach((p, i) => { dentro(k, i, p); c.A[i].copy(p); })); }

    const H = 1 / 100; let resto = 0;
    function passo(dt) {
      est.t += dt; const t = est.t; if (est.arrancou) {
        const te = t - est.tA; // a espinha: o que ja saiu do furo cai solto; o resto desliza por dentro do corpo
        est.solto = Math.max(est.solto, topoC.distanceTo(furo)); const L = est.solto, tot = (NV - 1) * PASSO; esp.anda(dt, (i, p) => { if (i === 0) { p.copy(topoC); return true; } const s = i * PASSO; if (s < L || L > tot) return false; p.copy(furo).addScaledVector(eixo, -(s - L)); return true; }, chao(topoC.x, topoC.z));
        nerv.forEach((c, k) => c.anda(dt, (i, p) => { if (i && L > tot) return false; p.copy(esp.P[NV - 1]); p.y -= i * 0.004; p.x += (k - 1) * 0.004; return true; }));
        if (est.jato > 0.02) { const pul = Math.pow(0.5 + 0.5 * Math.sin(te * 2 * PI * 2.1 + 1.2), 3), f = est.jato * (0.25 + 0.75 * pul); est.espirra += dt * (J.mobile ? 120 : 210) * f; while (est.espirra > 1) { est.espirra--; v1.set((R() - 0.5) * 0.75, 1, (R() - 0.5) * 0.75 - 0.1).normalize(); chuva(furo, v1, 1, 1.0 + 1.7 * f, 0.3, 0.0062); } }
      }
      if (est.abriu) {
        const te = t - est.tB; tri.forEach((c, k) => c.anda(dt, (i, p) => { if (i === c.n - 1 || te < saiEm(k, i)) { dentro(k, i, p); return true; } if (te - dt < saiEm(k, i)) { doTronco((k ? -0.02 : 0.02) + 0.03 * Math.sin(i * 1.7), 1.09 + 0.03 * Math.sin(i), 0.125, p); c.A[i].copy(p); v1.set((k ? -0.35 : 0.30) + 0.5 * (R() - 0.5), -0.3 - 0.5 * R(), 0.9 + 0.7 * R()).applyQuaternion(corpo.quaternion); c.A[i].addScaledVector(v1, -dt); } return false; }, chao(0, 0.2)));
        orgs.forEach((q, i) => { if (!q.on && te > q.q) { q.on = true; q.m.visible = true; doTronco([0.02, -0.03, 0.01, 0.03, -0.02][i], 1.10, 0.11, q.p); q.v.set([0.45, -0.55, 0.12, 0.75, -0.25][i], [0.3, 0.1, 0.5, 0.2, 0.1][i], [0.85, 0.75, 1.35, 1.1, 0.55][i]).applyQuaternion(corpo.quaternion); q.w.set((R() - 0.5) * 9, (R() - 0.5) * 9, (R() - 0.5) * 9); q.m.rotation.set(R() * 3, R() * 6, R() * 3); }
          if (!q.on) return; const cy = chao(q.p.x, q.p.z) + q.r * 0.62; if (!q.chao || q.p.y > cy + 0.001) q.v.y -= 9.8 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < cy) { q.p.y = cy; if (q.v.y < -1.0 && !q.chao && o.aoCair) o.aoCair(i, q.p, q.v.y); if (!q.chao) { q.chao = true; q.am = 1; } q.v.y = q.v.y < -1.6 ? -q.v.y * 0.13 : 0; q.v.x *= 0.80; q.v.z *= 0.80; q.w.multiplyScalar(0.55); } q.am *= Math.exp(-dt * 7);
          q.m.position.copy(q.p); eu.set(q.w.x * dt, q.w.y * dt, q.w.z * dt); q.m.quaternion.premultiply(q2.setFromEuler(eu)); });
        const f = Math.exp(-te * 1.7); est.esp2 = (est.esp2 || 0) + dt * 120 * f; while (est.esp2 > 1) { est.esp2--; doTronco((R() - 0.5) * 0.07, 1.04 + R() * 0.12, 0.13, v2); v1.set((R() - 0.5) * 0.9, -0.1, 0.8).applyQuaternion(corpo.quaternion); chuva(v2.clone(), v1, 1, 0.9, 0.5, 0.0045); }
      }
      andaGotas(dt);
    }
    // depois que tudo esta no lugar: simula e desenha
    function quadro(dt) {
      corpo.updateMatrixWorld(true); mInv.copy(corpo.matrix).invert(); daCabeca(0, 1.528, -0.006, topoC); doTronco(0, 1.480, -0.004, furo); doTronco(0, 1.0, 0, v1); eixo.subVectors(furo, v1).normalize(); if (est.t === 0 || !est.arrancou) esp.P.forEach((p, i) => { p.copy(furo).addScaledVector(eixo, -i * PASSO); esp.A[i].copy(p); });
      resto = Math.min(0.12, resto + dt); while (resto >= H - 1e-6) { resto -= H; passo(H); } daCabeca(0, 1.60, -0.10, v1); costas.subVectors(v1, daCabeca(0, 1.60, 0, v2)).normalize();
      if (est.arrancou) {
        const L = est.solto, P = esp.P, X1 = V(), Y1 = V(), Z1 = V(); Z1.copy(costas).negate(); for (let i = 0; i < NV; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(NV - 1, i + 1)], s = i * PASSO; Y1.subVectors(a, b).normalize(); Z1.addScaledVector(Y1, -Z1.dot(Y1)).normalize(); X1.crossVectors(Y1, Z1); const e = s > L + 0.02 ? 0 : mix(1.10, 1.62, i / (NV - 1)); m4.makeBasis(X1.multiplyScalar(e), v1.copy(Y1).multiplyScalar(e * 0.98), v2.copy(Z1).multiplyScalar(e)).setPosition(P[i]); X.vert.setMatrixAt(i, m4); if (i % 2 === 1 && (i >> 1) < 9) { q1.setFromAxisAngle(up, i * 2.4); q2.setFromUnitVectors(v3.set(0, 1, 0), v1.copy(Y1)); m4.compose(P[i], q2.multiply(q1), v2.setScalar(e * (0.8 + 0.5 * ((i * 0.37) % 1)))); X.farr.setMatrixAt(i >> 1, m4); } }
        X.vert.instanceMatrix.needsUpdate = X.farr.instanceMatrix.needsUpdate = true;
        // tendoes: esticam entre os dois tocos e arrebentam um por um
        anel.forEach((k, q) => { doTronco(k.x, 1.492 - 0.35 * k.z, k.z, k.A); daCabeca(k.x, 1.524 - 0.35 * k.z, k.z, k.B); const d = k.A.distanceTo(k.B); if (!k.roto && d > k.ate + 0.03) { k.roto = est.t; chuva(k.A.clone().lerp(k.B, 0.5), v1.set(R() - 0.5, 0.2, R() - 0.5), 5, 1.2, 0.8, 0.003); } const n = k.P.length, tr = k.roto ? est.t - k.roto : 0; if (!k.roto) k.P.forEach((p, i) => { const u = i / (n - 1); p.copy(k.A).lerp(k.B, u); p.y -= 0.006 * Math.sin(u * PI); }); else { const c = Math.min(0.09, k.ate * 0.55), enc = Math.exp(-tr * 5); k.P.forEach((p, i) => { const u = i / (n - 1); p.copy(k.A); p.x += k.x * u * 1.6; p.z += k.z * u * 1.6; p.y += c * (u * (0.6 + enc) - 1.6 * u * u * (1 - enc)); }); } X.fios.poe(TRIPAS.length + q, k.P, i => { const u = i / (n - 1); return k.roto ? k.r * (1 - 0.75 * u) : k.r * (1 - 0.62 * Math.sin(u * PI) * lim(d / (k.ate + 0.03), 0, 1)); }); });
        nerv.forEach((c, k) => X.fios.poe(TRIPAS.length + 7 + k, c.P, i => est.solto > (NV - 1) * PASSO ? 0.0030 * (1 - i / NN * 0.8) : 0));
      }
      if (est.abriu) tri.forEach((c, k) => X.fios.poe(k, c.P, i => (0.0185 + 0.0034 * Math.sin(i * 1.05 + k) + 0.0016 * Math.sin(i * 2.3)) * (k ? 0.86 : 1.06) * Math.min(1, (c.n - i) / 3)));
      if (X.fios.malha.visible) X.fios.manda(); orgs.forEach(q => { if (q.on) { const a = q.chao ? 0.22 + 0.25 * q.am * Math.cos((1 - q.am) * 14) : 0; q.m.scale.set(1 + a * 0.35, 1 - a, 1 + a * 0.35); } });
    }
    return {
      A, corpo, U: S, est, esp, tri, orgs, PIV, furo, topoC, skin: gd.skin, quadro, cabecaEm, mao, arranca, abre, chuva, gota, doTronco, daCabeca, separa,
      get arrancou() { return est.arrancou; },
      primeira(on) { hd.soCorpo(!!on); }, // primeira pessoa: sem a cabeca
      // tira os olhos e o que mais tem no rosto (ele esta dentro da boca dela)
      semRosto() { hd.olhos.forEach(e => { e.grupo.visible = false; }); ['sobr', 'cilios', 'dentes', 'lingua'].forEach(n => { hd.malhas.forEach(m => { if (partes[n] && m.geometry === partes[n].geo) m.visible = false; }); }); },
      fim() {
        hd.soCorpo(false); mPele.geometry = g0; if (touca) touca.geometry = gTouca; panos.forEach(q => { q.m.geometry = q.g; }); A.g.remove(cabM); hd.olhos.forEach(e => { e.grupo.visible = true; }); hd.malhas.forEach(m => { m.visible = true; }); S.gA.set(0, 0, 0, 0); S.gB.set(0, 0, 0, 0); [X.tocoB, X.tocoC, X.fundo].forEach(m => { if (m.parent) m.parent.remove(m); }); X.org.forEach(m => { m.visible = false; }); X.vert.visible = X.farr.visible = X.fios.malha.visible = false; for (let i = 0; i < NG; i++) X.gotas.setMatrixAt(i, zero); X.gotas.instanceMatrix.needsUpdate = true;
        A.bn.cab.scale.setScalar(1); if (A.bn.mostrar) A.bn.mostrar('acessorio', true); A.soltar(); palco.remove(corpo); palco.remove(X.g);
      }
    };
  }
  // no comeco da partida: monta tudo uma vez, longe dos olhos, para a cena nao travar na hora. devolve uma funcao para chamar a cada quadro
  function aquece(cena) {
    if (!pode()) return null; const g = new THREE.Group(); g.name = 'aquece'; g.position.y = -90; cena.add(g); let v = null, n = 0; const fim = () => { if (v) try { v.fim(); } catch (e) { console.error('aquece', e); } v = null; cena.remove(g); return true; }; v = criar({ palco: g }); if (!v) return fim(), null; v.corpo.position.y = v.PIV; v.corpo.updateMatrixWorld(true); v.arranca(); v.abre(); v.orgs.forEach(q => { q.m.visible = true; }); v.quadro(0); return agora => (agora || ++n > 3 ? fim() : false);
  }
  return { criar, pode, aquece, material, pecas, _: { separa, geoVertebra, geoToco } };
})();
