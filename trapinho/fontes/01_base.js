'use strict';
/* ============================================================================
   TRAPINHO: A OFICINA DO CAOS
   01_base: numeros, sorteio, cores e o caixote de avisos (eventos)
   ========================================================================== */
const TAU = Math.PI * 2, PI = Math.PI;
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const suave = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
const dist2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);

/* sorteio rapido (nao precisa ser forte, precisa ser barato) */
let _semente = (Date.now() ^ 0x5bd1e995) | 0 || 1;
function semear(n) { _semente = n | 0 || 1; }
function rnd() { _semente ^= _semente << 13; _semente ^= _semente >>> 17; _semente ^= _semente << 5; return (_semente >>> 0) / 4294967296; }
const ri = n => (rnd() * n) | 0;
const rr = (a, b) => a + rnd() * (b - a);
const rs = a => (rnd() * 2 - 1) * a;
const um = lista => lista[ri(lista.length)];

/* sorteio fixo por posicao: serve para desenhar textura sempre igual */
function ruido(x, y, s = 0) {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
/* ruido liso (nuvem) de 0 a 1 */
function nuvem(x, y, s = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = suave(x - xi), fy = suave(y - yi);
  return lerp(lerp(ruido(xi, yi, s), ruido(xi + 1, yi, s), fx), lerp(ruido(xi, yi + 1, s), ruido(xi + 1, yi + 1, s), fx), fy);
}

/* ---------- cores: guardadas num inteiro 0xAABBGGRR ----------
   o A nao e transparencia: 255 = iluminada pela cena, 0 = brilha sozinha */
const rgb = (r, g, b, a = 255) => ((a << 24) | (lim(b | 0, 0, 255) << 16) | (lim(g | 0, 0, 255) << 8) | lim(r | 0, 0, 255)) >>> 0;
const _hexs = new Map();
function hex(s) {
  let c = _hexs.get(s);
  if (c === undefined) {
    let h = s[0] === '#' ? s.slice(1) : s;
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    c = rgb(parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)); _hexs.set(s, c);
  }
  return c;
}
const paraHex = c => '#' + [c & 255, (c >> 8) & 255, (c >> 16) & 255].map(v => v.toString(16).padStart(2, '0')).join('');
/* mistura a com b; t vai de 0 a 256. mantem o A de a */
function mix(a, b, t) {
  t |= 0; // sem isto a fracao vaza de uma cor para a outra
  const rb = a & 0xff00ff, g = a & 0x00ff00;
  return ((a & 0xff000000) | ((rb + ((((b & 0xff00ff) - rb) * t) >> 8)) & 0xff00ff) | ((g + ((((b & 0x00ff00) - g) * t) >> 8)) & 0x00ff00)) >>> 0;
}
const brilha = c => (c & 0xffffff) >>> 0;              // cor que brilha sozinha
const meiaLuz = (c, a) => ((c & 0xffffff) | (a << 24)) >>> 0; // a: quanto a luz da cena pesa
function escala(c, f) { return rgb((c & 255) * f, ((c >> 8) & 255) * f, ((c >> 16) & 255) * f, c >>> 24); }
function hsl(h, s, l) {
  h = ((h % 1) + 1) % 1; const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = ((t % 1) + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  return rgb(f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255);
}

/* ---------- avisos: um modulo avisa, quem quiser escuta ---------- */
const _ouvintes = Object.create(null);
function ouvir(nome, f) { (_ouvintes[nome] || (_ouvintes[nome] = [])).push(f); }
function avisar(nome, a, b, c, d) { const l = _ouvintes[nome]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c, d); }

/* tremor da camera e clarao: qualquer modulo pode somar */
const cena = { tremor: 0, clarao: 0, corClarao: hex('#fff2d0'), tempo: 0, quadro: 0 };
function tremer(f) { cena.tremor = Math.min(14, cena.tremor + f); }
function clarear(f, c) { cena.clarao = Math.min(1, Math.max(cena.clarao, f)); if (c !== undefined) cena.corClarao = c; }
let mapaAtual = null;                             // o mapa aberto (o boneco consulta se ele e macio)
