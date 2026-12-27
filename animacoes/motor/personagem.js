// Personagem 2D recortado: desenhado em canvas a cada quadro (vetor, com articulacoes) e colocado num plano dentro do cenario 3D.
// Unidades em metros, y para cima, (0,0) entre os pes. Cabeca e tronco giram como volumes: giro 0 = frente, 1 = direita da tela, 2 = costas, -1 = esquerda.
import { THREE, lim, mix, passo, sorteio, acaso, TAU, PI } from './nucleo.js';
import { simbolo, COR_EL, memo, tela } from './texturas.js';

const hx = c => new THREE.Color(c);
/** clareia (k>0) ou escurece (k<0) uma cor css; escurecer puxa para o roxo */
export function tom(c, k) { const a = hx(c); a.convertLinearToSRGB(); const b = k > 0 ? [1, .96, .86] : [.16, .08, .24]; const q = Math.abs(k); return `rgb(${[a.r, a.g, a.b].map((v, i) => Math.round(255 * mix(v, b[i], q))).join(',')})`; }

export const BASE = {
  x: 0, y: 0, tronco: 0, giro: 0, estica: 1,
  cab: { giro: 0, incl: 0, sobe: 0, x: 0, y: 0 }, olho: 'normal', olhoD: null, olhar: [0, 0], boca: 'linha', abre: .5, sobr: { alt: 0, ang: 0 }, corado: 0,
  maoE: [-.25, -.525], maoD: [.25, -.525], dobraE: -1, dobraD: 1, tipoE: 'relax', tipoD: 'relax', angE: 0, angD: 0,
  peE: [-.10, 0], peD: [.10, 0], joelhoE: 1, joelhoD: 1, pontaE: 0, pontaD: 0, flutua: 0, vento: 0, poder: 0,
};
/** monta uma pose a partir da base (junta cab e sobr) */
export const pose = (...os) => os.reduce((a, o) => ({ ...a, ...o, cab: { ...a.cab, ...(o.cab || {}) }, sobr: { ...a.sobr, ...(o.sobr || {}) } }), BASE);

const D = { quadril: .80, tronco: .50, ombro: .46, wf: .37, wd: .23, braco: .265, ante: .25, coxa: .376, canela: .374, rx: .222, ry: .200, pescoco: .055 };
function ik(s, e, a, b, dir) { let dx = e[0] - s[0], dy = e[1] - s[1], d = Math.hypot(dx, dy) || 1e-4; const m = (a + b) * .999; if (d > m) { dx *= m / d; dy *= m / d; d = m; e = [s[0] + dx, s[1] + dy]; } const k = lim((a * a + d * d - b * b) / (2 * a * d), -1, 1), A = Math.atan2(dy, dx) + dir * Math.acos(k); return [[s[0] + Math.cos(A) * a, s[1] + Math.sin(A) * a], e]; }
const linha = (g, pts, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.stroke(); };
const elipse = (g, x, y, a, b, c, r = 0) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, Math.max(a, 0), Math.max(b, 0), r, 0, TAU); g.fill(); };

// ---------- maos (x+ aponta para fora do punho)
function mao(g, tipo, pele, lado) {
  const E = tom(pele, -.34), C = pele; g.scale(1, lado);
  const dedo = (pts, w = .025) => { linha(g, pts, w + .011, E); }, dedo2 = (pts, w = .025) => linha(g, pts, w, C);
  const junta = (ds, palma) => { ds.forEach(d => dedo(...d)); g.fillStyle = E; palma(.006); g.fillStyle = C; ds.forEach(d => dedo2(...d)); palma(0); };
  const palma = (x, y, a, b) => k => { g.beginPath(); g.ellipse(x, y, a + k, b + k, 0, 0, TAU); g.fill(); };
  if (tipo === 'aberta' || tipo === 'palma') junta([[[[.05, .032], [.098, .062]]], [[[.055, .012], [.118, .022]]], [[[.055, -.010], [.118, -.016]]], [[[.05, -.03], [.102, -.05]], .022], [[[.02, .03], [.045, .078]], .027]], palma(.035, 0, .043, .043));
  else if (tipo === 'punho') { g.fillStyle = E; g.beginPath(); g.roundRect(-.012, -.051, .105, .102, .038); g.fill(); g.fillStyle = C; g.beginPath(); g.roundRect(-.006, -.045, .093, .090, .034); g.fill(); g.strokeStyle = E; g.lineWidth = .006; for (const y of [-.02, .003, .025]) { g.beginPath(); g.moveTo(.05, y); g.quadraticCurveTo(.072, y + .004, .084, y); g.stroke(); } linha(g, [[.012, .036], [.052, .028]], .036, E); linha(g, [[.012, .036], [.052, .028]], .025, C); }
  else if (tipo === 'aponta') { junta([[[[.055, .02], [.135, .026]], .026], [[[.015, .03], [.05, .055]], .025]], palma(.035, 0, .044, .040)); g.strokeStyle = E; g.lineWidth = .006; for (const y of [-.006, -.024]) { g.beginPath(); g.arc(.055, y, .013, -1.4, 1.6); g.stroke(); } }
  else if (tipo === 'peteleco') { junta([[[[.05, .02], [.092, .045], [.080, .010]], .025], [[[.02, .03], [.075, .012]], .025], [[[.055, -.012], [.108, -.02]], .023], [[[.05, -.03], [.095, -.048]], .022]], palma(.035, 0, .042, .040)); }
  else { junta([[[[.05, .022], [.102, .020]], .024], [[[.055, .002], [.110, -.004]], .024], [[[.05, -.018], [.100, -.027]], .023], [[[.015, .028], [.052, .050]], .024]], palma(.034, 0, .042, .037)); }
}

// ---------- cabelos: mechas = [lonRaiz, latRaiz, lonPonta, latPonta, raioPonta, largura, tom]
const MECHAS = {
  teo: (() => { const r = sorteio(12), m = []; for (let i = 0; i < 11; i++) { const a = 60 + i * 24 + r() * 8; m.push([a, 26 + r() * 10, a + (r() - .5) * 22, 8 + r() * 24, 1.30 + r() * .16, .11, i % 2]); } for (let i = 0; i < 10; i++) { const a = i * 36 + r() * 14; m.push([a, 55, a + 10, 50 + r() * 16, 1.42 + r() * .26, .13, i % 3 === 0 ? 1 : 0]); } for (let i = 0; i < 5; i++) { const a = i * 72 + 20; m.push([a, 74, a + 20, 80, 1.5 + r() * .25, .13, 0]); }
    m.push([-50, 58, -64, 4, 1.10, .13, 1], [-28, 62, -44, 16, 1.09, .13, 0], [30, 62, 46, 10, 1.10, .14, 0], [56, 56, 68, 0, 1.12, .12, 1], [-4, 66, -20, 22, 1.08, .13, 0], [34, 60, 52, 14, 1.14, .10, 2]); return m; })(),
  dante: (() => { const r = sorteio(5), m = []; for (let i = 0; i < 12; i++) { const a = i * 30 + r() * 10; m.push([a, 48 + r() * 8, a * .9 + 18, 62 + r() * 12, 1.62 + r() * .35, .15, i % 2]); } for (let i = 0; i < 7; i++) { const a = i * 51; m.push([a, 66, a + 24, 82, 1.95 + r() * .4, .17, i % 3 === 0 ? 2 : 0]); } m.push([-30, 46, -10, 66, 1.65, .16, 0], [0, 44, 20, 70, 1.85, .18, 2], [32, 46, 40, 62, 1.7, .15, 0]); return m; })(),
  zeca: (() => { const r = sorteio(8), m = []; for (let i = 0; i < 9; i++) { const a = i * 40 + 10; m.push([a, 44, a + 12, 34 + r() * 24, 1.62 + r() * .32, .16, i % 2]); } for (let i = 0; i < 6; i++) { const a = i * 60; m.push([a, 66, a + 30, 72, 1.8 + r() * .3, .17, 0]); } m.push([-24, 62, -46, 20, 1.14, .14, 0], [10, 62, 6, 26, 1.12, .12, 1], [36, 60, 56, 22, 1.14, .13, 0]); return m; })(),
};

