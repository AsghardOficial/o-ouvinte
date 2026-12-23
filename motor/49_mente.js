// mente.js — a cabeca do Ouvinte (temporadas 1 e 2). Ele NAO enxerga: tudo o que ele sabe veio de um som (ou da luz da lanterna na pele).
// 1) sentidos: o que ele ouviu, de onde e de quem; 2) humor: um "diretor" que aperta quando esta calmo demais e solta quando ja assustou muito;
// 3) o que ele faz: ronda, espia pelo batente, encosta a orelha no chao e no armario, finge que foi embora, espera no escuro, gruda no teto.
// O teatro (onde rondar, em que porta espiar) pode usar a posicao das pessoas; PEGAR alguem, so por barulho, luz ou encostando.
window.J = window.J || {};
J.mente = (() => {
  const PI = Math.PI, R = Math.random, V3 = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); }, volta = a => Math.atan2(Math.sin(a), Math.cos(a)), plano2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  // VELOCIDADES (m/s). Voce anda a 2,6, corre a 5 e agachado vai a 1,4.
  const VEL = { vagando: 1.05, procurando: 1.25, investigando: 1.7, cacaMin: 1.4, cacaMax: 3.6, corrida: 4.6, investigaRapido: 2.6, furtivo: 2.0 };
  const FRESCO = 1500; // ms: sem ouvir nada por esse tempo, ele para de "correr atras" e so vai ate o ultimo lugar
  const DEITADO = { cama: 1, mesa: 1, balcao: 1 }; // esconderijos rente ao chao: ele abaixa a cabeca ate la
  const dirDoEsc = e => { const dx = e.cam.x - e.entrada.x, dz = e.cam.z - e.entrada.z, d = Math.hypot(dx, dz) || 1; return [dx / d, dz / d]; };

  // ---------- o CORPO acompanha a cabeca (roda em todo aparelho, tambem no do amigo: so precisa de M.modo, M.modoId e da posicao) ----------
  const PG = [0, 1].map(() => ({ p: [0, 0, 0], d: [0, 0, 1], n: [0, -1, 0], c: null, f: [0.5, 0.8], k: 1 }));
  function corpo(M, casa, dt, t) {
    if (M.modo !== M._modo) { const a = M._modo; M._modo = M.modo; M._tModo = 0; M._feito = false; if (M.onModo) M.onModo(M.modo, a || ''); } M._tModo += dt; const tm = M._tModo;
    M.espiaTeto = M.modo === 'espia' && M.modoId >= 1000; // (espiando pendurada no teto, por cima da porta)
    if (M.modo === 'espia') { // atras do batente: os dedos dobram na quina, um em cima do outro, e a cabeca aparece de lado
      const id = M.modoId % 1000, b = batente(M, casa, id >> 1, id & 1); if (b) {
        if (M.anim) { const e = M.grupo.scale.y || 1, dx = b.qx - M.pos.x, dz = b.qz - M.pos.z, c = Math.cos(M.ry), n = Math.sin(M.ry), q = M.anim.G.quina || (M.anim.G.quina = [0, 0]); q[0] = (dx * c - dz * n) / e * (M.espiaTeto ? -1 : 1); q[1] = (dx * n + dz * c) / e; b.y = casa.portas[id >> 1].y || M.pos.y; M.anim.G.bat = b; if (M.espiaTeto) M.anim.G.viga = (J.paredes.altoDe(M, casa) || 3) - 2.2 - (b.y - M.pos.y); } // a quina, vista por ela
        M.ladoEspia = b.lado; const i = b.lado > 0 ? 1 : 0; [[i, 1.22, 0.02], [1 - i, 1.72, 0.10]].forEach(([q, h, at]) => { const g = PG[q], ent = sv(tm, 0.15 + at * 6, 0.9 + at * 6), un = 0.03 * Math.sin(t * 5.1 + q * 2); g.p[0] = b.qx - b.ox * (0.115 + 0.05 * (1 - ent)); g.p[1] = M.pos.y + h; g.p[2] = b.qz - b.oz * (0.115 + 0.05 * (1 - ent)); g.p[0] += b.sx * 0.075; g.p[2] += b.sz * 0.075; g.d[0] = b.ox * 0.92 - b.sx * 0.10; g.d[1] = 0.34; g.d[2] = b.oz * 0.92 - b.sz * 0.10; g.n[0] = -b.sx; g.n[1] = 0; g.n[2] = -b.sz; g.c = [b.sx * 0.8 - b.ox * 0.5, -0.55, b.sz * 0.8 - b.oz * 0.5]; g.f[0] = 0.72 + un; g.f[1] = 1.05 - un; g.k = 1; }); M.pega = PG;
      }
    } else if (M.modo === 'armario' || M.modo === 'murro' || M.modo === 'abre') {
      const e = casa.esconderijos[M.modoId]; if (e) {
        const fx = Math.sin(M.ry), fz = Math.cos(M.ry), lx = fz, lz = -fx; if (!M._feito || M._dEsc === undefined) { M._dEsc = casa.sonda ? Math.min(casa.sonda(M.pos.x, M.pos.y + 1.25, M.pos.z, fx, fz, 1.5), casa.sonda(M.pos.x, M.pos.y + 0.8, M.pos.z, fx, fz, 1.5)) : 0.7; M._feito = true; } const D = lim(M._dEsc, 0.35, 1.3) - 0.035, bate = M.modo === 'murro' ? 1 : 0;
        for (let i = 0; i < 2; i++) { const g = PG[i], s = i ? 1 : -1, desce = 0.30 * sv((t * 0.23 + i * 0.5) % 1, 0.1, 0.85) * (1 - bate), v = bate ? 0.30 * (sv(tm, 0, 0.22) - sv(tm, 0.24, 0.31)) : 0, lado = 0.20 + 0.10 * i; g.p[0] = M.pos.x + fx * (D - 0.055 - v) + lx * s * lado; g.p[1] = M.pos.y + (i ? 1.62 : 1.16) - desce + v * 1.1; g.p[2] = M.pos.z + fz * (D - 0.055 - v) + lz * s * lado; g.d[0] = fx * 0.16 + lx * s * 0.20; g.d[1] = 0.96; g.d[2] = fz * 0.16 + lz * s * 0.20; g.n[0] = fx; g.n[1] = 0; g.n[2] = fz; g.c = [lx * s * 0.8 - fx * 0.3, -0.6, lz * s * 0.8 - fz * 0.3]; g.f[0] = bate ? 1.2 : 0.06 + 0.05 * Math.sin(t * 6 + i); g.f[1] = bate ? 1.4 : 0.42 + 0.12 * Math.sin(t * 7 + i * 2); g.k = 1; } M.pega = PG;
        if (bate && !M._bateu && tm > 0.27) { M._bateu = true; if (M.onMurro) M.onMurro(e); }
        if (M.modo === 'abre' && !M._bateu && tm > 0.30) { M._bateu = true; if (e.abre && J.esconde && J.esconde._) J.esconde._.mexe(e, [[0, 0.16, 1.85, 'bate'], [2.6, 4.4, 0, 'fecha']]); if (M.onMurro) M.onMurro(e, true); }
      }
      if (M.modo === 'armario') M._bateu = false;
    } else if ((M.modo === 'cheira' || M.modo === 'grita') && M.modoId !== 1 && M.foco) { // cheirando o rosto de quem esta em pe: as duas maos se fecham devagar em volta da cabeca, sem encostar
      const fx = Math.sin(M.ry), fz = Math.cos(M.ry), lx = fz, lz = -fx, ab = M.modo === 'grita' ? 0.10 : 0.15 * (1 - sv(tm, 0.6, 4.2)), y = M.pos.y + 1.52;
      for (let i = 0; i < 2; i++) { const g = PG[i], s = i ? 1 : -1, l = s * (0.325 + ab + 0.018 * Math.sin(t * 1.3 + i * 2)); g.p[0] = M.foco.x - fx * 0.30 + lx * l; g.p[1] = y - 0.10 + 0.035 * Math.sin(t * 0.9 + i * 1.7); g.p[2] = M.foco.z - fz * 0.30 + lz * l; g.d[0] = fx * 0.62 + lx * s * 0.05; g.d[1] = 0.76; g.d[2] = fz * 0.62 + lz * s * 0.05; g.n[0] = -lx * s; g.n[1] = -0.08; g.n[2] = -lz * s; g.c = [lx * s * 0.95, -0.62, lz * s * 0.95]; const tr = 0.06 * Math.sin(t * 7.3 + i * 2); g.f[0] = (M.modo === 'grita' ? -0.10 : 0.10) + tr; g.f[1] = (M.modo === 'grita' ? 0.80 : 0.34) - tr; g.k = M.modo === 'grita' ? 1 : sv(tm, 0.25, 1.5); } M.pega = PG;
    } else { M.pega = null; M._bateu = false; M._dEsc = undefined; }
  }
  // o batente da porta: q = a quina, o = para onde fica o vao, s = para o lado de ca da parede, p = onde ele para
  function batente(M, casa, ip, ed) {
    const po = casa.portas[ip]; if (!po || !po.col) return null; const k = po.col, h = po.horiz === undefined ? (k.x1 - k.x0) > (k.z1 - k.z0) : po.horiz, cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2, o = { ip, ed };
    if (h) { const s = M.pos.z >= cz ? 1 : -1; o.sx = 0; o.sz = s; o.ox = ed ? -1 : 1; o.oz = 0; o.qx = ed ? k.x1 : k.x0; o.qz = cz + s * 0.09; } else { const s = M.pos.x >= cx ? 1 : -1; o.sx = s; o.sz = 0; o.ox = 0; o.oz = ed ? -1 : 1; o.qz = ed ? k.z1 : k.z0; o.qx = cx + s * 0.09; }
    o.px = o.qx - o.ox * 0.36 + o.sx * 0.52; o.pz = o.qz - o.oz * 0.36 + o.sz * 0.52; o.ry = Math.atan2(-o.sx + o.ox * 0.16, -o.sz + o.oz * 0.16); o.lado = o.ox * Math.cos(o.ry) - o.oz * Math.sin(o.ry) >= 0 ? 1 : -1; return o;
  }

  // em que quina fica a dobradica (a folha aberta tapa esse lado): 0, 1 ou -1 (nao da para saber)
  function dobradica(po) { const v = po.pivo && po.pivo.position, k = po.col; if (!v || !k) return -1; const h = po.horiz === undefined ? (k.x1 - k.x0) > (k.z1 - k.z0) : po.horiz, a = Math.abs(h ? v.x - k.x0 : v.z - k.z0), b = Math.abs(h ? v.x - k.x1 : v.z - k.z1); return Math.abs(a - b) < 0.2 ? -1 : a < b ? 0 : 1; }

  // ---------- a IA (roda em quem manda na partida) ----------
  function criar(M, casa) {
    const olho = () => V3(M.pos.x, M.pos.y + 2.0, M.pos.z), dificil = () => J.modoAudicao === 'dificil', limiar = () => J.LIMIAR || 0.4; // audicao dificil: quase surdo, mas a voz acima da linha faz ele CORRER
    const pressaDe = f => lim((f - limiar()) / (1 - limiar()), 0, 1); // quanto mais alto acima da linha do medidor, mais rapido ele corre
    Object.assign(M, { modo: '', modoId: -1, jeito: 0, foco: null, mudo: 0, perto: 99, pega: null, tetoK: 0, ladoEspia: 1, ladoChao: 1, tregua: 0, _modo: '', _tModo: 0 });
    let plano = null, rit = 1, tRit = 1, sumido = 0; const cd = { espia: 8, raiva: 25, finge: 20, sussurro: 18, toc: 30, grita: 60, sair: 0, teto: 14, parede: 3 }, cheirou = new Map(), tPorta = new Map(), vistos = new Map(), gosto = {};
    const dir = { tensao: 0, calmo: 0, alivio: 0, esp: 48 + R() * 30, d: 99, quem: null };

    function mudar(e, modo, id) {
      if (M.morto && e !== 'morto') return; const antes = M.estado; M.modo = modo || ''; M.modoId = id === undefined ? -1 : id; if (antes === e) return; M.estado = e; M.tEstado = performance.now() / 1000;
      if (M.onEstado) M.onEstado(e, antes);
      if (M.emissor) { if (e === 'ouvindo') M.emissor.estalo(); if (e === 'cacando' && antes !== 'cacando') M.emissor.urro(); }
    }
    const irPara = p => { M.caminho = casa.caminho(M.pos, p); return M.caminho.length > 0; };
    const compr = (de, cam) => { let l = 0, u = de; for (const q of cam) { l += Math.hypot(q.x - u.x, q.z - u.z); u = q; } return l; };
    const para = (modo, t, id) => { M.semEspaco = espaco(M.pos, 0.4) < 0.60; mudar('ouvindo', modo, id); M.pausa = t; };
    const vel = {}; // para onde cada pessoa esta indo (so para o teatro: escolher onde esperar)

    // MEMORIA: onde ele ouviu gente nos ultimos minutos (vagando, ele volta a rondar esses lugares)
    // e a TRILHA de cada um (os ultimos sons: para onde a pessoa estava indo quando ficou quieta)
    const memoria = [], trilhas = new Map();
    function lembrar(p, quem) {
      const agora = performance.now();
      if (!memoria.length || memoria[memoria.length - 1].p.distanceTo(p) > 2.5) memoria.push({ p: p.clone(), t: agora });
      while (memoria.length > 12 || (memoria.length && agora - memoria[0].t > 150000)) memoria.shift();
      if (quem === null || quem === undefined) return;
      const tr = trilhas.get(quem) || []; if (!tr.length || tr[tr.length - 1].p.distanceTo(p) > 0.6) tr.push({ p: p.clone(), t: agora });
      while (tr.length > 6 || (tr.length && agora - tr[0].t > 9000)) tr.shift(); trilhas.set(quem, tr);
    }
    function rumo(quem) { // direcao em que a pessoa andava (normalizada) ou null
      const tr = trilhas.get(quem); if (!tr || tr.length < 2) return null;
      const u = tr[tr.length - 1], a0 = tr.find(q => u.t - q.t < 6000 && q.p.distanceTo(u.p) > 1.2); if (!a0) return null;
      const d = V3(u.p.x - a0.p.x, 0, u.p.z - a0.p.z); return d.lengthSq() > 0.01 ? d.normalize() : null;
    }
    const espaco = (p, h) => { let m = 9; if (casa.sonda) for (let k = 0; k < 8; k++) m = Math.min(m, casa.sonda(p.x, p.y + h, p.z, Math.sin(k * PI / 4), Math.cos(k * PI / 4), 2)); return m; };
    const vistoPor = (vivos, p, h, dist) => vivos.some(j => { const d = plano2(j.pos, p); return d < (dist || 24) && casa.visao(V3(j.pos.x, j.pos.y + 1.4, j.pos.z), V3(p.x, p.y + h, p.z)); });

    // ---------- humor: aperta quando esta calmo demais, solta depois de muito susto ----------
    function diretor(dt, vivos) {
      let d = 99, quem = null; for (const j of vivos) { const q = plano2(j.pos, M.pos) + Math.abs(j.pos.y - M.pos.y) * 3; if (q < d) { d = q; quem = j; } const u = vel[j.id] || (vel[j.id] = { x: j.pos.x, z: j.pos.z, dx: 0, dz: 0 }), k = Math.min(1, dt * 0.5); u.dx += ((j.pos.x - u.x) / Math.max(dt, 0.001) - u.dx) * k; u.dz += ((j.pos.z - u.z) / Math.max(dt, 0.001) - u.dz) * k; u.x = j.pos.x; u.z = j.pos.z; } dir.d = d; dir.quem = quem;
      const press = M.estado === 'cacando' || M.estado === 'investigando'; for (const k in cd) cd[k] -= dt; M.tregua = Math.max(0, M.tregua - dt);
      if (press) { dir.calmo = 0; dir.tensao = Math.min(1, dir.tensao + dt * 0.040); } else if (d < 9) { dir.calmo = Math.max(0, dir.calmo - dt * 0.4); dir.tensao = Math.min(1, dir.tensao + dt * 0.014); } else { dir.calmo += dt; dir.tensao = Math.max(0, dir.tensao - dt * 0.012); }
      if (dir.alivio > 0) { dir.alivio -= dt; if (dir.alivio <= 0) dir.tensao = 0.15; } else { dir.esp -= dt * (dir.calmo > 30 ? 1.5 : 1); if (dir.tensao >= 1 && (M.estado === 'vagando' || M.estado === 'procurando' || M.estado === 'ouvindo') && !plano && !(M.tetoK > 0)) aliviar(vivos); }
    }
    function longe(vivos, min) { let m = null; for (let k = 0; k < 26; k++) { const p = casa.pontoAleatorio(); let d = 99; for (const j of vivos) d = Math.min(d, plano2(j.pos, p) + Math.abs(j.pos.y - p.y) * 3); if (d >= min && (!m || d > m.d)) m = { p, d }; } return m && m.p; }
    function aliviar(vivos) { // ja apertou bastante: vai para longe e deixa respirar
      dir.alivio = 22 + R() * 14; M.pontos = []; M.som = null; M.buscar = false; plano = null; const p = longe(vivos, 13); mudar('vagando'); if (!p || !irPara(p)) vagar(vivos);
    }

    // ---------- ronda ----------
    function vagar(jogadores) {
      const vivos = (jogadores || []).filter(j => j.vivo); plano = null; mudar('vagando');
      if (dir.alivio > 0) { const p = longe(vivos, 11); if (p && irPara(p)) return; }
      if (memoria.length && R() < 0.4) { // volta a rondar onde ja ouviu alguem (sem pressa): quem fica escondido muito tempo no mesmo canto nao fica tranquilo
        const m = memoria[Math.floor(R() * memoria.length)].p;
        for (let k = 0; k < 8; k++) { const a = R() * PI * 2, r = 1.5 + R() * 3, p = V3(m.x + Math.cos(a) * r, m.y, m.z + Math.sin(a) * r); if (p.distanceTo(M.pos) > 4 && irPara(p)) return; }
      }
      // vaga para perto de onde tem gente (sem saber exatamente onde): quanto mais calmo esta, mais perto ele passa
      if (vivos.length && R() < 0.25 + 0.55 * sv(dir.calmo, 18, 60)) {
        const j = vivos[Math.floor(R() * vivos.length)], r0 = 7 - 2.5 * sv(dir.calmo, 30, 80);
        for (let k = 0; k < 12; k++) { const a = R() * PI * 2, r = r0 + R() * 6, p = V3(j.pos.x + Math.cos(a) * r, j.pos.y, j.pos.z + Math.sin(a) * r); if (irPara(p)) return; }
      }
      for (let k = 0; k < 20; k++) { const p = casa.pontoAleatorio(), d = p.distanceTo(M.pos); if (d > 5 && d < 30 && irPara(p)) return; }
    }
    // chegou a algum lugar sem ter ouvido ninguem: o que ele faz ali
    function descansar(vivos) {
      if (plano) { const f = plano.f; plano = null; if (f && f(vivos)) return; }
      if (dir.alivio <= 0 && dir.esp <= 0 && especial(vivos)) return;
      const r = R(), alt = casa.alturaLivre ? casa.alturaLivre(M.pos.x, M.pos.z, M.pos.y) : 9, folga = espaco(M.pos, 0.4), escada = casa.naEscada && casa.naEscada(M.pos.x, M.pos.z);
      if (r < 0.24) para('', 4.5 + R() * 3.5);
      else if (r < 0.50 && cd.teto <= 0 && !escada && subir(vivos)) return;
      else if (r < 0.60 && !escada && colarNaParede()) return;
      else if (r < 0.70 && folga > 0.85 && !escada) { M.ladoChao = R() < 0.5 ? 1 : -1; para('chao', 4.5 + R() * 2.5); }
      else if (r < 0.75 && alt > 2.7 && !escada) para('alto', 2.8 + R() * 1.6);
      else if (r < 0.84 && !escada) { let md = 1.7, ma; if (casa.sonda) for (let k = 0; k < 8; k++) { const d = casa.sonda(M.pos.x, M.pos.y + 1.2, M.pos.z, Math.sin(k * PI / 4), Math.cos(k * PI / 4), 2); if (d < md) { md = d; ma = k * PI / 4; } } if (ma !== undefined) M.ryAlvo = ma; para('parado', 5 + R() * 5); M.mudo = 0.7; } // so fica ali, virado para a parede, sem fazer som nenhum
      else vagar(vivos);
    }

    // ---------- espiar pelo batente ----------
    function querEspiar(ux, uz, vivos) { // tem uma porta logo a frente, no caminho, e ele nao esta com pressa
      if (cd.espia > 0 || plano || M.som && performance.now() - M.som.t < 4000) return false; let me = null;
      casa.portas.forEach((po, i) => { if (!po.col || po.trancada || Math.abs(po.y - M.pos.y) > 1.2 || (tPorta.get(i) || 0) > performance.now()) return; const dx = po.x - M.pos.x, dz = po.z - M.pos.z, d = Math.hypot(dx, dz); if (d < 2.3 && d > 1.0 && (dx * ux + dz * uz) / d > 0.75 && (!me || d < me.d)) me = { i, d, po }; }); if (!me) return false;
      const cx = me.po.x + ux * 3, cz = me.po.z + uz * 3, gente = vivos.some(j => Math.abs(j.pos.y - M.pos.y) < 1.5 && Math.hypot(j.pos.x - cx, j.pos.z - cz) < 7); if (R() > (gente ? 0.85 : 0.22)) { tPorta.set(me.i, performance.now() + 9000); return false; }
      const db = dobradica(me.po); for (const ed of db === 0 ? [1] : db === 1 ? [0] : R() < 0.5 ? [0, 1] : [1, 0]) {
        const b = batente(M, casa, me.i, ed), p = V3(b.px, M.pos.y, b.pz), c = p.clone(); casa.colidir(c, 0.22); if (Math.hypot(c.x - p.x, c.z - p.z) > 0.12) continue; const cam = casa.caminho(M.pos, p); if (!cam.length || compr(M.pos, cam) > 3.4) continue;
        const fim = M.caminho[M.caminho.length - 1], alvo = fim && fim.clone(), eraProc = M.estado === 'procurando'; M.caminho = [...cam.slice(0, -1), p]; tPorta.set(me.i, performance.now() + 45000); cd.espia = 14 + R() * 12;
        plano = { tipo: 'espia', ry: b.ry, f() { // chegou no batente: porta fechada range e abre devagar; depois a cabeca aparece
          if (!me.po.aberta) { casa.abrirPorta(me.po.id, true, false); J.audio.som('rangido', { x: me.po.x, y: me.po.y + 1.2, z: me.po.z }, 0.7); if (M.onPorta) M.onPorta(me.po.id, true); }
          M.ryAlvo = b.ry; para('espia', 2.6 + R() * 1.8, me.i * 2 + ed); plano = { tipo: 'depoisEspia', f(vv) { if (R() < 0.62 && alvo && irPara(alvo)) { const a = M.caminho; mudar(eraProc ? 'procurando' : 'vagando'); M.caminho = a; return true; } if (eraProc && M.pontos.length) { proximoPonto(vv); return true; } vagar(vv); return true; } }; return true;
        } }; return true;
      }
      return false;
    }

    // ---------- emboscadas (uma de cada vez, com um bom tempo entre elas) ----------
    function especial(vivos) {
      const soltos = vivos.filter(j => !j.escondido); dir.esp = 14; if (!soltos.length || M.som) return false; const j = soltos[Math.floor(R() * soltos.length)], d = plano2(j.pos, M.pos); if (d < 6 || d > 30 || Math.abs(j.pos.y - M.pos.y) > 1.2) return false;
      const u = vel[j.id], vd = u ? Math.hypot(u.dx, u.dz) : 0, tipo = R() < 0.6 ? 'teto' : 'escuro'; let me = null;
      for (let k = 0; k < 40; k++) { // um lugar por onde a pessoa deve passar, mas que ela nao esta vendo agora
        const a = vd > 0.3 && k < 26 ? Math.atan2(u.dx, u.dz) + (R() * 2 - 1) * 1.2 : R() * PI * 2, r = 4.5 + R() * 5.5, p = V3(j.pos.x + Math.sin(a) * r, j.pos.y, j.pos.z + Math.cos(a) * r), c = p.clone(); casa.colidir(c, 0.4); if (plano2(c, p) > 0.05 || (casa.naEscada && casa.naEscada(p.x, p.z))) continue;
        const alt = casa.alturaLivre ? casa.alturaLivre(p.x, p.z, p.y) : 9; if (tipo === 'teto' && (alt < 2.55 || alt > 3.9 || espaco(p, 1.6) < 0.55)) continue; if (vistoPor([j], p, 1.4) || vistoPor([j], p, 0.5)) continue; const cam = casa.caminho(j.pos, p); if (!cam.length) continue; const l = compr(j.pos, cam); if (l > r * 1.8 + 2) continue; const nota = -Math.abs(l - 7) - espaco(p, 1.0) * 0.6 + R(); if (!me || nota > me.nota) me = { p, nota, l };
      }
      if (!me || !irPara(me.p)) return false; dir.esp = 62 + R() * 50; M.rapido = true; const cam = M.caminho; mudar('vagando', 'quatro'); M.caminho = cam; M.mudo = 1;
      plano = { tipo, f(vv) { M.rapido = false; if (vistoPor(vv, M.pos, 1.4, 11)) return false; if (tipo === 'teto') para('teto', 17 + R() * 12); else { const q = dir.quem; if (q) M.ryAlvo = Math.atan2(q.pos.x - M.pos.x, q.pos.z - M.pos.z); para('parado', 11 + R() * 7); } return true; } }; return true;
    }
    // ---------- paredes e teto (motor/48_paredes.js leva o corpo; aqui ela so decide) ----------
    const PD = J.paredes, rumoDe = d => Math.atan2(PD.DIR[d][0], PD.DIR[d][1]), rumoOp = d => Math.atan2(-PD.DIR[d][0], -PD.DIR[d][1]), tetoEm = p => casa.alturaLivre ? casa.alturaLivre(p.x, p.z, p.y) : 0;
    const podeTeto = p => { const a = tetoEm(p); return a > 2.55 && a < 4.7 && !(casa.naEscada && casa.naEscada(p.x, p.z)); };
    const longeLuz = (a, b) => !(casa.lampadas || []).some(l => { const q = l.pos || (l.luz && l.luz.position); if (!q || Math.abs(q.y - M.pos.y) > 4.6 || q.y < M.pos.y) return false; const dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz || 1, k = lim(((q.x - a.x) * dx + (q.z - a.z) * dz) / d2, 0, 1); return Math.hypot(a.x + dx * k - q.x, a.z + dz * k - q.z) < 0.62; });
    // da para ir rastejando em linha reta pelo teto? (sem viga, sem parede em cima da porta, com a mesma altura)
    function reto(a, b) { const l = plano2(a, b); if (l < 0.05) return true; const h = tetoEm(a) - 0.42, ux = (b.x - a.x) / l, uz = (b.z - a.z) / l; for (const s of [0, -0.34, 0.34]) if (casa.sonda(a.x - uz * s, a.y + h, a.z + ux * s, ux, uz, l + 0.62) < l + 0.6) return false; for (let k = 1; k <= 3; k++) { const p = V3(a.x + (b.x - a.x) * k / 3, a.y, a.z + (b.z - a.z) * k / 3); if (Math.abs(tetoEm(p) - tetoEm(a)) > 0.05) return false; } return longeLuz(a, b); }
    // um pe de parede lisa, do chao ao teto, por onde subir ou descer
    function peDeParede(c, r, peloTeto) {
      let me = null; const a0 = tetoEm(c), hs = [0.25, 0.9, 1.6, 2.2, a0 - 0.35]; for (let k = 0; k < 44; k++) {
        const an = R() * PI * 2, q = Math.sqrt(R()) * r, x = c.x + Math.cos(an) * q, z = c.z + Math.sin(an) * q, d = Math.floor(R() * 4), D = PD.lisa(casa, x, c.y, z, d, 2.6, hs); if (!D) continue;
        const p = V3(x + PD.DIR[d][0] * (D - PD.BASE), c.y, z + PD.DIR[d][1] * (D - PD.BASE)), t = p.clone(); casa.colidir(t, 0.3); if (plano2(t, p) > 0.05 || !podeTeto(p) || casa.portas.some(o => Math.abs(o.y - p.y) < 1.5 && Math.hypot(o.x - p.x, o.z - p.z) < 1.25)) continue; const u = V3(p.x - PD.DIR[d][0] * (PD.A2 - PD.BASE), p.y, p.z - PD.DIR[d][1] * (PD.A2 - PD.BASE)); if (peloTeto && !reto(c, u)) continue;
        const l = plano2(p, c); if (!me || l < me.l) me = { p, u, d, l, alto: tetoEm(p) }; if (me && k > 16) break; } return me;
    }
    // vai ate o pe da parede, encosta, e sobe
    function subir(vivos) {
      if (!casa.sonda || !podeTeto(M.pos)) return false; const s = peDeParede(M.pos, 6); if (!s || !irPara(s.p) || compr(M.pos, M.caminho) > 12) return false; cd.teto = 30 + R() * 36; const cam = M.caminho; mudar(M.pontos.length ? 'procurando' : 'vagando'); M.caminho = cam;
      plano = { tipo: 'subir', f() { if (plano2(M.pos, s.p) > 0.5) return false; para('', 0.55); M.ryAlvo = rumoDe(s.d); plano = { tipo: 'subir', f() { M.pos.x = s.p.x; M.pos.z = s.p.z; M.ry = M.ryAlvo = rumoDe(s.d); para('sobe', PD.tempo(s.alto), s.d); M.mudo = 0.7; plano = { tipo: 'teto', f(v2) { M.pos.x = s.u.x; M.pos.z = s.u.z; M.ry = rumoOp(s.d); M.ryAlvo = undefined; return passeio(v2, 0, s.d); } }; return true; } }; return true; } }; return true;
    }
    // la em cima: rasteja pelo teto ou pela quina, para em cima de alguem, espia por cima da porta, e desce de cabeca
    function passeio(vivos, n, dp) {
      M.mudo = 0.8; M.ryAlvo = undefined; const vai = (modo, p, id, depois) => { mudar('vagando', modo, id); M.caminho = [p]; plano = { tipo: 'teto', f: depois }; return true; }, seguir = v => (n < 2 && R() < 0.55 ? passeio(v, n + 1) : descer(v)), parar = v => { para('teto', 3.5 + R() * 4.5); M.mudo = 0.95; plano = { tipo: 'teto', f: seguir }; return true; };
      if (dp !== undefined && R() < 0.55) { const [dx, dz] = PD.DIR[dp], h = tetoEm(M.pos), sg = R() < 0.5 ? 1 : -1; for (const s of [sg, -sg]) { const ux = -dz * s, uz = dx * s, parede = R() < 0.5, L = PD.trecho(casa, M.pos.x, M.pos.y, M.pos.z, dp, ux, uz, 7, parede ? [1.75, 2.3, h - 0.35] : [h - 0.35]) - 0.6; if (L < 1.8) continue; const l = Math.min(L, 2 + R() * 4), p = V3(M.pos.x + ux * l, M.pos.y, M.pos.z + uz * l); if (!reto(M.pos, p)) continue; return vai(parede ? 'parede' : 'quina', p, dp + 4 * Math.floor(R() * 8), v => { if (R() < 0.4) { para(M.modo, 3 + R() * 3, M.modoId); M.mudo = 0.95; plano = { tipo: 'teto', f: v2 => passeio(v2, n + 1) }; return true; } return passeio(v, n + 1); }); } }
      if (R() < 0.45) { // uma porta aberta neste comodo: pendura a cabeca por cima dela
        const ls = casa.portas.map((po, i) => ({ po, i, d: Math.hypot(po.x - M.pos.x, po.z - M.pos.z) })).filter(o => o.po.aberta && o.po.col && Math.abs(o.po.y - M.pos.y) < 1.2 && o.d < 7.5).sort((a, b) => a.d - b.d); for (const { i } of ls) { const db = dobradica(casa.portas[i]), ed = db === 0 ? 1 : db === 1 ? 0 : R() < 0.5 ? 1 : 0, b = batente(M, casa, i, ed), p = V3(b.qx + b.ox * 0.42 + b.sx * 0.50, M.pos.y, b.qz + b.oz * 0.42 + b.sz * 0.50); if (tetoEm(p) > 3.7 || !longeLuz(M.pos, p) || casa.sonda(M.pos.x, M.pos.y + 2.6, M.pos.z, (p.x - M.pos.x) / (plano2(p, M.pos) || 1), (p.z - M.pos.z) / (plano2(p, M.pos) || 1), plano2(p, M.pos) + 0.05) < plano2(p, M.pos)) continue; return vai('teto', p, -1, () => { M.ryAlvo = Math.atan2(-b.sx, -b.sz); para('espia', 4.5 + R() * 2.5, 1000 + i * 2 + ed); M.mudo = 0.95; plano = { tipo: 'teto', f: v2 => { mudar('ouvindo', 'teto'); return descer(v2); } }; return true; }); }
      }
      const gente = vivos.filter(j => !j.escondido && Math.abs(j.pos.y - M.pos.y) < 1.2 && plano2(j.pos, M.pos) < 8); for (let k = 0; k < 34; k++) { const j = gente.length && k < 12 ? gente[Math.floor(R() * gente.length)].pos : null, a = R() * PI * 2, r = j ? 0.9 + R() * 1.1 : 1.8 + R() * 4.2, c = j || M.pos, p = V3(c.x + Math.cos(a) * r, M.pos.y, c.z + Math.sin(a) * r); if (!podeTeto(p) || plano2(p, M.pos) < 1.2 || !reto(M.pos, p)) continue; return vai('teto', p, -1, parar); }
      return n ? descer(vivos) : parar(vivos);
    }
    function descer(vivos) { // desce a parede de cabeca para baixo (se nao achar por onde, se solta)
      const s = peDeParede(M.pos, 5.5, true); if (!s) { M.mudo = 0; mudar('vagando'); vagar(vivos); return true; } M.mudo = 0.8; mudar('vagando', 'teto'); M.caminho = plano2(M.pos, s.u) > 0.15 ? [s.u] : [];
      plano = { tipo: 'teto', f() { M.pos.x = s.u.x; M.pos.z = s.u.z; M.ryAlvo = rumoDe(s.d); para('teto', 0.7); M.mudo = 0.8; plano = { tipo: 'descer', f() { M.pos.x = s.p.x; M.pos.z = s.p.z; M.ry = M.ryAlvo = rumoDe(s.d); para('desce', PD.tempo(s.alto), s.d); M.mudo = 0.7; plano = { tipo: 'desceu', f(v2) { M.pos.x = s.u.x; M.pos.z = s.u.z; M.ry = rumoOp(s.d); M.ryAlvo = undefined; M.mudo = 0; if (M.pontos.length) proximoPonto(v2); else vagar(v2); return true; } }; return true; } }; return true; } }; if (!M.caminho.length) { const f = plano.f; plano = null; f(vivos); } return true;
    }
    function andarAlto(dt) { const p = M.caminho[0], dx = p.x - M.pos.x, dz = p.z - M.pos.z, d = Math.hypot(dx, dz); if (d < 0.10) { M.caminho.shift(); return; } const dr = volta(Math.atan2(dx, dz) - M.ry); M.ry += lim(dr * Math.min(1, dt * 5), -2.3 * dt, 2.3 * dt); M.virando = 0; const q = Math.min(d, M.vel * Math.max(0.10, Math.cos(Math.min(Math.abs(dr), PI / 2))) * dt); M.pos.x += dx / d * q; M.pos.z += dz / d * q; }
    // encosta as palmas e a orelha na parede, para ouvir o comodo do lado
    function colarNaParede() {
      if (!casa.sonda) return false; for (let k = 0; k < 30; k++) { const an = R() * PI * 2, q = R() * 4, x = M.pos.x + Math.cos(an) * q, z = M.pos.z + Math.sin(an) * q, d = Math.floor(R() * 4), D = PD.lisa(casa, x, M.pos.y, z, d, 2.4, [0.3, 1.0, 1.7, 2.1]); if (!D) continue; const p = V3(x + PD.DIR[d][0] * (D - 0.62), M.pos.y, z + PD.DIR[d][1] * (D - 0.62)), t = p.clone(); casa.colidir(t, 0.3); if (plano2(t, p) > 0.05 || !irPara(p) || compr(M.pos, M.caminho) > 7) continue; const cam = M.caminho; mudar(M.pontos.length ? 'procurando' : 'vagando'); M.caminho = cam; plano = { tipo: 'cola', f() { if (plano2(M.pos, p) > 0.45) return false; M.ryAlvo = rumoDe(d); M.querJeito = 94; para('', 5.5 + R() * 3); M.temParede = true; plano = { tipo: 'cola', f(v2) { M.temParede = false; if (M.pontos.length) proximoPonto(v2); else vagar(v2); return true; } }; return true; } }; return true; } return false;
    }
    // cacando: num trecho reto, rente a uma parede lisa, ela pula para a parede e continua o galope por la
    function correrNaParede() {
      if (cd.parede > 0 || !casa.sonda || !M.caminho.length || (casa.naEscada && casa.naEscada(M.pos.x, M.pos.z))) return false; const p = M.caminho[0], l = plano2(p, M.pos); if (l < 3.6) return false; const ux = (p.x - M.pos.x) / l, uz = (p.z - M.pos.z) / l, ex = Math.abs(ux) > Math.abs(uz); if (Math.max(Math.abs(ux), Math.abs(uz)) < 0.93 || Math.abs(volta(Math.atan2(ux, uz) - M.ry)) > 0.35) return false; cd.parede = 0.3; const alto = tetoEm(M.pos) || 9; if (alto < 2.7) return false;
      for (const d of (R() < 0.5 ? [0, 1] : [1, 0])) { const id = ex ? 2 + d : d, [dx, dz] = PD.DIR[id], D = casa.sonda(M.pos.x, M.pos.y + 2.05, M.pos.z, dx, dz, 1.9); if (D > 1.8) continue; const L = PD.trecho(casa, M.pos.x, M.pos.y, M.pos.z, id, ex ? Math.sign(ux) : 0, ex ? 0 : Math.sign(uz), Math.min(l, 10), [1.7, 2.05, Math.min(2.7, alto - 0.3)]) - 0.7; if (L < 2.9) continue; M.modo = 'parede'; M.modoId = id + 4 * Math.floor(R() * 8); M.fimParede = { x: M.pos.x + ux * L, z: M.pos.z + uz * L, ux, uz }; cd.parede = 6 + R() * 7; return true; } return false;
    }
    const sairDaParede = l => { const f = M.fimParede; if (!f || l < 3.0) return true; if ((f.x - M.pos.x) * f.ux + (f.z - M.pos.z) * f.uz < 0.5) return true; const p = M.caminho[0]; if (!p) return true; const q = plano2(p, M.pos) || 1; return ((p.x - M.pos.x) * f.ux + (p.z - M.pos.z) * f.uz) / q < 0.9; };

    function cair(p, quem) { // ouviu alguem embaixo: solta o teto (da um segundo de vantagem para a pessoa correr)
      const agora = performance.now(); M.som = { p: p.clone(), forca: 0.8, prioridade: 1, t: agora, quem, voz: false }; lembrar(p, quem); M.pressa = 0.75; M.pontos = []; M.buscar = true; plano = null; M.mudo = 0; mudar('cacando', 'quatro'); M.reacao = 1.05; M.tregua = 1.05; irPara(p); M.recalc = 0.4; M.ultCaminho = agora; if (M.onOuviu && quem !== undefined) M.onOuviu(quem, 0.8);
    }

    // ---------- topou com alguem QUIETO: ela nao sabe que e gente. Para, encosta o rosto e cheira. Um pio, um passo ou a luz na cara dela, e acabou. ----------
    function cheirar(j) {
      cheirou.set(j.id, performance.now() + 26000 + R() * 18000); M.cheiraId = j.id; M.foco = { x: j.pos.x, z: j.pos.z }; M.ryAlvo = Math.atan2(j.pos.x - M.pos.x, j.pos.z - M.pos.z); M.tLuz = 0; M.rapido = false; sumido = 0; dir.tensao = Math.min(1, dir.tensao + 0.30);
      para('cheira', 4.4 + R() * 2.6, j.agachado ? 1 : 0); M.mudo = 0.6;
      plano = { tipo: 'cheira', f(vv) { const a = vv.find(q => q.id === j.id && !q.escondido); if (a && cd.grita <= 0 && R() < 0.55 && plano2(a.pos, M.pos) < 2.0) { cd.grita = 100 + R() * 80; para('grita', 2.0, M.modoId); plano = { tipo: 'grita', f: v2 => sair(a, v2) }; return true; } return sair(a, vv); } };
    }
    function sair(j, vivos) { // vai embora sem passar por cima de quem ficou quieto
      M.mudo = 0; M.tregua = 5; cd.sair = 2.5; let me = null; const p0 = j ? j.pos : null;
      for (let k = 0; k < 26 && !(me && me.nota > 2.6); k++) { const p = casa.pontoAleatorio(k < 20 ? casa.camada(M.pos.y) : undefined), l0 = plano2(p, M.pos); if (l0 < 5 || l0 > 24) continue; const cam = casa.caminho(M.pos, p); if (!cam.length) continue; let m = 9, u = M.pos, l = 0; if (p0) for (const q of cam) { const n = Math.max(1, Math.ceil(plano2(u, q) / 0.4)); for (let i = 1; i <= n && l < 7; i++) { m = Math.min(m, Math.hypot(u.x + (q.x - u.x) * i / n - p0.x, u.z + (q.z - u.z) * i / n - p0.z)); l += 0.4; } u = q; } const nota = Math.min(m, 2.7) + R() * 0.2; if (!me || nota > me.nota) me = { cam, nota }; }
      const proc = M.pontos.length > 0; mudar(proc ? 'procurando' : 'vagando'); if (!me) return false; M.caminho = me.cam; plano = null; return true;
    }

    // ---------- busca: em volta do ultimo lugar onde ouviu ----------
    function planejarBusca(c, quem) {
      const andar = casa.camada(c.y), perto = [], agora = performance.now();
      const dirP = rumo(quem); // PREVISAO: se a pessoa estava andando, procura primeiro mais a frente, na direcao em que ela ia
      if (dirP) for (const dist of [3.2, 5.8]) {
        const p = V3(c.x + dirP.x * dist, c.y, c.z + dirP.z * dist), cam = casa.caminho(c, p); if (!cam.length) continue; const u = cam[cam.length - 1];
        if (compr(c, cam) < dist * 1.9 + 2) perto.push({ p: V3(u.x, u.y, u.z), espera: 1.0 + R() * 0.8, primeiro: dist < 4 ? 2 : 1 });
      }
      const alvoEsc = dirP && perto.length ? perto[perto.length - 1].p : c; // esconderijos perto de onde ela provavelmente foi (e do tipo que essa gente gosta de usar)
      const nota = e => plano2(e.entrada, alvoEsc) - Math.min(3.5, (gosto[e.tipo] || 0) * 1.2) + ((vistos.get(e.id) || 0) > agora ? 4 : 0);
      casa.esconderijos.filter(e => casa.camada(e.entrada.y) === andar && plano2(e.entrada, alvoEsc) < 8).sort((a, b) => nota(a) - nota(b)).slice(0, 2).forEach(e => perto.push({ esc: e, espera: 4.2 + R() * 2.4 }));
      for (let k = 0; k < 14 && perto.length < 4; k++) {
        const a = R() * PI * 2, r = 2.5 + R() * 4.5, p = V3(c.x + Math.cos(a) * r, c.y, c.z + Math.sin(a) * r), cam = casa.caminho(c, p); if (!cam.length) continue;
        if (compr(c, cam) < r * 2.2 + 3) perto.push({ p, espera: 1.2 + R() * 1.2 }); // so lugares que da para chegar sem dar a volta na casa
      }
      for (let i = perto.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [perto[i], perto[j]] = [perto[j], perto[i]]; }
      perto.sort((a, b) => (b.primeiro || 0) - (a.primeiro || 0)); // a previsao vem antes (na ordem: mais perto, mais longe)
      M.pontos = perto;
    }
    function proximoPonto(jogadores) {
      while (M.pontos.length) {
        const pt = M.pontos.shift(), e = pt.esc; let p = pt.p;
        if (e) { const [dx, dz] = dirDoEsc(e); p = V3(e.entrada.x, e.entrada.y, e.entrada.z); if (DEITADO[e.tipo]) { const c = V3(p.x - dx * 0.30, p.y, p.z - dz * 0.30), q = c.clone(); casa.colidir(q, 0.25); if (plano2(c, q) < 0.1) p = c; } }
        if (!irPara(p)) continue; M.esperaPonto = pt.espera; const cam = M.caminho; mudar('procurando'); M.caminho = cam; plano = e ? { tipo: 'esc', f: () => escutaEsc(e, pt.espera) } : null; return;
      }
      if (cd.finge <= 0 && fingir(jogadores)) return; M.som = null; vagar(jogadores); // desistiu
    }
    // orelha na porta do armario (ou o rosto rente ao chao, do lado da cama): se quem esta dentro fizer qualquer barulho, ele abre e pega
    function escutaEsc(e, t) {
      const [dx, dz] = dirDoEsc(e); M.ryAlvo = Math.atan2(dx, dz); vistos.set(e.id, performance.now() + 50000); M.ladoChao = R() < 0.5 ? 1 : -1; const deitado = DEITADO[e.tipo]; para(deitado ? 'chao' : 'armario', t, e.id);
      plano = { tipo: 'depoisEsc', f(vivos) {
        const dono = vivos.find(j => j.escondido === e), junto = vivos.some(j => j.escondido && j.escondido !== e && plano2(j.pos, M.pos) < 6), r = R();
        if (dono && !deitado && r < 0.38) { para('murro', 1.5, e.id); plano = { tipo: 'fim', f: segue }; return true; }                       // da um murro na porta e escuta o susto
        if (!dono && e.abre && r < (junto ? 0.75 : 0.40)) { para('abre', 1.9, e.id); plano = { tipo: 'fim', f: segue }; return true; }           // abre com violencia o que esta vazio (do lado do seu)
        return segue(vivos);
      } }; return true;
    }
    const segue = vv => { if (M.pontos.length) proximoPonto(vv); else { if (cd.finge <= 0 && fingir(vv)) return true; M.som = null; vagar(vv); } return true; };
    // finge que foi embora: sai andando pesado, some... e volta de quatro, sem fazer barulho, para escutar quem relaxou
    function fingir(vivos) {
      const c = M.som ? M.som.p.clone() : M.pos.clone(), alguem = vivos.find(j => (j.escondido || j.agachado) && Math.abs(j.pos.y - M.pos.y) < 1.5 && plano2(j.pos, c) < 12); if (!alguem || R() > 0.6) return false; let ida = null;
      for (let k = 0; k < 24 && !ida; k++) { const a = R() * PI * 2, r = 8 + R() * 5, p = V3(M.pos.x + Math.cos(a) * r, M.pos.y, M.pos.z + Math.sin(a) * r), cam = casa.caminho(M.pos, p); if (cam.length && compr(M.pos, cam) < r * 2 && plano2(p, alguem.pos) > 7) ida = p; }
      if (!ida) return false; let vp = null; for (let k = 0; k < 16 && !vp; k++) { const a = R() * PI * 2, r = 2.6 + R() * 1.4, p = V3(alguem.pos.x + Math.cos(a) * r, M.pos.y, alguem.pos.z + Math.sin(a) * r), q = p.clone(); casa.colidir(q, 0.35); if (plano2(p, q) < 0.05 && casa.visao(V3(p.x, p.y + 1.2, p.z), V3(alguem.pos.x, alguem.pos.y + 1.2, alguem.pos.z)) && casa.caminho(ida, p).length) vp = p; } if (!vp) vp = c;
      cd.finge = 70 + R() * 50; M.som = null; irPara(ida); const cam = M.caminho; mudar('vagando'); M.caminho = cam; sumido = 1;
      plano = { tipo: 'finge', f() { para('parado', 2.2 + R() * 1.6); M.mudo = 1; plano = { tipo: 'volta', f() { if (!irPara(vp)) return false; const c2 = M.caminho; mudar('vagando', 'quatro'); M.caminho = c2; M.mudo = 1; plano = { tipo: 'espreita', f() { M.foco = { x: alguem.pos.x, z: alguem.pos.z }; M.ryAlvo = Math.atan2(alguem.pos.x - M.pos.x, alguem.pos.z - M.pos.z); para(R() < 0.5 ? 'chao' : 'parado', 8 + R() * 5); M.mudo = 1; return true; } }; return true; } }; return true; } }; return true;
    }
    function pegar(j) { if (j.escondido) gosto[j.escondido.tipo] = (gosto[j.escondido.tipo] || 0) + 1; plano = null; M.mudo = 0; mudar('comendo'); M.pausa = 3.2; M.caminho = []; M.pontos = []; M.som = null; if (M.onPegou) M.onPegou(j.id); }
    const rastro = new Map(); // ultima posicao de cada jogador (para saber quem esta andando)

    // ouviu alguma coisa: guarda ONDE foi o som e vai ate la (ele nao sabe onde voce esta depois)
    M.ouvir = function (p, forca, quem, tipo) {
      if (!M.ativo || M.estado === 'comendo' || M.estado === 'atordoado' || M.estado === 'levantando') return; // caido no chao ele nao escuta nada
      const d = p.distanceTo(M.pos), fator = casa.camada(p.y) !== casa.camada(M.pos.y) ? (M.modo === 'chao' && p.y < M.pos.y ? 0.95 : 0.55) : casa.visao(olho(), V3(p.x, p.y + 1.2, p.z)) ? 1 : 0.75;
      const dif = dificil(), voz = dif && tipo === 'voz';
      // dificil: o resto dos barulhos ele ouve bem menos; a VOZ acima da linha ele ouve de qualquer lugar da casa (ate de outro andar)
      const alcance = voz ? 80 : (6 + forca * 30) * fator * (dif ? 0.55 : 1) * (M.modo === 'chao' ? 1.25 : 1);
      if (d > alcance) return;
      const prioridade = forca * (1 - d / alcance) + 0.05, agora = performance.now();
      if (M.tetoK > 0.5 && M.estado !== 'cacando' && d < 3.6 && Math.abs(p.y - M.pos.y) < 1.2) { cair(p, quem); return; }
      // ja esta correndo atras de um som forte: um som mais fraco de outro lugar nao tira a atencao dele
      if (M.som && agora - M.som.t < FRESCO && quem !== M.som.quem && prioridade < M.som.prioridade * 0.8) return;
      M.tregua = 0; M.som = { p: p.clone(), forca, prioridade, t: agora, quem, voz }; M.foco = { x: p.x, z: p.z };
      lembrar(p, quem); dir.alivio = 0; sumido = 0;
      for (const e of casa.esconderijos) if (quem !== undefined && plano2(e.entrada, p) < 1.0 && Math.abs(e.entrada.y - p.y) < 1) gosto[e.tipo] = (gosto[e.tipo] || 0) + 0.15; // aprende onde essa gente gosta de se enfiar
      M.pressa = voz ? 1 : M.estado === 'cacando' ? M.pressa * 0.35 + pressaDe(forca) * 0.65 : pressaDe(forca);
      if (voz) M.correr = agora; // ouviu a voz: sai em disparada
      if (M.estado !== 'cacando') {
        const dv = d + Math.abs(p.y - M.pos.y) * 2; plano = null; M.pontos = []; M.buscar = true; M.rapido = false;
        // som fraco e longe: as vezes ele nao grita. So vem, de quatro, sem fazer barulho.
        if (!voz && !dif && forca < limiar() + 0.20 && dv > 9 && R() < 0.42 && M.estado !== 'investigando') { M.furtivo = true; M.mudo = 1; const c = irPara(M.som.p); if (c) { const cam = M.caminho; let l = compr(M.pos, cam); while (cam.length > 1 && l > 3) { const u = cam[cam.length - 1], v = cam[cam.length - 2], s = plano2(u, v); if (l - s < l - 2.8 && plano2(v, M.som.p) > 2.8) break; cam.pop(); l -= s; } mudar('investigando', 'quatro'); M.caminho = cam; M.ultCaminho = agora; if (M.onOuviu) M.onOuviu(quem, forca); return; } }
        M.furtivo = false; M.mudo = 0; M.reacao = voz ? 0.3 : M.estado === 'vagando' ? 0.6 : 0.25; // vira a cabeca para o som antes de sair correndo
        mudar('cacando'); irPara(M.som.p); M.recalc = 0.4; M.ultCaminho = agora;
      }
      if (M.onOuviu) M.onOuviu(quem, forca);
    };

    // jogadores: [{id, pos, vivo, lanterna, yaw, agachado, escondido(esconderijo|null), barulho}]
    M.atualizarIA = function (dt, jogadores) {
      if (!M.ativo) { M.vel = 0; return; }
      // ATORDOADO (levou um tiro): fica caido sem pegar ninguem; depois levanta devagar e volta escutando
      if (M.estado === 'atordoado' || M.estado === 'levantando') {
        M.vel = 0; M.caminho = []; M.tonto -= dt; plano = null; M.mudo = 0;
        if (M.estado === 'atordoado' && M.tonto <= 0) { mudar('levantando'); M.tonto = 2.4; }
        else if (M.estado === 'levantando' && M.tonto <= 0) { M.som = null; M.pontos = []; para('', 1.0); M.urrar(); }
        return;
      }
      const vivos = jogadores.filter(j => j.vivo), agora = performance.now(), dif = dificil(); diretor(dt, vivos);
      // sentidos de perto: encostou = pegou. Andando em pe ou cochichando colado nele, ele escuta (agachado e quieto, nao: andar agachado nao faz barulho nenhum).
      // Lanterna apontada para ele de perto: ele sente a luz e vai ate onde ela veio. Com a orelha no chao, ele escuta passos de muito mais longe.
      for (const j of vivos) {
        const u = rastro.get(j.id), andou = u ? Math.hypot(j.pos.x - u.x, j.pos.z - u.z) / Math.max(dt, 0.001) : 0; rastro.set(j.id, { x: j.pos.x, z: j.pos.z });
        if (j.escondido || Math.abs(j.pos.y - M.pos.y) > 1.2 || M.estado === 'comendo') continue;
        const d = plano2(j.pos, M.pos), emPe = !j.agachado && andou > (dif ? 1.5 : 0.8) && andou < 40, sussurra = j.barulho > (dif ? 0.3 : 0.12);
        const luz = j.lanterna && d < (dif ? 4.5 : 7) && (() => { const fx = -Math.sin(j.yaw), fz = -Math.cos(j.yaw), dx = M.pos.x - j.pos.x, dz = M.pos.z - j.pos.z; return (fx * dx + fz * dz) / (d || 1) > 0.95 && casa.visao(olho(), V3(j.pos.x, j.pos.y + 1.2, j.pos.z)); })();
        if (M.tetoK > 0 && M.estado !== 'cacando') { if (M.tetoK > 0.95 && d < (dif ? 2.0 : 3.0) && (emPe || sussurra)) { cair(j.pos, j.id); return; } if (luz && d < 4.5) { M.tLuz = (M.tLuz || 0) + dt; M.foco = { x: j.pos.x, z: j.pos.z }; if (M.tLuz > 1.5) { M.tLuz = 0; cair(j.pos, j.id); return; } } continue; }
        if (M.modo === 'cheira' || M.modo === 'grita') { // o rosto dela esta a um palmo do seu
          if (j.id !== M.cheiraId) { if (d < 2.6 && (emPe || sussurra)) M.ouvir(j.pos, limiar() + 0.05, j.id); continue; }
          M.tLuz = luz ? (M.tLuz || 0) + dt : 0; const g = M.modo === 'grita', pio = g ? M._tModo > 0.8 && j.barulho > limiar() : M._tModo > 0.4 && j.barulho > (dif ? 0.35 : 0.2); if (pio || (emPe && andou > 1.2) || M.tLuz > (g ? 1.2 : 0.7)) { M.tregua = 0; pegar(j); return; } continue; }
        const quieto = !emPe && !sussurra && !luz;
        if (quieto && d < 1.85 && !(M.tetoK > 0) && (M.estado === 'vagando' || M.estado === 'procurando' || (M.estado === 'ouvindo' && !M.modo)) && casa.visao(V3(M.pos.x, M.pos.y + 1.3, M.pos.z), V3(j.pos.x, j.pos.y + 1.0, j.pos.z))) {
          if ((cheirou.get(j.id) || 0) < agora) { cheirar(j); return; } M.tregua = Math.max(M.tregua, 0.5); if (cd.sair <= 0 && M.estado !== 'ouvindo') { sair(j, vivos); return; } continue; }
        if (d < 1.15 && M.tregua <= 0 && !(M.tetoK > 0)) { pegar(j); return; }
        if (d < (dif ? 1.5 : 2.6) && (emPe || sussurra)) M.ouvir(j.pos, limiar() + 0.05, j.id);
        else if (M.modo === 'chao' && emPe && d < (dif ? 6 : 12)) M.ouvir(j.pos, limiar() + 0.05, j.id);
        else if (M.modo === 'espia' && M._tModo > 0.8 && sussurra && d < 7 && casa.visao(olho(), V3(j.pos.x, j.pos.y + 1.2, j.pos.z))) M.ouvir(j.pos, limiar() + 0.05, j.id);
        else if (luz) M.ouvir(j.pos, limiar() + 0.1, j.id);
      }
      // escondido e barulhento perto dele (mesmo andando): pega
      if (M.estado !== 'comendo') for (const j of vivos) if (j.escondido && j.barulho > limiar() && j.pos.distanceTo(M.pos) < 2.4) { pegar(j); return; }
      M.pressa = Math.max(0, M.pressa - dt * 0.08); let velAlvo = VEL.vagando, brusco = 3;
      if (M.estado === 'cacando') {
        // corre ate o ULTIMO lugar onde ouviu; enquanto voce continua fazendo barulho, ele atualiza o destino
        M.mudo = 0; velAlvo = VEL.cacaMin + (VEL.cacaMax - VEL.cacaMin) * M.pressa;
        if (M.som && M.som.voz && agora - M.som.t < FRESCO) velAlvo = VEL.corrida; // dificil: ouviu a voz = corre (quase tao rapido quanto voce correndo)
        if (M.reacao > 0) { M.reacao -= dt; velAlvo = 0; if (M.som && !(M.tetoK > 0)) M.ry += volta(Math.atan2(M.som.p.x - M.pos.x, M.som.p.z - M.pos.z) - M.ry) * Math.min(1, dt * 5); }
        else { // longe do som: cai de quatro e galopa; chegando perto, se levanta de bracos abertos
          const l = M.caminho.length ? compr(M.pos, M.caminho) : 0, q = M.modo === 'quatro'; if (M.modo === 'parede' && !sairDaParede(l)) velAlvo *= 1.08; else { M.modo = l > (q || M.modo === 'parede' ? 2.9 : 4.6) && velAlvo > 2.0 ? 'quatro' : ''; if (M.modo && l > 4.4) correrNaParede(); } }
        M.recalc -= dt;
        if (M.som && M.som.t > M.ultCaminho && M.recalc <= 0) { let p = M.som.p; const r = plano2(p, M.pos) > 4.5 && rumo(M.som.quem); if (r) { const k = Math.min(2.6, plano2(p, M.pos) * 0.3), q = V3(p.x + r.x * k, p.y, p.z + r.z * k), c1 = casa.caminho(p, q); if (c1.length && compr(p, c1) < k * 1.4 + 0.4) p = q; } irPara(p); M.recalc = 0.4; M.ultCaminho = M.som.t; } // corta caminho: mira um pouco a frente de quem esta correndo
        if (!M.som || agora - M.som.t > FRESCO) { // ficou em silencio: ele so sabe onde foi o ultimo barulho
          if (M.som && M.som.t > M.ultCaminho) { irPara(M.som.p); M.ultCaminho = M.som.t; }
          const cam = M.caminho, pr = M.modo === 'parede' && !sairDaParede(compr(M.pos, cam)); mudar('investigando', pr ? 'parede' : compr(M.pos, cam) > 5 ? 'quatro' : '', pr ? M.modoId : -1); M.caminho = cam;
        }
        else if (!M.caminho.length && M.reacao <= 0) para('', 2.6 + R() * 1.4);
      } else if (M.estado === 'investigando') {
        velAlvo = M.som && M.som.voz ? VEL.investigaRapido : M.furtivo ? VEL.furtivo : VEL.investigando; // dificil: vai depressa ate onde ouviu a voz por ultimo
        if (M.modo === 'quatro' && !M.furtivo && compr(M.pos, M.caminho) < 2.4) M.modo = ''; if (M.modo === 'parede' && sairDaParede(compr(M.pos, M.caminho))) M.modo = 'quatro';
        if (!M.caminho.length) { // chegou: fica parado escutando (as vezes, com raiva, grita e quebra tudo antes de prender a respiracao)
          if (M.furtivo) { M.furtivo = false; para(R() < 0.5 ? 'chao' : 'parado', 3.5 + R() * 2); M.mudo = 1; }
          else if (cd.raiva <= 0 && R() < 0.45) { cd.raiva = 55 + R() * 40; para('raiva', 5.0); M.urrar(); }
          else para(R() < 0.35 && espaco(M.pos, 0.4) > 0.8 ? 'chao' : '', 3 + R() * 1.5);
        }
      } else if (M.estado === 'procurando') {
        velAlvo = VEL.procurando * ritmo(dt); brusco = 6;
        if (!M.caminho.length) { if (plano) { const f = plano.f; plano = null; if (!f(vivos)) para('', M.esperaPonto || 1.5); } else para('', M.esperaPonto || 1.5); }
      } else if (M.estado === 'ouvindo' || M.estado === 'comendo') {
        velAlvo = 0; M.pausa -= dt; if (M.ryAlvo !== undefined && M.estado === 'ouvindo') { M.ry += volta(M.ryAlvo - M.ry) * Math.min(1, dt * 6); }
        if (M.modo === 'cheira' || M.modo === 'grita') { // vai atras do cheiro, devagar, sem perder a distancia de um palmo
          const a = vivos.find(q => q.id === M.cheiraId); if (!a || a.escondido) M.pausa = Math.min(M.pausa, 0.4); else { const dx = a.pos.x - M.pos.x, dz = a.pos.z - M.pos.z, d = Math.hypot(dx, dz) || 1, q = lim(d - 1.24, -0.5, 0.6); M.foco = { x: a.pos.x, z: a.pos.z }; M.ryAlvo = Math.atan2(dx, dz); if (M.modo === 'cheira') M.modoId = a.agachado ? 1 : 0; if (Math.abs(q) > 0.07) { M.pos.x += dx / d * q * dt * 1.5; M.pos.z += dz / d * q * dt * 1.5; casa.colidir(M.pos, 0.25); M.pos.y = casa.alturaChao(M.pos.x, M.pos.z, M.pos.y); } if (d > 3.2) M.pausa = Math.min(M.pausa, 0.8); }
        }
        // parado escutando perto de um esconderijo: se quem esta la dentro fizer qualquer barulho, abre e pega
        if (M.estado === 'ouvindo' && !(M.tetoK > 0)) for (const j of vivos) if (j.escondido && j.barulho > (dif ? 0.3 : 0.12) && j.pos.distanceTo(M.pos) < (dif ? 1.6 : 2.2)) { pegar(j); return; }
        if (M.pausa <= 0) {
          M.ryAlvo = undefined; const mudoAntes = M.mudo; M.mudo = 0;
          if (M.estado === 'comendo') { M.pontos = []; M.buscar = false; vagar(vivos); }
          else if (M.buscar && M.som) { M.buscar = false; planejarBusca(M.som.p, M.som.quem); proximoPonto(vivos); }
          else if (plano) { const f = plano.f; plano = null; M.mudo = mudoAntes; if (!f(vivos)) { M.mudo = 0; if (M.pontos.length) proximoPonto(vivos); else { M.som = null; vagar(vivos); } } }
          else if (M.pontos.length) proximoPonto(vivos);
          else { M.som = null; vagar(vivos); }
        }
      } else { // vagando
        velAlvo = M.modo === 'quatro' ? (M.rapido ? 2.9 : 1.5 * ritmo(dt)) : (M.tetoK > 0 ? 1.15 : VEL.vagando) * (sumido ? 1.45 : 1) * ritmo(dt); brusco = 6;
        if (!M.caminho.length) { M.rapido = false; sumido = 0; descansar(vivos); }
        if (cd.sussurro <= 0 && dir.d < 13 && dir.d > 4 && !M.mudo && dir.alivio <= 0) { cd.sussurro = 26 + R() * 34; if (M.emissor && R() < 0.7) { M.emissor.som('sussurro', 0.9); if (M.onSom) M.onSom('sussurro'); } }
      }
      if (M.estado !== 'ouvindo') M.ryAlvo = undefined;
      M.vel += (velAlvo - M.vel) * Math.min(1, dt * brusco);
      if (M.caminho.length && M.estado === 'vagando' && (M.modo === 'teto' || M.modo === 'quina' || M.modo === 'parede')) andarAlto(dt);
      else if (M.caminho.length && velAlvo > 0) andar(dt, vivos);
      else { M.tPreso = 0; if (M.estado !== 'vagando' && M.estado !== 'procurando') M.presoN = 0; M.ancora.copy(M.pos); M.virando = 0; }
    };
    // o jeito de andar: para do nada, sacode a cabeca, da uma corridinha, arrasta de novo. Nunca no mesmo passo.
    function ritmo(dt) { const e = J.estilos ? J.estilos.ritmo(M) : -1; tRit -= dt; if (tRit <= 0) { const r = R(); if (r < 0.16) { rit = 0; tRit = 0.35 + R() * 1.0; if (M.anim && M.anim.G) M.anim.G.tOlha = 0; } else if (r < 0.26) { rit = e < 0 ? 1.9 : 1.45; tRit = 0.35 + R() * 0.4; } else { rit = 0.8 + R() * 0.4; tRit = 1.2 + R() * 2.6; } } return e < 0 ? rit : rit * e; } // (cada jeito de andar tem a sua velocidade)

    // ANDAR: vira antes de sair andando (curva fechada = quase para e gira no lugar), abre a porta que esta no caminho,
    // nao deixa o peito/cabeca entrar na parede e, se ficar preso, recalcula; preso de novo, recua e tenta outro caminho.
    M.ancora = M.pos.clone(); M.tPreso = 0; M.presoN = 0; const tmpC = new THREE.Vector3();
    function portaNoCaminho(px, pz, dx, dz, dist) { // porta fechada cruzando os proximos 'dist' metros
      for (const po of casa.portas) {
        if (po.aberta || !po.col || Math.abs(po.y - M.pos.y) > 1.2) continue; const k = po.col, m = 0.3; let t0 = 0, t1 = dist;
        if (Math.abs(dx) < 1e-6) { if (px < k.x0 - m || px > k.x1 + m) continue; } else { let u = (k.x0 - m - px) / dx, v = (k.x1 + m - px) / dx; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); }
        if (Math.abs(dz) < 1e-6) { if (pz < k.z0 - m || pz > k.z1 + m) continue; } else { let u = (k.z0 - m - pz) / dz, v = (k.z1 + m - pz) / dz; if (u > v) [u, v] = [v, u]; t0 = Math.max(t0, u); t1 = Math.min(t1, v); }
        if (t0 <= t1) return po;
      }
      return null;
    }
    function destravar() {
      const fim = M.caminho.length ? M.caminho[M.caminho.length - 1] : null; if (plano && plano.tipo === 'espia') plano = null; // (nao coube no batente)
      if (!fim || plano2(fim, M.pos) < 1.1 || M.presoN >= 4) { M.caminho = []; M.presoN = 0; return; } // chegou o mais perto que dava (ou desiste)
      const alvo = fim.clone();
      if (M.presoN >= 2) { // recua um pouco (para o lado de onde veio) e recalcula dali
        const fx = Math.sin(M.ry), fz = Math.cos(M.ry), lado = M.presoN % 2 ? 1 : -1;
        tmpC.set(M.pos.x - fx * 0.7 + fz * 0.4 * lado, M.pos.y, M.pos.z - fz * 0.7 - fx * 0.4 * lado); casa.colidir(tmpC, 0.3);
        const resto = casa.caminho(tmpC, alvo); if (resto.length) { M.caminho = [tmpC.clone(), ...resto]; return; }
      }
      if (!irPara(alvo)) M.caminho = [];
    }
    function andar(dt, vivos) {
      while (M.caminho.length) { const p = M.caminho[0]; if (Math.hypot(p.x - M.pos.x, p.z - M.pos.z) < (M.caminho.length > 1 ? 0.42 : plano && plano.tipo === 'espia' ? 0.12 : 0.3)) M.caminho.shift(); else break; }
      if (!M.caminho.length) return;
      const p = M.caminho[0], dx = p.x - M.pos.x, dz = p.z - M.pos.z, d = Math.hypot(dx, dz), ux = dx / d, uz = dz / d;
      const calmo = M.estado === 'vagando' || M.estado === 'procurando'; if (calmo && !M.rapido && !sumido && M.modo !== 'quatro' && (M.tPorta = (M.tPorta || 0) - dt) <= 0) { M.tPorta = 0.25; if (querEspiar(ux, uz, vivos)) return; }
      const dr = volta(Math.atan2(dx, dz) - M.ry); M.virando = Math.abs(dr);
      const giro = (M.estado === 'cacando' ? 7.5 : 4.8) * dt; M.ry += lim(dr * Math.min(1, dt * 9), -giro, giro);
      const alinhado = Math.max(0.1, Math.cos(Math.min(Math.abs(dr), PI / 2))); // virado de lado: quase para e gira
      // abre a porta que esta no caminho com um estrondo (de fininho, ela so range)
      const po = portaNoCaminho(M.pos.x, M.pos.z, ux, uz, Math.min(d, 1.6));
      if (po) {
        if (po.trancada) { M.presoN++; destravar(); return; }
        const manso = M.mudo > 0.5; casa.abrirPorta(po.id, true, !manso); J.audio.som(manso ? 'rangido' : 'batida', { x: po.x, y: po.y + 1.2, z: po.z }, manso ? 0.6 : 1); if (M.onPorta) M.onPorta(po.id, manso);
      }
      const passo = Math.min(d, M.vel * alinhado * dt); M.pos.x += ux * passo; M.pos.z += uz * passo;
      casa.colidir(M.pos, 0.25);
      if (!(plano && plano.tipo === 'espia' && d < 1)) { // o peito fica ~0,5 m a frente dos pes (ele anda curvado): empurra esse ponto tambem para fora das paredes
        const fx = Math.sin(M.ry), fz = Math.cos(M.ry); tmpC.set(M.pos.x + fx * 0.5, M.pos.y, M.pos.z + fz * 0.5); const cx = tmpC.x, cz = tmpC.z; casa.colidir(tmpC, 0.2); M.pos.x += tmpC.x - cx; M.pos.z += tmpC.z - cz; }
      M.pos.y = casa.alturaChao(M.pos.x, M.pos.z, M.pos.y);
      // preso? (encostado sem sair do lugar por 1 s olhando para onde quer ir)
      M.tPreso += dt;
      if (M.tPreso > 1.0) {
        const mov = Math.hypot(M.pos.x - M.ancora.x, M.pos.z - M.ancora.z);
        if (mov < 0.3 && Math.abs(dr) < 1.2 && M.vel > 0.3) { M.presoN++; destravar(); } else if (mov > 0.8) M.presoN = 0;
        M.ancora.copy(M.pos); M.tPreso = 0;
      }
    }
    M.zerar = () => { plano = null; M.modo = ''; M.modoId = -1; M.mudo = 0; M.rapido = false; M.furtivo = false; M.ryAlvo = undefined; sumido = 0; M.tregua = 0; M.temParede = false; PD.solta(M); };
    M.cabecaDele = { dir, cd, gosto, get plano() { return plano ? plano.tipo : ''; }, espiar: (i, ed) => { const b = batente(M, casa, i, ed || 0); if (!b) return null; M.pos.x = b.px; M.pos.z = b.pz; M.ry = M.ryAlvo = b.ry; para('espia', 4, i * 2 + (ed || 0)); return b; }, especial, fingir, escutaEsc, vagar, para, cheirar, subir, passeio, descer, colarNaParede, correrNaParede, peDeParede, reto }; // (para os testes)
    return { mudar };
  }
  return { criar, corpo, batente, dobradica, VEL };
})();
