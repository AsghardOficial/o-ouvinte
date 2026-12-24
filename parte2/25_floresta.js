// parte2/floresta.js — a floresta de Kestrel Ridge feita como floresta de verdade:
//  * arvores modeladas: abetos (Douglas e picea azulada), pinheiros, amieiros de casca clara, arvores secas e
//    pinheirinhos. Tronco com raizes, casca com relevo (mapa de normais), galhos em andares, raminhos de agulhas;
//  * tres niveis de detalhe que trocam pela distancia da camera (e pelo zoom do binoculo): modelo completo perto,
//    galhos simplificados no meio e, longe, um "impostor" desenhado a partir do proprio modelo (cor + relevo);
//  * sombras das arvores perto da torre feitas por uma copia leve (so na passada de sombra);
//  * sub-bosque: samambaias, arbustos com frutinhas, capim, pinheirinhos, troncos caidos com musgo, tocos,
//    pedras com musgo e galhos secos no chao;
//  * chao com duas texturas (floresta e clareira), relevo, variacao grande e sombra das copas;
//  * morros e montanhas com relevo, mata, rocha e neve, e floresta ate o horizonte.
// Tudo instanciado, com o vento do clima balancando copas, raminhos, capim e samambaias.
(function (P) {
  const F = P.floresta = {};
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  const UP = V(0, 1, 0);
  let R = Math.random;
  const semear = s => { R = P.rng(s); };
  const sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const mix = (a, b, t) => a + (b - a) * t;
  const cl = P.clamp;

  // ================================================================ malha com cor (sombra embutida) e peso do vento
  // peso: x = tremor das pontas (metros), y = balanco do tronco (metros no topo)
  class Malha {
    constructor(balanco) { this.p = []; this.n = []; this.uv = []; this.c = []; this.w = []; this.i = []; this.bal = balanco || null; }
    get nv() { return this.p.length / 3; }
    v(p, n, u, v, c, tremor) { this.p.push(p.x, p.y, p.z); this.n.push(n.x, n.y, n.z); this.uv.push(u, v); this.c.push(c[0], c[1], c[2]); this.w.push(tremor || 0, this.bal ? this.bal(p.y) : 0); return this.nv - 1; }
    tri(a, b, c) { this.i.push(a, b, c); }
    get vazia() { return !this.i.length; }
    geo() {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('peso', new THREE.Float32BufferAttribute(this.w, 2));
      g.setIndex(this.nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
      g.computeBoundingSphere(); g.computeBoundingBox(); return g;
    }
  }
  const _e1 = V(), _e2 = V(), _d = V(), _q = V(), _n = V(), _c = V(), XX = V(1, 0, 0);
  // tubo (galho, tronco, raiz) de a ate b; o: { seg, v0, rep, c1, c2, f1, f2, escV, uMul }
  function tubo(m, a, b, r1, r2, o) {
    o = o || {}; const seg = o.seg || 6;
    _d.subVectors(b, a); const L = _d.length(); if (L < 1e-4) return o.v0 || 0; _d.divideScalar(L);
    _e1.crossVectors(_d, Math.abs(_d.y) < 0.95 ? UP : XX).normalize(); _e2.crossVectors(_d, _e1).normalize();
    const rep = o.rep || Math.max(1, Math.round(Math.PI * (r1 + r2) / 0.5)), escV = o.escV || 1.0, v0 = o.v0 || 0, base = m.nv;
    const c1 = o.c1 || [1, 1, 1], c2 = o.c2 || c1, k = (r1 - r2) / L;
    for (let j = 0; j < 2; j++) {
      const ctr = j ? b : a, r = j ? r2 : r1;
      for (let s = 0; s <= seg; s++) {
        const an = s / seg * Math.PI * 2;
        _n.copy(_e1).multiplyScalar(Math.cos(an)).addScaledVector(_e2, Math.sin(an));
        _q.copy(ctr).addScaledVector(_n, r); _c.copy(_n).addScaledVector(_d, k).normalize();
        m.v(_q, _c, s / seg * rep, v0 + j * L / escV, j ? c2 : c1, j ? (o.f2 || 0) : (o.f1 || 0));
      }
    }
    for (let s = 0; s < seg; s++) { const i0 = base + s, i1 = i0 + 1, i2 = base + seg + 1 + s, i3 = i2 + 1; m.tri(i0, i1, i3); m.tri(i0, i3, i2); }
    return v0 + L / escV;
  }
  // cartao de folhagem preso pela base: base -> ponta (dir), largura ao longo de lat. nf(p) da a normal "de copa"
  function cartao(m, base, dir, lat, comp, larg, uv, nf, cb, cp, fb, fp) {
    const hw = larg / 2, tip = V().copy(base).addScaledVector(dir, comp);
    const a = V().copy(base).addScaledVector(lat, -hw), d = V().copy(base).addScaledVector(lat, hw), b = V().copy(tip).addScaledVector(lat, -hw), c = V().copy(tip).addScaledVector(lat, hw);
    const i0 = m.v(a, nf(a), uv[0], uv[1], cb, fb), i1 = m.v(b, nf(b), uv[2], uv[1], cp, fp), i2 = m.v(c, nf(c), uv[2], uv[3], cp, fp), i3 = m.v(d, nf(d), uv[0], uv[3], cb, fb);
    m.tri(i0, i1, i2); m.tri(i0, i2, i3);
  }
  const latDe = (dir, rol) => { const l = V().crossVectors(UP, dir); if (l.lengthSq() < 1e-6) l.set(1, 0, 0); l.normalize(); if (rol) l.applyAxisAngle(dir, rol); return l; };
  const tinta = (c, k) => [c[0] * k[0], c[1] * k[1], c[2] * k[2]];

  // ================================================================ texturas desenhadas
  const rgb = (r, g, b, a) => a === undefined ? `rgb(${r | 0},${g | 0},${b | 0})` : `rgba(${r | 0},${g | 0},${b | 0},${a})`;
  const tela = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function texDe(c, srgb, rep) { const t = new THREE.CanvasTexture(c); t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.wrapS = t.wrapT = rep ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; t.anisotropy = 8; return t; }
  // mapa de normais a partir de um mapa de altura (canal vermelho)
  function normalDe(c, forca, rep) {
    const w = c.width, h = c.height, src = c.getContext('2d').getImageData(0, 0, w, h).data, out = tela(w, h), g = out.getContext('2d'), im = g.createImageData(w, h), d = im.data;
    const H = (x, y) => { if (rep) { x = (x + w) % w; y = (y + h) % h; } else { x = Math.max(0, Math.min(w - 1, x)); y = Math.max(0, Math.min(h - 1, y)); } return src[(y * w + x) * 4] / 255; };
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      let nx = -(H(x + 1, y) - H(x - 1, y)) * forca, ny = (H(x, y + 1) - H(x, y - 1)) * forca, nz = 1; const l = Math.hypot(nx, ny, nz);
      const j = (y * w + x) * 4; d[j] = (nx / l * 0.5 + 0.5) * 255; d[j + 1] = (ny / l * 0.5 + 0.5) * 255; d[j + 2] = (nz / l * 0.5 + 0.5) * 255; d[j + 3] = 255;
    }
    g.putImageData(im, 0, 0); return out;
  }
  // ruido periodico (a textura emenda sem costura)
  function ruidoP(seed) {
    const r = P.rng(seed), T = new Float32Array(65536); for (let i = 0; i < T.length; i++) T[i] = r();
    return (x, y, px, py) => {
      const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
      const X0 = ((xi % px) + px) % px, X1 = (X0 + 1) % px, Y0 = ((yi % py) + py) % py, Y1 = (Y0 + 1) % py;
      const a = T[Y0 * 256 + X0], b = T[Y0 * 256 + X1], c = T[Y1 * 256 + X0], d = T[Y1 * 256 + X1];
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
  }
  function fbmP(n, x, y, fx, fy, oit) { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < oit; i++) { s += a * n(x * fx * f, y * fy * f, fx * f, fy * f); t += a; a *= 0.5; f *= 2; } return s / t; }
  // casca por pixel: fn(u, v) -> [r, g, b, altura]
  function cascaPixel(w, h, fn, forca) {
    const cc = tela(w, h), ch = tela(w, h), gc = cc.getContext('2d'), gh = ch.getContext('2d'), ic = gc.createImageData(w, h), ih = gh.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const o = fn(x / w, y / h), j = (y * w + x) * 4, gr = (R() - 0.5) * 9;
      ic.data[j] = o[0] + gr; ic.data[j + 1] = o[1] + gr; ic.data[j + 2] = o[2] + gr; ic.data[j + 3] = 255;
      ih.data[j] = ih.data[j + 1] = ih.data[j + 2] = cl(o[3], 0, 1) * 255; ih.data[j + 3] = 255;
    }
    gc.putImageData(ic, 0, 0); gh.putImageData(ih, 0, 0);
    return { map: texDe(cc, true, true), normalMap: texDe(normalDe(ch, forca, true), false, true) };
  }
  const CASCA = {
    // abeto de Douglas: cristas grossas na vertical, fendas fundas, liquen claro nas cristas
    abeto: q => { const n = ruidoP(11), n2 = ruidoP(12); return cascaPixel(q, q * 2, (u, v) => {
      const wp = (fbmP(n2, u, v, 3, 2, 3) - 0.5) * 0.08;
      let r = fbmP(n, u + wp, v, 10, 1, 4); r = Math.pow(1 - Math.abs(r * 2 - 1), 2.0);
      const r2 = Math.pow(1 - Math.abs(fbmP(n2, u + wp * 2 + 0.3, v, 24, 2, 3) * 2 - 1), 3) * 0.3;
      const rach = sm(0.66, 0.72, fbmP(n, u + 0.31, v, 30, 6, 2)) * 0.5, fib = fbmP(n2, u, v, 64, 5, 2);
      const hh = cl(r * 0.84 + r2 - rach * r * 0.6 + (fib - 0.5) * 0.16 + 0.04, 0, 1);
      const lq = sm(0.74, 0.84, fbmP(n2, u + 0.5, v + 0.5, 12, 8, 2)) * sm(0.55, 0.85, hh) * 0.45, ver = fbmP(n2, u + 0.2, v, 3, 2, 2) - 0.5;
      const c0 = mix(22, 108, hh) + ver * 22, c1 = mix(16, 82, hh) + ver * 12, c2 = mix(12, 64, hh) + ver * 6;
      return [mix(c0, 122, lq), mix(c1, 126, lq), mix(c2, 102, lq), hh];
    }, 3.4); },
    // pinheiro: placas alaranjadas separadas por fendas escuras (voronoi periodico)
    pinheiro: q => { const w = q, h = q * 2, gx = 6, gy = 5, pts = [], n = ruidoP(21), n2 = ruidoP(23), rr = P.rng(22);
      for (let j = 0; j < gy; j++) for (let i = 0; i < gx; i++) pts.push([(i + 0.15 + rr() * 0.7) / gx, (j + 0.15 + rr() * 0.7) / gy, rr(), rr()]);
      return cascaPixel(w, h, (u0, v0) => {
        const u = u0 + (fbmP(n2, u0, v0, 5, 5, 2) - 0.5) * 0.07, v = v0 + (fbmP(n2, u0 + 0.5, v0, 5, 5, 2) - 0.5) * 0.06;
        let d1 = 9, d2 = 9, id = 0, id2 = 0; const ci = Math.floor(u * gx), cj = Math.floor(v * gy);
        for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
          const ii = ((ci + di) % gx + gx) % gx, jj = ((cj + dj) % gy + gy) % gy, p = pts[jj * gx + ii];
          const dx = u - (p[0] + Math.floor((ci + di) / gx)), dy = (v - (p[1] + Math.floor((cj + dj) / gy))) * 0.8, dd = dx * dx + dy * dy;
          if (dd < d1) { d2 = d1; d1 = dd; id = p[2]; id2 = p[3]; } else if (dd < d2) d2 = dd;
        }
        const fw = fbmP(n2, u0 + 0.7, v0, 8, 10, 2), borda = Math.sqrt(d2) - Math.sqrt(d1), placa = sm(0.002 + fw * 0.008, 0.014 + fw * 0.02, borda), beira = sm(0.0, 0.07, borda);
        const esc = fbmP(n, u0, v0, 16, 44, 3), camada = sm(0.42, 0.58, fbmP(n, u0 + 0.3, v0, 8, 18, 2)), cinza = id2 < 0.22 ? 0.6 : id2 < 0.4 ? 0.25 : 0;
        const hh = placa * (0.55 + 0.22 * camada + 0.2 * esc + 0.08 * beira);
        const k = (0.7 + 0.3 * beira) * (0.86 + 0.14 * camada);
        const pr = mix(122 + id * 38, 112, cinza) * k - esc * 26, pg = mix(78 + id * 22, 98, cinza) * k - esc * 16, pb = mix(52 + id * 12, 84, cinza) * k - esc * 8;
        return [mix(40, pr, placa), mix(29, pg, placa), mix(22, pb, placa), hh];
      }, 3.8); },
    // arvore seca: madeira cinza, lisa, com rachaduras compridas
    seca: q => { const n = ruidoP(31), n2 = ruidoP(32); return cascaPixel(q, q * 2, (u, v) => {
      const fibra = fbmP(n, u, v, 24, 2, 3), rach = sm(0.7, 0.76, fbmP(n2, u, v, 10, 3, 3)), hh = 0.6 + fibra * 0.35 - rach * 0.55;
      const t = 0.8 + fibra * 0.3 - rach * 0.4, m = sm(0.55, 0.8, fbmP(n2, u + 0.4, v, 3, 4, 2));
      return [mix(128, 70, m) * t, mix(122, 66, m) * t, mix(112, 58, m) * t, hh];
    }, 2.6); },
    // amieiro: casca lisa cinza-clara com manchas brancas de liquen e lenticelas
    amieiro: q => { const n = ruidoP(41), n2 = ruidoP(42); return cascaPixel(q, q * 2, (u, v) => {
      const b = fbmP(n, u, v, 4, 6, 4), lq = sm(0.55, 0.66, fbmP(n2, u, v, 6, 8, 3)), len = sm(0.82, 0.86, fbmP(n, u * 0.5, v, 3, 60, 1));
      const hh = 0.5 + b * 0.2 + lq * 0.15 - len * 0.3;
      return [mix(mix(118, 150, b), 205, lq) - len * 60, mix(mix(116, 146, b), 205, lq) - len * 60, mix(mix(106, 132, b), 196, lq) - len * 56, hh];
    }, 2.2); }
  };
  // aneis do tronco cortado (topo dos tocos e pontas dos troncos caidos)
  function texAneis() {
    const c = tela(256, 256), g = c.getContext('2d');
    g.fillStyle = '#9a7a52'; g.fillRect(0, 0, 256, 256);
    for (let r = 120; r > 2; r -= 2.5 + R() * 3) { g.strokeStyle = rgb(92 + R() * 20, 64 + R() * 14, 38, 0.55); g.lineWidth = 1 + R() * 1.4; g.beginPath(); g.ellipse(128 + R() * 2, 128 + R() * 2, r, r * (0.96 + R() * 0.06), 0, 0, 7); g.stroke(); }
    for (let k = 0; k < 7; k++) { g.strokeStyle = 'rgba(40,24,12,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(128, 128); const a = R() * 6.28; g.lineTo(128 + Math.cos(a) * (60 + R() * 60), 128 + Math.sin(a) * (60 + R() * 60)); g.stroke(); }
    const gr = g.createRadialGradient(128, 128, 90, 128, 128, 128); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(46,30,18,.95)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
    return texDe(c, true, false);
  }
  // pedra: granito cinza com liquens claros e manchas escuras de umidade
  function texPedra(q) { const n = ruidoP(51), n2 = ruidoP(52); return cascaPixel(q, q, (u, v) => {
    const b = fbmP(n, u, v, 6, 6, 5), gr = fbmP(n2, u, v, 40, 40, 2), lq = sm(0.66, 0.74, fbmP(n2, u + 0.3, v, 8, 8, 3)), um = sm(0.5, 0.8, fbmP(n, u, v + 0.4, 3, 3, 2));
    const t = (0.75 + b * 0.45 + gr * 0.2) * (1 - um * 0.35); const hh = b * 0.8 + gr * 0.25;
    return [mix(92 * t, 150, lq * 0.8), mix(90 * t, 150, lq * 0.75), mix(86 * t, 128, lq * 0.8), hh];
  }, 3.0); }

  // ---------------- chao da floresta (agulhas, galhinhos, pinhas, folhas de amieiro, musgo, pedrinhas) + relevo
  function emVolta(w, h, x, y, m, f) { for (const dx of [-w, 0, w]) { const X = x + dx; if (X < -m || X > w + m) continue; for (const dy of [-h, 0, h]) { const Y = y + dy; if (Y >= -m && Y <= h + m) f(X, Y); } } }
  function mancha(g, x, y, r, cor) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  function graoCor(g, S, f) { const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (R() - 0.5) * f; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); }
  function galhinho(g, gh, x, y, a, L, lw, cor) {
    const passo = (px, py, a, L, lw, nv) => {
      let cx = px, cy = py; g.strokeStyle = cor; g.lineWidth = lw; gh.strokeStyle = '#eee'; gh.lineWidth = lw;
      g.beginPath(); gh.beginPath(); g.moveTo(cx, cy); gh.moveTo(cx, cy);
      const n = 5, pts = [];
      for (let i = 0; i < n; i++) { a += (R() - 0.5) * 0.5; cx += Math.cos(a) * L / n; cy += Math.sin(a) * L / n; g.lineTo(cx, cy); gh.lineTo(cx, cy); pts.push([cx, cy, a]); }
      g.stroke(); gh.stroke();
      if (nv < 2) pts.forEach(([qx, qy, qa], i) => { if (R() < 0.35 && i < n - 1) passo(qx, qy, qa + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5), L * 0.4, lw * 0.6, nv + 1); });
    };
    passo(x, y, a, L, lw, 0);
  }
  function texChaoFloresta(S) {
    const c = tela(S, S), hc = tela(S, S), g = c.getContext('2d'), gh = hc.getContext('2d'), k = S / 1024, w = 1024, h = 1024;
    g.scale(k, k); gh.scale(k, k); g.lineCap = gh.lineCap = 'round';
    g.fillStyle = '#3c3122'; g.fillRect(0, 0, w, h); gh.fillStyle = '#606060'; gh.fillRect(0, 0, w, h);
    for (let i = 0; i < 110; i++) {
      const x = R() * w, y = R() * h, r = 40 + R() * 150, t = R();
      const cor = t < 0.38 ? 'rgba(20,15,9,.5)' : t < 0.75 ? 'rgba(112,82,48,.32)' : 'rgba(46,60,24,.42)', ca = t < 0.38 ? 'rgba(0,0,0,.3)' : 'rgba(255,255,255,.1)';
      emVolta(w, h, x, y, r, (X, Y) => { mancha(g, X, Y, r, cor); mancha(gh, X, Y, r, ca); });
    }
    // musgo em almofadas
    for (let i = 0; i < 30; i++) {
      const cx = R() * w, cy = R() * h, r = 16 + R() * 48;
      for (let j = 0; j < 300; j++) { const a = R() * 6.283, d = Math.pow(R(), 0.6) * r, x = cx + Math.cos(a) * d, y = cy + Math.sin(a) * d, v = R(); emVolta(w, h, x, y, 4, (X, Y) => { g.fillStyle = rgb(38 + v * 46, 60 + v * 54, 18 + v * 18, 0.9); g.fillRect(X, Y, 2.4, 2.4); const hv = 150 + v * 90 - d / r * 60; gh.fillStyle = rgb(hv, hv, hv); gh.fillRect(X, Y, 2.4, 2.4); }); }
    }
    // folhas secas de amieiro
    for (let i = 0; i < 34; i++) {
      const x = R() * w, y = R() * h, a = R() * 6.28, L = 8 + R() * 7, v = R();
      emVolta(w, h, x, y, 24, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); g.fillStyle = v < 0.5 ? rgb(96 + v * 40, 70 + v * 20, 40, 0.8) : rgb(78, 60, 38, 0.8); g.beginPath(); g.ellipse(0, 0, L, L * 0.62, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,26,12,.5)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(-L, 0); g.lineTo(L, 0); g.stroke(); g.restore();
        gh.save(); gh.translate(X, Y); gh.rotate(a); gh.fillStyle = '#b0b0b0'; gh.beginPath(); gh.ellipse(0, 0, L, L * 0.62, 0, 0, 7); gh.fill(); gh.restore(); });
    }
    // agulhas
    for (let i = 0; i < 17000; i++) {
      const x = R() * w, y = R() * h, a = R() * 6.283, l = 5 + R() * 12, v = R(), cs = Math.cos(a) * l, sn = Math.sin(a) * l;
      g.strokeStyle = v < 0.5 ? rgb(116 + R() * 34, 76 + R() * 22, 38 + R() * 14, 0.9) : v < 0.78 ? rgb(70 + R() * 24, 52, 30, 0.9) : v < 0.93 ? rgb(146 + R() * 30, 122 + R() * 20, 84, 0.85) : rgb(66, 80, 38, 0.85);
      const lw = 1 + R() * 0.8, hv = 130 + R() * 100; g.lineWidth = gh.lineWidth = lw; gh.strokeStyle = rgb(hv, hv, hv);
      emVolta(w, h, x, y, 18, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + cs, Y + sn); g.stroke(); gh.beginPath(); gh.moveTo(X, Y); gh.lineTo(X + cs, Y + sn); gh.stroke(); });
    }
    // galhinhos
    for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h, a = R() * 6.28, L = 30 + R() * 90, v = R(); emVolta(w, h, x, y, 110, (X, Y) => galhinho(g, gh, X, Y, a, L, 1.6 + R() * 2.6, rgb(70 + v * 50, 54 + v * 34, 36 + v * 20))); }
    // pinhas
    for (let i = 0; i < 26; i++) {
      const x = R() * w, y = R() * h, a = R() * 6.28, L = 9 + R() * 6;
      emVolta(w, h, x, y, 20, (X, Y) => { g.save(); g.translate(X, Y); g.rotate(a); gh.save(); gh.translate(X, Y); gh.rotate(a);
        for (let s = -3; s <= 3; s++) for (let lado = -1; lado <= 1; lado += 2) { g.fillStyle = rgb(96 + R() * 30, 62 + R() * 16, 34); g.beginPath(); g.ellipse(s * L * 0.26, lado * 3, 3.2, 2.4, 0, 0, 7); g.fill(); gh.fillStyle = '#fff'; gh.beginPath(); gh.ellipse(s * L * 0.26, lado * 3, 3.2, 2.4, 0, 0, 7); gh.fill(); }
        g.restore(); gh.restore(); });
    }
    // pedrinhas
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 2 + R() * 6, v = 80 + R() * 60; emVolta(w, h, x, y, 8, (X, Y) => { g.fillStyle = rgb(v, v * 0.97, v * 0.9); g.beginPath(); g.ellipse(X, Y, r, r * 0.75, R() * 3, 0, 7); g.fill(); gh.fillStyle = '#f0f0f0'; gh.beginPath(); gh.ellipse(X, Y, r, r * 0.75, 0, 0, 7); gh.fill(); }); }
    g.setTransform(1, 0, 0, 1, 0, 0); graoCor(g, S, 14);
    return { map: texDe(c, true, true), normal: texDe(normalDe(hc, 2.6, true), false, true) };
  }
  // ---------------- chao da clareira: terra batida clara, pedrisco, capim seco e algumas agulhas
  function texChaoClareira(S) {
    const c = tela(S, S), hc = tela(S, S), g = c.getContext('2d'), gh = hc.getContext('2d'), k = S / 1024, w = 1024, h = 1024;
    g.scale(k, k); gh.scale(k, k); g.lineCap = gh.lineCap = 'round';
    g.fillStyle = '#7d6b51'; g.fillRect(0, 0, w, h); gh.fillStyle = '#707070'; gh.fillRect(0, 0, w, h);
    for (let i = 0; i < 90; i++) { const x = R() * w, y = R() * h, r = 40 + R() * 140, t = R(), cor = t < 0.45 ? 'rgba(70,56,38,.4)' : t < 0.8 ? 'rgba(150,132,100,.3)' : 'rgba(90,96,52,.32)'; emVolta(w, h, x, y, r, (X, Y) => { mancha(g, X, Y, r, cor); mancha(gh, X, Y, r, t < 0.45 ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.08)'); }); }
    for (let i = 0; i < 5200; i++) { const x = R() * w, y = R() * h, r = 0.8 + Math.pow(R(), 3) * 5, v = 70 + R() * 90, t = R(); emVolta(w, h, x, y, 8, (X, Y) => { g.fillStyle = t < 0.7 ? rgb(v, v * 0.95, v * 0.86) : rgb(v * 1.1, v * 0.9, v * 0.66); g.beginPath(); g.ellipse(X, Y, r, r * (0.6 + R() * 0.4), R() * 3, 0, 7); g.fill(); gh.fillStyle = rgb(170 + r * 16, 170 + r * 16, 170 + r * 16); gh.beginPath(); gh.ellipse(X, Y, r, r * 0.8, 0, 0, 7); gh.fill(); }); }
    for (let i = 0; i < 3200; i++) {
      const x = R() * w, y = R() * h, a = R() * 6.28, l = 8 + R() * 20, v = R(), cs = Math.cos(a) * l, sn = Math.sin(a) * l, cv = Math.cos(a + 0.5) * l * 0.3, sv = Math.sin(a + 0.5) * l * 0.3;
      g.strokeStyle = v < 0.7 ? rgb(150 + R() * 50, 132 + R() * 40, 84 + R() * 20, 0.85) : v < 0.9 ? rgb(92, 108, 50, 0.8) : rgb(120, 84, 44, 0.8); g.lineWidth = gh.lineWidth = 1 + R(); gh.strokeStyle = '#d8d8d8';
      emVolta(w, h, x, y, 30, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + cv, Y + sv, X + cs, Y + sn); g.stroke(); gh.beginPath(); gh.moveTo(X, Y); gh.quadraticCurveTo(X + cv, Y + sv, X + cs, Y + sn); gh.stroke(); });
    }
    for (let i = 0; i < 1600; i++) { const x = R() * w, y = R() * h, a = R() * 6.283, l = 5 + R() * 10, cs = Math.cos(a) * l, sn = Math.sin(a) * l; g.strokeStyle = rgb(110 + R() * 30, 74 + R() * 20, 38, 0.8); g.lineWidth = 1; emVolta(w, h, x, y, 16, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + cs, Y + sn); g.stroke(); }); }
    g.setTransform(1, 0, 0, 1, 0, 0); graoCor(g, S, 16);
    return { map: texDe(c, true, true), normal: texDe(normalDe(hc, 2.0, true), false, true) };
  }

  // ---------------- chao de capim: capim baixo verde e seco, terra aparecendo
  function texChaoGrama(S) {
    const c = tela(S, S), hc = tela(S, S), g = c.getContext('2d'), gh = hc.getContext('2d'), k = S / 1024, w = 1024, h = 1024;
    g.scale(k, k); gh.scale(k, k); g.lineCap = gh.lineCap = 'round';
    g.fillStyle = '#4c5230'; g.fillRect(0, 0, w, h); gh.fillStyle = '#5a5a5a'; gh.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) { const x = R() * w, y = R() * h, r = 50 + R() * 160, t = R(), cor = t < 0.35 ? 'rgba(140,128,78,.34)' : t < 0.7 ? 'rgba(36,58,22,.38)' : 'rgba(92,74,48,.3)'; emVolta(w, h, x, y, r, (X, Y) => mancha(g, X, Y, r, cor)); }
    for (let i = 0; i < 30000; i++) {
      const x = R() * w, y = R() * h, a = R() * 6.283, l = 5 + R() * 13, v = R(), cs = Math.cos(a) * l, sn = Math.sin(a) * l;
      g.strokeStyle = v < 0.55 ? rgb(56 + R() * 50, 84 + R() * 50, 28 + R() * 24, 0.9) : v < 0.85 ? rgb(146 + R() * 40, 132 + R() * 34, 80 + R() * 26, 0.85) : rgb(36, 48, 22, 0.8);
      const hv = 120 + R() * 120; g.lineWidth = gh.lineWidth = 1 + R() * 1.4; gh.strokeStyle = rgb(hv, hv, hv);
      emVolta(w, h, x, y, 20, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + cs, Y + sn); g.stroke(); gh.beginPath(); gh.moveTo(X, Y); gh.lineTo(X + cs, Y + sn); gh.stroke(); });
    }
    g.setTransform(1, 0, 0, 1, 0, 0); graoCor(g, S, 12);
    return { map: texDe(c, true, true), normal: texDe(normalDe(hc, 2.2, true), false, true) };
  }

  // ---------------- atlas de folhagem (agulhas, samambaia, capim, arbusto, folhas de amieiro) com transparencia
  const REG = { A: [0, 0, 512, 256], B: [512, 0, 512, 256], C: [0, 256, 512, 256], D: [512, 256, 256, 256], E: [768, 256, 256, 256], F: [0, 512, 512, 256], G: [512, 512, 512, 256], H: [0, 768, 512, 256], I: [512, 768, 256, 256], K: [768, 768, 256, 256] };
  const UV = {}; for (const k in REG) { const r = REG[k], m = 1 / 1024, e = 1.5 * m; UV[k] = [r[0] * m + e, 1 - (r[1] + r[3]) * m + e, (r[0] + r[2]) * m - e, 1 - r[1] * m - e]; }
  function agulhas(g, x0, y0, ang, comp, nl, passo, corF, abre) {
    const ca = Math.cos(ang), sa = Math.sin(ang);
    for (let s = 0; s < comp; s += passo) {
      const t = s / comp, px = x0 + ca * s, py = y0 + sa * s;
      for (let lado = -1; lado <= 1; lado += 2) {
        const a = ang + lado * ((abre || 1.05) + R() * 0.4 - t * 0.25), L = nl * (0.75 + R() * 0.5) * (t > 0.85 ? 1 - (t - 0.85) * 3.2 : 1);
        g.strokeStyle = corF(t, R()); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(a) * L, py + Math.sin(a) * L); g.stroke();
      }
    }
  }
  // raminho achatado de abeto: eixo, raminhos laterais alternados e agulhas dos dois lados
  function raminho(g, x, y, ang, comp, larg, nl, corF, corTw, esp, massa) {
    const pts = [], n = 14; let a = ang, px = x, py = y;
    for (let i = 0; i <= n; i++) { pts.push([px, py, a]); a += (R() - 0.5) * 0.08; px += Math.cos(a) * comp / n; py += Math.sin(a) * comp / n; }
    const lados = [];
    for (let i = 1; i < n; i++) { const t = i / n, [qx, qy, qa] = pts[i]; for (let lado = -1; lado <= 1; lado += 2) { if (R() < 0.1) continue; lados.push([qx, qy, qa + lado * (0.62 + R() * 0.4), larg * (1 - t * 0.72) * (0.72 + R() * 0.45) * (t < 0.12 ? 0.55 : 1), t]); } }
    if (massa) { // miolo escuro: as agulhas de tras que fazem o raminho parecer cheio
      g.strokeStyle = 'rgb(20,34,18)'; lados.forEach(([qx, qy, sa, sl, t]) => { g.lineWidth = Math.max(3, sl * 0.38 * massa); g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + Math.cos(sa) * sl * 0.72, qy + Math.sin(sa) * sl * 0.72); g.stroke(); });
      g.lineWidth = larg * 0.3 * massa; g.beginPath(); pts.forEach((p, i) => { if (i > n - 2) return; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); g.stroke();
    }
    g.strokeStyle = corTw; g.lineWidth = 2.4 * (esp || 1); g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    g.lineWidth = 1.3 * (esp || 1); lados.forEach(([qx, qy, sa, sl]) => { g.beginPath(); g.moveTo(qx, qy); g.lineTo(qx + Math.cos(sa) * sl, qy + Math.sin(sa) * sl); g.stroke(); });
    g.lineWidth = 1.5 * (esp || 1);
    lados.forEach(([qx, qy, sa, sl, t]) => agulhas(g, qx, qy, sa, sl, nl * (1 - t * 0.3), massa ? 1.9 : 2.5, (tt, r) => corF(Math.min(1, t * 0.75 + tt * 0.45), r)));
    for (let i = 0; i < n; i++) { const [qx, qy, qa] = pts[i]; agulhas(g, qx, qy, qa, comp / n + 1, nl * 1.05, 2.8, (tt, r) => corF(i / n, r)); }
  }
  const corAbeto = (t, r) => { if (t > 0.78 && r < 0.6) return rgb(92 + r * 40, 128 + r * 36, 52 + r * 16); const k = 0.74 + r * 0.52; return rgb((32 + t * 26) * k, (64 + t * 38) * k, (30 + t * 12) * k); };
  const corPicea = (t, r) => { if (t > 0.8 && r < 0.45) return rgb(92 + r * 30, 130 + r * 30, 104 + r * 20); const k = 0.74 + r * 0.52; return rgb((34 + t * 20) * k, (70 + t * 32) * k, (58 + t * 22) * k); };
  const corPinho = (t, r) => { const k = 0.75 + r * 0.45; return rgb((46 + t * 26) * k, (70 + t * 30) * k, (28 + t * 6) * k); };
  function folha(g, x, y, a, L, Lr, cor, serra) {
    g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); g.moveTo(0, 0);
    if (serra) { const n = 10; for (let i = 1; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * Lr * (i % 2 ? 1 : 0.86); g.lineTo(L * t, -w); } for (let i = n; i >= 0; i--) { const t = i / n, w = Math.sin(Math.PI * Math.pow(t, 0.8)) * Lr * (i % 2 ? 1 : 0.86); g.lineTo(L * t, w); } }
    else { g.bezierCurveTo(L * 0.3, -Lr, L * 0.75, -Lr * 0.9, L, 0); g.bezierCurveTo(L * 0.75, Lr * 0.9, L * 0.3, Lr, 0, 0); }
    g.fill(); g.strokeStyle = 'rgba(210,230,160,.28)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(L * 0.92, 0); g.stroke();
    if (serra) { g.strokeStyle = 'rgba(20,40,10,.3)'; for (let i = 1; i < 6; i++) { const t = i / 6; g.beginPath(); g.moveTo(L * t * 0.9, 0); g.lineTo(L * (t * 0.9 + 0.1), -Lr * 0.7 * Math.sin(Math.PI * t)); g.moveTo(L * t * 0.9, 0); g.lineTo(L * (t * 0.9 + 0.1), Lr * 0.7 * Math.sin(Math.PI * t)); g.stroke(); } }
    g.restore();
  }
  function texFolhagem(S) {
    const c = tela(S, S), g = c.getContext('2d'), k = S / 1024; g.scale(k, k); g.lineCap = 'round'; g.clearRect(0, 0, 1024, 1024);
    const clip = (r, f) => { g.save(); g.beginPath(); g.rect(r[0], r[1], r[2], r[3]); g.clip(); f(r[0], r[1]); g.restore(); };
    // A: raminho de abeto de Douglas
    clip(REG.A, (x, y) => raminho(g, x + 6, y + 128, -0.02, 492, 116, 16, corAbeto, '#4a3424', 1.25, 1));
    // B: raminho de picea (azulado, mais cheio)
    clip(REG.B, (x, y) => raminho(g, x + 6, y + 128, 0.03, 492, 118, 15, corPicea, '#54402c', 1.3, 1));
    // C: galho de pinheiro com tufos de agulhas compridas
    clip(REG.C, (x, y) => {
      let px = x + 6, py = y + 136, a = -0.03; const pts = [];
      for (let i = 0; i <= 20; i++) { pts.push([px, py, a]); a += (R() - 0.5) * 0.06; px += Math.cos(a) * 23; py += Math.sin(a) * 23; }
      g.strokeStyle = '#5a3c26'; pts.forEach((p, i) => { if (!i) return; g.lineWidth = 5 - i * 0.18; g.beginPath(); g.moveTo(pts[i - 1][0], pts[i - 1][1]); g.lineTo(p[0], p[1]); g.stroke(); });
      g.lineWidth = 1.6;
      pts.forEach(([qx, qy, qa], i) => { if (i < 4) return; const t = i / 20, nB = 7 + (t * 6 | 0); for (let b = 0; b < nB; b++) { const lado = b % 2 ? 1 : -1, aa = qa + lado * (0.35 + R() * 1.0), L = (46 + R() * 34) * (0.8 + t * 0.3); g.strokeStyle = corPinho(t, R()); g.beginPath(); g.moveTo(qx, qy); g.quadraticCurveTo(qx + Math.cos(aa) * L * 0.5, qy + Math.sin(aa) * L * 0.5 - 4, qx + Math.cos(aa) * L, qy + Math.sin(aa) * L); g.stroke(); } });
      const [tx, ty, ta] = pts[20]; for (let b = 0; b < 70; b++) { const aa = ta + (R() - 0.5) * 2.6, L = 52 + R() * 40; g.strokeStyle = corPinho(1, R()); g.beginPath(); g.moveTo(tx - 10, ty); g.lineTo(tx - 10 + Math.cos(aa) * L, ty + Math.sin(aa) * L); g.stroke(); }
    });
    // D: tufo radial de pinheiro (ponta do galho vista de frente)
    clip(REG.D, (x, y) => { const cx = x + 128, cy = y + 142; g.lineWidth = 1.6; for (let b = 0; b < 300; b++) { const aa = -Math.PI / 2 + (R() - 0.5) * (R() < 0.75 ? 3.4 : 6.2), L = 44 + R() * 66; g.strokeStyle = corPinho(0.4 + R() * 0.6, R()); const ex = cx + Math.cos(aa) * L, ey = cy + Math.sin(aa) * L; g.beginPath(); g.moveTo(cx + (R() - 0.5) * 10, cy + (R() - 0.5) * 10); g.quadraticCurveTo(cx + Math.cos(aa) * L * 0.5, cy + Math.sin(aa) * L * 0.5 - 6, ex, ey); g.stroke(); } g.fillStyle = '#4a3220'; g.beginPath(); g.arc(cx, cy + 6, 6, 0, 7); g.fill(); });
    // E: galhinho seco com poucas agulhas marrons
    clip(REG.E, (x, y) => { const ramo = (px, py, a, L, lw, nv) => { let cx = px, cy = py; g.strokeStyle = '#6a5848'; g.lineWidth = lw; g.beginPath(); g.moveTo(cx, cy); const pts = []; for (let i = 0; i < 6; i++) { a += (R() - 0.5) * 0.35; cx += Math.cos(a) * L / 6; cy += Math.sin(a) * L / 6; g.lineTo(cx, cy); pts.push([cx, cy, a]); } g.stroke(); pts.forEach(([qx, qy, qa]) => { if (nv < 2 && R() < 0.5) ramo(qx, qy, qa + (R() < 0.5 ? -1 : 1) * (0.6 + R() * 0.4), L * 0.45, lw * 0.6, nv + 1); if (R() < 0.45) agulhas(g, qx, qy, qa, 8, 9, 3, () => rgb(120 + R() * 40, 84 + R() * 24, 46, 0.95)); }); }; g.lineWidth = 1.3; ramo(x + 6, y + 140, -0.12, 236, 3.2, 0); });
    // F: fronde de samambaia (ponta para a direita)
    clip(REG.F, (x, y) => {
      const n = 34; let px = x + 6, py = y + 136, a = -0.06; const pts = [];
      for (let i = 0; i <= n; i++) { pts.push([px, py, a]); a += 0.004 + (R() - 0.5) * 0.02; px += Math.cos(a) * 14.5; py += Math.sin(a) * 14.5; }
      for (let i = 2; i < n; i++) { const [qx, qy, qa] = pts[i], t = i / n, L = 104 * Math.pow(Math.sin(Math.PI * (t * 0.9 + 0.06)), 0.75) * (1 - t * 0.35); for (let lado = -1; lado <= 1; lado += 2) { const v = R(); folha(g, qx, qy, qa + lado * (1.1 - t * 0.25), L * (0.88 + R() * 0.2), 4 + L * 0.035, rgb(26 + v * 22 + t * 12, 58 + v * 30 + t * 8, 18 + v * 10), true); } }
      g.strokeStyle = '#3e5a22'; g.lineWidth = 2.4; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke();
    });
    // G: galho inteiro de abeto visto de cima (o nivel do meio usa poucos cartoes grandes)
    clip(REG.G, (x, y) => {
      g.fillStyle = 'rgba(24,40,20,1)'; g.beginPath(); g.moveTo(x + 30, y + 128); g.quadraticCurveTo(x + 220, y + 40, x + 470, y + 120); g.quadraticCurveTo(x + 220, y + 210, x + 30, y + 128); g.fill();
      for (let i = 0; i < 11; i++) { const t = i / 11, bx = x + 20 + t * 400, by = y + 128 + Math.sin(t * 3) * 4; for (let lado = -1; lado <= 1; lado += 2) raminho(g, bx, by, lado * (0.55 + R() * 0.3) + (R() - 0.5) * 0.2, (170 - t * 80) * (0.8 + R() * 0.3), 34, 9, corAbeto, '#4a3424', 0.8); }
      raminho(g, x + 6, y + 128, 0, 500, 30, 10, corAbeto, '#4a3424', 1.6);
    });
    // H: tufo de capim da floresta
    clip(REG.H, (x, y) => {
      for (let b = 0; b < 150; b++) {
        const x0 = x + 14 + Math.pow(R(), 0.9) * 484, alt = R() < 0.7 ? 60 + R() * 120 : 150 + R() * 100, curva = (R() - 0.5) * alt * 0.7, larg = 1.4 + R() * 2.2, seco = R() < 0.2, v = R(), hb = y + 256;
        const gr = g.createLinearGradient(0, hb, 0, hb - alt); gr.addColorStop(0, seco ? '#4a4028' : '#2c3c18'); gr.addColorStop(1, seco ? rgb(146 + v * 40, 126 + v * 30, 76) : rgb(58 + v * 46, 90 + v * 50, 32 + v * 18));
        g.fillStyle = gr; g.beginPath(); g.moveTo(x0 - larg, hb); g.quadraticCurveTo(x0 + curva * 0.4 - larg * 0.5, hb - alt * 0.6, x0 + curva, hb - alt); g.quadraticCurveTo(x0 + curva * 0.4 + larg * 0.5, hb - alt * 0.6, x0 + larg, hb); g.fill();
      }
    });
    // I: arbusto de mirtilo (folhinhas e frutinhas azul-escuras)
    clip(REG.I, (x, y) => { const cx = x + 128, cy = y + 128; g.strokeStyle = '#5a3a28'; g.lineWidth = 1.6; for (let k2 = 0; k2 < 14; k2++) { const a = R() * 6.28; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 110, cy + Math.sin(a) * 110); g.stroke(); }
      for (let k2 = 0; k2 < 420; k2++) { const a = R() * 6.283, r = Math.pow(R(), 0.7) * 114, v = R(); folha(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r, R() * 6.28, 15 + R() * 9, 6, rgb(44 + v * 40 + r * 0.1, 82 + v * 44, 30 + v * 16)); }
      for (let k2 = 0; k2 < 18; k2++) { const a = R() * 6.28, r = R() * 96; g.fillStyle = '#1e2442'; g.beginPath(); g.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3.4, 0, 7); g.fill(); g.fillStyle = 'rgba(150,170,220,.5)'; g.beginPath(); g.arc(cx + Math.cos(a) * r - 1, cy + Math.sin(a) * r - 1, 1.2, 0, 7); g.fill(); } });
    // K: raminho de amieiro (folhas ovais serrilhadas)
    clip(REG.K, (x, y) => { let px = x + 6, py = y + 132, a = -0.05; g.strokeStyle = '#5a4a3a'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); const pts = []; for (let i = 0; i < 8; i++) { a += (R() - 0.5) * 0.1; px += Math.cos(a) * 30; py += Math.sin(a) * 30; g.lineTo(px, py); pts.push([px, py, a]); } g.stroke();
      pts.forEach(([qx, qy, qa], i) => { for (let lado = -1; lado <= 1; lado += 2) { if (i < 1) continue; const v = R(); folha(g, qx, qy, qa + lado * (0.75 + R() * 0.4), 52 + R() * 22, 22 + R() * 6, rgb(40 + v * 30, 74 + v * 34, 28 + v * 12), true); } }); folha(g, px, py, a, 62, 26, rgb(56, 92, 36), true); });
    return texDe(c, true, false);
  }

  // ================================================================ materiais (vento do clima em todos)
  const U = { tempo: { value: 0 }, vento: { value: 0.3 } };
  const VENTO = `#include <begin_vertex>
    #ifdef USE_INSTANCING
    vec3 ipV = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
    #else
    vec3 ipV = vec3(0.0);
    #endif
    float faseV = ipV.x * 0.13 + ipV.z * 0.11;
    float balV = (sin(tempo * (0.7 + vento * 0.5) + faseV) * 0.65 + sin(tempo * 1.9 + faseV * 1.7) * 0.25) * vento;
    transformed.x += balV * peso.y; transformed.z += cos(tempo * 0.6 + faseV * 1.3) * vento * peso.y * 0.45;
    float flV = peso.x * (0.35 + vento) * sin(tempo * 4.3 + position.x * 2.3 + position.z * 1.9 + faseV * 5.0);
    transformed.y += flV * 0.5; transformed.x += flV * 0.45; transformed.z -= flV * 0.3;`;
  function comVento(m, semVirar, chave, extra) {
    m.onBeforeCompile = sh => {
      if (extra) extra(sh);
      sh.uniforms.tempo = U.tempo; sh.uniforms.vento = U.vento; if (J.leve) J.leve.semLampadas(sh);
      sh.vertexShader = 'uniform float tempo; uniform float vento; attribute vec2 peso;\n' + sh.vertexShader.replace('#include <begin_vertex>', VENTO);
      if (semVirar) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('normal = normal * faceDirection;', '').replace('normal = normal * faceDirection;', ''));
    };
    m.customProgramCacheKey = () => 'flVento' + (semVirar ? 's' : '') + (chave || '');
    m.userData.u = U; if (P.clima && P.clima.arvores) P.clima.arvores(m);
    return m;
  }
  function sombraDe(mapa, alfa) {
    const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mapa || null, alphaTest: mapa ? (alfa || 0.45) : 0 });
    return comVento(d, false, 'p' + (mapa ? 'a' : ''));
  }

  // ================================================================ especies
  // conifera generica: tronco com raizes, andares de galhos que caem e levantam na ponta, raminhos; galhos secos embaixo
  function conifera(op, dens) {
    const H = op.H, bal = y => Math.pow(cl(y / H, 0, 1.2), 2) * 0.022 * H;
    const m0m = new Malha(bal), m0f = new Malha(bal), m1m = new Malha(bal), m1f = new Malha(bal);
    const nE = 10, eixo = []; let ox = 0, oz = 0; const ix = (R() - 0.5) * 0.03, iz = (R() - 0.5) * 0.03;
    for (let i = 0; i <= nE; i++) { if (i) { ox += (R() - 0.5) * 0.07 + ix; oz += (R() - 0.5) * 0.07 + iz; } eixo.push(V(ox, -0.45 + i / nE * (H + 0.45), oz)); }
    const eixoEm = y => { const t = cl((y + 0.45) / (H + 0.45), 0, 1) * nE, i = Math.min(nE - 1, Math.floor(t)); return V().copy(eixo[i]).lerp(eixo[i + 1], t - i); };
    const raio = y => op.r0 * Math.pow(1 - cl(y / H, 0, 1), 0.85) * (1 + 0.75 * Math.exp(-Math.max(0, y) / 0.5)) + 0.018;
    const cTr = y => { const a = 0.5 + 0.5 * cl(y / (H * 0.35), 0, 1); return [a, a, a]; };
    let v0 = 0;
    for (let i = 0; i < nE; i++) { const a = eixo[i], b = eixo[i + 1]; v0 = tubo(m0m, a, b, raio(a.y), raio(b.y), { seg: i < 3 ? 14 : i < 7 ? 10 : 7, v0, c1: cTr(a.y), c2: cTr(b.y) }); }
    v0 = 0; for (let i = 0; i < nE; i += 2) { const a = eixo[i], b = eixo[Math.min(nE, i + 2)]; v0 = tubo(m1m, a, b, raio(a.y), raio(b.y), { seg: i < 2 ? 8 : 6, v0, c1: cTr(a.y), c2: cTr(b.y) }); }
    for (let k = 0; k < 6; k++) { const an = k / 6 * 6.283 + R() * 0.5, d = V(Math.cos(an), 0, Math.sin(an)), r = op.r0; tubo(m0m, V(0, 0.75, 0).addScaledVector(d, r * 0.55), V(0, -0.12, 0).addScaledVector(d, r * (2.0 + R() * 1.3)), r * 0.42, r * 0.1, { seg: 6, c1: [0.5, 0.5, 0.5], c2: [0.42, 0.42, 0.42] }); }
    const yc = H * op.copa, Lde = y => op.Lmax * Math.pow(1 - cl((y - yc) / (H - yc), 0, 1), op.curvaL) + 0.22;
    const nDe = p => { const e = eixoEm(p.y), hx = p.x - e.x, hz = p.z - e.z, l = Math.hypot(hx, hz); if (l < 0.04) return V(0, 1, 0); return V(hx / l, 0.42 + 0.5 * cl((p.y - yc) / (H - yc), 0, 1), hz / l).normalize(); };
    const corDe = p => { const e = eixoEm(p.y), rr = Math.hypot(p.x - e.x, p.z - e.z), L = Math.max(0.5, Lde(p.y) * 0.95), prof = cl(rr / L, 0, 1.15), alt = cl((p.y - yc) / (H - yc), 0, 1); const ao = (0.3 + 0.7 * sm(0.0, 1.0, prof)) * (0.7 + 0.3 * alt); return [ao, ao, ao]; };
    const PONTA = op.tintaPonta || [1.06, 1.08, 0.94];
    let wi = 0;
    function galho(y, yaw, L, t) {
      const p0 = eixoEm(y), h = V(Math.cos(yaw), 0, Math.sin(yaw)), sobe = mix(op.sobe[0], op.sobe[1], t), queda = op.queda * (1 - t * 0.7) * (0.75 + R() * 0.5), pontaUp = op.ponta * (0.6 + R() * 0.8);
      const pt = s => V().copy(p0).addScaledVector(h, s * L).add(V(0, L * (sobe * s - queda * s * s + pontaUp * s * s * s), 0));
      const rb = 0.022 + L * 0.013;
      let vv = tubo(m0m, pt(0), pt(0.5), rb, rb * 0.55, { seg: 4, c1: [0.45, 0.45, 0.45], c2: [0.55, 0.55, 0.55], f2: 0.012 * L });
      tubo(m0m, pt(0.5), pt(1), rb * 0.55, 0.006, { seg: 3, v0: vv, c1: [0.55, 0.55, 0.55], c2: [0.7, 0.7, 0.7], f1: 0.012 * L, f2: 0.03 });
      const ds = op.passoR / dens / L, uvP = () => (op.uvB && R() < op.mixB ? op.uvB : op.uvA);
      for (let s = 0.15 + R() * ds * 0.5; s <= 1.0; s += ds * (0.8 + R() * 0.4)) {
        const p = pt(s), tg = V().subVectors(pt(Math.min(1.02, s + 0.03)), pt(Math.max(0, s - 0.03))).normalize(), lat = latDe(tg);
        const tamR = op.tam * (0.74 + R() * 0.46) * (0.62 + 0.38 * Math.min(1, L / 2)) / Math.sqrt(dens);
        for (let lado = -1; lado <= 1; lado += 2) {
          const al = 0.45 + R() * 0.5, dir = V().copy(tg).multiplyScalar(Math.cos(al)).addScaledVector(lat, Math.sin(al) * lado); dir.y -= 0.1 + R() * 0.28 * (1 - t); dir.normalize();
          const la = latDe(dir, (R() - 0.5) * 1.5), tip = V().copy(p).addScaledVector(dir, tamR);
          cartao(m0f, p, dir, la, tamR, tamR * 0.62, uvP(), nDe, corDe(p), tinta(corDe(tip), PONTA), 0.012 + 0.02 * s, 0.05 + 0.03 * s);
        }
        if (R() < op.pend) { const dir = V().copy(tg).multiplyScalar(0.3).add(V(0, -1, 0)).addScaledVector(lat, (R() - 0.5) * 0.7).normalize(), la = latDe(dir, (R() - 0.5) * 0.8).normalize(); cartao(m0f, p, dir, la.lengthSq() > 0.1 ? la : lat, tamR * 0.85, tamR * 0.44, uvP(), nDe, corDe(p), corDe(V().copy(p).addScaledVector(dir, tamR)), 0.015, 0.06); }
      }
      const pe = pt(0.96), tgE = V().subVectors(pt(1.04), pe).normalize(); cartao(m0f, pe, tgE, latDe(tgE, (R() - 0.5) * 0.8), op.tam * 0.95, op.tam * 0.48, op.uvA, nDe, corDe(pe), tinta(corDe(pt(1.1)), PONTA), 0.03, 0.08);
      if (L > 0.9) { const a = pt(0.05).add(V(0, 0.05, 0)), b = pt(1.0), dir = V().subVectors(b, a), comp = dir.length() * 1.02; dir.normalize(); cartao(m0f, a, dir, latDe(dir, (R() - 0.5) * 0.35), comp, Math.max(0.6, L * 0.55), op.uvG, nDe, corDe(a), tinta(corDe(b), PONTA), 0.02, 0.06); }
      // nivel do meio: so um galho em cada dois andares, com 2 cartoes grandes cruzados
      if (wi % 2 === 0) {
        const nC = L > 2.6 ? 2 : 1;
        for (let c = 0; c < nC; c++) {
          const s0 = nC === 1 ? 0.06 : c * 0.46, s1 = nC === 1 ? 1.05 : s0 + 0.6, a = pt(s0), b = pt(s1), dir = V().subVectors(b, a), comp = dir.length() * 1.04; dir.normalize();
          const larg = Math.max(0.9, L * 0.78) * (nC === 1 ? 1 : 0.9);
          for (const rol of [0.6, -0.6]) cartao(m1f, a, dir, latDe(dir, rol + (R() - 0.5) * 0.3), comp, larg, op.uvG, nDe, corDe(a), tinta(corDe(b), PONTA), 0.02, 0.06);
        }
      }
    }
    const passos = [];
    for (let y = yc; y < H - 0.55; y += op.passo * (0.8 + R() * 0.4) * (1 - 0.3 * cl((y - yc) / (H - yc), 0, 1))) passos.push(y);
    passos.forEach(y => { const t = cl((y - yc) / (H - yc), 0, 1), L = Lde(y) * (0.82 + R() * 0.3), n = op.nGal + (R() < 0.5 ? 1 : 0), giro = R() * 6.283; for (let k = 0; k < n; k++) galho(y, giro + k / n * 6.283 + (R() - 0.5) * 0.55, L * (0.85 + R() * 0.25), t); wi++; });
    // broto do topo
    const topo = eixoEm(H - 0.5); tubo(m0m, topo, V(topo.x, H + 0.5, topo.z), 0.03, 0.006, { seg: 4, c1: [0.7, 0.7, 0.7] });
    for (let k = 0; k < 3; k++) { const dir = V(Math.cos(k * 2.1) * 0.18, 1, Math.sin(k * 2.1) * 0.18).normalize(), b = V(topo.x, H - 0.75, topo.z); cartao(m0f, b, dir, latDe(V(Math.cos(k * 2.1 + 1.57), 0, Math.sin(k * 2.1 + 1.57))).set(Math.cos(k * 2.1 + 1.57), 0, Math.sin(k * 2.1 + 1.57)), 1.35, 0.5, op.uvA, nDe, [0.9, 0.9, 0.9], tinta([1, 1, 1], PONTA), 0.04, 0.1); }
    for (let k = 0; k < 2; k++) { const b = V(topo.x, H - 1.4, topo.z), la = V(Math.cos(k * 1.57), 0, Math.sin(k * 1.57)); cartao(m1f, b, UP, la, 2.0, 0.9, op.uvG, nDe, [0.85, 0.85, 0.85], [1, 1, 1], 0.03, 0.08); }
    // galhos secos embaixo da copa (a parte de baixo dos abetos de mata fechada)
    if (op.mortos) for (let y = yc - 0.25; y > 1.5; y -= 0.42 + R() * 0.5) {
      const n = 2 + (R() * 3 | 0), giro = R() * 6.283;
      for (let k = 0; k < n; k++) {
        const yaw = giro + k / n * 6.283 + (R() - 0.5), h = V(Math.cos(yaw), -0.05 - R() * 0.25, Math.sin(yaw)).normalize(), L = (0.35 + R() * 1.4) * op.mortos * (0.5 + 0.5 * y / yc), p0 = eixoEm(y), p1 = V().copy(p0).addScaledVector(h, L);
        tubo(m0m, p0, p1, 0.022, 0.005, { seg: 3, c1: [0.62, 0.62, 0.62], c2: [0.75, 0.75, 0.75] });
        if (R() < 0.45) { const tg = V().subVectors(p1, p0).normalize(); cartao(m0f, V().copy(p0).lerp(p1, 0.35), tg, latDe(tg, (R() - 0.5) * 1.2), L * 0.75, L * 0.5, UV.E, nDe, [0.75, 0.75, 0.75], [0.85, 0.85, 0.85], 0.01, 0.03); }
      }
    }
    return { lod0: { mad: m0m.geo(), fol: m0f.geo() }, lod1: { mad: m1m.geo(), fol: m1f.geo() }, H: H + 0.5, Rmax: op.Lmax * 1.05 + 0.4, r1m: raio(1.0) };
  }
  // pinheiro: tronco alto e limpo, copa no alto com galhos que sobem, tufos de agulhas compridas nas pontas
  function pinheiro(op, dens) {
    const H = op.H, bal = y => Math.pow(cl(y / H, 0, 1.2), 2) * 0.02 * H;
    const m0m = new Malha(bal), m0f = new Malha(bal), m1m = new Malha(bal), m1f = new Malha(bal);
    const raio = y => op.r0 * Math.pow(1 - cl(y / H, 0, 1), 0.7) * (1 + 0.6 * Math.exp(-Math.max(0, y) / 0.6)) + 0.02;
    const lean = V((R() - 0.5) * 0.4, 0, (R() - 0.5) * 0.4), eixoEm = y => V(lean.x * Math.pow(y / H, 2), y, lean.z * Math.pow(y / H, 2));
    const cTr = y => { const a = 0.55 + 0.45 * cl(y / (H * 0.3), 0, 1); return [a, a, a]; };
    let v0 = 0; const nE = 9;
    for (let i = 0; i < nE; i++) { const y0 = -0.4 + i / nE * (H + 0.4), y1 = -0.4 + (i + 1) / nE * (H + 0.4); v0 = tubo(m0m, eixoEm(y0), eixoEm(y1), raio(y0), raio(y1), { seg: i < 3 ? 14 : 9, v0, c1: cTr(y0), c2: cTr(y1), rep: Math.max(1, Math.round(Math.PI * (raio(y0) + raio(y1)) / 0.9)), escV: 1.8 }); }
    v0 = 0; for (let i = 0; i < nE; i += 3) { const y0 = -0.4 + i / nE * (H + 0.4), y1 = -0.4 + Math.min(nE, i + 3) / nE * (H + 0.4); v0 = tubo(m1m, eixoEm(y0), eixoEm(y1), raio(y0), raio(y1), { seg: 7, v0, c1: cTr(y0), c2: cTr(y1) }); }
    for (let k = 0; k < 5; k++) { const an = k / 5 * 6.283 + R() * 0.6, d = V(Math.cos(an), 0, Math.sin(an)); tubo(m0m, V(0, 0.6, 0).addScaledVector(d, op.r0 * 0.5), V(0, -0.12, 0).addScaledVector(d, op.r0 * (2 + R())), op.r0 * 0.4, op.r0 * 0.1, { seg: 6, c1: [0.5, 0.5, 0.5] }); }
    const yc = H * op.copa, cc = yc + (H - yc) * 0.45;
    const nDe = p => { const e = eixoEm(p.y), hx = p.x - e.x, hy = (p.y - cc) * 0.7, hz = p.z - e.z; return V(hx, hy + 0.8, hz).normalize(); };
    const corDe = p => { const e = eixoEm(p.y), rr = Math.hypot(p.x - e.x, p.z - e.z, (p.y - cc) * 0.8), ao = 0.38 + 0.62 * sm(0, op.Lmax * 0.95, rr); return [ao, ao, ao]; };
    // tocos de galhos que cairam no tronco limpo
    for (let k = 0; k < 9; k++) { const y = 2 + R() * (yc - 2.5), yaw = R() * 6.28, p = eixoEm(y), d = V(Math.cos(yaw), -0.2, Math.sin(yaw)).normalize(); tubo(m0m, p, V().copy(p).addScaledVector(d, raio(y) + 0.15 + R() * 0.3), 0.05, 0.025, { seg: 4, c1: [0.6, 0.6, 0.6] }); }
    const tufo = (m, p, dir, s, lod) => {
      for (let k = 0; k < (lod ? 2 : 3); k++) { const dd = V().copy(dir).applyAxisAngle(V().crossVectors(dir, UP).normalize().lengthSq() > 0.1 ? V().crossVectors(dir, UP).normalize() : XX, (k - 1) * 0.6).normalize(); const base = V().copy(p).addScaledVector(dd, -s * 0.45); cartao(m, base, dd, latDe(dd, k * 1.05 + (R() - 0.5) * 0.4), s, s, UV.D, nDe, corDe(base), tinta(corDe(V().copy(p).addScaledVector(dd, s * 0.5)), [1.05, 1.07, 0.95]), 0.02, 0.07); }
    };
    let wi = 0;
    for (let y = yc; y < H - 0.6; y += op.passo * (0.8 + R() * 0.4)) {
      const t = cl((y - yc) / (H - yc), 0, 1), L = op.Lmax * Math.pow(1 - t, 0.62) * (0.8 + R() * 0.35) + 0.5, n = 3 + (R() < 0.55 ? 1 : 0), giro = R() * 6.283;
      for (let k = 0; k < n; k++) {
        const yaw = giro + k / n * 6.283 + (R() - 0.5) * 0.6, h = V(Math.cos(yaw), 0, Math.sin(yaw)), p0 = eixoEm(y), sobe = mix(0.55, 0.25, t) + (R() - 0.5) * 0.2;
        const pt = s => V().copy(p0).addScaledVector(h, s * L).add(V(0, L * (sobe * s - 0.32 * s * s), 0));
        const rb = 0.04 + L * 0.016; let vv = tubo(m0m, pt(0), pt(0.5), rb, rb * 0.6, { seg: 5, c1: [0.5, 0.5, 0.5], f2: 0.01 * L }); tubo(m0m, pt(0.5), pt(1), rb * 0.6, 0.012, { seg: 4, v0: vv, c1: [0.55, 0.55, 0.55], f1: 0.01 * L, f2: 0.03 });
        const pontas = [[pt(1), V().subVectors(pt(1), pt(0.9)).normalize()]];
        for (const s of [0.5, 0.75]) { if (R() < 0.25) continue; const pb = pt(s), d2 = V().subVectors(pt(s + 0.05), pb).normalize().applyAxisAngle(UP, (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.4)); d2.y += 0.25; d2.normalize(); const pe = V().copy(pb).addScaledVector(d2, L * 0.38); tubo(m0m, pb, pe, rb * 0.4, 0.01, { seg: 3, c1: [0.55, 0.55, 0.55], f2: 0.03 }); pontas.push([pe, d2]); }
        pontas.forEach(([pp, dd]) => tufo(m0f, pp, dd, (1.05 + R() * 0.35) / Math.sqrt(dens), false));
        for (let s = 0.4; s < 0.95; s += 0.55 / dens / Math.max(1, L / 2)) { const p = pt(s), tg = V().subVectors(pt(s + 0.04), p).normalize(); for (let lado = -1; lado <= 1; lado += 2) { const dir = V().copy(tg).applyAxisAngle(UP, lado * (0.5 + R() * 0.4)); dir.y += 0.15; dir.normalize(); cartao(m0f, p, dir, latDe(dir, (R() - 0.5) * 1.4), 1.0, 0.5, UV.C, nDe, corDe(p), corDe(V().copy(p).addScaledVector(dir, 1)), 0.015, 0.05); } }
        if (wi % 2 === 0) { const a = pt(0.2), b = pt(1.08), dir = V().subVectors(b, a), comp = dir.length(); dir.normalize(); for (const rol of [0.6, -0.6]) cartao(m1f, a, dir, latDe(dir, rol), comp, Math.max(1.1, L * 0.7), UV.C, nDe, corDe(a), corDe(b), 0.02, 0.06); tufo(m1f, pt(1), V().subVectors(pt(1), pt(0.9)).normalize(), 1.5, true); }
      }
      wi++;
    }
    const tp = eixoEm(H - 0.6); tufo(m0f, V(tp.x, H, tp.z), UP, 1.3, false); tufo(m1f, V(tp.x, H, tp.z), UP, 1.6, true);
    return { lod0: { mad: m0m.geo(), fol: m0f.geo() }, lod1: { mad: m1m.geo(), fol: m1f.geo() }, H: H + 0.8, Rmax: op.Lmax * 1.1 + 1, r1m: raio(1.0) };
  }
  // arvore seca: tronco cinza, topo quebrado, tocos e alguns galhos pelados
  function seca(op) {
    const H = op.H, bal = y => Math.pow(cl(y / H, 0, 1.2), 2) * 0.012 * H;
    const m0m = new Malha(bal), m0f = new Malha(bal), m1m = new Malha(bal), m1f = new Malha(bal);
    const raio = y => op.r0 * Math.pow(1 - cl(y / (H * 1.25), 0, 1), 0.8) * (1 + 0.6 * Math.exp(-Math.max(0, y) / 0.5)) + 0.02;
    const lean = V((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8), eixoEm = y => V(lean.x * Math.pow(y / H, 1.6), y, lean.z * Math.pow(y / H, 1.6));
    let v0 = 0; const nE = 8;
    for (let i = 0; i < nE; i++) { const y0 = -0.4 + i / nE * (H + 0.4), y1 = -0.4 + (i + 1) / nE * (H + 0.4), c = [0.55 + 0.45 * cl(y0 / 3, 0, 1), 0, 0]; c[1] = c[2] = c[0]; v0 = tubo(m0m, eixoEm(y0), eixoEm(y1), raio(y0), raio(y1), { seg: i < 3 ? 12 : 8, v0, c1: c, c2: c }); }
    v0 = 0; for (let i = 0; i < nE; i += 2) { const y0 = -0.4 + i / nE * (H + 0.4), y1 = -0.4 + (i + 2) / nE * (H + 0.4); v0 = tubo(m1m, eixoEm(y0), eixoEm(y1), raio(y0), raio(y1), { seg: 6, v0 }); }
    // ponta quebrada em lascas
    const tp = eixoEm(H); for (let k = 0; k < 4; k++) { const a = k * 1.57 + R() * 0.5, d = V(Math.cos(a) * raio(H) * 0.6, 0, Math.sin(a) * raio(H) * 0.6); tubo(m0m, V().copy(tp).add(d), V().copy(tp).add(d).add(V(0, 0.3 + R() * 0.9, 0)), raio(H) * 0.35, 0.01, { seg: 3 }); }
    for (let k = 0; k < 5; k++) { const an = k / 5 * 6.283 + R() * 0.6, d = V(Math.cos(an), 0, Math.sin(an)); tubo(m0m, V(0, 0.6, 0).addScaledVector(d, op.r0 * 0.5), V(0, -0.12, 0).addScaledVector(d, op.r0 * (2 + R())), op.r0 * 0.4, op.r0 * 0.1, { seg: 5, c1: [0.55, 0.55, 0.55] }); }
    const nDe = () => UP;
    for (let k = 0; k < 26; k++) {
      const y = 2 + R() * (H - 2.5), yaw = R() * 6.28, p = eixoEm(y), longo = y > H * 0.45 && R() < 0.4, L = longo ? 1.2 + R() * 2.4 : 0.2 + R() * 0.5, d = V(Math.cos(yaw), longo ? 0.15 - R() * 0.4 : -0.25, Math.sin(yaw)).normalize(), pe = V().copy(p).addScaledVector(d, L + raio(y));
      tubo(m0m, p, pe, longo ? 0.07 : 0.045, longo ? 0.012 : 0.02, { seg: longo ? 5 : 4, c1: [0.7, 0.7, 0.7] });
      if (longo) { tubo(m1m, p, pe, 0.08, 0.02, { seg: 3 }); for (let j = 0; j < 2; j++) { const pb = V().copy(p).lerp(pe, 0.4 + j * 0.3), d2 = V().copy(d).applyAxisAngle(UP, (j ? 1 : -1) * 0.7); d2.y += 0.2; tubo(m0m, pb, V().copy(pb).addScaledVector(d2.normalize(), L * 0.35), 0.025, 0.006, { seg: 3 }); } if (R() < 0.5) cartao(m0f, V().copy(p).lerp(pe, 0.5), d, latDe(d, R() - 0.5), L * 0.6, L * 0.45, UV.E, nDe, [0.8, 0.8, 0.8], [0.85, 0.85, 0.85], 0.01, 0.03); }
    }
    return { lod0: { mad: m0m.geo(), fol: m0f.vazia ? null : m0f.geo() }, lod1: { mad: m1m.geo(), fol: null }, H: H + 1.2, Rmax: 3.2, r1m: raio(1.0) };
  }
  // amieiro: tronco claro inclinado que se divide; copa oval de folhas (da cor e luz diferentes na beira da estrada)
  function amieiro(op, dens) {
    const H = op.H, bal = y => Math.pow(cl(y / H, 0, 1.2), 2) * 0.03 * H;
    const m0m = new Malha(bal), m0f = new Malha(bal), m1m = new Malha(bal), m1f = new Malha(bal);
    const centro = V(0, H * 0.66, 0), nDe = p => { const d = V().subVectors(p, centro); d.y *= 1.3; d.y += 1.2; return d.normalize(); };
    const corDe = p => { const d = V().subVectors(p, centro), rr = Math.hypot(d.x, d.y * 0.8, d.z), ao = (0.42 + 0.58 * sm(0.2, op.copa, rr)) * (0.75 + 0.25 * cl(p.y / H, 0, 1)); return [ao, ao, ao]; };
    const ramo = (a, d, L, r, n, v0) => {
      const segs = n === 0 ? 3 : 2; let p = V().copy(a); const dd = V().copy(d); let vv = v0 || 0;
      for (let s = 0; s < segs; s++) { dd.x += (R() - 0.5) * 0.3; dd.z += (R() - 0.5) * 0.3; dd.y += 0.08; dd.normalize(); const b = V().copy(p).addScaledVector(dd, L / segs), ra = r * (1 - s / segs * 0.35), rb2 = r * (1 - (s + 1) / segs * 0.35); vv = tubo(m0m, p, b, ra, rb2, { seg: n === 0 ? 10 : n === 1 ? 6 : 4, v0: vv, c1: [0.7, 0.7, 0.7], f2: n * 0.01 }); if (n <= 1) tubo(m1m, p, b, ra, rb2, { seg: n === 0 ? 6 : 4 }); p = b; }
      if (n >= 3) { // folhas
        for (let k = 0; k < Math.round(7 * dens); k++) { const c = V().copy(p).add(V((R() - 0.5) * 1.2, (R() - 0.2) * 0.9, (R() - 0.5) * 1.2)), dir = V().subVectors(c, centro).setY(0).normalize().applyAxisAngle(UP, (R() - 0.5) * 1.6); dir.y = -0.3 + R() * 0.7; dir.normalize(); const s = (0.85 + R() * 0.4) / Math.sqrt(dens); cartao(m0f, c, dir, latDe(dir, (R() - 0.5) * 1.4), s, s, UV.K, nDe, corDe(c), tinta(corDe(V().copy(c).addScaledVector(dir, s)), [1.05, 1.08, 0.95]), 0.03, 0.09); }
        for (let k = 0; k < 2; k++) { const dir = V().subVectors(p, centro).setY(0).normalize().applyAxisAngle(UP, (R() - 0.5) * 1.2); dir.y = R() * 0.5 - 0.1; dir.normalize(); const c = V().copy(p).addScaledVector(dir, -0.6); cartao(m1f, c, dir, latDe(dir, (k ? 0.6 : -0.6)), 2.4, 2.0, UV.I, nDe, corDe(c), corDe(p), 0.03, 0.08); }
        return;
      }
      const filhos = n === 0 ? 3 : 2 + (R() < 0.5 ? 1 : 0), giro = R() * 6.28;
      for (let k = 0; k < filhos; k++) { const ang = (n === 0 ? 0.45 : 0.6) * (0.7 + R() * 0.6), yaw = giro + k / filhos * 6.28, lado = V(Math.cos(yaw), 0, Math.sin(yaw)); lado.addScaledVector(dd, -lado.dot(dd)).normalize(); ramo(p, V().copy(dd).multiplyScalar(Math.cos(ang)).addScaledVector(lado, Math.sin(ang)).normalize(), L * (n === 0 ? 0.7 : 0.62), r * 0.6, n + 1); }
    };
    ramo(V(0, -0.3, 0), V((R() - 0.5) * 0.25, 1, (R() - 0.5) * 0.25).normalize(), H * 0.48, op.r0, 0);
    return { lod0: { mad: m0m.geo(), fol: m0f.geo() }, lod1: { mad: m1m.geo(), fol: m1f.geo() }, H: H + 1.5, Rmax: op.copa + 1.2, r1m: op.r0 * 0.85 };
  }
  // tabela de especies e variacoes (cada variacao e um modelo; as arvores do mundo sao copias com tamanho, giro e cor)
  const ESPECIES = [
    { id: 'abeto', casca: 'abeto', gerar: (v, d) => conifera([{ H: 21, r0: 0.36, copa: 0.34, passo: 0.5, nGal: 5, Lmax: 3.4, curvaL: 0.95, sobe: [-0.14, 0.32], queda: 0.5, ponta: 0.22, tam: 0.98, passoR: 0.36, pend: 0.32, uvA: UV.A, uvB: UV.B, mixB: 0.25, uvG: UV.G, mortos: 1 }, { H: 23.5, r0: 0.4, copa: 0.42, passo: 0.55, nGal: 5, Lmax: 3.0, curvaL: 0.85, sobe: [-0.1, 0.36], queda: 0.42, ponta: 0.24, tam: 1.0, passoR: 0.36, pend: 0.25, uvA: UV.A, uvB: UV.B, mixB: 0.15, uvG: UV.G, mortos: 1.2 }, { H: 19, r0: 0.32, copa: 0.18, passo: 0.42, nGal: 6, Lmax: 2.7, curvaL: 1.05, sobe: [-0.22, 0.25], queda: 0.62, ponta: 0.12, tam: 0.9, passoR: 0.33, pend: 0.6, uvA: UV.B, uvB: UV.A, mixB: 0.15, uvG: UV.G, mortos: 0.8, tintaPonta: [1.04, 1.07, 1.02] }][v], d), n: 3 },
    { id: 'pinheiro', casca: 'pinheiro', gerar: (v, d) => pinheiro([{ H: 24, r0: 0.42, copa: 0.58, passo: 1.0, Lmax: 3.6 }, { H: 26, r0: 0.46, copa: 0.66, passo: 1.15, Lmax: 3.2 }][v], d), n: 2 },
    { id: 'jovem', casca: 'abeto', gerar: (v, d) => conifera([{ H: 5.5, r0: 0.09, copa: 0.04, passo: 0.27, nGal: 5, Lmax: 1.65, curvaL: 1.0, sobe: [0.0, 0.5], queda: 0.18, ponta: 0.18, tam: 0.6, passoR: 0.27, pend: 0.08, uvA: UV.A, uvB: UV.B, mixB: 0.3, uvG: UV.G, mortos: 0 }, { H: 6.5, r0: 0.1, copa: 0.1, passo: 0.3, nGal: 5, Lmax: 1.75, curvaL: 0.9, sobe: [-0.05, 0.45], queda: 0.28, ponta: 0.15, tam: 0.62, passoR: 0.28, pend: 0.2, uvA: UV.B, uvB: UV.A, mixB: 0.4, uvG: UV.G, mortos: 0.3 }][v], d), n: 2 },
    { id: 'seca', casca: 'seca', gerar: v => seca([{ H: 15, r0: 0.3 }, { H: 11, r0: 0.26 }][v]), n: 2 },
    { id: 'amieiro', casca: 'amieiro', gerar: (v, d) => amieiro([{ H: 12, r0: 0.17, copa: 3.6 }, { H: 10.5, r0: 0.15, copa: 3.2 }][v], d), n: 2 }
  ];

  // ================================================================ impostores (a arvore desenhada nela mesma, 3 vistas)
  function assarImpostores(renderer, modelos, mats, N) {
    const A = N === 0 ? 1024 : 2048, COL = 12, LIN = 4, cw = Math.floor(A / COL), ch = Math.floor(A / LIN); // 3 linhas de vistas de lado + 1 linha de vistas de cima (3 quadrados por celula)
    const opts = { minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, depthBuffer: true, stencilBuffer: false };
    const rtC = new THREE.WebGLRenderTarget(A, A, opts), rtN = new THREE.WebGLRenderTarget(A, A, opts);
    rtC.texture.encoding = THREE.sRGBEncoding;
    const vs = 'varying vec2 vUv; varying vec3 vCor; varying vec3 vN; void main(){ vUv = uv; vCor = color; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
    const fs = 'uniform sampler2D mapa; uniform float modo; uniform float corte; varying vec2 vUv; varying vec3 vCor; varying vec3 vN; void main(){ vec4 t = texture2D(mapa, vUv); if (t.a < corte) discard; if (modo < 0.5) { vec3 lin = pow(t.rgb, vec3(2.2)) * vCor; gl_FragColor = vec4(pow(lin, vec3(1.0/2.2)), 1.0); } else { vec3 n = normalize(vN); gl_FragColor = vec4(n * 0.5 + 0.5, 1.0); } }';
    const shM = {}; const sh = (mapa, corte, lado) => { const k = mapa.uuid; return shM[k] || (shM[k] = new THREE.ShaderMaterial({ uniforms: { mapa: { value: mapa }, modo: { value: 0 }, corte: { value: corte } }, vertexColors: true, side: lado, vertexShader: vs, fragmentShader: fs })); };
    const cena = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200); cam.position.set(0, 0, 50); cam.lookAt(0, 0, 0);
    const camT = new THREE.OrthographicCamera(-1, 1, 1, -1, -200, 200); camT.position.set(0, 100, 0); camT.up.set(0, 0, -1); camT.lookAt(0, 0, 0);
    const antesRT = renderer.getRenderTarget(), antesCor = renderer.getClearColor(new THREE.Color()), antesA = renderer.getClearAlpha(), antesAuto = renderer.autoClear;
    renderer.autoClear = false;
    for (const [rt, c] of [[rtC, 0x3a4a2e], [rtN, 0x8080ff]]) { rt.viewport.set(0, 0, A, A); rt.scissorTest = false; renderer.setRenderTarget(rt); renderer.setClearColor(c, 0); renderer.clear(true, true, false); }
    let cel = 0; const res = [];
    modelos.forEach((md, mi) => {
      const g = new THREE.Group(); g.add(new THREE.Mesh(md.lod0.mad, sh(mats[mi].casca, 0.0, THREE.FrontSide))); if (md.lod0.fol) g.add(new THREE.Mesh(md.lod0.fol, sh(mats[mi].folhas, 0.42, THREE.DoubleSide))); cena.add(g);
      const Hf = Math.max(md.H + 0.8, 2 * md.Rmax * 1.08 * ch / cw), wf = Hf * cw / ch, yb = -0.5;
      cam.left = -wf / 2; cam.right = wf / 2; cam.top = yb + Hf; cam.bottom = yb; cam.updateProjectionMatrix();
      const rects = [];
      for (let k = 0; k < 3; k++) {
        const cx = cel % COL, cy = Math.floor(cel / COL); cel++;
        g.rotation.y = -k * Math.PI / 3; g.updateMatrixWorld(true);
        for (const [rt, modo] of [[rtC, 0], [rtN, 1]]) { Object.values(shM).forEach(m => { m.uniforms.modo.value = modo; }); rt.viewport.set(cx * cw, cy * ch, cw, ch); renderer.setRenderTarget(rt); renderer.clear(false, true, false); renderer.render(cena, cam); }
        rects.push([cx * cw / A, cy * ch / A, (cx + 1) * cw / A, (cy * ch + ch) / A]);
      }
      // vista de cima (para quando a camera esta no alto: a copa cobre o chao)
      { const R2 = md.Rmax * 1.08, qx = (mi % COL) * cw, qy = 3 * ch + Math.floor(mi / COL) * cw;
        g.rotation.y = 0; g.updateMatrixWorld(true); camT.left = -R2; camT.right = R2; camT.top = R2; camT.bottom = -R2; camT.updateProjectionMatrix();
        for (const [rt, modo] of [[rtC, 0], [rtN, 1]]) { Object.values(shM).forEach(m => { m.uniforms.modo.value = modo; }); rt.viewport.set(qx, qy, cw, cw); renderer.setRenderTarget(rt); renderer.clear(false, true, false); renderer.render(cena, camT); }
        const pf = md.lod0.fol ? md.lod0.fol.attributes.position : null; let ym = md.H * 0.55; if (pf) { let sy = 0; for (let i = 0; i < pf.count; i++) sy += pf.getY(i); ym = sy / pf.count; }
        rects.push([qx / A, qy / A, (qx + cw) / A, (qy + cw) / A]); rects.R2 = R2; rects.yT = ym + (md.H - ym) * 0.2; }
      cena.remove(g); res.push({ rects, wf, Hf, yb });
    });
    renderer.setRenderTarget(antesRT); renderer.setClearColor(antesCor, antesA); renderer.autoClear = antesAuto;
    Object.values(shM).forEach(m => m.dispose());
    let cor = rtC.texture;
    try { cor = mipsCobertura(renderer, rtC, A); rtC.dispose(); } catch (err) { console.warn('mips', err); }
    return { cor, normal: rtN.texture, itens: res };
  }
  F.assar = assarImpostores; F.geoImpostor = (im, H) => geoImpostor(im, H); // (o Modo desempenho usa a mesma ideia nas arvores do quintal e do estacionamento)
  // niveis menores da textura dos impostores feitos a mao: a cor nao puxa o fundo e a folhagem nao fica rala de longe
  function mipsCobertura(renderer, rt, A) {
    const n = A * A, d0 = new Uint8Array(n * 4); renderer.readRenderTargetPixels(rt, 0, 0, A, A, d0);
    let cob0 = 0; for (let i = 3; i < n * 4; i += 4) if (d0[i] >= 128) cob0++; cob0 /= n;
    const niveis = [{ data: d0, width: A, height: A }]; let src = d0, w = A;
    while (w > 1) {
      const w2 = w >> 1, dst = new Uint8Array(w2 * w2 * 4), alf = new Float32Array(w2 * w2), hist = new Uint32Array(256);
      for (let y = 0; y < w2; y++) for (let x = 0; x < w2; x++) {
        let r = 0, g = 0, b = 0, a = 0, r2 = 0, g2 = 0, b2 = 0;
        for (let k = 0; k < 4; k++) { const j = ((2 * y + (k >> 1)) * w + 2 * x + (k & 1)) * 4, al = src[j + 3]; r += src[j] * al; g += src[j + 1] * al; b += src[j + 2] * al; a += al; r2 += src[j]; g2 += src[j + 1]; b2 += src[j + 2]; }
        const o = (y * w2 + x) * 4;
        if (a > 0) { dst[o] = r / a; dst[o + 1] = g / a; dst[o + 2] = b / a; } else { dst[o] = r2 / 4; dst[o + 1] = g2 / 4; dst[o + 2] = b2 / 4; }
        alf[y * w2 + x] = a / 4; hist[Math.min(255, a / 4 | 0)]++;
      }
      const alvo = cob0 * w2 * w2; let acc = 0, t = 255; for (; t > 1; t--) { acc += hist[t]; if (acc >= alvo) break; }
      const k = Math.max(1, Math.min(4, 128 / t));
      for (let i = 0; i < w2 * w2; i++) dst[i * 4 + 3] = Math.min(255, alf[i] * k);
      niveis.push({ data: dst, width: w2, height: w2 }); src = dst; w = w2;
    }
    for (let L = 0; L + 2 < niveis.length; L++) { const a = niveis[L], b = niveis[L + 2], wa = a.width, wb = b.width; for (let y = 0; y < wa; y++) for (let x = 0; x < wa; x++) { const o = (y * wa + x) * 4; if (a.data[o + 3] >= 128) continue; const q = ((y >> 2) * wb + (x >> 2)) * 4; a.data[o] = b.data[q]; a.data[o + 1] = b.data[q + 1]; a.data[o + 2] = b.data[q + 2]; } }
    const t = new THREE.DataTexture(d0, A, A, THREE.RGBAFormat); t.mipmaps = niveis; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
    t.encoding = THREE.sRGBEncoding; t.flipY = false; t.anisotropy = 4; t.needsUpdate = true; return t;
  }
  function geoImpostor(im, H) {
    const m = new Malha(y => Math.pow(cl(y / H, 0, 1.2), 2) * 0.022 * H);
    for (let k = 0; k < 3; k++) {
      const th = k * Math.PI / 3, n = V(Math.sin(th), 0, Math.cos(th)), dr = V(Math.cos(th), 0, -Math.sin(th)), r = im.rects[k], hw = im.wf / 2;
      const a = V().addScaledVector(dr, -hw).setY(im.yb), b = V().addScaledVector(dr, hw).setY(im.yb), c = V().addScaledVector(dr, hw).setY(im.yb + im.Hf), d = V().addScaledVector(dr, -hw).setY(im.yb + im.Hf);
      const w = [1, 1, 1], i0 = m.v(a, n, r[0], r[1], w), i1 = m.v(b, n, r[2], r[1], w), i2 = m.v(c, n, r[2], r[3], w, 0.04), i3 = m.v(d, n, r[0], r[3], w, 0.04);
      m.tri(i0, i1, i2); m.tri(i0, i2, i3);
    }
    if (im.rects[3]) { const r = im.rects[3], R2 = im.rects.R2, y = im.rects.yT, w = [1, 1, 1], fl = Math.pow(cl(y / H, 0, 1.2), 2) * 0.022 * H;
      const i0 = m.v(V(-R2, y, R2), UP, r[0], r[1], w, 0.03), i1 = m.v(V(R2, y, R2), UP, r[2], r[1], w, 0.03), i2 = m.v(V(R2, y, -R2), UP, r[2], r[3], w, 0.03), i3 = m.v(V(-R2, y, -R2), UP, r[0], r[3], w, 0.03);
      m.tri(i0, i1, i2); m.tri(i0, i2, i3); }
    return m.geo();
  }

  // ================================================================ planejamento: onde fica cada arvore
  const T = () => P.terreno;
  // pontos e caminhos que a historia usa (cameras de cinema, o vulto, a luz na mata): sem arvore na frente
  const CORREDORES = [
    [0, 0, -21, 25, 1.4], [0, 0, -17, 21, 1.2], [0, 0, -14.5, 17.5, 1.2], [-21, 25, -12.5, 16.2, 1.6], [0, 0, 15.2, 27.4, 1.4], [0, 0, 3.0, 21.5, 1.4], [0, 0, -15, 12, 1.2],
    [22, 30, 0, 0, 2.2], [19, 26, 0, 0, 2.2], [26, 24, 0, 0, 2.2], [21, 20, 0, 0, 2.2], [-26, 20, 0, 0, 2.2], [-22, 16, 0, 0, 2.2], [30, -10, 0, 0, 2.2], [27, -6, 0, 0, 2.2],
    [20, 24, 0, 0, 2.2], [17, 20, 0, 0, 2.2], [24, 26, 0, 0, 2.2], [17.8, 25, 17.8, 25, 3.2], [-30, -26, -60, -70, 2.0], [-34, -32, -66, -78, 2.0]
  ];
  function distSeg(x, z, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, t = l2 ? cl(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0; return Math.hypot(x - ax - dx * t, z - az - dz * t); }
  F.livre = (x, z, raio, semEstrada) => {
    const r = Math.hypot(x, z);
    if (r < 17.6) return false;
    if (Math.hypot(x - 10.5, z - 9.5) < 9.6 + raio * 0.3) return false;
    if (!semEstrada && T().pertoEstrada(x, z).d < 4.4 + raio * 0.45) return false;
    for (const c of CORREDORES) if (distSeg(x, z, c[0], c[1], c[2], c[3]) < c[4] + raio * 0.75) return false;
    return true;
  };
  // grade de alturas igual a malha desenhada (para nada flutuar nem afundar)
  function grade(tam, seg, cx, cz, afundar, semRampa) {
    const n = seg + 1, h = new Float32Array(n * n), passo = tam / seg;
    for (let iz = 0; iz < n; iz++) for (let ix = 0; ix < n; ix++) { const x = ix * passo - tam / 2 + cx, z = iz * passo - tam / 2 + cz; let y = T().altura(x, z, semRampa === true); if (afundar && x > afundar.x0 + 0.01 && x < afundar.x1 - 0.01 && z > afundar.z0 + 0.01 && z < afundar.z1 - 0.01) y -= 4; h[iz * n + ix] = y; }
    return { tam, seg, cx, cz, n, h, passo, dentro: (x, z) => Math.abs(x - cx) < tam / 2 - 0.01 && Math.abs(z - cz) < tam / 2 - 0.01,
      em(x, z) { const fx = (x - cx + tam / 2) / passo, fz = (z - cz + tam / 2) / passo, ix = Math.max(0, Math.min(seg - 1, Math.floor(fx))), iz = Math.max(0, Math.min(seg - 1, Math.floor(fz))), u = fx - ix, v = fz - iz;
        const a = h[iz * n + ix], b = h[(iz + 1) * n + ix], c = h[(iz + 1) * n + ix + 1], d = h[iz * n + ix + 1];
        return u + v <= 1 ? a + (d - a) * u + (b - a) * v : c + (b - c) * (1 - u) + (d - c) * (1 - v); } };
  }
  F.alturaChao = (x, z) => { const g = F.gPerto && F.gPerto.dentro(x, z) ? F.gPerto : F.gLonge; return g ? g.em(x, z) : T().altura(x, z); };
  const NIV = q => q === 'baixa' ? 0 : q === 'maximo' ? 3 : q === 'ultra' ? 2 : 1;
  const CFG = { // por nivel de qualidade: [baixa, alta, ultra, maximo]
    raio0: [24, 36, 46, 54], raio1: [75, 120, 150, 180], dens: [0.62, 1, 1, 1.12], qtd: [0.5, 1, 1.12, 1.25], longe: [0.32, 0.8, 1, 1.15],
    sub: [0.4, 1, 1.25, 1.5], tex: [1024, 2048, 2048, 2048], casca: [512, 512, 512, 512], chao: [1024, 1024, 1024, 2048]
  };
  // Modo desempenho: menos arvores, a de verdade so bem perto e o resto em fotos cruzadas
  if (J.leve) Object.entries({ raio0: 6, raio1: 30, dens: 0.42, qtd: 0.32, longe: 0.14, sub: 0.2, tex: 512, casca: 256, chao: 512 }).forEach(([k, v]) => { CFG[k][0] = v; });
  // altura maxima perto da torre: o topo nao tampa a vista da cabine (olhos a 10,9 m)
  const tetoCabine = (x, z, r, hChao) => 10.2 - hChao + Math.max(0, r - 28) * 0.22;
  F.preparar = function (qualidade, malhas) {
    const N = NIV(qualidade), q = CFG.qtd[N]; F.N = N; F.q = qualidade;
    const mp = malhas[0], borda = { x0: mp[2] - mp[0] / 2, x1: mp[2] + mp[0] / 2, z0: mp[3] - mp[0] / 2, z1: mp[3] + mp[0] / 2 };
    F.gPerto = grade(mp[0], mp[1], mp[2], mp[3], false); F.gLonge = grade(malhas[1][0], malhas[1][1], malhas[1][2], malhas[1][3], malhas[1][4] ? borda : false);
    { const g = F.gPerto; for (let iz = 0; iz < g.n; iz++) for (let ix = 0; ix < g.n; ix++) { if (ix && iz && ix < g.seg && iz < g.seg) continue; g.h[iz * g.n + ix] = F.gLonge.em(ix * g.passo - g.tam / 2 + g.cx, iz * g.passo - g.tam / 2 + g.cz); } }
    const gAntes = grade(mp[0], mp[1], mp[2], mp[3], false, true), chaoAntes = (x, z) => gAntes.dentro(x, z) ? gAntes.em(x, z) : F.alturaChao(x, z);
    semear(4711);
    const lista = [], add = o => { o.i = lista.length; lista.push(o); };
    const espIdx = {}; ESPECIES.forEach((e, i) => { espIdx[e.id] = i; });
    const escolher = (x, z, r, eD) => {
      const nP = P.fbm(x * 0.008 - 9, z * 0.008 + 21, 2), u = R();
      const pAm = eD < 16 && r < 420 ? 0.2 : r < 45 ? 0.05 : 0.012, pSe = 0.035, pPi = 0.14 + sm(0.5, 0.68, nP) * 0.45, pJo = r < 26 ? 0.3 : 0.1;
      if (u < pAm) return 'amieiro'; if (u < pAm + pSe) return 'seca'; if (u < pAm + pSe + pJo) return 'jovem'; if (u < pAm + pSe + pJo + pPi) return 'pinheiro'; return 'abeto';
    };
    const ALT = { abeto: [21, 23.5, 19], pinheiro: [24, 26], jovem: [5.5, 6.5], seca: [15, 11], amieiro: [12, 10.5] };
    const CROWN = { abeto: 3.2, pinheiro: 3.4, jovem: 1.7, seca: 1.0, amieiro: 3.4 };
    // 1) arvores grandes numa grade com sorteio (densidade muda com manchas, clareirinhas e distancia)
    const RMAX = 590, G0 = 3.7, passoDe = r => r < 120 ? 3.7 : r < 350 ? 4.4 : 5.6;
    for (let z0 = -RMAX; z0 < RMAX; z0 += G0) {
      for (let x0 = -RMAX; x0 < RMAX; x0 += G0) {
        const x = x0 + (R() - 0.5) * G0 * 0.92, z = z0 + (R() - 0.5) * G0 * 0.92;
        const r = Math.hypot(x, z); if (r < 18.6 || r > RMAX) continue;
        const nM = P.fbm(x * 0.011 + 40, z * 0.011 - 17, 3), nD = P.fbm(x * 0.045, z * 0.045, 2), pd = passoDe(r);
        let p = (0.55 + 0.75 * nD) * Math.pow(G0 / pd, 2) * q;
        if (r > 85 && nM < 0.36) p *= sm(0.28, 0.36, nM) * 0.85; // clareirinhas e campos ralos la embaixo
        if (R() > p) continue;
        const eD = T().pertoEstrada(x, z).d; let esp2 = escolher(x, z, r, eD), va2 = R() * ESPECIES[espIdx[esp2]].n | 0;
        let s = (esp2 === 'jovem' ? 0.35 + R() * 0.8 : 0.72 + R() * 0.45) * (r > 350 ? 1.05 : 1);
        if (r < 125) {
          const teto = tetoCabine(x, z, r, chaoAntes(x, z));
          if (ALT[esp2][va2] * s > teto) {
            s = teto / ALT[esp2][va2];
            // na beira da clareira, em vez de um abeto grande encolhido, um abeto jovem cheio ate o chao
            if (s < 0.55 && esp2 !== 'jovem' && esp2 !== 'seca' && R() < 0.7) { esp2 = 'jovem'; va2 = R() * 2 | 0; s = Math.min(1.35, teto / ALT.jovem[va2]); }
            if (s < 0.3) continue;
          }
        }
        const raio = CROWN[esp2] * s;
        if (!F.livre(x, z, raio)) continue;
        if (r < 125) s = Math.min(s, tetoCabine(x, z, r, F.alturaChao(x, z)) / ALT[esp2][va2]); // (a rampa da estrada subiu o chao de algumas)
        add({ e: espIdx[esp2], va: va2, x, z, y: 0, r, s, ry: R() * 6.283, eD });
      }
    }
    // 2) pinheirinhos e mudas na beira da clareira e da estrada (o sub-bosque baixo)
    for (let k = 0; k < 900 * q; k++) {
      const perto = R() < 0.55, a = R() * 6.283, r = perto ? 17.8 + Math.pow(R(), 1.3) * 40 : 20 + R() * 140, x = Math.cos(a) * r, z = Math.sin(a) * r + (perto ? 0 : 30);
      const eD = T().pertoEstrada(x, z).d; if (!perto && eD > 14) continue; if (eD < 3.6) continue;
      if (!F.livre(x, z, 0.4, true)) continue;
      add({ e: espIdx.jovem, va: R() * 2 | 0, x, z, y: 0, r: Math.hypot(x, z), s: 0.1 + Math.pow(R(), 1.6) * 0.38, ry: R() * 6.283, eD, muda: true });
    }
    // altura e cor de cada uma
    const TONS = [[0.92, 1.1, [0.04, 0.02, -0.02]], [0.9, 1.08, [0.06, 0.05, -0.04]], [0.92, 1.12, [0.03, 0.04, 0]], [0.85, 1.05, [0.02, 0.01, 0]], [0.9, 1.1, [0.05, 0.06, -0.03]]];
    lista.forEach(t => {
      t.y = F.alturaChao(t.x, t.z) - (t.r > 300 ? 0.6 : 0.15);
      const tn = TONS[t.e], b = mix(tn[0], tn[1], R()), j = (R() - 0.5) * 2;
      t.cor = [b * (1 + tn[2][0] * j), b * (1 + tn[2][1] * j * 0.5), b * (1 + tn[2][2] * j)];
      if (t.e === espIdx.abeto && t.va === 2) t.cor[2] *= 1.04;
    });
    // 3) floresta distante (so impostor) ate os morros
    const longe = [], qL = CFG.longe[N];
    for (let k = 0; k < 14000 * qL; k++) {
      const a = R() * 6.283, r = 590 + R() * 120, x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (T().pertoEstrada(x, z).d < 6) continue; const nM = P.fbm(x * 0.011 + 40, z * 0.011 - 17, 3); if (nM < 0.33 && R() < 0.7) continue;
      const esp = R() < 0.22 ? 'pinheiro' : R() < 0.04 ? 'seca' : 'abeto';
      longe.push({ e: espIdx[esp], va: R() * ESPECIES[espIdx[esp]].n | 0, x, z, y: F.alturaChao(x, z) - 0.8, s: 0.8 + R() * 0.45, ry: R() * 6.283, cor: [0.85 + R() * 0.25, 0.88 + R() * 0.25, 0.85 + R() * 0.2] });
    }
    F.lista = lista; F.longe = longe; F.espIdx = espIdx;
    // densidade das copas no chao (escurece embaixo das arvores)
    const gP = F.gPerto, nC = gP.seg + 1, copa = new Float32Array(nC * nC);
    lista.forEach(t => {
      if (!gP.dentro(t.x, t.z)) return; const rc = CROWN[ESPECIES[t.e].id] * t.s * 1.1, i0 = Math.floor((t.x - gP.cx + gP.tam / 2 - rc) / gP.passo), i1 = Math.ceil((t.x - gP.cx + gP.tam / 2 + rc) / gP.passo), j0 = Math.floor((t.z - gP.cz + gP.tam / 2 - rc) / gP.passo), j1 = Math.ceil((t.z - gP.cz + gP.tam / 2 + rc) / gP.passo);
      const peso = t.e === espIdx.seca ? 0.15 : t.muda ? 0.25 : 1;
      for (let j = Math.max(0, j0); j <= Math.min(nC - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(nC - 1, i1); i++) { const x = i * gP.passo - gP.tam / 2 + gP.cx, z = j * gP.passo - gP.tam / 2 + gP.cz, d = Math.hypot(x - t.x, z - t.z) / rc; if (d < 1) copa[j * nC + i] += (1 - d * d) * peso; }
    });
    F.copa = copa;
    return F;
  };
  // cor do chao por vertice: [r, g, b] (multiplica a textura) e mistura [clareira, variacao]
  F.gramaEm = function (x, z) {
    const r = Math.hypot(x, z), e = T().pertoEstrada(x, z).d;
    let zona = 1 - sm(17.5, 21.5, r);
    zona = Math.max(zona, sm(2.7, 3.5, e) * (1 - sm(5.5, 9, e)) * 0.85);
    zona *= sm(0.4, 3.2, Math.max(Math.abs(x) - 4.8, Math.abs(z) - 3.8)) * sm(8, 10.5, Math.hypot(x - 10.5, z - 9.5));
    if (zona <= 0 || e < 2.7) return 0;
    const n = P.fbm(x * 0.09 + 7, z * 0.09 - 2, 3), n2 = P.fbm(x * 0.35, z * 0.35, 2);
    return zona * sm(0.36, 0.56, n + (n2 - 0.5) * 0.25);
  };
  F.pradoEm = (x, z) => { const r = Math.hypot(x, z); if (r < 82) return 0; return (1 - sm(0.27, 0.35, P.fbm(x * 0.011 + 40, z * 0.011 - 17, 3))) * sm(82, 96, r); };
  F.chaoEm = function (x, z, perto) {
    const r = Math.hypot(x, z), e = T().pertoEstrada(x, z).d, n = P.fbm(x * 0.03, z * 0.03, 3), n2 = P.fbm(x * 0.006 + 5, z * 0.006 - 3, 3);
    let clar = 1 - sm(16.5, 20.5, r + (n - 0.5) * 3);
    clar = Math.max(clar, (1 - sm(3.0, 4.6, e)) * 0.85);
    const dp = Math.hypot(x - 10.5, z - 9.5); clar = Math.max(clar, 1 - sm(8.5, 11, dp));
    let ao = 1;
    if (perto && F.copa) { const g = F.gPerto, i = Math.round((x - g.cx + g.tam / 2) / g.passo), j = Math.round((z - g.cz + g.tam / 2) / g.passo); if (i >= 0 && j >= 0 && i <= g.seg && j <= g.seg) ao = 1 - 0.42 * sm(0, 1.6, F.copa[j * (g.seg + 1) + i]); }
    else if (!perto) ao = r < 700 ? 0.68 : 0.8;
    const brilho = (0.82 + n * 0.36) * ao, musgo = sm(0.55, 0.75, n2) * (1 - clar);
    let c = [brilho * (1 - musgo * 0.18), brilho * (1 + musgo * 0.12), brilho * (1 - musgo * 0.22)];
    if (r > 260 && !perto) c = c.map((v, k) => v * [0.62, 0.7, 0.6][k]);
    let gr = F.gramaEm(x, z);
    gr = Math.max(gr, F.pradoEm(x, z) * 0.95); // campinhos la embaixo
    return { c, m: [clar, sm(0.38, 0.62, P.fbm(x * 0.015 + 11, z * 0.015 + 4, 2)), gr] };
  };
  // o trecho do three.js que le o mapa de relevo, trocando de onde ele vem. (o texto dos #include so e aberto depois do
  // onBeforeCompile: trocar direto a linha 'vec3 mapN = ...' nao pegava, e a estrada ficava com o relevo dos gravetos da mata)
  const relevoDe = de => THREE.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vUv ).xyz * 2.0 - 1.0;\n\tmapN', de + ' * 2.0 - 1.0;\n\tmapN');
  // ---------------- estacionamento: pedras de varios tamanhos, cada uma com sombra e volume
  function texCascalho(S) {
    const r = P.rng(77), c = tela(S, S), h = tela(S, S), g = c.getContext('2d'), gh = h.getContext('2d'), k = S / 1024;
    const cores = [[122, 116, 106], [100, 96, 91], [134, 121, 104], [88, 84, 79], [146, 141, 132], [112, 99, 84], [103, 104, 108]], CT = [];
    g.fillStyle = '#4d463b'; g.fillRect(0, 0, S, S); gh.fillStyle = '#2c2c2c'; gh.fillRect(0, 0, S, S);
    const traco = (G, X, Y, e) => { const n = CT.length, p = i => CT[(i + n) % n], m = i => [X + (p(i)[0] + p(i + 1)[0]) / 2 * e, Y + (p(i)[1] + p(i + 1)[1]) / 2 * e]; G.beginPath(); G.moveTo(...m(-1)); for (let i = 0; i < n; i++) { const q = m(i); G.quadraticCurveTo(X + p(i)[0] * e, Y + p(i)[1] * e, q[0], q[1]); } G.fill(); };
    const pedra = (x, y, q) => {
      const n = 6 + (r() * 4 | 0), a0 = r() * 6.283, e = 0.6 + r() * 0.4, ro = r() * 3.14, co = Math.cos(ro), si = Math.sin(ro), cor = cores[r() * 7 | 0], b = 0.78 + r() * 0.44; CT.length = 0;
      for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283, w = q * (0.95 + r() * 0.38), px = Math.cos(a) * w, py = Math.sin(a) * w * e; CT.push([px * co - py * si, px * si + py * co]); }
      const t = f => rgb(cor[0] * b * f, cor[1] * b * f, cor[2] * b * f), alt = Math.min(250, 92 + q / k * 9);
      emVolta(S, S, x, y, q * 1.7, (X, Y) => {
        g.fillStyle = 'rgba(16,12,8,.6)'; traco(g, X + q * 0.10, Y + q * 0.17, 1.12);
        if (q > 4 * k) { const gr = g.createRadialGradient(X - q * 0.3, Y - q * 0.35, q * 0.08, X, Y, q * 1.15); gr.addColorStop(0, t(1.2)); gr.addColorStop(0.6, t(1)); gr.addColorStop(1, t(0.62)); g.fillStyle = gr; } else g.fillStyle = t(0.95);
        traco(g, X, Y, 1);
        const gg = gh.createRadialGradient(X, Y, 0, X, Y, q * 1.12); gg.addColorStop(0, rgb(alt, alt, alt)); gg.addColorStop(0.62, rgb(alt * 0.9, alt * 0.9, alt * 0.9)); gg.addColorStop(1, rgb(56, 56, 56)); gh.fillStyle = gg; traco(gh, X, Y, 1);
      });
    };
    for (const [n, a, b] of [[4600, 2, 2.6], [2300, 4.5, 4.5], [430, 9, 7], [54, 16, 10]]) for (let i = 0; i < n; i++) pedra(r() * S, r() * S, (a + r() * b) * k);
    { const im = g.getImageData(0, 0, S, S), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (r() - 0.5) * 16; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); }
    return { map: texDe(c, true, true), normal: texDe(normalDe(h, 1.9 * Math.max(1, k * 1.4), true), false, true) };
  }
  // quanto de cascalho, de terra socada pelos pneus e de oleo tem em cada ponto do estacionamento (18 x 18 m)
  function mascaraPatio(cx, cz) {
    const S = 256, c = tela(S, S), g = c.getContext('2d'), im = g.createImageData(S, S), d = im.data, cv = T().curvaEstrada(), pts = []; for (let i = 0; i <= 44; i++) { const p = cv.getPointAt(1 - i / 44 * 0.032); pts.push(p.x - cx, p.z - cz); }
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x = (i + 0.5) / S * 18 - 9, z = (j + 0.5) / S * 18 - 9, dd = Math.hypot(x, z); let q = 1e9, m = 0; for (let k = 0; k < pts.length; k += 2) { const e = (x - pts[k]) * (x - pts[k]) + (z - pts[k + 1]) * (z - pts[k + 1]); if (e < q) { q = e; m = k; } } q = Math.sqrt(q);
      const n1 = P.fbm(x * 0.55 + 31, z * 0.55 + 7, 3), n2 = P.fbm(x * 1.9 + 3, z * 1.9 - 5, 2), dens = 1 - sm(6.6, 8.7, dd + (n1 - 0.5) * 3.2);
      const pneu = (1 - sm(0.10, 0.34, Math.abs(q - 0.80) + (n2 - 0.5) * 0.16)) * sm(0, 6, m) * 0.9, solta = sm(0.62, 0.80, n1) * 0.55;
      const oleo = Math.max(1 - sm(0.10, 0.42, Math.hypot(x - pts[12] - 0.15, z - pts[13]) + (n2 - 0.5) * 0.3), (1 - sm(0.05, 0.2, Math.hypot(x - pts[16], z - pts[17] - 0.3) + (n2 - 0.5) * 0.2)) * 0.7) * 0.8;
      const o = (j * S + i) * 4; d[o] = dens * 255; d[o + 1] = Math.max(pneu, solta) * 255; d[o + 2] = oleo * 255; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0); const t = texDe(c, false, false); t.flipY = false; return t;
  }
  F.matCascalho = function (cx, cz) {
    const t = texCascalho(F.N === 0 ? 512 : 1024), masc = mascaraPatio(cx, cz), m = new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, normalScale: new THREE.Vector2(1, 1), color: 0xcfc7b9, roughness: 0.96, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
    m.onBeforeCompile = sh => {
      sh.uniforms.masc = { value: masc };
      sh.fragmentShader = `uniform sampler2D masc; float caH(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 4375.85); }
        float caN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(caH(i), caH(i + vec2(1., 0.)), f.x), mix(caH(i + vec2(0., 1.)), caH(i + vec2(1., 1.)), f.x), f.y); }\n` + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec2 pP = vUv * 2.1; vec3 mk = texture2D(masc, pP / 18. + .5).rgb; vec2 uvT = vec2(vUv.y, -vUv.x) * .77 + .31; float mB = smoothstep(.42, .58, caN(pP * 1.1 + 7.));
          vec4 tP = mix(texture2D(map, vUv), texture2D(map, uvT), mB); float alP = dot(tP.rgb, vec3(.34)); vec4 texelColor = mapTexelToLinear(tP);
          texelColor.rgb *= .74 + .46 * caN(pP * .42) + .16 * caN(pP * 2.6);
          float terra = clamp(mk.g * 1.15 - max(alP - .42, 0.) * .9, 0., .82); texelColor.rgb = mix(texelColor.rgb, vec3(.085, .064, .042) * (.7 + .6 * caN(pP * 9.)), terra);
          texelColor.rgb *= 1. - .72 * mk.b; diffuseColor *= texelColor; diffuseColor.a = smoothstep(.40, .56, mk.r + (alP - .40) * 1.5 * (1. - mk.r) * step(.02, mk.r));`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .42, mk.b * .8);')
        .replace('#include <normal_fragment_maps>', relevoDe('mix(vec3(.5, .5, 1.), mix(texture2D( normalMap, vUv ).xyz, vec3(1. - texture2D( normalMap, uvT ).y, texture2D( normalMap, uvT ).x, texture2D( normalMap, uvT ).z), mB), 1. - .75 * terra)'));
    };
    m.customProgramCacheKey = () => 'cascalhoPatio'; return m;
  };

  // material do chao: floresta (duas escalas, para nao repetir) + clareira, com relevo nas duas
  // a estrada inteira numa mascara (140 x 620 m). Longe da torre a malha do chao tem 20 m entre um ponto e outro e a cor
  // dos vertices nao da conta: a caminhonete comecava a viagem andando no meio do mato, sem estrada nenhuma
  function mascaraEstrada() {
    const W = 256, H = 1024, c = tela(W, H), g = c.getContext('2d'), cv = T().curvaEstrada();
    g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.scale(W / 140, H / 620); g.translate(10, 0); g.lineCap = g.lineJoin = 'round';
    for (const [larg, cor] of [[9, 'rgba(255,255,255,.22)'], [7.6, 'rgba(255,255,255,.4)'], [6, '#fff'], [1, 'rgba(0,0,0,.4)']]) { g.lineWidth = larg; g.strokeStyle = cor; g.beginPath(); for (let i = 0; i <= 420; i++) { const p = cv.getPoint(i / 420); if (i) g.lineTo(p.x, p.z); else g.moveTo(p.x, p.z); } g.stroke(); }
    const t = texDe(c, false, false); t.flipY = false; return t;
  }
  F.matChao = function () {
    if (F._matChao) return F._matChao;
    const S = CFG.chao[F.N], tf = texChaoFloresta(S), tc = texChaoClareira(S), tg = texChaoGrama(S), mE = mascaraEstrada();
    const m = new THREE.MeshStandardMaterial({ map: tf.map, normalMap: tf.normal, normalScale: new THREE.Vector2(1, 1), vertexColors: true, roughness: 0.97, metalness: 0 });
    m.onBeforeCompile = sh => {
      sh.uniforms.mapa2 = { value: tc.map }; sh.uniforms.normal2 = { value: tc.normal }; sh.uniforms.mapa3 = { value: tg.map }; sh.uniforms.normal3 = { value: tg.normal }; sh.uniforms.estrada = { value: mE };
      sh.vertexShader = 'attribute vec3 mist; varying vec3 vMist; varying vec2 vMundo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vMist = mist; vMundo = (modelMatrix * vec4(position, 1.0)).xz;');
      if (J.leve) { // Modo desempenho: uma leitura de cada chao (floresta, clareira, capim) e so
        sh.fragmentShader = 'uniform sampler2D estrada; uniform sampler2D mapa2; uniform sampler2D mapa3; varying vec3 vMist; varying vec2 vMundo;\n' + sh.fragmentShader.replace('#include <map_fragment>', `
          float est = texture2D(estrada, (vMundo + vec2(10., 0.)) / vec2(140., 620.)).r; vec4 tC = texture2D(mapa2, vMundo / 4.1); est = smoothstep(.12, .62, est + (tC.g - .45) * .7 * est);
          vec4 texelColor = mapTexelToLinear(mix(mix(texture2D(map, vUv), tC, max(vMist.x, est * .92)), texture2D(mapa3, vMundo / 4.6), vMist.z * (1. - est)));
          texelColor.rgb *= 1. + .55 * est * smoothstep(150., 172., vMundo.y); diffuseColor *= texelColor;`); J.leve.semLampadas(sh); return;
      }
      sh.fragmentShader = 'uniform sampler2D estrada; uniform sampler2D mapa2; uniform sampler2D normal2; uniform sampler2D mapa3; uniform sampler2D normal3; varying vec3 vMist; varying vec2 vMundo;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `
          vec2 uvB = vMundo / 23.0 + vec2(0.37, 0.71);
          vec4 tF = mix(texture2D(map, vUv), texture2D(map, uvB), vMist.y);
          vec4 tC = texture2D(mapa2, vMundo / 4.1);
          vec4 tG = mix(texture2D(mapa3, vMundo / 4.6), texture2D(mapa3, vMundo / 29.0 + 0.3), 0.35);
          float est = texture2D(estrada, (vMundo + vec2(10., 0.)) / vec2(140., 620.)).r; est = smoothstep(.12, .62, est + (tC.g - .45) * .7 * est);
          float cl = max(vMist.x, est * .92), gr3 = vMist.z * (1. - est);
          vec4 texelColor = mapTexelToLinear(mix(mix(tF, tC, cl), tG, gr3));
          texelColor.rgb *= 1. + .55 * est * smoothstep(150., 172., vMundo.y);
          diffuseColor *= texelColor;`)
        .replace('#include <normal_fragment_maps>', relevoDe('mix(mix(mix(texture2D( normalMap, vUv ).xyz, texture2D( normalMap, uvB ).xyz, vMist.y), texture2D( normal2, vMundo / 4.1 ).xyz, cl), texture2D( normal3, vMundo / 4.6 ).xyz, gr3)'));
    };
    m.customProgramCacheKey = () => 'chaoFloresta5';
    return (F._matChao = m);
  };

  // ================================================================ criar: modelos, impostores, instancias e niveis de detalhe
  let EST = null; F._marca = 0;
  F.criar = function (grupo, renderer) {
    const N = F.N, dens = CFG.dens[N], S = CFG.tex[N], qc = CFG.casca[N];
    const atlas = texFolhagem(S);
    const cascas = {}; for (const k in CASCA) { semear(k.length * 97); cascas[k] = CASCA[k](qc); }
    const matFol = comVento(new THREE.MeshStandardMaterial({ map: atlas, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.82, metalness: 0 }), true, 'f');
    if (renderer && renderer.capabilities.isWebGL2 && N > 0) { matFol.alphaToCoverage = true; }
    const matMad = {}; for (const k in cascas) matMad[k] = comVento(new THREE.MeshStandardMaterial({ map: cascas[k].map, normalMap: cascas[k].normalMap, normalScale: new THREE.Vector2(1.2, 1.2), vertexColors: true, roughness: 0.94, metalness: 0 }), false, 'm');
    const sombraFol = sombraDe(atlas), sombraMad = sombraDe(null);
    // modelos (uma vez so)
    const modelos = [], chaveDe = {}, mats = [];
    ESPECIES.forEach((e, ei) => { for (let v = 0; v < e.n; v++) { semear(1000 + ei * 37 + v * 7); chaveDe[ei + '_' + v] = modelos.length; const md = e.gerar(v, dens); md.ei = ei; md.casca = e.casca; modelos.push(md); mats.push({ casca: cascas[e.casca].map, folhas: atlas }); } });
    // impostores desenhados do proprio modelo
    let imp = null;
    try { if (renderer) imp = assarImpostores(renderer, modelos, mats, N); } catch (err) { console.warn('impostores', err); imp = null; }
    const impLeve = sh => { // Modo desempenho: a foto da arvore so le a textura; sol, lua e ceu entram pelos vertices
      sh.vertexShader = 'varying vec3 vLuz;\n' + sh.vertexShader.replace('#include <common>', '#include <common>\n#include <lights_pars_begin>').replace('#include <fog_vertex>', `#include <fog_vertex>
        { vec3 nL = normalize( transformedNormal ); if ( dot( nL, mvPosition.xyz ) > 0.0 ) nL = - nL; GeometricContext gL; gL.normal = nL; vLuz = ambientLightColor;
        #if NUM_HEMI_LIGHTS > 0
          vLuz += getHemisphereLightIrradiance( hemisphereLights[ 0 ], gL );
        #endif
        #if NUM_DIR_LIGHTS > 0
          vLuz += clamp( dot( nL, directionalLights[ 0 ].direction ), 0.0, 1.0 ) * directionalLights[ 0 ].color;
        #endif
        }`);
      const f = sh.fragmentShader, a = f.indexOf('#include <lights_physical_fragment>'), b = f.indexOf('#include <aomap_fragment>'), c = f.indexOf('vec3 outgoingLight'); if (a < 0 || b < 0 || c < 0) return;
      sh.fragmentShader = 'varying vec3 vLuz;\n' + f.slice(0, a) + '\n vec3 outgoingLight = diffuseColor.rgb * vLuz;' + f.slice(f.indexOf(';', c) + 1);
    };
    const matImp = imp ? comVento(new THREE.MeshStandardMaterial({ map: imp.cor, normalMap: imp.normal, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.88, metalness: 0 }), false, 'i', sh => {
      sh.vertexShader = 'varying float vTopoI;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vTopoI = objectNormal.y > 0.5 ? abs(dot(normalize(transformedNormal), normalize(-mvPosition.xyz))) : -1.0;');
      sh.fragmentShader = 'varying float vTopoI;\n' + sh.fragmentShader.replace('#include <alphatest_fragment>', 'if (vTopoI > -0.5) diffuseColor.a *= smoothstep(0.3, 0.62, vTopoI);\n#include <alphatest_fragment>'); if (J.leve) impLeve(sh);
    }) : null;
    if (matImp && renderer && renderer.capabilities.isWebGL2 && N > 0) matImp.alphaToCoverage = true;
    const geoImp = imp ? modelos.map((md, i) => geoImpostor(imp.itens[i], md.H)) : null;
    // instancias
    const lista = F.lista, mats16 = new Float32Array(lista.length * 16), cores = new Float32Array(lista.length * 3), m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), sc = V(), pos = V();
    lista.forEach((t, i) => { qq.setFromAxisAngle(UP, t.ry); m4.compose(pos.set(t.x, t.y, t.z), qq, sc.set(t.s, t.s * (0.94 + (i % 7) * 0.02), t.s)); m4.toArray(mats16, i * 16); cores.set(t.cor, i * 3); t.mi = chaveDe[t.e + '_' + t.va]; t.lod = 2; });
    const capL0 = [260, 700, 1000, 1400][N], capL1 = [1200, 2600, 3400, 4400][N];
    const conj = modelos.map((md, mi) => {
      const meus = lista.filter(t => t.mi === mi), cria = (geo, mat, cap, din) => { if (!geo || !cap) return null; const im = new THREE.InstancedMesh(geo, mat, cap); im.setColorAt(0, new THREE.Color(1, 1, 1)); im.count = 0; im.frustumCulled = false; if (din) { im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.instanceColor.setUsage(THREE.DynamicDrawUsage); } grupo.add(im); return im; };
      const c0 = Math.min(meus.length, capL0), c1 = Math.min(meus.length, capL1);
      const o = { md, n: meus.length, L0m: cria(md.lod0.mad, matMad[md.casca], c0, true), L0f: cria(md.lod0.fol, matFol, c0, true), L1m: cria(md.lod1.mad, matMad[md.casca], c1, true), L1f: cria(md.lod1.fol, matFol, c1, true), L2: null, cap0: c0, cap1: c1 };
      [o.L0m, o.L0f].forEach(im => { if (im) im.receiveShadow = true; });
      if (geoImp && meus.length) { o.L2 = cria(geoImp[mi], matImp, meus.length, true); meus.forEach((t, k) => { t.i2 = k; o.L2.instanceMatrix.array.set(mats16.subarray(t.i * 16, t.i * 16 + 16), k * 16); o.L2.instanceColor.array.set(cores.subarray(t.i * 3, t.i * 3 + 3), k * 3); }); o.L2.count = meus.length; o.L2.instanceMatrix.needsUpdate = true; o.L2.instanceColor.needsUpdate = true; }
      return o;
    });
    if (J.leve) conj.forEach(o => { [o.L0m, o.L0f, o.L1m, o.L1f].forEach(m => { if (m) m.renderOrder = 1; }); if (o.L2) { o.L2.renderOrder = 2; o.rec = J.leve.recorte([o.L2], { celula: 18 }); } }); // (ordem: torre, arvores de perto, arvores de longe, chao e por ultimo o ceu: o que fica escondido nao e pintado)
    // sombra das arvores perto da torre: copia leve (nivel do meio) que so aparece na passada de sombra
    const caixaSombra = J.leve ? [] : lista.filter(t => Math.hypot(t.x - 1, t.z - 1) < 44);
    modelos.forEach((md, mi) => {
      const meus = caixaSombra.filter(t => t.mi === mi); if (!meus.length) return;
      [[md.lod1.mad, sombraMad, matMad[md.casca]], [md.lod1.fol, sombraFol, matFol]].forEach(([geo, sd, mat]) => {
        if (!geo) return; const im = new THREE.InstancedMesh(geo, mat, meus.length); meus.forEach((t, k) => { im.instanceMatrix.array.set(mats16.subarray(t.i * 16, t.i * 16 + 16), k * 16); im.setColorAt(k, BRANCO); });
        im.castShadow = true; im.receiveShadow = false; im.frustumCulled = false; im.customDepthMaterial = sd; im.userData.n = meus.length;
        im.onBeforeRender = () => { im.count = 0; }; im.onAfterRender = () => { im.count = im.userData.n; }; grupo.add(im);
      });
    });
    // floresta distante e nos morros: so impostores, fixos
    if (geoImp) {
      const todos = F.longe.concat(F.morroArv || []);
      modelos.forEach((md, mi) => {
        const meus = todos.filter(t => chaveDe[t.e + '_' + t.va] === mi); if (!meus.length) return;
        const im = new THREE.InstancedMesh(geoImp[mi], matImp, meus.length), cor = new THREE.Color();
        meus.forEach((t, k) => { qq.setFromAxisAngle(UP, t.ry); m4.compose(pos.set(t.x, t.y, t.z), qq, sc.set(t.s, t.s, t.s)); im.setMatrixAt(k, m4); im.setColorAt(k, cor.setRGB(t.cor[0], t.cor[1], t.cor[2])); });
        im.frustumCulled = false; grupo.add(im); if (J.leve) { im.renderOrder = 3; J.leve.recorte([im], { celula: 90 }); }
      });
    }
    // grade espacial para achar rapido as arvores perto da camera
    const CEL = 32, celulas = new Map();
    lista.forEach(t => { const k = Math.floor(t.x / CEL) * 100000 + Math.floor(t.z / CEL); if (!celulas.has(k)) celulas.set(k, []); celulas.get(k).push(t); });
    EST = { conj, lista, mats16, cores, celulas, CEL, ult: null, f: 1, dirUlt: V(0, 0, -1), ativos: [], forcar: true };
    // colisao dos troncos onde da para andar
    lista.forEach(t => { if (Math.hypot(t.x, t.z - 4) < 38 || (t.eD < 9 && t.z < 84)) { const md = modelos[t.mi], rr = Math.max(0.12, md.r1m * t.s * 0.9); if (t.muda && t.s < 0.2) return; P.fis.parede(t.x - rr, t.y - 1, t.z - rr, t.x + rr, t.y + 6, t.z + rr, 'arvore'); } });
    F.modelos = modelos; F.matFol = matFol; F.matMad = matMad; F.atlas = atlas; F.cascas = cascas; F.sombraFol = sombraFol; F.sombraMad = sombraMad;
    criarSubBosque(grupo);
    return { lista, perto: lista.filter(t => t.r < 48), longe: F.longe };
  };
  // troca de nivel de detalhe: so quando a camera anda uns metros, gira com zoom ou muda o zoom
  const _f = V();
  F.atualizar = function (cam) {
    const E = EST; if (!E) return;
    const p = cam.position, zoom = Math.max(1, Math.min(3.2, 68 / cam.fov));
    cam.getWorldDirection(_f);
    const L = !!J.leve, andou = !E.ult || p.distanceToSquared(E.ult) > (L ? 2 : 20), mudouZoom = Math.abs(zoom - E.f) / E.f > 0.12, girou = (L || zoom > 1.3) && _f.dot(E.dirUlt) < 0.995;
    if (!andou && !mudouZoom && !girou && !E.forcar) return;
    E.forcar = false; E.ult = (E.ult || V()).copy(p); E.f = zoom; E.dirUlt.copy(_f);
    const N = F.N, r0 = CFG.raio0[N] * zoom, r1 = CFG.raio1[N] * Math.min(zoom, 2.2), cone = L || zoom > 1.3 ? Math.cos(Math.min(1.2, (cam.fov * cam.aspect * 0.5 + 6) * Math.PI / 180)) : -2;
    E.conj.forEach(o => { o.k0 = 0; o.k1 = 0; o.mud = false; });
    const novos = [], CEL = E.CEL, c0 = Math.floor((p.x - r1) / CEL), c1 = Math.floor((p.x + r1) / CEL), d0 = Math.floor((p.z - r1) / CEL), d1 = Math.floor((p.z + r1) / CEL);
    const marca = ++F._marca;
    for (let ci = c0; ci <= c1; ci++) for (let di = d0; di <= d1; di++) {
      const cel = E.celulas.get(ci * 100000 + di); if (!cel) continue;
      for (const t of cel) {
        const md = E.conj[t.mi].md, dx = t.x - p.x, dz = t.z - p.z, dy = t.y + md.H * t.s * 0.5 - p.y, d = Math.sqrt(dx * dx + dz * dz + dy * dy * 0.6);
        let lod = d < r0 + (t.lod === 0 ? 3 : 0) ? 0 : d < r1 + (t.lod <= 1 ? 4 : 0) ? 1 : 2;
        if (L && lod < 2 && d > 5 && (dx * _f.x + dy * _f.y + dz * _f.z) / d < cone) lod = 2; // (fora da visao: nem a arvore nem a foto)
        else if (lod < 2 && cone > -1 && d > 18 && (dx * _f.x + dy * _f.y + dz * _f.z) / d < cone) lod = d < CFG.raio0[N] ? 0 : d < CFG.raio1[N] ? 1 : 2;
        const o = E.conj[t.mi];
        if (lod === 0 && o.k0 >= o.cap0) lod = 1; if (lod === 1 && o.k1 >= o.cap1) lod = 2;
        if (lod === 0) { if (o.L0m) copiar(o.L0m, o.k0, t); if (o.L0f) copiar(o.L0f, o.k0, t); o.k0++; }
        else if (lod === 1) { if (o.L1m) copiar(o.L1m, o.k1, t); if (o.L1f) copiar(o.L1f, o.k1, t); o.k1++; }
        if (lod !== t.lod && o.L2) { ponto2(o, t, lod === 2); o.mud = true; }
        t.lod = lod; t.marca = marca; if (lod < 2) novos.push(t);
      }
    }
    // quem estava perto e agora ficou longe volta para o impostor
    for (const t of E.ativos) if (t.marca !== marca && t.lod !== 2) { const o = E.conj[t.mi]; t.lod = 2; if (o.L2) { ponto2(o, t, true); o.mud = true; } }
    E.ativos = novos;
    E.conj.forEach(o => {
      for (const [im, k] of [[o.L0m, o.k0], [o.L0f, o.k0], [o.L1m, o.k1], [o.L1f, o.k1]]) if (im) { im.count = k; if (L) im.visible = k > 0; if (L && !k) continue; if (L) { im.instanceMatrix.updateRange.count = k * 16; im.instanceColor.updateRange.count = k * 3; } im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
      if (o.mud && o.L2 && !o.rec) o.L2.instanceMatrix.needsUpdate = true;
    });
  };
  function copiar(im, k, t) { im.instanceMatrix.array.set(EST.mats16.subarray(t.i * 16, t.i * 16 + 16), k * 16); im.instanceColor.array.set(EST.cores.subarray(t.i * 3, t.i * 3 + 3), k * 3); }
  const ZERO16 = new Float32Array(16), BRANCO = new THREE.Color(1, 1, 1);
  function ponto2(o, t, mostrar) { if (o.rec) { o.rec.esconde(t.i2, !mostrar); return; } o.L2.instanceMatrix.array.set(mostrar ? EST.mats16.subarray(t.i * 16, t.i * 16 + 16) : ZERO16, t.i2 * 16); }
  F.forcar = () => { if (EST) EST.forcar = true; }; F.CFG = CFG; F._est = () => EST;

  // ================================================================ sub-bosque
  function criarSubBosque(grupo) {
    const N = F.N, q = CFG.sub[N], m4 = new THREE.Matrix4(), qq = new THREE.Quaternion(), e = new THREE.Euler(), sc = V(), pos = V(), cor = new THREE.Color();
    semear(9090);
    const naoPode = (x, z) => { // coisas da clareira
      if (Math.abs(x) < 4.8 && Math.abs(z) < 3.8) return true; // torre
      if (Math.hypot(x - 10.5, z - 9.5) < 8.2) return true; // estacionamento
      if (Math.abs(x + 10) < 2.4 && Math.abs(z - 3) < 2.2) return true; if (Math.abs(x + 8) < 2.6 && Math.abs(z - 9) < 1.4) return true;
      if (Math.abs(x + 6.5) < 1.8 && Math.abs(z + 7.5) < 1.6) return true; if (Math.abs(x + 4) < 1.7 && Math.abs(z - 12) < 1.5) return true;
      if (Math.hypot(x - 14, z + 6) < 0.8 || Math.hypot(x - 17.8, z - 25) < 2) return true;
      for (const c of CORREDORES) if (c[4] < 2 && distSeg(x, z, c[0], c[1], c[2], c[3]) < 0.9 && Math.hypot(x, z) > 15) return true;
      return false;
    };
    const instancias = (geo, mat, itens, o) => {
      if (!itens.length || !geo) return null; const im = new THREE.InstancedMesh(geo, mat, itens.length);
      itens.forEach((it, k) => { e.set(it.rx || 0, it.ry || 0, it.rz || 0); qq.setFromEuler(e); m4.compose(pos.set(it.x, it.y, it.z), qq, sc.set(it.s, it.s * (it.sy || 1), it.s)); im.setMatrixAt(k, m4); im.setColorAt(k, it.c ? cor.setRGB(it.c[0], it.c[1], it.c[2]) : BRANCO); });
      im.frustumCulled = false; im.receiveShadow = true; if (o && o.sombra) { im.castShadow = true; if (o.depth) im.customDepthMaterial = o.depth; } grupo.add(im); if (J.leve) J.leve.recorte([im], { celula: 7, alcance: 26 }); return im;
    };
    const chao = (x, z) => F.alturaChao(x, z);
    const ondePerto = (rMax, porRoad) => { for (let t = 0; t < 20; t++) { let x, z; if (!porRoad) { const a = R() * 6.283, r = 16 + Math.pow(R(), 0.8) * (rMax - 16); x = Math.cos(a) * r; z = Math.sin(a) * r; } else { const i = R() * (T().ESTRADA.length - 7) | 0, A = T().ESTRADA[i], B = T().ESTRADA[i + 1], u = R(), lado = R() < 0.5 ? -1 : 1, dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), off = 3.4 + Math.pow(R(), 1.5) * 10; x = A[0] + dx * u - dz / l * off * lado; z = A[1] + dz * u + dx / l * off * lado; } if (naoPode(x, z)) continue; return [x, z]; } return null; };
    // ---------- samambaias (frondes em arco)
    const samambaia = (nf, L) => { const m = new Malha(); for (let k = 0; k < nf; k++) { const yaw = k / nf * 6.283 + R() * 0.4, h = V(Math.cos(yaw), 0, Math.sin(yaw)), lat = V(-h.z, 0, h.x), ll = L * (0.75 + R() * 0.4), sobe = 0.75 + R() * 0.5, pts = []; for (let s = 0; s <= 4; s++) { const t = s / 4; pts.push(V().addScaledVector(h, t * ll * 0.85).add(V(0, ll * (sobe * t - 0.9 * t * t) + 0.02, 0))); }
        const u0 = UV.F[0], u1 = UV.F[2], v0 = UV.F[1], v1 = UV.F[3], w = ll * 0.34, rol = (R() - 0.5) * 0.6, la = V().copy(lat).applyAxisAngle(h, rol);
        let ia = -1, ib = -1; for (let s = 0; s <= 4; s++) { const t = s / 4, p = pts[s], ww = w * (s === 0 ? 0.3 : 1), nn = V(h.x * 0.3, 1, h.z * 0.3).normalize(), c = [0.55 + 0.45 * t, 0.55 + 0.45 * t, 0.55 + 0.45 * t]; const a = m.v(V().copy(p).addScaledVector(la, -ww / 2), nn, mix(u0, u1, t), v0, c, 0.03 * t), b = m.v(V().copy(p).addScaledVector(la, ww / 2), nn, mix(u0, u1, t), v1, c, 0.03 * t); if (s) { m.tri(ia, a, b); m.tri(ia, b, ib); } ia = a; ib = b; } }
      return m.geo(); };
    const gS = [samambaia(10, 0.95), samambaia(14, 1.15)], ferns = [[], []];
    for (let k = 0; k < 1500 * q; k++) { const pr = R() < 0.7 ? ondePerto(80) : ondePerto(0, true); if (!pr) continue; const [x, z] = pr, r = Math.hypot(x, z); if (r < 18.5 && R() < 0.85) continue; if (P.fbm(x * 0.09 + 3, z * 0.09, 2) < 0.42) continue; ferns[R() < 0.5 ? 0 : 1].push({ x, z, y: chao(x, z) - 0.03, ry: R() * 6.28, s: 0.7 + R() * 0.65, c: [0.85 + R() * 0.3, 0.9 + R() * 0.25, 0.85 + R() * 0.2] }); }
    const foraDaRua = it => T().pertoEstrada(it.x, it.z).d > 2.7 + it.s * 0.5 && Math.hypot(it.x - 20.7, it.z - 25.2) > 2.4; // nada de samambaia nem moita no meio do caminho dos carros
    gS.forEach((g, i) => instancias(g, F.matFol, ferns[i].filter(foraDaRua)));
    // ---------- arbustos de mirtilo e de amieiro novo
    const moita = (rx, ry, n, tam, uv) => { const m = new Malha(), ctr = V(0, ry * 0.55, 0), nf = p => V().subVectors(p, ctr).add(V(0, 0.5, 0)).normalize(); for (let k = 0; k < n; k++) { const a = R() * 6.283, el = Math.acos(1 - R() * 1.2), d = V(Math.sin(el) * Math.cos(a), Math.cos(el), Math.sin(el) * Math.sin(a)), c = V(d.x * rx * 0.8, ry * 0.45 + d.y * ry * 0.6, d.z * rx * 0.8), s = tam * (0.75 + R() * 0.5), dir = V(d.x, d.y * 0.4 + 0.3, d.z).normalize(), ao = 0.5 + 0.5 * cl(d.y + 0.5, 0, 1); cartao(m, V().copy(c).addScaledVector(dir, -s * 0.4), dir, latDe(dir, R() * 6.28), s, s, uv, nf, [ao, ao, ao], [ao * 1.1, ao * 1.1, ao], 0.01, 0.04); } return m.geo(); };
    const gM = [moita(0.7, 0.75, 34, 0.62, UV.I), moita(0.9, 1.1, 30, 0.85, UV.K)], moitas = [[], []];
    for (let k = 0; k < 420 * q; k++) { const pr = R() < 0.65 ? ondePerto(70) : ondePerto(0, true); if (!pr) continue; const [x, z] = pr; if (Math.hypot(x, z) < 18 && R() < 0.8) continue; const t = R() < 0.65 ? 0 : 1; moitas[t].push({ x, z, y: chao(x, z) - 0.05, ry: R() * 6.28, s: 0.7 + R() * 0.6, sy: 0.85 + R() * 0.3, c: [0.68 + R() * 0.22, 0.74 + R() * 0.2, 0.66 + R() * 0.18] }); }
    gM.forEach((g, i) => instancias(g, F.matFol, moitas[i].filter(foraDaRua)));
    // ---------- capim (clareira, beira da mata, beira e meio da estrada)
    const gC = (() => { const m = new Malha(); for (let k = 0; k < 3; k++) { const a = k * 1.047 + 0.3, dx = Math.cos(a) * 0.42, dz = Math.sin(a) * 0.42, nn = UP; const i0 = m.v(V(-dx, 0, -dz), nn, UV.H[0], UV.H[1], [0.6, 0.6, 0.6], 0), i1 = m.v(V(dx, 0, dz), nn, UV.H[2], UV.H[1], [0.6, 0.6, 0.6], 0), i2 = m.v(V(dx, 0.48, dz), nn, UV.H[2], UV.H[3], [1, 1, 1], 0.06), i3 = m.v(V(-dx, 0.48, -dz), nn, UV.H[0], UV.H[3], [1, 1, 1], 0.06); m.tri(i0, i1, i2); m.tri(i0, i2, i3); } return m.geo(); })();
    const capim = [];
    const corCapim = seco => seco ? [1.05 + R() * 0.2, 0.95 + R() * 0.15, 0.7 + R() * 0.15] : [0.75 + R() * 0.3, 0.9 + R() * 0.25, 0.7 + R() * 0.2];
    for (let k = 0; k < 6000 * q; k++) { // campinhos ate uns 60 m da estrada
      const i = R() * (T().ESTRADA.length - 3) | 0, A = T().ESTRADA[i], B = T().ESTRADA[i + 1], u = R(), dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz), off = (R() < 0.5 ? -1 : 1) * (6 + R() * 55);
      const x = A[0] + dx * u - dz / l * off, z = A[1] + dz * u + dx / l * off, pw = F.pradoEm(x, z); if (R() > pw * 0.9) continue;
      const seco = R() < 0.6; capim.push({ x, z, y: chao(x, z) - 0.02, ry: R() * 6.28, s: (0.6 + R() * 0.6) * (0.6 + 0.4 * pw), sy: 0.7 + R() * 0.8, c: corCapim(seco) });
    }
    for (let k = 0; k < 17000 * q; k++) {
      const u = R(); let x, z;
      if (u < 0.62) { const a = R() * 6.283, r = Math.sqrt(R()) * 22.5; x = Math.cos(a) * r; z = Math.sin(a) * r; }
      else if (u < 0.92) { const pr = ondePerto(0, true); if (!pr) continue; [x, z] = pr; }
      else { const i = 2 + (R() * (T().ESTRADA.length - 9) | 0), A = T().ESTRADA[i], B = T().ESTRADA[i + 1], t = R(); x = A[0] + (B[0] - A[0]) * t + (R() - 0.5) * 0.5; z = A[1] + (B[1] - A[1]) * t + (R() - 0.5) * 0.5; if (R() < 0.4) continue; }
      if (naoPode(x, z)) continue;
      const eD = T().pertoEstrada(x, z).d, meio = eD <= 1.0; if (eD > 1.0 && eD < 3.1) continue;
      let gw = 1; if (!meio) { gw = Math.max(F.gramaEm(x, z), F.pradoEm(x, z) * 0.6); if (R() > gw * 0.95 + 0.025) continue; }
      const seco = R() < 0.42; capim.push({ x, z, y: chao(x, z) - 0.02, ry: R() * 6.28, s: ((meio ? 0.45 : 0.55) + R() * 0.55) * (0.55 + 0.45 * gw), sy: 0.65 + R() * 0.7, c: corCapim(seco) });
    }
    instancias(gC, F.matFol, capim);
    // ---------- troncos caidos com musgo por cima, pontas cortadas e galhos quebrados
    const matTronco = F.matMad.abeto, matAneis = new THREE.MeshStandardMaterial({ map: texAneis(), roughness: 0.9 });
    const troncoCaido = (L, r) => { const m = new Malha(), ext = new Malha(); const cMusgo = p => { const k = cl((p.y - r * 0.2) / r, 0, 1); return [mix(1, 0.62, k), mix(1, 1.15, k), mix(1, 0.55, k)]; }; let v0 = 0; const segs = 6, pts = []; for (let s = 0; s <= segs; s++) pts.push(V(-L / 2 + s / segs * L, (R() - 0.5) * 0.06, (R() - 0.5) * 0.12));
      for (let s = 0; s < segs; s++) { const base = m.nv; v0 = tubo(m, pts[s], pts[s + 1], r * (1 - s * 0.03), r * (1 - (s + 1) * 0.03), { seg: 12, v0 }); for (let k = base; k < m.nv; k++) { const c = cMusgo(V(0, m.p[k * 3 + 1], 0)); m.c[k * 3] = c[0]; m.c[k * 3 + 1] = c[1]; m.c[k * 3 + 2] = c[2]; } }
      for (let k = 0; k < 4; k++) { const p = V().copy(pts[1 + (R() * 4 | 0)]), a = R() * 6.28, d = V(0, Math.cos(a), Math.sin(a)); tubo(m, V().copy(p).addScaledVector(d, r * 0.7), V().copy(p).addScaledVector(d, r + 0.2 + R() * 0.4).add(V((R() - 0.5) * 0.4, 0, 0)), 0.05, 0.02, { seg: 4 }); }
      for (const s of [0, segs]) { const c = pts[s], rr = r * (1 - s * 0.03), n = V(s ? 1 : -1, 0, 0), ctr = ext.v(c, n, 0.5, 0.5, [1, 1, 1]); for (let k = 0; k <= 12; k++) { const a = k / 12 * 6.283; ext.v(V(c.x, c.y + Math.cos(a) * rr, c.z + Math.sin(a) * rr), n, 0.5 + Math.cos(a) * 0.47, 0.5 + Math.sin(a) * 0.47, [1, 1, 1]); if (k) { if (s) ext.tri(ctr, ctr + k, ctr + k + 1); else ext.tri(ctr, ctr + k + 1, ctr + k); } } }
      return [m.geo(), ext.geo()]; };
    const gT = [troncoCaido(5.5, 0.32), troncoCaido(8, 0.42), troncoCaido(3.4, 0.24)], troncos = [[], [], []];
    const colide = (x, y, z, rr, alt) => { if (Math.hypot(x, z - 4) < 40 || T().pertoEstrada(x, z).d < 10 && z < 84) P.fis.parede(x - rr, y - 0.5, z - rr, x + rr, y + alt, z + rr, 'mato'); };
    for (let k = 0; k < 60 * q; k++) { const pr = R() < 0.6 ? ondePerto(85) : ondePerto(0, true); if (!pr) continue; const [x, z] = pr, r = Math.hypot(x, z); if (r < 19.5 || T().pertoEstrada(x, z).d < 4.2) continue; if (!F.livre(x, z, 1.2, true)) continue; const t = R() * 3 | 0, L = [5.5, 8, 3.4][t], ry = R() * 6.28, rr = [0.32, 0.42, 0.24][t];
      let ok = true; for (let s = -0.5; s <= 0.5; s += 0.25) { const px = x + Math.cos(ry) * L * s, pz = z - Math.sin(ry) * L * s; if (naoPode(px, pz) || T().pertoEstrada(px, pz).d < 3.8 || Math.hypot(px, pz) < 18.5) ok = false; } if (!ok) continue;
      const h0 = chao(x - Math.cos(ry) * L / 2, z + Math.sin(ry) * L / 2), h1 = chao(x + Math.cos(ry) * L / 2, z - Math.sin(ry) * L / 2), rz = Math.atan2(h1 - h0, L);
      troncos[t].push({ x, z, y: (h0 + h1) / 2 + rr * 0.55, ry, rz, s: 1 }); for (let s = -0.45; s <= 0.45; s += 0.18) { const px = x + Math.cos(ry) * L * s, pz = z - Math.sin(ry) * L * s; colide(px, chao(px, pz), pz, rr * 0.8, rr * 1.6); } }
    gT.forEach((g, i) => { instancias(g[0], matTronco, troncos[i], { sombra: true }); instancias(g[1], matAneis, troncos[i]); });
    // ---------- tocos (cortados pela companhia e quebrados)
    const toco = (r, h, cortado) => { const m = new Malha(), ext = new Malha(); tubo(m, V(0, -0.2, 0), V(0, h, 0), r * 1.25, r, { seg: 12, c1: [0.55, 0.62, 0.5], c2: [0.9, 0.9, 0.9] }); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.28 + R() * 0.5, d = V(Math.cos(a), 0, Math.sin(a)); tubo(m, V(0, h * 0.35, 0).addScaledVector(d, r * 0.7), V(0, -0.1, 0).addScaledVector(d, r * 2.1), r * 0.4, r * 0.08, { seg: 5, c1: [0.6, 0.66, 0.5] }); }
      if (cortado) { const c = ext.v(V(0, h, 0), UP, 0.5, 0.5, [1, 1, 1]); for (let k = 0; k <= 14; k++) { const a = k / 14 * 6.283; ext.v(V(Math.cos(a) * r, h + (R() - 0.5) * 0.02, Math.sin(a) * r), UP, 0.5 + Math.cos(a) * 0.47, 0.5 + Math.sin(a) * 0.47, [1, 1, 1]); if (k) ext.tri(c, c + k + 1, c + k); } }
      else for (let k = 0; k < 6; k++) { const a = k / 6 * 6.28; tubo(m, V(Math.cos(a) * r * 0.6, h - 0.05, Math.sin(a) * r * 0.6), V(Math.cos(a) * r * 0.5, h + 0.2 + R() * 0.5, Math.sin(a) * r * 0.5), r * 0.32, 0.01, { seg: 3 }); }
      return [m.geo(), ext.vazia ? null : ext.geo()]; };
    const gTo = [toco(0.38, 0.55, true), toco(0.3, 0.9, false), toco(0.46, 0.4, true)], tocos = [[], [], []];
    for (let k = 0; k < 50 * q; k++) { const pr = R() < 0.6 ? ondePerto(70) : ondePerto(0, true); if (!pr) continue; const [x, z] = pr; if (Math.hypot(x, z) < 18.2 || T().pertoEstrada(x, z).d < 3.9 || !F.livre(x, z, 0.5, true)) continue; const t = R() * 3 | 0, y = chao(x, z); tocos[t].push({ x, z, y, ry: R() * 6.28, s: 0.8 + R() * 0.5 }); colide(x, y, z, [0.38, 0.3, 0.46][t] * 0.9, 1); }
    gTo.forEach((g, i) => { instancias(g[0], F.matMad.abeto, tocos[i], { sombra: true }); if (g[1]) instancias(g[1], matAneis, tocos[i]); });
    // ---------- pedras com musgo (tambem as da clareira)
    const cp = texPedra(N === 0 ? 256 : 512), matPedra = new THREE.MeshStandardMaterial({ map: cp.map, normalMap: cp.normalMap, normalScale: new THREE.Vector2(1.6, 1.6), vertexColors: true, roughness: 0.92 });
    const pedra = (seed, achata) => { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position, rr = P.rng(seed), off = [rr() * 9, rr() * 9, rr() * 9]; const cols = new Float32Array(p.count * 3), uv = new Float32Array(p.count * 2), pesos = new Float32Array(p.count * 2);
      for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)).normalize(), n = P.fbm(v.x * 1.6 + off[0], v.z * 1.6 + v.y * 0.7 + off[1], 3), n2 = P.fbm(v.x * 4 + off[2], v.y * 4 + v.z * 3, 2), k = 0.72 + n * 0.55 + n2 * 0.15; v.multiplyScalar(k); v.y *= achata; if (v.y < -0.25) v.y = -0.25 + (v.y + 0.25) * 0.3; p.setXYZ(i, v.x, v.y, v.z); uv[i * 2] = (Math.atan2(v.z, v.x) / 6.283 + 0.5) * 3; uv[i * 2 + 1] = v.y * 1.1 + 0.5; }
      normaisSuaves(g); const nn = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { const up = nn.getY(i), mz = 0.85 * sm(0.5, 0.85, up + (P.fbm(p.getX(i) * 3 + off[0], p.getZ(i) * 3, 2) - 0.5) * 0.6), base = 0.75 + 0.25 * cl(p.getY(i) + 0.4, 0, 1); cols.set([base * mix(1, 0.6, mz), base * mix(1, 0.74, mz), base * mix(1, 0.46, mz)], i * 3); }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('peso', new THREE.BufferAttribute(pesos, 2)); return g; };
    const gP = [pedra(3, 0.62), pedra(8, 0.8), pedra(15, 0.5)], pedras = [[], [], []];
    const novaPedra = (x, z, s) => { const t = R() * 3 | 0, y = chao(x, z); pedras[t].push({ x, z, y: y - s * 0.12, ry: R() * 6.28, s, sy: 0.9 + R() * 0.3, rx: (R() - 0.5) * 0.2, rz: (R() - 0.5) * 0.2 }); if (s > 0.42) colide(x, y, z, s * 0.75, s * 0.9); };
    for (let k = 0; k < 34; k++) { const a = R() * 6.283, d = 12.5 + R() * 6.5, x = Math.cos(a) * d, z = Math.sin(a) * d; if (T().pertoEstrada(x, z).d < 4.5 || naoPode(x, z)) continue; novaPedra(x, z, 0.18 + Math.pow(R(), 2) * 0.6); }
    for (let k = 0; k < 120 * q; k++) { const pr = R() < 0.6 ? ondePerto(85) : ondePerto(0, true); if (!pr) continue; const [x, z] = pr; if (T().pertoEstrada(x, z).d < 3.8 || !F.livre(x, z, 0.3, true) && Math.hypot(x, z) > 17.6) continue; const grande = R() < 0.18; novaPedra(x, z, grande ? 0.9 + R() * 0.9 : 0.15 + Math.pow(R(), 2) * 0.55); }
    gP.forEach((g, i) => instancias(g, matPedra, pedras[i], { sombra: true }));
    // ---------- galhos secos no chao (perto)
    const galhoChao = () => { const m = new Malha(); const a = V(-1, 0.05, 0), b = V(1, 0.04, (R() - 0.5) * 0.3); tubo(m, a, b, 0.05, 0.02, { seg: 5 }); for (let k = 0; k < 4; k++) { const p = V().copy(a).lerp(b, 0.2 + R() * 0.6), d = V((R() - 0.5) * 0.6, 0.1 + R() * 0.3, R() < 0.5 ? -1 : 1).normalize(); tubo(m, p, V().copy(p).addScaledVector(d, 0.3 + R() * 0.5), 0.02, 0.006, { seg: 3 }); } return m.geo(); };
    const gG = galhoChao(), galhos = [];
    for (let k = 0; k < 160 * q; k++) { const pr = ondePerto(60); if (!pr) continue; const [x, z] = pr; if (Math.hypot(x, z) < 17.5 || T().pertoEstrada(x, z).d < 3.2) continue; galhos.push({ x, z, y: chao(x, z), ry: R() * 6.28, s: 0.5 + R() * 0.9 }); }
    instancias(gG, F.matMad.seca, galhos);
  }

  function normaisSuaves(g) {
    g.computeVertexNormals(); const p = g.attributes.position, n = g.attributes.normal, mapa = new Map(), ch = i => Math.round(p.getX(i) * 1e4) + '|' + Math.round(p.getY(i) * 1e4) + '|' + Math.round(p.getZ(i) * 1e4);
    for (let i = 0; i < p.count; i++) { const k = ch(i), s = mapa.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); mapa.set(k, s); }
    for (let i = 0; i < p.count; i++) { const s = mapa.get(ch(i)), l = Math.hypot(s[0], s[1], s[2]) || 1; n.setXYZ(i, s[0] / l, s[1] / l, s[2] / l); }
    n.needsUpdate = true;
  }
  // ================================================================ morros e montanhas com relevo
  F.montanhas = function (grupo, N) {
    const anel = (r0, r1, seg, lin, altura, cores, semente) => {
      const n = (seg + 1) * (lin + 1), pos = new Float32Array(n * 3), cor = new Float32Array(n * 3), hs = new Float32Array(n), idx = [];
      for (let j = 0; j <= lin; j++) for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, t = j / lin, r = mix(r0, r1, t), y = altura(a, t), k = j * (seg + 1) + i; hs[k] = y; pos.set([Math.cos(a) * r, y, Math.sin(a) * r], k * 3); cor.set(cores(a, t, y), k * 3); }
      for (let j = 0; j < lin; j++) for (let i = 0; i < seg; i++) { const a = j * (seg + 1) + i, b = a + 1, c = a + seg + 1, d = c + 1; idx.push(a, c, d, a, d, b); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(cor, 3)); g.setIndex(idx); g.computeVertexNormals();
      const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, side: THREE.DoubleSide })); grupo.add(m);
      m.userData.alt = (x, z) => { let a = Math.atan2(z, x); if (a < 0) a += Math.PI * 2; const t = (Math.hypot(x, z) - r0) / (r1 - r0); if (t < 0 || t > 1) return null; const fi = a / (Math.PI * 2) * seg, fj = t * lin, i = Math.min(seg - 1, Math.floor(fi)), j = Math.min(lin - 1, Math.floor(fj)), u = fi - i, v = fj - j; const h00 = hs[j * (seg + 1) + i], h10 = hs[j * (seg + 1) + i + 1], h01 = hs[(j + 1) * (seg + 1) + i], h11 = hs[(j + 1) * (seg + 1) + i + 1]; return u >= v ? h00 + (h10 - h00) * u + (h11 - h10) * v : h00 + (h01 - h00) * v + (h11 - h01) * u; };
      return m;
    };
    const ridge = (x, y) => 1 - Math.abs(P.fbm(x, y, 4) * 2 - 1);
    // montanhas no horizonte: base de mata, rocha acima, neve nos picos mais altos
    const picoA = a => 120 + P.fbm(Math.cos(a) * 3 + 10, Math.sin(a) * 3 + 10, 5) * 380 + Math.pow(P.ruido(a * 9, 2), 3) * 160;
    const altA = (a, t) => { const perfil = sm(0, 0.5, t) * (1 - 0.3 * sm(0.62, 1, t)), rg = ridge(a * 26, t * 4 + 3); return -70 + (picoA(a) + 70) * perfil * (0.72 + 0.4 * rg); };
    const corA = (a, t, y) => { const nn = P.fbm(a * 40, t * 6, 2), lim = 170 + nn * 90, neve = 430 + nn * 60; if (y > neve) { const k = sm(neve, neve + 40, y); return [mix(0.16, 0.55, k), mix(0.17, 0.57, k), mix(0.19, 0.62, k)]; } if (y > lim) { const k = sm(lim, lim + 70, y), v = 0.85 + nn * 0.3; return [mix(0.035, 0.12, k) * v, mix(0.05, 0.12, k) * v, mix(0.035, 0.13, k) * v]; } const v = 0.8 + nn * 0.4; return [0.03 * v, 0.048 * v, 0.03 * v]; };
    T().montanhas = anel(1050, 1600, N === 0 ? 220 : 360, N === 0 ? 8 : 14, altA, corA, 1);
    // morros mais perto, cobertos de floresta
    const picoB = a => 30 + P.fbm(Math.cos(a) * 4 - 5, Math.sin(a) * 4 + 2, 4) * 170;
    const altB = (a, t) => { const perfil = sm(0, 0.75, t) * (1 - 0.25 * sm(0.8, 1, t)), rg = ridge(a * 40 + 7, t * 3); return -82 + (picoB(a) + 82) * perfil * (0.82 + 0.25 * rg); };
    const corB = (a, t, y) => { const nn = P.fbm(a * 60, t * 8, 2), v = 0.75 + nn * 0.5; return [0.028 * v, 0.046 * v, 0.03 * v]; };
    const morros = anel(620, 920, N === 0 ? 180 : 300, N === 0 ? 6 : 10, altB, corB, 2); T().morros = morros;
    // arvores (impostores) nos morros, so onde o morro fica acima do terreno
    const arv = [], qn = CFG.longe[N] * 17000;
    for (let k = 0; k < qn; k++) { const a = R() * 6.283, r = 640 + R() * 270, x = Math.cos(a) * r, z = Math.sin(a) * r, y = morros.userData.alt(x, z); if (y === null || y < T().altura(x, z) + 1) continue; if (P.fbm(x * 0.01, z * 0.01, 2) < 0.34 && R() < 0.8) continue; const pin = R() < 0.25; arv.push({ e: F.espIdx[pin ? 'pinheiro' : 'abeto'], va: R() * (pin ? 2 : 3) | 0, x, z, y: y - 0.8, s: 1.0 + R() * 0.6, ry: R() * 6.283, cor: [0.8 + R() * 0.25, 0.85 + R() * 0.25, 0.8 + R() * 0.2] }); }
    F.morroArv = arv;
  };
})(J.p2);
