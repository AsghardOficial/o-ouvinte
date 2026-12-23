// fuga.js — capitulo 3: dez segundos para sair da casa. O contador na tela, o Davi correndo na frente, as lampadas morrendo
// atras e a criatura no encalco. Se o tempo acaba, ela chega na porta primeiro (a cena fica em motor/33_cena_porta.js).
// J.fuga.criar(h) -> { atualizar(dt, t), falta, parar(), ... }. h: { casa, cena, camera, jog, monstro, davi, seg, espelho, aoAcabar, legenda }
J.fuga = (() => {
  const K = J.encena, { V, lim, mix, sv, golpe } = K, PI = Math.PI, som = K.som;

  // ---------- o contador ----------
  const CSS = `#fugaHud{position:absolute;left:50%;top:14px;transform:translateX(-50%);text-align:center;pointer-events:none;color:#f1e7d3;opacity:0;transition:opacity .22s;z-index:7;white-space:nowrap}
#fugaHud.mostra{opacity:1;visibility:visible}
#fugaHud .fgRot{font:600 16px "Barlow Condensed",sans-serif;letter-spacing:.36em;text-indent:.36em;text-transform:uppercase;text-shadow:0 0 8px #000,0 1px 3px #000}
#fugaHud .fgNum{font:400 82px/.98 "Special Elite",monospace;text-shadow:0 0 26px rgba(0,0,0,.95),0 3px 4px #000;transform-origin:50% 45%}
#fugaHud .fgNum i{font-style:normal;font-size:.52em;opacity:.86}
#fugaHud .fgBar{width:270px;height:4px;margin:2px auto 0;background:rgba(255,255,255,.17);border-radius:2px;overflow:hidden}
#fugaHud .fgBar span{display:block;height:100%;background:currentColor;transform-origin:50% 50%}
#fugaHud.espera .fgNum{animation:fgEspera .5s ease-in-out infinite alternate}
#fugaHud.alerta{color:#ffc09a}
#fugaHud.critico{color:#ff4b38}
#fugaHud.critico .fgNum{text-shadow:0 0 30px rgba(255,30,10,.75),0 0 6px rgba(255,60,30,.6),0 3px 4px #000;animation:fgPulsa .5s infinite}
#fugaHud.zero{color:#ff2a18}
#fugaHud.zero .fgNum{animation:fgZero .12s steps(2) infinite}
#fugaHud.calmo .fgNum{animation:none}
@keyframes fgEspera{from{opacity:1}to{opacity:.35}}
@keyframes fgPulsa{0%{transform:scale(1.16) translate(2px,-1px)}22%{transform:scale(1.02) translate(-2px,1px)}45%{transform:scale(1) translate(1px,1px)}70%{transform:scale(1) translate(-1px,-1px)}100%{transform:scale(1)}}
@keyframes fgZero{from{opacity:1;transform:translate(1px,0)}to{opacity:.25;transform:translate(-1px,1px)}}
body.emFuga #objetivo,body.emFuga #aviso{display:none}
.modoToque #fugaHud{top:8px}
.modoToque #fugaHud .fgNum{font-size:70px}
.modoToque.emFuga #legendas{top:30%}`;
  let el = null, num = null, dec = null, bar = null, ult = '';
  const conta = {
    abre(seg) {
      if (!el) {
        const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        el = document.createElement('div'); el.id = 'fugaHud'; el.innerHTML = '<div class="fgRot">Saia da casa</div><div class="fgNum"><b></b><i></i></div><div class="fgBar"><span></span></div>';
        num = el.querySelector('b'); num.style.fontWeight = 400; dec = el.querySelector('i'); bar = el.querySelector('.fgBar span');
      }
      const h = document.getElementById('hud'); if (h && el.parentNode !== h) h.appendChild(el);
      el.className = 'espera' + (J.cfg.d.tremor ? '' : ' calmo'); ult = ''; conta.tempo(seg, seg); void el.offsetWidth; el.classList.add('mostra'); document.body.classList.add('emFuga');
    },
    tempo(s, total) {
      if (!num) return; const d = Math.max(0, Math.ceil(s * 10 - 1e-6)), k = String(d); if (k === ult) return; ult = k; num.textContent = Math.floor(d / 10); dec.textContent = ',' + (d % 10); bar.style.transform = 'scaleX(' + lim(s / total, 0, 1).toFixed(3) + ')';
      el.classList.toggle('alerta', d > 30 && d <= 55); el.classList.toggle('critico', d > 0 && d <= 30); el.classList.toggle('zero', d === 0);
    },
    anda() { if (el) el.classList.remove('espera'); }, para() { if (el) el.classList.add('espera'); },
    fecha() { if (el) { el.classList.remove('mostra'); } document.body.classList.remove('emFuga'); }
  };

  // ---------- sons ----------
  const sd = {
    tic(f, grave) { const a = som.A(); if (!a) return; const o = a.sfx, t = som.ag(); som.ruido(o, t, 0.012, 3300, 4, 0.55 * f, 'bandpass'); som.tom(o, t, 'square', 1260, 1190, 0.05 * f, 0.001, 0.03, a.filtro('bandpass', 1260, 6)); som.tom(o, t, 'sine', grave ? 74 : 96, 42, (grave ? 0.95 : 0.42) * f, 0.004, grave ? 0.26 : 0.14); },
    estoura(p, f) { const o = som.sai(p, 2.4), t = som.ag(), F = f || 1; som.ruido(o, t, 0.02, 4200, 1.2, 0.9 * F, 'bandpass'); som.tom(o, t, 'sine', 190, 70, 0.5 * F, 0.002, 0.10); for (let i = 0; i < 9; i++) som.tom(o, t + 0.02 + Math.pow(Math.random(), 1.6) * 0.45, 'sine', 3200 + Math.random() * 4200, 0, 0.09 * F, 0.001, 0.05); },
    zumbe(seg) { // a tensao que sobe junto com o relogio
      const a = som.A(); if (!a) return { nivel() {}, parar() {} }; const c = J.audio.ctx, t = som.ag(), g = c.createGain(), lp = a.filtro('lowpass', 260, 1.4), n = a.fonteRuido(true), nb = a.filtro('bandpass', 240, 0.9), ng = c.createGain(), FR = [41.2, 43.7, 82.6, 87.3], os = FR.map((f, i) => { const s = a.osc('sawtooth', f), q = c.createGain(); q.gain.value = i < 2 ? 0.5 : 0.2; s.connect(q).connect(lp); s.start(t); return s; });
      g.gain.value = 0; ng.gain.value = 0.30; n.connect(nb).connect(ng).connect(g); lp.connect(g); g.connect(a.sfx); n.start(t); let vivo = true;
      return { nivel(k) { if (!vivo) return; const q = som.ag(); g.gain.setTargetAtTime(0.07 + 0.20 * k * k, q, 0.12); lp.frequency.setTargetAtTime(240 + 1700 * k * k, q, 0.12); nb.frequency.setTargetAtTime(240 + 2500 * k * k, q, 0.12); os.forEach((s, i) => s.frequency.setTargetAtTime(FR[i] * (1 + 0.5 * k), q, 0.2)); }, parar(d) { if (!vivo) return; vivo = false; const D = d || 0.3; g.gain.setTargetAtTime(0, som.ag(), D / 3); setTimeout(() => { os.forEach(s => { try { s.stop(); } catch (e) {} }); try { n.stop(); g.disconnect(); } catch (e) {} }, D * 1000 + 400); } };
    }
  };
  J.audio.rotear(sd, { telas: 'tic', clima: 'zumbe' });

  // ---------- o caminho ate a porta: pontos alisados e a conta por distancia andada ----------
  function criarTrilha(casa, ini) {
    const sdp = casa.saida, cam = casa.caminho(ini, V(sdp.x, 0, sdp.z - 0.8)); if (!cam.length) return null; let pts = [ini.clone()]; cam.forEach(p => pts.push(V(p.x, p.y, p.z)));
    for (let v = 0; v < 2; v++) { const q = [pts[0]]; for (let i = 0; i < pts.length - 1; i++) q.push(pts[i].clone().lerp(pts[i + 1], 0.25), pts[i].clone().lerp(pts[i + 1], 0.75)); q.push(pts[pts.length - 1]); pts = q; }
    pts.forEach(p => { casa.colidir(p, 0.3); p.y = casa.alturaChao(p.x, p.z, p.y); }); const sPorta0 = pts.length; pts.push(V(sdp.x, 0, sdp.z + 0.25), V(sdp.x + 0.12, 0, sdp.z + 0.9), V(sdp.x + 0.62, 0, sdp.z + 1.7)); // (la fora ele espera do lado de quem sai)
    const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + pts[i].distanceTo(pts[i - 1])); const total = D[D.length - 1], tmp = V();
    const em = (s, out, dir) => { s = lim(s, 0, total); let a = 0, b = D.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (D[m] <= s) a = m; else b = m; } const k = D[b] > D[a] ? (s - D[a]) / (D[b] - D[a]) : 0; out.copy(pts[a]).lerp(pts[b], k); if (dir) { dir.copy(pts[b]).sub(pts[a]); dir.y = 0; dir.normalize(); } return out; };
    const projeta = (p, s0) => { let m = s0, md = 1e9; const fim = Math.min(total, s0 + 5); for (let s = Math.max(0, s0 - 3); s <= fim; s += 0.12) { em(s, tmp); const d = (tmp.x - p.x) * (tmp.x - p.x) + (tmp.z - p.z) * (tmp.z - p.z) + (tmp.y - p.y) * (tmp.y - p.y) * 2.2; if (d < md) { md = d; m = s; } } return m; };
    return { pts, total, em, projeta, sPorta: D[sPorta0] };
  }

  function criar(h) {
    const { casa, cena, camera, jog, monstro: M, davi } = h, P = jog.P, T = h.seg || 10, porta = casa.saida, trilha = criarTrilha(casa, P.pos); if (!trilha) return null;
    const F = { T, falta: T, rodando: false, ativa: true, correu: 0, trilha }, ps = V(), dr = V(), ini = P.pos.clone(), zum = sd.zumbe(T);
    let espera = 1.5, sP = 0, velP = 0, ultTic = Math.ceil(T), tL = 0, tPasso = 0, parado = 0, falou = {}, tChama = 0, fechou = false;
    conta.abre(T); P.adrenalina = true; P.agToggle = false; P.folego = 1; if (P.escondido) jog.esconder(null);
    const diz = (k, txt) => { if (falou[k]) return; falou[k] = 1; if (h.legenda) h.legenda(txt, true); };

    // ---------- o Davi vai na frente e chama ----------
    const DV = { s: 0, v: 0, ry: davi ? davi.grupo.rotation.y : 0, off: V(), olha: 0, mao: 0 }; if (davi) { davi.emCena = true; trilha.em(0, ps); DV.off.copy(davi.grupo.position).sub(ps); DV.off.y = 0; }
    function moverDavi(dt, t) {
      if (!davi || !davi.emCena) return; const g = davi.grupo, frente = parado > 0.45 ? 2.1 : 3.0, alvo = Math.min(trilha.total, sP + frente), longe = DV.s - sP; let v = lim(velP + (alvo - DV.s) * 3.4, 0, 6.2); if (longe > 4.2) v = 0; DV.v += (v - DV.v) * Math.min(1, dt * 9); if (DV.v < 0.05) DV.v = 0; DV.s = Math.min(trilha.total, DV.s + DV.v * dt); trilha.em(DV.s, ps, dr);
      const k = sv(1 - DV.s / 3); g.position.x = ps.x + DV.off.x * k; g.position.z = ps.z + DV.off.z * k; g.position.y += (ps.y - g.position.y) * Math.min(1, dt * 14);
      const quieto = DV.v < 0.7, alvoRy = quieto ? Math.atan2(P.pos.x - g.position.x, P.pos.z - g.position.z) : Math.atan2(dr.x, dr.z); let d = alvoRy - DV.ry; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; DV.ry += d * Math.min(1, dt * 9); g.rotation.y = DV.ry;
      davi.fase += DV.v * dt * (davi.novo ? 6.25 : 5); davi.animar(davi.fase, lim(DV.v / 1.2, 0, 1), false, { t, corrida: lim((DV.v - 2.6) / 1.6, 0, 1) });
      // parado: chama com a mao; correndo: olha para tras de vez em quando
      DV.mao += ((quieto ? 1 : 0) - DV.mao) * Math.min(1, dt * 8); if (DV.mao > 0.02 && davi.bracos && davi.bracos[1] && davi.bracos[1].ombro) { const b = davi.bracos[1], m = DV.mao, a = Math.sin(t * 10); b.ombro.rotation.x = mix(b.ombro.rotation.x, -1.55 - 0.15 * a, m); b.ombro.rotation.z = mix(b.ombro.rotation.z, 0.35, m); if (b.cot) b.cot.rotation.x = mix(b.cot.rotation.x, -1.0 - 0.75 * a, m); }
      tChama += dt; const vira = quieto ? 0 : golpe(tChama % 2.1, 1.2, 3.2) * (tChama % 2.1 > 1.2 ? 1 : 0); DV.olha += (vira - DV.olha) * Math.min(1, dt * 9); if (davi.cab) davi.cab.rotation.y = 1.05 * DV.olha; if (davi.medo) davi.medo(0.75); if (davi.choro) davi.choro(0.4); if (davi.boca) davi.boca(quieto && t % 0.6 < 0.3 ? 0.5 : 0.18);
    }

    // ---------- a criatura segue os passos de quem foge (nunca corta parede) ----------
    const iaAntes = M.atualizarIA, rastros = new Map(); let velM = 0, urros = 0, comeca = 0;
    const plano = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), estadoM = st => { if (M.estado !== st) M.aplicarRede({ st }); M.destinoRede = null; };
    function moverCriatura(dt, jogadores) {
      if (!F.ativa || M.morto) return; if (M.estado === 'atordoado' || M.estado === 'levantando') { iaAntes(dt, jogadores); return; } if (!M.ativo) { M.vel = 0; return; }
      const vivos = jogadores.filter(j => j.vivo); if (!vivos.length) { M.vel = 0; return; }
      for (const j of vivos) { let r = rastros.get(j.id); if (!r) { r = { p: [M.pos.clone()], ant: j.pos.clone(), v: 0 }; const c = casa.caminho(M.pos, j.pos); c.forEach(q => r.p.push(V(q.x, q.y, q.z))); rastros.set(j.id, r); } const u = r.p[r.p.length - 1]; if (u.distanceTo(j.pos) > 0.28) r.p.push(j.pos.clone()); r.v += (plano(j.pos, r.ant) / Math.max(dt, 1e-3) - r.v) * Math.min(1, dt * 7); r.ant.copy(j.pos); }
      // vai atras do que esta mais perto
      let alvo = vivos[0], md = 1e9; for (const j of vivos) { const d = j.pos.distanceTo(M.pos); if (d < md) { md = d; alvo = j; } } const R = rastros.get(alvo.id), c = R.p;
      for (const j of vivos) if (Math.abs(j.pos.y - M.pos.y) < 1.2 && plano(j.pos, M.pos) < 1.15) { estadoM('comendo'); M.pausa = 3.2; M.vel = 0; if (M.onPegou) M.onPegou(j.id); return; }
      while (c.length > 1 && plano(c[0], M.pos) < 0.38) c.shift(); let gap = M.pos.distanceTo(c[0]); for (let i = 1; i < c.length; i++) gap += c[i].distanceTo(c[i - 1]);
      comeca += dt; const corre = R.v > 2.2, grita = alvo.barulho > (J.LIMIAR || 0.4) && !corre; let v;
      if (comeca < 0.55) v = 0; else if (grita) v = 5.6; else if (corre) v = lim(4.9 + (gap - 3.7) * 0.85, 2.4, 6.3); else v = gap > 5 ? 4.6 : gap > 2.7 ? 2.6 : 0; // parado e quieto: ele perde o som, chega perto e fica escutando
      velM += (v - velM) * Math.min(1, dt * (v > velM ? 4 : 7)); M.vel = velM; M.pressa = 1; estadoM(v === 0 && velM < 0.6 ? 'ouvindo' : 'cacando');
      const q = c[0], dx = q.x - M.pos.x, dz = q.z - M.pos.z, L = Math.hypot(dx, dz) || 1, olhaP = velM < 0.4; let d = Math.atan2(olhaP ? alvo.pos.x - M.pos.x : dx, olhaP ? alvo.pos.z - M.pos.z : dz) - M.ry; while (d > PI) d -= 2 * PI; while (d < -PI) d += 2 * PI; M.ry += lim(d * Math.min(1, dt * 10), -9 * dt, 9 * dt);
      const passo = Math.min(L, velM * dt * Math.max(0.35, Math.cos(Math.min(Math.abs(d), PI / 2)))); M.pos.x += dx / L * passo; M.pos.z += dz / L * passo; casa.colidir(M.pos, 0.2); M.pos.y = casa.alturaChao(M.pos.x, M.pos.z, M.pos.y); F.gap = gap;
      M.modo = velM > 3 && gap > (M.modo === 'quatro' ? 2.6 : 3.8) && !(casa.naEscada && casa.naEscada(M.pos.x, M.pos.z)) ? 'quatro' : ''; // longe, ela vem de quatro; perto, se levanta para agarrar
      if (F.rodando && urros < 2 && F.falta < [T * 0.66, T * 0.28][urros]) { urros++; if (M.emissor && M.emissor.urro) M.emissor.urro(); }
    }
    if (!h.espelho) M.atualizarIA = moverCriatura;

    // ---------- as lampadas morrem depois que voces passam ----------
    const lamp = (casa.lampadas || []).filter(l => l.pos && l.modo !== 'apagada').map(l => { let s = -1, md = 1e9; for (let q = 0; q <= trilha.total; q += 0.4) { trilha.em(q, ps); const d = Math.hypot(ps.x - l.pos.x, ps.z - l.pos.z) + Math.abs(ps.y + 2.4 - l.pos.y) * 1.6; if (d < md) { md = d; s = q; } } return { l, s, md }; }).filter(o => o.md < 9);
    function apagar(dt) { tL -= dt; if (tL > 0) return; tL = 0.12; for (const o of lamp) if (!o.foi && (sP > o.s + 1.6 || F.falta <= 0)) { o.foi = true; o.l.modo = 'apagada'; sd.estoura(o.l.pos, 0.9); } }

    F.atualizar = (dt, t) => {
      if (!F.ativa) return; const cinema = J.cinema && J.cinema.ativa; if (cinema) return;
      if (!P.vivo || P.escapou) { F.parar(P.escapou); return; }
      const antes = sP; sP = trilha.projeta(P.pos, sP); const andou = Math.hypot(P.pos.x - ini.x, P.pos.z - ini.z) > 0.12, vel = (sP - antes) / Math.max(dt, 1e-3); parado = Math.abs(vel) < 0.6 ? parado + dt : 0; velP += (lim(vel, 0, 6) - velP) * Math.min(1, dt * 6);
      if (!F.rodando) { espera -= dt; if (espera <= 0 || andou) { F.rodando = true; conta.anda(); sd.tic(1, true); if (casa.relampago) casa.relampago(); } }
      const caida = M.estado === 'atordoado' || M.estado === 'levantando' || M.morto || !M.ativo; // (derrubou a criatura com a espingarda: o relogio espera)
      if (F.rodando && !caida) { // no finzinho, para quem esta quase la, o tempo anda um pouco mais devagar
        const resta = trilha.sPorta - sP, quase = F.falta < 2.4 && vel > 2.5 && resta / 5.2 < F.falta * 1.3 + 0.45; F.falta = Math.max(0, F.falta - dt * (quase ? 0.72 : 1)); conta.anda();
      } else if (F.rodando) conta.para();
      conta.tempo(F.falta, T); const k = 1 - F.falta / T; zum.nivel(F.rodando && !caida ? k : 0.05); F.progresso = sP / trilha.sPorta;
      const seg = F.falta <= 3 ? Math.ceil(F.falta * 2) / 2 : Math.ceil(F.falta); if (F.rodando && !caida && seg !== ultTic) { ultTic = seg; if (F.falta > 0) sd.tic(F.falta <= 3 ? 1.25 : 0.7 + 0.3 * k, F.falta <= 3); }
      apagar(dt); moverDavi(dt, t); if (sP > 1.5) diz('vem', '[Davi] "Corre! Por aqui!"'); if (sP > trilha.sPorta * 0.62) diz('porta', '[Davi] "A porta! Tá aberta!"'); if (parado > 1.6 && F.rodando) diz('pare', '[Davi] "Não para! Ele tá vindo!"');
      // o chao treme com os passos dela quando ela esta colada
      if (J.cfg.d.tremor && M.ativo && M.vel > 1) { tPasso += M.vel * dt; if (tPasso > 1.25) tPasso = 0; const d = M.pos.distanceTo(P.pos), a = lim(1 - d / 8, 0, 1) * Math.exp(-tPasso * 5) * 0.020; camera.position.y -= a * 1.4; camera.rotation.z += a * Math.sin(t * 60) * 0.5; camera.rotation.x -= a * 0.35; camera.updateMatrixWorld(); }
      const perdida = h.solo && F.rodando && !caida && F.falta < 2.2 && (trilha.sPorta - sP) / 5.2 > F.falta + 0.25; // (sozinho e longe demais: a cena comeca antes, e o relogio chega a zero dentro dela)
      if ((F.falta <= 0 || perdida) && !fechou) { fechou = true; if (h.aoAcabar && !h.espelho) h.aoAcabar(); }
    };
    // acabou (saiu, foi pego ou o tempo venceu): devolve tudo
    F.parar = saiu => { if (!F.ativa) return; F.ativa = false; conta.fecha(); zum.parar(saiu ? 0.8 : 0.25); P.adrenalina = false; if (M.atualizarIA === moverCriatura) M.atualizarIA = iaAntes; if (davi) { davi.emCena = !!saiu; davi.trilhaNova = true; if (davi.cab) davi.cab.rotation.y = 0; } };
    F.congela = () => { F.ativa = false; zum.parar(1.2); if (M.atualizarIA === moverCriatura) M.atualizarIA = iaAntes; P.adrenalina = false; }; // (a cena da derrota ainda mostra o 0,0)
    return F;
  }
  return { criar, conta, sons: sd, criarTrilha };
})();