function cabeca(g, c, P, t) {
  const yaw = P.cab.giro * PI / 2, pit = P.cab.sobe * .5, rx = D.rx, ry = D.ry, pele = c.pele, Ls = tom(pele, -.34), cs = Math.cos(yaw);
  const pr = (lo, la, r = 1) => { const L = lo * PI / 180 + yaw, A = la * PI / 180; const y0 = Math.sin(A), z0 = Math.cos(A) * Math.cos(L); return [rx * r * Math.cos(A) * Math.sin(L), ry * r * (y0 * Math.cos(pit) + z0 * Math.sin(pit)), z0 * Math.cos(pit) - y0 * Math.sin(pit)]; };
  const cab = c.cabelo, hc = [cab.cor, tom(cab.cor, -.38), cab.mecha || tom(cab.cor, .22)], fl = P.flutua, ms = MECHAS[cab.tipo];
  const mecha = (m, i) => {
    const w = Math.sin(t * 1.9 + i * 1.7) * fl; const a = pr(m[0], m[1], .93), la = mix(m[3], Math.max(m[3], 40 + (i * 37 % 40)), fl) + w * 7 + P.vento * 8, r = m[4] * (1 + fl * .26) + w * .03, b = pr(m[2] + w * 9 - P.vento * 25, la, r);
    const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d * m[5] / 2, ny = dx / d * m[5] / 2, k = (i % 2 ? .35 : -.35) * m[5];
    g.beginPath(); g.moveTo(a[0] + nx, a[1] + ny); g.quadraticCurveTo(a[0] + dx * .55 + nx * 1.25 - dy / d * k, a[1] + dy * .55 + ny * 1.25 + dx / d * k, b[0], b[1]); g.quadraticCurveTo(a[0] + dx * .5 - nx * .85 - dy / d * k, a[1] + dy * .5 - ny * .85 + dx / d * k, a[0] - nx, a[1] - ny); g.closePath();
    g.fillStyle = hc[m[6]]; g.fill(); g.strokeStyle = hc[1]; g.lineWidth = .005; g.stroke();
    if (m[6] !== 1) { g.strokeStyle = tom(hc[m[6]], .28); g.globalAlpha = .5; g.lineWidth = .007; g.beginPath(); g.moveTo(a[0] + dx * .2, a[1] + dy * .2); g.quadraticCurveTo(a[0] + dx * .5 - dy / d * k * .7, a[1] + dy * .5 + dx / d * k * .7, a[0] + dx * .74, a[1] + dy * .74); g.stroke(); g.globalAlpha = 1; }
  };
  const zM = m => pr(m[0], m[1])[2];
  // atras da cabeca
  if (ms) ms.forEach((m, i) => zM(m) <= .02 && mecha(m, i));
  const bal = Math.sin(t * 2.1) * .012 + P.vento * .05;
  if (cab.tipo === 'longo' && cs > -.2) { g.fillStyle = hc[1]; g.beginPath(); g.moveTo(-rx * 1.12, .06); g.bezierCurveTo(-rx * 1.3, -.16, -rx * 1.22 + bal, -.30, -rx * .95 + bal, -.34); g.lineTo(rx * .95 + bal, -.34); g.bezierCurveTo(rx * 1.22 + bal, -.30, rx * 1.3, -.16, rx * 1.12, .06); g.closePath(); g.fill(); }
  const rabo = () => { const b = pr(180, 48, 1.02), s = -Math.sign(Math.sin(yaw) || .001), k = Math.max(cs > 0 ? .75 : .1, Math.abs(Math.sin(yaw))), vx = P.vento * .5 + fl * .1; const pts = [[b[0], b[1]], [b[0] + s * k * .17 - vx * .3, b[1] + .06 + fl * .12], [b[0] + s * k * .24 - vx * .8 + bal, b[1] - .18 + fl * .38 + Math.abs(vx) * .3], [b[0] + s * k * .20 - vx * 1.25 + bal * 2, b[1] - .44 + fl * .75 + Math.abs(vx) * .55]]; const cur = (w, c2) => { g.strokeStyle = c2; g.lineWidth = w; g.beginPath(); g.moveTo(...pts[0]); g.bezierCurveTo(...pts[1], ...pts[2], ...pts[3]); g.stroke(); }; cur(.125, hc[1]); cur(.108, hc[0]); cur(.02, hc[2]); elipse(g, pts[0][0], pts[0][1], .05, .05, cab.laco || '#f6edd2'); };
  if (cab.tipo === 'rabo' && cs > 0) rabo();
  if (cab.tipo === 'afro') { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; elipse(g, Math.cos(a) * rx * 1.02, Math.sin(a) * ry * 1.02 + .06, .085, .082, i % 2 ? hc[0] : tom(hc[0], -.12)); } elipse(g, 0, .06, rx * 1.1, ry * 1.1, hc[0]); }
  if (cab.tipo === 'coque') { const b = pr(180, 62, 1.28); elipse(g, b[0], b[1] + .03, .092, .085, hc[1]); elipse(g, b[0], b[1] + .03, .083, .076, hc[0]); }
  // orelhas
  for (const s of [-1, 1]) { const o = pr(90 * s, -6, 1.02); if (o[2] > -.35 && Math.abs(yaw) < 2.4) { elipse(g, o[0], o[1], .034, .046, Ls); elipse(g, o[0], o[1], .028, .040, pele); elipse(g, o[0], o[1] - .004, .013, .022, tom(pele, -.2)); } }
  // rosto
  const q = g.createRadialGradient(-.05, .07, .02, 0, 0, rx * 1.25); q.addColorStop(0, tom(pele, .16)); q.addColorStop(.55, pele); q.addColorStop(1, tom(pele, -.16));
  g.fillStyle = q; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = tom(pele, -.28); g.lineWidth = .005; g.stroke();
  const ponto = (lo, la, f) => { const p = pr(lo, la); if (p[2] > .06) { const L = lo * PI / 180 + yaw; g.save(); g.translate(p[0], p[1]); g.scale(Math.max(.28, Math.cos(L)), 1); f(L); g.restore(); } };
  if (Math.abs(yaw) < 2.3) {
    for (const s of [-1, 1]) ponto(40 * s, -22, () => { const b = g.createRadialGradient(0, 0, 0, 0, 0, .05); b.addColorStop(0, `rgba(240,70,70,${.20 + P.corado * .4})`); b.addColorStop(1, 'rgba(240,70,70,0)'); g.fillStyle = b; g.fillRect(-.06, -.06, .12, .12); });
    if (c.sardas) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) ponto(s * (26 + i * 8), -16 - (i % 2) * 7, () => elipse(g, 0, 0, .0045, .0045, tom(pele, -.4)));
    // olhos
    for (const s of [-1, 1]) {
      const tipo = s > 0 && P.olhoD ? P.olhoD : P.olho;
      ponto(25 * s, 2, () => { g.scale(1.2, 1.2);
        const K = '#1d1322', pisca = ['normal', 'preguica', 'bravo'].includes(tipo) && ((t * .31 + (c.semente || 0) * .37) % 1) > .965; const ox = P.olhar[0], oy = P.olhar[1]; g.lineWidth = .0115; g.strokeStyle = K;
        if (tipo === 'fechado' || pisca) { g.beginPath(); g.arc(0, .016, .031, PI * 1.14, PI * 1.86); g.stroke(); }
        else if (tipo === 'feliz') { g.beginPath(); g.arc(0, -.014, .029, PI * .12, PI * .88); g.stroke(); }
        else if (tipo === 'apertado') { g.beginPath(); g.moveTo(-.026 * s, .022); g.lineTo(.02 * s, 0); g.lineTo(-.026 * s, -.022); if (s > 0) { g.moveTo(.026, .022); } g.stroke(); }
        else if (tipo === 'susto') { elipse(g, 0, .004, .049, .054, K); elipse(g, 0, .004, .043, .048, '#fffaf0'); elipse(g, ox * .02, .004 + oy * .02, .019, .021, K); elipse(g, ox * .02 - .006, .011 + oy * .02, .006, .007, '#fff'); }
        else if (tipo === 'preguica') { g.save(); g.beginPath(); g.rect(-.05, -.06, .1, .061); g.clip(); elipse(g, ox * .012, -.001 + oy * .006, .023, .027, K); elipse(g, ox * .012 - .007, -.007, .006, .005, '#fff'); g.restore(); g.lineWidth = .013; g.beginPath(); g.moveTo(-.036, .001 + .004 * s); g.quadraticCurveTo(0, .008, .036, .001 - .004 * s); g.stroke(); g.lineWidth = .005; g.globalAlpha = .35; g.beginPath(); g.arc(0, 0, .034, PI * 1.25, PI * 1.75); g.stroke(); g.globalAlpha = 1; }
        else if (tipo === 'bravo') { g.save(); g.beginPath(); g.moveTo(-.06, .012 - .018 * s); g.lineTo(.06, .012 + .018 * s); g.lineTo(.06, -.06); g.lineTo(-.06, -.06); g.closePath(); g.clip(); elipse(g, 0, 0, .042, .042, K); elipse(g, 0, 0, .036, .036, '#fffaf0'); elipse(g, ox * .015, oy * .01, .018, .020, K); g.restore(); g.lineWidth = .013; g.beginPath(); g.moveTo(-.043, .010 - .014 * s); g.lineTo(.043, .010 + .014 * s); g.stroke(); }
        else if (tipo === 'poder') { const b = g.createRadialGradient(0, 0, .01, 0, 0, .1); b.addColorStop(0, 'rgba(150,90,255,.95)'); b.addColorStop(.45, 'rgba(130,70,255,.5)'); b.addColorStop(1, 'rgba(120,60,255,0)'); g.fillStyle = b; g.fillRect(-.1, -.1, .2, .2); elipse(g, 0, 0, .036, .038, '#b99cff'); elipse(g, 0, 0, .027, .029, '#0b0518'); g.strokeStyle = '#e8dcff'; g.lineWidth = .005; g.beginPath(); g.arc(0, 0, .032, t * 7, t * 7 + 2.2); g.stroke(); g.beginPath(); g.arc(0, 0, .032, t * 7 + 3.1, t * 7 + 5); g.stroke(); }
        else { elipse(g, ox * .012, oy * .012, .021, .029, K); elipse(g, ox * .012 - .006, .011 + oy * .012, .0065, .008, '#fff'); }
      });
      ponto(25 * s, 24 + P.sobr.alt * 14, () => { g.strokeStyle = tom(cab.sobr || cab.cor, -.25); g.lineWidth = c.sobrGrossa ? .021 : .015; const a = P.sobr.ang * .024 * s; g.beginPath(); g.moveTo(-.037, a); g.quadraticCurveTo(0, .013, .037, -a); g.stroke(); });
    }
    // nariz e boca
    { const n = pr(0, -13, 1.05), k = Math.sin(yaw); g.strokeStyle = tom(pele, -.36); g.lineWidth = .0085; g.beginPath(); if (Math.abs(k) > .3 && n[2] > -.2) { const s = Math.sign(k), x = n[0] + (Math.abs(k) > .8 ? .012 * s : 0); elipse(g, x, n[1], .021, .019, tom(pele, -.05)); g.beginPath(); g.arc(x, n[1], .021, s > 0 ? -1.9 : 1.2 + PI * .55, s > 0 ? .9 : PI * 1.65); g.stroke(); } else if (n[2] > 0) { g.arc(n[0], n[1], .015, -2.7, -.5); g.stroke(); } }
    ponto(0, -40, L => {
      const K = '#2a1220', b = P.boca, a = P.abre, s = Math.sin(yaw) < 0 ? -1 : 1; g.strokeStyle = K; g.lineWidth = .0105; g.beginPath();
      const boca = (w, h, dente) => { g.fillStyle = K; g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, TAU); g.fill(); g.save(); g.clip(); elipse(g, 0, -h * .75, w * .75, h * .55, '#e0556a'); if (dente) { g.fillStyle = '#fff8ec'; g.fillRect(-w, h * .55, w * 2, h); } g.restore(); };
      if (b === 'meio') { g.moveTo(-.034 * s, -.002); g.quadraticCurveTo(.012 * s, -.018, .038 * s, .016); g.stroke(); g.lineWidth = .006; g.beginPath(); g.moveTo(.036 * s, .023); g.lineTo(.044 * s, .011); g.stroke(); }
      else if (b === 'sorriso') { g.arc(0, .024, .038, PI * 1.2, PI * 1.8); g.stroke(); }
      else if (b === 'triste') { g.arc(0, -.036, .036, PI * .22, PI * .78); g.stroke(); }
      else if (b === 'o') boca(.016 + .008 * a, .019 + .014 * a);
      else if (b === 'grito') boca(.045, .034 + .026 * a, true);
      else if (b === 'bocejo') boca(.030 + .012 * a, .028 + .034 * a);
      else if (b === 'fala') boca(.028, .005 + .024 * a, true);
      else if (b === 'riso') { g.beginPath(); g.moveTo(-.048, .014); g.quadraticCurveTo(0, .004, .048, .014); g.quadraticCurveTo(.036, -.044, 0, -.044); g.quadraticCurveTo(-.036, -.044, -.048, .014); g.fillStyle = K; g.fill(); g.save(); g.clip(); elipse(g, 0, -.044, .03, .02, '#e0556a'); g.fillStyle = '#fff8ec'; g.fillRect(-.05, 0, .1, .02); g.restore(); }
      else if (b === 'dentes') { g.fillStyle = '#fff8ec'; g.beginPath(); g.roundRect(-.042, -.020, .084, .038, .012); g.fill(); g.stroke(); g.lineWidth = .005; g.beginPath(); g.moveTo(-.04, -.001); g.lineTo(.04, -.001); for (const x of [-.021, 0, .021]) { g.moveTo(x, .017); g.lineTo(x, -.019); } g.stroke(); }
      else if (b === 'onda') { g.moveTo(-.04, 0); for (let i = 0; i <= 12; i++) g.lineTo(-.04 + i * .0067, Math.sin(i * 1.05 + t * 9) * .008); g.stroke(); }
      else { g.moveTo(-.026, 0); g.lineTo(.026, 0); g.stroke(); }
    });
    if (c.curativo) { ponto(0, -9, () => { g.save(); g.rotate(-.15); g.fillStyle = '#f0d5ae'; g.strokeStyle = '#b98f66'; g.lineWidth = .004; g.beginPath(); g.roundRect(-.05, -.013, .1, .026, .012); g.fill(); g.stroke(); g.fillStyle = '#ddb98c'; g.fillRect(-.014, -.012, .028, .024); g.restore(); }); }
  }
  // couro cabeludo: contorno do cabelo calculado na esfera (vale para frente, perfil e costas)
  if (cab.tipo !== 'careca') {
    const linhaCab = lo => { const a = Math.abs(((lo + 540) % 360) - 180); const b = cab.testa ?? 34, cost = cab.costeleta ?? -12; if (a < 62) return b + (cab.franja ? Math.sin(a * .25 + 1) * 5 : (1 - a / 62) * 7); if (a < 78) return mix(b, cost, (a - 62) / 16); if (a < 92) return cost; if (a < 106) return mix(cost, 12, (a - 92) / 14); return mix(12, -48, passo(106, 130, a)); };
    const e = 1.065, pts = []; for (let i = 0; i <= 48; i++) { const lo = -90 + i * 180 / 48 - yaw * 180 / PI; pts.push(pr(lo, linhaCab(lo), e)); }
    g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]));
    const f = pts[pts.length - 1], a0 = Math.atan2(f[1] / (ry * e), f[0] / (rx * e)), a1 = Math.atan2(pts[0][1] / (ry * e), pts[0][0] / (rx * e)); const N = 40, dA = ((a1 - a0) % TAU + TAU) % TAU, cach = cab.tipo === 'cacheado';
    for (let i = 0; i <= N; i++) { const a = a0 + dA * i / N; const o = cach ? 1.05 + Math.abs(Math.sin(i / N * PI * 7)) * .10 : cab.tipo === 'afro' ? 1.2 : 1 + (cab.topo || 0) * Math.max(0, Math.sin(a)); g.lineTo(Math.cos(a) * rx * e * o, Math.sin(a) * ry * e * o); } g.closePath();
    const gr = g.createLinearGradient(0, ry * 1.3, 0, -.05); gr.addColorStop(0, tom(cab.raspado || hc[0], .1)); gr.addColorStop(1, tom(cab.raspado || hc[0], -.16)); g.fillStyle = gr; g.fill(); g.strokeStyle = hc[1]; g.lineWidth = .006; g.stroke();
    if (!ms) { g.save(); g.clip(); g.strokeStyle = tom(hc[0], .3); g.globalAlpha = .38; g.lineWidth = .012; for (let i = 0; i < 5; i++) { const lo = -60 + i * 30; const a = pr(lo, 78, 1.02), b = pr(lo * 1.1, 45, 1.04); g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo((a[0] + b[0]) / 2 + .01, (a[1] + b[1]) / 2 + .014, b[0], b[1]); g.stroke(); } g.globalAlpha = 1; g.restore(); }
  }
  if (cab.tipo === 'longo') { if (cs <= -.2) { g.fillStyle = hc[0]; g.beginPath(); g.moveTo(-rx * 1.12, .06); g.bezierCurveTo(-rx * 1.3, -.16, -rx * 1.2 + bal, -.32, -rx * .8 + bal, -.36); g.lineTo(rx * .8 + bal, -.36); g.bezierCurveTo(rx * 1.2 + bal, -.32, rx * 1.3, -.16, rx * 1.12, .06); g.fill(); } else for (const s of [-1, 1]) { const o = pr(80 * s, 20, 1.08); if (Math.abs(yaw) < .5) { linha(g, [[o[0], o[1]], [o[0] + s * .012, o[1] - .14], [o[0] + bal, o[1] - .30]], .062, hc[1]); linha(g, [[o[0], o[1]], [o[0] + s * .012, o[1] - .14], [o[0] + bal, o[1] - .30]], .052, hc[0]); } } }
  if (cab.tipo === 'trancas') for (const s of [-1, 1]) { if (s * Math.sin(yaw) > .4 && cs > -.3) continue; const o = pr(100 * s, 0, 1.05); for (let i = 0; i < 6; i++) elipse(g, o[0] + s * .02 + bal * i * .3, o[1] - .03 - i * .05, .036 - i * .002, .032, i % 2 ? hc[0] : tom(hc[0], .12)); elipse(g, o[0] + s * .02 + bal * 2, o[1] - .33, .018, .022, cab.laco || '#e8506a'); }
  if (ms) ms.forEach((m, i) => zM(m) > .02 && mecha(m, i));
  if (cab.tipo === 'rabo') { if (cs <= 0) rabo(); for (const m of [[-20, 62, -62, 6, 1.12, .15, 0], [16, 64, 58, 18, 1.1, .13, 0], [-52, 50, -72, -14, 1.12, .09, 1]]) if (zM(m) > .02) mecha(m, 3); }
  // acessorios
  const faixaC = (la, w, c1, c2) => { const vis = []; for (let i = 0; i <= 24; i++) { const lo = -88 + i * 176 / 24 - yaw * 180 / PI; vis.push(pr(lo, la + 4 * Math.cos(lo * PI / 180), 1.10)); } linha(g, vis, w + .012, c2); linha(g, vis, w, c1); };
  if (c.mascara) { faixaC(54, .022, tom('#7a4dff', -.25), tom('#7a4dff', -.55)); for (const s of [-1, 1]) ponto(24 * s, 54, () => { g.translate(0, .016); g.scale(1.45, 1.05); g.rotate(-.1 * s); elipse(g, 0, .006, .063, .047, tom('#7a4dff', -.6)); elipse(g, 0, .006, .057, .041, '#8d63ff'); g.strokeStyle = '#efe4ff'; g.lineWidth = .008; g.beginPath(); g.arc(0, .018, .028, PI * 1.15, PI * 1.85); g.stroke(); for (const k of [-.6, 0, .6]) { g.beginPath(); g.moveTo(Math.sin(k) * .028, .018 - Math.cos(k) * .028); g.lineTo(Math.sin(k) * .042, .018 - Math.cos(k) * .042); g.stroke(); } }); }
  if (c.faixa) { faixaC(30, .036, c.faixa, tom(c.faixa, -.45)); for (const s of [-1, 1]) ponto(23 * s, 33, () => { elipse(g, 0, 0, .062, .052, '#4a3a30'); elipse(g, 0, 0, .049, .040, '#ffe07a'); elipse(g, -.015, .012, .016, .009, '#fffbe0', -.5); }); }
  if (c.oculos && Math.abs(yaw) < 1.7) { g.strokeStyle = '#3a2430'; for (const s of [-1, 1]) ponto(25 * s, 2, () => { g.fillStyle = 'rgba(255,255,255,.20)'; g.lineWidth = .009; g.beginPath(); g.arc(0, 0, .057, 0, TAU); g.fill(); g.stroke(); }); const a = pr(-10, 3), b = pr(10, 3); if (a[2] > 0 && b[2] > 0) linha(g, [[a[0], a[1]], [b[0], b[1]]], .008, '#3a2430'); }
}

