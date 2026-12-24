// 52_plantas.js: as plantas do quintal, da frente da casa e da frente do shopping.
// Folhas pintadas uma a uma (cor e relevo no mesmo desenho), sombra de dentro da copa, tronco continuo, pinheiro com ramos de
// verdade, araucaria, arvore seca retorcida, arbustos fechados e flores em bola. O J.ext chama monta(E) e usa arvores() e plantas().
J.plantas3D = (() => {
  const PI = Math.PI, TAU = PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sv = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const forte = () => J.cfg.d.qualidade !== 'baixa' && (!J.mobile || !!J.celForte);
  // pedacos do desenho das folhas: A folha larga, P ramo de pinheiro, G ponta de araucaria, C laranjeira, D arbusto, M madeira (galhinhos)
  const UV = { A: [0.004, 0.502, 0.496, 0.998], P: [0.504, 0.502, 0.746, 0.998], G: [0.754, 0.502, 0.996, 0.998], C: [0.004, 0.004, 0.496, 0.498], D: [0.504, 0.004, 0.996, 0.496], M: [0.004, 0.004, 0.022, 0.022] };
  const FL = k => [k * 0.25 + 0.003, 0.004, k * 0.25 + 0.247, 0.996];

  // ---------------------------------------------------------------- textura com transparencia: cor da folha vai ate por fora do contorno
  // (senao a borda fica preta) e as versoes pequenas guardam a mesma quantidade de folha (senao a arvore some de longe)
  function comMips(ctx, W, H, corte, regs) {
    const d = ctx.getImageData(0, 0, W, H).data, a0 = new Uint8Array(W * H * 4), out = [], T = corte * 255;
    for (let y = 0; y < H; y++) a0.set(d.subarray((H - 1 - y) * W * 4, (H - y) * W * 4), y * W * 4);
    const area = regs.map(g => [Math.round(g[0] * W), Math.round(g[1] * H), Math.round(g[2] * W), Math.round(g[3] * H)]);
    const cob = area.map(([x0, y0, x1, y1]) => {
      let r = 0, g = 0, b = 0, s = 0, n = 0;
      for (let y = y0; y < y1; y++) for (let k = (y * W + x0) * 4, f = (y * W + x1) * 4; k < f; k += 4) { const a = a0[k + 3]; if (a > 200) { r += a0[k]; g += a0[k + 1]; b += a0[k + 2]; s++; } if (a > T) n++; }
      s = s || 1; r = r / s | 0; g = g / s | 0; b = b / s | 0;
      for (let y = y0; y < y1; y++) for (let k = (y * W + x0) * 4, f = (y * W + x1) * 4; k < f; k += 4) if (a0[k + 3] < 40) { a0[k] = r; a0[k + 1] = g; a0[k + 2] = b; }
      return n / Math.max(1, (x1 - x0) * (y1 - y0));
    });
    out.push({ data: a0, width: W, height: H }); let p = a0, w = W, h = H, esc = 1;
    while (w > 1 || h > 1) {
      const nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), q = new Uint8Array(nw * nh * 4), dx = w > 1 ? 4 : 0, dy = h > 1 ? w * 4 : 0; esc *= 2;
      for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) {
        const o = (y * nw + x) * 4, k0 = (y * (h > 1 ? 2 : 1) * w + x * (w > 1 ? 2 : 1)) * 4, k1 = k0 + dx, k2 = k0 + dy, k3 = k1 + dy, a = p[k0 + 3] + 1, b = p[k1 + 3] + 1, c = p[k2 + 3] + 1, e = p[k3 + 3] + 1, s = a + b + c + e;
        for (let i = 0; i < 3; i++) q[o + i] = (p[k0 + i] * a + p[k1 + i] * b + p[k2 + i] * c + p[k3 + i] * e) / s; q[o + 3] = (s - 4) / 4;
      }
      const m = new Uint8Array(q);
      area.forEach(([x0, y0, x1, y1], i) => {
        const X0 = Math.floor(x0 / esc), Y0 = Math.floor(y0 / esc), X1 = Math.min(nw, Math.ceil(x1 / esc)), Y1 = Math.min(nh, Math.ceil(y1 / esc)), n = (X1 - X0) * (Y1 - Y0); if (n < 4) return;
        const hist = new Uint32Array(256); for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) hist[q[(y * nw + x) * 4 + 3]]++;
        let ac = 0, t = 255; for (; t > 1; t--) { ac += hist[t]; if (ac >= cob[i] * n) break; } const f = lim(T / t, 1, 4); if (f <= 1.01) return;
        for (let y = Y0; y < Y1; y++) for (let x = X0; x < X1; x++) { const k = (y * nw + x) * 4 + 3; m[k] = Math.min(255, q[k] * f); }
      });
      out.push({ data: m, width: nw, height: nh }); p = q; w = nw; h = nh;
    }
    return out;
  }
  function texAlfa(cv, corte, regs) {
    const W = cv.width, H = cv.height, m = comMips(cv.getContext('2d'), W, H, corte, regs), t = new THREE.DataTexture(m[0].data, W, H, THREE.RGBAFormat);
    t.mipmaps = m; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = forte() ? 8 : 4; t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return t;
  }
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ---------------------------------------------------------------- o desenho das folhas (cor + relevo, traco por traco)
  let AT = null;
  function atlas() {
    if (AT) return AT;
    const S = forte() ? 2 : 1, L = 512 * S, r = J.rng(5150), cC = tela(L, L), cN = S > 1 ? tela(L, L) : null, gC = cC.getContext('2d'), gN = cN ? cN.getContext('2d') : null;
    gC.scale(S, S); if (gN) { gN.scale(S, S); gN.fillStyle = 'rgb(128,128,255)'; gN.fillRect(0, 0, 512, 512); }
    const rgb = (c, k) => `rgb(${lim(c[0] * k, 0, 255) | 0},${lim(c[1] * k, 0, 255) | 0},${lim(c[2] * k, 0, 255) | 0})`;
    const nor = (x, y) => { const z = 1 / Math.hypot(x, y, 1); return `rgb(${(x * z * 0.5 + 0.5) * 255 | 0},${(y * z * 0.5 + 0.5) * 255 | 0},${(z * 0.5 + 0.5) * 255 | 0})`; };
    const quadro = (x, y, w, h, f) => { const G = gN ? [gC, gN] : [gC]; G.forEach(g => { g.save(); g.beginPath(); g.rect(x + 1.5, y + 1.5, w - 3, h - 3); g.clip(); }); f(); G.forEach(g => g.restore()); };
    // uma folha: sombra nas de baixo, degrade da base para a ponta, metade mais escura, nervuras; no relevo cada metade vira para um lado
    const folha = (x, y, a, l, lr, cor, k) => {
      const traca = g => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.28, -lr * 1.25, l * 0.70, -lr * 1.1, l, 0); g.bezierCurveTo(l * 0.70, lr * 1.1, l * 0.28, lr * 1.25, 0, 0); }, meia = g => { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.28, lr * 1.25, l * 0.70, lr * 1.1, l, 0); g.closePath(); };
      gC.save(); gC.translate(x, y); gC.rotate(a);
      gC.globalCompositeOperation = 'source-atop'; gC.fillStyle = 'rgba(2,5,2,.42)'; gC.save(); gC.translate(-l * 0.03, 0); gC.scale(1.10, 1.42); traca(gC); gC.fill(); gC.restore(); gC.globalCompositeOperation = 'source-over';
      const gr = gC.createLinearGradient(0, 0, l, 0); gr.addColorStop(0, rgb(cor, k * 0.58)); gr.addColorStop(0.45, rgb(cor, k)); gr.addColorStop(1, rgb(cor, k * 1.16)); gC.fillStyle = gr; traca(gC); gC.fill();
      gC.fillStyle = 'rgba(0,6,0,.24)'; meia(gC); gC.fill(); gC.strokeStyle = `rgba(205,214,150,${0.24 * Math.min(1, k)})`; gC.lineWidth = Math.max(0.45, lr * 0.09); gC.beginPath(); gC.moveTo(l * 0.04, 0); gC.lineTo(l * 0.94, 0); gC.stroke();
      if (l > 21 && S > 1) { gC.lineWidth = 0.32; gC.beginPath(); for (let q = 1; q < 5; q++) { const u = l * (0.10 + q * 0.16), h = lr * 0.74 * Math.sin(PI * (0.2 + q * 0.15)); gC.moveTo(u, 0); gC.lineTo(u + l * 0.13, -h); gC.moveTo(u, 0); gC.lineTo(u + l * 0.13, h); } gC.stroke(); }
      gC.restore();
      if (gN) { const tx = (r() - 0.5) * 0.75, ty = (r() - 0.5) * 0.75, sx = Math.sin(a) * 0.45, sy = Math.cos(a) * 0.45; gN.save(); gN.translate(x, y); gN.rotate(a); gN.fillStyle = nor(tx + sx, ty + sy); traca(gN); gN.fill(); gN.fillStyle = nor(tx - sx, ty - sy); meia(gN); gN.fill(); gN.restore(); }
    };
    const pau = (x0, y0, x1, y1, w0, w1, k) => { const a = Math.atan2(y1 - y0, x1 - x0), sx = -Math.sin(a), sy = Math.cos(a), g = gC; g.fillStyle = rgb([74, 58, 42], k || 1); g.beginPath(); g.moveTo(x0 + sx * w0, y0 + sy * w0); g.lineTo(x1 + sx * w1, y1 + sy * w1); g.lineTo(x1 - sx * w1, y1 - sy * w1); g.lineTo(x0 - sx * w0, y0 - sy * w0); g.fill(); };
    // ramo cheio: um galhinho que sobe do meio de baixo com raminhos dos lados; as folhas entram de tras para a frente (escuras -> claras)
    const ramoCheio = (ox, oy, o) => quadro(ox, oy, 256, 256, () => {
      const pts = [], F = []; let x = ox + 128, y = oy + 256, a = -PI / 2; for (let s = 0; s <= 9; s++) { pts.push([x, y, a]); a += (r() - 0.5) * 0.24 + (-PI / 2 - a) * 0.12; x += Math.cos(a) * 22.5; y += Math.sin(a) * 22.5; }
      for (let s = 0; s < 9; s++) pau(pts[s][0], pts[s][1], pts[s + 1][0], pts[s + 1][1], 2.4 - s * 0.2, 2.2 - s * 0.2);
      for (let s = 1; s < 10; s++) for (const lado of [-1, 1]) {
        const [px, py, pa] = pts[s], c = 80 * Math.sin(PI * (0.24 + 0.58 * s / 9)) * (0.75 + r() * 0.4), aa = pa + lado * (0.72 + r() * 0.35), n = o.nos; pau(px, py, px + Math.cos(aa) * c, py + Math.sin(aa) * c, 1.1, 0.4, 0.9);
        for (let q = 1; q <= n; q++) { const u = q / n, lx = px + Math.cos(aa) * c * u, ly = py + Math.sin(aa) * c * u; for (const l2 of q === n ? [-0.7, 0, 0.7] : [-1, 1]) F.push([lx, ly, aa + l2 * (0.45 + r() * 0.6), o.l * (0.78 + r() * 0.42), o.lr * (0.85 + r() * 0.3)]); }
      }
      for (let k = 0; k < 4; k++) F.push([pts[9][0], pts[9][1], -PI / 2 + (k - 1.5) * 0.45, o.l, o.lr]);
      for (let k = F.length - 1; k > 0; k--) { const j = r() * (k + 1) | 0; [F[k], F[j]] = [F[j], F[k]]; }
      F.forEach(([fx, fy, fa, fl, fw], i) => {
        const t = i / F.length, v = r(), seca = r() < (o.seca || 0), cor = seca ? [120 + v * 30, 92 + v * 24, 40] : [o.cor[0] * (0.82 + v * 0.42), o.cor[1] * (0.88 + v * 0.26), o.cor[2] * (0.8 + v * 0.35)]; folha(fx, fy, fa, fl, fw, cor, 0.44 + 0.70 * t);
        if (o.fruta && i === (F.length * 0.62 | 0) + (o._f = (o._f || 0)) * 14 && o._f < 3) { o._f++; const cx = ox + 70 + o._f * 38 + r() * 16, cy = oy + 90 + r() * 90, R = 11.5, g = gC.createRadialGradient(cx - 3.5, cy - 4, 1, cx, cy, R); g.addColorStop(0, '#ffc672'); g.addColorStop(0.35, '#ee8a22'); g.addColorStop(1, '#8c3f0a'); gC.fillStyle = g; gC.beginPath(); gC.arc(cx, cy, R, 0, TAU); gC.fill(); if (gN) for (let q = 5; q > 0; q--) for (let w = 0; w < 12; w++) { const b0 = w / 12 * TAU, b1 = (w + 1.1) / 12 * TAU, e = q / 5; gN.fillStyle = nor(Math.cos(b0 + 0.26) * e * 1.1, -Math.sin(b0 + 0.26) * e * 1.1); gN.beginPath(); gN.moveTo(cx, cy); gN.arc(cx, cy, R * e, b0, b1); gN.fill(); } }
      });
    });
    ramoCheio(0, 0, { l: 34, lr: 9.5, nos: 4, cor: [62, 82, 38], seca: 0.05 });
    ramoCheio(0, 256, { l: 27, lr: 7.2, nos: 5, cor: [42, 68, 30], fruta: true });
    // D: massa de folhinhas do arbusto
    quadro(256, 256, 256, 256, () => { const N = S > 1 ? 620 : 460; for (let k = 0; k < N; k++) { const t = k / N, a = r() * TAU, R = (k % 9 ? Math.sqrt(r()) * 112 : r() * 26) * (0.84 + 0.16 * Math.sin(a * 5 + 1) * Math.sin(a * 3)), v = r(), seca = r() < 0.03; folha(384 + Math.cos(a) * R, 384 + Math.sin(a) * R, a + (r() - 0.5) * 2.2, 17 + r() * 9, 5.4 + r() * 2, seca ? [112, 88, 44] : [50 * (0.8 + v * 0.45), 72 * (0.88 + v * 0.28), 34 * (0.8 + v * 0.4)], 0.34 + 0.80 * t); } });
    // P: ramo de pinheiro (galho no meio, raminhos em espinha, agulhas dos dois lados)
    const agulhas = (x0, y0, x1, y1, comp, passo, ab, cor, k, lg) => {
      const C = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), n = Math.max(2, C / passo | 0); gC.lineCap = 'round'; if (gN) gN.lineCap = 'round';
      for (let i = 0; i <= n; i++) { const u = i / n, px = mix(x0, x1, u), py = mix(y0, y1, u); for (const lado of [-1, 1]) { const b = a + lado * (ab * (1 - 0.45 * u) + (r() - 0.5) * 0.35), c = comp * (0.72 + r() * 0.5) * (1 - 0.3 * u), ex = px + Math.cos(b) * c, ey = py + Math.sin(b) * c, mx = px + Math.cos(b + lado * 0.2) * c * 0.55, my = py + Math.sin(b + lado * 0.2) * c * 0.55; gC.strokeStyle = rgb(cor, k * (0.74 + r() * 0.5)); gC.lineWidth = lg; gC.beginPath(); gC.moveTo(px, py); gC.quadraticCurveTo(mx, my, ex, ey); gC.stroke(); if (gN) { gN.strokeStyle = nor((r() - 0.5) * 1.3, 0.15 + (r() - 0.5) * 1.0); gN.lineWidth = lg * 1.1; gN.beginPath(); gN.moveTo(px, py); gN.quadraticCurveTo(mx, my, ex, ey); gN.stroke(); } } }
    };
    quadro(256, 0, 128, 256, () => {
      const X = 320, B = 256, topo = 9, R = []; for (let t = 0.05; t < 0.95; t += 0.074) for (const lado of [-1, 1]) { const y = mix(B, topo, t + lado * 0.018), w = 70 * Math.pow(1 - t, 0.72) * (0.34 + 0.66 * sv(t / 0.24)) * (0.86 + r() * 0.24), a = -PI / 2 + lado * (0.98 - 0.30 * t + (r() - 0.5) * 0.12); R.push([X, y, X + Math.cos(a) * w, y + Math.sin(a) * w * 0.92]); }
      R.forEach(([a, b, c, d]) => agulhas(a, b + 3, c, d + 3, 12.5, 1.6, 0.95, [34, 52, 38], 0.46, 1.25)); pau(X, B, X, topo + 12, 2.6, 0.5, 0.8); R.forEach(([a, b, c, d]) => pau(a, b, c, d, 0.9, 0.3, 0.7));
      R.forEach(([a, b, c, d]) => agulhas(a, b, c, d, 12, 1.75, 0.8, [46, 70, 46], 0.86, 1.0)); agulhas(X, B, X, topo, 12, 1.7, 0.6, [50, 74, 48], 0.98, 1.05); R.forEach(([a, b, c, d]) => agulhas(mix(a, c, 0.35), mix(b, d, 0.35), c, d, 10, 2.2, 0.62, [80, 106, 66], 1.02, 0.8));
    });
    // G: pontas de araucaria (cordas de folhas duras e pontudas abrindo em leque)
    quadro(384, 0, 128, 256, () => { const B = []; for (let i = 0; i < 6; i++) B.push([(i - 2.5) * 0.20 + (r() - 0.5) * 0.06, 150 + 82 * Math.cos((i - 2.5) * 0.42) + r() * 14]); for (let p = 0; p < 2; p++) for (const i of [0, 5, 1, 4, 2, 3]) { const [ab, c] = B[i]; let x = 448, y = 256, a = -PI / 2 + ab * 1.5; const n = 40; for (let q = 0; q < n; q++) { const u = q / n; a += (-PI / 2 - a) * 0.018; x += Math.cos(a) * c / n; y += Math.sin(a) * c / n; if (q < 3) continue; const v = r(); for (const lado of p ? [-0.35, 0.35] : [-1, 1]) folha(x, y, a + lado * (1.0 - 0.35 * u + (r() - 0.5) * 0.25), 15 + r() * 6, 2.9, [44 + v * 16, 64 + v * 16, 34 + v * 8], p ? 0.98 : 0.62); } } });
    // M: um pedacinho de casca para os galhinhos do arbusto
    gC.fillStyle = '#43342a'; gC.fillRect(0, 498, 14, 14); for (let k = 0; k < 9; k++) { gC.fillStyle = `rgba(18,12,8,${0.25 + r() * 0.4})`; gC.fillRect(r() * 13, 498, 0.8, 14); } if (gN) { gN.fillStyle = 'rgb(128,128,255)'; gN.fillRect(0, 498, 14, 14); }
    const cor = texAlfa(cC, 0.42, [[0, 0.5, 0.5, 1], [0.5, 0.5, 0.75, 1], [0.75, 0.5, 1, 1], [0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5]]); let rel = null;
    if (cN) { rel = new THREE.CanvasTexture(cN); rel.anisotropy = 4; rel.wrapS = rel.wrapT = THREE.ClampToEdgeWrapping; }
    return AT = { cor, rel };
  }
  // flores: hortensia azul, hortensia rosa, uma rosa, margaridas (4 quadros)
  let TF = null;
  function flores() {
    if (TF) return TF;
    const S = forte() ? 2 : 1, c = tela(1024 * S, 256 * S), g = c.getContext('2d'), r = J.rng(733); g.scale(S, S);
    const petala = (x, y, a, l, w, c0, c1) => { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, 0, l, 0); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.3, -w, l * 1.02, -w * 0.9, l, 0); g.bezierCurveTo(l * 1.02, w * 0.9, l * 0.3, w, 0, 0); g.fill(); g.restore(); };
    const hort = (ox, cores) => { const N = 230; for (let k = 0; k < N; k++) { const t = k / N, a = r() * TAU, R = Math.sqrt(r()) * 112, x = ox + 128 + Math.cos(a) * R, y = 128 + Math.sin(a) * R, cc = cores[r() * cores.length | 0], b = 0.42 + 0.62 * t, giro = r() * TAU, esc = 0.8 + r() * 0.4; g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(8,4,18,.34)'; g.beginPath(); g.arc(x, y + 1.5, 13 * esc, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-over'; const f = v => `rgb(${cc.map(q => lim(q * v, 0, 255) | 0).join(',')})`; for (let p = 0; p < 4; p++) petala(x, y, giro + p * PI / 2, 11.5 * esc, 6.4 * esc, f(b * 0.66), f(b * 1.06)); g.fillStyle = `rgba(236,236,200,${0.75 * b})`; g.beginPath(); g.arc(x, y, 1.5, 0, TAU); g.fill(); } };
    hort(0, [[92, 116, 188], [104, 132, 204], [80, 96, 172], [136, 150, 212], [118, 104, 184]]); hort(256, [[190, 104, 146], [206, 128, 164], [172, 84, 128], [220, 160, 186], [160, 88, 146]]);
    // a rosa: petalas de fora para dentro, em espiral
    for (let k = 0; k < 6; k++) { g.save(); g.translate(640, 128); g.rotate(k / 6 * TAU + 0.3); g.fillStyle = '#27401c'; g.beginPath(); g.moveTo(40, 0); g.quadraticCurveTo(84, -20, 118, 0); g.quadraticCurveTo(84, 20, 40, 0); g.fill(); g.restore(); }
    for (let an = 0; an < 5; an++) { const n = 6 - (an > 2 ? 1 : 0), R = [98, 80, 60, 42, 25][an]; for (let k = 0; k < n; k++) { const a = k / n * TAU + an * 0.62, x = 640 + Math.cos(a) * R * 0.42, y = 128 + Math.sin(a) * R * 0.42, q = g.createRadialGradient(640, 128, R * 0.2, 640, 128, R * 1.02), v = 0.72 + 0.10 * an; q.addColorStop(0, `rgb(${60 * v | 0},4,10)`); q.addColorStop(0.72, `rgb(${148 * v | 0},16,26)`); q.addColorStop(1, `rgb(${196 * v | 0},44,52)`); g.fillStyle = q; g.beginPath(); g.ellipse(x, y, R * 0.60, R * 0.52, a, 0, TAU); g.fill(); g.globalCompositeOperation = 'source-atop'; g.strokeStyle = 'rgba(30,0,4,.45)'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, R * 0.60, R * 0.52, a, -1.2, 1.2); g.stroke(); g.globalCompositeOperation = 'source-over'; } }
    g.strokeStyle = 'rgba(24,0,4,.75)'; g.lineWidth = 2; g.beginPath(); for (let a = 0; a < 9; a += 0.2) g.lineTo(640 + Math.cos(a) * a * 1.9, 128 + Math.sin(a) * a * 1.9); g.stroke();
    // margaridas com cabo, folha e botao
    g.save(); g.beginPath(); g.rect(770, 2, 252, 252); g.clip(); for (let k = 0; k < 30; k++) { g.strokeStyle = `rgb(${34 + r() * 20 | 0},${58 + r() * 26 | 0},28)`; g.lineWidth = 2.4; const x = 800 + r() * 190; g.beginPath(); g.moveTo(x, 256); g.quadraticCurveTo(x + (r() - 0.5) * 30, 220, x + (r() - 0.5) * 60, 176 + r() * 40); g.stroke(); }
    for (let k = 0; k < 13; k++) { const x = 796 + r() * 200, y = 26 + r() * 150, e = 0.75 + r() * 0.4, ac = 0.45 + 0.5 * r(); g.strokeStyle = '#33521f'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + (r() - 0.5) * 26, (y + 256) / 2, 896 + (x - 896) * 0.45, 256); g.stroke(); const gi = r() * TAU; for (let p = 0; p < 15; p++) { const a = gi + p / 15 * TAU; petala(x, y, Math.atan2(Math.sin(a) * ac, Math.cos(a)), 17 * e * Math.hypot(Math.cos(a), Math.sin(a) * ac), 3.4 * e, '#7f7c6e', '#b0ac9e'); } g.fillStyle = '#7a5210'; g.beginPath(); g.ellipse(x, y + 0.8, 5.4 * e, 5.4 * e * ac, 0, 0, TAU); g.fill(); g.fillStyle = '#d9a21c'; g.beginPath(); g.ellipse(x - 0.4, y - 0.4, 4.4 * e, 4.4 * e * ac, 0, 0, TAU); g.fill(); } g.restore();
    return TF = texAlfa(c, 0.45, [[0, 0, 0.25, 1], [0.25, 0, 0.5, 1], [0.5, 0, 0.75, 1], [0.75, 0, 1, 1]]);
  }

  // ---------------------------------------------------------------- malhas
  class Malha {
    constructor() { this.p = []; this.n = []; this.u = []; this.c = []; this.i = []; }
    v(p, n, u, w, k) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.u.push(u, w); if (Array.isArray(k)) this.c.push(k[0], k[1], k[2]); else this.c.push(k, k, k); return this.p.length / 3 - 1; }
    q(a, b, c, d) { this.i.push(a, b, c, a, c, d); }
    geo() { const g = new THREE.BufferGeometry(), f = (k, a, n) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, n)); f('position', this.p, 3); f('normal', this.n, 3); f('uv', this.u, 2); f('color', this.c, 3); g.setIndex(this.p.length / 3 > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1)); g.computeBoundingSphere(); return g; }
  }
  // tubo continuo por varios pontos (sem emenda nas dobras); raiz = quanto abre no pe do tronco
  const _t = V3(), _u = V3(), _w = V3(), _n = V3(), _p = V3();
  function ramo(j, pts, rs, seg, o) {
    o = o || {}; const n = pts.length, rep = o.uv ? 0 : Math.max(1, Math.round(TAU * rs[0] / 0.45)), ref = V3(1, 0, 0.001), fase = o.fase || 0; let v = 0, ant = -1;
    for (let i = 0; i < n; i++) {
      _t.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize(); ref.addScaledVector(_t, -ref.dot(_t)); if (ref.lengthSq() < 1e-6) ref.set(0, 0, 1).addScaledVector(_t, -_t.z); ref.normalize(); _u.copy(ref); _w.crossVectors(_t, _u);
      if (i) v += pts[i].distanceTo(pts[i - 1]) / 0.9; const base = j.p.length / 3, abre = o.raiz ? o.raiz * Math.exp(-Math.max(0, pts[i].y) / 0.34) : 0, k = o.som === undefined ? 1 : Array.isArray(o.som) ? mix(o.som[0], o.som[1], i / (n - 1)) : o.som;
      for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, no = o.raiz ? 0.045 * Math.sin(a * 5 + v * 1.7 + fase) + 0.03 * Math.sin(a * 3 - v * 2.3) : 0, R = rs[i] * (1 + no) + abre * (0.62 + 0.38 * Math.cos(a * 5 + fase)); _n.copy(_u).multiplyScalar(Math.cos(a)).addScaledVector(_w, Math.sin(a)); _p.copy(pts[i]).addScaledVector(_n, R); if (abre > 0.02) _n.y += abre * 1.2; _n.normalize(); j.v(_p, _n, o.uv ? mix(o.uv[0], o.uv[2], s / seg) : s / seg * rep, o.uv ? mix(o.uv[1], o.uv[3], i / (n - 1)) : v, k); }
      if (ant >= 0) for (let s = 0; s < seg; s++) j.q(ant + s, ant + s + 1, base + s + 1, base + s); ant = base;
    }
  }
  const _g = V3(), giroPara = (dir, ali) => { _g.crossVectors(dir, UP); if (_g.lengthSq() < 1e-4) _g.set(1, 0, 0); _g.normalize(); return Math.atan2(V3().crossVectors(_g, ali).dot(dir), _g.dot(ali)); }; // quanto girar para a largura da lamina ficar em 'ali'
  // lamina de folhas: nasce em b, vai para d e a ponta cai; nf(ponto, normalDoPlano) devolve a normal; k0/k1 = sombra na base e na ponta
  const _d = V3(), _q = V3(), _l = V3();
  function lamina(j, b, d, giro, w, l, cai, uv, nf, k0, k1) {
    _d.copy(d).normalize(); _l.crossVectors(_d, UP); if (_l.lengthSq() < 1e-4) _l.set(1, 0, 0); _l.normalize(); if (giro) _l.applyAxisAngle(_d, giro); const ns = cai ? 2 : 1, P = _q.copy(b), i0 = j.p.length / 3;
    for (let s = 0; s <= ns; s++) {
      const t = s / ns, k = mix(k0, k1, t), np = V3().crossVectors(_l, _d).normalize(); if (np.y < 0) np.negate();
      for (const e of [0, 1]) { const Q = P.clone().addScaledVector(_l, (e - 0.5) * w); j.v(Q, nf(Q, np), e ? uv[2] : uv[0], mix(uv[1], uv[3], t), k); }
      if (s < ns) { P.addScaledVector(_d, l / ns); _d.y -= cai; _d.normalize(); }
    }
    for (let s = 0; s < ns; s++) j.q(i0 + s * 2, i0 + s * 2 + 1, i0 + s * 2 + 3, i0 + s * 2 + 2);
  }

  // ---------------------------------------------------------------- arvores
  // folhosas: tronco que continua subindo, galhos saindo ao longo dele, tres niveis de ramos e as folhas nas pontas
  function folhosa(r, o, det) {
    const jm = new Malha(), F = [], Q = o.niveis, corta = det > 1 ? 1 : det ? 0.72 : 0.5;
    const galho = (p, d, L, raio, n) => {
      const segs = n === 0 ? 7 : n === 1 ? 5 : n === 2 ? 4 : 3, pts = [p.clone()], rs = [raio], dd = d.clone(), ds = [d.clone()]; let a = p.clone();
      for (let s = 1; s <= segs; s++) { const tr = o.torce * (n ? 1 : 0.42); dd.x += (r() - 0.5) * tr; dd.z += (r() - 0.5) * tr; dd.y += n === 0 ? 0.10 : o.sobe + (n === 1 ? 0.05 : 0); dd.normalize(); a = a.clone().addScaledVector(dd, L / segs); pts.push(a); rs.push(raio * mix(1, n === 0 ? 0.52 : 0.38, s / segs)); ds.push(dd.clone()); }
      if (n <= 2 || det) ramo(jm, pts, rs, n === 0 ? (det ? 12 : 8) : n === 1 ? (det ? 7 : 5) : n === 2 ? 5 : 3, { raiz: n === 0 ? o.raiz : 0, fase: r() * 6, som: n === 0 ? [0.72, 0.9] : 0.86 });
      if (o.uv && n >= Q - 1) for (let s = n >= Q ? 1 : 2; s <= segs; s++) F.push([pts[s], ds[s], n >= Q ? 1 : 0.6]);
      if (n >= Q) return;
      const nf = n === 0 ? o.f0 + (r() * 2 | 0) : n === 1 ? 3 + (r() < 0.5 ? 1 : 0) : 2 + (r() < 0.6 ? 1 : 0), giro = r() * TAU;
      for (let k = 0; k < nf; k++) {
        const ponta = k === 0, t = ponta ? 1 : mix(n === 0 ? o.de : 0.32, 0.97, (k - r() * 0.7) / nf), f = t * segs, s = Math.min(segs - 1, f | 0), P = pts[s].clone().lerp(pts[s + 1], f - s), D = ds[Math.min(segs, s + 1)], ra = mix(rs[s], rs[s + 1], f - s), ang = ponta ? 0.18 + r() * 0.25 : o.abre * (0.72 + r() * 0.5), yaw = giro + k * 2.4 + (r() - 0.5) * 0.6;
        const lado = V3(Math.cos(yaw), 0, Math.sin(yaw)); lado.addScaledVector(D, -lado.dot(D)).normalize(); const nd = D.clone().multiplyScalar(Math.cos(ang)).addScaledVector(lado, Math.sin(ang)).normalize();
        galho(P, nd, L * (n === 0 ? o.enc0 : o.enc) * (0.78 + r() * 0.44) * (ponta ? 0.9 : 1), ra * (ponta ? 0.92 : 0.62), n + 1);
      }
    };
    galho(V3(0, -0.08, 0), V3((r() - 0.5) * 0.12, 1, (r() - 0.5) * 0.12).normalize(), o.tronco, o.raio, 0);
    if (!o.uv) return { madeira: jm.geo(), folhas: null };
    // copa: centro e tamanho pelos pontos; quem esta dentro e embaixo fica na sombra
    const c = V3(), e = V3(); F.forEach(f => c.add(f[0])); c.multiplyScalar(1 / F.length); F.forEach(f => { e.x = Math.max(e.x, Math.abs(f[0].x - c.x)); e.y = Math.max(e.y, Math.abs(f[0].y - c.y)); e.z = Math.max(e.z, Math.abs(f[0].z - c.z)); });
    const jf = new Malha(), som = p => { const u = Math.hypot((p.x - c.x) / (e.x + 0.4), (p.y - c.y) / (e.y + 0.4), (p.z - c.z) / (e.z + 0.4)); return (0.30 + 0.74 * sv((u - 0.22) / 0.72)) * mix(0.72, 1.08, sv((p.y - c.y + e.y) / (2 * e.y))); }, nf = (p, np) => { const v = V3().subVectors(p, c).normalize(); if (np.dot(v) < 0) np.negate(); return v.multiplyScalar(0.72).addScaledVector(np, 0.34).addScaledVector(UP, 0.14).normalize(); };
    F.forEach(([p, d, peso]) => { const n = Math.max(1, Math.round(o.cachos * peso * corta)); for (let k = 0; k < n; k++) { const s = o.tam * (0.78 + r() * 0.44) / Math.sqrt(corta), dir = d.clone().multiplyScalar(0.55).add(V3((r() - 0.5) * 1.9, (r() - 0.42) * 1.5, (r() - 0.5) * 1.9)).normalize(), b = p.clone().addScaledVector(dir, -s * 0.10), f = b.clone().addScaledVector(dir, s); lamina(jf, b, dir, r() * PI, s, s, 0.16 + r() * 0.22, o.uv, nf, som(b), som(f)); } });
    return { madeira: jm.geo(), folhas: jf.geo() };
  }
  // pinheiro: andares de galhos que caem com o peso e levantam na ponta, cada galho com ramos dos dois lados
  function pinus(r, det) {
    const jm = new Malha(), jf = new Malha(), H = 10.4 + r() * 3, pts = [], rs = [], nT = 8; for (let s = 0; s <= nT; s++) { const t = s / nT; pts.push(V3((r() - 0.5) * 0.16 * t, H * t - 0.08, (r() - 0.5) * 0.16 * t)); rs.push(mix(0.25, 0.02, Math.pow(t, 0.92))); } ramo(jm, pts, rs, det ? 11 : 7, { raiz: 0.17, fase: r() * 6, som: [0.75, 0.55] });
    const eixo = y => { const f = lim((y + 0.08) / H, 0, 0.999) * nT, s = f | 0; return pts[s].clone().lerp(pts[s + 1], f - s); }, passo = [0.95, 0.66, 0.45][det], dens = [1.9, 3.2, 5.4][det], cheio = [1.42, 1.1, 0.80][det];
    for (let k = 0; k < 4 + det * 4; k++) { const y = 0.9 + r() * 1.5, yaw = r() * TAU, h = V3(Math.cos(yaw), -0.12 - r() * 0.3, Math.sin(yaw)), L = 0.35 + r() * 0.8, p = eixo(y); ramo(jm, [p, p.clone().addScaledVector(h, L * 0.5), p.clone().addScaledVector(h, L).add(V3(0, -0.06, (r() - 0.5) * 0.2))], [0.024, 0.016, 0.006], 4, { som: 0.7 }); } // galhos secos embaixo
    for (let y = 1.75 + r() * 0.3; y < H - 0.3; ) {
      const t = y / H, Lg = ((1 - t) * H * 0.285 + 0.24) * (0.88 + r() * 0.24), n = 4 + (r() * 2.5 | 0), giro = r() * TAU;
      for (let k = 0; k < n; k++) {
        const yaw = giro + k / n * TAU + (r() - 0.5) * 0.4, L = Lg * (0.70 + r() * 0.45), sobe = mix(-0.10, 0.85, Math.pow(t, 1.5)), h = V3(Math.cos(yaw), 0, Math.sin(yaw)), lad = V3(-h.z, 0, h.x), p0 = eixo(y + (r() - 0.5) * 0.12), P = u => p0.clone().addScaledVector(h, L * u).add(V3(0, L * (sobe * u - 0.46 * (1 - t) * u * u + 0.20 * u * u * u), 0));
        ramo(jm, [P(0), P(0.35), P(0.7), P(1)], [0.012 + L * 0.013, 0.010 + L * 0.009, 0.007 + L * 0.004, 0.004], 4, { som: [0.42, 0.7] });
        const nr = Math.max(2, Math.round(L * dens)), nf = (p, np) => { const v = V3(p.x - p0.x, 0, p.z - p0.z).normalize(); return np.multiplyScalar(0.62).addScaledVector(v, 0.55).addScaledVector(UP, 0.12).normalize(); }, som = p => (0.26 + 0.80 * sv(Math.hypot(p.x - p0.x, p.z - p0.z) / (Lg * 0.92))) * mix(0.82, 1.06, t);
        for (let q = 0; q <= nr; q++) {
          const fim = q === nr, u = fim ? 0.80 : 0.12 + 0.80 * (q + 0.5) / nr, b = P(u), tg = P(Math.min(1, u + 0.08)).sub(P(u - 0.08)).normalize(), lado = q % 2 ? 1 : -1, ang = fim ? 0 : mix(1.08, 0.60, u) + (r() - 0.5) * 0.3, d = tg.multiplyScalar(Math.cos(ang)).addScaledVector(lad, lado * Math.sin(ang)); d.y -= 0.06 + r() * 0.14;
          const c = (fim ? 0.62 + r() * 0.2 : 0.40 + 0.30 * L * (1 - u) + r() * 0.22) * cheio * mix(1, 0.72, t), f = b.clone().addScaledVector(d, c); lamina(jf, b, d, lado * (0.10 + r() * 0.7) * (r() < 0.2 ? -1 : 1), c * 0.60, c, 0.14 + r() * 0.26, UV.P, nf, som(b), som(f));
        }
      }
      y += passo * mix(1, 0.6, t) * (0.82 + r() * 0.36);
    }
    const tp = eixo(H - 0.45); for (let k = 0; k < 4; k++) lamina(jf, tp, V3((r() - 0.5) * 0.3, 1, (r() - 0.5) * 0.3), k * 0.8, 0.42, 0.95, 0, UV.P, (p, np) => np.clone(), 0.8, 1.05);
    return { madeira: jm.geo(), folhas: jf.geo() };
  }
  // araucaria: tronco reto e alto, galhos so no alto curvando para cima (copa de taca), pontas em tufos
  function araucaria(r, det) {
    const jm = new Malha(), jf = new Malha(), H = 13 + r() * 3, pts = [], rs = [], c = V3(0, H - 1.7, 0); for (let s = 0; s <= 9; s++) { const t = s / 9; pts.push(V3((r() - 0.5) * 0.2 * t, H * t - 0.08, (r() - 0.5) * 0.2 * t)); rs.push(mix(0.34, 0.09, t)); } ramo(jm, pts, rs, det ? 12 : 8, { raiz: 0.22, fase: r() * 6, som: [0.75, 0.6] });
    for (let k = 0; k < 7; k++) { const y = 2 + r() * H * 0.5, yaw = r() * TAU, p = V3(0, y, 0), h = V3(Math.cos(yaw), -0.2, Math.sin(yaw)); ramo(jm, [p, p.clone().addScaledVector(h, 0.55 + r() * 0.3)], [0.055, 0.03], 5, { som: 0.7 }); }
    const y0 = H * 0.68, nf = (p, np) => { const v = V3().subVectors(p, c).normalize(); if (np.dot(v) < 0) np.negate(); return v.multiplyScalar(0.66).addScaledVector(np, 0.30).addScaledVector(UP, 0.24).normalize(); };
    const tufo = (p, d, s, n, som) => { for (let k = 0; k < n; k++) { const a = k / n * TAU + r(), v = d.clone().add(V3(Math.cos(a) * 0.75, (r() - 0.3) * 0.5, Math.sin(a) * 0.75)).normalize(), l = s * (0.8 + r() * 0.4); lamina(jf, p, v, r() * PI, l * 0.66, l, 0, UV.G, nf, som * 0.55, som); } };
    for (let y = y0; y < H - 0.15; y += (det > 1 ? 0.62 : 0.85) + r() * 0.2) {
      const t = (y - y0) / (H - y0), L = mix(4.1, 1.1, t), n = 5 + (r() < 0.5 ? 1 : 0), giro = r() * TAU;
      for (let k = 0; k < n; k++) {
        const yaw = giro + k / n * TAU + (r() - 0.5) * 0.4, h = V3(Math.cos(yaw), 0, Math.sin(yaw)), Lk = L * (0.86 + r() * 0.26), P = u => V3(0, y, 0).addScaledVector(h, Lk * Math.sin(u * 1.25) / 0.95).add(V3(0, Lk * (-0.10 * u + 0.72 * u * u * u), 0));
        ramo(jm, [P(0), P(0.25), P(0.5), P(0.75), P(1)], [0.075, 0.06, 0.05, 0.036, 0.018], det ? 5 : 4, { som: [0.5, 0.75] }); const nt = [2, 3, 5][det]; for (let q = 0; q < nt; q++) { const u = 0.46 + 0.46 * q / nt; tufo(P(u), V3(h.x * 0.4, 0.8, h.z * 0.4), 0.78, det > 1 ? 3 : 2, 0.55 + 0.35 * u); } tufo(P(0.98), V3(h.x * 0.35, 1, h.z * 0.35), 1.08, 4 + det, 1.0);
      }
    }
    return { madeira: jm.geo(), folhas: jf.geo() };
  }
  const ESPECIES = {
    grande: (r, d) => folhosa(r, { tronco: 3.9 + r() * 0.7, raio: 0.30, raiz: 0.26, niveis: 3, f0: 4, de: 0.62, abre: 0.88, enc0: 0.72, enc: 0.62, torce: 0.40, sobe: 0.06, cachos: 5, tam: 1.12, uv: UV.A }, d),
    media: (r, d) => folhosa(r, { tronco: 3.3 + r() * 0.6, raio: 0.19, raiz: 0.15, niveis: 3, f0: 3, de: 0.58, abre: 0.80, enc0: 0.66, enc: 0.62, torce: 0.42, sobe: 0.08, cachos: 4, tam: 0.98, uv: UV.A }, d),
    laranjeira: (r, d) => folhosa(r, { tronco: 1.35 + r() * 0.3, raio: 0.105, raiz: 0.07, niveis: 3, f0: 4, de: 0.62, abre: 0.98, enc0: 0.66, enc: 0.66, torce: 0.45, sobe: 0.02, cachos: 5, tam: 0.62, uv: UV.C }, d),
    seca: (r, d) => folhosa(r, { tronco: 4.2 + r() * 0.8, raio: 0.24, raiz: 0.22, niveis: d ? 4 : 3, f0: 4, de: 0.48, abre: 0.95, enc0: 0.60, enc: 0.66, torce: 0.85, sobe: 0.02 }, d),
    araucaria, pinus
  };

  // ---------------------------------------------------------------- arbustos e canteiro
  function moita(r, o, det) {
    const j = new Malha(), jf = o.flor !== undefined ? new Malha() : null, rx = o.rx, ry = o.ry, c = V3(0, ry * 0.52, 0), dob = x => Math.abs(((x % 2) + 2) % 2 - 1), fase = r() * 6, D = UV.D, raio = d => 1 + 0.17 * Math.sin(d.x * 3.4 + fase) * Math.sin(d.z * 3.1 + 1 + fase) + 0.09 * Math.sin(d.y * 6 + d.x * 4 + fase) - 0.06; // (nunca uma bola perfeita)
    // o escuro de dentro: uma bola amassada, quase preta, com a mesma folhagem (nunca aparece lisa)
    const nu = 12, nv = 8, i0 = 0; for (let y = 0; y <= nv; y++) for (let x = 0; x <= nu; x++) { const e = y / nv * PI, a = x / nu * TAU, d = V3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)), k = raio(d) * 0.70; j.v(V3(d.x * rx * k, Math.max(0.0, c.y + d.y * ry * 0.56 * k), d.z * rx * k), d, mix(D[0], D[2], 0.2 + 0.6 * dob(a * 0.9)), mix(D[1], D[3], 0.2 + 0.6 * dob(e * 1.1)), mix(0.05, 0.17, y / nv < 0.5 ? 1 : 0.2)); if (x && y) { const q = i0 + y * (nu + 1) + x; j.q(q - nu - 2, q - nu - 1, q, q - 1); } }
    for (let k = 0; k < (det ? 11 : 5); k++) { const a = r() * TAU, e = 0.35 + r() * 0.75, d = V3(Math.cos(a) * Math.sin(e), Math.cos(e), Math.sin(a) * Math.sin(e)), p = V3(Math.cos(a) * rx * 0.10, 0, Math.sin(a) * rx * 0.10); ramo(j, [p, p.clone().addScaledVector(d, ry * 0.45), V3(d.x * rx * 0.95, c.y + d.y * ry * 0.5, d.z * rx * 0.95)], [0.016, 0.011, 0.004], 4, { uv: UV.M, som: [0.7, 0.55] }); }
    const nf = (p, np) => { const v = V3((p.x) / rx, (p.y - c.y) / ry, p.z / rx).normalize(); if (np.dot(v) < 0) np.negate(); return v.multiplyScalar(0.62).addScaledVector(np, 0.42).addScaledVector(UP, 0.12).normalize(); }, som = p => { const u = Math.hypot(p.x / rx, (p.y - c.y) / (ry * 0.56), p.z / rx); return (0.20 + 0.86 * sv((u - 0.45) / 0.62)) * mix(0.50, 1.06, sv(p.y / (ry * 0.85))); };
    const n = Math.round(o.n * [0.5, 0.75, 1][det]), T = o.tam / Math.sqrt([0.62, 0.85, 1][det]);
    for (let k = 0; k < n; k++) {
      const a = k * 2.39996 + r() * 0.5, cy = 1 - 1.62 * ((k + 0.5) / n), e = Math.acos(lim(cy + (r() - 0.5) * 0.1, -1, 1)), d = V3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)), R = raio(d), s = T * (0.78 + r() * 0.44), p = V3(d.x * rx * R, c.y + d.y * ry * 0.56 * R, d.z * rx * R); p.y = Math.max(s * 0.30, p.y);
      if (k % 5 < 3) { // deitado na superficie: fecha a folhagem
        const t = V3(-d.z, 0, d.x).normalize(), b = V3().crossVectors(d, t).normalize(), g = r() * TAU, dir = t.clone().multiplyScalar(Math.cos(g)).addScaledVector(b, Math.sin(g)).addScaledVector(d, (r() - 0.35) * 0.7).normalize(), q = p.clone().addScaledVector(d, -0.10 * s).addScaledVector(dir, -s / 2); lamina(j, q, dir, giroPara(dir, V3().crossVectors(dir, d).normalize()) + (r() - 0.5) * 0.5, s, s, 0, D, nf, som(q), som(q.clone().addScaledVector(dir, s)));
      } else { const dir = d.clone().add(V3((r() - 0.5) * 0.9, 0.12 + (r() - 0.5) * 0.6, (r() - 0.5) * 0.9)).normalize(), q = p.clone().addScaledVector(dir, -s * 0.72); lamina(j, q, dir, r() * PI, s, s, 0.12 + r() * 0.2, D, nf, som(q), som(q.clone().addScaledVector(dir, s))); } // espetado para fora: quebra o contorno
    }
    if (jf) for (let k = 0; k < o.flores; k++) {
      const a = k * 2.39996 + r() * 0.6, e = Math.acos(lim(1 - 1.05 * ((k + 0.4) / o.flores), -1, 1)), d = V3(Math.sin(e) * Math.cos(a), Math.cos(e), Math.sin(e) * Math.sin(a)), R = raio(d), p = V3(d.x * rx * 1.03 * R, c.y + d.y * ry * 0.60 * R, d.z * rx * 1.03 * R), s = o.tamFlor * (0.78 + r() * 0.42), F = FL(o.flor), t = V3(-d.z, 0.001, d.x).normalize(), b = V3().crossVectors(d, t).normalize(), rosa = o.flor === 2, na = rosa ? 6 : 9, nb = rosa ? 2 : 3, gi = r() * TAU, tom = 0.82 + r() * 0.24;
      // cabeca da flor: calota (a hortensia fecha quase uma bola; a rosa e uma taca rasa)
      const abre = rosa ? 0.85 : 1.95, i1 = jf.v(p.clone().addScaledVector(d, s * (rosa ? 0.18 : 0.5)), d, (F[0] + F[2]) / 2, (F[1] + F[3]) / 2, tom); for (let q = 1; q <= nb; q++) for (let w = 0; w < na; w++) { const f = q / nb * abre, g = w / na * TAU + gi, x = Math.cos(g), y = Math.sin(g), no = V3().addScaledVector(t, Math.sin(f) * x).addScaledVector(b, Math.sin(f) * y).addScaledVector(d, Math.cos(f)), z = q / nb * (rosa ? 0.97 : 0.90), P = rosa ? p.clone().addScaledVector(t, x * s * 0.5 * q / nb).addScaledVector(b, y * s * 0.5 * q / nb).addScaledVector(d, s * (0.18 - 0.16 * q / nb)) : p.clone().addScaledVector(no, s * 0.5); jf.v(P, no.normalize(), mix(F[0], F[2], 0.5 + 0.5 * z * x), mix(F[1], F[3], 0.5 + 0.5 * z * y), tom * (rosa ? 1 : mix(1, 0.42, sv((q / nb - 0.35) / 0.65)))); }
      for (let w = 0; w < na; w++) jf.i.push(i1, i1 + 1 + w, i1 + 1 + (w + 1) % na); for (let q = 1; q < nb; q++) for (let w = 0; w < na; w++) { const A = i1 + 1 + (q - 1) * na, B = A + na; jf.q(A + w, B + w, B + (w + 1) % na, A + (w + 1) % na); }
      if (rosa && det) for (let w = 0; w < 1; w++) ramo(jf, [p.clone().addScaledVector(d, -s * 0.7), p], [0.005, 0.005], 3, { uv: [F[0] + 0.02, 0.45, F[0] + 0.03, 0.55], som: 0.05 });
    }
    return { folhas: j.geo(), flores: jf ? jf.geo() : null };
  }
  const PLANTAS = {
    arbusto: (r, d) => moita(r, { rx: 0.84, ry: 1.10, n: 120, tam: 0.50 }, d),
    sebe: (r, d) => moita(r, { rx: 0.62, ry: 0.90, n: 84, tam: 0.42 }, d),
    hortensiaAzul: (r, d) => moita(r, { rx: 0.52, ry: 0.80, n: 64, tam: 0.36, flor: 0, flores: 11, tamFlor: 0.20 }, d),
    hortensiaRosa: (r, d) => moita(r, { rx: 0.52, ry: 0.80, n: 64, tam: 0.36, flor: 1, flores: 11, tamFlor: 0.20 }, d),
    roseira: (r, d) => moita(r, { rx: 0.36, ry: 0.72, n: 42, tam: 0.30, flor: 2, flores: 11, tamFlor: 0.115 }, d),
    margarida: r => { const j = new Malha(), F = FL(3); for (let k = 0; k < 4; k++) { const a = k * 0.785 + r() * 0.2, l = 0.26 + r() * 0.05, h = V3(Math.cos(a) * l, 0, Math.sin(a) * l), o = V3((r() - 0.5) * 0.12, -0.02, (r() - 0.5) * 0.12), al = 0.40 + r() * 0.06, i = j.p.length / 3, n = V3(0, 1, 0.2).normalize(); j.v(o.clone().sub(h), n, F[0], F[1], 0.45); j.v(o.clone().add(h), n, F[2], F[1], 0.45); j.v(o.clone().add(h).add(V3(0, al, 0)), n, F[2], F[3], 1); j.v(o.clone().sub(h).add(V3(0, al, 0)), n, F[0], F[3], 1); j.q(i, i + 1, i + 2, i + 3); } return { folhas: null, flores: j.geo() }; }
  };

  // ---------------------------------------------------------------- materiais: vento, sem lado preto, brilho molhado so de perto
  function folhagem(E, op) {
    const m = pronto(new THREE.MeshStandardMaterial({ map: op.map, alphaTest: op.corte || 0.42, side: THREE.DoubleSide, roughness: op.rug, metalness: 0, vertexColors: true })); if (op.rel) { m.normalMap = op.rel; m.normalScale.set(0.85, 0.85); }
    m.onBeforeCompile = sh => {
      sh.uniforms.uTempo = E.vento; const F = op.forca.toFixed(4), B = op.base.toFixed(2), T = (op.treme || 0.006).toFixed(4);
      sh.vertexShader = 'uniform float uTempo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
vec3 ip = vec3( instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2] );
#else
vec3 ip = vec3( modelMatrix[3][0], modelMatrix[3][1], modelMatrix[3][2] );
#endif
float hb = max( 0.0, position.y - ${B} ), rj = sin( uTempo * 1.7 + ip.x * 0.37 + ip.z * 0.23 + position.x * 0.8 ) + 0.5 * sin( uTempo * 3.1 + ip.z * 0.5 + position.z );
transformed.x += rj * ${F} * hb; transformed.z += rj * ${F} * hb * 0.55;
transformed += normal * sin( uTempo * 6.1 + position.x * 7.0 + position.z * 9.0 + position.y * 5.0 + ip.x ) * ${T};`);
      sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '')).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.97, smoothstep( 1.8, 10.0, length( vViewPosition ) ) );').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular = min( reflectedLight.directSpecular * mix( 0.60, 0.09, smoothstep( 0.8, 5.0, length( vViewPosition ) ) ), vec3( 0.055 ) );') // (contra a lua o brilho deixava a folha branca, como neve);
    };
    if (op.gente) m.defines.GENTE = op.gente; m.customProgramCacheKey = () => 'planta3_' + op.forca + '_' + op.base + '_' + (op.treme || 0); return m;
  }
  const MT = {};
  const matArvore = E => MT.a || (MT.a = (a => folhagem(E, { map: a.cor, rel: a.rel, rug: 0.62, forca: 0.012, base: 1, treme: 0.010 }))(atlas()));
  const matBaixa = E => MT.b || (MT.b = (a => folhagem(E, { map: a.cor, rel: a.rel, rug: 0.60, forca: 0.026, base: 0.1, treme: 0.004 }))(atlas()));
  const matFlor = E => MT.f || (MT.f = folhagem(E, { map: flores(), corte: 0.45, rug: 0.72, forca: 0.026, base: 0.1, treme: 0.003, gente: '0.9' }));
  const matCasca = (E, seca) => { const k = 'c' + !!seca; if (!MT[k]) { MT[k] = E.M({ map: E.tex.casca(), color: seca ? 0x7a7068 : 0xffffff, roughness: 0.92, vertexColors: true }); if (E.velha) E.velha(MT[k], 'casca'); } return MT[k]; };

  // ---------------------------------------------------------------- espalhar (instancias): mesma forma de chamar de antes
  const GEO = {}, ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  function monta(E) {
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), cor = new THREE.Color(), semente = s => { let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 99991; return h + 11; };
    const sombraAlfa = (im, mapa) => { im.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mapa, alphaTest: 0.42 }); im.customDistanceMaterial = new THREE.MeshDistanceMaterial({ map: mapa, alphaTest: 0.42 }); };
    const tons = (im, itens) => { const r = J.rng(itens.length * 17 + 3); itens.forEach((o, i) => { const v = 0.84 + r() * 0.30, a = (r() - 0.5) * 0.16; cor.setRGB(v * (1 + a), v, v * (1 - a * 0.7)); im.setColorAt(i, cor); }); };
    // MODO DESEMPENHO: a arvore de verdade (a mais simples) so de perto; daqui para la, uma foto dela em tres folhas cruzadas (a mesma ideia da floresta da torre)
    function arvoresLeves(grupo, lista) {
      const G = {}; lista.forEach(o => { const k = o.tipo + '|' + (o.var || 0); (G[k] = G[k] || []).push(o); }); const R = J.leve.renderer, FL = J.p2 && J.p2.floresta, ks = Object.keys(G), mods = [], mats = [], mapaC = E.tex.casca();
      for (const k of ks) { const [tipo, vr] = k.split('|'), kk = k + '|0', geo = GEO[kk] || (GEO[kk] = ESPECIES[tipo](J.rng(semente(tipo + vr)), 0)); let H = 1, W = 0.4; [geo.madeira, geo.folhas].forEach(g => { if (!g) return; const a = g.attributes.position; for (let i = 0; i < a.count; i++) { H = Math.max(H, a.getY(i)); W = Math.max(W, Math.hypot(a.getX(i), a.getZ(i))); } }); mods.push({ lod0: { mad: geo.madeira, fol: geo.folhas || null }, H, Rmax: W, geo, tipo }); mats.push({ casca: mapaC, folhas: atlas().cor }); }
      const chaveF = ks.join(); let ass = J.leve._fotos && J.leve._fotos[chaveF]; if (!ass && R && FL && FL.assar) try { ass = FL.assar(R, mods, mats, 0); (J.leve._fotos = J.leve._fotos || {})[chaveF] = ass; } catch (e) { console.warn('arvores', e); }
      const matF = ass && new THREE.MeshStandardMaterial({ map: ass.cor, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 1, metalness: 0 }); if (matF) { Object.assign(matF.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true }); }
      ks.forEach((k, m) => {
        const itens = G[k], md = mods[m], geo = md.geo, casca = new THREE.InstancedMesh(geo.madeira, matCasca(E, md.tipo === 'seca'), itens.length), folhas = geo.folhas ? new THREE.InstancedMesh(geo.folhas, matArvore(E), itens.length) : null, foto = ass ? new THREE.InstancedMesh(FL.geoImpostor(ass.itens[m], md.H), matF, itens.length) : null;
        itens.forEach((o, i) => { q.setFromAxisAngle(UP, o.ry || 0); m4.compose(V3(o.x, o.y || 0, o.z), q, V3(o.s || 1, o.s || 1, o.s || 1)); casca.setMatrixAt(i, m4); if (folhas) folhas.setMatrixAt(i, m4); if (foto) foto.setMatrixAt(i, m4); }); if (folhas) tons(folhas, itens); if (foto) tons(foto, itens);
        [casca, folhas, foto].forEach(im => { if (im) { im.name = 'arv_' + md.tipo; grupo.add(im); } }); const perto = foto ? 11 + Math.min(6, md.H * 0.4) : 70; J.leve.recorte([casca, folhas], { exato: true, alcance: perto }); if (foto) J.leve.recorte([foto], { exato: true, de: perto });
      });
    }
    // lista: [{ tipo, x, z, ry, s, var, longe }]  (longe = so cenario, fora da cerca: menos detalhe)
    function arvores(grupo, lista) {
      if (J.leve) { arvoresLeves(grupo, lista); return; } const G = {}, nv = forte() ? 2 : 1, sombra = E.nivel() >= 2; lista.forEach(o => { const d = Math.max(0, nv - (o.longe ? 1 : 0)), k = o.tipo + '|' + (o.var || 0) + '|' + d; (G[k] = G[k] || []).push(o); });
      for (const k in G) {
        const [tipo, vr, d] = k.split('|'), itens = G[k], geo = GEO[k] || (GEO[k] = ESPECIES[tipo](J.rng(semente(tipo + vr)), +d)), casca = new THREE.InstancedMesh(geo.madeira, matCasca(E, tipo === 'seca'), itens.length), folhas = geo.folhas ? new THREE.InstancedMesh(geo.folhas, matArvore(E), itens.length) : null;
        itens.forEach((o, i) => { q.setFromAxisAngle(UP, o.ry || 0); m4.compose(V3(o.x, o.y || 0, o.z), q, V3(o.s || 1, o.s || 1, o.s || 1)); casca.setMatrixAt(i, m4); if (folhas) folhas.setMatrixAt(i, m4); }); if (folhas) tons(folhas, itens);
        [casca, folhas].forEach(im => { if (!im) return; im.name = 'arv_' + tipo; im.frustumCulled = false; im.castShadow = sombra && d === '2'; im.receiveShadow = true; grupo.add(im); }); if (folhas && sombra) sombraAlfa(folhas, atlas().cor);
      }
    }
    function plantas(grupo, lista) { // [{ tipo, x, y, z, ry, s, sy }]
      const G = {}, d = forte() ? 2 : 0; lista.forEach(o => (G[o.tipo] = G[o.tipo] || []).push(o));
      for (const tipo in G) {
        const itens = G[tipo], k = 'pl_' + tipo + d, geo = GEO[k] || (GEO[k] = PLANTAS[tipo](J.rng(semente(tipo)), d));
        [[geo.folhas, 0], [geo.flores, 1]].forEach(([gg, f]) => { if (!gg) return; const im = new THREE.InstancedMesh(gg, f ? matFlor(E) : matBaixa(E), itens.length); itens.forEach((o, i) => { q.setFromAxisAngle(UP, o.ry || 0); m4.compose(V3(o.x, o.y || 0, o.z), q, V3(o.s || 1, (o.s || 1) * (o.sy || 1), o.s || 1)); im.setMatrixAt(i, m4); if (tipo === 'arbusto') { const m = m4.clone(); o.some = v => { im.setMatrixAt(i, v ? ZERO : m); im.instanceMatrix.needsUpdate = true; }; } }); tons(im, itens); im.name = 'pl_' + tipo; im.frustumCulled = false; im.receiveShadow = true; if (J.leve) { const rec = J.leve.recorte([im], { exato: true, alcance: tipo === 'arbusto' || tipo === 'sebe' ? 38 : 24 }); if (tipo === 'arbusto') itens.forEach((o, i) => { o.some = v => rec.esconde(i, !!v); }); } im.castShadow = E.nivel() >= 2 && tipo === 'arbusto'; if (im.castShadow) sombraAlfa(im, f ? flores() : atlas().cor); grupo.add(im); });
      }
    }
    // por dentro do arbusto: quem se esconde ve as folhas de pertinho em volta do rosto, com um buraco torto para espiar (o arbusto de fora some so para ele)
    let N = null;
    function ninho() {
      const r = J.rng(4711), j = new Malha(), n = forte() ? 230 : 130, nf = (p, np) => { if (np.dot(p) > 0) np.negate(); return np.addScaledVector(p, -0.6).normalize(); };
      for (let k = 0; k < n; k++) { const cy = 1 - 2 * (k + 0.5) / n, a = k * 2.39996, h = Math.sqrt(1 - cy * cy), d = V3(Math.cos(a) * h, cy, Math.sin(a) * h), f = Math.acos(lim(-d.z, -1, 1)), g = Math.atan2(d.y, d.x), buraco = 0.52 + 0.09 * Math.sin(g * 3 + 0.6) + 0.06 * Math.sin(g * 5); if (f < buraco) continue; const R = 0.36 + r() * 0.24, s = 0.17 + r() * 0.13, t = V3(r() - 0.5, r() - 0.5, r() - 0.5), dir = t.addScaledVector(d, -t.dot(d)).normalize(), p = d.clone().multiplyScalar(R).addScaledVector(dir, -s / 2), b = 0.20 + 0.62 * sv(1 - (f - buraco) / 0.75); lamina(j, p, dir, giroPara(dir, V3().crossVectors(dir, d).normalize()) + (r() - 0.5) * 0.7, s, s, 0.12, UV.D, nf, b * 0.8, b); }
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + r() * 0.5, R = 0.24 + r() * 0.08, p = V3(Math.cos(a) * R * 1.4, Math.sin(a) * R * 1.4 - 0.05, -0.42 - r() * 0.1), q = V3(Math.cos(a + 0.5) * R * 0.62, Math.sin(a + 0.5) * R * 0.62, -0.50 - r() * 0.1); ramo(j, [V3(p.x * 1.5, p.y * 1.5 - 0.1, -0.3), p, q], [0.005, 0.0035, 0.0012], 4, { uv: UV.M, som: 0.5 }); }
      const m = new THREE.Mesh(j.geo(), matBaixa(E)); m.frustumCulled = false; m.name = 'ninho'; return m;
    }
    function dentro(v, item, grupo, cam, yaw) { if (item.some) item.some(!!v); if (!v) { if (N && N.parent) N.parent.remove(N); return; } if (!N) N = ninho(); N.position.set(cam.x, cam.y, cam.z); N.rotation.y = yaw; grupo.add(N); }
    if (E.tex) E.tex.flores = flores; return { arvores, plantas, dentro };
  }
  return { monta, atlas, flores, folhagem, UV, ESPECIES, PLANTAS, _: { ramo, lamina, Malha, GEO, MT, tela, texAlfa } };
})();
