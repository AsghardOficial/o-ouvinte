// parte2/base.js — Parte 2 do modo historia ("A Torre de Kestrel Ridge"): namespace, utilidades,
// materiais com textura em escala de mundo e audio espacial proprio (carrega os sons so quando a Parte 2 abre).
window.J = window.J || {};
J.p2 = J.p2 || {};
(function (P) {
  const V3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0);
  P.V3 = V3;
  P.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  P.lerp = (a, b, t) => a + (b - a) * t;
  P.suave = t => { t = P.clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  P.suave2 = t => { t = P.clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); };
  P.angulo = a => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
  // gerador com semente: o mundo sai igual sempre
  P.rng = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  // ruido 2D suave (valor) para o terreno
  P.ruido = (() => {
    const p = new Uint8Array(512), r = P.rng(907);
    for (let i = 0; i < 256; i++) p[i] = i;
    for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); const t = p[i]; p[i] = p[j]; p[j] = t; }
    for (let i = 0; i < 256; i++) p[i + 256] = p[i];
    const h = (x, y) => p[(p[x & 255] + y) & 511] / 255;
    return (x, y) => {
      const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
  })();
  P.fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1; for (let i = 0; i < (o || 4); i++) { s += a * P.ruido(x * f, y * f); a *= 0.5; f *= 2.03; } return s; };

  // ---------------- texturas desenhadas (com marca para a versao HD, quando existe) ----------------
  const cacheTex = {};
  P.tex = function (nome, w, h, desenhar, hd) {
    if (cacheTex[nome]) return cacheTex[nome];
    // texturas pequenas sao desenhadas com o dobro de pixels (menos borrado de perto)
    const E = Math.max(w, h) <= 512 && !(J.cfg.d.qualidade === 'baixa' && !J.mobile) ? 2 : 1;
    const c = document.createElement('canvas'); c.width = w * E; c.height = h * E;
    const g2 = c.getContext('2d'); if (E > 1) g2.scale(E, E);
    desenhar(g2, w, h);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
    if (hd && J.hd) J.hd.marcar(t, hd);
    return (cacheTex[nome] = t);
  };
  const R = Math.random;
  // (a textura pode estar desenhada em resolucao dobrada: o grao cobre o canvas inteiro)
  function grao(g, w, h, f) {
    const W = g.canvas.width, H = g.canvas.height, im = g.getImageData(0, 0, W, H), d = im.data;
    for (let i = 0; i < d.length; i += 4) { const v = (R() - 0.5) * f; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0);
  }
  function manchas(g, w, h, n, cor, rmax) { for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, r = 4 + R() * rmax, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); } }
  P.grao = grao; P.manchas = manchas;
  // tabuas verticais (lambri) de pinho envernizado: paredes da torre
  P.texLambri = () => P.tex('lambri', 512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const v = 150 + R() * 40; g.fillStyle = `rgb(${v},${v * 0.72 | 0},${v * 0.45 | 0})`; g.fillRect(i * 64, 0, 64, h);
      for (let k = 0; k < 26; k++) { g.strokeStyle = `rgba(90,50,20,${0.05 + R() * 0.12})`; g.lineWidth = 1 + R() * 2; g.beginPath(); const x = i * 64 + R() * 64; g.moveTo(x, 0); g.bezierCurveTo(x + R() * 8 - 4, h * 0.3, x + R() * 8 - 4, h * 0.6, x + R() * 6 - 3, h); g.stroke(); }
      if (R() < 0.6) { const y = R() * h, x = i * 64 + 10 + R() * 44; g.fillStyle = 'rgba(70,35,10,.5)'; g.beginPath(); g.ellipse(x, y, 4 + R() * 4, 7 + R() * 6, 0, 0, 7); g.fill(); }
      g.fillStyle = 'rgba(30,15,5,.7)'; g.fillRect(i * 64, 0, 2, h); g.fillStyle = 'rgba(255,230,190,.12)'; g.fillRect(i * 64 + 2, 0, 2, h);
    }
    grao(g, w, h, 14);
  }, 'lambri');
  P.texTabuas = () => P.tex('tabuas', 512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const v = 92 + R() * 30; g.fillStyle = `rgb(${v + 20},${v * 0.75 | 0},${v * 0.5 | 0})`; g.fillRect(0, i * 64, w, 64);
      for (let k = 0; k < 30; k++) { g.strokeStyle = `rgba(40,20,8,${0.05 + R() * 0.12})`; g.lineWidth = 1 + R() * 1.5; g.beginPath(); const y = i * 64 + R() * 64; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + R() * 6 - 3, w * 0.6, y + R() * 6 - 3, w, y + R() * 4 - 2); g.stroke(); }
      g.fillStyle = 'rgba(15,8,2,.75)'; g.fillRect(0, i * 64, w, 2);
      const corte = R() * w; g.fillRect(corte, i * 64, 2, 64);
      g.fillStyle = 'rgba(20,20,20,.6)'; [corte - 8, corte + 10].forEach(x => { g.beginPath(); g.arc(x, i * 64 + 14, 1.6, 0, 7); g.arc(x, i * 64 + 50, 1.6, 0, 7); g.fill(); });
    }
    manchas(g, w, h, 30, 'rgba(20,10,0,.18)', 40); grao(g, w, h, 16);
  }, 'tabuas');
  // tabuas horizontais da fachada (pintura verde-acinzentada descascando)
  P.texFachada = () => P.tex('fachada', 512, 512, (g, w, h) => {
    for (let i = 0; i < 8; i++) {
      const v = 70 + R() * 14; g.fillStyle = `rgb(${v - 8},${v + 6},${v - 6})`; g.fillRect(0, i * 64, w, 64);
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, i * 64 + 58, w, 6);
      g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(0, i * 64, w, 4);
      for (let k = 0; k < 6; k++) { g.fillStyle = `rgba(120,90,60,${0.3 + R() * 0.4})`; const x = R() * w, y = i * 64 + R() * 54; g.fillRect(x, y, 6 + R() * 30, 2 + R() * 5); }
    }
    manchas(g, w, h, 40, 'rgba(10,14,8,.25)', 50); grao(g, w, h, 18);
  }, null);
  // tabuas verticais pintadas (verde de cabine de vigia): pinceladas, frestas, lascas mostrando a madeira, sujeira embaixo
  const rgbDe = c => { const n = parseInt(c.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  P.texPintada = (nome, cor, lascas) => P.tex('pint' + nome, 512, 512, (g, w, h) => {
    const [r0, g0, b0] = rgbDe(cor), N = 8, L = w / N;
    for (let i = 0; i < N; i++) {
      const k = 0.93 + R() * 0.12, x0 = i * L;
      g.fillStyle = `rgb(${r0 * k | 0},${g0 * k | 0},${b0 * k | 0})`; g.fillRect(x0, 0, L, h);
      // veio da madeira aparecendo por baixo da tinta
      for (let q = 0; q < 22; q++) { g.strokeStyle = `rgba(20,30,15,${0.03 + R() * 0.05})`; g.lineWidth = 1 + R() * 2.5; g.beginPath(); const x = x0 + R() * L; g.moveTo(x, 0); g.bezierCurveTo(x + R() * 10 - 5, h * 0.33, x + R() * 10 - 5, h * 0.66, x + R() * 8 - 4, h); g.stroke(); }
      // pinceladas
      for (let q = 0; q < 30; q++) { g.strokeStyle = R() < 0.5 ? `rgba(255,255,240,${0.02 + R() * 0.035})` : `rgba(0,0,0,${0.02 + R() * 0.03})`; g.lineWidth = 0.6 + R() * 1.4; const x = x0 + R() * L, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + R() * 2 - 1, y + 40 + R() * 160); g.stroke(); }
      // nos de madeira marcando a tinta
      if (R() < 0.45) { const x = x0 + 12 + R() * (L - 24), y = R() * h; g.fillStyle = 'rgba(30,26,12,.18)'; g.beginPath(); g.ellipse(x, y, 4 + R() * 3, 8 + R() * 6, 0, 0, 7); g.fill(); }
      // lascas de tinta (madeira clara por baixo), mais nas beiradas
      const nl = (lascas || 1) * (4 + R() * 8);
      for (let q = 0; q < nl; q++) { const borda = R() < 0.6, x = borda ? x0 + (R() < 0.5 ? 2 + R() * 6 : L - 8 + R() * 6) : x0 + R() * L, y = R() * h, rw = 1.5 + R() * 5, rh = 2 + R() * 10;
        g.fillStyle = `rgba(${150 + R() * 40 | 0},${115 + R() * 30 | 0},${70 + R() * 20 | 0},${0.55 + R() * 0.35})`; g.beginPath(); g.ellipse(x, y, rw, rh, R() * 0.4, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 0.7; g.stroke(); }
      // fresta entre tabuas (sombra) e quina com luz
      g.fillStyle = 'rgba(8,10,6,.82)'; g.fillRect(x0, 0, 3, h); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 3, 0, 3, h); g.fillStyle = 'rgba(255,255,230,.1)'; g.fillRect(x0 + 6, 0, 2, h);
      // pregos
      [h * 0.12, h * 0.62].forEach(y => { g.fillStyle = 'rgba(40,36,30,.75)'; g.beginPath(); g.arc(x0 + L / 2, y + R() * 6, 2, 0, 7); g.fill(); });
    }
    manchas(g, w, h, 26, 'rgba(25,22,10,.10)', 60); manchas(g, w, h, 12, 'rgba(255,250,230,.05)', 50);
    grao(g, w, h, 10);
  }, null);
  P.texPintadaB = nome => P.tex('pintB' + nome, 256, 256, (g, w, h) => {
    g.fillStyle = '#b0b0b0'; g.fillRect(0, 0, w, h); const L = w / 8;
    for (let i = 0; i < 8; i++) { const x0 = i * L; g.fillStyle = '#000'; g.fillRect(x0, 0, 2, h); g.fillStyle = '#5a5a5a'; g.fillRect(x0 + 2, 0, 1, h); g.fillStyle = '#d0d0d0'; g.fillRect(x0 + 3, 0, 1, h);
      for (let q = 0; q < 12; q++) { g.strokeStyle = `rgba(0,0,0,${0.05 + R() * 0.08})`; g.lineWidth = 1; const x = x0 + R() * L; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R() * 4 - 2, h); g.stroke(); } }
    grao(g, w, h, 8);
  }, null);
  // madeira lisa com veio comprido (molduras, vigas, moveis)
  P.texGrao = (nome, cor, escuro) => P.tex('grao' + nome, 256, 512, (g, w, h) => {
    const [r0, g0, b0] = rgbDe(cor); g.fillStyle = cor; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { const k = 0.7 + R() * 0.5; g.strokeStyle = `rgba(${r0 * k * (escuro || 0.55) | 0},${g0 * k * (escuro || 0.55) | 0},${b0 * k * (escuro || 0.55) | 0},${0.12 + R() * 0.28})`; g.lineWidth = 0.6 + R() * 2.4; g.beginPath(); const x = R() * w; g.moveTo(x, 0); g.bezierCurveTo(x + R() * 14 - 7, h * 0.3, x + R() * 14 - 7, h * 0.7, x + R() * 10 - 5, h); g.stroke(); }
    for (let i = 0; i < 3; i++) { const x = R() * w, y = R() * h; for (let k = 5; k > 0; k--) { g.strokeStyle = `rgba(60,30,10,${0.12 + 0.05 * k})`; g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, k * 2.2, k * 5, 0, 0, 7); g.stroke(); } }
    manchas(g, w, h, 14, 'rgba(255,240,200,.06)', 50); grao(g, w, h, 12);
  }, null);
  P.texMetalPintado = (cor, nome) => P.tex('mp' + nome, 256, 256, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h); manchas(g, w, h, 20, 'rgba(110,60,25,.35)', 18); manchas(g, w, h, 30, 'rgba(0,0,0,.15)', 30); grao(g, w, h, 12);
  }, null);
  P.texCascalho = () => P.tex('cascalho', 512, 512, (g, w, h) => {
    g.fillStyle = '#5d5850'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4200; i++) { const v = 50 + R() * 90; g.fillStyle = `rgb(${v},${v * 0.96 | 0},${v * 0.9 | 0})`; g.beginPath(); g.ellipse(R() * w, R() * h, 1 + R() * 3.5, 1 + R() * 2.5, R() * 3, 0, 7); g.fill(); }
    manchas(g, w, h, 25, 'rgba(30,24,16,.35)', 60); grao(g, w, h, 20);
  }, null);
  // chao da floresta: terra escura, agulhas de pinheiro, folhas secas, pedrinhas e musgo (sem marcas fortes que denunciem a repeticao)
  P.texChao = () => P.tex('chao_floresta', 1024, 1024, (g, w, h) => {
    g.fillStyle = '#3d3a28'; g.fillRect(0, 0, w, h);
    const emVolta = (x, y, f, m = 150) => { for (const dx of [-w, 0, w]) { const X = x + dx; if (X < -m || X > w + m) continue; for (const dy of [-h, 0, h]) { const Y = y + dy; if (Y >= -m && Y <= h + m) f(X, Y); } } }; // desenha nas bordas tambem: emenda sem costura
    for (let i = 0; i < 160; i++) { const x = R() * w, y = R() * h, r = 30 + R() * 110, c = R() < 0.5 ? 'rgba(78,64,34,.35)' : 'rgba(26,34,18,.4)'; emVolta(x, y, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }); }
    for (let i = 0; i < 70; i++) { const x = R() * w, y = R() * h, r = 10 + R() * 34; emVolta(x, y, (X, Y) => { const gr = g.createRadialGradient(X, Y, 0, X, Y, r); gr.addColorStop(0, 'rgba(58,80,34,.35)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(X - r, Y - r, r * 2, r * 2); }); } // musgo
    for (let i = 0; i < 9000; i++) { // agulhas de pinheiro
      const x = R() * w, y = R() * h, a = R() * 6.3, l = 4 + R() * 10, v = R();
      g.strokeStyle = v < 0.55 ? `rgba(112,82,44,${0.25 + R() * 0.35})` : v < 0.82 ? `rgba(66,70,34,${0.25 + R() * 0.3})` : `rgba(132,104,62,${0.2 + R() * 0.3})`;
      g.lineWidth = 0.8 + R() * 0.6; emVolta(x, y, (X, Y) => { g.beginPath(); g.moveTo(X, Y); g.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); g.stroke(); }, 16);
    }
    for (let i = 0; i < 260; i++) { // folhas secas e pedrinhas
      const x = R() * w, y = R() * h, r = 1.5 + R() * 3.5, v = 70 + R() * 50;
      g.fillStyle = R() < 0.6 ? `rgba(${v + 40},${v + 14},${v - 20},.55)` : `rgba(${v},${v},${v - 6},.5)`;
      emVolta(x, y, (X, Y) => { g.beginPath(); g.ellipse(X, Y, r * 1.5, r, R() * 3, 0, 6.3); g.fill(); }, 8);
    }
    grao(g, w, h, 16);
  }, null);
  P.texAsfalto = () => P.tex('estrada', 256, 512, (g, w, h) => {
    g.fillStyle = '#4a4740'; g.fillRect(0, 0, w, h); manchas(g, w, h, 60, 'rgba(25,22,18,.4)', 30);
    for (let i = 0; i < 1600; i++) { const v = 60 + R() * 60; g.fillStyle = `rgba(${v},${v},${v * 0.9 | 0},.5)`; g.fillRect(R() * w, R() * h, 1.5, 1.5); }
    g.fillStyle = 'rgba(40,34,22,.6)'; g.fillRect(0, 0, 26, h); g.fillRect(w - 26, 0, 26, h);
    grao(g, w, h, 18);
  }, null);
  P.texCasca = () => P.tex('casca', 128, 256, (g, w, h) => {
    g.fillStyle = '#3d2a1c'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '15,8,4' : '90,66,44'},${0.3 + R() * 0.4})`; g.lineWidth = 1 + R() * 3; const x = R() * w; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + R() * 10 - 5, h); g.stroke(); }
    grao(g, w, h, 20);
  }, null);
  P.texAzulejo = () => P.tex('azulejo_p2', 256, 256, (g, w, h) => {
    g.fillStyle = '#9a9c94'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const v = 205 + R() * 18; g.fillStyle = `rgb(${v},${v + 2},${v - 6})`; g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60); }
    manchas(g, w, h, 12, 'rgba(120,110,80,.2)', 30); grao(g, w, h, 8);
  }, 'azulejo');
  P.texLinoleo = () => P.tex('linoleo', 256, 256, (g, w, h) => {
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#c9c1a8' : '#7b6d52'; g.fillRect(x * 32, y * 32, 32, 32); }
    manchas(g, w, h, 30, 'rgba(60,45,20,.2)', 30); grao(g, w, h, 12);
  }, null);
  P.texCobertor = () => P.tex('cobertor', 256, 256, (g, w, h) => {
    g.fillStyle = '#6e2a22'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 32) { g.fillStyle = 'rgba(20,20,40,.45)'; g.fillRect(i, 0, 12, h); g.fillRect(0, i, w, 12); g.fillStyle = 'rgba(230,200,150,.15)'; g.fillRect(i + 20, 0, 2, h); g.fillRect(0, i + 20, w, 2); }
    grao(g, w, h, 16);
  }, 'xadrez');
  P.texTecido = (cor, nome) => P.tex('tc' + nome, 128, 128, (g, w, h) => {
    g.fillStyle = cor; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, y, w, 1); }
    manchas(g, w, h, 8, 'rgba(0,0,0,.1)', 20); grao(g, w, h, 12);
  }, 'tecido');

  // material com textura em escala de mundo (a caixa ajusta os UVs pelo tamanho, assim nada estica)
  P.mat = (cor, o) => new THREE.MeshStandardMaterial(Object.assign({ color: cor === undefined ? 0xffffff : cor, roughness: 0.8 }, o || {}));
  P.matTex = (tex, cor, o) => P.mat(cor, Object.assign({ map: tex }, o || {}));
  function uvCaixa(geo, w, h, d, esc) {
    const uv = geo.attributes.uv, k = 1 / (esc || 1);
    const tam = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let v = 0; v < 4; v++) { const i = f * 4 + v; uv.setXY(i, uv.getX(i) * tam[f][0] * k, uv.getY(i) * tam[f][1] * k); }
    uv.needsUpdate = true; return geo;
  }
  P.uvCaixa = uvCaixa;
  // caixa pelo canto: (x0,y0,z0)-(x1,y1,z1)
  P.bloco = function (pai, x0, y0, z0, x1, y1, z1, mat, esc, sombra) {
    const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
    const geo = uvCaixa(new THREE.BoxGeometry(w, h, d), w, h, d, esc || 1);
    const m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.castShadow = sombra !== false; m.receiveShadow = true; pai.add(m); return m;
  };
  // caixa pelo centro (para moveis)
  P.caixa = function (pai, w, h, d, mat, x, y, z, ry, esc) {
    const m = new THREE.Mesh(uvCaixa(new THREE.BoxGeometry(w, h, d), w, h, d, esc || 0.5), mat);
    m.position.set(x || 0, y || 0, z || 0); if (ry) m.rotation.y = ry; m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
  };
  P.cil = function (pai, r1, r2, h, mat, x, y, z, seg, rx, rz) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg || 14), mat);
    m.position.set(x || 0, y || 0, z || 0); if (rx) m.rotation.x = rx; if (rz) m.rotation.z = rz; m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
  };
  P.esfera = function (pai, r, mat, x, y, z, sx, sy, sz) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat); m.position.set(x || 0, y || 0, z || 0);
    if (sx) m.scale.set(sx, sy || sx, sz || sx); m.castShadow = true; m.receiveShadow = true; pai.add(m); return m;
  };
  // placa com texto desenhado (cartazes, etiquetas, telas)
  P.placaTexto = function (w, h, px, desenhar, o) {
    const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w);
    desenhar(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.85, color: 0xc2beb2 /* (papel branco puro estourava na luz) */ }, o || {})));
    m.receiveShadow = true; m.userData.canvas = c; m.userData.tex = t; return m;
  };

  // junta a geometria parada em poucas malhas por material e por pedaco do espaco (aceita caixa com material por face).
  // Pula o que e interativo, invisivel ou fica dentro de um grupo marcado como dinamico.
  P.fundir = function (raiz, tam) {
    tam = tam || 5; raiz.updateMatrixWorld(true);
    const baldes = new Map(), mortos = [];
    raiz.traverse(o => {
      if (!o.isMesh || o.userData.interativo || o.userData.naoFundir || o.material.transparent && !o.userData.fundirVidro) return;
      for (let p = o; p && p !== raiz.parent; p = p.parent) { if (!p.visible || (p !== o && p.userData.dinamico)) return; }
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      if (!g.attributes.uv || !g.attributes.normal) return;
      g.applyMatrix4(o.matrixWorld);
      g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3());
      const zona = Math.floor(c.x / tam) + '|' + Math.floor(c.z / tam) + '|' + Math.floor(c.y / 3);
      const mats = [].concat(o.material), grupos = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }];
      for (const gr of grupos) {
        const m = mats[gr.materialIndex || 0]; if (!m) continue;
        const k = m.uuid + '|' + zona; if (!baldes.has(k)) baldes.set(k, { m, partes: [], sombra: false });
        const b = baldes.get(k); b.partes.push({ g, a: gr.start, n: gr.count }); if (o.castShadow) b.sombra = true;
      }
      mortos.push(o);
    });
    mortos.forEach(o => o.parent && o.parent.remove(o));
    let feitos = 0;
    for (const { m, partes, sombra } of baldes.values()) {
      let n = 0; partes.forEach(p => n += p.n);
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let i = 0;
      for (const p of partes) {
        pos.set(p.g.attributes.position.array.subarray(p.a * 3, (p.a + p.n) * 3), i * 3);
        nor.set(p.g.attributes.normal.array.subarray(p.a * 3, (p.a + p.n) * 3), i * 3);
        uv.set(p.g.attributes.uv.array.subarray(p.a * 2, (p.a + p.n) * 2), i * 2); i += p.n;
      }
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.computeBoundingSphere();
      const me = new THREE.Mesh(bg, m); me.castShadow = sombra; me.receiveShadow = true; me.userData.fundido = true; raiz.add(me); feitos++;
    }
    return { removidos: mortos.length, criados: feitos };
  };

  // junta as pecas paradas de um grupo (inclusive interativo) em uma malha por material, no espaco do proprio grupo.
  // 'manter': objetos que mexem ou somem sozinhos (ficam separados). Pula transparente, invisivel e subgrupo dinamico.
  P.fundirGrupo = function (g, manter) {
    manter = manter || []; g.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M4 = new THREE.Matrix4(), baldes = new Map();
    g.traverse(o => {
      if (!o.isMesh || o.children.length || o.userData.naoFundir || Array.isArray(o.material) || o.material.transparent) return;
      for (let p = o; p && p !== g; p = p.parent) { if (manter.includes(p) || !p.visible || (p !== o && p.userData.dinamico)) return; }
      const a = o.geometry.attributes; if (!a.uv || !a.normal || !a.position) return;
      const k = o.material.uuid; if (!baldes.has(k)) baldes.set(k, { m: o.material, os: [], sombra: false }); const b = baldes.get(k); b.os.push(o); if (o.castShadow) b.sombra = true;
    });
    let n = 0;
    for (const { m, os, sombra } of baldes.values()) {
      if (os.length < 2) continue;
      const gs = os.map(o => { const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); q.applyMatrix4(M4.multiplyMatrices(inv, o.matrixWorld)); return q; });
      let c = 0; gs.forEach(q => c += q.attributes.position.count);
      const pos = new Float32Array(c * 3), nor = new Float32Array(c * 3), uv = new Float32Array(c * 2); let i = 0;
      gs.forEach(q => { pos.set(q.attributes.position.array, i * 3); nor.set(q.attributes.normal.array, i * 3); uv.set(q.attributes.uv.array, i * 2); i += q.attributes.position.count; q.dispose(); });
      const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.computeBoundingSphere();
      const me = new THREE.Mesh(bg, m); me.castShadow = sombra; me.receiveShadow = true; g.add(me);
      os.forEach(o => o.parent.remove(o)); n += os.length;
    }
    return n;
  };

  // ---------------- audio (usa o mesmo AudioContext do jogo, ja destravado pelo clique) ----------------
  P.audio = (() => {
    let calado = false, ctx = null, saida = null, comp = null, sala = null, salaMolhado = null, filtroAmb = null, abafado = null;
    const canais = {}, buffers = {}, pedidos = {}, loops = new Set();
    // os mesmos canais do resto do jogo (J.CANAIS): cada som vai para o controle de volume do seu tipo
    const TIPOS = [[/^(passo|tabua)/, 'passos'], [/^(susto|sussurro|batidas|arrasto|respiracao|estalo|galho)/, 'sustos'], [/^(radio_|fita|estatica|pc_|tv_|celular|sms|tecla|relogio|despertador|geladeira_z)/, 'radio'], [/^tensao/, 'clima'], [/^(chuva|vento|trovao|floresta)/, 'chuva'], [/^pegar/, 'telas']], DE = { amb: 'chuva', voz: 'narrador', mus: 'musica' };
    const canalDe = (nome, c) => DE[c] && c !== 'amb' ? DE[c] : (TIPOS.find(t => t[0].test(nome)) || [0, DE[c] || (canais[c] ? c : 'objetos')])[1];
    const DO_JOGO = /^(chuva|vento|trovao\d|passo\d|tabua\d|porta_range|porta_bate|batidas|estatica|fita|pagina|gaveta|chaves|estalo|respiracao|susto\d|tensao|arrasto|tombo|sussurro\d)$/;
    function iniciar() {
      if (saida) { if (ctx.state !== 'running') ctx.resume().catch(() => {}); return ctx; }
      ctx = J.audio.iniciar(); if (!ctx) return null;
      comp = ctx.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 10; comp.attack.value = 0.003; comp.release.value = 0.25; comp.connect(ctx.destination);
      saida = ctx.createGain(); saida.gain.value = 0; saida.connect(comp);
      const jogo = ctx.createGain(), fundo = ctx.createGain(); jogo.connect(saida);
      for (const k in J.CANAIS) { const g = canais[k] = ctx.createGain(); g.connect(k === 'chuva' || k === 'clima' ? fundo : /^(musica|trilha|narrador|amigos)$/.test(k) ? saida : jogo); }
      canais.voz = canais.narrador; // (as falas dos personagens usam o controle do narrador)
      // ambiente abafado dentro da torre (vento, chuva e passaros pelas paredes)
      filtroAmb = ctx.createBiquadFilter(); filtroAmb.type = 'lowpass'; filtroAmb.frequency.value = 20000; filtroAmb.Q.value = 0.5;
      fundo.connect(filtroAmb); filtroAmb.connect(saida);
      // eco curto de comodo de madeira para os efeitos (passos, portas, objetos)
      try {
        const n = Math.floor(ctx.sampleRate * 0.9), ir = ctx.createBuffer(2, n, ctx.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3.2) * (i < 120 ? i / 120 : 1); }
        sala = ctx.createConvolver(); sala.buffer = ir; salaMolhado = ctx.createGain(); salaMolhado.gain.value = 0.18;
        jogo.connect(sala); sala.connect(salaMolhado).connect(saida);
      } catch (e) {}
      volumes();
      return ctx;
    }
    function volumes() {
      if (!saida) return; const t = ctx.currentTime;
      saida.gain.setTargetAtTime(calado ? 0 : J.volumeDe('geral'), t, 0.05); for (const k in J.CANAIS) canais[k].gain.setTargetAtTime(J.volumeDe(k), t, 0.05);
    }
    function abafar(v) { if (!filtroAmb || abafado === v) return; abafado = v; filtroAmb.frequency.setTargetAtTime(v ? 1100 : 20000, ctx.currentTime, 0.25); interior(v); }
    function interior(v) { if (salaMolhado) salaMolhado.gain.setTargetAtTime(v ? 0.2 : 0.05, ctx.currentTime, 0.3); }
    function silenciar(v, seg) { calado = !!v; if (saida) saida.gain.setTargetAtTime(v ? 0 : J.volumeDe('geral'), ctx.currentTime, (seg || 0.4) / 3); }
    async function carregar(nome) {
      if (buffers[nome]) return buffers[nome];
      if (pedidos[nome]) return pedidos[nome];
      if (!iniciar()) return null;
      pedidos[nome] = (async () => {
        try {
          if (DO_JOGO.test(nome) && J.hd && J.hd.estado.manifesto && (J.hd.estado.manifesto.sons || {})[nome]) { const b = await J.hd.buffer(ctx, nome); if (b) return (buffers[nome] = b); }
          const url = J.urlSom((nome.indexOf('/') >= 0 ? 'p2/' : DO_JOGO.test(nome) ? 'som/' : 'p2/som/') + nome + '.mp3');
          let r = await fetch(url);
          if (!r.ok && DO_JOGO.test(nome)) r = await fetch(J.urlSom('p2/som/' + nome + '.mp3')); // sem o pacote do jogo principal: tenta a versao da Parte 2
          if (!r.ok) return null;
          const b = await J.decodificar(ctx, await r.arrayBuffer(), nome);
          return (buffers[nome] = b);
        } catch (e) { return null; }
      })();
      return pedidos[nome];
    }
    function painel(pos, ref, roll) {
      const p = ctx.createPanner(); p.panningModel = J.desemp ? 'equalpower' : 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref || 1.5; p.rolloffFactor = roll || 1; p.maxDistance = 400;
      if (p.positionX) { p.positionX.value = pos.x; p.positionY.value = pos.y; p.positionZ.value = pos.z; } else p.setPosition(pos.x, pos.y, pos.z);
      return p;
    }
    function variante(nome) { // passo -> passo1..6 (sorteia entre as que existem)
      if (/\d$/.test(nome) || buffers[nome]) return nome;
      const vs = Object.keys(buffers).filter(k => k.replace(/\d+$/, '') === nome);
      return vs.length ? vs[Math.floor(Math.random() * vs.length)] : nome;
    }
    // toca um som. o: { pos, vol, loop, taxa, canal, lp, hp, ref, roll, atraso, offset, ate }
    function tocar(nome, o) {
      o = o || {}; if (!iniciar()) return null;
      nome = variante(nome); const b = buffers[nome];
      if (!b) { carregar(nome); return null; }
      const f = ctx.createBufferSource(), g = ctx.createGain(); f.buffer = b; f.loop = !!o.loop; f.playbackRate.value = o.taxa || 1;
      // laco sem emenda: os arquivos tem uma folga repetida nas pontas (pontos de loop no sons.json)
      const li = o.loop && P.p2sons && P.p2sons[nome] && P.p2sons[nome].loop;
      if (li) { f.loopStart = li[0]; f.loopEnd = Math.min(li[1], b.duration); }
      g.gain.value = o.vol === undefined ? 1 : o.vol;
      let no = f;
      if (o.lp) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = o.lp; no.connect(fl); no = fl; }
      if (o.hp) { const fl = ctx.createBiquadFilter(); fl.type = 'highpass'; fl.frequency.value = o.hp; no.connect(fl); no = fl; }
      no.connect(g);
      let p = null; const destino = canais[canalDe(nome, o.canal)];
      if (o.pos) { p = painel(o.pos, o.ref, o.roll); g.connect(p); p.connect(destino); } else g.connect(destino);
      const t0 = ctx.currentTime + (o.atraso || 0);
      f.start(t0, li ? li[0] + (o.offset || 0) % Math.max(0.01, li[1] - li[0]) : (o.offset || 0) % Math.max(0.01, b.duration - 0.05));
      if (o.ate) f.stop(t0 + o.ate);
      const h = {
        fonte: f, ganho: g, dur: b.duration, t0,
        vol(v, seg) { g.gain.setTargetAtTime(Math.max(0.0001, v), ctx.currentTime, (seg || 0.3) / 3); },
        pos(x, y, z) { if (p && p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } },
        taxa(v) { f.playbackRate.setTargetAtTime(v, ctx.currentTime, 0.1); },
        parar(seg) { loops.delete(h); const t = ctx.currentTime, d = seg === undefined ? 0.25 : seg; g.gain.setTargetAtTime(0.0001, t, Math.max(0.005, d / 3)); try { f.stop(t + d + 0.1); } catch (e) {} },
        get acabou() { return !f.loop && ctx.currentTime > t0 + b.duration / (o.taxa || 1); }
      };
      if (o.loop) loops.add(h);
      return h;
    }
    // laco que comeca baixo e sobe (ambiente): devolve o controle mesmo se o som ainda esta carregando
    function laco(nome, o) {
      o = Object.assign({ loop: true, canal: 'amb' }, o || {}); const alvo = o.vol === undefined ? 1 : o.vol;
      const ctl = { h: null, alvo, parado: false, vol(v, s) { ctl.alvo = v; if (ctl.h) ctl.h.vol(v, s); }, parar(s) { ctl.parado = true; if (ctl.h) ctl.h.parar(s === undefined ? 1 : s); }, pos(x, y, z) { if (ctl.h) ctl.h.pos(x, y, z); }, taxa(v) { if (ctl.h) ctl.h.taxa(v); } };
      carregar(nome).then(b => {
        if (!b || ctl.parado) return;
        ctl.h = tocar(nome, Object.assign({}, o, { vol: 0.0001, offset: Math.random() * b.duration }));
        if (ctl.h) ctl.h.vol(ctl.alvo, o.subida || 1.5);
      });
      return ctl;
    }
    function pararTudo() { loops.forEach(h => h.parar(0.5)); loops.clear(); }
    function ouvinte(cam) {
      if (!ctx) return; const L = ctx.listener, p = cam.getWorldPosition(tmpV), f = tmpF.set(0, 0, -1).applyQuaternion(cam.quaternion), u = tmpU.set(0, 1, 0).applyQuaternion(cam.quaternion);
      if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = f.x; L.forwardY.value = f.y; L.forwardZ.value = f.z; L.upX.value = u.x; L.upY.value = u.y; L.upZ.value = u.z; }
      else { L.setPosition(p.x, p.y, p.z); L.setOrientation(f.x, f.y, f.z, u.x, u.y, u.z); }
    }
    const tmpV = V3(), tmpF = V3(), tmpU = V3();
    // som sintetizado simples (quando o arquivo nao existe): bip, clique, ruido curto
    function bip(freq, dur, vol, tipo, canal) {
      if (!iniciar()) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
      o.type = tipo || 'square'; o.frequency.value = freq; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.1, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(canais[canal || 'radio']); o.start(t); // (bipe do computador, do celular e do radio) o.stop(t + dur + 0.05);
    }
    return { iniciar, carregar, tocar, laco, pararTudo, ouvinte, volumes, interior, abafar, silenciar, bip, get ctx() { return ctx; }, canais, buffers };
  })();
})(J.p2);
