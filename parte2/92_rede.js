// parte2/rede.js — a Temporada 3 em grupo (ate 4 pessoas na mesma torre, pela sala online).
// Como funciona:
//  - Cada jogador roda a historia no proprio aparelho (as cenas, vozes e atores sao iguais para todos).
//  - O anfitriao manda no ritmo: dia, passo, relogio e clima. Os "portoes" da historia (esperas como "abra a porta",
//    "leia as mensagens") abrem quando QUALQUER jogador cumpre o que falta; o anfitriao avisa todo mundo.
//  - O mundo e compartilhado: flags da historia, mochila, luzes, portas, TV, gaveta, energia.
//  - Radio, celular e toca-fitas tocam a conversa para todos; as escolhas de dialogo valem para o grupo.
//  - Cada um enxerga os outros como bonecos (com nome, lanterna e agachado) e ouve a voz deles no espaco.
(function (P) {
  const R = P.rede = { ativa: false, host: false, meuId: null, lista: [], remotos: new Map(), ponteiro: 0, emPasso: false, comecou: false, aoSair: null };
  const H = P.historia;
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const el = (...a) => P.ui.el(...a);
  const ptr = (d, p) => d * 1000 + p;
  const pk = () => P.estado.dia + '.' + P.estado.passo;
  const tx = (m) => { if (R.host) J.rede.transmitir(m); else J.rede.enviar(m); };
  let liberados = new Set(), ords = {}, escolhas = new Map(), prontos = new Set(), fins = new Map();
  let ultimo = {}, tPoll = 0, tPos = 0, tRel = 0, tBucket = -1, snapUlt = null, overlay = null, euPronto = false, fallback = null;

  const hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
  const j = v => JSON.stringify(v);

  // ================================================================ entrada e saida
  // o = { modo: 'host' | 'cliente', lista: [{id, nome, b, av, foto}], dia }
  R.preparar = function (o) {
    R.ativa = true; R.host = o.modo === 'host'; R.meuId = J.rede.id; R.lista = (o.lista || []).slice(); R.dia = o.dia || 1; R.comecou = false;
    R.ponteiro = 0; R.emPasso = false; liberados = new Set(); ords = {}; escolhas = new Map(); prontos = new Set(); fins = new Map(); ultimo = {};
    snapUlt = null; euPronto = false; tPoll = tPos = tRel = 0; tBucket = -1;
    H.mp = R.gates;
  };
  // o mundo ja esta montado: mostra o botao de entrar (precisa do clique para travar o mouse e liberar o som)
  R.pronto = function () {
    ligarTeleporte();
    R.lista.forEach(p => { if (p.id !== R.meuId) avatar(p); });
    desenharOverlay();
  };
  function desenharOverlay() {
    if (overlay) overlay.remove();
    const m = el('div', 'menu'), col = el('div', 'col'); overlay = m;
    col.append(el('div', 'sup', 'Modo história · Temporada 3 · em grupo'), el('h1', '', 'A Torre de Kestrel Ridge'),
      el('p', 'nota', 'Todos ficam na mesma torre e vivem a mesma história. Quem cumprir o que falta faz o dia andar para o grupo todo. Use fone de ouvido: dá para ouvir os amigos falando.'));
    const status = el('p', 'nota', ''); status.style.color = '#c9b98a'; col.appendChild(status);
    const nav = el('nav');
    const b = el('button', '', 'Entrar na torre'); nav.appendChild(b);
    const sair = el('button', '', 'Sair da sala'); sair.onclick = () => R.sair(); nav.appendChild(sair);
    col.appendChild(nav); m.appendChild(col); P.ui.ui.modais.appendChild(m);
    b.onclick = () => {
      if (euPronto) return; euPronto = true; b.disabled = true; P.audio.bip(700, 0.03, 0.03, 'sine');
      P.jogo.prenderMouse();
      if (R.host) { prontos.add(R.meuId); R.statusOverlay(); if (R.lista.every(p => prontos.has(p.id))) comecar(); } else { J.rede.enviar({ t: 'p2pronto' }); R.statusOverlay(); }
    };
    R.statusOverlay = () => {
      const falta = R.lista.filter(p => !prontos.has(p.id) && p.id !== R.meuId || (p.id === R.meuId && !euPronto));
      if (!euPronto) status.textContent = 'Quando estiver pronto, clique em "Entrar na torre".';
      else if (R.host) {
        status.textContent = falta.length ? 'Esperando: ' + falta.map(p => p.nome).join(', ') + '…' : 'Todos prontos!';
        if (!nav.querySelector('.agora')) { const a = el('button', 'agora', 'Começar agora'); a.onclick = () => comecar(); nav.insertBefore(a, sair); }
      } else status.textContent = 'Esperando o anfitrião começar…';
    };
    R.statusOverlay();
  }
  function comecar() {
    if (R.comecou) return; R.comecou = true;
    if (overlay) { overlay.remove(); overlay = null; }
    if (R.host) J.rede.transmitir({ t: 'p2vai', dia: R.dia });
    P.audio.silenciar(false, 0.6);
    H.iniciar({ dia: R.dia, passo: 0, novoDia: true });
    semear();
  }
  R.parar = function () {
    if (!R.ativa) return;
    R.ativa = false; H.mp = null; euPronto = false; R.comecou = false; clearTimeout(fallback);
    if (overlay) { overlay.remove(); overlay = null; }
    R.remotos.forEach(r => { if (r.g.parent) r.g.parent.remove(r.g); }); R.remotos.clear();
    desligarTeleporte();
  };
  // sair da sala (menu de pausa, fim da historia): quem abriu a Temporada 3 em grupo trata a volta ao menu
  R.sair = function (txt) { const f = R.aoSair; R.parar(); if (f) f(txt); };
  R.saiu = function (id) {
    const r = R.remotos.get(id); if (r) { if (r.g.parent) r.g.parent.remove(r.g); R.remotos.delete(id); }
    R.lista = R.lista.filter(p => p.id !== id); prontos.delete(id);
    if (!R.comecou && overlay) R.statusOverlay();
    if (R.host && R.comecou) { tx({ t: 'p2eu', i: id, fora: 1 }); }
  };

  // quando alguem entra no mesmo ponto, ninguem fica em cima do outro
  const ORIG_TP = P.jog.teleportar;
  function ligarTeleporte() {
    if (P.jog.teleportar === ligado) return;
    P.jog.teleportar = ligado;
  }
  function desligarTeleporte() { P.jog.teleportar = ORIG_TP; }
  function ligado(x, y, z, yaw, pitch) {
    const i = Math.max(0, R.lista.findIndex(p => p.id === R.meuId)), k = [0, 0.6, -0.6, 1.2][i] || 0;
    const ang = yaw || 0; // lado direito de quem olha para 'yaw'
    ORIG_TP(x + Math.cos(ang) * k, y, z - Math.sin(ang) * k, yaw, pitch);
  }

  // ================================================================ bonecos dos outros jogadores
  function nomeSprite(nome) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = 'rgba(10,8,6,.62)'; g.beginPath(); g.roundRect ? g.roundRect(4, 8, 248, 48, 14) : g.rect(4, 8, 248, 48); g.fill();
    g.fillStyle = '#efe6cf'; g.font = '26px "Special Elite", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(nome).slice(0, 14), 128, 33);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding;
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, fog: false })); s.scale.set(0.95, 0.24, 1); s.position.y = 2.05; s.renderOrder = 10;
    return s;
  }
  function avatar(info) {
    let r = R.remotos.get(info.id); if (r) return r;
    const b = Object.assign({ skin: 'skin0' }, info.b || {});
    const bn = J.criarBoneco(b, { relaxado: true }), g = bn.grupo;
    g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    if (bn.lente) bn.lente.visible = false;
    if (bn.lanterna && bn.lanterna.parent) bn.lanterna.parent.visible = false;
    const cone = J.criarCone ? J.criarCone(bn.corLuz || 0xfff1d6, 9, 0.42, 0.05) : null;
    if (cone) { const LP = bn.luzPos || [-0.205, -0.38, 0.6]; cone.position.set(LP[0], LP[1], LP[2] + 0.04); cone.rotation.y = Math.PI; cone.visible = false; bn.cab.add(cone); }
    J.corrigirCores(g);
    const tag = nomeSprite(info.nome || 'Jogador'); g.add(tag);
    g.visible = false; P.cena.add(g);
    r = { id: info.id, nome: info.nome, bn, g, cone, tag, pos: g.position, alvo: V3(0, 0, 0), ry: 0, alvoRy: 0, rx: 0, fase: 0, mov: 0, t: Math.random() * 9, l: 0, a: 0, visto: false, ant: V3(0, 0, 0) };
    R.remotos.set(info.id, r); return r;
  }
  function posRemota(id, m) {
    if (id === R.meuId) return;
    const info = R.lista.find(p => p.id === id); if (!info) return;
    const r = avatar(info);
    if (m.fora) { r.visto = false; return; }
    r.alvo.set(+m.x || 0, +m.y || 0, +m.z || 0); r.alvoRy = (+m.ry || 0) + Math.PI; r.rx = +m.rx || 0; r.l = m.l ? 1 : 0; r.a = m.a ? 1 : 0;
    if (r.carro) { r.visto = true; return; } // sentado na caminhonete: fica no banco ate a cena acabar
    if (!r.visto) { r.visto = true; r.pos.copy(r.alvo); r.ant.copy(r.alvo); r.ry = r.alvoRy; }
  }
  // ================================================================ todos na caminhonete (chegada do dia 1)
  // a ordem da sala e igual em todos os aparelhos: 1o dirige, 2o vai no carona, 3o e 4o atras
  R.meuAssento = () => Math.max(0, R.lista.findIndex(p => p.id === R.meuId));
  R.sentarNoCarro = function (v) {
    R.lista.forEach((p, i) => {
      if (p.id === R.meuId || i >= v.assentos.length) return;
      const r = avatar(p), a = v.assentos[i]; r.carro = { v, i };
      v.g.add(r.g); r.g.position.set(a.x, 0.64, a.z); r.g.rotation.set(0, 0, 0); r.ry = 0;
    });
  };
  R.descerDoCarro = function () {
    R.remotos.forEach(r => {
      if (!r.carro) return; r.carro = null; P.cena.add(r.g); r.bn.corpo.position.y = 0; r.pos.copy(r.alvo); r.ry = r.alvoRy;
    });
  };
  const wp = V3(0, 0, 0);
  function poseSentado(r) {
    const bn = r.bn, dirige = r.carro.i === 0;
    if (bn.pernas) bn.pernas.forEach(p => { p.quadril.rotation.x = -1.45; p.joelho.rotation.x = 1.5; });
    if (bn.corpo) bn.corpo.position.y = -0.47;
    if (bn.bracos) bn.bracos.forEach((b, i) => {
      if (dirige) { b.ombro.rotation.x = -1.05; b.ombro.rotation.z = (i ? -1 : 1) * 0.12; b.cot.rotation.x = -0.55; }
      else { b.ombro.rotation.x = -0.5; b.cot.rotation.x = -0.9; }
    });
    // cabeca: olha um pouco para os lados de vez em quando (conversando)
    bn.cab.rotation.y = Math.sin(r.t * 0.31 + r.carro.i) * 0.35 * (dirige ? 0.4 : 1); bn.cab.rotation.x = Math.sin(r.t * 0.17) * 0.06;
  }
  const angulo = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

  // ================================================================ laco (chamado a cada quadro)
  R.atualizar = function (dt, t) {
    if (!R.ativa) return;
    const cin = P.cinema && P.cinema.ativa;
    // meus dados para os outros (10 por segundo)
    tPos += dt;
    if (tPos > 0.1 && R.comecou) {
      tPos = 0; const q = P.jog, r2 = v => Math.round(v * 100) / 100;
      tx({ t: 'p2eu', i: R.meuId, x: r2(q.pos.x), y: r2(q.pos.y), z: r2(q.pos.z), ry: r2(q.yaw), rx: r2(q.pitch), l: q.lanterna ? 1 : 0, a: q.agachado > 0.5 ? 1 : 0 });
    }
    // os outros
    const euPos = P.jog.pos;
    R.remotos.forEach(r => {
      if (r.carro && !cin) R.descerDoCarro(); // a cena acabou de outro jeito (pulou, saiu): ninguem fica preso no carro
      if (r.carro) {
        r.g.visible = true; r.tag.visible = false; if (r.cone) r.cone.visible = false;
        if (r.bn.lanterna && r.bn.lanterna.parent) r.bn.lanterna.parent.visible = false;
        r.t += dt; r.bn.animar(0, 0, false, { t: r.t }); poseSentado(r);
        const voz = J.rede.vozDe(r.id); if (voz) { r.g.getWorldPosition(wp); voz.pos(wp.x, wp.y + 1.2, wp.z); voz.vol(1); }
        return;
      }
      const vis = r.visto && !cin;
      r.g.visible = vis;
      if (!r.visto) return;
      const k = 1 - Math.exp(-dt * 12);
      r.ant.copy(r.pos); r.pos.lerp(r.alvo, k);
      const d = Math.hypot(r.pos.x - r.ant.x, r.pos.z - r.ant.z), vel = dt > 0 ? d / dt : 0;
      r.fase += d / 1.25 * Math.PI * 2; r.mov += (Math.min(1, vel / 1.4) - r.mov) * Math.min(1, dt * 8);
      r.t += dt; r.ry += angulo(r.alvoRy - r.ry) * Math.min(1, dt * 10);
      r.g.rotation.y = r.ry; r.bn.cab.rotation.x = -r.rx * 0.8;
      r.bn.animar(r.fase, r.mov, !!r.a, { t: r.t, porMetro: Math.PI * 2 / 1.25 });
      if (r.bn.lanterna && r.bn.lanterna.parent) r.bn.lanterna.parent.visible = !!r.l;
      if (r.cone) r.cone.visible = !!r.l && vis;
      r.tag.visible = vis && r.pos.distanceTo(euPos) < 16;
      const voz = J.rede.vozDe(r.id); if (voz) { voz.pos(r.pos.x, r.pos.y + 1.6, r.pos.z); voz.vol(1); }
    });
    if (!R.comecou) return;
    // estado compartilhado do mundo (4 vezes por segundo)
    tPoll += dt; if (tPoll > 0.25) { tPoll = 0; enviarMudancas(); }
    // o anfitriao manda o relogio e o clima
    if (R.host) { tRel += dt; if (tRel > 1) { tRel = 0; J.rede.transmitir({ t: 'p2rel', m: Math.round(P.estado.minutos * 10) / 10, c: P.estado.tempo }); } }
  };

  // ================================================================ estado compartilhado
  function coletar() {
    const out = {}, e = P.estado, f = e.flags || {};
    for (const k in f) out['f.' + k] = f[k];
    out.inv = P.inv.lista.slice();
    for (const k in P.torre.luzes) out['lz.' + k] = !!P.torre.luzes[k].ligada;
    P.torre.portas.forEach(p => { out['pt.' + p.id] = !!p.aberta; });
    const M = P.moveis; if (M) {
      if (M.tv) out.tv = !!M.tv.ligada;
      if (M.gaveta) out.gav = !!M.gaveta.aberta;
      if (M.armario) out.arm = !!M.armario.aberto;
      if (M.geladeira && M.geladeira.aberta !== undefined) out.gel = !!M.geladeira.aberta;
    }
    out.en = e.energia !== false;
    return out;
  }
  function semear() { ultimo = {}; const o = coletar(); for (const k in o) ultimo[k] = j(o[k]); }
  function enviarMudancas() {
    const o = coletar(), d = {}; let n = 0;
    for (const k in o) { const s = j(o[k]); if (ultimo[k] !== s) { ultimo[k] = s; d[k] = o[k]; n++; } }
    if (n) tx({ t: 'p2est', d });
  }
  function aplicar(d) {
    const e = P.estado, f = e.flags = e.flags || {}, M = P.moveis; let visual = false;
    for (const k in d) {
      const v = d[k];
      if (k.startsWith('f.')) {
        const n = k.slice(2), cur = f[n];
        if (Array.isArray(v) && Array.isArray(cur)) v.forEach(x => { if (!cur.some(y => j(y) === j(x))) cur.push(x); }); // no mesmo array (a historia guarda a referencia)
        else f[n] = v;
        ultimo[k] = j(f[n]); visual = true;
      } else if (k === 'inv') { if (Array.isArray(v)) { v.forEach(id => { if (!P.inv.tem(id)) P.inv.lista.push(id); }); ultimo.inv = j(P.inv.lista); visual = true; } }
      else if (k.startsWith('lz.')) { const L = P.torre.luzes[k.slice(3)]; if (L && L.ligada !== !!v) { L.ligar(!!v, true); e.luzes = e.luzes || {}; e.luzes[k.slice(3)] = !!v; } ultimo[k] = j(!!v); }
      else if (k.startsWith('pt.')) { const p = P.torre.portas.find(x => String(x.id) === k.slice(3)); if (p && p.aberta !== !!v && !p.trancada) p.abrir(!!v); if (p) ultimo[k] = j(p.aberta); }
      else if (k === 'tv' && M && M.tv) { if (M.tv.ligada !== !!v) { M.tv.ligar(!!v); if (H.aoTV) H.aoTV(!!v); } ultimo.tv = j(M.tv.ligada); }
      else if (k === 'gav' && M && M.gaveta) { M.gaveta.abrir(!!v); ultimo.gav = j(!!v); }
      else if (k === 'arm' && M && M.armario) { M.armario.abrir(!!v); ultimo.arm = j(!!v); }
      else if (k === 'gel' && M && M.geladeira) { M.geladeira.abrir(!!v); ultimo.gel = j(!!v); }
      else if (k === 'en') { if ((e.energia !== false) !== !!v) { e.energia = !!v; P.torre.aplicarLuzes(); } ultimo.en = j(!!v); }
    }
    if (visual && H.atualizarVisuais) H.atualizarVisuais();
  }
  function aplicarRelogio(m, c) {
    const e = P.estado, mudouTempo = c && c !== e.tempo;
    if (Math.abs(e.minutos - m) > 0.4) e.minutos = m;
    if (c) e.tempo = c;
    const bucket = Math.floor(m / 5);
    if (mudouTempo || bucket !== tBucket) { tBucket = bucket; P.clima.definir(e.minutos / 60, e.tempo, 4); }
  }

  // ================================================================ portoes da historia (ate) e passos
  R.gates = {
    gate(e) { const k0 = pk() + ':' + hash(String(e.cond)); ords[k0] = (ords[k0] || 0) + 1; e.mpKey = k0 + '#' + ords[k0]; },
    libera(e, ok) {
      if (ok && !e.relatado) { e.relatado = true; if (R.host) liberar(e.mpKey); else J.rede.enviar({ t: 'p2c', k: e.mpKey }); }
      return liberados.has(e.mpKey);
    },
    async antesDoPasso() {
      const e = P.estado, meu = ptr(e.dia, e.passo);
      if (R.host) {
        R.emPasso = true; R.ponteiro = meu; clearTimeout(fallback);
        J.rede.transmitir({ t: 'p2paso', d: e.dia, p: e.passo, s: coletar(), m: Math.round(e.minutos * 10) / 10, c: e.tempo });
        return false;
      }
      while (R.ativa && R.ponteiro < meu) await H.ateLocal(() => !R.ativa || R.ponteiro >= meu);
      if (!R.ativa) return false;
      if (R.ponteiro > meu) { // ficou para tras: vai para onde o anfitriao esta
        if (snapUlt) aplicar(snapUlt);
        const d = Math.floor(R.ponteiro / 1000), p = R.ponteiro % 1000, mudou = d !== e.dia;
        e.dia = d; e.passo = p; if (mudou) { e.objetivo = ''; H.sincronizar(); }
        return true;
      }
      R.emPasso = true; return false;
    },
    async fimDoPasso(p) {
      R.emPasso = false; const k = pk();
      if (!R.host) { J.rede.enviar({ t: 'p2fim', k }); return; }
      if (p && p.cena) { // cena de cinema: espera os outros terminarem (ate 8 s) para ninguem perder o final
        const t0 = performance.now();
        await H.ateLocal(() => { if (!R.ativa || performance.now() - t0 > 8000) return true; const f = fins.get(k); return J.rede.clientes.every(id => f && f.has(id)); });
      }
    }
  };
  function liberar(k) { if (liberados.has(k)) return; liberados.add(k); J.rede.transmitir({ t: 'p2g', k }); }

  // escolhas de dialogo: a primeira resposta do grupo vale para todos
  R.novaEscolha = function (opcoes, cb) {
    const k0 = pk() + ':esc:' + hash(opcoes.join('|')); ords[k0] = (ords[k0] || 0) + 1; const k = k0 + '#' + ords[k0];
    const reg = { cb, feito: false }; escolhas.set(k, reg);
    const ja = escolhas.get(k + '!'); if (ja !== undefined) setTimeout(() => resolverEscolha(k, ja), 0);
    return { enviar: i => { if (R.host) decidir(k, i); else J.rede.enviar({ t: 'p2esc', k, i }); }, cancelar: () => escolhas.delete(k) };
  };
  function decidir(k, i) { if (escolhas.get(k + '!') !== undefined) return; escolhas.set(k + '!', i); J.rede.transmitir({ t: 'p2escok', k, i }); resolverEscolha(k, i); }
  function resolverEscolha(k, i) { const reg = escolhas.get(k); if (!reg || reg.feito) return; reg.feito = true; escolhas.delete(k); reg.cb(i); }

  // avisos de acoes que valem para todos (radio atendido, celular, fita)
  R.avisar = function (m) { tx(m); };

  // ================================================================ mensagens
  R.msg = function (m, de) {
    if (!R.ativa || !m) return;
    const t = m.t;
    // --- o que o anfitriao recebe
    if (R.host) {
      if (t === 'p2pronto') {
        prontos.add(de); if (R.statusOverlay && !R.comecou) R.statusOverlay();
        if (R.comecou) { // chegou atrasado: entra na hora do grupo
          J.rede.enviarPara(de, { t: 'p2vai', dia: P.estado.dia, passo: P.estado.passo, tarde: 1, s: coletar(), m: P.estado.minutos, c: P.estado.tempo, lib: [...liberados].filter(k => k.startsWith(pk() + ':')) });
        } else if (euPronto && R.lista.every(p => prontos.has(p.id))) comecar();
      }
      else if (t === 'p2c') liberar(String(m.k));
      else if (t === 'p2esc') decidir(String(m.k), m.i | 0);
      else if (t === 'p2fim') {
        const k = String(m.k); if (!fins.has(k)) fins.set(k, new Set()); fins.get(k).add(de);
        // o anfitriao travou numa espera que so os outros resolvem: depois de um tempo segue junto com eles
        if (R.emPasso && k === pk()) { clearTimeout(fallback); fallback = setTimeout(() => { if (R.ativa && R.emPasso && pk() === k) H.irPara(P.estado.dia, P.estado.passo + 1); }, 7000); }
      }
      else if (t === 'p2eu') { posRemota(de, m); J.rede.transmitir(Object.assign({}, m, { i: de }), de); }
      else if (t === 'p2est') { aplicar(m.d || {}); J.rede.transmitir(m, de); }
      else if (t === 'p2radio' || t === 'p2tel' || t === 'p2fita' || t === 'p2fitaparar') { remoto(m); J.rede.transmitir(m, de); }
      return;
    }
    // --- o que os outros jogadores recebem do anfitriao
    if (t === 'p2vai') {
      if (R.comecou) return;
      R.comecou = true; if (overlay) { overlay.remove(); overlay = null; }
      P.audio.silenciar(false, 0.6);
      if (m.tarde) { (m.lib || []).forEach(k => liberados.add(String(k))); }
      H.iniciar({ dia: m.dia || 1, passo: m.passo || 0, novoDia: true });
      semear(); if (m.s) { snapUlt = m.s; aplicar(m.s); }
      if (m.m !== undefined) aplicarRelogio(+m.m, m.c);
    }
    else if (t === 'p2paso') {
      const novo = ptr(m.d | 0, m.p | 0); snapUlt = m.s || snapUlt;
      if (novo > R.ponteiro) R.ponteiro = novo;
      if (m.s) aplicar(m.s);
      if (m.m !== undefined) aplicarRelogio(+m.m, m.c);
      // ainda estou num passo antigo: pulo para o do anfitriao
      if (R.emPasso && R.comecou && novo > ptr(P.estado.dia, P.estado.passo)) { R.emPasso = false; H.irPara(m.d | 0, m.p | 0); }
    }
    else if (t === 'p2g') liberados.add(String(m.k));
    else if (t === 'p2escok') { escolhas.set(String(m.k) + '!', m.i | 0); resolverEscolha(String(m.k), m.i | 0); }
    else if (t === 'p2rel') { if (R.comecou) aplicarRelogio(+m.m, m.c); }
    else if (t === 'p2eu') { posRemota(String(m.i), m); }
    else if (t === 'p2est') aplicar(m.d || {});
    else if (t === 'p2radio' || t === 'p2tel' || t === 'p2fita' || t === 'p2fitaparar') remoto(m);
  };
  function remoto(m) {
    if (!R.comecou) return;
    if (m.t === 'p2radio' && P.radio) P.radio.abrir(true);
    else if (m.t === 'p2tel' && P.tel) P.tel.atender(true);
    else if (m.t === 'p2fita' && P.fitas && P.FITAS[String(m.id)]) P.fitas.tocar(String(m.id), true);
    else if (m.t === 'p2fitaparar' && P.fitas) P.fitas.parar(false, true);
  }
})(J.p2);
