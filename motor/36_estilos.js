// estilos.js — os JEITOS da criatura: 50 de andar, correr e rastejar, 15 pelas paredes e pelo teto, 15 de escutar e 15 de espiar pelo canto da porta.
// Cada jeito e uma funcao que mexe na mesa de botoes z (motor/36_movimento.js) a cada quadro. Todo jeito tambem existe espelhado (o outro braco, a outra perna, o outro lado).
// M.jeito = numero (1 a 127) + 128 se espelhado. Quem manda na partida escolhe (escolhe) e o numero vai pela rede: todos veem a mesma coisa.
window.J = window.J || {};
J.estilos = (() => {
  const PI = Math.PI, P2 = PI * 2, S = Math.sin, C = Math.cos, R = Math.random, ab = Math.abs, mx = Math.max, mn = Math.min, lim = (x, a, b) => mx(a, mn(b, x)), mix = (a, b, k) => a + (b - a) * k, sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, fr = x => x - Math.floor(x), h = n => fr(S(n * 127.1 + 3.3) * 43758.5453), volta = a => Math.atan2(S(a), C(a));
  // espasmo: do nada, com forca, e some (r por segundo, s = qual deles, p = chance)
  const tic = (t, r, s, p) => { const q = t * r + s * 3.7, k = Math.floor(q), u = (q - k) / r; return h(k + s * 17.3) > p ? 0 : Math.exp(-u * 9) * mn(1, u * 30) * (h(k * 1.7 + s) < 0.5 ? -1 : 1); };
  // salta de uma posicao para outra e congela (cabeca de inseto)
  const degrau = (t, r, s) => { const q = t * r + s * 2.9, k = Math.floor(q), u = (q - k) / r, a = h(k - 1 + s * 9.1) * 2 - 1, b = h(k + s * 9.1) * 2 - 1; return a + (b - a) * sv(u, 0, 0.11); };
  const ruido = (t, s) => S(t * 1.31 + s) * 0.5 + S(t * 2.17 + s * 2.3) * 0.3 + S(t * 3.71 + s * 4.1) * 0.2;
  // bracos e maos
  const br = (z, i, x, o, el, w, tt) => { const b = z.b[i]; b[0] = x; b[1] = o; b[2] = el; if (w !== undefined) b[3] = w; if (tt !== undefined) b[4] = tt; };
  const dois = f => { f(0, -1); f(1, 1); };
  const de = (z, i, a, b, k) => { const d = z.d[i]; d[0] = a; d[1] = b; d[2] = k === undefined ? 1 : k; };
  const cp = (a, b) => { a[0] = b[0]; a[1] = b[1]; a[2] = b[2]; };
  const mao = (z, i, ref, p, d, n, c, f, k) => { const m = z.m[i]; m.ref = ref; cp(m.p, p); cp(m.d, d); cp(m.n, n); if (c) cp(m.c, c); else { m.c[0] = i ? 0.8 : -0.8; m.c[1] = -0.6; m.c[2] = -0.3; } m.f[0] = f ? f[0] : 0.35; m.f[1] = f ? f[1] : 0.5; m.k = k === undefined ? 1 : k; };
  // o braco pende para onde o mundo puxa (na parede, para o lado; no teto, para "cima")
  const pende = (z, i, c, k, bal) => { const g = c.su ? c.su.gl : [0, -1, 0], s = i ? 1 : -1, b = bal || 0, L = 1.52; mao(z, i, 2, [g[0] * L + s * 0.05, g[1] * L, g[2] * L + b], [g[0], g[1], g[2] + b * 0.5], [-s * (1 - ab(g[0])), g[0] * 0.5, -0.4], [s * 0.2, 0.1, -1], [0.30, 0.42], k); };

  const LISTA = [], NOVO = (id, nome, tipo, o, f) => { LISTA[id] = Object.assign({ id, nome, tipo, pos: 'pe', cat: '', vel: 1, esp: 1, f }, o); };

  // =====================================================================================================================
  // 50 JEITOS DE ANDAR.  cat: calmo (vagando), procura, caca (correndo em pe), quatro (de quatro, sem pressa), galope (de quatro, correndo)
  // =====================================================================================================================
  const A = (id, nome, o, f) => NOVO(id, nome, 'anda', o, f);
  // ---------- vagando ----------
  A(1, 'cadaver', { cat: 'calmo', vel: 0.85 }, (c, z) => { // um morto que alguem mandou andar: pe raspando, queixo no peito
    z.cad = 0.78; z.al = 0.18; z.bal = -0.05; z.pend = 0.7; z.lv = 0.15; z.hx *= 2.4; z.qz *= 2.0; z.inc = 0.26 + 0.05 * S(c.t * 0.8); z.tz += c.apoio * 0.13; z.nx = 0.62; z.mira = 1.35; z.h1 = 1.05; z.cz += 0.28 + 0.10 * S(P2 * c.g); z.ore = 0.10; z.boca = 0.20 + 0.05 * S(c.t * 1.3);
    dois(i => { br(z, i, 0.06 - 0.12 * c.op[i], 0.05, -0.08, 0.40, 0.95); de(z, i, 0.30, 0.45); });
  });
  A(2, 'perna morta', { cat: 'calmo', vel: 0.75 }, (c, z) => { // a perna direita vem arrastada; a cada passo o corpo inteiro desaba para o lado
    const q = S(P2 * c.g), d = mx(0, -q) * c.a; z.cad = 0.60; z.al = 1.2; z.arr[0] = 1; z.pe[0][1] = -0.34; z.pe[0][0] = 0.05; z.pe[0][3] = 0.95; z.hy -= 0.05 + 0.10 * d; z.rz = -0.05 - 0.13 * d; z.tz = 0.26 + 0.22 * d; z.inc = 0.55 + 0.14 * d; z.qy = 0.20 + 0.16 * q * c.a; z.nx = 0.10; z.mira = 0.25; z.cz += -0.30; z.lv = 0.5; z.boca = 0.14 + 0.16 * d;
    br(z, 0, 0.10 + 0.20 * d, 0.06, -0.06, 0.45, 0.95); de(z, 0, 0.30, 0.45); mao(z, 1, 0, [0.22, 0.78, 0.20], [-0.2, -0.75, 0.6], [-0.4, -0.3, -0.85], [1, 0.1, -0.6], [0.55, 0.65], 0.9);
  });
  A(3, 'marionete', { cat: 'calmo', vel: 0.85, fps: 13 }, (c, z) => { // pendurada por fios: cotovelos no alto, maos moles, joelhos que sobem sozinhos
    const q = S(P2 * c.g), pulo = ab(q); z.cad = 0.95; z.al = 4.0; z.pend = 1; z.seco = 0.35; z.bal = 0.08; z.hy += 0.05 * pulo * c.a; z.inc = 0.05 + 0.06 * S(c.t * 2.3); z.tz = 0.10 * q; z.nx = 0.35; z.mira = 0.75; z.h1 = 0.9; z.cz += 0.55 * S(c.t * 1.9); z.cy = 0.3 * S(c.t * 1.3); z.lv = 0; z.ore = 0.2; z.boca = 0.25 + 0.18 * pulo;
    dois((i, s) => { const u = 0.10 * S(P2 * c.g * 1 + i * PI) + 0.05 * S(c.t * 5.1 + i * 2); mao(z, i, 2, [s * 0.52, -0.42 + u, 0.42 + 0.10 * S(c.t * 3.1 + i)], [s * 0.1, -1, 0.15], [0, -0.2, -1], [s * 1, 1.1, -0.1], [0.55, 0.60]); });
  });
  A(4, 'quebrada', { cat: 'calmo', vel: 0.8, fps: 8 }, (c, z) => { // todos os ossos no lugar errado; anda aos trancos, estalando
    const k = degrau(c.t, 1.1, 1), k2 = degrau(c.t, 1.4, 2); z.cad = 0.8; z.seco = 1; z.al = 1.7; z.lv = 0.2; z.qz += 0.16; z.rz = 0.07 * k; z.inc = 0.42 + 0.16 * k2; z.ty = 0.42 * k; z.tz = -0.30 + 0.12 * k2; z.nz = 0.42; z.cz += 0.85 + 0.15 * k; z.cy = 0.5 * k2; z.mira = 0.05; z.boca = 0.30 + 0.25 * ab(k); z.pe[0][0] = 0.10; z.ab = -0.30;
    mao(z, 0, 2, [-0.42, -0.55 + 0.12 * k, -0.52], [0.4, -0.6, -0.7], [1, 0, 0.2], [-1, 0.9, 0.5], [0.9, 0.2]); br(z, 1, -0.95 + 0.25 * k2, 0.55, -0.35, 1.2, -0.6); de(z, 1, -0.30, 0.9);
  });
  A(5, 'flutua', { cat: 'calmo', vel: 1.0 }, (c, z) => { // nao se mexe nada: so vem. Os pes dao passinhos minusculos
    z.cad = 0.30; z.al = 0.10; z.pon = 0.55; z.bal = 0.04; z.pl = -0.06; z.hy = -0.02; z.hx = 0; z.qy = z.qz = 0; z.qx = 0.02; z.inc = 0.06; z.ty = z.tz = 0; z.nx = 0.18; z.mira = 0.34; z.lv = 0; z.comp = 0; z.ore = 0.05; z.boca = 0.04; z.par = 0; dois(i => { br(z, i, 0.10, 0.07, -0.05, 0.15, 0.95); de(z, i, 0.22, 0.28); });
  });
  A(6, 'cegonha', { cat: 'calmo', vel: 0.7 }, (c, z) => { // joelho la em cima, espera, e o pe desce devagar, tateando
    const n = fr(c.g * 2), b = sv(n, 0, 0.3) - sv(n, 0.3, 1); z.cad = 1.10; z.al = 5.2; z.pend = 1; z.bal = 0.16; z.seco = 0.25; z.hy += 0.02; z.inc = 0.40 - 0.05 * b; z.nx = 0.10 + 0.42 * b * c.a; z.hz = 0.03; z.mira = 0.12; z.cz *= 0.3; z.lv = 0.35; z.boca = 0.05; z.ore = 0.7;
    dois((i, s) => mao(z, i, 3, [s * 0.09, 0.60 + 0.02 * S(c.t * 2 + i), 0.36], [s * 0.1, -0.95, 0.25], [0, -0.2, -1], [s * 1, -0.9, -0.1], [0.75, 0.80]));
  });
  A(7, 'nos dos dedos', { cat: 'calmo', vel: 1.05 }, (c, z) => { // curvada, apoiando o peso nos nos dos dedos, como um macaco velho
    z.cad = 0.95; z.inc = 1.02; z.hy = -0.20; z.hz = -0.18; z.nx = -0.30; z.mira = 0.12; z.qx = 0.30; z.tz *= 0.6; z.lv = 0.55; z.par = 0; z.jo = 0.45;
    dois((i, s) => { const f = P2 * c.g + (i ? PI : 0), sobe = mx(0, S(f)); mao(z, i, 0, [s * 0.40, 0.155 + 0.12 * sobe * c.a, 0.70 - 0.30 * C(f) * c.a], [0, -0.95, -0.35], [0, 0.25, -0.95], [s * 0.9, 0.2, -0.5], [1.35, 1.45]); });
  });
  A(8, 'abraca a si mesma', { cat: 'calmo', vel: 0.75 }, (c, z) => { // com frio, balancando, as maos cravadas nas proprias costas
    const b = S(c.t * 2.3); z.cad = 0.66; z.al = 0.45; z.rz = 0.06 * b; z.hx = 0.05 * b; z.inc = 0.62 + 0.05 * S(c.t * 1.1); z.nx = 0.45; z.mira = 0.95; z.h1 = 0.9; z.cz += 0.30 * b; z.lv = 0.25; z.pl = -0.03; z.ore = 0.2; z.boca = 0.10;
    mao(z, 0, 3, [0.21, 0.66, 0.05], [0.65, 0.1, -0.75], [-0.72, 0, -0.68], [-0.2, -1, 0.9], [0.45, 0.55]); mao(z, 1, 3, [-0.21, 0.54, 0.06], [-0.65, 0.15, -0.75], [0.72, 0, -0.68], [0.2, -0.8, 1], [0.45, 0.55]);
  });
  A(9, 'tateia o ar', { cat: 'calmo', vel: 0.75 }, (c, z) => { // cega de verdade: as duas maos na frente, procurando o seu rosto
    z.cad = 0.78; z.inc = 0.30; z.nx = -0.12; z.mira = -0.30; z.lv = 0.45; z.boca = 0.16; z.ore = 0.9; z.par = 0; z.hy -= 0.05;
    dois((i, s) => { const u = S(c.t * 1.15 + i * 2.7), w = S(c.t * 0.83 + i * 1.3); br(z, i, -1.22 + 0.34 * u, 0.12 + 0.34 * mx(0, w), -0.42 - 0.30 * w, -0.72, 0.05); de(z, i, 0.02 + 0.20 * S(c.t * 3.3 + i * 2), 0.18 + 0.16 * S(c.t * 4.1 + i)); });
  });
  A(10, 'rosto para o ceu', { cat: 'calmo', vel: 0.8 }, (c, z) => { // a cabeca caida para tras, a garganta aberta, sem ver nada
    z.cad = 0.82; z.al = 0.55; z.hx *= 2; z.inc = -0.10 + 0.05 * S(c.t * 0.9); z.nx = -0.78; z.mira = -1.75; z.h0 = -1.05; z.cz += 0.18 * S(c.t * 0.7); z.lv = 0.15; z.boca = 0.72 + 0.10 * S(c.t * 1.7); z.ore = 0.55; z.par = 0; dois(i => { br(z, i, 0.30 - 0.10 * c.op[i], 0.20, -0.14, -0.35, 0.2); de(z, i, 0.12, 0.25); });
  });
  A(11, 'de costas', { cat: 'calmo', vel: 0.8 }, (c, z) => { // o corpo anda de costas; a cabeca, virada ao contrario, olha para voce
    z.yaw = PI; z.cad = 0.72; z.al = 0.7; z.inc = -0.04; z.comp = 0; z.ty += 0.50; z.ny = 0.85; z.cy = 1.42; z.hk = 1; z.hd = 0.05; z.nx = -0.10; z.lv = 0; z.cz += 0.12 * S(c.t * 0.9); z.boca = 0.16 + 0.10 * S(c.t * 0.6); z.ore = 0.6; z.par = 0; dois(i => { br(z, i, 0.02 - 0.16 * c.op[i], 0.10, -0.12, 0.30, 0.9); de(z, i, 0.35, 0.45); });
  });
  A(12, 'de lado', { cat: 'calmo', vel: 0.8 }, (c, z) => { // anda de lado, colada na parede, sem tirar o rosto do caminho
    z.yaw = 1.45; z.pl = 0.12; z.es = 0; z.cad = 0.58; z.al = 0.9; z.hy -= 0.20; z.jo = 0.7; z.inc = 0.30; z.ty = -0.30; z.comp = 0; z.ny = -0.35; z.cy = -0.75; z.cz -= 0.25; z.mira = 0.05; z.lv = 0.2; z.par = 0;
    br(z, 0, -0.15 + 0.12 * S(c.t * 1.7), 1.30, -0.35, -0.55, 0.2); de(z, 0, 0.05 + 0.15 * S(c.t * 4), 0.25); br(z, 1, 0.05, 0.35, -0.9, 0.8, 0.6); de(z, 1, 0.5, 0.7);
  });
  A(13, 'tonta', { cat: 'calmo', vel: 0.9 }, (c, z) => { // vai cair. Nunca cai.
    const b = S(c.t * 1.7), q = S(c.t * 1.13 + 1); z.cad = 0.88 + 0.12 * q; z.al = 1.5; z.pl = -0.12; z.hx = 0.17 * b; z.rz = -0.17 * S(c.t * 1.7 - 0.7); z.rx = 0.10 * q; z.inc = 0.28 + 0.34 * q; z.tz = 0.28 * S(c.t * 1.7 + 0.9); z.nx = 0.2; z.mira = 0.45 + 0.3 * q; z.cz += 0.45 * S(c.t * 1.7 + 2.2); z.lv = 0.2; z.boca = 0.22; z.par = 0; z.bw = 0.8;
    dois((i, s) => { br(z, i, -0.25 + 0.55 * S(c.t * 1.9 + i * 2), 0.55 + 0.50 * S(c.t * 1.7 + i * PI), -0.35, 0.3, 0.6); void s; });
  });
  A(14, 'cheia de tiques', { cat: 'calmo', vel: 1.0 }, (c, z) => { // anda quase normal; de repente o ombro, a cabeca e a mao dao um tranco sozinhos
    const a = tic(c.t, 0.9, 1, 0.65), b = tic(c.t, 1.1, 2, 0.6), d = tic(c.t, 0.8, 3, 0.55); if (ab(a) > 0.8 && !c.jaT) { c.crac(0.8); c.jaT = 1; } else if (ab(a) < 0.1) c.jaT = 0; z.bw = 2.4; z.cz += 1.25 * a; z.cy = 0.8 * b; z.nz = 0.35 * a; z.tz += 0.34 * d; z.rz = 0.06 * d; z.hy -= 0.10 * ab(d); z.b[0][0] -= 1.5 * mx(0, b); z.b[0][2] -= 1.5 * mx(0, b); z.b[0][3] += 0.9 * b; z.b[1][1] += 0.9 * mx(0, d); z.b[1][2] -= 1.2 * mx(0, d); z.boca += 0.5 * ab(a); z.lv = 0.6;
  });
  A(15, 'saltitando', { cat: 'calmo', vel: 1.15 }, (c, z) => { // igual a uma menina indo para a escola. Com dois metros de altura
    const q = S(P2 * c.g), p = ab(q); z.cad = 1.0; z.al = 2.6; z.pend = 0.5; z.bal = 0.10; z.hy += (0.11 * p - 0.05) * c.a; z.rz = 0.07 * q; z.inc = 0.02; z.tz = -0.10 * q; z.cz += 0.50 * q; z.mira = 0.08; z.nx = 0.05; z.lv = 0; z.boca = 0.32; z.ore = 0.35; z.par = 0; z.bw = 1.3; dois(i => { br(z, i, -0.95 * c.op[i], 0.24, -0.10, 0.10, 0.8); de(z, i, 0.15, 0.20); });
  });
  A(16, 'reverencia', { cat: 'calmo', vel: 0.85 }, (c, z) => { // dobrada ao meio, as maos raspando no chao, so o rosto levantado
    z.cad = 0.85; z.al = 0.8; z.inc = 1.62; z.hy = -0.12; z.hz = -0.28; z.qx = 0.55; z.nx = -0.85; z.mira = -0.15; z.h0 = -1.35; z.lv = 0.4; z.boca = 0.2; z.par = 0; z.tz *= 0.5;
    dois((i, s) => mao(z, i, 0, [s * 0.26, 0.075, 0.30 - 0.26 * c.op[i] * c.a + 0.02 * S(c.t * 3 + i)], [s * 0.05, -0.22, -1], [0, -1, 0.15], [s * 0.4, 0.5, 1], [0.12, 0.30]));
  });
  A(17, 'boneca dura', { cat: 'calmo', vel: 0.7 }, (c, z) => { // nao dobra o joelho: gangorra de um pe para o outro, com a boca aberta parada
    const q = C(P2 * c.g); z.cad = 0.50; z.al = 0.30; z.seco = 0.5; z.pl = 0.03; z.es = 0; z.hy = 0.035; z.hx = 0; z.rz = 0.11 * q * c.a; z.qz = z.qy = 0; z.qx = 0; z.inc = -0.02; z.ty = 0.10 * S(P2 * c.g); z.tz = 0; z.nx = 0; z.mira = 0.0; z.lv = 0; z.comp = 0; z.boca = 0.62; z.ore = 1; z.par = 0; dois(i => { br(z, i, 0.0, 0.16, -0.04, -0.95, 0.9); de(z, i, 0.02, 0.05); });
  });
  A(18, 'valsa', { cat: 'calmo', vel: 0.75 }, (c, z) => { // danca com alguem que nao esta ali
    const q = S(c.t * 3.4), d = S(c.t * 1.13); z.yaw = volta(c.t * 1.05); z.cad = 0.55; z.al = 0.8; z.pon = 0.25; z.hy += 0.025 * q; z.rz = 0.07 * d; z.inc = 0.04; z.tz = -0.08 * d; z.nx = 0.10; z.mira = 0.16; z.cz += 0.30 + 0.08 * d; z.lv = 0.05; z.boca = 0.10; z.ore = 0.4; z.par = 0;
    mao(z, 1, 2, [0.42, -0.02 + 0.05 * d, 0.62], [0.2, 0.35, 0.9], [-0.6, -0.7, 0.2], [0.6, -0.9, 0], [0.35, 0.45]); mao(z, 0, 2, [0.12, -0.36, 0.62], [0.9, 0.15, 0.1], [0, 0, -1], [-1, 0.1, 0.1], [0.25, 0.35]);
  });
  A(19, 'cabeca no ombro', { cat: 'calmo', vel: 0.85 }, (c, z) => { // o pescoco nao segura: a cabeca vai deitada no ombro
    z.cad = 0.82; z.tz = -0.20 + 0.06 * S(P2 * c.g); z.rz = -0.03; z.nz = 0.62; z.cz += 1.02; z.nx = 0.10; z.mira = 0.0; z.lv = 0.12; z.inc = 0.34; z.boca = 0.18 + 0.05 * S(c.t); z.ore = 0.7; br(z, 0, 0.02 - 0.18 * c.op[0], 0.05, -0.05, 0.25, 0.95); de(z, 0, 0.28, 0.40); mao(z, 1, 3, [0.10, 0.50, 0.34], [-0.4, -0.75, 0.3], [-0.2, 0, -1], [1, -0.7, 0.1], [0.95, 1.10]);
  });
  A(20, 'ninando', { cat: 'calmo', vel: 0.7 }, (c, z) => { // carrega nos bracos uma coisa que nao existe, e balanca para ela dormir
    const b = S(c.t * 1.35); z.cad = 0.68; z.al = 0.55; z.ty = 0.20 * b; z.hx = 0.045 * b; z.rz = 0.03 * b; z.inc = 0.30; z.nx = 0.42; z.mira = 0.85; z.h1 = 0.9; z.cz += 0.30 + 0.08 * b; z.lv = 0.04; z.boca = 0.10 + 0.03 * S(c.t * 2.7); z.ore = 0.35; z.par = 0;
    mao(z, 0, 3, [0.12, 0.36, 0.42], [0.95, 0.05, 0.15], [0, 0.95, -0.3], [-1, -0.6, 0.2], [0.45, 0.50]); mao(z, 1, 3, [-0.06, 0.50, 0.44], [-0.95, 0.10, 0.10], [0, 0.55, -0.85], [1, -0.5, 0.2], [0.40, 0.45]);
  });
  // ---------- procurando voce ----------
  A(21, 'farejando o rastro', { cat: 'procura', vel: 0.95 }, (c, z) => { // o nariz a um palmo do chao, seguindo por onde voce passou
    const q = S(c.t * 1.9); z.cad = 0.80; z.hy = -0.42; z.hz = -0.24; z.qx = 0.45; z.inc = 1.72; z.nx = -0.18 + 0.05 * S(c.t * 11); z.mira = 0.55; z.cy = 0.62 * q; z.cz += 0.25 * S(c.t * 1.9 + 1); z.ty = 0.16 * q; z.lv = 0.1; z.boca = 0.08 + 0.05 * mx(0, S(c.t * 11)); z.ore = 0.75; z.jo = 0.5; z.par = 0; dois(i => { br(z, i, 1.05 + 0.10 * S(c.t * 1.3 + i), 0.32, -0.55, 0.5, 0.5); de(z, i, 0.45, 0.6); });
  });
  A(22, 'louva-a-deus', { cat: 'procura', vel: 0.8 }, (c, z) => { // as maos dobradas no peito; balanca para a frente e para tras; a cabeca vira de estalo
    const b = S(P2 * c.g * 2), y = degrau(c.t, 0.9, 4); z.cad = 0.80; z.al = 2.0; z.seco = 0.45; z.hz = 0.09 * b * c.a; z.inc = 0.30 + 0.14 * b * c.a; z.nx = 0.16; z.cy = 0.95 * y; z.cz += 0.45 * degrau(c.t, 0.9, 5); z.mira = 0.03; z.lv = 0.1; z.boca = 0.08; z.ore = 0.95; z.hy -= 0.08; z.par = 0;
    dois((i, s) => mao(z, i, 3, [s * 0.13, 0.74 + 0.02 * b, 0.44], [s * 0.05, -0.92, 0.35], [0, -0.35, -0.95], [s * 0.35, -1, 0.35], [0.95, 0.90]));
  });
  A(23, 'espreita', { cat: 'procura', vel: 0.95 }, (c, z) => { // agachada, passos enormes e macios, as garras abertas perto do chao
    z.cad = 1.30; z.bal = 0.12; z.al = 2.0; z.hy = -0.40; z.jo = 0.85; z.pl = 0.09; z.inc = 0.95; z.nx = -0.16; z.mira = 0.0; z.lv = 0.5; z.boca = 0.16; z.ore = 0.9; z.par = 0; z.tz *= 0.5; dois(i => { br(z, i, -0.72 - 0.42 * c.op[i], 0.46, -0.62, -0.30, 0.30); de(z, i, 0.22 + 0.10 * S(c.t * 2 + i), 0.85); });
  });
  A(24, 'cobra', { cat: 'procura', vel: 0.95 }, (c, z) => { // a espinha ondula, os bracos grudados no corpo; a cabeca nao sai do lugar
    const f = c.t * 3.1; z.cad = 0.82; z.hx = 0.10 * S(f - 0.8); z.qz = 0.12 * S(f - 0.5); z.ty = 0.46 * S(f); z.tz = 0.40 * S(f + 0.9); z.nz = 0.42 * S(f + 2.1); z.comp = 1; z.cz += 0.22 * S(f + 3.4); z.inc = 0.40; z.nx = 0.10; z.mira = 0.0; z.lv = 0.12; z.boca = 0.10; z.ore = 0.6; z.par = 0; dois(i => { br(z, i, 0.10, 0.03, -0.04, 0.10, 0.95); de(z, i, 0.20, 0.25); });
  });
  A(25, 'radar', { cat: 'procura', vel: 0.65 }, (c, z) => { // devagar, as orelhas todas abertas, a cabeca varrendo a sala de ponta a ponta
    const q = S(c.t * 0.95); z.cad = 0.70; z.al = 0.7; z.inc = 0.18; z.cy = 1.25 * q; z.ty += 0.18 * q; z.cz += 0.18 * C(c.t * 0.95); z.nx = 0.05; z.mira = -0.03; z.lv = 0; z.ore = 1; z.boca = 0.14; z.par = 0; dois((i, s) => { br(z, i, -0.42 + 0.05 * S(c.t + i), 0.62, -1.05, -0.85, -0.35); de(z, i, -0.10, 0.10); void s; });
  });
  A(26, 'arranca e congela', { cat: 'procura', vel: 1.05, rit: t => { const u = fr(t / 1.45); return u < 0.42 ? 2.3 : 0; } }, (c, z) => { // tres passos disparados... e vira estatua, no meio do passo
    z.cad = 0.85; z.seco = 0.7; z.al = 1.6; z.hy -= 0.12; z.inc = 0.70; z.nx = -0.05; z.mira = 0.0; z.lv = 0; z.cy = 0.8 * degrau(c.t, 0.69, 7); z.cz += 0.5 * degrau(c.t, 0.69, 8); z.bw = 2.2; z.boca = 0.12; z.ore = 1; z.par = 0; br(z, 0, -1.05, 0.25, -0.85, -0.5, 0.3); br(z, 1, 0.45, 0.42, -1.15, 0.3, 0.4); de(z, 0, 0.05, 0.75); de(z, 1, 0.3, 0.8);
  });
  A(27, 'na ponta dos pes', { cat: 'procura', vel: 0.75 }, (c, z) => { // esticada ate o teto, as maos penduradas acima da cabeca
    z.cad = 0.48; z.al = 0.9; z.pon = 1; z.hy = 0.09; z.inc = 0.0; z.nx = 0.30; z.mira = 0.42; z.lv = 0.2; z.cz += 0.15 * S(c.t * 1.1); z.boca = 0.10; z.ore = 0.8; z.par = 0; z.tz = 0.05 * S(P2 * c.g); dois((i, s) => mao(z, i, 2, [s * 0.10 + 0.03 * S(c.t * 1.3 + i), 0.62 + 0.03 * S(c.t * 2 + i), 0.52], [0, -0.75, 0.75], [0, -0.75, -0.65], [s * 0.85, 0.9, -0.3], [0.55, 0.65]));
  });
  A(28, 'sapo', { cat: 'procura', vel: 0.85 }, (c, z) => { // de cocoras, joelhos para os lados, aos pulinhos
    const p = ab(S(P2 * c.g)); z.cad = 0.52; z.al = 1.5; z.hy = -0.80 + 0.16 * p * c.a; z.hz = -0.06; z.jo = 2.1; z.pl = 0.17; z.ab = 0.55; z.inc = 0.92; z.nx = -0.42; z.mira = -0.08; z.lv = 0.55; z.boca = 0.14; z.ore = 0.9; z.par = 0; z.qx = 0.25;
    dois((i, s) => mao(z, i, 0, [s * 0.15, 0.10 + 0.13 * p * c.a, 0.46], [s * 0.05, -0.55, 0.65], [0, -0.85, -0.5], [s * 0.7, -0.1, 0.6], [-0.15, 0.7]));
  });
  A(29, 'tres apoios', { cat: 'procura', vel: 0.95 }, (c, z) => { // uma mao no chao, a outra esticada na frente, sentindo o ar
    const f = P2 * c.g + PI; z.cad = 0.85; z.hy = -0.34; z.hz = -0.20; z.inc = 1.22; z.ty = -0.36; z.nx = -0.38; z.mira = -0.05; z.lv = 0.4; z.jo = 0.6; z.boca = 0.15; z.ore = 0.9; z.par = 0;
    mao(z, 0, 0, [-0.34, 0.12 + 0.13 * mx(0, S(f)) * c.a, 0.72 - 0.28 * C(f) * c.a], [0, -0.6, 0.6], [0, -0.8, -0.5], [-0.9, 0.3, -0.4], [-0.35, 0.95]); br(z, 1, -1.52 + 0.18 * S(c.t * 1.4), 0.10 + 0.14 * S(c.t * 0.9), -0.22, -0.55, 0.05); de(z, 1, 0.02 + 0.18 * S(c.t * 3.7), 0.22);
  });
  A(30, 'torta', { cat: 'procura', vel: 0.8 }, (c, z) => { // o corpo caido todo para um lado, os dedos riscando o assoalho
    z.cad = 0.78; z.hx = -0.13; z.rz = 0.10; z.tz = 0.88 + 0.06 * S(P2 * c.g); z.qz = 0.18; z.inc = 0.32; z.comp = 0.15; z.nz = 0.18; z.cz -= 0.55; z.nx = 0.05; z.mira = 0.02; z.lv = 0.2; z.boca = 0.16; z.ore = 0.8; z.par = 0; z.pl = 0.05;
    br(z, 1, 0.02, 0.95, -0.55, 1.0, 0.5); de(z, 1, 0.5, 0.7); mao(z, 0, 0, [-0.80, 0.08, -0.02 - 0.10 * S(P2 * c.g) * c.a], [-0.15, -0.55, -0.8], [0.2, -0.75, 0.6], [-1, 0.4, -0.2], [0.05, 0.35]);
  });
  A(31, 'pendulo', { cat: 'procura', vel: 0.95 }, (c, z) => { // os dois bracos juntos, pesados, de um lado para o outro
    const q = S(P2 * c.g); z.cad = 1.02; z.hx = 0.11 * q; z.rz = -0.08 * q; z.tz = -0.32 * q; z.inc = 0.68; z.hy -= 0.10; z.nx = 0.05; z.mira = 0.35; z.cz += 0.25 * q; z.lv = 0.2; z.boca = 0.14; z.par = 0; z.pl = 0.06; z.bw = 0.75; br(z, 0, -0.08, 0.10 - 0.85 * q, -0.05, 0.2, 0.9); br(z, 1, -0.08, 0.10 + 0.85 * q, -0.05, 0.2, 0.9); dois(i => de(z, i, 0.25, 0.35));
  });
  A(32, 'esconde-esconde', { cat: 'procura', vel: 0.75 }, (c, z) => { // tampa o rosto com as maos, conta... e abre os dedos
    const ab2 = sv(S(c.t * 0.9), 0.35, 0.75); z.cad = 0.70; z.al = 0.7; z.inc = 0.34; z.nx = 0.22; z.mira = 0.22; z.lv = 0.05; z.cz += 0.20 * S(c.t * 0.6); z.cy = 0.5 * ab2 * S(c.t * 1.8); z.boca = 0.06 + 0.45 * ab2; z.ore = 0.5 + 0.5 * ab2; z.par = 0;
    dois((i, s) => mao(z, i, 4, [s * (0.050 + 0.115 * ab2), -0.09, 0.235 + 0.02 * ab2], [-s * (0.12 - 0.3 * ab2), 0.98, -0.12], [-s * 0.25 * (1 - ab2), 0, -1], [s * 0.8, -1, 0.3], [0.10 - 0.1 * ab2, 0.22]));
  });
  // ---------- caçando em pé ----------
  A(33, 'corrida de gente', { cat: 'caca' }, (c, z) => { // corre igual a uma pessoa. Rapido demais
    z.al = 1.25; z.inc = 0.36; z.nx = 0.0; z.mira = -0.02; z.lv = 0.25; z.boca = 0.85 + 0.12 * S(c.t * 9); z.hy += 0.02; z.bw = 1.5; dois(i => { br(z, i, -0.35 - 1.05 * c.op[i], 0.16, -1.50, -0.10, 0.6); de(z, i, 0.05, 0.12); });
  });
  A(34, 'bracos abertos', { cat: 'caca' }, (c, z) => { // tranca o corredor inteiro com os bracos
    const q = S(P2 * c.g); z.inc = 0.26; z.rz = 0.07 * q; z.nx = -0.10; z.mira = -0.08; z.boca = 1.0 + 0.08 * S(c.t * 21); z.lv = 0.3; z.hy -= 0.03; dois(i => { br(z, i, -0.55 + 0.20 * S(c.t * 8 + i * 2), 1.32 + 0.14 * S(c.t * 6.5 + i), -0.42, -0.55, -0.35); de(z, i, 0.02, 0.45 + 0.15 * S(c.t * 13 + i)); });
  });
  A(35, 'bracos para tras', { cat: 'caca' }, (c, z) => { // a cabeca vem na frente de tudo; os bracos voam atras
    z.inc = 1.05; z.hy -= 0.10; z.hz = -0.10; z.nx = -0.50; z.mira = -0.06; z.h0 = -1.3; z.boca = 0.95 + 0.10 * S(c.t * 17); z.lv = 0.25; z.al = 1.15; z.bw = 1.3; dois(i => { br(z, i, 1.45 + 0.16 * S(c.t * 12 + i * 1.7), 0.42 + 0.10 * S(c.t * 9 + i), -0.18, 0.25, 0.7); de(z, i, 0.10, 0.25); });
  });
  A(36, 'convulsao', { cat: 'caca' }, (c, z) => { // corre se debatendo, a cabeca virando um borrao
    z.inc = 0.48 + 0.14 * S(c.t * 7); z.tz += 0.22 * S(c.t * 9.3); z.cy = 0.70 * S(c.t * 34); z.cz += 0.55 * S(c.t * 29 + 1); z.lv = 0; z.boca = 0.85 + 0.2 * S(c.t * 25); z.vib = 0.8; z.bw = 2.6; dois(i => br(z, i, -0.55 + 1.15 * S(c.t * 10.7 + i * 2.4), 0.45 + 0.42 * S(c.t * 12.1 + i), -0.85 + 0.65 * S(c.t * 9.1 + i * 3), 0.5 * S(c.t * 15), 0.4));
  });
  A(37, 'tropeca e corre', { cat: 'caca' }, (c, z) => { // cai para a frente, empurra o chao com as maos e continua correndo
    const u = fr(c.t / 1.25), q = sv(u, 0.10, 0.34) * (1 - sv(u, 0.52, 0.82)); z.inc = 0.60 + 0.78 * q; z.hy -= 0.10 + 0.26 * q; z.hz = -0.16 * q; z.nx = -0.05 - 0.45 * q; z.mira = 0.0; z.boca = 0.75 + 0.25 * q; z.lv = 0.3; z.bw = 1.7; z.rz = 0.10 * S(c.t * 5) * (1 - q);
    dois((i, s) => { br(z, i, 0.3 + 0.6 * S(c.t * 8 + i * PI), 0.55, -0.6, 0.2, 0.5); mao(z, i, 0, [s * 0.34, 0.12 + 0.12 * mx(0, S(c.t * 11 + i * PI)), 0.86 - 0.35 * S(c.t * 11 + i * PI)], [0, -0.6, 0.6], [0, -0.85, -0.45], [s * 0.9, 0.3, -0.4], [-0.35, 0.9], q); });
  });
  A(38, 'agarrando', { cat: 'caca' }, () => { }); // um braco agarra enquanto o outro arma o golpe
  A(39, 'aos saltos', { cat: 'caca' }, (c, z) => { // cada passo e um salto comprido, com os dois bracos na frente
    const n = fr(c.g * 2 + 0.15), p = S(PI * n); z.cad = 1.75; z.bal = 0.20; z.al = 1.2; z.hy += -0.14 + 0.26 * p * c.a; z.inc = 0.62 - 0.22 * p; z.nx = -0.12; z.mira = 0.0; z.boca = 0.70 + 0.3 * p; z.lv = 0.2; z.bw = 1.4; dois(i => { br(z, i, -0.55 - 1.15 * p, 0.42 - 0.12 * p, -0.75 + 0.45 * p, -0.45, 0.1); de(z, i, 0.0, 0.70); });
  });
  A(40, 'manca correndo', { cat: 'caca' }, (c, z) => { // uma perna dura, e mesmo assim ninguem consegue fugir dela
    const q = S(P2 * c.g); z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.30; z.cad = 0.88; z.al = 1.05; z.rz = -0.12 - 0.09 * q; z.hy -= 0.06 + 0.07 * mx(0, q); z.tz = 0.30 + 0.15 * q; z.inc = 0.62; z.ty = 0.22 + 0.2 * q; z.nx = 0.0; z.cz -= 0.35; z.mira = 0.0; z.boca = 0.85; z.lv = 0.25; br(z, 0, 0.35 + 0.45 * q, 0.16, -0.08, 0.35, 0.9); de(z, 0, 0.30, 0.4); br(z, 1, -1.35 + 0.22 * q, 0.18, -0.30, -0.45, 0.05); de(z, 1, -0.05, 0.45);
  });
  // ---------- de quatro ----------
  A(41, 'galope', { pos: 'quatro', cat: 'galope' }, () => { });
  A(42, 'trote de lobo', { pos: 'quatro', cat: 'quatro galope' }, (c, z) => { // diagonais juntas, cabeca baixa e imovel, vindo reto para voce
    z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.5; z.fs[3] = 0; z.cad = 0.74; z.al = 1.3; z.am = 1.3; z.hy = -0.42 + 0.030 * C(P2 * 2 * c.g) * c.a; z.inc = 1.42; z.lv = 0.12; z.nx = -0.10; z.mira = 0.10; z.tz *= 0.5; z.boca = 0.22 + 0.45 * c.caca; z.ore = 0.6 * (1 - c.caca);
  });
  A(43, 'aranha', { pos: 'quatro', cat: 'quatro galope' }, (c, z) => { // a barriga quase no chao, cotovelos e joelhos mais altos que as costas
    z.ml = 0.36; z.pl = 0.30; z.pf = 0.14; z.cad = 0.44; z.al = 1.3; z.am = 1.5; z.hy = -0.76; z.inc = 1.56; z.jo = 2.6; z.nx = -0.55; z.mira = -0.10; z.lv = 0.5; z.boca = 0.16 + 0.5 * c.caca; z.ore = 0.8 * (1 - c.caca); z.ty *= 0.4; z.vib = 0.12;
  });
  A(44, 'ponte', { pos: 'ponte', cat: 'quatro galope' }, (c, z) => { // barriga para cima, a cabeca pendurada ao contrario, e vem na sua direcao
    z.yaw = PI; z.cad = 0.50; z.al = 1.3; z.am = 1.3; z.pl = 0.08; z.lv = 0.35; z.boca = 0.45 + 0.20 * S(c.t * 3.1) + 0.3 * c.caca; z.ore = 0.7; z.cz += 0.10 * S(c.t * 1.7); z.qz *= 1.2;
  });
  A(45, 'lagarto', { pos: 'quatro', cat: 'quatro galope' }, (c, z) => { // colada no chao, a espinha dobrando para um lado e para o outro
    const f = P2 * c.g, q = S(f); z.ml = 0.34; z.pl = 0.34; z.pf = 0.20; z.cad = 0.70; z.al = 0.5; z.am = 0.5; z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.5; z.fs[3] = 0; z.hy = -1.02; z.inc = 1.62; z.jo = 3.4; z.qy = 0.34 * q; z.ty = -0.68 * q; z.hx = 0.05 * S(f + 1.2); z.nx = -0.62; z.ny = 0.30 * q; z.mira = -0.12; z.lv = 0.3; z.boca = 0.14 + 0.5 * c.caca; z.tz = 0; z.qz = 0.10 * S(f + PI / 2);
  });
  A(46, 'so os bracos', { pos: 'quatro', cat: 'quatro', vel: 0.8 }, (c, z) => { // as pernas nao funcionam mais. Os bracos, sim
    const q = S(P2 * c.g); z.arr[0] = z.arr[1] = 1; z.pe[0][1] = z.pe[1][1] = -0.62; z.pe[0][0] = z.pe[1][0] = -0.10; z.pe[0][3] = z.pe[1][3] = 1.45; z.hy = -1.00; z.hz = -0.42; z.qx = 1.15; z.inc = 1.28 + 0.07 * S(P2 * 2 * c.g); z.ty = 0.26 * q; z.qy = -0.16 * q; z.hx = 0.05 * q; z.cad = 0.70; z.am = 1.6; z.bal = -0.02; z.nx = -0.42; z.mira = -0.02; z.lv = 0.55; z.boca = 0.22 + 0.10 * S(c.t * 2); z.jo = 0.3;
  });
  A(47, 'macaco', { pos: 'quatro', cat: 'galope' }, (c, z) => { // as duas maos, depois os dois pes, socando o chao
    const f = P2 * c.g; z.fk = 1; z.fs[0] = 0.50; z.fs[1] = 0.55; z.fs[2] = 0; z.fs[3] = 0.05; z.cad = 1.10; z.am = 1.25; z.hy = -0.34 + 0.09 * S(f + 0.6); z.inc = 1.12 + 0.24 * S(f); z.nx = -0.35 - 0.15 * S(f); z.mira = -0.02; z.lv = 0.25; z.boca = 0.75; z.pl = 0.08;
  });
  A(48, 'tres patas', { pos: 'quatro', cat: 'quatro galope' }, (c, z) => { // tres patas no chao; a outra mao ja vem na sua direcao
    z.hq[1][3] = 1; z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.27; z.fs[3] = 0.27; z.cad = 0.80; z.hq[0][0] = -0.14; z.hy = -0.44 - 0.05 * mx(0, S(P2 * (c.g - 0.15))) * c.a; z.inc = 1.24; z.ty = -0.30; z.tz = 0.08; z.nx = -0.30; z.mira = -0.08; z.lv = 0.4; z.boca = 0.20 + 0.5 * c.caca; mao(z, 1, 2, [0.02 + 0.05 * S(c.t * 1.7), 0.02 + 0.08 * S(c.t * 2.3), 1.28 + 0.10 * S(c.t * 1.1)], [-0.1, 0.25, 1], [-0.2, -0.95, 0.35], [0.8, -0.5, 0], [0.0 + 0.12 * S(c.t * 5), 0.55]);
  });
  A(49, 'inseto', { pos: 'quatro', cat: 'quatro galope', vel: 1.05 }, (c, z) => { // passinhos rapidos demais para contar, o corpo parado, tremendo
    z.cad = 0.24; z.al = 0.40; z.am = 0.45; z.ml = 0.18; z.pl = 0.18; z.hy = -0.66; z.inc = 1.48; z.jo = 1.8; z.qy = z.qz = z.ty = z.tz = 0; z.nx = -0.40; z.cy = 0.7 * degrau(c.t, 1.3, 3); z.cz += 0.6 * degrau(c.t, 1.3, 6); z.mira = -0.05; z.lv = 0; z.vib = 0.9; z.boca = 0.12 + 0.5 * c.caca + 0.05 * S(c.t * 40);
  });
  A(50, 'em camara lenta', { pos: 'quatro', cat: 'quatro', vel: 0.55 }, (c, z) => { // cada pata sobe, fica no ar, pensa... e desce sem barulho
    z.cad = 0.92; z.bal = 0.02; z.am = 2.6; z.al = 2.4; z.pend = 0.6; z.hy = -0.52; z.inc = 1.44; z.nx = -0.35; z.cy = 1.05 * S(c.t * 0.42); z.cz += 0.75 * S(c.t * 0.31 + 1); z.mira = -0.05; z.lv = 0.05; z.boca = 0.10 + 0.05 * S(c.t * 0.9); z.ore = 1; z.jo = 1.1;
  });
  A(51, 'caranguejo', { pos: 'quatro', cat: 'quatro galope' }, (c, z) => { // de quatro e de lado, com o rosto virado para voce
    z.yaw = 1.5; z.cad = 0.44; z.ml = 0.16; z.pl = 0.14; z.am = 1.2; z.al = 1.2; z.hy = -0.66; z.inc = 1.46; z.jo = 1.6; z.ty = -0.35; z.comp = 0; z.ny = -0.45; z.cy = -0.80; z.nx = -0.35; z.mira = -0.05; z.cz -= 0.35; z.lv = 0.2; z.boca = 0.20 + 0.5 * c.caca;
  });

  // =====================================================================================================================
  // 15 JEITOS DE ANDAR PELAS PAREDES E PELO TETO.  c.su.gl = para onde o mundo puxa, visto do corpo dela (na parede: para o lado +x). Espelha sozinho conforme o lado da parede.
  // onde: parede, quina, teto, sobe, desce
  // =====================================================================================================================
  const W = (id, nome, o, f) => NOVO(id, nome, 'parede', Object.assign({ pos: 'quatro' }, o), f);
  const vigia = (c, z, k) => { z.cy = k * 0.62; z.ny = k * 0.30; z.cz += k * 0.35; }; // o rosto virado para a sala, por cima do ombro
  W(60, 'aranha na parede', { cat: 'parede' }, (c, z) => { z.ml = 0.30; z.pl = 0.28; z.pf = 0.10; z.cad = 0.46; z.am = 1.4; z.al = 1.3; z.hy = -0.78; z.inc = 1.55; z.jo = 2.4; z.nx = -0.60; z.mira = -0.25; z.lv = 0.45; z.boca = 0.18 + 0.4 * c.caca; z.vib = 0.12; vigia(c, z, 0.6); });
  W(61, 'galope na parede', { cat: 'parede corre' }, (c, z) => { z.hy -= 0.16; z.ml = 0.06; z.nx -= 0.15; z.boca = 0.75; vigia(c, z, 0.3); });
  W(62, 'lagarto na parede', { cat: 'parede corre' }, (c, z) => { const f = P2 * c.g, q = S(f); z.ml = 0.32; z.pl = 0.34; z.pf = 0.20; z.cad = 0.66; z.al = 0.5; z.am = 0.6; z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.5; z.fs[3] = 0; z.hy = -1.02; z.inc = 1.62; z.jo = 3.4; z.qy = 0.34 * q; z.ty = -0.68 * q; z.hx = 0.05 * S(f + 1.2); z.nx = -0.70; z.ny = 0.30 * q; z.mira = -0.30; z.lv = 0.3; z.tz = 0; z.boca = 0.16 + 0.45 * c.caca; });
  W(63, 'em pe na parede', { cat: 'parede', pos: 'pe' }, (c, z) => { // anda na parede como se ela fosse o chao; os bracos caem para o lado
    const g = c.su ? c.su.gl : [1, 0, 0]; z.cad = 0.85; z.al = 0.9; z.inc = 0.18; z.tz = -0.16 * g[0]; z.nz = -0.40 * g[0]; z.cz -= 0.35 * g[0]; z.nx = -0.10; z.mira = 0.0; z.lv = 0.4; z.boca = 0.16; z.ore = 0.7; dois(i => pende(z, i, c, 1, 0.12 * S(P2 * c.g + i * PI)));
  });
  W(64, 'de cabeca para baixo', { cat: 'parede' }, (c, z) => { // anda de lado pela parede, com a cabeca apontada para o chao e o rosto para voce
    z.yaw = 1.5; z.cad = 0.42; z.ml = 0.16; z.pl = 0.14; z.am = 1.2; z.al = 1.2; z.hy = -0.74; z.inc = 1.46; z.jo = 1.7; z.nx = -0.85; z.mira = -0.95; z.h0 = -1.4; z.lv = 0.4; z.boca = 0.30 + 0.2 * S(c.t * 1.9); z.ore = 0.9;
  });
  W(65, 'escalando de lado', { cat: 'parede' }, (c, z) => { // cabeca para cima, corpo colado, olhando para tras por cima do ombro
    z.yaw = -1.5; z.cad = 0.44; z.ml = 0.14; z.pl = 0.18; z.am = 1.3; z.al = 1.2; z.hy = -0.84; z.inc = 1.52; z.jo = 2.2; z.comp = 0; z.ty = 0.22; z.ny = 0.70; z.cy = 1.05; z.nx = -0.35; z.mira = -0.2; z.lv = 0.15; z.boca = 0.20; z.ore = 0.8;
  });
  W(66, 'de costas na parede', { cat: 'parede', pos: 'ponte' }, (c, z) => { z.yaw = PI; z.cad = 0.48; z.al = 1.2; z.am = 1.2; z.pl = 0.10; z.ml = 0.10; z.hy -= 0.12; z.lv = 0.3; z.cy = 0.5; z.boca = 0.45 + 0.2 * S(c.t * 2.6); z.ore = 0.8; }); // as costas na parede, os membros virados para tras
  W(67, 'pela quina do teto', { cat: 'quina' }, (c, z) => { z.ml = 0.24; z.pl = 0.26; z.pf = 0.10; z.cad = 0.46; z.am = 1.2; z.al = 1.1; z.hy = -0.62; z.inc = 1.52; z.jo = 2.0; z.nx = -0.70; z.mira = -0.55; z.lv = 0.4; z.boca = 0.18 + 0.4 * c.caca; vigia(c, z, 0.35); });
  W(68, 'aranha no teto', { cat: 'teto tetoparado' }, (c, z) => { z.ml = 0.34; z.pl = 0.30; z.pf = 0.12; z.cad = 0.46; z.am = 1.4; z.al = 1.3; z.hy = -0.78; z.inc = 1.52; z.jo = 2.4; z.nx = -0.95; z.mira = -1.35; z.h0 = -1.2; z.lv = 0.5; z.boca = 0.22 + 0.12 * S(c.t * 1.3); z.ore = 0.9; z.vib = 0.10; }); // a cabeca pendurada, olhando para baixo
  W(69, 'em pe no teto', { cat: 'teto', pos: 'pe' }, (c, z) => { // de cabeca para baixo, como quem passeia; os bracos quase encostam em voce
    z.cad = 0.78; z.al = 0.7; z.inc = 0.05; z.nx = -0.15; z.mira = -0.20; z.lv = 0.35; z.cz += 0.25 * S(c.t * 0.8); z.boca = 0.30; z.ore = 0.6; z.hy -= 0.12; dois((i, s) => { mao(z, i, 2, [s * 0.10, 1.46, 0.10 + 0.14 * S(P2 * c.g + i * PI)], [0, 1, 0.1 * S(c.t * 2 + i)], [-s * 0.9, 0, -0.3], [s * 0.3, 0.1, -1], [0.22, 0.32]); });
  });
  W(70, 'braco pendurado', { cat: 'teto tetoparado' }, (c, z) => { // colada no teto, com um braco descendo devagar em cima da sua cabeca
    const q = S(P2 * c.g); z.hq[1][3] = 1; z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.27; z.fs[3] = 0.27; z.cad = 0.60; z.am = 0.8; z.al = 0.7; z.pl = 0.26; z.ml = 0.20; z.hy = -0.90; z.inc = 1.50; z.jo = 2.6; z.nx = -0.90; z.mira = -1.30; z.h0 = -1.2; z.lv = 0.35; z.boca = 0.26; mao(z, 1, 2, [0.06 * S(c.t * 0.9), 1.40 + 0.10 * S(c.t * 0.7), 0.16 + 0.10 * S(c.t * 1.3)], [0.08 * S(c.t * 1.9), 1, 0.12 * S(c.t * 1.4)], [-0.4, 0, -0.9], [0.4, 0, -1], [0.10 + 0.18 * S(c.t * 2.7), 0.30 + 0.15 * S(c.t * 3.1)]); void q;
  });
  W(71, 'de frente para voce', { cat: 'teto tetoparado', pos: 'ponte' }, (c, z) => { // as costas grudadas no teto, a barriga e o rosto virados para baixo
    z.yaw = PI; z.cad = 0.48; z.al = 1.1; z.am = 1.1; z.pl = 0.12; z.ml = 0.14; z.hy -= 0.10; z.nx = -0.10; z.hd = -0.10; z.lv = 0.5; z.cz += 0.35 * S(c.t * 0.7); z.boca = 0.50 + 0.25 * S(c.t * 1.9); z.ore = 0.9;
  });
  W(72, 'insetos na parede', { cat: 'parede quina teto', rit: t => (fr(t / 1.3) < 0.45 ? 2.1 : 0) }, (c, z) => { z.cad = 0.30; z.al = 0.7; z.am = 0.8; z.ml = 0.24; z.pl = 0.24; z.hy = -0.80; z.inc = 1.52; z.jo = 2.2; z.qy = z.qz = z.ty = z.tz = 0; z.nx = -0.65; z.cy = 0.9 * degrau(c.t, 0.77, 3); z.cz += 0.8 * degrau(c.t, 0.77, 6); z.mira = -0.5; z.lv = 0; z.vib = 0.6; z.boca = 0.14; z.ore = 1; }); // dispara, congela, dispara
  W(73, 'desce de cabeca', { cat: 'desce' }, (c, z) => { z.cad = 0.62; z.am = 1.9; z.al = 1.5; z.ml = 0.10; z.pl = 0.14; z.hy = -0.70; z.inc = 1.48; z.jo = 1.6; z.nx = -0.95; z.mira = -1.15; z.h0 = -1.35; z.lv = 0.3; z.cz += 0.25 * S(c.t * 1.1); z.boca = 0.30 + 0.15 * S(c.t * 1.7); z.ore = 0.9; }); // desce a parede de ponta-cabeca, sem tirar o rosto de voce
  W(74, 'sobe na unha', { cat: 'sobe' }, (c, z) => { z.cad = 0.72; z.am = 2.0; z.al = 1.5; z.seco = 0.35; z.fk = 1; z.fs[0] = 0; z.fs[1] = 0.5; z.fs[2] = 0.5; z.fs[3] = 0; z.ml = 0.02; z.pl = 0.16; z.hy = -0.74; z.inc = 1.44; z.jo = 2.0; z.ty = 0.20 * S(P2 * c.g); z.nx = -0.45; z.mira = -0.2; z.lv = 0.35; z.boca = 0.14; z.ore = 0.6; }); // uma mao, a outra, as unhas entrando no reboco
  W(75, 'correndo no teto', { cat: 'teto corre' }, (c, z) => { z.cad = 0.60; z.am = 1.1; z.hy = -0.70; z.ml = 0.16; z.pl = 0.16; z.inc = 1.45; z.jo = 1.6; z.nx = -0.75; z.mira = -0.8; z.lv = 0.2; z.boca = 0.55 + 0.3 * c.caca; });

  // =====================================================================================================================
  // 15 JEITOS DE ESCUTAR (em pe no meio da sala, encostada na parede, de quatro, grudada na parede ou no teto).  c.tm = ha quanto tempo parou, c.foco = lado de onde veio o som
  // =====================================================================================================================
  const L = (id, nome, o, f) => NOVO(id, nome, 'escuta', Object.assign({ cat: 'escuta' }, o), f), ent = (c, a, b) => sv(c.te, a, b);
  L(80, 'deita a cabeca', {}, () => { }); // maos moles no peito; a cabeca deita devagar e estala para o outro lado
  L(81, 'orelhas em concha', {}, (c, z) => { // as duas maos atras das orelhas, girando o corpo inteiro como uma antena
    const k = ent(c, 0.1, 0.7), q = S(c.te * 0.8); z.inc = mix(z.inc, 0.30, k); z.ty = 0.40 * q; z.cy = 0.35 * q; z.cz += 0.25 * S(c.te * 0.55); z.lv = 0.2; z.nx = 0.12; z.mira = 0.05; z.ore = 1; z.boca = 0.10; dois((i, s) => mao(z, i, 4, [s * 0.235, -0.02, -0.055], [s * 0.35, 0.90, 0.15], [-s * 0.35, 0.05, 0.95], [s * 1, -0.5, -0.2], [0.10, 0.18], k));
  });
  L(82, 'coruja', {}, (c, z) => { // o corpo nao mexe. A cabeca vai virando, virando... ate olhar para tras. E volta de estalo
    const u = fr(c.te / 4.2), k = sv(u, 0.06, 0.70) * (1 - sv(u, 0.90, 0.93)); if (u > 0.90 && !c.G.jaC) { c.G.jaC = 1; c.crac(1); } else if (u < 0.2) c.G.jaC = 0; z.hx = z.qz = 0; z.inc = 0.20; z.ty = 0.42 * k; z.tz = 0; z.comp = 0; z.ny = 0.90 * k; z.cy = 1.50 * k; z.hk = k; z.hd = -0.05; z.nx = mix(0.15, -0.05, k); z.lv = 0; z.cz += 0.30 * S(u * PI) * (1 - k); z.boca = 0.05 + 0.10 * k; z.ore = 1; dois(i => { br(z, i, 0.03, 0.07, -0.06, 0.2, 0.9); de(z, i, 0.25, 0.35); });
  });
  L(83, 'dedos no chao', { livre: 1 }, (c, z) => { // de cocoras, as pontas dos dedos no assoalho, sentindo os seus passos
    const k = ent(c, 0, 0.7); z.hy = mix(z.hy, -0.84, k); z.hz = -0.10 * k; z.jo = mix(z.jo, 1.5, k); z.pl = 0.10 * k; z.ab = 0.35 * k; z.qx = 0.30; z.inc = mix(z.inc, 1.05, k); z.nx = 0.05; z.mira = 0.25; z.cy = 0.55 * S(c.te * 0.6); z.cz += 0.55 + 0.25 * S(c.te * 0.45); z.lv = 0.25; z.boca = 0.08; z.ore = 1; z.es = 0.5;
    dois((i, s) => mao(z, i, 0, [s * (0.36 + 0.05 * S(c.te * 0.8 + i)), 0.19, 0.50 + 0.05 * S(c.te * 1.1 + i * 2)], [s * 0.15, -0.95, 0.25], [0, -0.25, -0.95], [s * 0.9, 0.2, -0.3], [0.10 + 0.08 * S(c.te * 5 + i * 2), 0.25], k));
  });
  L(84, 'arco para tras', { livre: 1 }, (c, z) => { // dobra as costas para tras ate a cabeca ficar de ponta-cabeca, escutando o que esta atras dela
    const k = ent(c, 0.1, 1.3); z.hz = 0.22 * k; z.qx = -0.42 * k; z.inc = mix(z.inc, -1.02 + 0.05 * S(c.te * 1.3), k); z.nx = mix(z.nx, -0.75, k); z.hk = k; z.hd = -0.80; z.lv = 0.25; z.cz += 0.30 * S(c.te * 0.7) * k; z.jo = 0.5; z.hy -= 0.16 * k; z.boca = 0.10 + 0.35 * k; z.ore = 1; z.pl = 0.06; dois(i => { br(z, i, mix(-0.3, 0.05, k) + 0.06 * S(c.te * 1.1 + i), 0.45, -0.18, 0.2, 0.7); de(z, i, 0.2, 0.4); });
  });
  L(85, 'metronomo', {}, (c, z) => { // balanca de um lado para o outro, estalando a garganta: o eco conta onde esta cada coisa
    const w = 2.1 + 0.35 * mn(4, c.te), q = S(c.te * w), n = Math.floor(c.te * w / PI); if (n !== c.G.nMet) { c.G.nMet = n; if (c.M.onSom && c.te > 0.4) c.M.onSom('clique'); } z.hx = 0.09 * q; z.rz = -0.12 * q; z.tz = -0.20 * q; z.nz = -0.20 * q; z.cz -= 0.45 * q; z.lv = 0; z.inc = 0.22; z.mira = 0.0; z.boca = 0.06 + 0.24 * Math.pow(ab(q), 6); z.ore = 1; dois(i => { br(z, i, 0.0, 0.10, -0.05, 0.2, 0.9); de(z, i, 0.25, 0.35); });
  });
  L(86, 'treme e para', {}, (c, z) => { // o corpo inteiro vibra, mais e mais... e de repente: nada
    const u = fr(c.te / 2.7), k = sv(u, 0, 0.55) * (u < 0.62 ? 1 : 0); z.vib = 1.9 * k; z.inc = 0.42 - 0.12 * k; z.nx = 0.10; z.mira = mix(0.1, -0.35, k); z.lv = u > 0.62 ? 0 : 0.2; z.cz += u > 0.62 ? 0.75 * (n => (n % 2 ? 1 : -1))(Math.floor(c.te / 2.7)) * sv(u, 0.62, 0.66) : 0; z.boca = 0.10 + 0.45 * k; z.ore = 1; dois(i => { br(z, i, -0.25 - 0.4 * k, 0.24, -0.9 - 0.5 * k, 0.6, 0.6); de(z, i, 0.3 + 0.4 * k, 0.6 + 0.4 * k); });
  });
  L(87, 'garca', {}, (c, z) => { // congelou no meio do passo: um pe no ar, os bracos abertos, sem perder o equilibrio
    const k = ent(c, 0, 0.45); z.pe[1][2] = 0.46 * k; z.pe[1][1] = 0.26 * k; z.pe[1][3] = 0.55 * k; z.hx = -0.10 * k; z.rz = 0.05 * k; z.inc = 0.45; z.ty = -0.20; z.nx = 0.0; z.mira = 0.0; z.lv = 0.75; z.boca = 0.08; z.ore = 1; z.vib = 0.05; br(z, 0, -0.85, 0.35, -0.95, -0.55, 0.3); br(z, 1, 0.45, 0.55, -0.85, 0.5, 0.4); dois(i => de(z, i, 0.10, 0.70));
  });
  L(88, 'de joelhos', { livre: 1 }, (c, z) => { // cai de joelhos, o rosto para o teto, os bracos mortos
    const k = ent(c, 0, 0.55), q = S(c.te * 0.8); z.hy = mix(z.hy, -0.60, k); z.pf = -0.46 * k; z.es = 1 - k; z.pe[0][3] = z.pe[1][3] = 1.45 * k; z.jo = 0.25; z.hz = 0.02; z.qx = -0.10; z.inc = mix(z.inc, -0.02 + 0.04 * q, k); z.nx = mix(z.nx, -0.50, k); z.mira = mix(0, -1.05 + 0.15 * q, k); z.cz += 0.45 * S(c.te * 0.55); z.lv = 0.1; z.boca = 0.10 + 0.40 * k; z.ore = 1; dois(i => { br(z, i, 0.02, 0.20, -0.10, -0.5, 0.0); de(z, i, 0.10, 0.25); });
  });
  L(89, 'gira a cabeca', { sup: 1 }, (c, z) => { // a cabeca pende e roda em circulo, solta, como se o pescoco nao tivesse osso
    const f = c.te * 1.7; z.nx = 0.10 + 0.45 * C(f); z.nz = 0.45 * S(f); z.cz += 0.55 * S(f + 0.5); z.mira = c.su ? -0.8 : 0.35 + 0.5 * C(f); z.h1 = 0.9; z.h0 = -1.2; z.comp = 0; z.lv = 0; z.boca = 0.18 + 0.08 * S(f); z.ore = 1; if (!c.su) { z.inc = 0.45; dois(i => { br(z, i, 0.0, 0.08, -0.06, 0.25, 0.9); de(z, i, 0.25, 0.35); }); }
  });
  L(90, 'cachorro', { pos: 'quatro', sup: 1, livre: 1 }, (c, z) => { // de quatro, uma pata levantada, a cabeca virando de um lado para o outro aos estalos
    const k = ent(c, 0.2, 0.7); z.hq[1][3] = k; z.hy = -0.42; z.inc = 1.16; z.nx = -0.42; z.mira = -0.18; z.cz += 0.95 * degrau(c.te, 0.8, 2); z.cy = 0.65 * degrau(c.te, 0.8, 5); z.lv = 0; z.boca = 0.08; z.ore = 1; mao(z, 1, 2, [0.02, -0.55, 0.50], [0, -0.85, 0.35], [0, -0.45, -0.9], [0.5, 0.2, 1], [0.70, 0.80], k);
  });
  L(91, 'pede silencio', {}, (c, z) => { // um dedo comprido na frente da boca. Shhh...
    const k = ent(c, 0.2, 1.1); z.inc = 0.34; z.nx = 0.15; z.mira = 0.02; z.cz += 0.55 * sv(c.te, 1.0, 3.0) + 0.05 * S(c.te); z.cy = lim(c.foco, -0.8, 0.8); z.lv = 0.05; z.boca = 0.05 + 0.04 * S(c.te * 3); z.ore = 0.9; mao(z, 0, 4, [-0.035, -0.255, 0.235], [0.12, 0.98, -0.06], [0.25, 0.05, -0.95], [-0.8, -1, 0.3], [1.15, 1.25], k); z.d[0][3] = k; br(z, 1, 0.04, 0.08, -0.06, 0.2, 0.9); de(z, 1, 0.25, 0.35);
  });
  L(92, 'abraca os joelhos', { livre: 1 }, (c, z) => { // encolhida no chao, balancando. De repente para, e a cabeca vira para voce
    const k = ent(c, 0, 0.8), u = fr(c.te / 3.4), b = u < 0.70 ? S(c.te * 5.2) : 0; z.hy = mix(z.hy, -1.00, k); z.hz = -0.20 * k; z.pl = -0.03; z.pf = 0.16 * k; z.es = 0; z.jo = 0.35; z.qx = 0.15 + 0.06 * b; z.inc = mix(z.inc, 0.72 + 0.10 * b, k); z.rx = 0.05 * b; z.nx = 0.35; z.mira = u < 0.70 ? 0.85 : -0.02; z.h1 = 0.9; z.cy = u < 0.70 ? 0 : lim(c.foco, -1, 1); z.cz += u < 0.70 ? 0.10 * b : 0.7; z.lv = 0; z.boca = u < 0.70 ? 0.06 : 0.22; z.ore = u < 0.70 ? 0.4 : 1;
    mao(z, 0, 0, [0.10, 0.44, 0.46], [0.95, -0.1, 0.1], [0, -0.1, -1], [-1, 0.2, 0.4], [0.5, 0.55], k); mao(z, 1, 0, [-0.10, 0.37, 0.48], [-0.95, -0.1, 0.1], [0, -0.1, -1], [1, 0.2, 0.4], [0.5, 0.55], k);
  });
  L(93, 'escuta com a boca', { sup: 1 }, (c, z) => { // a boca abre mais do que devia e fica aberta, engolindo o som
    const k = ent(c, 0.3, 1.9); z.boca = 0.08 + 1.02 * k + 0.03 * S(c.te * 19) * k; z.ore = 1; z.nx = mix(z.nx, -0.12, k); z.mira = c.su ? -0.9 : -0.22 * k; z.cz += 0.22 * S(c.te * 0.8); z.cy = lim(c.foco, -0.9, 0.9) * k; z.lv = 0.05; if (!c.su) { z.inc = 0.55; z.hz = 0.04 * k; dois(i => { br(z, i, 0.30 * k, 0.20, -0.25, -0.55, 0.3); de(z, i, -0.10, 0.20); }); }
  });
  L(94, 'cola na parede', { quer: 'parede' }, (c, z) => { // (a mente leva ela ate a parede) as palmas abertas e a orelha no reboco, ouvindo o comodo do lado
    const k = ent(c, 0, 0.7), q = S(c.te * 0.5); z.inc = 0.14; z.hy -= 0.06; z.nx = 0.0; z.cy = 1.05 * k; z.cz -= 0.18 * k; z.mira = 0.0; z.lv = 0.05; z.boca = 0.06 + 0.04 * S(c.te * 2); z.ore = 1; const D = lim((c.M.post && c.M.post.frente) || 0.6, 0.35, 0.9) - 0.05; dois((i, s) => mao(z, i, 0, [s * (0.34 + 0.04 * i), (i ? 1.72 : 1.36) + 0.10 * q * s, D], [s * 0.12, 0.98, 0.05], [0, 0, 1], [s * 0.9, -0.7, -0.4], [0.02 + 0.04 * S(c.te * 5 + i), 0.10], k));
  });
  L(95, 'cresce ate o teto', {}, (c, z) => { const k = ent(c, 0.1, 1.6); z.pon = 0.8 * k; z.hy = mix(z.hy, 0.10, k); z.inc = mix(z.inc, 0.02, k); z.nx = mix(z.nx, -0.05, k); z.mira = 0.10; z.cz += 0.75 * S(c.te * 0.5) * k; z.lv = 0.15; z.boca = 0.12 + 0.15 * k; z.ore = 1; dois(i => { br(z, i, 0.05, 0.10 + 0.08 * k, -0.06, -0.3, 0.6); de(z, i, 0.05, 0.12); }); }); // vai crescendo, crescendo, na ponta dos pes
  L(96, 'pendurada no teto', { cat: 'escutateto', sup: 1, soSup: 1 }, (c, z) => { const f = c.te * 0.9; z.ml = 0.30; z.pl = 0.28; z.hy = -0.70; z.jo = 2.2; z.inc = 1.46; z.nx = -0.95; z.mira = -1.45; z.h0 = -1.3; z.cz += 1.2 * S(f); z.cy = 0.5 * S(f * 0.7); z.lv = 0.2; z.boca = 0.20 + 0.10 * S(c.te * 1.7); z.ore = 1; });

  // =====================================================================================================================
  // 15 JEITOS DE ESPIAR PELO CANTO DA PORTA.  O vao da porta fica do lado +x (espelha sozinho); a quina esta em c.q = [x, z] no espaco do corpo; c.tm = ha quanto tempo esta ali
  // =====================================================================================================================
  const E = (id, nome, o, f) => NOVO(id, nome, 'espia', Object.assign({ cat: 'espia' }, o), id === 100 ? f : (c, z) => { z.pg = 0; f(c, z); });
  // mao no batente: h altura, i qual mao, k quanto; os dedos dobram na quina
  const quina = (z, c, i, hh, k, solto) => { const Q = c.Q, un = 0.03 * S(c.t * 5.1 + i * 2); mao(z, i, 0, [Q[0] - 0.05 - (solto || 0), hh, Q[1] - 0.075], [0.92, 0.34, 0.10], [0, 0, 1], [i ? 0.5 : -0.6, hh < 0.75 ? 0.9 : -0.55, -1.0], [0.72 + un, 1.05 - un], k); };
  const tomba = (z, k, incl) => { z.tz = -0.46 * k * (incl || 1); z.nz = -0.30 * k; z.comp = 0; }; // o corpo escorrega para o lado do vao
  E(100, 'meio rosto', {}, () => { }); // a cabeca deitada aparece devagar, os dedos ja estavam la
  E(101, 'dedo por dedo', {}, (c, z) => { // primeiro so as pontas dos dedos. Um. Outro. Outro. Depois, ela
    const e = sv(c.tm, 1.3, 2.6); tomba(z, 0.35 + 0.75 * e); z.hx = -0.10 + 0.14 * e; z.inc = 0.30; z.cz = -0.25 - 0.55 * e; z.lv = 0.1 * e; z.mira = 0.05; z.boca = 0.05 + 0.10 * e; z.ore = 1; quina(z, c, 1, 1.38, sv(c.tm, 0, 0.35)); const m = z.m[1].f, a = sv(c.tm, 0.15, 1.2); m[0] = mix(-0.2, 0.78, a) + 0.10 * S(c.t * 7) * (1 - e); m[1] = mix(0.1, 1.10, a); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });
  E(102, 'de cima', { sup: 'teto' }, (c, z) => { // vem pelo teto: o rosto desce de ponta-cabeca, pendurado no alto da porta
    const e = sv(c.tm, 0.5, 1.6); z.hy = -0.80; z.hz = 0.02; z.jo = 1.7; z.pl = 0.08; z.qx = 0.4; z.inc = mix(0.75, 1.05, e); z.tz = -0.35 * e; z.nx = -0.15; z.mira = -0.05; z.cz = -0.25 * e + 0.10 * S(c.t * 0.9); z.lv = 0.2; z.boca = 0.10 + 0.35 * sv(c.tm, 1.8, 3.0); z.ore = 0.9; const vg = c.G.viga || 0.8; mao(z, 0, 0, [-0.30, vg - 0.06, c.Q[1] - 0.06], [0.15, 0.98, 0.12], [0, 0.1, 1], [-0.8, 0.1, -0.7], [1.15, 0.75]); pende(z, 1, c, 1, 0.22 + 0.10 * S(c.t * 1.3)); // uma mao segura a viga, o outro braco pende para dentro do quarto
  
  });
  E(103, 'rente ao chao', { pos: 'quatro' }, (c, z) => { // deitada, so a cabeca de lado, colada no piso
    const e = sv(c.tm, 0.3, 1.4); z.hy = -1.00; z.hz = -0.18; z.jo = 2.4; z.pl = 0.20; z.ml = 0.02; z.inc = 1.62; z.tz = -0.62 * e; z.ty = -0.35 * e; z.nz = -0.45 * e; z.nx = -0.15; z.comp = 0; z.cz = -0.75 * e; z.cy = 0.1; z.mira = 0.15; z.lv = 0.05; z.boca = 0.10 + 0.08 * S(c.t * 1.4); z.ore = 1; z.hq[1][3] = 1; quina(z, c, 1, 0.30, 1);
  });
  E(104, 'deitada no ar', {}, (c, z) => { // a cabeca entra deitada, inteira, reta como um quadro torto
    const e = sv(c.tm, 0.2, 1.1); z.hy -= 0.12; z.hx = 0.10 * e; tomba(z, 1.35 * e); z.nz = -0.52 * e; z.cz = -0.70 * e; z.inc = 0.25; z.nx = 0.0; z.mira = 0.0; z.lv = 0.02; z.boca = 0.16; z.ore = 1; quina(z, c, 1, 1.02, 1); br(z, 0, 0.05, 0.12, -0.10, 0.3, 0.9);
  });
  E(105, 'pendura o corpo', {}, (c, z) => { // segura no batente e se joga para dentro do vao, com o corpo todo torto
    const e = sv(c.tm, 0.2, 1.0), b = 0.03 * S(c.t * 1.6); z.rz = -0.20 * e + b; z.hx = 0.12 * e; tomba(z, 0.62 * e); z.inc = 0.30; z.cz = -0.35 * e; z.mira = 0.05; z.nx = 0.05; z.lv = 0.35; z.boca = 0.22; z.ore = 1; quina(z, c, 1, 1.80, 1); quina(z, c, 0, 1.25, 1); z.pe[1][2] = 0.10 * e; z.pe[1][3] = 0.4 * e;
  });
  E(106, 'some e volta', {}, (c, z) => { // aparece num piscar... some... e volta, mais perto
    const e = c.tm < 0.5 ? sv(c.tm, 0.05, 0.18) * (1 - sv(c.tm, 0.32, 0.46)) : sv(c.tm, 1.35, 2.1); z.hx = -0.16 + 0.26 * e; tomba(z, 0.2 + 0.95 * e); z.inc = 0.30; z.cz = -0.50 * e; z.mira = 0.03; z.lv = 0.05; z.boca = 0.06 + 0.22 * sv(c.tm, 1.8, 2.8); z.ore = 1; quina(z, c, 1, 1.45, sv(c.tm, 0, 0.15)); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });
  E(107, 'espremida', {}, (c, z) => { // as duas maos na mesma quina, uma em cima da outra, e o rosto no meio
    const e = sv(c.tm, 0.15, 0.9); z.hy -= 0.22; z.hx = 0.06; tomba(z, 0.70 * e); z.inc = 0.55; z.cz = -0.30 * e; z.nx = -0.05; z.mira = 0.0; z.lv = 0.15; z.boca = 0.12; z.ore = 1; quina(z, c, 0, 1.72, 1); quina(z, c, 1, 1.08, 1);
  });
  E(108, 'o braco primeiro', {}, (c, z) => { // so o braco entra, comprido demais, apalpando a parede de dentro
    const e = sv(c.tm, 0.1, 0.8), h2 = sv(c.tm, 2.2, 3.2); tomba(z, 0.10 + 0.95 * h2); z.hx = -0.08 + 0.14 * h2; z.inc = 0.30; z.cz = -0.55 * h2; z.lv = 0.05; z.mira = 0.05; z.boca = 0.08; z.ore = 1; mao(z, 1, 0, [c.Q[0] + 0.34 + 0.10 * S(c.t * 1.1), 1.42 + 0.22 * S(c.t * 1.7), c.Q[1] + 0.24], [-0.10 + 0.4 * S(c.t * 1.3), 0.55, 0.9], [-0.5, 0, -0.9], [0.4, -1, 0], [0.10 + 0.2 * S(c.t * 4.3), 0.35 + 0.15 * S(c.t * 5)], e); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });
  E(109, 'a nuca primeiro', {}, (c, z) => { // aparece a nuca, o cabelo... e a cabeca vira ao contrario ate mostrar o rosto
    const e = sv(c.tm, 0.2, 0.9), v = sv(c.tm, 1.5, 3.0); tomba(z, 0.95 * e); z.hx = 0.06; z.inc = 0.25; z.cz = -0.20 * e; z.ny = mix(1.0, 0, v); z.cy = mix(1.55, 0, v); z.lv = 0; z.nx = 0.05; z.mira = 0.05; z.boca = 0.05 + 0.25 * sv(c.tm, 2.8, 3.4); z.ore = 0.8; quina(z, c, 1, 1.40, 1); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });
  E(110, 'vai e vem', {}, (c, z) => { // balanca devagar, entrando e saindo do vao, estalando a garganta a cada volta
    const q = S(c.tm * 1.55 - 1.2), e = 0.5 + 0.5 * q; z.hx = -0.12 + 0.24 * e; tomba(z, 0.25 + 0.95 * e); z.rz = -0.08 * e; z.inc = 0.30; z.cz = -0.55 * e; z.lv = 0; z.mira = 0.02; z.boca = 0.05 + 0.14 * e; z.ore = 1; quina(z, c, 1, 1.42, 1); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9); const n = Math.floor((c.tm * 1.55 - 1.2) / PI + 0.5); if (n !== c.G.nMet) { c.G.nMet = n; if (c.M.onSom && c.tm > 0.3) c.M.onSom('clique'); }
  });
  E(111, 'por baixo da viga', {}, (c, z) => { // esticada ate o alto do batente, o rosto pende la de cima, olhando para baixo
    const e = sv(c.tm, 0.2, 1.4); z.pon = 0.5 * e; z.hy = -0.10; tomba(z, 0.62 * e); z.inc = 0.16; z.nx = 0.80; z.mira = 1.05; z.h1 = 1.0; z.cz = -0.45 * e; z.lv = 0.12; z.boca = 0.14 + 0.2 * e; z.ore = 1; quina(z, c, 1, 2.02, 1); quina(z, c, 0, 1.86, 1);
  });
  E(112, 'agachada no canto', {}, (c, z) => { // de cocoras, abracada no batente, o queixo quase nos joelhos, na altura de uma crianca
    const e = sv(c.tm, 0.1, 0.9); z.hy = -0.92; z.hz = 0.0; z.jo = 0.9; z.pl = 0.03; z.es = 0.4; tomba(z, 0.95 * e); z.inc = 0.62; z.nx = -0.10; z.cz = -0.40 * e; z.mira = -0.12; z.lv = 0.2; z.boca = 0.10; z.ore = 1; quina(z, c, 1, 0.92, 1); quina(z, c, 0, 0.62, 1);
  });
  E(113, 'o sorriso', {}, (c, z) => { // fica olhando. E a boca vai abrindo, abrindo...
    const e = sv(c.tm, 0.15, 0.8), b = sv(c.tm, 1.0, 3.2); tomba(z, 0.90 * e); z.hx = 0.05; z.inc = 0.28; z.cz = -0.30 - 0.45 * b; z.lv = 0; z.mira = -0.05; z.nx = 0.0; z.boca = 0.04 + 0.98 * b + 0.03 * S(c.t * 27) * b; z.ore = 1 - 0.4 * b; quina(z, c, 1, 1.40, 1); br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });
  E(114, 'tamborila', {}, (c, z) => { // so a testa e as orelhas; as unhas batem na madeira: tac tac tac tac
    const e = sv(c.tm, 0.4, 1.4); tomba(z, 0.55 + 0.20 * e); z.hx = 0.0; z.inc = 0.30; z.nx = 0.30; z.mira = 0.60; z.cz = -0.40; z.lv = 0.1; z.boca = 0.04; z.ore = 1; quina(z, c, 1, 1.50, 1); const f = fr(c.tm / 0.95), m = z.m[1].f; m[0] = 0.50 + 0.35 * S(f * P2 * 4) * (f < 0.5 ? 1 : 0); m[1] = 0.95; if (f < 0.08 && c.G.nTam !== Math.floor(c.tm / 0.95)) { c.G.nTam = Math.floor(c.tm / 0.95); if (c.M.onSom && c.tm > 0.5) c.M.onSom('tamborila'); } br(z, 0, 0.0, 0.10, -0.15, 0.3, 0.9);
  });

  // ---------- espelho: a mao direita vira a esquerda, o lado vira o outro ----------
  const NEG = ['hx', 'rz', 'qy', 'qz', 'ty', 'tz', 'ny', 'nz', 'cy', 'cz', 'yaw'];
  function espelha(z) { for (const k of NEG) z[k] = -z[k]; for (const v of [z.pe, z.hq, z.b, z.d, z.m, z.arr]) { const a = v[0]; v[0] = v[1]; v[1] = a; } for (const m of z.m) { m.p[0] *= -1; m.d[0] *= -1; m.n[0] *= -1; m.c[0] *= -1; } let a = z.fs[0]; z.fs[0] = z.fs[1]; z.fs[1] = a; a = z.fs[2]; z.fs[2] = z.fs[3]; z.fs[3] = a; }
  LISTA.forEach(o => { o.m = Object.assign({}, o, { esp: -1 }); });
  let NUM = null, VET = null; const VETs = ['arr', 'fs'];
  function copia(a, b) { for (const k of NUM) b[k] = a[k]; for (const k of VET) for (let i = 0; i < 2; i++) { const p = a[k][i], q = b[k][i]; for (let j = 0; j < p.length; j++) q[j] = p[j]; } for (const k of VETs) for (let j = 0; j < a[k].length; j++) b[k][j] = a[k][j]; b.m[0].k = b.m[1].k = 0; }
  function entre(a, b, w, o) { for (const k of NUM) o[k] = a[k] + (b[k] - a[k]) * w; o.yaw = a.yaw + volta(b.yaw - a.yaw) * w; for (const k of VET) for (let i = 0; i < 2; i++) { const p = a[k][i], q = b[k][i], r = o[k][i]; for (let j = 0; j < p.length; j++) r[j] = p[j] + (q[j] - p[j]) * w; } for (let i = 0; i < 2; i++) o.arr[i] = w > 0.5 ? b.arr[i] : a.arr[i]; for (let j = 0; j < 4; j++) o.fs[j] = b.fk > 0 ? b.fs[j] : a.fs[j]; }
  const cx = { op: [0, 0], av: [0, 0], Q: [0.36, 0.43] }; // contexto espelhado
  function roda(o, z0, c, z, ts) {
    copia(z0, z); if (!o) return; const e = o.esp; for (const k in c) if (k !== 'op' && k !== 'av') cx[k] = c[k]; cx.ts = ts; cx.jaT = c.G.jaT; if (c.G.quina) { cx.Q[0] = c.G.quina[0] * e; cx.Q[1] = c.G.quina[1]; } else { cx.Q[0] = 0.36; cx.Q[1] = 0.43; } // (mudou o lado: muda tudo)
    if (e < 0) { cx.op[0] = c.op[1]; cx.op[1] = c.op[0]; cx.av[0] = c.av[1]; cx.av[1] = c.av[0]; cx.g = fr(c.g + 0.5); cx.apoio = -c.apoio; cx.dif = -c.dif; cx.foco = -c.foco; cx.su = c.su ? { gl: [-c.su.gl[0], c.su.gl[1], c.su.gl[2]] } : null; espelha(z); o.f(cx, z); espelha(z); } else { cx.op[0] = c.op[0]; cx.op[1] = c.op[1]; cx.av[0] = c.av[0]; cx.av[1] = c.av[1]; o.f(cx, z); }
    c.G.jaT = cx.jaT;
  }
  // o jeito de agora (ou null): so vale se combina com o que ela esta fazendo (o numero vem de quem manda na partida)
  function atual(M, G, Q) {
    const id = M.jeito | 0, o = LISTA[id & 127]; if (!o || Q > 0.01 || M.semJeito || M.fixo || J.poseCriatura || M.emPose) return null; const su = M.sup && M.sup.ativo ? M.sup : null, md = M.modo || '', es = M.estado; let e = id & 128 ? -1 : 1;
    if (o.tipo === 'anda') { if (su || (md && md !== 'quatro') || (es !== 'vagando' && es !== 'procurando' && es !== 'investigando' && es !== 'cacando')) return null; }
    else if (o.tipo === 'parede') { if (!su) return null; e = su.gd[0] < -0.2 ? -1 : su.gd[0] > 0.2 ? 1 : e; }
    else if (o.tipo === 'escuta') { if (es !== 'ouvindo' || (md && !su) || (su ? !o.sup : o.soSup)) return null; }
    else { if (md !== 'espia' || (o.sup === 'teto') !== !!su) return null; e = (M.ladoEspia || 1) * (su ? -1 : 1); }
    return e < 0 ? o.m : o;
  }
  // mistura o jeito novo com o velho (meio segundo) e devolve a mesa pronta. corte: quanto o momento manda mais que o jeito (bote, queda, porta baixa)
  function mistura(o, z0, c, corte) {
    if (!NUM) { NUM = J.criatura.NUM; VET = J.criatura.VET; } const G = c.G; let E = G.est; if (!E) { if (!o) { z0.mm = null; return z0; } const n = J.criatura.novoZ; E = G.est = { a: null, b: null, w: 1, ta: 0, tb: 0, za: n(), zb: n(), out: n() }; E.mm = [[E.za.m, 0], [E.zb.m, 1]]; }
    if (o !== E.b) { E.a = E.w > 0.4 ? E.b : E.a; if (E.w > 0.4) E.ta = E.tb; E.b = o; E.tb = 0; E.w = 0; } E.w = mn(1, E.w + c.dt / (o && o.tipo === 'espia' ? 0.30 : c.caca > 0.5 ? 0.35 : 0.60)); E.ta += c.dt; E.tb += c.dt; if (!E.a && !E.b && E.w >= 1) { z0.mm = null; return z0; }
    const w = E.w * E.w * (3 - 2 * E.w); roda(E.b, z0, c, E.zb, E.tb); if (w < 1) roda(E.a, z0, c, E.za, E.ta); else copia(E.zb, E.za); entre(E.za, E.zb, w, E.out); if (corte > 0.001) entre(E.out, z0, mn(1, corte), E.out); E.out.mm = E.mm; E.mm[0][0] = E.za.m; E.mm[1][0] = E.zb.m; E.mm[0][1] = w < 1 ? (1 - w) * (1 - corte) : 0; E.mm[1][1] = w * (1 - corte); return E.out;
  }

  // ---------- quem escolhe (so em quem manda na partida): cada saco tem todos os jeitos que combinam; so repete depois de usar todos ----------
  const CAT = {}; LISTA.forEach(o => { o.cat.split(' ').forEach(k => (CAT[k] = CAT[k] || []).push(o.id)); if (o.sup === 1 || o.cat.indexOf('tetoparado') >= 0) (CAT.escutasup = CAT.escutasup || []).push(o.id); });
  function sorteia(M, cat, vale) { const s = M._sacos || (M._sacos = {}); let b = s[cat]; for (let v = 0; v < 2; v++) { if (!b || !b.length) { b = s[cat] = (CAT[cat] || []).slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } } for (let i = 0; i < b.length; i++) if (!vale || vale(LISTA[b[i]])) return b.splice(i, 1)[0]; b = null; } return 0; }
  function categoria(M) {
    const md = M.modo || '', es = M.estado; if (md === 'espia') return 'espia'; if (md === 'sobe' || md === 'desce') return md; const anda = es === 'vagando' || es === 'procurando' || es === 'investigando' || es === 'cacando', veloz = M.vel > 1.9;
    const alto = md === 'parede' || md === 'quina' || md === 'teto'; if (alto && es === 'ouvindo') return 'escutasup'; if (md === 'parede') return anda && veloz ? 'parede corre' : 'parede'; if (md === 'quina') return 'quina'; if (md === 'teto') return veloz ? 'teto corre' : 'teto';
    if (es === 'ouvindo') return md === '' ? 'escuta' : ''; if (!anda || (md && md !== 'quatro')) return ''; if (md === 'quatro') return veloz || es === 'cacando' ? 'galope' : 'quatro'; return es === 'cacando' ? 'caca' : es === 'vagando' ? 'calmo' : 'procura';
  }
  function escolhe(M, dt) {
    if (M.semJeito || M.jeitoFixo) return; const cat = categoria(M); if (M.querJeito) { M._cat = cat; M.jeito = M.querJeito + (R() < 0.5 ? 128 : 0); M._tJ = M.querTempo || 9; M.querJeito = M.querTempo = 0; return; } M._tJ = (M._tJ || 0) - dt; if (cat === M._cat && M._tJ > 0) return; const mudou = cat !== M._cat; M._cat = cat; if (!cat) { M.jeito = 0; return; }
    if (!mudou && (cat === 'escuta' || cat === 'escutasup' || cat === 'espia' || cat === 'sobe' || cat === 'desce')) return; M._tJ = cat === 'caca' || cat === 'galope' ? 3.6 + R() * 3 : 8 + R() * 9; const alt = cat === 'parede corre' || cat === 'teto corre' ? cat.split(' ')[0] : null; let id = 0;
    if (alt) id = sorteia(M, 'corre', o => o.cat.indexOf(alt) >= 0) || sorteia(M, alt); else id = sorteia(M, cat, o => !(o.livre && M.semEspaco && cat === 'escuta') && !(o.quer === 'parede') && !(cat === 'espia' && !!M.espiaTeto !== (o.sup === 'teto')) && !(cat === 'escutasup' && M.modo !== 'teto' && o.tipo === 'parede') && !(o.id === 90 && M.modo === 'quina')); M.jeito = id ? id + (R() < 0.5 ? 128 : 0) : 0;
  }
  // o passo dele muda a velocidade (a media na cacada continua a mesma)
  function ritmo(M) { const o = LISTA[(M.jeito | 0) & 127]; if (!o || (o.tipo !== 'anda' && o.tipo !== 'parede')) return -1; return (o.rit ? o.rit(performance.now() / 1000) : 1) * (M.estado === 'cacando' ? 1 : o.vel); }
  const fps = M => { const o = LISTA[(M.jeito | 0) & 127]; return o && o.fps && o.tipo === 'anda' && (M.estado === 'vagando' || M.estado === 'procurando') && !(M.queda > 0.01) ? o.fps : 0; };
  return { LISTA, CAT, atual, mistura, escolhe, ritmo, fps, sorteia, tic, degrau };
})();
