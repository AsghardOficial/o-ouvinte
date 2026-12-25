// gato.js — "O Gato" (a skin do admin). A cabeca dele (rosto, cabelo e headset) fica aqui separada e serve para dois corpos:
// o antigo (J.criarSkin, quando a pasta assets/pessoa nao existe) e o novo, de gente de verdade (J.gato.criar).
window.J = window.J || {};
J.gato = (() => {
  const CORES = { pele: 0xc99272, peleEsc: 0xa8735a, labio: 0xa86a5c, olho: 0x2a1609, cabelo: '#33221a', sobr: '#2c1b12', camisa: 0x26304a,
    calca: '#46597a', tenis: '#f2efe9', sola: 0xe6e0d4, fone: 0xeceef3, almofada: '#2a2c31', led: 0x4cc6ff };

  // monta a cabeca dentro do grupo cb (origem no meio da cabeca, rosto para +Z). devolve { malha, olhos, sobr, fone, abrirBoca(v), sobrancelhas(v), luzFone(t), brilho(v, t), mPele, mRosto, mPeleEsc }
  function cabeca(cb) {
    const A = J.anat, TX = J.texturas, PC = J.pecas, add = A.add, G = CORES, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
    const M = (cor, o) => new THREE.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.6 }, o || {}));
    const mPele = TX.material(TX.pele(), { color: G.pele, roughness: 0.52, relevo: 0.18 });
    const mPeleEsc = TX.material(TX.pele(), { color: G.peleEsc, roughness: 0.56, relevo: 0.18 });
    const mRosto = TX.material(TX.pele(), { color: G.pele, roughness: 0.52, relevo: 0.18 }); mRosto.morphTargets = true; // a cabeca: o queixo desce no grito
    const mCabelo = TX.material(TX.cabelo(G.cabelo), { color: 0xffffff, roughness: 0.66, relevo: 1.0 }), mCabeloClaro = TX.material(TX.cabelo('#563a29'), { color: 0xffffff, roughness: 0.58, relevo: 1.0 });
    const mSobr = TX.material(TX.cabelo(G.sobr), { color: 0xffffff, roughness: 0.8, relevo: 0.8 });
    const mLabio = M(G.labio, { roughness: 0.62 });
    const mBocaD = M(0x240a08, { roughness: 0.75 }), mDente = M(0xf2ede2, { roughness: 0.28 }), mLingua = M(0xa04a44, { roughness: 0.5 });
    const mFone = M(G.fone, { roughness: 0.3 }), mFoneCinza = M(0xc4c9d2, { roughness: 0.35, metalness: 0.4 });
    const mAlmofada = TX.material(TX.couro(G.almofada), { roughness: 0.62, relevo: 0.5 });
    const mLed = new THREE.MeshBasicMaterial({ color: G.led });
    const mPainel = new THREE.MeshStandardMaterial({ color: 0xd8ecff, emissive: 0x2f8fe0, emissiveIntensity: 0.55, roughness: 0.18, metalness: 0.1 });
    const torno = (pts, seg, ini, comp) => { const v = pts.map(([r, y]) => new THREE.Vector2(r, y)); if (v[0].y > v[v.length - 1].y) v.reverse(); return new THREE.LatheGeometry(v, seg || 32, ini || 0, comp || Math.PI * 2); }; // perfil sempre de baixo para cima: faces para fora
    const ss2 = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
    const gauss = (x, y, cx, cy, sx, sy) => Math.exp(-((x - cx) * (x - cx)) / (sx * sx) - ((y - cy) * (y - cy)) / (sy * sy));
    // vertices no mesmo lugar ficam com a mesma normal (sem costura e sem bico nos polos)
    const juntarNormais = geo => {
      const p = geo.attributes.position, n = geo.attributes.normal, mapa = new Map();
      for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 1e5) + ',' + Math.round(p.getY(i) * 1e5) + ',' + Math.round(p.getZ(i) * 1e5); const l = mapa.get(k); if (l) l.push(i); else mapa.set(k, [i]); }
      for (const l of mapa.values()) { if (l.length < 2) continue; const s = V3(0, 0, 0); l.forEach(i => { s.x += n.getX(i); s.y += n.getY(i); s.z += n.getZ(i); }); s.normalize(); l.forEach(i => n.setXYZ(i, s.x, s.y, s.z)); }
      n.needsUpdate = true; return geo;
    };

    // ----- cabeca: uma malha so (cranio, rosto comprido e queixo fino). No grito o queixo desce (morph) -----
    const BY = -0.08; // altura da boca
    const RX = 0.103, YT = 0.132, YB = 0.135, RZF = 0.117, RZB = 0.116;
    // formato da cabeca: recebe um ponto da esfera de raio 1 e devolve o ponto da cabeca
    const forma = (ux, uy, uz) => {
      const ry = uy > 0 ? YT : YB, y = uy * ry, rho = Math.hypot(ux, uz), ca = rho > 1e-6 ? uz / rho : 0, x = ux * RX;
      const k = 1 - 0.2 * (1 - ss2(0.06, 0.12, y)) * (1 - ss2(-0.1, -0.15, y)); // o rosto e mais reto na frente que um ovo
      const rzb = RZB * (1 - 0.5 * ss2(-0.03, -0.13, y)); // a nuca entra no pescoco
      const z = uz > 0 ? RZF * rho * Math.pow(Math.max(ca, 0), k) : uz * rzb;
      const n = V3(x / (RX * RX), y / (ry * ry), z / Math.pow(uz > 0 ? RZF : rzb, 2)).normalize();
      const fr = ss2(-0.2, 0.35, ca), lado = ss2(-0.6, 0.1, ca);
      let d = 0;
      for (const s of [-1, 1]) {
        d += 0.0085 * gauss(x, y, s * 0.062, -0.022, 0.028, 0.026) * fr; // macas do rosto (cheias)
        d -= 0.0026 * gauss(x, y, s * 0.03, -0.058, 0.008, 0.022) * fr; // dobra do nariz ate a boca
        d -= 0.0085 * gauss(x, y, s * 0.05, 0.012, 0.021, 0.015) * fr; // fundo dos olhos
        d += 0.0035 * gauss(x, y, s * 0.05, 0.046, 0.03, 0.009) * fr; // arco das sobrancelhas
        d -= 0.004 * gauss(x, y, s * 0.093, 0.045, 0.02, 0.03) * lado; // temporas
        d += 0.006 * gauss(x, y, s * 0.066, -0.072, 0.03, 0.03) * lado; // queixada (o rosto nao fica pontudo)
      }
      d -= 0.004 * gauss(x, y, 0, 0.021, 0.013, 0.012) * fr; // raiz do nariz
      const q = (0.024 * gauss(x, y, 0, -0.122, 0.042, 0.026) + 0.009 * gauss(x, y, 0, -0.075, 0.055, 0.034)) * fr; // queixo (pequeno e redondo) e boca para a frente
      return V3(x + n.x * d, y + n.y * d - q * 0.15, z + n.z * d + q);
    };
    const geoCab = new THREE.SphereGeometry(1, 88, 66, -Math.PI / 2), pc = geoCab.attributes.position;
    for (let i = 0; i < pc.count; i++) { const v = forma(pc.getX(i), pc.getY(i), pc.getZ(i)); pc.setXYZ(i, v.x, v.y, v.z); }
    geoCab.computeVertexNormals(); juntarNormais(geoCab);
    // boca aberta: o queixo gira no eixo perto da orelha e desce um pouco (so o que fica abaixo da boca)
    const DOBRA = V3(0, -0.006, -0.045);
    const abreQ = p => { const ry = p.y - DOBRA.y, rz = p.z - DOBRA.z, a = 0.24, c = Math.cos(a), sn = Math.sin(a); return V3(0, (ry * c - rz * sn) - ry - 0.016, ((ry * sn + rz * c) - rz) * 0.6); };
    const pesoQ = p => (1 - ss2(BY - 0.017, BY + 0.002, p.y)) * ss2(-0.07, 0.02, p.z);
    { const mt = new Float32Array(pc.count * 3); for (let i = 0; i < pc.count; i++) { const p = V3(pc.getX(i), pc.getY(i), pc.getZ(i)), w = pesoQ(p); if (w > 0) { const d = abreQ(p); mt[i * 3 + 1] = d.y * w; mt[i * 3 + 2] = d.z * w; } }
      geoCab.morphAttributes.position = [new THREE.Float32BufferAttribute(mt, 3)]; geoCab.morphTargetsRelative = true; }
    const cabeca = add(cb, geoCab, mRosto);
    // sup(x, y): onde fica a frente do rosto nesse ponto (para colocar olhos, nariz, boca e sobrancelhas em cima da pele)
    const rc = new THREE.Raycaster(), tmpCab = new THREE.Mesh(geoCab, new THREE.MeshBasicMaterial()), cacheSup = new Map();
    const sup = (x, y) => { const k = x.toFixed(4) + ',' + y.toFixed(4); if (cacheSup.has(k)) return cacheSup.get(k); rc.set(V3(x, y, 0.4), V3(0, 0, -1)); const h = rc.intersectObject(tmpCab, false)[0], z = h ? h.point.z : 0.09; cacheSup.set(k, z); return z; };

    // olhos grandes e bem abertos, castanho-escuros
    const EX = 0.05, EY = 0.012, ER = 0.0248;
    const olhosG = [-1, 1].map(s => A.olho(cb, s * EX, EY, sup(s * EX, EY) - ER * 0.45, { raio: ER, iris: G.olho, pele: mPele, cilios: 0x120c08, abertura: 0.72, ry: s * 0.12, tamIris: 0.45 }));
    // sobrancelhas grossas e escuras, um pouco levantadas (tres fileiras de pelo cada)
    const sobr = [-1, 1].map(s => {
      const sg = new THREE.Group(); cb.add(sg); const linha = [];
      for (let i = 0; i <= 8; i++) { const t = i / 8, x = s * (0.016 + t * 0.068), y = 0.053 + Math.sin(Math.min(1, t / 0.4) * Math.PI * 0.5) * 0.0075 - Math.pow(Math.max(0, t - 0.4) / 0.6, 1.5) * 0.012; linha.push([x, y, sup(x, y) + 0.0035, t]); }
      for (let f = 0; f < 3; f++) add(sg, A.mecha(linha.map(([x, y, z, t]) => V3(x, y + (f - 1) * 0.0046 * (1 - t * 0.55), z - Math.abs(f - 1) * 0.0008)), 0.004 - Math.abs(f - 1) * 0.0006, true), mSobr);
      return sg;
    });
    // nariz reto: o dorso (mais fino em cima, entra no rosto), a ponta, as abas e as narinas
    {
      const Y0 = 0.024, Y1 = -0.043, z0 = sup(0, Y0), z1 = sup(0, Y1), zR = y => z0 + (z1 - z0) * (Y0 - y) / (Y0 - Y1);
      const gN = new THREE.SphereGeometry(1, 20, 16), p = gN.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const uy = p.getY(i), y = (Y0 + Y1) / 2 + uy * (Y0 - Y1) / 2, t = (Y0 - y) / (Y0 - Y1);
        const x = p.getX(i) * (0.0088 + 0.006 * t + 0.0085 * ss2(0.62, 1, t)), uz = p.getZ(i), z = zR(y) + (uz > 0 ? uz * (0.003 + 0.0165 * t) : uz * 0.008);
        p.setXYZ(i, x, y, z);
      }
      gN.computeVertexNormals(); juntarNormais(gN); add(cb, gN, mPele);
      add(cb, new THREE.SphereGeometry(0.0126, 20, 16), mPele, 0, Y1 + 0.0015, zR(Y1) + 0.0092).scale.set(1.2, 0.88, 0.85); // ponta
      [-1, 1].forEach(s => {
        add(cb, new THREE.SphereGeometry(0.0086, 16, 12), mPele, s * 0.0172, -0.0462, sup(s * 0.0172, -0.0462) - 0.003).scale.set(0.95, 0.8, 0.9); // abas (entram na bochecha)
        add(cb, new THREE.SphereGeometry(0.0045, 10, 8), M(0x2a1410, { roughness: 0.9 }), s * 0.0082, -0.0535, zR(Y1) + 0.0075).scale.set(1.15, 0.45, 0.8); // narinas
      });
    }
    // boca de labios finos (segue a curva do rosto); no grito abre: o escuro de dentro, os dentes, a lingua e o labio de baixo descem com o queixo
    const zB = sup(0, BY), curv = (zB - sup(0.032, BY)) / (0.032 * 0.032), SORRI = 3.2;
    const curvar = g2 => { const p = g2.attributes.position; for (let i = 0; i < p.count; i++) { const xx = p.getX(i) * p.getX(i); p.setZ(i, p.getZ(i) - curv * xx); p.setY(i, p.getY(i) + SORRI * xx); } g2.computeVertexNormals(); return g2; };
    const boca = new THREE.Group(); boca.position.set(0, BY, zB); cb.add(boca);
    const dentro = add(boca, new THREE.SphereGeometry(0.027, 22, 14), mBocaD, 0, 0, -0.0045); dentro.scale.set(1.2, 0.09, 0.3);
    const denteC = add(boca, curvar(PC.caixaR(0.04, 0.008, 0.005, 0.0018)), mDente, 0, -0.0035, 0.0012); denteC.visible = false;
    const baixo = new THREE.Group(); boca.add(baixo);
    const denteB = add(baixo, curvar(PC.caixaR(0.036, 0.007, 0.005, 0.0018)), mDente, 0, 0.0045, 0.0012); denteB.visible = false;
    const lingua = add(baixo, new THREE.SphereGeometry(0.015, 14, 10), mLingua, 0, 0.007, -0.0085); lingua.scale.set(1.1, 0.32, 0.7); lingua.visible = false;
    const lbC = add(boca, curvar(new THREE.TorusGeometry(0.031, 0.0028, 8, 32, Math.PI)), mLabio, 0, 0.0008, 0.0012); lbC.scale.set(1, 0.36, 1);
    const linha = add(boca, curvar(new THREE.BoxGeometry(0.062, 0.0016, 0.003, 16, 1, 1)), M(0x3a1612, { roughness: 0.8 }), 0, 0.0, 0.0022);
    const lbB = add(baixo, curvar(new THREE.TorusGeometry(0.028, 0.0044, 8, 30, Math.PI)), mLabio, 0, -0.0015, 0.0006, 0, 0, Math.PI); lbB.scale.set(1, 0.38, 1);
    [-1, 1].forEach(s => add(boca, new THREE.SphereGeometry(0.0034, 8, 6), mPeleEsc, s * 0.0322, 0.0005 + SORRI * 0.0322 * 0.0322, -curv * 0.0322 * 0.0322 - 0.001)); // cantos da boca (um pouco para cima)
    const dq = abreQ(V3(0, BY - 0.006, zB)); // quanto o labio de baixo anda com a boca toda aberta
    function abrirBoca(v, max) { // (max: o disfarce da criatura abre bem mais que uma boca de gente)
      v = Math.max(0, Math.min(max || 1, v));
      cabeca.morphTargetInfluences[0] = v;
      const by = dq.y * v, bz = dq.z * v, alt = -by;
      baixo.position.set(0, by, bz);
      dentro.scale.set(1.2 - 0.12 * v, (alt + 0.004) / 0.044, 0.3); dentro.position.set(0, by / 2, bz / 2 - 0.0045); dentro.rotation.x = Math.atan2(-bz, Math.max(1e-4, alt));
      linha.visible = v < 0.05; denteC.visible = v > 0.06; denteB.visible = v > 0.18; lingua.visible = v > 0.25;
    }
    abrirBoca(0);

    // ----- cabelo castanho-escuro: curto dos lados e atras, com volume em cima (penteado para cima e um pouco para o lado) -----
    // campoCabelo >= 0 onde tem cabelo (a testa, o rosto e o pescoco ficam livres)
    const campoCabelo = (x, y, z) => {
      const ax = Math.abs(x), linhaT = 0.099 - 0.03 * Math.min(1, (ax / 0.085) * (ax / 0.085)) + 0.002 * Math.sin(x * 140 + 0.6);
      return Math.max(y - linhaT, Math.min(0.035 - z - 0.75 * Math.max(0, 0.05 - y), y + 0.022), Math.min(-z - 0.01, y + 0.088 - 0.03 * ss2(0.02, 0.07, ax))); // a costeleta desce em diagonal para tras
    };
    // grossura do cabelo: bem rente dos lados e na nuca; o topete sobe a partir da linha da testa
    const volumeCabelo = (x, y, z) => {
      const topo = ss2(0.02, 0.1, y) * ss2(-0.1, 0.03, z) * (1 - 0.12 * ss2(0.06, 0.1, Math.abs(x))) * (1 + 0.22 * Math.tanh(x * 22)) * (0.88 + 0.28 * ss2(0.0, 0.07, z));
      const desarrumado = Math.sin(x * 97 + 1.3) * Math.sin(y * 83 + 2.1) * Math.sin(z * 89 + 0.7);
      const c = campoCabelo(x, y, z); return 0.0028 * (0.4 + 0.6 * ss2(0, 0.01, c)) + (0.03 + 0.005 * desarrumado) * topo * ss2(0, 0.036, c);
    };
    // dos lados (temporas e acima das orelhas) o cabelo e cheio e cresce para fora: a cabeca fica mais larga que o rosto em cima
    const ladoCabelo = (x, y, z) => 0.015 * ss2(0.04, 0.09, Math.abs(x)) * ss2(0.0, 0.06, y) * ss2(-0.11, -0.03, z) * ss2(0, 0.022, campoCabelo(x, y, z));
    // casca: a pele da cabeca empurrada para fora, recortada onde o campo >= 0. O recorte corta os triangulos
    // exatamente na linha do campo = 0 (a borda do cabelo fica lisa, sem degraus)
    // para onde o cabelo cresce a partir da pele: rente na direcao da pele; o volume sobe (penteado para cima, nao cai na testa)
    const deslocCabelo = (p, n) => { const T = volumeCabelo(p.x, p.y, p.z), U = n.clone().multiplyScalar(0.5).add(V3(0, 1, -0.15)).normalize(); const b = Math.min(T, 0.0028); return n.clone().multiplyScalar(b + ladoCabelo(p.x, p.y, p.z)).addScaledVector(U, T - b); };
    function casca(geo, campo) {
      const g2 = geo.toNonIndexed(), p = g2.attributes.position, n = g2.attributes.normal, uv = g2.attributes.uv, P = [], U = [];
      const vt = i => { const q = V3(p.getX(i), p.getY(i), p.getZ(i)), d = deslocCabelo(q, V3(n.getX(i), n.getY(i), n.getZ(i))); return { p: q.clone().add(d), u: uv.getX(i) * 3, v: uv.getY(i) * 3, f: campo(q.x, q.y, q.z) }; };
      const meio = (a, b) => { const k = a.f / (a.f - b.f); return { p: a.p.clone().lerp(b.p, k), u: a.u + (b.u - a.u) * k, v: a.v + (b.v - a.v) * k, f: 0 }; };
      const tri = (...q3) => q3.forEach(q => { P.push(q.p.x, q.p.y, q.p.z); U.push(q.u, q.v); });
      for (let i = 0; i < p.count; i += 3) {
        const T = [vt(i), vt(i + 1), vt(i + 2)], nd = T.filter(q => q.f >= 0).length;
        if (!nd) continue; if (nd === 3) { tri(...T); continue; }
        const poli = []; for (let k = 0; k < 3; k++) { const a = T[k], b = T[(k + 1) % 3]; if (a.f >= 0) poli.push(a); if ((a.f >= 0) !== (b.f >= 0)) poli.push(meio(a, b)); }
        for (let k = 1; k < poli.length - 1; k++) tri(poli[0], poli[k], poli[k + 1]);
      }
      g2.dispose();
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.computeVertexNormals(); return juntarNormais(g);
    }
    add(cb, casca(geoCab, campoCabelo), mCabelo);
    // mechas por cima do topete (sobem da testa e deitam para tras e para o lado) e umas caindo na testa do lado direito
    {
      const naCab = (lat, lon, extra) => {
        const P = (a, b) => { const c = Math.cos(a); return forma(c * Math.sin(b), Math.sin(a), c * Math.cos(b)); };
        const p = P(lat, lon), e = 0.01, n = P(lat, lon + e).sub(P(lat, lon - e)).cross(P(lat + e, lon).sub(P(lat - e, lon))).normalize();
        return p.add(deslocCabelo(p, n)).addScaledVector(n, extra);
      };
      const mechaChata = (pts, larg, esp, raiz) => {
        const curva = new THREE.CatmullRomCurve3(pts), NS = 20, RS = 8, pos = [], uv = [], idx = [], c0 = V3(0, 0, -0.01);
        for (let i = 0; i <= NS; i++) {
          const t = i / NS, p = curva.getPointAt(t), T = curva.getTangentAt(t), N = p.clone().sub(c0).normalize(); N.addScaledVector(T, -N.dot(T)).normalize();
          const B = V3().crossVectors(T, N).normalize(), fim = 1 - 0.85 * Math.pow(t, 1.4), cresce = Math.sin(Math.min(1, t * 3.2 + 0.15) * Math.PI / 2), fw = (raiz ? 0.75 + 0.25 * cresce : cresce) * fim, fe = cresce * fim;
          for (let j = 0; j <= RS; j++) { const a = j / RS * Math.PI * 2, q = p.clone().addScaledVector(B, Math.cos(a) * larg * fw).addScaledVector(N, Math.sin(a) * esp * fe); pos.push(q.x, q.y, q.z); uv.push(j / RS, t * 2.5); }
        }
        for (let i = 0; i < NS; i++) for (let j = 0; j < RS; j++) { const a = i * (RS + 1) + j, b = a + RS + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
        return g.toNonIndexed();
      };
      const rnd = J.rng(907), geos = [[], []];
      for (let k = 0; k < 30; k++) { // em cima do topete (a linha da testa fica limpa): deitam para tras, puxando para a esquerda dele (+x)
        const lon0 = (k / 29 - 0.5) * 1.75 + (rnd() - 0.5) * 0.08, x0 = Math.sin(lon0) * 0.09, yl = 0.092 - 0.028 * Math.min(1, (x0 / 0.085) * (x0 / 0.085));
        const lat0 = Math.asin(Math.min(0.95, yl / YT)) + 0.14 + rnd() * 0.08, lat1 = Math.max(lat0 + 0.25, 1.08 + rnd() * 0.18), deriva = 0.45 + rnd() * 0.3;
        const alto = 0.0015 + rnd() * 0.0025, pts = []; for (let i = 0; i <= 6; i++) { const t = i / 6; pts.push(naCab(lat0 + (lat1 - lat0) * t, lon0 + deriva * t * t, -0.0008 + Math.sin(t * Math.PI) * alto - t * 0.002)); }
        geos[k % 3 ? 0 : 1].push(mechaChata(pts, 0.016 + rnd() * 0.006, 0.0036));
      }
      for (let k = 0; k < 22; k++) { // atras: do alto da cabeca descendo ate a nuca (cabelo curto)
        const lon0 = Math.PI + (k / 21 - 0.5) * 2.4 + (rnd() - 0.5) * 0.1, pts = [];
        for (let i = 0; i <= 5; i++) { const t = i / 5; pts.push(naCab(1.42 - t * 0.95, lon0 + (rnd() - 0.5) * 0.03, 0.001 + Math.sin(t * Math.PI) * 0.0015 - t * 0.0015)); }
        geos[k % 2].push(mechaChata(pts, 0.012 + rnd() * 0.004, 0.003));
      }
      add(cb, J.juntarGeos(geos[0]), mCabelo); add(cb, J.juntarGeos(geos[1]), mCabeloClaro);
    }

    // ----- headset branco com luz azul: arco por cima da cabeca (almofada por baixo), as hastes e as conchas nas orelhas -----
    const fone = new THREE.Group(); fone.name = 'fone'; fone.position.set(0, 0, -0.014); cb.add(fone);
    {
      const A0 = 0.14, Y0 = 0.065, B0 = 0.098, arco = (r, t0, t1, n) => { const pts = []; for (let i = 0; i <= n; i++) { const t = t0 + (t1 - t0) * i / n, x = (A0 + r) * Math.sin(t), y = Y0 + (B0 + r) * Math.cos(t), nr = V3(x / ((A0 + r) * (A0 + r)), (y - Y0) / ((B0 + r) * (B0 + r)), 0).normalize(); pts.push([x, y, 0, nr.x, nr.y, nr.z]); } return pts; };
      add(fone, PC.tira(arco(0, -Math.PI / 2, Math.PI / 2, 30), 0.032, 0.0095, 60), mFone);
      add(fone, PC.tira(arco(-0.0085, -1.12, 1.12, 24), 0.022, 0.008, 48), mAlmofada); // almofada do arco
      [-1, 1].forEach(s => {
        add(fone, PC.caixaR(0.012, 0.05, 0.02, 0.004), mFoneCinza, s * 0.137, 0.052, 0); // haste que regula
        const garfo = add(fone, new THREE.TorusGeometry(0.05, 0.0045, 8, 28, Math.PI), mFone, s * 0.136, 0.0, 0, 0, Math.PI / 2, 0); garfo.scale.set(1.0, 1.25, 1); // garfo em volta da concha
        const concha = new THREE.Group(); concha.position.set(s * 0.116, -0.008, 0); fone.add(concha);
        add(concha, new THREE.TorusGeometry(0.036, 0.012, 12, 34), mAlmofada, 0, 0, 0, 0, Math.PI / 2, 0).scale.set(1, 1.2, 0.8); // almofada
        const casco = add(concha, torno([[0.046, 0.0], [0.048, 0.01], [0.047, 0.022], [0.041, 0.032], [0.028, 0.038], [0.0, 0.04]], 40), mFone, s * 0.004, 0, 0, 0, 0, -s * Math.PI / 2); casco.scale.set(1.2, 1, 1);
        add(concha, new THREE.TorusGeometry(0.0475, 0.0032, 8, 44), mLed, s * 0.016, 0, 0, 0, Math.PI / 2, 0).scale.set(1, 1.2, 1); // anel de luz
        const painel = add(concha, new THREE.CylinderGeometry(0.029, 0.029, 0.004, 32), mPainel, s * 0.0435, 0, 0, 0, 0, Math.PI / 2); painel.scale.set(1.2, 1, 1);
        add(concha, new THREE.TorusGeometry(0.03, 0.0022, 6, 36), mFoneCinza, s * 0.0445, 0, 0, 0, Math.PI / 2, 0).scale.set(1, 1.2, 1); // aro do painel
      });
    }

    // ----- a luz do headset "respira" (e acende forte no poder) -----
    let brilhoFone = 0, baseLed = null;
    const luzFone = t => {
      mPainel.emissiveIntensity = 0.45 + Math.sin(t * 2.2) * 0.12 + brilhoFone * 2.2;
      if (mLed.userData.corLin) { if (!baseLed) baseLed = mLed.color.clone(); mLed.color.copy(baseLed).multiplyScalar(1 + brilhoFone * 2.5); }
    };

    return {
      malha: cabeca, olhos: olhosG, sobr, fone, boca, baixo, abrirBoca, luzFone, mPele, mRosto, mPeleEsc, sup, BY, zB,
      sobrancelhas(v) { sobr.forEach((sg, i) => { sg.position.y = 0.005 * v; sg.rotation.z = (i ? -1 : 1) * Math.min(0, v) * 0.12; }); }, // v > 0: sobem (espanto); v < 0: descem para o meio (raiva)
      brilho(v, t) { brilhoFone = Math.max(0, v); luzFone(t === undefined ? A.agora() : t); }
    };
  }

  // ---------- o Gato no corpo novo (o mesmo dos outros personagens): roupa, maos, dedos e passos de verdade, com a cabeca dele ----------
  const PELE = { id: 'peleGato', cor: 0xc99272, olho: CORES.olho, cabelo: 0x33221a }, ROUPA = { id: 'gato', nome: 'O Gato', cor: CORES.camisa, calca: 0x46597a, peca: 'camisa' };
  const AJ = { esc: 0.93, y: 0.010, z: -0.016 }; // tamanho e lugar da cabeca em cima do pescoco (no osso da cabeca)
  function criar(b, opts) {
    const P = J.pessoa, bx = Object.assign({}, b, { skin: 'skin0', pele: 'pele0', roupa: 'roupa0', chapeu: 'chapeu0', extra: 'extra1', cabelo: 'cab0', tinta: 'tinta0', olho: 'olho0', forma: null, peleObj: PELE, roupaObj: ROUPA, semCabeca: true, crianca: false });
    const bn = P.criar(bx, Object.assign({}, opts, { monstro: false })), cb = new THREE.Group(); cb.position.set(0, AJ.y, AJ.z); cb.scale.setScalar(AJ.esc); bn.cab.add(cb);
    const H = cabeca(cb); J.corrigirCores(cb); cb.traverse(q => { if (q.isMesh) q.userData.hdPersonagem = true; });
    bn.olhos.push(...H.olhos); // (piscam e olham com a animacao do corpo)
    const animar0 = bn.animar, medo0 = bn.medo; let vMedo = 0;
    bn.animar = (fase, mov, ag, op) => { animar0(fase, mov, ag, op); H.luzFone(op && op.t !== undefined ? op.t : J.anat.agora()); };
    bn.boca = v => H.abrirBoca(v); bn.medo = v => { vMedo = v; medo0(v); H.sobrancelhas(v * 1.1); };
    bn.gato = H; bn.cabecaGato = cb; bn.esq = null;
    // ossos com os nomes que a cena do poder usa (flutuar, abrir bracos e pernas, gritar, a luz do headset acender)
    bn.ossos = { corpo: bn.corpo, tronco: bn.tronco, peito: bn.tronco, cabeca: cb, bracos: bn.bracos.map(q => ({ om: q.ombro, cot: q.cot })), pernas: bn.pernas.map(q => ({ q: q.quadril, joelho: q.joelho })), abrirBoca: H.abrirBoca, sobrancelhas: H.sobrancelhas, brilho: H.brilho,
      // flutuando: maos abertas viradas para a frente, dedos esticados (tremem no grito) e a ponta dos pes caida
      pose(k, grito, T) {
        bn.bracos.forEach((q, i) => { const s = i ? 1 : -1, tr = 0.05 * grito * Math.sin(T * 41 + i * 2); q.pulso.rotation.set(0, -s * 0.9 * k, 0); q.mao.rotation.set(-0.12 * k + tr, 0, s * 0.10 * k); const M = bn.pele.maos[i]; for (let d = 0; d < 4; d++) { const m = 0.32 - 0.30 * k + 0.16 * grito + 0.05 * grito * Math.sin(T * 37 + d * 1.7 + i); M.dedo(d, m * 0.7, m * 1.1, m * 0.8, 0.8 + 1.2 * k); } M.polegar(0.10 - 0.16 * k, 0.14 * (1 - k), 0.12 * (1 - k), [0, 0.25 * k]); });
        bn.pernas.forEach((q, i) => { q.tornoz.rotation.set(0.62 * k + 0.05 * Math.sin(T * 1.7 + i) * k, 0, 0); });
        bn.porCabeca();
      } };
    if (opts && opts.monstro) disfarce(bn, H, cb);
    bn.animar(0, 0, false, { t: 0 }); return bn;
  }

  // o disfarce se desfazendo (temporada 2): a criatura copiou o Gato. k 0 = igual a ele, 1 = o queixo cai no peito, agulhas no lugar dos dentes, olhos pretos
  function disfarce(bn, H, cb) {
    const mD = new THREE.MeshStandardMaterial({ color: P0(0xcfc4a0), roughness: 0.28 }); mD.userData.lin = mD.userData.corLin = mD.userData.hdFeito = mD.userData.semRelevo = true;
    const fila = (pai, n, larg, comp, s) => { const g = new THREE.Group(); for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1, l = comp * (0.65 + 0.5 * Math.abs(Math.sin(i * 7.3 + s))), c = new THREE.Mesh(new THREE.ConeGeometry(0.0021, l, 6).translate(0, l / 2, 0), mD); c.position.set(u * larg, 0, 0.002 - 0.010 * u * u); c.rotation.set((s < 0 ? Math.PI : 0) + 0.10 * Math.sin(i * 3.1), 0, 0.16 * Math.sin(i * 5.7)); g.add(c); } pai.add(g); g.visible = false; return g; };
    const cima = fila(H.boca, 11, 0.027, 0.030, -1), baixo = fila(H.baixo, 10, 0.024, 0.026, 1); cima.position.y = -0.001; baixo.position.y = 0.002;
    const olhos = H.olhos.map(o => { const L = []; o.grupo.traverse(q => { if (q.isMesh && q.material && q.material !== H.mPele && !q.userData.palpebra) { if (o.globo && q !== o.globo && q.parent !== o.globo) return; q.material = q.material.clone(); L.push([q.material, q.material.color.clone()]); } }); return L; }), pele = [H.mRosto, H.mPele, H.mPeleEsc].map(m => [m, m.color.clone()]), morta = new THREE.Color(0.42, 0.44, 0.47);
    bn.monstro = k => {
      const q = Math.max(0, Math.min(1, k)), a = Math.min(1, q * 1.5), e = AJ.esc; H.abrirBoca(q * 2.7, 2.7); H.sobrancelhas(-0.2 - 1.1 * a); if (q < 0.02) H.sobrancelhas(0);
      cima.visible = baixo.visible = q > 0.12; const h = Math.max(0.05, Math.min(1, (q - 0.1) * 2.2)); cima.scale.set(1, h, 1); baixo.scale.set(1, h, 1);
      olhos.forEach(L => L.forEach(([m, c]) => m.color.copy(c).multiplyScalar(1 - 0.985 * a))); pele.forEach(([m, c]) => m.color.copy(c).multiply(morta.clone().lerp(BRANCO, 1 - 0.85 * a)));
      cb.scale.set(e * (1 - 0.07 * q), e * (1 + 0.17 * q), e * (1 + 0.05 * q)); cb.position.y = AJ.y + 0.02 * q; if (q > 0.05) { bn.cab.rotation.y += (Math.random() - 0.5) * 0.22 * q; bn.cab.rotation.z += (Math.random() - 0.5) * 0.26 * q; }
    };
  }
  const BRANCO = new THREE.Color(1, 1, 1), P0 = h => new THREE.Color(h).convertSRGBToLinear();

  return { CORES, PELE, ROUPA, AJ, cabeca, criar };
})();
