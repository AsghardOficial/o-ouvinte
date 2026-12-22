// TEMPORADA 2 — o SHOPPING SOLAR DAS ACÁCIAS (abandonado). Mapa no mesmo formato da casa da Temporada 1
// (o jogador, a criatura e as missoes usam a mesma interface: colidir, alturaChao, caminho, visao, sonda...).
// Planta (metros): x de -26 a 26, z de -31 (fundo, norte) a 31 (frente, sul). Andares a cada 5 m; 5 andares + telhado.
// Terreo: praca central com o atrio aberto ate a claraboia, lojas em volta (frente para a praca, fundo para o corredor de
// servico), quatro corredores ("bracos") ligando a praca ao corredor de servico e quatro salas nos cantos.
// No capitulo 1 so o terreo e o 1o andar (varanda em volta do atrio + ponte) sao de andar; os de cima sao so de ver.
window.J = window.J || {};
J.T2 = J.T2 || {};

J.criarShopping = function (cena, seed, opts) {
  opts = opts || {};
  const T2 = J.T2, TX = T2.tex, GE = T2.geo;
  const R = J.rng(((seed | 0) >>> 0) + 4711), RV = J.rng(777); // RV: visual fixo (todo mundo ve igual sempre)
  const AND = 5, LAJE = 0.45, TETO_C = AND - LAJE, TETO_L = 3.6, TETO_S = 3.4;
  const ULTRA = J.ehUltra(), BAIXA = J.cfg.d.qualidade === 'baixa', MOB = J.mobile;
  const grupo = new THREE.Group(); grupo.name = 'shopping'; cena.add(grupo);
  const yDe = c => c * AND, camada = y => Math.max(0, Math.min(1, Math.round(y / AND)));
  const lote = T2.lote(), add = (g, m, o) => lote.add(g, m, o);
  const densAntes = cena.fog ? cena.fog.density : 0; if (cena.fog) cena.fog.density = 0.042;

  // ---------- medidas da planta ----------
  const XO = 26, ZN = -31, ZS = 31, XS = 23.5, ZSN = -28.5, ZSS = 28.5, PX = 12, PZ = 17, VX = 7, VZ = 12, PT = 2.5, BR = 2.5;
  const ZB = PZ - BR; // 14.5: fim dos bracos (lojas laterais vao de -ZB a ZB)
  // escada rolante 0 -> 1 (sobe para o norte, no vao sul do atrio): rampa de z = 11.16 (chao) a 2.5 (ponte do 1o andar)
  const ESC = { zBaixo: 11.16, zCima: 2.5, x: [[-1.5, -0.5], [0.5, 1.5]], comp: 11.16 - 2.5, sobe: 0 }; // pista 0 sobe, pista 1 desce
  const rampa = z => Math.max(0, Math.min(AND, AND * (ESC.zBaixo - z) / ESC.comp));
  const naEscada = (x, z) => z > ESC.zCima && z < ESC.zBaixo && ((x > ESC.x[0][0] && x < ESC.x[0][1]) || (x > ESC.x[1][0] && x < ESC.x[1][1]));

  // ---------- materiais ----------
  const S = o => new THREE.MeshStandardMaterial(o);
  const MV = T2.matsMoveis();
  const MT = {
    piso: S({ map: TX.piso(), roughnessMap: TX.pisoRug(), roughness: 0.95, metalness: 0.02 }),
    parede: S({ map: TX.parede('#a39a88'), roughness: 0.92 }), paredeLoja: S({ map: TX.parede('#c8c0b0'), roughness: 0.9 }),
    paredeServ: S({ map: TX.parede('#55534e'), roughness: 0.95 }), concreto: S({ map: J.tex.concreto(), roughness: 0.95 }),
    forro: S({ map: TX.forro(), roughness: 0.95 }), laje: S({ map: TX.parede('#8c8880'), roughness: 0.92 }),
    grade: S({ map: TX.grade(), roughness: 0.5, metalness: 0.55 }), aco: S({ map: TX.aco(), roughness: 0.32, metalness: 0.9 }),
    aluminio: S({ color: 0x8e9298, roughness: 0.38, metalness: 0.85 }), preto: S({ color: 0x0c0c0d, roughness: 0.55 }), granito: S({ map: J.tex.concreto(), color: 0x5a5450, roughness: 0.3 }),
    vidro: S({ color: 0x7c8e98, roughness: 0.06, metalness: 0.7, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }),
    asfalto: S({ map: TX.asfalto(), roughness: 0.96 }), fachada: S({ map: TX.fachada(), roughness: 0.9 }), faixa: S({ color: 0xc8c4b4, roughness: 0.85 }), faixaAm: S({ color: 0xc89a18, roughness: 0.85 }),
    grama: S({ color: 0x1a2416, roughness: 1 }), corrimao: S({ color: 0x111112, roughness: 0.45 }), degrau: S({ map: TX.degrau(), roughness: 0.4, metalness: 0.6 }),
    madeira: S({ map: TX.laminado('#7a5a3c'), roughness: 0.55 }), madeiraClara: S({ map: TX.laminado('#a5865e'), roughness: 0.55 }), ceramica: S({ map: TX.ceramica('#d4d0c6'), roughness: 0.25 }),
    carpeteAzul: S({ map: TX.carpete('#2a3a52'), roughness: 1 }), carpeteVinho: S({ map: TX.carpete('#4a1e24'), roughness: 1 }), ardosia: S({ map: TX.ceramica('#3a3c40'), roughness: 0.35 }),
    sujeira: new THREE.MeshBasicMaterial({ map: TX.sujeira(), transparent: true, depthWrite: false, color: 0x000000, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
    poca: S({ map: TX.poca(), transparent: true, depthWrite: false, roughness: 0.04, metalness: 0.5, color: 0x202428, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }),
    papeis: S({ map: TX.papeis(), transparent: true, alphaTest: 0.4, roughness: 0.9, side: THREE.DoubleSide }),
    notas: S({ map: TX.notas(), transparent: true, alphaTest: 0.3, roughness: 0.8, side: THREE.DoubleSide }),
    saida: new THREE.MeshBasicMaterial({ map: TX.saida() }), luminaria: new THREE.MeshBasicMaterial({ color: 0x1c1d1f }),
    ceu: new THREE.MeshBasicMaterial({ map: TX.ceu(), fog: false }), placas: null
  };
  MT.paredeLoja.userData.tile = 3;

  // ---------- colisao ----------
  const colisores = [], BK = 2, baldes = new Map(), chave = (i, j) => (i + 500) * 2000 + (j + 500);
  function colisor(x0, z0, x1, z1, y0, y1) {
    const c = { x0: Math.min(x0, x1), z0: Math.min(z0, z1), x1: Math.max(x0, x1), z1: Math.max(z0, z1), y0, y1 };
    colisores.push(c);
    for (let i = Math.floor(c.x0 / BK); i <= Math.floor(c.x1 / BK); i++) for (let j = Math.floor(c.z0 / BK); j <= Math.floor(c.z1 / BK); j++) { const k = chave(i, j); if (!baldes.has(k)) baldes.set(k, []); baldes.get(k).push(c); }
    return c;
  }
  let selo = 0; const vizinhos = [];
  const perto = (x, z) => { selo++; vizinhos.length = 0; for (let i = Math.floor((x - 1) / BK); i <= Math.floor((x + 1) / BK); i++) for (let j = Math.floor((z - 1) / BK); j <= Math.floor((z + 1) / BK); j++) { const b = baldes.get(chave(i, j)); if (b) for (const c of b) if (c._s !== selo) { c._s = selo; vizinhos.push(c); } } return vizinhos; };
  const balde = (x, z) => baldes.get(chave(Math.floor(x / BK), Math.floor(z / BK)));

  // ---------- comodos (nomes para o HUD e para sortear onde ficam os itens) ----------
  const COMODOS = []; // [camada, x0, z0, x1, z1, nome, lado]
  const comodo = (c, x, z) => COMODOS.find(r => r[0] === c && x >= r[1] && x <= r[3] && z >= r[2] && z <= r[4]);

  // ---------- paredes com vaos ----------
  // horiz: parede ao longo de x (na linha z = fixo); senao ao longo de z. vaos: [{c, w, h, porta?, id?, trancada?, mat?}]
  const portas = [], esconderijos = [], spots = {}, interativos = [], dinamicos = [], telas = [];
  const mPorta = S({ color: 0x5a5f66, roughness: 0.6, metalness: 0.35 }), mPortaMad = S({ map: J.tex.madeira('#5a4030'), roughness: 0.6 }), mMacaneta = S({ color: 0xb8b8b8, metalness: 0.9, roughness: 0.3 });
  function trecho(horiz, fixo, a, b, y0, y1, esp, mat, rodape) {
    if (b - a < 0.01 || y1 - y0 < 0.01) return;
    const g = horiz ? GE.caixa(b - a, y1 - y0, esp, (a + b) / 2, y0, fixo) : GE.caixa(esp, y1 - y0, b - a, fixo, y0, (a + b) / 2);
    add(g, mat, { tile: mat.userData.tile || 3, sombra: true });
    if (rodape && y0 < 0.01) { const r = horiz ? GE.caixa(b - a, 0.1, esp + 0.03, (a + b) / 2, 0, fixo) : GE.caixa(esp + 0.03, 0.1, b - a, fixo, 0, (a + b) / 2); add(r, MT.preto); }
    if (horiz) colisor(a, fixo - esp / 2, b, fixo + esp / 2, y0, y1); else colisor(fixo - esp / 2, a, fixo + esp / 2, b, y0, y1);
  }
  function parede(horiz, fixo, a, b, y0, y1, esp, mat, vaos, o) {
    o = o || {}; let cur = a;
    for (const v of (vaos || []).slice().sort((p, q) => p.c - q.c)) {
      const ia = v.c - v.w / 2, ib = v.c + v.w / 2, h = v.h || 2.2, base = v.base || 0; // base: janela (vao com parede embaixo)
      trecho(horiz, fixo, cur, ia, y0, y1, esp, mat, o.rodape !== false); if (base) trecho(horiz, fixo, ia, ib, y0, y0 + base, esp, mat, o.rodape !== false); trecho(horiz, fixo, ia, ib, y0 + base + h, y1, esp, mat, false); cur = ib;
      if (base) continue; // (a janela tem a moldura dela)
      // batente de aluminio/madeira em volta do vao
      [-1, 1].forEach(s => { const f = fixo + s * (esp / 2 + 0.01); add(horiz ? GE.caixa(0.06, h, 0.03, ia - 0.03, y0, f) : GE.caixa(0.03, h, 0.06, f, y0, ia - 0.03), MT.aluminio); add(horiz ? GE.caixa(0.06, h, 0.03, ib + 0.03, y0, f) : GE.caixa(0.03, h, 0.06, f, y0, ib + 0.03), MT.aluminio); add(horiz ? GE.caixa(v.w + 0.12, 0.06, 0.03, v.c, y0 + h, f) : GE.caixa(0.03, 0.06, v.w + 0.12, f, y0 + h, v.c), MT.aluminio); });
      if (v.porta) porta(horiz, fixo, ia, ib, y0, v);
      if (v.saida) placaSaida(horiz ? v.c : fixo, y0 + h + 0.35, horiz ? fixo : v.c, horiz, v.saida);
    }
    trecho(horiz, fixo, cur, b, y0, y1, esp, mat, o.rodape !== false);
  }
  // porta de abrir (o mesmo formato das portas da casa: a criatura abre com um tranco)
  function porta(horiz, fixo, ia, ib, y0, v) {
    const w = ib - ia, id = v.id || ('p' + portas.length), pivo = new THREE.Group(); pivo.position.set(horiz ? ia + 0.02 : fixo, y0, horiz ? fixo : ia + 0.02); grupo.add(pivo);
    const mt = v.madeira ? mPortaMad : mPorta, h = (v.h || 2.2) - 0.04;
    const fl = new THREE.Mesh(new THREE.BoxGeometry(horiz ? w - 0.04 : 0.05, h, horiz ? 0.05 : w - 0.04), mt); fl.position.set(horiz ? (w - 0.04) / 2 : 0, h / 2, horiz ? 0 : (w - 0.04) / 2); fl.castShadow = fl.receiveShadow = true; pivo.add(fl);
    if (v.visor) { const vi = new THREE.Mesh(new THREE.BoxGeometry(horiz ? 0.3 : 0.06, 0.4, horiz ? 0.06 : 0.3), MT.vidro); vi.position.set(horiz ? (w - 0.04) / 2 : 0, 1.45, horiz ? 0 : (w - 0.04) / 2); pivo.add(vi); }
    pivo.add(new THREE.Mesh(J.juntarGeos([-1, 1].map(s => { const g = new THREE.BoxGeometry(horiz ? 0.14 : 0.04, 0.03, horiz ? 0.04 : 0.14).toNonIndexed(); g.translate(horiz ? w - 0.16 : s * 0.05, 1.0, horiz ? s * 0.05 : w - 0.16); return g; })), mMacaneta));
    const col = horiz ? { x0: ia, z0: fixo - 0.09, x1: ib, z1: fixo + 0.09, y0, y1: y0 + 2.2 } : { x0: fixo - 0.09, z0: ia, x1: fixo + 0.09, z1: ib, y0, y1: y0 + 2.2 };
    const p = { id, camada: camada(y0), x: horiz ? (ia + ib) / 2 : fixo, y: y0, z: horiz ? fixo : (ia + ib) / 2, horiz, aberta: false, ang: 0, alvo: 0, vel: 3, pivo, col, trancada: !!v.trancada, cadeados: [], rotulo: v.rotulo || '' };
    if (v.aberta) { p.aberta = true; p.ang = p.alvo = -1.7; pivo.rotation.y = p.ang; }
    portas.push(p); return p;
  }
  // placa verde de SAIDA (acende sozinha: bateria)
  function placaSaida(x, y, z, horiz) { const g = horiz ? GE.caixa(0.5, 0.18, 0.08, x, y, z) : GE.caixa(0.08, 0.18, 0.5, x, y, z); add(g, MT.saida); }

  // ---------- chao, teto, decalques ----------
  function chao(x0, z0, x1, z1, y, mat, tile) { add(GE.chao(x0, z0, x1, z1, y), mat, { tile: tile || 2.4 }); }
  function teto(x0, z0, x1, z1, y, mat, tile) { add(GE.chao(x0, z0, x1, z1, y, true), mat, { tile: tile || 2.4 }); }
  // laje: caixa com borda (vista do atrio) — topo = y
  function laje(x0, z0, x1, z1, y, semTopo) { // (faz sombra: o luar da claraboia so desce pelo vao do atrio)
    if (!semTopo) add(GE.chao(x0, z0, x1, z1, y), MT.piso, { tile: 2.4, sombra: true });
    add(GE.chao(x0, z0, x1, z1, y - LAJE, true), MT.laje, { tile: 3, sombra: true });
  }
  function borda(horiz, fixo, a, b, y) { add(horiz ? GE.caixa(b - a, LAJE + 0.12, 0.08, (a + b) / 2, y - LAJE - 0.12, fixo) : GE.caixa(0.08, LAJE + 0.12, b - a, fixo, y - LAJE - 0.12, (a + b) / 2), MT.laje, { tile: 3 }); }

  // ==================== TERREO ====================
  // pisos
  chao(-PX, -PZ, PX, PZ, 0, MT.piso); chao(-4, PZ, 4, ZS, 0, MT.piso); // praca + entrada
  [[-XS, -PZ, -PX, -ZB], [-XS, ZB, -PX, PZ], [PX, -PZ, XS, -ZB], [PX, ZB, XS, PZ]].forEach(b => chao(b[0], b[1], b[2], b[3], 0, MT.piso)); // bracos
  // corredor de servico (anel): concreto
  [[-XO, ZN, XO, ZSN], [-XO, ZSS, -4, ZS], [4, ZSS, XO, ZS], [-XO, ZSN, -XS, ZSS], [XS, ZSN, XO, ZSS]].forEach(b => { chao(b[0], b[1], b[2], b[3], 0, MT.concreto, 4); teto(b[0], b[1], b[2], b[3], TETO_S, MT.concreto, 4); });
  COMODOS.push([0, -XO, ZN, XO, ZSN, 'Corredor de serviço norte', 'n'], [0, -XO, ZSS, -4, ZS, 'Corredor de serviço sul', 'o'], [0, 4, ZSS, XO, ZS, 'Corredor de serviço sul', 'l'], [0, -XO, ZSN, -XS, ZSS, 'Corredor de serviço oeste', 'o'], [0, XS, ZSN, XO, ZSS, 'Corredor de serviço leste', 'l']);
  COMODOS.push([0, -PX, -PZ, PX, PZ, 'Praça central', 'c'], [0, -4, PZ, 4, ZS, 'Entrada', 'c'], [0, -XS, -PZ, -PX, -ZB, 'Corredor noroeste', 'o'], [0, -XS, ZB, -PX, PZ, 'Corredor sudoeste', 'o'], [0, PX, -PZ, XS, -ZB, 'Corredor nordeste', 'l'], [0, PX, ZB, XS, PZ, 'Corredor sudeste', 'l']);
  // tetos: forro nos bracos, laje no anel da praca e na entrada (o vao do atrio fica aberto ate a claraboia)
  [[-XS, -PZ, -PX, -ZB], [-XS, ZB, -PX, PZ], [PX, -PZ, XS, -ZB], [PX, ZB, XS, PZ]].forEach(b => teto(b[0], b[1], b[2], b[3], TETO_L, MT.forro));
  teto(-4, PZ, 4, ZS, TETO_C, MT.laje, 3); // (o anel da praca fica embaixo da laje do 1o andar)

  // paredes de fora (o predio inteiro, 5 andares + platibanda) — por fora, painel de fachada
  const ALT_P = 5 * AND + 1.2;
  parede(true, ZN, -XO, XO, 0, ALT_P, 0.4, MT.concreto, [{ c: -6, w: 1.2, porta: true, trancada: true, id: 'emergN', rotulo: 'saída de emergência (trancada)', saida: true }]);
  parede(false, -XO, ZN, ZS, 0, ALT_P, 0.4, MT.concreto); parede(false, XO, ZN, ZS, 0, ALT_P, 0.4, MT.concreto);
  // frente (sul): o vao da entrada fica para a fachada de vidro
  trecho(true, ZS, -XO, -4, 0, ALT_P, 0.4, MT.concreto); trecho(true, ZS, 4, XO, 0, ALT_P, 0.4, MT.concreto); trecho(true, ZS, -4, 4, 4.6, ALT_P, 0.4, MT.concreto);
  // revestimento por fora
  [[0, ZN - 0.21, 52, Math.PI], [-XO - 0.21, 0, 62, -Math.PI / 2], [XO + 0.21, 0, 62, Math.PI / 2]].forEach(([x, z, w, a]) => { const g = new THREE.PlaneGeometry(w, ALT_P); g.rotateY(a); g.translate(x, ALT_P / 2, z); add(g, MT.fachada, { tile: 6 }); });
  [[-15, 22], [15, 22]].forEach(([x, w]) => { const g = new THREE.PlaneGeometry(w, ALT_P); g.translate(x, ALT_P / 2, ZS + 0.21); add(g, MT.fachada, { tile: 6 }); });
  { const g = new THREE.PlaneGeometry(8, ALT_P - 4.6); g.translate(0, 4.6 + (ALT_P - 4.6) / 2, ZS + 0.21); add(g, MT.fachada, { tile: 6 }); }

  // corredor de servico: paredes de dentro (portas dos fundos das lojas e das salas)
  // a porta dos fundos de cada loja fica sempre a 1,2 m do canto direito de quem olha da loja para o fundo (local lx = W/2 - 1,2):
  // e por ali que passa o vao do estoque, entao a mobilia de todas as lojas deixa esse caminho livre
  const FUNDO = 4.835 - 1.2, FUNDO_NS = 4 - 1.2;
  parede(false, -XS, ZSN, ZSS, 0, TETO_C, 0.2, MT.paredeServ, [
    { c: -26.4, w: 1.0, porta: true, id: 'pManut2' }, { c: -15.75, w: 2.3, h: 2.6 }, { c: -9.665 - FUNDO, w: 1.0, porta: true, id: 'pW1' }, { c: -FUNDO, w: 1.0, porta: true, id: 'pW2' },
    { c: 9.665 - FUNDO, w: 1.0, porta: true, id: 'pW3' }, { c: 15.75, w: 2.3, h: 2.6 }, { c: 26.4, w: 1.0, porta: true, id: 'pDep2' }]);
  parede(false, XS, ZSN, ZSS, 0, TETO_C, 0.2, MT.paredeServ, [
    { c: -15.75, w: 2.3, h: 2.6 }, { c: -9.665 + FUNDO, w: 1.0, porta: true, id: 'pE1' }, { c: FUNDO, w: 1.0, porta: true, id: 'pE2' }, { c: 9.665 + FUNDO, w: 1.0, porta: true, id: 'pE3' },
    { c: 15.75, w: 2.3, h: 2.6 }, { c: 26.4, w: 1.0, porta: true, trancada: true, id: 'pSeg2', rotulo: 'trancada' }]);
  parede(true, ZSN, -XS, XS, 0, TETO_C, 0.2, MT.paredeServ, [{ c: -20.5, w: 1.0, porta: true, id: 'pManut' }, { c: -8 + FUNDO_NS, w: 1.0, porta: true, id: 'pN1' }, { c: FUNDO_NS, w: 1.0, porta: true, id: 'pN2' }, { c: 8 + FUNDO_NS, w: 1.0, porta: true, id: 'pN3' }]);
  parede(true, ZSS, -XS, -4, 0, TETO_C, 0.2, MT.paredeServ, [{ c: -20.5, w: 1.0, porta: true, id: 'pDep' }, { c: -8 - FUNDO_NS, w: 1.0, porta: true, id: 'pS1' }]);
  parede(true, ZSS, 4, XS, 0, TETO_C, 0.2, MT.paredeServ, [{ c: 8 - FUNDO_NS, w: 1.0, porta: true, id: 'pS2' }]);
  // bracos (corredores da praca ao servico) e as salas dos cantos
  parede(true, -PZ, -XS, -PX, 0, TETO_C, 0.2, MT.parede, [{ c: -14.0, w: 1.0, porta: true, id: 'pManut3', madeira: true }]);
  parede(true, -ZB, -XS, -PX, 0, TETO_C, 0.2, MT.parede, [{ c: -14.2, w: 1.0, porta: true, id: 'pW1b', aberta: true }]);
  parede(true, ZB, -XS, -PX, 0, TETO_C, 0.2, MT.parede);
  parede(true, PZ, -XS, -PX, 0, TETO_C, 0.2, MT.parede, [{ c: -14.0, w: 1.0, porta: true, id: 'pDep3', madeira: true }]);
  parede(true, -PZ, PX, XS, 0, TETO_C, 0.2, MT.parede, [{ c: 15.0, w: 1.1, h: 2.3 }, { c: 20.6, w: 1.1, h: 2.3 }]);
  parede(true, -ZB, PX, XS, 0, TETO_C, 0.2, MT.parede, [{ c: 14.2, w: 1.0, porta: true, id: 'pE1b' }]);
  parede(true, ZB, PX, XS, 0, TETO_C, 0.2, MT.parede);
  parede(true, PZ, PX, XS, 0, TETO_C, 0.2, MT.parede, [{ c: 13.3, w: 0.54, base: 1.03, h: 0.4 }, { c: 14.5, w: 1.0, porta: true, id: 'seg', visor: true, rotulo: 'sala de segurança' }]); // (13.3 = o guiche)
  // divisorias entre as lojas
  [-4.83, 4.83].forEach(z => { parede(true, z, -XS, -PX, 0, TETO_C, 0.2, MT.paredeLoja); parede(true, z, PX, XS, 0, TETO_C, 0.2, MT.paredeLoja); });
  [-PX, -4, 4, PX].forEach(x => parede(false, x, ZSN, -PZ, 0, TETO_C, 0.2, MT.paredeLoja));
  [-PX, -4, 4, PX].forEach(x => parede(false, x, PZ, ZSS, 0, TETO_C, 0.2, MT.paredeLoja));
  [-4, 4].forEach(x => parede(false, x, ZSS, ZS, 0, TETO_C, 0.2, MT.paredeServ));
  parede(false, 17.75, ZSN, -PZ, 0, TETO_C, 0.15, MT.ceramica); // banheiros: masculino | feminino

  // ---------- salas dos cantos ----------
  const SALAS = [
    { nome: 'Sala de manutenção', x0: -XS, z0: ZSN, x1: -PX, z1: -PZ, chao: MT.concreto, lado: 'o' },
    { nome: 'Sanitários', x0: PX, z0: ZSN, x1: XS, z1: -PZ, chao: MT.ceramica, lado: 'l' },
    { nome: 'Depósito', x0: -XS, z0: PZ, x1: -PX, z1: ZSS, chao: MT.concreto, lado: 'o' },
    { nome: 'Sala de segurança', x0: PX, z0: PZ, x1: XS, z1: ZSS, chao: MT.carpeteAzul, lado: 'l' }
  ];
  SALAS.forEach(s => { chao(s.x0, s.z0, s.x1, s.z1, 0, s.chao, s.chao === MT.ceramica ? 1.2 : 2.4); teto(s.x0, s.z0, s.x1, s.z1, TETO_L, MT.forro); COMODOS.push([0, s.x0, s.z0, s.x1, s.z1, s.nome, s.lado]); });

  // ---------- LOJAS do terreo ----------
  // frente para a praca. a = angulo do quadro local (frente = +z local). W: largura, D: fundo
  const LOJAS = [
    { id: 'W1', nome: 'Vesta Moda', tipo: 'roupas', x0: -XS, z0: -ZB, x1: -PX, z1: -4.83, a: Math.PI / 2, chao: 'madeiraClara', placa: 0 },
    { id: 'W2', nome: 'Pixel Prime', tipo: 'eletro', x0: -XS, z0: -4.83, x1: -PX, z1: 4.83, a: Math.PI / 2, chao: 'ardosia', placa: 1 },
    { id: 'W3', nome: 'Ótica Lumen', tipo: 'otica', fechada: true, x0: -XS, z0: 4.83, x1: -PX, z1: ZB, a: Math.PI / 2, chao: 'carpeteVinho', placa: 2 },
    { id: 'E1', nome: 'Planeta Brinquedo', tipo: 'brinquedos', x0: PX, z0: -ZB, x1: XS, z1: -4.83, a: -Math.PI / 2, chao: 'ceramica', placa: 3 },
    { id: 'E2', nome: 'Farmácia Bem Viver', tipo: 'farmacia', x0: PX, z0: -4.83, x1: XS, z1: 4.83, a: -Math.PI / 2, chao: 'ceramica', placa: 4 },
    { id: 'E3', nome: 'Passo Firme', tipo: 'calcados', x0: PX, z0: 4.83, x1: XS, z1: ZB, a: -Math.PI / 2, chao: 'madeira', placa: 5 },
    { id: 'N1', nome: 'Livraria Página 9', tipo: 'livraria', x0: -PX, z0: ZSN, x1: -4, z1: -PZ, a: 0, chao: 'carpeteVinho', placa: 6 },
    { id: 'N2', nome: 'Café Aroma', tipo: 'cafe', x0: -4, z0: ZSN, x1: 4, z1: -PZ, a: 0, chao: 'madeira', placa: 7 },
    { id: 'N3', nome: 'Joalheria Aurum', tipo: 'joias', fechada: true, x0: 4, z0: ZSN, x1: PX, z1: -PZ, a: 0, chao: 'ardosia', placa: 8 },
    { id: 'S1', nome: 'Esporte Total', tipo: 'esporte', x0: -PX, z0: PZ, x1: -4, z1: ZSS, a: Math.PI, chao: 'ardosia', placa: 9, meia: true },
    { id: 'S2', nome: 'ALUGA-SE', tipo: 'vazia', x0: 4, z0: PZ, x1: PX, z1: ZSS, a: Math.PI, chao: 'concreto', placa: 10 }
  ];
  // quadro local de uma sala (rotacao em multiplos de 90 graus: caixas de colisao continuam alinhadas)
  function quadro(cx, cz, a) {
    const c = Math.round(Math.cos(a)), s = Math.round(Math.sin(a));
    const P = (lx, lz) => [cx + lx * c + lz * s, cz - lx * s + lz * c];
    return { a, P, geo: g => { g.rotateY(a); g.translate(cx, 0, cz); return g; }, box: (lx0, lz0, lx1, lz1) => { const [ax, az] = P(lx0, lz0), [bx, bz] = P(lx1, lz1); return [Math.min(ax, bx), Math.min(az, bz), Math.max(ax, bx), Math.max(az, bz)]; } };
  }
  // contexto de mobilia para uma sala
  function kit(fr, nome) {
    return {
      fr, R: RV, M: MV, nome, telas,
      add: (g, m, o) => add(g, m, Object.assign({ sombra: true }, o || {})),
      col: (lx0, lz0, lx1, lz1, y0, y1) => { const b = fr.box(lx0, lz0, lx1, lz1); return colisor(b[0], b[1], b[2], b[3], y0, y1); },
      spot: (n, lx, y, lz) => { const [x, z] = fr.P(lx, lz); spots[n] = { nome: n, x, y, z }; },
      esc: o => { const [x, z] = fr.P(o.l[0], o.l[1]), [cx2, cz2] = fr.P(o.cam[0], o.cam[2]); const e = { id: esconderijos.length, tipo: o.tipo, entrada: new THREE.Vector3(x, 0, z), saida: new THREE.Vector3(x, 0, z), cam: new THREE.Vector3(cx2, o.cam[1], cz2), yaw: o.olhar + fr.a + Math.PI, rotulo: o.rotulo, ocupado: null }; esconderijos.push(e); return e; }
    };
  }
  // letreiros: um atlas so com todos os nomes (um material para todas as placas)
  const NOMES_PLACA = ['Vesta Moda', 'Pixel Prime', 'Ótica Lumen', 'Planeta Brinquedo', 'Farmácia Bem Viver', 'Passo Firme', 'Livraria Página 9', 'Café Aroma', 'Joalheria Aurum', 'Esporte Total', 'ALUGA-SE',
    'Mundo Kids', 'Casa & Decor', 'Perfumaria Brisa', 'TecnoCell', 'Lojas Mirante', 'Bella Bolsas', 'Surf Point', 'Doce Mania', 'Studio Fit', 'Relojoaria Tempo', 'Papelaria Traço', 'Games Zone', 'Lírio Lingerie', 'Pet Amigo',
    'Cine Solar', 'Burger Rex', 'Pastelaria Kim', 'Sushi Kaze', 'Sanitários', 'Brinquedoteca', 'Tabacaria Fumo'];
  const ESTILO = [['#1a1a1c', '#e8e2d4', 'bold 84px Georgia, serif'], ['#0c2a4a', '#7fd0ff', 'bold 86px Arial, sans-serif'], ['#2a2a2a', '#e8c46a', 'italic 80px Georgia, serif'], ['#c0281e', '#ffe14a', 'bold 80px Impact, sans-serif'], ['#1f6a3a', '#ffffff', 'bold 74px Arial, sans-serif'], ['#3a2418', '#e8c8a0', 'bold 84px Georgia, serif'], ['#20302a', '#f2efe4', 'italic bold 76px Georgia, serif'], ['#4a2a18', '#f0d0a0', 'italic 84px Georgia, serif'], ['#0a0a0a', '#d4b060', 'bold 76px Georgia, serif'], ['#0a3a7a', '#ffffff', 'bold italic 80px Arial, sans-serif'], ['#d8d4c8', '#b01818', 'bold 90px Impact, sans-serif']];
  MT.placas = S({ map: (() => { const t = J.textura(MOB ? 512 : 1024, MOB ? 1024 : 2048, (g, w, h) => {
    const cw = w / 2, ch = h / 16, U = T2.util;
    NOMES_PLACA.forEach((n, k) => {
      const [fundo, cor, fonte] = ESTILO[k % ESTILO.length], x = (k % 2) * cw, y = Math.floor(k / 2) * ch; g.fillStyle = fundo; g.fillRect(x, y, cw, ch);
      let fs = Math.round(parseInt(fonte.match(/(\d+)px/)[1]) * cw / 1024 * 1.25); const fonteDe = s => fonte.replace(/\d+px/, s + 'px');
      g.fillStyle = cor; g.font = fonteDe(fs); g.textAlign = 'center'; g.textBaseline = 'middle';
      while (g.measureText(n).width > cw * 0.9 && fs > 10) { fs -= 2; g.font = fonteDe(fs); }
      g.fillText(n, x + cw / 2, y + ch / 2 + 2);
      for (let i = 0; i < 6; i++) U.mancha(g, x + RV() * cw, y + RV() * ch, 10 + RV() * 40, 'rgba(0,0,0,.3)');
    });
    U.escorridos(g, w, h, 40, 'rgba(15,12,8,.3)'); U.grao(g, w, h, 12);
  }); return t; })(), roughness: 0.6, emissive: 0xffffff, emissiveIntensity: 0, emissiveMap: null });
  MT.placas.emissiveMap = MT.placas.map;
  function letreiro(k, x, y, z, w, h, nx, nz) { // placa k do atlas num painel virado para (nx, nz)
    const g = new THREE.PlaneGeometry(w, h); const u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) / 16, v0 = v1 - 1 / 16, uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.5, v0 + uv.getY(i) / 16);
    g.rotateY(Math.atan2(nx, nz)); g.translate(x, y, z); add(g, MT.placas);
  }
  // pichacoes (recados de quem passou por aqui)
  const PICHOS = ['NÃO FALE', 'ELE IMITA', 'NÃO É SEU AMIGO', 'SILÊNCIO', 'ELE OUVE'], mPicho = PICHOS.map(t => new THREE.MeshBasicMaterial({ map: TX.picho(t), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, opacity: 0.9 }));
  function picho(k, x, y, z, w, nx, nz) { const g = new THREE.PlaneGeometry(w, w / 2); g.rotateY(Math.atan2(nx, nz)); g.translate(x + nx * 0.02, y, z + nz * 0.02); add(g, mPicho[k % mPicho.length]); }

  // frente de loja (no quadro local: a vitrine fica em lz = D/2)
  function frenteLoja(L, fr, W, D) {
    const f = D / 2, add2 = (g, m, o) => add(fr.geo(g), m, o), cxL = (w, h, d, lx, y, lz, m, o) => add2(GE.caixa(w, h, d, lx, y, lz), m, o);
    const colL = (lx0, lz0, lx1, lz1, y0, y1) => { const b = fr.box(lx0, lz0, lx1, lz1); colisor(b[0], b[1], b[2], b[3], y0, y1); };
    // pilares de canto e a testeira (faixa de cima com o letreiro)
    [-1, 1].forEach(s => { cxL(0.4, TETO_C, 0.5, s * (W / 2 - 0.2), 0, f - 0.05, MT.granito, { sombra: true }); colL(s * (W / 2 - 0.2) - 0.2, f - 0.3, s * (W / 2 - 0.2) + 0.2, f + 0.2, 0, TETO_C); });
    cxL(W, TETO_C - TETO_L, 0.35, 0, TETO_L, f - 0.05, MT.preto);
    { const g = new THREE.PlaneGeometry(W * 0.78, 0.68); const k = L.placa; const u0 = (k % 2) * 0.5, v1 = 1 - Math.floor(k / 2) / 16, v0 = v1 - 1 / 16, uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, u0 + uv.getX(i) * 0.5, v0 + uv.getY(i) / 16); g.translate(0, TETO_L + 0.48, f + 0.13); add2(g, MT.placas); }
    const ent = L.fechada ? 0 : 1.6; // meia-largura da entrada
    if (L.fechada) { // grade abaixada, com cadeado e pichacao
      cxL(W - 0.8, TETO_L, 0.06, 0, 0, f, MT.grade, { tile: 2, sombra: true }); cxL(W - 0.8, 0.08, 0.1, 0, 0, f + 0.02, MT.aco); cxL(0.12, 0.14, 0.06, 0.3, 0.12, f + 0.07, MV.cromo);
      colL(-W / 2 + 0.4, f - 0.08, W / 2 - 0.4, f + 0.08, 0, TETO_L);
      return;
    }
    // vitrines dos lados da entrada: base de granito, vidro (alguns quebrados) e caixilho
    [-1, 1].forEach(s => {
      const a0 = s < 0 ? -W / 2 + 0.4 : ent, a1 = s < 0 ? -ent : W / 2 - 0.4, w = a1 - a0, c = (a0 + a1) / 2;
      cxL(w, 0.4, 0.3, c, 0, f - 0.05, MT.granito); colL(a0, f - 0.2, a1, f + 0.1, 0, TETO_L);
      const quebrado = RV() < 0.35;
      if (!quebrado) { const g = new THREE.PlaneGeometry(w, TETO_L - 0.45); g.translate(c, 0.4 + (TETO_L - 0.45) / 2, f); add2(g, MT.vidro); }
      else for (let k = 0; k < 7; k++) { const g = new THREE.PlaneGeometry(0.1 + RV() * 0.2, 0.1 + RV() * 0.3); g.rotateX(-Math.PI / 2); g.rotateY(RV() * 6); g.translate(c + (RV() - 0.5) * w, 0.012, f + 0.2 + RV() * 1.2); add2(g, MT.vidro); vidrosChao.push(fr.P(c + (RV() - 0.5) * w * 0.6, f + 0.6)); }
      [a0, a1].forEach(x => cxL(0.06, TETO_L - 0.4, 0.08, x, 0.4, f, MT.aluminio)); cxL(w, 0.06, 0.08, c, TETO_L - 0.06, f, MT.aluminio);
    });
    // grade enrolada la em cima (ou meio abaixada)
    if (L.meia) { cxL(ent * 2, TETO_L - 2.3, 0.06, 0, 2.3, f, MT.grade, { tile: 2 }); cxL(ent * 2, 0.08, 0.1, 0, 2.3, f + 0.02, MT.aco); }
  }
  const vidrosChao = []; // cacos (fazem barulho quando pisa: igual as tabuas da casa)
  for (const L of LOJAS) {
    const cx = (L.x0 + L.x1) / 2, cz = (L.z0 + L.z1) / 2, vert = Math.abs(Math.sin(L.a)) > 0.5, W = vert ? L.z1 - L.z0 : L.x1 - L.x0, D = vert ? L.x1 - L.x0 : L.z1 - L.z0;
    const fr = quadro(cx, cz, L.a); L.fr = fr; L.W = W; L.D = D;
    chao(L.x0, L.z0, L.x1, L.z1, 0.002, MT[L.chao] || MT.madeira, L.chao === 'ceramica' ? 1.2 : 2.4); teto(L.x0, L.z0, L.x1, L.z1, TETO_L, MT.forro);
    COMODOS.push([0, L.x0, L.z0, L.x1, L.z1, L.nome === 'ALUGA-SE' ? 'Loja vazia' : L.nome, vert ? (L.a > 0 ? 'o' : 'l') : (cx < 0 ? 'o' : 'l')]);
    frenteLoja(L, fr, W, D);
    if (L.fechada) { const [px, pz] = fr.P(0, D / 2 + 0.1); picho(Math.floor(RV() * 5), px, 1.7, pz, 2.6, Math.sin(L.a), Math.cos(L.a)); }
    // estoque no fundo: divisoria com um vao (sem porta) e a porta dos fundos fica na parede do corredor de servico
    const zE = -D / 2 + 2.6, vao = W / 2 - 1.2;
    { const b1 = fr.box(-W / 2, zE - 0.08, vao - 0.55, zE + 0.08), b2 = fr.box(vao + 0.55, zE - 0.08, W / 2, zE + 0.08); [b1, b2].forEach(b => { const w = b[2] - b[0], d = b[3] - b[1]; if (w > 0.02 && d > 0.02) { add(GE.caixa(w, TETO_L, d, (b[0] + b[2]) / 2, 0, (b[1] + b[3]) / 2), MT.paredeLoja, { tile: 3, sombra: true }); colisor(b[0], b[1], b[2], b[3], 0, TETO_L); } }); }
    const K = kit(fr, L.id);
    const f = T2.mobiliar[L.tipo] || T2.mobiliar.vazia; f(K, W, D, zE);
    T2.mobiliar.estoque(K, W, zE, -D / 2);
  }

  // ---------- salas dos cantos: mobilia ----------
  const MOV = T2.moveis;
  { // manutencao (noroeste): bancada, prateleiras de ferramentas, armario e quadro eletrico (um dos lugares do painel)
    const fr = quadro(-17.75, -22.75, 0), K = kit(fr, 'manut');
    MOV.bancada(K, 2.5, -5.3, 0, 'manut_banc'); MOV.estante(K, 5.4, -2.5, 3.0, 2.2, 0.5, -Math.PI / 2, 'ferramenta', 'manut_est'); MOV.estante(K, 5.4, 1.5, 2.6, 2.2, 0.5, -Math.PI / 2, 'caixa');
    MOV.armarioAco(K, -5.3, 2.0, Math.PI / 2, 'no armário de ferramentas'); MOV.palete(K, -1.0, 1.0, 0.3, 'manut_pal'); MOV.pilhaCaixas(K, 1.2, -1.5, 3);
  }
  { // banheiros (nordeste): cabines nos fundos, pias na parede da entrada (ao lado da porta)
    const KM = kit(quadro(15.0, -22.75, 0), 'banhoM'); MOV.cabines(KM, -2.6, -4.6, 4);
    const KF = kit(quadro(20.6, -22.75, 0), 'banhoF'); MOV.cabines(KF, -2.2, -4.6, 4);
    MOV.pias(kit(quadro(15.0, -17.5, Math.PI), 'piaM'), 1.7, -0.1, 2, 0); MOV.pias(kit(quadro(20.6, -17.5, Math.PI), 'piaF'), -1.7, -0.1, 2, 0);
    // placas das portas
    [[15.0, 'Masculino'], [20.6, 'Feminino']].forEach(([x, t]) => { const g = new THREE.PlaneGeometry(0.42, 0.52); g.translate(x + 0.85, 1.6, -PZ + 0.115); add(g, S({ map: TX.cartaz(t === 'Masculino' ? 'H' : 'M', t.toUpperCase(), '#1f3e66', '#e8eef4'), roughness: 0.6 })); });
  }
  { // deposito (sudoeste): paletes, caixas e prateleiras
    const fr = quadro(-17.75, 22.75, Math.PI), K = kit(fr, 'dep');
    [[-3, -2], [0, -2.5], [3, -2], [-3, 1], [2.5, 1.5]].forEach(([x, z], k) => MOV.palete(K, x, z, RV() * 0.4, 'dep_pal' + k));
    MOV.estante(K, -5.3, 3.5, 3.0, 2.4, 0.5, Math.PI / 2, 'caixa', 'dep_est'); MOV.carrinho(K, 1.0, 3.8, 0.4, true);
  }
  { // sala de seguranca (sudeste): mesa com 6 monitores, armarios, a portinhola na porta
    const fr = quadro(17.75, 22.75, Math.PI), K = kit(fr, 'seg');
    MOV.mesaMonitores(K, 0.5, 2.8, Math.PI, telas); MOV.armarioAco(K, -5.2, -2.5, Math.PI / 2, 'no armário da segurança'); MOV.armarioAco(K, -5.2, -1.7, Math.PI / 2, 'no armário da segurança');
    MOV.estante(K, 5.3, -2.0, 3.0, 2.0, 0.45, -Math.PI / 2, 'caixa', 'seg_est'); MOV.bancada(K, 3.0, -5.3, 0, 'seg_banc');
  }
  // GUICHE da sala de seguranca (a portinhola de passar objetos, na parede do corredor sudeste, ao lado da porta)
  const GX = 13.3;
  [PZ - 0.11, PZ + 0.11].forEach((z, k) => {
    add(GE.caixa(0.66, 0.06, 0.05, GX, 0.97, z), MT.aluminio); add(GE.caixa(0.66, 0.06, 0.05, GX, 1.43, z), MT.aluminio); [-0.3, 0.3].forEach(o => add(GE.caixa(0.06, 0.52, 0.05, GX + o, 0.97, z), MT.aluminio));
    if (k) { const v = new THREE.PlaneGeometry(0.54, 0.4); v.translate(GX, 1.23, PZ); add(v, MT.vidro); } // vidro de verdade: da para ver o Davi la dentro
  });
  add(GE.caixa(0.5, 0.03, 0.34, GX, 0.97, PZ - 0.26), MT.aco); // bandeja de aco para fora (onde se deixa a chave)
  // chave de comando B (dentro da sala, na parede do lado da mesa)
  const posChaveB = new THREE.Vector3(12.45, 1.1, 19.2);
  add(GE.caixa(0.1, 0.34, 0.24, 12.15, 0.93, 19.2), MT.aco); const luzChaveB = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), MV.luzVerm); luzChaveB.rotation.z = Math.PI / 2; luzChaveB.position.set(12.21, 1.2, 19.2); grupo.add(luzChaveB);
  { const g = new THREE.PlaneGeometry(0.4, 0.5); g.rotateY(Math.PI / 2); g.translate(12.115, 1.62, 19.2); add(g, S({ map: TX.cartaz('B', 'ESCADA ROLANTE', '#d8b418', '#1a1a1a'), roughness: 0.7 })); }
  { const g = new THREE.PlaneGeometry(0.4, 0.5); g.rotateY(-Math.PI / 2); g.translate(-1.9, 1.55, ESC.zBaixo + 1.0); add(g, S({ map: TX.cartaz('A', 'ESCADA ROLANTE', '#d8b418', '#1a1a1a'), roughness: 0.7 })); }

  // ---------- PRACA: atrio, colunas, quiosques, canteiros, bancos, balcao de informacoes, mapa ----------
  // colunas redondas em volta do vao (sobem ate o telhado)
  const COLUNAS = [];
  [-VZ - 0.35, -7.4, -PT - 0.35, PT + 0.35, 7.4, VZ + 0.35].forEach(z => [-VX - 0.35, VX + 0.35].forEach(x => COLUNAS.push([x, z])));
  [-3.5, 3.5].forEach(x => [-VZ - 0.35, VZ + 0.35].forEach(z => COLUNAS.push([x, z])));
  COLUNAS.forEach(([x, z]) => { add(GE.cil(0.36, 0.36, 5 * AND, x, 0, z, 20), MT.aco, { sombra: true }); add(GE.cil(0.44, 0.44, 0.12, x, 0, z, 20), MT.granito); colisor(x - 0.36, z - 0.36, x + 0.36, z + 0.36, 0, 5 * AND); });
  // quiosques (balcao em volta, telhadinho) — atras do balcao da para se esconder
  // quiosque: balcao em U (frente e lados) com a passagem do funcionario atras; atras do balcao da frente da para se esconder
  const quiosque = (x, z, nome, k) => {
    const fr = quadro(x, z, 0), K = kit(fr, nome);
    MOV.balcao(K, 0, 0.95, 2.4, 0, nome + '_b', 'atrás do quiosque'); MOV.balcao(K, -1.05, 0.0, 1.6, Math.PI / 2, null, null); MOV.balcao(K, 1.05, 0.0, 1.6, -Math.PI / 2, null, null);
    [-1, 1].forEach(s => { T2.pecas.cx(K, 0.62, 1.0, 0.65, s * 1.06, 0, -0.98, MV.mdfPreto); K.col(s * 1.06 - 0.31, -1.3, s * 1.06 + 0.31, -0.65, 0, 1.0); }); // a passagem fica no meio, atras
    [[-1.3, -1.25], [1.3, -1.25], [-1.3, 1.25], [1.3, 1.25]].forEach(([a, b]) => add(fr.geo(GE.cil(0.035, 0.035, 2.6, a, 0, b, 8)), MT.aco));
    add(fr.geo(GE.caixa(2.9, 0.25, 2.9, 0, 2.6, 0)), MT.preto, { sombra: true });
    add(fr.geo(GE.caixa(2.0, 0.7, 0.06, 0, 1.8, -1.25)), MV.mdf); // cardapio pendurado la atras (alto: passa por baixo)
    letreiro(k, x, 2.73, z + 1.47, 2.4, 0.3, 0, 1);
  };
  quiosque(-4.2, -6.8, 'quiosque1', 13); quiosque(4.2, -6.8, 'quiosque2', 18);
  // canteiros com plantas mortas e bancos no anel da praca
  const canteiro = (x, z, w, d) => {
    add(GE.caixa(w, 0.55, d, x, 0, z), MT.granito, { sombra: true }); add(GE.chao(x - w / 2 + 0.08, z - d / 2 + 0.08, x + w / 2 - 0.08, z + d / 2 - 0.08, 0.5), MT.concreto, { tile: 2 }); colisor(x - w / 2, z - d / 2, x + w / 2, z + d / 2, 0, 0.55);
    for (let k = 0; k < 5; k++) { const px = x + (RV() - 0.5) * (w - 0.5), pz = z + (RV() - 0.5) * (d - 0.5), h = 0.6 + RV() * 1.2; add(GE.cil(0.015, 0.03, h, px, 0.5, pz, 5), MV.papelaoEsc); for (let f = 0; f < 4; f++) { const g = new THREE.PlaneGeometry(0.35, 0.12); g.rotateY(RV() * 6); g.rotateZ(0.3 + RV() * 0.6); g.translate(px, 0.5 + h * (0.5 + RV() * 0.5), pz); add(g, MV.papelao); } }
    spots['cant' + Object.keys(spots).length] = { nome: 'cant', x: x + w / 2 - 0.2, y: 0.55, z };
  };
  canteiro(-9.6, -8.5, 1.4, 3.6); canteiro(9.6, -8.5, 1.4, 3.6); canteiro(-9.6, 8.5, 1.4, 3.6); canteiro(9.6, 8.5, 1.4, 3.6);
  const banco = (x, z, ry) => { const fr = quadro(x, z, ry); add(fr.geo(GE.caixa(1.8, 0.08, 0.5, 0, 0.42, 0)), MV.madeira, { sombra: true }); add(fr.geo(GE.caixa(1.8, 0.5, 0.06, 0, 0.5, -0.24)), MV.madeira); [-0.75, 0.75].forEach(a => add(fr.geo(GE.caixa(0.08, 0.42, 0.45, a, 0, 0)), MT.aco)); const b = fr.box(-0.9, -0.27, 0.9, 0.25); colisor(b[0], b[1], b[2], b[3], 0, 0.9); };
  banco(-9.6, -2.5, Math.PI / 2); banco(9.6, 2.5, -Math.PI / 2); banco(-9.6, 3.0, Math.PI / 2); banco(9.6, -3.0, -Math.PI / 2); banco(-3.5, -14.8, 0); banco(3.5, -14.8, 0);
  // balcao de informacoes perto da entrada
  { const fr = quadro(-7.5, 14.3, Math.PI), K = kit(fr, 'info'); MOV.balcao(K, 0, 0, 3.0, 0, 'info_b', 'atrás do balcão de informações', MT.granito);
    const g = new THREE.PlaneGeometry(0.62, 0.78); g.rotateY(Math.PI); g.translate(-7.5, 2.4, 13.9); add(g, S({ map: TX.cartaz('i', 'INFORMAÇÕES', '#20302a', '#f2efe4'), roughness: 0.6 }));
    add(GE.caixa(0.02, 1.2, 0.02, -7.5, 2.79, 13.92), MT.aco); }
  // mapa do shopping ("voce esta aqui")
  const PLANTA = [
    ...LOJAS.map(L => ({ x0: L.x0, z0: L.z0, x1: L.x1, z1: L.z1, cor: L.fechada ? '#9a9488' : '#d8c8a0', rotulo: L.nome.replace(' ', '\n') })),
    ...SALAS.map(s => ({ x0: s.x0, z0: s.z0, x1: s.x1, z1: s.z1, cor: '#b8b0a0', rotulo: s.nome.replace(' de ', '\nde ') })),
    { x0: -PX, z0: -PZ, x1: PX, z1: PZ, cor: '#efe9dc', rotulo: 'Praça\ncentral' }, { x0: -1.75, z0: 2.5, x1: 1.75, z1: 12.36, cor: '#6a7a8a', rotulo: '' }
  ];
  const mMapa = S({ map: TX.mapa(PLANTA), roughness: 0.5 });
  [[3.2, 15.6, 0]].forEach(([x, z, ry]) => { const fr = quadro(x, z, ry); add(fr.geo(GE.caixa(1.3, 2.0, 0.12, 0, 0.3, 0)), MT.preto, { sombra: true }); const g = new THREE.PlaneGeometry(1.1, 1.38); g.translate(0, 1.4, 0.065); add(fr.geo(g), mMapa); const b = fr.box(-0.65, -0.1, 0.65, 0.1); colisor(b[0], b[1], b[2], b[3], 0, 2.3); });
  // lixeiras, cadeiras caidas, carrinhos e uma barricada de mesas (alguem tentou se trancar aqui)
  [[-11.2, -12.5], [11.2, 12.5], [-6, 16.2], [6.5, -16.3]].forEach(([x, z]) => { add(GE.cil(0.25, 0.22, 0.85, x, 0, z, 14), MT.aco, { sombra: true }); colisor(x - 0.26, z - 0.26, x + 0.26, z + 0.26, 0, 0.85); });
  { const fr = quadro(0, 0, 0), K = kit(fr, 'praca'); MOV.carrinho(K, -5.5, 9.5, 0.6, false); MOV.carrinho(K, 6.2, 3.5, 2.1, true); MOV.mesaCafe(K, -2.6, -11.2, 'praca_m1'); MOV.mesaCafe(K, 9.8, 14.6, 'praca_m2'); }
  { const fr = quadro(-9.2, -15.4, 0.0), K = kit(fr, 'barric'); for (let k = 0; k < 4; k++) T2.pecas.cx(K, 1.2, 0.05, 0.7, (k - 1.5) * 0.4, 0.75 + k * 0.08, 0, MV.madeira, { ry: RV() - 0.5, rz: (RV() - 0.5) * 0.5 }); MOV.pilhaCaixas(K, 1.0, 0.4, 2, 'barric_cx'); K.col(-1.0, -0.5, 0.6, 0.5, 0, 1.0); }

  // ---------- ENTRADA: fachada de vidro (a porta que e arrombada na abertura), vestibulo e porta de dentro ----------
  const ZV = 27; // portas de vidro de dentro
  const vidroFrente = [], ZF = ZS;
  // caixilhos e vidros da frente: 4 folhas; as duas do meio sao a porta (acorrentada)
  const folhas = [];
  [-3, -1, 1, 3].forEach((x, k) => {
    if (k === 2) add(GE.caixa(0.08, 1.9, 0.12, 0, 2.6, ZF), MT.aluminio); else add(GE.caixa(0.08, 4.5, 0.12, x - 1, 0, ZF), MT.aluminio); // (no meio da porta dupla nao tem poste)
    add(GE.caixa(2.0, 0.1, 0.12, x, 4.45, ZF), MT.aluminio); add(GE.caixa(2.0, 0.08, 0.14, x, 0, ZF), MT.aluminio);
    if (k === 1 || k === 2) { // folhas da porta: viram um objeto que quebra
      const pv = new THREE.Group(); pv.position.set(x + (k === 1 ? -1 : 1) * 0.98, 0, ZF); grupo.add(pv);
      const vid = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), MT.vidro); vid.position.set((k === 1 ? 1 : -1) * 0.95, 1.3, 0); pv.add(vid);
      const mold = new THREE.Mesh(J.juntarCaixas([[1.96, 0.08, 0.1, (k === 1 ? 1 : -1) * 0.98, 0.04, 0], [1.96, 0.08, 0.1, (k === 1 ? 1 : -1) * 0.98, 2.56, 0], [0.08, 2.6, 0.1, (k === 1 ? 1.92 : -1.92), 1.3, 0], [0.06, 0.5, 0.08, (k === 1 ? 1.75 : -1.75), 1.1, 0.06]]), MT.aluminio); pv.add(mold);
      folhas.push({ pv, vid, lado: k === 1 ? -1 : 1 });
      const g = new THREE.PlaneGeometry(1.9, 1.8); g.translate(x, 3.5, ZF); add(g, MT.vidro); // bandeira de cima
    } else { const g = new THREE.PlaneGeometry(1.9, 4.3); g.translate(x, 2.2, ZF); add(g, MT.vidro); colisor(x - 1, ZF - 0.1, x + 1, ZF + 0.1, 0, 4.6); }
  });
  add(GE.caixa(0.08, 4.5, 0.12, 4, 0, ZF), MT.aluminio); add(GE.caixa(4.0, 0.08, 0.12, 0, 2.6, ZF), MT.aluminio); // travessa em cima da porta
  // corrente com cadeado nas macanetas (some quando a porta e arrombada)
  const corrente = new THREE.Group(); { const elo = new THREE.TorusGeometry(0.035, 0.008, 5, 10); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(elo, MV.cromo); m.position.set(-0.32 + i * 0.08, 1.1 + Math.sin(i / 8 * Math.PI) * -0.08, ZF + 0.09); m.rotation.y = i % 2 ? Math.PI / 2 : 0; corrente.add(m); } const cad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.04), S({ color: 0x8a7a40, metalness: 0.8, roughness: 0.4 })); cad.position.set(0, 0.98, ZF + 0.1); corrente.add(cad); grupo.add(corrente); }
  const colPortaFrente = colisor(-2, ZF - 0.12, 2, ZF + 0.12, 0, 4.6); colPortaFrente.dinamico = true; // (a grade de caminhos ignora: quem bloqueia e o bloqueio())
  const portaFrente = {
    folhas, corrente, quebrada: false, pos: new THREE.Vector3(0, 1.2, ZF),
    // a porta de vidro estoura (cacos no chao) e as folhas se abrem para dentro
    quebrar() {
      if (this.quebrada) return; this.quebrada = true; corrente.visible = false; colPortaFrente.y1 = -1;
      folhas.forEach(f => { f.vid.visible = false; f.alvo = f.lado * -1.45; });
      for (let k = 0; k < 40; k++) { const g = new THREE.PlaneGeometry(0.06 + Math.random() * 0.16, 0.06 + Math.random() * 0.2); g.rotateX(-Math.PI / 2); g.rotateY(Math.random() * 6); g.translate((Math.random() - 0.5) * 3.4, 0.012, ZF - 0.5 - Math.random() * 2.5); const m = new THREE.Mesh(g, MT.vidro); grupo.add(m); }
      vidrosChao.push([0, ZF - 1.2], [-1, ZF - 2], [1, ZF - 2]); tabuas.push({ x: 0, y: 0, z: ZF - 1.4 }, { x: -1.1, y: 0, z: ZF - 2.2 }, { x: 1.1, y: 0, z: ZF - 2.2 });
    },
    atualizar(dt) { folhas.forEach(f => { if (f.alvo === undefined) return; const a = f.pv.rotation.y; f.pv.rotation.y += (f.alvo - a) * Math.min(1, dt * 7); }); }
  };
  dinamicos.push({ atualizar: (t, dt) => portaFrente.atualizar(dt) });
  // porta de vidro de dentro (uma folha quebrada, a outra aberta)
  [-2, 2].forEach(x => { add(GE.caixa(0.08, 3.0, 0.1, x * 2 - Math.sign(x) * 0.04, 0, ZV), MT.aluminio); });
  add(GE.caixa(8, 0.12, 0.12, 0, 3.0, ZV), MT.aluminio); { const g = new THREE.PlaneGeometry(8, TETO_C - 3.12); g.translate(0, 3.12 + (TETO_C - 3.12) / 2, ZV); add(g, MT.vidro); }
  [[-3, 1.9], [3, 1.9]].forEach(([x, w]) => { const g = new THREE.PlaneGeometry(w, 2.9); g.translate(x, 1.45, ZV); add(g, MT.vidro); colisor(x - w / 2, ZV - 0.08, x + w / 2, ZV + 0.08, 0, 3.0); });
  // tapete e cartazes na entrada
  add(GE.chao(-1.6, ZV + 0.4, 1.6, ZF - 0.4, 0.008), MT.carpeteVinho, { tile: 1 });
  { const mc = S({ map: TX.cartaz('FECHADO', 'POR TEMPO INDETERMINADO', '#e8e2d0', '#a01818'), roughness: 0.8 }); const g = new THREE.PlaneGeometry(0.6, 0.75); g.translate(2.9, 1.5, ZF - 0.07); g.rotateY(0); add(g, mc); }
  // marquise e letreiro da fachada
  add(GE.caixa(14, 0.45, 5, 0, 4.6, ZS + 2.5), MT.concreto, { tile: 4, sombra: true }); [-6.5, 6.5].forEach(x => { add(GE.cil(0.22, 0.22, 4.6, x, 0, ZS + 4.6, 14), MT.aco); colisor(x - 0.23, ZS + 4.37, x + 0.23, ZS + 4.83, 0, 4.6); });
  { // fachada de vidro em cima da entrada + letreiro "SOLAR DAS ACÁCIAS"
    const g = new THREE.PlaneGeometry(14, 14); g.translate(0, 12.5, ZS + 0.25); add(g, S({ color: 0x0c1218, roughness: 0.1, metalness: 0.8 }));
    for (let k = -7; k <= 7; k += 2) add(GE.caixa(0.12, 14, 0.15, k, 5.5, ZS + 0.3), MT.aluminio); for (let y = 5.5; y <= 19.5; y += 3.5) add(GE.caixa(14, 0.12, 0.15, 0, y, ZS + 0.3), MT.aluminio);
    const ml = S({ map: J.textura(1024, 256, (gg, w, h) => { gg.clearRect(0, 0, w, h); gg.fillStyle = '#d8d2c0'; gg.font = 'bold 120px Georgia, serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('SOLAR DAS ACÁC  AS', w / 2, h * 0.62); gg.font = 'bold 54px Arial, sans-serif'; gg.fillText('S H O P P I N G', w / 2, h * 0.16); T2.util.escorridos(gg, w, h, 30, 'rgba(20,15,10,.45)'); }), transparent: true, alphaTest: 0.3, roughness: 0.6, emissive: 0xffd8a0, emissiveIntensity: 0 });
    ml.emissiveMap = ml.map; MT.letreiroFrente = ml;
    const gl = new THREE.PlaneGeometry(20, 5); gl.translate(0, 22.5, ZS + 0.45); add(gl, ml);
    const li = new THREE.Mesh(new THREE.BoxGeometry(0.15, 1.1, 0.1), S({ color: 0xd8d2c0, roughness: 0.6 })); li.position.set(3.75, 21.6, ZS + 0.5); li.rotation.z = 0.5; grupo.add(li); // o "I" caido, pendurado
  }

  // ==================== ATRIO: lajes dos andares de cima, pontes, guarda-corpos, fachadas fechadas ====================
  for (let c = 1; c <= 4; c++) {
    const y = yDe(c);
    // varanda em volta do vao + ponte no meio
    [[-PX, -PZ, PX, -VZ], [-PX, VZ, PX, PZ], [-PX, -VZ, -VX, VZ], [VX, -VZ, PX, VZ], [-VX, -PT, VX, PT]].forEach(b => laje(b[0], b[1], b[2], b[3], y));
    // bordas da laje viradas para o vao
    borda(true, -VZ, -VX, VX, y); borda(true, VZ, -VX, VX, y); borda(false, -VX, -VZ, -PT, y); borda(false, -VX, PT, VZ, y); borda(false, VX, -VZ, -PT, y); borda(false, VX, PT, VZ, y);
    borda(true, -PT, -VX, VX, y); borda(true, PT, -VX, VX, y);
    // guarda-corpo de vidro com corrimao de aco (falha onde as escadas rolantes chegam)
    const gc = (horiz, fixo, a, b) => {
      if (b - a < 0.05) return; const g = horiz ? new THREE.PlaneGeometry(b - a, 1.0) : new THREE.PlaneGeometry(b - a, 1.0); if (!horiz) g.rotateY(Math.PI / 2); g.translate(horiz ? (a + b) / 2 : fixo, y + 0.55, horiz ? fixo : (a + b) / 2); add(g, MT.vidro);
      add(horiz ? GE.caixa(b - a, 0.06, 0.08, (a + b) / 2, y + 1.06, fixo) : GE.caixa(0.08, 0.06, b - a, fixo, y + 1.06, (a + b) / 2), MT.aco);
      add(horiz ? GE.caixa(b - a, 0.05, 0.05, (a + b) / 2, y + 0.04, fixo) : GE.caixa(0.05, 0.05, b - a, fixo, y + 0.04, (a + b) / 2), MT.aco);
      for (let t = a; t <= b + 0.01; t += 1.5) add(GE.caixa(0.04, 1.08, 0.04, horiz ? Math.min(t, b) : fixo, y, horiz ? fixo : Math.min(t, b)), MT.aco);
      if (c === 1) { if (horiz) colisor(a, fixo - 0.06, b, fixo + 0.06, y, y + 1.12); else colisor(fixo - 0.06, a, fixo + 0.06, b, y, y + 1.12); }
    };
    // falhas no guarda-corpo onde as escadas rolantes encostam: na ponte (saida/chegada) e na varanda (chegada de quem sobe)
    const comFenda = (fixo, fenda) => { if (fenda) { gc(true, fixo, -VX, -1.85); gc(true, fixo, 1.85, VX); } else gc(true, fixo, -VX, VX); };
    comFenda(-VZ + 0.05, c === 2 || c === 4); comFenda(VZ - 0.05, c === 3);
    gc(false, -VX + 0.05, -VZ, -PT); gc(false, -VX + 0.05, PT, VZ); gc(false, VX - 0.05, -VZ, -PT); gc(false, VX - 0.05, PT, VZ);
    comFenda(PT - 0.05, c === 1 || c === 2); comFenda(-PT + 0.05, c === 1 || c === 3);
    // fachadas das lojas dos andares de cima: grades abaixadas, letreiros, pilares
    const HF = c === 4 ? AND : AND - LAJE; // no ultimo andar a fachada vai ate o telhado
    const fachada = (horiz, fixo, a, b, nx, nz, k) => {
      const w = b - a, m = (a + b) / 2;
      add(horiz ? GE.caixa(w, HF, 0.3, m, y, fixo - nz * 0.15) : GE.caixa(0.3, HF, w, fixo - nx * 0.15, y, m), MT.preto);
      add(horiz ? GE.caixa(w - 0.8, TETO_L, 0.06, m, y, fixo + nz * 0.02) : GE.caixa(0.06, TETO_L, w - 0.8, fixo + nx * 0.02, y, m), MT.grade, { tile: 2 });
      [a + 0.2, b - 0.2].forEach(t => add(horiz ? GE.caixa(0.4, HF, 0.5, t, y, fixo) : GE.caixa(0.5, HF, 0.4, fixo, y, t), MT.granito));
      letreiro(k, horiz ? m : fixo + nx * 0.05, y + TETO_L + 0.45, horiz ? fixo + nz * 0.05 : m, Math.min(w * 0.75, 5.5), 0.62, nx, nz);
      if (RV() < 0.3) picho(Math.floor(RV() * 5), horiz ? m : fixo + nx * 0.05, y + 1.6, horiz ? fixo + nz * 0.05 : m, 2.4, nx, nz);
      if (c === 1) { if (horiz) colisor(a, fixo - 0.3 * nz, b, fixo + 0.06 * nz, y, y + AND); else colisor(fixo - 0.3 * nx, a, fixo + 0.06 * nx, b, y, y + AND); }
    };
    let k = 11 + c * 3;
    [[-ZB, -4.83], [-4.83, 4.83], [4.83, ZB]].forEach(([a, b]) => { fachada(false, -PX, a, b, 1, 0, (k++) % 32); fachada(false, PX, a, b, -1, 0, (k++) % 32); });
    [[-PX, -4], [-4, 4], [4, PX]].forEach(([a, b]) => { fachada(true, -PZ, a, b, 0, 1, (k++) % 32); fachada(true, PZ, a, b, 0, -1, (k++) % 32); });
    // cantos do anel (paredes lisas onde no terreo ficam os bracos)
    [[-PX, -PZ, -ZB], [-PX, ZB, PZ], [PX, -PZ, -ZB], [PX, ZB, PZ]].forEach(([x, a, b]) => { add(GE.caixa(0.3, HF, b - a, x, y, (a + b) / 2), MT.parede, { tile: 3 }); if (c === 1) colisor(x - 0.15, a, x + 0.15, b, y, y + AND); });
    // teto da varanda (embaixo da laje de cima) ja vem da laje do andar seguinte; no ultimo andar, o telhado
  }
  // telhado com a claraboia sobre o atrio (ceu com a lua por cima)
  { const y = 5 * AND; [[-XO, ZN, XO, -VZ], [-XO, VZ, XO, ZS], [-XO, -VZ, -VX, VZ], [VX, -VZ, XO, VZ]].forEach(b => teto(b[0], b[1], b[2], b[3], y, MT.laje, 3));
    // estrutura da claraboia: faz sombra (o luar desenha a grade no chao do atrio)
    for (let x = -VX; x <= VX + 0.01; x += 2) add(GE.caixa(0.14, 0.3, 2 * VZ, x, y - 0.3, 0), MT.preto, { sombra: true }); for (let z = -VZ; z <= VZ + 0.01; z += 2) add(GE.caixa(2 * VX, 0.3, 0.14, 0, y - 0.3, z), MT.preto, { sombra: true });
    const ceu = new THREE.Mesh(new THREE.PlaneGeometry(2 * VX, 2 * VZ), MT.ceu); ceu.rotation.x = Math.PI / 2; ceu.position.set(0, y + 0.6, 0); grupo.add(ceu); }
  // cobrindo o resto do predio por cima (visto de fora)
  { const g = new THREE.PlaneGeometry(2 * XO, ZS - ZN); g.rotateX(-Math.PI / 2); g.translate(0, ALT_P, 0); add(g, MT.concreto, { tile: 6 }); }

  // ==================== ESCADAS ROLANTES ====================
  const L_RAMPA = AND / Math.tan(Math.PI / 6); // 8,66 m
  const escadas = [];
  // um par (sobe + desce) entre o andar c0 e c0+1; z0: onde a rampa encosta no chao de baixo; dir: -1 sobe para o norte, +1 para o sul
  function parEscadas(c0, z0, dir, animar) {
    const y0 = yDe(c0), zTopo = z0 + dir * L_RAMPA, pistas = [];
    const pathY = lz => lz <= 0 ? 0 : lz >= L_RAMPA ? AND : AND * lz / L_RAMPA, zDe = lz => z0 + dir * lz;
    const ang = Math.atan2(AND, L_RAMPA), compInc = Math.hypot(AND, L_RAMPA);
    // estrutura: barriga inclinada (aco escovado), saias laterais, vidro da balaustrada e o corrimao de borracha preta
    const inc = g => { g.rotateX(dir < 0 ? ang : -ang); g.translate(0, y0 + AND / 2, (z0 + zTopo) / 2); return g; }; // y local = altura acima da rampa
    const barriga = new THREE.BoxGeometry(3.4, 0.9, compInc); barriga.translate(0, -0.6, 0); add(inc(barriga), MT.aco, { sombra: true });
    // (x de cada balaustrada, lado da pista)
    [[-1.56, 1], [1.56, -1]].forEach(([x, s]) => {
      const saia = new THREE.BoxGeometry(0.12, 0.75, compInc + 0.2); saia.translate(x, -0.3, 0); add(inc(saia), MT.aco);
      const v = new THREE.PlaneGeometry(compInc + 1.6, 0.86); v.rotateY(Math.PI / 2); v.translate(x, 0.52, 0); add(inc(v), MT.vidro);
      const cr = new THREE.BoxGeometry(0.09, 0.07, compInc + 1.7); cr.translate(x, 0.98, 0); add(inc(cr), MT.corrimao);
    });
    // divisoria larga entre as duas pistas (com o corrimao de cada uma)
    { const m = new THREE.BoxGeometry(0.96, 1.55, compInc + 0.2); m.translate(0, 0.17, 0); add(inc(m), MT.aco); [-0.5, 0.5].forEach(x => { const cr = new THREE.BoxGeometry(0.09, 0.07, compInc + 1.7); cr.translate(x, 0.98, 0); add(inc(cr), MT.corrimao); }); }
    // as pontas do corrimao fazem a curva para baixo nos patamares
    [[z0 - dir * 0.85, y0], [zTopo + dir * 0.85, y0 + AND]].forEach(([z, y]) => [-1.56, -0.5, 0.5, 1.56].forEach(x => add(GE.caixa(0.1, 1.0, 0.5, x, y, z), MT.aco)));
    // patamares (pente de aluminio) em baixo e em cima
    [[z0 - dir * 0.6, y0], [zTopo + dir * 0.6, y0 + AND]].forEach(([z, y]) => add(GE.caixa(3.6, 0.03, 1.2, 0, y, z), MT.aluminio));
    // degraus: 2 pistas; os da 0->1 andam (InstancedMesh)
    const nD = Math.ceil((L_RAMPA + 2.4) / 0.4) + 1, geoD = new THREE.BoxGeometry(0.98, 0.24, 0.4);
    [-1.0, 1.0].forEach((xc, pi) => {
      const m = new THREE.InstancedMesh(geoD, MT.degrau, nD); m.castShadow = false; m.receiveShadow = true; m.frustumCulled = false; grupo.add(m); // (instancias longe da origem: sem corte errado)
      const p = { m, xc, sentido: pi === 0 ? 1 : -1, off: 0, nD, y0, pathY, zDe }; pistas.push(p);
    });
    const e = { c0, z0, zTopo, dir, pistas, animar, rodando: false, vel: 0 }; escadas.push(e); posDegraus(e); return e;
  }
  const _m4 = new THREE.Matrix4();
  function posDegraus(e) {
    for (const p of e.pistas) {
      const total = L_RAMPA + 2.4;
      for (let k = 0; k < p.nD; k++) {
        let s = (k * 0.4 + p.off) % total; if (s < 0) s += total; const lz = s - 1.2, y = p.pathY(lz);
        _m4.makeTranslation(p.xc, p.y0 + y - 0.12, p.zDe(lz)); p.m.setMatrixAt(k, _m4);
      }
      p.m.instanceMatrix.needsUpdate = true;
    }
  }
  const escA = parEscadas(0, ESC.zBaixo, -1, true); // terreo -> 1o andar (a das missoes)
  parEscadas(1, -PT, -1, false); parEscadas(2, PT, 1, false); parEscadas(3, -PT, -1, false);
  // colisao da escada 0->1: laterais altas (quem esta nela nao cai) e a "saia" embaixo (no terreo nao da para entrar por baixo)
  [[-1.75, -1.5], [-0.5, 0.5], [1.5, 1.75]].forEach(([a, b]) => colisor(a, ESC.zCima, b, ESC.zBaixo + 1.2, 0, AND + 1.0));
  colisor(-1.75, ESC.zCima, 1.75, 9.6, -1, 1.0);
  // patamares "pier" dos andares de cima: a rampa (8,66 m) e mais curta que o vao (9,5 m) — a laje avanca ate onde ela chega
  [[2, -1], [3, 1], [4, -1]].forEach(([c, s]) => { const a = s * (VZ - 0.6 - (VZ - PT - L_RAMPA)), b = s * VZ; laje(-1.85, Math.min(a, b), 1.85, Math.max(a, b), yDe(c)); });
  // na ponte do 1o andar: a escada que continua subindo esta interditada (corrente + placa)
  colisor(-1.8, -PT - 0.1, 1.8, -PT + 0.3, AND, AND + 1.2);
  { const g = new THREE.TorusGeometry(1.7, 0.012, 4, 20, Math.PI); g.rotateX(Math.PI); g.scale(1, 0.15, 1); g.translate(0, AND + 1.0, -PT + 0.1); add(g, MV.amarelo); const mc = S({ map: TX.cartaz('INTERDITADA', 'NÃO SUBA', '#d8b418', '#1a1a1a'), roughness: 0.7 }); const p = new THREE.PlaneGeometry(0.5, 0.62); p.translate(0, AND + 0.7, -PT + 0.18); add(p, mc); }
  // chave de comando da escada rolante (interruptor A): no pe da pista que sobe
  const posChaveA = new THREE.Vector3(-1.95, 1.0, ESC.zBaixo + 1.0);
  add(GE.caixa(0.08, 0.3, 0.2, -1.84, 0.85, ESC.zBaixo + 1.0), MT.aco); { const k = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), MV.luzVerm); k.rotation.z = Math.PI / 2; k.position.set(-1.89, 1.0, ESC.zBaixo + 1.0); grupo.add(k); escA.luzChave = k; }

  // GRADE DE ENROLAR no topo da escada (1o andar): a saida do capitulo 1 (desce na ultima cena)
  const gradeTopo = (() => {
    const zg = ESC.zCima - 0.6, g = new THREE.Group(); grupo.add(g);
    [-2.0, 2.0].forEach(x => { add(GE.caixa(0.2, 2.9, 0.25, x, AND, zg), MT.aco, { sombra: true }); colisor(x - 0.1, zg - 0.13, x + 0.1, zg + 0.13, AND, AND + 2.9); });
    add(GE.caixa(4.2, 0.4, 0.45, 0, AND + 2.85, zg), MT.preto);
    const mGradeV = S({ map: TX.gradeVazada(), roughness: 0.45, metalness: 0.6, alphaTest: 0.45, side: THREE.DoubleSide }); // (dos dois lados: o jogador ve a criatura atras dela)
    const placa = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 2.7), mGradeV); placa.position.set(0, 0, 0); const corpo = new THREE.Group(); corpo.add(placa);
    const barra = new THREE.Mesh(new THREE.BoxGeometry(3.85, 0.08, 0.1), MT.aco); barra.position.y = -1.35; corpo.add(barra);
    const pega = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 5, 12), MV.cromo); pega.position.set(0.6, -1.42, 0.06); corpo.add(pega);
    corpo.position.set(0, AND + 2.85 + 1.35 - 0.4, zg); g.add(corpo); // enrolada: so a ponta aparece
    const col = colisor(-1.9, zg - 0.08, 1.9, zg + 0.08, AND, AND - 1); col.dinamico = true; // fechada vira parede
    const o = { desce: 0, alvo: 0, zg, pos: new THREE.Vector3(0.6, AND + 1.4, zg + 0.3),
      atualizar(dt) { if (o.desce === o.alvo) return; const v = o.alvo > o.desce ? 1.25 : 0.55; o.desce = o.alvo > o.desce ? Math.min(o.alvo, o.desce + dt * v) : Math.max(o.alvo, o.desce - dt * v); corpo.position.y = AND + 2.85 + 1.35 - 0.4 - o.desce * 2.45; col.y1 = o.desce > 0.85 ? AND + 2.9 : AND - 1; } };
    dinamicos.push({ atualizar: (t, dt) => o.atualizar(dt) });
    return o;
  })();

  // ==================== FORA: estacionamento, estrada, postes, carros largados ====================
  const ZE0 = ZS, ZE1 = 52, ZR0 = 52, ZR1 = 60;
  add(GE.chao(-70, ZE0, 70, ZE1, -0.02), MT.asfalto, { tile: 6 }); add(GE.chao(-160, ZR0, 160, ZR1, -0.02), MT.asfalto, { tile: 6 });
  add(GE.chao(-160, ZR1, 160, 140, -0.05), MT.grama, { tile: 8 }); add(GE.chao(-160, -60, -XO - 4, ZE0, -0.05), MT.grama, { tile: 8 }); add(GE.chao(XO + 4, -60, 160, ZE0, -0.05), MT.grama, { tile: 8 }); add(GE.chao(-XO - 4, -60, XO + 4, ZN - 0.2, -0.05), MT.grama, { tile: 8 });
  add(GE.chao(-XO - 4, ZN, -XO - 0.2, ZE0, -0.03), MT.asfalto, { tile: 6 }); add(GE.chao(XO + 0.2, ZN, XO + 4, ZE0, -0.03), MT.asfalto, { tile: 6 });
  // faixas: vagas do estacionamento e a linha amarela da estrada
  for (let x = -24; x <= 24; x += 2.6) { if (Math.abs(x) < 5) continue; [[36, 41], [44, 49]].forEach(([a, b]) => add(GE.chao(x - 0.06, a, x + 0.06, b, -0.01), MT.faixa, { tile: 1 })); }
  for (let x = -158; x < 158; x += 6) add(GE.chao(x, 55.9, x + 3, 56.1, -0.01), MT.faixaAm, { tile: 1 });
  // guard-rail do outro lado da estrada (fim do mapa para quem anda)
  add(GE.caixa(320, 0.3, 0.08, 0, 0.55, ZR1 + 0.4), MT.aco); for (let x = -158; x < 158; x += 4) add(GE.caixa(0.1, 0.7, 0.1, x, 0, ZR1 + 0.45), MT.aco);
  colisor(-30, ZR1 + 0.2, 30, ZR1 + 0.7, 0, 3); colisor(-31, ZE0, -29.5, ZR1, 0, 3); colisor(29.5, ZE0, 31, ZR1, 0, 3);
  // muros dos lados do predio (nao da para dar a volta por fora): concreto com tela por cima
  [[-30.5, -XO], [XO, 30.5]].forEach(([a, b]) => { add(GE.caixa(b - a, 2.2, 0.25, (a + b) / 2, 0, ZS + 0.15), MT.concreto, { tile: 4, sombra: true }); add(GE.caixa(b - a, 0.9, 0.04, (a + b) / 2, 2.2, ZS + 0.15), MT.grade, { tile: 2 }); colisor(a, ZS, b, ZS + 0.3, 0, 3.1); });
  // cerca do estacionamento (alambrado) dos dois lados, ate a estrada
  [-30.2, 30.2].forEach(x => { add(GE.caixa(0.05, 2.0, ZR0 - ZS - 0.5, x, 0, (ZS + ZR0) / 2), MT.grade, { tile: 2 }); for (let z = ZS + 0.5; z < ZR0; z += 3) add(GE.cil(0.035, 0.035, 2.1, x, 0, z, 6), MT.aco); });
  // carros largados (caixas com cabine e rodas) e carrinhos de compras
  const carro = (x, z, ry, cor) => {
    const fr = quadro(x, z, ry), m = S({ color: cor, roughness: 0.35, metalness: 0.5 });
    add(fr.geo(GE.caixa(1.8, 0.7, 4.3, 0, 0.32, 0)), m, { sombra: true }); add(fr.geo(GE.caixa(1.6, 0.55, 2.2, 0, 1.02, -0.2)), m); add(fr.geo(GE.caixa(1.62, 0.45, 2.0, 0, 1.06, -0.2)), S({ color: 0x0a0c10, roughness: 0.1, metalness: 0.8 }));
    [[-0.85, 1.35], [0.85, 1.35], [-0.85, -1.35], [0.85, -1.35]].forEach(([a, b]) => { const g = new THREE.CylinderGeometry(0.33, 0.33, 0.24, 14); g.rotateZ(Math.PI / 2); g.translate(a, 0.3, b); add(fr.geo(g), MV.borracha); });
    const b = fr.box(-0.95, -2.2, 0.95, 2.2); colisor(b[0], b[1], b[2], b[3], 0, 1.4);
  };
  carro(-14, 41, 0.08, 0x3a4a5a); carro(9.5, 46.5, Math.PI + 0.2, 0x6a1a14); carro(-21, 47, 1.6, 0x8a8a7a); carro(40, 56, Math.PI / 2, 0x2a2a2e);
  { const fr = quadro(0, 0, 0), K = kit(fr, 'fora'); MOV.carrinho(K, 5.5, 38, 0.8, false); MOV.carrinho(K, -7.5, 44, 2.0, true); }
  // postes (um ainda aceso, piscando)
  const postes = [[-18, 51.2], [14, 51.2], [-45, 61], [30, 61]];
  postes.forEach(([x, z]) => { add(GE.cil(0.09, 0.12, 8, x, 0, z, 8), MT.aco, { sombra: true }); add(GE.caixa(0.1, 0.1, 1.8, x, 7.9, z - 0.9), MT.aco); add(GE.caixa(0.35, 0.12, 0.6, x, 7.8, z - 1.7), MT.preto); colisor(x - 0.12, z - 0.12, x + 0.12, z + 0.12, 0, 8); });
  // arvores escuras do outro lado da estrada (silhuetas)
  { const mA = S({ color: 0x0c120c, roughness: 1 }), mT = S({ color: 0x1a140e, roughness: 1 }); for (let i = 0; i < 46; i++) { const x = -150 + i * 6.6 + RV() * 3, z = 68 + RV() * 30, h = 5 + RV() * 6; add(GE.cil(0.15, 0.25, h * 0.4, x, 0, z, 6), mT); const g = new THREE.ConeGeometry(1.6 + RV(), h * 0.8, 7); g.translate(x, h * 0.4 + h * 0.4, z); add(g, mA); } }

  // ==================== SUJEIRA, LIXO E DINHEIRO NO CHAO ====================
  const naPraca = (x, z) => x > -PX && x < PX && z > -PZ && z < ZS && !(Math.abs(x) < 2 && z > 2.3 && z < 12.5);
  const livreChao = (x, z) => !perto(x, z).some(k => k.y0 < 0.3 && x > k.x0 - 0.1 && x < k.x1 + 0.1 && z > k.z0 - 0.1 && z < k.z1 + 0.1);
  const regioes = [[-PX, -PZ, PX, PZ, 60], [-4, PZ, 4, ZS, 8], [-XS, -PZ, -PX, -ZB, 6], [PX, -PZ, XS, -ZB, 6], [-XS, ZB, -PX, PZ, 6], [PX, ZB, XS, PZ, 6], ...LOJAS.map(L => [L.x0, L.z0, L.x1, L.z1, 10]), [-XO, ZN, XO, ZSN, 18], [-XO, ZSN, -XS, ZSS, 14], [XS, ZSN, XO, ZSS, 14]];
  for (const [x0, z0, x1, z1, n] of regioes) {
    for (let k = 0; k < n; k++) {
      const x = x0 + 0.4 + RV() * (x1 - x0 - 0.8), z = z0 + 0.4 + RV() * (z1 - z0 - 0.8); if (!livreChao(x, z)) continue;
      const r = RV();
      if (r < 0.22) { const s = 0.6 + RV() * 1.8, g = new THREE.PlaneGeometry(s, s); g.rotateX(-Math.PI / 2); g.rotateY(RV() * 6); g.translate(x, 0.006, z); add(g, MT.sujeira); }
      else if (r < 0.3) { const s = 0.6 + RV() * 1.4, g = new THREE.PlaneGeometry(s, s * 0.7); g.rotateX(-Math.PI / 2); g.rotateY(RV() * 6); g.translate(x, 0.007, z); add(g, MT.poca); }
      else if (r < 0.75) { const s = 0.18 + RV() * 0.22, g = new THREE.PlaneGeometry(s, s), q = Math.floor(RV() * 16), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (q % 4 + uv.getX(i)) / 4, 1 - (Math.floor(q / 4) + 1 - uv.getY(i)) / 4); g.rotateX(-Math.PI / 2 + (RV() - 0.5) * 0.3); g.rotateY(RV() * 6); g.translate(x, 0.012 + RV() * 0.01, z); add(g, MT.papeis); }
      else if (r < 0.9) { const g = new THREE.PlaneGeometry(0.16, 0.075), q = Math.floor(RV() * 4), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, ((q % 2) + uv.getX(i)) / 2, 1 - (Math.floor(q / 2) + 1 - uv.getY(i)) / 2); g.rotateX(-Math.PI / 2); g.rotateY(RV() * 6); g.translate(x, 0.01 + RV() * 0.008, z); add(g, MT.notas); }
      else { const g = new THREE.BoxGeometry(0.6, 0.02, 0.6); g.rotateY(RV() * 0.4); g.rotateZ((RV() - 0.5) * 0.2); g.translate(x, 0.01, z); add(g, MT.forro, { tile: 0.6 }); } // placa do forro que caiu
    }
  }
  // copos e latas
  { const mL = S({ color: 0xb02020, roughness: 0.3, metalness: 0.7 }), mC = S({ color: 0xe8e4da, roughness: 0.6 }); for (let k = 0; k < 40; k++) { const x = -PX + RV() * 2 * PX, z = -PZ + RV() * 2 * PZ; if (!naPraca(x, z) || !livreChao(x, z)) continue; const g = new THREE.CylinderGeometry(0.035, 0.03, 0.12, 8); g.rotateZ(Math.PI / 2); g.rotateY(RV() * 6); g.translate(x, 0.035, z); add(g, RV() < 0.5 ? mL : mC); } }

  // ==================== LUZES ====================
  const VN = !!J._video, hemi = new THREE.HemisphereLight(VN ? 0x3c5070 : 0x2a3a56, VN ? 0x14120f : 0x0a0806, VN ? 0.8 : BAIXA ? 0.2 : 0.14); cena.add(hemi);
  // luar pela claraboia: um feixe azul descendo o atrio (sombra calculada uma vez so: tudo parado)
  const lua = new THREE.SpotLight(0x8aa2d8, BAIXA ? 2.2 : 2.8, 70, 0.21, 0.75, 1.0); lua.position.set(2.5, 5 * AND + 20, -1.5); lua.target.position.set(0, 0, 0); cena.add(lua, lua.target);
  lua.userData.corLin = true; lua.color.convertSRGBToLinear(); hemi.userData.corLin = true; hemi.color.convertSRGBToLinear(); hemi.groundColor.convertSRGBToLinear();
  if (!BAIXA) { lua.castShadow = true; lua.shadow.mapSize.set(ULTRA ? 2048 : 1024, ULTRA ? 2048 : 1024); lua.shadow.camera.near = 18; lua.shadow.camera.far = 60; lua.shadow.bias = -0.0012; lua.userData.sombraFixa = 2; }
  const feixe = J.criarCone(0x8aa2d8, 27, 0.2, BAIXA ? 0.02 : 0.032); feixe.position.set(2.5, 5 * AND + 1, -1.5); feixe.lookAt(0, 0, 0); cena.add(feixe);
  // lampadas: dados (cor, forca, alcance, pisca) — so as mais perto da camera viram luz de verdade (pool)
  const lampadas = [];
  function lampada(x, y, z, cor, alcance, base, piscar, tipo) { const luz = { position: new THREE.Vector3(x, y, z), color: new THREE.Color(cor), intensity: 0, distance: alcance, decay: 2 }; const l = { luz, base, piscar: !!piscar, fase: RV() * 100, modo: tipo === 'emerg' ? 'emergencia' : tipo === 'fora' ? 'normal' : 'apagada', tipo: tipo || 'rede' }; lampadas.push(l); return l; }
  // luminarias fluorescentes (caixa no teto que acende junto)
  const luminaria = (x, y, z, w, d) => add(GE.caixa(w, 0.06, d, x, y - 0.06, z), MT.luminaria);
  [[-9.5, -10], [9.5, -10], [-9.5, 0], [9.5, 0], [-9.5, 10], [9.5, 10], [-4, -14.5], [4, 14.5]].forEach(([x, z], k) => { lampada(x, TETO_C - 0.25, z, 0xdfe8ff, 13, 1.25, k % 3 === 1); luminaria(x, TETO_C, z, 0.3, 1.2); });
  [[0, 20.5], [0, 25]].forEach(([x, z]) => { lampada(x, TETO_C - 0.25, z, 0xdfe8ff, 10, 1.0, false); luminaria(x, TETO_C, z, 1.2, 0.3); });
  [[-17.75, -15.75], [17.75, -15.75], [-17.75, 15.75], [17.75, 15.75]].forEach(([x, z], k) => { lampada(x, TETO_L - 0.2, z, 0xfff0d8, 8, 0.9, k === 2); luminaria(x, TETO_L, z, 1.2, 0.3); });
  LOJAS.forEach((L, k) => { const [x, z] = L.fr.P(0, 0.5); lampada(x, TETO_L - 0.2, z, L.tipo === 'farmacia' ? 0xe8fff0 : 0xffe8c8, 10, L.fechada ? 0.7 : 1.0, k % 4 === 2); luminaria(x, TETO_L, z, 1.2, 0.3); });
  SALAS.forEach((s, k) => { const x = (s.x0 + s.x1) / 2, z = (s.z0 + s.z1) / 2; lampada(x, TETO_L - 0.2, z, 0xfff0d0, 10, 0.9, k === 0); luminaria(x, TETO_L, z, 1.2, 0.3); });
  [[-24.75, -20], [-24.75, 0], [-24.75, 20], [24.75, -20], [24.75, 0], [24.75, 20], [-12, -29.75], [12, -29.75], [-14, 29.75], [14, 29.75]].forEach(([x, z]) => lampada(x, TETO_S - 0.15, z, 0xffc890, 7, 0.8, RV() < 0.3));
  // emergencia (bateria): vermelhas fracas que piscam devagar — as unicas acesas antes da energia voltar
  [[-11.6, 16.4], [11.6, -16.4], [-24.75, -28.8], [24.75, 28.8], [0, 30.4]].forEach(([x, z]) => { lampada(x, 2.8, z, 0xff2a14, 6, 0.55, false, 'emerg'); add(GE.caixa(0.3, 0.12, 0.12, x, 2.85, z), MV.luzVerm); });
  // poste aceso la fora (laranja, piscando)
  lampada(14, 7.6, 49.5, 0xffa040, 22, 2.6, true, 'fora'); lampada(-45, 7.6, 59.3, 0xffa040, 18, 2.0, true, 'fora');
  // luzes de verdade (pool): as mais perto da camera copiam a lampada
  const ALTA = J.cfg.d.qualidade === 'alta', NPOOL = ULTRA ? 6 : ALTA ? 4 : 3, NSOMBRA = ULTRA ? 2 : ALTA ? 1 : 0, pool = [], luzesFixas = [];
  if (lua.castShadow) luzesFixas.push(lua);
  for (let i = 0; i < NPOOL; i++) {
    const p = new THREE.PointLight(0xffffff, 0, 10, 2); p.userData.corLin = true; grupo.add(p);
    if (i < NSOMBRA) { p.castShadow = true; p.shadow.mapSize.setScalar(J.ehMaximo() ? 2048 : ULTRA ? 1024 : 512); p.shadow.bias = -0.003; p.shadow.normalBias = 0.02; p.shadow.camera.near = 0.15; if (ULTRA) p.shadow.radius = 2; p.userData.sombraFixa = 2; luzesFixas.push(p); }
    const h = J.halo(0xffffff, 0.9); h.visible = false; grupo.add(h);
    pool.push({ luz: p, dono: null, halo: h });
  }
  let proxPool = 0;
  function atualizarPool(cam, dt) {
    proxPool -= dt;
    if (proxPool <= 0 && cam) {
      proxPool = 0.25; const c = cam.position, andar = camada(c.y - 1.5);
      const ord = lampadas.map(l => ({ l, d: l.luz.position.distanceToSquared(c) * (camada(l.luz.position.y - 1.5) === andar ? 1 : 4) * (l.modo === 'apagada' ? 60 : 1) })).sort((a, b) => a.d - b.d);
      pool.forEach((p, i) => {
        const dono = ord[i] ? ord[i].l : null; if (p.dono === dono) return; p.dono = dono; if (!dono) return;
        p.luz.position.copy(dono.luz.position); p.luz.distance = dono.luz.distance; p.luz.decay = dono.luz.decay; p.halo.position.copy(dono.luz.position); p.halo.material.color.copy(dono.luz.color);
        if (p.luz.castShadow) { p.luz.shadow.camera.far = dono.luz.distance || 12; p.luz.shadow.camera.updateProjectionMatrix(); p.luz.userData.sombraFixa = 2; }
      });
    }
    for (const p of pool) { const d = p.dono; if (!d) { p.luz.intensity = 0; p.halo.visible = false; continue; } p.luz.intensity = d.luz.intensity; p.luz.color.copy(d.luz.color).convertSRGBToLinear(); p.halo.visible = d.luz.intensity > 0.15; p.halo.material.opacity = Math.min(0.8, d.luz.intensity * 0.5); }
  }
  let energia = false;
  function luzes(modo) { // 'apagada' (sem energia), 'normal' (energia de volta), 'acesa' (clarao), 'emergencia'
    if (modo === 'normal') energia = true; if (modo === 'apagada') energia = false;
    lampadas.forEach(l => { if (l.tipo === 'emerg') l.modo = modo === 'normal' ? 'apagada' : 'emergencia'; else if (l.tipo !== 'fora') l.modo = modo === 'emergencia' ? 'apagada' : modo; });
    MT.luminaria.color.setHex(energia || modo === 'acesa' ? 0xe8f0ff : 0x1c1d1f); MT.placas.emissiveIntensity = energia ? 0.35 : 0;
  }

  // ---------- CHAO (para pisar) ----------
  // pegada de cada andar: terreo = dentro do predio + estacionamento e estrada; 1o andar = varanda em volta do vao + ponte
  const dentroPredio = (x, z) => x > -XO && x < XO && z > ZN && z < ZS;
  const fora = (x, z) => x > -31 && x < 31 && z >= ZS && z < ZR1 + 0.5;
  const pegada0 = (x, z) => dentroPredio(x, z) || fora(x, z);
  const noVao = (x, z) => x > -VX && x < VX && ((z > -VZ && z < -PT) || (z > PT && z < VZ));
  const pegada1 = (x, z) => x > -PX && x < PX && z > -PZ && z < PZ && !noVao(x, z);
  function alturaChao(x, z, y) {
    let melhor = -Infinity;
    if (naEscada(x, z)) { const ys = rampa(z); if (ys <= y + 0.75 && ys >= y - 0.9) melhor = ys; }
    if (pegada1(x, z) && AND <= y + 0.3) melhor = Math.max(melhor, AND);
    if (pegada0(x, z) && 0 <= y + 0.3) melhor = Math.max(melhor, 0);
    return melhor === -Infinity ? y : melhor;
  }
  // espaco livre acima de y (a criatura se curva quando o teto e baixo): praca e atrio altos, lojas 3,6 m, servico 3,4 m
  function alturaLivre(x, z, y) { const c = camada(y + 0.3), base = yDe(c); if (c > 0 || naEscada(x, z)) return TETO_C; const t = Math.abs(x) < PX && z > -PZ && z < ZS && (Math.abs(z) < PZ || Math.abs(x) < 4) ? TETO_C : Math.abs(x) > XS || z < ZSN || z > ZSS ? TETO_S : TETO_L; return t - (y - base); }
  // escada rolante ligada: carrega quem esta em cima (pista 0 sobe para o norte, pista 1 desce para o sul)
  function esteira(p, dt) {
    if (!escA.rodando) return null; const v = escA.vel * dt;
    if (p.z > ESC.zCima - 1.0 && p.z < ESC.zBaixo + 1.1) {
      const yEsp = naEscada(p.x, p.z) ? rampa(p.z) : p.z <= ESC.zCima ? AND : 0; if (Math.abs(p.y - yEsp) > 0.6) return null;
      if (p.x > ESC.x[0][0] && p.x < ESC.x[0][1]) return new THREE.Vector3(0, 0, -v);
      if (p.x > ESC.x[1][0] && p.x < ESC.x[1][1]) return new THREE.Vector3(0, 0, v);
    }
    return null;
  }
  function empurrar(p, raio, k) {
    if (p.y + 0.1 >= k.y1 || p.y + 1.6 <= k.y0) return;
    const nx = Math.max(k.x0, Math.min(p.x, k.x1)), nz = Math.max(k.z0, Math.min(p.z, k.z1)), dx = p.x - nx, dz = p.z - nz, d2 = dx * dx + dz * dz;
    if (d2 >= raio * raio) return;
    if (d2 < 1e-8) { const e = [p.x - k.x0, k.x1 - p.x, p.z - k.z0, k.z1 - p.z], m = Math.min(...e); if (m === e[0]) p.x = k.x0 - raio; else if (m === e[1]) p.x = k.x1 + raio; else if (m === e[2]) p.z = k.z0 - raio; else p.z = k.z1 + raio; return; }
    const d = Math.sqrt(d2); p.x += dx / d * (raio - d); p.z += dz / d * (raio - d);
  }
  function colidir(p, raio) {
    for (let it = 0; it < 2; it++) { const v = perto(p.x, p.z); for (let i = 0; i < v.length; i++) empurrar(p, raio, v[i]); for (const po of portas) if (!po.aberta || po.trancada) empurrar(p, raio, po.col); }
    // nunca sai do mapa (borda do estacionamento e da estrada)
    if (p.x < -30.5) p.x = -30.5; if (p.x > 30.5) p.x = 30.5; if (p.z > ZR1) p.z = ZR1;
  }
  const dentroCx = (k, x, y, z) => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1 && y > k.y0 && y < k.y1;
  function visao(a, b) {
    if (Math.abs(a.y - b.y) > 3.5) return false;
    const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 0.3);
    for (let i = 1; i < n; i++) {
      const x = a.x + dx * i / n, y = a.y + dy * i / n, z = a.z + dz * i / n, bk = balde(x, z);
      if (bk) for (let j = 0; j < bk.length; j++) if (dentroCx(bk[j], x, y, z)) return false;
      for (const po of portas) if ((!po.aberta || po.trancada) && dentroCx(po.col, x, y, z)) return false;
    }
    return true;
  }
  function raioCaixa(k, px, py, pz, dx, dz, max) {
    if (py < k.y0 || py > k.y1) return max;
    let t0 = 0, t1 = max;
    if (Math.abs(dx) < 1e-6) { if (px < k.x0 || px > k.x1) return max; } else { let u = (k.x0 - px) / dx, v = (k.x1 - px) / dx; if (u > v) { const w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; }
    if (Math.abs(dz) < 1e-6) { if (pz < k.z0 || pz > k.z1) return max; } else { let u = (k.z0 - pz) / dz, v = (k.z1 - pz) / dz; if (u > v) { const w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v; }
    return t0 <= t1 ? t0 : max;
  }
  function sonda(px, py, pz, dx, dz, max) {
    let t = max; const x1 = px + dx * max, z1 = pz + dz * max; selo++;
    for (let i = Math.floor(Math.min(px, x1) / BK); i <= Math.floor(Math.max(px, x1) / BK); i++) for (let j = Math.floor(Math.min(pz, z1) / BK); j <= Math.floor(Math.max(pz, z1) / BK); j++) {
      const b = baldes.get(chave(i, j)); if (b) for (const k of b) if (k._s !== selo) { k._s = selo; const u = raioCaixa(k, px, py, pz, dx, dz, t); if (u < t) t = u; }
    }
    for (const po of portas) if (po.col && (!po.aberta || po.trancada)) { const u = raioCaixa(po.col, px, py, pz, dx, dz, t); if (u < t) t = u; }
    return t;
  }

  // ==================== GRADE DE CAMINHOS (2 andares, celulas de 0,5 m) ====================
  const CEL = 0.5, GX0 = -31, GZ0 = -32, NX = Math.ceil(62 / CEL), NZ = Math.ceil((ZR1 + 1 - GZ0) / CEL), NN = NX * NZ, NC = 2, livre = {}, folga = {};
  const cx2 = i => GX0 + (i + 0.5) * CEL, cz2 = j => GZ0 + (j + 0.5) * CEL;
  for (let c = 0; c < NC; c++) {
    const g = new Uint8Array(NN), y = yDe(c), peg = c === 0 ? pegada0 : pegada1;
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
      const x = cx2(i), z = cz2(j);
      if (!peg(x, z)) continue; if (c === 0 && naEscada(x, z) && z < 10.5) continue;
      let ok = true;
      for (const k of perto(x, z)) if (!k.dinamico && k.y0 < y + 1.6 && k.y1 > y + 0.1 && x > k.x0 - 0.24 && x < k.x1 + 0.24 && z > k.z0 - 0.24 && z < k.z1 + 0.24) { ok = false; break; }
      g[j * NX + i] = ok ? 1 : 0;
    }
    livre[c] = g;
    const f = new Uint8Array(NN).fill(9), fila = [];
    for (let n = 0; n < NN; n++) if (!g[n]) { f[n] = 0; fila.push(n); }
    for (let q = 0; q < fila.length; q++) { const n = fila[q], i = n % NX, j = (n / NX) | 0; for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = i + di, b = j + dj; if (a < 0 || b < 0 || a >= NX || b >= NZ) continue; const m = b * NX + a; if (f[m] > f[n] + 1) { f[m] = f[n] + 1; fila.push(m); } } }
    folga[c] = f;
  }
  const cel = (x, z) => [Math.max(0, Math.min(NX - 1, Math.floor((x - GX0) / CEL))), Math.max(0, Math.min(NZ - 1, Math.floor((z - GZ0) / CEL)))];
  const idN = (c, i, j) => c * NN + j * NX + i;
  // ligacoes pelas escadas rolantes (as duas pistas): [no de baixo, no de cima, ponto de baixo, ponto de cima]
  const LIG = ESC.x.map(([a, b]) => { const x = (a + b) / 2, zb = ESC.zBaixo + 0.7, zt = ESC.zCima - 0.6; return [idN(0, ...cel(x, zb)), idN(1, ...cel(x, zt)), new THREE.Vector3(x, 0, zb), new THREE.Vector3(x, AND, zt)]; });
  const pontoLig = new Map(); LIG.forEach(([a, b, pa, pb]) => { pontoLig.set(a, pa); pontoLig.set(b, pb); });
  const CUSTO_ESC = Math.hypot(ESC.comp + 1.3, AND) / CEL;
  LIG.forEach(([a, b]) => { livre[0][a % NN] = 1; livre[1][b % NN] = 1; });
  function maisProximoLivre(c, x, z) {
    let [i, j] = cel(x, z); if (livre[c][j * NX + i]) return [i, j];
    for (let r = 1; r < 8; r++) { let melhor = null, dm = 1e9; for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) { if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue; const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < NX && b < NZ && livre[c][b * NX + a]) { const d = Math.hypot(cx2(a) - x, cz2(b) - z); if (d < dm) { dm = d; melhor = [a, b]; } } } if (melhor) return melhor; }
    return null;
  }
  let chaveBloq = '', bloq = null;
  function bloqueio() {
    const tr = portas.filter(po => po.trancada && po.col), ch = tr.map(po => po.id).join(',') + '|' + (gradeTopo.desce > 0.85 ? 1 : 0) + (portaFrente.quebrada ? 1 : 0);
    if (ch === chaveBloq) return bloq; chaveBloq = ch; bloq = new Uint8Array(NC * NN);
    const tapar = (k, c) => { for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cx2(i), z = cz2(j); if (x > k.x0 - 0.45 && x < k.x1 + 0.45 && z > k.z0 - 0.45 && z < k.z1 + 0.45) bloq[idN(c, i, j)] = 1; } };
    for (const po of tr) tapar(po.col, po.camada);
    if (!portaFrente.quebrada) tapar(colPortaFrente, 0);
    if (gradeTopo.desce > 0.85) tapar({ x0: -1.9, z0: gradeTopo.zg - 0.1, x1: 1.9, z1: gradeTopo.zg + 0.1 }, 1);
    return bloq;
  }
  const PEN = [9, 1.6, 0.55, 0.15, 0, 0, 0, 0, 0, 0];
  const gC = new Float32Array(NC * NN), veio = new Int32Array(NC * NN), fechado = new Uint8Array(NC * NN);
  let hN = new Int32Array(8192), hF = new Float32Array(8192), hT = 0;
  function hPor(n, f) { if (hT >= hN.length) { const a = new Int32Array(hN.length * 2), b = new Float32Array(hN.length * 2); a.set(hN); b.set(hF); hN = a; hF = b; } let i = hT++; while (i > 0) { const pa = (i - 1) >> 1; if (hF[pa] <= f) break; hN[i] = hN[pa]; hF[i] = hF[pa]; i = pa; } hN[i] = n; hF[i] = f; }
  function hTirar() { const n = hN[0], ln = hN[--hT], lf = hF[hT]; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= hT) break; if (c + 1 < hT && hF[c + 1] < hF[c]) c++; if (hF[c] >= lf) break; hN[i] = hN[c]; hF[i] = hF[c]; i = c; } if (hT > 0) { hN[i] = ln; hF[i] = lf; } return n; }
  const VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];
  function pontasEscada(p) {
    if (!naEscada(p.x, p.z)) return null; const L = p.x < 0 ? LIG[0] : LIG[1];
    return { lig: L, pontas: [{ n: L[0], v: L[2], d: Math.hypot(L[2].x - p.x, L[2].z - p.z) }, { n: L[1], v: L[3], d: Math.hypot(L[3].x - p.x, L[3].z - p.z) }] };
  }
  function aEstrela(inis, fim) {
    const bl = bloqueio(), rf = fim % NN, bx = rf % NX + 0.5, bz = ((rf / NX) | 0) + 0.5;
    gC.fill(Infinity); fechado.fill(0); hT = 0;
    for (const q of inis) if (!(bl && bl[q.n]) && q.g < gC[q.n]) { gC[q.n] = q.g; veio[q.n] = q.n; hPor(q.n, q.g); }
    let passos = 0;
    while (hT > 0) {
      const n = hTirar(); if (fechado[n]) continue; fechado[n] = 1; if (n === fim) break; if (++passos > 60000) break;
      const c = Math.floor(n / NN), r = n % NN, i = r % NX, j = (r / NX) | 0, L = livre[c], F = folga[c], g0 = gC[n];
      for (const [di, dj, cs] of VIZ) {
        const a2 = i + di, b2 = j + dj; if (a2 < 0 || b2 < 0 || a2 >= NX || b2 >= NZ) continue; const r2 = b2 * NX + a2; if (!L[r2]) continue;
        if (di && dj && (!L[j * NX + a2] || !L[b2 * NX + i])) continue;
        const m = c * NN + r2; if (fechado[m] || (bl && bl[m])) continue;
        const g = g0 + cs * (1 + PEN[F[r2]]); if (g < gC[m]) { gC[m] = g; veio[m] = n; hPor(m, g + Math.hypot(a2 + 0.5 - bx, b2 + 0.5 - bz)); }
      }
      for (const [p, q2] of LIG) { const m = p === n ? q2 : q2 === n ? p : -1; if (m < 0 || fechado[m] || (bl && bl[m])) continue; const g = g0 + CUSTO_ESC, r2 = m % NN; if (g < gC[m]) { gC[m] = g; veio[m] = n; hPor(m, g + Math.hypot(r2 % NX + 0.5 - bx, ((r2 / NX) | 0) + 0.5 - bz)); } }
    }
    if (!fechado[fim]) return null;
    const nos = []; let n = fim; for (let k = 0; k < NC * NN; k++) { nos.push(n); if (veio[n] === n) break; n = veio[n]; } nos.reverse();
    return { custo: gC[fim], nos };
  }
  function portaCruzada(p, q, c) {
    for (const po of portas) {
      if (po.camada !== c || !po.col) continue; const k = po.col, cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2;
      if (po.horiz) { if ((p.z - cz) * (q.z - cz) >= 0) continue; const x = p.x + (q.x - p.x) * (cz - p.z) / (q.z - p.z); if (x > k.x0 - 0.3 && x < k.x1 + 0.3) return po; }
      else { if ((p.x - cx) * (q.x - cx) >= 0) continue; const z = p.z + (q.z - p.z) * (cx - p.x) / (q.x - p.x); if (z > k.z0 - 0.3 && z < k.z1 + 0.3) return po; }
    }
    return null;
  }
  function retaLivre(a, b, c) {
    if (c === undefined) c = camada(a.y);
    const L = livre[c], F = folga[c], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.25);
    const [ia, ja] = cel(a.x, a.z), [ib, jb] = cel(b.x, b.z), min = Math.min(2, Math.max(1, F[ja * NX + ia]), Math.max(1, F[jb * NX + ib]));
    for (let k = 1; k < n; k++) { const [i, j] = cel(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n), r = j * NX + i; if (!L[r] || F[r] < min) return false; }
    return true;
  }
  function caminho(a, b) {
    const ea = pontasEscada(a), eb = pontasEscada(b);
    if (ea && eb && ea.lig === eb.lig) return [b.clone()];
    let inis;
    if (ea) inis = ea.pontas.map(q => ({ n: q.n, g: q.d / CEL }));
    else { const ca = camada(a.y), s0 = maisProximoLivre(ca, a.x, a.z); if (!s0) return []; inis = [{ n: idN(ca, s0[0], s0[1]), g: 0 }]; }
    let fins;
    if (eb) fins = eb.pontas.map(q => ({ n: q.n, extra: q.d / CEL }));
    else { const cb = camada(b.y), e0 = maisProximoLivre(cb, b.x, b.z); if (!e0) return []; fins = [{ n: idN(cb, e0[0], e0[1]), extra: 0 }]; }
    let melhor = null;
    for (const f of fins) { const r = aEstrela(inis, f.n); if (r && (!melhor || r.custo + f.extra < melhor.custo)) melhor = { custo: r.custo + f.extra, nos: r.nos }; }
    if (!melhor) return [];
    const nos = ea ? melhor.nos : melhor.nos.slice(1);
    const pts = nos.map(n2 => { const c = Math.floor(n2 / NN), r = n2 % NN, pl = pontoLig.get(n2); return { v: pl ? pl.clone() : new THREE.Vector3(cx2(r % NX), yDe(c), cz2((r / NX) | 0)), c, fixo: !!pl }; });
    // porta: atravessa pelo meio do vao, de frente
    if (pts.length) {
      const nova = []; let ant = { v: a, c: ea ? 'E' : camada(a.y) };
      for (let k = 0; k < pts.length; k++) {
        const q = pts[k], po = ant.c === q.c && q.c !== 'E' ? portaCruzada(ant.v, q.v, q.c) : null;
        if (po) {
          const k2 = po.col, cx = (k2.x0 + k2.x1) / 2, cz = (k2.z0 + k2.z1) / 2, nx = po.horiz ? 0 : Math.sign(q.v.x - ant.v.x), nz = po.horiz ? Math.sign(q.v.z - ant.v.z) : 0;
          while (nova.length && !nova[nova.length - 1].fixo && Math.hypot(nova[nova.length - 1].v.x - cx, nova[nova.length - 1].v.z - cz) < 1.0) nova.pop();
          for (const s0 of [-1, 1]) { let ok = null; for (const d of [0.85, 0.6, 0.4]) { const v = new THREE.Vector3(cx + nx * d * s0, yDe(q.c), cz + nz * d * s0); const [i, j] = cel(v.x, v.z); if (livre[q.c][j * NX + i] || d === 0.4) { ok = v; break; } } nova.push({ v: ok, c: q.c, fixo: true }); }
          while (k < pts.length && !pts[k].fixo && Math.hypot(pts[k].v.x - cx, pts[k].v.z - cz) < 1.0 && k < pts.length - 1) k++;
          ant = nova[nova.length - 1]; k--; continue;
        }
        nova.push(q); ant = q;
      }
      pts.length = 0; pts.push(...nova);
    }
    if (ea) pts.unshift({ v: a.clone(), c: 'E', fixo: true });
    if (eb) pts.push({ v: b.clone(), c: 'E', fixo: true });
    const out = []; let ult = { v: a.clone(), c: ea ? 'E' : camada(a.y) };
    for (let k = 0; k < pts.length; k++) {
      const pk = pts[k], prox = pts[k + 1];
      if (!pk.fixo && prox && pk.c === ult.c && prox.c === ult.c && retaLivre(ult.v, prox.v, ult.c)) continue;
      out.push(pk.v); ult = pk;
    }
    if (out.length && !eb) { const f = out[out.length - 1]; f.set(b.x, f.y, b.z); colidir(f, 0.34); }
    return out;
  }
  function pontoAleatorio(c) {
    for (let k = 0; k < 300; k++) {
      const cc = c === undefined ? (R() < 0.85 ? 0 : 1) : c, i = Math.floor(R() * NX), j = Math.floor(R() * NZ);
      if (!livre[cc][j * NX + i]) continue; const x = cx2(i), z = cz2(j); if (cc === 0 && z > ZS) continue; // a criatura ronda dentro do predio
      return new THREE.Vector3(x, yDe(cc), z);
    }
    return new THREE.Vector3(0, 0, 0);
  }
  // comodos aonde da para chegar andando (so as portas trancadas contam: a porta da frente e a grade abrem durante o capitulo)
  function comodosAlcancaveis(p) {
    const total = NC * NN, visto = new Uint8Array(total), nomes = new Set(), bl = new Uint8Array(total);
    for (const po of portas) if (po.trancada && po.col) for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const x = cx2(i), z = cz2(j), k = po.col; if (x > k.x0 - 0.45 && x < k.x1 + 0.45 && z > k.z0 - 0.45 && z < k.z1 + 0.45) bl[idN(po.camada, i, j)] = 1; }
    const c0 = camada(p.y), s = maisProximoLivre(c0, p.x, p.z); if (!s) return null;
    const fila = [idN(c0, s[0], s[1])]; visto[fila[0]] = 1;
    for (let q = 0; q < fila.length; q++) {
      const n = fila[q], c = Math.floor(n / NN), r = n % NN, i = r % NX, j = (r / NX) | 0;
      const cm = comodo(c, cx2(i), cz2(j)); if (cm) nomes.add(cm[5]);
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a2 = i + di, b2 = j + dj; if (a2 < 0 || b2 < 0 || a2 >= NX || b2 >= NZ || !livre[c][b2 * NX + a2]) continue; const m = idN(c, a2, b2); if (!visto[m] && !(bl && bl[m])) { visto[m] = 1; fila.push(m); } }
      for (const [pp, q2] of LIG) { const m = pp === n ? q2 : q2 === n ? pp : -1; if (m >= 0 && !visto[m]) { visto[m] = 1; fila.push(m); } }
    }
    return nomes;
  }
  COMODOS.push([1, -PX, -PZ, PX, PZ, '1º andar', 'c']);

  // ---------- telas (TVs e monitores): pretas; com energia, chiado ----------
  const mTela = new THREE.MeshBasicMaterial({ color: 0x050607 }); let malhaTelas = null;
  if (telas.length) { const geo = J.juntarGeos(telas.map(g => { const n = g.index ? g.toNonIndexed() : g; return n; })); malhaTelas = new THREE.Mesh(geo, mTela); grupo.add(malhaTelas); }
  const texChiado = TX.tvChiado();
  dinamicos.push({ atualizar(t) { if (!energia || !malhaTelas) return; texChiado.offset.set(Math.random(), Math.random()); } });

  // ---------- junta tudo ----------
  const malhas = lote.fechar(grupo, 16, AND);
  // pedacos por regiao: o que fica la fora e os andares de cima so aparecem quando da para ver (dentro de loja nao)
  const porRegiao = { cima: [], fora: [] };
  malhas.forEach(m => { const b = m.geometry.boundingBox, cz = (b.min.z + b.max.z) / 2; if (m.userData.andar >= 1 && b.min.z < ZS) porRegiao.cima.push(m); else if (b.min.z > ZS - 0.5) porRegiao.fora.push(m); });
  let visKey = '', verTudo = false;
  // do corredor de servico e das salas dos cantos nao se ve o atrio nem a rua: esconde (menos coisa para desenhar no celular)
  function visibilidade(cam) {
    const p = cam.position, foraP = p.z > ZS - 0.5 || p.y > AND * 1.5;
    const servico = Math.abs(p.x) > XS || p.z < ZSN || (p.z > ZSS && Math.abs(p.x) > 4), canto = Math.abs(p.x) > PX && Math.abs(p.z) > PZ;
    const cimaV = verTudo || foraP || p.y > AND * 0.6 || !(servico || canto);
    const foraVis = verTudo || foraP || (!servico && !canto && p.z > -PZ - 1 && Math.abs(p.x) < PX + 0.5);
    const k = (cimaV ? 1 : 0) + '' + (foraVis ? 1 : 0); if (k === visKey) return; visKey = k;
    porRegiao.cima.forEach(m => m.visible = cimaV); porRegiao.fora.forEach(m => m.visible = foraVis);
    escadas.forEach((e, i) => { if (i) e.pistas.forEach(q => q.m.visible = cimaV); });
    luzesFixas.forEach(l => { if (l !== lua) l.userData.sombraFixa = Math.max(l.userData.sombraFixa, 1); }); // refaz as sombras com o que apareceu
  }

  // ---------- atualizacao ----------
  let somEscada = null, proxSombra = 4, idxSombra = 0;
  const sombrasPool = luzesFixas.filter(l => l !== lua);
  function atualizar(t, dt, cam) {
    if (cam) visibilidade(cam);
    // de tempos em tempos refaz a sombra de uma lampada (portas que abriram, a grade, a criatura passando...)
    proxSombra -= dt; if (proxSombra <= 0 && sombrasPool.length) { proxSombra = 2.5; const l = sombrasPool[idxSombra++ % sombrasPool.length]; l.userData.sombraFixa = Math.max(l.userData.sombraFixa, 1); }
    for (const l of lampadas) {
      if (l.modo === 'apagada') { l.luz.intensity = 0; continue; }
      let v = l.base;
      if (l.modo === 'emergencia') v = l.base * (0.75 + 0.25 * Math.sin(t * 1.3 + l.fase));
      else if (l.modo === 'acesa') v = l.base * 1.8;
      else if (l.piscar) { const n = Math.sin(t * 13 + l.fase) * Math.sin(t * 7.3 + l.fase * 2) + Math.sin(t * 0.7 + l.fase); v = n > 1.2 ? 0.03 : l.base * (0.85 + 0.15 * Math.sin(t * 50 + l.fase)); }
      l.luz.intensity = v;
    }
    atualizarPool(cam, dt);
    for (const p of portas) { if (Math.abs(p.ang - p.alvo) > 0.001) { const d = p.alvo - p.ang; p.ang += Math.sign(d) * Math.min(Math.abs(d), p.vel * dt); p.pivo.rotation.y = p.ang; } }
    for (const o of dinamicos) o.atualizar(t, dt, cam);
    // escada rolante: acelera devagar ao ligar
    const alvo = escA.rodando ? 0.5 : 0; escA.vel += (alvo - escA.vel) * Math.min(1, dt * 0.8);
    if (escA.vel > 0.002) { escA.pistas.forEach(p => { p.off += p.sentido * escA.vel * dt; }); posDegraus(escA); }
    if (somEscada) somEscada.vol(escA.vel * 1.4);
  }
  function abrirPorta(id, aberta, rapido) { const p = portas.find(q => q.id === id); if (!p || p.trancada) return null; p.aberta = aberta; p.alvo = aberta ? -1.7 : 0; p.vel = rapido ? 10 : 3.2; return p; }

  // ---------- lugares de itens soltos (chao das lojas, cantos) ----------
  LOJAS.forEach(L => { const [x, z] = L.fr.P(L.W / 2 - 0.8, -L.D / 2 + 1.2); spots[L.id + '_chao'] = { nome: L.id + '_chao', x, y: 0.02, z }; });
  SALAS.forEach((s, k) => { spots['sala' + k + '_chao'] = { nome: 'sala' + k + '_chao', x: s.x0 + 1.2, y: 0.02, z: s.z1 - 1.5 }; });
  [[-24.75, -10], [-24.75, 10], [24.75, -10], [24.75, 10], [-5, -29.75], [8, -29.75]].forEach(([x, z], k) => { spots['serv' + k] = { nome: 'serv' + k, x, y: 0.02, z }; });

  // ---------- lugares possiveis do PAINEL DE ENERGIA (sorteado pela semente: todo mundo online ve no mesmo lugar) ----------
  // (x, z = face da parede; ry = para onde o painel olha)
  const LUGARES_PAINEL = [
    { nome: 'na sala de manutenção', x: -17.75, z: ZSN + 0.1, ry: 0 },
    { nome: 'no depósito', x: -XS + 0.1, z: 22.0, ry: Math.PI / 2 },
    { nome: 'no corredor de serviço do fundo', x: 4.5, z: ZN + 0.2, ry: 0 },
    { nome: 'no estoque da farmácia', x: XS - 0.1, z: -1.0, ry: -Math.PI / 2 },
    { nome: 'no estoque da loja de eletrônicos', x: -XS + 0.1, z: 1.0, ry: Math.PI / 2 }
  ];
  const lp = LUGARES_PAINEL[Math.floor(R() * LUGARES_PAINEL.length)];
  { const fr = quadro(lp.x, lp.z, lp.ry), K = kit(fr, 'painel'); MOV.quadroEletrico(K, 0, 0.17, 0); }
  // as outras posicoes ganham uma caixa de disjuntores pequena (nao e o painel principal: engana um pouco)
  LUGARES_PAINEL.filter(q => q !== lp).forEach(q => { const fr = quadro(q.x, q.z, q.ry); add(fr.geo(GE.caixa(0.5, 0.7, 0.18, 0, 1.2, 0.1)), MV.painelEletr); });
  const painel = (() => {
    const fr = quadro(lp.x, lp.z, lp.ry), V = (lx, y, lz) => { const [x, z] = fr.P(lx, lz); return new THREE.Vector3(x, y, z); };
    const o = V(0, 0, 0), f = V(0, 0, 1).sub(o).normalize(); // f = para onde o painel olha
    // as 3 alavancas (o roteiro poe as alcas que mexem por cima das bases fixas) e o ponto de usar
    return { pos: V(0, 1.2, 0.75), onde: lp.nome, ry: lp.ry, frente: f, alavancas: [-0.36, 0, 0.36].map(ox => V(ox, 1.18, 0.17 + 0.25)), luzes: [-0.36, 0, 0.36].map(ox => V(ox, 1.42, 0.17 + 0.27)), porta: V(0, 1.1, 0.17 + 0.18) };
  })();
  // fecha a geometria que o painel acabou de pedir
  lote.fechar(grupo, 16, AND).forEach(m => malhas.push(m));

  // ---------- extras para o roteiro do capitulo ----------
  const extras = {
    painel, portaFrente, gradeTopo, escada: escA, posChaveA, ZF,
    seguranca: { porta: portas.find(p => p.id === 'seg'), janela: new THREE.Vector3(GX, 1.15, PZ - 0.5), janelaDentro: new THREE.Vector3(GX, 0, PZ + 0.6), dentro: new THREE.Vector3(17.75, 0, 21.5), posChaveB, luzChaveB, chaveB: new THREE.Vector3(12.75, 0, 19.2) },
    ligarEscada(on) { escA.rodando = !!on; if (escA.luzChave) escA.luzChave.material = on ? MV.luzVerde : MV.luzVerm; if (on && !somEscada) { const p = new THREE.Vector3(0, 2.5, 7); somEscada = J.T2.som && J.T2.som.escadaLaco ? J.T2.som.escadaLaco(p) : J.audio.laco ? J.audio.laco('vento', p, 0.0001, 4, 1.1) : null; } },
    letreiroFrente: MT.letreiroFrente, lojas: LOJAS, salas: SALAS, AND,
    LADO: nome => { const r = COMODOS.find(q => q[5] === nome); return r ? r[6] : 'c'; }
  };
  const tabuas = vidrosChao.map(([x, z]) => ({ x, y: 0, z }));
  if (J.corrigirCores) J.corrigirCores(grupo);
  luzes('apagada');

  return {
    grupo, camada, yDe, alturaChao, colidir, visao, caminho, pontoAleatorio, comodosAlcancaveis, sonda, alturaLivre, naEscada, esteira,
    comodo: p => { const r = comodo(camada(p.y), p.x, p.z) || (p.z > ZS ? [0, 0, 0, 0, 0, 'Estacionamento'] : null); return r ? r[5] : ''; },
    portas, abrirPorta, esconderijos, spots, interativos, tabuas, janelas: [], dinamicos, luzes, relampago() {}, atualizar, extras,
    // no shopping as "tabuas" sao cacos de vidro; e os sustos de longe falam de lugar de shopping (nao de casa)
    pisarTabua: (tb, v) => { if (J.T2.som && J.T2.som.cacos) J.T2.som.cacos(tb, v); else J.audio.som('tabua', tb, v); },
    legendaTabua: '[cacos de vidro estalando]',
    trocarSusto: txt => ({ '[passos no assoalho]': '[passos no andar de cima]', '[três batidas na parede]': '[três batidas numa porta de aço]', '[uma porta rangendo]': '[uma porta de aço rangendo]', '[algo sendo arrastado]': '[algo sendo arrastado no corredor de serviço]' })[txt] || txt,
    saida: { trancada: true, destrancar() {}, mostrarCadeados() {} }, saiu: () => false,
    superficie: null, lugarSom: p => (p.z > ZS ? 'fora' : 'dentro'), alturaAndar: AND, somTabua: 'garrafa', legendaTabua: '[vidro estalando]',
    mapa: null, escala: 1, distanciaVista: 55,
    semSombraLampadas() { luzesFixas.forEach(l => { l.castShadow = false; }); luzesFixas.length = 0; },
    set verTudo(v) { verTudo = !!v; visKey = ''; }, get verTudo() { return verTudo; },
    spawns: [new THREE.Vector3(-0.7, 0, ZS + 1.4), new THREE.Vector3(0.7, 0, ZS + 1.4), new THREE.Vector3(-0.7, 0, ZS + 2.4), new THREE.Vector3(0.7, 0, ZS + 2.4)],
    spawnMonstro: new THREE.Vector3(0, 0, 48),
    _debug: { colisores, livre, NX, NZ, GX0, GZ0, CEL, COMODOS },
    destruir() { cena.remove(grupo, hemi, lua, lua.target, feixe); if (cena.fog) cena.fog.density = densAntes; if (somEscada) { somEscada.parar(); somEscada = null; } grupo.traverse(o => { if (o.geometry && o.userData.fundido) o.geometry.dispose(); }); }
  };
};
