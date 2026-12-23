// Temporada 2 — o lado de fora do shopping: estrada e estacionamento molhados (pocas com pingos), guard-rail, postes com
// fiacao, mata, carros largados, guarita com a cancela quebrada, totem, orelhao, letreiro com volume, marquise pingando, a
// porta acorrentada de perto e a tempestade (ceu, chuva e raios). Tudo so aparece quando da para ver a rua.
window.J = window.J || {};
J.T2 = J.T2 || {};
// o que o chao molhado, os vidros e as latas refletem: nuvens escuras em cima, a faixa clara do horizonte e a silhueta da mata
J.T2.ceuTempestade = function () {
  if (J.T2._ceuT) return J.T2._ceuT; const R = J.rng(2207), N = 128, faces = [0, 1, 2, 3, 4, 5].map(i => { const c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
    if (i === 2) { g.fillStyle = '#141d2b'; g.fillRect(0, 0, N, N); for (let k = 0; k < 34; k++) { const x = R() * N, y = R() * N, r = 10 + R() * 34, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, R() < 0.5 ? 'rgba(46,62,86,.40)' : 'rgba(6,9,15,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(0, 0, N, N); } return c; }
    if (i === 3) { g.fillStyle = '#060708'; g.fillRect(0, 0, N, N); return c; }
    const q = g.createLinearGradient(0, 0, 0, N); q.addColorStop(0, '#141d2b'); q.addColorStop(0.24, '#1d2a3c'); q.addColorStop(0.40, '#3a5070'); q.addColorStop(0.50, '#4c6484'); q.addColorStop(0.505, '#07090b'); q.addColorStop(1, '#050607'); g.fillStyle = q; g.fillRect(0, 0, N, N);
    for (let k = 0; k < 16; k++) { const x = R() * N, y = R() * N * 0.42, w = 16 + R() * 46, h = 3 + R() * 7, e = g.createRadialGradient(0, 0, 0, 0, 0, 1); e.addColorStop(0, R() < 0.6 ? 'rgba(8,12,20,.50)' : 'rgba(86,108,140,.22)'); e.addColorStop(1, 'rgba(0,0,0,0)'); g.save(); g.translate(x, y); g.scale(w, h); g.fillStyle = e; g.fillRect(-1, -1, 2, 2); g.restore(); }
    g.fillStyle = '#05080a'; for (let x = 0; x < N;) { const w = 3 + R() * 8, h = 5 + R() * 11; g.beginPath(); if (R() < 0.5) { g.moveTo(x, N * 0.51); g.lineTo(x + w / 2, N * 0.51 - h); g.lineTo(x + w, N * 0.51); } else g.ellipse(x + w / 2, N * 0.51, w * 0.7, h * 0.75, 0, 0, 6.3); g.fill(); x += w * 0.72; } return c; });
  const t = new THREE.CubeTexture(faces); t.encoding = THREE.sRGBEncoding; t.needsUpdate = true; return (J.T2._ceuT = t);
};
J.T2.criarFora = function (o) {
  const { cena, grupo, add, GE, MT, MV, colisor, quadro, kit, MOV, BAIXA, ZS, XO, ZN } = o;
  const T2 = J.T2, E = J.ext, TX = T2.tex, LEVE = BAIXA || (J.mobile && !J.celForte), CEL = !!J.mobile, RF = J.rng(4141), V = (x, y, z) => new THREE.Vector3(x, y, z);
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)), sv = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const M = q => new THREE.MeshStandardMaterial(Object.assign({ roughness: 0.9 }, q)), pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const env = J.T2.ceuTempestade(), ZR0 = 52, ZR1 = 60, uT = { value: 0 };
  const g = new THREE.Group(), gL = new THREE.Group(); g.name = 'fora'; gL.name = 'foraLonge'; g.userData.dinamico = gL.userData.dinamico = true; grupo.add(g, gL); // gL: estrada, mata e carros (de dentro do shopping a neblina ja cobre)
  const L = E.Lotes(gL), Lp = E.Lotes(g), brilham = []; // brilham: [material, reflexo normal] — o clarao do raio acende o reflexo deles

  // ==================== CHAO MOLHADO ====================
  // manchas no mundo: onde junta agua vira espelho (com os aneis dos pingos); em volta, asfalto escuro e lustroso. As faixas
  // pintadas saem na conta (nitidas de qualquer distancia) e gastas.
  const POCAS = [[-8.2, 45.2, 1.9], [-15.6, 52.6, 2.3], [-36.5, 55.0, 2.6], [1.6, 36.9, 1.3], [-24.0, 56.6, 2.4], [6.8, 40.6, 1.9]];
  const pocasG = POCAS.map(p => `poF = max( poF, 1.0 - smoothstep( ${(p[2] * 0.45).toFixed(2)}, ${p[2].toFixed(2)}, distance( pw, vec2( ${p[0].toFixed(2)}, ${p[1].toFixed(2)} ) ) + ( nB.r - 0.5 ) * 1.1 ) );`).join('\n');
  function molhar(m, tipo) {
    m.onBeforeCompile = sh => {
      sh.uniforms.tRu = { value: J.carro.T.ruido() }; sh.uniforms.uTm = uT;
      sh.vertexShader = 'varying vec3 vPm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
      const troca = (a, b) => { if (sh.fragmentShader.indexOf(a) < 0) console.warn('chao molhado: ' + a); sh.fragmentShader = sh.fragmentShader.replace(a, b); };
      sh.fragmentShader = `uniform sampler2D tRu; uniform float uTm; varying vec3 vPm; float poca, umido;
        #define FAIXA( d, w, a ) ( 1.0 - smoothstep( (w) - (a), (w) + (a), abs( d ) ) )
        #define ENTRE( x, p, q, a ) ( smoothstep( (p) - (a), (p) + (a), x ) * ( 1.0 - smoothstep( (q) - (a), (q) + (a), x ) ) )
        vec2 anel( vec2 p ){ vec2 c = floor( p ), f = p - c - 0.5; float h = fract( sin( dot( c, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 ), h2 = fract( h * 57.31 ), h3 = fract( h * 113.71 ), t = fract( uTm * ( 0.75 + 0.5 * h3 ) + h * 7.0 ); vec2 d = f - ( vec2( h, h2 ) - 0.5 ) * 0.36; float l = length( d ) + 1e-4, q = l - t * 0.34; return d / l * sin( q * 62.0 ) * exp( -abs( q ) * 24.0 ) * ( 1.0 - t ) * smoothstep( 0.0, 0.08, t ) * step( l, 0.36 ); }\n` + sh.fragmentShader;
      troca('#include <map_fragment>', `#include <map_fragment>
        vec2 pw = vPm.xz; vec4 nA = texture2D( tRu, pw * 0.021 ), nB = texture2D( tRu, pw * 0.083 + 0.37 ), nC = texture2D( tRu, pw * 0.41 + 0.11 );
        float nP = nA.r * 0.50 + nB.g * 0.34 + nC.b * 0.16, poF = 0.0; ${pocasG}
        nP += poF * 0.34 + 0.05 * ( FAIXA( vPm.z - 52.1, 0.5, 0.4 ) + FAIXA( vPm.z - 59.7, 0.5, 0.4 ) );
        poca = smoothstep( 0.612, 0.650, nP ); umido = smoothstep( 0.36, 0.60, nP );
        ${tipo === 'laje' ? `vec2 jt = abs( fract( pw / 1.25 + 0.5 ) - 0.5 ) * 1.25; float jw = fwidth( pw.x ) + fwidth( pw.y ); float junta = 1.0 - smoothstep( 0.008, 0.016 + jw, min( jt.x, jt.y ) ); diffuseColor.rgb *= 1.0 - 0.62 * junta; float beirada = FAIXA( vPm.z - 36.42, 0.09, 0.02 ) * step( mod( vPm.x, 1.8 ), 0.9 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.36, 0.25, 0.035 ), beirada * smoothstep( 0.30, 0.62, nB.g * 0.6 + nC.b * 0.4 ) );` : `
        float ax = fwidth( vPm.x ) * 0.8 + 0.003, az = fwidth( vPm.z ) * 0.8 + 0.003, ti = 0.0, am = 0.0;
        if ( vPm.z > 52.0 ) {
          ti = max( FAIXA( vPm.z - 52.55, 0.06, az ) * ( 1.0 - ENTRE( vPm.x, -25.0, -9.5, ax ) ), FAIXA( vPm.z - 59.45, 0.06, az ) );
          am = max( FAIXA( vPm.z - 55.88, 0.055, az ), FAIXA( vPm.z - 56.12, 0.055, az ) * ENTRE( mod( vPm.x, 7.0 ), 0.5, 4.0, ax ) ); ti = max( ti, am );
        } else {
          float lx = mod( vPm.x + 1.3, 2.6 ) - 1.3, mx = abs( vPm.x );
          ti = ( ENTRE( vPm.z, 36.9, 41.6, az ) * step( 6.3, mx ) + ENTRE( vPm.z, 44.4, 49.1, az ) * step( 3.8, mx ) ) * FAIXA( lx, 0.05, ax ) * step( mx, 27.2 );
          ti = max( ti, FAIXA( vPm.z - 43.0, 0.05, az ) * 0.0 + ENTRE( vPm.x, -2.1, 2.1, ax ) * ENTRE( vPm.z, 36.9, 44.0, az ) * ENTRE( mod( vPm.z, 1.0 ), 0.02, 0.50, az ) );
        }
        ti *= smoothstep( 0.30, 0.66, nB.g * 0.55 + nC.b * 0.45 ) * 0.78; diffuseColor.rgb = mix( diffuseColor.rgb, mix( vec3( 0.42, 0.41, 0.37 ), vec3( 0.46, 0.30, 0.03 ), am ), ti );`}
        diffuseColor.rgb *= mix( 0.86, 0.46, umido ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.009, 0.011, 0.013 ), poca * 0.78 );`);
      troca('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( clamp( roughnessFactor * mix( 0.78, 0.36, umido ), 0.05, 1.0 ), 0.045, poca );');
      troca('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float dCam = length( vViewPosition ); vec2 rp = vec2( 0.0 ); ${LEVE ? '' : 'if ( dCam < 15.0 ) rp = ( anel( pw * 2.7 ) + anel( pw * 4.3 + 17.3 ) * 0.7 ) * ( 1.0 - smoothstep( 6.0, 15.0, dCam ) );'}
        normal = normalize( mix( normal, normalize( vNormal ), max( poca * 0.95, umido * 0.35 ) ) + ( viewMatrix * vec4( rp.x, 0.0, rp.y, 0.0 ) ).xyz * ( 0.05 * umido + 0.30 * poca ) ); }`);
      troca('#include <lights_fragment_maps>', `#include <lights_fragment_maps>
        #if defined( RE_IndirectSpecular ) && defined( USE_ENVMAP )
        { vec3 rw = inverseTransformDirection( reflect( -geometry.viewDir, geometry.normal ), viewMatrix ); if ( rw.z < -0.001 ) { float tq = ( 31.2 - vPm.z ) / rw.z; vec3 hq = vPm + rw * tq; radiance *= 1.0 - 0.80 * ENTRE( hq.x, -26.0, 26.0, 0.5 ) * ( 1.0 - smoothstep( 25.4, 26.6, hq.y ) ); } } // (o predio tapa o ceu no reflexo)
        #endif`);
    };
    m.customProgramCacheKey = () => 'molhado3' + tipo + (LEVE ? 'l' : ''); return m;
  }
  const mAsf = molhar(M({ map: E.tex.asfalto(), color: new THREE.Color(1.55, 1.55, 1.55), roughness: 0.95, envMap: env, envMapIntensity: 0.9 }), 'asf'), mLaje = molhar(M({ map: J.tex.concreto(), color: 0x8f8b83, roughness: 0.9, envMap: env, envMapIntensity: 0.7 }), 'laje'); brilham.push([mAsf, 0.9], [mLaje, 0.7]);
  const piso = (pai, x0, z0, x1, z1, y, mat, tile) => { const q = GE.chao(x0, z0, x1, z1, y); const p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / tile, p.getZ(i) / tile); const me = new THREE.Mesh(q, mat); me.receiveShadow = true; pai.add(me); return me; };
  piso(g, -30.4, 36.5, 30.4, ZR0, -0.012, mAsf, 3.4); piso(gL, -170, ZR0, 150, ZR1, -0.014, mAsf, 3.4); piso(g, -XO - 4.4, ZS, XO + 4.4, 36.5, -0.006, mLaje, 2.5);
  // atras e dos lados do predio (quase nunca aparece): simples
  add(GE.chao(-XO - 4, ZN, -XO - 0.2, ZS, -0.03), MT.asfalto, { tile: 6 }); add(GE.chao(XO + 0.2, ZN, XO + 4, ZS, -0.03), MT.asfalto, { tile: 6 });

  // terra e mato: escuro e enlameado na beira da estrada
  const grama = M({ map: E.memo('gramaT2', () => J.hd.marcar(J.textura(256, 256, (c, w, h) => { c.fillStyle = '#1c2a16'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { c.fillStyle = `rgba(${40 + RF() * 40},${70 + RF() * 50},${30 + RF() * 20},.5)`; c.fillRect(RF() * w, RF() * h, 1, 3 + RF() * 4); } J.tex.manchas(c, w, h, 20, 'rgba(40,30,16,.35)', 26); }), 'grama')), roughness: 0.95 });
  const rq = (x, z) => 0.5 + 0.5 * Math.sin(x * 0.31 + Math.sin(z * 0.23) * 2) * Math.cos(z * 0.27 + x * 0.11), corT = (x, z) => { const b = Math.min(Math.abs(z - ZR0), Math.abs(z - ZR1)), l = 1 - sv(0.4, 3.2, b + (rq(x * 3, z * 3) - 0.5) * 1.6), v = 0.50 + rq(x, z) * 0.22; return [v * (1 - l * 0.25), v * (1 - l * 0.52), v * (1 - l * 0.60)]; };
  [[-130, -10, -30.4, ZR0], [30.4, 0, 110, ZR0], [-130, ZR1, 112, 104], [-30.4, -60, 30.4, ZN - 0.2]].forEach(([a, b, c, d]) => { E.chao(gL, a, b, c, d, corT, grama).position.y = -0.03; });

  // ==================== ESTRADA: guard-rail, postes de concreto com fios, meio-fio ====================
  const mConc = M({ map: J.tex.concreto(), color: 0x7d7a72, roughness: 0.75 }), mZinco = M({ map: TX.aco(), color: 0x9a9a96, roughness: 0.42, metalness: 0.75, envMap: env, envMapIntensity: 0.8 }), mFerro = M({ color: 0x3a3632, roughness: 0.55, metalness: 0.6, envMap: env, envMapIntensity: 0.5 }), mPreto = M({ color: 0x0c0c0d, roughness: 0.6 });
  brilham.push([mZinco, 0.8], [mFerro, 0.5]);
  { // lamina em W, amassada onde o carro bateu
    const pf = [[0.42, 0.045], [0.46, 0.045], [0.50, -0.04], [0.545, -0.04], [0.585, 0.045], [0.615, 0.045], [0.655, -0.04], [0.70, -0.04], [0.74, 0.045], [0.78, 0.045]], am = x => Math.exp(-Math.pow((x + 50.9) / 1.9, 2)), pos = [], uv = [], ix = []; let n = 0;
    for (let x = -126; x <= 86; x += Math.abs(x + 51) < 7 ? 0.5 : 4) { const a = am(x); pf.forEach(([y, z], k) => { pos.push(x, y - a * 0.20 + a * Math.sin(k * 2 + x * 3) * 0.02, ZR1 + 0.45 + z * (1 - a * 0.5) + a * 0.62); uv.push(x / 2, y * 1.4); }); if (n) for (let k = 0; k < pf.length - 1; k++) { const p = (n - 1) * pf.length + k, q = n * pf.length + k; ix.push(p, q, p + 1, q, q + 1, p + 1); } n++; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); const mW = mZinco.clone(); mW.side = THREE.DoubleSide; brilham.push([mW, 0.8]); const me = new THREE.Mesh(q, mW); me.receiveShadow = true; gL.add(me);
    const olho = pronto(new THREE.MeshBasicMaterial({ color: new THREE.Color(0.10, 0.012, 0.006) })); for (let x = -126; x <= 86; x += 4) { const a = am(x); if (a > 0.6) continue; L.caixa(mConc, 0.13, 0.86, 0.13, x, 0.38, ZR1 + 0.58 + a * 0.6, null, 0, 1.5); if (x % 12 === 2) L.caixa(olho, 0.05, 0.09, 0.012, x, 0.60, ZR1 + 0.395, null, 0, 1); }
  }
  colisor(-30, ZR1 + 0.2, 30, ZR1 + 0.7, 0, 3); colisor(-31, ZS, -29.5, ZR1, 0, 3); colisor(29.5, ZS, 31, ZR1, 0, 3);
  const vidroLamp = {}; // luminarias que acendem de verdade: 'estrada' (x -45) e 'patio' (x 14)
  { // postes de concreto, cruzetas e os fios com barriga
    const xs = [-129, -101, -73, -45, -17, 11, 39, 67], pz = ZR1 + 1.35, fios = [], H = 9.2;
    xs.forEach((x, i) => {
      L.add(mConc, E.uvMetro(new THREE.CylinderGeometry(0.11, 0.20, H, 10), 1.4), x, H / 2, pz, 0); L.caixa(mConc, 0.11, 0.13, 2.1, x, H - 0.45, pz, null, 0, 1.4); [-0.92, -0.30, 0.92].forEach(d => L.add(mPreto, new THREE.CylinderGeometry(0.035, 0.05, 0.15, 7), x, H - 0.30, pz + d, 0));
      if (i % 3 === 0) { L.add(mFerro, new THREE.CylinderGeometry(0.27, 0.27, 0.82, 14), x + 0.42, H - 1.55, pz, 0); [-0.13, 0.13].forEach(d => L.add(mPreto, new THREE.CylinderGeometry(0.03, 0.04, 0.2, 6), x + 0.42, H - 1.05, pz + d, 0)); } // transformador
      if (i % 2 === 1 || i === 4) { const a = V(x, H - 1.55, pz - 0.1), b = V(x, H - 1.18, pz - 1.75); L.barra(mFerro, new THREE.CylinderGeometry(0.032, 0.032, a.distanceTo(b), 7), a, b); L.add(mFerro, new THREE.SphereGeometry(0.2, 14, 8, 0, 6.2832, 0, 1.75).scale(0.75, 0.55, 1.75), x, H - 1.20, pz - 1.95, 0); }
      const y = H - 0.22; fios.push([[y, pz - 0.92], [y, pz - 0.30], [y, pz + 0.92], [H - 2.35, pz + 0.12], [H - 2.75, pz + 0.12]].map(q => V(x, q[0], q[1])));
    });
    const pts = [], sag = [0.85, 0.95, 0.80, 0.70, 0.62]; for (let i = 0; i < xs.length - 1; i++) for (let k = 0; k < 5; k++) { const a = fios[i][k], b = fios[i + 1][k], s = sag[k] * (0.85 + RF() * 0.35), N = 14; for (let j = 0; j < N; j++) [j / N, (j + 1) / N].forEach(t => pts.push(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - Math.sin(t * Math.PI) * s, a.z + (b.z - a.z) * t)); }
    { const a = fios[2][2]; for (let j = 0; j < 12; j++) [j / 12, (j + 1) / 12].forEach(t => pts.push(a.x + 0.2 + Math.sin(t * 2.4) * 1.1, a.y - t * 6.4, a.z + 0.15 * t)); } // um fio arrebentado pendurado
    const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); gL.add(new THREE.LineSegments(gf, pronto(new THREE.LineBasicMaterial({ color: new THREE.Color(0.0015, 0.0018, 0.0022) }))));
  }
  const postePatio = (x, z, sx) => { // poste de ferro do estacionamento: base, haste, braco em curva e luminaria
    Lp.caixa(mConc, 0.62, 0.5, 0.62, x, 0.25, z, null, 0, 1.2); Lp.add(mFerro, E.uvMetro(new THREE.CylinderGeometry(0.055, 0.10, 7.4, 12), 1), x, 4.1, z, 0); let a = V(x, 7.75, z); for (let k = 1; k <= 5; k++) { const t = k / 5, b = V(x, 7.75 + Math.sin(t * 1.35) * 0.42, z + sx * t * 1.55); Lp.barra(mFerro, new THREE.CylinderGeometry(0.034, 0.036, a.distanceTo(b) * 1.03, 8), a, b); a = b; }
    Lp.add(mFerro, new THREE.SphereGeometry(0.2, 14, 8, 0, 6.2832, 0, 1.75).scale(0.75, 0.55, 1.75), x, 8.02, z + sx * 1.75, 0); colisor(x - 0.31, z - 0.31, x + 0.31, z + 0.31, 0, 8);
  };
  postePatio(14, 51.2, -1); postePatio(-26.2, 50.6, -1); postePatio(27.6, 43.2, -1);
  [['patio', 14, 7.99, 49.45], ['estrada', -45, 7.97, ZR1 - 0.60]].forEach(([k, x, y, z]) => { const m = pronto(new THREE.MeshBasicMaterial({ color: 0x050403 })), q = new THREE.Mesh(new THREE.SphereGeometry(0.19, 14, 6, 0, 6.2832, 1.5708, 1.5708), m); q.scale.set(0.72, 0.38, 1.6); q.position.set(x, y, z); (k === 'patio' ? g : gL).add(q); vidroLamp[k] = m; });
  // meio-fio entre o estacionamento e a estrada (com a entrada aberta) e as ilhas de grama encostadas na cerca
  [[-30.2, -24.6], [-9.9, 30.2]].forEach(([a, b]) => Lp.caixa(mConc, b - a, 0.16, 0.17, (a + b) / 2, 0.07, ZR0 - 0.15, null, 0, 1.2));
  [-1, 1].forEach(s => { Lp.caixa(mConc, 0.14, 0.16, 14.5, s * 28.15, 0.07, 43.9, null, 0, 1.2); [36.6, 51.2].forEach(z => Lp.caixa(mConc, 2.0, 0.16, 0.14, s * 29.15, 0.07, z, null, 0, 1.2)); piso(g, s > 0 ? 28.2 : -30.2, 36.65, s > 0 ? 30.2 : -28.2, 51.15, 0.05, grama, 3.4); });

  // ==================== CERCA, MUROS E GUARITA ====================
  const mTela = M({ map: E.memo('telaT2', () => { const t = J.textura(128, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = '#6f726f'; c.lineWidth = 4; c.beginPath(); for (let k = -1; k <= 2; k++) { c.moveTo(k * 64 - 6, -6); c.lineTo(k * 64 + 134, 134); c.moveTo(k * 64 + 134, -6); c.lineTo(k * 64 - 6, 134); } c.stroke(); }); t.anisotropy = 8; return t; }), alphaTest: 0.32, transparent: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.6 });
  const telaR = (x0, z0, x1, z1, y0, h, pai) => { const w = Math.hypot(x1 - x0, z1 - z0), q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w / 0.16, u.getY(i) * h / 0.16); pai.add(mTela, q, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, x1 - x0)); };
  const arame = []; [-30.2, 30.2].forEach(x => {
    for (let z = ZS + 0.5; z < ZR0; z += 3) { Lp.add(mFerro, new THREE.CylinderGeometry(0.035, 0.035, 2.3, 8), x, 1.15, z, 0); Lp.barra(mFerro, new THREE.CylinderGeometry(0.02, 0.02, 0.46, 6), V(x, 2.28, z), V(x + Math.sign(x) * 0.28, 2.64, z)); }
    telaR(x, ZS + 0.3, x, x < 0 ? 44.4 : ZR0 - 0.4, 0.05, 2.1, Lp); if (x < 0) telaR(x, 47.6, x, ZR0 - 0.4, 0.05, 2.1, Lp);
    [0.1, 0.5, 0.95].forEach(k => { for (let z = ZS + 0.5; z < ZR0 - 3; z += 3) for (let j = 0; j < 3; j++) [j / 3, (j + 1) / 3].forEach(t => arame.push(x + Math.sign(x) * 0.28 * k, 2.28 + 0.36 * k - Math.sin(t * 3.1416) * 0.05, z + 3 * t)); });
  });
  { const q = new THREE.PlaneGeometry(3.2, 2.1, 8, 6), p = q.attributes.position, u = q.attributes.uv; for (let i = 0; i < p.count; i++) { const a = (p.getX(i) + 1.6) / 3.2, b = (p.getY(i) + 1.05) / 2.1; u.setXY(i, a * 20, b * 13); p.setZ(i, Math.sin(a * 3.14) * b * 0.55); p.setY(i, p.getY(i) - Math.sin(a * 3.14) * b * 0.65); } q.computeVertexNormals(); Lp.add(mTela, q, -30.2, 1.1, 46.0, -Math.PI / 2); } // um pedaco da cerca que cedeu
  { const gf = new THREE.BufferGeometry(); gf.setAttribute('position', new THREE.Float32BufferAttribute(arame, 3)); g.add(new THREE.LineSegments(gf, pronto(new THREE.LineBasicMaterial({ color: new THREE.Color(0.012, 0.013, 0.014) })))); }
  [[-30.5, -XO], [XO, 30.5]].forEach(([a, b]) => { add(GE.caixa(b - a, 2.4, 0.25, (a + b) / 2, 0, ZS + 0.15), MT.concreto, { tile: 4, sombra: true }); add(GE.caixa(b - a + 0.1, 0.1, 0.36, (a + b) / 2, 2.4, ZS + 0.15), MT.concreto, { tile: 4 }); colisor(a, ZS, b, ZS + 0.3, 0, 3.1); });
  { // guarita da entrada: paredes baixas, vidros, laje; e a cancela arrancada no chao
    const x = -7.9, z = 50.3, mPar = M({ map: TX.parede('#8f8a7c'), roughness: 0.8 }), mFx = M({ map: E.memo('zebraT2', () => J.textura(128, 32, (c, w, h) => { c.fillStyle = '#c9c4b6'; c.fillRect(0, 0, w, h); c.fillStyle = '#8f1f16'; for (let k = 0; k < 2; k++) { c.beginPath(); c.moveTo(k * 64, 0); c.lineTo(k * 64 + 32, 0); c.lineTo(k * 64 + 32, h); c.lineTo(k * 64, h); c.fill(); } J.tex.manchas(c, w, h, 14, 'rgba(60,34,14,.45)', 8); J.tex.grao(c, w, h, 22); })), roughness: 0.5 }), mVd = M({ color: 0x10161a, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide, envMap: env, envMapIntensity: 1.3 }); brilham.push([mVd, 1.3]);
    Lp.caixa(mConc, 2.2, 0.14, 2.2, x, 0.06, z, null, 0, 1.4); [[0, -0.8, 1.7, 0.1], [0, 0.8, 1.7, 0.1], [0.8, 0, 0.1, 1.5]].forEach(([dx, dz, w, d]) => { Lp.caixa(mPar, w, 0.92, d, x + dx, 0.58, z + dz, null, 0, 2); Lp.caixa(mFx, w + 0.012, 0.14, d + 0.012, x + dx, 0.94, z + dz, null, 0, 0.6); }); Lp.caixa(mPar, 0.1, 0.92, 0.7, x - 0.8, 0.58, z - 0.45, null, 0, 2);
    [[-0.8, -0.8], [0.8, -0.8], [-0.8, 0.8], [0.8, 0.8]].forEach(([a, b]) => Lp.caixa(mFerro, 0.08, 1.35, 0.08, x + a, 1.7, z + b, null, 0, 1)); [[0, -0.8, 0], [0.8, 0, 1.5708]].forEach(([a, b, r]) => Lp.add(mVd, new THREE.PlaneGeometry(1.52, 1.28), x + a, 1.70, z + b, r)); Lp.caixa(mConc, 2.5, 0.16, 2.5, x, 2.46, z, null, 0, 1.4); Lp.caixa(mFerro, 2.54, 0.05, 2.54, x, 2.36, z, null, 0, 1);
    Lp.caixa(mPreto, 0.5, 0.06, 0.45, x + 0.25, 0.62, z + 0.1, null, 0.5, 1); Lp.caixa(mPreto, 0.46, 0.5, 0.05, x + 0.40, 0.95, z + 0.28, null, 0.5, 1); Lp.caixa(mConc, 0.5, 0.05, 1.4, x + 0.5, 0.98, z, null, 0, 1); // cadeira e bancada
    Lp.caixa(mFerro, 0.34, 1.0, 0.34, x - 1.55, 0.5, z + 0.3, null, 0, 1); Lp.caixa(mFx, 0.36, 0.2, 0.36, x - 1.55, 0.78, z + 0.3, null, 0, 0.5); Lp.barra(mFx, E.uvMetro(new THREE.BoxGeometry(0.10, 3.9, 0.035), 0.9), V(x - 1.9, 0.9, z + 0.45), V(x - 5.1, 0.03, z + 1.7)); colisor(x - 0.95, z - 0.95, x + 0.95, z + 0.95, 0, 2.6); colisor(x - 1.75, z + 0.1, x - 1.35, z + 0.5, 0, 1.1);
  }

  // ==================== TOTEM DA ENTRADA E ORELHAO ====================
  { const mTot = M({ map: E.memo('totemT2', () => J.textura(512, 680, (c, w, h) => {
      c.fillStyle = '#1d3a34'; c.fillRect(0, 0, w, h); c.fillStyle = '#c9bf9c'; c.fillRect(0, h * 0.60, w, h * 0.40); c.strokeStyle = '#c9bf9c'; c.lineWidth = 10; c.strokeRect(14, 14, w - 28, h * 0.60 - 28);
      c.fillStyle = '#d9cfa8'; c.textAlign = 'center'; c.textBaseline = 'middle'; [-1, 1].forEach(q => { c.save(); c.translate(w / 2, 128); c.scale(q, 1); c.strokeStyle = '#d9cfa8'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 6); c.quadraticCurveTo(62, -8, 118, -66); c.stroke(); for (let k = 1; k <= 9; k++) { const u = k / 9.4, x = 2 * (1 - u) * u * 62 + u * u * 118, y = (1 - u) * (1 - u) * 6 - 2 * (1 - u) * u * 8 - u * u * 66, a = Math.atan2(2 * (1 - u) * -14 - 2 * u * 58, 2 * (1 - u) * 62 + 2 * u * 56); [-1, 1].forEach(l => { c.save(); c.translate(x, y); c.rotate(a + l * 1.05); c.beginPath(); c.ellipse(13 - k * 0.5, 0, 13 - k * 0.6, 4.6, 0, 0, 6.3); c.fill(); c.restore(); }); } c.restore(); });
      c.font = 'bold 74px Georgia, serif'; c.fillText('SOLAR', w / 2, 196); c.font = 'bold 46px Georgia, serif'; c.fillText('DAS ACÁCIAS', w / 2, 262); c.font = 'bold 26px Arial, sans-serif'; c.fillText('S H O P P I N G', w / 2, 322);
      c.fillStyle = '#5a1712'; c.font = 'bold 44px Arial, sans-serif'; c.fillText('ENTRADA', w * 0.40, h * 0.675); c.beginPath(); c.moveTo(w * 0.70, h * 0.655); c.lineTo(w * 0.83, h * 0.655); c.lineTo(w * 0.83, h * 0.635); c.lineTo(w * 0.93, h * 0.675); c.lineTo(w * 0.83, h * 0.715); c.lineTo(w * 0.83, h * 0.695); c.lineTo(w * 0.70, h * 0.695); c.fill();
      c.fillStyle = '#2b2a24'; c.font = 'bold 30px Arial, sans-serif'; ['120 LOJAS', 'CINEMA  ·  PISTA DE PATINAÇÃO', 'ESTACIONAMENTO GRÁTIS'].forEach((t, k) => c.fillText(t, w / 2, h * (0.775 + k * 0.075), w * 0.9));
      T2.util.escorridos(c, w, h, 46, 'rgba(82,40,16,.62)'); T2.util.manchas(c, w, h, 26, 'rgba(14,12,8,.40)', 20, 110); T2.util.manchas(c, w, h, 14, 'rgba(96,48,18,.45)', 8, 50); J.tex.grao(c, w, h, 18);
    })), roughness: 0.55 });
    const x = -27.3, z = 47.3; [-1.15, 1.15].forEach(d => Lp.caixa(mFerro, 0.17, 6.6, 0.17, x, 3.3, z + d, null, 0, 1)); Lp.caixa(mFerro, 0.30, 3.72, 2.86, x, 4.62, z, null, 0, 1);
    [-1, 1].forEach(s => { const q = new THREE.PlaneGeometry(2.72, 3.58); Lp.add(mTot, q, x + s * 0.156, 4.62, z, s * Math.PI / 2); }); Lp.caixa(mConc, 0.8, 0.4, 3.2, x, 0.2, z, null, 0, 1.4); colisor(x - 0.4, z - 1.6, x + 0.4, z + 1.6, 0, 6); }
  const fone = new THREE.Group(); { // orelhao: a cupula de fibra no poste e o fone pendurado pelo fio
    const x = 11.6, z = 32.75, mF = M({ color: 0x9a4a14, roughness: 0.42, side: THREE.DoubleSide, envMap: env, envMapIntensity: 0.7 }), mF2 = M({ color: 0x8d8b80, roughness: 0.6, side: THREE.DoubleSide }), mCx = M({ color: 0x23262a, roughness: 0.45, metalness: 0.5 }); brilham.push([mF, 0.7]);
const NT = 20, NP = 34, cup = r => { const p = [], ix = []; for (let a = 0; a <= NT; a++) { const th = 0.03 + a / NT * 2.12, y = Math.cos(th) * r * 1.16, rr = Math.sin(th) * r, zl = 0.29 + y * 0.42, q = lim(zl / Math.max(0.001, rr * 0.92), -1, 1), f0 = Math.PI - Math.asin(q), f1 = 2 * Math.PI + Math.asin(q); for (let b = 0; b <= NP; b++) { const f = f0 + (f1 - f0) * b / NP; p.push(-Math.cos(f) * rr, y, Math.sin(f) * rr * 0.92); if (a && b) { const i = a * (NP + 1) + b; ix.push(i - NP - 2, i - 1, i - NP - 1, i - NP - 1, i - 1, i); } } } return { p, ix }; };
    const cA = cup(0.52), cB = cup(0.492), geoC = (p, ix) => { const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); q.setIndex(ix); q.computeVertexNormals(); return q; }; Lp.add(mF, geoC(cA.p, cA.ix), x, 1.72, z, 0); Lp.add(mF2, geoC(cB.p, cB.ix), x, 1.72, z, 0);
    { const p = [], ix = [], bo = c => { const l = []; for (let a = 0; a <= NT; a++) l.push(a * (NP + 1)); for (let b = 0; b <= NP; b++) l.push(NT * (NP + 1) + b); for (let a = NT; a >= 0; a--) l.push(a * (NP + 1) + NP); return l.map(i => c.p.slice(i * 3, i * 3 + 3)); }, u = bo(cA), v = bo(cB); u.forEach((q, i) => { p.push(...q, ...v[i]); if (i) { const n = i * 2; ix.push(n - 2, n - 1, n, n, n - 1, n + 1); } }); Lp.add(mF, geoC(p, ix), x, 1.72, z, 0); }
    Lp.add(mFerro, new THREE.CylinderGeometry(0.045, 0.045, 2.25, 10), x, 1.12, z - 0.42, 0); Lp.caixa(mCx, 0.23, 0.36, 0.15, x, 1.50, z - 0.33, null, 0, 1); Lp.caixa(mPreto, 0.13, 0.13, 0.02, x + 0.02, 1.52, z - 0.245, null, 0, 1); Lp.caixa(mFerro, 0.05, 0.05, 0.03, x - 0.07, 1.62, z - 0.245, null, 0, 1); colisor(x - 0.5, z - 0.5, x + 0.5, z + 0.35, 0, 2.3);
    const pts = []; for (let k = 0; k <= 40; k++) { const t = k / 40; pts.push(V(Math.cos(t * 75) * 0.012, -t * 0.62, Math.sin(t * 75) * 0.012)); } const fio = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), LEVE ? 40 : 130, 0.0045, 4), mPreto), gan = new THREE.Mesh(J.juntarCaixas([[0.045, 0.19, 0.035, 0, 0, 0], [0.055, 0.055, 0.06, 0, 0.085, 0.022], [0.055, 0.055, 0.06, 0, -0.085, 0.022]]), mPreto); gan.position.y = -0.70; gan.rotation.z = 0.35; fone.add(fio, gan); fone.position.set(x - 0.09, 1.38, z - 0.25); g.add(fone); }

  // ==================== MATA, CAPIM E ARBUSTOS ====================
  { const arv = [], pl = [], cap = [], K = LEVE ? 1.65 : CEL ? 1.25 : 1, tipo = () => { const r = RF(); return r < 0.40 ? 'pinus' : r < 0.60 ? 'araucaria' : r < 0.88 ? 'grande' : 'seca'; };
    const bosque = (x0, x1, z0, z1, p) => { p *= K; for (let x = x0; x < x1; x += p) for (let z = z0; z < z1; z += p) arv.push({ tipo: tipo(), x: x + (RF() - 0.5) * p * 0.85, z: z + (RF() - 0.5) * p * 0.6, ry: RF() * 6.28, s: 0.85 + RF() * 0.55, var: RF() < 0.5 ? 0 : 1 }); };
    bosque(-120, 72, 67, 92, 8.4); bosque(-114, -37, 32, 48, 8.4); bosque(37, 82, 22, 48, 9.5);
    E.arvores(gL, arv);
    for (let x = -96; x < 60; x += 3.4 * K) { pl.push({ tipo: RF() < 0.75 ? 'arbusto' : 'sebe', x: x + RF() * 2.4, z: 62.6 + RF() * 3.0, ry: RF() * 6.28, s: 0.8 + RF() * 0.7, sy: 0.7 + RF() * 0.5 }); if (x < -34) pl.push({ tipo: 'arbusto', x: x + RF() * 2.4, z: 49.2 - RF() * 3.2, ry: RF() * 6.28, s: 0.75 + RF() * 0.7, sy: 0.7 + RF() * 0.5 }); }
    [-1, 1].forEach(s => { for (let z = 38; z < 51; z += 2.9 * K) pl.push({ tipo: 'arbusto', x: s * (29.4 + RF() * 0.5), z: z + RF(), ry: RF() * 6.28, s: 0.55 + RF() * 0.35, sy: 0.7 + RF() * 0.5 }); }); pl.push({ tipo: 'arbusto', x: -24.6, z: 32.0, ry: 1, s: 0.9 }, { tipo: 'arbusto', x: -22.9, z: 31.8, ry: 2, s: 0.6 }, { tipo: 'arbusto', x: 23.8, z: 32.0, ry: 3, s: 0.8 });
    E.plantas(gL, pl);
    const mato = (n, x0, x1, z0, z1, s0, s1) => { n = Math.round(n / (LEVE ? 2.6 : CEL ? 1.5 : 1)); for (let k = 0; k < n; k++) { const v = 0.30 + RF() * 0.26, sc = RF() < 0.35; cap.push({ x: x0 + RF() * (x1 - x0), z: z0 + RF() * (z1 - z0), ry: RF() * 3.14, s: s0 + RF() * (s1 - s0), sy: 0.9 + RF() * 0.8, c: sc ? [v * 1.5, v * 1.25, v * 0.7] : [v * 0.95, v * 1.05, v * 0.7] }); } };
    mato(420, -92, 44, 60.75, 62.8, 0.7, 1.35); mato(300, -92, -30.6, 49.6, 51.8, 0.7, 1.35); mato(70, -30.1, -28.4, 36.8, 51, 0.7, 1.2); mato(70, 28.4, 30.1, 36.8, 51, 0.7, 1.2); mato(40, -30.3, -26.5, 31.5, 32.4, 0.6, 1.1); mato(30, 26.5, 30.3, 31.5, 32.4, 0.6, 1.1); mato(60, -26, -8, 31.35, 31.75, 0.45, 0.8); mato(50, 12.6, 26, 31.35, 31.75, 0.45, 0.8);
    for (let k = 0; k < (LEVE ? 26 : 70); k++) { const nx = Math.floor(RF() * 8), s = RF() < 0.5 ? -1 : 1, x = RF() < 0.5 ? s * (6.5 + nx * 2.6) + (RF() - 0.5) * 0.3 : (RF() - 0.5) * 56, z = 37 + RF() * 14.5, v = 0.3 + RF() * 0.2; cap.push({ x, z, ry: RF() * 3, s: 0.28 + RF() * 0.35, sy: 0.9, c: [v * 1.2, v * 1.15, v * 0.7] }); } // mato nas trincas do asfalto
    E.gramado(gL, cap);
  }

  // ==================== CARROS LARGADOS, CARRINHOS E LIXO ====================
  const carros = [[-14, 41, 0.08, 0x24384a, 0x4a5c66, 0.10], [9.5, 46.5, Math.PI + 0.2, 0x5a1410, 0x8a4a3c, 0.04], [-21, 47, 1.6, 0x8a8468, 0xa8a288, 0.16], [40, 56, Math.PI / 2, 0x20242a, 0x3a4048, 0.0], [-53.0, 58.35, 0.55, 0x3a4a2c, 0x6a7450, -0.04]].map(([x, z, ry, cor, des, fer], i) => {
    const c = J.carro.parado({ cor, desbotada: des, ferrugem: fer, sujo: 1.0 }); c.grupo.position.set(x, 0, z); c.grupo.rotation.y = ry; gL.add(c.grupo); if (i < 4) { const b = quadro(x, z, ry).box(-0.95, -2.2, 0.95, 2.2); colisor(b[0], b[1], b[2], b[3], 0, 1.4); } return c;
  });
  { const fr = quadro(0, 0, 0), K = kit(fr, 'fora'); MOV.carrinho(K, 5.5, 38, 0.8, false); MOV.carrinho(K, -7.5, 44, 2.0, true); if (!LEVE) { MOV.carrinho(K, 18.4, 33.1, 0.1, false); MOV.carrinho(K, 19.3, 33.0, 0.25, false); } }
  for (let k = 0; k < (LEVE ? 14 : 34); k++) { const s = 0.2 + RF() * 0.22, q = new THREE.PlaneGeometry(s, s), n = Math.floor(RF() * 16), uv = q.attributes.uv, x = -26 + RF() * 52, z = 31.7 + RF() * 19; for (let i = 0; i < uv.count; i++) uv.setXY(i, (n % 4 + uv.getX(i)) / 4, 1 - (Math.floor(n / 4) + 1 - uv.getY(i)) / 4); q.rotateX(-Math.PI / 2 + (RF() - 0.5) * 0.2); q.rotateY(RF() * 6); q.translate(x, 0.014, z); add(q, MT.papeis); }

  // ==================== FACHADA: escorridos, vidros quebrados, letreiro, caixas no telhado ====================
  MT.fachada.onBeforeCompile = sh => {
    sh.uniforms.tRu = { value: J.carro.T.ruido() }; sh.vertexShader = 'varying vec3 vPm;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPm = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;');
    sh.fragmentShader = 'uniform sampler2D tRu; varying vec3 vPm;\n' + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      float hx = vPm.x + vPm.z, eA = texture2D( tRu, vec2( hx * 0.37, vPm.y * 0.016 + 0.2 ) ).b, eB = texture2D( tRu, vec2( hx * 0.09, vPm.y * 0.010 ) ).g, eC = texture2D( tRu, vec2( hx, vPm.y ) * 0.045 ).r;
      float esc = smoothstep( 0.44, 0.86, eA * 0.55 + eB * 0.50 + 0.10 * smoothstep( 12.0, 26.0, vPm.y ) ), pe = smoothstep( 3.2, 0.0, vPm.y + ( eC - 0.5 ) * 2.6 );
      diffuseColor.rgb *= mix( 1.0, 0.36, esc ) * mix( 0.80, 1.14, eC ); diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.42, 0.52, 0.34 ), pe * 0.85 ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.13, 0.055, 0.022 ), smoothstep( 0.66, 0.80, eA * 0.6 + eC * 0.45 ) * 0.40 );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= mix( 0.85, 0.50, esc );');
  }; MT.fachada.customProgramCacheKey = () => 'fachadaT2';
  add(GE.caixa(52.9, 0.5, 0.7, 0, 25.95, ZS - 0.02), MT.concreto, { tile: 4, sombra: true }); add(GE.caixa(52.9, 0.16, 0.5, 0, 5.3, ZS + 0.25), MT.concreto, { tile: 4 }); // rufo e a linha do primeiro andar
  { // painel de vidro em cima da marquise: cada vidro com um tico de torto (o reflexo quebra), uns faltando, uns com tapume
    const mJ = M({ color: 0x05070a, roughness: 0.52, metalness: 0.0, envMap: env, envMapIntensity: 1.1 }), mBur = pronto(new THREE.MeshBasicMaterial({ color: 0x000000 })), falta = { 9: 1, 17: 1, 20: 1, 4: 2, 24: 2 }; brilham.push([mJ, 1.1]);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 7; i++) {
      const k = j * 7 + i, x = -6 + i * 2, y = 7.25 + j * 3.5, f = falta[k];
      if (!f) { const q = new THREE.PlaneGeometry(1.9, 3.4); q.rotateX((RF() - 0.5) * 0.030); q.rotateY((RF() - 0.5) * 0.034); Lp.add(mJ, q, x, y, ZS + 0.27, 0); continue; }
      if (f === 2) { const q = new THREE.PlaneGeometry(1.9, 3.4), u = q.attributes.uv; for (let n = 0; n < u.count; n++) u.setXY(n, u.getX(n) * 1.2, u.getY(n) * 2); add((q.translate(x, y, ZS + 0.29), q), MV.madeira); continue; }
      Lp.add(mBur, new THREE.PlaneGeometry(1.9, 3.4), x, y, ZS + 0.23, 0); // buraco preto com pontas de vidro na moldura
      const pos = [], ponta = (ax, ay, bx, by, nx, ny) => { let t = 0; while (t < 1) { const w = 0.10 + RF() * 0.16, t1 = Math.min(1, t + w), h = 0.10 + RF() * RF() * 0.95; pos.push(ax + (bx - ax) * t, ay + (by - ay) * t, 0, ax + (bx - ax) * t1, ay + (by - ay) * t1, 0, ax + (bx - ax) * (t + t1) / 2 + nx * h, ay + (by - ay) * (t + t1) / 2 + ny * h, 0); t = t1; } };
      ponta(-0.95, -1.7, 0.95, -1.7, 0, 1); ponta(0.95, 1.7, -0.95, 1.7, 0, -1); ponta(0.95, -1.7, 0.95, 1.7, -0.7, 0); ponta(-0.95, 1.7, -0.95, -1.7, 0.7, 0); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); q.computeVertexNormals(); Lp.add(mJ, q, x, y, ZS + 0.26, 0);
    }
    for (let k = -7; k <= 7; k += 2) add(GE.caixa(0.12, 14, 0.16, k, 5.5, ZS + 0.3), MT.aluminio); for (let y = 5.5; y <= 19.5; y += 3.5) add(GE.caixa(14, 0.12, 0.16, 0, y, ZS + 0.3), MT.aluminio);
  }
  const letras = (() => { // letreiro: a mesma pintura em camadas (as letras ganham lado), a armacao de ferro atras e o "I" pendurado
    let vaoI = 0.69, altI = 1.5; const W = LEVE ? 1024 : 2048, t = J.textura(W, W / 4, (c, w, h) => {
      const e = w / 1024; c.clearRect(0, 0, w, h); c.fillStyle = '#d8d2c0'; c.textAlign = 'center'; c.textBaseline = 'middle'; let tm = 132 * e; do { tm -= 2 * e; c.font = `bold ${tm}px Georgia, serif`; } while (c.measureText('SOLAR DAS ACÁCIAS').width > w * 0.955); { const lt = [...'SOLAR DAS ACÁCIAS'], lw = lt.map(q => c.measureText(q).width), tot = lw.reduce((a, b) => a + b, 0); let x = w / 2 - tot / 2; lt.forEach((q, i) => { if (i === 14) { vaoI = (x + lw[i] / 2) / w; altI = tm / w * 20 * 0.70; } else c.fillText(q, x + lw[i] / 2, h * 0.62); x += lw[i]; }); } c.font = `bold ${54 * e}px Arial, sans-serif`; c.fillText('S H O P P I N G', w / 2, h * 0.16);
      c.globalCompositeOperation = 'source-atop'; T2.util.escorridos(c, w, h, 70, 'rgba(58,30,12,.62)'); T2.util.manchas(c, w, h, 40, 'rgba(20,15,10,.35)', 6 * e, 60 * e); J.tex.grao(c, w, h, 20); c.globalCompositeOperation = 'source-over';
    }); t.anisotropy = 8;
    const ml = M({ map: t, transparent: true, alphaTest: 0.4, roughness: 0.55, emissive: 0xffd8a0, emissiveIntensity: 0 }), mLado = M({ map: t, alphaTest: 0.5, color: 0x3a3028, roughness: 0.8 }); ml.emissiveMap = t; MT.letreiroFrente = ml;
    const N = LEVE ? 2 : 5; for (let k = 0; k < N; k++) Lp.add(mLado, new THREE.PlaneGeometry(20, 5), 0, 22.5, ZS + 0.44 + 0.16 * k / N, 0); const fr = new THREE.Mesh(new THREE.PlaneGeometry(20, 5), ml); fr.position.set(0, 22.5, ZS + 0.61); g.add(fr);
    [21.05, 24.05].forEach(y => Lp.caixa(mFerro, 19.4, 0.09, 0.07, 0, y, ZS + 0.36, null, 0, 1)); for (let x = -9.4; x <= 9.5; x += 3.13) Lp.caixa(mFerro, 0.08, 4.2, 0.07, x, 22.5, ZS + 0.32, null, 0, 1);
    const mI = M({ color: 0x8f8a7a, roughness: 0.6 }), li = new THREE.Mesh(J.juntarCaixas([[altI * 0.19, altI * 0.92, 0.17, 0, 0, 0], [altI * 0.42, altI * 0.07, 0.17, 0, altI * 0.465, 0], [altI * 0.42, altI * 0.07, 0.17, 0, -altI * 0.465, 0]]), mI), pv = new THREE.Group(); li.position.y = -altI * 0.5; pv.add(li); pv.position.set((vaoI - 0.5) * 20, 22.5 - 0.6 + altI * 0.28, ZS + 0.55); g.add(pv); return { ml, pv };
  })();
  { // telhado: caixa d'agua e antena (so a silhueta aparece, no clarao)
    Lp.caixa(mConc, 5.4, 3.2, 4.4, 13.5, 27.7, ZS - 7, null, 0, 3); Lp.caixa(mConc, 3.6, 2.0, 3.6, -16, 27.1, ZS - 6, null, 0, 3); Lp.add(mConc, new THREE.CylinderGeometry(1.25, 1.25, 1.7, 18), 13.2, 30.1, ZS - 7, 0);
    const x = -15.4, z = ZS - 5.6, H = 9; [[-0.35, -0.2], [0.35, -0.2], [0, 0.4]].forEach(([a, b]) => Lp.barra(mFerro, new THREE.CylinderGeometry(0.03, 0.04, H, 5), V(x + a, 28, z + b), V(x + a * 0.25, 28 + H, z + b * 0.25))); for (let k = 0; k < 8; k++) { const e = 1 - k / 8 * 0.75, y = 28 + k * H / 8, y1 = y + H / 8, w = 0.35 * e; Lp.barra(mFerro, new THREE.CylinderGeometry(0.014, 0.014, Math.hypot(2 * w, H / 8), 4), V(x - w, y, z - 0.2 * e), V(x + w, y1, z - 0.2 * e)); } }

  // ---------- marquise: forro, testeira, colunas, a cortina de pingos e o que sobrou das luzes ----------
  { const mTe = M({ map: TX.aco(), color: 0x6d6a62, roughness: 0.55, metalness: 0.35 }), mLu = M({ color: 0x9a988e, roughness: 0.6 });
    add(GE.caixa(14, 0.45, 5, 0, 4.6, ZS + 2.5), MT.concreto, { tile: 4, sombra: true }); Lp.caixa(mTe, 14.16, 0.62, 0.07, 0, 4.82, ZS + 5.03, null, 0, 1.4); [-1, 1].forEach(s => Lp.caixa(mTe, 0.07, 0.62, 5.0, s * 7.05, 4.82, ZS + 2.5, null, 0, 1.4)); Lp.caixa(mFerro, 14.3, 0.05, 0.16, 0, 5.14, ZS + 5.05, null, 0, 1);
    [-6.5, 6.5].forEach(x => { add(GE.cil(0.22, 0.22, 4.6, x, 0, ZS + 4.6, 20), MT.concreto, { tile: 1.5, sombra: true }); Lp.add(mFerro, new THREE.CylinderGeometry(0.25, 0.26, 0.5, 20), x, 0.25, ZS + 4.6, 0); colisor(x - 0.23, ZS + 4.37, x + 0.23, ZS + 4.83, 0, 4.6); });
    [-4.6, -1.55, 1.55, 4.6].forEach((x, i) => { if (i === 2) { Lp.caixa(mLu, 1.2, 0.05, 0.6, x + 0.25, 4.28, ZS + 2.7, null, 0.35, 1); return; } Lp.caixa(mLu, 1.2, 0.05, 0.6, x, 4.57, ZS + 2.6, null, 0, 1); }); // uma luminaria caida, pendurada
    // cartazes molhados e o recado de quem passou por aqui
    const cola = (txt, sub, a, b, x, y, w, h, r) => { const q = new THREE.PlaneGeometry(w, h); q.rotateZ(r || 0); q.translate(x, y, ZS + 0.226 + Math.abs(r || 0) * 0.02); add(q, M({ map: TX.cartaz(txt, sub, a, b), roughness: 0.55 })); };
    cola('SUMIRAM', 'FAMÍLIA MOURA · 1987', '#cfc6a8', '#1c1a16', -5.3, 1.62, 0.62, 0.78, 0.03); cola('SUMIRAM', 'FAMÍLIA MOURA · 1987', '#cfc6a8', '#1c1a16', -6.05, 1.58, 0.62, 0.78, -0.05); cola('CIRCO', 'SÁBADO E DOMINGO', '#7a2a1c', '#e0c890', 5.4, 1.66, 0.60, 0.76, -0.04); cola('PROIBIDA', 'A ENTRADA · RISCO DE QUEDA', '#c0a020', '#1a1712', 7.7, 1.8, 0.7, 0.88, 0);
    const pic = (txt, x, y, w, h) => { const m = M({ map: TX.picho(txt), transparent: true, roughness: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), q = new THREE.PlaneGeometry(w, h); q.translate(x, y, ZS + 0.222); add(q, m); }; pic('ELE ESCUTA', -10.2, 2.0, 5.0, 2.5); pic('SILÊNCIO', 15.6, 2.3, 4.2, 2.1); }
  const cortina = (() => { // pingos que caem da beirada da marquise, um atras do outro
    const N = LEVE ? 60 : CEL ? 130 : 210, p = new Float32Array(N * 12), q = new Float32Array(N * 12), ix = []; for (let i = 0; i < N; i++) { const lado = RF(), f = RF(), fa = RF() * 9 + Math.floor(RF() * 4) * 10, fr = lado < 0.72, x = fr ? -7.05 + f * 14.1 : lado < 0.86 ? -7.1 : 7.1, z = fr ? ZS + 5.12 : ZS + 0.3 + f * 4.7; for (let j = 0; j < 4; j++) { p.set([x, 4.52, z], (i * 4 + j) * 3); q.set([j & 1 ? 1 : -1, j > 1 ? 1 : 0, fa], (i * 4 + j) * 3); } const b = i * 4; ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(p, 3)); ge.setAttribute('q', new THREE.BufferAttribute(q, 3)); ge.setIndex(ix);
    const m = pronto(new THREE.ShaderMaterial({ uniforms: { uT, cor: { value: new THREE.Color(0.10, 0.14, 0.20) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 q; uniform float uT; varying float vA, vS; void main(){ float per = 1.05 + floor( q.z / 10.0 ) * 0.32, t = mod( uT + mod( q.z, 10.0 ), per ), y = position.y - 4.9 * t * t, v = 9.8 * t; vec3 p = vec3( position.x, y + q.y * ( 0.012 + v * 0.016 ), position.z ); vec4 mv = modelViewMatrix * vec4( p, 1.0 ); float w = max( 0.0035, -mv.z * 0.0011 ); mv.x += q.x * w; vA = y < 0.0 ? 0.0 : 0.0035 / w; vS = q.y; gl_Position = projectionMatrix * mv; if ( y < 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 ); }',
      fragmentShader: 'uniform vec3 cor; varying float vA, vS; void main(){ gl_FragColor = vec4( cor, vA * sin( 3.1416 * clamp( vS, 0.02, 0.98 ) ) );\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' })), me = new THREE.Mesh(ge, m); me.frustumCulled = false; me.renderOrder = 4; g.add(me); return me;
  })();
  L.fim(); Lp.fim();
  const tapa = new THREE.Mesh(J.juntarCaixas([[22, 26, 0.3, -15, 13, ZS], [22, 26, 0.3, 15, 13, ZS], [8, 21.4, 0.3, 0, 15.3, ZS], [0.3, 26, 40, -XO, 13, ZS - 20], [0.3, 26, 40, XO, 13, ZS - 20], [52, 0.3, 40, 0, 26, ZS - 20]]), pronto(new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }))); tapa.castShadow = true; tapa.visible = false; g.add(tapa); // o luar nao atravessa as paredes

  // ---------- o raio em si: um risco quebrado com galhos, la longe, e o clarao em volta dele ----------
  const riscos = (() => {
    const mR = pronto(new THREE.MeshBasicMaterial({ color: 0, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide })), mG = pronto(new THREE.MeshBasicMaterial({ color: 0, map: J.textura(64, 64, (c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.3, 'rgba(255,255,255,.34)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide }));
    const L2 = [0, 1, 2].map(k => { const R = J.rng(931 + k * 57), p = [], ix = [], risco = (x, y, y1, larg, desv, prof) => { const pts = [[x, y]], filhos = []; while (y > y1) { y -= 1.6 + R() * 3.6; x += (R() - 0.5) * desv + (prof ? Math.sign(desv) * 0.6 * (R() < 0.8 ? 1 : -1) : 0); pts.push([x, y]); if (prof < 2 && R() < (prof ? 0.12 : 0.20)) filhos.push([x, y]); } const b = p.length / 3, n = pts.length; pts.forEach(([a, c2], i) => { const e = larg * (1 - 0.72 * i / n) * (0.75 + 0.5 * R()); p.push(a - e, c2, 0, a + e, c2, 0); if (i) { const q = b + i * 2; ix.push(q - 2, q - 1, q, q, q - 1, q + 1); } }); filhos.forEach(([a, c2]) => risco(a, c2, c2 - 7 - R() * 16, larg * 0.42, desv * (R() < 0.5 ? -1.1 : 1.1), prof + 1)); }; risco(0, 92, 4, 0.17, 5.2, 0); const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); q.setIndex(ix); const m = new THREE.Mesh(q, mR); m.frustumCulled = false; m.renderOrder = -3; return m; });
    const luz = new THREE.Mesh(new THREE.PlaneGeometry(78, 120).translate(0, 46, 0), mG); luz.frustumCulled = false; luz.renderOrder = -3; const gr = new THREE.Group(); gr.add(luz, ...L2); gr.visible = false; gr.userData.dinamico = true; g.add(gr); let v = 0;
    return { gr, novo(x, z) { v = (v + 1) % 3; L2.forEach((m, i) => { m.visible = i === v; }); gr.position.set(x, 0, z); gr.scale.set(R0() < 0.5 ? -1 : 1, 1, 1); }, quadro(e, cam, ok) { gr.visible = ok && e > 0.02; if (!gr.visible) return; gr.rotation.y = Math.atan2(cam.position.x - gr.position.x, cam.position.z - gr.position.z); mR.color.setRGB(4.2 * e, 4.9 * e, 6.6 * e); mG.color.setRGB(0.16 * e, 0.21 * e, 0.34 * e); }, descartar() { L2.forEach(m => m.geometry.dispose()); luz.geometry.dispose(); mR.dispose(); mG.map.dispose(); mG.dispose(); } }; function R0() { return Math.random(); }
  })();

  // ==================== A TEMPESTADE E O LUAR ====================
  let noite = null, lua = null, hemi = null, feixe = null, dentroCor = null, dentroD = 0, dentroLua = null, hemiD = null, modo = 0, flash = -1, forcaR = 1, prox = 24 + RF() * 22, clarao = 0, semLuar = null, iLet = 0, camE = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2, 60, 1];
  const LUAR = { p: [-38, 46, 98], a: [-8, 2, 42], ang: 0.60, pen: 0.55, dist: 190, i: 1.55, near: 24 }, corHemi = [new THREE.Color(0x6a80b0).convertSRGBToLinear(), new THREE.Color(0x161b18).convertSRGBToLinear()];
  const brilhoRaio = e => e < 0 ? 0 : e < 0.07 ? 1 : e < 0.12 ? 0.18 : e < 0.22 ? 0.95 : e < 0.27 ? 0.35 : e < 0.33 ? 0.75 : e < 0.80 ? 0.75 * Math.pow(1 - (e - 0.33) / 0.47, 2) : 0; // pisca duas, tres vezes e morre
  function poeLuar(c) { lua.position.set(...c.p); lua.target.position.set(...c.a); lua.target.updateMatrixWorld(); lua.angle = c.ang; lua.penumbra = c.pen; lua.distance = c.dist; lua.decay = c.decay === undefined ? 1 : c.decay; lua.shadow.camera.near = c.near; lua.userData.sombraFixa = 2; }
  const X = {
    grupo: g, longe: gL, carros, letras, fone, forcar: null, neblina: 0.030, sombraViva: false, LUAR, get clarao() { return clarao; }, get naRua() { return modo > 0.5; }, get noite() { return noite; },
    // liga a tempestade as luzes do mapa (elas sao criadas depois do cenario)
    ligar(q) {
      lua = q.lua; hemi = q.hemi; feixe = q.feixe; dentroCor = cena.fog.color.clone(); dentroD = cena.fog.density; hemiD = { c: hemi.color.clone(), g: hemi.groundColor.clone(), i: hemi.intensity }; dentroLua = { p: lua.position.toArray(), a: lua.target.position.toArray(), ang: lua.angle, pen: lua.penumbra, dist: lua.distance, decay: lua.decay, near: lua.shadow.camera.near, i: lua.intensity };
      noite = J.noite.criar({ cena, luzes: q.lampadas || [], cobertos: [[-XO - 0.3, ZN - 0.3, XO + 0.3, ZS + 0.25, 26], [-7.05, ZS, 7.05, ZS + 5.05, 4.6], [-9.2, 49.0, -6.6, 51.6, 2.5]], neblina: X.neblina }); cena.remove(noite.grupo); grupo.add(noite.grupo); noite.grupo.visible = false; cena.fog.color.copy(dentroCor); cena.fog.density = dentroD;
    },
    // alvo [x, z]: onde o risco aparece (sem alvo: em algum lugar na frente da camera)
    raio(f, alvo) { flash = 0; forcaR = f === undefined ? 1 : f; if (alvo) riscos.novo(alvo[0], alvo[1]); else { const a = Math.atan2(-camE[8], -camE[10]) + (Math.random() - 0.5) * 1.9, d = 82 + Math.random() * 14; riscos.novo(camE[12] + Math.sin(a) * d, camE[14] + Math.cos(a) * d); } },
    relampago(atraso, f) { X.raio(f); const dentro = modo < 0.5; setTimeout(() => J.audio.som('trovao', undefined, dentro ? 0.35 : 1), atraso !== undefined ? atraso * 1000 : 900 + Math.random() * 1200); if (J.legenda && atraso === undefined) J.legenda(dentro ? '[trovão lá fora]' : '[trovão]'); },
    // luar proprio para uma tomada do filme (null = o de sempre)
    luar(c) { semLuar = c ? Object.assign({}, LUAR, c) : null; if (lua && modo > 0.5) poeLuar(semLuar || LUAR); },
    letreiro(v) { iLet = v; },
    lampada(k, v) { if (vidroLamp[k]) vidroLamp[k].color.setRGB(0.02 + v * 1.9, 0.015 + v * 0.95, 0.01 + v * 0.36); },
    atualizar(t, dt, cam, vis, cine) {
      uT.value = t % 3600; if (!noite) return; const z = cam ? cam.position.z : 0, fora = cam && (z > ZS || cam.position.y > 27 || Math.abs(cam.position.x) > XO), k = X.forcar !== null ? X.forcar : !cam ? 0 : fora ? sv(ZS - 0.2, ZS + 0.6, z) || (z < ZS ? 1 : 0) : 0;
      g.visible = vis; gL.visible = vis && (k > 0 || z > 12); noite.grupo.visible = vis; noite.ch.visible = noite.re.visible = vis && (k > 0 || z > 20); cortina.visible = vis && (k > 0 || z > 20);
      if (!cine) { prox -= dt; if (prox <= 0) { prox = 26 + Math.random() * 34; X.relampago(); } }
      if (flash >= 0) { flash += dt; if (flash > 0.85) flash = -1; } clarao = flash >= 0 ? brilhoRaio(flash) * forcaR : 0; if (cam) { camE = cam.matrixWorld.elements; riscos.quadro(forcaR > 0.5 ? clarao : 0, cam, vis && k > 0); }
      if (vis) {
        E.vento.value = t; noite.atualizar(t, dt, cam, clarao); const f = cena.fog; f.color.lerpColors(dentroCor, f.color, k); f.density = dentroD + (X.neblina - dentroD) * k; const br = J.claraoCeu || 0;
        for (const [m, i] of brilham) m.envMapIntensity = i * (1 + 7 * br); cortina.material.uniforms.cor.value.setRGB(0.10 + 0.5 * br, 0.14 + 0.62 * br, 0.20 + 0.8 * br);
        fone.rotation.z = Math.sin(t * 1.35) * 0.075 + Math.sin(t * 2.1 + 1) * 0.03; fone.rotation.x = Math.sin(t * 1.1 + 2) * 0.05; letras.pv.rotation.z = 0.50 + Math.sin(t * 1.9) * 0.05 + Math.sin(t * 3.3 + 1) * 0.02; letras.ml.emissiveIntensity = iLet;
      } else J.claraoCeu = 0;
      const m2 = k > 0.5 ? 1 : 0; if (m2 !== modo) { modo = m2; poeLuar(modo ? semLuar || LUAR : dentroLua); if (feixe) feixe.visible = !modo; tapa.visible = !!modo; } if (X.sombraViva && modo && !LEVE) lua.userData.sombraFixa = Math.max(lua.userData.sombraFixa | 0, 1);
      const lz = modo ? semLuar || LUAR : dentroLua; lua.intensity = lz.i * (1 + (modo ? 6.2 : 3.4) * clarao); hemi.color.lerpColors(hemiD.c, corHemi[0], k); hemi.groundColor.lerpColors(hemiD.g, corHemi[1], k); hemi.intensity = hemiD.i + (0.95 - hemiD.i) * k + clarao * (0.22 + 1.15 * k); if (feixe) feixe.material.uniforms.forca.value = (LEVE ? 0.02 : 0.032) * (1 + 2.2 * clarao);
      if (cam && cam.isPerspectiveCamera) { const far = k > 0.5 ? 125 : 55; if (Math.abs(cam.far - far) > 0.5) { cam.far = far; cam.updateProjectionMatrix(); } }
    },
    descartar() { riscos.descartar(); if (noite) noite.descartar(); if (cena.fog && dentroCor) { cena.fog.color.copy(dentroCor); } J.claraoCeu = 0; carros.forEach(c => c.descartar()); [mAsf, mLaje, grama].forEach(m => m.dispose()); cortina.geometry.dispose(); cortina.material.dispose(); }
  };
  return X;
};

// a porta de vidro da frente vista de perto: puxadores, a corrente com cadeado, vidro sujo e jornais colados por dentro
J.T2.vestirPorta = function (o) {
  const { folhas, corrente, ZF, MT, add, BAIXA } = o, LEVE = BAIXA || (J.mobile && !J.celForte), V = (x, y, z) => new THREE.Vector3(x, y, z), R = J.rng(818), u = J.T2.util, M = q => new THREE.MeshStandardMaterial(q);
  const env = J.T2.ceuTempestade(), inox = M({ color: 0x86898c, roughness: 0.46, metalness: 0.9, envMap: env, envMapIntensity: 1.0 }), ferro = M({ color: 0x8d8478, roughness: 0.42, metalness: 0.9, envMap: env, envMapIntensity: 0.9 });
  folhas.forEach((f, i) => { // puxador tubular dos dois lados
    const x = (i === 0 ? 1 : -1) * 1.76, partes = []; [1, -1].forEach(s => { partes.push(new THREE.CylinderGeometry(0.0165, 0.0165, 0.94, 14).translate(x, 1.20, s * 0.092)); [0.80, 1.60].forEach(y => partes.push(new THREE.CylinderGeometry(0.010, 0.010, 0.06, 8).rotateX(Math.PI / 2).translate(x, y, s * 0.062))); });
    const m = new THREE.Mesh(J.juntarGeos(partes.map(g => g.toNonIndexed())), inox); m.castShadow = true; m.userData.dinamico = true; f.pv.add(m);
  });
  { // corrente: duas voltas e meia em torno dos dois puxadores, com a frente caida pelo peso; as pontas presas no cadeado
    const pts = [], A = 0.222, zf = 0.122, zt = 0.066, voltas = 3; for (let n = 0; n < voltas; n++) { const y0 = 1.03 + n * 0.055, sobe = 0.055, som = k => y0 + sobe * k; for (let k = 0; k <= 8; k++) { const t = k / 8; pts.push(V(-A + 2 * A * t, som(t * 0.4) - Math.sin(t * Math.PI) * (0.052 + n * 0.012), zf + 0.004 * Math.sin(t * 9 + n))); } pts.push(V(A + 0.026, som(0.45), 0.094)); for (let k = 0; k <= 5; k++) { const t = k / 5; pts.push(V(A - 2 * A * t, som(0.5 + t * 0.4), zt)); } pts.push(V(-A - 0.026, som(0.95), 0.094)); }
    const cv = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), comp = cv.getLength(), passo = 0.0335, n1 = Math.floor(comp / passo), soltos = [[-0.030, 0.985, 0.132, 7], [0.052, 0.985, 0.134, 11]], N = n1 + soltos.reduce((a, q) => a + q[3], 0);
    const elo = new THREE.TorusGeometry(0.0125, 0.0036, LEVE ? 5 : 8, LEVE ? 10 : 18); { const p = elo.attributes.position; for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) + Math.sign(p.getX(i)) * 0.0085 * Math.min(1, Math.abs(p.getX(i)) / 0.004)); elo.computeVertexNormals(); }
    const im = new THREE.InstancedMesh(elo, ferro, N), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), um = V(1, 1, 1), ex = V(1, 0, 0), t = V(), p = V(); let i = 0;
    const poe = (p0, d, k) => { q.setFromUnitVectors(ex, d); q2.setFromAxisAngle(ex, (k % 2 ? 1 : 0) * Math.PI / 2 + 0.6 + (R() - 0.5) * 0.35); im.setMatrixAt(i++, m4.compose(p0, q.multiply(q2), um)); };
    for (let k = 0; k < n1; k++) { const s = (k + 0.5) / n1; cv.getPointAt(s, p); cv.getTangentAt(s, t); poe(p, t, k); }
    soltos.forEach(([x, y, z, n]) => { for (let k = 0; k < n; k++) { t.set(Math.sin(k * 0.5 + x * 30) * 0.10, -1, 0.02).normalize(); poe(p.set(x + Math.sin(k * 0.45 + x * 20) * 0.006, y - k * passo, z), t, k); } });
    im.count = i; im.castShadow = true; im.frustumCulled = false; const gr = new THREE.Group(); gr.position.z = ZF; gr.add(im);
    // cadeado: corpo de latao arredondado, arco de aco e o buraco da chave
    const sh = new THREE.Shape(), w = 0.034, h = 0.030, r = 0.009; sh.moveTo(-w + r, -h); sh.lineTo(w - r, -h); sh.absarc(w - r, -h + r, r, -Math.PI / 2, 0); sh.lineTo(w, h - r); sh.absarc(w - r, h - r, r, 0, Math.PI / 2); sh.lineTo(-w + r, h); sh.absarc(-w + r, h - r, r, Math.PI / 2, Math.PI); sh.lineTo(-w, -h + r); sh.absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
    const latao = M({ color: 0x8a6a2e, roughness: 0.40, metalness: 0.92, envMap: env, envMapIntensity: 1.0 }), corpo = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.020, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 6 }).translate(0, 0, -0.010), latao), arco = new THREE.Mesh(J.juntarGeos([new THREE.TorusGeometry(0.0215, 0.0052, 9, 18, Math.PI).translate(0, 0.052, 0), new THREE.CylinderGeometry(0.0052, 0.0052, 0.026, 9).translate(-0.0215, 0.040, 0), new THREE.CylinderGeometry(0.0052, 0.0052, 0.026, 9).translate(0.0215, 0.040, 0)].map(g => g.toNonIndexed())), inox), furo = new THREE.Mesh(new THREE.CircleGeometry(0.006, 12), M({ color: 0x050505, roughness: 0.9 })); furo.position.set(0, -0.010, 0.0145);
    const cad = new THREE.Group(); cad.add(corpo, arco, furo); cad.position.set(0.010, 0.945, 0.142); cad.rotation.set(0.10, 0.12, 0.09); corpo.castShadow = true; gr.add(cad); corrente.add(gr); corrente.traverse(q3 => { q3.userData.dinamico = true; });
  }
  // sujeira do vidro: poeira nas beiradas, escorridos da chuva, maos que ja bateram ali e o adesivo do horario meio raspado
  const suja = n => { const t = J.textura(LEVE ? 256 : 512, LEVE ? 340 : 680, (c, w, h) => {
    const e = w / 512; c.clearRect(0, 0, w, h); const gr = (x0, y0, x1, y1, a) => { const q = c.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, `rgba(120,112,92,${a})`); q.addColorStop(1, 'rgba(120,112,92,0)'); c.fillStyle = q; c.fillRect(0, 0, w, h); }; gr(0, h, 0, h * 0.62, 0.62); gr(0, 0, 0, h * 0.18, 0.34); gr(0, 0, w * 0.16, 0, 0.36); gr(w, 0, w * 0.84, 0, 0.36);
    u.manchas(c, w, h, 26, 'rgba(118,110,92,.10)', 20 * e, 120 * e); u.escorridos(c, w, h, 34, 'rgba(96,86,66,.30)');
const mao = (x, y, s, a, op) => { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); const p = `rgba(168,160,138,${op})`; c.lineCap = 'round'; c.strokeStyle = p; c.fillStyle = p; c.beginPath(); c.ellipse(-3, 9, 11, 8.5, 0.2, 0, 6.3); c.ellipse(7, 2, 8.5, 12, -0.15, 0, 6.3); c.fill(); [[-9, -9, -14, -30], [-2.5, -12, -4, -36], [5, -12, 6, -34], [12, -8, 16, -27], [13, 9, 25, -3]].forEach(([x0, y0, x1, y1], k) => { c.lineWidth = k === 4 ? 6.4 : 5.4; [0, 0.42, 0.78].forEach((t0, n) => { const t1 = t0 + (n === 2 ? 0.22 : 0.26); c.beginPath(); c.moveTo(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0); c.lineTo(x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1); c.stroke(); }); }); c.fillStyle = `rgba(150,142,120,${op * 0.45})`; for (let k = 0; k < 7; k++) c.fillRect(-12 + k * 4 + R() * 2, 10, 1.6 + R() * 2, 16 + R() * 60); c.restore(); };
    [[0.60, 0.405, 1.0, 0.10], [0.44, 0.44, 0.96, -0.32], [0.71, 0.52, 0.74, 0.42], [0.55, 0.60, 0.70, 0.05]].forEach(([x, y, s, a], k) => mao((n ? 1 - x : x) * w, y * h, s * e * 1.12, n ? -a : a, 0.26 - k * 0.04)); c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 4; k++) { c.fillStyle = 'rgba(0,0,0,.5)'; const x = (0.3 + 0.5 * R()) * w, y = (0.42 + 0.08 * R()) * h; c.fillRect(x, y, 5 * e, h * (0.1 + R() * 0.2)); } c.globalCompositeOperation = 'source-over';
    c.fillStyle = 'rgba(214,210,198,.86)'; c.textAlign = 'center'; if (!n) { c.font = `bold ${30 * e}px Arial, sans-serif`; c.fillText('HORÁRIO', w * 0.42, h * 0.225); c.font = `${22 * e}px Arial, sans-serif`; ['SEG A SÁB  10h às 22h', 'DOMINGO  14h às 20h'].forEach((q, k) => c.fillText(q, w * 0.42, h * (0.262 + k * 0.036))); } else { c.font = `bold ${36 * e}px Arial, sans-serif`; c.fillText('EMPURRE', w * 0.5, h * 0.35); }
    c.globalCompositeOperation = 'destination-out'; for (let k = 0; k < 14; k++) { c.fillStyle = 'rgba(0,0,0,.8)'; c.fillRect((0.15 + R() * 0.6) * w, (0.20 + R() * 0.14) * h, (4 + R() * 26) * e, (2 + R() * 5) * e); } c.globalCompositeOperation = 'source-over';
  }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; return M({ map: t, transparent: true, depthWrite: false, roughness: 0.85, side: THREE.DoubleSide }); };
  const mS = [suja(0), suja(1)]; folhas.forEach((f, i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 2.5), mS[i]); q.position.z = 0.006; q.renderOrder = 1; f.vid.add(q); });
  [[-3, 1.32, 0], [3, 1.32, 1]].forEach(([x, y, n]) => { const g = new THREE.PlaneGeometry(1.9, 2.55); g.translate(x, y, ZF + 0.012); add(g, mS[n]); });
  // jornais colados por dentro
  const mJ = M({ map: J.textura(1024, 1024, (c, w, h) => {
    c.clearRect(0, 0, w, h); const tit = ['SHOPPING FECHA AS PORTAS', 'FAMÍLIA SOME SEM DEIXAR RASTRO', 'MORADORES OUVEM PASSOS NO FORRO', 'RÁDIO TRANSMITE SOZINHO', 'POLÍCIA PEDE SILÊNCIO', 'NINGUÉM SABE O QUE HOUVE'];
    for (let k = 0; k < 14; k++) { const pw = w * 0.36, ph = h * 0.30, x = (k % 4) * w * 0.25 + (R() - 0.3) * 40, y = Math.floor(k / 4) * h * 0.245 + (R() - 0.4) * 40; c.save(); c.translate(x + pw / 2, y + ph / 2); c.rotate((R() - 0.5) * 0.22); c.translate(-pw / 2, -ph / 2); c.fillStyle = ['#b9ad8c', '#a89a78', '#c4b999', '#9d9071'][k % 4]; c.fillRect(0, 0, pw, ph); c.strokeStyle = 'rgba(40,30,16,.35)'; c.lineWidth = 2; c.strokeRect(0, 0, pw, ph);
      c.fillStyle = 'rgba(24,20,14,.88)'; c.font = 'bold 30px Georgia, serif'; c.textAlign = 'left'; const t = tit[k % tit.length].split(' '); let l = '', ly = 40; t.forEach((p, i) => { if ((l + p).length > 17) { c.fillText(l, 14, ly); ly += 32; l = ''; } l += p + ' '; if (i === t.length - 1) c.fillText(l, 14, ly); }); ly += 14; c.fillStyle = 'rgba(40,34,24,.55)'; for (let q = 0; q < 3; q++) for (let yy = ly; yy < ph - 12; yy += 9) if (!(q === 1 && yy < ly + 84)) c.fillRect(14 + q * (pw - 24) / 3, yy, (pw - 60) / 3 * (0.7 + R() * 0.3), 4); c.fillStyle = 'rgba(60,54,42,.8)'; c.fillRect(14 + (pw - 24) / 3, ly, (pw - 60) / 3, 78); c.restore(); }
    c.globalCompositeOperation = 'source-atop'; u.manchas(c, w, h, 26, 'rgba(70,44,16,.30)', 30, 150); u.escorridos(c, w, h, 26, 'rgba(60,40,18,.35)'); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; for (let k = 0; k < 7; k++) { const x = R() * w, y = R() * h, s = 20 + R() * 60; c.beginPath(); for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.28, r = s * (0.5 + R() * 0.6); i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + r, y); } c.fill(); } c.globalCompositeOperation = 'source-over';
  }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.95 });
  [[-3, 1.28, 1.86, 2.36, 0, 1], [3.05, 0.62, 1.76, 1.10, 0.1, 0.55]].forEach(([x, y, w, h, v0, v1]) => { const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 0.98, v0 + uv.getY(i) * (v1 - v0)); g.translate(x, y, ZF - 0.03); add(g, mJ); });
};
