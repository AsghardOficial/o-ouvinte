// cena_davi.js — capitulo 3: o resgate. O choro atras dos tijolos, o pe de cabra na massa, os golpes, o chute, a parede caindo
// (fisica simulada em tools/parede), o Davi encolhido no chao chorando, a mao, o abraco... e o que mora na toca.
// Espaco da parede: x ao longo dela, y altura, z+ porao, z- passagem. J.cenaDavi(h) toca; J.cenaDavi.montar(h) devolve as tomadas.
J.cenaDavi = (() => {
  const K = J.encena, { V, lim, mix, sv, entre, golpe, curva } = K, PI = Math.PI, som = K.som;
  const pulso = (t, a, d) => { const k = (t - a) / d; return k <= 0 || k >= 1 ? 0 : Math.sin(k * PI) * Math.sin(k * PI); }, HA = 0.070, BOLA = 0.1398;
  const cor = (r, g, b) => new THREE.Color(r, g, b), LANTERNA = cor(1.0, 0.93, 0.80), REBOTE = cor(1.0, 0.70, 0.48), FRIO = cor(0.55, 0.68, 0.95);

  // ---------- sons da cena ----------
  const sd = {
    // choro de crianca: soluco (tres "a" curtos), um gemido comprido tremendo e a puxada de ar. abafado: 0 (perto) a 1 (atras da parede)
    choro(p, o) {
      const a = som.A(); if (!a) return; o = o || {}; const c = J.audio.ctx, t0 = som.ag() + 0.02, ab = o.abafado || 0, F = (o.f === undefined ? 1 : o.f) * (1 + ab * 0.6), sai = som.sai(p, 1.8, 0.9), lp = a.filtro('lowpass', mix(5200, 520, ab), 0.6), src = a.osc('sawtooth', 380), E = c.createGain(), vib = a.osc('sine', 6.4), vg = c.createGain(), R = Math.random;
      E.gain.value = 0; vg.gain.value = 9; vib.connect(vg).connect(src.frequency); lp.connect(sai); [[780, 7, 1.0], [1360, 8, 0.50], [3150, 9, 0.22]].forEach(([f, q, g]) => { const b = a.filtro('bandpass', f * (0.96 + 0.08 * R()), q), gg = c.createGain(); gg.gain.value = g * 2.4; src.connect(b).connect(gg).connect(E); }); E.connect(lp);
      const nota = (t, d, f0, f1, v) => { E.gain.setValueAtTime(0.0001, t); E.gain.linearRampToValueAtTime(v * F, t + d * 0.22); E.gain.linearRampToValueAtTime(v * F * 0.6, t + d * 0.62); E.gain.linearRampToValueAtTime(0.0001, t + d); src.frequency.setValueAtTime(f0, t); src.frequency.linearRampToValueAtTime(f1, t + d); }, ar = (t, d, v) => { som.ruido(lp, t, d, 2300, 0.8, v * F, 'bandpass'); som.ruido(lp, t + d * 0.3, d * 0.6, 3600, 0.9, v * F * 0.7, 'bandpass'); };
      let t = t0; const n = o.n || 1; for (let k = 0; k < n; k++) { const q = 2 + (R() < 0.6 ? 1 : 0); for (let i = 0; i < q; i++) { const d = 0.10 + 0.05 * R(); nota(t, d, 470 - i * 26 + R() * 30, 400 - i * 22, 0.24 - i * 0.03); som.ruido(lp, t, d, 1900, 0.7, 0.05 * F, 'bandpass'); t += d + 0.05 + 0.04 * R(); } const L = 0.48 + 0.34 * R(); nota(t, L, 440 + 40 * R(), 330 + 20 * R(), 0.20); t += L + 0.06; ar(t, 0.13, 0.10); ar(t + 0.17, 0.24, 0.16); t += 0.55 + R() * 0.25; }
      src.start(t0); vib.start(t0); src.stop(t + 0.2); vib.stop(t + 0.2);
    },
    fungada(p, f) { const o = som.sai(p, 1.4), t = som.ag(), F = f || 1; [0, 0.17].forEach(d => { som.ruido(o, t + d, 0.11, 2600, 1.1, 0.22 * F, 'bandpass'); som.ruido(o, t + d + 0.02, 0.08, 5200, 1, 0.10 * F, 'highpass'); }); },
    tijolo(p, f) { const o = som.sai(p, 2.2), t = som.ag(), F = f || 1, k = 0.85 + Math.random() * 0.4; som.ruido(o, t, 0.016, 2600 * k, 1.6, 0.9 * F, 'bandpass'); som.tom(o, t, 'triangle', 620 * k, 380 * k, 0.32 * F, 0.001, 0.055); som.tom(o, t, 'sine', 1480 * k, 1250 * k, 0.12 * F, 0.001, 0.035); som.tom(o, t, 'sine', 150 * k, 70, 0.55 * F * F, 0.002, 0.09); som.ruido(o, t + 0.01, 0.07, 900 * k, 0.8, 0.30 * F, 'bandpass'); if (Math.random() < 0.6) som.ruido(o, t + 0.05 + Math.random() * 0.07, 0.014, 2200 * k, 2, 0.35 * F, 'bandpass'); },
    pancada(p, f) { // o ferro na parede
      const o = som.sai(p, 3), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 105, 40, 1.1 * F, 0.002, 0.24); som.ruido(o, t, 0.10, 360, 0.7, 1.2 * F, 'lowpass'); som.ruido(o, t, 0.030, 1900, 0.9, 1.0 * F, 'bandpass'); [[1730, 0.20], [2890, 0.13], [4410, 0.08]].forEach(([fr, g]) => som.tom(o, t, 'sine', fr, fr * 0.995, g * F, 0.001, 0.34)); for (let i = 0; i < 9; i++) som.ruido(o, t + 0.05 + Math.pow(Math.random(), 1.5) * 0.7, 0.014, 1500 + Math.random() * 2800, 3, 0.22 * F, 'bandpass');
    },
    raspa(p, d, f) { const o = som.sai(p, 1.5), t = som.ag(), D = d || 0.4, F = f || 1, n = Math.round(D / 0.035); for (let i = 0; i < n; i++) som.ruido(o, t + i * 0.035 + Math.random() * 0.012, 0.030, 2400 + Math.random() * 2600, 2.2, (0.10 + 0.22 * Math.random()) * F * Math.sin((i + 0.5) / n * PI), 'bandpass'); som.tom(o, t, 'sawtooth', 2350, 2050, 0.018 * F, D * 0.4, D * 0.6); },
    massa(p, f) { const o = som.sai(p, 1.5), t = som.ag(), F = f || 1; som.ruido(o, t, 0.06, 700, 0.8, 0.5 * F, 'bandpass'); som.tom(o, t, 'triangle', 240, 150, 0.22 * F, 0.002, 0.07); for (let i = 0; i < 12; i++) som.ruido(o, t + 0.04 + Math.pow(Math.random(), 1.3) * 0.6, 0.008, 2800 + Math.random() * 3600, 3, 0.16 * F, 'bandpass'); },
    desaba(p, f) { const o = som.sai(p, 3.4), t = som.ag(), F = f || 1; som.ruido(o, t, 1.3, 150, 0.6, 1.3 * F, 'lowpass'); som.ruido(o, t + 0.05, 1.0, 620, 0.5, 0.55 * F, 'bandpass'); som.tom(o, t, 'sine', 62, 30, 0.9 * F, 0.02, 0.9); for (let i = 0; i < 26; i++) { const q = t + Math.pow(Math.random(), 1.2) * 1.05, k = 0.8 + Math.random() * 0.6; som.ruido(o, q, 0.018, 1900 * k, 1.5, 0.55 * F, 'bandpass'); som.tom(o, q, 'triangle', 560 * k, 330 * k, 0.16 * F, 0.001, 0.05); } som.ruido(o, t + 0.8, 1.6, 2600, 0.5, 0.09 * F, 'bandpass'); },
    terra(p, d, f) { const o = som.sai(p, 1.8), t = som.ag(), F = f || 1, D = d || 1; som.ruido(o, t, D, 1700, 0.5, 0.16 * F, 'bandpass'); for (let i = 0; i < D * 26; i++) som.ruido(o, t + Math.random() * D, 0.010, 900 + Math.random() * 2600, 2.5, 0.16 * F, 'bandpass'); },
    toc(p) { const o = som.sai(p, 1.8), t = som.ag(); [0, 0.24, 0.48].forEach((d, i) => { som.tom(o, t + d, 'sine', 210, 120, 0.7 - i * 0.12, 0.002, 0.08); som.ruido(o, t + d, 0.03, 500, 1, 0.5, 'lowpass'); }); },
    tosse(p, f) { const o = som.sai(p, 1.6), t = som.ag(), F = f || 1; [0, 0.24].forEach((d, i) => { som.ruido(o, t + d, 0.13, 900, 1.2, 0.8 * F, 'bandpass'); som.ruido(o, t + d, 0.10, 2300, 1.5, 0.42 * F, 'bandpass'); som.tom(o, t + d, 'sawtooth', 190 - i * 20, 120, 0.16 * F, 0.004, 0.10, som.A() && som.A().filtro('lowpass', 900)); }); },
    rosna(p, d, f) { const a = som.A(); if (!a) return; const c = J.audio.ctx, o = som.sai(p, 3, 0.8), t = som.ag(), D = d || 1.8, F = f || 1, g = c.createGain(), lp = a.filtro('lowpass', 420, 2.5), b2 = a.filtro('bandpass', 980, 3), am = c.createGain(), l = a.osc('sine', 21), lg = c.createGain(); am.gain.value = 0.55; lg.gain.value = 0.45; l.connect(lg).connect(am.gain); l.frequency.linearRampToValueAtTime(29, t + D); a.env(g, t, 0.8 * F, D * 0.35, D * 0.65); [[52, 1], [78.5, 0.6], [105, 0.35]].forEach(([fr, v]) => { const s = a.osc('sawtooth', fr), q = c.createGain(); q.gain.value = v; s.frequency.linearRampToValueAtTime(fr * 1.25, t + D * 0.7); s.connect(q).connect(am); s.start(t); s.stop(t + D + 0.1); }); am.connect(lp).connect(g); am.connect(b2).connect(g); g.connect(o); l.start(t); l.stop(t + D + 0.1); som.ruido(o, t, D, 300, 0.7, 0.20 * F, 'bandpass'); },
    garra(p, f) { const o = som.sai(p, 2), t = som.ag(), F = f || 1; som.tom(o, t, 'sine', 120, 55, 0.6 * F, 0.002, 0.12); for (let i = 0; i < 12; i++) som.ruido(o, t + 0.03 + i * 0.028, 0.03, 700 + Math.random() * 1300, 1.8, 0.30 * F * (1 - i / 13), 'bandpass'); }
  };
  J.audio.rotear(sd, { pessoas: 'choro fungada tosse', monstro: 'rosna garra' }); // (cada um no seu controle de volume)

  function montar(h) {
    const PW = h.casa.extras.parede.modelo, b = h.boneco || J.cfg.d.boneco, G = PW.grupo; G.updateWorldMatrix(true, false); PW.passar(); PW.quadroPo(-9, { p: V(0, 1, 2), a: V(), i: 0 }, [0, 0, 0], null);
    const palco = new THREE.Group(); palco.name = 'cenaDavi'; G.matrixWorld.decompose(palco.position, palco.quaternion, palco.scale); h.cena.add(palco); palco.updateMatrixWorld(true);
    const ch = JSON.stringify(b) + (J.pessoa.pronto ? 'n' : 'v'), gB = J.poseAnim.guardado, A = K.ator(b, { bn: gB && gB.ch === ch && !gB.bn.grupo.parent ? gB.bn : null }); if (A.novo) J.poseAnim.guardado = { ch, bn: A.bn }; palco.add(A.raiz);
    h.davi.emCena = true; const D = K.ator(null, { bn: h.davi, escala: 0.72 }); palco.add(D.raiz);
    const lz = K.luzes(palco), L = lz.L, lanterna = J.pessoa.lanterna(J.peca('lanterna', b.lanterna), { seg: 28 }), lg = lanterna.grupo; palco.add(lg); lg.traverse(m => { if (m.isMesh) { m.frustumCulled = false; m.castShadow = false; } });
    const lente = K.pronto(new THREE.SpriteMaterial({ map: J.textura(64, 64, (c, w) => { const g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); g.addColorStop(0, 'rgba(255,246,226,1)'); g.addColorStop(0.25, 'rgba(255,236,200,.5)'); g.addColorStop(1, 'rgba(255,220,170,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); }), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false })); const brilhoL = new THREE.Sprite(lente); brilhoL.position.set(0, 0, 0.14); lg.add(brilhoL);
    const bar = new THREE.Group(); { const f = J.modeloItem.peca('pecabra'); f.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } }); bar.add(f); if (J.corrigirCores) J.corrigirCores(bar); } palco.add(bar);
    const M = h.monstro || null, gM = M ? { ativo: M.ativo, estado: M.estado, pos: M.pos.clone(), ry: M.ry } : null, w = (x, y, z) => palco.localToWorld(V(x, y, z)), wv = v => palco.localToWorld(v.clone()), daRaiz = (R, x, y, z) => V(x, y, z).applyQuaternion(R.raiz.quaternion).add(R.raiz.position), mV = (a, c, k) => a.clone().lerp(c, k), trilha = (R, i, KK) => K.trilhaMao(R, i, KK, palco), arr = v => [v.x, v.y, v.z];
    let tG = 0; const vivo = {}, T = [], relogio = [], nova = s => { relogio.push(T.reduce((a, q) => a + q.dur, 0)); T.push(s); }, cam = (KK, op) => K.camera(KK, palco, op), CX = PW.CAIXOTE;

    // ---------- lanterna ----------
    const aponta = (p, a, f, q) => { lg.position.copy(p); lg.quaternion.setFromUnitVectors(V(0, 0, 1), a.clone().sub(p).normalize()); if (q) lg.rotateZ(q); L.foco.p.copy(V(0, 0, 0.135).applyQuaternion(lg.quaternion).add(p)); L.foco.a.copy(a); L.foco.i = f; brilhoL.visible = f > 0.1 && !semBrilho; brilhoL.scale.setScalar(0.05 + 0.02 * f / 6); };
    const noCaixote = f => aponta(V(CX.x - 0.02, CX.y + 0.024, CX.z - 0.02), V(0.02, 0.86, 0.10), f === undefined ? 6.4 : f), seg1 = { pega: { cabo: 0.0172, p: [0, 0, -0.012], d: [0, 0, 1], lado: [-0.80, 0.60, 0] }, ob: lg };
    // ---------- pe de cabra ----------
    const _m = new THREE.Matrix4(), barra = (p, d, z) => { const X = d.clone().normalize(), Z = z.clone().addScaledVector(X, -z.dot(X)).normalize(), Y = V().crossVectors(Z, X); bar.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, Z)); bar.position.copy(p); }; // p: o meio do ferro; d: para o lado da unha; z: para onde a unha vira
    const GD = { pega: { cabo: 0.0095, p: [-0.075, 0, 0], d: [1, 0, 0], lado: [0, -0.35, 0.94], ob: 0.30 }, ob: bar }, GE = { pega: { cabo: 0.0095, p: [-0.215, 0, 0], d: [1, 0, 0], lado: [0, 0.35, -0.94], ob: 0.30 }, ob: bar }, GC = { cabo: 0.0095, p: [-0.03, 0.0095, 0], d: [1, 0, 0], lado: [0, -1, 0.1], ob: 0.15 };

    // ---------- o Davi ----------
    const DP = { x: -0.62, z: -1.56, ry: 0.80 }, noD = (x, y, z) => { const c = Math.cos(DP.ry), s = Math.sin(DP.ry); return [DP.x + x * c + z * s, y, DP.z - x * s + z * c]; }, dD = (x, y, z) => { const c = Math.cos(DP.ry), s = Math.sin(DP.ry); return [x * c + z * s, y, -x * s + z * c]; };
    const soluco = t => { const q = ((t % 1.9) + 1.9) % 1.9; return pulso(q, 0.05, 0.18) + 0.85 * pulso(q, 0.26, 0.17) + 0.65 * pulso(q, 0.47, 0.17) + 0.45 * pulso(q, 1.10, 0.55); };
    const sentado = (t, o) => { o = o || {}; const s = soluco(t) * (o.choro === undefined ? 1 : o.choro), f = o.frente || 0; D.pose({ t: tG + t, x: DP.x + (o.x || 0), z: DP.z + (o.z || 0), ry: DP.ry + (o.ry || 0), corpo: [0, -0.795 + 0.010 * s + (o.sobe || 0), o.dz || 0], bacia: [-0.10 + f * 0.35, 0, 0], tronco: [0.40 + 0.055 * s + f, o.gira || 0, o.lado || 0], pes: [[-0.075, HA * 0.72, 0.285, 0, -0.10], [0.070, HA * 0.72, 0.305, 0, 0.12]], senta: [0.12, 0, 9, 1, -2.25, 2.25] }); };
    const joelho = (i, dy) => { const s = i ? 1 : -1; return { em: noD(-s * 0.030, 0.215 + (dy || 0), 0.292 + i * 0.012), d: dD(-s * 0.95, 0.12, 0.10), n: dD(0, 0, -1), f: 'concha', c: dD(s * 0.9, -0.25, 0.3), livre: 0.03 }; };
    const falaB = (t, a, b2, k) => t > a && t < b2 ? (0.25 + 0.75 * Math.abs(Math.sin((t - a) * 11.5) * Math.sin((t - a) * 4.3 + 0.7))) * (k || 0.6) : 0;

    // ---------- os golpes: o corpo inteiro bate (guarda, sobe, desce, treme na parede, volta) ----------
    const HITS = PW.D.golpes, AX = 0.04, AZ = 0.80, KB = [], KC = [], poeK = (L2, t, v) => L2.push([t, ...v]); { // (espaco do corpo: +z para a parede)
      const Gd = [-0.10, 1.12, 0.26, 0.45, 0.60, 0.66], Al = [-0.165, 1.565, -0.010, 0.10, 0.62, -0.78], Cg = [0.06, 0.05, 0, 0.01, -0.14, 0.12, 0];
      poeK(KB, 2.45, Gd); poeK(KC, 2.45, Cg); for (let n = 0; n < 4; n++) { const [, tb, cx, cy] = HITS[n], bb = tb, ox = -(cx - AX), al = Al.slice(), F = [ox * 0.45 - 0.035, lim(cy - 0.06, 0.95, 1.30), 0.415], d = V(ox - F[0], cy - F[1], AZ - 0.085 - F[2]).normalize(); al[0] += ox * 0.12; al[1] += (cy - 1.06) * 0.35;
        poeK(KB, bb - 0.42, al); poeK(KB, bb - 0.33, [al[0] - 0.01, al[1] + 0.015, al[2] - 0.02, al[3], al[4], al[5]]); poeK(KB, bb - 0.09, [F[0] * 0.5 - 0.05, (al[1] + F[1]) / 2 + 0.10, 0.235, 0.02, 0.92, 0.40]); poeK(KB, bb, [...F, d.x, d.y, d.z]); poeK(KB, bb + 0.10, [F[0], F[1] + 0.01, F[2] - 0.02, d.x, d.y + 0.05, d.z]); poeK(KB, bb + 0.46, Gd);
        poeK(KC, bb - 0.38, [-0.10, -0.34, -0.03, 0, -0.14, 0.12, -0.05]); poeK(KC, bb, [0.24, 0.20, 0.02, 0.065, -0.14, 0.12, 0.09]); poeK(KC, bb + 0.18, [0.17, 0.12, 0.01, 0.045, -0.14, 0.12, 0.06]); poeK(KC, bb + 0.5, Cg); }
    }
    const cB = curva(KB), cC = curva(KC), mBa = V(), mD1 = trilha(A, 0, [[0, GD]]), mE1 = trilha(A, 1, [[0, GE]]);
    const bate = (tp, dt) => { // corpo, ferro e maos no instante tp (relogio da parede)
      const c = cC(tp).slice(), k = cB(tp).slice(); let treme = 0; for (let n = 0; n < 4; n++) { const e = tp - HITS[n][1]; if (e > 0 && e < 0.4) treme = Math.sin(e * 90) * Math.exp(-e * 14) * 0.012; }
      A.pose({ t: tG + tp, x: AX, z: AZ - c[6], ry: PI, corpo: [c[2], -c[3], 0], tronco: [c[0], c[1], 0], pes: [[-0.135, HA, c[4] - c[6], 0, -0.25], [0.135, HA, c[5] - c[6], 0, 0.15]], inclina: Math.max(0, c[0]), postura: { baixa: c[3], frente: 0, gira: 0, z: [0, 0] } });
      const d = V(k[3], k[4] + treme * 3, k[5]).normalize(), mid = mBa.set(k[0], k[1] + treme, k[2]).addScaledVector(d, 0.145); barra(daRaiz(A, mid.x, mid.y, mid.z), d.clone().applyQuaternion(A.raiz.quaternion), V(0, -0.35, 1).applyQuaternion(A.raiz.quaternion)); bar.updateMatrixWorld(true); A.mao(0, mD1(0)); A.mao(1, mE1(0)); let forca = 0.30; for (let n = 0; n < 4; n++) forca = Math.max(forca, pulso(tp, HITS[n][1] - 0.42, 0.85)); A.esforco(forca); let alvo = HITS[0]; for (let n = 0; n < 4; n++) if (tp > HITS[n][1] - 0.9) alvo = HITS[n]; A.olhar(w(alvo[2], alvo[3], 0.1), dt);
    };

    // ---------- a criatura: na toca e no buraco da parede ----------
    const TC = PW.TOCA, B = M ? K.bicho(M, palco) : null; let poseM = null; const mostraM = v => { if (!M) return; M.ativo = !!v; if (v) { M.destinoRede = null; M.estado = 'ouvindo'; const p = w(TC.x, 0, TC.z - 1.4); M.pos.set(p.x, p.y, p.z); } };
    // k: 0 (la dentro, so uma mao aparece) a 1 (meio corpo para fora, erguida); abre: a boca. Rasteja de cotovelos para cima, uma mao de cada vez
    const saiToca = (B, k, abre, t) => {
      const X = TC.x, z0 = TC.z, sai = sv((k - 0.22) / 0.78), er = sv((k - 0.72) / 0.28), p1 = sv(k / 0.24), p2 = sv((k - 0.28) / 0.20), p3 = sv((k - 0.50) / 0.20), tr = Math.sin(t * 9) * 0.012;
      B.corpo([X + 0.02 - 0.05 * er, 0.44 + 0.08 * sai, z0 - 1.75 + 1.10 * sai + 0.18 * er], 1.02 - 0.22 * er, 0.04 * Math.sin(t * 1.1), 0.05 * Math.sin(t * 1.7)); B.tronco([0.46 - 0.26 * er, 0.05 * Math.sin(t * 1.3), 0.06 * Math.sin(t * 2.1)], [-0.55 + 0.18 * er, 0, 0], [-0.80 + 0.34 * er - 0.16 * abre + tr, (0.34 * Math.sin(t * 1.5) - 0.18) * (1 - abre), 0.34 * Math.sin(t * 1.15) * (1 - abre) + 0.03 * Math.sin(t * 31) * abre]); B.boca(abre);
      const passo = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u) + 0.16 * Math.sin(PI * u), mix(a[2], b[2], u)], e0 = passo([X - 0.28, 0.16, z0 - 0.62], [X - 0.33, 0.17, z0 + 0.10], p1), e = passo(e0, [X - 0.52, 0.04, z0 + 0.66], p3), d = passo([X + 0.25, 0.14, z0 - 0.55], [X + 0.30, 0.08, z0 + 0.46], p2), L0 = B.lado[0] < 0 ? 0 : 1; // (a mao de x menor sai primeiro)
      B.braco(L0, { em: e, d: [-0.15, -0.25, 1], n: [0, -1, -0.2], c: [-0.85, 1, -0.15], f: [0.42 + 0.10 * Math.sin(t * 3), 0.55] }); B.braco(1 - L0, { em: d, d: [0.12, -0.25, 1], n: [0, -1, -0.2], c: [0.85, 1, -0.15], f: [0.40 + 0.10 * Math.sin(t * 2.6 + 1), 0.55] });
      B.perna(0, { em: [X - 0.2, 0.10, z0 - 1.6], c: [-0.5, 0.6, 1] }); B.perna(1, { em: [X + 0.2, 0.10, z0 - 1.5], c: [0.5, 0.6, 1] });
    };
    // no buraco dos tijolos: k 0 (la dentro, agachada) a 1 (maos na borda, a cabeca do lado de ca)
    const noBuraco = (B, k, abre, t) => {
      const tr = Math.sin(t * 9) * 0.012, m1 = sv(k / 0.45), m2 = sv((k - 0.22) / 0.45), c = sv((k - 0.2) / 0.8); B.corpo([0.04, mix(0.55, 0.80, c), mix(-1.75, -0.72, c)], mix(1.15, 0.72, c), 0.03 * Math.sin(t * 1.4), 0.05 * Math.sin(t * 1.9)); B.tronco([0.40, 0.06 * Math.sin(t * 1.5), 0.05 * Math.sin(t * 2.2)], [-0.48, 0, 0], [-0.52 - 0.25 * abre + tr, 0.22 * Math.sin(t * 1.6) * (1 - abre), (0.30 * Math.sin(t * 1.2)) * (1 - abre) + 0.035 * Math.sin(t * 33) * abre]); B.boca(abre);
      const L0 = B.lado[0] < 0 ? 0 : 1, va = (a, b, u) => [mix(a[0], b[0], u), mix(a[1], b[1], u) + 0.18 * Math.sin(PI * u), mix(a[2], b[2], u)]; B.braco(L0, { em: va([-0.35, 0.18, -0.9], [-0.610, 1.10, 0.085], m1), d: [0.25 * (1 - m1), 0.35, 0.9], n: [-0.95 * m1, -1 + m1, -0.15], c: [-1, 0.7, -0.35], f: [0.30 + 0.75 * m1, 0.45 + 0.45 * m1] }); B.braco(1 - L0, { em: va([0.35, 0.18, -0.9], [0.575, 0.86, 0.085], m2), d: [-0.25 * (1 - m2), 0.30, 0.9], n: [0.95 * m2, -1 + m2, -0.15], c: [1, 0.7, -0.35], f: [0.30 + 0.75 * m2, 0.45 + 0.45 * m2] });
      B.perna(0, { em: [-0.18, 0.12, mix(-1.7, -0.95, c)], c: [-0.6, 0.5, 1] }); B.perna(1, { em: [0.18, 0.12, mix(-1.9, -0.75, c)], c: [0.6, 0.5, 1] });
    };
    J.poseCriatura = (M2, dt, t) => { if (poseM && B) poseM(B, t); };

    // ---------- estado: cada tomada comeca com tudo o que ja aconteceu ----------
    let tb = -9, semBrilho = false; const estado = e => { tb = e.tb; lg.visible = e.lant !== false; semBrilho = e.glow === false || e.lant === false; bar.visible = !!e.bar; A.raiz.visible = e.ator !== false; D.raiz.visible = !!e.davi; A.dePerto(!!e.perto, !!e.some && !A.novo); A.corte(); D.corte(); D.dePerto(true); A.medo(e.medoA || 0); D.medo(e.medoD === undefined ? 0.8 : e.medoD); A.boca(0); D.boca(0); A.esforco(0); A.alivio(0); D.esforco(0); D.choro(e.choroD || 0); D.alivio(0); D.lagrimas(0.85, 0.95, e.lag === undefined ? 1 : e.lag); L.ponto.i = 0; L.foco.i = 0; if (D.bn.mostrar) D.bn.mostrar('acessorio', false); L.foco.cor.copy(LANTERNA); L.ponto.cor.copy(REBOTE); L.foco.pen = 1; L.foco.ang = e.ang || 0.62; J.feixeCena = e.feixe !== false; J.poeiraCena = e.po || 1; if (A.novo && A.bn.mostrar) A.bn.mostrar('acessorio', !e.semAc); poseM = null; mostraM(false); PW.mostrarPassagem(!!e.dentro); PW.tempo(tb); };
    const bum = n => () => { sd.pancada(w(HITS[n][2], HITS[n][3], 0.1), 1); sd.massa(w(HITS[n][2], 0.3, 0), 0.8); }, quedas = (de, ate, tomada) => PW.D.pancadas.filter(q => q[0] >= de && q[0] < ate).map(q => [q[0] - tomada, () => sd.tijolo(w(q[1], q[2], q[3]), 0.35 + 0.65 * q[4])]);
    const choro = (o, z) => () => sd.choro(w(DP.x + 0.1, 0.5, z === undefined ? -1.4 : z), o);

    // ===== 1. chega com a lanterna: alguem chora atras dos tijolos =====
    nova((() => {
      const per = K.percurso([[0, 1.42, 4.55, PI + 0.31], [2.7, 0.66, 2.20, PI + 0.31], [3.7, 0.38, 1.46, PI + 0.22], [4.4, 0.28, 1.22, PI + 0.12]]), cm = cam([[0, -0.95, 1.22, 3.05, 0.10, 1.12, 0.1, 50], [2.6, -0.92, 1.24, 2.95, 0.16, 1.12, 0.3, 48], [4.8, -0.82, 1.28, 2.60, 0.16, 1.16, 0.4, 44]], { mao: 0.008 }), mE = trilha(A, 1, [[0, seg1]]);
      return { dur: 4.8, texto: '[Choro baixinho, atrás dos tijolos]', cam: cm, ini() { estado({ tb: -9, bar: 1 }); }, ev: [[0.25, choro({ abafado: 1, n: 2, f: 0.9 }, 0)], [3.0, choro({ abafado: 1, n: 1, f: 0.9 }, 0)], ...[0.35, 0.85, 1.35, 1.85, 2.35, 2.9, 3.5].map(q => [q, () => som.nome('passo', w(0.6, 0, 2.5), 0.8)])],
        quadro(t, dt) {
          const p = per(t); A.pose({ t: tG + t, x: p.x, z: p.z, ry: p.ry, fase: p.fase, mov: p.mov }); const bal = Math.sin(p.fase * 2) * 0.012 * p.mov, k = entre(t, 0.2, 3.4);
          aponta(daRaiz(A, 0.20, 1.12 + bal, 0.36), V(mix(-0.75, 0.02, k) + Math.sin(t * 1.5) * 0.10 * (1 - k), mix(1.55, 1.02, k) + Math.sin(t * 2.2) * 0.05, 0.1), 6.0); A.mao(1, mE(t)); A.mao(0, { H: V(-0.235, 0.80 + bal * 0.5, 0.02 + 0.07 * Math.sin(p.fase) * p.mov), Q: J.pessoa.bracosFP ? J.pessoa.bracosFP.base(0, V(0, -1, 0.10), V(1, 0, 0), new THREE.Quaternion()) : new THREE.Quaternion(), w: 1, d: J.pessoa.tarefa.pega(A.Es[0], 0, GC).d || J.pessoa.tarefa.DEDOS.punho.d, p: J.pessoa.tarefa.pega(A.Es[0], 0, GC).p || J.pessoa.tarefa.DEDOS.punho.p, c: V(-0.5, -0.6, -0.8) }); K.prende(bar, A, 0, GC);
          A.olhar(w(0.05, 1.05, 0.1), dt); L.ponto.p.set(0.05, 1.10, 0.62); L.ponto.d = 3.4; L.ponto.i = 0.4 + 1.1 * k;
        } };
    })());

    // ===== 2. o ouvido na parede =====
    nova((() => {
      const RY = -2.214, cm = cam([[0, -0.78, 1.52, 0.60, 0.04, 1.49, 0.24, 33], [4.0, -0.72, 1.53, 0.56, 0.05, 1.50, 0.24, 29]], { mao: 0.004 }), palma = { em: [-0.150, 1.37, 0.104], d: [-0.42, 0.90, 0], n: [0, 0, -1], f: 'aberta', c: [0.2, -1, 0.35] }, mD = trilha(A, 0, [[0, { em: [-0.12, 1.33, 0.20], d: [-0.42, 0.9, -0.1], n: [0, 0, -1], f: 'aberta', c: [0.2, -1, 0.35] }], [0.40, palma]]);
      return { dur: 4.0, texto: '[Você] "Davi? Sou eu. Se afasta da parede!"', cam: cm, ini() { estado({ tb: -9, bar: 0, perto: 0 }); }, ev: [[0.36, () => som.nome('passo', w(0.3, 1.4, 0.1), 0.5)], [0.1, choro({ abafado: 0.85, n: 1, f: 1 }, -0.2)], [2.75, () => sd.toc(w(0, 0.7, -0.1))]],
        quadro(t, dt) {
          const k = entre(t, 0, 0.9), sai = entre(t, 3.1, 3.8); A.pose({ t: tG + t, x: 0.13, z: 0.405 - 0.045 * k + 0.05 * sai, ry: RY, tronco: [0.12, 0, 0.25 * k - 0.08 * sai], corpo: [0, -0.012, 0], inclina: 0.12, postura: { baixa: 0.01, frente: 0, gira: 0, z: [0, 0] } }); noCaixote(6.0); A.mao(0, mD(t)); A.olhar(t < 2.7 ? w(-1.7, 1.42, 0.16) : w(-0.9, 1.35, 0.02), dt, 1, { vel: 4 }); A.boca(falaB(t, 0.85, 2.5, 0.55)); A.medo(0.35); L.ponto.p.set(-0.62, 1.42, 0.62); L.ponto.d = 2.3; L.ponto.i = 1.15;
        } };
    })());

    // ===== 3. o pe de cabra na massa: o primeiro tijolo =====
    nova((() => {
      const N1 = PW.primeiro, bP = V(), bQ = new THREE.Quaternion(), ponta = V(), fim3 = V(); // a ponta acompanha a quina do tijolo enquanto ele sai
      const cT = curva([[0, 0.44, 1.075, 0.42, 0.58, -0.10, 0.80], [0.40, 0.190, 1.046, 0.135, 0.56, -0.10, 0.82], [0.60, 0.172, 1.043, 0.110, 0.52, -0.10, 0.85], [0.95, 0.1665, 1.042, 0.056, 0.54, -0.10, 0.83], [1.52, 0.1665, 1.042, 0.056, 0.54, -0.10, 0.83], [1.62, 0, 0, 0, 0.74, -0.12, 0.66], [1.73, 0, 0, 0, 0.60, -0.10, 0.79], [1.86, 0, 0, 0, 0.80, -0.12, 0.58], [1.97, 0, 0, 0, 0.64, -0.10, 0.76], [2.12, 0, 0, 0, 0.86, -0.12, 0.50], [2.22, 0, 0, 0, 0.76, -0.10, 0.64], [2.38, 0, 0, 0, 0.92, -0.12, 0.38], [2.65, 0, 0, 0, 0.84, -0.10, 0.52], [3.9, 0, 0, 0, 0.76, -0.08, 0.64]]);
      const gE = { pega: { cabo: 0.0095, p: [-0.055, 0, 0], d: [-1, 0, 0], lado: [0, -0.90, 0.42], ob: 0.30 }, ob: bar, c: [-0.3, -1, 0.6] }, gD = { pega: { cabo: 0.0095, p: [0.095, 0, 0.002], d: [-1, 0, 0], lado: [0, 0.75, -0.66], ob: 0.30 }, ob: bar, c: [0.9, -0.5, 0.5] }, mD = trilha(A, 0, [[0, gD]]), mE = trilha(A, 1, [[0, gE]]);
      const cm = cam([[0, -0.40, 1.18, 0.72, 0.15, 1.035, 0.12, 43], [1.4, -0.36, 1.17, 0.67, 0.14, 1.035, 0.11, 41], [2.45, -0.31, 1.15, 0.61, 0.11, 1.030, 0.10, 41], [3.9, -0.16, 1.12, 0.50, 0.060, 1.048, 0.02, 37]], { mao: 0.003, treme: t => 0.0035 * (golpe(t, 1.61, 14) + golpe(t, 1.85, 13) + golpe(t, 2.11, 12) + golpe(t, 2.36, 10)) });
      return { dur: 3.9, cam: cm, ini() { estado({ tb: -1.35, bar: 1, perto: 1, some: 1, po: 1.5 }); }, ev: [[0.42, () => sd.raspa(w(0.17, 1.04, 0.1), 0.5, 1)], [1.58, () => { sd.raspa(w(0.17, 1.04, 0.1), 0.18, 1.1); sd.massa(w(0.1, 1, 0.1), 0.5); }], [1.82, () => { sd.raspa(w(0.17, 1.04, 0.1), 0.2, 1.2); sd.massa(w(0.1, 1, 0.1), 0.6); }], [2.08, () => { sd.raspa(w(0.17, 1.04, 0.1), 0.24, 1.3); sd.massa(w(0.1, 1, 0.1), 0.8); }], [2.36, () => sd.raspa(w(0.17, 1.04, 0.1), 0.2, 1)], ...quedas(1.1, 2.5, -1.35), [3.05, choro({ abafado: 0.25, n: 1, f: 0.8 })]],
        quadro(t, dt) {
          const c = cT(t), u = V(c[3], c[4], c[5]).normalize(), vib = 0.0008 * Math.sin(t * 60) * (entre(t, 1.5, 1.6) - entre(t, 2.4, 2.5)); if (t <= 1.52) ponta.set(c[0], c[1], c[2]); else { PW.corpoEm(N1, Math.min(t, 2.36) - 1.35, bP, bQ); ponta.set(0.1090, 0.0005, 0.010).applyQuaternion(bQ).add(bP); const solta = entre(t, 2.36, 2.75); if (solta > 0) ponta.lerp(fim3.set(0.300 + 0.02 * Math.sin(t * 2), 1.045, 0.300), solta); }
          ponta.x += vib; barra(ponta, u, V(0, -1, 0)); bar.position.sub(V(-0.308, 0.0095, -0.016).applyQuaternion(bar.quaternion)); bar.updateMatrixWorld(true); const puxa = entre(t, 1.52, 1.62) * (1 - entre(t, 2.5, 2.8));
          A.pose({ t: tG + t, x: 0.60, z: 0.80, ry: PI + 0.42, corpo: [0, -0.10, 0], tronco: [0.34 - 0.06 * puxa * Math.sin(t * 13), 0.06 * puxa, 0], inclina: 0.3, pes: [[-0.14, HA, -0.10, 0, -0.2], [0.14, HA, 0.16, 0, 0.1]] }); noCaixote(5.2); A.mao(0, mD(t)); A.mao(1, mE(t)); A.olhar(w(0.08, 1.04, 0.1), dt); L.ponto.p.set(-0.15, 1.22, 0.55); L.ponto.d = 1.8; L.ponto.i = 0.55;
        } };
    })());

    // ===== 4. os golpes =====
    nova((() => {
      const cm = cam([[0, -1.16, 1.02, 1.16, 0.12, 1.22, 0.48, 53], [2.5, -1.08, 1.00, 1.20, 0.14, 1.20, 0.46, 50]], { mao: 0.008, treme: t => 0.035 * (golpe(t, HITS[0][1] - 2.55, 11) + golpe(t, HITS[1][1] - 2.55, 11)) });
      return { dur: 2.5, cam: cm, ini() { estado({ tb: 2.55, bar: 1, po: 3 }); }, ev: [[HITS[0][1] - 2.55, bum(0)], [HITS[1][1] - 2.55, bum(1)], [HITS[0][1] - 2.95, () => som.pano(w(0, 1.4, 0.8), 1.2)], [HITS[1][1] - 2.95, () => som.pano(w(0, 1.4, 0.8), 1.2)], ...quedas(3.4, 5.05, 2.55)],
        quadro(t, dt) { noCaixote(7.0); bate(2.55 + t, dt); A.boca(0.5 * (pulso(t, HITS[0][1] - 2.75, 0.35) + pulso(t, HITS[1][1] - 2.75, 0.35))); L.ponto.p.set(-0.28, 1.12, 0.52); L.ponto.d = 2.6; L.ponto.i = 1.7; } };
    })());

    // ===== 5. do lado de dentro, no escuro: o Davi encolhido e a luz entrando a pancadas =====
    nova((() => {
      const cm = cam([[0, 0.30, 0.70, -2.32, -0.26, 0.74, -0.3, 58], [3.0, 0.24, 0.72, -2.24, -0.24, 0.76, -0.3, 56]], { mao: 0.006, treme: t => 0.030 * (golpe(t, HITS[2][1] - 5.05, 11) + golpe(t, HITS[3][1] - 5.05, 11)) });
      const cobre = (i, x) => ({ em: noD((i ? 1 : -1) * 0.055 + x, 0.62, 0.115), d: dD((i ? -1 : 1) * 0.55, 0.65, -0.5), n: dD(0, -0.6, -0.8), f: 'concha', c: dD((i ? 1 : -1) * 0.8, -0.2, 0.9) }), mD = trilha(D, 0, [[0, joelho(0)], [0.98, joelho(0)], [1.25, cobre(0, 0)], [3.0, cobre(0, 0)]]), mE = trilha(D, 1, [[0, joelho(1)], [0.98, joelho(1)], [1.30, cobre(1, 0)], [3.0, cobre(1, 0)]]);
      return { dur: 3.0, cam: cm, ini() { estado({ tb: 5.05, bar: 1, davi: 1, dentro: 1, po: 5, glow: false }); }, ev: [[0.05, choro({ n: 1, f: 0.8 })], [HITS[2][1] - 5.05, bum(2)], [HITS[3][1] - 5.05, bum(3)], ...quedas(5.05, 8.05, 5.05)],
        quadro(t, dt) { noCaixote(9.0); lg.visible = false; bate(5.05 + t, dt); const e = golpe(t, 0.97, 5) + golpe(t, 2.17, 5), ab = 0.30 + 0.35 * entre(t, 0.95, 1.05) + 0.35 * entre(t, 2.15, 2.25); sentado(t, { frente: 0.12 * entre(t, 0.97, 1.15) + 0.05 * e, choro: 0.7, sobe: -0.004 * e }); D.choro(0.8); D.medo(0.7); D.mao(0, mD(t)); D.mao(1, mE(t)); D.olhar(wv(daRaiz(D, 0, 0.12, 0.30)), dt, 1, { vel: 9 }); L.ponto.p.set(-0.78, 1.15, -1.05); L.ponto.d = 2.4; L.ponto.i = 2.6 * ab; } };
    })());

    // ===== 6. o chute =====
    const CH = HITS[4][1];
    nova((() => {
      const cP = curva([[0, -0.13, HA, -0.12, 0, 0, 0], [0.32, -0.12, 0.42, 0.04, -0.2, -0.10, 0.04], [0.66, -0.05, 0.80, 0.20, -0.62, -0.26, 0.03], [0.80, -0.03, 0.80, 0.24, -0.75, -0.28, 0.02], [0.90, 0.0, 0.62, 0.655, -1.42, -0.20, -0.02], [1.02, 0.0, 0.56, 0.70, -1.40, -0.12, -0.03], [1.35, -0.08, 0.34, 0.30, -0.6, 0.05, 0.03], [1.72, -0.13, HA, -0.22, 0, 0.16, 0.05], [2.6, -0.13, HA, -0.24, 0, 0.16, 0.05]]); // pe direito (x, y, z, inclinacao), tronco, baixa
      const cm = cam([[0, 1.66, 1.10, 1.82, 0.02, 0.96, 0.42, 51], [0.9, 1.60, 1.06, 1.78, 0.02, 0.93, 0.36, 50], [2.6, 1.44, 1.04, 1.76, -0.02, 0.95, 0.24, 50]], { mao: 0.008, treme: t => 0.055 * golpe(t, 0.90, 7) }), mD = trilha(A, 0, [[0, 0], [0.3, 0], [0.75, { em: [0.44, 1.16, 0.98], d: [0.3, -0.3, -0.9], n: [-1, 0, 0], f: 'punho', c: [0.9, -0.6, 0.6] }], [1.25, { em: [0.40, 1.18, 0.96], d: [0.1, 0.2, -0.9], n: [-1, 0, 0], f: 'mole', c: [0.9, -0.5, 0.4] }], [1.62, { em: [0.10, 1.50, 0.66], d: [-0.95, 0.25, 0], n: [0, 0.1, 1], f: 'mole', c: [0.9, -0.5, -0.4] }], [2.6, { em: [0.10, 1.51, 0.70], d: [-0.95, 0.25, 0], n: [0, 0.1, 1], f: 'mole', c: [0.9, -0.5, -0.4] }]]), mE = trilha(A, 1, [[0, 0], [0.3, 0], [0.75, { em: [-0.42, 1.20, 0.92], d: [-0.3, 0.3, -0.9], n: [1, 0, 0], f: 'punho', c: [-0.9, -0.6, 0.6] }], [1.35, { em: [-0.40, 1.06, 0.98], d: [-0.2, -0.3, -0.9], n: [1, 0, 0], f: 'mole', c: [-0.9, -0.6, 0.5] }], [1.9, 0]]);
      const ferroChao = () => { bar.position.set(0.55, 0.012, 1.25); bar.rotation.set(0, 0.5, 0); };
      return { dur: 2.6, cam: cm, ini() { estado({ tb: 8.05, bar: 1, po: 4 }); }, ev: [[0.55, () => som.pano(w(0, 1, 0.7), 1.3)], [0.90, () => { sd.pancada(w(0, 0.6, 0.1), 1.2); sd.desaba(w(0, 0.5, 0), 1.2); }], ...quedas(8.95, 10.65, 8.05)],
        quadro(t, dt) { const c = cP(t), av = pulso(t, 0.62, 0.8) * 0.10, zz = 0.80 - av + 0.22 * entre(t, 1.2, 1.9); ferroChao(); noCaixote(6.4); A.pose({ t: tG + t, x: AX - 0.02, z: zz, ry: PI, corpo: [0, -c[5], 0], tronco: [c[4], 0.10 * pulso(t, 0.5, 0.9), 0], inclina: 0, pes: [[c[0], c[1], c[2] - (0.80 - zz), c[3], -0.10], [0.13, HA, 0.10 - (0.80 - zz), 0, 0.2]] }); A.mao(0, mD(t)); A.mao(1, mE(t)); A.olhar(w(0, mix(0.6, 1.0, entre(t, 1.2, 1.7)), -0.1), dt); A.boca(0.7 * pulso(t, 0.72, 0.4)); A.esforco(0.35 + 0.65 * pulso(t, 0.35, 1.1) - 0.35 * entre(t, 1.5, 2.2)); A.medo(0.4 * entre(t, 1.5, 2.2)); L.ponto.p.set(0.95, 1.30, 1.25); L.ponto.d = 2.6; L.ponto.i = 0.75; } };
    })());

    // ===== 7. o irmao aparece no buraco =====
    const mD7 = trilha(D, 0, [[0, joelho(0)]]), mE7 = trilha(D, 1, [[0, joelho(1)]]);
    nova((() => {
      const cm = cam([[0, -0.36, 0.62, -2.08, 0.05, 1.00, 0.0, 47], [3.0, -0.33, 0.63, -1.98, 0.06, 1.04, 0.1, 43]], { mao: 0.007 }), per = curva([[0, 0.34, 1.05], [0.9, 0.12, 0.55], [1.4, 0.06, 0.36], [3.0, 0.05, 0.30]]), mE = trilha(A, 1, [[0, seg1]]), mD = trilha(A, 0, [[0.6, 0], [1.25, { em: [0.54, 1.22, 0.10], d: [0.1, 0.2, -1], n: [0.95, 0, 0.1], f: 'concha', c: [0.9, -0.6, 0.5] }]]);
      return { dur: 3.0, texto: '[Você] "DAVI!"', cam: cm, ini() { estado({ tb: 10.65, bar: 0, davi: 1, dentro: 1, po: 7 }); }, ev: [[0.35, () => sd.tosse(w(0.1, 1.5, 0.7), 0.9)], [0.1, () => sd.fungada(w(-0.6, 0.5, -1.5), 1)], ...quedas(10.65, 13.6, 10.65)],
        quadro(t, dt) {
          const p = per(t), k = entre(t, 0.7, 1.5), k2 = entre(t, 1.15, 1.9); A.pose({ t: tG + t, x: p[0], z: p[1], ry: PI + 0.05, corpo: [0, -0.06 * k, 0], tronco: [0.16 + 0.36 * k, 0, 0], inclina: 0.4 * k, pes: [[-0.13, HA, 0.10, 0, -0.1], [0.13, HA, -0.12, 0, 0.1]] }); aponta(daRaiz(A, 0.20, 1.18, 0.40 + 0.05 * k), mV(V(0.95, 0.9, -1.5), V(-0.46, 0.62, -1.80), k2), 7.5); A.mao(1, mE(t)); A.mao(0, mD(t)); A.olhar(w(mix(0.4, DP.x, k2), 0.4, DP.z), dt); A.boca(falaB(t, 1.35, 2.0, 1)); A.medo(0.5);
          sentado(t, { choro: 0.4 * (1 - k2), frente: -0.22 * k2 }); D.choro(0.9 - 0.5 * k2); D.medo(0.3 + 0.5 * k2); D.mao(0, mD7(t)); D.mao(1, mE7(t)); D.olhar(k2 > 0.3 ? w(0.05, 1.45, 0.3) : wv(daRaiz(D, 0, 0.15, 0.3)), dt, 1, { vel: 5 }); L.ponto.p.set(-0.22, 1.18, -0.78); L.ponto.d = 2.4; L.ponto.i = 0.5 + 1.0 * k2;
        } };
    })());

    // ===== 8. o Davi no chao, chorando =====
    const rostoD = () => V(...noD(0, 0.52, 0.13));
    nova((() => {
      const f = rostoD(), cm = cam([[0, f.x + 0.66, 0.40, f.z + 0.72, f.x + 0.02, 0.38, f.z - 0.02, 36], [2.4, f.x + 0.56, 0.42, f.z + 0.62, f.x, 0.43, f.z - 0.02, 34], [5.2, f.x + 0.45, 0.46, f.z + 0.52, f.x, 0.49, f.z - 0.02, 30]], { mao: 0.0045 });
      const tapa = { em: noD(-0.05, 0.575, 0.255), d: dD(0.72, 0.68, 0.05), n: dD(0.1, 0.1, 1), f: 'aberta', c: dD(-0.9, -0.5, 0.3) }, mD = trilha(D, 0, [[0, joelho(0)], [1.05, joelho(0)], [1.55, tapa], [2.95, tapa], [3.7, joelho(0, 0.02)]]), mE = trilha(D, 1, [[0, joelho(1)]]);
      return { dur: 5.2, texto: '[Davi, chorando] "...mano?"', cam: cm, ini() { estado({ tb: 30, davi: 1, dentro: 1, ator: false, lant: false, po: 2, medoD: 1, ang: 0.62 }); }, ev: [[0.05, choro({ n: 1, f: 0.75 })], [2.0, () => sd.fungada(w(DP.x, 0.5, DP.z), 1)], [4.1, choro({ n: 1, f: 0.5 })]],
        quadro(t, dt) {
          const k = entre(t, 0.55, 1.25), ergue = entre(t, 0.95, 1.7), baixa = entre(t, 2.7, 3.4); aponta(V(0.20, 1.36, 0.18), mV(V(0.7, 0.4, -1.9), V(f.x + 0.10 * baixa, 0.40 - 0.10 * baixa, f.z), k), mix(1.9, 1.35, baixa)); sentado(t, { choro: 1 - 0.55 * ergue, frente: 0.10 - 0.40 * ergue }); D.mao(0, mD(t)); D.mao(1, mE(t)); const abre = entre(t, 2.9, 3.5); D.olhar(t < 0.95 ? wv(daRaiz(D, 0, 0.14, 0.32)) : w(0.14, mix(0.75, 1.30, abre), 0.2), dt, 1, { vel: 5 }); D.boca(Math.max(0.10 + 0.22 * soluco(t), falaB(t, 3.35, 4.1, 0.7))); { const s8 = soluco(t); D.choro(0.95 - 0.45 * ergue + 0.30 * abre + 0.12 * s8); D.medo(0.55 * ergue * (1 - 0.75 * abre)); D.alivio(0.35 * entre(t, 3.6, 4.6)); } L.ponto.p.set(f.x + 0.5, 0.10, f.z + 0.35); L.ponto.d = 1.6; L.ponto.i = 0.40;
        } };
    })());

    // ===== 9. "me da a mao" =====
    const AP = new THREE.Group(); palco.add(AP); const gA = { pega: { cabo: 0.0145, p: [-0.009, 0, 0], d: [0, 1, 0], lado: [-1, 0, 0], ob: 0.12 }, ob: AP, tarde: 1 }, gD9 = { pega: { cabo: 0.0150, p: [0.008, 0, 0], d: [0, 1, 0], lado: [1, 0, 0], ob: 0.12 }, ob: AP, tarde: 1 }, aperto = (p, dir, cima) => { const Z = dir.clone().normalize(), Y = cima.clone().addScaledVector(Z, -cima.dot(Z)).normalize(); AP.quaternion.setFromRotationMatrix(_m.makeBasis(V().crossVectors(Y, Z), Y, Z)); AP.position.copy(p); AP.updateMatrixWorld(true); }; // dir: do Davi para o irmao
    const CL = V(-0.405, 0.605, -1.235), dirCL = V(0.58, 0.40, 0.62);
    const agacha = (t, o) => { o = o || {}; A.pose({ t: tG + t, x: -0.03 + (o.x || 0), z: -0.60 + (o.z || 0), ry: PI + 0.36, corpo: [0, -0.35 - (o.b || 0), 0], bacia: [0.32, 0, 0], tronco: [0.86 + (o.r || 0), -0.16, 0], inclina: 0.7, agachado: true, pes: [[-0.17, 0.22 + HA, 0.16, 0, -0.2], [0.13, 0.17 + HA, -0.26, 0.45, 0.1, 0.4]] }); };
    nova((() => {
      const cm = cam([[0, 0.78, 0.84, -1.06, -0.36, 0.60, -1.05, 47], [1.7, 0.72, 0.72, -1.34, -0.35, 0.60, -1.16, 44], [2.7, 0.50, 0.58, -1.66, -0.36, 0.62, -1.20, 44], [4.4, 0.36, 0.54, -1.74, -0.38, 0.64, -1.20, 42]], { mao: 0.004 }), mE = trilha(A, 1, [[0, seg1]]);
      const mA = trilha(A, 0, [[0, { em: [-0.02, 0.82, -0.80], d: [-0.35, -0.2, -0.9], n: [-0.75, 0.6, 0.2], f: 'mole', c: [0.6, -0.8, 0.4] }], [1.0, { em: [-0.330, 0.650, -1.110], d: [-0.56, -0.22, -0.80], n: [-0.70, 0.70, 0.1], f: 'aberta', c: [0.6, -0.8, 0.4] }], [2.05, { em: [-0.338, 0.645, -1.120], d: [-0.56, -0.22, -0.80], n: [-0.70, 0.70, 0.1], f: 'aberta', c: [0.6, -0.8, 0.4] }], [2.5, gA], [4.4, gA]]);
      const mDo = trilha(D, 0, [[0, joelho(0)], [0.95, joelho(0)], [1.75, { em: [-0.455, 0.545, -1.325], d: [0.55, 0.30, 0.70], n: [0.6, -0.7, -0.2], f: 'mole', c: dD(-0.9, -0.6, 0.2) }], [2.15, { em: [-0.430, 0.585, -1.275], d: [0.55, 0.35, 0.70], n: [0.7, -0.6, -0.3], f: 'concha', c: dD(-0.9, -0.6, 0.2) }], [2.5, gD9], [4.4, gD9]]), mDv = trilha(D, 1, [[0, joelho(1)]]);
      return { dur: 4.4, texto: '[Você] "Me dá a mão. Vem."', cam: cm, ini() { estado({ tb: 30, davi: 1, dentro: 1, po: 2, medoD: 0.7, perto: 1, ang: 0.75 }); }, ev: [[0.2, () => sd.tijolo(w(0.1, 0.1, -0.5), 0.5)], [0.9, () => sd.fungada(w(DP.x, 0.5, DP.z), 0.8)], [2.45, () => som.pano(w(-0.3, 0.6, -1.1), 1.3)]],
        quadro(t, dt) {
          const f = entre(t, 0.9, 2.0), aperta = entre(t, 2.3, 2.7), pux = entre(t, 3.5, 4.4); aperto(CL.clone().addScaledVector(dirCL, 0.04 * pux + 0.004 * Math.sin(t * 9) * aperta), dirCL, V(-0.55, 0.80, -0.10)); agacha(t, { r: 0.03 * Math.sin(t * 1.2) - 0.05 * pux, z: 0.02 * pux });
          aponta(daRaiz(A, 0.30, 0.98, 0.34), V(-0.52, 0.50, -1.42), 2.0); lg.visible = t < 1.75; sentado(t, { frente: -0.12 - 0.10 * f - 0.04 * pux, choro: 0.45 * (1 - f), gira: 0.34 * f, lado: 0, dz: 0.04 * f, sobe: 0.03 * f + 0.03 * pux }); A.mao(1, mE(t)); A.mao(0, mA(t)); D.mao(1, mDv(t)); D.mao(0, mDo(t)); A.olhar(wv(rostoD()), dt); A.boca(falaB(t, 0.3, 1.9, 0.5)); D.olhar(t < 1.5 ? w(-0.05, 0.75, -0.95) : w(0.05, 1.20, -0.7), dt, 1, { vel: 6 }); D.boca(0.12); D.choro(0.60 - 0.30 * f); D.alivio(0.30 * aperta); D.medo(0.35 * (1 - aperta)); A.alivio(0.45 * f); A.medo(0.25 * (1 - f)); L.ponto.p.set(0.30, 0.62, -1.20); L.ponto.d = 2.0; L.ponto.i = 0.95;
        } };
    })());

    // ===== 10. puxa o Davi para fora =====
    const chaoZ = z => 0.185 * entre(z, -1.35, -0.95) * (1 - entre(z, 0.12, 0.42)); // altura do entulho
    nova((() => {
      const cA = curva([[0, 0.10, -0.10], [1.3, 0.16, 0.42], [2.6, 0.22, 0.92], [3.6, 0.20, 1.16], [4.8, 0.18, 1.20]]), cD = curva([[0, -0.34, -1.08], [1.0, -0.22, -0.72], [2.2, -0.10, -0.12], [3.1, -0.02, 0.40], [3.7, 0.0, 0.66], [4.8, 0.02, 0.76]]), distA = K.percurso([[0, 0.10, -0.10, 0], [1.3, 0.16, 0.42, 0], [2.6, 0.22, 0.92, 0], [3.6, 0.20, 1.16, 0], [4.8, 0.18, 1.20, 0]]), distD = K.percurso([[0, -0.34, -1.08, 0], [1.0, -0.22, -0.72, 0], [2.2, -0.10, -0.12, 0], [3.1, -0.02, 0.40, 0], [3.7, 0.0, 0.66, 0], [4.8, 0.02, 0.76, 0]]);
      const cm = cam([[0, -0.98, 1.12, 1.36, -0.02, 0.94, -0.35, 50], [2.4, -1.10, 1.10, 1.66, 0.06, 0.97, 0.12, 49], [4.8, -1.04, 1.08, 1.82, 0.12, 1.02, 0.72, 45]], { mao: 0.010 }), mE = trilha(A, 1, [[0, seg1]]), mA = trilha(A, 0, [[0, gA], [3.5, gA], [4.1, { em: [0.04, 1.00, 0.72], d: [-0.2, -0.5, -0.8], n: [-0.6, -0.3, -0.7], f: 'concha', c: [0.8, -0.5, 0.5] }]]), mDv = trilha(D, 1, [[0.2, 0], [0.9, { em: [0.14, 0.68, -0.44], d: [0.5, 0.1, 0.8], n: [0, -1, 0], f: 'mole', c: [0.8, -0.5, -0.3] }], [1.9, { em: [0.26, 0.80, 0.06], d: [0.6, 0.1, 0.8], n: [0, -1, 0], f: 'mole', c: [0.8, -0.5, -0.3] }], [2.5, 0], [3.5, 0], [4.1, { em: [0.13, 0.93, 1.10], d: [0.1, 0.2, 0.9], n: [0.5, 0, 0.8], f: 'concha', c: [0.8, -0.2, -0.2] }]]), mDo = trilha(D, 0, [[0, gD9], [3.5, gD9], [4.1, { em: [-0.06, 0.95, 1.12], d: [0.3, 0.2, 0.9], n: [0.5, 0, 0.8], f: 'concha', c: [-0.8, -0.2, -0.2] }]]);
      return { dur: 4.8, cam: cm, ini() { estado({ tb: 30, davi: 1, dentro: 1, po: 2.5, medoD: 0.6, ang: 0.95 }); }, ev: [[0.1, () => som.pano(w(0, 0.7, -0.8), 1.2)], [0.5, () => sd.tijolo(w(-0.1, 0.1, -0.8), 0.6)], [1.1, () => sd.tijolo(w(0.1, 0.1, -0.3), 0.5)], [1.9, () => sd.tijolo(w(0, 0.1, 0), 0.6)], [2.6, () => sd.tijolo(w(0.1, 0, 0.4), 0.4)], [3.2, () => som.nome('passo', w(0, 0, 0.5), 1)], [3.6, () => som.nome('passo', w(0, 0, 0.7), 0.8)], [3.7, choro({ n: 1, f: 0.6 }, 0.7)]],
        quadro(t, dt) {
          const a = cA(t), ax = a[0], az = a[1], d = cD(t), dx = d[0], dz = d[1], sob = entre(t, 0, 0.9), pA = distA(t), pD = distD(t), cur = 1 - entre(t, 1.0, 2.4), rD = Math.atan2(ax - dx, az - dz) * mix(1, 0.6, entre(t, 3, 3.6)); A.pose({ t: tG + t, x: ax, y: chaoZ(az) * 0.9, z: az, ry: PI + Math.atan2(ax - dx, az - dz) * 0.8, fase: -pA.fase, mov: pA.mov * 0.85, tronco: [0.04 + 0.46 * cur + 0.16 * entre(t, 3.5, 4.1), -0.18 * cur, 0], inclina: 0.45 * cur, postura: { baixa: 0.13 * cur + 0.03, frente: -0.05 * cur, gira: 0, z: [0, 0] } });
          const ag = 1 - sob, abaixa = 0.10 * (entre(t, 0.8, 1.3) - entre(t, 2.6, 3.1)); D.pose({ t: tG + t, x: dx, y: chaoZ(dz) * 0.95 - 0.40 * ag * ag, z: dz, ry: rD, fase: pD.fase * 1.39, mov: Math.max(pD.mov * 0.9, 0.2), corrida: 0, tronco: [0.10 + 0.40 * ag + 0.20 * (1 - entre(t, 2.4, 3.2)), 0, 0], inclina: 0.3 * ag, postura: { baixa: abaixa + 0.12 * ag, frente: 0, gira: 0, z: [0, 0] } });
          const oD = daRaiz(D, -0.14, 0.94, 0.02), oA = daRaiz(A, -0.17, 1.30 - 0.20 * cur, 0.02), dir = oA.clone().sub(oD), m = oD.clone().addScaledVector(dir, 0.40 / 0.95 * 0.92); m.y -= 0.10 * (1 - cur); aperto(m, dir.lengthSq() < 0.01 ? V(0, 0.3, 1) : dir, V(0, 1, 0)); aponta(daRaiz(A, 0.31, 1.12 - 0.10 * cur - 0.22 * entre(t, 1.9, 3.0), 0.28 - 0.06 * entre(t, 1.9, 3.0)), V(dx - 0.02, 0.88 + 0.12 * entre(t, 1.9, 3.0), dz), 2.6); A.mao(1, mE(t)); A.mao(0, mA(t)); D.mao(1, mDv(t)); D.mao(0, mDo(t)); A.olhar(wv(daRaiz(D, 0, 1.08, 0.05)), dt); D.olhar(t < 1.4 ? w(ax, 0.4, 0.1) : wv(daRaiz(A, 0, 1.52, 0.05)), dt); D.boca(0.15); D.esforco(0.45 * (1 - entre(t, 1.6, 2.6))); D.choro(0.25 + 0.45 * entre(t, 3.2, 4.0)); D.alivio(0.55 * entre(t, 3.0, 3.8)); D.medo(0.3 * (1 - entre(t, 1.0, 2.0))); A.esforco(0.35 * cur); A.alivio(0.7 * entre(t, 2.8, 3.8)); L.ponto.p.set(-0.60, 1.40, 1.05); L.ponto.d = 3.0; L.ponto.i = 1.7;
        } };
    })());

    // ===== 11. o abraco (e, la no fundo, uma mao branca sai da toca) =====
    nova((() => {
      const X = -0.30, Z = 0.86, cm = cam([[0, 0.30, 1.14, 2.20, -0.22, 0.98, 0.7, 36], [3.0, 0.24, 1.10, 2.02, -0.18, 0.96, 0.5, 34], [5.2, 0.16, 1.05, 1.86, -0.04, 0.88, 0.0, 33]], { mao: 0.005 });
      const lantC = V(X + 0.36, 0.88, Z - 0.02), segL = { pega: { cabo: 0.0172, p: [0, 0, -0.012], d: [0, 0, 1], lado: [0.9, -0.3, 0] }, ob: lg, c: [0.2, -0.9, 0.5] }, mAl = trilha(A, 0, [[0, segL]]), mAc = trilha(A, 1, [[0, { em: [X + 0.150, 1.115, Z + 0.005], d: [-0.10, 0.80, 0.55], n: [-0.98, -0.1, 0.05], f: 'concha', c: [0.6, -0.6, -0.8] }]]);
      const mDe = trilha(D, 1, [[0, { em: [X - 0.215, 1.005, Z + 0.135], d: [-0.75, -0.25, -0.55], n: [0.35, -0.75, -0.5], f: 'concha', c: [0.3, -0.3, 0.95] }]]), mDd = trilha(D, 0, [[0, { em: [X - 0.20, 0.90, Z - 0.16], d: [-0.8, 0.1, 0.4], n: [0.4, 0, 0.9], f: 'concha', c: [0.4, -0.5, -0.9] }]]);
      return { dur: 5.2, texto: '[Davi] "Eu sabia que você vinha."', cam: cm, ini() { estado({ tb: 30, davi: 1, dentro: 1, po: 1.6, medoD: 0.4, ang: 0.42, glow: false }); mostraM(true); poseM = (B, t2) => saiToca(B, 0, 0, t2); }, ev: [[0.1, choro({ n: 1, f: 0.5 }, 0.8)], [2.9, () => sd.terra(w(0.4, 0.4, -2.4), 0.7, 0.7)], [3.7, () => sd.garra(w(0.4, 0.3, -2.4), 0.5)]],
        quadro(t, dt) {
          const s = soluco(t) * (1 - entre(t, 1.5, 3.2)) * 0.7, bal = Math.sin(t * 1.1) * 0.010, vira = entre(t, 4.45, 4.85);
          A.pose({ t: tG + t, x: X - 0.165, z: Z - 0.085, ry: PI / 2, corpo: [0, -0.475, 0], bacia: [0.10, 0, 0], tronco: [0.30 - 0.10 * vira, bal, 0.06], inclina: 0.1, pes: [[-0.10, 0.098, -0.43, 1.05, -0.05, 0.9], [0.17, HA, 0.33, 0, 0.35]] });
          D.pose({ t: tG + t, x: X + 0.115, z: Z + 0.055, ry: -PI / 2, corpo: [0, 0.012 * s, 0], tronco: [0.12 + 0.03 * s, -bal, 0.10], pes: [[-0.075, HA * 0.72, 0.0], [0.075, HA * 0.72, -0.05]], inclina: 0.1 });
          aponta(lantC, V(TC.x - 0.03, 0.42, TC.z), 3.0 * (1 - 0.6 * golpe(t, 4.35, 9))); A.mao(1, mAc(t)); A.mao(0, mAl(t)); D.mao(1, mDe(t)); D.mao(0, mDd(t)); A.olhar(vira > 0.02 ? w(TC.x, 0.5, TC.z) : w(X + 0.5, 0.92, Z - 0.35), dt, 1, { vel: 8 }); D.olhar(w(X - 0.40, 1.02, Z + 0.62), dt, 1, { vel: 4 }); D.boca(falaB(t, 0.9, 2.5, 0.35)); D.choro(0.55 - 0.25 * entre(t, 1.5, 3.5) + 0.2 * s); D.alivio(0.75); D.medo(0); A.alivio(0.8 * (1 - vira)); A.medo(vira); poseM = (B, t2) => saiToca(B, 0.30 * entre(t, 2.7, 4.7), 0, t2);
          L.ponto.p.set(0.50, 1.50, 1.90); L.ponto.d = 3.0; L.ponto.i = 1.7;
        } };
    })());

    // ===== 12. ela sai da toca =====
    nova((() => {
      const cm = cam([[0, -0.40, 0.86, -0.52, TC.x - 0.10, 0.50, TC.z + 0.2, 47], [2.2, -0.34, 0.74, -0.62, TC.x - 0.12, 0.56, TC.z + 0.4, 46], [4.4, -0.40, 0.86, -0.22, TC.x - 0.12, 0.92, TC.z + 0.6, 56]], { mao: 0.010, treme: t => 0.03 * golpe(t, 0.55, 9) + (t > 2.2 ? 0.020 * (1 - entre(t, 3.3, 4.2)) : 0) });
      return { dur: 4.4, texto: '[Davi] "É ele! CORRE!"', cam: cm, ini() { estado({ tb: 30, dentro: 1, ator: false, lant: false, po: 2.5, ang: 0.62 }); mostraM(true); poseM = (B, t2) => saiToca(B, 0.30, 0, t2); }, ev: [[0.05, () => sd.rosna(w(0.4, 0.5, -2.7), 2.0, 1)], [0.55, () => { sd.garra(w(0.4, 0.2, -2.2), 1.2); sd.terra(w(0.2, 1.8, -1.6), 1.2, 1); }], [1.4, () => sd.garra(w(0.4, 0.2, -2.0), 1)], [2.25, () => { if (M && M.emissor && M.emissor.urro) M.emissor.urro(); sd.terra(w(0, 1.9, -1.4), 1.8, 1.4); }]],
        quadro(t, dt) { const k = 0.30 + 0.42 * entre(t, 0.35, 1.7) + 0.28 * entre(t, 2.0, 3.2), ab = entre(t, 2.1, 2.45) * (1 - 0.4 * entre(t, 3.6, 4.2)); poseM = (B, t2) => saiToca(B, k, ab, t2); const tr = 0.03 * Math.sin(t * 21) * (t > 2.2 ? 1 : 0.3); aponta(V(0.02 + tr, 1.20 + tr * 0.5, -0.05), V(TC.x - 0.10 + tr * 2, 0.62 + tr, TC.z), 1.8 * (t > 2.25 && t < 2.9 ? 0.65 + 0.35 * Math.sin(t * 60) : 1)); L.ponto.p.set(-0.2, 1.5, -1.3); L.ponto.d = 2.4; L.ponto.i = 0.25; L.ponto.cor.copy(FRIO); void dt; } };
    })());

    // ===== 13. correm para a escada =====
    nova((() => {
      const pA = K.percurso([[0, 0.05, 1.00, 0.35], [0.45, -0.02, 1.35, 0.1], [1.2, -0.10, 3.00, -0.04], [3.2, -0.25, 10.2, -0.02]]), pD = K.percurso([[0, -0.42, 1.05, 0.5], [0.5, -0.48, 1.45, 0.05], [1.25, -0.52, 2.95, -0.02], [3.2, -0.66, 9.9, -0.02]]), cm = cam([[0, 0.70, 0.92, 4.2, -0.14, 0.98, 1.0, 45], [1.1, 0.80, 0.90, 4.5, -0.10, 0.98, 1.6, 44], [1.7, 0.75, 0.92, 4.2, 0.0, 1.00, 0.4, 38], [3.2, 0.45, 0.96, 3.3, 0.04, 1.04, 0.0, 33]], { mao: 0.014, treme: t => 0.010 * golpe(t, 0.2, 4) + 0.018 * golpe(t, 2.05, 3) }), mE = trilha(A, 1, [[0, seg1]]);
      return { dur: 3.4, cam: cm, fadeFim: true, ini() { estado({ tb: 30, davi: 1, dentro: 1, po: 2, medoD: 1, ang: 0.7 }); mostraM(true); poseM = (B, t2) => noBuraco(B, 0, 0, t2); }, ev: [[0.1, () => som.nome('passo', w(0, 0, 1.2), 1)], [0.42, () => som.nome('passo', w(0, 0, 1.6), 1)], [0.72, () => som.nome('passo', w(0, 0, 2.4), 1)], [1.0, () => som.nome('passo', w(0, 0, 3.3), 1)], [1.25, () => sd.tijolo(w(0, 0.3, 0), 1)], [1.5, () => { sd.garra(w(0.3, 0.4, 0), 1.2); sd.rosna(w(0, 0.9, -0.4), 1.4, 1.1); }], [2.05, () => { if (M && M.emissor && M.emissor.urro) M.emissor.urro(); }]],
        quadro(t, dt) {
          const p = pA(t), d = pD(t); A.pose({ t: tG + t, x: p.x, z: p.z, ry: p.ry, fase: p.fase, mov: p.mov, corrida: p.corrida }); D.pose({ t: tG + t, x: d.x, z: d.z, ry: d.ry, fase: d.fase * 1.39, mov: d.mov, corrida: d.corrida }); if (t < 1.35) aponta(daRaiz(A, 0.24, 1.12 + 0.03 * Math.sin(p.fase * 2), 0.34), daRaiz(A, 0.2 + 0.3 * Math.sin(p.fase), 0.5, 5), 5.0); else aponta(V(0.9, 1.7, 4.6), V(0.0, 1.0, 0.0), 1.5 * entre(t, 1.35, 1.9)); if (t > 1.35) { lg.visible = false; brilhoL.visible = false; } A.mao(1, mE(t)); if (A.novo && D.novo && J.pessoa.maosDadas) J.pessoa.maosDadas(A.bn, 0, D.bn, 1, 1); A.olhar(wv(daRaiz(A, 0, 1.3, 6)), dt); D.olhar(t < 0.7 ? w(0.2, 0.7, -2) : wv(daRaiz(D, 0, 1.2, 6)), dt); A.boca(0.35); D.boca(0.4); A.medo(0.8); A.esforco(0.3); D.medo(1); D.choro(0.35);
          const k = entre(t, 0.7, 1.9), ab = entre(t, 1.95, 2.2) * (1 - 0.35 * entre(t, 2.9, 3.3)); poseM = (B, t2) => noBuraco(B, k, ab, t2); L.ponto.p.copy(mV(V(0.7, 1.5, 2.4), V(0.60, 1.55, 1.1), entre(t, 1.1, 1.8))); L.ponto.d = 3.4; L.ponto.i = 2.4 - 0.9 * entre(t, 1.1, 1.8); L.ponto.cor.copy(FRIO);
        } };
    })());

    // ---------- depois da cena: a parede quebrada, os dois ao pe da escada ----------
    const fim = () => {
      J.poseCriatura = null; poseM = null; J.feixeCena = false; J.poeiraCena = 0; PW.abrir(); if (B) B.volta();
      const P = h.jog && h.jog.P, chao = (x, z) => h.casa.alturaChao ? h.casa.alturaChao(x, z, palco.position.y) : palco.position.y; let ry = PI;
      if (P && P.pos && P.vivo !== false && !P.escapou) { const q = w(0.35, 0, 0), perto = Math.hypot(P.pos.x - q.x, P.pos.z - q.z) < 6; if (perto) { const f = w(-0.28, 0, 7.5); P.pos.set(f.x, chao(f.x, f.z), f.z); if (h.casa.colidir) h.casa.colidir(P.pos, P.raio || 0.3); P.yaw = 0; P.pitch = 0.06; P.folego = 1; P.agToggle = false; if (P.vel && P.vel.set) P.vel.set(0, 0, 0); ry = P.yaw + PI; } }
      if (M) { if (h.autoridade !== false) { M.teleportar(w(0.1, 0, 0.75)); M.ativo = true; M.estado = 'ouvindo'; M.pausa = 1.4; M.vel = 0; } else { M.pos.copy(gM.pos); M.ry = gM.ry; M.ativo = gM.ativo; M.estado = gM.estado; } }
      const bn = h.davi, d = w(-0.62, 0, 6.75); D.soltar(); h.cena.add(bn.grupo); bn.grupo.scale.setScalar(0.72); bn.grupo.position.set(d.x, chao(d.x, d.z), d.z); bn.grupo.rotation.set(0, ry, 0); bn.grupo.visible = true; if (bn.semLanterna) bn.semLanterna(false); if (bn.medo) bn.medo(0.45); if (bn.choro) { bn.choro(0.25); bn.rosto(0.85, 0.8, 0.55); } if (bn.boca) bn.boca(0); bn.emCena = false; bn.trilhaNova = true;
    };
    const mil = [0.0035, 0.0038, 0.0045], S = { tomadas: T, luz: lz, palco, fim, antes(k) { tG = relogio[k]; }, depois(k, t, dt, cam2) { const tp = tb < 0 && tb < -5 ? -9 : tb > 20 ? tb : tb + t; if (tb <= 20) PW.tempo(tb < -5 ? -1 : tp); else PW.tempo(PW.FIM); const a = L.ponto.i * 0.012; mil[0] = 0.004 + a; mil[1] = 0.0042 + a * 0.8; mil[2] = 0.005 + a * 0.6; if (tb > -5) PW.quadroPo(tb > 20 ? 13.0 + Math.min(1, t * 0.2) : tp, L.foco, mil, cam2); }, limpar() { J.poseCriatura = null; if (B) B.volta(); if (A.novo && A.bn.mostrar) A.bn.mostrar('acessorio', true); A.soltar(); palco.remove(AP); h.cena.remove(palco); if (h.pausar) h.pausar(false); } };
    const c = K.cena(S); Object.assign(c, { A, D, PW, palco, L, lg, bar, vivo, estado, w, AP }); lz.ligar(); return c;
  }

  function tocar(h) {
    const q = h.casa && h.casa.extras && h.casa.extras.parede; if (!q || !q.modelo || !h.davi || !J.cinema || !h.camera || !h.jog) return 0; let c = null; try { c = montar(h); } catch (e) { console.error(e); J.luzCena = null; J.feixeCena = false; J.poseCriatura = null; h.davi.emCena = false; return 0; }
    if (h.pausar) h.pausar(true); J.cinema.tocar(c.tomadas, h.camera, h.aoFim || null, { fadeIni: 0.5, limpar: () => c.limpar() }); return c.dur;
  }
  tocar.montar = montar; tocar.sons = sd; return tocar;
})();
