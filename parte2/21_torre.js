// parte2/torre.js — a torre de vigia: pilares, escadas em zigue-zague, deque com varanda, os comodos de baixo
// (sala, cozinha, quarto, banheiro) e a cabine de observacao em cima, com janelas panoramicas e passarela.
// Medidas: deque e comodos a 6 m do chao; cabine e passarela a 9,2 m.
(function (P) {
  const Tr = P.torre = {};
  const E = 0.14; // espessura das paredes
  const Y1 = 6, TETO1 = 8.6, Y2 = 9.2, TETO2 = 11.9;
  Tr.Y1 = Y1; Tr.Y2 = Y2;
  let M = null, raiz = null;
  Tr.portas = []; Tr.luzes = {}; Tr.janelas = []; Tr.vidros = [];

  function materiais() {
    const lamb = P.texLambri(), tab = P.texTabuas(), fach = P.texFachada();
    M = {
      lambri: P.matTex(lamb, 0xd8c0a0, { roughness: 0.62 }),
      lambriEsc: P.matTex(lamb, 0xa88a68, { roughness: 0.65 }),
      fach: P.matTex(fach, 0xb8beb0, { roughness: 0.85 }),
      piso: P.matTex(tab, 0xcfb090, { roughness: 0.55 }),
      deque: P.matTex(tab, 0x9a9088, { roughness: 0.9 }),
      forro: P.matTex(lamb, 0xe8d8bc, { roughness: 0.7 }),
      estrutura: P.matTex(P.tex('viga', 128, 256, (g, w, h) => { g.fillStyle = '#5b4632'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = `rgba(20,12,6,${0.1 + Math.random() * 0.25})`; g.beginPath(); const x = Math.random() * w; g.moveTo(x, 0); g.lineTo(x + Math.random() * 6 - 3, h); g.stroke(); } P.grao(g, w, h, 18); }, 'madeira'), 0xb09880, { roughness: 0.9 }),
      grade: P.mat(0x6e5a44, { roughness: 0.8 }),
      moldura: P.mat(0xe4e0d4, { roughness: 0.55 }),
      vidro: new THREE.MeshStandardMaterial({ color: 0xa8bcc4, transparent: true, opacity: 0.08, roughness: 0.04, metalness: 0.3, depthWrite: false, side: THREE.DoubleSide }),
      telhado: P.mat(0x34463a, { roughness: 0.45, metalness: 0.55 }),
      concreto: P.mat(0x8a8780, { roughness: 1 }),
      metal: P.mat(0x8c8f92, { roughness: 0.4, metalness: 0.8 }),
      ferrugem: P.matTex(P.texMetalPintado('#6a5a48', 'ferr'), 0xffffff, { roughness: 0.75, metalness: 0.5 }),
      azulejo: P.matTex(P.texAzulejo(), 0xffffff, { roughness: 0.3 }),
      linoleo: P.matTex(P.texLinoleo(), 0xffffff, { roughness: 0.5 })
    };
    Tr.M = M;
  }

  // ---------------- paredes com aberturas ----------------
  // parede ao longo do eixo X (na linha z), de x0 a x1. fora: +1 = lado de fora em +z, -1 = em -z, 0 = divisoria
  // ab: [{ a, b, y0, y1 }] aberturas (portas/janelas) em coordenadas absolutas
  function parede(eixo, fixo, c0, c1, y0, y1, fora, ab, mIn, mOut, esc) {
    mIn = mIn || M.lambri; mOut = fora ? (mOut || M.fach) : mIn;
    ab = (ab || []).slice().sort((p, q) => p.a - q.a);
    const cortes = [c0]; ab.forEach(o => cortes.push(o.a, o.b)); cortes.push(c1);
    const mats = eixo === 'x' ? [mIn, mIn, mIn, mIn, fora > 0 ? mOut : mIn, fora < 0 ? mOut : mIn] : [fora > 0 ? mOut : mIn, fora < 0 ? mOut : mIn, mIn, mIn, mIn, mIn];
    const peca = (a, b, ya, yb) => {
      if (b - a < 0.005 || yb - ya < 0.005) return;
      const m = eixo === 'x' ? P.bloco(raiz, a, ya, fixo - E / 2, b, yb, fixo + E / 2, mats, esc || 1.2) : P.bloco(raiz, fixo - E / 2, ya, a, fixo + E / 2, yb, b, mats, esc || 1.2);
      m.userData.estatico = true;
      if (eixo === 'x') P.fis.parede(a, ya, fixo - E / 2 - 0.02, b, yb, fixo + E / 2 + 0.02); else P.fis.parede(fixo - E / 2 - 0.02, ya, a, fixo + E / 2 + 0.02, yb, b);
    };
    for (let i = 0; i < cortes.length - 1; i += 2) peca(cortes[i], cortes[i + 1], y0, y1);
    ab.forEach(o => { peca(o.a, o.b, y0, o.y0); peca(o.a, o.b, o.y1, y1); });
  }
  // janela com moldura, peitoril e vidro (com travessa no meio)
  function janela(eixo, fixo, a, b, y0, y1, o) {
    o = o || {};
    const g = new THREE.Group(); raiz.add(g);
    const w = b - a, h = y1 - y0, c = (a + b) / 2, F = 0.06, prof = E + 0.04;
    const box = (cw, ch, cd, cx, cy, cz) => { const m = eixo === 'x' ? P.caixa(g, cw, ch, cd, M.moldura, cx, cy, cz) : P.caixa(g, cd, ch, cw, M.moldura, cz, cy, cx); return m; };
    // em coordenadas locais da janela: (longitudinal, y, transversal)
    const pos = (l, y, t) => eixo === 'x' ? [c + l, y, fixo + t] : [fixo + t, y, c + l];
    const pc = (cw, ch, l, y) => { const p = pos(l, y, 0); return eixo === 'x' ? P.caixa(g, cw, ch, prof, M.moldura, p[0], p[1], p[2]) : P.caixa(g, prof, ch, cw, M.moldura, p[0], p[1], p[2]); };
    pc(w, F, 0, y0 + F / 2); pc(w, F, 0, y1 - F / 2); pc(F, h, -w / 2 + F / 2, (y0 + y1) / 2); pc(F, h, w / 2 - F / 2, (y0 + y1) / 2);
    if (!o.semTravessa) { if (w > 1.0) pc(0.04, h, 0, (y0 + y1) / 2); pc(w, 0.035, 0, y0 + h * 0.5); }
    // peitoril para dentro
    if (o.peitoril !== false) { const p = pos(0, y0 - 0.02, (o.dentro || -1) * 0.12); if (eixo === 'x') P.caixa(g, w + 0.12, 0.04, 0.22, M.moldura, p[0], p[1], p[2]); else P.caixa(g, 0.22, 0.04, w + 0.12, M.moldura, p[0], p[1], p[2]); }
    const vidro = new THREE.Mesh(new THREE.PlaneGeometry(w - F, h - F), M.vidro);
    const pv = pos(0, (y0 + y1) / 2, 0); vidro.position.set(pv[0], pv[1], pv[2]); if (eixo === 'z') vidro.rotation.y = Math.PI / 2;
    vidro.renderOrder = 2; g.add(vidro); Tr.vidros.push(vidro);
    Tr.janelas.push({ eixo, fixo, a, b, y0, y1, grupo: g, vidro });
    g.traverse(m => { if (m.isMesh) m.userData.estatico = true; });
    return g;
  }
  // porta com dobradica: gira em volta do lado 'a' (ou 'b'); sentido = +1/-1 para que lado abre
  function porta(id, eixo, fixo, a, b, y0, h, dobra, sentido, mat, nome) {
    const piv = new THREE.Group(), w = b - a;
    const xD = dobra === 'a' ? a : b, sinal = dobra === 'a' ? 1 : -1;
    if (eixo === 'x') piv.position.set(xD, y0, fixo); else piv.position.set(fixo, y0, xD);
    raiz.add(piv); piv.userData.dinamico = true;
    const folha = new THREE.Group(); piv.add(folha);
    const mf = mat || P.matTex(P.texLambri(), 0xb89870, { roughness: 0.6 });
    // folha com almofadas e macaneta
    const cx = sinal * w / 2;
    const add = (cw, ch, cd, x, y, z, m) => eixo === 'x' ? P.caixa(folha, cw, ch, cd, m || mf, x, y, z) : P.caixa(folha, cd, ch, cw, m || mf, z, y, x);
    add(w - 0.02, h - 0.01, 0.05, cx, h / 2, 0);
    [0.3, 0.72].forEach(f => { add(w * 0.6, h * 0.3, 0.012, cx, h * f, 0.03, M.lambriEsc); add(w * 0.6, h * 0.3, 0.012, cx, h * f, -0.03, M.lambriEsc); });
    const mMac = P.mat(0xc8b070, { metalness: 0.9, roughness: 0.3 });
    [-1, 1].forEach(s => { const p = add(0.03, 0.03, 0.08, cx + sinal * (w / 2 - 0.08), h * 0.47, s * 0.05, mMac); p.castShadow = false; });
    const col = eixo === 'x' ? P.fis.parede(a, y0, fixo - 0.08, b, y0 + h, fixo + 0.08, 'porta') : P.fis.parede(fixo - 0.08, y0, a, fixo + 0.08, y0 + h, b, 'porta');
    const p = { id, piv, aberta: false, ang: 0, alvo: 0, max: sentido * sinal * (eixo === 'x' ? -1 : 1) * 1.6, col, eixo, fixo, a, b, y0, trancada: false, nome: nome || 'porta',
      centro: eixo === 'x' ? P.V3((a + b) / 2, y0 + 1.1, fixo) : P.V3(fixo, y0 + 1.1, (a + b) / 2) };
    p.abrir = (v, mudo) => {
      if (v === undefined) v = !p.aberta; if (v === p.aberta) return;
      if (v && p.trancada) { P.audio.tocar('maçaneta', { pos: p.centro, vol: 0.7 }) || P.audio.tocar('chaves', { pos: p.centro, vol: 0.4 }); if (P.ui) P.ui.aviso('Está trancada.'); return; }
      p.aberta = v; p.alvo = v ? p.max : 0; col.ativo = !v;
      if (!mudo) P.audio.tocar(v ? 'porta_abre' : 'porta_fecha', { pos: p.centro, vol: 0.8 }) || P.audio.tocar(v ? 'porta_range' : 'porta_bate', { pos: p.centro, vol: v ? 0.5 : 0.4 });
    };
    folha.traverse(m => { if (m.isMesh) m.userData.porta = p; });
    p.folha = folha;
    Tr.portas.push(p);
    P.mundo.reg('porta_' + id, folha, () => p.aberta ? 'Fechar ' + p.nome : 'Abrir ' + p.nome, () => p.abrir(), { dist: 2.3 });
    return p;
  }
  Tr.atualizarPortas = dt => { for (const p of Tr.portas) { if (Math.abs(p.ang - p.alvo) < 0.001) continue; p.ang += (p.alvo - p.ang) * Math.min(1, dt * 6); p.piv.rotation.y = p.ang; } };

  // ---------------- grade de varanda (visual + colisao) ----------------
  function grade(x0, z0, x1, z1, y, alt) {
    alt = alt || 1.05;
    const comp = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(comp / 1.3)), ang = Math.atan2(z1 - z0, x1 - x0);
    const g = new THREE.Group(); g.position.set(x0, y, z0); g.rotation.y = -ang; raiz.add(g);
    for (let i = 0; i <= n; i++) P.caixa(g, 0.09, alt, 0.09, M.grade, i * comp / n, alt / 2, 0);
    P.caixa(g, comp + 0.08, 0.07, 0.12, M.grade, comp / 2, alt, 0);
    P.caixa(g, comp, 0.05, 0.05, M.grade, comp / 2, alt * 0.55, 0);
    // balaustres finos
    const nb = Math.round(comp / 0.14);
    for (let i = 1; i < nb; i++) { const b = P.caixa(g, 0.025, alt * 0.9, 0.025, M.grade, i * comp / nb, alt * 0.47, 0); b.castShadow = false; }
    g.traverse(m => { if (m.isMesh) m.userData.estatico = true; });
    P.fis.parede(Math.min(x0, x1) - 0.05, y, Math.min(z0, z1) - 0.05, Math.max(x0, x1) + 0.05, y + alt + 0.1, Math.max(z0, z1) + 0.05, 'grade');
  }
  // degraus de uma escada reta (visual): de (x0..x1) no eixo z de zA (yA) a zB (yB)
  function degraus(x0, x1, zA, zB, yA, yB, eixo) {
    const n = Math.round(Math.abs(yB - yA) / 0.19), passoZ = (zB - zA) / n, passoY = (yB - yA) / n;
    const g = new THREE.Group(); raiz.add(g);
    for (let i = 0; i < n; i++) {
      const z = zA + passoZ * (i + 0.5), y = yA + passoY * (i + 1);
      if (eixo === 'x') P.bloco(g, z - Math.abs(passoZ) / 2 - 0.03, y - 0.05, x0, z + Math.abs(passoZ) / 2 + 0.03, y, x1, M.deque, 1);
      else P.bloco(g, x0, y - 0.05, z - Math.abs(passoZ) / 2 - 0.03, x1, y, z + Math.abs(passoZ) / 2 + 0.03, M.deque, 1);
    }
    // longarinas
    const comp = Math.hypot(zB - zA, yB - yA), ang = Math.atan2(yB - yA, zB - zA);
    [x0 - 0.04, x1 + 0.04].forEach(x => { const l = P.caixa(g, 0.08, 0.28, comp, M.estrutura, x, (yA + yB) / 2 - 0.12, (zA + zB) / 2); l.rotation.x = -ang; });
    g.traverse(m => { if (m.isMesh) m.userData.estatico = true; });
  }

  // ---------------- luzes com interruptor ----------------
  function luz(id, x, y, z, cor, int, dist, tipo) {
    const g = new THREE.Group(); g.position.set(x, y, z); raiz.add(g);
    const mLamp = new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: new THREE.Color(cor), emissiveIntensity: 0, roughness: 0.4 });
    if (tipo === 'fluor') { P.caixa(g, 1.3, 0.06, 0.26, P.mat(0xd8d8d0), 0, 0, 0); const t = P.caixa(g, 1.2, 0.05, 0.18, mLamp, 0, -0.05, 0); t.castShadow = false; }
    else if (tipo === 'arandela') { P.caixa(g, 0.14, 0.2, 0.08, P.mat(0x222222, { metalness: 0.6 }), 0, 0, 0); const b = P.esfera(g, 0.09, mLamp, 0, -0.04, 0.09); b.castShadow = false; P.cil(g, 0.11, 0.11, 0.05, P.mat(0x2a2a2a, { metalness: 0.5 }), 0, 0.06, 0.09); }
    else if (tipo === 'pendente') { P.cil(g, 0.006, 0.006, 0.4, P.mat(0x111111), 0, -0.2, 0, 4); const cup = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 18, 1, true), P.mat(0x3a4a3a, { side: THREE.DoubleSide, metalness: 0.3, roughness: 0.5 })); cup.position.y = -0.46; g.add(cup); const b = P.esfera(g, 0.06, mLamp, 0, -0.5, 0); b.castShadow = false; }
    else { const b = P.esfera(g, 0.13, mLamp, 0, -0.06, 0, 1, 0.55, 1); b.castShadow = false; P.cil(g, 0.15, 0.15, 0.03, P.mat(0xd0ccc0), 0, 0, 0); }
    const pl = new THREE.PointLight(cor, 0, dist, 2); pl.position.set(x, y - (tipo === 'pendente' ? 0.55 : 0.2), z + (tipo === 'arandela' ? 0.25 : 0)); raiz.add(pl);
    const L = { id, luz: pl, mat: mLamp, int, ligada: false, piscando: 0, quebrada: false, g };
    L.ligar = (v, mudo) => { if (v === undefined) v = !L.ligada; L.ligada = v; aplicarLuz(L, 1); if (!mudo && P.audio) P.audio.tocar('interruptor', { pos: g.position, vol: 0.6 }) || P.audio.bip(1800, 0.02, 0.05, 'square'); };
    Tr.luzes[id] = L; aplicarLuz(L, 1); return L;
  }
  function aplicarLuz(L, k) { const on = L.ligada && !L.quebrada && P.estado.energia !== false; L.luz.intensity = on ? L.int * k : 0; L.mat.emissiveIntensity = on ? 1.6 * k : 0; }
  Tr.aplicarLuzes = (tremor) => { for (const k in Tr.luzes) { const L = Tr.luzes[k]; aplicarLuz(L, tremor === undefined ? 1 : tremor); } };
  function interruptor(id, x, y, z, ry, ids, nome) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; raiz.add(g);
    P.caixa(g, 0.08, 0.12, 0.015, P.mat(0xeeeae0, { roughness: 0.4 }), 0, 0, 0);
    const tecla = P.caixa(g, 0.025, 0.045, 0.02, P.mat(0xf8f6f0, { roughness: 0.3 }), 0, 0, 0.012);
    const S = { id, ids, g, tecla };
    P.mundo.reg('int_' + id, g, () => (Tr.luzes[ids[0]].ligada ? 'Apagar ' : 'Acender ') + (nome || 'luz'), () => {
      const v = !Tr.luzes[ids[0]].ligada; ids.forEach((k, i) => Tr.luzes[k].ligar(v, i > 0)); tecla.rotation.x = v ? -0.3 : 0.3;
      if (P.historia && P.historia.aoLuz) P.historia.aoLuz(ids[0], v);
    }, { dist: 1.8 });
    return S;
  }
  Tr.interruptor = interruptor;

  // =============================== construcao ===============================
  Tr.criar = function (cena) {
    materiais();
    raiz = new THREE.Group(); raiz.name = 'torre'; cena.add(raiz); Tr.raiz = raiz;
    const fis = P.fis;
    // ---------- pilares, sapatas e contraventamento ----------
    const pilares = [];
    for (const x of [-4.2, 4.2]) for (const z of [-4.2, 0, 4.2, 5.6]) pilares.push([x, z]);
    pilares.forEach(([x, z]) => {
      P.bloco(raiz, x - 0.16, 0, z - 0.16, x + 0.16, Y1 - 0.3, z + 0.16, M.estrutura, 1);
      P.bloco(raiz, x - 0.35, -0.3, z - 0.35, x + 0.35, 0.18, z + 0.35, M.concreto, 1);
      fis.parede(x - 0.3, 0, z - 0.3, x + 0.3, Y1 - 0.3, z + 0.3, 'pilar');
    });
    // diagonais em X nas faces de fora
    const diag = (ax, ay, az, bx, by, bz) => {
      const a = P.V3(ax, ay, az), b = P.V3(bx, by, bz), l = a.distanceTo(b), m = P.caixa(raiz, 0.1, 0.16, l, M.estrutura, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2);
      m.lookAt(b.x, b.y, b.z); m.userData.estatico = true;
    };
    for (const x of [-4.2, 4.2]) { diag(x, 0.4, -4.2, x, 5.4, 0); diag(x, 0.4, 0, x, 5.4, -4.2); diag(x, 0.4, 0, x, 5.4, 4.2); diag(x, 0.4, 4.2, x, 5.4, 0); }
    for (const z of [-4.2, 5.6]) { diag(-4.2, 0.4, z, 4.2, 5.4, z); diag(4.2, 0.4, z, -4.2, 5.4, z); }
    [1.8, 3.6].forEach(y => { P.bloco(raiz, -4.25, y, -4.25, 4.25, y + 0.14, -4.15, M.estrutura, 1); P.bloco(raiz, -4.25, y, 5.55, 4.25, y + 0.14, 5.65, M.estrutura, 1); P.bloco(raiz, -4.25, y, -4.2, -4.15, y + 0.14, 5.6, M.estrutura, 1); P.bloco(raiz, 4.15, y, -4.2, 4.25, y + 0.14, 5.6, M.estrutura, 1); });
    // vigas embaixo do deque
    for (let x = -5.4; x <= 5.5; x += 0.9) P.bloco(raiz, x - 0.05, Y1 - 0.55, -4.6, x + 0.05, Y1 - 0.25, 5.8, M.estrutura, 1);
    // ---------- deque (y = 6) ----------
    P.bloco(raiz, -5.6, Y1 - 0.25, -4.6, 5.6, Y1, 5.8, M.deque, 1.4);
    fis.piso(-5.6, 4.4, 5.6, 5.8, Y1, 'deque'); fis.piso(-4.4, -4.6, 5.6, 4.4, Y1, 'deque'); fis.piso(-5.6, -4.6, -4.4, -2.0, Y1, 'deque');
    // grade do deque (abertura na escada de baixo: leste, z 4.4..5.8)
    grade(-5.6, -4.6, 5.6, -4.6, Y1); grade(-5.6, 5.8, 5.6, 5.8, Y1); grade(-5.6, -4.6, -5.6, 5.8, Y1); grade(5.6, -4.6, 5.6, 4.4, Y1);
    // ---------- escada do chao ao deque (lado leste, em zigue-zague) ----------
    degraus(7.1, 8.3, 5.2, -0.8, 0, 3); fis.rampa('z', 5.2, -0.8, 7.1, 8.3, 0, 3, 'escada');
    P.bloco(raiz, 5.8, 2.75, -2.1, 8.3, 3, -0.8, M.deque, 1.4); fis.piso(5.8, -2.1, 8.3, -0.8, 3, 'patamar');
    degraus(5.8, 7.0, -0.8, 4.4, 3, Y1); fis.rampa('z', -0.8, 4.4, 5.8, 7.0, 3, Y1, 'escada');
    P.bloco(raiz, 5.6, Y1 - 0.25, 4.4, 7.0, Y1, 5.8, M.deque, 1.4); fis.piso(5.6, 4.4, 7.0, 5.8, Y1, 'patamar');
    [[5.85, -2.1], [8.25, -2.1], [8.25, 5.2], [7.05, 5.2], [7.05, 5.8]].forEach(([x, z]) => P.bloco(raiz, x - 0.1, 0, z - 0.1, x + 0.1, z < 0 ? 3 : (x > 7.5 ? 0.3 : Y1), z + 0.1, M.estrutura, 1));
    grade(8.3, 5.2, 8.3, -2.1, 0, 1.0); grade(8.3, -2.1, 5.8, -2.1, 3); grade(5.75, -2.1, 5.75, -0.8, 3);
    // corrimaos inclinados (visual) + colisao alta
    const corrimao = (x, zA, yA, zB, yB) => { const a = P.V3(x, yA + 1.0, zA), b = P.V3(x, yB + 1.0, zB), l = a.distanceTo(b), m = P.caixa(raiz, 0.07, 0.07, l, M.grade, x, (yA + yB) / 2 + 1.0, (zA + zB) / 2); m.lookAt(b); for (let i = 0; i <= Math.round(l / 1.3); i++) { const t = i / Math.round(l / 1.3); P.caixa(raiz, 0.06, 1.0, 0.06, M.grade, x, yA + (yB - yA) * t + 0.5, zA + (zB - zA) * t); } };
    corrimao(8.3, 5.2, 0, -0.8, 3); corrimao(7.05, 5.2, 0, -0.8, 3); corrimao(5.75, -0.8, 3, 4.4, Y1); corrimao(7.05, -0.8, 3, 4.4, Y1);
    fis.parede(8.3, 0, -2.1, 8.45, 4.3, 5.2); fis.parede(6.98, 0, -0.8, 7.12, 7.2, 5.8); fis.parede(5.68, 3, -2.1, 5.8, 7.2, 4.4);
    grade(5.6, 5.85, 7.05, 5.85, Y1);
    // ---------- escada do deque a passarela (lado oeste) ----------
    degraus(-5.5, -4.5, 4.4, -2.0, Y1, Y2); fis.rampa('z', 4.4, -2.0, -5.5, -4.5, Y1, Y2, 'escada');
    corrimao(-4.45, 4.4, Y1, -2.0, Y2); corrimao(-5.55, 4.4, Y1, -2.0, Y2);
    fis.parede(-5.75, Y1, -2.0, -5.58, Y2 + 1.2, 4.4); fis.parede(-4.5, Y1, -2.0, -4.4, Y2 + 1.2, 3.6);
    // patamar de cima
    P.bloco(raiz, -5.5, Y2 - 0.25, -4.4, -4.4, Y2, -2.0, M.deque, 1.4); fis.piso(-5.5, -4.4, -4.4, -2.0, Y2, 'patamar');
    grade(-5.5, -4.4, -5.5, -2.0, Y2); grade(-5.5, -4.45, -4.4, -4.45, Y2);
    [[-5.5, -4.4], [-5.5, -2.0]].forEach(([x, z]) => P.bloco(raiz, x - 0.08, Y1, z - 0.08, x + 0.08, Y2 - 0.25, z + 0.08, M.estrutura, 1));

    // ---------- comodos de baixo (x -4..4, z -3..3) ----------
    P.bloco(raiz, -3.93, Y1 - 0.02, -2.93, 3.93, Y1 + 0.01, 2.93, M.piso, 1.6);
    P.bloco(raiz, -3.93, Y1 + 0.01, 0.67, -0.67, Y1 + 0.02, 2.93, M.linoleo, 0.8); // banheiro: linoleo
    P.bloco(raiz, -4.07, TETO1 - 0.05, -3.07, 4.07, TETO1, 3.07, M.forro, 1.4);
    // laje da passarela de cima (cobre o deque perto da casa)
    P.bloco(raiz, -4.4, TETO1, -4.4, 4.4, Y2, 4.4, M.deque, 1.4);
    P.bloco(raiz, -4.45, TETO1 - 0.05, -4.45, 4.45, TETO1 + 0.1, 4.45, M.estrutura, 2);
    const J1 = { y0: Y1 + 0.95, y1: Y1 + 2.15 }, porta1 = { y0: Y1, y1: Y1 + 2.08 };
    // fachada norte: janela da cozinha e do quarto
    parede('x', -3, -4.07, 4.07, Y1, TETO1, -1, [{ a: 0.55, b: 1.85, y0: Y1 + 1.05, y1: Y1 + 2.15 }, { a: -3.5, b: -2.4, ...J1 }]);
    janela('x', -3, 0.55, 1.85, Y1 + 1.05, Y1 + 2.15, { dentro: 1 }); janela('x', -3, -3.5, -2.4, J1.y0, J1.y1, { dentro: 1 });
    // fachada sul: porta de entrada e janela da sala
    parede('x', 3, -4.07, 4.07, Y1, TETO1, 1, [{ a: 2.2, b: 3.1, ...porta1 }, { a: 0.2, b: 1.6, ...J1 }, { a: -3.0, b: -2.3, y0: Y1 + 1.5, y1: Y1 + 2.15 }]);
    janela('x', 3, 0.2, 1.6, J1.y0, J1.y1, { dentro: -1 }); janela('x', 3, -3.0, -2.3, Y1 + 1.5, Y1 + 2.15, { dentro: -1, semTravessa: true });
    // fachada oeste: janela do quarto
    parede('z', -4, -2.93, 2.93, Y1, TETO1, -1, [{ a: -2.2, b: -0.9, ...J1 }]);
    janela('z', -4, -2.2, -0.9, J1.y0, J1.y1, { dentro: 1 });
    // fachada leste: janela grande da sala (vista da escada)
    parede('z', 4, -2.93, 2.93, Y1, TETO1, 1, [{ a: -2.3, b: -0.5, ...J1 }]);
    janela('z', 4, -2.3, -0.5, J1.y0, J1.y1, { dentro: -1 });
    // divisorias: quarto/banheiro x sala, quarto x banheiro
    parede('z', -0.6, -2.93, 2.93, Y1, TETO1 - 0.05, 0, [{ a: -1.45, b: -0.6, ...porta1 }, { a: 1.3, b: 2.15, ...porta1 }]);
    parede('x', 0.6, -3.93, -0.67, Y1, TETO1 - 0.05, 0, []);
    // azulejo no banheiro ate meia parede
    P.bloco(raiz, -3.92, Y1, 2.83, -0.68, Y1 + 1.3, 2.92, M.azulejo, 0.6); P.bloco(raiz, -3.92, Y1, 0.68, -3.83, Y1 + 1.3, 2.83, M.azulejo, 0.6);
    // rodape e cantoneiras
    const mRod = P.mat(0x5a3e26, { roughness: 0.6 });
    [[-3.92, -2.92, 3.92, -2.88], [-0.55, 2.88, 2.2, 2.92], [3.1, 2.88, 3.92, 2.92], [3.88, -2.92, 3.92, 2.92]].forEach(([a, b, c, d]) => P.bloco(raiz, a, Y1, b, c, Y1 + 0.1, d, mRod, 1, false));
    // portas de baixo
    Tr.pEntrada = porta('entrada', 'x', 3, 2.2, 3.1, Y1, 2.06, 'b', -1, null, 'porta');
    Tr.pQuarto = porta('quarto', 'z', -0.6, -1.45, -0.6, Y1, 2.06, 'a', -1, null, 'porta do quarto');
    Tr.pBanheiro = porta('banheiro', 'z', -0.6, 1.3, 2.15, Y1, 2.06, 'b', -1, null, 'porta do banheiro');
    // acabamento de fora: cantoneiras e beiral
    [[-4.07, -3.07], [4.07, -3.07], [-4.07, 3.07], [4.07, 3.07]].forEach(([x, z]) => P.bloco(raiz, x - 0.07, Y1, z - 0.07, x + 0.07, TETO1, z + 0.07, M.moldura, 1));

    // ---------- cabine de observacao (x -3..3, z -3..3) e passarela ----------
    P.bloco(raiz, -2.93, Y2 - 0.02, -2.93, 2.93, Y2 + 0.01, 2.93, M.piso, 1.6);
    fis.piso(-4.4, -4.4, 4.4, 4.4, Y2, 'passarela');
    const PEIT = Y2 + 0.95, TOPO = Y2 + 2.35;
    // paredes baixas + faixa de janelas + vigas de cima; porta no oeste
    const ladoCab = (eixo, fixo, fora, portaAb) => {
      parede(eixo, fixo, -3.07, 3.07, Y2, PEIT, fora, portaAb ? [portaAb] : [], M.lambri, M.fach);
      parede(eixo, fixo, -3.07, 3.07, TOPO, TETO2, fora, [], M.lambri, M.fach);
      // montantes e vidros
      const pts = [-3.0, -1.5, 0, 1.5, 3.0];
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1];
        if (portaAb && a < portaAb.b && b > portaAb.a) {
          // trecho da porta: vidro so acima dela e do lado
          if (portaAb.a - a > 0.1) { janela(eixo, fixo, a, portaAb.a, PEIT, TOPO, { semTravessa: true, peitoril: false }); }
          if (b - portaAb.b > 0.1) janela(eixo, fixo, portaAb.b, b, PEIT, TOPO, { semTravessa: true, dentro: -fora });
          continue;
        }
        janela(eixo, fixo, a, b, PEIT, TOPO, { semTravessa: true, dentro: -fora });
        if (eixo === 'x') P.fis.parede(a, PEIT, fixo - 0.06, b, TOPO, fixo + 0.06); else P.fis.parede(fixo - 0.06, PEIT, a, fixo + 0.06, TOPO, b);
      }
    };
    ladoCab('x', -3, -1); ladoCab('x', 3, 1); ladoCab('z', 3, 1);
    const pCab = { a: -2.45, b: -1.55, y0: Y2, y1: Y2 + 2.1 };
    ladoCab('z', -3, -1, pCab);
    // pedaco de parede acima da porta da cabine
    P.bloco(raiz, -3.07, Y2 + 2.1, -2.45, -2.93, TOPO, -1.55, M.lambri, 1.2);
    P.fis.parede(-3.1, PEIT, -1.55, -2.9, TOPO, -1.5);
    Tr.pCabine = porta('cabine', 'z', -3, -2.45, -1.55, Y2, 2.06, 'a', 1, null, 'porta da cabine');
    P.bloco(raiz, -2.93, TETO2 - 0.05, -2.93, 2.93, TETO2, 2.93, M.forro, 1.4);
    // telhado de quatro aguas com beiral, para-raios e antenas
    const tel = new THREE.Mesh(new THREE.ConeGeometry(5.2, 1.25, 4, 1), M.telhado); tel.rotation.y = Math.PI / 4; tel.position.set(0, TETO2 + 0.62, 0); tel.castShadow = true; tel.receiveShadow = true; raiz.add(tel);
    P.bloco(raiz, -3.15, TETO2, -3.15, 3.15, TETO2 + 0.08, 3.15, M.estrutura, 1);
    P.cil(raiz, 0.015, 0.015, 1.6, M.metal, 0, TETO2 + 2.0, 0, 6);
    const mastro = P.cil(raiz, 0.03, 0.04, 3.2, M.metal, 1.6, TETO2 + 1.9, 1.2, 8); mastro.userData.antena = true;
    for (let i = 0; i < 4; i++) P.cil(raiz, 0.008, 0.008, 0.9, M.metal, 1.6, TETO2 + 2.6 + i * 0.25, 1.2, 4, 0, Math.PI / 2);
    // antena do sistema antigo (enferrujada, cabos cortados)
    Tr.antenaVelha = P.cil(raiz, 0.035, 0.05, 2.4, M.ferrugem, -1.9, TETO2 + 1.5, -1.6, 8);
    const dipolo = P.cil(raiz, 0.012, 0.012, 1.4, M.ferrugem, -1.9, TETO2 + 2.5, -1.6, 4, 0, Math.PI / 2); dipolo.rotation.y = 0.6;
    // grade da passarela (abertura para o patamar da escada: oeste, z -4.4..-2.0)
    grade(-4.4, -4.4, 4.4, -4.4, Y2); grade(-4.4, 4.4, 4.4, 4.4, Y2); grade(4.4, -4.4, 4.4, 4.4, Y2); grade(-4.4, -2.0, -4.4, 4.4, Y2);
    // pilaretes da passarela ate o beiral
    [[-4.4, -4.4], [4.4, -4.4], [-4.4, 4.4], [4.4, 4.4]].forEach(([x, z]) => P.bloco(raiz, x - 0.07, Y2, z - 0.07, x + 0.07, Y2 + 1.1, z + 0.07, M.estrutura, 1));

    // ---------- luzes e interruptores ----------
    luz('sala', 1.7, TETO1 - 0.05, 0.2, 0xffd9a0, 2.2, 9, 'teto');
    luz('cozinha', 1.2, TETO1 - 0.05, -2.2, 0xffe2b0, 1.4, 6, 'pendente');
    luz('quarto', -2.2, TETO1 - 0.05, -1.2, 0xffcf90, 1.5, 7, 'teto');
    luz('banheiro', -2.2, TETO1 - 0.05, 1.8, 0xf0f4ff, 1.2, 5, 'teto');
    luz('externa', 2.65, Y1 + 2.35, 3.08, 0xffd28a, 3.2, 14, 'arandela');
    luz('cabine', 0, TETO2 - 0.06, 0.2, 0xeef4ff, 2.4, 10, 'fluor');
    // luz de preenchimento (a claridade do dia que entra pelas janelas e rebate nas paredes)
    Tr.preench = [P.V3(1.4, Y1 + 2.0, 0), P.V3(-2.2, Y1 + 2.0, -1.2), P.V3(0, Y2 + 2.1, 0)].map(p => { const l = new THREE.PointLight(0xdfe8f0, 0, 9, 1.5); l.position.copy(p); raiz.add(l); return l; });
    interruptor('sala', 1.95, Y1 + 1.3, 2.92, Math.PI, ['sala', 'cozinha'], 'luz da sala');
    interruptor('externa', 1.8, Y1 + 1.3, 2.92, Math.PI, ['externa'], 'luz externa');
    interruptor('quarto', -0.75, Y1 + 1.3, -1.6, -Math.PI / 2, ['quarto'], 'luz do quarto');
    interruptor('banheiro', -0.75, Y1 + 1.3, 2.3, -Math.PI / 2, ['banheiro'], 'luz do banheiro');
    interruptor('cabine', -2.92, Y2 + 1.3, -1.35, Math.PI / 2, ['cabine'], 'luz da cabine');
    return raiz;
  };
  Tr.porta = porta; Tr.parede = parede; Tr.janela = janela; Tr.luz = luz;
  Tr.ESPESSURA = E; Tr.TETO1 = TETO1; Tr.TETO2 = TETO2;
})(J.p2);
