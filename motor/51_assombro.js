// assombro.js — a PRESENCA dele (temporadas 1 e 2): a casa se cala, a lanterna e as lampadas falham, voce ouve a boca, os ossos e as unhas,
// ve pegadas de sangue no chao, na parede e no teto, sente o chao tremer. Roda em todo aparelho (sozinho, anfitriao e amigos) e nao muda a
// inteligencia dele: so mostra o que ele esta fazendo. "Susto suave" deixa tudo mais leve; "Sangue" desligado tira as marcas.
window.J = window.J || {};
J.assombro = (() => {
  const { V, lim, sv, mix } = J.sangue._, R = Math.random, PI = Math.PI, CIMA = V(0, 1, 0), BAIXO = V(0, -1, 0), PC = J.sangue.PECA;
  function criar(h) { // h: { S, legendaEm, aviso, seed }
    const S = h.S, legenda = h.legendaEm, aviso = h.aviso, M = S.monstro, P = S.jog.P, casa = S.casa, cam = S.camera, A = J.audio, leve = J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte);
    const suave = () => !!J.cfg.d.sustoSuave, treme = () => (J.cfg.d.tremor ? (suave() ? 0.35 : 1) : 0), quer = () => J.cfg.d.sangue !== false, E = () => M.emissor;
    const SG = J.sangue.criar({ cena: S.cena, casa, max: leve ? 110 : 240, folha: leve ? 512 : 1024 }), TL = J.sangue.naTela(), po = J.po3D ? J.po3D.criar(leve ? 24 : 60) : null; if (po) { S.cena.add(po.malha); po.malha.visible = false; }
    const cd = { ve: 7, apaga: 45, nuca: 14, voz: 5, folego: 0, teto: 0, nina: 40, toca: 0, junta: 0, pinga: 2, chei: 0, unha: 0, come: 0, arr: 0, fere: 12, olha: 0, passoAlto: 0, leg: 0 }, carga = { pe: [0.85, 0], mao: [0.4, 0.9], corpo: 0.7 };
    let T = 0, pres = 0, tr = 0, fov = 0, grito = 0, tPisca = 0, tApaga = 0, fila = [], canto = null, tVe = 0, cacou = 0, tAlivio = -1, estAnt = '', modoAnt = '', ultCorpo = V(1e9, 0, 0), fala = 0, vivo = false, cena = false, dist = 99, andar = true;
    const a = V(), b = V(), c = V(), bo = V(), ultB = V(), vB = V(), LP = V(), LD = V(), LAMP = casa.lampadas || []; LAMP.forEach(l => { l.assombro = 1; }); P.assombra = 1; P.fovSusto = 0;
    const grama = p => !!(A.superficie && A.superficie(p) === 'grama'), esc = () => (M.grupo && M.grupo.scale.y) || 1, som = (t, p, f) => { if (A.ctx !== null) A.som(t, p, f); }, sacode = (f, d, alc) => { tr = Math.max(tr, f * treme() * sv(d === undefined ? 0 : d, alc || 9, 1)); }, depois = (s, f) => fila.push([T + s, f]);
    const boca = o => { const m = M.ossos && M.ossos.mandibula; if (!m) return o.copy(M.pos).add(CIMA); const e = m.matrixWorld.elements; return o.set(e[12] + e[8] * 0.10 - e[4] * 0.05, e[13] + e[9] * 0.10 - e[5] * 0.05, e[14] + e[10] * 0.10 - e[6] * 0.05); }, centro = () => M.sup && M.sup.ativo ? M.sup.centro : a.set(M.pos.x, M.pos.y + 1.1, M.pos.z);

    // ---------- po que cai ----------
    const luzPo = p => { const l = S.jog.luz; let k = 0.012; if (l && l.intensity > 0.05) { LP.copy(p).sub(l.position); const d = LP.length() || 1; LP.divideScalar(d); LD.copy(l.target.position).sub(l.position).normalize(); k += sv(LP.dot(LD), Math.cos(Math.min(1.2, l.angle)), Math.cos(l.angle * 0.45)) * l.intensity * 0.12 / (0.6 + d * d * 0.35); } return [k, k * 0.92, k * 0.80]; };
    const poeira = (p, n, r, desce) => { if (!po) return; po.malha.visible = true; for (let i = 0; i < n; i++) po.nuvem({ t: T, p: V(p.x + (R() - 0.5) * r, p.y - R() * 0.05, p.z + (R() - 0.5) * r), v: V((R() - 0.5) * 0.5, desce ? -0.5 - R() * 0.7 : 0.15 + R() * 0.3, (R() - 0.5) * 0.5), r0: 0.05, r1: 0.28 + R() * 0.25, dur: 1.6 + R() * 1.2, a: 0.30, sobe: desce ? -0.22 : 0.02, freio: 1.5 }); if (po.lista.length > 90) po.lista.splice(0, po.lista.length - 90); };

    // ---------- sangue que ele deixa ----------
    const pinta = (q, i, mao, v) => {
      const e = esc(), k = mao ? 'mao' : 'pe', chao = q.sup === 'chao'; if (chao && SG.naPoca(q.p)) carga[k][i] = 1; const g = carga[k][i]; if (!quer() || g < 0.07 || (chao && grama(q.p))) return;
      const t = (mao ? (chao ? 0.40 : 0.46) : 0.462) * e, av = mao ? 0.21 * t : 0.123 * e; b.copy(q.p).addScaledVector(q.d, av);
      SG.marca(mao ? (v > 2.4 || R() < 0.18 ? (i ? PC.borraE : PC.borraD) : i ? PC.maoE : PC.maoD) : i ? PC.peE : PC.peD, b, q.n, q.d, t, { a: lim(0.10 + 0.95 * g, 0, 1) }); carga[k][i] = g * (chao ? 0.84 : 0.93);
      if (!chao && g > 0.6 && R() < 0.3 && Math.abs(q.n.y) < 0.4) SG.marca(PC.escorre, b, q.n, CIMA, 0.34 + 0.2 * R(), { a: 0.9 * g, escorre: 5 });
    };
    M.aoPisar = (i, q, v) => { if (cena || !M.ativo) return; pinta(q, i, false, v); const d = Math.hypot(q.p.x - P.pos.x, q.p.z - P.pos.z), dy = q.p.y - P.pos.y; if (!vivo) return;
      if (Math.abs(dy) < 1.6 && !(M.mudo > 0.5)) sacode(v > 3 ? 0.020 : 0.009, d, 7.5);
      else if (dy > 2.3 && dy < 4.4 && d < 4.2) { sacode(0.007, d, 5); if (cd.passoAlto <= 0) { cd.passoAlto = 0.5; poeira(c.set(q.p.x, q.p.y - 0.28, q.p.z), v > 2.5 ? 5 : 3, 0.35, true); } } }; // (andando no andar de cima: cai po do teto)
    M.aoTocar = (i, q, v) => { if (!cena && M.ativo) pinta(q, i, true, v); };
    const meuFim = () => !P.vivo && S.sustoT > 0, temCrianca = () => { if ((P.escala || 1) < 0.95 && !P.vivo) return true; for (const r of S.remotos.values()) if (r.g && r.g.scale.y < 0.95 && r.g.position.distanceTo(M.pos) < 4) return true; return false; }; // (quem ve a cena de dentro ja tem o sangue de la; crianca: nada de sangue)
    const cadaver = p => { if (!quer() || temCrianca()) return; const f = V(Math.sin(M.ry), 0, Math.cos(M.ry)), q = V(p.x, M.pos.y, p.z).addScaledVector(f, 0.55); if (!grama(q)) { SG.poca(q, suave() ? 0.32 : 0.55); SG.respinga(V(q.x, q.y + 0.9, q.z), suave() ? 0.4 : 1); } carga.pe = [1, 1]; carga.mao = [1, 1]; carga.corpo = 1; };

    // ---------- o que ele faz, vira som e susto ----------
    M.onSom = n => { if (cena) return; if (n === 'tamborila') { som('tamborila', boca(V()), 1); legenda('[unhas tamborilando na porta]', centro(), 'tamborila'); } else if (n === 'clique') { if (E()) E().som('clique', 2.2); } else if (n === 'sussurro') legenda('[sussurro]', centro(), 'sussurro'); else if (E()) E().som(n, 1); };
    M.aoEstalar = f => { if (cd.junta > 0 || cena || !M.ativo) return; cd.junta = 0.16; som('junta', centro(), (0.35 + 0.75 * f) * (1 - 0.6 * (M.mudo || 0))); };
    M.onSalto = (de, para) => { if (cena) return; if (E()) E().som('aspira', 0.5); if (de === 'chao' && carga.mao[0] < 0.6) carga.mao = [0.95, 0.8]; if (de === 'chao' && carga.pe[0] < 0.4) carga.pe = [0.7, 0.8]; }; // (subindo na parede: as maos deixam o rastro)
    M.onPousa = (de, para, cai) => { if (cena || cai) return; const q = centro().clone(); som('escala', q, 1.2); som('tapa', q, 1); if (para === 'teto') { poeira(q.setY(q.y + 0.7), 6, 0.9, true); legenda('[algo grande se agarrou no teto]', q, 'teto'); } };
    M.onCair = () => { if (cena) return; const d = M.pos.distanceTo(P.pos); som('cai', M.pos.clone(), 1); sacode(0.10, d, 12); poeira(V(M.pos.x, M.pos.y + 0.08, M.pos.z), 12, 1.1); if (quer() && !grama(M.pos)) SG.marca(PC.respingo, M.pos, CIMA, V(R() - 0.5, 0, R() - 0.5), 0.9, { a: 0.9 }); grito = Math.max(grito, 0.3); if (d < 12 && A.surdo) A.surdo(0.8); legenda('[ele caiu do teto]', M.pos, 'cai'); };
    M.onMurro = (e, abriu) => { const p = V((e.entrada.x + e.cam.x) / 2, e.entrada.y + 1.3, (e.entrada.z + e.cam.z) / 2), meu = P.escondido === e, d = p.distanceTo(P.pos); som('murro', p, abriu ? 1.2 : 1); if (abriu) som('batida', p, 1); sacode(meu ? 0.16 : 0.05, meu ? 0 : d, 9); if (meu) fov = Math.max(fov, 5); if (A.surdo) A.surdo(0.5); poeira(p.setY(p.y + 0.7), 5, 0.6, true); legenda(meu ? '[ele esmurrou a porta: não faça barulho]' : '[um murro na madeira]', meu ? null : p, 'murro'); if (navigator.vibrate && J.cfg.d.tremor && meu) try { navigator.vibrate(60); } catch (x) {} };
    const berrou = () => { const d = M.pos.distanceTo(P.pos); grito = 0.55; if (!vivo) return; sacode(0.06, d, 16); if (d < 11) { tPisca = Math.max(tPisca, 0.3); if (andar) poeira(V(P.pos.x - Math.sin(P.yaw) * 1.6, P.pos.y + 2.9, P.pos.z - Math.cos(P.yaw) * 1.6), 4, 1.6, true); } if (d < 14 && A.surdo) A.surdo(1.1); };
    if (E()) { const u0 = E().urro; E().urro = () => { u0(); try { berrou(); } catch (x) {} }; }
    M.onModo = (m, antes) => {
      if (cena || !M.ativo) return; const cm = centro();
      if (m === 'alto' || m === 'chao') { depois(0.3, () => som('junta', centro(), 1)); if (m === 'alto') depois(0.9, () => som('junta', centro(), 0.8)); }
      else if (m === 'espia') { cd.voz = Math.max(cd.voz, 3); if (M.modoId >= 1000) som('escala', cm, 0.6); }
      else if (m === 'raiva') { [0.35, 0.75, 1.15].forEach(s => depois(s, () => { if (M.modo !== 'raiva') return; som('murro', centro(), 0.9); sacode(0.05, M.pos.distanceTo(P.pos), 10); poeira(centro().clone().setY(M.pos.y + 2.2), 3, 0.8, true); })); }
      else if (m === 'grita') { depois(0.12, () => { if (E()) E().som('gritocara', suave() ? 0.25 : 0.62); if (A.surdo) A.surdo(1.6); const d = M.foco ? Math.hypot(M.foco.x - P.pos.x, M.foco.z - P.pos.z) : 9; if (d < 0.7) { sacode(0.14); fov = suave() ? 3 : 9; grito = 0.6; if (quer()) TL.respingo(suave() ? 2 : 6, 0.7); } }); legenda('[grito no rosto]', cm, 'grita'); }
      if (m === 'cheira') cd.chei = 0.4; if (m === 'armario') cd.unha = 0.7;
    };

    // ---------- marcas antigas: o que aconteceu aqui antes de voce entrar (secas, sempre no mesmo lugar em cada partida) ----------
    function velhas() {
      if (!quer()) return; const r = J.rng((h.seed | 0) * 7 + 1987), W = J.paredes, F = (x, y) => x + (y - x) * r(); let n = suave() ? 4 : leve ? 9 : 15; const L = [];
      if (casa.sonda && W && W.lisa) {
        for (const p of casa.portas || []) { const k = p.col; if (!k) continue; const hz = p.horiz === undefined ? (k.x1 - k.x0) > (k.z1 - k.z0) : p.horiz, me = (hz ? k.x1 - k.x0 : k.z1 - k.z0) / 2; for (const l of [1, -1]) for (const e of [1, -1]) L.push([hz ? p.x + e * (me + F(0.42, 0.75)) : p.x + l * 0.62, p.y || 0, hz ? p.z + l * 0.62 : p.z + e * (me + F(0.42, 0.75)), hz ? (l > 0 ? 3 : 2) : (l > 0 ? 1 : 0), e * l * (hz ? 1 : -1)]); }
        for (const e of casa.esconderijos || []) for (let d = 0; d < 4; d++) L.push([e.entrada.x + F(-0.6, 0.6), e.entrada.y || 0, e.entrada.z + F(-0.6, 0.6), d, r() < 0.5 ? 1 : -1]);
        for (let i = L.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [L[i], L[j]] = [L[j], L[i]]; }
        for (const [x, y, z, d, l] of L) { if (n <= 0) break; const D = W.lisa(casa, x, y, z, d, 1.7, [0.9, 1.35, 1.9]); if (!(D > 0.25)) continue; n--; const u = W.DIR[d], N = V(-u[0], 0, -u[1]), ao = V(-u[1], 0, u[0]), pt = (hh, s) => V(x + u[0] * D + ao.x * s, y + hh, z + u[1] * D + ao.z * s), gira = g => V(0, Math.cos(g), 0).addScaledVector(ao, Math.sin(g)), q = r(), op = { velha: true, fixa: true };
          if (q < 0.34) { const hh = F(1.0, 1.45), g = F(-0.5, 0.5); SG.marca(r() < 0.5 ? PC.borraE : PC.borraD, pt(hh, 0), N, gira(g), 0.27, Object.assign({ a: F(0.7, 1) }, op)); if (r() < 0.6) SG.marca(r() < 0.5 ? PC.maoE : PC.maoD, pt(hh + F(-0.25, 0.35), F(0.20, 0.34) * l), N, gira(g + F(-0.4, 0.4)), 0.27, Object.assign({ a: F(0.45, 0.8) }, op)); } // maos de gente, segurando no batente
          else if (q < 0.56) { SG.marca(PC.unhas, pt(F(1.35, 2.05), 0), N, gira(F(-0.7, 0.7)), F(0.55, 0.85), Object.assign({ a: 1 }, op)); } // as unhas dele
          else if (q < 0.72) { SG.marca(PC.escorre, pt(F(1.25, 1.5), 0), N, CIMA, F(0.6, 0.95), Object.assign({ a: F(0.6, 0.9) }, op)); SG.marca(PC.respingo, pt(F(1.4, 1.7), F(-0.2, 0.2)), N, gira(F(-1.2, 1.2)), F(0.5, 0.8), Object.assign({ a: 0.8 }, op)); }
          else if (q < 0.86) { SG.marca(PC.esfrega, pt(F(0.8, 1.25), 0), N, gira(-l * F(1.2, 1.5)), F(0.6, 0.9), Object.assign({ a: 0.85, l: 0.45 }, op)); }
          else { const i = r() < 0.5, hh = F(1.9, 2.25); SG.marca(i ? PC.maoE : PC.maoD, pt(hh, 0), N, gira(F(-0.35, 0.35)), 0.46, Object.assign({ a: 0.95 }, op)); } } // a mao DELE, alta demais para ser de alguem
      }
      // alguem foi arrastado de um esconderijo; e um dia ele andou pelo TETO
      if (casa.caminho && casa.spawnMonstro) try {
        const E2 = (casa.esconderijos || []).filter(e => /armario|cama|cortina|cabine/.test(e.tipo) && Math.abs((e.entrada.y || 0)) < 1); const e = E2[Math.floor(r() * E2.length)]; if (e) {
          const p0 = V(e.entrada.x, e.entrada.y || 0, e.entrada.z), cm = [p0, ...casa.caminho(p0.clone(), casa.spawns && casa.spawns[0] ? casa.spawns[0].clone() : p0.clone()).map(q => q.clone())]; SG.poca(p0, 0.36, { velha: true, fixa: true, a: 0.9 }); let falta = suave() ? 0 : 3.6, fora = 0.35;
          for (let i = 1; i < cm.length && falta > 0; i++) { const d = V().subVectors(cm[i], cm[i - 1]), L2 = d.length(); if (L2 < 0.2 || Math.abs(d.y) > 0.05) break; d.divideScalar(L2); for (let s = fora; s < L2 && falta > 0; s += 0.62, falta -= 0.62) SG.marca(PC.arrasto, V().copy(cm[i - 1]).addScaledVector(d, s), CIMA, d, 0.72, { a: 0.35 + 0.16 * falta, velha: true, fixa: true, l: 0.62 }); fora = 0.2; } }
        const pr = casa.portas && casa.portas[1 + Math.floor(r() * Math.min(5, casa.portas.length - 1))]; if (pr && casa.alturaLivre) { const c2 = casa.caminho((casa.spawns && casa.spawns[0] ? casa.spawns[0] : V(pr.x, pr.y || 0, pr.z)).clone(), V(pr.x, pr.y || 0, pr.z)); let k = 0, m = 0; for (let i = 1; i < c2.length && k < (leve ? 8 : 14); i++) { const d = V().subVectors(c2[i], c2[i - 1]), L2 = d.length(); if (L2 < 0.3) continue; d.divideScalar(L2); const la = V(d.z, 0, -d.x); for (let s = m; s < L2 && k < (leve ? 8 : 14); s += 0.42) { const q = V().copy(c2[i - 1]).addScaledVector(d, s), y = casa.alturaLivre(q.x, q.z, q.y), l = k & 1, mao = k % 4 > 1; if (y > 2.75 && y < 4.5 && !(casa.naEscada && casa.naEscada(q.x, q.z))) { q.addScaledVector(la, l ? 0.19 : -0.19); q.y += y - 0.004; SG.marca(mao ? (l ? PC.maoD : PC.maoE) : l ? PC.peD : PC.peE, q, BAIXO, d, mao ? 0.46 : 0.462, { a: 0.95 - 0.04 * k, velha: true, fixa: true }); } k++; } m = 0.2; } }
      } catch (x) { console.warn('marcas antigas', x); }
    }
    let velhasFeitas = false;

    // ---------- a cada quadro ----------
    function quadro(dt, t, emCena) {
      T += dt; cena = emCena; for (const k in cd) cd[k] -= dt; if (!velhasFeitas && T > 0.4) { velhasFeitas = true; velhas(); }
      for (let i = fila.length - 1; i >= 0; i--) if (T >= fila[i][0]) { const f = fila[i][1]; fila.splice(i, 1); if (!emCena) f(); }
      vivo = M.ativo && !M.morto && P.vivo && !P.escapou && !emCena && S.sustoT <= 0; andar = Math.abs(M.pos.y - P.pos.y) < 2.2; const cm = centro(); dist = cm.distanceTo(cam.position); const d = Math.hypot(M.pos.x - P.pos.x, M.pos.z - P.pos.z), es = M.estado, md = M.modo || '', caca = es === 'cacando', zonzo = es === 'atordoado' || es === 'levantando', mudo = M.mudo || 0, jt = (M.jeito | 0) & 127, vel = M.anim ? M.anim.G.v : 0, noTeto = M.tetoK > 0.8 && md !== 'parede';
      if (SG) SG.quadro(dt); if (emCena) { if (TL.n) TL.limpar(); } else TL.quadro(dt); if (po && po.malha.visible) { po.quadro(T, luzPo, cam.position); if (!po.lista.some(o => T - o.t < o.dur)) { po.limpar(); po.malha.visible = false; } }

      // a casa se cala
      const alvo = vivo && !zonzo ? sv(d, 11, 3) * (andar ? 1 : 0.3) * (caca ? 0.45 : 1) : 0; pres += (alvo - pres) * Math.min(1, dt * (alvo > pres ? 0.9 : 0.45)); if (A.presenca) A.presenca(pres);

      // lanterna: falha perto dele; de vez em quando apaga de vez por um instante
      let L = 1; if (tApaga > 0) { tApaga -= dt; L = suave() ? 0.35 : 0.0; if (tApaga <= 0) { tPisca = 0.12; som('luzfalha', cam.position.clone(), 0.8); cd.ve = Math.min(cd.ve, 0); } } else if (tPisca > 0) { tPisca -= dt; L = suave() ? 0.70 : 0.22; }
      else if (vivo && P.lanterna && !P.escondido && andar && d < 7.5) {
        if (R() < dt * 0.5 * sv(d, 7.5, 2) * (mudo > 0.5 ? 1.6 : 1)) { tPisca = 0.05 + R() * 0.15; if (R() < 0.6) som('luzfalha', cam.position.clone(), 0.55); }
        else if (!caca && cd.apaga <= 0 && d > 2.4 && R() < dt * 0.14) { cd.apaga = 85 + R() * 70; som('luzfalha', cam.position.clone(), 1); tPisca = 0.09; depois(0.24, () => { tPisca = 0.09; }); depois(0.46, () => { tApaga = 1.3 + R() * 0.9; }); }
      }
      P.assombra += (L - P.assombra) * Math.min(1, dt * (suave() ? 7 : 42)); if (P.assombra > 0.995 && L === 1) P.assombra = 1;
      // bem na sua frente: a mao vira a lanterna para o rosto dele (senao, tao perto, o facho passa ao lado da cabeca)
      if (P.miraLuz) { let k = 0; if (vivo && P.lanterna && !P.escondido && M.ativo && M.ossos && d < 5) { b.setFromMatrixPosition(M.ossos.cabeca.matrixWorld); c.subVectors(b, cam.position); const dd = c.length() || 1; cam.getWorldDirection(a); k = sv(a.dot(c) / dd, 0.80, 0.93) * (1 - sv(dd, 1.6, 3.8)); if (k > 0.004) { P.miraLuz.p.copy(b); P.miraLuz.p.y -= 0.10; } } P.miraLuz.k = k; }

      // lampadas: piscam por onde ele passa; no berro, todas caem juntas
      if (grito > 0) grito -= dt; const kL = Math.min(1, dt * (suave() ? 4 : 24));
      for (let i = 0; i < LAMP.length; i++) { const l = LAMP[i], q = l.pos || (l.luz && l.luz.position); if (!q) continue; let f = 1; if (M.ativo && !M.morto && !emCena && !zonzo) { const dl = Math.hypot(q.x - M.pos.x, q.z - M.pos.z); if (q.y > M.pos.y - 0.4 && q.y < M.pos.y + 3.6) { if (grito > 0 && dl < 18) f = suave() ? 0.55 : 0.10; else if (dl < 5.8) { const k = sv(dl, 5.8, 1.6) * (suave() ? 0.5 : 1), w = Math.sin(T * 6.6 + i * 2.1) * Math.sin(T * 10.4 + i * 4.7); f = 1 - k * (w > 0.14 ? 0.90 : w > -0.18 ? 0.42 : 0.06); } } } l.assombro = l.assombro === undefined ? 1 : l.assombro + (f - l.assombro) * kL; if (l.assombro > 0.996 && f === 1) l.assombro = 1; }

      // o corpo: rastro de quem se arrasta, ferida que volta a sangrar, pingos da boca
      if (M.ativo && !emCena && !M.morto) {
        if (cd.fere <= 0) { cd.fere = 26 + R() * 30; const k = R() < 0.6 ? 'pe' : 'mao', i = R() < 0.5 ? 0 : 1; carga[k][i] = Math.max(carga[k][i], 0.75 + 0.25 * R()); if (R() < 0.4) carga.corpo = Math.max(carga.corpo, 0.6); }
        const chao = !(M.sup && M.sup.ativo), rasteja = chao && (jt === 45 || jt === 46 || (M.anim && M.anim.G.zf.arr && (M.anim.G.zf.arr[0] > 0.5 || M.anim.G.zf.arr[1] > 0.5)));
        if (rasteja && vel > 0.15) { if (cd.arr <= 0) { cd.arr = 1.1 + R() * 0.4; som('arrasta', M.pos.clone(), 1 - 0.6 * mudo); } const pe = jt === 45 || jt === 46 ? null : M.anim.G.zf.arr[0] > 0.5 ? 0 : 1, o = pe === null ? M.pos : M.anim.pes[pe].p; const an = Math.hypot(o.x - ultCorpo.x, o.z - ultCorpo.z); if (an > 0.9) ultCorpo.copy(o); else if (an > (pe === null ? 0.5 : 0.36)) { if (quer() && carga.corpo > 0.08 && !grama(o)) { b.set(o.x - ultCorpo.x, 0, o.z - ultCorpo.z).normalize(); c.set((o.x + ultCorpo.x) / 2, o.y, (o.z + ultCorpo.z) / 2); SG.marca(PC.arrasto, c, CIMA, b, pe === null ? 0.72 : 0.50, { a: 0.75 * carga.corpo, l: pe === null ? 0.62 : 0.26 }); carga.corpo *= 0.95; } ultCorpo.copy(o); } } else ultCorpo.copy(M.pos);
        boca(bo); if (dt > 0) vB.subVectors(bo, ultB).divideScalar(dt); ultB.copy(bo); if (vB.lengthSq() > 40) vB.set(0, 0, 0);
        if (cd.pinga <= 0 && quer() && dist < 24) {
          const come = es === 'comendo', emCima = noTeto && bo.y > cam.position.y + 0.35 && Math.hypot(bo.x - cam.position.x, bo.z - cam.position.z) < 0.75; cd.pinga = come ? 0.30 + R() * 0.35 : caca ? 0.35 + R() * 0.5 : noTeto ? 0.7 + R() * 1.1 : 1.3 + R() * 3.0; const n = caca && R() < 0.4 ? 2 : 1;
          if (emCima && vivo && cd.teto <= 0) { cd.teto = 16; depois(Math.sqrt(2 * (bo.y - cam.position.y) / 9.8), () => { TL.gota(); som('gota', cam.position.clone(), 1.6); legenda('[uma gota caiu em você… olhe para cima]', null, 'gota'); }); }
          else for (let i = 0; i < n; i++) { b.copy(bo); b.x += (R() - 0.5) * 0.05; b.z += (R() - 0.5) * 0.05; c.copy(vB).multiplyScalar(0.8); c.y = Math.min(0, c.y); SG.pinga(b, 0.0034 + 0.0030 * R(), c, p => { if (p.distanceTo(P.pos) < 8) som('gota', p.clone(), 0.8); return !grama(p); }); }
        }
      }

      // a voz: garganta, dentes, ossos, a cantiga que ele aprendeu ouvindo a familia
      const e = E(); if (e && M.ativo && !M.morto && !emCena && !zonzo) {
        const nina = jt === 20 && es === 'vagando' && !md; if (nina && !canto && cd.toca <= 0) { canto = e.som('canta', 1.25, { taxa: 0.97 + R() * 0.03 }); cd.toca = 60; if (canto) { canto.ate = T + 12; legenda('[ele cantarola uma cantiga de ninar]', cm, 'canta'); } } if (canto && (!nina || T > canto.ate)) { if (!nina) canto.parar(0.05); canto = null; } // (ouviu alguma coisa: para no meio da nota)
        if (S.autoridade && cd.nina <= 0) { cd.nina = 12; if (es === 'vagando' && !md && andar && d > 6 && d < 22 && R() < 0.35) { M.querJeito = 20; M.querTempo = 13; cd.nina = 110 + R() * 90; } }
        if (cd.voz <= 0 && !canto && mudo < 0.5 && dist < 30) { cd.voz = 4.5 + R() * 6; if (es === 'vagando' || es === 'procurando' || es === 'investigando') { const q = R(); if (es !== 'vagando' && q < 0.42) e.som('cheira', 1); else if (q < 0.62) e.som('garganta', 1.1); else if (q < 0.80) { e.som('dentes', 3); legenda('[dentes batendo]', cm, 'dentes'); } else if (q < 0.92) som('junta', cm, 1.1); else e.som('clique', 2.2); } }
        if (cd.nuca <= 0 && vivo && andar && !caca && d < 3.2 && mudo > 0.4 && !P.escondido) { b.subVectors(cm, cam.position).normalize(); cam.getWorldDirection(c); if (b.dot(c) < -0.1) { cd.nuca = 45 + R() * 30; e.som('garganta', 0.9); legenda('[respiração atrás de você]', null, 'nuca'); } }
        if (md === 'cheira' && cd.chei <= 0) { cd.chei = 1.5 + R() * 0.7; const meu = M.foco && Math.hypot(M.foco.x - P.pos.x, M.foco.z - P.pos.z) < 0.7; e.som('cheira', meu ? 1.5 : 1); if (meu && cd.leg <= 0) { cd.leg = 20; aviso('Ele está cheirando o seu rosto. Não faça NENHUM barulho.', 3.5); } }
        if (md === 'armario' && cd.unha <= 0) { cd.unha = 2.4 + R() * 2.4; const x = casa.esconderijos[M.modoId], meu = x && P.escondido === x; if (x) { som('unhas', V((x.entrada.x + x.cam.x) / 2, x.entrada.y + 1.35, (x.entrada.z + x.cam.z) / 2), meu ? 1.1 : 0.9); if (R() < 0.6) depois(0.9, () => { if (M.modo === 'armario') e.som(R() < 0.6 ? 'cheira' : 'garganta', 1); }); legenda(meu ? '[unhas arranhando a sua porta]' : '[unhas na madeira]', meu ? null : cm, 'unhas'); } }
        if (es === 'comendo' && !meuFim()) { if (estAnt !== 'comendo') { cadaver(M.pos); som('jorro', cm, 1); cd.come = 1.3; } if (cd.come <= 0) { cd.come = 1.9 + R() * 0.7; som('mastiga', cm, 1); legenda('[ele está mastigando]', cm, 'mastiga'); } }
      } else if (canto) { canto.parar(0.05); canto = null; }

      // voce VE ele: o som corta o ar e a visao puxa (no maximo a cada meio minuto)
      if (cd.olha <= 0) { cd.olha = 0.1; let ve = false; if (vivo && dist < 17 && !P.escondido) { b.copy(cm); if (M.ossos && !noTeto) b.setFromMatrixPosition(M.ossos.cabeca.matrixWorld); c.subVectors(b, cam.position); const dd = c.length() || 1; c.divideScalar(dd); cam.getWorldDirection(a); const co = a.dot(c); if (co > 0.80 && (!casa.visao || casa.visao(cam.position, b))) { ve = dd < 3.4 || (P.lanterna && P.assombra > 0.5 && co > 0.90 && dd < 14); if (!ve) for (const l of LAMP) { const q = l.pos; if (q && l.luz && l.luz.intensity > 0.25 && Math.hypot(q.x - b.x, q.z - b.z) < 4.2 && Math.abs(q.y - b.y) < 2.8) { ve = true; break; } } } } tVe = ve ? tVe + 0.1 : 0; if (tVe >= 0.2 && cd.ve <= 0) { cd.ve = 27 + R() * 8; const f = md === 'espia' ? 0.8 : dist < 6 ? 1.1 : 0.9; if (!(caca && performance.now() - (S.ultSusto || 0) < 2500)) som('perceber', null, suave() ? f * 0.45 : f); fov = Math.max(fov, suave() ? 2 : 6); sacode(0.03); if (A.surdo) A.surdo(0.9); if (J.diario && J.diario.viu) J.diario.viu(); } else if (tVe >= 0.2) cd.ve = Math.max(cd.ve, 6); }

      // o seu folego: ofega fugindo; depois que escapa, solta o ar (nunca escondido com ele por perto)
      if (vivo && caca && d < 20 && andar) { cacou += dt; if (cd.folego <= 0 && !P.escondido && cacou > 1.2) { cd.folego = 2.5 + R() * 0.7 - Math.min(0.6, cacou * 0.04); som('folego', null, 0.65 + Math.min(0.45, cacou * 0.04)); } tAlivio = -1; } else if (cacou > 0) { if (cacou > 3 && tAlivio < 0) tAlivio = 2.4; cacou = 0; } if (tAlivio > 0 && !caca) { tAlivio -= dt; if (tAlivio <= 0) { tAlivio = -1; if (vivo && d > (P.escondido ? 12 : 6)) som('alivio', null, 1); } }

      // a camera sente: passos, murros, berro
      if (tr > 0.0004 && !emCena && S.sustoT <= 0) { const n = T * 31; cam.rotation.z += tr * 0.6 * Math.sin(n * 1.13) * Math.sin(n * 0.71); cam.rotation.x += tr * 0.45 * Math.sin(n * 0.93 + 2); cam.position.x += tr * 0.22 * Math.sin(n * 1.31 + 1); cam.position.z += tr * 0.22 * Math.sin(n * 1.07 + 4); tr *= Math.exp(-dt * 5.2); } else tr = 0;
      P.fovSusto = -fov; fov = fov > 0.05 ? fov * Math.exp(-dt * 2.1) : 0; estAnt = es; modoAnt = md;
    }
    // os pes e as maos dele no chao, na parede e no teto
    function passo(p, f, mao) { if (M.sup && M.sup.ativo) { som('escala', p, lim(f * 1.2, 0.3, 1.25)); if (!mao) som('passoMonstro', p, f * 0.16); return; } if (mao) { som('tapa', p, f * 1.25); return; } som('passoMonstro', p, f * 0.62); if (!grama(p)) som('pisa', p, f); }
    function fim() { LAMP.forEach(l => { l.assombro = 1; }); P.assombra = 1; P.fovSusto = 0; if (P.miraLuz) P.miraLuz.k = 0; if (canto) canto.parar(0.1); canto = null; fila.length = 0; if (A.presenca) A.presenca(0); TL.limpar(); SG.descartar(); if (po) po.descartar(); M.aoPisar = M.aoTocar = M.onSom = M.aoEstalar = M.onSalto = M.onPousa = M.onCair = M.onMurro = M.onModo = null; }
    return { quadro, passo, fim, SG, TL, cd, carga, velhas, poeira, sacode, berrou, cadaver, estado: () => ({ pres, tr, fov, grito, tPisca, tApaga, tVe, cacou, marcas: SG.n, dist }) };
  }
  return { criar };
})();
