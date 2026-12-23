// noite.js — a noite do lado de fora (quintal do capitulo 4 e menu): ceu de tempestade, neblina da cor do horizonte, chuva que
// pega a luz da lanterna e dos postes, respingos no chao e o clarao dos raios. Tudo calculado na placa de video.
// J.noite.criar({ cena, luzes: [{ luz }], cobertos: [[x0,z0,x1,z1,topo]…], carro: { x, z, ang }, neblina }) -> { atualizar(t, dt, cam, clarao), descartar() }
J.noite = (() => {
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)), pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const HORIZONTE = [0.0318, 0.0545, 0.1022]; // a faixa de neblina da pintura do ceu (tools/ceu), em luz linear

  // luz que chega numa gota: claridade do ceu, a lanterna (com o mesmo desenho dela) e ate tres lampadas
  const LUZ = `
    uniform vec3 lanP, lanD, lanC, ambC, pP[ 3 ], pC[ 3 ]; uniform float lanA;
    float perfilG( float q ){ float foco = 1.0 - smoothstep( 0.02, 0.24, q ), fx = 1.0 - smoothstep( 0.30, 0.49, q ); return foco * 1.15 + fx * 0.6 + 0.10 * ( 1.0 - smoothstep( 0.45, 1.0, q ) ); }
    vec3 luzGota( vec3 p ){
      vec3 c = ambC; if ( lanA > 0.0 ) { vec3 L = p - lanP; float d = length( L ), q = acos( clamp( dot( L, lanD ) / max( d, 0.001 ), -1.0, 1.0 ) ) / lanA; if ( q < 1.0 ) c += lanC * perfilG( q ) / ( 0.5 + d * d * 0.10 ); }
      for ( int i = 0; i < 3; i ++ ) { vec3 L = p - pP[ i ]; c += pC[ i ] / ( 0.35 + dot( L, L ) * 0.55 ); }
      return c;
    }`;
  const COBRE = `
    uniform vec4 cob[ 4 ]; uniform float cobT[ 4 ]; uniform vec4 carro;
    bool seca( vec3 p ){
      for ( int i = 0; i < 4; i ++ ) if ( p.x > cob[ i ].x && p.x < cob[ i ].z && p.z > cob[ i ].y && p.z < cob[ i ].w && p.y < cobT[ i ] ) return true;
      if ( carro.w > 0.5 ) { vec2 d = p.xz - carro.xy; float c = cos( carro.z ), s = sin( carro.z ), u = d.x * c - d.y * s, v = d.x * s + d.y * c; if ( abs( u ) < 0.84 && v > -1.5 && v < 1.1 && p.y < 1.36 ) return true; }
      return false;
    }`;
  const SAIDA = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n';

  function chuva(U, R, n, caixa) { // caixa que anda com a camera: cada gota e uma lasca fina virada para voce
    const p = new Float32Array(n * 12), q = new Float32Array(n * 12), ix = []; for (let i = 0; i < n; i++) { const a = R(), b = R(), c = R(), v = 0.82 + R() * 0.36, k = R(); for (let j = 0; j < 4; j++) { p.set([a, b, c], (i * 4 + j) * 3); q.set([j & 1 ? 1 : -1, j > 1 ? 1 : 0, v + Math.floor(k * 8)], (i * 4 + j) * 3); } const o = i * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 3)); g.setIndex(ix);
    const m = pronto(new THREE.ShaderMaterial({
      uniforms: Object.assign({ caixa: { value: new THREE.Vector3(...caixa) }, forca: { value: 1 }, pxM: { value: 0.002 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      attribute vec3 q; uniform vec3 caixa; uniform float uT, pxM; varying vec3 vC; varying float vA, vS; ${LUZ} ${COBRE}
      void main(){
        float v = fract( q.z ) < 0.5 ? fract( q.z ) + 1.0 : fract( q.z ), jeito = floor( q.z ) + ( fract( q.z ) < 0.5 ? -1.0 : 0.0 ); vec3 vel = vec3( 0.9 + jeito * 0.05, -9.5 * v, 0.55 );
        vec3 p = position * caixa + vel * uT; p = mod( p - cameraPosition + caixa * 0.5, caixa ) - caixa * 0.5 + cameraPosition;
        vec3 d = normalize( vel ), olho = p - cameraPosition; float z = length( olho ); vec3 lado = normalize( cross( d, olho ) );
        float larg = 0.0011 + 0.00006 * jeito, px = pxM * z, w = max( larg, px * 0.85 ), comp = 0.17 + 0.05 * v;
        vec3 pp = p + lado * q.x * w - d * comp * q.y; bool s = seca( p );
        vA = s || pp.y < 0.0 ? 0.0 : larg / w * smoothstep( 0.5, 2.4, z ) * ( 1.0 - smoothstep( 0.36, 0.5, length( olho.xz ) / caixa.x ) ); vS = q.y; vC = luzGota( p );
        gl_Position = projectionMatrix * viewMatrix * vec4( pp, 1.0 ); if ( vA <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`, fragmentShader: `uniform float forca; varying vec3 vC; varying float vA, vS; void main(){ float a = vA * forca * sin( 3.14159 * clamp( vS * 0.96 + 0.02, 0.0, 1.0 ) ); gl_FragColor = vec4( vC, a ); ${SAIDA} }`
    })), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.name = 'chuva'; return o;
  }
  function respingos(U, R, n, lado) { // a coroa de cada gota no chao molhado, em volta da camera
    const p = new Float32Array(n * 12), q = new Float32Array(n * 12), ix = []; for (let i = 0; i < n; i++) { const a = R() * 10, v = 2.8 + R() * 2.2, s = 0.6 + R() * 0.9; for (let j = 0; j < 4; j++) { p.set([a, v, s], (i * 4 + j) * 3); q.set([j & 1 ? 1 : -1, j > 1 ? 1 : 0, 0], (i * 4 + j) * 3); } const o = i * 4; ix.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('q', new THREE.BufferAttribute(q, 3)); g.setIndex(ix);
    const m = pronto(new THREE.ShaderMaterial({
      uniforms: Object.assign({ lado: { value: lado }, forca: { value: 1 } }, U), transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `
      attribute vec3 q; uniform float uT, lado; varying vec2 vU; varying float vA, vF; varying vec3 vC; ${LUZ} ${COBRE}
      void main(){
        float c = uT * position.y + position.x, i0 = floor( c ), f = c - i0; vec2 r = fract( sin( vec2( i0 * 12.9898 + position.x * 78.233, i0 * 39.346 + position.x * 11.135 ) ) * 43758.5453 );
        vec2 b = mod( r * lado - cameraPosition.xz, lado ) - lado * 0.5; vec3 p = vec3( b.x + cameraPosition.x, 0.025, b.y + cameraPosition.z ); float z = length( p - cameraPosition );
        vec3 dir = normalize( vec3( cameraPosition.z - p.z, 0.0, p.x - cameraPosition.x ) ); float t = ( 0.012 + 0.030 * sqrt( f ) ) * position.z; vU = q.xy; vF = f; vC = luzGota( p + vec3( 0.0, 0.05, 0.0 ) );
        vA = seca( p ) || f > 0.5 ? 0.0 : ( 1.0 - f * 2.0 ) * ( 1.0 - smoothstep( lado * 0.3, lado * 0.5, z ) );
        gl_Position = projectionMatrix * viewMatrix * vec4( p + dir * q.x * t * 1.25 + vec3( 0.0, q.y * t * 1.5, 0.0 ), 1.0 ); if ( vA <= 0.0 ) gl_Position = vec4( 2.0, 2.0, 2.0, 1.0 );
      }`, fragmentShader: `uniform float forca; varying vec2 vU; varying float vA, vF; varying vec3 vC;
      void main(){ float x = vU.x, y = vU.y, k = 0.0; for ( int i = 0; i < 4; i ++ ) { float a = ( float( i ) - 1.5 ) * 0.55, h = 0.55 + 0.35 * cos( a * 2.0 ); vec2 g = vec2( a * ( 0.35 + 0.9 * vF ) * 1.3, h * ( 0.25 + vF * 1.5 - vF * vF * 2.0 ) ); k += smoothstep( 0.13, 0.02, length( ( vec2( x, y ) - g ) * vec2( 1.0, 0.85 ) ) ); }
        k += smoothstep( 0.16, 0.0, y ) * smoothstep( 1.0, 0.2, abs( x ) ) * 0.5; gl_FragColor = vec4( vC, clamp( k, 0.0, 1.0 ) * vA * forca ); ${SAIDA} }`
    })), o = new THREE.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 4; o.name = 'respingos'; return o;
  }

  function nevoaDoChao(cor) {
    const N = 48, el = [4.2, 2.4, 1.0, 0, -2.5, -12, -90], p = [], ix = []; el.forEach((e, a) => { const y = Math.sin(e * Math.PI / 180), r = Math.cos(e * Math.PI / 180); for (let i = 0; i <= N; i++) { const q = i / N * Math.PI * 2; p.push(Math.sin(q) * r, y, Math.cos(q) * r); if (a && i) { const k = a * (N + 1) + i; ix.push(k - N - 2, k - 1, k - N - 1, k - N - 1, k - 1, k); } } });
    const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); ge.setIndex(ix);
    const m = new THREE.Mesh(ge, pronto(new THREE.ShaderMaterial({ uniforms: { cor: { value: cor.clone() } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: 'varying float vE; void main(){ vE = position.y; gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }', fragmentShader: `uniform vec3 cor; varying float vE; void main(){ gl_FragColor = vec4( cor, 1.0 - smoothstep( -0.002, 0.070, vE ) ); ${SAIDA} }` }))); m.frustumCulled = false; m.renderOrder = -4; return m;
  }

  function criar(o) {
    const { cena } = o, R = J.rng(771), nivel = J.ext && J.ext.nivel ? J.ext.nivel() : 1, leve = J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte), F = o.neblina === undefined ? 0.030 : o.neblina, K = o.ceu || 0.62;
    const antes = { cor: cena.fog ? cena.fog.color.clone() : null, d: cena.fog ? cena.fog.density : 0 }, corF = new THREE.Color(HORIZONTE[0] * K, HORIZONTE[1] * K, HORIZONTE[2] * K), g = new THREE.Group(); g.name = 'noite'; g.userData.dinamico = true; cena.add(g);
    if (cena.fog) { cena.fog.color.copy(corF); cena.fog.density = F; }
    // ceu: a mesma pintura que aparece pela porta da frente no capitulo 3
    const mCeu = pronto(new THREE.MeshBasicMaterial({ map: J.fora && J.fora.ceu ? J.fora.ceu() : null, side: THREE.DoubleSide, fog: false, depthWrite: false })), dome = new THREE.Mesh(J.fora.domo(), mCeu); mCeu.color.setScalar(K); dome.frustumCulled = false; dome.renderOrder = -5; g.add(dome);
    const saia = nevoaDoChao(corF); dome.add(saia); // a neblina junto do chao: emenda o gramado com o ceu, de qualquer altura
    const V3 = () => new THREE.Vector3(), z4 = () => new THREE.Vector4(0, 0, -1, -1), U = { uT: { value: 0 }, lanP: { value: V3() }, lanD: { value: new THREE.Vector3(0, 0, -1) }, lanC: { value: V3() }, lanA: { value: 0 }, ambC: { value: V3() }, pP: { value: [V3(), V3(), V3()] }, pC: { value: [V3(), V3(), V3()] }, cob: { value: [z4(), z4(), z4(), z4()] }, cobT: { value: [0, 0, 0, 0] }, carro: { value: new THREE.Vector4(0, 0, 0, 0) } };
    (o.cobertos || []).slice(0, 4).forEach(([a, b, c, d, t], i) => { U.cob.value[i].set(a, b, c, d); U.cobT.value[i] = t; }); if (o.carro) U.carro.value.set(o.carro.x, o.carro.z, o.carro.ang, 1);
    const ch = chuva(U, R, leve ? 420 : [1100, 2600, 4600, 6500][nivel], leve ? [13, 8, 13] : [17, 9, 17]), re = respingos(U, R, leve ? 40 : [90, 200, 380, 560][nivel], leve ? 9 : 13); g.add(ch, re);
    const v = V3(), tam = new THREE.Vector2(); let brilho = 0, lampadas = o.luzes || [];
    return {
      grupo: g, dome, ch, re, U, set lampadas(l) { lampadas = l; },
      atualizar(t, dt, cam, clarao) {
        U.uT.value = t % 3600; brilho += ((clarao || 0) - brilho) * Math.min(1, dt * ((clarao || 0) > brilho ? 60 : 9)); const k = 1 + 5.5 * brilho; J.claraoCeu = brilho; mCeu.color.setScalar(K * k); saia.material.uniforms.cor.value.setRGB(corF.r * k, corF.g * k, corF.b * k); if (cena.fog) cena.fog.color.setRGB(corF.r * k, corF.g * k, corF.b * k);
        U.ambC.value.set(0.10 * k, 0.145 * k, 0.235 * k); if (!cam) return; dome.position.copy(cam.position); dome.scale.setScalar((cam.far || 90) * 0.93);
        const h = J._renderer ? J._renderer.getDrawingBufferSize(tam).y : 1000; ch.material.uniforms.pxM.value = 2 / (cam.projectionMatrix.elements[5] * h);
        const l = J.partida && J.partida.ativo && J.partida._S && J.partida._S.cena === cena && J.partida._S.jog.luz; if (l && l.visible !== false && l.intensity > 0.01) { l.getWorldPosition(U.lanP.value); l.target.getWorldPosition(v); U.lanD.value.subVectors(v, U.lanP.value).normalize(); U.lanC.value.set(l.color.r, l.color.g, l.color.b).multiplyScalar(l.intensity * 0.17); U.lanA.value = l.angle; } else U.lanA.value = 0;
        for (let i = 0; i < 3; i++) { const p = lampadas[i], q = p && (p.luz || p), c = U.pC.value[i]; if (!q || q.visible === false || !(q.intensity > 0)) { c.set(0, 0, 0); continue; } q.getWorldPosition(U.pP.value[i]); c.set(q.color.r, q.color.g, q.color.b).multiplyScalar(q.intensity * 0.42); }
      },
      descartar() { cena.remove(g); J.claraoCeu = 0; [dome, saia, ch, re].forEach(x => { x.geometry.dispose(); x.material.dispose(); }); if (cena.fog && antes.cor) { cena.fog.color.copy(antes.cor); cena.fog.density = antes.d; } }
    };
  }
  return { criar, chuva, respingos, HORIZONTE };
})();