export class Personagem {
  constructor(c, { ppm = 520, caixa = [-1.05, -.12, 1.05, 2.12], sombra = true } = {}) {
    this.c = c; this.ppm = ppm; this.cx = caixa; const w = Math.round((caixa[2] - caixa[0]) * ppm), h = Math.round((caixa[3] - caixa[1]) * ppm);
    [this.tela, this.g] = tela(w, h); this.tex = new THREE.CanvasTexture(this.tela); this.tex.colorSpace = THREE.NoColorSpace; this.tex.premultiplyAlpha = true; this.tex.anisotropy = 4;
    this.un = { map: { value: this.tex }, amb: { value: new THREE.Color(1, 1, 1) }, luz: { value: new THREE.Color(1, 1, 1) }, dir: { value: new THREE.Vector2(.5, .8) }, tam: { value: new THREE.Vector2(caixa[2] - caixa[0], caixa[3] - caixa[1]) }, rim: { value: .75 }, corRim: { value: new THREE.Color('#ffe2b0') }, vol: { value: .5 }, pt: { value: new THREE.Vector4(0, 0, .6, 0) }, corPt: { value: new THREE.Color('#7a4dff') }, tinge: { value: new THREE.Vector4(0, 0, 0, 0) }, alfa: { value: 1 }, nev: { value: new THREE.Vector4(0, 0, 0, 0) } };
    this.mat = new THREE.ShaderMaterial({ uniforms: this.un, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: FS });
    const geo = new THREE.PlaneGeometry(caixa[2] - caixa[0], caixa[3] - caixa[1]); geo.translate((caixa[0] + caixa[2]) / 2, (caixa[1] + caixa[3]) / 2, 0);
    this.malha = new THREE.Mesh(geo, this.mat); this.malha.castShadow = sombra;
    this.malha.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, alphaTest: .5, side: THREE.DoubleSide });
    this.obj = new THREE.Group(); this.obj.add(this.malha); this.pos = {};
  }
  luz(L) { const u = this.un; if (L.amb) u.amb.value.set(L.amb).multiplyScalar(L.ambF ?? 1); if (L.luz) u.luz.value.set(L.luz).multiplyScalar(L.luzF ?? 1); if (L.dir) u.dir.value.set(...L.dir); if (L.rim !== undefined) u.rim.value = L.rim; if (L.corRim) u.corRim.value.set(L.corRim); if (L.vol !== undefined) u.vol.value = L.vol; if (L.nev) { const k = hx(L.nev[0]); u.nev.value.set(k.r, k.g, k.b, L.nev[1]); } return this; }
  /** brilho proximo (poder, lava): ponto em metros no plano do personagem */
  brilho(x, y, r, f, c = '#7a4dff') { this.un.pt.value.set(x, y, r, f); this.un.corPt.value.set(c); return this; }
  tinge(c, a) { const k = hx(c); this.un.tinge.value.set(k.r, k.g, k.b, a); return this; }
  em(x, y, z, ry = 0, rz = 0, e = 1) { this.obj.position.set(x, y, z); this.obj.rotation.set(0, ry, rz, 'YXZ'); this.obj.scale.setScalar(e); return this; }
  /** vira o plano para a camera (so no eixo vertical) */
  encara(cam, rz = 0) { this.obj.rotation.set(0, Math.atan2(cam.position.x - this.obj.position.x, cam.position.z - this.obj.position.z), rz, 'YXZ'); return this; }
  /** ponto do corpo (depois de posar) no mundo */
  ponto(nome) { const p = this.pos[nome] || [0, 0]; this.obj.updateMatrixWorld(); return new THREE.Vector3(p[0], p[1], 0.01).applyMatrix4(this.obj.matrixWorld); }
  posa(P, t = 0) {
    const g = this.g, c = this.c, m = this.ppm, b = this.cx; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.tela.width, this.tela.height); g.setTransform(m, 0, 0, -m, -b[0] * m, b[3] * m);
    this.desenha(g, P, t); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-atop'; g.globalAlpha = .055; g.fillStyle = g.createPattern(ruido(), 'repeat'); g.fillRect(0, 0, this.tela.width, this.tela.height); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; this.tex.needsUpdate = true; return this;
  }
  desenha(g, P, t) {
    const c = this.c, esc = c.altura || 1; g.save(); g.scale(esc, esc);
    const yaw = P.giro * PI / 2, C = Math.cos(yaw), S = Math.sin(yaw), res = Math.sin(t * 2.2 + (c.semente || 0)) * .006, R = c.roupa, fx = COR_EL[c.elemento] || '#fff';
    const Q = [P.x, D.quadril + P.y], lean = -P.tronco * PI / 180, ct = Math.cos(lean), st = Math.sin(lean); const T = (x, y) => [Q[0] + x * ct - y * st, Q[1] + x * st + y * ct];
    const TH = D.tronco * P.estica, pBase = T(0, TH + res), hcab = [pBase[0] + P.cab.x + S * .015 - st * .02, pBase[1] + D.pescoco + D.ry * .93 + P.cab.y];
    // pernas
    const per = (l, frente) => { const s = l === 'E' ? -1 : 1, pe = P['pe' + l], h = T(s * .085 * Math.abs(C), .02), dir = (Math.abs(S) > .3 ? (S > 0 ? 1 : -1) : s * .6) * P['joelho' + l]; const tor = [pe[0], pe[1] + .075]; let [k, a] = ik(h, tor, D.coxa, D.canela, Math.sign(dir) || 1); this.pos['pe' + l] = pe.map(v => v * esc);
      const cc = R.calca, w = R.saia ? .075 : .145, escu = frente ? 0 : -.18; g.fillStyle = cc;
      sapato(g, R.pes, a, P['ponta' + l] * PI / 180, S, s, tom(R.corPes || '#d9d3c4', escu), c);
      const vx = a[0] - k[0], vy = a[1] - k[1], vn = Math.hypot(vx, vy) || 1, ba = [a[0] - vx / vn * .022, a[1] - vy / vn * .022]; elipse(g, h[0], h[1], w / 2, w / 2, tom(cc, escu)); g.lineCap = 'butt'; linha(g, [h, k, ba], w + .012, tom(cc, -.4)); linha(g, [h, k, ba], w, tom(cc, escu)); a = ba; g.lineCap = 'round'; linha(g, [[h[0] - .02, h[1]], [k[0] - .025, k[1]], [a[0] - .02, a[1] + .01]], w * .3, tom(cc, escu + .10));
      if (R.listra) { g.save(); g.globalAlpha = .5; linha(g, [[h[0] + .035, h[1]], [k[0] + .035, k[1]], [a[0] + .03, a[1]]], .012, R.listra); linha(g, [[h[0] - .045, h[1]], [k[0] - .045, k[1]], [a[0] - .04, a[1]]], .012, R.listra); g.restore(); }
      { const nx = -vy / vn * w * .44, ny = vx / vn * w * .44; linha(g, [[a[0] - nx, a[1] - ny], [a[0] + nx, a[1] + ny]], .018, tom(cc, -.3)); } };
    // bracos
    const ombro = l => { const s = l === 'E' ? -1 : 1; return T(s * D.wf / 2 * .93 * Math.abs(C), D.ombro - .035 + res); };
    const braco = (l, frente) => { const s = l === 'E' ? -1 : 1, o = ombro(l), m = P['mao' + l], alvo = T(m[0], D.ombro + m[1]); const [k, p] = ik(o, alvo, D.braco, D.ante, P['dobra' + l]); const an = Math.atan2(p[1] - k[1], p[0] - k[0]), ue = frente ? 0 : -.16;
      this.pos['mao' + l] = [(p[0] + Math.cos(an) * .05) * esc, (p[1] + Math.sin(an) * .05) * esc]; this.pos['cot' + l] = k.map(v => v * esc);
      g.save(); g.translate(p[0], p[1]); g.rotate(an + P['ang' + l] * PI / 180); mao(g, P['tipo' + l], tom(c.pele, ue), P['dobra' + l] > 0 ? 1 : -1); g.restore();
      const w = R.manga === 'curta' ? .118 : .128, pu = [mix(k[0], p[0], .92), mix(k[1], p[1], .92)];
      if (R.manga === 'curta') { linha(g, [o, k, p], .078, tom(c.pele, -.34)); linha(g, [o, k, p], .067, tom(c.pele, ue)); const me = [mix(o[0], k[0], .72), mix(o[1], k[1], .72)]; g.lineCap = 'butt'; linha(g, [o, me], w + .014, tom(R.cor, -.4)); linha(g, [o, me], w, tom(R.cor, ue)); g.lineCap = 'round'; elipse(g, o[0], o[1], w / 2, w / 2, tom(R.cor, ue)); }
      else { linha(g, [o, k, pu], w + .014, tom(R.cor, -.45)); linha(g, [o, k, pu], w, tom(R.cor, ue)); linha(g, [[o[0] - .022, o[1] + .01], [k[0] - .022, k[1] + .012], [pu[0] - .01, pu[1] + .018]], w * .26, tom(R.cor, ue + .09));
        if (R.faixa !== false) { if (P.poder > .02) { g.save(); g.shadowColor = fx; g.shadowBlur = 26 * P.poder; linha(g, [o, k, pu], .024, tom(fx, .35 * P.poder)); g.restore(); } linha(g, [[mix(o[0], k[0], .12), mix(o[1], k[1], .12)], k, pu], .024, tom(fx, ue + .25 * P.poder)); }
        const nx = -(p[1] - k[1]), ny = p[0] - k[0], n = Math.hypot(nx, ny) || 1; linha(g, [[pu[0] + nx / n * w * .42, pu[1] + ny / n * w * .42], [pu[0] - nx / n * w * .42, pu[1] - ny / n * w * .42]], .022, tom(R.punho || '#efe6cf', ue)); }
    };
    const perto = S > .02 ? 'E' : S < -.02 ? 'D' : null, longe = perto === 'E' ? 'D' : 'E', lado = Math.abs(S) > .42, costas = C < -.1;
    if (P.atras !== 'nada' && (lado || P.atrasLonge)) braco(longe, false);
    per(longe, false); per(perto || 'D', true);
    // tronco
    g.save(); g.translate(Q[0], Q[1]); g.rotate(lean); const aC = Math.abs(C), aS = Math.abs(S), hw = D.wf / 2 * aC + D.wd / 2 * aS, sx = S >= 0 ? 1 : -1, y0 = -.045, y1 = TH + res, wb = hw * .93;
    const forma = () => { g.beginPath(); g.moveTo(-wb, y0); g.lineTo(-hw, y1 - .11); g.quadraticCurveTo(-hw, y1 - .01, -hw + .10, y1); g.lineTo(hw - .10, y1); g.quadraticCurveTo(hw, y1 - .01, hw, y1 - .11); g.lineTo(wb, y0); g.closePath(); };
    if (R.saia) { g.fillStyle = R.saia; g.beginPath(); g.moveTo(-hw * .95, .06); g.lineTo(-hw * 1.35, -.42); g.quadraticCurveTo(0, -.47, hw * 1.35, -.42); g.lineTo(hw * .95, .06); g.fill(); g.strokeStyle = tom(R.saia, -.4); g.lineWidth = .007; g.stroke(); for (const x of [-.6, -.1, .45]) linha(g, [[hw * x, .0], [hw * x * 1.4, -.40]], .006, tom(R.saia, -.25)); }
    forma(); g.strokeStyle = tom(R.cor, -.5); g.lineWidth = .014; g.stroke(); const gt = g.createLinearGradient(0, y1, 0, y0); gt.addColorStop(0, tom(R.cor, .08)); gt.addColorStop(1, tom(R.cor, -.14)); g.fillStyle = gt; g.fill(); g.save(); forma(); g.clip();
    const div = sx * (-D.wf / 2 * aC + D.wd / 2 * aS), fc = sx * D.wd / 2 * aS, fw = D.wf / 2 * aC;
    if (aS > .08) { g.fillStyle = tom(R.cor, -.24); if (sx > 0) g.fillRect(-1, y0, 1 + div, 1); else g.fillRect(div, y0, 1, 1); linha(g, [[div, y0], [div, y1 - .02]], .006, tom(R.cor, -.45)); }
    g.translate(fc, 0); g.scale(Math.max(aC, .02), 1);
    if (!costas) {
      if (R.tipo === 'aberta') { const L1 = D.wf * .235; g.fillStyle = R.dentro; g.beginPath(); g.moveTo(-L1 * .55, y1 + .02); g.lineTo(-L1, y1 - .2); g.lineTo(-L1 * .9, y0); g.lineTo(L1 * .9, y0); g.lineTo(L1, y1 - .2); g.lineTo(L1 * .55, y1 + .02); g.fill(); for (const s of [-1, 1]) { linha(g, [[s * L1 * .6, y1 + .02], [s * L1, y1 - .2], [s * L1 * .9, y0]], .014, tom(R.cor, -.45)); linha(g, [[s * (L1 * .6 + .014), y1 + .02], [s * (L1 + .014), y1 - .2], [s * (L1 * .9 + .014), y0]], .009, fx); } luaEstampa(g, 0, y1 - .24, .056); }
      else if (R.tipo === 'pijama') { luaEstampa(g, 0, y1 - .22, .075); linha(g, [[-.17, y0 + .035], [.17, y0 + .035]], .006, tom(R.cor, -.25)); g.strokeStyle = tom(R.cor, -.25); g.lineWidth = .02; g.beginPath(); g.arc(0, y1 + .02, .085, PI * 1.1, PI * 1.9); g.stroke(); }
      else if (R.tipo === 'prof') { g.fillStyle = '#f4ead2'; g.beginPath(); g.moveTo(-.075, y1 + .02); g.lineTo(0, y1 - .24); g.lineTo(.075, y1 + .02); g.fill(); linha(g, [[0, y1 - .24], [0, y0]], .007, tom(R.cor, -.4)); for (let i = 0; i < 4; i++) elipse(g, .018, y1 - .28 - i * .075, .009, .009, '#e8c66a'); }
      else { g.fillStyle = '#f4ead2'; g.beginPath(); g.moveTo(-.08, y1 + .02); g.lineTo(0, y1 - .13); g.lineTo(.08, y1 + .02); g.fill(); linha(g, [[-.085, y1 + .01], [0, y1 - .135], [.085, y1 + .01]], .022, tom(R.cor, -.32)); g.setLineDash([.012, .012]); linha(g, [[0, y1 - .15], [0, y0]], .008, '#c9bfae'); g.setLineDash([]); g.fillStyle = fx; g.beginPath(); g.moveTo(-.2, y1 - .20); g.lineTo(0, y1 - .27); g.lineTo(.2, y1 - .20); g.lineTo(.2, y1 - .165); g.lineTo(0, y1 - .235); g.lineTo(-.2, y1 - .165); g.fill(); }
      if (R.escudo !== false && R.tipo !== 'pijama' && R.tipo !== 'prof') { g.save(); g.translate(.115, y1 - (R.tipo === 'aberta' ? .16 : .12)); elipse(g, 0, 0, .037, .037, '#f4ead2'); elipse(g, 0, 0, .031, .031, tom(fx, -.25)); g.scale(.024, -.024); simbolo(g, c.elemento, '#fff8e6'); g.restore(); }
    } else { if (R.tipo !== 'pijama') { g.fillStyle = tom(R.cor, -.16); g.beginPath(); g.ellipse(0, y1 - .02, .115, .09, 0, PI, TAU); g.fill(); g.save(); g.translate(0, y1 - .25); elipse(g, 0, 0, .075, .075, tom(fx, -.1)); g.scale(.052, -.052); simbolo(g, c.elemento, '#fff8e6'); g.restore(); } else linha(g, [[-.17, y0 + .035], [.17, y0 + .035]], .006, tom(R.cor, -.25)); }
    g.restore(); if (R.tipo !== 'pijama') { g.save(); forma(); g.clip(); g.fillStyle = R.punho || '#efe6cf'; g.fillRect(-1, y0, 2, .026); g.restore(); } g.restore();
    // pescoco, cabeca
    if (P.semCabeca !== 1) { const a = T(0, TH - .03); linha(g, [a, [mix(a[0], hcab[0], .55), mix(a[1], hcab[1], .55)]], .105, tom(c.pele, -.24)); }
    this.pos.cabeca = hcab.map(v => v * esc); this.pos.peito = T(0, D.ombro * .75).map(v => v * esc);
    const cabF = () => { g.save(); g.translate(hcab[0], hcab[1]); g.rotate(lean * .35 - P.cab.incl * PI / 180); cabeca(g, c, P, t); g.restore(); };
    if (P.bracoSobre) { cabF(); if (!lado) braco(longe, true); braco(perto || 'D', true); }
    else { if (!lado) braco(longe, true); braco(perto || 'D', true); cabF(); }
    g.restore();
  }
}
function luaEstampa(g, x, y, r) { g.fillStyle = '#fff3cf'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.arc(x + r * .42, y + r * .22, r * .82, 0, TAU, true); g.fill('evenodd'); elipse(g, x + r * .95, y + r * .5, r * .13, r * .13, '#fff3cf'); elipse(g, x + r * .7, y - r * .5, r * .09, r * .09, '#fff3cf'); }
function sapato(g, tipo, a, ang, S, s, co, c) {
  const d = Math.abs(S) > .3 ? Math.sign(S) : s, L = mix(.13, .235, Math.abs(S)); g.save(); g.translate(a[0], a[1]); g.scale(d, 1); g.rotate(ang); const K = tom(co, -.5); g.lineWidth = .008; g.strokeStyle = K; g.fillStyle = co;
  if (tipo === 'meia' || tipo === 'pe') { g.beginPath(); g.moveTo(-.05, .05); g.lineTo(-.055, -.05); g.quadraticCurveTo(-.05, -.075, 0, -.075); g.lineTo(L * .72, -.075); g.quadraticCurveTo(L * .95, -.055, L * .62, -.02); g.lineTo(.05, .05); g.closePath(); g.fill(); g.stroke(); }
  else {
    g.beginPath(); g.moveTo(-.062, .04); g.lineTo(-.068, -.045); g.quadraticCurveTo(-.06, -.066, -.03, -.066); g.lineTo(L * .8, -.066); g.quadraticCurveTo(L * 1.02, -.045, L * .72, -.005); g.quadraticCurveTo(L * .45, .012, .06, .045); g.closePath(); g.fill(); g.stroke();
    if (tipo === 'pantufa') { for (let i = 0; i < 5; i++) elipse(g, -.05 + i * .028, .038, .021, .018, '#f3ecff'); elipse(g, L * .62, -.004, .013, .013, '#f3ecff'); elipse(g, L * .80, -.02, .008, .008, '#2a1840'); }
    else { linha(g, [[-.06, -.066], [L * .82, -.066]], .020, tipo === 'patins' ? '#dff6ff' : '#f7f1e2'); g.strokeStyle = tom(co, .35); g.lineWidth = .006; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(.035 + i * .026, .022 - i * .010); g.lineTo(.055 + i * .026, .004 - i * .008); g.stroke(); } }
    if (tipo === 'patins') { linha(g, [[-.05, -.10], [L * .85, -.10], [L * 1.02, -.085]], .013, '#9fdcf2'); linha(g, [[-.01, -.07], [-.01, -.1]], .012, '#7fa9bd'); linha(g, [[L * .6, -.07], [L * .6, -.1]], .012, '#7fa9bd'); }
  }
  g.restore();
}
const ruido = () => memo('ruidoP', () => { const [c, g] = tela(256, 256), r = sorteio(3), d = g.createImageData(256, 256); for (let i = 0; i < d.data.length; i += 4) { const v = r() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } g.putImageData(d, 0, 0); g.globalAlpha = .35; for (let i = 0; i < 300; i++) { g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = 1; const x = r() * 256, y = r() * 256; g.beginPath(); g.moveTo(x, y); g.lineTo(x + r() * 26, y + r() * 4); g.stroke(); } return c; });

