// Temporada 2 — ROTEIRO do Capitulo 1: SOLAR DAS ACÁCIAS
// abertura (cinema) -> arrombar a porta (QTE) antes da criatura chegar -> correr e se esconder -> ela sobe a escada
// rolante e some -> 5 missoes (painel, alavancas, chaves, as duas chaves juntas, escada rolante) -> grade (QTE) -> cena final.
// Sozinho: o Davi (11 anos) se tranca na sala de seguranca e fala pelo radio (walkie-talkie).
// Em dupla: quem cria a sala e o irmao mais velho (17); o amigo e o Davi (menor: a camera dele fica mais baixa).
// O DISFARCE: a criatura copia quem ela ouviu falar mais alto e chega perto de quem ficou sozinho, com o corpo, a roupa,
// o nome e ate o microfone do amigo. Ela NAO fala com a voz de ninguem: so sussurra (legenda). E assim que se descobre.
window.J = window.J || {};
J.T2 = J.T2 || {};
J.T2.criarRoteiro = function (n, ctx) {
  const cap = J.T2.caps[n - 21] || J.T2.caps[0];
  const S = ctx.partida, casa = ctx.casa, M = ctx.monstro, jog = ctx.jog, P = jog.P, X = casa.extras, UI = J.T2.ui, SOM = J.T2.som, FR = ctx.ferramentas;
  const cena = ctx.cena, host = !ctx.espelho, online = S.modo === 'host' || S.modo === 'cliente', solo = !online;
  const V = (x, y, z) => new THREE.Vector3(x, y, z), AND = X.AND, ZG = X.gradeTopo.zg, ZF = X.ZF;
  const dificil = () => J.modoAudicao === 'dificil';
  const emCena = () => !!(J.cinema && J.cinema.ativa);
  const toque = () => !!(J.toque && J.toque.ativo);
  const acaso = () => Math.random();
  const escolher = l => l[Math.floor(acaso() * l.length)];
  const DAVI_B = { pele: 'pele0', roupa: 'roupa2', chapeu: 'chapeu1', extra: 'extra1', lanterna: 'lant0', cabelo: 'curto', crianca: true };
  const angDif = (a, b) => { let d = a - b; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return d; };
  const plano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const compr = (de, pts) => { let L = 0, u = de; for (const q of pts) { L += u.distanceTo(q); u = q; } return L; };

  // ---------- continuar da ultima missao (sozinho) ----------
  let ck = 0;
  if (solo) {
    const tk = J.cfg.d.t2ck || {};
    if (J._t2continuar) ck = Math.max(0, Math.min(5, tk[n] | 0));
    else if (tk[n] !== undefined) { const c2 = Object.assign({}, tk); delete c2[n]; J.cfg.d.t2ck = c2; J.cfg.salvar(); } // comecou do zero
  }
  const pularAbertura = solo && !ck && !!J._t2pularAbertura; // "Tentar de novo" depois de morrer no comeco: direto para a porta
  J._t2continuar = false; J._t2pularAbertura = false;
  J.T2._ultima = { modo: S.modo, capitulo: n, meuId: S.meuId, nome: S.nome, lista: S.lista };
  const inicio = ck ? { pos: V(0, 0, 24.5), yaw: 0 } : { pos: V(cap.inicio[0], cap.inicio[1], cap.inicio[2]), yaw: cap.inicio[3] };

  // ---------- papeis: quem cria a sala e o irmao mais velho; o amigo e o Davi ----------
  const lista = S.lista || [];
  const protId = solo ? S.meuId : (lista[0] && lista[0].id), daviId = solo ? 'davi' : (lista[1] && lista[1].id) || null;
  const nomeDe = id => id === 'davi' ? 'Davi' : ((lista.find(p => p.id === id) || {}).nome || 'Alguém');
  const bonecoDe = id => id === 'davi' ? DAVI_B : ((lista.find(p => p.id === id) || {}).b || {});
  const escDe = id => (id === daviId ? 0.78 : 1);
  if (S.meuId === daviId) P.escala = 0.8;
  let escalasFeitas = false;

  // ---------- rede ----------
  const enviarTodos = m => { if (online && host) J.rede.transmitir(Object.assign({ t: 't2' }, m)); };
  const enviarHost = m => { if (online && !host) J.rede.enviar(Object.assign({ t: 't2' }, m)); };
  const enviarPara = (id, m) => { if (online && host && id !== S.meuId) J.rede.enviarPara(id, Object.assign({ t: 't2' }, m)); };
  const objetivo = txt => { if (host) ctx.objetivo(txt); };
  const avisoTodos = (txt, s) => { ctx.aviso(txt, s || 3.5); enviarTodos({ k: 'aviso', txt, s: s || 3.5 }); };

  // ---------- estado do capitulo (o anfitriao decide; os amigos copiam) ----------
  const E = { f: 'abertura', tf: 0, mis: 0, painel: false, alav: 0, luz: false, esc: false, grade: 0, chA: false, chB: false, girouA: 0, girouB: 0, alarmeT: 0,
    guiche: false, daviNoGuiche: false, daviNaChave: false, contando: false, retentar: 0, graca: 0, voltou: false, calmo: 0, dicaPainel: false, dicaChave: false, tPassou: -1, avisoPerto: 0 };
  let textoMorteV = '', textoMorteT = 0;
  const marcarMorte = t => { textoMorteV = t; textoMorteT = performance.now(); };

  // ---------- relogio do roteiro (depois de X segundos de jogo) ----------
  const agenda = [];
  const depois = (s, fn) => agenda.push({ t: s, fn });
  // ---------- falas na tela (radio, o Davi do lado, a voz estranha) ----------
  const fila = [];
  const dizer = (quem, txt, tipo, atraso, seg) => fila.push({ quem, txt, tipo: tipo || '', t: atraso || 0, seg });
  const radio = (txt, atraso, seg) => { if (solo) dizer('Davi', txt, 'radio', atraso, seg); };

  // ================= MONTAGEM: trinca da porta, painel, alavancas, macaco de corda =================
  const PORTA = V(0, 1.2, ZF);
  const mats = [];
  const mat = m => { mats.push(m); return m; };
  const malhas = [];
  const poe = o => { cena.add(o); malhas.push(o); return o; };

  // trinca no vidro da porta da frente (cresce a cada chute)
  let trinca = null;
  function montarTrinca() {
    const Rt = J.rng(5151);
    const tx = J.textura(512, 384, (g, w, h) => {
      g.clearRect(0, 0, w, h); const cx = w * 0.46, cy = h * 0.52;
      const gr = g.createRadialGradient(cx, cy, 2, cx, cy, 46); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(0.4, 'rgba(230,240,250,.55)'); gr.addColorStop(1, 'rgba(230,240,250,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, 46, 0, 7); g.fill();
      g.strokeStyle = 'rgba(235,244,255,.9)'; g.lineCap = 'round';
      for (let i = 0; i < 17; i++) { let a = i / 17 * Math.PI * 2 + (Rt() - 0.5) * 0.3, x = cx, y = cy, l = 0; g.lineWidth = 1 + Rt() * 1.6; g.beginPath(); g.moveTo(x, y); while (l < 300) { const s = 8 + Rt() * 20; a += (Rt() - 0.5) * 0.45; x += Math.cos(a) * s; y += Math.sin(a) * s; l += s; g.lineTo(x, y); } g.stroke(); }
      g.lineWidth = 1;
      for (let r = 16; r < 170; r += 20 + Rt() * 16) { g.beginPath(); for (let k = 0; k <= 26; k++) { const a = k / 26 * Math.PI * 2, rr = r * (0.8 + Rt() * 0.4), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.9; if (k === 0 || Rt() < 0.25) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); }
    });
    const m = mat(new THREE.MeshBasicMaterial({ map: tx, transparent: true, opacity: 0, depthWrite: false, fog: true }));
    trinca = poe(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.95), m)); trinca.position.set(-0.25, 1.15, ZF + 0.07);
  }
  function atualizarTrinca() { if (trinca) trinca.material.opacity = Math.min(1, 0.15 + Q.hits / Q.N * 0.85); }

  // painel de energia: porta que abre, 3 alavancas que descem e as luzes que ficam verdes
  const PN = X.painel, pn = { porta: null, abre: 0, alav: [], verdes: [] };
  function montarPainel() {
    const f = PN.frente.clone().setY(0).normalize(), ex = PN.alavancas[2].clone().sub(PN.alavancas[0]).setY(0).normalize();
    const th = Math.atan2(f.x, f.z), sx = (Math.cos(th) * ex.x - Math.sin(th) * ex.z) < 0 ? -1 : 1;
    const g = new THREE.Group(); g.rotation.y = th; const o = PN.alavancas[1].clone().addScaledVector(f, -0.42); o.y = 0; g.position.copy(o); poe(g);
    const mPorta = mat(new THREE.MeshStandardMaterial({ color: 0x4a5048, roughness: 0.55, metalness: 0.6 }));
    const mAviso = mat(new THREE.MeshStandardMaterial({ map: J.textura(256, 256, (c, w, h) => {
      c.fillStyle = '#d8b418'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.beginPath(); c.moveTo(w / 2, 26); c.lineTo(w - 26, h - 70); c.lineTo(26, h - 70); c.closePath(); c.fill();
      c.fillStyle = '#d8b418'; c.beginPath(); c.moveTo(w / 2 + 8, 70); c.lineTo(w / 2 - 22, 128); c.lineTo(w / 2 + 2, 128); c.lineTo(w / 2 - 12, 168); c.lineTo(w / 2 + 26, 112); c.lineTo(w / 2 + 2, 112); c.closePath(); c.fill();
      c.fillStyle = '#111'; c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.fillText('PERIGO', w / 2, h - 40); c.font = 'bold 18px Arial'; c.fillText('ALTA TENSÃO', w / 2, h - 16);
    }), roughness: 0.6 }));
    const cx = (w, h, d, x, y, z, m) => { const me = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); me.position.set(x, y, z); return me; };
    // moldura funda (a porta fica na frente das alavancas)
    g.add(cx(0.04, 1.9, 0.17, -0.7, 1.2, 0.41, mPorta), cx(0.04, 1.9, 0.17, 0.7, 1.2, 0.41, mPorta), cx(1.44, 0.04, 0.17, 0, 2.13, 0.41, mPorta), cx(1.44, 0.04, 0.17, 0, 0.27, 0.41, mPorta));
    const dob = new THREE.Group(); dob.position.set(-0.7 * sx, 0, 0.49); g.add(dob);
    const placa = cx(1.38, 1.84, 0.02, 0.69 * sx, 1.2, 0, mPorta); dob.add(placa);
    const ad = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), mAviso); ad.position.set(0.69 * sx, 1.55, 0.012); dob.add(ad);
    const pux = cx(0.04, 0.16, 0.04, (1.38 - 0.1) * sx, 1.15, 0.03, mat(new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.4, metalness: 0.7 }))); dob.add(pux);
    pn.porta = dob; pn.pux = pux; pn.frente = f; pn.espera = 0; pn.sx = sx;
    // alavancas
    const mHaste = mat(new THREE.MeshStandardMaterial({ color: 0x9a9ca0, roughness: 0.3, metalness: 0.9 })), mBola = mat(new THREE.MeshStandardMaterial({ color: 0xb01010, roughness: 0.35 }));
    const mVerde = mat(new THREE.MeshBasicMaterial({ color: 0x3dff6a }));
    [-0.36, 0, 0.36].forEach((ox, i) => {
      const piv = new THREE.Group(); piv.position.set(ox * sx, 1.2, 0.4); g.add(piv);
      const h = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.17, 8), mHaste); h.position.y = 0.085; piv.add(h);
      const b = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), mBola); b.position.y = 0.17; piv.add(b);
      piv.rotation.x = 0.25; pn.alav.push({ piv, ang: 0.25, alvo: 0.25, espera: 0 });
      // (a luz verde envolve a vermelha inteira: de lado tambem nao aparece)
      const v = cx(0.068, 0.068, 0.086, ox * sx, 1.445, 0.424, mVerde); v.visible = false; g.add(v); pn.verdes.push(v);
    });
  }
  function abrirPainel(silencioso) {
    if (E.painel) return; E.painel = true; pn.abreAlvo = 1;
    if (!silencioso) { J.audio.som('rangido', PN.pos, 0.9); if (SOM) SOM.chaveGiro(PN.pos); }
  }
  function puxarAlavanca(i, silencioso) {
    const bit = 1 << i; if (E.alav & bit) return; E.alav |= bit; if (!E.painel) abrirPainel(true);
    const a = pn.alav[i]; if (a) a.alvo = Math.PI - 0.25;
    if (silencioso) { if (a) { a.ang = a.alvo; a.piv.rotation.x = a.ang; } if (pn.verdes[i]) pn.verdes[i].visible = true; return; }
    if (SOM) depois(a && a.espera > 0 ? 0.24 : 0, () => SOM.alavanca(PN.alavancas[i]));
    depois(0.45, () => { if (pn.verdes[i]) pn.verdes[i].visible = true; });
    ctx.aviso('Alavanca ' + contarAlav() + ' de 3. Foi MUITO alto!', 2.5);
  }
  const contarAlav = () => (E.alav & 1) + ((E.alav >> 1) & 1) + ((E.alav >> 2) & 1);
  function ligarLuzes(silencioso) {
    if (E.luz) return; E.luz = true;
    if (silencioso) { casa.luzes('normal'); return; }
    if (SOM) SOM.energia();
    // as lampadas piscam antes de firmar
    casa.luzes('normal'); depois(0.12, () => casa.luzes('apagada')); depois(0.3, () => casa.luzes('normal')); depois(0.45, () => casa.luzes('apagada')); depois(0.85, () => casa.luzes('normal'));
  }
  function ligarEscada(silencioso) {
    if (E.esc) return; E.esc = true; X.ligarEscada(true);
    if (!silencioso && SOM) SOM.escadaPartida(V(0, 2.5, 7));
  }
  function quebrarPorta(silencioso) {
    if (trinca) { cena.remove(trinca); trinca = null; }
    if (X.portaFrente.quebrada) return;
    X.portaFrente.quebrar();
    if (!silencioso) { J.audio.som('vidroGrande', PORTA); if (SOM) SOM.trinca(PORTA); tremor = 0.14; }
  }

  // macaco de corda (Planeta Brinquedo): toca a musiquinha e bate os pratos por 28 s — a criatura vai atras do barulho
  const spotMac = casa.spots.E1_chao || Object.values(casa.spots).find(s => s.x > 13 && s.z < -5 && s.y < 1);
  const POS_MAC = spotMac ? V(spotMac.x, spotMac.y, spotMac.z) : V(18, 0, -8);
  const mac = { g: null, bracos: [], cab: null, t: 0, recarga: 0, som: null, pulso: 0 };
  function montarMacaco() {
    const g = new THREE.Group(); g.position.copy(POS_MAC); g.rotation.y = -Math.PI / 2; g.scale.setScalar(1.35); poe(g);
    const S2 = (c, r, mt) => mat(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: mt || 0 }));
    const pelo = S2(0x4e321e, 0.95), cara = S2(0xd2aa80, 0.7), colete = S2(0x9a1616, 0.6), ouro = S2(0xc89a3a, 0.25, 0.9), preto = S2(0x0a0a0a, 0.3), tambor = S2(0x1e3a7a, 0.5);
    const es = (r, m, x, y, z, sx2, sy, sz) => { const me = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); me.position.set(x, y, z); me.scale.set(sx2 || 1, sy || 1, sz || 1); return me; };
    const ci = (r0, r1, h, m, x, y, z) => { const me = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, 14), m); me.position.set(x, y, z); return me; };
    g.add(ci(0.075, 0.08, 0.06, tambor, 0, 0.03, 0), ci(0.081, 0.081, 0.008, ouro, 0, 0.062, 0));
    g.add(es(0.062, pelo, 0, 0.14, 0, 1, 1.25, 0.9), ci(0.064, 0.06, 0.07, colete, 0, 0.15, 0));
    [-1, 1].forEach(s => { const p = ci(0.018, 0.016, 0.08, pelo, s * 0.035, 0.09, 0.04); p.rotation.x = 1.3; g.add(p); });
    const cab = new THREE.Group(); cab.position.y = 0.235; g.add(cab); mac.cab = cab;
    cab.add(es(0.052, pelo, 0, 0.02, 0), es(0.038, cara, 0, 0.012, 0.03, 1, 0.85, 0.65), es(0.016, cara, -0.052, 0.03, 0), es(0.016, cara, 0.052, 0.03, 0));
    cab.add(es(0.008, preto, -0.015, 0.028, 0.058), es(0.008, preto, 0.015, 0.028, 0.058), es(0.006, preto, 0, 0.0, 0.06, 1.6, 0.6, 1));
    cab.add(ci(0.022, 0.026, 0.03, colete, 0, 0.072, 0)); { const borla = ci(0.002, 0.002, 0.04, ouro, 0.018, 0.08, 0); borla.rotation.z = 0.9; cab.add(borla); }
    [-1, 1].forEach(s => {
      const b = new THREE.Group(); b.position.set(s * 0.062, 0.18, 0.01); g.add(b);
      const braco = ci(0.014, 0.012, 0.085, pelo, 0, 0, 0.04); braco.rotation.x = Math.PI / 2; b.add(braco);
      const prato = ci(0.042, 0.042, 0.005, ouro, -s * 0.008, 0, 0.085); prato.rotation.z = Math.PI / 2; b.add(prato);
      b.userData.s = s; mac.bracos.push(b);
    });
    // a corda: uma borboleta de latao nas costas
    const corda = new THREE.Group(); corda.position.set(0, 0.15, -0.055); corda.add((() => { const h = ci(0.004, 0.004, 0.04, ouro, 0, 0, -0.018); h.rotation.x = Math.PI / 2; return h; })(), es(0.015, ouro, -0.013, 0, -0.046, 1, 0.8, 0.22), es(0.015, ouro, 0.013, 0, -0.046, 1, 0.8, 0.22)); g.add(corda); mac.corda = corda;
    mac.g = g;
  }
  function tocarMacaco() {
    mac.t = 28; mac.recarga = 0; mac.pulso = 0;
    if (mac.som && mac.som.parar) mac.som.parar();
    mac.som = SOM ? SOM.macaco(POS_MAC, 28) : null;
  }

  // luzes das chaves de comando (A: pe da escada rolante; B: sala de seguranca)
  const mVerdeCh = mat(new THREE.MeshBasicMaterial({ color: 0x3dff6a }));
  const luzA = X.escada.luzChave, luzB = X.seguranca.luzChaveB, vermA = luzA && luzA.material, vermB = luzB && luzB.material;
  function marcarChaves() { if (luzA && !E.esc) luzA.material = E.girouA ? mVerdeCh : vermA; if (luzB) luzB.material = (E.girouB || E.esc) ? mVerdeCh : vermB; }

  // ================= DAVI (sozinho): o irmao pequeno, controlado pelo roteiro =================
  const NPC = solo ? { A: J.T2.cenas.ator(cena, DAVI_B, 0.78), pos: V(0.95, 0, 33.35), ry: 0, rota: [], vel: 0, velAlvo: 0, olhar: null, visivel: true, trancar: false, aoChegar: null, corrida: 0 } : null;
  const SEG = X.seguranca, PORTA_SEG = SEG.porta;
  const naSala = p => p.x > 12.1 && p.x < 23.5 && p.z > 17.15 && p.z < 28.5 && p.y < 2;
  function npcIr(dest, vel, chegou) {
    if (!NPC) return; NPC.rota = casa.caminho(NPC.pos, dest); NPC.velAlvo = vel; NPC.aoChegar = chegou || null; NPC.olhar = null;
    if (!NPC.rota.length) { NPC.pos.copy(dest); if (chegou) { NPC.aoChegar = null; chegou(); } }
  }
  function abrirPortaPerto(p, r, forte) {
    for (const po of casa.portas) {
      if (po.aberta || po.trancada || !po.col || Math.abs(po.y - p.y) > 1.2) continue;
      if (Math.hypot(po.x - p.x, po.z - p.z) > r) continue;
      if (!casa.abrirPorta(po.id, true, forte)) continue;
      J.audio.som(forte ? 'batida' : 'rangido', V(po.x, po.y + 1.1, po.z), forte ? 1 : 0.6);
      if (online && host) J.rede.transmitir({ t: 'porta', id: po.id, a: 1, m: forte ? 1 : 0 });
    }
  }
  function npcAtualizar(dt, t) {
    if (!NPC) return; let mov = 0;
    if (NPC.rota.length) {
      const p = NPC.rota[0], dx = p.x - NPC.pos.x, dz = p.z - NPC.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.3) NPC.rota.shift();
      else {
        NPC.vel += (NPC.velAlvo - NPC.vel) * Math.min(1, dt * 5); const s = Math.min(d, NPC.vel * dt);
        NPC.pos.x += dx / d * s; NPC.pos.z += dz / d * s; NPC.ry += angDif(Math.atan2(-dx, -dz), NPC.ry) * Math.min(1, dt * 9); mov = 1;
        abrirPortaPerto(NPC.pos, 1.3, false);
      }
      NPC.pos.y = casa.alturaChao(NPC.pos.x, NPC.pos.z, NPC.pos.y);
      if (!NPC.rota.length) { NPC.vel = 0; const f = NPC.aoChegar; NPC.aoChegar = null; if (f) f(); }
    } else if (NPC.olhar) NPC.ry += angDif(Math.atan2(-(NPC.olhar.x - NPC.pos.x), -(NPC.olhar.z - NPC.pos.z)), NPC.ry) * Math.min(1, dt * 4);
    // trancar a sala de seguranca (so quando voce nao esta la dentro nem na porta)
    if (NPC.trancar && PORTA_SEG && naSala(NPC.pos) && !naSala(P.pos) && Math.hypot(P.pos.x - PORTA_SEG.x, P.pos.z - PORTA_SEG.z) > 1.4) {
      if (PORTA_SEG.aberta) casa.abrirPorta(PORTA_SEG.id, false);
      PORTA_SEG.trancada = true; NPC.trancar = false; J.audio.som('chave', V(PORTA_SEG.x, 1.1, PORTA_SEG.z), 0.8);
    }
    NPC.corrida = NPC.vel > 3.4 ? Math.min(1, (NPC.vel - 3.4) / 1.4) : 0;
    if (NPC.visivel && !emCena()) { NPC.A.em(NPC.pos, NPC.ry, dt, mov, NPC.corrida, t); const bn = NPC.A.bn; if (bn.medo && bn.choro) { bn.medo(0.35 + 0.65 * NPC.corrida); bn.choro(0.12 + 0.25 * NPC.corrida); } } else NPC.A.sumir();
  }
  function npcFugir() { // da porta da frente ate a sala de seguranca, e tranca
    npcIr(V(14.5, 0, 16.0), 5.0, () => { npcIr(V(17.4, 0, 21.2), 3.2, () => { NPC.trancar = true; NPC.olhar = V(17.75, 1, 23); }); });
  }
  function destrancarSala() { if (PORTA_SEG) { PORTA_SEG.trancada = false; if (NPC) NPC.trancar = false; } }

  // ================= A CRIATURA: a IA de sempre, um modo "roteiro" (anda por um caminho) e desligada =================
  const iaOrig = M.atualizarIA;
  let modoIA = 'off', rota = [], rotaVel = 2, aoChegarM = null, pegaNoRoteiro = true, sentidosNoRoteiro = true;
  M.atualizarIA = function (dt, jogadores) {
    if (modoIA === 'ia') return iaOrig(dt, jogadores);
    if (!M.ativo) { M.vel = 0; return; }
    if (modoIA === 'roteiro') return passoRoteiro(dt, jogadores);
    M.vel = modoIA === 'linha' ? M.vel : 0;
  };
  function irRoteiro(dest, vel, chegou, estado, op) {
    rota = casa.caminho(M.pos, dest); rotaVel = vel; aoChegarM = chegou || null; modoIA = 'roteiro'; if (M.zerar) M.zerar();
    pegaNoRoteiro = !(op && op.semPegar); sentidosNoRoteiro = !(op && op.surdo);
    if (estado) M.aplicarRede({ st: estado });
    return rota.length > 0;
  }
  function pegarNoRoteiro(id) { M.aplicarRede({ st: 'comendo' }); M.pausa = 3.2; M.caminho = []; modoIA = 'ia'; FR.matar(id); }
  function passoRoteiro(dt, jogadores) {
    if (sentidosNoRoteiro && M.estado === 'cacando') { modoIA = 'ia'; return iaOrig(dt, jogadores); } // ouviu alguem no caminho: vai atras
    for (const j of jogadores) {
      if (!j.vivo || j.escondido || Math.abs(j.pos.y - M.pos.y) > 1.2) continue;
      const d = Math.hypot(j.pos.x - M.pos.x, j.pos.z - M.pos.z);
      if (d < 1.15 && pegaNoRoteiro) { pegarNoRoteiro(j.id); return; }
      if (sentidosNoRoteiro && d < 2.8 && (!j.agachado || j.barulho > 0.12)) { modoIA = 'ia'; M.ouvir(j.pos, (J.LIMIAR || 0.4) + 0.1, j.id); return; }
    }
    while (rota.length && Math.hypot(rota[0].x - M.pos.x, rota[0].z - M.pos.z) < 0.35) rota.shift();
    if (!rota.length) { M.vel = 0; const f = aoChegarM; aoChegarM = null; if (f) f(); return; }
    const p = rota[0], dx = p.x - M.pos.x, dz = p.z - M.pos.z, d = Math.hypot(dx, dz);
    const dr = angDif(Math.atan2(dx, dz), M.ry); M.ry += Math.max(-6 * dt, Math.min(6 * dt, dr));
    M.vel += (rotaVel - M.vel) * Math.min(1, dt * 3);
    const s = Math.min(d, M.vel * dt * Math.max(0.25, Math.cos(Math.min(Math.abs(dr), Math.PI / 2))));
    M.pos.x += dx / d * s; M.pos.z += dz / d * s;
    abrirPortaPerto(M.pos, 1.2, true);
    M.pos.y = casa.alturaChao(M.pos.x, M.pos.z, M.pos.y);
  }
  // ouviu de longe (alavanca, alarme, a escada rolante ligando): corre ate o lugar, de qualquer distancia
  function chamar(p, quem) {
    if (!M.ativo || M.morto) return; const ag = performance.now();
    modoIA = 'ia'; M.som = { p: p.clone(), forca: 1, prioridade: 1.2, t: ag, quem: quem || null, voz: false };
    M.pressa = 1; M.pontos = []; M.buscar = true; M.reacao = 0.35;
    M.aplicarRede({ st: 'cacando' });
    M.caminho = casa.caminho(M.pos, p); M.recalc = 0.4; M.ultCaminho = ag;
  }
  const luzFalso = new THREE.SpotLight(0xfff1d6, 0, 20, J.perfilLanterna ? 0.85 : 0.42, J.perfilLanterna ? 1 : 0.5, 1.4); S.luzesExtra = [luzFalso]; luzFalso.position.set(0, -60, 0); cena.add(luzFalso, luzFalso.target);
  const PARQUE = V(-9, AND, -14); // longe, la em cima (varanda norte do 1o andar)
  function voltarCriatura(p, quem) {
    if (E.voltou) { if (p) { if (M.ativo) M.ouvir(p, 1, quem || null); } return; }
    if (DISF.ativo) return;
    E.voltou = true; M.ativo = true; modoIA = 'ia'; M.teleportar(V(-1.0, AND, -0.8)); M.ry = 0;
    if (p) chamar(p, quem);
    else { M.aplicarRede({ st: 'vagando' }); M.caminho = casa.caminho(M.pos, V(1.2, 0, 14.6)); }
    DISF.cd = solo && DISF.primeiro ? 16 : 28;
    if (solo) radio(p ? 'Mano… ele ouviu! Ele tá descendo a escada rolante correndo!' : 'Mano… ele voltou. Tá descendo a escada rolante… devagar.', 0.4);
    else avisoTodos('[passos pesados na escada rolante] Ele voltou.', 4);
  }

  // ================= O DISFARCE =================
  const DISF = { ativo: false, F: null, copia: null, vitima: null, t: 0, cd: 9999, estado: '', k: 0, luzT: 0, brecha: 0, colado: 0, longeT: 0, falaT: 2.5, rota: [], rotaT: 0, primeiro: true, envT: 0, alvo: V(0, 0, 0), passo: 0, falouLuz: false, nome: '' };
  const pontos = new Map(); // "quem a criatura ouviu mais alto" (decai devagar)
  let tPontos = 0;
  function olhoDe(e, id) { return V(e.pos.x, e.pos.y + (e.a ? 1.0 : 1.62) * (id === daviId ? 0.8 : 1), e.pos.z); }
  function frenteDe(e) { const cp = Math.cos(e.rx || 0); return V(-Math.sin(e.ry) * cp, Math.sin(e.rx || 0), -Math.cos(e.ry) * cp); }
  function cabecaFalso() { return V(DISF.F.pos.x, DISF.F.pos.y + 1.5 * DISF.F.escala, DISF.F.pos.z); }
  const LINHAS = {
    davi: ['Mano… me espera. Não me deixa aqui sozinho.', 'A porta da sala abriu sozinha… eu vim te procurar.', 'Fica comigo… eu não vou mais sair do seu lado.', 'Por que você tá me olhando assim?', 'Vem… achei um lugar seguro.'],
    paraIrmao: ['Mano… sou eu. Fica perto de mim.', 'Eu tô com medo… me dá a mão.', 'Achei um lugar seguro… vem comigo.', 'Não fala alto… ele tá ouvindo.', 'Por que você tá me olhando assim?', 'Vem… por aqui é mais rápido.'],
    paraDavi: ['Davi… vem cá. Sou eu.', 'Fica do meu lado, eu te protejo.', 'Shhh… não fala nada. Chega mais perto.', 'Achei a saída… vem comigo.', 'Me dá a mão, Davi.'],
    luz: 'Tira essa luz da minha cara…'
  };
  function linhasDe(copia) { return copia === 'davi' ? LINHAS.davi : copia === daviId ? LINHAS.paraIrmao : copia === protId ? LINHAS.paraDavi : LINHAS.paraIrmao; }
  function escolherAlvos() {
    const todos = [...S.estados.values()], vivos = todos.filter(e => e.vivo && !e.esc);
    if (!vivos.length) return null;
    if (solo) return { copia: 'davi', vitima: S.meuId };
    let copia = null, melhor = -1;
    for (const e of todos) { const p = pontos.get(e.id) || 0; if (p > melhor) { melhor = p; copia = e.id; } }
    if (melhor < 0.15) { let dm = 1e9; for (const e of todos) { const d = e.pos.distanceTo(M.pos); if (d < dm) { dm = d; copia = e.id; } } } // ninguem falou: copia quem esta mais perto dele
    const outros = vivos.filter(e => e.id !== copia);
    if (!outros.length) return null; // so sobrou quem ele copiou: nao tem para quem mentir
    const ce = S.estados.get(copia); let vit = outros[0];
    if (ce) { let dm = -1; for (const e of outros) { const d = e.pos.distanceTo(ce.pos); if (d > dm) { dm = d; vit = e; } } if (ce.vivo && dm < 12) return null; } // juntos: nao da para enganar
    return { copia, vitima: vit.id };
  }
  function podeDisfarcar() {
    return M.ativo && !M.morto && modoIA === 'ia' && ['vagando', 'procurando', 'ouvindo'].includes(M.estado) && !M.modo && !(M.tetoK > 0) && !(M.sup && M.sup.ativo) && /^m[1-4]$/.test(E.f) && !emCena() && S.sustoT <= 0 && !UI.qteAtivo && !E.contando;
  }
  function tentarDisfarce() {
    const a = escolherAlvos(); if (!a) return false;
    const v = S.estados.get(a.vitima); if (!v || !v.vivo) return false;
    const d = plano(v.pos, M.pos); if (d < 8 || d > 32) return false;
    if (casa.visao(olhoDe(v, a.vitima), V(M.pos.x, M.pos.y + 1.6, M.pos.z))) return false; // a vitima nao pode ver a troca
    if (!casa.caminho(M.pos, v.pos).length) return false;
    iniciarDisfarce(a.copia, a.vitima, M.pos.clone(), M.ry + Math.PI);
    return true;
  }
  function criarFalsoLocal(copia, vitima, p, ry) {
    if (DISF.F) DISF.F.destruir();
    DISF.copia = copia; DISF.vitima = vitima; DISF.nome = nomeDe(copia);
    const npc = copia === 'davi'; // sozinho: igual ao Davi do jogo (sem nome em cima e sem microfone)
    DISF.F = J.T2.criarFalso(cena, { b: bonecoDe(copia), escala: escDe(copia), nome: npc ? '' : DISF.nome, id: copia, luz: true, luzExterna: luzFalso, mic: !npc });
    DISF.F.colocar(p, ry); DISF.alvo.copy(p); DISF.k = 0; DISF.ativo = true; DISF.estado = 'chegando'; DISF.passo = 0;
  }
  function iniciarDisfarce(copia, vitima, p, ry) {
    criarFalsoLocal(copia, vitima, p, ry);
    DISF.t = 0; DISF.luzT = 0; DISF.brecha = 0; DISF.colado = 0; DISF.longeT = 0; DISF.falaT = 2.0; DISF.rota = []; DISF.rotaT = 0; DISF.falouLuz = false;
    M.ativo = false; modoIA = 'off'; M.caminho = []; M.som = null; if (M.zerar) M.zerar();
    enviarTodos({ k: 'fk', c: copia, v: vitima, x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), ry: +ry.toFixed(2) });
  }
  function falarFalso(txt) {
    if (!DISF.F) return; const vit = DISF.vitima, pos = DISF.F.pos;
    if (vit === S.meuId) { UI.fala(DISF.nome, txt, ''); J.audio.som('sussurro', V(pos.x, pos.y + 1.4, pos.z), 0.9, 'monstro'); DISF.F.falar(2.8); }
    else enviarPara(vit, { k: 'fala', q: DISF.nome, txt });
  }
  function desfazerFalso() { if (DISF.F) { DISF.F.destruir(); DISF.F = null; } DISF.ativo = false; DISF.estado = ''; DISF.k = 0; }
  function acabarDisfarce(como) { // 'revela' | 'morde' | 'some'
    const F = DISF.F; if (!F) { DISF.ativo = false; return; }
    const v = S.estados.get(DISF.vitima), p = F.pos.clone();
    desfazerFalso(); enviarTodos({ k: 'fz' });
    M.ativo = true; M.teleportar(p); modoIA = 'ia';
    if (v) M.ry = Math.atan2(v.pos.x - p.x, v.pos.z - p.z);
    DISF.cd = 42 + acaso() * 10; DISF.primeiro = false;
    if (como === 'morde') {
      M.aplicarRede({ st: 'comendo' }); M.pausa = 3.2; M.caminho = [];
      marcarMorte(DISF.copia === 'davi' ? 'Aquele não era o Davi. O Davi de verdade nunca saiu da sala.' : 'Aquele não era ' + nomeDe(DISF.copia) + '. Ele imitou ' + (DISF.copia === daviId ? 'o seu irmão' : 'o seu amigo') + '.');
      if (SOM) SOM.mordida(p); enviarTodos({ k: 'fx', e: 'morde', a: [+p.x.toFixed(2), +p.y.toFixed(2), +p.z.toFixed(2)] });
      if (v && v.vivo) FR.matar(DISF.vitima);
    } else if (como === 'revela') {
      // urra e fica 1,7 s se contorcendo (a pele "caindo"): da tempo de quem descobriu correr
      M.urrar(); if (v) { chamar(v.pos, DISF.vitima); M.reacao = 1.7; }
    } else { M.aplicarRede({ st: 'vagando' }); M.caminho = []; }
  }
  function atualizarDisfarceHost(dt) {
    // quem a criatura ouviu mais alto (voz e barulho), pesado pela distancia ate ela
    tPontos -= dt;
    if (tPontos <= 0) {
      tPontos = 0.25; const ref = DISF.F ? DISF.F.pos : M.pos;
      for (const e of S.estados.values()) { const pr = Math.max(0, 1 - e.pos.distanceTo(ref) / 45), nv = e.vivo ? (e.nv || 0) : 0; pontos.set(e.id, (pontos.get(e.id) || 0) * 0.985 + (nv > 0.12 ? nv * pr : 0)); }
    }
    if (!DISF.ativo) {
      DISF.cd -= dt;
      if (DISF.cd <= 0 && podeDisfarcar()) { if (!tentarDisfarce()) DISF.cd = 2.5; }
      return;
    }
    const F = DISF.F, v = S.estados.get(DISF.vitima); if (!F) { DISF.ativo = false; return; }
    DISF.t += dt;
    if (!v || !v.vivo || v.esc) { acabarDisfarce('some'); return; }
    // morph da revelacao/mordida
    if (DISF.estado === 'revelando' || DISF.estado === 'mordendo') {
      const dur = DISF.estado === 'mordendo' ? 0.45 : 0.85; DISF.k = Math.min(1, DISF.k + dt / dur);
      F.ry = Math.atan2(-(v.pos.x - F.pos.x), -(v.pos.z - F.pos.z));
      if (DISF.k >= 1) acabarDisfarce(DISF.estado === 'mordendo' ? 'morde' : 'revela');
      return;
    }
    const olho = olhoDe(v, DISF.vitima), cab = cabecaFalso(), para = cab.clone().sub(olho), dist = para.length(), dh = plano(v.pos, F.pos);
    const ang = Math.acos(Math.max(-1, Math.min(1, para.dot(frenteDe(v)) / (dist || 1)))) * 180 / Math.PI;
    const vendo = ang < 75;
    // anda ate a vitima (como alguem que conhece o caminho) e para a ~2 m
    DISF.rotaT -= dt;
    if (DISF.rotaT <= 0) { DISF.rotaT = 0.8; DISF.rota = dh > 2.3 ? casa.caminho(F.pos, v.pos) : []; DISF.vis = casa.visao(olho, cab); }
    let vel = dh > 9 ? 4.0 : dh > 2.3 ? 1.9 : 0;
    if (vel && DISF.rota.length) {
      while (DISF.rota.length > 1 && plano(DISF.rota[0], F.pos) < 0.3) DISF.rota.shift();
      const p = DISF.rota[0], dx = p.x - F.pos.x, dz = p.z - F.pos.z, d = Math.hypot(dx, dz);
      if (d > 0.01) { const s = Math.min(d, vel * dt); F.pos.x += dx / d * s; F.pos.z += dz / d * s; F.ry = Math.atan2(-dx, -dz); }
      F.pos.y = casa.alturaChao(F.pos.x, F.pos.z, F.pos.y); abrirPortaPerto(F.pos, 1.2, false);
    } else F.ry = Math.atan2(-(v.pos.x - F.pos.x), -(v.pos.z - F.pos.z));
    F.rx = Math.atan2((olho.y - 0.1) - cab.y, Math.max(0.5, dh));
    // sussurra de vez em quando (nunca com a voz de verdade)
    DISF.falaT -= dt;
    if (DISF.falaT <= 0 && dh < 8) {
      DISF.falaT = 7 + acaso() * 3.5;
      if (DISF.copia === 'davi' && DISF.primeiro && !DISF.falouPrimeira) { DISF.falouPrimeira = true; falarFalso('Eu saí da sala… fiquei com medo sozinho.'); radio('Mano?! Eu ainda tô na sala de segurança! Esse aí NÃO sou eu!!', 3.5, 6); depois(4.2, () => ctx.aviso('Não deixe ele chegar perto. Aponte a lanterna no rosto dele… ou fuja.', 5)); }
      else falarFalso(escolher(linhasDe(DISF.copia)));
    }
    // 1) lanterna no rosto por 2,2 s: a pele "nao aguenta" e ele se revela
    // (15 graus = o miolo do facho da lanterna)
    if (v.l && ang < 15 && dist < 9 && DISF.vis) { DISF.luzT += dt; if (DISF.luzT > 0.7 && !DISF.falouLuz) { DISF.falouLuz = true; falarFalso(LINHAS.luz); } }
    else DISF.luzT = Math.max(0, DISF.luzT - dt * 0.5);
    if (DISF.luzT >= 2.2) { revelar('Ele não aguentou a luz. CORRA!'); return; }
    // 2) o original chegou perto (dois iguais no mesmo lugar): revela
    if (DISF.copia !== 'davi') { const c = S.estados.get(DISF.copia); if (c && c.vivo && c.pos.distanceTo(F.pos) < 7 && casa.visao(olhoDe(c, DISF.copia), cab)) { revelar('Dois iguais no mesmo lugar… um é ELE. CORRA!'); return; } }
    // 3) a vitima gritou perto dele
    if ((v.nv || 0) > (J.LIMIAR || 0.4) + 0.25 && dh < 6) { revelar('Ele se revelou! CORRA!'); return; }
    // 4) brecha: perto e voce olhando para outro lado (ou colado demais por muito tempo) = mordida
    if (dh < 2.2 && !vendo) DISF.brecha += dt; else DISF.brecha = Math.max(0, DISF.brecha - dt);
    if (dh < 1.6) DISF.colado += dt; else DISF.colado = Math.max(0, DISF.colado - dt * 0.5);
    if (DISF.brecha >= (DISF.primeiro ? 2.0 : 1.2) || DISF.colado >= 4) { DISF.estado = 'mordendo'; DISF.k = 0; if (SOM) SOM.morph(F.pos); fxTodos('morph'); return; }
    // 5) demorou demais: se revela; 6) a vitima foi para muito longe: some sem ninguem ver
    if (DISF.t > 55) { revelar('Ele cansou de fingir. CORRA!'); return; }
    if (dh > 25) DISF.longeT += dt; else DISF.longeT = 0;
    if (DISF.longeT > 12) acabarDisfarce('some');
  }
  function revelar(txt) {
    if (!DISF.F || DISF.estado === 'revelando' || DISF.estado === 'mordendo') return;
    DISF.estado = 'revelando'; DISF.k = 0; if (SOM) SOM.morph(DISF.F.pos); fxTodos('morph');
    const vit = DISF.vitima; if (vit === S.meuId) ctx.aviso(txt, 3.5); else enviarPara(vit, { k: 'aviso', txt, s: 3.5 });
    if (S.ultimoAviso) S.ultimoAviso[vit] = performance.now() + 2500; // o "CORRA!" fica na tela (sem o "Ele ouviu voce" por cima)
    if (solo && DISF.primeiro) radio('Presta atenção: eu NUNCA saio daqui sem te chamar no rádio antes.', 6);
  }
  // falso nos amigos: so desenha (a posicao vem do anfitriao 10 vezes por segundo)
  function animarFalso(dt, t) {
    const F = DISF.F; if (!F) return;
    if (!host) F.morph(DISF.k);
    else if (DISF.k > 0) F.morph(DISF.k);
    F.animar(dt, t, host ? null : DISF.alvo, emCena());
    if (host) { F.grupo.position.copy(F.pos); }
    F.mostrarNome(F.pos.distanceTo(P.pos) < 12);
    // passos (crianca: leves e rapidos)
    DISF.passo += F.vel * dt;
    if (DISF.passo > (F.escala < 0.9 ? 1.15 : 1.6)) { DISF.passo = 0; const pp = V(F.pos.x, F.pos.y + 0.1, F.pos.z); if (F.escala < 0.9 && SOM) SOM.passoLeve(pp); else J.audio.passo(0.35, pp); }
    if (host && online) { DISF.envT -= dt; if (DISF.envT <= 0) { DISF.envT = 0.1; enviarTodos({ k: 'fp', x: +F.pos.x.toFixed(2), y: +F.pos.y.toFixed(2), z: +F.pos.z.toFixed(2), ry: +F.ry.toFixed(2), rx: +F.rx.toFixed(2), m: +DISF.k.toFixed(2) }); } }
  }

  // ================= EFEITOS QUE TODOS VEEM (o anfitriao faz e manda) =================
  function fxTodos(e, a, b) { aplicarFx(e, a, b); enviarTodos({ k: 'fx', e, a, b }); }
  function aplicarFx(e, a, b) {
    switch (e) {
      case 'painel': abrirPainel(false); break;
      case 'alav': puxarAlavanca(a | 0, false); break;
      case 'luz': ligarLuzes(false); break;
      case 'mac': tocarMacaco(); break;
      case 'giro': { const pB = a === 'B'; if (!host) { if (pB) E.girouB = b ? 1 : 0; else E.girouA = b ? 1 : 0; } else if (b) { if (pB) E.girouB = E.girouB || 0.001; else E.girouA = E.girouA || 0.001; } marcarChaves(); if (b && SOM) SOM.chaveGiro(pB ? SEG.posChaveB : X.posChaveA); break; }
      case 'alarme': E.girouA = 0; E.girouB = 0; marcarChaves(); if (SOM) { SOM.alarme(SEG.posChaveB, 9); SOM.alarme(X.posChaveA, 9); } break;
      case 'esc': ligarEscada(false); break;
      case 'gq': E.grade = +a || 0; X.gradeTopo.alvo = E.grade; if (SOM) SOM.chaveGiro(X.gradeTopo.pos); break;
      case 'gok': UI.pararQTE(); E.grade = 1; X.gradeTopo.alvo = 1; if (SOM) SOM.grade(X.gradeTopo.pos, 0.7); break;
      case 'gfalha': UI.pararQTE(); ctx.aviso('A grade travou!', 2.5); break;
      case 'bate': if (SOM) SOM.grita(V(0, AND + 1.2, ZG)); tremor = 0.12; break;
      case 'guiche': J.audio.som('chave', SEG.janela, 0.9); break;
      case 'morph': if (!host && DISF.F && SOM) SOM.morph(DISF.F.pos); break;
      case 'morde': if (!host && Array.isArray(a) && SOM) SOM.mordida(V(+a[0] || 0, +a[1] || 0, +a[2] || 0)); break;
      case 'qfim': UI.pararQTE(); break;
    }
  }

  // ================= QTE DA PORTA =================
  const ROTA_QTE = [V(-40, 0, 55.6), V(-12, 0, 50), V(-2, 0, 36.6), V(-0.45, 0, 34.7)];
  const Q = { N: solo ? 7 : 10, hits: 0, prog: 0, T: solo ? 16 : 18, len: 0, ativo: false, envT: 0 };
  Q.len = compr(ROTA_QTE[0], ROTA_QTE.slice(1));
  let tremor = 0;
  const FALAS_PORTA = ['Mais forte!', 'Tá rachando!', 'Ele tá vindo, mano!!', 'Rápido! Rápido!', 'Chuta de novo!'];
  function abrirQTEPorta() {
    P.travado = true; Q.ativo = true; if (!trinca && !X.portaFrente.quebrada) montarTrinca();
    UI.iniciarQTE({
      titulo: 'ARROMBE A PORTA!', sub: toque() ? 'Toque no botão vermelho assim que ele aparecer!' : 'Aperte a tecla que aparecer, na hora!',
      modo: 'sequencia', n: 999, janela: dificil() ? 1.2 : 1.5, rotuloToque: 'CHUTAR!',
      perigo: () => Q.prog, textoPerigo: p => p > 0.78 ? 'ELE ESTÁ CHEGANDO!' : p > 0.45 ? 'Ele está atravessando o estacionamento…' : 'Ele está vindo pela estrada…',
      contador: () => 'Porta: ' + Q.hits + ' de ' + Q.N,
      aoAcerto: () => { SOM && SOM.chute(PORTA, 1); tremor = 0.09; X.portaFrente.bate(1); if (host) acertoQTE(S.meuId); else enviarHost({ k: 'qh' }); },
      aoErro: () => { if (host) erroQTE(); else enviarHost({ k: 'qe' }); }
    });
    if (NPC) { dizer('Davi', 'Chuta! Chuta essa porta!', '', 0.2); NPC.olhar = V(0, 1, ZF); }
  }
  function acertoQTE(quem) {
    if (!Q.ativo) return; Q.hits++; atualizarTrinca(); if (SOM) SOM.trinca(PORTA);
    if (quem !== S.meuId) { X.portaFrente.bate(0.9); if (SOM) SOM.chute(PORTA, 0.9); }
    enviarTodos({ k: 'qp', h: Q.hits, p: +Q.prog.toFixed(3), q: quem });
    if (NPC && Q.hits % 2 === 0 && Q.hits < Q.N) dizer('Davi', escolher(FALAS_PORTA), '', 0);
    if (Q.hits >= Q.N) sucessoQTE();
  }
  function erroQTE() { if (!Q.ativo) return; Q.prog = Math.min(1, Q.prog + 2.5 / Q.len); enviarTodos({ k: 'qp', h: Q.hits, p: +Q.prog.toFixed(3) }); }
  function sucessoQTE() { Q.ativo = false; UI.pararQTE(); enviarTodos({ k: 'fx', e: 'qfim' }); setFase('fuga'); hostFuga(); }
  function falhaQTE() {
    Q.ativo = false; UI.pararQTE(); enviarTodos({ k: 'fx', e: 'qfim' });
    const fimR = ROTA_QTE[ROTA_QTE.length - 1]; M.pos.copy(fimR); M.ativo = true; modoIA = 'ia'; M.aplicarRede({ st: 'comendo' }); M.pausa = 3.2;
    marcarMorte('A criatura chegou antes de a porta abrir.'); setFase('morte');
    for (const e of S.estados.values()) if (e.vivo) FR.matar(e.id);
  }
  function hostFuga() {
    M.ativo = true; M.som = null; M.pontos = []; M.caminho = [];
    chamar(V(0, 0, ZF + 1.2), null); // ouviu o vidro estourar: vem correndo
    E.calmo = 0; objetivo('CORRA para dentro e se esconda! (E perto de um armário, provador ou balcão)');
    if (NPC) { dizer('Davi', 'Corre! Eu vou pra sala de segurança!', '', 0.3); npcFugir(); }
  }

  // ================= QTE DA GRADE =================
  const G = { N: solo ? 10 : 14, hits: 0, T: 4.6, t: 0, ativo: false };
  // no alto da pista que sobe, logo antes da grade (do lado da escada): a criatura nunca passa dela
  const ZA_GRADE = ZG + 0.75, ALVO_GRADE = V(-1, casa.alturaChao(-1, ZA_GRADE, AND), ZA_GRADE);
  const passaGrade = r => r.some(q => q.y > AND - 0.7 && q.z < ZG + 0.35);
  function abrirQTEGrade() {
    P.travado = true;
    UI.iniciarQTE({
      titulo: 'BAIXE A GRADE!', sub: toque() ? 'Toque sem parar no botão!' : 'Aperte ESPAÇO sem parar!', modo: 'martelar', n: 999, tempo: G.T + 3, teclaFixa: 'Space', rotuloToque: 'PUXAR!',
      perigo: () => Math.min(1, E.tf / G.T), textoPerigo: () => 'ELE ESTÁ SUBINDO A ESCADA!', contador: () => 'Grade: ' + Math.round(E.grade * 100) + '%',
      aoAcerto: () => { if (host) acertoGrade(S.meuId); else enviarHost({ k: 'gh' }); }, aoErro: () => {}
    });
  }
  function iniciarGrade() {
    setFase('grade'); G.hits = 0; G.t = 0; G.ativo = true;
    if (DISF.ativo) acabarDisfarce('some');
    const alvo = ALVO_GRADE.clone();
    if (!M.ativo) { M.ativo = true; M.teleportar(V(-1, 0, 17.5)); }
    let r = casa.caminho(M.pos, alvo), L = compr(M.pos, r);
    if (!r.length || L > 24 || passaGrade(r) || M.pos.y > AND - 0.5 && M.pos.z < ZG + 0.35) { M.teleportar(V(-1, 0, 17.5)); r = casa.caminho(M.pos, alvo); L = compr(M.pos, r); }
    modoIA = 'roteiro'; rota = r; rotaVel = Math.max(1.4, Math.min(6, (L - 0.3) / G.T)); aoChegarM = null; pegaNoRoteiro = false; sentidosNoRoteiro = false; if (M.zerar) M.zerar(); M.aplicarRede({ st: 'cacando' }); M.modo = 'quatro';
    if (NPC) dizer('Davi', 'FECHA A GRADE!!', '', 0.1);
  }
  function acertoGrade() {
    if (!G.ativo) return; G.hits++; fxTodos('gq', Math.min(1, G.hits / G.N));
    if (G.hits >= G.N) sucessoGrade();
  }
  function sucessoGrade() {
    G.ativo = false; fxTodos('gok');
    // a criatura chega e bate na grade fechada; depois, a cena final
    let bateu = false;
    const bater = () => {
      if (bateu || E.f !== 'grade') return; bateu = true;
      if (plano(M.pos, ALVO_GRADE) > 1.6 || Math.abs(M.pos.y - AND) > 0.6) M.teleportar(ALVO_GRADE.clone());
      rota = []; aoChegarM = null; M.ry = Math.PI; M.vel = 0; M.modo = ''; modoIA = 'off'; fxTodos('bate');
      depois(0.9, () => { setFase('final'); enviarTodos({ k: 'cena' }); tocarFinal(); });
    };
    rotaVel = Math.max(rotaVel, 5.5); aoChegarM = bater;
    if (!rota.length) depois(0.5, bater);
    depois(4, bater); // (seguranca: se ela travou no caminho)
  }
  function falhaGrade() {
    G.ativo = false; fxTodos('gfalha'); marcarMorte('A grade não desceu a tempo.');
    // passa por baixo da grade e pega quem esta mais perto, um por um
    pegaNoRoteiro = true; const vivos = [...S.estados.values()].filter(e => e.vivo);
    if (vivos.length) { rota = [vivos[0].pos.clone()]; rotaVel = 5; modoIA = 'roteiro'; aoChegarM = () => { for (const e of S.estados.values()) if (e.vivo) FR.matar(e.id); }; }
    setFase('morte');
  }

  // ================= CENA FINAL =================
  function tocarFinal() {
    UI.pararQTE(); UI.limparFalas(); P.travado = false; desfazerFalso();
    if (NPC) NPC.visivel = false;
    if (ctx.aoCenaFinal) ctx.aoCenaFinal(true);
    const bDavi = bonecoDe(daviId);
    const c = J.T2.cenas.final({ cena, monstro: M, bProt: bonecoDe(protId), bDavi, escDavi: 0.78, zg: ZG, AND, ehHost: host,
      criarFalso: () => J.T2.criarFalso(cena, { b: bDavi, escala: 0.78, luz: false, luzExterna: luzFalso }) });
    J.cinema.tocar(c.tomadas, ctx.camera, () => { if (ctx.aoCenaFinal) ctx.aoCenaFinal(false); if (host) concluirCapitulo(); }, c.op);
  }
  function concluirCapitulo(txt) {
    if (E.f === 'fim') return; E.f = 'fim';
    if (J.cfg.d.t2ck && J.cfg.d.t2ck[n] !== undefined) { const c2 = Object.assign({}, J.cfg.d.t2ck); delete c2[n]; J.cfg.d.t2ck = c2; }
    ctx.fim(true, txt || cap.fim);
  }

  // ================= FASES =================
  const MISSOES = [null,
    ['O painel de energia', 'Ache o painel de energia do shopping.'],
    ['As alavancas', 'Puxem as 3 alavancas. Cada uma faz MUITO barulho.'],
    ['As chaves A e B', 'Achem as duas chaves do comando da escada rolante.'],
    ['Ao mesmo tempo', 'As duas chaves têm que girar juntas.'],
    ['A escada rolante', 'Subam e passem da grade do 1º andar.']];
  function setFase(f) { E.f = f; E.tf = 0; enviarTodos({ k: 'fase', f }); efeitosFase(f); }
  function setMissao(k) {
    E.mis = k; J._passoHist = k; if (ctx.aoPasso) ctx.aoPasso(k);
    if (solo && k >= 1 && k <= 5) { J.cfg.d.t2ck = Object.assign({}, J.cfg.d.t2ck || {}, { [n]: k }); J.cfg.salvar(); }
    setFase('m' + k);
  }
  function efeitosFase(f) {
    if (f !== 'qte') Q.ativo = false;
    if (f !== 'qte' && f !== 'grade') { if (UI.qteAtivo) UI.pararQTE(); if (f !== 'final' && f !== 'morte') P.travado = false; }
    if (f === 'qte') { if (!host && emCena()) J.cinema.terminar(true); abrirQTEPorta(); }
    else if (f === 'fuga') { quebrarPorta(false); UI.contagem('CORRA!', 1.4); ctx.aviso('CORRA! Entre e se esconda!', 3); }
    else if (/^m[1-5]$/.test(f)) { const m = MISSOES[+f[1]]; if (m) UI.papel('Missão ' + f[1] + ' de 5', m[0], m[1], 4.2); }
    else if (f === 'grade') abrirQTEGrade();
    else if (f === 'final') UI.pararQTE();
  }
  function textoM2() { const c = contarAlav(); return 'Missão 2/5: puxe as 3 alavancas (' + c + '/3). Fazem MUITO barulho: ' + (solo ? 'distraia ele antes (garrafa ou o macaco de brinquedo).' : 'um distrai a criatura, o outro puxa.'); }
  function textoM3() { const c = (E.chA ? 1 : 0) + (E.chB ? 1 : 0); return 'Missão 3/5: ache as chaves A e B do comando da escada rolante (' + c + '/2). Uma no lado oeste, outra no lado leste.'; }
  function textoM4() {
    if (solo) return !E.guiche ? 'Missão 4/5: passe a chave B para o Davi pelo guichê da sala de segurança.' : !E.daviNaChave ? 'Missão 4/5: espere o Davi chegar na chave B.' : 'Missão 4/5: gire a chave A no pé da escada rolante JUNTO com o Davi.';
    return 'Missão 4/5: girem as chaves AO MESMO TEMPO: a chave A fica no pé da escada rolante, a B na sala de segurança. Contem juntos: 3, 2, 1, JÁ!';
  }
  function comecarMissoes(graca) {
    E.graca = graca; E.voltou = false; setMissao(1);
    objetivo('Missão 1/5: ache o painel de energia do shopping.');
    if (solo) {
      radio('Mano? Tá me ouvindo? É o Davi. Eu me tranquei na sala de segurança.', 1.0);
      radio('Ele subiu a escada rolante… acho que foi lá pra cima, longe.', 5.5);
      radio('Aqui tem um monte de tela, mas tá tudo apagado. Se você ligar a energia, eu consigo ver as câmeras.', 10);
    } else avisoTodos('Ele subiu a escada rolante e sumiu lá em cima. É a hora: achem o painel de energia.', 5);
  }
  function iniciarSumindo() {
    setFase('sumindo'); E.calmo = 0;
    objetivo('Fique escondido e quieto. Ele está indo embora…');
    if (!irRoteiro(PARQUE, 2.0, sumiu, 'vagando')) sumiu();
  }
  function sumiu() { M.ativo = false; modoIA = 'off'; M.teleportar(PARQUE); comecarMissoes(solo ? 60 : 50); }

  // M3: as chaves (west/east), garrafas e pilhas pelas lojas — o mesmo sorteio no anfitriao e nos amigos (semente)
  function espalharItens() {
    const RS = J.rng(((ctx.seed | 0) >>> 0) + 2121), lugares = [];
    for (const k of Object.keys(casa.spots).sort()) {
      const s = casa.spots[k]; if (s.y > 1.4 || s.z > ZF - 1.5 || Math.abs(s.x) > 24.5) continue; // (nada em pilha mais alta que os olhos: ninguem acharia)
      if (/^sala3/.test(k) || k === 'E1_chao' || naSala(V(s.x, s.y, s.z))) continue; lugares.push(k);
    }
    const usar = (filtro) => { const l = lugares.filter(k => filtro(casa.spots[k])); if (!l.length) return null; const k = l[Math.floor(RS() * l.length)]; lugares.splice(lugares.indexOf(k), 1); return k; };
    const kA = usar(s => s.x < -6), kB = usar(s => s.x > 6);
    if (ck < 4) {
      if (kA) ctx.colocarItem({ id: 'chaveA', tipo: 'chave', spot: kA, rotulo: 'chave A (comando da escada rolante)', passoMin: 3 });
      if (kB) ctx.colocarItem({ id: 'chaveB', tipo: 'chave', spot: kB, rotulo: 'chave B (comando da escada rolante)', passoMin: 3 });
    }
    for (let i = 0; i < 5; i++) { const k = usar(() => true); if (k) ctx.colocarItem({ id: 't2g' + i, tipo: 'garrafa', spot: k, rotulo: 'garrafa vazia' }); }
    for (let i = 0; i < 2; i++) { const k = usar(() => true); if (k) ctx.colocarItem({ id: 't2p' + i, tipo: 'pilha', spot: k, rotulo: 'pilha da lanterna' }); }
    return { kA, kB };
  }
  let lugarChaves = { kA: null, kB: null };

  // M4 (sozinho): o Davi conta e os dois giram juntos
  function contagemSolo() {
    E.contando = true; objetivo('Missão 4/5: gire na hora que o Davi falar AGORA!');
    radio('Vou contar. Gira quando eu falar AGORA!', 0, 3);
    depois(1.4, () => { UI.contagem('3', 0.8); if (SOM) SOM.radio(false); });
    depois(2.4, () => { UI.contagem('2', 0.8); if (SOM) SOM.radio(false); });
    depois(3.4, () => { UI.contagem('1', 0.8); if (SOM) SOM.radio(false); });
    depois(4.4, () => {
      UI.contagem('AGORA!', 0.9);
      UI.iniciarQTE({ titulo: 'GIRE A CHAVE!', sub: toque() ? 'Toque no botão!' : 'Aperte a tecla!', modo: 'sequencia', n: 1, janela: dificil() ? 1.0 : 1.3, rotuloToque: 'GIRAR!',
        aoAcerto: () => {}, aoErro: () => { UI.pararQTE(); falhaM4(true); }, aoFim: ok => { if (ok) sucessoM4(); } });
    });
  }
  function falhaM4(soloFalha) {
    E.contando = false; E.girouA = 0; E.girouB = 0; fxTodos('alarme'); E.alarmeT = 3.5;
    const alvo = soloFalha || (E.ultGiro === 'A') ? X.posChaveA : SEG.posChaveB;
    if (DISF.ativo) revelar('O alarme! Ele se revelou. CORRA!'); else if (!M.ativo) voltarCriatura(alvo, null); else chamar(V(alvo.x, 0, alvo.z), null);
    if (solo) { radio('Erramos o tempo! O alarme!! Se esconde… depois a gente tenta de novo.', 0.2); E.retentar = 7; }
    else avisoTodos('ALARME! Tem que ser AO MESMO TEMPO. Contem juntos: 3, 2, 1, JÁ!', 4);
    objetivo(textoM4());
  }
  function sucessoM4() {
    if (E.m4ok) return; E.m4ok = true;
    E.contando = false; fxTodos('giro', 'A', 1); fxTodos('giro', 'B', 1);
    if (solo) radio('Deu certo!! A luz ficou verde!', 0.2);
    else avisoTodos('As duas chaves giraram juntas!', 3);
    depois(1.5, () => iniciarM5());
  }
  const ESC_BASE = V(-1, 0, 13.4); // pe da escada rolante (onde o barulho dela chama a criatura)
  function iniciarM5() {
    setMissao(5); fxTodos('esc');
    objetivo('Missão 5/5: a escada rolante ligou! Suba e passe da grade no 1º andar!');
    if (DISF.ativo) revelar('Ele ouviu a escada. CORRA!');
    // o barulho da escada chama a criatura de onde ela estiver (comeca longe, no fundo do terreo)
    const longe = [V(-18, 0, -24), V(18, 0, -24), V(-20, 0, -6), V(20, 0, -6), V(0, 0, -24)];
    let melhor = null;
    for (const p of longe) { const r = casa.caminho(p, V(-1, 0, 13)); if (!r.length) continue; const L = compr(p, r); if (L > 30 && L < 60 && (!melhor || Math.abs(L - 42) < Math.abs(melhor.L - 42))) melhor = { p, L }; }
    if (!DISF.ativo) { M.ativo = true; E.voltou = true; M.teleportar(melhor ? melhor.p : casa.pontoAleatorio(0)); chamar(ESC_BASE, null); }
    E.escChama = 1.0;
    if (NPC) {
      destrancarSala();
      radio('A escada ligou! Tô saindo da sala… me espera lá em cima!', 0.6);
      depois(1.6, () => { NPC.visivel = true; npcIr(V(1.5, AND, 0.1), 5.2, () => { NPC.olhar = V(0, AND + 1, ZG + 3); }); });
    }
  }

  // ================= INICIO =================
  // ----- a mao de verdade em cada coisa que se usa (motor/24_alcance.js) -----
  const noM = (o, v) => { o.updateWorldMatrix(true, false); return v.applyMatrix4(o.matrixWorld); };
  const miolo = { A: null, B: null, g: null };
  function chavinha() { const g = new THREE.Group(), m = mat(new THREE.MeshStandardMaterial({ color: 0xb8923e, roughness: 0.32, metalness: 0.9 })), h = new THREE.Mesh(new THREE.CylinderGeometry(0.0028, 0.0028, 0.030, 7), m), c = new THREE.Mesh(new THREE.TorusGeometry(0.0095, 0.0032, 6, 16), m); h.rotation.x = Math.PI / 2; h.position.z = 0.010; c.position.z = 0.034; c.rotation.y = Math.PI / 2; g.add(h, c); g.visible = false; return g; }
  function montarMiolos() {
    [['A', V(X.posChaveA.x + 0.053, 0.895, X.posChaveA.z), -1], ['B', V(SEG.posChaveB.x - 0.238, 1.095, SEG.posChaveB.z), 1]].forEach(([q, p, s]) => { const g = chavinha(); g.position.copy(p); g.rotation.y = s * Math.PI / 2; poe(g); miolo[q] = { g, s, ang: 0, t: 0, usa: false }; });
    const g = chavinha(); g.position.set(SEG.janela.x, 0.990, SEG.janela.z + 0.26); g.rotation.set(0, 0.5, 0); poe(g); miolo.g = g;
  }
  const maoChave = q => G => { const m = miolo[q]; if (!m.g) return null; return { g: G.chave, p: v => noM(m.g, v.set(0, 0, 0.034)), n: v => v.set(m.s, 0, 0), gira: () => m.ang, comeca: () => { m.usa = true; }, segura: t => solo ? (E.contando || (E.girouA && m.ang > -1.3)) && t < 7.5 : t < 0.6 }; };
  const maoAlav = i => G => { const a = pn.alav[i]; if (!a) return null; return { v: 1.15, g: G.bola, p: v => noM(a.piv, v.set(0, 0.17, 0)), n: v => v.copy(pn.frente).multiplyScalar(0.9).setY(0.42 * Math.cos(a.ang)), comeca: () => { a.espera = 0.2; }, segura: t => t < 0.12 || (a.ang !== a.alvo && a.ang < 2.75 && t < 0.7) }; };
  const maoPainel = G => pn.porta && { v: 1.1, g: G.puxador, p: v => pn.pux.getWorldPosition(v), n: v => { pn.porta.updateWorldMatrix(true, false); return v.set(0, 0, 1).transformDirection(pn.porta.matrixWorld); }, comeca: () => { pn.espera = 0.2; }, segura: t => t < 0.8 && Math.abs(pn.porta.rotation.y) < 0.75 };
  const maoMacaco = (G, cam) => { if (!mac.g) return null; const q = mac.g.worldToLocal(V().copy(cam.position)); if (q.z < -0.02) return { g: G.chave, p: v => noM(mac.corda, v.set(0, 0, -0.046)), n: v => v.set(0, 0, -1).transformDirection(mac.g.matrixWorld), gira: t => -1.5 * Math.min(1, t / 0.4), segura: t => t < 0.42 }; const q0 = J.alvoMao.pinca(noM(mac.cab, V(0, 0.076, 0)), cam, 0.052, 0.036); return Object.assign(q0, { p: v => noM(mac.cab, v.set(0, 0.076, 0)), segura: t => t < 0.16 }); };
  const maoGuiche = (G, cam) => { const p0 = miolo.g ? miolo.g.position : null; if (!p0) return null; return Object.assign(J.alvoMao.pinca(p0, cam, 0.010, 0.03), { p: v => v.copy(p0).setY(p0.y + 0.006), chega: () => { miolo.g.visible = true; depois(1.5, () => { miolo.g.visible = false; }); }, segura: t => t < 0.12 }); };
  function iniciar() {
    casa.luzes('apagada');
    lugarChaves = espalharItens();
    montarPainel(); montarMacaco(); montarMiolos();
    casa.interativos.push(
      { id: 'painel', pos: PN.porta.clone(), rotulo: 'abrir o painel de energia', alcance: 2.2, mao: maoPainel },
      { id: 'alav0', pos: PN.alavancas[0].clone(), rotulo: 'puxar a alavanca', alcance: 1.7, mao: maoAlav(0) },
      { id: 'alav1', pos: PN.alavancas[1].clone(), rotulo: 'puxar a alavanca', alcance: 1.7, mao: maoAlav(1) },
      { id: 'alav2', pos: PN.alavancas[2].clone(), rotulo: 'puxar a alavanca', alcance: 1.7, mao: maoAlav(2) },
      { id: 'macaco', pos: POS_MAC.clone().add(V(0, 0.35, 0)), rotulo: 'dar corda no macaco de brinquedo (faz barulho)', alcance: 1.9, mao: maoMacaco },
      { id: 'chaveA', pos: X.posChaveA.clone(), rotulo: 'girar a chave A', alcance: 1.7, mao: maoChave('A') },
      { id: 'chaveB', pos: SEG.posChaveB.clone(), rotulo: 'girar a chave B', alcance: 1.7, mao: maoChave('B') },
      { id: 'guiche', pos: SEG.janela.clone(), rotulo: 'passar a chave B pelo guichê', alcance: 1.9, mao: maoGuiche }
    );
    J._passoHist = 0;
    // (para testes no console: J.T2._dbg)
    J.T2._dbg = { E, Q, G, DISF, NPC, pn, mac, pontos, setFase, setMissao, sumiu, iniciarSumindo, iniciarGrade, evento, usavel, tentarDisfarce, iniciarDisfarce, revelar, voltarCriatura, iniciarM5, contagemSolo, comecarMissoes, tocarFinal, falhaQTE, get modoIA() { return modoIA; } };
    if (!host) { // o amigo: so a cena de abertura; o resto vem do anfitriao
      tocarAbertura(); return;
    }
    M.teleportar(V(-95, 0, 56.5)); M.ativo = false; modoIA = 'off';
    if (ck) { restaurar(ck); return; }
    if (pularAbertura) { abrirDireto(); return; }
    tocarAbertura();
  }
  function abrirDireto() { // sem a cena de cinema: a criatura ja vem pela estrada
    if (NPC) { NPC.visivel = true; NPC.pos.set(0.95, 0, 33.35); NPC.ry = 0; NPC.olhar = V(0, 1, ZF); }
    M.teleportar(ROTA_QTE[0].clone()); M.ativo = true; modoIA = 'linha';
    ctx.aviso('De novo: arrombe a porta antes que ele chegue!', 3);
    depois(1.6, () => { if (E.f === 'abertura') { setFase('qte'); Q.prog = 0; M.aplicarRede({ st: 'cacando' }); } });
  }
  function tocarAbertura() {
    const c = J.T2.cenas.abertura({ cena, monstro: M, bProt: bonecoDe(protId), bDavi: bonecoDe(daviId), escDavi: 0.78, porta: PORTA, ehHost: host, casa });
    if (NPC) NPC.visivel = false;
    J.cinema.tocar(c.tomadas, ctx.camera, () => {
      if (NPC) { NPC.visivel = true; NPC.pos.set(0.95, 0, 33.35); NPC.ry = 0; }
      const souDavi = S.meuId === daviId;
      if (solo) UI.papel('Temporada 2', 'O IRMÃO MAIS VELHO', 'Você tem 17 anos. O Davi, de 11, está com você. Tire ele daqui vivo.', 3.4);
      else if (souDavi) UI.papel('Você é', 'DAVI', '11 anos. Seu irmão veio te buscar. Fiquem perto… e ouçam a voz um do outro.', 3.6);
      else UI.papel('Você é', 'O IRMÃO MAIS VELHO', '17 anos. Você tirou o Davi da casa dos Moura. Agora precisa mantê-lo vivo.', 3.6);
      if (host && E.f === 'abertura') depois(2.6, () => { if (E.f === 'abertura') { setFase('qte'); Q.prog = 0; M.ativo = true; modoIA = 'linha'; M.aplicarRede({ st: 'cacando' }); } });
    }, c.op);
  }
  function restaurar(k) {
    quebrarPorta(true);
    if (k >= 2) abrirPainel(true);
    if (k >= 3) { for (let i = 0; i < 3; i++) puxarAlavanca(i, true); ligarLuzes(true); }
    if (k >= 4) { E.chA = E.chB = true; }
    if (NPC) {
      if (k >= 5) { NPC.pos.set(12.9, 0, 19.4); NPC.visivel = true; } // ainda na sala de seguranca (sai quando a escada liga)
      else { NPC.pos.set(17.4, 0, 21.2); NPC.olhar = V(17.75, 1, 23); if (PORTA_SEG) { casa.abrirPorta(PORTA_SEG.id, false); PORTA_SEG.trancada = true; } }
    }
    M.ativo = false; modoIA = 'off'; M.teleportar(PARQUE);
    if (k >= 5) { E.voltou = true; E.mis = 4; iniciarM5(); }
    else {
      E.graca = 25; E.voltou = false; setMissao(k);
      objetivo(k === 1 ? 'Missão 1/5: ache o painel de energia do shopping.' : k === 2 ? textoM2() : k === 3 ? textoM3() : textoM4());
      if (k === 4) m4Inicio();
    }
    if (k < 5) radio('Mano, você voltou! Eu ainda tô aqui na sala. Vamos de novo.', 1.2);
  }
  function m4Inicio() {
    if (solo) {
      radio('Achou as duas! A chave B é aqui dentro. Passa ela pelo guichê, a janelinha do lado da porta da sala.', 0.8, 6.5);
      if (NPC) npcIr(V(SEG.janelaDentro.x, 0, SEG.janelaDentro.z + 0.15), 2.4, () => { E.daviNoGuiche = true; NPC.olhar = V(SEG.janela.x, 1, SEG.janela.z - 2); });
    } else avisoTodos('A chave A fica no pé da escada rolante; a B, na sala de segurança. Separem-se e combinem pela voz.', 5);
  }

  // ================= EVENTOS (anfitriao) =================
  function usavel(id, quem) {
    const f = E.f;
    if (id === 'painel') return f === 'm1' && !E.painel;
    if (/^alav[0-2]$/.test(id)) return f === 'm2' && !(E.alav & (1 << +id[4]));
    if (id === 'macaco') return /^m[1-4]$/.test(f) && mac.t <= 0 && mac.recarga <= 0;
    if (id === 'guiche') return solo && f === 'm4' && !E.guiche && E.daviNoGuiche;
    if (id === 'chaveA') return f === 'm4' && (solo ? (E.guiche && E.daviNaChave && !E.contando && E.retentar <= 0) : (!E.girouA && E.alarmeT <= 0));
    if (id === 'chaveB') return !solo && f === 'm4' && !E.girouB && E.alarmeT <= 0;
    return false;
  }
  function evento(ev) {
    if (!host || !ev) return;
    if (ev.tipo === 'usou') {
      const id = ev.id, quem = ev.quem;
      if (!usavel(id, quem)) return;
      if (id === 'painel') {
        fxTodos('painel');
        if (solo) radio('Achou o painel? Puxa as três alavancas! Mas cuidado: vai fazer barulho…', 0.8);
        depois(1.0, () => { setMissao(2); objetivo(textoM2()); });
        if (solo) radio('Se der, faz barulho longe antes: joga uma garrafa (G) ou liga aquele macaco de brinquedo na loja do lado leste.', 6.5, 6);
      } else if (/^alav/.test(id)) {
        const i = +id[4]; fxTodos('alav', i); objetivo(textoM2());
        if (!E.voltou) voltarCriatura(PN.pos, quem); else if (M.ativo) M.ouvir(PN.pos.clone(), 1.0, quem);
        else if (DISF.ativo && DISF.F && DISF.F.pos.distanceTo(PN.pos) < 30) revelar('Ele ouviu a alavanca. CORRA!');
        if (contarAlav() >= 3) {
          depois(1.4, () => fxTodos('luz'));
          if (solo) { radio('AS LUZES VOLTARAM! As câmeras ligaram… agora eu tô vendo você nas telas!', 2.6); radio('Pra ligar a escada rolante precisa de duas chaves: A e B. Alguém deixou as duas largadas nas lojas.', 7.5, 6.5); }
          else depois(2.2, () => avisoTodos('A energia voltou! As câmeras e a escada rolante têm força agora.', 4));
          depois(4.0, () => { setMissao(3); objetivo(textoM3()); if (E.chA && E.chB) { setMissao(4); objetivo(textoM4()); m4Inicio(); } });
        }
      } else if (id === 'macaco') {
        fxTodos('mac'); ctx.aviso('O macaco começou a tocar e bater os pratos!', 2.5);
      } else if (id === 'guiche') {
        E.guiche = true; fxTodos('guiche'); objetivo(textoM4());
        radio('Peguei! Vou até a chave B…', 0.3);
        if (NPC) npcIr(V(SEG.chaveB.x, 0, SEG.chaveB.z), 2.2, () => { E.daviNaChave = true; NPC.olhar = V(SEG.posChaveB.x - 1, 1.1, SEG.posChaveB.z); radio('Tô na chave B. Vai até a chave A, no pé da escada rolante, e gira quando eu contar.', 0.2, 6); objetivo(textoM4()); });
      } else if (id === 'chaveA' || id === 'chaveB') {
        if (solo) { contagemSolo(); return; }
        const qual = id === 'chaveA' ? 'A' : 'B'; E.ultGiro = qual;
        if (qual === 'A') E.girouA = E.tf || 0.001; else E.girouB = E.tf || 0.001;
        fxTodos('giro', qual, 1);
      }
    } else if (ev.tipo === 'pegou') {
      if (ev.id === 'chaveA') E.chA = true; else if (ev.id === 'chaveB') E.chB = true; else return;
      if (E.f === 'm3') {
        objetivo(textoM3());
        if (E.chA && E.chB) depois(1.2, () => { setMissao(4); objetivo(textoM4()); m4Inicio(); });
        else if (solo) radio('Isso! Falta a outra chave.', 0.5);
      }
    }
  }

  // ================= QUADRO A QUADRO =================
  let envT = 0;
  // o corpo falso aparece uma vez, longe de tudo, logo nos primeiros quadros: o celular prepara a pele dele agora e nao trava na hora do susto
  let ensaio = null, nEnsaio = 0;
  function ensaiarFalso() { nEnsaio++; if (nEnsaio === 2 && !DISF.F) { try { ensaio = J.T2.criarFalso(cena, { b: DAVI_B, escala: 0.78, luz: false, luzExterna: luzFalso, mic: false }); ensaio.colocar(V(0, -60, 0), 0); ensaio.morph(0.5); } catch (e) { ensaio = null; } } else if (nEnsaio === 6 && ensaio) { ensaio.destruir(); ensaio = null; } }
  function atualizar(dt, t) {
    if (nEnsaio < 7) ensaiarFalso();
    E.tf += dt;
    for (let i = agenda.length - 1; i >= 0; i--) { const a = agenda[i]; a.t -= dt; if (a.t <= 0) { agenda.splice(i, 1); try { a.fn(); } catch (e) { console.error(e); } } }
    for (let i = 0; i < fila.length; i++) { const f = fila[i]; f.t -= dt; if (f.t <= 0) { fila.splice(i, 1); i--; UI.fala(f.quem, f.txt, f.tipo, f.seg); } }
    if (!escalasFeitas && S.remotos.size) { escalasFeitas = true; for (const r of S.remotos.values()) r.g.scale.setScalar(escDe(r.id)); }
    if (host) atualizarHost(dt, t);
    else if (E.f === 'grade') E.grade = Math.max(E.grade, X.gradeTopo.alvo);
    // painel, alavancas, macaco
    if (pn.espera > 0) pn.espera -= dt; else if (pn.porta) { const alvo = (pn.abreAlvo ? -1.9 : 0) * pn.sx; d = alvo - pn.porta.rotation.y; pn.porta.rotation.y += Math.sign(d) * Math.min(Math.abs(d) * Math.min(1, dt * 4), 2.3 * dt); }
    for (const a of pn.alav) if (a.espera > 0) a.espera -= dt; else if (a.ang !== a.alvo) { a.ang += (a.alvo - a.ang) * Math.min(1, dt * 10); if (Math.abs(a.alvo - a.ang) < 0.01) a.ang = a.alvo; a.piv.rotation.x = a.ang; }
    for (const q of ['A', 'B']) { const m = miolo[q]; if (!m) continue; const gir = q === 'A' ? E.girouA : E.girouB, alvo = gir || E.esc ? -1.35 : 0; if (gir || E.esc) m.usa = true; m.t = m.usa ? m.t + dt : 0; m.g.visible = m.usa && m.t > 0.18; m.ang += (alvo - m.ang) * Math.min(1, dt * 14); m.g.rotation.z = m.ang; }
    if (mac.t > 0) {
      mac.t -= dt; const k = Math.abs(Math.sin(t * 7.5));
      mac.bracos.forEach(b => { b.rotation.y = b.userData.s * (0.15 + 0.55 * (1 - k)); });
      if (mac.corda) mac.corda.rotation.z += dt * 2.4;
      if (mac.cab) { mac.cab.rotation.z = Math.sin(t * 7.5) * 0.18; mac.cab.rotation.x = Math.sin(t * 15) * 0.05; }
      if (host) { mac.pulso -= dt; if (mac.pulso <= 0) { mac.pulso = 1.5; if (M.ativo) M.ouvir(POS_MAC.clone(), 0.85, 'macaco'); } }
      if (mac.t <= 0) { mac.recarga = 12; if (mac.som && mac.som.parar) mac.som.parar(); mac.som = null; }
    } else if (mac.recarga > 0) mac.recarga -= dt;
    npcAtualizar(dt, t);
    animarFalso(dt, t);
    UI.atualizarQTE(dt);
    // tremor da camera (chute na porta, a grade batendo)
    if (tremor > 0.001 && !emCena()) { const c = ctx.camera; c.position.x += (acaso() - 0.5) * tremor; c.position.y += (acaso() - 0.5) * tremor; c.position.z += (acaso() - 0.5) * tremor * 0.5; tremor *= Math.pow(0.02, dt); }
    // na grade: vira para ela (a escada atras)
    if (E.f === 'grade' && P.vivo) { P.yaw += angDif(Math.PI, P.yaw) * Math.min(1, dt * 4); P.pitch += (-0.05 - P.pitch) * Math.min(1, dt * 3); }
  }
  function atualizarHost(dt, t) {
    const f = E.f;
    if (f === 'qte' && Q.ativo) {
      Q.prog = Math.min(1, Q.prog + dt / Q.T);
      const r = J.T2.cenas.naLinha(ROTA_QTE, Q.prog); M.pos.copy(r.p); M.ry = r.ry + Math.PI; M.vel = Q.len / Q.T; M.ativo = true;
      Q.envT -= dt; if (Q.envT <= 0) { Q.envT = 0.25; enviarTodos({ k: 'qp', h: Q.hits, p: +Q.prog.toFixed(3) }); }
      if (NPC && Q.prog > 0.72 && !Q.gritou) { Q.gritou = true; dizer('Davi', 'ELE TÁ AQUI!!', '', 0); }
      if (Q.prog >= 1) falhaQTE();
    } else if (f === 'fuga') {
      E.calmo = ['cacando', 'investigando'].includes(M.estado) ? 0 : E.calmo + dt;
      if ((E.tf > 22 && E.calmo > 10) || (E.tf > 70 && M.estado !== 'cacando')) iniciarSumindo();
    } else if (f === 'sumindo') {
      if (modoIA === 'ia') { E.calmo = ['cacando', 'investigando'].includes(M.estado) ? 0 : E.calmo + dt; if (E.calmo > 6) { E.calmo = 0; if (!irRoteiro(PARQUE, 2.0, sumiu, 'vagando')) sumiu(); } }
    } else if (/^m[1-4]$/.test(f)) {
      if (!E.voltou && !DISF.ativo) { E.graca -= dt; if (E.graca <= 0) voltarCriatura(null); }
      if (f === 'm1' && !E.dicaPainel && E.tf > (solo ? 40 : 60)) {
        E.dicaPainel = true;
        if (solo) radio('Achei uma planta do shopping colada na parede aqui. Diz que o painel de energia fica ' + PN.onde + '.', 0, 6);
        else objetivo('Missão 1/5: ache o painel de energia (dica: fica ' + PN.onde + ').');
      }
      if (f === 'm3' && !E.dicaChave && E.tf > 70) {
        E.dicaChave = true; const id = !E.chA ? 'chaveA' : !E.chB ? 'chaveB' : null, sp = id && casa.spots[id === 'chaveA' ? lugarChaves.kA : lugarChaves.kB];
        if (sp) { const nm = casa.comodo(V(sp.x, sp.y, sp.z)) || 'uma loja'; if (solo) radio('Vi uma coisa brilhando numa câmera… perto de: ' + nm + '.', 0, 6); else avisoTodos('Dica: uma das chaves está perto de: ' + nm + '.', 5); }
      }
      if (f === 'm4') {
        if (E.alarmeT > 0) E.alarmeT -= dt;
        if (E.retentar > 0) { E.retentar -= dt; if (E.retentar <= 0 && solo) { radio('Tô pronto de novo. Gira a chave A quando quiser que eu conto.', 0); objetivo(textoM4()); } }
        if (!solo && !E.m4ok && (E.girouA || E.girouB)) {
          const vivos = [...S.estados.values()].filter(e => e.vivo).length, jan = vivos >= 2 ? 1.6 : 8;
          if (E.girouA && E.girouB) { if (Math.abs(E.girouA - E.girouB) <= jan) sucessoM4(); else falhaM4(false); }
          else if (E.tf - (E.girouA || E.girouB) > jan) falhaM4(false);
        }
      }
      // radio: a camera ve a criatura perto de voce (sozinho, depois da energia)
      if (solo && E.luz && M.ativo && !DISF.ativo) { E.avisoPerto -= dt; if (E.avisoPerto <= 0 && M.pos.distanceTo(P.pos) < 13 && M.estado !== 'comendo') { E.avisoPerto = 35; radio(escolher(['Cuidado! Ele tá perto de você!', 'Mano, ele tá do seu lado na câmera… fica quieto!', 'Não se mexe… ele tá bem perto.']), 0); } }
    } else if (f === 'm5') {
      // a escada rolante ligada nao para de fazer barulho: a criatura continua correndo para ela (se nao estiver atras de alguem)
      if (M.ativo && !M.morto && modoIA === 'ia' && M.estado !== 'comendo' && !DISF.ativo) {
        E.escChama = (E.escChama || 0) - dt;
        if (E.escChama <= 0) {
          E.escChama = 1.0;
          if (M.estado === 'cacando') { if (M.som && !M.som.quem && plano(M.som.p, ESC_BASE) < 2) { M.som.t = performance.now(); M.pressa = Math.max(M.pressa, 0.9); } }
          else if (plano(M.pos, ESC_BASE) > 3 && Math.abs(M.pos.y) < 0.6) chamar(ESC_BASE, null);
        }
      }
      const vivos = [...S.estados.values()].filter(e => e.vivo && !e.esc), passou = p => p.y > AND - 0.6 && p.z < ZG - 0.3;
      if (vivos.length && vivos.every(e => passou(e.pos))) {
        if (E.tPassou < 0) E.tPassou = E.tf;
        if (NPC && !passou(NPC.pos) && E.tf - E.tPassou > 4) { NPC.rota = []; NPC.pos.set(1.5, AND, 0.2); }
        if (!NPC || passou(NPC.pos)) iniciarGrade();
      } else E.tPassou = -1;
    } else if (f === 'grade') {
      G.t += dt; if (G.ativo && G.t >= G.T) falhaGrade();
    }
    if (/^m[1-4]$/.test(f) || DISF.ativo) atualizarDisfarceHost(dt);
    // retrato para os amigos (2 vezes por segundo)
    if (online) { envT -= dt; if (envT <= 0) { envT = 0.5; enviarTodos({ k: 'st', f: E.f, porta: X.portaFrente.quebrada ? 1 : 0, pn: E.painel ? 1 : 0, alav: E.alav, luz: E.luz ? 1 : 0, esc: E.esc ? 1 : 0, gr: +E.grade.toFixed(2), gA: E.girouA ? 1 : 0, gB: E.girouB ? 1 : 0, alm: E.alarmeT > 0 ? 1 : 0, mac: mac.t > 0 ? 1 : 0, ch: (E.chA ? 1 : 0) + (E.chB ? 2 : 0), qh: Q.hits, qp: +Q.prog.toFixed(3) }); } }
  }

  // ================= MENSAGENS (t2) =================
  function aplicarSt(m) {
    const f = String(m.f || '');
    if (f && f !== E.f) { if (emCena() && f !== 'abertura' && f !== 'final') J.cinema.terminar(true); E.f = f; E.tf = 0; efeitosFase(f); }
    if (m.porta) quebrarPorta(true);
    if (m.pn) abrirPainel(true);
    for (let i = 0; i < 3; i++) if ((m.alav & (1 << i)) && !(E.alav & (1 << i))) puxarAlavanca(i, true);
    if (m.luz) ligarLuzes(true);
    if (m.esc) ligarEscada(true);
    E.grade = Math.max(0, Math.min(1, +m.gr || 0)); X.gradeTopo.alvo = E.grade;
    E.girouA = m.gA ? 1 : 0; E.girouB = m.gB ? 1 : 0; E.alarmeT = m.alm ? 1 : 0; marcarChaves();
    E.chA = !!(m.ch & 1); E.chB = !!(m.ch & 2);
    if (!m.mac && mac.t > 0.5) { mac.t = 0.01; }
    if (Q.ativo) { Q.hits = m.qh | 0; Q.prog = Math.max(0, Math.min(1, +m.qp || 0)); atualizarTrinca(); }
  }
  function msgT2(m, de) {
    if (!m || typeof m.k !== 'string') return;
    if (host) { // de um amigo
      const e = S.estados.get(de); if (!e || !e.vivo) return;
      if (m.k === 'qh' && E.f === 'qte') acertoQTE(de);
      else if (m.k === 'qe' && E.f === 'qte') erroQTE();
      else if (m.k === 'gh' && E.f === 'grade') acertoGrade(de);
      return;
    }
    switch (m.k) { // do anfitriao
      case 'st': aplicarSt(m); break;
      case 'fase': { const f = String(m.f || ''); if (f && f !== E.f) { if (emCena() && f !== 'final') J.cinema.terminar(true); E.f = f; E.tf = 0; efeitosFase(f); } break; }
      case 'qp': { const h = m.h | 0; if (h > Q.hits) { if (SOM) SOM.trinca(PORTA); if (m.q && m.q !== S.meuId) { X.portaFrente.bate(0.9); if (SOM) SOM.chute(PORTA, 0.9); } } Q.hits = h; Q.prog = Math.max(0, Math.min(1, +m.p || 0)); atualizarTrinca(); break; }
      case 'fx': aplicarFx(String(m.e || ''), m.a, m.b); break;
      case 'aviso': ctx.aviso(String(m.txt || '').slice(0, 200), Math.min(8, +m.s || 3.5)); break;
      case 'fala': if (DISF.F) { UI.fala(String(m.q || '').slice(0, 20), String(m.txt || '').slice(0, 160), ''); J.audio.som('sussurro', V(DISF.F.pos.x, DISF.F.pos.y + 1.4, DISF.F.pos.z), 0.9, 'monstro'); DISF.F.falar(2.8); } break;
      case 'fk': { const p = V(+m.x || 0, +m.y || 0, +m.z || 0); criarFalsoLocal(String(m.c), String(m.v), p, +m.ry || 0); break; }
      case 'fp': if (DISF.F) { DISF.alvo.set(+m.x || 0, +m.y || 0, +m.z || 0); DISF.F.ry = +m.ry || 0; DISF.F.rx = +m.rx || 0; DISF.k = Math.max(0, Math.min(1, +m.m || 0)); } break;
      case 'fz': desfazerFalso(); break;
      case 'cena': if (E.f !== 'final') { E.f = 'final'; } tocarFinal(); break;
    }
  }

  return {
    cap, inicio,
    iniciar, evento, usavel, msgT2,
    setPasso(k) { E.mis = k | 0; J._passoHist = k | 0; },
    acao() {},
    get davi() { return NPC ? NPC.A.bn : null; }, // (o irmao de quem joga sozinho)
    textoMorte: () => (performance.now() - textoMorteT < 20000 ? textoMorteV : ''),
    // poder do Gato: (true) a historia espera; () a criatura foi destruida: o capitulo acaba
    concluir(soParar) { if (soParar) { desfazerFalso(); if (DISF.ativo) enviarTodos({ k: 'fz' }); DISF.ativo = false; DISF.cd = 1e9; return; } if (host) concluirCapitulo('O Gato destruiu a criatura… por enquanto. O Davi abraçou você e não soltou mais.'); return true; },
    atualizar,
    destruir() {
      M.atualizarIA = iaOrig; UI.limpar(); P.travado = false; P.escala = 1;
      desfazerFalso(); if (NPC) NPC.A.tirar();
      if (mac.som && mac.som.parar) mac.som.parar();
      for (const o of malhas) { cena.remove(o); o.traverse(m => { if (m.isMesh && m.geometry) m.geometry.dispose(); }); }
      if (trinca) { cena.remove(trinca); trinca.geometry.dispose(); }
      for (const m of mats) { if (m.map) m.map.dispose(); m.dispose(); }
      cena.remove(luzFalso, luzFalso.target);
      if (luzA && vermA) luzA.material = vermA; if (luzB && vermB) luzB.material = vermB;
      J._passoHist = 0; if (J.T2._dbg && J.T2._dbg.E === E) J.T2._dbg = null;
    }
  };
};
