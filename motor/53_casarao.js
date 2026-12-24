// 53_casarao.js: a casa dos Moura por fora, velha de verdade. Cada tabua da parede desbotou de um jeito (com a sombra da tabua de cima),
// barro embaixo e escorrido do beiral; frontao com janela redonda no sotao; hera subindo; janelas pregadas e vidros quebrados;
// e uma cadeira de balanco na varanda que se mexe sozinha. O J.ext.casa chama enfeita() depois de montar a casa.
J.casarao = (() => {
  const PI = Math.PI, TAU = PI * 2, V3 = (x, y, z) => new THREE.Vector3(x, y, z), lim = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, sv = t => { t = lim(t, 0, 1); return t * t * (3 - 2 * t); };
  const pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; return m; };
  const forte = () => J.cfg.d.qualidade !== 'baixa' && (!J.mobile || !!J.celForte);

  // ---------------------------------------------------------------- pintura velha (no shader: nao repete e nao pesa textura)
  const RUIDO = `varying vec3 vPCz, vNCz;
float hCz( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
float rCz( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( hCz( i ), hCz( i + vec2( 1.0, 0.0 ) ), f.x ), mix( hCz( i + vec2( 0.0, 1.0 ) ), hCz( i + vec2( 1.0, 1.0 ) ), f.x ), f.y ); }
`, ANEIS = `uniform float uTempoCz;
vec2 anelCz( vec2 p ) { vec2 s = vec2( 0.0 ); for ( int k = 0; k < 2; k ++ ) { float e = float( k ); vec2 q = p * ( 4.6 + 2.3 * e ) + e * 3.7, c = floor( q ), f = fract( q ) - 0.5; float h = hCz( c + 11.0 ), t = fract( uTempoCz * ( 0.8 + 0.5 * h ) + h * 7.0 ); f -= ( vec2( hCz( c ), hCz( c + 5.0 ) ) - 0.5 ) * 0.4; float d = length( f ), r = t * 0.30; s += f / max( d, 0.001 ) * sin( ( d - r ) * 70.0 ) * ( 1.0 - t ) * smoothstep( 0.075, 0.0, abs( d - r ) ); } return s; }
`;
  // terra molhada: escura e irregular, com pocas lisas que refletem o ceu e os aneis dos pingos
  const TERRA = `
float b1T = rCz( vPCz.xz * 0.85 + 3.0 ), b2T = rCz( vPCz.xz * 2.1 ), b3T = rCz( vPCz.xz * 6.3 ), b4T = rCz( vPCz.xz * 21.0 ), aT = b1T * 0.54 + b2T * 0.30 + b3T * 0.12 + b4T * 0.04, poT = smoothstep( 0.640, 0.668, aT ), umT = smoothstep( 0.44, 0.640, aT );
diffuseColor.rgb = min( mix( dot( diffuseColor.rgb, vec3( 0.3333 ) ) * vec3( 1.16, 0.98, 0.80 ), diffuseColor.rgb, 0.45 ), vec3( 0.105, 0.088, 0.066 ) ) * ( 0.30 + 0.42 * b2T + 0.46 * b3T + 0.42 * b4T ) * mix( 1.0, 0.44, umT );
#ifdef BORDA_CZ
float boT = abs( vLCz ) + ( b2T - 0.5 ) * 0.30 + ( b3T - 0.5 ) * 0.36 + ( b4T - 0.5 ) * 0.16; if ( boT > 1.0 ) discard; diffuseColor.rgb *= mix( 1.0, 0.45, smoothstep( 0.72, 1.0, boT ) );
#endif
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.006, 0.007, 0.007 ), poT );
`, ONDA = `
{ vec2 aP = anelCz( vPCz.xz ) * poT * 0.26 * smoothstep( 14.0, 4.0, length( vViewPosition ) ); normal = normalize( normal + ( viewMatrix * vec4( aP.x, 0.0, aP.y, 0.0 ) ).xyz ); }
`, CEU = `reflectedLight.indirectSpecular += poT * vec3( 0.034, 0.055, 0.098 ) * ( 0.10 + 0.90 * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 2.2 ) );
`, LAJE = `
{ float a1 = rCz( vPCz.xz * 3.1 ), a2 = rCz( vPCz.xz * 13.0 ), a3 = rCz( vPCz.xz * 1.3 + 4.0 ), rL = 1.0 - smoothstep( 0.020, 0.052, vPCz.y ); diffuseColor.rgb *= ( 0.56 + 0.46 * a1 + 0.28 * a2 ) * mix( 1.0, 0.42, rL ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.021, 0.029, 0.011 ), smoothstep( 0.46, 0.78, a3 * 0.55 + a2 * 0.45 ) * 0.72 ); }
`;
  const PAREDE = `vec2 uvT = vUv; float tabA = vUv.y * 16.0, tab = floor( tabA ), bvT = tabA - tab, xP = vNCz.z > 0.5 ? vPCz.x : vPCz.z + 90.0, hT = hCz( vec2( tab, floor( xP / 60.0 ) ) ), emA = xP / 4.3 + hT * 7.0, em = floor( emA ), hP = hCz( vec2( tab * 1.7, em ) ), fT = 1.0 - smoothstep( 0.30, 0.85, fwidth( tabA ) ); uvT.x += hP * 3.7;
`, PAREDE2 = `
float djT = min( emA - em, 1.0 - emA + em ) * 4.3, n1T = rCz( vec2( xP * 0.42, vPCz.y * 0.5 + 7.0 ) );
#ifdef LEVE_CZ
float n2T = n1T, n3T = hP;
#else
float n2T = rCz( vec2( xP * 2.3, vPCz.y * 1.1 ) ), n3T = rCz( vec2( xP * 5.2, vPCz.y * 0.34 ) );
#endif
diffuseColor.rgb *= 0.80 + 0.38 * hP;
diffuseColor.rgb *= mix( 1.0, mix( 0.36, 1.0, smoothstep( 0.0, 0.014, djT ) ), fT );
diffuseColor.rgb *= mix( 0.93, mix( 0.34, 1.0, smoothstep( 0.0, 0.17, 1.0 - bvT ) ) * ( 1.0 + 0.16 * smoothstep( 0.12, 0.02, bvT ) ), fT );
float sujT = smoothstep( 1.35, 0.25, vPCz.y - 0.55 * n2T ) * 0.62 + smoothstep( 4.2, 6.7, vPCz.y ) * smoothstep( 0.40, 0.85, n3T ) * 0.60 + smoothstep( 0.50, 0.80, n1T * 0.7 + n2T * 0.3 ) * 0.50;
diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.018, 0.020, 0.014 ), min( sujT, 0.80 ) );
`, INCLINA = `
{ vec3 cV = ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz, lV = normalize( cross( cV, normal ) );
normal = normalize( normal + cV * ( 0.07 + 0.12 * ( hT - 0.5 ) + ( rCz( vec2( xP * 0.9 + hP * 40.0, tab ) ) - 0.5 ) * 0.18 - 0.55 * smoothstep( 0.08, 0.0, bvT ) ) * fT + lV * ( rCz( vec2( xP * 1.7, tab * 3.1 ) ) - 0.5 ) * 0.18 * fT ); }
`, TELHA = `
{ vec2 uT = vec2( vUv.x * 3.0 - 0.745, vUv.y * 5.0 ), tT = floor( uT + vec2( 0.5, 0.0 ) ); float lnT = 1.0 - smoothstep( 0.30, 0.85, max( fwidth( uT.x ), fwidth( uT.y ) ) ), rvT = fract( uT.y ), cvT = cos( ( fract( uT.x + 0.5 ) - 0.5 ) * 6.2832 ), hqT = hCz( tT + 3.0 ), hrT = hCz( tT * 1.3 + 17.0 ), luT = dot( diffuseColor.rgb, vec3( 0.3333 ) );
diffuseColor.rgb = mix( diffuseColor.rgb, luT * vec3( 1.10, 0.96, 0.84 ), 0.45 ) * mix( 1.0, 0.58 + 0.66 * hqT, 0.35 + 0.65 * lnT );
diffuseColor.rgb *= mix( 0.84, mix( 1.0, 0.24, smoothstep( 0.78, 0.97, rvT + 0.075 * cvT ) ) * ( 1.0 + 0.30 * smoothstep( 0.11, 0.02, rvT ) ), lnT ) * ( 1.0 - 0.85 * step( 0.988, hrT ) * lnT );
float mT = rCz( vPCz.xz * 0.55 ), mU = rCz( vPCz.xz * 2.4 + 9.0 ), mV = rCz( vPCz.xz * vec2( 7.0, 3.0 ) ); diffuseColor.rgb *= 0.62 + 0.36 * mU + 0.22 * mV; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.020, 0.027, 0.011 ), smoothstep( 0.50, 0.78, mT * 0.65 + mU * 0.35 ) * 0.78 ); }
`, MADEIRA = `
{ float xM = vPCz.x + vPCz.z, a1 = rCz( vec2( xM * 1.9, vPCz.y * 0.9 ) ), a2 = rCz( vec2( xM * 9.0, vPCz.y * 1.3 + 4.0 ) ); float sM = smoothstep( 0.9, 0.12, vPCz.y - 0.35 * a1 ) * 0.55 + smoothstep( 0.45, 0.9, a1 * 0.55 + a2 * 0.45 ) * 0.55; diffuseColor.rgb = mix( diffuseColor.rgb * 0.92, vec3( 0.040, 0.036, 0.026 ), min( sM, 0.7 ) ); }
`;
  let EXT = null;
  function velha(m, tipo) {
    if (!m || m.userData.velha) return m; m.userData.velha = true; m.extensions = Object.assign({}, m.extensions, { derivatives: true }); const f1 = forte();
    if (tipo === 'terra' && EXT && !m.envMap) { m.envMap = EXT.tex.ceuNoite(); m.envMapIntensity = 1.5; }
    m.onBeforeCompile = sh => {
      const C = THREE.ShaderChunk, uvT = s => s.replace(/vUv/g, 'uvT'); let f = sh.fragmentShader, extra = ''; const troca = (a, b) => { f = f.replace('#include <' + a + '>', b.replace('@', '#include <' + a + '>')); };
      sh.vertexShader = 'varying vec3 vPCz, vNCz;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPCz = ( modelMatrix * vec4( position, 1.0 ) ).xyz; vNCz = abs( normal );');
      if (tipo === 'parede') { troca('map_fragment', PAREDE + uvT(C.map_fragment) + PAREDE2); troca('roughnessmap_fragment', uvT(C.roughnessmap_fragment)); troca('normal_fragment_maps', uvT(C.normal_fragment_maps) + (f1 ? INCLINA : '')); }
      else if (tipo === 'telha') { troca('map_fragment', '@\n' + TELHA); troca('normal_fragment_maps', '@\nnormal = normalize( mix( geometryNormal, normal, 0.58 ) );'); troca('lights_fragment_end', '@\nreflectedLight.directSpecular *= mix( 0.30, 0.07, smoothstep( 2.0, 11.0, length( vViewPosition ) ) );'); }
      else if (tipo === 'terra') { extra = ANEIS + '#ifdef BORDA_CZ\nvarying float vLCz;\n#endif\n'; sh.vertexShader = '#ifdef BORDA_CZ\nattribute float lado;\nvarying float vLCz;\n#endif\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef BORDA_CZ\nvLCz = lado;\n#endif'); troca('map_fragment', '@\n' + TERRA); troca('roughnessmap_fragment', '@\nroughnessFactor = mix( mix( max( roughnessFactor, 0.82 ), 0.60, umT ), 0.06, smoothstep( 0.80, 1.0, poT ) );'); troca('normal_fragment_maps', '@\nnormal = normalize( mix( geometryNormal, normal, 0.50 * ( 1.0 - poT ) ) );' + (f1 ? ONDA : '')); troca('lights_fragment_end', '@\nreflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( mix( 0.03, 0.40, smoothstep( 0.90, 1.0, poT ) ) ) );\n' + CEU); }
      else if (tipo === 'poca') { extra = ANEIS + 'varying vec2 vUCz;\n'; sh.vertexShader = 'varying vec2 vUCz;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvUCz = uv;'); troca('map_fragment', '@\nfloat dP = length( vUCz ) + ( rCz( vPCz.xz * 3.4 ) - 0.5 ) * 0.55 + ( rCz( vPCz.xz * 12.0 ) - 0.5 ) * 0.14, poT = smoothstep( 0.94, 0.84, dP ); diffuseColor.a *= poT;'); if (f1) troca('normal_fragment_maps', '@\n' + ONDA); troca('lights_fragment_end', '@\nreflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( 0.40 ) );\n' + CEU); }
      else if (tipo === 'casca') troca('lights_fragment_end', '@\nreflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( 0.035 ) );');
      else { troca('map_fragment', '@\n' + (tipo === 'laje' ? LAJE : MADEIRA)); troca('lights_fragment_end', '@\nreflectedLight.directSpecular = min( reflectedLight.directSpecular, vec3( 0.05 ) );'); }
      if (extra) sh.uniforms.uTempoCz = EXT ? EXT.vento : { value: 0 }; sh.fragmentShader = (f1 ? '' : '#define LEVE_CZ\n') + RUIDO + extra + f;
    };
    m.customProgramCacheKey = () => 'casarao6_' + tipo + (f1 ? '' : 'L'); m.needsUpdate = true; return m;
  }
  // madeira pintada de branco descascando (no lugar das bolinhas escuras de antes)
  let TR = null;
  function remate() {
    if (TR) return TR;
    const D = forte() ? 512 : 256; TR = J.textura(D, D, (g, w, h) => {
      const r = J.rng(8821), im = g.createImageData(w, h), d = im.data, oit = [5, 17, 41, 83, 128].map(n => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = r(); return (x, y) => { const X = x / w * n % n, Y = y / h * n % n, i = X | 0, j = Y | 0, u = sv(X - i), v = sv(Y - j), A = a[j * n + i], B = a[j * n + (i + 1) % n], C = a[(j + 1) % n * n + i], E = a[(j + 1) % n * n + (i + 1) % n]; return mix(mix(A, B, u), mix(C, E, u), v); }; });
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const f = oit[4](x, y), m = oit[2](x, y), onde = oit[0](x, y), n = onde * 0.30 + oit[1](x, y) * 0.26 + m * 0.24 + oit[3](x, y) * 0.20, lasca = sv((n - 0.635) / 0.022), borda = sv((n - 0.612) / 0.02) * (1 - lasca), craca = sv((Math.abs(oit[3](x * 0.5, y * 2.1) - 0.5) - 0.012) / 0.03), fio = 0.84 + 0.26 * oit[3](x * 2.3, y * 0.3), k = (y * w + x) * 4, p = (0.90 + 0.12 * f) * (0.90 + 0.14 * m) * (1 - 0.22 * borda) * mix(0.80, 1, craca), gr = (r() - 0.5) * 7;
        d[k] = mix(176 * p, 112 * fio, lasca) + gr; d[k + 1] = mix(171 * p, 103 * fio, lasca) + gr; d[k + 2] = mix(157 * p, 91 * fio, lasca) + gr; d[k + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }); TR.anisotropy = 8; return TR;
  }
  // rachadura de vidro: buraco escuro com pontas e riscos saindo dele
  let TV = null;
  function vidroQuebrado() {
    if (TV) return TV;
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = J.rng(519);
    for (let q = 0; q < 2; q++) { // um canto que caiu (buraco torto, preso na moldura) e as rachaduras que sairam dele
      const ox = q * 128, cx = ox + (q ? 96 : 34), cy = q ? 92 : 30, P = [], n = 10; for (let k = 0; k < n; k++) { const a = k / n * TAU + (r() - 0.5) * 0.45, R = 27 + r() * r() * 46; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R * 0.86, a, R]); }
      g.save(); g.beginPath(); g.rect(ox + 1, 1, 126, 126); g.clip(); g.strokeStyle = 'rgba(178,196,214,.42)'; g.lineWidth = 0.8; P.forEach(([x, y, a, R]) => { if (R < 38) return; let X = x, Y = y, b = a; g.beginPath(); g.moveTo(X, Y); for (let s = 0; s < 6; s++) { b += (r() - 0.5) * 0.34; X += Math.cos(b) * (14 + r() * 16); Y += Math.sin(b) * (14 + r() * 16); g.lineTo(X, Y); if (s === 1 && r() < 0.6) { g.lineTo(X + Math.cos(b + 0.9) * 22, Y + Math.sin(b + 0.9) * 22); g.moveTo(X, Y); } } g.stroke(); });
      g.beginPath(); P.forEach(([x, y], k) => k ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = 'rgba(1,2,4,.97)'; g.fill(); g.strokeStyle = 'rgba(190,206,222,.55)'; g.lineWidth = 1.0; g.stroke(); g.restore();
    }
    TV = new THREE.CanvasTexture(c); TV.encoding = THREE.sRGBEncoding; TV.anisotropy = 4; return TV;
  }

  // ---------------------------------------------------------------- frontao: telhadinho de duas aguas no meio da fachada, com a janela redonda do sotao
  function frontao(E, L, m, o) {
    const { HX, CD, ye, yr, e } = o, k0 = (yr - ye) / (CD / 2 + e), yp = ye + 3.55, s = 0.96, zf = CD + 0.62, zp = CD + 0.03, principal = z => ye + (CD + e - z) * k0, yb = principal(zf), dx = (yp - yb) / s, zc = CD + e - (yp - ye) / k0, ang = Math.atan(s), comp = dx * Math.hypot(1, s);
    // parede do triangulo (as tabuas continuam as de baixo) com o furo redondo
    const y0 = 6.45, wf = (yp - 0.08 - y0) / s, yj = 8.02, rj = 0.50, sh = new THREE.Shape(); sh.moveTo(-wf, y0); sh.lineTo(wf, y0); sh.lineTo(0, yp - 0.08); sh.closePath(); const fu = new THREE.Path(); fu.absarc(0, yj, rj, 0, TAU, true); sh.holes.push(fu);
    const gp = new THREE.ShapeGeometry(sh, 28), uv = gp.attributes.uv, po = gp.attributes.position; for (let k = 0; k < uv.count; k++) uv.setXY(k, (po.getX(k) + HX) / 3.2, po.getY(k) / 3.2); L.add(m.fach, gp, HX, 0, zp, 0);
    // as duas aguas (triangulos que morrem no telhado grande), cumeeira, forro da aba e as tabuas da ponta
    for (const l of [-1, 1]) {
      const A = V3(HX + l * dx, yb, zf), B = V3(HX, yp, zf), C = V3(HX, yp, zc), n = V3(l * s, 1, 0).normalize(), g = new THREE.BufferGeometry(), ord = l < 0 ? [A, B, C] : [B, A, C], P = [], N = [], U = []; ord.forEach(p => { P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(p.z, (p.y - yb) * Math.hypot(1, 1 / s) / 1.75); });
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); const v = V3().subVectors(ord[1], ord[0]).cross(V3().subVectors(ord[2], ord[0])); g.setIndex(v.dot(n) > 0 ? [0, 1, 2] : [0, 2, 1]); L.add(m.telha, g, 0, 0, 0, 0);
      const mx = HX + l * dx / 2, my = (yp + yb) / 2; L.add(m.forro, o.uvMetro(new THREE.BoxGeometry(comp, 0.03, 0.62), 1.2), mx - l * 0.03, my - 0.05, CD + 0.31, 0, null, 0, -l * ang);
      L.add(m.rem, o.uvMetro(new THREE.BoxGeometry(comp + 0.16, 0.25, 0.045), 1), mx - l * 0.05, my - 0.09, zf + 0.012, 0, null, 0, -l * ang); L.add(m.rem, o.uvMetro(new THREE.BoxGeometry(comp + 0.20, 0.06, 0.10), 1), mx, my + 0.05, zf + 0.02, 0, null, 0, -l * ang);
      L.add(m.rem, o.uvMetro(new THREE.BoxGeometry(comp - 0.3, 0.13, 0.03), 1), HX + l * (dx - 0.35) / 2, (yp - 0.24 + yb) / 2 - 0.10, zp + 0.02, 0, null, 0, -l * ang); // friso junto da parede
    }
    o.cume(V3(HX, yp - 0.02, zf), V3(HX, yp - 0.02, zc + 0.2));
    // enfeite de madeira na ponta: travessa, pendural e raios; lanca de madeira la em cima
    const yt = yp - 0.98, lt = (yp - yt) / s; L.caixa(m.rem, lt * 2 - 0.1, 0.10, 0.05, HX, yt, zf - 0.02); L.caixa(m.rem, 0.10, 1.02, 0.06, HX, yp - 0.52, zf - 0.02); [-0.62, -0.31, 0.31, 0.62].forEach(x => { const h = 0.98 - Math.abs(x) * s - 0.06; L.caixa(m.rem, 0.05, h, 0.035, HX + x, yt + h / 2, zf - 0.02); }); L.add(m.rem, new THREE.SphereGeometry(0.075, 10, 8), HX, yt - 0.11, zf - 0.02, 0);
    L.add(m.rem, new THREE.LatheGeometry([[0.0, 0], [0.085, 0], [0.085, 0.14], [0.045, 0.20], [0.095, 0.32], [0.045, 0.43], [0.05, 0.50], [0.0, 1.12]].map(p => new THREE.Vector2(p[0], p[1])), 10), HX, yp - 0.02, zf - 0.02, 0);
    // janela redonda: aro, cruzeta, vidro e o escuro de dentro
    const aro = new THREE.TorusGeometry(rj + 0.05, 0.065, 8, forte() ? 36 : 22); aro.scale(1, 1, 0.75); L.add(m.rem, aro, HX, yj, zp + 0.03, 0); const aro2 = new THREE.TorusGeometry(rj * 0.40, 0.018, 6, 20); L.add(m.rem, aro2, HX, yj, zp - 0.03, 0);
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + PI / 8, r0 = rj * 0.40, r1 = rj; L.add(m.rem, o.uvMetro(new THREE.BoxGeometry(r1 - r0, 0.028, 0.03), 1), HX + Math.cos(a) * (r0 + r1) / 2, yj + Math.sin(a) * (r0 + r1) / 2, zp - 0.03, 0, null, 0, a); }
    L.add(m.vidro, new THREE.CircleGeometry(rj, 28), HX, yj, zp - 0.05, 0); if (m.escuro) L.add(m.escuro, new THREE.BoxGeometry(rj * 2.2, rj * 2.2, 0.5), HX, yj, zp - 0.36, 0);
    L.caixa(m.rem, rj * 2 + 0.5, 0.06, 0.13, HX, yj - rj - 0.16, zp + 0.05);
    // de vez em quando alguem anda la dentro com uma luz fraca: a sombra entra, para no meio, vira a cabeca e vai embora
    const luz = pronto(new THREE.MeshBasicMaterial({ map: J.textura(64, 64, (g, w, h) => { const q = g.createRadialGradient(w * 0.62, h * 0.78, 2, w * 0.55, h * 0.62, w * 0.72); q.addColorStop(0, '#ffe9b8'); q.addColorStop(0.3, '#e59a44'); q.addColorStop(0.7, '#6e3410'); q.addColorStop(1, '#1c0c04'); g.fillStyle = q; g.fillRect(0, 0, w, h); }), fog: true })), sb = pronto(new THREE.MeshBasicMaterial({ map: vulto(), transparent: true, depthWrite: false, fog: false, color: 0x000000 }));
    const q = new THREE.Mesh(new THREE.CircleGeometry(rj * 0.99, 28), luz), v = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.92), sb); q.position.set(HX, yj, zp - 0.085); v.position.set(HX, yj - 0.10, zp - 0.070); q.userData.dinamico = v.userData.dinamico = true; q.name = 'sotao'; v.visible = false; luz.color.setRGB(0, 0, 0);
    q.onBeforeRender = () => {
      const t = E.vento.value, c = (t + 31) % 67 - 44, a = c > 0 && c < 11 ? sv(c / 1.4) * sv((11 - c) / 1.0) * (0.70 + 0.18 * Math.sin(t * 7.3) * Math.sin(t * 4.1) + 0.12 * Math.sin(t * 23) * Math.sin(t * 3.1)) : 0; luz.color.setRGB(0.62 * a, 0.50 * a, 0.38 * a);
      v.visible = a > 0.01; if (v.visible) { const p = c < 3.8 ? mix(-1.05, -0.04, sv((c - 0.6) / 3.2)) : c < 7.6 ? -0.04 : mix(-0.04, 1.1, sv((c - 7.6) / 2.6)); v.position.x = HX + p; v.position.y = yj - 0.10 + 0.014 * Math.sin(c * 5.2) * (c < 3.8 || c > 7.6 ? 1 : 0.1); v.scale.x = c > 5.2 && c < 7.4 ? 0.80 : 1; v.rotation.z = c > 4.4 && c < 7.6 ? 0.30 * sv((c - 4.4) / 0.35) * sv((7.6 - c) / 0.5) : 0; }
    }; o.grupo.add(q, v);
  }
  // o vulto: cabeca lisa, orelhas enormes, pescoco fino e ombros
  let TS = null;
  function vulto() {
    if (TS) return TS; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(64, 40, 15, 20, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(64, 57, 9, 11, 0, 0, TAU); g.fill();
    [-1, 1].forEach(l => { g.beginPath(); g.moveTo(64 + l * 12, 48); g.bezierCurveTo(64 + l * 24, 50, 64 + l * 37, 38, 64 + l * 33, 20); g.bezierCurveTo(64 + l * 27, 17, 64 + l * 18, 26, 64 + l * 12, 32); g.fill(); }); g.fillRect(58, 58, 12, 26); g.beginPath(); g.moveTo(58, 74); g.bezierCurveTo(52, 84, 28, 82, 20, 96); g.lineTo(12, 128); g.lineTo(116, 128); g.lineTo(108, 96); g.bezierCurveTo(100, 82, 76, 84, 70, 74); g.fill(); TS = new THREE.CanvasTexture(c); return TS;
  }
  // caminho de terra: malha em grade, para a borda ficar mordida pela grama
  function caminho(E, lado, z0, z1) {
    const p = [], n = [], u = [], l = [], ix = [], N = Math.ceil((z1 - z0) / 0.5), K = 6; for (let i = 0; i <= N; i++) { const z = mix(z0, z1, i / N), a = lado(z, -1), b = lado(z, 1), m = (a + b) / 2, w = (b - a) / 2; for (let k = 0; k <= K; k++) { const s = (k / K * 2 - 1) * 1.36, x = m + s * w; p.push(x, 0, z); n.push(0, 1, 0); u.push(x / 2.2, z / 2.2); l.push(s); } }
    for (let i = 0; i < N; i++) for (let k = 0; k < K; k++) { const a = i * (K + 1) + k, b = a + K + 1; ix.push(a, b, a + 1, a + 1, b, b + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('lado', new THREE.Float32BufferAttribute(l, 1)); g.setIndex(ix);
    const m = velha(E.M({ map: E.tex.terra(), roughness: 0.8 }), 'terra'); m.defines.BORDA_CZ = ''; const me = new THREE.Mesh(g, m); me.userData.dinamico = true; me.receiveShadow = true; return me;
  }

  // ---------------------------------------------------------------- hera: folhas de cinco pontas pintadas (dois cachos cheios e dois ramos soltos)
  let TH = null, mHera = null;
  function folhasHera() {
    if (TH) return TH; const { tela, texAlfa } = J.plantas3D._, S = forte() ? 2 : 1, r = J.rng(9091), cC = tela(256 * S, 256 * S), cN = S > 1 ? tela(256 * S, 256 * S) : null, gC = cC.getContext('2d'), gN = cN && cN.getContext('2d'); gC.scale(S, S); if (gN) { gN.scale(S, S); gN.fillStyle = 'rgb(128,128,255)'; gN.fillRect(0, 0, 256, 256); }
    const rgb = (c, k) => `rgb(${lim(c[0] * k, 0, 255) | 0},${lim(c[1] * k, 0, 255) | 0},${lim(c[2] * k, 0, 255) | 0})`, nor = (x, y) => { const z = 1 / Math.hypot(x, y, 1); return `rgb(${(x * z * 0.5 + 0.5) * 255 | 0},${(y * z * 0.5 + 0.5) * 255 | 0},${(z * 0.5 + 0.5) * 255 | 0})`; };
    const traca = (g, l, meia) => { const P = (a, R) => [Math.cos(a) * R * l, Math.sin(a) * R * l], c = (n, rn, a, R) => g.quadraticCurveTo(...P(n, rn), ...P(a, R)); g.beginPath(); g.moveTo(0, 0); if (meia) g.lineTo(...P(0, 1)); else { c(-2.75, 0.36, -2.15, 0.60); c(-1.58, 0.36, -1.02, 0.82); c(-0.46, 0.40, 0, 1); } c(0.46, 0.40, 1.02, 0.82); c(1.58, 0.36, 2.15, 0.60); c(2.75, 0.36, PI, 0); g.closePath(); };
    const folha = (x, y, a, l, cor, k) => {
      gC.save(); gC.translate(x, y); gC.rotate(a); gC.lineJoin = 'round'; gC.globalCompositeOperation = 'source-atop'; gC.fillStyle = 'rgba(2,5,2,.52)'; gC.save(); gC.translate(l * 0.04, 0); gC.scale(1.2, 1.2); traca(gC, l); gC.fill(); gC.restore(); gC.globalCompositeOperation = 'source-over';
      const q = gC.createRadialGradient(0, 0, 0, l * 0.2, 0, l); q.addColorStop(0, rgb(cor, k * 1.18)); q.addColorStop(0.5, rgb(cor, k)); q.addColorStop(1, rgb(cor, k * 0.70)); gC.fillStyle = gC.strokeStyle = q; gC.lineWidth = l * 0.12; traca(gC, l); gC.fill(); gC.stroke(); gC.fillStyle = 'rgba(0,6,0,.20)'; traca(gC, l, true); gC.fill();
      gC.strokeStyle = `rgba(196,208,158,${0.32 * Math.min(1, k)})`; gC.lineWidth = Math.max(0.4, l * 0.04); gC.beginPath(); [[0, 0.92], [-1.02, 0.70], [1.02, 0.70], [-2.15, 0.46], [2.15, 0.46]].forEach(([b, R]) => { gC.moveTo(0, 0); gC.lineTo(Math.cos(b) * R * l, Math.sin(b) * R * l); }); gC.stroke(); gC.restore();
      if (gN) { const tx = (r() - 0.5) * 0.9, ty = (r() - 0.5) * 0.9, sx = Math.sin(a) * 0.34, sy = Math.cos(a) * 0.34; gN.save(); gN.translate(x, y); gN.rotate(a); gN.lineJoin = 'round'; gN.fillStyle = gN.strokeStyle = nor(tx + sx, ty + sy); gN.lineWidth = l * 0.12; traca(gN, l); gN.fill(); gN.stroke(); gN.fillStyle = nor(tx - sx, ty - sy); traca(gN, l, true); gN.fill(); gN.restore(); }
    };
    const tom = () => { const v = r(), q = r(); return q < 0.05 ? [98 + v * 16, 82 + v * 12, 44] : q < 0.08 ? [84, 58 + v * 12, 38] : [58 * (0.8 + v * 0.45), 84 * (0.86 + v * 0.30), 44 * (0.8 + v * 0.4)]; }, quadro = (x, y, f) => { const G = gN ? [gC, gN] : [gC]; G.forEach(g => { g.save(); g.beginPath(); g.rect(x + 1.2, y + 1.2, 125.6, 125.6); g.clip(); }); f(); G.forEach(g => g.restore()); };
    [[0, 0], [128, 0]].forEach(([ox, oy]) => quadro(ox, oy, () => { const N = 40; for (let k = 0; k < N; k++) { const t = k / N, R = Math.sqrt(1 - t * 0.985) * 45 * (0.82 + r() * 0.3), a = k * 2.4 + r() * 0.5, dx = Math.cos(a) * R, dy = Math.sin(a) * R; folha(ox + 64 + dx, oy + 60 + dy * 0.96, PI / 2 - dx / 45 * 1.0 + (r() - 0.5) * 0.9, 13 + r() * 6.5, tom(), 0.52 + 0.46 * t + 0.10 * r()); } }));
    [[0, 128], [128, 128]].forEach(([ox, oy], q) => quadro(ox, oy, () => { const P = []; let x = ox + 64, y = oy + 128, a = -PI / 2; for (let s = 0; s <= 10; s++) { P.push([x, y]); a = -PI / 2 + Math.sin(s * 0.9 + q * 2) * 0.32; x += Math.cos(a) * 11.6; y += Math.sin(a) * 11.6; } gC.strokeStyle = '#6a5038'; gC.lineCap = 'round'; for (let s = 0; s < 10; s++) { gC.lineWidth = 2.4 - s * 0.16; gC.beginPath(); gC.moveTo(...P[s]); gC.lineTo(...P[s + 1]); gC.stroke(); } for (let s = 0; s < 10; s++) for (let d = 0; d < (s % 3 === q ? 2 : 1); d++) { const l = (s + d + q) % 2 ? 1 : -1, c = mix(13, 5, s / 10) * (0.8 + r() * 0.5), L = mix(19, 9, s / 10) * (0.85 + r() * 0.3), px = P[s][0] + l * c, py = P[s][1] - 2 + r() * 5; gC.strokeStyle = '#5a5a34'; gC.lineWidth = 0.9; gC.beginPath(); gC.moveTo(...P[s]); gC.lineTo(px, py); gC.stroke(); folha(px, py, l > 0 ? 0.75 + (r() - 0.5) * 0.8 : PI - 0.75 + (r() - 0.5) * 0.8, L, tom(), 0.74 + r() * 0.36); } }));
    const cor = texAlfa(cC, 0.42, [[0, 0.5, 0.5, 1], [0.5, 0.5, 1, 1], [0, 0, 0.5, 0.5], [0.5, 0, 1, 0.5]]); let rel = null; if (cN) { rel = new THREE.CanvasTexture(cN); rel.anisotropy = 4; rel.wrapS = rel.wrapT = THREE.ClampToEdgeWrapping; } return TH = { cor, rel };
  }
  // os ramos sobem pela parede (desviando das janelas): em baixo e no meio, cachos cheios; nas pontas, ramos soltos
  function hera(E, o, faixas) { // faixas: [{ mt, x0, x1, alto, n, vaos }] na parede de cada fachada
    const PL = J.plantas3D; if (!PL) return; const A = folhasHera(), { Malha, ramo } = PL._, j = new Malha(), Q = [[0.006, 0.506, 0.494, 0.994], [0.506, 0.506, 0.994, 0.994], [0.006, 0.006, 0.494, 0.494], [0.506, 0.006, 0.994, 0.494]], p = V3(), n = V3(), nm = new THREE.Matrix3(), f = forte();
    faixas.forEach((b, bi) => {
      const r = J.rng(6100 + bi * 37), livre = (x, y) => !b.vaos.some(v => x > v[0] && x < v[2] && y > v[1] && y < v[3]); nm.getNormalMatrix(b.mt);
      const folha = (x, y, s, a, qd, k, z) => {
        const D = Q[qd], tx = (r() - 0.5) * 0.7, ty = (r() - 0.6) * 0.5, i = j.p.length / 3, c = Math.cos(a), t = Math.sin(a), e = r() < 0.5 ? -1 : 1;
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([u, v], q) => { const lx = (u * c - v * t) * s, ly = (u * t + v * c) * s; p.set(x + lx, y + ly, Math.max(0.012, z - (lx * tx + ly * ty) * 0.7)).applyMatrix4(b.mt); n.set(tx + u * 0.22, ty + 0.16 + v * 0.18, 1).applyMatrix3(nm).normalize(); j.v(p, n, (u * e < 0) ? D[0] : D[2], q < 2 ? D[1] : D[3], k); }); j.q(i, i + 1, i + 2, i + 3);
      };
      const haste = (x, y, a, alto, prof) => {
        const pts = [], y0 = y; let q = 0; for (; q < 60 && y < alto; q++) {
          pts.push(V3(x, y, 0.018).applyMatrix4(b.mt)); a += (r() - 0.5) * 0.8 + (PI / 2 - a) * 0.14; let nx = x + Math.cos(a) * 0.17, ny = y + Math.sin(a) * 0.17; if (nx < b.x0 - 0.2) a = mix(a, 0.4, 0.6); if (nx > b.x1 + 0.2) a = mix(a, PI - 0.4, 0.6); if (!livre(nx, ny)) { a = r() < 0.5 ? 0.1 : PI - 0.1; nx = x + Math.cos(a) * 0.17; ny = y + 0.02; if (!livre(nx, ny)) break; } x = nx; y = ny;
          const u = prof ? 0.66 + 0.34 * q / 12 : (y - y0) / Math.max(0.5, alto - y0), som = 0.74 + 0.34 * r();
          if (u < 0.60 && r() < 1.15 - u) { folha(x + (r() - 0.5) * 0.24, y + (r() - 0.5) * 0.2, (0.19 + r() * 0.10) * (f ? 1 : 1.25), (r() - 0.5) * 1.0, r() < 0.5 ? 0 : 1, som, 0.04 + r() * 0.08); if (f && r() < 0.62 - u) folha(x + (r() - 0.5) * 0.52, y + (r() - 0.5) * 0.3, 0.17 + r() * 0.08, (r() - 0.5) * 1.2, r() < 0.5 ? 0 : 1, som * 0.7, 0.03); }
          else if (q % 2 === 0) folha(x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, mix(0.20, 0.13, Math.min(1, u)) * (0.85 + r() * 0.3), a - PI / 2 + (r() - 0.5) * 0.3, r() < 0.5 ? 2 : 3, som * 1.04, 0.03 + r() * 0.03);
          if (prof < 2 && r() < 0.095) haste(x, y, a + (r() < 0.5 ? 1.0 : -1.0), Math.min(b.alto, y + 0.5 + r() * 1.5), prof + 1);
        }
        if (pts.length > 2) { const sel = (_, i) => i % 2 === 0 || i === pts.length - 1; ramo(j, pts.filter(sel), pts.map((_, i) => mix(prof ? 0.007 : 0.014, 0.004, i / pts.length)).filter(sel), 3, { uv: [0.25, 0.012, 0.254, 0.05], som: 0.9 }); folha(x + Math.cos(a) * 0.10, y + Math.sin(a) * 0.10, 0.13, a - PI / 2, 2, 1, 0.03); }
      };
      const nh = Math.round(b.n * (f ? 1 : 0.7)); for (let k = 0; k < nh; k++) haste(mix(b.x0, b.x1, (k + r()) / nh), b.y0 || 0.05, PI / 2 + (r() - 0.5) * 0.9, b.alto * (0.30 + 0.70 * Math.pow(r(), 0.8)), 0);
    });
    if (!j.i.length) return; if (!mHera) { mHera = PL.folhagem(E, { map: A.cor, rel: A.rel, rug: 0.55, forca: 0, base: 0, treme: 0.007, gente: '0.45' }); mHera.color.setRGB(1.10, 1.12, 1.08); } const me = new THREE.Mesh(j.geo(), mHera); me.name = 'hera'; me.userData.dinamico = true; me.receiveShadow = true; me.castShadow = false; o.grupo.add(me);
  }

  // ---------------------------------------------------------------- cadeira de balanco: branca, na varanda, e balanca sozinha quando quer
  function cadeira(E, o, x, y, z, ry) {
    const j = new o.Juntar(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), um = V3(1, 1, 1), pau = (a, b, w, d) => { const A = V3(...a), B = V3(...b), g = o.uvMetro(new THREE.BoxGeometry(w, A.distanceTo(B), d || w), 0.8); q.setFromUnitVectors(V3(0, 1, 0), V3().subVectors(B, A).normalize()); m4.compose(A.add(B).multiplyScalar(0.5), q, um); j.add(g, m4); g.dispose(); }, R = 1.35;
    for (const l of [-0.25, 0.25]) {
      let ant = null; for (let k = 0; k <= 10; k++) { const a = mix(-0.40, 0.34, k / 10), p = [l, R - R * Math.cos(a) + 0.022, R * Math.sin(a)]; if (ant) pau(ant, p, 0.034, 0.045); ant = p; }
      pau([l, 0.03, 0.20], [l, 0.66, 0.23], 0.036); pau([l, 0.05, -0.23], [l, 0.52, -0.25], 0.036); pau([l, 0.52, -0.25], [l, 1.18, -0.43], 0.036); pau([l * 1.06, 0.675, 0.28], [l * 1.06, 0.675, -0.30], 0.075, 0.024); pau([l, 0.24, 0.20], [l, 0.24, -0.23], 0.022); pau([l, 0.40, 0.23], [l, 0.40, -0.24], 0.030, 0.05);
    }
    for (let k = 0; k < 6; k++) pau([-0.27, 0.435, 0.24 - k * 0.092], [0.27, 0.435 - k * 0.004, 0.24 - k * 0.092], 0.018, 0.078); // assento
    for (let k = 0; k < 6; k++) { const u = -0.185 + k * 0.074; if (k === 4) { pau([u, 0.56, -0.262], [u + 0.012, 0.79, -0.318], 0.036, 0.013); continue; } pau([u, 0.56, -0.262], [u, 1.10, -0.408], 0.036, 0.013); } // encosto (uma ripa quebrada)
    pau([-0.25, 0.56, -0.262], [0.25, 0.56, -0.262], 0.05, 0.024); pau([-0.25, 1.12, -0.414], [0.25, 1.12, -0.414], 0.11, 0.024); pau([-0.25, 0.20, 0.205], [0.25, 0.20, 0.205], 0.024);
    const g = new THREE.Group(), piv = new THREE.Group(), me = new THREE.Mesh(j.geo(), velha(E.M({ map: remate(), roughness: 0.8 }), 'madeira')); g.position.set(x, y, z); g.rotation.y = ry; g.name = 'cadeiraBalanco'; piv.position.y = R; me.position.y = -R; me.castShadow = me.receiveShadow = true; me.userData.dinamico = true; piv.add(me); g.add(piv); o.grupo.add(g); const pw = V3(), pc = V3(); let lado = 0, visto = -1;
    me.onBeforeRender = (rn, cn, cam) => {
      const t = E.vento.value, a = 0.165 * Math.pow(Math.max(0, Math.sin(t * 0.115 + 1.2)), 1.4) + 0.006, th = a * Math.sin(t * 2.05); piv.rotation.x = th; piv.position.z = R * th; g.updateMatrixWorld(true);
      // rangido baixinho quando troca de lado e alguem esta por perto
      const s = Math.cos(t * 2.05) > 0 ? 1 : -1; if (s !== lado) { lado = s; if (t !== visto && a > 0.045 && J.partida && J.partida.ativo && J.audio && J.audio.som) { visto = t; g.getWorldPosition(pw); cam.getWorldPosition(pc); if (pw.distanceTo(pc) < 9) J.audio.som('rangido', { x: pw.x, y: pw.y + 0.4, z: pw.z }, 0.05 + a * 0.35); } }
    };
    return g;
  }

  // ---------------------------------------------------------------- tudo junto
  function enfeita(E, L, m, o) {
    velha(m.fach, 'parede'); velha(m.telha, 'telha'); velha(m.rem, 'madeira'); frontao(E, L, m, o);
    const r = J.rng(4040), { fachadas, JB, JC, HX, CD, CW } = o, vaos = f => f.baixo.map(x => [x - JB.w / 2 - 0.28, JB.y - JB.h / 2 - 0.30, x + JB.w / 2 + 0.28, JB.y + JB.h / 2 + 0.34]).concat(f.cima.map(x => [x - JC.w / 2 - 0.26, JC.y - JC.h / 2 - 0.26, x + JC.w / 2 + 0.26, JC.y + JC.h / 2 + 0.34]), f.portas.map(x => [x - 1.0, -1, x + 1.0, 3.2]));
    // tabuas pregadas nas janelas
    const prega = (mt, x, d, n, torto) => { for (let k = 0; k < n; k++) { const y = d.y + d.h * (0.34 - 0.68 * (n > 1 ? k / (n - 1) : 0.5)) + (r() - 0.5) * 0.12, a = (r() - 0.5) * torto, w = d.w + 0.34 + r() * 0.22, dx = (r() - 0.5) * 0.12; L.add(m.tabuas, o.uvMetro(new THREE.BoxGeometry(w, 0.15 + r() * 0.04, 0.026), 1.1), x + dx, y, 0.066 + k * 0.004, 0, mt, 0, a); [-1, 1].forEach(l => L.add(m.calha, new THREE.CylinderGeometry(0.009, 0.009, 0.012, 6), x + dx + l * (w / 2 - 0.09) * Math.cos(a), y + l * (w / 2 - 0.09) * Math.sin(a), 0.084 + k * 0.004, 0, mt, PI / 2)); } };
    const lista = [[0, 'baixo', 0, 3, 0.34], [0, 'cima', 2, 2, 0.95], [0, 'cima', 4, 3, 0.30], [1, 'baixo', 1, 4, 0.26], [1, 'cima', 3, 2, 0.9], [2, 'baixo', 2, 3, 0.4], [3, 'baixo', 1, 3, 0.34], [3, 'cima', 0, 2, 0.8]];
    const ig = m.vq || (m.vq = pronto(new THREE.MeshStandardMaterial({ map: vidroQuebrado(), transparent: true, depthWrite: false, roughness: 0.25, metalness: 0 }))), cacos = new o.Juntar(), m4 = new THREE.Matrix4();
    fachadas.forEach((f, fi) => {
      if (o.soFrente && !f.frente) return; lista.filter(q => q[0] === fi).forEach(([, qual, i, n, t]) => prega(f.mt, f[qual][i], qual === 'baixo' ? JB : JC, n, t));
      // vidros quebrados: alguns quadradinhos do caixilho
      [['baixo', JB], ['cima', JC]].forEach(([qual, d]) => f[qual].forEach(x => { if (f.acesas.includes(x) && qual === 'cima') return; for (let c = 0; c < 3; c++) for (let l = 0; l < 4; l++) { if (r() > 0.09) continue; const pw = d.w / 3, ph = d.h / 4, g = new THREE.PlaneGeometry(pw * 0.94, ph * 0.94), uv = g.attributes.uv, q = r() < 0.5 ? 0 : 0.5, vira = r() < 0.5; for (let k = 0; k < 4; k++) uv.setXY(k, q + (vira ? 1 - uv.getX(k) : uv.getX(k)) * 0.5, uv.getY(k)); m4.makeTranslation(x - d.w / 2 + pw * (c + 0.5), d.y - d.h / 2 + ph * (l + 0.5), -0.108).premultiply(f.mt); cacos.add(g, m4); g.dispose(); } }));
    });
    if (!cacos.vazio) { const me = new THREE.Mesh(cacos.geo(), ig); me.name = 'cacos'; me.renderOrder = 1; me.userData.dinamico = true; o.grupo.add(me); }
    const F = fachadas, fx = [{ mt: F[0].mt, x0: 0.1, x1: 2.9, alto: 6.2, n: 11, vaos: vaos(F[0]) }, { mt: F[0].mt, x0: HX - 5.3, x1: HX - 4.2, alto: 5.6, n: 6, vaos: vaos(F[0]) }, { mt: F[0].mt, x0: CW - 2.4, x1: CW - 0.1, alto: 4.4, n: 8, vaos: vaos(F[0]) }]; if (!o.soFrente) fx.push({ mt: F[2].mt, x0: CD - 3.0, x1: CD - 0.1, alto: 5.8, n: 11, vaos: vaos(F[2]) }, { mt: F[1].mt, x0: 0.2, x1: 2.6, alto: 5.0, n: 8, vaos: vaos(F[1]) }, { mt: F[3].mt, x0: 11.6, x1: 15.2, alto: 5.2, n: 10, vaos: vaos(F[3]) }); hera(E, o, fx);
    cadeira(E, o, HX + 2.75, 0.15, CD + 1.30, -0.32); if (o.colisores) o.colisores.push([HX + 2.42, CD + 0.90, HX + 3.10, CD + 1.72]);
  }
  function monta(E) { EXT = E; if (E && E.tex) E.tex.remate = remate; if (E) E.velha = velha; }
  return { monta, enfeita, velha, remate, caminho, _: { hera, folhasHera, cadeira, frontao } };
})();
