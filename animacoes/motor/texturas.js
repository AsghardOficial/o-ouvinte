// Texturas pintadas em canvas: tijolo, madeira, pedra, piso, grama... com variacao de cor, manchas e lascas.
import { THREE, sorteio, TAU } from './nucleo.js';
const guarda = new Map();
export const memo = (k, f) => { if (!guarda.has(k)) guarda.set(k, f()); return guarda.get(k); };
export function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; return [c, g]; }
export const hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
export function textura(c, { rep = true, an = 8 } = {}) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; return t; }
function manchas(g, w, h, r, n, cores, tam, alfa) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, s = tam * (.4 + r()); const q = g.createRadialGradient(x, y, 0, x, y, s); const c = cores[Math.floor(r() * cores.length)]; q.addColorStop(0, c); q.addColorStop(1, 'transparent'); g.globalAlpha = alfa * (.4 + r() * .6); g.fillStyle = q; for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx + s > 0 && x + dx - s < w && y + dy + s > 0 && y + dy - s < h) { g.save(); g.translate(dx, dy); g.fillRect(x - s, y - s, s * 2, s * 2); g.restore(); } }
  g.globalAlpha = 1;
}
function riscos(g, w, h, r, n, c, alfa, comp = 40) { g.strokeStyle = c; for (let i = 0; i < n; i++) { g.globalAlpha = alfa * r(); g.lineWidth = .6 + r() * 1.6; const x = r() * w, y = r() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * comp, y + (r() - .5) * comp * .4); g.stroke(); } g.globalAlpha = 1; }

/** contorno de tinta tremido por cima de um retangulo ja pintado */
const TINTA = '#1f0f24';
function borda(g, r, X, Y, w, h, l, a = 1) { g.save(); g.globalAlpha = a; g.strokeStyle = TINTA; g.lineWidth = l; g.beginPath(); const j = () => (r() - .5) * 2.2, k = 5; g.moveTo(X + k + j(), Y + j()); g.lineTo(X + w * .5, Y + j()); g.lineTo(X + w - k, Y + j()); g.quadraticCurveTo(X + w, Y, X + w + j(), Y + k); g.lineTo(X + w + j(), Y + h - k); g.quadraticCurveTo(X + w, Y + h, X + w - k, Y + h + j()); g.lineTo(X + w * .5, Y + h + j()); g.lineTo(X + k, Y + h + j()); g.quadraticCurveTo(X, Y + h, X + j(), Y + h - k); g.lineTo(X + j(), Y + k); g.quadraticCurveTo(X, Y, X + k + j(), Y + j()); g.stroke(); g.restore(); }
/** rachadura de desenho: grossa no comeco, fina na ponta, com um galho */
function trinca(g, r, x, y, a, n, l, cor = TINTA) { g.strokeStyle = cor; for (let i = 0; i < n; i++) { const c = 10 + r() * 18; a += (r() - .5) * 1.5; const nx = x + Math.cos(a) * c, ny = y + Math.sin(a) * c; g.lineWidth = Math.max(.8, l * (1 - i / n)); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny; if (n > 4 && r() < .22) trinca(g, r, x, y, a + (r() < .5 ? 1 : -1) * (.7 + r() * .5), Math.floor(n * .4), l * .6, cor); } }

