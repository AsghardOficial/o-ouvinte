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

/** parede de tijolos; h,s,l sao faixas [min,max] */
export const tijolo = (id, { h = [14, 32], s = [22, 38], l = [52, 70], rejunte = '#8d7a70', escuros = .14, sem = 3 } = {}) => memo('tij' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); g.fillStyle = rejunte; g.fillRect(0, 0, 1024, 1024); manchas(g, 1024, 1024, r, 40, ['#6b5a58', '#a8968a'], 90, .5);
  const bh = 64, bw = 170.667;
  for (let y = 0; y < 16; y++) for (let x = 0; x < 6; x++) {
    const px = x * bw + (y % 2) * bw / 2, py = y * bh, e = r() < escuros; const H = h[0] + r() * (h[1] - h[0]), S = s[0] + r() * (s[1] - s[0]), L = (e ? -14 : 0) + l[0] + r() * (l[1] - l[0]);
    for (const dx of [0, -1024]) {
      const X = px + dx + 4 + r() * 2, Y = py + 4 + r() * 2, w = bw - 9, hh = bh - 9;
      g.fillStyle = hsl(H, S, L); g.beginPath(); g.roundRect(X, Y, w, hh, 5); g.fill();
      g.fillStyle = hsl(H, S, L + 8, .55); g.fillRect(X + 3, Y + 1, w - 6, 4); g.fillStyle = hsl(H - 8, S + 5, L - 16, .5); g.fillRect(X + 3, Y + hh - 5, w - 6, 5);
      for (let k = 0; k < 3; k++) { g.fillStyle = hsl(H, S, L - 14, .5 * r()); g.beginPath(); g.ellipse(X + r() * w, Y + r() * hh, 1 + r() * 3, 1 + r() * 2, 0, 0, TAU); g.fill(); }
      if (r() < .25) { g.fillStyle = hsl(H, S - 6, L + 6, .5); g.beginPath(); g.ellipse(X + r() * w, Y + r() * hh, 14 + r() * 22, 5 + r() * 9, r(), 0, TAU); g.fill(); }
    }
  }
  return textura(c);
});
/** tabuas: verticais (lambri) ou deitadas (piso) */
export const madeira = (id, { base = [18, 38, 30], n = 6, vert = false, var_ = 7, fresta = '#1c0f14', sem = 5, juntas = true } = {}) => memo('mad' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); const th = 1024 / n;
  if (vert) { g.translate(1024, 0); g.rotate(Math.PI / 2); }
  for (let i = 0; i < n; i++) {
    const corte = juntas ? [0, 300 + r() * 420, 1024] : [0, 1024];
    for (let j = 0; j < corte.length - 1; j++) {
      const x0 = corte[j], x1 = corte[j + 1], L = base[2] + (r() - .5) * 2 * var_, Hh = base[0] + (r() - .5) * 7; g.save(); g.beginPath(); g.rect(x0, i * th, x1 - x0, th); g.clip();
      g.fillStyle = hsl(Hh, base[1], L); g.fillRect(x0, i * th, x1 - x0, th);
      for (let k = 0; k < 15; k++) { const y = i * th + r() * th, a = r() * 6, f = r() * 6; g.strokeStyle = hsl(Hh, base[1] + 4, L - 7 + r() * 11, .28 + r() * .3); g.lineWidth = 1.5 + r() * 4; g.beginPath(); for (let x = x0; x <= x1; x += 32) g.lineTo(x, y + Math.sin(x * .008 + f) * a); g.stroke(); }
      if (r() < .3) { const kx = x0 + r() * (x1 - x0), ky = i * th + th * (.3 + r() * .4); for (let k = 5; k > 0; k--) { g.strokeStyle = hsl(Hh, base[1], L - 10, .4); g.lineWidth = 2; g.beginPath(); g.ellipse(kx, ky, k * 9, k * 4, 0, 0, TAU); g.stroke(); } }
      g.fillStyle = hsl(Hh, base[1], L + 9, .5); g.fillRect(x0, i * th + 3, x1 - x0, 3); g.fillStyle = fresta; g.fillRect(x0, i * th, x1 - x0, 3); g.fillRect(x0, (i + 1) * th - 3, x1 - x0, 3); if (j) g.fillRect(x0 - 1, i * th, 4, th); g.restore();
    }
  }
  g.setTransform(1, 0, 0, 1, 0, 0); manchas(g, 1024, 1024, r, 14, [hsl(base[0], base[1], base[2] - 12), hsl(base[0] + 8, base[1], base[2] + 12)], 160, .3); return textura(c);
});
/** blocos de pedra em fiadas */
export const pedra = (id, { h = [28, 42], s = [10, 20], l = [58, 70], n = 8, rejunte = '#6f6470', musgo = 0, sem = 9 } = {}) => memo('ped' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(sem); g.fillStyle = rejunte; g.fillRect(0, 0, 1024, 1024); const bh = 1024 / n;
  for (let y = 0; y < n; y++) {
    let x = -r() * 160; const ini = x; const larg = []; let soma = 0; while (soma < 1024) { const w = Math.min(130 + r() * 170, 1024 - soma); larg.push(w < 60 ? w : w); soma += w; }
    for (const w of larg) {
      const H = h[0] + r() * (h[1] - h[0]), S = s[0] + r() * (s[1] - s[0]), L = l[0] + r() * (l[1] - l[0]); const pinta = X => {
        g.fillStyle = hsl(H, S, L); g.beginPath(); g.roundRect(X + 3, y * bh + 3, w - 6, bh - 6, 8); g.fill(); g.save(); g.clip();
        g.fillStyle = hsl(H, S, L + 9, .6); g.fillRect(X, y * bh + 3, w, 7); g.fillStyle = hsl(H + 230, S, L - 20, .4); g.fillRect(X, (y + 1) * bh - 12, w, 12); g.restore();
      };
      pinta(x); if (x + w > 1024) pinta(x - 1024); if (x < 0) pinta(x + 1024); x += w;
    }
  }
  manchas(g, 1024, 1024, r, 50, ['#fff3da', '#5b4a60', '#c9b08c'], 70, .22); riscos(g, 1024, 1024, r, 60, '#4d4050', .5, 60);
  if (musgo) for (let i = 0; i < 260 * musgo; i++) { const y = Math.floor(r() * n) * bh + (r() - .5) * 20, x = r() * 1024; g.fillStyle = hsl(90 + r() * 30, 35, 34 + r() * 14, .55); g.beginPath(); g.ellipse(x, y, 5 + r() * 18, 3 + r() * 6, 0, 0, TAU); g.fill(); }
  return textura(c);
});
export const xadrez = (id, a = '#efe0b8', b = '#2f3f52') => memo('xad' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(4); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { const X = x * 256, Y = y * 256; g.fillStyle = (x + y) % 2 ? a : b; g.fillRect(X, Y, 256, 256); g.globalAlpha = .12; for (let k = 0; k < 9; k++) { g.strokeStyle = r() < .5 ? '#fff' : '#000'; g.lineWidth = 2 + r() * 9; g.beginPath(); const yy = Y + r() * 256; g.moveTo(X, yy); g.bezierCurveTo(X + 80, yy + r() * 60 - 30, X + 170, yy + r() * 60 - 30, X + 256, yy + r() * 50 - 25); g.stroke(); } g.globalAlpha = 1; g.strokeStyle = 'rgba(30,18,40,.55)'; g.lineWidth = 5; g.strokeRect(X, Y, 256, 256); g.strokeStyle = 'rgba(255,245,220,.25)'; g.lineWidth = 3; g.beginPath(); g.moveTo(X + 6, Y + 250); g.lineTo(X + 6, Y + 6); g.lineTo(X + 250, Y + 6); g.stroke(); }
  riscos(g, 1024, 1024, r, 70, '#1a1020', .5, 50); return textura(c);
});
export const azulejo = (id, base = [40, 26, 78], n = 4) => memo('azu' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(12), w = 1024 / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const L = base[2] + (r() - .5) * 8; g.fillStyle = hsl(base[0], base[1], L); g.fillRect(x * w, y * w, w, w); g.fillStyle = hsl(base[0], base[1], L + 6, .5); g.fillRect(x * w + 5, y * w + 5, w - 10, 6); g.strokeStyle = 'rgba(70,50,80,.75)'; g.lineWidth = 6; g.strokeRect(x * w, y * w, w, w); } manchas(g, 1024, 1024, r, 30, ['#b79a72', '#fffbe8'], 90, .25); riscos(g, 1024, 1024, r, 40, '#4d3a50', .4, 60); return textura(c);
});
export const reboco = (id, base = [42, 14, 70]) => memo('reb' + id, () => {
  const [c, g] = tela(1024, 1024), r = sorteio(21); g.fillStyle = hsl(...base); g.fillRect(0, 0, 1024, 1024); manchas(g, 1024, 1024, r, 70, [hsl(base[0], base[1], base[2] + 9), hsl(base[0] - 14, base[1], base[2] - 12)], 130, .4); riscos(g, 1024, 1024, r, 40, hsl(base[0], base[1], base[2] - 26), .5, 70);
  for (let i = 0; i < 9; i++) { g.fillStyle = hsl(base[0] - 10, base[1] + 5, base[2] - 13, .45); g.beginPath(); const x = r() * 1024, y = r() * 1024; for (let k = 0; k < 9; k++) g.lineTo(x + Math.cos(k / 9 * TAU) * (12 + r() * 32), y + Math.sin(k / 9 * TAU) * (8 + r() * 20)); g.fill(); } return textura(c);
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
  else if (el === 'gravidade') { g.arc(0, 0, .34, 0, TAU); g.fill(); g.lineWidth = .1; g.beginPath(); g.ellipse(0, 0, .82, .3, -.45, 0, TAU); g.stroke(); g.beginPath(); g.arc(.66, -.44, .12, 0, TAU); g.fill(); }
  else if (el === 'agua') { g.moveTo(0, -.8); g.bezierCurveTo(.25, -.3, .55, 0, .52, .3); g.bezierCurveTo(.45, .78, -.45, .78, -.52, .3); g.bezierCurveTo(-.55, 0, -.25, -.3, 0, -.8); g.fill(); }
  else if (el === 'planta') { g.moveTo(-.55, .6); g.bezierCurveTo(-.75, -.3, 0, -.75, .7, -.7); g.bezierCurveTo(.75, .1, .25, .65, -.4, .45); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .06; g.beginPath(); g.moveTo(-.55, .6); g.quadraticCurveTo(-.1, .1, .5, -.5); g.stroke(); }
  else if (el === 'vento') { g.lineWidth = .14; g.moveTo(-.75, -.2); g.lineTo(.2, -.2); g.arc(.2, -.45, .25, Math.PI / 2, -Math.PI, true); g.stroke(); g.beginPath(); g.moveTo(-.6, .12); g.lineTo(.5, .12); g.arc(.5, .36, .24, -Math.PI / 2, Math.PI * .9); g.stroke(); g.beginPath(); g.moveTo(-.75, .42); g.lineTo(-.05, .42); g.stroke(); }
  else { g.moveTo(-.7, .55); g.lineTo(-.2, -.6); g.lineTo(.15, .05); g.lineTo(.35, -.2); g.lineTo(.75, .55); g.closePath(); g.fill(); }
  g.restore();
}
export const COR_EL = { gravidade: '#7a4dff', fogo: '#ff7a1f', gelo: '#62d8f5', raio: '#ffcf33', agua: '#3f8bff', planta: '#4fc05a', vento: '#cfe0e6', terra: '#c08a50' };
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