const FS = `varying vec2 u;varying float d;uniform sampler2D map;uniform vec3 amb,luz,corRim,corPt;uniform vec2 dir,tam;uniform float rim,vol,alfa;uniform vec4 pt,tinge,nev;
void main(){vec4 s=texture2D(map,u);float a=s.a;if(a*alfa<.02)discard;vec3 c=pow(max(s.rgb/a,0.),vec3(2.2));vec2 e=normalize(dir)/tam;
float m1=textureLod(map,u+e*.055,4.5).a,m0=textureLod(map,u-e*.055,4.5).a;float v=clamp((m0-m1)*1.0,-1.,1.);
float r1=1.-smoothstep(.15,.85,texture2D(map,u+e*.0085).a),r2=1.-smoothstep(.15,.85,texture2D(map,u+vec2(-e.x,e.y)*.006).a);
vec3 L=amb+luz*clamp(.62+v*vol,0.,1.6);vec3 o=c*L;
vec2 q=(u-.5)*tam;float g=exp(-dot(q-pt.xy,q-pt.xy)/(pt.z*pt.z))*pt.w;vec2 n=vec2(textureLod(map,u-vec2(.05,0.)/tam,4.).a-textureLod(map,u+vec2(.05,0.)/tam,4.).a,textureLod(map,u-vec2(0.,.05)/tam,4.).a-textureLod(map,u+vec2(0.,.05)/tam,4.).a);float nl=clamp(dot(n,normalize(pt.xy-q+1e-4))*1.2+.55,0.,1.7);
o+=(c*.9+.10)*corPt*g*nl;o=mix(o,corRim*(luz*.75+amb*.5+.12),clamp(r1+r2*.35,0.,1.)*rim);
o+=corPt*g*clamp(1.-textureLod(map,u+normalize(pt.xy-q+1e-4)/tam*.012,1.).a,0.,1.)*1.3;
o=mix(o,nev.rgb,1.-exp(-d*nev.a));o=mix(o,tinge.rgb,tinge.a);gl_FragColor=vec4(o*a*alfa,a*alfa);}`;

