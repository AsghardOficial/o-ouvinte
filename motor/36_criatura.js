// criatura.js — o Ouvinte: corpo humano esticado e seco (tools/criatura), pele que deixa a luz passar, leque de orelhas
// e o jeito de andar (pes que grudam no chao, bracos soltos com peso, cabeca de bicho que escuta).
// J.criatura.vestir: poe a malha nova sobre os ossos do J.criarMonstro. J.criatura.animador: a animacao do corpo inteiro (vale para todas as skins).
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
    c.x += (A[0] - c.x) * k; c.y += (A[1] - c.y) * k; c.z += (A[2] - c.z) * k; c.w += (A[3] - c.w) * k; const p = 0.0085 + 0.0012 * Math.sin(t * 5.1); OLHO.olhoA.value.set(p, p + 0.0014 * Math.sin(t * 3.7 + 1));
  }
  const OLHO_V = v => v.replace('#include <common>', `#include <common>
        uniform vec4 olhoC; uniform vec2 olhoA; float olhoF; vec2 olhoG;
        void olhoB() { vec3 q = position - vec3( 0.0, 2.55, 0.15 ); olhoF = 0.0; olhoG = vec2( 0.0 ); if ( q.z < 0.03 || q.y < 0.0 || q.y > 0.09 ) return; float s = step( 0.0, q.x ); vec2 c = vec2( mix( -0.0425, 0.0425, s ), mix( 0.045, 0.041, s ) ) + mix( olhoC.xy, olhoC.zw, s ), d = q.xy - c;
          float f = exp( - dot( d, d ) / 0.000196 ) * mix( olhoA.x, olhoA.y, s ) * smoothstep( 0.175, 0.150, q.z + 0.35 * length( q.xy - vec2( mix( -0.0425, 0.0425, s ), 0.044 ) ) ); olhoF = f; olhoG = d * f / 0.000098; }`)
    .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nolhoB(); objectNormal = normalize( objectNormal + vec3( olhoG, 0.0 ) );').replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z += olhoF;');
  function material(tx, o) {
    o = o || {}; let m;
    if (o.simples) m = new THREE.MeshStandardMaterial({ map: tx.cor, normalMap: tx.nor, roughnessMap: tx.rug, roughness: 1, metalness: 0, skinning: true });
    else {
      m = new THREE.MeshPhysicalMaterial({ map: tx.cor, normalMap: tx.nor, roughnessMap: tx.rug, roughness: 1, metalness: 0, clearcoat: 1, clearcoatMap: tx.rug, clearcoatRoughness: 0.30, skinning: true });
      const det = o.poros || null, u = { porosC: { value: det }, escPoros: { value: 11 }, forPoros: { value: 0.55 } };
      m.onBeforeCompile = sh => {
        if (det) Object.assign(sh.uniforms, u);
        if (!o.semOlhos) { Object.assign(sh.uniforms, OLHO); sh.vertexShader = OLHO_V(sh.vertexShader); }
        sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvec3 lisaC; float finoC;' + (det ? ' uniform sampler2D porosC; uniform float escPoros, forPoros;' : ''))
          .replace('#include <lights_physical_pars_fragment>', LUZ())
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nfinoC = texelRoughness.b;')
          .replace('#include <normal_fragment_maps>', 'lisaC = normal;\n' + (det ? THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += ( texture2D( porosC, vUv * escPoros ).xy * 2.0 - 1.0 ) * forPoros;') : '#include <normal_fragment_maps>') + '\nlisaC = normalize( mix( lisaC, normal, 0.55 ) );'); // (a agua acompanha as rugas: lisa demais parecia metal)
      };
      m.customProgramCacheKey = () => 'ouvinte4' + (det ? 'P' : '') + (o.semOlhos ? 'S' : '');
    }
    m.defines.GENTE = '1.2'; Object.assign(m.userData, { lin: true, corLin: true, hdFeito: true, semRelevo: true, relevoAuto: false }); return m; // (GENTE: a luz da lanterna em 10_video)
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
    const lados = ['E', 'D'], pes = [], pontas = [], torc = [], f3 = [], pol = [], orelhas = [[], []], pe0 = [], rel0 = [];
    lados.forEach((L, i) => {
      for (const k of [1, 2, 3]) orelhas[i].push(por['or' + k + L] = novo(o.cabeca, 'cabeca', 'or' + k + L));
      const P = o.pernas[i]; por['coxa' + L] = P.coxa; por['canela' + L] = P.canela; pes.push(por['pe' + L] = novo(P.canela.ponta, 'canela' + L, 'pe' + L)); pes[i].position.set(0, 0, 0); pontas.push(por['dpe' + L] = novo(pes[i], 'pe' + L, 'dpe' + L));
      B['pe' + L].decompose(p, q, s); pe0.push(q.clone()); rel0.push(pes[i].quaternion.clone());
      const b = o.bracos[i], mao = b.ante.ponta; por['ombro' + L] = b.ombro; por['ante' + L] = b.ante; por['mao' + L] = mao;
      torc.push([1, 2].map(k => { const g = new THREE.Group(); g.position.y = -ANTE * k / 3; b.ante.add(g); por['t' + k + L] = g; return g; }));
      for (let k = 0; k < 4; k++) { const d = o.dedos[i * 4 + (i ? k : 3 - k)]; dedo(d.f1, 'mao' + L, 'f1' + L + k); dedo(d.f2, 'f1' + L + k, 'f2' + L + k); por['f1' + L + k] = d.f1; por['f2' + L + k] = d.f2; const g = novo(d.f2, 'f2' + L + k, 'f3' + L + k); g.rotation.set(0, 0, 0); por['f3' + L + k] = g; f3.push([g, d]); }
      const t1 = novo(mao, 'mao' + L, 'p1' + L), t2 = novo(t1, 'p1' + L, 'p2' + L), t3 = novo(t2, 'p2' + L, 'p3' + L); por['p1' + L] = t1; por['p2' + L] = t2; por['p3' + L] = t3; pol.push([t1, t2, t3].map(g => [g, g.quaternion.clone()]));
    });
    const lista = H.ossos.map(l => por[l[0]]), inv = H.ossos.map(l => M4().copy(B[l[0]]).invert()), esq = new THREE.Skeleton(lista, inv), malha = new THREE.SkinnedMesh(D.geo, matDe(D));
    malha.castShadow = malha.receiveShadow = true; malha.userData.hdMonstro = true; o.grupo.add(malha); malha.bind(esq, M4());
    const hA = pe0.length ? new THREE.Vector3().setFromMatrixPosition(B.peE).y - H.sola : 0.1;
    // os ossinhos que so acompanham (torcao do antebraco, pontas dos dedos, polegar, pes nivelados): na hora de desenhar, depois de qualquer pose de cena
    const cresce = (b, pai) => { b.updateMatrix(); b.matrixWorld.multiplyMatrices(pai.matrixWorld, b.matrix); }, q2 = QT(); let nivela = null;
    const aplica = THREE.Skeleton.prototype.update;
    const R = { malha, orelhas, pes, pontas, pe0, rel0, hA, esq, novo: true, ligar(f) { nivela = f; } };
    esq.update = function () {
      if (R.enfeite) R.enfeite(R.dono);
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
      if (R.cabelo) R.cabelo.passo(); mexeOlhos(R.dono);
      aplica.call(this);
    };
    if (J.cabelo && !o.semCabelo) try { const rd = J._renderer; if (!rd || !rd.capabilities || !(rd.capabilities.maxVertexUniforms < 320)) R.cabelo = J.cabelo.criar(o, D); } catch (e) { console.warn('cabelo', e); }
    return R;
  }

  // ---------- animacao ----------
  // mola de segunda ordem (com passo fixo): da peso e atraso aos bracos, a cabeca e as orelhas
  class Mola { constructor(x) { this.x = x || 0; this.v = 0; } vai(alvo, w, z, dt) { let r = Math.min(dt, 0.12); while (r > 1e-5) { const h = Math.min(r, 0.012); this.v += (w * w * (alvo - this.x) - 2 * z * w * this.v) * h; this.x += this.v * h; r -= h; } return this.x; } }
  const frac = x => x - Math.floor(x);
  // M.modo (motor/49_mente.js): '' em pe, 'quatro' galopa/rasteja, 'chao' orelha colada no chao, 'alto' estica o corpo todo, 'parado' morta em pe, 'raiva' quebra tudo e congela, 'espia' atras do batente,
  // 'armario' orelha na porta do esconderijo, 'murro'/'abre' bate nela ou arranca, 'teto' grudada no teto, 'cheira' o rosto dela a um palmo do seu, 'grita' na sua cara
  function animador(M, X) { // X: { casa, grupo, corpo, quadril, tronco, peito, pescoco, cabeca, mandibula, pernas, bracos, dedos, orelhas, hd, inc() }
    const { casa, grupo, corpo, quadril, tronco, peito, pescoco, cabeca, mandibula, pernas, bracos, dedos, hd } = X, hA = hd ? hd.hA : 0.075, R = Math.random, sen = Math.sin;
    const G = { f: 0, v: 0, vx: 0, vz: 0, ac: 0, x: M.pos.x, z: M.pos.z, ry: M.ry, giro: 0, anda: false, y: 0, baixa: 0, W: { caca: 0, ouv: 0, proc: 0, come: 0, post: 0, q: 0, chao: 0, alto: 0, espia: 0, arm: 0, teto: 0, bote: 0, manca: 0, raiva: 0, chei: 0 }, chIn: 0, chZ: 0, chY: 0, gal: 0, cima: 1, tEst: 0, tOlha: 0, olhaY: 0, olhaZ: 0, olhaX: 0, olhaW: 0, estalo: 0, tFlick: [1, 1.7], quadro: -1,
      mq: new Mola(), alc: new Mola(0.5), alcA: 1, tAlc: 1, decl: 0, chac: 0, tChac: 3, par: [0, 0], parD: [1, 1], cy: new Mola(), cz: new Mola(), cx: new Mola(), leque: [new Mola(0.3), new Mola(0.3)], flick: [new Mola(), new Mola()], br: [0, 1].map(() => ({ x: new Mola(-0.6), z: new Mola(), e: new Mola(-0.4), p: new Mola(), tw: new Mola() })), estadoAnt: '', noAr: 0 };
    const pe = () => ({ p: V(), de: V(), para: V(), ar: false, k: 0, ini: 0, yaw: 0, yawDe: 0, fi: 0, dedo: 0, rol: 0, alto: 0 }), P = [pe(), pe()], H = [pe(), pe()]; let solto = true;
    M.pisadas = 0; M.tapas = 0;
    const base = () => M.tetoK > 0 ? grupo.position.y : M.pos.y, alt = (x, z, y) => { if (M.tetoK > 0) return grupo.position.y; const h = casa.alturaChao ? casa.alturaChao(x, z, y) : y; return isFinite(h) && Math.abs(h - y) < 1.1 ? h : y; };
    const esc = () => grupo.scale.y || 1, S = V(), A = V(), Dv = V(), C = V(), U = V(), F = V(), Xv = V(), Yv = V(), Zv = V(), qP = QT(), qW = QT(), qa = QT(), qb = QT(), qc = QT(), qT = QT(), mm = M4(), eu = new THREE.Euler(0, 0, 0, 'YXZ'), PO = V(), AL = [V(), V()], AM = V(), PEGA = [0, 1].map(() => ({ p: V(), d: V(), n: V() }));
    // onde o pe (ou a mao) i descansa: ao lado do quadril, no rumo do corpo; de quatro, os pes vao para tras e as maos para a frente
    const lugar = (i, o, l, f) => { const e = esc(), sn = Math.sin(M.ry), cs = Math.cos(M.ry), s = (i ? 1 : -1) * l * e * G.cima; f *= e; return o.set(M.pos.x + cs * s + sn * f, 0, M.pos.z - sn * s + cs * f); };
    const casaPe = (i, o, frente) => { const q = G.W.q, a = G.anda ? 0 : 1; return lugar(i, o, mix(0.135 + 0.045 * a, 0.20 + 0.10 * G.W.chao, q), frente + a * (i ? 0.10 : -0.07) * (1 - q * 0.4) - (0.52 - 0.10 * G.W.chao) * q); };
    const casaMao = (i, o, frente) => lugar(i, o, 0.33 + 0.12 * G.W.chao - 0.10 * Math.max(M.post.lado, M.post.porta) - 0.09 * G.W.come, frente + 0.50 + 0.10 * G.W.chao + (G.anda ? 0 : (i ? -0.09 : 0.10)));
    const finca = (p, i, casa_, y) => { casa_(i, p.p, 0); p.p.y = alt(p.p.x, p.p.z, y); p.yaw = M.ry + (i ? 1 : -1) * 0.13; p.ar = false; p.fi = p.dedo = p.rol = p.alto = 0; };
    const replanta = () => { for (let i = 0; i < 2; i++) { finca(P[i], i, casaPe, base()); finca(H[i], i, casaMao, base()); } solto = false; };
    const pisa = (i, mao) => { if (mao) { if (G.W.q > 0.5) { M.tapas++; G.ultMao = i; } return; } M.pisadas++; G.ultimo = i; if (M.aoPisar) M.aoPisar(i, P[i].p, G.v); };
    // o lugar de cada membro no ciclo: em pe (um pe, o outro), de quatro devagar (um membro de cada vez) e galopando (os dois pes, depois as duas maos)
    const fase = (i, mao) => { const and = mao ? 0.27 + i * 0.5 : i * 0.5, gal = mao ? 0.50 + i * 0.13 : i * 0.10; return mix(mao ? 0.25 + i * 0.5 : i * 0.5, mix(and, gal, G.gal), G.W.q); };

    // passos: andando, os membros seguem um ciclo (no ar, ou grudado no chao); parado, so da um passinho quando o corpo girou ou saiu do lugar
    function passos(dt) {
      const e = esc(), v = G.v / e, q = G.W.q; G.anda = G.anda ? v > 0.10 : v > 0.20; G.gal += (sv(v, 1.9, 2.9) - G.gal) * Math.min(1, dt * 5);
      const longe = P.some((p, i) => { casaPe(i, A, 0); return Math.hypot(A.x - p.p.x, A.z - p.p.z) > 1.9 * e || Math.abs(p.p.y - base()) > 1.3; }); if (solto || longe || M.fixo) { replanta(); if (M.fixo) return; }
      const cic = mix(1.12 + 0.46 * v, 0.95 + 0.38 * v, q) * e, bal = mix(mix(0.37, 0.57, sv(v, 1.7, 4.4)), mix(0.32, 0.56, G.gal), q); G.bal = bal;
      if (G.anda) {
        if (!G.andava) { const at = P.map((p, i) => { casaPe(i, A, 0); return (p.p.x - A.x) * G.vx + (p.p.z - A.z) * G.vz; }); G.f = at[0] <= at[1] ? 0 : 0.5; } // comeca com o pe que ficou para tras
        G.f = frac(G.f + G.v * dt / cic);
      }
      G.andava = G.anda;
      for (let i = 0; i < 2; i++) membro(P[i], i, 0, dt, e, v, cic, bal * (1 + (i ? -0.12 : 0.20) * G.W.manca));
      for (let i = 0; i < 2; i++) { const p = H[i]; if (q < 0.02) { finca(p, i, casaMao, base()); continue; } casaMao(i, A, 0); if (Math.hypot(A.x - p.p.x, A.z - p.p.z) > 1.7 * e) finca(p, i, casaMao, base()); membro(p, i, 1, dt, e, v, cic, bal); }
    }
    function membro(p, i, mao, dt, e, v, cic, bal) {
      const s = i ? 1 : -1, q = G.W.q, casa_ = mao ? casaMao : casaPe, abre = mao ? 0.30 : 0.13, corre = sv(v, 2.4, 4.4), cai = mao ? 0 : G.W.manca * (i ? 0 : 1), fb = mao ? 0.24 : (0.52 + 0.14 * G.W.chao) * q;
      if (G.anda) {
        const ph = frac(G.f + fase(i, mao));
        if (ph < bal) {
          if (!p.ar) { p.ar = true; p.ini = ph / bal; p.de.copy(p.p); p.yawDe = p.yaw; p.fi0 = p.fi; }
          p.k = lim((ph / bal - p.ini) / Math.max(0.12, 1 - p.ini), 0, 1); const vn = Math.max(0.2, G.v), falta = (bal - ph) * cic / vn, av = Math.min(0.60 * e, (1 - bal) * cic * 0.5);
          casa_(i, p.para, 0.02); p.para.x += G.vx * falta + G.vx / vn * av; p.para.z += G.vz * falta + G.vz / vn * av; p.rol = 0;
        } else { if (p.ar) { p.p.copy(p.para); p.ar = false; pisa(i, mao); } p.rol = (ph - bal) / (1 - bal); }
      } else {
        p.rol = 0; casa_(i, p.para, 0);
        if (!p.ar) { const o = (mao ? H : P)[1 - i], er = Math.hypot(p.para.x - p.p.x, p.para.z - p.p.z) / e, ey = Math.abs(volta(M.ry + s * abre - p.yaw)); casa_(1 - i, A, 0); const ero = Math.hypot(A.x - o.p.x, A.z - o.p.z) / e; if (!o.ar && (er > 0.17 || ey > 0.42) && er + ey * 0.4 >= ero) { p.ar = true; p.k = 0; p.de.copy(p.p); p.yawDe = p.yaw; p.fi0 = p.fi; } }
        if (p.ar) { p.k = Math.min(1, p.k + dt / (mao ? 0.30 : 0.36)); if (p.k >= 1) { p.p.copy(p.para); p.p.y = alt(p.p.x, p.p.z, base()); p.ar = false; pisa(i, mao); if (!mao && M.pisadas > 0) M.pisadas--; } }
      }
      if (p.ar) { // no ar: levanta o calcanhar, dobra o joelho e procura o chao com a ponta para cima
        const k = p.k, h = k * k * (3 - 2 * k); p.para.y = alt(p.para.x, p.para.z, base()); p.yaw = p.yawDe + volta(M.ry + s * (abre - 0.07 * corre) - p.yawDe) * h; p.p.lerpVectors(p.de, p.para, h); const arco = Math.sin(PI * Math.pow(k, mix(0.8, 0.62, corre)));
        if (mao) { p.alto = arco * mix(0.13, 0.30, G.gal) * e + Math.max(0, Math.max(p.de.y, p.para.y) - p.p.y) * 0.9 * Math.sin(PI * k); p.fi = mix(p.fi0 || 0, fb, sv(k, 0.55, 1)) + Math.sin(PI * lim(k * 1.15, 0, 1)) * 0.95; p.dedo = arco; }
        else {
          p.alto = arco * (G.anda ? mix(0.085, mix(0.36, 0.30, q), corre) * (1 - 0.72 * cai) : 0.06) * e + Math.max(0, Math.max(p.de.y, p.para.y) - p.p.y) * 0.9 * Math.sin(PI * k);
          p.fi = mix(p.fi0 || 0, fb * 0.8, sv(k, 0.05, 0.6)) + Math.sin(PI * lim(k * 1.5, 0, 1)) * (0.75 * corre + 0.34 * cai) - 0.26 * (G.anda ? 1 - q * 0.8 : 0.3) * (1 - cai) * Math.sin(PI * sv(k, 0.45, 1.25)); p.dedo = -Math.max(0, p.fi) * 0.4 * (1 - k); }
      } else { p.alto = 0; const sobe = sv(p.rol, 0.58, 1.0) * (mao ? 0.62 : mix(0.62, 0.95, corre)); p.fi += (Math.max(fb, G.anda ? sobe : 0) - p.fi) * Math.min(1, dt * 26); p.dedo = mao ? 0 : -Math.max(0, p.fi); }
    }
    // tornozelo do pe i no mundo: girando sobre a "bola" do pe quando o calcanhar sobe
    const tornozelo = (i, o) => { const p = P[i], e = esc(), f = Math.max(0, p.fi), sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), h = hA - BOLA_Y, fr = (PLANTA * (1 - Math.cos(f)) + h * Math.sin(f)) * e, al = (BOLA_Y + PLANTA * Math.sin(f) + h * Math.cos(f)) * e; return o.set(p.p.x + sn * fr, p.p.y + (p.alto + al) * G.cima, p.p.z + cs * fr); };
    // dois ossos (perna: sg 1, o joelho dobra para tras; braco: sg -1, o cotovelo dobra para a frente). Alvo e polo no mundo; a rotacao do primeiro osso sai em qa
    function dobra(a, La, Lb, alvo, polo, sg) {
      const e = esc(); La *= e; Lb *= e; a.parent.getWorldQuaternion(qP); S.copy(a.position).applyMatrix4(a.parent.matrixWorld);
      Dv.copy(alvo).sub(S); const d = lim(Dv.length(), 0.15 * e, La + Lb - 0.004 * e); Dv.normalize(); const x = (La * La - Lb * Lb + d * d) / (2 * d), h = Math.sqrt(Math.max(1e-6, La * La - x * x));
      C.copy(polo).addScaledVector(Dv, -polo.dot(Dv)); if (C.lengthSq() < 1e-6) C.set(0, 0, 1); C.normalize().multiplyScalar(h).addScaledVector(Dv, x); U.copy(C).normalize(); F.copy(Dv).multiplyScalar(d).sub(C).normalize(); const kn = Math.acos(lim(U.dot(F), -1, 1));
      Yv.copy(U).negate(); Zv.copy(F).addScaledVector(U, -F.dot(U)); if (Zv.lengthSq() < 1e-7) Zv.copy(polo).negate(); Zv.normalize(); if (sg > 0) Zv.negate(); Xv.crossVectors(Yv, Zv); qW.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)); qa.copy(qP).invert().multiply(qW); return sg * kn;
    }
    // o braco i alcanca um ponto (pulso no mundo) com a mao numa direcao (d: dedos, n: para onde olha a palma), com o peso k
    function alcanca(i, k, pulso, d, n, polo, f1, f2) {
      if (k < 0.004) return; const b = bracos[i], ex = dobra(b.ombro, 0.82, 0.86, pulso, polo, -1); tronco.getWorldQuaternion(qc); b.ombro.quaternion.slerp(qa, k); b.ante.rotation.x = mix(b.ante.rotation.x, ex, k);
      qc.multiply(b.ombro.quaternion).multiply(b.ante.quaternion); Yv.copy(d).normalize().negate(); Zv.copy(n).negate(); Zv.addScaledVector(Yv, -Zv.dot(Yv)); if (Zv.lengthSq() < 1e-6) Zv.set(0, 1, 0); Zv.normalize(); Xv.crossVectors(Yv, Zv); qT.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)).premultiply(qc.invert());
      const an = qT.angleTo(qb.identity()); if (an > 1.75) qT.copy(qb.identity().slerp(qT, 1.75 / an)); b.ante.ponta.quaternion.slerp(qT, k);
      for (let j = 0; j < 4; j++) { const dd = dedos[i * 4 + j], v = 1 + 0.14 * sen(j * 2.3 + i); dd.f1.rotation.x = mix(dd.f1.rotation.x, f1 * v, k); dd.f2.rotation.x = mix(dd.f2.rotation.x, f2 * v, k); }
    }
    // pe nivelado com o chao (ou solto, se a canela esta deitada); nas cenas, acompanha a pose que a cena mandou
    const qPe = QT(), qN = QT(), vD = V();
    function nivela(i) {
      const alvo = hd ? hd.pes[i] : pernas[i].canela.ponta, base = hd ? pernas[i].canela.ponta : pernas[i].canela, p = P[i], cena = !!J.poseCriatura || !!M.emPose || G.quadro !== M._quadro || M.queda > 0.02; let yaw = p.yaw, fi = p.fi, dedo = p.dedo;
      base.getWorldQuaternion(qPe); vD.set(0, -1, 0).applyQuaternion(qPe); const noTeto = !cena && G.cima < 0, teto = noTeto || (cena && vD.y > 0.12), emPe = noTeto ? 1 : sv(teto ? vD.y : -vD.y, 0.10, 0.50); // (no teto, a sola gruda no teto)
      if (cena) { vD.set(0, 0, 1).applyQuaternion(teto ? qPe : grupo.quaternion); yaw = Math.atan2(vD.x, vD.z) + (teto ? 0 : (i ? 1 : -1) * 0.13); fi = 0; dedo = 0; }
      qN.setFromEuler(eu.set(noTeto ? -fi : fi, yaw, teto ? PI : 0, 'YXZ')); if (hd) qN.multiply(hd.pe0[i]); qN.premultiply(qPe.invert());
      const r0 = hd ? hd.rel0[i] : qb.set(0, 0, 0, 1), an = qN.angleTo(r0), mx = 1.05 + 0.35 * G.W.q * (cena ? 0 : 1); if (an > mx) qN.copy(qb.copy(r0).slerp(qN, mx / an));
      qPe.copy(r0).multiply(qW.setFromAxisAngle(EX, 0.45)); alvo.quaternion.copy(qPe).slerp(qN, emPe); if (hd) hd.pontas[i].rotation.x = dedo * emPe;
    }
    if (hd) hd.ligar(nivela);
    // o leque de orelhas do lado i: l = aberto (1) ou colado para tras (0); f = tremelique; tr = vibracao de quem escuta
    function orelha(i, l, f, tr) {
      const s = i ? 1 : -1, [o1, o2, o3] = hd.orelhas[i], fecha = 1 - l;
      o1.rotation.set(-0.24 * fecha + f * 0.10, s * (fecha * 0.52 - 0.10 * l + f * 0.26 + tr), s * (-0.10 * l - f * 0.12)); o2.rotation.set(0.16 * fecha, s * (fecha * 0.70 - 0.20 * l + f * 0.34 + tr * 2), s * (0.34 * fecha - 0.16 * l - f * 0.16)); o3.rotation.set(0.10 * fecha, s * (fecha * 0.55 - 0.22 * l + f * 0.40 - tr * 2), s * (0.50 * fecha - 0.24 * l + f * 0.18));
    }
    const leque = (l, t) => { if (hd) for (let i = 0; i < 2; i++) orelha(i, l, 0, Math.sin(t * 38 + i * 2) * 0.014 * l); };
    const crac = f => { if (M.aoEstalar) M.aoEstalar(f); };

    // para onde a cabeca vai: congela, vira de estalo para o som, deita devagar para um lado (quase 90 graus) e, de repente, estala para o outro
    function olhar(dt, est, ouv, proc, caca, Ln) {
      G.tOlha -= dt; const fo = M.foco, rumoF = fo ? lim(volta(Math.atan2(fo.x - M.pos.x, fo.z - M.pos.z) - M.ry), -1.25, 1.25) : 0, s1 = R() < 0.5 ? -1 : 1;
      if (G.tOlha <= 0) {
        const y0 = G.olhaY, z0 = G.olhaZ; G.passoO = (G.passoO || 0) + 1;
        if (M.modo === 'grita') { G.olhaW = 26; G.olhaY = 0; G.olhaZ = 0; G.olhaX = 0; G.tOlha = 0.1; G.chac = Math.max(G.chac, 0.30); }
        else if (M.modo === 'cheira') { G.ladoC = G.ladoC ? -G.ladoC : s1; const sec = R() < 0.22; G.olhaW = sec ? 24 : 1.7; G.olhaY = G.ladoC * (0.12 + 0.22 * R()); G.olhaZ = -G.ladoC * (0.30 + 0.45 * R()); G.olhaX = (R() * 2 - 1) * 0.10; G.tOlha = sec ? 0.5 + R() * 0.5 : 1.3 + R() * 0.9; } // cheira um lado do rosto, depois o outro
        else if (M.modo === 'parado') { G.olhaW = 0.9; G.olhaY = (R() * 2 - 1) * 0.18; G.olhaZ = s1 * (0.10 + 0.30 * R()); G.olhaX = 0.16 + 0.10 * R(); G.tOlha = 2.6 + R() * 3; if (R() < 0.20) { G.chac = 0.42; crac(0.6); } } // morta em pe: a cabeca pendurada, e um tranco de vez em quando
        else if (M.modo === 'armario' || M.modo === 'murro' || M.modo === 'abre') { G.ladoA = G.ladoA ? -G.ladoA : s1; G.olhaW = 1.9; G.olhaY = G.ladoA * 1.08; G.olhaZ = -G.ladoA * 0.30; G.olhaX = 0.04; G.tOlha = 2.4 + R() * 1.5; } // uma orelha na madeira, depois a outra
        else if (est === 'ouvindo' || M.modo === 'espia' || M.modo === 'alto') {
          if (G.passoO % 2) { G.olhaW = 1.5 + R() * 0.7; G.olhaZ = (z0 > 0.05 ? -1 : z0 < -0.05 ? 1 : s1) * (0.80 + 0.50 * R()); G.olhaY = lim(y0 * 0.6 + (R() * 2 - 1) * 0.35, -1.1, 1.1); G.olhaX = (R() * 2 - 1) * 0.16; G.tOlha = 1.5 + R() * 1.3; } // deita devagar
          else { G.olhaW = 27; G.olhaZ = -z0 * (0.25 + 0.5 * R()); G.olhaY = R() < 0.55 ? rumoF : (R() * 2 - 1) * 1.0; G.olhaX = (R() * 2 - 1) * 0.20; G.tOlha = 0.55 + R() * 1.1; } // estala
        } else if (est === 'cacando') { G.olhaW = 20; G.olhaY = rumoF * 0.8; G.olhaZ = s1 * (0.05 + 0.18 * R()); G.olhaX = 0; G.tOlha = 0.25 + R() * 0.5; if (R() < 0.22) G.chac = 0.42; } // sacode a cabeca inteira
        else if (est === 'investigando' || est === 'procurando') { G.olhaW = R() < 0.45 ? 22 : 4; G.olhaY = R() < 0.4 ? rumoF : (R() * 2 - 1) * 0.95; G.olhaZ = s1 * R() * 0.55; G.olhaX = (R() * 2 - 1) * 0.16; G.tOlha = 0.6 + R() * 1.4; }
        else { G.olhaW = R() < 0.30 ? 24 : 1.8; G.olhaY = (R() * 2 - 1) * 0.50; G.olhaZ = s1 * (0.10 + 0.45 * R()); G.olhaX = 0.10 + (R() * 2 - 1) * 0.16; G.tOlha = 1.2 + R() * 3.0; } // vagando: a cabeca pende, morta
        if (G.olhaW > 15 && est !== 'cacando') { const m = Math.abs(G.olhaY - y0) + Math.abs(G.olhaZ - z0); if (m > 0.55) crac(lim(m / 1.8, 0.35, 1)); }
        if (R() < 0.6) { const k = R() < 0.5 ? 0 : 1; G.flick[k].v += 9 + R() * 8; }
      }
    }

    function pose(dt, t, v, Q, resp0) {
      if (hd && hd.cabelo) hd.cabelo.soma(dt); const est = M.estado, W = G.W, vai = (k, alvo, r) => (W[k] += (alvo - W[k]) * Math.min(1, dt * r)), e = esc(), idt = 1 / Math.max(dt, 1e-3), modo = Q > 0.01 ? '' : M.modo || '', ps = M.post, Ln = 1 - Q;
      G.cima = M.tetoK > 0.5 ? -1 : 1; const tk = M.tetoK || 0, noAr = tk > 0 && tk < 1 ? Math.sin(PI * tk) : 0; if (tk > 0 && tk < 1) solto = true; if (G.cima !== G.cimaAnt) { G.cimaAnt = G.cima; solto = true; }
      const caca = vai('caca', est === 'cacando' ? 1 : 0, 5), ouv = vai('ouv', est === 'ouvindo' && modo !== 'parado' && !(modo === 'raiva' && M._tModo < 1.7) ? 1 : 0, 7), raiva = vai('raiva', modo === 'raiva' && M._tModo < 1.6 ? 1 : 0, 9), proc = vai('proc', est === 'investigando' || est === 'procurando' ? 1 : 0, 4), come = vai('come', est === 'comendo' ? 1 : 0, 6);
      const chao = vai('chao', modo === 'chao' ? 1 : 0, 3.2), alto = vai('alto', modo === 'alto' ? 1 : 0, 2.6), espia = vai('espia', modo === 'espia' ? 1 : 0, 3.4), arm = vai('arm', modo === 'armario' || modo === 'murro' || modo === 'abre' ? 1 : 0, 3.6), noTeto = tk > 0 ? 1 : 0, morta = modo === 'parado' ? 1 : 0, chei = vai('chei', modo === 'cheira' || modo === 'grita' ? 1 : 0, 2.6), gri = modo === 'grita' ? 1 : 0;
      const perto = M.perto === undefined ? 99 : M.perto, bote = vai('bote', est === 'cacando' && perto < 2.7 && !(M.reacao > 0) ? 1 : 0, perto < 2.7 ? 7 : 3);
      const podeQ = !(hd && hd.taco), querQ = podeQ && Q < 0.01 && (modo === 'quatro' || modo === 'chao' || noTeto || est === 'comendo' || ((modo === 'cheira' || modo === 'grita') && M.modoId === 1)) ? (est === 'cacando' && !noTeto ? sv(ps.frente === undefined ? 2 : ps.frente, 0.65, 1.15) : 1) : 0; W.q = lim(G.mq.vai(querQ, querQ > W.q ? 8.5 : 9.5, 1, dt), 0, 1); if (noTeto) { W.q = 1; G.mq.x = 1; } const q = W.q, q1 = 1 - q;
      G.tEst += dt; if (est !== G.estadoAnt) { G.tEst = 0; if (est === 'ouvindo') { G.estalo = 0.75; G.tOlha = 0.10; G.passoO = 1; } if (est === 'cacando') { G.cx.v -= 6; G.leque.forEach(l => { l.v += 5; }); G.tOlha = 0; G.chac = 0.35; } G.estadoAnt = est; }
      // velocidade de verdade (suave), aceleracao e giro
      const vx = (M.pos.x - G.x) * idt, vz = (M.pos.z - G.z) * idt, kv = Math.min(1, dt * 9), v0 = G.v; G.x = M.pos.x; G.z = M.pos.z; if (Math.hypot(vx, vz) < 12) { G.vx += (vx - G.vx) * kv; G.vz += (vz - G.vz) * kv; } G.v = Math.hypot(G.vx, G.vz); G.ac += (lim((G.v - v0) * idt, -8, 8) - G.ac) * Math.min(1, dt * 6);
      G.giro += (lim(volta(M.ry - G.ry) * idt, -4, 4) - G.giro) * Math.min(1, dt * 7); G.ry = M.ry;
      const vn = G.v / e, a = sv(vn, 0.08, 0.9), corre = sv(vn, 2.4, 4.4), Es = M.espreita * (1 - q), manca = vai('manca', (est === 'vagando' || est === 'procurando') && vn < 2 && q < 0.1 ? 1 : 0, 3);
      passos(dt); const g = G.f * 2 * PI, bal = G.bal || 0.4, gal = G.gal * a, fg = x => Math.cos(2 * PI * (G.f - x));
      // avanco de cada pe em relacao ao quadril (-1 atras .. 1 na frente): os bracos e o tronco respondem a ele
      const sn = sen(M.ry), cs = Math.cos(M.ry), av = P.map(p => lim(((p.p.x - M.pos.x) * sn + (p.p.z - M.pos.z) * cs) / (0.55 * e) + 0.95 * q, -1, 1) * a), dif = (av[1] - av[0]) * 0.5;

      // ---- respiracao: funda e lenta parado, curta cacando; escutando, prende o ar
      G.resp = (G.resp || 0) + dt * mix(1.55, 5.6, Math.max(caca, corre * 0.8)) * (1 - ouv * 0.72); const rs = sen(G.resp) * mix(0.022, 0.044, caca) * (1 - ouv * 0.7); peito.scale.set(1 + rs, 1 + rs * 0.12, 1 + rs * 1.5);

      // ---- quadril: gira com a perna da frente, cai para o lado do pe que esta no ar, sobe e desce a cada passo; mancando, desaba para o lado da perna ruim
      const apoio = P[0].ar && !P[1].ar ? 1 : P[1].ar && !P[0].ar ? -1 : 0; G.lado = (G.lado || 0) + (apoio - (G.lado || 0)) * Math.min(1, dt * mix(6, 13, corre));
      const parado = (1 - a) * Ln, troca = sen(t * 0.43 + 1.3) + 0.4 * sen(t * 0.19), agacha = Math.max(ps.teto, ps.descer * 0.3, ps.porta * 0.75 * (1 - 0.45 * espia)) * (1 - q), ruim = Math.max(0, -G.lado) * manca * a;
      M.agacha = Q < 0.01 ? agacha : 0; G.decl += (lim(((H[0].p.y + H[1].p.y) - (P[0].p.y + P[1].p.y)) * 0.5 / (1.05 * e), -0.9, 0.9) * G.cima - G.decl) * Math.min(1, dt * 7);
      const bob = Math.cos(4 * PI * (G.f - (corre > 0.5 ? 0 : bal * 0.5))) * mix(0.022, 0.050, corre) * a;
      let hy = -0.050 - 0.030 * a - 0.075 * caca - 0.045 * corre - 0.150 * Es - 0.255 * M.agacha - 0.05 * ouv + bob + rs * 0.12 * parado - 0.055 * ruim + 0.075 * alto - 0.10 * arm - 0.12 * espia - 0.10 * bote - 0.06 * chei;
      const hyQ = mix(-0.40 + 0.03 * sen(4 * PI * G.f) * a, -0.36 + 0.055 * Math.cos(4 * PI * (G.f - 0.03)), gal) - 0.13 * chao - 0.26 * come + lim((P[0].p.y + P[1].p.y) * 0.5 - base(), -0.7, 0.7) * G.cima * 0.9; hy = mix(mix(hy, hyQ, q), 0, Q) + G.chY * chei;
      quadril.rotation.y = (dif * mix(0.24, 0.34, q) + lim(G.giro * 0.05, -0.2, 0.2)) * Ln; quadril.rotation.z = (G.lado * mix(0.055, 0.10, manca) * a * q1 + troca * 0.030 * parado + (q > 0.01 ? q * (1 - gal) * a * 0.12 * sen(g) : 0)) * Ln;
      const pelve = mix(0.05 + 0.09 * caca + 0.10 * Es, mix(0.62 + 0.10 * chao, 0.60 + 0.30 * fg(0.90), gal), q); quadril.rotation.x = pelve * Ln;
      const fr = ps.frente === undefined ? 2.8 : ps.frente; corpo.position.x = (G.lado * mix(0.050, 0.022, corre) * a * q1 + troca * 0.030 * parado) * Ln; corpo.position.z = mix(-0.045 * Es - 0.03 * caca - 0.05 * M.agacha, -0.50 + 0.06 * chao - lim(1.30 - fr, 0, 0.45) * (1 - noTeto) * (1 - chei), q) * Ln + G.chZ * chei; corpo.rotation.set(0, 0, 0);

      // ---- tronco curvado (perto da parede ele se endireita; na porta se dobra); de quatro, deitado para a frente, com a espinha que encolhe e estica no galope
      const inc0 = X.inc(), incAnim = inc0 + 0.05 * a + 0.27 * caca + 0.24 * Es - 0.06 * ouv + sen(G.resp + 0.6) * 0.016 + lim(G.ac * 0.030, -0.14, 0.16) * a + 0.13 * manca * a - 0.40 * alto + 0.10 * arm - 0.10 * espia - 0.16 * bote;
      let inc = incAnim;
      if (Q < 0.01) { const incMax = Math.asin(lim((ps.cabeca - 0.62) / 0.98, 0, 1)); inc = Math.min(incAnim, Math.max(0.12, incMax)); inc += (incAnim - inc) * Math.max(ps.porta, espia); inc -= (inc - inc0 * 0.35) * Math.max(ps.descer * 0.5, ps.teto * 0.75) * (1 - ps.porta); inc += ps.porta * 0.20 * (1 - espia); } else inc = mix(inc, -0.04, Q);
      const incQ = mix(1.36 + 0.05 * sen(4 * PI * G.f) * a, 1.27 + 0.17 * fg(0.28), gal) + 0.58 * chao + 0.42 * come - Math.atan(G.decl) * 0.9 - 0.05 * sen(G.resp); inc = mix(inc, incQ, q) + raiva * (0.20 + 0.42 * sen(t * 11)) + G.chIn * chei * q1;
      tronco.rotation.x = inc - quadril.rotation.x; tronco.rotation.y = (-dif * mix(0.40, 0.60, q) - quadril.rotation.y * 0.6) * Ln; tronco.rotation.z = (-quadril.rotation.z * 1.5 - G.lado * 0.03 * a - lim(G.giro * vn * 0.018, -0.12, 0.12)) * q1 - quadril.rotation.z * 1.8 * q + ruim * 0.14 * q1;
      // cacando em pe: um braco se estica para agarrar enquanto o outro arma o bote; o tronco torce junto
      G.tAlc -= dt; if (G.tAlc <= 0) { G.tAlc = 0.75 + R() * 0.9; G.alcA = 1 - G.alcA; } const alc = lim(G.alc.vai(G.alcA, 9, 0.75, dt), -0.1, 1.1), cE = caca * q1; tronco.rotation.y -= (alc * 2 - 1) * 0.34 * cE * (1 - bote);
      const lE = M.ladoEspia || 1; tronco.rotation.z -= lE * 0.46 * espia; tronco.rotation.y += lE * 0.10 * espia;

      // ---- cabeca
      olhar(dt, est, ouv, proc, caca, Ln);
      if (R() < dt * (proc > 0.5 ? 0.40 : ouv > 0.5 ? 0.10 : 0.20) * Ln) { G.cy.v += (R() < 0.5 ? -1 : 1) * (7 + R() * 7); G.cz.v += (R() * 2 - 1) * 9; G.cx.v += (R() * 2 - 1) * 5; G.flick.forEach(f => { f.v += 8 + R() * 8; }); }
      G.chac = Math.max(0, G.chac - dt); if (raiva > 0.5 && G.chac < 0.1) G.chac = 0.42; const ch = G.chac > 0 ? sen(Math.min(1, G.chac / 0.42) * PI) : 0, wc = G.olhaW || 6, cy = G.cy.vai(G.olhaY * Ln, wc, 0.68, dt) + ch * sen(t * 52) * 0.42, cz = G.cz.vai(G.olhaZ * Ln + (M.inclinacaoExtra || 0), wc, 0.62, dt) + ch * sen(t * 47 + 1) * 0.34, cxm = G.cx.vai(G.olhaX * Ln, wc, 0.65, dt);
      if ((est === 'ouvindo' || est === 'procurando') && M.fareja <= 0 && R() < dt * 0.16) M.fareja = 1.5; if (modo === 'cheira' && M.fareja <= 0 && (G.tFar = (G.tFar || 0) - dt) <= 0) { M.fareja = 0.75; G.tFar = R() < 0.4 ? 0.9 + R() * 0.7 : 0.12; } M.fareja = Math.max(0, M.fareja - dt); const fj = M.fareja > 0 ? sen(M.fareja / 1.5 * PI) : 0;
      let px = 0.20 + 0.18 * Es + 0.10 * caca - 0.06 * ouv - 0.10 * fj + 0.16 * manca - 0.16 * alto + 0.04 * espia; px -= px * ps.aperto * 0.8; px = mix(px, mix(lim(0.62 - inc, -0.95, 0.4), 0.60, Math.max(chao, come * 0.55)), q);
      const mira = mix(mix(mix(0.10, 0.03, Math.max(ouv, caca)) + 0.05 * Es + 0.30 * manca * (1 - proc) + 0.10 * alto + 0.42 * morta, noTeto ? -0.85 : -0.05 + 0.30 * proc * (1 - chei), q) * (1 - chei), 1.05 + 0.28 * sen(t * 9.5), come) - fj * 0.42 + sen(t * 24) * 0.035 * fj; // para onde o rosto aponta, no mundo (positivo = para baixo)
      const kz = mix(0.25, 0.34, ouv); pescoco.rotation.set(px * Ln, cy * 0.35, cz * kz - lE * 0.30 * espia); const hx = lim(mira - (inc + px) * Ln, -1.15, 0.6);
      cabeca.rotation.set(hx * Ln + cxm + sen(t * 31) * 0.012 * (caca + 0.3 * ouv), cy * 0.75 - (tronco.rotation.y + quadril.rotation.y) * 0.8 * Ln, cz * mix(0.85, 0.72, ouv) - (tronco.rotation.z + quadril.rotation.z) * 0.8 * Ln * (1 - espia) - lE * 0.55 * espia + Q * 0.65);

      // ---- queixo: estala quando para para escutar; escancara cacando
      G.estalo = Math.max(0, G.estalo - dt); const est3 = G.estalo > 0 ? Math.pow(Math.abs(sen(G.estalo * 17)), 3) * 0.20 : 0;
      mandibula.rotation.x = mix(mix(0.035 + 0.05 * Math.max(0, sen(G.resp)) + est3 + fj * 0.05 + proc * 0.07 + 0.10 * alto + 0.16 * chao, 0.52 + 0.13 * sen(t * 7.3) + 0.06 * sen(t * 23) + 0.16 * gal * q + (0.38 + 0.08 * sen(t * 33)) * bote, Math.max(caca, raiva)) + 0.25 * raiva + chei * (gri ? 0.86 + 0.10 * sen(t * 47) : 0.10 + 0.09 * sen(t * 0.9) + 0.02 * sen(t * 21)), 0.16 + 0.55 * Math.abs(sen(t * 8.5)), come) * Ln + Q * (0.42 + sen(t * 1.3) * 0.1);

      // ---- orelhas: o leque abre para escutar, tremula, e gruda para tras na hora de cacar
      const abre = mix(mix(0.42, 0.82, proc), 1, Math.max(ouv, espia, arm)) * (1 - Math.max(caca, gri)) + 0.04 * caca;
      if (hd) for (let i = 0; i < 2; i++) {
        G.tFlick[i] -= dt; if (G.tFlick[i] <= 0) { G.tFlick[i] = mix(3.5, 1.1, Math.max(ouv, proc)) * (0.4 + R()); G.flick[i].v += 6 + R() * 7; }
        orelha(i, G.leque[i].vai(abre * Ln, 9, 0.6, dt), G.flick[i].vai(0, 26, 0.32, dt), ouv * sen(t * 38 + i * 2) * 0.012);
      }
      if (X.orelhas) X.orelhas.forEach((o, i) => { o.rotation.y = ouv * sen(t * 6 + i) * 0.25; });

      // ---- bracos: compridos e soltos; os alvos sao no MUNDO (o braco e filho do tronco: curvar o tronco tambem gira o braco)
      const ab = Math.max(ps.aperto, lim((M.virando - 0.35) / 0.6, 0, 1)) * (1 - bote * 0.7), Wd = x => x - inc;
      bracos.forEach((b, i) => {
        const s = b.s, op = av[1 - i], B = G.br[i], ga = sen(2 * PI * G.f + (i ? 0 : PI) + 0.5), al = i ? alc : 1 - alc, morto = i ? 0 : manca; let ox = -0.10 - 0.42 * op * (1 - 0.6 * morto), oz = s * (0.13 + 0.05 * a), ex = -0.30 - 0.20 * Math.max(0, op) - 0.05 * a + 0.20 * morto, pu = 0.16 + 0.10 * op, tw = s * 0.85;
        const m2 = (k, x, z, el, w, tt) => { if (k < 1e-3) return; ox = mix(ox, x, k); oz = mix(oz, s * z, k); ex = mix(ex, el, k); pu = mix(pu, w, k); tw = mix(tw, s * tt, k); };
        m2(Es, -0.72 + 0.14 * sen(t * 0.9 + i * 2.4) - 0.16 * op, 0.20, -1.06 + 0.16 * sen(t * 0.7 + i), -0.42, 0.25);     // espreitando: maos na frente, tateando o ar
        m2(ouv * (1 - alto), -0.26 - 0.16 * i, 0.12, -1.55 + 0.22 * i, 1.00, 0.60);                                        // escutando: bracos recolhidos, maos moles penduradas na frente do peito
        m2(alto, 0.04, 0.10, -0.10, 0.05, 0.75);                                                                           // esticado: bracos mortos ao lado do corpo
        m2(corre * (1 - caca), -0.55 - 0.45 * op, 0.20, -0.95, 0.10, 0.4);
        m2(cE, mix(0.26 + 0.28 * ga, -1.22 + 0.16 * ga, al), mix(0.42, 0.02, al), mix(-1.75, -0.34 - 0.16 * ga, al), mix(0.30, -0.30, al), mix(0.55, 0.12, al)); // cacando: um agarra, o outro arma
        m2(bote, -1.12 + 0.10 * sen(t * 17 + i * 2), 0.52 - 0.22 * sen(t * 6 + i), -0.74 + 0.16 * sen(t * 13 + i), -0.42, -0.15);  // bote: os dois bracos abertos, fechando em cima de voce
        m2(raiva, -1.75 + 1.05 * sen(t * 13 + i * PI), 0.42, -0.75 + 0.45 * sen(t * 13 + i * PI + 1), 0.2, 0.2);                 // raiva: esmurra o ar, as paredes, o que tiver
        ox = Wd(ox); const bl = op * 0.14, pr = (x, el, k) => { if (k > 1e-3) { ox = mix(ox, Wd(x), k); ex = mix(ex, el, k); } };
        pr(-0.12 - bl, -0.5, ab * q1); pr(-0.45 - bl * 0.5, -1.0, ps.subir * 0.85); pr(-0.05 - bl, -0.35, ps.descer * 0.5); pr(-0.35, -1.25, ps.porta * 0.9); // rente a parede, subindo, descendo, agachado na porta
        oz *= 1 - Math.max(ps.lado, ps.porta) * 0.88; oz += s * (0.16 * ps.descer * (1 - ps.lado) + rs * 0.9);
        const w = mix(mix(7.2, 9.5, a), 15, Math.max(caca, ab * 0.6)) * (1 - 0.35 * morto), z = mix(mix(0.42, 0.24, morto), 0.75, caca), sx = B.x.vai(ox + lim(G.ac * 0.035, -0.2, 0.2), w, z, dt), sz = B.z.vai(oz - s * lim(G.giro * s * 0.05, -0.16, 0.16), w, z, dt), se = Math.min(-0.04, B.e.vai(ex, w * 1.15, z, dt)), sp = B.p.vai(pu - B.x.v * 0.05, w * 1.5, 0.5, dt), st2 = B.tw.vai(tw, 8, 0.8, dt);
        b.ombro.rotation.set(mix(sx, 0.06 + 0.05 * sen(t * 1.1 + i * 2), Q), 0, mix(sz, s * (1.0 + i * 0.35 + sen(t * 0.7 + i) * 0.06), Q)); b.ante.rotation.set(mix(se, -0.22, Q), 0, 0); b.ante.ponta.rotation.set(lim(sp, -0.9, 1.1) * Ln + 0.3 * Q, st2, 0, 'YXZ');
      });
      // ---- dedos: nunca param; cacando viram gancho, o braco que alcanca abre a mao
      for (let k = 0; k < dedos.length; k++) { const d = dedos[k], i = k >> 2, al = i ? alc : 1 - alc, n = sen(t * 1.9 + d.fase) * 0.55 + sen(t * 4.7 + d.fase * 2.3) * 0.3, on = Math.max(Es, proc * 0.5), pul = sen(t * 9 + i * PI) * 0.5 + 0.5, tq = ouv * (R() < 0.02 ? 0.5 : 0); d.f1.rotation.x = mix(mix(mix(0.26 + n * 0.12, 0.10 + n * 0.26, on), 0.42 + n * 0.10 + tq, ouv), mix(0.50 + pul * 0.2, -0.05 + n * 0.10, Math.max(al, bote)), caca) + Q * 0.2; d.f2.rotation.x = mix(mix(mix(0.36 + n * 0.12, 0.42 + n * 0.22, on), 0.62 + n * 0.10, ouv), mix(0.95, 0.38 + pul * 0.20, Math.max(al, bote)), caca) + Q * 0.2; }

      // ---- pernas: o quadril abaixa se o pe ficou longe; cada perna alcanca o seu pe
      corpo.position.y = G.y = hy + G.baixa; const fk = Math.max(sv(Q, 0.0, 0.25), noAr * 0.85), up = G.cima; grupo.updateMatrixWorld(true);
      if (fk < 1) {
        let falta = 0; for (let i = 0; i < 2; i++) { tornozelo(i, AL[i]); S.copy(pernas[i].coxa.position).applyMatrix4(quadril.matrixWorld); const dh = Math.hypot(AL[i].x - S.x, AL[i].z - S.z), mx = Math.sqrt(Math.max(0.09, Math.pow((COXA + CANELA - 0.012) * e, 2) - dh * dh)), exc = (S.y - AL[i].y) * up - mx; falta = Math.max(falta, exc / e); }
        G.baixa += lim(-falta, -0.6, 0.02) * (falta > 0 ? Math.min(1, dt * 30) : Math.min(1, dt * 5)); if (falta <= 0) G.baixa += (0 - G.baixa) * Math.min(1, dt * 4); G.baixa = lim(G.baixa, -0.55, 0);
        corpo.position.y = G.y = hy + G.baixa; corpo.updateMatrixWorld(true);
        for (let i = 0; i < 2; i++) { const s = (i ? 1 : -1) * up, l = s * mix(0.20 + 0.34 * Es + 0.30 * M.agacha + 0.12 * caca + 0.25 * arm + 1.3 * espia, mix(0.95, 0.42, gal) + 0.35 * chao, q); PO.set(sn + cs * l, (0.12 + 0.35 * q * (1 - gal)) * up, cs - sn * l).normalize(); const kn = dobra(pernas[i].coxa, COXA, CANELA, AL[i], PO, 1), c = pernas[i].coxa, j = pernas[i].canela; c.quaternion.copy(qa); j.rotation.set(kn, 0, 0); if (fk > 0) { c.quaternion.slerp(qb.setFromAxisAngle(EX, noAr ? -1.2 - i * 0.3 : -0.35 - i * 0.25), fk); j.rotation.x = mix(kn, noAr ? 1.5 : 0.5 + i * 0.3, fk); } }
      } else { solto = true; pernas.forEach((p, i) => { p.coxa.rotation.set(-0.35 - i * 0.25, 0, (i ? 1 : -1) * 0.12); p.canela.rotation.set(0.5 + i * 0.3, 0, 0); }); }

      // ---- maos com lugar certo: no chao (de quatro), arrastando na parede, agarradas ao batente ou no esconderijo
      if (Q < 0.3) for (let i = 0; i < 2; i++) {
        const s = (i ? 1 : -1) * up, lx = cs * s, lz = -sn * s;
        { // arrasta a mao na parede (vagando e procurando)
          const D = i ? ps.parD : ps.parE, quer = D !== undefined && D > 0.42 && D < 1.02 && (est === 'vagando' || est === 'procurando') && q < 0.05 && a > 0.3 && ps.porta < 0.15 && ps.subir < 0.1 && ps.descer < 0.1 && espia < 0.05 && !(hd && hd.taco && i) ? 1 : 0; G.par[i] += (quer - G.par[i]) * Math.min(1, dt * (quer ? 3.2 : 6)); if (quer) G.parD[i] += (D - G.parD[i]) * Math.min(1, dt * 9); const k = G.par[i] * Ln;
          if (k > 0.004) { const pg = PEGA[i], hh = (1.16 + 0.10 * sen(t * 0.7 + i) + 0.02 * sen(t * 9)) * e; pg.d.set(lx * 0.42 - sn * 0.70, 0.42, lz * 0.42 - cs * 0.70).normalize(); pg.n.set(lx * 0.90 + sn * 0.42, -0.05, lz * 0.90 + cs * 0.42).normalize(); pg.p.set(M.pos.x + lx * (G.parD[i] * e - 0.015) + sn * 0.16 * e, M.pos.y + hh, M.pos.z + lz * (G.parD[i] * e - 0.015) + cs * 0.16 * e).addScaledVector(pg.d, -0.30 * e); PO.set(lx * 0.35 - sn * 0.6, -0.9, lz * 0.35 - cs * 0.6); alcanca(i, sv(k, 0, 1), pg.p, pg.d, pg.n, PO, 0.10 + 0.05 * sen(t * 7 + i), 0.34); }
        }
        if (q > 0.004) { // mao no chao, arqueada como aranha (escutando o chao: palma aberta, colada)
          const p = H[i], fi = p.fi * (1 - 0.85 * chao), sy = Math.sin(p.yaw), cy2 = Math.cos(p.yaw), hw = mix(0.172 + 0.05 * sv(p.fi, 0.3, 0.9), 0.050, chao), ar = p.ar ? p.dedo : 0; Dv.set(sy * Math.cos(fi), -Math.sin(fi) * up, cy2 * Math.cos(fi)); A.set(-sy * Math.sin(fi), -Math.cos(fi) * up, -cy2 * Math.sin(fi)); const d = PEGA[i].d.copy(Dv), n = PEGA[i].n.copy(A);
          AM.set(p.p.x - sy * 0.12 * e, p.p.y + (hw * e + p.alto) * up, p.p.z - cy2 * 0.12 * e); PO.set(lx * 0.85 - sn * mix(0.45, 0.10, chao), (0.40 + 0.60 * chao) * up, lz * 0.85 - cs * mix(0.45, 0.10, chao)); alcanca(i, sv(q, 0.05, 0.85) * (1 - noAr * 0.8), AM, d, n, PO, mix(mix(-0.44, 0.30, ar), -0.02, chao), mix(mix(0.92, 0.45, ar), 0.06, chao)); }
        const pg = M.pega && M.pega[i], kp = pg ? sv(Math.max(espia, arm, chei) * (pg.k === undefined ? 1 : pg.k), 0, 1) * q1 : 0; // (batente, porta do armario: a inteligencia diz onde)
        if (kp > 0.004) { PO.set(pg.c ? pg.c[0] : lx * 0.8, pg.c ? pg.c[1] : -0.5, pg.c ? pg.c[2] : lz * 0.8); const pp = PEGA[i]; pp.d.set(pg.d[0], pg.d[1], pg.d[2]).normalize(); pp.n.set(pg.n[0], pg.n[1], pg.n[2]).normalize(); pp.p.set(pg.p[0], pg.p[1], pg.p[2]); alcanca(i, kp, pp.p, pp.d, pp.n, PO, pg.f ? pg.f[0] : 0.5, pg.f ? pg.f[1] : 0.8); }
      }
      // ---- escutando o chao: a orelha encosta no assoalho, o rosto fica de lado, rente ao piso
      if (chao > 0.01 && q > 0.3) { const s = M.ladoChao || 1, k = sv(chao * q, 0.35, 1); pescoco.updateWorldMatrix(true, false); pescoco.getWorldQuaternion(qP); Yv.set(sn, -0.10, cs).normalize(); Zv.set(cs * s, 0.10 + 0.06 * sen(t * 0.8), -sn * s); Zv.addScaledVector(Yv, -Zv.dot(Yv)).normalize(); Xv.crossVectors(Yv, Zv); qT.setFromRotationMatrix(mm.makeBasis(Xv, Yv, Zv)).premultiply(qP.invert()); cabeca.quaternion.slerp(qT, k); }
      // ---- cheirando: o corpo se inclina ate o rosto parar a um palmo do rosto de quem ela achou
      if (chei > 0.02 && M.foco) { cabeca.updateWorldMatrix(true, false); S.setFromMatrixPosition(cabeca.matrixWorld); const alvoY = M.pos.y + (M.modoId === 1 ? 1.02 : 1.60) * e, fr2 = (M.foco.x - S.x) * sn + (M.foco.z - S.z) * cs, er = fr2 - (gri ? 0.46 : 0.56 - 0.10 * fj), ey = S.y - alvoY; G.chZ = lim(G.chZ + lim(er, -0.4, 0.4) * dt * (gri ? 9 : 2.6), -0.30, 0.55); if (q > 0.5) G.chY = lim(G.chY - lim(ey, -0.3, 0.3) * dt * 2.4, -0.30, 0.34); else { G.chIn = lim(G.chIn + lim(ey, -0.4, 0.4) * dt * 3.0, -0.25, 0.75); G.chY += (0 - G.chY) * Math.min(1, dt * 3); } } else { G.chIn *= 1 - Math.min(1, dt * 3); G.chZ *= 1 - Math.min(1, dt * 3); G.chY *= 1 - Math.min(1, dt * 3); }
      M._quadro = (M._quadro | 0) + 1; G.quadro = M._quadro; M.fase = g;
      if (!hd) { grupo.updateMatrixWorld(true); nivela(0); nivela(1); }
    }
    // a criatura inteira muda de lugar sem animacao nenhuma perceber (cenas em volta de um ponto, esteira dos testes)
    const desloca = (dx, dz) => { G.x += dx; G.z += dz; for (const p of [...P, ...H]) for (const c of [p.p, p.de, p.para]) { c.x += dx; c.z += dz; } if (hd && hd.cabelo && hd.cabelo.desloca) hd.cabelo.desloca(dx, dz); };
    return { pose, G, pes: P, maos: H, leque, desloca, replanta: () => { solto = true; } };
  }

  return { ler, material, textura, base, matDe, vestir, animador, st, quandoPronta(f) { if (st.pronta) f(); else st.avisos.push(f); } };
})();
