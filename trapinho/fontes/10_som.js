/* ============================================================================
   10_som: todo o som do jogo e feito aqui, por conta, sem nenhum arquivo.
   Cada barulho e calculado uma vez (com 3 variacoes) e guardado na memoria.
   Tambem tem as tres musicas (caixinha de musica) e o som continuo de fogo,
   chuva, vento e motor.
   ========================================================================== */
const Som = (() => {
  const SR = 32000, prontos = new Map(), ultimo = new Map(), A = { cx: null, vol: .8, volMus: .45, mudo: false, ritmo: 1, vozes: 0 };
  let s = 1; const r = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; }, rn = () => r() * 2 - 1, en = (a, b) => a + r() * (b - a);
  const buf = d => new Float32Array(Math.max(8, d * SR | 0));

  /* ---------- pecas para montar os sons ---------- */
  // tom que vai sumindo (como bater numa barra, num copo, numa panela)
  function md(a, f, g, d, t0 = 0, sobe = 0, k0 = 40) { const i0 = t0 * SR | 0, k = Math.exp(-1 / (d * SR)); let e = g, w = r() * .2; for (let i = i0; i < a.length && Math.abs(e) > 2e-4; i++) { const n = i - i0; w += f * (sobe ? 1 + sobe * Math.exp(-n / SR * k0) : 1) / SR; a[i] += Math.sin(w * TAU) * e * (n < 24 ? n / 24 : 1); e *= k; } return a; }
  // chiado passado por um filtro que pode escorregar
  function ch(a, o) {
    const i0 = (o.t0 || 0) * SR | 0, n = Math.min(a.length - i0, (o.dur || .2) * SR | 0), k = 1 / (o.q || .7), f0 = o.f0, f1 = o.f1 || f0, atk = Math.max(1, (o.atk || .001) * SR), dec = o.dec ? o.dec * SR : 0, amp = o.amp === undefined ? 1 : o.amp; let c1 = 0, c2 = 0, a1 = 0, a2 = 0, a3 = 0, b = 0;
    for (let i = 0; i < n; i++) {
      if ((i & 15) === 0) { const f = Math.min(SR * .46, f0 * Math.pow(f1 / f0, i / n)), g = Math.tan(PI * f / SR); a1 = 1 / (1 + g * (g + k)); a2 = g * a1; a3 = g * a2; }
      let x = rn(); if (o.grave) { b += (x - b) * o.grave; x = b * 3; } const v3 = x - c2, v1 = a1 * c1 + a2 * v3, v2 = c2 + a2 * c1 + a3 * v3; c1 = 2 * v1 - c1; c2 = 2 * v2 - c2; const y = o.tipo === 'hp' ? x - k * v1 - v2 : o.tipo === 'bp' ? v1 * k : v2;
      let e = i < atk ? i / atk : dec ? Math.exp(-(i - atk) / dec) : 1 - (i - atk) / (n - atk); if (n - i < 160) e *= (n - i) / 160; a[i0 + i] += y * e * amp * (o.mod ? o.mod(i / SR) : 1);
    } return a;
  }
  // tom que escorrega de uma altura para outra
  const FORMA = { seno: x => Math.sin(x * TAU), serra: x => 2 * (x - Math.floor(x + .5)), quad: x => (x - Math.floor(x)) < .5 ? 1 : -1, tri: x => 4 * Math.abs(x - Math.floor(x + .5)) - 1, nasal: x => { x -= Math.floor(x); return x < .18 ? 1 : x < .3 ? -.7 : -.12; } };
  function va(a, o) {
    const i0 = (o.t0 || 0) * SR | 0, n = Math.min(a.length - i0, (o.dur || .2) * SR | 0), F = FORMA[o.forma || 'seno'], atk = Math.max(1, (o.atk || .004) * SR), dec = o.dec ? o.dec * SR : 0; let w = 0;
    for (let i = 0; i < n; i++) { const t = i / n, f = o.freq ? o.freq(t, i / SR) : o.f0 * Math.pow((o.f1 || o.f0) / o.f0, o.curva ? Math.pow(t, o.curva) : t); w += f * (o.vib ? 1 + o.vib * Math.sin(i / SR * TAU * (o.vf || 6)) : 1) / SR; let e = i < atk ? i / atk : dec ? Math.exp(-(i - atk) / dec) : 1 - (i - atk) / (n - atk); if (n - i < 160) e *= (n - i) / 160; a[i0 + i] += F(w) * e * (o.amp === undefined ? 1 : o.amp) * (o.mod ? o.mod(i / SR) : 1); } return a;
  }
  // corda dedilhada
  function co(a, f, g, dur, t0 = 0, brilho = .5) { const n = Math.max(2, SR / f | 0), l = new Float32Array(n), i0 = t0 * SR | 0; for (let i = 0; i < n; i++) l[i] = rn(); for (let v = 0; v < 2; v++) for (let i = 0; i < n; i++) l[i] = (l[i] + l[(i + 1) % n]) * .5; const k = Math.pow(.001, 1 / (dur * f)); let p = 0; for (let i = i0; i < a.length; i++) { const q = (p + 1) % n, y = l[p]; a[i] += y * g; l[p] = (y * (1 - brilho * .5) + l[q] * brilho * .5) * k; p = q; } return a; }
  // vozinha: vogais com dois formantes
  const VOG = { a: [820, 1300], e: [500, 1900], i: [330, 2500], o: [480, 860], u: [360, 700], n: [260, 900] };
  function vz(a, segs, t0 = 0) {
    let t = t0; let w = 0; const c = [0, 0, 0, 0]; for (let q = 0; q < segs.length; q++) { const [v, d, f0, f1] = segs[q], n = d * SR | 0, i0 = t * SR | 0, V = VOG[v], P = VOG[(segs[q - 1] || segs[q])[0]]; let co1 = [], co2 = [];
      for (let i = 0; i < n && i0 + i < a.length; i++) { const x = i / n; if ((i & 15) === 0) { const m = Math.min(1, i / (SR * .035)), k = .16; for (let j = 0; j < 2; j++) { const g = Math.tan(PI * lerp(P[j], V[j], m) / SR), z = 1 / (1 + g * (g + k)); (j ? (co2 = [z, g * z, g * g * z]) : (co1 = [z, g * z, g * g * z])); } } w += lerp(f0, f1 || f0, x) * (1 + .012 * Math.sin(i / SR * 40)) / SR; const fo = w - Math.floor(w), src = (fo < .35 ? 1 - fo / .175 : -.35 + rn() * .05); let y = 0; for (let j = 0; j < 2; j++) { const [z1, z2, z3] = j ? co2 : co1, v3 = src - c[j * 2 + 1], b = z1 * c[j * 2] + z2 * v3, l = c[j * 2 + 1] + z2 * c[j * 2] + z3 * v3; c[j * 2] = 2 * b - c[j * 2]; c[j * 2 + 1] = 2 * l - c[j * 2 + 1]; y += b * (j ? .8 : 1); } const e = Math.min(1, i / (SR * .012)) * (q === segs.length - 1 ? Math.min(1, (1 - x) * 2.4) : 1) * (q ? 1 : 1); a[i0 + i] += y * e * .3; } t += d; } return a;
  }
  const sat = (a, k) => { for (let i = 0; i < a.length; i++) a[i] = Math.tanh(a[i] * k); return a; };
  const modos = (a, f, l, t0 = 0, g = 1) => { for (const [q, v, d] of l) md(a, f * q * en(.99, 1.01), v * g, d, t0); return a; };
  const MET = [[1, 1, .42], [2.32, .7, .3], [3.87, .5, .2], [5.13, .34, .13], [6.8, .2, .08]], MAD = [[1, 1, .055], [2.57, .55, .034], [4.3, .28, .02], [6.1, .15, .012]];
  const nota = m => 440 * Math.pow(2, (m - 69) / 12), caixinha = (a, f, g, t0, d = .7) => { md(a, f, g, d, t0); md(a, f * 2.004, g * .22, d * .4, t0); md(a, f * 6.27, g * .16, .05, t0); md(a, f * 11.2, g * .06, .02, t0); return a; };

  /* ---------- receitas: [volume, funcao(variacao)] ---------- */
  const R = {
    pano: [.55, v => { const a = buf(.17); ch(a, { dur: .16, f0: 900 + v * 180, f1: 220, dec: .034 }); return md(a, 92 + v * 10, .55, .045); }],
    passo: [.3, v => ch(buf(.09), { dur: .08, f0: 700 + v * 200, f1: 260, dec: .018 })],
    madeira: [.6, v => { const a = modos(buf(.3), 205 + v * 30, MAD); return ch(a, { dur: .016, tipo: 'hp', f0: 2200, amp: .5, dec: .004 }); }],
    toc: [.5, v => modos(buf(.2), 690 + v * 90, [[1, 1, .036], [2.2, .4, .02], [3.6, .15, .01]])],
    metal: [.5, v => { const a = modos(buf(1.1), 470 + v * 66, MET); return ch(a, { dur: .012, tipo: 'hp', f0: 3000, amp: .5, dec: .003 }); }],
    tim: [.42, v => modos(buf(.5), 1180 + v * 190, [[1, 1, .15], [1.52, .6, .12], [2.74, .4, .08], [4.1, .2, .04]])],
    toim: [.8, v => { const a = buf(1.6); for (const [q, g, d] of [[1, 1, .75], [2.09, .8, .5], [2.92, .5, .4], [4.21, .4, .22], [5.43, .3, .15], [7.3, .2, .08]]) md(a, (296 + v * 18) * q, g, d, 0, .035, 9); return ch(a, { dur: .02, tipo: 'hp', f0: 2500, amp: .8, dec: .004 }); }],
    vidro: [.55, () => { const a = buf(.62); ch(a, { dur: .09, tipo: 'hp', f0: 4200, amp: .8, dec: .022 }); for (let k = 0; k < 17; k++) md(a, en(2100, 8200), en(.15, .5), en(.02, .1), Math.pow(r(), 1.7) * .38); return a; }],
    pedra: [.65, v => { const a = modos(buf(.22), 300 + v * 40, [[1, 1, .028], [2.8, .6, .017], [4.9, .3, .01]]); return ch(a, { dur: .12, f0: 1400, f1: 300, amp: .7, dec: .022 }); }],
    plastico: [.45, v => { const a = modos(buf(.18), 390 + v * 60, [[1, 1, .03], [1.9, .6, .022], [3.1, .3, .014]]); return ch(a, { dur: .05, tipo: 'bp', f0: 1800, q: 1.4, amp: .7, dec: .012 }); }],
    borracha: [.55, v => { const a = va(buf(.24), { dur: .22, f0: 190 + v * 24, f1: 92, dec: .06 }); return ch(a, { dur: .03, f0: 900, amp: .5, dec: .008 }); }],
    neve: [.5, () => { const a = buf(.2); for (let k = 0; k < 5; k++) ch(a, { t0: k * en(.014, .03), dur: .05, tipo: 'bp', f0: en(900, 2600), q: .9, amp: en(.5, 1), dec: .012 }); return a; }],
    palha: [.5, () => { const a = buf(.24); for (let k = 0; k < 9; k++) ch(a, { t0: r() * .15, dur: .04, tipo: 'hp', f0: en(2500, 5000), amp: en(.3, 1), dec: .008 }); return a; }],
    gosma: [.6, v => { const a = buf(.32); va(a, { dur: .16, f0: 150 + v * 20, f1: 380, dec: .06, amp: .7 }); for (let k = 0; k < 5; k++) va(a, { t0: r() * .18, dur: .05, f0: en(240, 520), f1: en(520, 980), dec: .018, amp: .5 }); return ch(a, { dur: .2, tipo: 'bp', f0: 700, f1: 300, q: 2, amp: .9, dec: .05 }); }],
    balao: [.8, () => { const a = ch(buf(.2), { dur: .12, tipo: 'hp', f0: 700, dec: .013, amp: 1.2 }); return md(a, 210, .9, .03, 0, 1.2); }],
    racha: [.65, () => { const a = buf(.24); for (let k = 0; k < 6; k++) { const t = k ? r() * .13 : 0; ch(a, { t0: t, dur: .03, tipo: 'bp', f0: en(1200, 3600), q: 1.2, amp: en(.6, 1.4), dec: .006 }); md(a, en(280, 700), .4, .016, t); } return a; }],
    rasga: [.6, () => { const a = buf(.42); let g = 1, n = 0; return ch(a, { dur: .38, tipo: 'bp', f0: 1700, f1: 3400, q: .8, atk: .01, amp: 1.3, mod: () => { if (n-- <= 0) { n = en(180, 640) | 0; g = en(.1, 1); } return g; } }); }],
    corte: [.55, v => { const a = ch(buf(.2), { dur: .13, tipo: 'hp', f0: 2600 + v * 500, f1: 7200, atk: .012, dec: .03 }); return ch(a, { t0: .03, dur: .12, f0: 1200, f1: 300, dec: .025, amp: .6 }); }],
    vento: [.5, v => ch(buf(.34), { dur: .32, tipo: 'bp', f0: 460 + v * 90, f1: 1500 + v * 200, q: 1.5, atk: .12, amp: 1.5 })],
    sopro: [.4, () => ch(buf(.34), { dur: .32, tipo: 'bp', f0: 900, f1: 700, q: .6, atk: .08 })],
    tesoura: [.5, () => { const a = buf(.26); for (const t of [0, .1]) { ch(a, { t0: t, dur: .07, tipo: 'hp', f0: 3600, f1: 6800, atk: .02, dec: .014 }); modos(a, 3100, [[1, .3, .05], [1.7, .2, .03]], t + .04); } return a; }],
    espeta: [.6, () => { const a = va(buf(.2), { dur: .12, f0: 360, f1: 120, dec: .03 }); ch(a, { dur: .03, tipo: 'hp', f0: 2600, dec: .005 }); return modos(a, 2100, [[1, .25, .09], [2.4, .1, .05]], .01); }],
    pega: [.35, v => va(buf(.08), { dur: .075, f0: 470 + v * 40, f1: 690, dec: .024 })],
    pop: [.45, v => va(buf(.1), { dur: .09, f0: 290 + v * 40, f1: 960, dec: .026 })],
    prende: [.45, () => { const a = buf(.16); for (const t of [0, .06]) { md(a, 1500, .6, .012, t); ch(a, { t0: t, dur: .02, tipo: 'hp', f0: 2400, dec: .004 }); } return a; }],
    erro: [.35, () => { const a = buf(.24); va(a, { dur: .09, f0: 230, forma: 'tri', dec: .05 }); return va(a, { t0: .1, dur: .13, f0: 180, forma: 'tri', dec: .05 }); }],
    bip: [.32, () => va(buf(.09), { dur: .08, f0: 1560, forma: 'tri' })],
    pavio: [.3, () => ch(buf(.2), { dur: .19, tipo: 'hp', f0: 4200, atk: .02, mod: () => .6 + r() * .4 })],
    chiado: [.45, () => ch(buf(.5), { dur: .48, tipo: 'hp', f0: 5200, f1: 2600, atk: .02, dec: .14 })],
    fogo: [.45, () => { const a = ch(buf(.6), { dur: .58, f0: 380, f1: 900, atk: .12, dec: .18, amp: 1.3 }); for (let k = 0; k < 9; k++) ch(a, { t0: r() * .5, dur: .012, tipo: 'bp', f0: en(1500, 4200), q: 1, amp: en(.4, 1), dec: .003 }); return a; }],
    chamas: [.5, () => ch(buf(.3), { dur: .29, f0: 520, f1: 760, atk: .05, amp: 1.5, grave: .3 })],
    agua: [.5, () => { const a = ch(buf(.5), { dur: .34, tipo: 'bp', f0: 1500, f1: 600, q: .7, atk: .01, dec: .08 }); for (let k = 0; k < 13; k++) { const f = en(380, 1300); va(a, { t0: r() * .32, dur: .06, f0: f, f1: f * en(1.3, 2), dec: .018, amp: en(.15, .45) }); } return a; }],
    areia: [.24, () => ch(buf(.16), { dur: .15, tipo: 'hp', f0: 3400, atk: .02, mod: () => r() < .5 ? .3 : 1 })],
    bloco: [.35, v => modos(buf(.12), 330 + v * 50, [[1, 1, .024], [2.4, .4, .014]])],
    zap: [.45, () => { const a = buf(.22); let g = 1; va(a, { dur: .2, f0: 118, f1: 84, forma: 'serra', mod: t => { if (r() < .004) g = en(.1, 1); return g; } }); return ch(a, { dur: .19, tipo: 'hp', f0: 3000, amp: .8, mod: () => g * (r() < .5 ? 1 : .4) }); }],
    laser: [.3, () => { const a = va(buf(.2), { dur: .19, f0: 880, f1: 860, forma: 'serra', vib: .02, vf: 60 }); return va(a, { dur: .19, f0: 1320, forma: 'seno', amp: .5 }); }],
    tiro: [.6, v => { const a = ch(buf(.24), { dur: .2, f0: 5200, f1: 500, dec: .026, amp: 1.5 }); va(a, { dur: .12, f0: 210 + v * 14, f1: 58, dec: .035 }); return sat(a, 1.8); }],
    rifle: [.8, () => { const a = ch(buf(.8), { dur: .7, f0: 7000, f1: 260, dec: .07, amp: 1.6 }); va(a, { dur: .2, f0: 240, f1: 46, dec: .06, amp: 1.2 }); ch(a, { t0: .08, dur: .6, f0: 900, f1: 200, dec: .16, amp: .5 }); return sat(a, 2); }],
    bacamarte: [.85, () => { const a = ch(buf(.8), { dur: .7, f0: 4200, f1: 150, dec: .1, amp: 1.8 }); va(a, { dur: .3, f0: 150, f1: 38, dec: .1, amp: 1.4 }); return sat(a, 2.2); }],
    canhao: [.9, () => { const a = ch(buf(1), { dur: .9, f0: 2200, f1: 90, dec: .15, amp: 1.8 }); va(a, { dur: .5, f0: 120, f1: 32, dec: .16, amp: 1.6 }); return sat(a, 2); }],
    poc: [.7, () => { const a = va(buf(.14), { dur: .1, f0: 560, f1: 190, dec: .024 }); return ch(a, { dur: .05, f0: 2600, f1: 700, dec: .012, amp: .7 }); }],
    estilingue: [.5, () => { const a = co(buf(.32), 172, 1, .22); return ch(a, { t0: .01, dur: .2, tipo: 'bp', f0: 1300, f1: 600, q: 1.5, atk: .03, amp: .8 }); }],
    grampo: [.55, () => { const a = buf(.18); ch(a, { dur: .03, f0: 3800, dec: .006, amp: 1.2 }); md(a, 260, .8, .02); modos(a, 1900, [[1, .4, .03], [2.3, .3, .02]], .045); return ch(a, { t0: .05, dur: .05, tipo: 'hp', f0: 2400, dec: .008, amp: .8 }); }],
    foguete: [.6, () => ch(buf(.9), { dur: .88, tipo: 'bp', f0: 420, f1: 1700, q: .7, atk: .05, amp: 1.7, dec: .32 })],
    serra: [.42, v => { const a = va(buf(.2), { dur: .195, f0: 104 + v * 6, f1: 98, forma: 'serra', atk: .02, mod: t => .6 + .4 * Math.sin(t * TAU * 52) }); return sat(ch(a, { dur: .19, tipo: 'bp', f0: 2300, q: 1.2, atk: .02, amp: 1 }), 1.5); }],
    serrafim: [.35, () => sat(va(buf(.5), { dur: .48, f0: 100, f1: 34, forma: 'serra', atk: .01 }), 1.4)],
    corrente: [.4, () => { const a = buf(.36); for (let k = 0; k < 8; k++) modos(a, en(1700, 3300), [[1, .5, .03], [1.6, .3, .02]], r() * .24); return a; }],
    assobio: [.4, () => va(buf(1), { dur: .98, f0: 1200, f1: 3100, vib: .03, vf: 15, atk: .05 })],
    fogos: [.8, () => { const a = ch(buf(1.6), { dur: .6, f0: 2600, f1: 120, dec: .1, amp: 1.6 }); va(a, { dur: .3, f0: 130, f1: 44, dec: .09 }); for (let k = 0; k < 46; k++) ch(a, { t0: .16 + Math.pow(r(), .8) * 1.2, dur: .012, tipo: 'hp', f0: en(2200, 5200), dec: .003, amp: en(.2, .7) }); return a; }],
    estalo: [.6, () => { const a = ch(buf(.3), { dur: .26, f0: 6200, f1: 600, dec: .022, amp: 1.6 }); return sat(va(a, { dur: .1, f0: 240, f1: 80, dec: .03 }), 1.6); }],
    bum: [.85, v => { const a = ch(buf(1.3), { dur: 1.2, f0: 3000 - v * 300, f1: 90, dec: .2, amp: 1.9 }); va(a, { dur: .5, f0: 128, f1: 34, dec: .15, amp: 1.5 }); for (let k = 0; k < 12; k++) ch(a, { t0: .1 + r() * .6, dur: .03, tipo: 'bp', f0: en(500, 1600), dec: .008, amp: en(.1, .4) }); return sat(a, 2); }],
    bumzao: [1, () => { const a = ch(buf(2.6), { dur: 2.5, f0: 2600, f1: 60, dec: .5, amp: 2 }); va(a, { dur: 1.4, f0: 92, f1: 24, dec: .42, amp: 1.8 }); ch(a, { t0: .1, dur: 2.2, f0: 320, f1: 80, grave: .08, dec: .6, amp: 1.6 }); return sat(a, 2.2); }],
    apito: [.4, v => { const f = 760 + v * 110; return va(buf(.24), { dur: .22, forma: 'nasal', freq: t => f * (t < .35 ? lerp(1, 1.75, t / .35) : lerp(1.75, .92, (t - .35) / .65)), atk: .012, vib: .02, vf: 38 }); }],
    mola: [.55, () => va(buf(.6), { dur: .58, freq: (t, x) => 210 * (1 + .55 * Math.sin(x * TAU * lerp(9, 17, t)) * (1 - t)) * (1 + t * .5), dec: .17, forma: 'tri' })],
    escorrega: [.5, () => va(buf(.36), { dur: .34, f0: 520, f1: 1650, vib: .015, vf: 9, atk: .02 })],
    gole: [.5, () => { const a = buf(.6); for (let k = 0; k < 3; k++) va(a, { t0: k * .18, dur: .1, f0: 190, f1: 430, dec: .035 }); return a; }],
    mastiga: [.5, () => { const a = buf(.7); for (let k = 0; k < 4; k++) for (let q = 0; q < 4; q++) ch(a, { t0: k * .16 + r() * .04, dur: .03, tipo: 'bp', f0: en(1300, 3300), q: 1, dec: .007, amp: en(.5, 1) }); return a; }],
    magia: [.4, () => { const a = buf(1); [84, 88, 91, 95, 96, 100].forEach((n, k) => caixinha(a, nota(n), .5, k * .055, .3)); return a; }],
    cura: [.45, () => { const a = buf(1.5); [72, 76, 79, 84, 88].forEach((n, k) => caixinha(a, nota(n), .6, k * .08, .5)); return va(a, { dur: 1, f0: nota(60), f1: nota(60), forma: 'tri', atk: .15, amp: .22 }); }],
    descoberta: [.5, () => { const a = buf(1.7); [[79, 0], [84, .12], [88, .24], [91, .36], [96, .52], [88, .52]].forEach(([n, t]) => caixinha(a, nota(n), .6, t, .6)); return a; }],
    coracao: [.55, () => { const a = md(buf(.5), 66, 1, .06, 0, .5); return md(a, 58, .8, .07, .17, .4); }],
    piano: [.7, () => { const a = buf(2.2); for (let k = 0; k < 13; k++) { const f = nota(36 + ri2(50)); for (let h = 1; h < 6; h++) md(a, f * h * (1 + h * h * .0004), .34 / h, 1.1 / h, r() * .07); } ch(a, { dur: .3, f0: 700, f1: 120, dec: .06, amp: 1.4 }); return sat(a, 1.2); }],
    fim: [.5, () => { const a = buf(2); [[79, 0], [75, .26], [72, .52], [67, .86]].forEach(([n, t]) => caixinha(a, nota(n), .6, t, .6)); return a; }],
    /* vozes do Trapinho */
    oi: [.5, v => vz(buf(.4), [['o', .11, 430 + v * 30, 500], ['i', .17, 560 + v * 30, 470]])],
    ai: [.5, v => vz(buf(.36), [['a', .13, 640 + v * 40, 560], ['i', .12, 520, 400]])],
    ui: [.5, v => vz(buf(.34), [['u', .08, 520 + v * 40, 640], ['i', .16, 680, 430]])],
    uau: [.5, () => vz(buf(.5), [['u', .09, 380, 480], ['a', .2, 560, 520], ['u', .12, 480, 340]])],
    hum: [.4, () => vz(buf(.4), [['n', .3, 330, 260]])],
    ronca: [.4, () => ch(buf(.8), { dur: .76, tipo: 'bp', f0: 240, f1: 420, q: 2.4, atk: .3, amp: 1.6, mod: t => .5 + .5 * Math.sin(t * TAU * 24) })],
    /* telas */
    tecla: [.32, v => { const a = modos(buf(.09), 880 + v * 60, [[1, 1, .014], [2.6, .4, .008]]); return ch(a, { dur: .02, f0: 1600, dec: .005, amp: .5 }); }],
    abre: [.34, () => { const a = ch(buf(.24), { dur: .2, tipo: 'bp', f0: 800, f1: 2000, q: .8, atk: .06 }); return md(a, 660, .4, .03, .14); }],
    fecha: [.32, () => ch(buf(.2), { dur: .18, tipo: 'bp', f0: 1900, f1: 600, q: .8, atk: .03 })],
    foto: [.5, () => { const a = buf(.24); for (const t of [0, .09]) { ch(a, { t0: t, dur: .04, tipo: 'bp', f0: 2600, q: 1, dec: .008 }); md(a, 900, .5, .012, t); } return a; }],
    /* poderes e bichos de corda */
    carga: [.45, () => { const a = va(buf(1.3), { dur: 1.28, f0: 90, f1: 560, forma: 'serra', atk: .2, amp: .5, mod: t => .7 + .3 * Math.sin(t * TAU * (8 + t * 22)) }); return ch(a, { dur: 1.28, tipo: 'bp', f0: 400, f1: 4200, q: 1.6, atk: .5, amp: .9 }); }],
    trovao: [.95, () => { const a = ch(buf(2.4), { dur: .2, tipo: 'hp', f0: 1500, dec: .04, amp: 1.7 }); ch(a, { t0: .02, dur: 2.3, f0: 1200, f1: 70, grave: .1, dec: .5, amp: 3, mod: t => .55 + .45 * Math.sin(t * 21 + Math.sin(t * 13) * 2) }); return sat(a, 2); }],
    dragao: [.8, () => { const a = va(buf(1.5), { dur: 1.45, freq: t => 74 + 60 * Math.sin(t * PI) + 9 * Math.sin(t * 90), forma: 'serra', atk: .12, amp: .9 }); ch(a, { dur: 1.45, tipo: 'bp', f0: 480, f1: 760, q: 1.6, atk: .2, amp: 2.2, mod: t => .6 + .4 * Math.sin(t * TAU * 27) }); return sat(a, 2.2); }],
    fenix: [.55, () => { const a = va(buf(1.2), { dur: 1.1, freq: t => 1150 + 900 * Math.sin(Math.pow(t, .6) * PI) - t * 260, vib: .02, vf: 26, atk: .05, amp: .8 }); va(a, { dur: 1.1, freq: t => 2300 + 1700 * Math.sin(Math.pow(t, .6) * PI), amp: .25, atk: .1 }); return ch(a, { dur: 1.1, f0: 900, f1: 2600, atk: .2, amp: .6 }); }],
    buraco: [.8, () => { const a = va(buf(2.2), { dur: 2.18, f0: 58, f1: 34, atk: .4, vib: .06, vf: 5 }); va(a, { dur: 2.18, f0: 87, f1: 50, amp: .5, atk: .5, vib: .05, vf: 7 }); return ch(a, { dur: 2.18, tipo: 'bp', f0: 1600, f1: 180, q: 1.6, atk: .6, amp: .8 }); }],
    cristal: [.55, () => { const a = buf(1.2); [76, 83, 88, 90, 95].forEach((n, k) => { md(a, nota(n), .4, .4, k * .035); md(a, nota(n) * 2.76, .16, .16, k * .035); }); return ch(a, { dur: .2, tipo: 'hp', f0: 5200, dec: .04, amp: .5 }); }],
    tempo: [.6, () => { const a = buf(1.6); for (let k = 0; k < 6; k++) md(a, k & 1 ? 1050 : 1400, .7 - k * .08, .02, k * k * .032 + k * .05); return ch(a, { dur: 1.1, tipo: 'bp', f0: 3400, f1: 160, q: 1.8, atk: .02, amp: 1 }); }],
    lua: [.5, () => { const a = buf(2); [60, 67, 72, 79].forEach((n, k) => { md(a, nota(n), .5, .8, k * .05); md(a, nota(n) * 2.01, .15, .5, k * .05); }); return a; }],
    meteoro: [.75, () => sat(ch(va(buf(1.6), { dur: 1.58, f0: 260, f1: 60, forma: 'serra', atk: .2, amp: .25 }), { dur: 1.58, f0: 700, f1: 1800, grave: .3, atk: 1, amp: 2 }), 1.6)],
    portal: [.5, () => { const a = va(buf(1), { dur: .98, freq: (t, x) => 220 * (1 + t) * (1 + .3 * Math.sin(x * TAU * 11)), forma: 'tri', atk: .06 }); return ch(a, { dur: .98, tipo: 'bp', f0: 600, f1: 2600, q: 2.4, atk: .2, amp: .9 }); }],
    mare: [.85, () => ch(ch(buf(2.4), { dur: 2.36, f0: 260, f1: 1100, atk: 1.1, amp: 2, grave: .2 }), { t0: .7, dur: 1.6, tipo: 'hp', f0: 2200, f1: 1300, atk: .5, amp: .7 })],
    treme: [.85, () => sat(ch(buf(2), { dur: 1.96, f0: 130, f1: 80, grave: .06, atk: .2, amp: 5, mod: t => .6 + .4 * Math.sin(t * 70 + Math.sin(t * 17) * 3) }), 1.6)],
    soco: [.75, v => { const a = va(buf(.3), { dur: .26, f0: 172 + v * 20, f1: 46, dec: .06, amp: 1.4 }); ch(a, { dur: .12, f0: 2600, f1: 400, dec: .018, amp: 1.3 }); return sat(a, 1.8); }],
    fio: [.4, v => co(buf(.7), [392, 494, 587][v], 1, .7, 0, .4)],
    agulha: [.35, v => { const a = modos(buf(.3), 2600 + v * 400, [[1, .6, .07], [2.1, .3, .04]]); return ch(a, { dur: .1, tipo: 'hp', f0: 4000, atk: .03, amp: .6 }); }],
    corda: [.45, () => { const a = buf(.6); for (let k = 0; k < 9; k++) { md(a, 1700 + k * 40, .5, .01, k * .06); ch(a, { t0: k * .06, dur: .02, tipo: 'bp', f0: 2400, q: 1.4, dec: .004 }); } return a; }],
    zum: [.35, v => va(buf(.34), { dur: .32, f0: 214 + v * 22, forma: 'serra', vib: .05, vf: 18, atk: .06, amp: .8, mod: t => .7 + .3 * Math.sin(t * TAU * 90) })],
    mordida: [.7, () => { const a = ch(buf(.24), { dur: .06, tipo: 'bp', f0: 1500, q: .8, dec: .014, amp: 1.4 }); md(a, 140, .9, .03); return ch(a, { t0: .07, dur: .1, f0: 2200, f1: 600, dec: .02, amp: .9 }); }],
    sino: [.45, v => caixinha(buf(1.3), nota(79 + v * 5), 1, 0, .8)],
    risada: [.5, () => { const a = buf(1); for (let k = 0; k < 5; k++) vz(a, [['a', .1, 620 - k * 40, 540 - k * 40]], k * .15); return a; }],
    asa: [.35, () => ch(buf(.24), { dur: .22, f0: 300, f1: 900, atk: .08, amp: 1.4 })],
  };
  const ri2 = n => r() * n | 0;
  // sons continuos: ficam rodando e so o volume muda
  const L = {
    fogo: () => { const a = ch(buf(3), { dur: 3, f0: 420, f1: 420, atk: .01, dec: 1e6, amp: .8, grave: .25, mod: t => .75 + .25 * Math.sin(t * 9 + Math.sin(t * 5) * 2) }); for (let k = 0; k < 70; k++) ch(a, { t0: r() * 2.9, dur: .014, tipo: 'bp', f0: en(1200, 4600), q: 1, amp: Math.pow(r(), 2) * 1.3, dec: .003 }); return a; },
    chuva: () => { const a = ch(buf(3), { dur: 3, tipo: 'hp', f0: 2600, atk: .01, dec: 1e6, amp: .26 }); for (let k = 0; k < 240; k++) { const f = en(900, 3600); md(a, f, en(.03, .14), .006, r() * 2.9); } return a; },
    vento: () => ch(buf(5), { dur: 5, tipo: 'bp', f0: 380, q: 1.8, atk: .01, dec: 1e6, amp: 1.6, mod: t => .5 + .32 * Math.sin(t * TAU / 5) + .18 * Math.sin(t * TAU * 3 / 5) }),
    motor: () => { const a = va(buf(2), { dur: 2, f0: 60, forma: 'tri', atk: .01, dec: 1e6, amp: .7 }); va(a, { dur: 2, f0: 120, forma: 'seno', atk: .01, dec: 1e6, amp: .3 }); return ch(a, { dur: 2, f0: 300, atk: .01, dec: 1e6, amp: .5, mod: t => .6 + .4 * Math.sin(t * TAU * 8) }); },
    mar: () => ch(buf(6), { dur: 6, f0: 520, atk: .01, dec: 1e6, amp: 1.2, grave: .3, mod: t => .4 + .3 * Math.sin(t * TAU / 6) + .15 * Math.sin(t * TAU / 3) }),
  };
  function norma(a, p = .9) { let m = 1e-6; for (let i = 0; i < a.length; i++) { const v = Math.abs(a[i]); if (v > m) m = v; } const k = p / m; for (let i = 0; i < a.length; i++) a[i] *= k; return a; }
  function amacia(a) { const n = Math.min(a.length >> 3, SR * .05 | 0); for (let i = 0; i < n; i++) a[a.length - 1 - i] *= i / n; return a; } // termina sem estalo
  function colaFim(a, n) { n = Math.min(n, a.length >> 2); const b = a.slice(0, a.length - n); for (let i = 0; i < n; i++) { const t = i / n; b[i] = a[i] * Math.sqrt(t) + a[a.length - n + i] * Math.sqrt(1 - t); } return b; } // emenda o fim no comeco
  const emBuffer = a => { const b = A.cx.createBuffer(1, a.length, SR); b.getChannelData(0).set(a); return b; };
  function pega(nome, v) { const k = nome + v; let b = prontos.get(k); if (b === undefined) { s = 7919 * (v + 1) + nome.length * 131 + nome.charCodeAt(0) * 17 | 1; b = emBuffer(amacia(norma(R[nome][1](v)))); prontos.set(k, b); } return b; }

  /* ---------- ligar (precisa de um toque na tela) ---------- */
  function liga() {
    if (A.cx) { if (A.cx.state !== 'running' && !document.hidden) A.cx.resume().catch(() => { }); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return; try { A.cx = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
    const cx = A.cx; A.saida = cx.createGain(); A.saida.gain.value = A.mudo ? 0 : A.vol; const comp = cx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .16; A.saida.connect(comp); comp.connect(cx.destination);
    A.efeito = cx.createGain(); A.efeito.connect(A.saida); A.mus = cx.createGain(); A.mus.gain.value = A.volMus; A.mus.connect(A.saida); A.amb = cx.createGain(); A.amb.gain.value = .5; A.amb.connect(A.saida);
    try { const n = SR * .7 | 0, ir = cx.createBuffer(2, n, SR); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let l = 0; s = 991 + c * 77; for (let i = 0; i < n; i++) { l += (rn() - l) * .5; d[i] = l * Math.pow(1 - i / n, 3.4); } } A.sala = cx.createConvolver(); A.sala.buffer = ir; const g = cx.createGain(); g.gain.value = .32; A.sala.connect(g); g.connect(A.saida); } catch (e) { A.sala = null; }
    A.fila = Object.keys(R).slice(); if (cx.state !== 'running') cx.resume().catch(() => { });
  }
  function adianta() { if (!A.cx || !A.fila || !A.fila.length) return; const n = A.fila.shift(); pega(n, 0); } // prepara um som por quadro, para nao engasgar depois

  /* ---------- tocar ---------- */
  function toca(nome, x, vol = 1, extra = 1) {
    const cx = A.cx; if (!cx || cx.state !== 'running' || A.mudo || !(vol > .02)) return; const q = R[nome]; if (!q) return; const t = cx.currentTime, u = ultimo.get(nome); if (u && t - u.t < .045 && vol <= u.v * 1.4) return; if (A.vozes > 34 && vol < .7) return; ultimo.set(nome, { t, v: vol });
    let rate = extra > 1.35 ? lim(Math.pow(70 / extra, .14), .6, 1.6) : extra || 1; rate *= (.95 + Math.random() * .1) * A.ritmo; const meia = cam.larg / (cam.z || 1) / 2 || 200, dx = x === undefined ? 0 : (x - cam.x) / meia; let g = Math.min(1.2, vol) * q[0]; if (Math.abs(dx) > 1) g /= 1 + (Math.abs(dx) - 1) * 1.6;
    const f = cx.createBufferSource(), v = cx.createGain(); f.buffer = pega(nome, Math.random() * 3 | 0); f.playbackRate.value = rate; v.gain.value = g; f.connect(v); let fim = v; if (cx.createStereoPanner) { const p = cx.createStereoPanner(); p.pan.value = lim(dx * .6, -.8, .8); v.connect(p); fim = p; } fim.connect(A.efeito); if (A.sala && g > .12) fim.connect(A.sala); A.vozes++; f.onended = () => { A.vozes--; f.disconnect(); v.disconnect(); if (fim !== v) fim.disconnect(); }; f.start();
    if ((nome === 'bum' || nome === 'bumzao' || nome === 'trovao') && vol > .5) { const m = A.mus.gain; m.cancelScheduledValues(t); m.setValueAtTime(A.volMus * .35, t); m.linearRampToValueAtTime(A.volMus, t + 1.6); }
  }
  /* ---------- sons continuos ---------- */
  const rodando = {}; const quer = { fogo: 0, chuva: 0, vento: 0, motor: 0, mar: 0 };
  function passoAmb() { if (!A.cx || A.cx.state !== 'running') return; for (const n in quer) { let q = rodando[n]; const alvo = A.mudo ? 0 : quer[n]; if (!q) { if (alvo < .03) continue; s = 4242 + n.length * 7; const a = colaFim(norma(L[n](), .8), SR * .3), f = A.cx.createBufferSource(), g = A.cx.createGain(); f.buffer = emBuffer(a); f.loop = true; g.gain.value = 0; f.connect(g); g.connect(A.amb); f.start(); q = rodando[n] = { f, g, v: 0 }; } if (Math.abs(q.v - alvo) > .01) { q.v = lerp(q.v, alvo, .2); q.g.gain.setTargetAtTime(q.v, A.cx.currentTime, .12); } } }

  /* ---------- musicas (compostas para este jogo) ---------- */
  const NOT = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  const midi = t => { const m = /^([A-G][#b]?)(\d)$/.exec(t); return m ? NOT[m[1]] + 12 * (+m[2] + 1) : 0; };
  const ACO = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 10], m7: [0, 3, 10], M: [0, 4, 11], o: [0, 3, 6], 4: [0, 5, 7] };
  const acorde = t => { const m = /^([A-G][#b]?)(.*)$/.exec(t); return { b: NOT[m[1]], q: ACO[m[2]] || ACO[''] }; };
  const MUS = {
    lab: { bpm: 84, n: 4, jeito: 'calma', ac: 'Am7 FM CM G4 Am7 FM Dm7 Em7 FM G4 Em7 Am7 Dm7 FM G4 Am7', mel: ['E5:3 G5:1', 'A5:2 E5:2', 'G5:3 E5:1', 'D5:4', 'C5:1 E5:1 A5:2', 'C6:2 A5:2', 'F5:2 D5:2', 'E5:4', 'A5:1 C6:1 E6:2', 'D6:3 B5:1', 'G5:2 B5:2', 'A5:4', 'D5:1 F5:1 A5:2', 'C6:2 A5:1 E5:1', 'D5:2 G5:2', 'A5:4'] },
    oficina: { bpm: 112, n: 3, jeito: 'valsa', ac: 'F Dm Bb C7 F Dm Gm C7 Bb Bo F D7 Gm C7 F F', mel: ['A5:1 C6:1 A5:.5 G5:.5', 'F5:2 D5:1', 'D5:1 F5:1 Bb5:1', 'A5:1 G5:2', 'A5:1 C6:1 F6:1', 'E6:.5 D6:.5 C6:1 A5:1', 'Bb5:1 A5:.5 G5:.5 D5:1', 'E5:1 G5:1 C6:1', 'D6:2 Bb5:1', 'D6:1 C6:.5 B5:.5 G#5:1', 'C6:2 A5:1', 'A5:1 F#5:1 D5:1', 'G5:1 A5:1 Bb5:1', 'C6:1 Bb5:1 E5:1', 'F5:3', 'C5:1 F5:1 A5:1'] },
    corda: { bpm: 134, n: 4, jeito: 'pulo', ac: 'Dm Dm Gm A7 Dm Bb Gm A7 F C Bb A7 Dm Gm A7 Dm', mel: ['A5:.5 G#5:.5 A5:1 F5:1 D5:1', 'A5:.5 G#5:.5 A5:1 D6:1 A5:1', 'Bb5:.5 A5:.5 Bb5:1 G5:1 D5:1', 'C#5:1 E5:1 A5:2', 'D6:.5 C6:.5 A5:1 F5:1 A5:1', 'Bb5:1 D6:1 F6:1 D6:1', 'G5:.5 A5:.5 Bb5:1 D6:1 Bb5:1', 'A5:1 C#6:1 E6:2', 'C6:1 A5:1 C6:.5 D6:.5 C6:1', 'G5:1 E5:1 G5:2', 'D6:1 Bb5:1 D6:.5 E6:.5 F6:1', 'E6:1 C#6:1 A5:2', 'F5:.5 E5:.5 F5:1 A5:1 D6:1', 'Bb5:1 A5:.5 G5:.5 D5:2', 'E5:1 G5:1 C#6:1 E6:1', 'D6:2 r:2'] },
    lua: { bpm: 68, n: 4, jeito: 'calma', ac: 'CM D7 CM D7 Am7 Em7 FM G4 CM D7 FM Em7 Am7 FM G4 C', mel: ['E5:2 G5:2', 'F#5:3 A5:1', 'B5:2 G5:2', 'A5:4', 'C6:2 B5:1 A5:1', 'G5:3 E5:1', 'A5:2 G5:1 E5:1', 'D5:4', 'E5:1 G5:1 B5:2', 'A5:3 F#5:1', 'A5:2 C6:2', 'B5:2 G5:2', 'E5:2 A5:2', 'C6:1 A5:1 F5:2', 'D5:2 G5:2', 'E5:4'] },
  };
  MUS.luta = { bpm: 156, n: 4, jeito: 'luta', ac: 'Am Am FM G4 Am Am FM E Dm Am FM G4 Dm Am E E', mel: ['A4:.5 E5:.5 A5:1 G5:.5 E5:.5 D5:1', 'C5:.5 D5:.5 E5:1.5 D5:.5 C5:1', 'A4:.5 C5:.5 F5:1 E5:.5 C5:.5 A4:1', 'B4:.5 D5:.5 G5:2 r:1', 'A5:1 E5:.5 G5:.5 A5:1 C6:1', 'B5:.5 A5:.5 G5:1 E5:2', 'F5:.5 A5:.5 C6:1 A5:.5 F5:.5 A5:1', 'G#5:1 B5:1 E5:2', 'D5:.5 F5:.5 A5:1 D6:1 C6:1', 'E5:.5 A5:.5 C6:1 B5:.5 A5:.5 E5:1', 'F5:.5 A5:.5 C6:1 E6:1 D6:1', 'B5:.5 D6:.5 G6:2 r:1', 'F6:.5 E6:.5 D6:1 A5:1 F5:1', 'E6:.5 D6:.5 C6:1 A5:1 E5:1', 'G#5:.5 B5:.5 D6:1 C6:.5 B5:.5 G#5:1', 'E6:2 r:2'] };
  MUS.dominio = { bpm: 104, n: 4, jeito: 'drama', ac: 'Am FM Dm E Am FM G4 E', mel: ['A4:2 C5:1 E5:1', 'F5:3 E5:1', 'D5:2 F5:1 A5:1', 'G#5:4', 'A5:2 C6:1 B5:1', 'A5:3 F5:1', 'G5:2 B5:1 D6:1', 'E6:4'] };
  const INS = { lead: [69, () => { const a = buf(.7); for (const d of [.996, 1.004]) va(a, { dur: .66, f0: nota(69) * d, forma: 'serra', atk: .008, dec: .22, amp: .34, vib: .006, vf: 6 }); return a; }], grave: [33, () => { const a = va(buf(.34), { dur: .32, f0: nota(33), forma: 'serra', atk: .004, dec: .12, amp: .5 }); return md(a, nota(33), .5, .1); }], caixaB: [72, () => { const a = ch(buf(.2), { dur: .18, tipo: 'hp', f0: 1700, dec: .05 }); return va(a, { dur: .12, f0: 210, f1: 150, dec: .035 }); }], caixa: [72, () => caixinha(buf(1.9), nota(72), 1, 0, .75)], baixo: [45, () => { const a = md(buf(.9), nota(45), 1, .26); md(a, nota(45) * 2, .35, .14); return ch(a, { dur: .02, f0: 700, dec: .006, amp: .3 }); }], pizz: [60, () => { const a = co(buf(.5), nota(60), .9, .3, 0, .9); return md(a, nota(60), .3, .1); }], pad: [60, () => { const a = buf(4.4); for (const d of [.997, 1.003, 2.001]) va(a, { dur: 4.36, f0: nota(60) * d, forma: d > 1.5 ? 'seno' : 'tri', atk: 1.1, amp: d > 1.5 ? .18 : .5 }); return a; }], tic: [72, () => ch(buf(.06), { dur: .05, tipo: 'hp', f0: 5200, dec: .007 })], toc: [72, () => modos(buf(.09), 420, [[1, 1, .02], [2.3, .3, .01]])], tum: [72, () => va(buf(.2), { dur: .18, f0: 130, f1: 52, dec: .05 })] };
  const M = { id: null, bar: 0, prox: 0, bus: null }, insB = {};
  function nt(ins, m, t, g) { const cx = A.cx; let b = insB[ins]; if (!b) { s = 31337; b = insB[ins] = emBuffer(norma(INS[ins][1](), .8)); } const f = cx.createBufferSource(), v = cx.createGain(); f.buffer = b; f.playbackRate.value = Math.pow(2, (m - INS[ins][0]) / 12); v.gain.value = g; f.connect(v); v.connect(M.bus); f.onended = () => { f.disconnect(); v.disconnect(); }; f.start(Math.max(cx.currentTime, t + (Math.random() - .5) * .012)); }
  function musica(id) { A.querMus = id; if (!A.cx || M.id === id) return; const cx = A.cx; if (M.bus) { const b = M.bus; b.gain.cancelScheduledValues(cx.currentTime); b.gain.setValueAtTime(b.gain.value, cx.currentTime); b.gain.linearRampToValueAtTime(0, cx.currentTime + .9); setTimeout(() => b.disconnect(), 5000); } M.id = MUS[id] ? id : null; M.bar = 0; M.prox = cx.currentTime + (M.bus ? .8 : .25); M.bus = cx.createGain(); M.bus.gain.value = 1; M.bus.connect(A.mus); if (A.sala) { const g = cx.createGain(); g.gain.value = .5; M.bus.connect(g); g.connect(A.sala); } }
  function passoMus() {
    const cx = A.cx; if (!cx || cx.state !== 'running') return; if (A.querMus !== undefined && A.querMus !== M.id && MUS[A.querMus]) musica(A.querMus); if (!M.id || A.mudo || A.volMus < .02) { M.prox = Math.max(M.prox, cx.currentTime + .1); return; } if (M.prox < cx.currentTime - .5) M.prox = cx.currentTime + .1;
    if (M.prox > cx.currentTime + .35) return; const D = MUS[M.id], bt = 60 / D.bpm, ac = D._ac || (D._ac = D.ac.split(' ').map(acorde)), n = ac.length, k = M.bar % n, volta = (M.bar / n | 0) % 4, C = ac[k], t0 = M.prox, bx = 36 + C.b + (C.b < 5 ? 12 : 0);
    // acompanhamento
    if (D.jeito === 'valsa') { nt('baixo', k & 1 ? bx - 12 + (C.q[2] > 9 ? 7 : C.q[2]) : bx, t0, .5); for (const b of [1, 2]) for (const q of C.q) nt('pizz', 48 + ((C.b + q) % 12) + 12, t0 + b * bt, .13); nt('tic', 72, t0 + bt, .1); nt('tic', 74, t0 + 2 * bt, .14); if (volta & 1) nt('toc', 72, t0 + 2.5 * bt, .1); }
    else if (D.jeito === 'pulo') { for (let b = 0; b < 4; b++) { nt(b & 1 ? 'pizz' : 'baixo', b & 1 ? 60 + (C.b + C.q[b >> 1 ? 2 : 1]) % 12 : b ? bx - 5 : bx, t0 + b * bt, b & 1 ? .2 : .5); if (b & 1) for (const q of C.q) nt('pizz', 60 + (C.b + q) % 12, t0 + b * bt, .1); nt('tic', 72, t0 + (b + .5) * bt, .12); nt(b & 1 ? 'toc' : 'tum', b & 1 ? 72 : 72, t0 + b * bt, b & 1 ? .16 : .4); } }
    else if (D.jeito === 'luta') { const g = 33 + C.b % 12 - (C.b > 8 ? 12 : 0); for (let b = 0; b < 8; b++) nt('grave', g + (b === 3 || b === 6 ? 12 : 0), t0 + b * bt * .5, b & 1 ? .26 : .36); for (let b = 0; b < 4; b++) { nt(b & 1 ? 'caixaB' : 'tum', 72, t0 + b * bt, b & 1 ? .3 : .55); nt('tic', 72, t0 + (b + .5) * bt, .14); nt('tic', 76, t0 + b * bt, .08); } nt('tum', 72, t0 + 2.5 * bt, .4); if (k % 8 === 7) for (let b = 0; b < 4; b++) nt('caixaB', 70 + b * 2, t0 + (3 + b * .25) * bt, .2 + b * .05); for (const q of C.q) nt('pad', 60 + (C.b + q) % 12, t0, .1); }
    else if (D.jeito === 'drama') { const g = 33 + C.b % 12 - (C.b > 8 ? 12 : 0); for (const q of C.q) { nt('pad', 60 + (C.b + q) % 12 - 12, t0, .2); nt('pad', 60 + (C.b + q) % 12, t0, .14); } for (let b = 0; b < 8; b++) nt('grave', g, t0 + b * bt * .5, b % 4 ? .15 : .34); nt('tum', 66, t0, .65); nt('tum', 66, t0 + bt * 1.5, .4); nt('tum', 64, t0 + bt * 3, .5); nt('caixaB', 62, t0 + bt * 2, .16); }
    else { for (const q of C.q) nt('pad', 60 + (C.b + q) % 12 - (q ? 0 : 12), t0, .17); nt('baixo', bx, t0, .36); for (let b = 0; b < 8; b++) nt('caixa', 60 + C.b + C.q[[0, 1, 2, 1, 0, 2, 1, 2][b]] + (b > 3 ? 12 : 0), t0 + b * bt * .5, .045); }
    // melodia: 1a volta normal, 2a com segunda voz, 3a so o acompanhamento, 4a oitava acima com enfeite
    if (volta !== 2 || D.jeito === 'pulo' && k > 7) { let t = t0; for (const p of D.mel[k].split(' ')) { const [nm, d] = p.split(':'), m = midi(nm); if (m) { nt(D.jeito === 'luta' || D.jeito === 'drama' ? 'lead' : 'caixa', m + (volta === 3 && D.jeito !== 'calma' ? 12 : 0), t, (volta === 3 ? .24 : .32) * (D.jeito === 'luta' ? .62 : D.jeito === 'drama' ? .5 : 1)); if (volta === 1) { const q = C.q.map(z => (C.b + z) % 12); let h = m - 3; while (!q.includes(((h % 12) + 12) % 12)) h--; nt('caixa', h, t, .13); } } t += +d * bt; } }
    M.prox += D.n * bt; M.bar++;
  }
  function volume(v) { A.vol = v; if (A.saida) A.saida.gain.setTargetAtTime(A.mudo ? 0 : v, A.cx.currentTime, .03); }
  function volMusica(v) { A.volMus = v; if (A.mus) { A.mus.gain.cancelScheduledValues(A.cx.currentTime); A.mus.gain.setTargetAtTime(v, A.cx.currentTime, .05); } }
  function mudo(m) { A.mudo = m; volume(A.vol); }
  function esconde(h) { if (!A.cx) return; if (h) A.cx.suspend().catch(() => { }); else A.cx.resume().catch(() => { }); }
  return { A, R, L, MUS, INS, SR, liga, toca, adianta, musica, passoMus, passoAmb, quer, volume, volMusica, mudo, esconde, norma };
})();
const som = Som.toca;
ouvir('disse', (b, t) => { if (Som.R[t]) som(t, b.corpo().x, .7, b.esc > 1.2 ? .8 : 1); else if (t === 'z') som('ronca', b.corpo().x, .5); });