// ---------- elenco
const J = '#2c3a78', CALCA = '#39406a';
export const ELENCO = {
  teo: { pele: '#eab583', cabelo: { tipo: 'teo', cor: '#3b2f63', mecha: '#8f6bff', testa: 40 }, elemento: 'gravidade', mascara: true, semente: 1, roupa: { tipo: 'aberta', cor: J, dentro: '#f0b640', calca: '#8d84bb', listra: '#cfc6f2', pes: 'pantufa', corPes: '#8d63ff' } },
  teoPijama: { pele: '#eab583', cabelo: { tipo: 'teo', cor: '#3b2f63', mecha: '#8f6bff', testa: 40 }, elemento: 'gravidade', mascara: true, semente: 1, roupa: { tipo: 'pijama', cor: '#f0b640', manga: 'curta', calca: '#8d84bb', listra: '#cfc6f2', pes: 'meia', corPes: '#f3ecdc' } },
  dante: { pele: '#f0b48c', cabelo: { tipo: 'dante', cor: '#e2481f', mecha: '#ffb03a', raspado: '#7a2417', testa: 38 }, elemento: 'fogo', sardas: true, curativo: true, sobrGrossa: true, semente: 3, altura: 1.08, roupa: { tipo: 'uniforme', cor: '#3a2f5e', calca: '#33304e', pes: 'tenis', corPes: '#c9402a' } },
  iris: { pele: '#8a5638', cabelo: { tipo: 'rabo', cor: '#d8f1fb', mecha: '#8fd9f2', sobr: '#7fb7cc', laco: '#37a9d6', testa: 36, topo: .05 }, elemento: 'gelo', semente: 5, roupa: { tipo: 'uniforme', cor: J, calca: CALCA, pes: 'patins', corPes: '#f2fbff' } },
  zeca: { pele: '#c98a5a', cabelo: { tipo: 'zeca', cor: '#f5cf45', mecha: '#fff2a0', sobr: '#8a6a1c', testa: 38 }, elemento: 'raio', faixa: '#c98a1c', semente: 7, altura: .93, roupa: { tipo: 'uniforme', cor: J, calca: CALCA, pes: 'tenis', corPes: '#ffd23a' } },
  prof: { pele: '#e8b792', cabelo: { tipo: 'coque', cor: '#b9b4c4', testa: 36, topo: .08 }, elemento: 'x', oculos: true, semente: 9, roupa: { tipo: 'prof', cor: '#2f8a80', calca: '#5b4668', saia: '#6c3f63', pes: 'tenis', corPes: '#5a3a3a', faixa: false, punho: '#256d66' } },
  beto: { pele: '#7a4a30', cabelo: { tipo: 'afro', cor: '#3a2530', testa: 34 }, elemento: 'terra', semente: 11, roupa: { tipo: 'pijama', cor: '#5fae8a', manga: 'curta', calca: '#4d8f78', pes: 'pe', corPes: '#7a4a30' } },
};
const PELES = ['#f3c49c', '#e2a878', '#c98a5a', '#a86a42', '#7a4a30', '#5c3826', '#eebd94'], CAB = ['#3a2530', '#5a3424', '#8a4f2a', '#d9a441', '#1f1a26', '#b0532a', '#2f2440', '#7b4a9a'], TIPOS = ['curto', 'cacheado', 'afro', 'coque', 'longo', 'rabo', 'trancas', 'curto', 'cacheado', 'longo'], ELS = ['fogo', 'gelo', 'raio', 'planta', 'gravidade', 'agua', 'vento', 'terra'];
/** aluno figurante sorteado pela semente */
export function aluno(s) { const r = sorteio(s + 100), k = a => a[Math.floor(r() * a.length)]; const tipo = k(TIPOS); return { pele: k(PELES), cabelo: { tipo, cor: k(CAB), testa: 30 + r() * 10, franja: r() < .5, topo: r() * .14, laco: k(['#e8506a', '#ffd23a', '#62d8f5']) }, elemento: k(ELS.filter(e => e !== 'gravidade')), oculos: r() < .16, sardas: r() < .2, semente: s, altura: .92 + r() * .14, roupa: { tipo: 'uniforme', cor: J, calca: CALCA, pes: 'tenis', corPes: k(['#d9d3c4', '#c9402a', '#3f6fae', '#4d8f78', '#e0b13c']) } }; }

