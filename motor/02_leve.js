// leve.js — MODO DESEMPENHO (celular muito fraco): so existe quando a pessoa liga (ou quando o aparelho e fraco demais).
//   1. a conta da luz por pixel fica pequena: sem relevo, sem brilho de metal, a mesma lanterna e as mesmas lampadas, cor de cinema numa formula so
//   2. a casa "cozida": tudo o que esta parado num comodo vira UM desenho (as texturas viram folhas de um bloco so, 256 x 256)
//   3. a resolucao sobe e desce sozinha para o jogo nao travar
// Regra: nada aqui muda paredes, portas, esconderijos ou itens. Quem joga junto com um celular forte ve o mesmo lugar.
J.leve = (() => {
  if (!J.desemp || !window.THREE) return null;
  const C = THREE.ShaderChunk, poe = (k, v) => { if (C[k] !== undefined) C[k] = v; };
  // ------------------------------------------------------------------ 1. a luz
  poe('lights_pars_begin', `
uniform bool receiveShadow; uniform vec3 ambientLightColor; uniform vec3 lightProbe[ 9 ];
vec3 getLightProbeIrradiance( const in vec3 lp[ 9 ], const in GeometricContext geometry ) { return vec3( 0.0 ); }
vec3 getAmbientLightIrradiance( const in vec3 a ) { return a; }
#if NUM_DIR_LIGHTS > 0
  struct DirectionalLight { vec3 direction; vec3 color; };
  uniform DirectionalLight directionalLights[ NUM_DIR_LIGHTS ];
  void getDirectionalDirectLightIrradiance( const in DirectionalLight l, const in GeometricContext geometry, out IncidentLight d ) { d.color = l.color; d.direction = l.direction; d.visible = true; }
#endif
#ifdef GENTE
  #define SEGURA( c ) c *= 1.0 / ( 1.0 + 1.1 * ( GENTE ) * max( c.r, max( c.g, c.b ) ) );
#else
  #define SEGURA( c )
#endif
#if NUM_POINT_LIGHTS > 0
  struct PointLight { vec3 position; vec3 color; float distance; float decay; };
  uniform PointLight pointLights[ NUM_POINT_LIGHTS ];
  void getPointDirectLightIrradiance( const in PointLight l, const in GeometricContext geometry, out IncidentLight d ) {
    vec3 v = l.position - geometry.position; float q = inversesqrt( max( dot( v, v ), 0.0004 ) ); d.direction = v * q; d.visible = true;
    float lightDistance = 1.0 / q, a = l.distance > 0.0 ? clamp( 1.0 - lightDistance / l.distance, 0.0, 1.0 ) : 1.0; d.color = l.color * ( l.decay > 1.4 ? a * a : a ); SEGURA( d.color )
  }
#endif
#if NUM_SPOT_LIGHTS > 0
  struct SpotLight { vec3 position; vec3 direction; vec3 color; float distance; float decay; float coneCos; float penumbraCos; };
  uniform SpotLight spotLights[ NUM_SPOT_LIGHTS ];
  #ifndef GENTE
    #define GENTE 0.05
  #endif
  void getSpotDirectLightIrradiance( const in SpotLight l, const in GeometricContext geometry, out IncidentLight d ) {
    vec3 v = l.position - geometry.position; float d2 = max( dot( v, v ), 0.0004 ), q = inversesqrt( d2 ), lightDistance = d2 * q; d.direction = v * q; d.visible = true;
    float c = dot( d.direction, l.direction ), w = clamp( ( 1.0 - c ) / ( 1.0 - l.coneCos ), 0.0, 1.0 ), f;
    if ( l.penumbraCos > 0.999999 ) {
      float k = 1.0 - w, j = clamp( 1.0 - d2 * d2 / ( l.distance * l.distance * l.distance * l.distance + 0.0001 ), 0.0, 1.0 );
      f = ( 1.17 * exp2( - 55.0 * w ) + 0.55 * ( 1.0 - smoothstep( 0.117, 0.240, w ) ) + 0.128 * k * k ) * j * j / ( 1.0 + d2 * 0.045 );
      d.color = l.color * f; d.color *= 1.0 / ( 1.0 + 1.55 * ( GENTE ) * max( d.color.r, max( d.color.g, d.color.b ) ) );
    } else {
      float a = l.distance > 0.0 ? clamp( 1.0 - 1.0 / ( q * l.distance ), 0.0, 1.0 ) : 1.0;
      d.color = l.color * smoothstep( l.coneCos, l.penumbraCos, c ) * ( l.decay > 1.4 ? a * a : a ); d.color *= 1.0 / ( 1.0 + 0.22 * d.color.r ); SEGURA( d.color ) // (luz de cena: segura o branco do papel e da roupa)
    }
  }
#endif
#if NUM_HEMI_LIGHTS > 0
  struct HemisphereLight { vec3 direction; vec3 skyColor; vec3 groundColor; };
  uniform HemisphereLight hemisphereLights[ NUM_HEMI_LIGHTS ];
  vec3 getHemisphereLightIrradiance( const in HemisphereLight h, const in GeometricContext geometry ) { return mix( h.groundColor, h.skyColor, 0.5 * dot( geometry.normal, h.direction ) + 0.5 ); }
#endif`);
  poe('lights_physical_fragment', `
PhysicalMaterial material; material.diffuseColor = diffuseColor.rgb * ( 1.0 - 0.78 * metalnessFactor ); material.specularRoughness = roughnessFactor; material.specularColor = vec3( 0.04 );
#ifdef CLEARCOAT
  material.clearcoat = 0.0; material.clearcoatRoughness = 1.0;
#endif
#ifdef USE_SHEEN
  material.sheenColor = sheen;
#endif`);
  poe('lights_physical_pars_fragment', `
struct PhysicalMaterial {
  vec3 diffuseColor; float specularRoughness; vec3 specularColor;
  #ifdef CLEARCOAT
    float clearcoat; float clearcoatRoughness;
  #endif
  #ifdef USE_SHEEN
    vec3 sheenColor;
  #endif
};
#define MAXIMUM_SPECULAR_COEFFICIENT 0.16
#define DEFAULT_SPECULAR_COEFFICIENT 0.04
void RE_Direct_Physical( const in IncidentLight directLight, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  float n = clamp( dot( geometry.normal, directLight.direction ), 0.0, 1.0 ); reflectedLight.directDiffuse += n * directLight.color * material.diffuseColor;
  #ifdef MOLHADO
    vec3 h = normalize( directLight.direction + geometry.viewDir ); float b = clamp( dot( geometry.normal, h ), 0.0, 1.0 ); b *= b; b *= b; b *= b; b *= b; reflectedLight.directSpecular += n * b * MOLHADO * directLight.color;
  #endif
}
void RE_IndirectDiffuse_Physical( const in vec3 irradiance, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) { reflectedLight.indirectDiffuse += irradiance * material.diffuseColor; }
#define RE_Direct RE_Direct_Physical
#define RE_IndirectDiffuse RE_IndirectDiffuse_Physical
float computeSpecularOcclusion( const in float dotNV, const in float ambientOcclusion, const in float roughness ) { return ambientOcclusion; }`);
  poe('normal_fragment_maps', ''); poe('roughnessmap_fragment', 'float roughnessFactor = roughness;'); poe('metalnessmap_fragment', 'float metalnessFactor = metalness;'); poe('clearcoat_normal_fragment_maps', '');
  // cor de cinema + sRGB numa conta so (a mesma curva do video normal, com erro menor que 1 tom em 255)
  C.tonemapping_pars_fragment = C.tonemapping_pars_fragment.replace(/vec3 ACESFilmicToneMapping\([\s\S]*?return saturate\( color \);\s*\}/, 'vec3 ACESFilmicToneMapping( vec3 color ) { vec3 t = max( color * toneMappingExposure - 0.00324, 0.0 ); t = min( ( t * ( 0.8984 * t + 0.2347 ) ) / ( t * ( 0.8981 * t + 0.2901 ) + 0.06 ), 1.0 ); return mix( vec3( dot( t, vec3( 0.2126, 0.7152, 0.0722 ) ) ), t, 0.80 ); }');
  poe('tonemapping_fragment', '#if defined( TONE_MAPPING )\n\tgl_FragColor.rgb = toneMapping( gl_FragColor.rgb );\n\t#define JA_FILMADO\n#endif'); poe('encodings_fragment', '#ifndef JA_FILMADO\n\tgl_FragColor = linearToOutputTexel( gl_FragColor );\n#endif');
  C.encodings_pars_fragment = C.encodings_pars_fragment.replace(/vec4 sRGBToLinear\([\s\S]*?\n\}/, 'vec4 sRGBToLinear( in vec4 value ) {\n\treturn vec4( value.rgb * ( value.rgb * ( value.rgb * 0.305306 + 0.682171 ) + 0.012523 ), value.a );\n}');

  // mato, chao e arvores de fora: as lampadinhas de dentro nunca chegam la (menos conta por ponto da tela)
  const semLampadas = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <lights_fragment_begin>', C.lights_fragment_begin.replace('( NUM_POINT_LIGHTS > 0 )', '( 0 > 1 )')); };

  // ------------------------------------------------------------------ 2. a casa cozida
  const MP = THREE.Material.prototype, LADO = 256, NULOS = ['emissiveMap', 'aoMap', 'lightMap', 'displacementMap', 'metalnessMap', 'alphaMap'], FORNOS = new Set(), porque = {};
  const nao = (m, s) => { porque[s] = (porque[s] || 0) + 1; return false; };
  const serve = m => {
    if (Array.isArray(m) || !(m.type === 'MeshStandardMaterial' || m.type === 'MeshLambertMaterial' || m.type === 'MeshPhongMaterial')) return nao(m, m.type || 'varios'); if (!m.visible || m.transparent) return nao(m, 'transparente');
    if (m.side === THREE.BackSide || m.fog === false || m.wireframe || m.flatShading || m.polygonOffset || !m.depthWrite || !m.depthTest) return nao(m, 'especial'); if (m.onBeforeCompile !== MP.onBeforeCompile && !m.userData.misto && !m.userData.cozinha) return nao(m, 'shader ' + (m.customProgramCacheKey ? String(m.customProgramCacheKey()).slice(0, 24) : ''));
    if (m.emissive && m.emissive.r + m.emissive.g + m.emissive.b > 0) return nao(m, 'aceso'); if (NULOS.some(k => m[k]) || m.userData.vivo) return nao(m, 'mapa'); const t = m.map; if (t && !(t.image && (t.image.width || t.image.naturalWidth) && !t.image.data) || t && t.encoding !== THREE.sRGBEncoding) return nao(m, 'imagem'); return true;
  };
  const vt = new THREE.Vector3(), nmt = new THREE.Matrix3(), rel = new THREE.Matrix4(), inv = new THREE.Matrix4();
  function criarForno(renderer) {
    const gl = renderer.getContext(), folhas = new Map(), imagens = [null]; let tex = null; // folha 0 = branca (pecas so pintadas)
    const arr = new THREE.DataTexture2DArray(null, LADO, LADO, 1); arr.version = 0;
    const F = {
      r: renderer, arr, cabe: t => folhas.has(t.uuid) || imagens.length < 126,
      folha(t) { if (!t) return 0; const k = t.image; if (!folhas.has(t.uuid)) { let j = imagens.indexOf(k); if (j < 0) { j = imagens.length; imagens.push(k); imagens[j].__vira = t.flipY; } folhas.set(t.uuid, j); } return folhas.get(t.uuid); },
      fecha() {
        const n = imagens.length, niveis = Math.log2(LADO) + 1; tex = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); renderer.state.bindTexture(gl.TEXTURE_2D_ARRAY, tex); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, niveis, gl.RGBA8, LADO, LADO, n);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
        const c = document.createElement('canvas'); c.width = c.height = LADO; const g = c.getContext('2d', { willReadFrequently: false });
        for (let i = 0; i < n; i++) {
          g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, LADO, LADO); if (!i) { g.fillStyle = '#fff'; g.fillRect(0, 0, LADO, LADO); } else { if (imagens[i].__vira) g.setTransform(1, 0, 0, -1, 0, LADO); g.drawImage(imagens[i], 0, 0, LADO, LADO); }
          gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, LADO, LADO, 1, gl.RGBA, gl.UNSIGNED_BYTE, c);
        }
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY); const P = gl.TEXTURE_2D_ARRAY; gl.texParameteri(P, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(P, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(P, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(P, gl.TEXTURE_WRAP_T, gl.REPEAT);
        const p = renderer.properties.get(arr); p.__webglTexture = tex; p.__webglInit = true; p.__version = 0; F.n = n; imagens.length = 1; return F;
      },
      solta() { if (tex) { try { gl.deleteTexture(tex); renderer.properties.remove(arr); } catch (e) {} } tex = null; FORNOS.delete(F); }
    };
    const mats = {}; F.material = (lado, corte) => {
      const k = lado + '|' + corte; if (mats[k]) return mats[k]; const n = mats[k] = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, side: lado, vertexColors: true, alphaTest: corte }), U = { value: arr };
      n.onBeforeCompile = s => {
        s.uniforms.uMapas = U;
        s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aN; varying vec3 vMapa;').replace('#include <uv_vertex>', 'vMapa = vec3( uv, floor( aN.w * 127.0 + 0.5 ) );')
          .replace('#include <color_vertex>', 'float kM = color.a * color.a; vColor = vec4( color.rgb * color.rgb * ( kM * kM * 16.0 ), 1.0 );').replace('#include <beginnormal_vertex>', 'vec3 objectNormal = aN.xyz;');
        s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nprecision mediump sampler2DArray; uniform sampler2DArray uMapas; varying vec3 vMapa;').replace('#include <map_fragment>', 'diffuseColor *= sRGBToLinear( texture( uMapas, vMapa ) );');
      };
      n.customProgramCacheKey = () => 'cozido'; Object.assign(n.userData, { cozido: true, lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return n;
    };
    FORNOS.add(F); return F;
  }
  // a peca no lugar dela (mw) com a cor, a folha e a repeticao da textura escritas nos vertices
  function peca(o, mw, F) {
    const G = o.geometry, m = o.material, P = G.attributes.position, N = G.attributes.normal, U = G.attributes.uv, misto = !!m.userData.misto, K = (misto || m.vertexColors) && G.attributes.color, n = P.count, en = N.normalized ? 1 / 127 : 1, folha = F.folha(m.map);
    const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), cor = new Uint8Array(n * 4); nmt.getNormalMatrix(mw);
    let M = null; if (m.map) { if (m.map.matrixAutoUpdate) m.map.updateMatrix(); const e = m.map.matrix.elements; if (e[0] !== 1 || e[1] || e[3] || e[4] !== 1 || e[6] || e[7]) M = e; }
    for (let i = 0; i < n; i++) {
      vt.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(mw); pos[i * 3] = vt.x; pos[i * 3 + 1] = vt.y; pos[i * 3 + 2] = vt.z;
      vt.set(N.getX(i) * en, N.getY(i) * en, N.getZ(i) * en).applyMatrix3(nmt).normalize(); nor[i * 4] = Math.round(vt.x * 127); nor[i * 4 + 1] = Math.round(vt.y * 127); nor[i * 4 + 2] = Math.round(vt.z * 127); nor[i * 4 + 3] = folha;
      if (U && m.map) { const u = U.getX(i), v = U.getY(i); if (M) { uv[i * 2] = M[0] * u + M[3] * v + M[6]; uv[i * 2 + 1] = M[1] * u + M[4] * v + M[7]; } else { uv[i * 2] = u; uv[i * 2 + 1] = v; } }
    }
    if (misto) { cor.set(K.array); const RM = G.attributes.aRM; if (RM) { const ra = RM.array, z = RM.itemSize; for (let i = 0; i < n; i++) { const q = ra[i * z + 1]; if (q > 12) cor[i * 4 + 3] = Math.max(1, Math.round(cor[i * 4 + 3] * Math.pow(1 - 0.78 * q / 255, 0.25))); } } } else {
      const k = m.color, metal = m.metalness ? 1 - 0.78 * m.metalness : 1, ka = K && K.array, ks = K && K.itemSize, ek = K && K.normalized ? 1 / 255 : 1; let ur = -1, uv2 = -1, ub = -1, q = null;
      for (let i = 0; i < n; i++) {
        const r = metal * k.r * (K ? ka[i * ks] * ek : 1), v = metal * k.g * (K ? ka[i * ks + 1] * ek : 1), b = metal * k.b * (K ? ka[i * ks + 2] * ek : 1);
        if (r !== ur || v !== uv2 || b !== ub) { ur = r; uv2 = v; ub = b; const mx = Math.max(r, v, b, 1e-6), al = Math.min(255, Math.max(1, Math.ceil(Math.pow(mx / 16, 0.25) * 255))), t = al / 255, fo = 1 / (t * t * t * t * 16), s = x => Math.min(255, Math.round(Math.sqrt(x * fo) * 255)); q = [s(r), s(v), s(b), al]; }
        cor[i * 4] = q[0]; cor[i * 4 + 1] = q[1]; cor[i * 4 + 2] = q[2]; cor[i * 4 + 3] = q[3];
      }
    }
    let idx = G.index && G.index.array; if (!idx) { idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; }
    if (mw.determinant() < 0) { idx = idx.slice(); for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } }
    return { n, pos, nor, uv, cor, idx };
  }
  function malha(L, mat) {
    let n = 0, ni = 0; L.forEach(g => { n += g.n; ni += g.idx.length; }); const pos = new Float32Array(n * 3), nor = new Int8Array(n * 4), uv = new Float32Array(n * 2), cor = new Uint8Array(n * 4), idx = n > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
    for (const g of L) { pos.set(g.pos, v * 3); nor.set(g.nor, v * 4); uv.set(g.uv, v * 2); cor.set(g.cor, v * 4); for (let i = 0; i < g.idx.length; i++) idx[k + i] = g.idx[i] + v; v += g.n; k += g.idx.length; }
    const b = new THREE.BufferGeometry(), A = (a, q, z) => new THREE.BufferAttribute(a, q, z), aN = A(nor, 4, true); b.setAttribute('position', A(pos, 3)); b.setAttribute('normal', aN); b.setAttribute('aN', aN); b.setAttribute('uv', A(uv, 2)); b.setAttribute('color', A(cor, 4, true)); b.setIndex(A(idx, 1)); b.computeBoundingSphere();
    const me = new THREE.Mesh(b, mat); me.userData.cozido = true; return me;
  }
  const LIGA = 3 * 14000; // indices por malha: acima disto divide (a camera so desenha o pedaco que ve)
  // cozinha uma cena pronta (texturas HD ja aplicadas). op.chave(malha) = o que nao pode misturar (comodo, andar, regiao)
  function cozinhar(renderer, raiz, op) {
    op = op || {}; if (!renderer || !renderer.capabilities.isWebGL2) return null; const t0 = performance.now(); raiz.updateMatrixWorld(true);
    const F = criarForno(renderer), estaticas = new Map(), rigidos = [], sai = []; let antes = 0, depois = 0;
    const entra = o => o.visible && !o.isSkinnedMesh && !o.isInstancedMesh && !o.renderOrder && !o.children.length && o.geometry.attributes.normal && !o.geometry.morphAttributes.position && (o.material.map ? !!o.geometry.attributes.uv : true) && serve(o.material) && (!o.material.map || F.cabe(o.material.map));
    // pecas que andam juntas (a folha da porta e a macaneta; a gaveta e a alca): um desenho por grupo
    (op.rigidos || []).forEach(g => { if (!g || !g.children) return; const l = g.children.filter(q => q.isMesh && entra(q)); if (l.length > 1) rigidos.push([g, l]); });
    raiz.traverse(o => {
      if (o.userData.juntar) { const l = o.userData.juntar.filter(q => q.parent && entra(q)); delete o.userData.juntar; if (l.length) rigidos.push([o, l]); return; }
      if (!o.isMesh || !o.userData.fundido) return; if (!entra(o)) return;
      const k = o.parent.uuid + '|' + o.material.side + '|' + (o.material.alphaTest || 0) + '|' + (op.chave ? op.chave(o) : (o.userData.salas === undefined ? '' : o.userData.salas) + '|' + o.userData.andar); if (!estaticas.has(k)) estaticas.set(k, []); estaticas.get(k).push(o);
    });
    const novas = [], junta = (pai, l, m0) => {
      inv.copy(pai.matrixWorld).invert(); const mat = F.material(m0.side, m0.alphaTest || 0); let lote = [], q = 0; const poe = () => { if (!lote.length) return; const me = malha(lote, mat); novas.push(me); lote = []; q = 0; depois++; return me; };
      const saida = []; for (const o of l) { rel.multiplyMatrices(inv, o.matrixWorld); const g = peca(o, rel, F); if (q && q + g.idx.length > LIGA) saida.push(poe()); lote.push(g); q += g.idx.length; antes++; sai.push(o); } if (lote.length) saida.push(poe()); return saida;
    };
    estaticas.forEach(l => { const u = l[0].userData, pai = l[0].parent; junta(pai, l, l[0].material).forEach(me => { Object.assign(me.userData, { fundido: true, andar: u.andar, estatico: u.estatico }); if (u.salas !== undefined) me.userData.salas = u.salas; if (u.regiao !== undefined) me.userData.regiao = u.regiao; me.matrixAutoUpdate = false; me.updateMatrix(); pai.add(me); if (op.nova) op.nova(me); }); });
    rigidos.forEach(([g, l]) => { const por = new Map(); l.forEach(o => { const k = o.material.side + '|' + (o.material.alphaTest || 0); if (!por.has(k)) por.set(k, []); por.get(k).push(o); }); por.forEach(q => junta(g, q, q[0].material).forEach(me => { me.matrixAutoUpdate = false; g.add(me); })); });
    sai.forEach(o => { if (op.velha) op.velha(o); o.parent.remove(o); o.geometry.dispose(); }); F.fecha(); if (op.fim) op.fim();
    J.leve.ultimo = { ms: Math.round(performance.now() - t0), antes, depois, folhas: F.n, rigidos: rigidos.length, porque: Object.assign({}, porque) }; for (const k in porque) delete porque[k]; return F;
  }
  const soltaTudo = r => { [...FORNOS].forEach(F => { if (!r || F.r === r) F.solta(); }); }; // (cada desenhista tem os seus: a torre usa outro)
  return { cozinhar, soltaTudo, criarForno, serve, semLampadas, ultimo: null, cozido: false, get fornos() { return FORNOS.size; } };
})();
