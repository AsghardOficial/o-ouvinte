// captura.js — quando ela te pega (casa, quintal, shopping): te vira para ela, segura a sua cabeca com as duas maos,
// tomba a orelha para ouvir a sua respiracao, escancara a boca e morde. Dura J.captura.DUR segundos.
window.J = window.J || {};
J.captura = (() => {
  const DUR = 2.15, PI = Math.PI;
  function criar(h) { // h: { casa, cena, camera, jog, monstro }
    const K = J.encena, CP = J.cenaPorta, { V, lim, mix, entre, golpe, curva } = K, M = h.monstro, P = h.jog.P, cam = h.camera, casa = h.casa, sd = CP.sons, som = K.som, treme = !!J.cfg.d.tremor, volta = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
    // de que lado ela aparece: de onde ela veio, a menos que ali tenha uma parede colada no rosto
    const dm = Math.atan2(M.pos.x - P.pos.x, M.pos.z - P.pos.z); let ang = dm, nota = -9;
    for (let k = 0; k < 16; k++) { const df = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * PI / 8, a = dm + df, dx = Math.sin(a), dz = Math.cos(a); let l = 1.9; if (casa.sonda) for (const y of [1.55, 0.9]) l = Math.min(l, casa.sonda(P.pos.x, P.pos.y + y, P.pos.z, dx, dz, 1.9)); const n = Math.min(l, 1.7) - Math.abs(df) / PI * 0.9; if (n > nota) { nota = n; ang = a; } }
    const fan = M.corpoHD && M.corpoHD.fantasia, TOMBA = fan === 'mon3' ? 0.26 : 0.60, VIRA = fan === 'mon3' ? -0.30 : 1.0; // (o espantalho nao mostra a orelha: ele te olha com o botao, por baixo da aba do chapeu)
    const palco = new THREE.Group(); palco.name = 'captura'; palco.position.copy(P.pos); palco.rotation.y = ang; h.cena.add(palco); palco.updateMatrixWorld(true);
    const B = K.bicho(M, palco), a0 = P.yaw + PI, giro = volta(ang - a0), h0 = lim(cam.position.y - P.pos.y, 0.55, 1.75), p0 = P.pitch || 0, fov0 = J.cfg.d.fov; M.emPose = true;
    const par = a => [a, { em: [-a.em[0], a.em[1], a.em[2]], d: [-a.d[0], a.d[1], a.d[2]], n: [-a.n[0], a.n[1], a.n[2]], c: [-a.c[0], a.c[1], a.c[2]], f: a.f }];
    const perto = curva([[0, 1.20], [0.26, 0.70], [0.52, 0.45], [0.90, 0.38], [1.22, 0.47], [1.45, 0.04], [DUR, 0.03]]), abre = curva([[0, 1.0], [0.24, 0.50], [0.46, 0.14], [0.86, 0.10], [1.00, 0.62], [1.20, 1.30], [1.45, 1.45], [DUR, 1.4]]);
    const maoEm = curva([[0, 0.62, 1.30, 0.95, 0.15, 0.25], [0.24, 0.300, 1.50, 0.33, 0.30, 0.45], [0.40, 0.268, 1.51, 0.30, 0.42, 0.62], [1.26, 0.262, 1.55, 0.29, 0.46, 0.68], [1.45, 0.21, 1.60, 0.20, 0.55, 0.75], [DUR, 0.21, 1.60, 0.20, 0.55, 0.75]]);
    const ap = [[0.10, 0.15], [0.29, 0.33], [0.90, 0.97], [1.09, 1.12]], a = V(), alvo = V(), bo = V(), f = V(), olho = V(), mundo = V(), feito = new Set(), tir = J.esconde && J.esconde.tirada, de = tir ? tir.clone() : null; let t = 0; // (de: voce estava escondido e ela te puxa la de dentro)
    const ev = [[0, () => sd.susto(0.7)], [0.22, () => { sd.baque(palco.localToWorld(V(0, 1.4, 0.4)), 0.8); sd.unha(palco.localToWorld(V(0, 1.4, 0.3)), 1); }], [0.40, () => J.cenaDavi.sons.rosna(palco.localToWorld(V(0, 1.6, 0.7)), 0.6, 1.2)], [0.88, () => sd.osso(palco.localToWorld(V(0, 1.6, 0.6)), 1.4)], [0.98, () => M.urrar()],
      [1.42, () => J.audio.no('monstro', () => { const o = som.sai(palco.localToWorld(V(0, 1.6, 0.2)), 3, 0.4), q = som.ag(); som.tom(o, q, 'sine', 120, 34, 1.4, 0.002, 0.35); som.ruido(o, q, 0.10, 900, 0.8, 1.2, 'bandpass'); for (let i = 0; i < 9; i++) som.ruido(o, q + 0.03 + i * 0.035 + Math.random() * 0.02, 0.018, 1300 + Math.random() * 1700, 2.2, 0.9 - i * 0.07, 'bandpass'); som.ruido(o, q + 0.12, 0.5, 420, 0.7, 0.6, 'lowpass'); })],
      [1.40, () => { if (J.cfg.d.sangue !== false && J.sangue) { J.sangue.naTela().jorro(!!J.cfg.d.sustoSuave); J.audio.som('jorro', palco.localToWorld(V(0, 1.6, 0.2)), 1.2); } if (treme && navigator.vibrate) try { navigator.vibrate([90, 40, 160]); } catch (x) {} }], [1.75, () => J.audio.som('mastiga', palco.localToWorld(V(0, 1.6, 0.2)), 1.1)]];
    function quadro(dt) {
      t += dt; ev.forEach((e, i) => { if (t >= e[0] && !feito.has(i)) { feito.add(i); try { e[1](); } catch (x) {} } });
      // a camera: um tranco que te vira para ela; depois a cabeca presa, tremendo, sendo erguida
      const vira = 1 - Math.pow(1 - lim(t / 0.24, 0, 1), 3), tr = treme ? 0.004 + 0.045 * golpe(t, 0.22, 9) + 0.010 * entre(t, 0.95, 1.2) + 0.03 * golpe(t, 1.42, 8) : 0.001, ale = () => (Math.random() - 0.5) * tr, hy = mix(h0, 1.56, entre(t, 0.04, 0.36)) + 0.10 * entre(t, 0.85, 1.40);
      a.set(ale(), hy + ale(), 0.02 + ale() - 0.05 * golpe(t, 0.22, 7)); const an = giro * (vira - 1), pit = mix(p0, 0.06 + 0.03 * Math.sin(t * 9), vira); f.set(Math.sin(an) * Math.cos(pit), Math.sin(pit), Math.cos(an) * Math.cos(pit));
      olho.copy(a); palco.localToWorld(olho); cam.position.copy(olho); mundo.copy(a).add(f); palco.localToWorld(mundo); if (de && t < 0.34) { cam.position.lerpVectors(de, olho, entre(t, 0.05, 0.34)); mundo.add(cam.position).sub(olho); } cam.up.set(0, 1, 0); cam.lookAt(mundo); cam.rotateZ(0.05 * Math.sin(t * 5.3) * vira + ale() * 1.2 - 0.10 * entre(t, 1.26, 1.45));
      const fv = fov0 + 7 * golpe(t, 0.02, 5) - 9 * entre(t, 0.3, 0.9) + 8 * entre(t, 1.26, 1.45); if (Math.abs(cam.fov - fv) > 0.02) { cam.fov = fv; cam.updateProjectionMatrix(); } cam.updateMatrixWorld();
      // ela: bacia, maos e pes marcados; a boca vai para onde a cena manda e o rosto encara (ou mostra a orelha)
      const esc = entre(t, 0.36, 0.54) * (1 - entre(t, 0.84, 0.94)), sobe = entre(t, 0.92, 1.12), nerv = 0.02 * Math.sin(t * 39) * entre(t, 0.95, 1.1), d = perto(t)[0], m = maoEm(t), dy = hy - 1.56;
      const Q = { q: [0, 1.00 + dy * 0.6, 1.34], r: [0.30, PI, 0], t: [0.40, 0, 0], p: [-0.25, 0, 0], c: [-0.2, 0, 0], b: abre(t)[0], m: par({ em: [m[0], m[1] + dy, m[2]], d: [-0.06, 0.34, -0.94], n: [-0.98, 0.04, 0.10], c: [0.95, -0.55, 0.45], f: [m[3], m[4]] }), l: [{ em: [0.24, 0.075, 1.00], c: [0.35, 0.15, -1] }, { em: [-0.26, 0.075, 1.78], c: [-0.35, 0.15, -1] }] };
      alvo.copy(a); alvo.z += d; alvo.y += 0.005 - 0.03 * d; CP.veste(B, Q); for (let v = 0; v < 3; v++) { B.encara(olho, TOMBA * esc - 0.08 * (1 - esc) + nerv, VIRA * esc + nerv, 1, 0.42 * sobe); B.bocaEm(bo); Q.q = [Q.q[0] + alvo.x - bo.x, Q.q[1] + alvo.y - bo.y, Q.q[2] + alvo.z - bo.z]; CP.veste(B, Q); }
      B.encara(olho, TOMBA * esc - 0.08 * (1 - esc) + nerv, VIRA * esc + nerv, 1, 0.42 * sobe); if (M.anim && M.anim.leque) M.anim.leque(0.15 + 0.85 * esc, t);
      // luz de baixo (a sua lanterna caindo da mao), com poucas piscadas
      const L = h.jog.luz, apagou = ap.some(q => t > q[0] && t < q[1]); h.jog.apagarParaCena(); L.intensity = (apagou ? 0.10 : 1) * mix(1.9, 1.15, entre(t, 0.2, 0.6)) * (h.brilho || 1); mundo.set(-0.30, hy - 0.62, 0.02); palco.localToWorld(mundo); L.position.copy(mundo); mundo.copy(alvo); mundo.y += 0.05; palco.localToWorld(mundo); L.target.position.copy(mundo); L.target.updateMatrixWorld(); L.angle = 0.62; L.penumbra = 0.9;
      return { preto: t > 1.465, vermelho: t > 1.24 && t < 1.47 ? 0.55 * entre(t, 1.24, 1.42) : 0, fim: t >= DUR };
    }
    return { quadro, get t() { return t; }, fim() { M.emPose = false; try { B.volta(); } catch (e) {} if (M.anim) M.anim.replanta(); h.cena.remove(palco); if (J.sangue) J.sangue.naTela().some(0.7); } };
  }
  return { criar, DUR };
})();