// ---------- movimentos prontos
/** passada: fase em voltas, amp = tamanho do passo. dir = lado para onde anda */
export function andar(f, amp = .26, dir = 1, corre = 0) {
  const pe = q => { const a = (q % 1 + 1) % 1; const x = a < .5 ? mix(amp, -amp, a * 2) : mix(-amp, amp, (a - .5) * 2), y = a < .5 ? 0 : Math.sin((a - .5) * TAU) * (.10 + corre * .22); return [x * dir, y]; };
  const s = Math.sin(f * TAU), b = Math.cos(f * TAU * 2); const c = corre;
  return { giro: dir * .8, cab: { giro: dir * .75 }, y: -.035 - c * .03 + b * (.012 + c * .02), tronco: dir * (3 + c * 14), peE: pe(f), peD: pe(f + .5), pontaE: pe(f)[1] * -260, pontaD: pe(f + .5)[1] * -260, maoE: [dir * (-s * (.20 + c * .14)) + dir * c * .06, -.44 + c * .16 + Math.max(0, -s) * .06], maoD: [dir * (s * (.20 + c * .14)) + dir * c * .06, -.44 + c * .16 + Math.max(0, s) * .06], dobraE: dir, dobraD: dir, tipoE: c ? 'punho' : 'relax', tipoD: c ? 'punho' : 'relax' };
}
export const SENTADO = dir => ({ giro: dir * .85, cab: { giro: dir * .7 }, y: -.33, peE: [dir * .36, 0], peD: [dir * .40, 0], maoE: [dir * .30, -.36], maoD: [dir * .32, -.34], dobraE: dir, dobraD: dir });
export const DEITADO = { giro: 0, maoE: [-.50, .10], maoD: [.50, .10], dobraE: 1, dobraD: -1, tipoE: 'aberta', tipoD: 'aberta', peE: [-.22, .03], peD: [.22, .03] };
