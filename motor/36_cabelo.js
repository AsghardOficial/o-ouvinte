// cabelo.js — o cabelo molhado da criatura: poucas mechas compridas, presas no couro, que escorrem pelo cranio e balancam com peso de verdade.
// Cada mecha e uma corrente de pontos (fisica no processador, bem barata); os fios de cada mecha sao desenhados pela placa de video em volta dela.
window.J = window.J || {};
J.cabelo = (() => {
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), PI = Math.PI, lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const NP = 12, NA = 48, NE = 30, C0 = [0, 0.07, 0.005]; // pontos por mecha; tabela do cranio (azimute x altura); o meio da cabeca
  // [azimute (0 = testa, + = lado D), altura em graus, comprimento, largura do tufo, fios]
  const MECHAS = [[-36, 49, 0.50, 0.019, 12], [-12, 58, 0.36, 0.011, 5], [12, 51, 0.57, 0.017, 9], [40, 56, 0.42, 0.021, 11], [-66, 56, 0.50, 0.024, 12], [68, 52, 0.54, 0.022, 11], [-104, 52, 0.58, 0.026, 12], [106, 48, 0.52, 0.026, 12],
    [-140, 52, 0.62, 0.030, 13], [142, 50, 0.60, 0.030, 13], [178, 46, 0.64, 0.032, 14], [-158, 20, 0.56, 0.028, 12], [160, 16, 0.58, 0.028, 12], [-128, 14, 0.50, 0.022, 9], [130, 10, 0.46, 0.022, 9], [-20, 80, 0.46, 0.014, 6], [60, 76, 0.42, 0.016, 7], [-176, 0, 0.44, 0.024, 9]];
  const PENTE = V(-0.012, 0.99, -0.42).normalize(); // de onde o cabelo sai penteado (o redemoinho, atras do topo)

  // raio da pele em cada direcao da cabeca, medido na propria malha (testa, macas do rosto e orelhas contam: o cabelo nao atravessa)
  function tabela(D) {
    if (D.cranio) return D.cranio; const g = D.geo, H = D.info, P = g.attributes.position.array, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, da = new Set(), T = new Float32Array(NA * NE); let cab = null;
    H.ossos.forEach(([n, x, y, z], i) => { if (n === 'cabeca') cab = [x, y, z]; if (n === 'cabeca' || n === 'mandibula' || /^or1/.test(n)) da.add(i); });
    for (let i = 0, n = P.length / 3; i < n; i++) {
      let w = 0; for (let k = 0; k < 4; k++) if (da.has(si[i * 4 + k])) w += sw[i * 4 + k]; if (w < 128) continue; const x = P[i * 3] - cab[0] - C0[0], y = P[i * 3 + 1] - cab[1] - C0[1], z = P[i * 3 + 2] - cab[2] - C0[2], r = Math.hypot(x, y, z); if (r < 0.03) continue;
      const a = (Math.atan2(x, z) / (2 * PI) + 0.5) * NA, e = (Math.asin(y / r) / PI + 0.5) * (NE - 1), ia = Math.floor(a) % NA, ie = Math.round(e), q = ie * NA + ia; if (r > T[q]) T[q] = r;
    }
    for (let v = 0; v < 3; v++) for (let e = 0; e < NE; e++) for (let a = 0; a < NA; a++) { const q = e * NA + a; if (T[q] > 0) continue; let s = 0, n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = e + j; if (f < 0 || f >= NE) continue; const o = T[f * NA + (a + i + NA) % NA]; if (o > 0) { s += o; n++; } } if (n) T[q] = s / n; }
    for (let i = 0; i < T.length; i++) if (!T[i]) T[i] = 0.10; return (D.cranio = T);
  }
  const raio = (T, x, y, z, r) => { const a = (Math.atan2(x, z) / (2 * PI) + 0.5) * NA - 0.5, e = (Math.asin(lim(y / r, -1, 1)) / PI + 0.5) * (NE - 1), a0 = Math.floor(a), e0 = Math.min(NE - 2, Math.floor(e)), fa = a - a0, fe = e - e0, i = (a0 + NA) % NA, j = (a0 + 1) % NA, l = e0 * NA; return (T[l + i] * (1 - fa) + T[l + j] * fa) * (1 - fe) + (T[l + NA + i] * (1 - fa) + T[l + NA + j] * fa) * fe; };

  // ---------- os fios (uma malha so) ----------
  let geoFios = null, mat = null; const LV2 = !!J.leve; // (Modo desempenho: o balanco do cabelo com um terco das contas)
  function geometria() {
    if (geoFios) return geoFios; const rnd = J.rng ? J.rng(31) : Math.random, pos = [], A = [], B = [], ind = [], LV = !!J.leve, NR = LV ? 7 : 14, NL = LV ? 2 : 3; let b = 0; // (Modo desempenho: metade dos fios, mais grossos, em fitas)
    MECHAS.forEach(([, , , larg, n], g) => {
      for (let f = 0; f < n; f++) {
        const lado = ((f + 0.5) / n * 2 - 1 + (rnd() - 0.5) * 0.7) * larg, fase = rnd() * 6.283, cmp = 0.55 + 0.45 * Math.pow(rnd(), 0.6), gr = (0.00055 + 0.00075 * rnd()) * (f % 4 === 1 ? 2.1 : 1) * (LV ? 1.7 : 1), ponta = (rnd() - 0.5) * 0.050; if (LV && f % 2) continue;
        for (let r = 0; r < NR; r++) { const t = r / (NR - 1); for (let l = 0; l < NL; l++) { pos.push(0, 1.5, 0); A.push(g, t * cmp, l / NL * 2 * PI + fase, gr * (1 - 0.86 * Math.pow(t, 2.2))); B.push(lado, fase, ponta, t); } }
        for (let r = 0; r < NR - 1; r++) for (let l = 0; l < (LV ? 1 : NL); l++) { const p = b + r * NL + l, q = b + r * NL + (l + 1) % NL; ind.push(p, q, q + NL, p, q + NL, p + NL); } b += NR * NL;
      }
    });
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('fioA', new THREE.Float32BufferAttribute(A, 4)); G.setAttribute('fioB', new THREE.Float32BufferAttribute(B, 4)); G.setIndex(ind);
    G.boundingSphere = new THREE.Sphere(V(0, 1.6, 0.3), 2.7); G.boundingBox = new THREE.Box3(V(-1.6, -0.4, -1.4), V(1.6, 3.2, 2.2)); return (geoFios = G);
  }
  function material(U) {
    const m = new THREE.MeshStandardMaterial({ color: 0x0b0908, roughness: 0.40, metalness: 0, side: THREE.DoubleSide }), NG = MECHAS.length;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
        uniform vec3 uMecha[ ${NG * NP} ]; uniform vec3 uMeio; attribute vec4 fioA; attribute vec4 fioB; varying float vLonge; vec3 fioP, fioN;
        vec3 noM( float g, float i ) { return uMecha[ int( g * ${NP}.0 + clamp( i, 0.0, ${NP - 1}.0 ) + 0.5 ) ]; }
        void fio() {
          float u = fioA.y * ${NP - 1}.0, i = min( floor( u ), ${NP - 2}.0 ), f = u - i, g = fioA.x, t = fioB.w; vec3 a = noM( g, i - 1.0 ), b = noM( g, i ), c = noM( g, i + 1.0 ), d = noM( g, i + 2.0 );
          vec3 p = 0.5 * ( 2.0 * b + ( c - a ) * f + ( 2.0 * a - 5.0 * b + 4.0 * c - d ) * f * f + ( 3.0 * b - a - 3.0 * c + d ) * f * f * f );
          vec3 T = normalize( ( c - a ) + 2.0 * ( 2.0 * a - 5.0 * b + 4.0 * c - d ) * f + 3.0 * ( 3.0 * b - a - 3.0 * c + d ) * f * f + vec3( 0.0, -1e-5, 0.0 ) );
          vec3 fora = p - uMeio; fora = normalize( fora + vec3( 1e-4, 0.0, 1e-4 ) ); vec3 A = cross( T, fora ); A = normalize( A + vec3( 1e-5, 0.0, 0.0 ) ); vec3 B = cross( A, T );
          float jun = smoothstep( 0.04, 0.55, t ), sg = sin( fioB.y * 2.0 ); p += A * ( fioB.x * mix( 1.0, 0.30, jun ) + fioB.z * t * t * t + ( 0.0095 * sin( t * ( 5.0 + 2.5 * sg ) + fioB.y ) + 0.0030 * sin( t * 17.0 + fioB.y * 3.0 ) ) * jun ) + B * ( 0.0010 + 0.0085 * jun * ( 0.5 + 0.5 * sin( fioB.y * 3.0 + t * 5.0 ) ) );
          float ds = length( ( modelViewMatrix * vec4( p, 1.0 ) ).xyz ), r = max( fioA.w, ds * 0.00036 * ( 1.0 - 0.7 * t ) ); vLonge = smoothstep( 0.7, 2.4, ds ); float cs = cos( fioA.z ), sn = sin( fioA.z ); fioP = p + ( A * cs * 1.5 + B * sn * 0.8 ) * r; fioN = normalize( A * cs * 0.55 + B * sn );
        }`).replace('#include <beginnormal_vertex>', 'fio(); vec3 objectNormal = fioN;').replace('#include <begin_vertex>', 'vec3 transformed = fioP;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLonge;').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, 0.82, vLonge );')
        .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.specularColor = vec3( 0.13, 0.12, 0.11 ) * mix( 1.0, 0.20, vLonge );')
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n{ float mF = max( reflectedLight.directSpecular.r, max( reflectedLight.directSpecular.g, reflectedLight.directSpecular.b ) ); reflectedLight.directSpecular /= 1.0 + mix( 3.5, 9.0, vLonge ) * mF; }'); // (o brilho tem teto: contra a lua ele ficava de cabelo branco)
      // molhado: brilha mais que pele (de longe o fio e mais fino que um ponto da tela: o brilho virava pisca-pisca)
    };
    m.defines.GENTE = 'mix( 1.5, 0.5, smoothstep( 0.6, 4.0, lightDistance ) )'; m.customProgramCacheKey = () => 'cabelo5'; Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); m.color.convertSRGBToLinear(); return m;
  }

  // o: ossos do monstro (cabeca, pescoco, peito, grupo); D: dados da malha (para medir o cranio)
  function criar(o, D) {
    const T = tabela(D), NG = MECHAS.length, N = NG * NP, p = new Float32Array(N * 3), a = new Float32Array(N * 3), raiz = [], U = { uMecha: { value: [] }, uMeio: { value: V() } }, inv = new THREE.Matrix4(), ig = new THREE.Matrix4(), v = V(), w = V(), pc = V(), pp = V(), raizAnt = V(1e9);
    for (let i = 0; i < N; i++) U.uMecha.value.push(V());
    MECHAS.forEach(([az, el, L]) => { const A = az * PI / 180, E = el * PI / 180, d = V(Math.sin(A) * Math.cos(E), Math.sin(E), Math.cos(A) * Math.cos(E)), r = raio(T, d.x, d.y, d.z, 1) - 0.002, q = d.clone().multiplyScalar(r).add(V(...C0)), t = d.clone().sub(PENTE); t.addScaledVector(d, -t.dot(d)).normalize().multiplyScalar(0.98).addScaledVector(d, 0.02).normalize(); raiz.push({ q, t, s: L / (NP - 1) }); });
    const m = new THREE.Mesh(geometria(), mat = material(U)); m.frustumCulled = false; m.receiveShadow = true; m.userData.hdMonstro = true; m.userData.cabelo = true; o.grupo.add(m); let t0 = 0, vivo = false;

    function empurra(i, e) { // fora do cranio, do pescoco e do peito
      v.set(p[i], p[i + 1], p[i + 2]); w.copy(v).applyMatrix4(inv); const x = w.x - C0[0], y = w.y - C0[1], z = w.z - C0[2], r = Math.hypot(x, y, z); let bateu = false;
      if (r < 0.21 && r > 1e-4) { const R = raio(T, x, y, z, r) + 0.0035; if (r < R) { const k = R / r; w.set(C0[0] + x * k, C0[1] + y * k, C0[2] + z * k).applyMatrix4(o.cabeca.matrixWorld); v.copy(w); bateu = true; } }
      for (const [c, R] of [[pc, 0.066 * e], [pp, 0.150 * e]]) { const dx = v.x - c.x, dy = v.y - c.y, dz = v.z - c.z, d = Math.hypot(dx, dy, dz); if (d < R && d > 1e-4) { const k = R / d; v.set(c.x + dx * k, c.y + dy * k, c.z + dz * k); bateu = true; } }
      if (!bateu) return; const at = 0.55; a[i] += (v.x - a[i]) * at + 0; a[i + 1] += (v.y - a[i + 1]) * at; a[i + 2] += (v.z - a[i + 2]) * at; p[i] = v.x; p[i + 1] = v.y; p[i + 2] = v.z; // cabelo molhado gruda: perde quase toda a velocidade
    }
    const rA = new Float32Array(NG * 6), rN = new Float32Array(NG * 6); let hAnt = 1 / 60, soma = 0; // raizes (dois pontos por mecha): onde estavam e onde estao
    function raizes() { const M = o.cabeca.matrixWorld; for (let g = 0; g < NG; g++) { const R = raiz[g], j = g * 6; v.copy(R.q).applyMatrix4(M); rN[j] = v.x; rN[j + 1] = v.y; rN[j + 2] = v.z; v.copy(R.q).addScaledVector(R.t, R.s).applyMatrix4(M); rN[j + 3] = v.x; rN[j + 4] = v.y; rN[j + 5] = v.z; } }
    function presos(k) { for (let g = 0; g < NG; g++) for (let c = 0; c < 6; c++) { const i = g * NP * 3 + c, j = g * 6 + c; p[i] = a[i] = rA[j] + (rN[j] - rA[j]) * k; } }
    function passo(h, e, k) {
      const G = -9.8 * h * h, am = Math.pow(k || 0.978, h * 60) * lim(h / hAnt, 0.5, 2); hAnt = h;
      for (let g = 0; g < NG; g++) for (let n = 2; n < NP; n++) { const i = (g * NP + n) * 3; for (let c = 0; c < 3; c++) { const x = p[i + c]; p[i + c] = x + (x - a[i + c]) * am + (c === 1 ? G : 0); a[i + c] = x; } }
      for (let it = LV2 ? 1 : 0; it < 3; it++) for (let g = 0; g < NG; g++) {
        const s = raiz[g].s * e; for (let n = 2; n < NP; n++) { const i = (g * NP + n) * 3, j = i - 3, dx = p[i] - p[j], dy = p[i + 1] - p[j + 1], dz = p[i + 2] - p[j + 2], d = Math.hypot(dx, dy, dz) || 1e-6, f = (d - s) / d, wa = n === 2 ? 0 : 0.42, wb = 1 - wa; p[j] += dx * f * wa; p[j + 1] += dy * f * wa; p[j + 2] += dz * f * wa; p[i] -= dx * f * wb; p[i + 1] -= dy * f * wb; p[i + 2] -= dz * f * wb; }
        if (it !== 1) for (let n = 2; n < NP; n++) empurra((g * NP + n) * 3, e);
      }
    }
    function centros(e) { const c = o.cabeca.matrixWorld.elements, k = o.pescoco.matrixWorld.elements; inv.copy(o.cabeca.matrixWorld).invert(); pc.set(c[12] * 0.55 + k[12] * 0.45, c[13] * 0.55 + k[13] * 0.45, c[14] * 0.55 + k[14] * 0.45); pp.set(0, -0.07, -0.05).applyMatrix4(o.pescoco.matrixWorld); }
    function assenta(e) { // (apareceu, ou foi teleportado) o cabelo ja nasce caido no lugar
      raizes(); rA.set(rN); presos(1); for (let g = 0; g < NG; g++) { const s = raiz[g].s * e; for (let n = 2; n < NP; n++) { const i = (g * NP + n) * 3; p[i] = a[i] = p[i - 3] + (p[i - 3] - p[i - 6]) * 0.5; p[i + 1] = a[i + 1] = p[i - 2] - s * 0.8; p[i + 2] = a[i + 2] = p[i - 1] + (p[i - 1] - p[i - 4]) * 0.5; } } for (let k = 0; k < 26; k++) passo(1 / 60, e, 0.80);
    }
    return {
      malha: m,
      passo(dt0) { // uma vez por quadro, com os ossos ja no lugar
        const agora = performance.now() / 1000; let dt = dt0 !== undefined ? dt0 : soma > 0 ? Math.min(soma, 0.12) : lim(agora - t0, 0, 0.05); if (dt0 === undefined && dt < 0.003 && vivo) return; t0 = agora; soma = 0; const c = o.cabeca.matrixWorld.elements, e = o.grupo.scale.y || 1, lg = Math.hypot(c[12] - raizAnt.x, c[13] - raizAnt.y, c[14] - raizAnt.z); if (!isFinite(c[12])) return; centros(e);
        if (!vivo || lg > 0.9 * e) { assenta(e); vivo = true; } else { raizes(); const n = Math.max(1, Math.min(LV2 ? 3 : 7, Math.ceil(dt * (LV2 ? 26 : 60) - 0.2))), h = Math.min(dt / n, LV2 ? 1 / 26 : 1 / 50); for (let k = 1; k <= n; k++) { presos(k / n); passo(h, e); } rA.set(rN); }
        raizAnt.set(c[12], c[13], c[14]); ig.copy(o.grupo.matrixWorld).invert(); const L = U.uMecha.value; for (let i = 0; i < N; i++) L[i].set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).applyMatrix4(ig); U.uMeio.value.set(C0[0], C0[1], C0[2]).applyMatrix4(o.cabeca.matrixWorld).applyMatrix4(ig);
      },
      soma(dt) { soma += dt; }, // (o tempo do jogo: camera lenta e pausa valem para o cabelo tambem)
      desloca(dx, dz) { for (let i = 0; i < NG * 6; i += 3) { rA[i] += dx; rA[i + 2] += dz; } for (let i = 0; i < N; i++) { p[i * 3] += dx; a[i * 3] += dx; p[i * 3 + 2] += dz; a[i * 3 + 2] += dz; } raizAnt.x += dx; raizAnt.z += dz; },
      solta() { vivo = false; }
    };
  }
  return { criar, tabela, MECHAS };
})();