/** parede de tijolos; h,s,l sao faixas [min,max] */
export const tijolo = (id, { h = [12, 28], s = [30, 46], l = [44, 62], rejunte = '#54343c', escuros = .20, sem = 3 } = {}) => memo('tij' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); g.fillStyle = rejunte; g.fillRect(0, 0, 1024, 1024); manchas(g, 1024, 1024, r, 40, ['#33202e', '#7c5a56'], 90, .6);
  const bh = 64, bw = 170.667;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) {
    const px = x * bw + (y % 2) * bw / 2, py = y * bh, e = r() < escuros, cl = !e && r() < .1; const H = h[0] + r() * (h[1] - h[0]), S = s[0] + r() * (s[1] - s[0]), L = (e ? -15 : cl ? 9 : 0) + l[0] + r() * (l[1] - l[0]), ox = 5 + r() * 3, oy = 5 + r() * 3, sem2 = 1 + Math.floor(r() * 9999);
    for (const dx of [0, -1024]) {
      const q = sorteio(sem2), X = px + dx + ox, Y = py + oy, w = bw - 12, hh = bh - 12; if (X + w < -4) continue;
      g.fillStyle = hsl(H, S, L); g.beginPath(); g.roundRect(X, Y, w, hh, 6); g.fill(); g.save(); g.clip();
      g.fillStyle = hsl(H + 6, S + 4, L + 10, .75); g.fillRect(X, Y, w, 9); g.fillStyle = hsl(H - 14, S + 4, L - 15, .7); g.fillRect(X, Y + hh - 13, w, 13); g.fillStyle = hsl(H - 14, S + 4, L - 15, .45); g.fillRect(X + w - 14, Y, 14, hh);
      for (let k = 0; k < 4; k++) { g.fillStyle = hsl(H - 10, S, L - 18, .7 * q()); g.beginPath(); g.ellipse(X + q() * w, Y + q() * hh, 1.5 + q() * 3.5, 1.2 + q() * 2.4, 0, 0, TAU); g.fill(); }
      if (q() < .3) { g.strokeStyle = hsl(H - 10, S, L - 20, .7); g.lineWidth = 2; for (let k = 0; k < 4; k++) { const a = X + w * (.2 + q() * .55) + k * 9; g.beginPath(); g.moveTo(a, Y + hh * .3); g.lineTo(a - 9, Y + hh * .72); g.stroke(); } }
      if (q() < .13) trinca(g, q, X + q() * w, Y, 1.3, 5, 3.2); if (q() < .1) { g.fillStyle = TINTA; g.beginPath(); const a = q() < .5 ? X : X + w, d = a === X ? 1 : -1; g.moveTo(a, Y); g.lineTo(a + d * (14 + q() * 10), Y); g.lineTo(a + d * 8, Y + 8); g.lineTo(a, Y + 14 + q() * 8); g.fill(); } g.restore(); borda(g, q, X, Y, w, hh, 3.4, .92);
    }
  }
  return textura(c);
});
/** tabuas: verticais (lambri) ou deitadas (piso) */
export const madeira = (id, { base = [18, 38, 30], n = 6, vert = false, var_ = 8, fresta = '#170a16', sem = 5, juntas = true } = {}) => memo('mad' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); const th = 1024 / n;
  if (vert) { g.translate(1024, 0); g.rotate(Math.PI / 2); }
  for (let i = 0; i < n; i++) {
    const corte = juntas ? [0, 300 + r() * 420, 1024] : [0, 1024];
    for (let j = 0; j < corte.length - 1; j++) {
      const x0 = corte[j], x1 = corte[j + 1], L = base[2] + (r() - .5) * 2 * var_, Hh = base[0] + (r() - .5) * 7, S = base[1] + 7; g.save(); g.beginPath(); g.rect(x0, i * th, x1 - x0, th); g.clip();
      g.fillStyle = hsl(Hh, S, L); g.fillRect(x0, i * th, x1 - x0, th);
      for (let k = 0; k < 13; k++) { const y = i * th + r() * th, a = r() * 6, f = r() * 6; g.strokeStyle = hsl(Hh, S + 4, L - 8 + r() * 13, .30 + r() * .3); g.lineWidth = 2 + r() * 5; g.beginPath(); for (let x = x0; x <= x1; x += 32) g.lineTo(x, y + Math.sin(x * .008 + f) * a); g.stroke(); }
      for (let k = 0; k < 3; k++) { const y = i * th + th * (.2 + r() * .6), a = 3 + r() * 5, f = r() * 6, xi = x0 + r() * (x1 - x0) * .6, xf = xi + 90 + r() * 260; g.strokeStyle = hsl(Hh - 8, S, Math.max(4, L - 19), .75); g.lineWidth = 2.2; g.beginPath(); for (let x = xi; x <= xf; x += 20) g.lineTo(x, y + Math.sin(x * .011 + f) * a); g.stroke(); }
      if (r() < .34) { const kx = x0 + r() * (x1 - x0), ky = i * th + th * (.3 + r() * .4); for (let k = 4; k > 0; k--) { g.strokeStyle = hsl(Hh - 6, S, L - 17, .7); g.lineWidth = 2.6; g.beginPath(); g.ellipse(kx, ky, k * 10, k * 4.4, 0, 0, TAU); g.stroke(); } g.fillStyle = hsl(Hh - 6, S, L - 20, .9); g.beginPath(); g.ellipse(kx, ky, 7, 3.4, 0, 0, TAU); g.fill(); }
      g.fillStyle = hsl(Hh + 5, S + 4, L + 11, .65); g.fillRect(x0, i * th + 5, x1 - x0, 5); g.fillStyle = hsl(Hh - 10, S, L - 12, .5); g.fillRect(x0, (i + 1) * th - 14, x1 - x0, 9); g.fillStyle = fresta; g.fillRect(x0, i * th, x1 - x0, 5); g.fillRect(x0, (i + 1) * th - 4, x1 - x0, 4); if (j) { g.fillRect(x0 - 1, i * th, 6, th); for (const yy of [.25, .75]) { g.beginPath(); g.arc(x0 + 20, (i + yy) * th, 4, 0, TAU); g.fill(); } } g.restore();
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); manchas(g, 1024, 1024, r, 14, [hsl(base[0], base[1], base[2] - 12), hsl(base[0] + 8, base[1], base[2] + 12)], 160, .28); return textura(c);
});
/** blocos de pedra em fiadas */
export const pedra = (id, { h = [26, 40], s = [18, 30], l = [54, 68], n = 8, rejunte = '#4c3644', musgo = 0, sem = 9 } = {}) => memo('ped' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); g.fillStyle = rejunte; g.fillRect(0, 0, 1024, 1024); const bh = 1024 / n;
  for (let y = 0; y < n; y++) {
    let x = -r() * 160; const larg = []; let soma = 0; while (soma < 1024) { const w = Math.min(130 + r() * 170, 1024 - soma); larg.push(w); soma += w; }
    for (const w of larg) {
      const H = h[0] + r() * (h[1] - h[0]), S = s[0] + r() * (s[1] - s[0]), L = l[0] + r() * (l[1] - l[0]) - (r() < .12 ? 9 : 0), sem2 = 1 + Math.floor(r() * 9999); const pinta = X => {
        const q = sorteio(sem2), px = X + 5, py = y * bh + 5, pw = w - 10, ph = bh - 10; if (pw < 6) return; g.fillStyle = hsl(H, S, L); g.beginPath(); g.roundRect(px, py, pw, ph, 9); g.fill(); g.save(); g.clip();
        g.fillStyle = hsl(H + 4, S + 4, L + 10, .8); g.fillRect(px, py, pw, 10); g.fillRect(px, py, 6, ph); g.fillStyle = hsl(H - 22, S + 4, L - 17, .6); g.fillRect(px, py + ph - 15, pw, 15); g.fillRect(px + pw - 11, py, 11, ph);
        for (let k = 0; k < 6; k++) { g.fillStyle = hsl(H - 14, S, L - 16, .6 * q()); g.beginPath(); g.ellipse(px + q() * pw, py + q() * ph, 2 + q() * 5, 1.4 + q() * 3, 0, 0, TAU); g.fill(); }
        if (q() < .24) trinca(g, q, px + q() * pw, q() < .5 ? py : py + ph, q() < .5 ? 1.2 : -1.2, 7, 4); if (q() < .2) { g.strokeStyle = hsl(H - 16, S, L - 22, .7); g.lineWidth = 2.4; for (let k = 0; k < 5; k++) { const a = px + pw * .3 + k * 11; g.beginPath(); g.moveTo(a, py + ph * .62); g.lineTo(a - 12, py + ph * .86); g.stroke(); } } g.restore(); borda(g, q, px, py, pw, ph, 4, .92);
      };
      pinta(x); if (x + w > 1024) pinta(x - 1024); if (x < 0) pinta(x + 1024); x += w;
    }
  }
  manchas(g, 1024, 1024, r, 40, ['#fff0cc', '#4b3050', '#c9a070'], 80, .2);
  if (musgo) for (let i = 0; i < 260 * musgo; i++) { const y = Math.floor(r() * n) * bh + (r() - .5) * 20, x = r() * 1024; g.fillStyle = hsl(86 + r() * 30, 45, 28 + r() * 16, .7); g.beginPath(); g.ellipse(x, y, 5 + r() * 18, 3 + r() * 7, 0, 0, TAU); g.fill(); }
  return textura(c);
});
export const xadrez = (id, a = '#f0dcab', b = '#26344f') => memo('xad' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(4); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 256, Y = y * 256; g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(X, Y, 256, 256); g.globalAlpha = .12; for (let k = 0; k < 9; k++) { g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = 2 + r() * 9; g.beginPath(); const yy = Y + r() * 256; g.moveTo(X, yy); g.bezierCurveTo(X + 80, yy + r() * 60 - 30, X + 170, yy + r() * 60 - 30, X + 256, yy + r() * 50 - 25); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = 'rgba(28,14,36,.95)'; g.lineWidth = 8; g.strokeRect(X, Y, 256, 256); g.strokeStyle = 'rgba(255,245,220,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 6, Y + 250); g.lineTo(X + 6, Y + 6); g.lineTo(X + 250, Y + 6); g.stroke(); }
  riscos(g, 1024, 1024, r, 50, '#1a1020', .5, 50); for (let i = 0; i < 9; i++) trinca(g, r, 60 + r() * 900, 60 + r() * 900, r() * 6, 7, 4); return textura(c);
});
export const azulejo = (id, base = [40, 26, 78], n = 4) => memo('azu' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(12), w = 1024 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const L = base[2] + (r() - .5) * 8; g.fillStyle = hsl(base[0], base[1], L); g.fillRect(x * w, y * w, w, w); g.fillStyle = hsl(base[0], base[1], L + 6, .5); g.fillRect(x * w + 5, y * w + 5, w - 10, 6); g.strokeStyle = 'rgba(40,20,44,.95)'; g.lineWidth = 9; g.strokeRect(x * w, y * w, w, w); } manchas(g, 1024, 1024, r, 30, ['#b79a72', '#fffbe8'], 90, .25); riscos(g, 1024, 1024, r, 40, '#4d3a50', .4, 60); for (let i = 0; i < 9; i++) trinca(g, r, 60 + r() * 900, 60 + r() * 900, r() * 6, 8, 4.4); return textura(c);
});
export const reboco = (id, base = [42, 14, 70]) => memo('reb' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(21); g.fillStyle = hsl(...base); g.fillRect(0, 0, 1024, 1024); manchas(g, 1024, 1024, r, 70, [hsl(base[0], base[1], base[2] + 9), hsl(base[0] - 14, base[1], base[2] - 12)], 130, .4); riscos(g, 1024, 1024, r, 40, hsl(base[0], base[1], base[2] - 26), .5, 70);
  for (let i = 0; i < 9; i++) { g.fillStyle = hsl(base[0] - 10, base[1] + 5, base[2] - 13, .45); g.beginPath(); const x = r() * 1024, y = r() * 1024; for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k / 9 * TAU) * (12 + r() * 32), y + Math.sin(k / 9 * TAU) * (8 + r() * 20)); g.fill(); } for (let i = 0; i < 7; i++) trinca(g, r, 80 + r() * 860, 80 + r() * 860, r() * 6, 9, 3.6, hsl(base[0] - 20, base[1] + 10, Math.max(12, base[2] - 46))); return textura(c);
});
export const grama = () => memo('grama', () => {
  const [c, g] = tela(1024, 1024), r = sorteio(33); g.fillStyle = hsl(92, 48, 27); g.fillRect(0, 0, 1024, 1024); manchas(g, 1024, 1024, r, 50, [hsl(84, 50, 36), hsl(110, 45, 18)], 120, .6);
  for (let i = 0; i < 9000; i++) { const x = r() * 1024, y = r() * 1024, a = -1.57 + (r() - .5) * 1.8, k = 8 + r() * 18; g.strokeStyle = hsl(78 + r() * 34, 45 + r() * 20, 24 + r() * 30, .8); g.lineWidth = 1.5 + r() * 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k); g.stroke(); } for (let i = 0; i < 50; i++) { g.fillStyle = '#f5efc8'; g.beginPath(); g.arc(r() * 1024, r() * 1024, 2.5 + r() * 2, 0, TAU); g.fill(); } return textura(c);
});
export const lousa = () => memo('lousa', () => { const [c, g] = tela(1024, 512), r = sorteio(8); g.fillStyle = '#254046'; g.fillRect(0, 0, 1024, 512); manchas(g, 1024, 512, r, 24, ['#3c6063', '#182c34'], 150, .5); g.globalAlpha = .07; g.strokeStyle = '#dff'; for (let i = 0; i < 40; i++) { g.lineWidth = 14 + r() * 34; g.beginPath(); const x = r() * 1024, y = r() * 512; g.moveTo(x, y); g.quadraticCurveTo(x + r() * 160 - 80, y + r() * 90 - 45, x + r() * 240 - 120, y + r() * 120 - 60); g.stroke(); } g.globalAlpha = 1; return textura(c, { rep: false }); });
/** simbolo dos elementos, desenhado em volta do (0,0) com raio 1 (y para baixo) */
export function simbolo(g, el, c = '#f6edd2') {
  g.save(); g.fillStyle = g.strokeStyle = c; g.lineWidth = .13; g.lineJoin = g.lineCap = 'round'; g.beginPath();
  if (el === 'fogo') { g.moveTo(0, -.8); g.bezierCurveTo(.1, -.35, .62, -.2, .55, .3); g.bezierCurveTo(.5, .75, -.5, .78, -.55, .28); g.bezierCurveTo(-.58, 0, -.3, -.1, -.26, -.36); g.bezierCurveTo(-.1, -.25, -.05, -.4, 0, -.8); g.fill(); }
  else if (el === 'gelo') { for (let i = 0; i < 6; i++) { g.save(); g.rotate(i * TAU / 6); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -.78); g.moveTo(0, -.5); g.lineTo(.2, -.68); g.moveTo(0, -.5); g.lineTo(-.2, -.68); g.stroke(); g.restore(); } }
  else if (el === 'raio') { [[.18, -.85], [-.45, .1], [-.05, .1], [-.2, .85], [.45, -.15], [.05, -.15]].forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); }
  else if (el === 'trovao') { g.beginPath(); g.arc(-.44, -.22, .32, 0, TAU); g.arc(.02, -.46, .42, 0, TAU); g.arc(.48, -.22, .30, 0, TAU); g.rect(-.44, -.26, .92, .36); g.fill(); g.beginPath(); [[.16, .18], [-.34, .62], [-.04, .62], [-.20, 1.02], [.40, .46], [.10, .46], [.28, .18]].forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * .52, .30); g.lineTo(s * .62, .66); g.stroke(); } }
  else if (el === 'gravidade') { g.arc(0, 0, .34, 0, TAU); g.fill(); g.lineWidth = .1; g.beginPath(); g.ellipse(0, 0, .82, .3, -.45, 0, TAU); g.stroke(); g.beginPath(); g.arc(.66, -.44, .12, 0, TAU); g.fill(); }
  else if (el === 'agua') { g.moveTo(0, -.8); g.bezierCurveTo(.25, -.3, .55, 0, .52, .3); g.bezierCurveTo(.45, .78, -.45, .78, -.52, .3); g.bezierCurveTo(-.55, 0, -.25, -.3, 0, -.8); g.fill(); }
  else if (el === 'planta') { g.moveTo(-.55, .6); g.bezierCurveTo(-.75, -.3, 0, -.75, .7, -.7); g.bezierCurveTo(.75, .1, .25, .65, -.4, .45); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .06; g.beginPath(); g.moveTo(-.55, .6); g.quadraticCurveTo(-.1, .1, .5, -.5); g.stroke(); }
  else if (el === 'vento') { g.lineWidth = .14; g.moveTo(-.75, -.2); g.lineTo(.2, -.2); g.arc(.2, -.45, .25, Math.PI / 2, -Math.PI, true); g.stroke(); g.beginPath(); g.moveTo(-.6, .12); g.lineTo(.5, .12); g.arc(.5, .36, .24, -Math.PI / 2, Math.PI * .9); g.stroke(); g.beginPath(); g.moveTo(-.75, .42); g.lineTo(-.05, .42); g.stroke(); }
  else { g.moveTo(-.7, .55); g.lineTo(-.2, -.6); g.lineTo(.15, .05); g.lineTo(.35, -.2); g.lineTo(.75, .55); g.closePath(); g.fill(); }
  g.restore();
}
export const COR_EL = { trovao: '#c04dff', gravidade: '#7a4dff', fogo: '#ff7a1f', gelo: '#62d8f5', raio: '#ffcf33', agua: '#3f8bff', planta: '#4fc05a', vento: '#cfe0e6', terra: '#c08a50' };
/** estandarte de tecido com o simbolo */
export const estandarte = el => memo('est' + el, () => {
  const [c, g] = tela(256, 640), k = { gravidade: '#4b2c9c', fogo: '#b3262c', gelo: '#2b8fb5', raio: '#d09a1c', agua: '#2a5fc0', planta: '#2f8a45', vento: '#7d8fa3', terra: '#7a5234' }[el] || '#334';
  g.beginPath(); g.moveTo(8, 0); g.lineTo(248, 0); g.lineTo(248, 560); g.lineTo(128, 630); g.lineTo(8, 560); g.closePath(); g.save(); g.clip(); g.fillStyle = k; g.fillRect(0, 0, 256, 640); for (let i = 0; i < 7; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.12)'; g.fillRect(i * 40, 0, 22, 640); } g.restore(); g.lineWidth = 13; g.strokeStyle = '#d8ab49'; g.stroke();
  g.strokeStyle = '#f3e6c0'; g.lineWidth = 5; g.beginPath(); g.arc(128, 250, 82, 0, TAU); g.stroke(); g.translate(128, 250); g.scale(60, 60); simbolo(g, el); return textura(c, { rep: false });
});
/** brasao da Academia: oito fatias com os elementos */
export const brasao = () => memo('brasao', () => {
  const [c, g] = tela(1024, 1024), els = ['fogo', 'gelo', 'raio', 'planta', 'gravidade', 'vento', 'agua', 'terra'], k = ['#b3262c', '#2b8fb5', '#d09a1c', '#2f8a45', '#4b2c9c', '#7d8fa3', '#2a5fc0', '#7a5234'];
  g.translate(512, 512); g.fillStyle = '#d8ab49'; g.beginPath(); g.arc(0, 0, 505, 0, TAU); g.fill(); g.fillStyle = '#3a2a4a'; g.beginPath(); g.arc(0, 0, 470, 0, TAU); g.fill();
  els.forEach((e, i) => { const a = i * TAU / 8; g.fillStyle = k[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 445, a + .02, a + TAU / 8 - .02); g.closePath(); g.fill(); g.save(); g.rotate(a + TAU / 16); g.translate(300, 0); g.rotate(-a - TAU / 16); g.scale(88, 88); simbolo(g, e); g.restore(); });
  g.fillStyle = '#d8ab49'; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill(); g.fillStyle = '#3a2a4a'; g.beginPath(); g.arc(0, 0, 98, 0, TAU); g.fill(); g.fillStyle = '#f3e6c0'; g.font = '900 120px Nunito'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('A', 0, 8); return textura(c, { rep: false });
});
/** mancha redonda macia (sombra de contato, brilho) */
export const macia = () => memo('macia', () => { const [c, g] = tela(128, 128), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.35, 'rgba(255,255,255,.55)'); q.addColorStop(.7, 'rgba(255,255,255,.14)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return textura(c, { rep: false }); });
