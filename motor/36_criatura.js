// criatura.js — o Ouvinte: corpo humano esticado e seco (tools/criatura), pele que deixa a luz passar, leque de orelhas
// e o jeito de andar (pes que grudam no chao, bracos soltos com peso, cabeca de bicho que escuta).
// J.criatura.vestir: poe a malha nova sobre os ossos do J.criarMonstro. (J.criatura.animador, a animacao do corpo inteiro, esta em motor/36_movimento.js e os jeitos em motor/36_estilos.js.)
window.J = window.J || {};
J.criatura = (() => {
  const V = (x, y, z) => new THREE.Vector3(x || 0, y || 0, z || 0), QT = () => new THREE.Quaternion(), M4 = () => new THREE.Matrix4(), PI = Math.PI;
  const lim = (x, a, b) => Math.max(a, Math.min(b, x)), mix = (a, b, k) => a + (b - a) * k, sv = (x, a, b) => { const k = lim((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  const EX = V(1, 0, 0), EY = V(0, 1, 0), volta = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  const COXA = 0.68, CANELA = 0.66, ANTE = 0.86, PLANTA = 0.206, BOLA_Y = 0.045; // medidas dos ossos (iguais as do esqueleto)

  // ---------- arquivo da malha (OUV2: posicoes e normais em 16 bits, 60 ossos) ----------
  function ler(buf) {
    const u = new Uint8Array(buf), dv = new DataView(buf); if (String.fromCharCode(u[0], u[1], u[2], u[3]) !== 'OUV2') throw new Error('criatura: formato desconhecido');
    const n = dv.getUint32(4, true), H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), b0 = 8 + n, s = {}; H.secoes.forEach(([k, o, t]) => { s[k] = [b0 + o, t]; });
    const nv = H.nv, pq = new Int16Array(buf, s.pos[0], s.pos[1]), nq = new Int16Array(buf, s.nor[0], s.nor[1]), P = new Float32Array(nv * 3), N = new Int16Array(nv * 4), e = H.escala / 32767, c = H.centro;
    for (let i = 0, a = 0, b = 0; i < nv; i++, a += 3, b += 4) { P[a] = pq[a] * e + c[0]; P[a + 1] = pq[a + 1] * e + c[1]; P[a + 2] = pq[a + 2] * e + c[2]; N[b] = nq[a]; N[b + 1] = nq[a + 1]; N[b + 2] = nq[a + 2]; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
    g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, s.uv[0], s.uv[1]), 2, true));
    g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, s.oi[0], s.oi[1]), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, s.op[0], s.op[1]), 4, true));
    g.setIndex(new THREE.BufferAttribute(H.i32 ? new Uint32Array(buf, s.ind[0], s.ind[1]) : new Uint16Array(buf, s.ind[0], s.ind[1]), 1));
    g.boundingSphere = new THREE.Sphere(V(0, 1.3, 0.3), 2.7); g.boundingBox = new THREE.Box3(V(-1.6, -0.3, -1.4), V(1.6, 3, 2.2));
    return { geo: g, info: H, esp: s.esp ? new Uint8Array(buf, s.esp[0], s.esp[1]) : null };
  }

  // ---------- pele: molhada onde a textura manda (R), aspera (G) e fina nas orelhas (B): a luz entra e sai avermelhada ----------
  const LUZ = () => THREE.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directDiffuse \+= \( 1\.0 - clearcoatDHR \) \* irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);|reflectedLight\.directDiffuse \+= irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);/,
    `{ vec3 lgC = mix( vec3( 0.24, 0.09, 0.06 ), vec3( 0.70, 0.30, 0.22 ), finoC ); float nA = dot( geometry.normal, directLight.direction ), nB = dot( lisaC, directLight.direction );
      vec3 ndC = vec3( mix( nA, nB, 0.55 ), mix( nA, nB, 0.25 ), mix( nA, nB, 0.12 ) ), ssC = saturate( ( ndC + lgC ) / ( ( 1.0 + lgC ) * ( 1.0 + lgC ) ) );
      float atrasC = pow( saturate( dot( geometry.viewDir, -directLight.direction ) ), 3.0 ) * pow( 1.0 - saturate( dot( lisaC, geometry.viewDir ) ), 2.0 ) * 0.7 + finoC * saturate( -nB ) * 0.55;
      vec3 irC = ( ssC + atrasC * vec3( 0.62, 0.10, 0.06 ) ) * directLight.color;
      #ifndef PHYSICALLY_CORRECT_LIGHTS
        irC *= PI;
      #endif
      reflectedLight.directDiffuse += irC * BRDF_Diffuse_Lambert( material.diffuseColor ); }`);
  // os olhos: nao ha olho nenhum, mas alguma coisa se mexe por baixo da pele das orbitas (deslocamento no vertice, no espaco de repouso da malha)
  const OLHO = { olhoC: { value: new THREE.Vector4() }, olhoA: { value: new THREE.Vector2(0.0085, 0.0085) } }, olhar = { t: 0, prox: [0, 0], alvo: [0, 0, 0, 0] };
  function mexeOlhos(M) {
    const t = performance.now() / 1000, dt = Math.min(0.1, t - olhar.t); if (dt < 0.004) return; olhar.t = t; const ag = M && /cacando|ouvindo/.test(M.estado || '') ? 1 : 0, c = OLHO.olhoC.value, A = olhar.alvo, k = Math.min(1, dt * 34);
    for (let i = 0; i < 2; i++) if (t > olhar.prox[i]) { olhar.prox[i] = t + (ag ? 0.05 : 0.10) + Math.pow(Math.random(), 2.2) * (ag ? 0.45 : 1.9); const a = Math.random() * 6.283, r = 0.0035 + 0.0075 * Math.random(); A[i * 2] = Math.cos(a) * r; A[i * 2 + 1] = Math.sin(a) * r * 0.75; }
    SECO.secoC.value = J.cfg && J.cfg.d && J.cfg.d.sangue === false ? 1 : 0; SECO.espiaC.value += ((M && M.modo === 'espia' ? 1 : 0) - SECO.espiaC.value) * Math.min(1, dt * 2.2); c.x += (A[0] - c.x) * k; c.y += (A[1] - c.y) * k; c.z += (A[2] - c.z) * k; c.w += (A[3] - c.w) * k; const p = 0.0085 + 0.0012 * Math.sin(t * 5.1); OLHO.olhoA.value.set(p, p + 0.0014 * Math.sin(t * 3.7 + 1));
  }
  const OLHO_V = v => v.replace('#include <common>', `#include <common>
        uniform vec4 olhoC; uniform vec2 olhoA; float olhoF; vec2 olhoG;
        void olhoB() { vec3 q = position - vec3( 0.0, 2.55, 0.15 ); olhoF = 0.0; olhoG = vec2( 0.0 ); if ( q.z < 0.03 || q.y < 0.0 || q.y > 0.09 ) return; float s = step( 0.0, q.x ); vec2 c = vec2( mix( -0.0425, 0.0425, s ), mix( 0.045, 0.041, s ) ) + mix( olhoC.xy, olhoC.zw, s ), d = q.xy - c;
          float f = exp( - dot( d, d ) / 0.000196 ) * mix( olhoA.x, olhoA.y, s ) * smoothstep( 0.175, 0.150, q.z + 0.35 * length( q.xy - vec2( mix( -0.0425, 0.0425, s ), 0.044 ) ) ); olhoF = f; olhoG = d * f / 0.000098; }`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nolhoB(); objectNormal = normalize( objectNormal + vec3( olhoG, 0.0 ) );').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += olhoF;');
  const SECO = { secoC: { value: 0 }, espiaC: { value: 0 } };
  // espiando na quina da porta: um resto de luz fria no contorno, para o rosto palido aparecer no escuro
  const APARECE = '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3( 0.80, 0.94, 1.14 ) * espiaC * ( 0.045 + 0.30 * pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 1.6 ) );';
  function material(tx, o) {
    o = o || {}; let m;
    if (o.simples) {
      m = new THREE.MeshStandardMaterial({ map: tx.cor, normalMap: tx.nor, roughnessMap: tx.rug, roughness: 1, metalness: 0, skinning: true });
      m.onBeforeCompile = sh => { Object.assign(sh.uniforms, SECO); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float espiaC;').replace('#include <emissivemap_fragment>', APARECE); }; m.customProgramCacheKey = () => 'ouvinte6s'; if (J.leve) m.defines.MOLHADO = '0.10';
    }
    else {
      m = new THREE.MeshPhysicalMaterial({ map: tx.cor, normalMap: tx.nor, roughnessMap: tx.rug, roughness: 1, metalness: 0, clearcoat: 1, clearcoatMap: tx.rug, clearcoatRoughness: 0.30, skinning: true });
      const det = o.poros || null, u = { porosC: { value: det }, escPoros: { value: 11 }, forPoros: { value: 0.55 } };
      m.onBeforeCompile = sh => {
        if (det) Object.assign(sh.uniforms, u);
        if (!o.semOlhos) { Object.assign(sh.uniforms, OLHO); sh.vertexShader = OLHO_V(sh.vertexShader); }
        Object.assign(sh.uniforms, SECO);
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvec3 lisaC; float finoC; uniform float secoC; uniform float espiaC;' + (det ? ' uniform sampler2D porosC; uniform float escPoros, forPoros;' : ''))
          .replace('#include <lights_physical_pars_fragment>', LUZ()).replace('#include <emissivemap_fragment>', APARECE)
          .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.directSpecular *= mix( 0.22, 1.0, smoothstep( 0.02, 0.34, dot( normal, normalize( vViewPosition ) ) ) );') // (na beirinha do contorno o brilho molhado virava pontinhos brancos)
          .replace('#include <map_fragment>', '#include <map_fragment>\nif ( secoC > 0.5 ) { float vC = smoothstep( 1.55, 2.5, diffuseColor.r / ( max( diffuseColor.g, diffuseColor.b ) + 0.0015 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.95, 0.80, 0.62 ) * ( 0.012 + 0.42 * dot( diffuseColor.rgb, vec3( 0.6, 0.25, 0.15 ) ) ), vC ); }') // (opcao "Sangue" desligada: vira lama escura)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfinoC = texelRoughness.b;')
          .replace('#include <normal_fragment_maps>', 'lisaC = normal;\n' + (det ? THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += ( texture2D( porosC, vUv * escPoros ).xy * 2.0 - 1.0 ) * forPoros;') : '#include <normal_fragment_maps>') + '\nlisaC = normalize( mix( lisaC, normal, 0.55 ) );'); // (a agua acompanha as rugas: lisa demais parecia metal)
      };
      m.customProgramCacheKey = () => 'ouvinte7' + (det ? 'P' : '') + (o.semOlhos ? 'S' : '');
    }
    m.defines.GENTE = 'mix( 0.62, 0.18, smoothstep( 0.6, 4.0, lightDistance ) )'; Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return m; // (GENTE: a luz da lanterna em 10_video; de perto segura mais, para nao estourar; de longe menos, para ele nao virar um vulto preto)
  }
  function textura(img, srgb) { const t = new THREE.Texture(img); t.anisotropy = J.aniso || 4; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; return t; }

  // ---------- a versao que mora dentro do proprio jogo (sem internet, celular fraco ou enquanto a de alta definicao baixa) ----------
  const st = { base: null, matBase: null, pronta: false, avisos: [] };
  const bytes = b64 => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
  const deData = d => { const im = new Image(); const t = new THREE.Texture(im); im.onload = () => { t.needsUpdate = true; if (++st.nTex >= 3) { st.pronta = true; st.avisos.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } }); } }; im.src = d; return t; };
  function base() {
    if (st.base) return st.base; const D = J.criaturaDados; if (!D) return null;
    st.nTex = 0; const tx = {}; for (const k of ['cor', 'nor', 'rug']) { tx[k] = deData(D[k]); tx[k].anisotropy = J.aniso || 4; tx[k].encoding = k === 'cor' ? THREE.sRGBEncoding : THREE.LinearEncoding; }
    st.base = Object.assign(ler(bytes(D.bin)), { tx, nivel: 0 }); return st.base;
  }
  // materiais: um por conjunto de texturas (e por qualidade); a pele e a mesma em todas as partidas
  function matDe(D) { const s = !!(J.cfg && J.cfg.d.qualidade === 'baixa'), k = s ? 'mS' : 'mF'; return D[k] || (D[k] = material(D.tx, { simples: s, poros: s ? null : D.poros })); }

  // ---------- a malha sobre os ossos do jogo ----------
  function vestir(o, D) {
    const H = D.info, B = {}; H.ossos.forEach(([n, x, y, z, a, b, c, d]) => { B[n] = M4().compose(V(x, y, z), new THREE.Quaternion(a, b, c, d), V(1, 1, 1)); });
    const mt = M4(), p = V(), q = QT(), s = V(), eu = new THREE.Euler(), rel = (a, b) => mt.copy(B[a]).invert().multiply(B[b]).decompose(p, q, s);
    const novo = (pai, a, b) => { const g = new THREE.Group(); rel(a, b); g.position.copy(p); g.quaternion.copy(q); pai.add(g); return g; };
    const dedo = (b, a, f) => { rel(a, f); b.position.copy(p); eu.setFromQuaternion(q, 'ZYX'); b.rotation.set(eu.x, eu.y, eu.z, 'ZYX'); return eu.x; };
    o.grupo.traverse(m => { if (m.isMesh && m !== o.sombra) m.visible = false; }); // as pecas antigas viram so "ossos"
    const por = { quadril: o.quadril, tronco: o.tronco, peito: o.peito, pescoco: o.pescoco, cabeca: o.cabeca, mandibula: o.mandibula };
    rel('cabeca', 'mandibula'); o.mandibula.position.copy(p); const queixo = p.clone(), lin = [];
    if (B.lin1) ['lin1', 'lin2', 'lin3'].reduce((a, n) => { const g = por[n] = novo(a[1], a[0], n); lin.push([g, g.position.clone()]); return [n, g]; }, ['mandibula', o.mandibula]);
    let folga = 0; const lados = ['E', 'D'], pes = [], pontas = [], torc = [], f3 = [], pol = [], orelhas = [[], []], pe0 = [], rel0 = [];
    lados.forEach((L, i) => {
      for (const k of [1, 2, 3]) orelhas[i].push(por['or' + k + L] = novo(o.cabeca, 'cabeca', 'or' + k + L));
      const P = o.pernas[i]; por['coxa' + L] = P.coxa; por['canela' + L] = P.canela; pes.push(por['pe' + L] = novo(P.canela.ponta, 'canela' + L, 'pe' + L)); pes[i].position.set(0, 0, 0); pontas.push(por['dpe' + L] = novo(pes[i], 'pe' + L, 'dpe' + L));
      B['pe' + L].decompose(p, q, s); pe0.push(q.clone()); rel0.push(pes[i].quaternion.clone());
      const b = o.bracos[i], mao = b.ante.ponta; por['ombro' + L] = b.ombro; por['ante' + L] = b.ante; por['mao' + L] = mao;
      torc.push([1, 2].map(k => { const g = new THREE.Group(); g.position.y = -ANTE * k / 3; b.ante.add(g); por['t' + k + L] = g; return g; }));
      for (let k = 0; k < 4; k++) { const d = o.dedos[i * 4 + (i ? k : 3 - k)]; dedo(d.f1, 'mao' + L, 'f1' + L + k); dedo(d.f2, 'f1' + L + k, 'f2' + L + k); por['f1' + L + k] = d.f1; por['f2' + L + k] = d.f2; const g = novo(d.f2, 'f2' + L + k, 'f3' + L + k); g.rotation.set(0, 0, 0); por['f3' + L + k] = g; f3.push([g, d]); }
      const t1 = novo(mao, 'mao' + L, 'p1' + L), t2 = novo(t1, 'p1' + L, 'p2' + L), t3 = novo(t2, 'p2' + L, 'p3' + L); por['p1' + L] = t1; por['p2' + L] = t2; por['p3' + L] = t3; pol.push([t1, t2, t3].map(g => [g, g.quaternion.clone()]));
    });
    const lista = H.ossos.map(l => por[l[0]]), inv = H.ossos.map(l => M4().copy(B[l[0]]).invert()), esq = new THREE.Skeleton(lista, inv), malha = new THREE.SkinnedMesh(J.leve ? J.leve.podar(D.geo, 0.030, (x, y, z) => (y > 2.40 && z > -0.02 ? 0.42 : y > 2.32 ? 0.7 : Math.abs(x) > 0.62 ? 0.55 : 1)) : D.geo, matDe(D)); // (Modo desempenho: menos triangulos no corpo, o rosto e as maos quase inteiros)
    malha.castShadow = malha.receiveShadow = true; malha.userData.hdMonstro = true; o.grupo.add(malha); malha.bind(esq, M4());
    const hA = pe0.length ? new THREE.Vector3().setFromMatrixPosition(B.peE).y - H.sola : 0.1;
    // os ossinhos que so acompanham (torcao do antebraco, pontas dos dedos, polegar, pes nivelados): na hora de desenhar, depois de qualquer pose de cena
    const cresce = (b, pai) => { b.updateMatrix(); b.matrixWorld.multiplyMatrices(pai.matrixWorld, b.matrix); }, q2 = QT(); let nivela = null;
    const aplica = THREE.Skeleton.prototype.update;
    const R = { malha, orelhas, pes, pontas, pe0, rel0, hA, esq, novo: true, ligar(f) { nivela = f; } };
    esq.update = function () {
      if (R.enfeite) R.enfeite(R.dono);
      // (Modo desempenho: fora da tela o cabelo so se mexe de vez em quando)
      // o queixo se solta para a frente quando a boca abre demais (nao entra no pescoco); a lingua acorda junto
      const ab = o.mandibula.rotation.x, sai = sv(ab, 0.42, 1.15), e = sv(ab, 0.30, 1.05), tl = performance.now() / 1000; o.mandibula.position.set(queixo.x, queixo.y - 0.010 * sai, queixo.z + 0.030 * sai); cresce(o.mandibula, o.cabeca);
      lin.forEach(([g, g0], k) => { g.position.copy(g0); if (k) g.position.multiplyScalar(1 + e * (k === 1 ? 0.55 : 0.95)); g.rotation.set(k ? e * ((k === 1 ? -0.34 : 0.30) + (k === 1 ? 0.20 : 0.42) * Math.sin(tl * 8.7 - k * 1.1)) : -0.16 * e, e * (k === 1 ? 0.16 : k ? 0.34 : 0.05) * Math.sin(tl * 6.1 - k * 0.9), 0); cresce(g, g.parent); });
      for (let i = 0; i < 2; i++) {
        const b = o.bracos[i], w = b.ante.ponta.quaternion, tw = volta(2 * Math.atan2(w.y, w.w)); torc[i].forEach((g, k) => { g.quaternion.setFromAxisAngle(EY, tw * (k + 1) / 3); cresce(g, b.ante); });
        let c = 0; for (let k = 0; k < 4; k++) c += o.dedos[i * 4 + k].f1.rotation.x / 4; c = lim(c, -0.3, 1.5);
        pol[i].forEach(([g, g0], k) => { g.quaternion.copy(g0).multiply(q2.setFromAxisAngle(EX, k ? c * 0.42 - 0.05 : c * 0.25 - 0.08)); cresce(g, g.parent); });
      }
      for (const [g, d] of f3) { g.rotation.x = 0.06 + d.f2.rotation.x * 0.66; cresce(g, d.f2); }
      if (nivela) for (let i = 0; i < 2; i++) { nivela(i); cresce(pes[i], o.pernas[i].canela.ponta); cresce(pontas[i], pes[i]); }
      if (R.cabelo && (!J.leve || J.leve.visto(o.cabeca, 1.6) || !(++folga % 6))) R.cabelo.passo(); mexeOlhos(R.dono);
      aplica.call(this);
    };
    if (J.cabelo && !o.semCabelo) try { const rd = J._renderer; if (!rd || !rd.capabilities || !(rd.capabilities.maxVertexUniforms < 320)) R.cabelo = J.cabelo.criar(o, D); } catch (e) { console.warn('cabelo', e); }
    return R;
  }

  return { ler, material, textura, base, matDe, vestir, st, quandoPronta(f) { if (st.pronta) f(); else st.avisos.push(f); } };
})();
