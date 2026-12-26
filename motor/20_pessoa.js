// pessoa.js — corpo humano do jogo (assets/pessoa, feito por tools/pessoa/gerar.py): pele de verdade, roupas com
// modelo proprio (jaqueta, moletom, camiseta, camisa, terno), 9 cabelos, dedos, palpebras e boca que mexem.
// Usa os mesmos "ossos" do J.criarBoneco, entao chapeus, mochilas e animacoes continuam servindo.
// Se a pasta nao existir no site, J.pessoa.pronto fica falso e o jogo usa o personagem antigo.
J.pessoa = (() => {
  const st = { pronto: false, man: null, esq: null, esqC: null, partes: {}, tex: {}, pedidos: {}, idx: {}, ouvintes: [], erro: null };
  const leve = () => J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte);
  const nivel = () => leve() ? 'baixa' : 'alta';
  // tamanho das texturas: no celular so a cor da pele vai em 2k (e o que aparece de perto)
  function nTex(nome) {
    const tem = st.man.tex[nome] || {}, q = J.cfg.d.qualidade, quer = leve() ? '512' : J.mobile ? (nome === 'pele_cor' ? '2k' : nome === 'pele_rug' ? '512' : '1k') : q === 'alta' && !/^pele|jaqueta/.test(nome) ? '1k' : '2k';
    return tem[quer] ? quer : tem['1k'] ? '1k' : Object.keys(tem)[0];
  }
  // qual modelo de roupa cada item da loja usa
  const PECA = { roupa2: 'moletom', roupa5: 'terno', roupa6: 'moletom', roupa7: 'moletom', roupa8: 'camiseta', roupa10: 'moletom', roupa11: 'moletom', roupa12: 'moletom', roupa13: 'terno', roupa14: 'camisa', roupa15: 'moletom', roupa16: 'camisa', roupa17: 'moletom', roupa19: 'moletom', roupa20: 'camisa', roupa21: 'camisa' };
  const pecaDe = r => r.peca || (J.vestuario && J.vestuario.ROUPAS[r.id] || {}).peca || PECA[r.id] || 'jaqueta';
  const CABELOS = ['curto', 'topete', 'franja', 'cacheado', 'black', 'medio', 'longo', 'ondulado', 'rabo', 'trancas', 'moicano', 'raspado', 'espetado', 'degrade', 'social', 'undercut', 'dread', 'nago', 'samurai', 'mullet', 'longofranja', 'chanel', 'pixie', 'cachos', 'chiquinha', 'trancalado', 'coque', 'meiopreso', 'puffs', 'boxbraids', 'repicado2'], RASPADOS = { raspado: 1, moicano: 1, topete: 1, degrade: 1, undercut: 1, samurai: 1 };

  // ---------- ossos de apoio do braco e dos dedos ----------
  // a malha veio com um osso so por junta: dobrando muito o cotovelo murchava, e girando o antebraco a manga torcia como papel de bala.
  // cinco ossos a mais por braco (filhos do ombro, sempre calculados a partir do ombro e do cotovelo de verdade) guardam o volume:
  // ombroH: meio caminho entre o tronco e o braco; ombroS: o braco sem o giro dele; cotH: meia dobra do cotovelo; cotS e cotM: antebraco sem giro e com meio giro.
  // cada junta de dedo tambem ganha o seu (d010H...): meia dobra, para o dedo fazer quina com osso e nao curva de borracha
  const AP = ['ombroH', 'ombroS', 'cotH', 'cotS', 'cotM'], QA = (a, i) => new THREE.Quaternion().fromArray(a, i), JD = []; for (const i of [0, 1]) { for (let k = 0; k < 4; k++) for (let f = 0; f < 3; f++) JD.push('d' + i + k + f); JD.push('p' + i + 1, 'p' + i + 2); }
  function apoios(E) {
    if (E.ossos.includes('cotH0')) return E; for (const i of [0, 1]) for (const n of AP) {
      const o = 'ombro' + i, c = 'cot' + i, k = n.startsWith('cot') ? c : o, r = E.repouso[k].slice(), z = n.startsWith('cot') ? E.zero[c].slice() : [0, 0, 0, 0, 0, 0, 1];
      if (n === 'ombroH') QA(E.repouso.tronco, 3).slerp(QA(E.repouso[o], 3), 0.5).toArray(r, 3); if (n === 'cotH') QA(E.repouso[o], 3).slerp(QA(E.repouso[c], 3), 0.5).toArray(r, 3); E.ossos.push(n + i); E.pais.push(o); E.zero[n + i] = z; E.repouso[n + i] = r;
    }
    for (const n of JD) { E.pais.push(E.pais[E.ossos.indexOf(n)]); E.ossos.push(n + 'H'); E.zero[n + 'H'] = E.zero[n].slice(); E.repouso[n + 'H'] = E.repouso[n].slice(); } return E;
  }
  // passa os pesos do braco e dos dedos para os ossos de apoio (e a barra da manga para de entortar junto com a mao)
  function repartir(g, pele) {
    const E = st.esq, id = {}; E.ossos.forEach((n, i) => { id[n] = i; }); const P = g.attributes.position, SI = g.attributes.skinIndex.array, SW = g.attributes.skinWeight.array, um = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3(), mat = n => new THREE.Matrix4().compose(new THREE.Vector3().fromArray(E.repouso[n], 0), QA(E.repouso[n], 3), um).invert(), lim1 = x => Math.max(0, Math.min(1, x));
    const L = [0, 1].map(i => ({ t: id.tronco, o: id['ombro' + i], c: id['cot' + i], p: id['pulso' + i], m: id['mao' + i], oH: id['ombroH' + i], oS: id['ombroS' + i], cH: id['cotH' + i], cS: id['cotS' + i], cM: id['cotM' + i], io: mat('ombro' + i), ic: mat('cot' + i) })), JI = pele ? JD.map(n => ({ b: id[n], a: id[E.pais[id[n]]], h: id[n + 'H'] })) : []; let W = {};
    const poe = (b, w) => { if (w > 0) W[b] = (W[b] || 0) + w; }, tira = b => { const w = W[b] || 0; delete W[b]; return w; }, meio = (a, b, h, wa, wb, t) => { const s = wa + wb; poe(h, s * (1 - Math.abs(2 * t - 1))); return [s * Math.max(0, 1 - 2 * t), s * Math.max(0, 2 * t - 1)]; }, quina = (x, k) => { const t = lim1(0.5 + (x - 0.5) * k); return 0.5 * t + 0.5 * t * t * (3 - 2 * t); };
    for (let q = 0; q < P.count; q++) {
      W = {}; let i = -1, mexeu = false; for (let k = 0; k < 4; k++) { const w = SW[q * 4 + k]; if (!w) continue; const b = SI[q * 4 + k]; W[b] = (W[b] || 0) + w; if (i < 0) for (const j of [0, 1]) if (b === L[j].o || b === L[j].c || b === L[j].p || b === L[j].m) i = j; }
      for (const j of JI) if (W[j.a] && W[j.b]) { const wa = tira(j.a), wb = tira(j.b), [a, b] = meio(j.a, j.b, j.h, wa, wb, quina(wb / (wa + wb), 1.35)); poe(j.a, a); poe(j.b, b); mexeu = true; }
      if (i >= 0) {
        const B = L[i]; mexeu = true; if (!pele && W[B.m]) { const w = tira(B.m); poe(B.c, w * 0.45); poe(B.p, w * 0.55); } // (a barra da manga segue o antebraco e so um pouco o pulso)
        const o = tira(B.o), c = tira(B.c), tr = o > 0 ? tira(B.t) : 0; let oo = o, cc = c; // quanto ainda fica no braco de cima e no antebraco
        if (o > 0 && c > 0) [oo, cc] = meio(B.o, B.c, B.cH, o, c, quina(c / (o + c), 1.45)); // (a dobra mais curta: o cotovelo faz quina, nao curva de mangueira)
        if (tr > 0) { const [a, b] = meio(B.t, B.o, B.oH, tr, oo, oo / (oo + tr)); poe(B.t, a); oo = b; }
        if (oo > 0) { v.fromBufferAttribute(P, q).applyMatrix4(B.io); const s = lim1((-v.y - 0.05) / 0.15); poe(B.oS, oo * (1 - s)); poe(B.o, oo * s); }
        if (cc > 0) { v.fromBufferAttribute(P, q).applyMatrix4(B.ic); const s = lim1((-v.y - 0.02) / 0.13); poe(B.cS, cc * Math.max(0, 1 - 2 * s)); poe(B.cM, cc * (1 - Math.abs(2 * s - 1))); poe(B.c, cc * Math.max(0, 2 * s - 1)); }
      }
      if (!mexeu) continue; const M = Object.keys(W).map(b => [+b, W[b]]).sort((a, b) => b[1] - a[1]).slice(0, 4), t = M.reduce((a, b) => a + b[1], 0); let resto = 255; for (let k = 3; k >= 0; k--) { const x = M[k], w = !x ? 0 : k ? Math.round(x[1] / t * 255) : resto; SI[q * 4 + k] = x ? x[0] : 0; SW[q * 4 + k] = w; resto -= w; }
    }
  }
  // o giro de cada osso de apoio sai sozinho do ombro, do cotovelo e dos dedos, na hora de desenhar
  const D0 = [0.40, -0.45, 0.80], qa1 = new THREE.Quaternion(), qa2 = new THREE.Quaternion(), qa3 = new THREE.Quaternion(), EYa = new THREE.Vector3(0, 1, 0), giroY = q => { let t = 2 * Math.atan2(q.y, q.w); if (t > Math.PI) t -= 2 * Math.PI; else if (t < -Math.PI) t += 2 * Math.PI; return t; };
  function ligarApoios(por) {
    const OB = THREE.Object3D.prototype.updateMatrix, E = st.esq; for (const i of [0, 1]) {
      const o = por['ombro' + i], c = por['cot' + i], R0 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), new THREE.Vector3(i ? D0[0] : -D0[0], D0[1], D0[2]).normalize()).invert(), liga = (n, f) => { const b = por[n + i]; b.updateMatrix = function () { f(this.quaternion); OB.call(this); }; };
      const tO = () => giroY(qa1.copy(R0).multiply(o.quaternion)); // (o giro do braco em volta dele mesmo, contado a partir do braco para a frente e para fora)
      liga('ombroS', q => { q.setFromAxisAngle(EYa, -0.78 * tO()); }); liga('ombroH', q => { qa2.copy(o.quaternion).multiply(qa3.setFromAxisAngle(EYa, -tO())); q.set(0, 0, 0, 1).slerp(qa2, 0.5).premultiply(qa3.copy(o.quaternion).invert()); });
      const reto = () => qa2.copy(c.quaternion).multiply(qa3.setFromAxisAngle(EYa, -giroY(c.quaternion))); liga('cotH', q => { q.set(0, 0, 0, 1).slerp(reto(), 0.5); }); liga('cotS', q => { q.copy(reto()); }); liga('cotM', q => { const t = giroY(c.quaternion); q.copy(c.quaternion).multiply(qa3.setFromAxisAngle(EYa, -0.5 * t)); });
      for (const n of JD) if (+n[1] === i) { // meio caminho entre a pose da malha e a de agora; dobrando, o no do dedo sai um pouco para fora
        const d = por[n], z = E.zero[n], q0 = QA(E.repouso[E.pais[E.ossos.indexOf(n)]], 3).invert().multiply(QA(E.repouso[n], 3)), fora = n[0] === 'p' ? 0.0007 : n[3] === '0' ? 0.0022 : 0.0013, va = new THREE.Vector3();
        por[n + 'H'].updateMatrix = function () { this.quaternion.copy(q0).slerp(d.quaternion, 0.5); const k = Math.min(1, Math.abs(qa1.copy(d.userData.q0).invert().multiply(d.quaternion).x) * 1.42); va.set(0, 0, -fora * k).applyQuaternion(this.quaternion); this.position.set(z[0] + va.x, z[1] + va.y, z[2] + va.z); this.scale.set(1 + 0.03 * k, 1, 1 + 0.05 * k); OB.call(this); };
      }
    }
  }

  // ---------- leitura do arquivo (MLH2) ----------
  function ler(buf, niv) {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x32484c4d) throw new Error('pessoa: formato desconhecido');
    const n = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    if (cab.esqueleto) st.esq = apoios(cab.esqueleto);
    for (const m of cab.malhas) {
      const s = k => m.secoes[k], v = m.vertices, q = new Uint16Array(buf, base + s('posicao')[0], v * 3), t = new Uint16Array(buf, base + s('uv')[0], v * 2), so = new Uint8Array(buf, base + s('sombra')[0], v);
      const P = new Float32Array(v * 3), U = new Float32Array(v * 2), C = new Uint8Array(v * 4);
      for (let i = 0; i < v; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = m.min[k] + q[i * 3 + k] / 65535 * m.ext[k]; U[i * 2] = m.uvMin[0] + t[i * 2] / 65535 * m.uvExt[0]; U[i * 2 + 1] = m.uvMin[1] + t[i * 2 + 1] / 65535 * m.uvExt[1]; C[i * 4] = C[i * 4 + 1] = C[i * 4 + 2] = so[i]; C[i * 4 + 3] = 255; }
      const g = new THREE.BufferGeometry(), I = m.i32 ? new Uint32Array(buf, base + s('indice')[0], m.indices) : new Uint16Array(buf, base + s('indice')[0], m.indices);
      g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + s('normal')[0], v * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
      if (s('ossoIdx')) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + s('ossoIdx')[0], v * 4), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + s('ossoPeso')[0], v * 4), 4, true)); }
      if (s('ossoIdx') && !/^(cabelo|touca)_|^(calca|bota|sobr|cilios|dentes|lingua)$/.test(m.nome)) repartir(g, m.nome === 'pele');
      if (s('fio')) g.setAttribute('fio', new THREE.BufferAttribute(new Int8Array(buf, base + s('fio')[0], v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 2.2); g.boundingBox = new THREE.Box3(new THREE.Vector3(-1.2, -0.4, -1.2), new THREE.Vector3(1.2, 2.2, 1.2));
      st.partes[m.nome] = { geo: g, grupos: m.grupos, info: m, nivel: niv };
    }
  }
  // geometria so com alguns grupos (regioes ou pedacos de pele visiveis), sem copiar os vertices
  function fatia(nome, aceita, chave) {
    const k = nome + '|' + chave; if (st.idx[k]) return st.idx[k];
    const p = st.partes[nome], I = p.geo.index.array, gs = p.grupos.filter(g => aceita(g[0])); let IX = p.de ? fatia(p.de, aceita, chave).index : null; // (uma forma da peca usa os mesmos triangulos da original)
    if (!IX) { let n = 0; gs.forEach(g => { n += g[2]; }); const J2 = new I.constructor(n); let o = 0; gs.forEach(g => { J2.set(I.subarray(g[1], g[1] + g[2]), o); o += g[2]; }); IX = new THREE.BufferAttribute(J2, 1); }
    const g = new THREE.BufferGeometry(); g.userData.forma = p.geo.userData.forma; for (const a in p.geo.attributes) g.setAttribute(a, p.geo.attributes[a]); if (p.geo.morphTargetsRelative) { g.morphTargetsRelative = true; g.morphAttributes = p.geo.morphAttributes; } g.setIndex(IX); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; return st.idx[k] = g;
  }

  // ---------- a crianca (o Davi) ----------
  // a mesma malha, com a forma de um menino de 11 anos e quatro expressoes do rosto (0 choro, 1 alivio, 2 medo, 3 esforco). Feito por tools/pessoa/crianca.py:
  // o arquivo so traz posicao e normal; uv, pesos, sombra e triangulos sao os do corpo adulto. Cada peca vira 'nome@c'.
  // As expressoes do adulto vem em outro arquivo, so com o que mexe no rosto: 'nome@e' (so as cenas usam: custa mais por vertice)
  const CRI = 'crianca1', EXPR = 'expressoes1'; // (nome novo a cada versao do arquivo: o navegador pode ter guardado o antigo)
  function lerForma(buf, suf) {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x31495243) throw new Error('crianca: formato desconhecido');
    const n = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n, novas = {};
    for (const m of cab.malhas) {
      const p = st.partes[m.nome], v = m.vertices; if (!p || p.geo.attributes.position.count !== v) throw new Error('crianca: ' + m.nome + ' nao bate com o corpo');
      const g = new THREE.BufferGeometry(); for (const a in p.geo.attributes) if (a !== 'posT' && a !== 'norT') g.setAttribute(a, p.geo.attributes[a]);
      if (m.secoes.posicao) { const q = new Uint16Array(buf, base + m.secoes.posicao[0], v * 3), P = new Float32Array(v * 3); for (let i = 0; i < v; i++) for (let k = 0; k < 3; k++) P[i * 3 + k] = m.min[k] + q[i * 3 + k] / 65535 * m.ext[k]; g.setAttribute('position', new THREE.BufferAttribute(P, 3)); }
      if (m.secoes.normal) g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, base + m.secoes.normal[0], v * 4), 4, true)); g.setIndex(p.geo.index); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox;
      if (m.morfos.length) {
        g.morphTargetsRelative = true; const mp = [], mn = []; for (const f of m.morfos) {
          const I = new Uint32Array(buf, base + f.i[0], f.n), D = new Int16Array(buf, base + f.d[0], f.n * 3), N = new Int8Array(buf, base + f.nd[0], f.n * 3), A = new Float32Array(v * 3), B = new Float32Array(v * 3);
          for (let i = 0; i < f.n; i++) for (let k = 0; k < 3; k++) { A[I[i] * 3 + k] = D[i * 3 + k] / 32767 * f.k; B[I[i] * 3 + k] = N[i * 3 + k] / 127 * 2; } mp.push(new THREE.BufferAttribute(A, 3)); mn.push(new THREE.BufferAttribute(B, 3)); }
        g.morphAttributes.position = mp; g.morphAttributes.normal = mn;
      }
      novas[m.nome + suf] = { geo: g, grupos: p.grupos, info: p.info };
    }
    Object.assign(st.partes, novas); return cab.esqueleto;
  }

  // a pele sem a cabeca: o pescoco vira uma coluna fechada que sobe para dentro da cabeca que entra no lugar (skin do Gato).
  // o que era queixo e nuca e puxado para a coluna (raio medido do proprio pescoco, a cada 20 graus) e o resto da cabeca sai
  const COLUNA = [0.060, 0.058, 0.0555, 0.0555, 0.0565, 0.0555, 0.052, 0.050, 0.050, 0.0505];
  function semCabeca(g, chave) {
    const k = 'pele|sc|' + chave; if (st.idx[k]) return st.idx[k]; const p = g.attributes.position, n0 = g.attributes.normal, nv = p.count, I = g.index.array, u = [];
    if (!st.coluna) { // (uma copia so das posicoes e normais, usada por todas as roupas)
      const X = new Float32Array(nv * 3), N = new Float32Array(nv * 3), sv = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      for (let i = 0; i < nv; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = n0.getX(i) / 127, b = n0.getY(i) / 127, c = n0.getZ(i) / 127;
        if (y > 1.462 && Math.abs(x) < 0.14) { const zz = z - 0.012, r = Math.hypot(x, zz), an = Math.abs(Math.atan2(x, zz)) * 9 / Math.PI, q = Math.min(8, an | 0), R = COLUNA[q] + (COLUNA[q + 1] - COLUNA[q]) * (an - q), s = sv(1.462, 1.480, y); if (r > R * 0.9) { const m = (R + Math.max(0, r - R) * (1 - s)) / r, w = s * sv(R * 0.9, R, r); x *= r > R ? m : 1; z = 0.012 + zz * (r > R ? m : 1); a += (Math.sin(Math.atan2(x, z - 0.012)) - a) * w; c += (Math.cos(Math.atan2(x, z - 0.012)) - c) * w; b *= 1 - w; const h = Math.hypot(a, b, c) || 1; a /= h; b /= h; c /= h; } }
        X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; N[i * 3] = a; N[i * 3 + 1] = b; N[i * 3 + 2] = c;
      }
      st.coluna = [new THREE.BufferAttribute(X, 3), new THREE.BufferAttribute(N, 3)];
    }
    const fora = v => { const y = p.getY(v), x = p.getX(v), z = p.getZ(v); return Math.abs(x) < 0.14 && (y > 1.555 || (y > 1.482 && Math.hypot(x, z - 0.012) < 0.044)); }; // (cabeca e o lado de dentro da boca)
    for (let i = 0; i < I.length; i += 3) if (!(fora(I[i]) && fora(I[i + 1]) && fora(I[i + 2]))) u.push(I[i], I[i + 1], I[i + 2]);
    const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setAttribute('position', st.coluna[0]); h.setAttribute('normal', st.coluna[1]); h.setIndex(new THREE.BufferAttribute(new I.constructor(u), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; return st.idx[k] = h;
  }

  // primeira pessoa com o corpo inteiro: sai a cabeca e o pescoco termina num toco fechado dentro da gola
  function toco(g) {
    const k = 'toco|' + g.uuid; if (st.idx[k]) return st.idx[k]; const p = g.attributes.position, nv = p.count, I = g.index.array, X = new Float32Array(nv * 3), u = [], fora = new Uint8Array(nv);
    for (let i = 0; i < nv; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); fora[i] = y > 1.468 && Math.abs(x) < 0.15 ? 1 : 0; X[i * 3] = fora[i] ? 0 : x; X[i * 3 + 1] = fora[i] ? 1.375 : y; X[i * 3 + 2] = fora[i] ? -0.01 : z; }
    for (let i = 0; i < I.length; i += 3) if (!(fora[I[i]] && fora[I[i + 1]] && fora[I[i + 2]])) u.push(I[i], I[i + 1], I[i + 2]);
    const h = new THREE.BufferGeometry(); for (const a in g.attributes) h.setAttribute(a, g.attributes[a]); h.setAttribute('position', new THREE.BufferAttribute(X, 3)); { const c = g.attributes.color; if (c) { const C = c.array.slice(); for (let i = 0; i < nv; i++) if (fora[i]) for (let j = 0; j < c.itemSize; j++) C[i * c.itemSize + j] = 0; h.setAttribute('color', new THREE.BufferAttribute(C, c.itemSize, c.normalized)); } } // (o fundo da gola fica escuro)
    h.setIndex(new THREE.BufferAttribute(new I.constructor(u), 1)); h.boundingSphere = g.boundingSphere; h.boundingBox = g.boundingBox; h.morphAttributes = g.morphAttributes; h.morphTargetsRelative = g.morphTargetsRelative; h.userData.toco = g; return st.idx[k] = h;
  }

  // ---------- texturas ----------
  let baixar = async u => (await (await fetch((J.RAIZ || '') + 'assets/' + u)).arrayBuffer());
  // enquanto a imagem nao chega fica um pixel neutro no lugar dela (sem ele a roupa aparecia preta por um instante)
  const PROVISORIA = n => n === 'davi_rosto' ? [255, 0, 0] : /_cor$/.test(n) ? [172, 172, 172] : /_nor$/.test(n) ? [128, 128, 255] : null;
  function tex(nome, srgb) {
    const niv = nTex(nome), k = nome + '|' + niv; if (st.tex[k]) return st.tex[k];
    const t = new THREE.Texture(); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.anisotropy = J.aniso || 8; t.encoding = srgb ? THREE.sRGBEncoding : THREE.LinearEncoding; t.minFilter = THREE.LinearMipmapLinearFilter; st.tex[k] = t; const pv = PROVISORIA(nome); if (pv) { t.image = new ImageData(new Uint8ClampedArray([...pv, 255]), 1, 1); t.needsUpdate = true; }
    t.userData = { nome }; t.pronta = baixar('pessoa/tex/' + niv + '/' + nome + '.webp', st.man.tex[nome][niv]).then(async b => {
      const u = URL.createObjectURL(new Blob([b], { type: 'image/webp' })), im = new Image(); im.src = u;
      try { await im.decode(); } catch (e) { await new Promise((ok, no) => { if (im.complete && im.naturalWidth) ok(); else { im.onload = ok; im.onerror = no; } }); }
      URL.revokeObjectURL(u); t.image = im; t.needsUpdate = true;
    }).catch(e => { console.warn('pessoa: textura', nome, e && e.message); });
    return t;
  }

  // ---------- materiais ----------
  // sombra de contato pintada nos vertices: pesa inteira na luz do ambiente e so um pouco na luz direta
  const REL = THREE.ShaderChunk.lights_physical_pars_fragment.replace(/reflectedLight\.directDiffuse \+= \( 1\.0 - clearcoatDHR \) \* irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);|reflectedLight\.directDiffuse \+= irradiance \* BRDF_Diffuse_Lambert\( material\.diffuseColor \);/,
    `{ vec3 lg = vec3( 0.25, 0.125, 0.085 ); float n1 = dot( geometry.normal, directLight.direction ), n2 = dot( nLisa, directLight.direction );
      vec3 nd = vec3( mix( n1, n2, 0.75 ), mix( n1, n2, 0.4 ), mix( n1, n2, 0.2 ) ), ss = saturate( ( nd + lg ) / ( ( 1.0 + lg ) * ( 1.0 + lg ) ) );
      float atras = pow( saturate( dot( geometry.viewDir, -directLight.direction ) ), 3.0 ) * pow( 1.0 - saturate( dot( nLisa, geometry.viewDir ) ), 2.0 );
      vec3 irP = ( ss + atras * vec3( 0.55, 0.10, 0.05 ) ) * directLight.color;
      #ifndef PHYSICALLY_CORRECT_LIGHTS
        irP *= PI;
      #endif
      reflectedLight.directDiffuse += irP * BRDF_Diffuse_Lambert( material.diffuseColor ); }`);
  // cor da estampa: nos tres lados (xadrez, listras) ou em volta do corpo e de cada braco (desenhos soltos, como nuvens)
  const corEstampa = volta => volta ? `vec3 corEst( vec3 p, vec3 n ) { float br = step( 0.180, abs( p.x ) ) * step( 0.72, p.y ); vec2 q = br > 0.5 ? vec2( p.x - sign( p.x ) * 0.236, p.z ) : p.xz; float r = br > 0.5 ? 0.056 : 0.158, a = atan( q.x, q.y ) / 6.2831853, b = fract( a + 1.0 ) - 0.5, u = fwidth( a ) <= fwidth( b ) + 1e-5 ? a : b + 0.5; float rep = max( 1.0, floor( 6.2831853 * r * escE + 0.5 ) ); vec2 uv = vec2( u * rep + br * 0.37, p.y * escE ); vec3 c = texture2D( estampa, uv ).rgb; if ( n.y > 0.80 * length( n ) && p.y > 1.3 ) c = mix( c, vec3( 0.09, 0.09, 0.10 ), smoothstep( 0.80, 0.90, n.y / length( n ) ) ); return pow( c, vec3( 2.2 ) ); }`
    : 'vec3 corEst( vec3 p, vec3 n ) { vec3 wE = pow( abs( normalize( n ) ), vec3( 9.0 ) ); wE /= wE.x + wE.y + wE.z; return pow( texture2D( estampa, p.zy * escE ).rgb * wE.x + texture2D( estampa, p.xy * escE ).rgb * wE.z + texture2D( estampa, p.xz * escE ).rgb * wE.y, vec3( 2.2 ) ); }';
  function remendo(m, o) {
    m.userData.hdFeito = true; m.userData.semRelevo = true; m.userData.relevoAuto = false; const u = o.uni || {};
    m.onBeforeCompile = sh => {
      for (const k in u) sh.uniforms[k] = u[k];
      let f = sh.fragmentShader, v = sh.vertexShader;
      f = f.replace('#include <color_fragment>', (o.estampa ? 'diffuseColor.rgb *= corEst( vPosT, vNorT );\n' : '') +
        (o.arte ? `{ float ladoA = step( 0.0, vNorT.z ); vec2 uA = vec2( clamp( vPosT.x / 0.68 + 0.5, 0.0, 1.0 ), vPosT.y / 1.55 ); uA.x = mix( 0.5 + ( 1.0 - uA.x ) * 0.5, uA.x * 0.5, ladoA ); vec4 cA = texture2D( arte, uA ); float lA = texelColor.g / alvoA; diffuseColor.rgb = mix( diffuseColor.rgb, pow( cA.rgb, vec3( 2.2 ) ) * lA, cA.a );
        for ( int i = 0; i < 2; i ++ ) { vec4 re = i == 0 ? embR0 : embR1; float ld = i == 0 ? embL.x : embL.y; if ( ld != 0.0 && vNorT.z * ld > 0.05 ) { vec2 q = ( vPosT.xy - re.xy ) / re.zw; q.x *= ld; q += 0.5; if ( q.x > 0.0 && q.x < 1.0 && q.y > 0.0 && q.y < 1.0 ) { vec4 cE2 = texture2D( emb, q ); diffuseColor.rgb = mix( diffuseColor.rgb, pow( cE2.rgb, vec3( 2.2 ) ) * lA, cE2.a ); } } }
        if ( faixaT.x > 0.0 ) { float zc = vPosT.y > 0.86 && abs( vPosT.x ) > 0.19 ? 0.004 : -0.020; float fx = smoothstep( faixaT.x, faixaT.x * 0.75, abs( vPosT.z - zc ) ) * step( 0.0, vNorT.x * vPosT.x ) * smoothstep( 0.35, 0.5, abs( vNorT.x ) ) * step( faixaT.y, vPosT.y ) * step( vPosT.y, faixaT.z ); if ( faixaT.w > 0.5 ) fx *= 1.0 - smoothstep( 0.18, 0.26, abs( abs( vPosT.z - zc ) / faixaT.x - 0.45 ) ) * 0.0; diffuseColor.rgb = mix( diffuseColor.rgb, faixaC * lA, fx ); } }\n` : '') +
        (o.det ? 'vec3 tDet = texture2D( detCor, vUv * escD ).rgb; diffuseColor.rgb *= mix( vec3( 1.0 ), pow( tDet, vec3( 2.2 ) ) / detMed, 0.55 );\n' : '') + 'float aoV = vColor.r; diffuseColor.rgb *= mix( 1.0, aoV, 0.62 );')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= aoV; reflectedLight.indirectSpecular *= aoV * aoV; reflectedLight.directSpecular *= mix( 0.35, 1.0, aoV );');
      if (o.det) f = f.replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += ( texture2D( detNor, vUv * escD ).xy * 2.0 - 1.0 ) * forD;')).replace('#include <common>', '#include <common>\nuniform sampler2D detCor, detNor; uniform float escD, forD; uniform vec3 detMed;');
      if (o.estampa || o.arte) {
        f = f.replace('#include <common>', '#include <common>\n' + (o.estampa ? 'uniform sampler2D estampa; uniform float escE;\n' + corEstampa(o.volta) + '\n' : '') + (o.arte ? 'uniform sampler2D arte, emb; uniform float alvoA; uniform vec4 embR0, embR1; uniform vec2 embL; uniform vec4 faixaT; uniform vec3 faixaC; ' : '') + 'varying vec3 vPosT; varying vec3 vNorT;');
        v = v.replace('#include <common>', '#include <common>\nattribute vec3 posT; attribute vec3 norT; varying vec3 vPosT; varying vec3 vNorT;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvPosT = posT; vNorT = norT;');
      }
      if (o.pele) f = f.replace('#include <common>', '#include <common>\nvec3 nLisa;').replace('#include <lights_physical_pars_fragment>', REL).replace('#include <normal_fragment_maps>', 'nLisa = normal;\n#include <normal_fragment_maps>');
      // o rosto do Davi: sujeira (r), vermelhidao de choro e bochechas (g) e o caminho molhado das lagrimas (b); rosK = quanto de cada um
      if (o.rosto) f = f.replace('#include <common>', '#include <common>\nuniform sampler2D tRosto; uniform vec4 rosR; uniform vec3 rosK; float molhado = 0.0;')
        .replace('float aoV = vColor.r;', `{ vec3 ro = texture2D( tRosto, clamp( ( vUv - rosR.xy ) / rosR.zw, 0.0, 1.0 ) ).rgb; molhado = ro.b * rosK.z; diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 0.74, 0.40, 0.36 ), ro.g * rosK.y );
          diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 0.40, 0.33, 0.27 ), ( 1.0 - ro.r ) * rosK.x ); diffuseColor.rgb *= 1.0 - 0.14 * molhado; }
          float aoV = vColor.r;`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( min( 1.0, roughnessFactor * 1.06 ), 0.07, smoothstep( 0.05, 0.75, molhado ) );')
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          if ( rosK.z > 0.01 ) { vec3 sX = dFdx( - vViewPosition ), sY = dFdy( - vViewPosition ), tA = cross( sY, normal ), tB = cross( normal, sX ); float dt = dot( sX, tA ) * ( float( gl_FrontFacing ) * 2.0 - 1.0 ), hL = smoothstep( 0.15, 0.95, molhado ) * 0.0007; normal = normalize( mix( normal, nLisa, molhado * 0.7 ) * abs( dt ) - sign( dt ) * ( dFdx( hL ) * tA + dFdy( hL ) * tB ) ); }`);
      if (o.monstro) { // (nada de chamar variavel de r0, r1, r4, v1, m1...: o three define esses nomes quando ha reflexo do ambiente) a pele do disfarce se desfazendo: orbitas fundas, bochechas chupadas, cantos da boca rasgados e veias pretas que crescem dos olhos e da boca
        v = v.replace('#include <common>', '#include <common>\nuniform float uMon; uniform vec3 pmA, pmB, pmC; varying vec3 vPm;').replace('#include <begin_vertex>', `#include <begin_vertex>
          vPm = position; if ( position.y > 1.44 ) { vec3 ax = vec3( abs( position.x ), position.yz ), dc = ax - pmA, dh = ax - pmB, de = ax - pmC; float s = position.x < 0.0 ? -1.0 : 1.0;
            transformed += vec3( s * 0.017, 0.005, -0.017 ) * exp( - dot( dc, dc ) / 0.00022 ) * uMon; transformed -= objectNormal * uMon * ( 0.0105 * exp( - dot( dh, dh ) / 0.00050 ) + 0.0050 * exp( - dot( de, de ) / 0.00030 ) ); }`);
        f = f.replace('#include <common>', `#include <common>
          uniform float uMon; uniform vec3 pmD, pmE; varying vec3 vPm;
          float hM( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
          float nM( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f ); return mix( mix( mix( hM( i ), hM( i + vec3( 1, 0, 0 ) ), f.x ), mix( hM( i + vec3( 0, 1, 0 ) ), hM( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( hM( i + vec3( 0, 0, 1 ) ), hM( i + vec3( 1, 0, 1 ) ), f.x ), mix( hM( i + vec3( 0, 1, 1 ) ), hM( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`)
          .replace('#include <aomap_fragment>', '#include <aomap_fragment>'); f = f.replace('float aoV = vColor.r;', `if ( uMon > 0.001 ) { vec3 ax = vec3( abs( vPm.x ), vPm.yz ); float dO = length( ( ax - pmD ) * vec3( 1.0, 1.12, 0.8 ) ), dB = length( ( ax - pmE ) * vec3( 0.58, 1.1, 0.8 ) );
            vec3 q = vPm * vec3( 58.0, 40.0, 58.0 ); q += ( vec3( nM( q * 1.7 ), nM( q * 1.7 + 9.1 ), nM( q * 1.7 + 4.3 ) ) - 0.5 ) * 1.1; float fa = 1.0 - abs( 2.0 * nM( q ) - 1.0 ), fb = 1.0 - abs( 2.0 * nM( q * 2.3 + 3.7 ) - 1.0 ), alc = uMon * 0.17, ve = max( smoothstep( 0.88, 0.985, fa ), 0.6 * smoothstep( 0.90, 0.985, fb ) ) * smoothstep( alc, alc * 0.35, min( dO, dB ) );
            float soq = smoothstep( 0.037, 0.013, dO ), bor = smoothstep( 0.036, 0.016, dB ), l = dot( diffuseColor.rgb, vec3( 0.3, 0.6, 0.1 ) ); diffuseColor.rgb = mix( diffuseColor.rgb, l * vec3( 0.66, 0.62, 0.69 ), 0.78 * uMon ); diffuseColor.rgb *= 1.0 - uMon * ( 0.95 * soq + ( 1.0 - soq ) * 0.86 * ve ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.050, 0.004, 0.006 ), bor * uMon * 0.88 ); }
            float aoV = vColor.r;`);
      }
      if (o.puxa) f = f.replace('reflectedLight.directSpecular *= mix( 0.35, 1.0, aoV );', 'reflectedLight.directSpecular *= 0.14 * mix( 0.35, 1.0, aoV ); reflectedLight.indirectSpecular *= 0.3;'); // (pelo quase nao brilha: sem isto a sobrancelha escura fica marrom clara na luz)
      if (o.puxa) v = v.replace('#include <project_vertex>', '#include <project_vertex>\ngl_Position = projectionMatrix * ( mvPosition + vec4( 0.0, 0.0, 0.0011, 0.0 ) );');
      if (o.fio) f = f.replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp( ( diffuseColor.a - corte ) / max( fwidth( diffuseColor.a ) * 1.4, 0.02 ) + 0.5, 0.0, 1.0 );\n#include <alphatest_fragment>').replace('#include <common>', '#include <common>\nuniform float corte;');
      if (o.chapeu) { f = f.replace('#include <clipping_planes_fragment>', 'if ( vYr > corteY + max( 0.0, vZr ) * corteZ ) discard;\n#include <clipping_planes_fragment>').replace('#include <common>', '#include <common>\nvarying float vYr; varying float vZr; uniform float corteY, corteZ;'); v = v.replace('#include <common>', '#include <common>\nvarying float vYr; varying float vZr;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvYr = position.y; vZr = position.z;'); }
      sh.fragmentShader = f; sh.vertexShader = v;
    };
    const chave = 'pessoa' + ['pele', 'fio', 'det', 'estampa', 'chapeu', 'arte', 'monstro', 'rosto', 'puxa'].map(k => o[k] ? k[0] : '-').join('') + (o.volta ? 'V' : ''); m.customProgramCacheKey = () => chave; return m;
  }
  const lin = h => new THREE.Color(h).convertSRGBToLinear();
  let texVazia = null; const vazia = () => texVazia || (texVazia = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1), texVazia.needsUpdate = true, texVazia);
  // tecido de verdade nunca e tao forte quanto a cor da tela: um pouco menos saturado e sem passar do claro
  const tecidoCor = h => { const c = lin(h), l = c.r * 0.25 + c.g * 0.6 + c.b * 0.15; c.lerp(new THREE.Color(l, l, l), 0.14); const mx = Math.max(c.r, c.g, c.b); if (mx > 0.50) c.multiplyScalar((0.50 + (mx - 0.50) * 0.35) / mx); return c; };
  const NOR = (x) => new THREE.Vector2(x, x);
  function padrao(o) { const m = new THREE.MeshStandardMaterial(Object.assign({ skinning: true, vertexColors: true, metalness: 0 }, o)); m.defines.GENTE = '0.35'; return m; } // (GENTE: veja a luz da lanterna em 10_video)
  const PONTOS = [[0.0215, 1.5315, 0.126], [0.047, 1.546, 0.092], [0.030, 1.604, 0.122], [0.0293, 1.6007, 0.112], [0, 1.5310, 0.130]]; // canto da boca, bochecha, orbita, olho, meio da boca
  function matPele(pele, semOssos, monstro, rosto) {
    const c = lin(pele.cor); c.multiplyScalar(0.72 / 0.42); // (a textura da pele e neutra: media 0,42)
    const uni = {}; if (monstro) { uni.uMon = monstro; ['pmA', 'pmB', 'pmC', 'pmD', 'pmE'].forEach((n, i) => { uni[n] = { value: new THREE.Vector3().fromArray(PONTOS[i]) }; }); } if (rosto) { uni.tRosto = { value: st.man.tex.davi_rosto ? tex('davi_rosto', false) : vazia() }; uni.rosR = { value: new THREE.Vector4(0, 0, 1, 1) }; uni.rosK = { value: new THREE.Vector3() }; }
    const mp = remendo(padrao({ map: tex('pele_cor', true), normalMap: tex('pele_nor'), roughnessMap: tex('pele_rug'), normalScale: NOR(0.85), color: c, roughness: 1, skinning: !semOssos }), { pele: true, monstro: !!monstro, rosto: !!rosto, uni }); if (monstro) mp.userData.uMon = monstro; mp.userData.uni = uni; return mp;
  }
  // detalhe fino do tecido (trama, couro, malha): usa as texturas neutras que o jogo ja tem
  function detalhe(nome, esc, forca) {
    const s = J.hd && J.hd.estado && J.hd.estado.tex[nome]; if (!s || leve()) return null;
    return { detCor: { value: s.cor }, detNor: { value: s.nor }, escD: { value: esc }, forD: { value: forca }, detMed: { value: new THREE.Vector3(...s.media.map(v => Math.max(0.02, v))) } };
  }
  const DET = { couro: ['couro', 11, 0.7], jeans: ['jeans', 9, 0.6], lona: ['lona', 10, 0.55], malha: ['malha', 12, 0.55] };
  function matTecido(parte, reg, cor, o) {
    o = o || {}; const inf = st.esq.info[parte][reg] || { alvo: 0.42 }, c = tecidoCor(cor).multiplyScalar((o.claro || 1) / inf.alvo), d = o.det && DET[o.det] ? detalhe(...DET[o.det]) : null;
    const m = padrao({ map: tex(parte + '_cor', true), normalMap: tex(parte + '_nor'), normalScale: NOR(o.relevo || 1), color: c, roughness: o.rug === undefined ? 0.88 : o.rug, metalness: o.metal || 0 });
    if (o.doisLados) m.side = THREE.DoubleSide;
    const A = o.arte; return remendo(m, { det: !!d, estampa: !!o.estampa, volta: !!(o.estampa && o.volta), arte: !!A, uni: Object.assign({}, d || {}, o.estampa ? { estampa: { value: o.estampa }, escE: { value: o.escEst || 5 } } : {},
      A ? { arte: { value: A.tex || vazia() }, emb: { value: A.emb || vazia() }, alvoA: { value: inf.alvo * 0.95 }, embR0: { value: new THREE.Vector4(...(A.rects && A.rects[0] || [0, 0, 1, 1])) }, embR1: { value: new THREE.Vector4(...(A.rects && A.rects[1] || [0, 0, 1, 1])) }, embL: { value: new THREE.Vector2(A.lados && A.lados[0] || 0, A.lados && A.lados[1] || 0) }, faixaT: { value: new THREE.Vector4(...(A.faixa || [0, 0, 0, 0])) }, faixaC: { value: lin(A.corFaixa === undefined ? 0xffffff : A.corFaixa) } } : {}) });
  }
  // CABELO: brilho em faixas ao longo dos fios (como cabelo de verdade), luz que atravessa as pontas e balanco nas mechas compridas
  const REF = THREE.ShaderChunk.lights_physical_pars_fragment.replace(/void RE_Direct_Physical\([\s\S]*?\n\}/, `void RE_Direct_Physical( const in IncidentLight directLight, const in GeometricContext geometry, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
    vec3 L = directLight.direction, V = geometry.viewDir, N = geometry.normal, cl = directLight.color;
    float nl = dot( N, L ), tl = dot( gT, L ), sl = sqrt( max( 0.0, 1.0 - tl * tl ) ), wr = saturate( ( nl + 0.3 ) / 1.69 );
    #ifndef PHYSICALLY_CORRECT_LIGHTS
      reflectedLight.directDiffuse += PI * cl * wr * mix( 1.0, sl, 0.5 ) * BRDF_Diffuse_Lambert( material.diffuseColor );
    #else
      reflectedLight.directDiffuse += cl * wr * mix( 1.0, sl, 0.5 ) * BRDF_Diffuse_Lambert( material.diffuseColor );
    #endif
    vec3 H = normalize( L + V ); float h1 = dot( normalize( gT + N * ( gD - 0.10 ) ), H ), h2 = dot( normalize( gT + N * ( gD + 0.12 ) ), H );
    float s1 = pow( max( 0.0, 1.0 - h1 * h1 ), 70.0 ), s2 = pow( max( 0.0, 1.0 - h2 * h2 ), 12.0 ), vis = saturate( nl * 1.4 + 0.25 );
    float atras = pow( saturate( dot( V, -L ) ), 4.0 ) * pow( 1.0 - saturate( abs( dot( N, V ) ) ), 1.5 );
    reflectedLight.directSpecular += cl * gAO * gBr * ( vis * ( s1 * 0.075 + s2 * 0.85 * material.diffuseColor ) + atras * 1.6 * material.diffuseColor );
  }`);
  // (o cabelo consulta a sombra um pouco para fora dele: uma mecha nao apaga a outra, mas parede e teto continuam fazendo sombra)
  const SOMBRA_FORA = THREE.ShaderChunk.shadowmap_vertex.replace(/\w+LightShadows?\[ i \]\.shadowNormalBias/g, '0.055');
  // cabelo raspado: fios de 2 mm deitados na pele, um por um (de longe viram um tom so, para nao cintilar)
  const RASPA = `
    float raspa( vec3 p, vec3 T ) {
      p *= 820.0; float px = max( fwidth( p.x ), max( fwidth( p.y ), fwidth( p.z ) ) ), o = 0.0; if ( px > 1.6 ) return 0.52; vec3 c = floor( p - 0.5 );
      for ( int i = 0; i < 8; i ++ ) { float k = float( i ); vec3 q = c + vec3( mod( k, 2.0 ), mod( floor( k * 0.5 ), 2.0 ), floor( k * 0.25 ) ), h = fract( sin( vec3( dot( q, vec3( 12.99, 78.23, 37.72 ) ), dot( q, vec3( 39.35, 11.14, 83.16 ) ), dot( q, vec3( 73.16, 52.24, 9.15 ) ) ) ) * 43758.55 ), d = p - q - h; vec3 t = normalize( T + ( h - 0.5 ) * 0.5 ); d -= t * clamp( dot( d, t ), -0.95, 0.95 ); o = max( o, ( 1.0 - smoothstep( 0.16, 0.46, length( d ) ) ) * ( 0.62 + 0.38 * h.y ) ); }
      return mix( o, 0.52, smoothstep( 0.55, 1.6, px ) );
    }`;
  function matFio(cor, o) {
    o = o || {}; const c = lin(cor); { const l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1; c.lerp(new THREE.Color(l, l, l), 0.16); c.multiplyScalar(3.0 / (1 + 4.6 * l)); } const m = padrao({ map: tex('fios', false), color: c, roughness: 0.75, side: THREE.DoubleSide, alphaTest: o.touca ? 0 : 0.3, alphaToCoverage: true, skinning: false }); m.userData.hdFeito = m.userData.semRelevo = true;
    const u = { corteY: { value: o.corte ? o.corte[0] : 9 }, corteZ: { value: o.corte ? o.corte[1] : 0 }, balanco: o.balanco || { value: new THREE.Vector3() }, clareia: { value: o.clareia === undefined ? 1 : o.clareia }, seco: { value: o.seco || 0 }, dC: { value: new THREE.Vector4(...(o.dentro ? o.dentro.c : [0, 1.6, 0]), o.dentro ? 1 : 0) }, dR: { value: new THREE.Vector3(...(o.dentro ? o.dentro.r : [1, 1, 1])) }, dB: { value: new THREE.Vector2(...(o.dentro ? o.dentro.borda : [9, 0])) } };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 fio; varying vec3 vFio; varying vec3 vPR; varying float vTinta; varying vec3 vFo; uniform vec3 balanco; uniform vec4 dC; uniform vec3 dR; uniform vec2 dB;')
        .replace('#include <begin_vertex>', 'vec3 transformed = position; vPR = position; vTinta = fio.w; vFo = fio.xyz; { float kb = pow( saturate( ( 1.61 - position.y ) / 0.34 ), 1.4 ); transformed += balanco * kb; } if ( dC.w > 0.5 ) { vec3 qh = transformed - dC.xyz; float ac = smoothstep( -0.022, 0.012, transformed.y - ( dB.x + qh.z * dB.y ) ), dh = length( qh / dR ), lh = 0.95 + pow( 1.0 - ac, 1.6 ) * 1.6; if ( dh > lh ) transformed = dC.xyz + qh * ( lh / dh ); } vec3 fioS = fio.xyz;\n#ifdef USE_SKINNING\nfioS = ( bindMatrixInverse * ( skinWeight.x * boneMatX + skinWeight.y * boneMatY + skinWeight.z * boneMatZ + skinWeight.w * boneMatW ) * bindMatrix * vec4( fioS, 0.0 ) ).xyz;\n#endif\nvFio = normalMatrix * fioS;').replace('#include <shadowmap_vertex>', SOMBRA_FORA);
      let f = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFio; varying vec3 vPR; varying float vTinta; varying vec3 vFo; uniform float corteY, corteZ, clareia, seco; float gF = 0.5; vec3 gT; float gD, gAO, gBr = ' + (o.raspado && o.touca ? '0.2' : '1.0') + ';' + (o.raspado ? RASPA : '')).replace('#include <lights_physical_pars_fragment>', REF)
        .replace('#include <clipping_planes_fragment>', 'if ( vPR.y > corteY + max( 0.0, vPR.z ) * corteZ ) discard;')
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize( vNormal ); gT = normalize( vFio ); gD = ( texF.g - 0.5 ) * 0.42 + ( gF - 0.5 ) * 0.9 * seco; gBr *= 1.0 - 0.74 * seco;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= gAO;');
      f = o.touca ? f.replace('#include <map_fragment>', `vec4 texF = texture2D( map, vUv ); float rn = ${o.raspado ? 'raspa( vPR, normalize( vFo ) )' : 'fract( sin( dot( floor( vPR * 1100.0 ), vec3( 12.9898, 78.233, 37.719 ) ) ) * 43758.5453 )'}; gAO = 0.75;
          diffuseColor.rgb *= ${o.raspado ? '0.17 + 0.50 * rn' : '0.35 + 0.75 * texF.r'}; float ca = vColor.r; diffuseColor.a = ${o.raspado ? 'smoothstep( 0.0, 1.0, ca ) * ( 0.70 + 0.30 * rn ) * smoothstep( 0.0, 0.55, ca + ( rn - 0.5 ) * 0.7 )' : 'saturate( ca * 1.35 - ( 1.0 - ca ) * rn )'};`).replace('#include <color_fragment>', '')
        : f.replace('#include <map_fragment>', 'vec4 texF = texture2D( map, vUv ); gAO = vColor.r; float pt = 1.0 - vUv.y; if ( seco > 0.0 ) { /* cabelo seco: cada fio com o seu tom e quase sem brilho */ float fx = vUv.x * 720.0; gF = fract( sin( floor( fx ) * 12.9898 + floor( vTinta * 60.0 ) * 4.1414 ) * 43758.5453 ); gF = mix( gF, 0.5, saturate( fwidth( fx ) * 0.55 ) ); diffuseColor.rgb *= mix( 1.0, 0.66 + 0.90 * gF, seco ); } diffuseColor.rgb *= ( 0.42 + 1.15 * texF.r ) * ( 0.80 + 0.45 * pt * clareia ) * ( 1.0 + 0.24 * vTinta ) * mix( 0.45, 1.0, gAO ); diffuseColor.a = texF.a * smoothstep( 0.0, 0.03, pt );').replace('#include <color_fragment>', '')
          .replace('#include <alphatest_fragment>', 'diffuseColor.a = clamp( ( diffuseColor.a - 0.30 ) / max( fwidth( diffuseColor.a ) * 1.5, 0.34 ) + 0.5, 0.0, 1.0 );\n#include <alphatest_fragment>');
      sh.fragmentShader = f;
    };
    const ch = 'fios2' + (o.touca ? 'T' : '') + (o.raspado ? 'R' : ''); m.customProgramCacheKey = () => ch; if (o.touca) { m.alphaToCoverage = false; m.transparent = true; m.depthWrite = false; m.side = THREE.FrontSide; } return m;
  }

  // OLHO: globo com cornea saltada, iris funda (muda com o angulo), veias finas, contorno da iris e sombra das palpebras
  const texOlhos = {};
  function texOlho(cor) {
    if (texOlhos[cor]) return texOlhos[cor]; const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), M = N / 2, rnd = J.rng ? J.rng(cor + 7) : Math.random, K = N / 2 / 1.75, RI = 0.50 * K;
    let gr = g.createRadialGradient(M, M, RI, M, M, M); gr.addColorStop(0, '#e9e4dc'); gr.addColorStop(0.35, '#e2d6cb'); gr.addColorStop(0.7, '#cf9f90'); gr.addColorStop(1, '#a8584a'); g.fillStyle = gr; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 70; i++) { let a = rnd() * 6.283, r = M * (0.98 - rnd() * 0.15); g.strokeStyle = `rgba(${150 + rnd() * 50 | 0},${40 + rnd() * 30 | 0},40,${0.10 + rnd() * 0.20})`; g.lineWidth = 0.5 + rnd() * 1.1; g.beginPath(); g.moveTo(M + Math.cos(a) * r, M + Math.sin(a) * r); const n = 5 + rnd() * 6; for (let k = 0; k < n; k++) { r -= 5 + rnd() * 9; a += (rnd() - 0.5) * 0.13; if (r < RI * 1.25) break; g.lineTo(M + Math.cos(a) * r, M + Math.sin(a) * r); } g.stroke(); }
    const c = new THREE.Color(cor), cs = (k, a) => `rgba(${Math.min(255, c.r * 255 * k) | 0},${Math.min(255, c.g * 255 * k) | 0},${Math.min(255, c.b * 255 * k) | 0},${a})`;
    gr = g.createRadialGradient(M, M, 0, M, M, RI); gr.addColorStop(0, cs(0.5, 1)); gr.addColorStop(0.42, cs(1.25, 1)); gr.addColorStop(0.75, cs(0.95, 1)); gr.addColorStop(0.93, cs(0.38, 1)); gr.addColorStop(1, 'rgba(40,34,34,0)'); g.fillStyle = gr; g.beginPath(); g.arc(M, M, RI, 0, 7); g.fill();
    for (let i = 0; i < 420; i++) { const a = rnd() * 6.283, r0 = RI * (0.36 + rnd() * 0.12), r1 = RI * (0.66 + rnd() * 0.28), cl = rnd() < 0.55; g.strokeStyle = cl ? cs(1.5 + rnd() * 0.7, 0.28) : cs(0.35, 0.30); g.lineWidth = 0.6 + rnd() * 1.1; g.beginPath(); g.moveTo(M + Math.cos(a) * r0, M + Math.sin(a) * r0); const a2 = a + (rnd() - 0.5) * 0.12; g.quadraticCurveTo(M + Math.cos(a + (rnd() - 0.5) * 0.1) * (r0 + r1) / 2, M + Math.sin(a + (rnd() - 0.5) * 0.1) * (r0 + r1) / 2, M + Math.cos(a2) * r1, M + Math.sin(a2) * r1); g.stroke(); }
    gr = g.createRadialGradient(M, M, RI * 0.30, M, M, RI * 0.60); gr.addColorStop(0, 'rgba(150,95,45,.55)'); gr.addColorStop(1, 'rgba(150,95,45,0)'); g.fillStyle = gr; g.beginPath(); g.arc(M, M, RI * 0.62, 0, 7); g.fill();
    gr = g.createRadialGradient(M, M, RI * 0.30, M, M, RI * 0.41); gr.addColorStop(0, '#040303'); gr.addColorStop(0.7, 'rgba(4,3,3,.96)'); gr.addColorStop(1, 'rgba(4,3,3,0)'); g.fillStyle = gr; g.beginPath(); g.arc(M, M, RI * 0.42, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = J.aniso || 4; return texOlhos[cor] = t;
  }
  let geoOlho = null;
  function geomOlho(r) {
    if (geoOlho) return geoOlho; const g = new THREE.SphereGeometry(r, J.leve ? 20 : 40, J.leve ? 16 : 30); g.rotateX(Math.PI / 2); const p = g.attributes.position, uv = g.attributes.uv, v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); const a = Math.acos(Math.min(1, v.z)), h = Math.hypot(v.x, v.y) || 1e-6, q = a / 1.75 * 0.5; uv.setXY(i, 0.5 + v.x / h * q, 0.5 + v.y / h * q); const b = a < 0.62 ? 0.055 * Math.pow(1 - (a / 0.62) * (a / 0.62), 2) : 0; v.multiplyScalar(r * (1 + b)); p.setXYZ(i, v.x, v.y, v.z); }
    g.computeVertexNormals(); return geoOlho = g;
  }
  function criarOlho(pai, x, y, z, r, cor, ry) {
    const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry || 0; pai.add(g);
    const m = new THREE.MeshStandardMaterial({ map: texOlho(cor), roughness: 0.09, metalness: 0, color: 0xc4c4c4 }); m.userData.hdFeito = m.userData.semRelevo = true; const olK = { value: new THREE.Vector2(1, 1) }; // (tamanho da iris e da pupila)
    m.onBeforeCompile = sh => {
      sh.uniforms.olK = olK; sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOl; varying vec3 vCl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOl = normalize( position );\n#if __VERSION__ >= 300\n vCl = ( inverse( modelViewMatrix ) * vec4( 0.0, 0.0, 0.0, 1.0 ) ).xyz - position;\n#else\n vCl = vec3( 0.0, 0.0, 1.0 );\n#endif');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec2 olK; varying vec3 vOl; varying vec3 vCl;').replace('#include <map_fragment>', `vec3 vd = normalize( vCl ); float rI = length( vUv - 0.5 ) / 0.143; vec2 uvO = vUv - vd.xy / max( vd.z, 0.35 ) * 0.030 * smoothstep( 1.0, 0.6, rI / olK.x );
        if ( abs( olK.x - 1.0 ) + abs( olK.y - 1.0 ) > 0.001 ) { vec2 dI = uvO - 0.5; float qI = length( dI ) / 0.143, fI = max( 1.7, olK.x * 1.35 ), pI = 0.40 * olK.y, nI = qI < olK.x ? qI / olK.x : qI < fI ? 1.0 + ( qI - olK.x ) * ( fI - 1.0 ) / ( fI - olK.x ) : qI; if ( nI < 1.0 ) nI = nI < pI ? nI * 0.40 / pI : 0.40 + ( nI - pI ) * 0.60 / ( 1.0 - pI ); uvO = 0.5 + dI * ( qI > 0.0001 ? nI / qI : 1.0 ); }
        vec4 texelColor = mapTexelToLinear( texture2D( map, uvO ) ); diffuseColor *= texelColor; float pal = ( 1.0 - 0.72 * smoothstep( 0.12, 0.50, vOl.y ) ) * ( 1.0 - 0.35 * smoothstep( 0.30, 0.62, -vOl.y ) ) * ( 1.0 - 0.55 * smoothstep( 0.55, 0.92, abs( vOl.x ) ) ); diffuseColor.rgb *= pal;`)
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= pal; reflectedLight.indirectSpecular *= pal; reflectedLight.directSpecular *= smoothstep( 0.2, 0.6, pal );');
    };
    m.customProgramCacheKey = () => 'olhoP2'; const globo = new THREE.Mesh(geomOlho(r), m); globo.userData.hdPersonagem = true; globo.receiveShadow = true; g.add(globo);
    return { grupo: g, globo, olhar(dx, dy) { globo.rotation.y = dx; globo.rotation.x = -dy; }, tamanho(iris, pupila) { olK.value.set(iris, pupila); } };
  }

  // ---------- esqueleto ----------
  const EIXO = new THREE.Vector3(1, 0, 0), qt = new THREE.Quaternion();
  function ossos(o) { // liga os ossos do jogo e cria os novos (dedos, ponta do pe, palpebras, maxilar)
    const E = st.esq, por = { corpo: o.corpo, tronco: o.tronco, cab: o.cab }, inv = [], lista = [];
    o.pernas.forEach((p, i) => { por['quadril' + i] = p.quadril; por['joelho' + i] = p.joelho; por['tornoz' + i] = p.tornoz; });
    o.bracos.forEach((b, i) => { por['ombro' + i] = b.ombro; por['cot' + i] = b.cot; por['pulso' + i] = b.pulso; por['mao' + i] = b.mao; });
    const m4 = new THREE.Matrix4(), p3 = new THREE.Vector3(), um = new THREE.Vector3(1, 1, 1);
    E.ossos.forEach((n, i) => {
      const z = E.zero[n], r = E.repouso[n]; let b = por[n];
      if (!b) { b = new THREE.Group(); b.name = n; b.position.fromArray(z, 0); b.quaternion.fromArray(z, 3); b.userData.q0 = b.quaternion.clone(); por[E.pais[i]].add(b); por[n] = b; }
      else if (n !== 'corpo' && n !== 'cab' && n !== 'tronco') b.position.fromArray(z, 0);
      lista.push(b); m4.compose(p3.fromArray(r, 0), qt.fromArray(r, 3), um); inv.push(m4.clone().invert());
    });
    ligarApoios(por); return { por, esq: new THREE.Skeleton(lista, inv) };
  }
  const DOB = [1.0, 1.35, 0.95], POL = [0.25, 0.55, 0.7];
  function dobrar(b, a) { b.quaternion.copy(b.userData.q0).multiply(qt.setFromAxisAngle(EIXO, a)); }
  function controleMao(por, i) {
    const d = [0, 1, 2, 3].map(k => [0, 1, 2].map(f => por['d' + i + k + f])), p = [0, 1, 2].map(f => por['p' + i + f]);
    // quanto cada dedo esta aberto em relacao ao do meio (a malha nasce com a mao espalmada): da para juntar os dedos
    const dir = d.map(l => new THREE.Vector3(0, -1, 0).applyQuaternion(l[0].userData.q0)), nrm = new THREE.Vector3(0, 0, 1).applyQuaternion(d[1][0].userData.q0), leque = dir.map(v => Math.atan2(new THREE.Vector3().crossVectors(dir[1], v).dot(nrm), dir[1].dot(v))), EZ = new THREE.Vector3(0, 0, 1), EYd = new THREE.Vector3(0, 1, 0), base = (k, a, j) => { const b = d[k][0]; b.quaternion.copy(b.userData.q0).multiply(qt.setFromAxisAngle(EZ, -leque[k] * j * Math.max(0, Math.cos(a)))).multiply(qt.setFromAxisAngle(EYd, leque[k] * j * 1.2 * Math.sin(a))).multiply(qt.setFromAxisAngle(EIXO, a)); }; // (esticados, os dedos se juntam de lado; dobrados, um encosta no outro, como num punho de verdade)
    return {
      leque, fechar(v, pol, junta) { const j = junta === undefined ? 0.8 : junta; d.forEach((l, k) => l.forEach((b, f) => { const a = -v * DOB[f] * (0.86 + k * 0.07); if (f) dobrar(b, a); else base(k, a, j); })); const q = pol === undefined ? v : pol; p.forEach((b, f) => dobrar(b, -q * POL[f])); },
      dedo(k, a, b, c, junta) { base(k, -a, junta === undefined ? 0.8 : junta); dobrar(d[k][1], -b); dobrar(d[k][2], -(c === undefined ? b * 0.7 : c)); },
      polegar(a, b, c, giro) { p[0].quaternion.copy(p[0].userData.q0); if (giro) p[0].quaternion.multiply(qt.setFromEuler(new THREE.Euler(0, giro[0] || 0, giro[1] || 0))); p[0].quaternion.multiply(qt.setFromAxisAngle(EIXO, -a)); dobrar(p[1], -b); dobrar(p[2], -c); }, dedos: d, pol: p
    };
  }

  // posicao da roupa com os bracos para baixo (para a estampa cair reta no corpo e nas mangas)
  function reta(nome) {
    const p = st.partes[nome]; if (!p.posT) {
      const E = st.esq, M = {}, um = new THREE.Vector3(1, 1, 1), a = new THREE.Matrix4(), v = new THREE.Vector3(), t = new THREE.Vector3(), n = new THREE.Vector3(), q = new THREE.Vector3(), g = p.geo, nv = g.attributes.position.count, P = new Float32Array(nv * 3), N = new Float32Array(nv * 3);
      const mats = E.ossos.map((o, i) => { const z = E.zero[o], l = new THREE.Matrix4().compose(new THREE.Vector3().fromArray(z, 0), new THREE.Quaternion().fromArray(z, 3), um); M[o] = E.pais[i] ? M[E.pais[i]].clone().multiply(l) : l; const r = E.repouso[o]; return M[o].clone().multiply(a.compose(v.fromArray(r, 0), qt.fromArray(r, 3), um).clone().invert()); });
      const pos = g.attributes.position, nor = g.attributes.normal, ix = g.attributes.skinIndex.array, w = g.attributes.skinWeight.array;
      for (let i = 0; i < nv; i++) { t.set(0, 0, 0); q.set(0, 0, 0); for (let k = 0; k < 4; k++) { const pw = w[i * 4 + k] / 255; if (!pw) continue; const m = mats[ix[i * 4 + k]]; v.fromBufferAttribute(pos, i).applyMatrix4(m); t.addScaledVector(v, pw); n.set(nor.array[i * 4], nor.array[i * 4 + 1], nor.array[i * 4 + 2]).transformDirection(m); q.addScaledVector(n, pw); } t.toArray(P, i * 3); q.normalize().toArray(N, i * 3); }
      p.posT = new THREE.BufferAttribute(P, 3); p.norT = new THREE.BufferAttribute(N, 3);
    }
    return p;
  }
  function comEstampa(geo, nome) { if (!geo.attributes.posT) { const p = reta(st.partes[nome].de || nome); geo.setAttribute('posT', p.posT); geo.setAttribute('norT', p.norT); } return geo; } // (a peca com outra forma usa o lugar da peca original: o desenho estica junto com o pano)

  // ---------- cores e tecidos de cada roupa ----------
  function tecidosDe(roupa) {
    const cf = (J.vestuario && J.vestuario.ROUPAS[roupa.id]) || {}, p = roupa.peca || cf.peca || pecaDe(roupa), est = roupa.estampa && J.estampa ? J.estampa(roupa.estampa) : cf.estampa ? cf.estampa() : null, couro = cf.rug === undefined && !!roupa.brilho;
    if (est) { est.wrapS = est.wrapT = THREE.RepeatWrapping; } const arte = J.vestuario ? J.vestuario.arte(roupa) : null, cor = cf.cor === undefined ? roupa.cor : cf.cor, calca = cf.calca === undefined ? roupa.calca : cf.calca;
    const rug = cf.rug !== undefined ? cf.rug : couro ? 0.42 : 0.9, det = cf.det || (couro ? 'couro' : p === 'moletom' || p === 'camiseta' ? 'malha' : 'lona'), camisa = cf.camisa === undefined ? 0xcfc9ba : cf.camisa;
    return { peca: p, calcaSeparada: p !== 'camisa' && p !== 'terno', arte: !!arte, regioes: {
      0: () => matTecido(p, 0, cor, { rug, det, estampa: est, volta: cf.emVolta, escEst: cf.escEst || 5, claro: est ? 1.05 : cf.claro || 1, arte }),
      1: () => matTecido(p, 1, p === 'terno' && cf.camisa === undefined ? 0xe4e0d8 : camisa, { rug: 0.85, det: 'malha' }),
      2: () => matTecido(p, 2, calca, { rug: cf.rugCalca || 0.9, det: cf.detCalca || (p === 'terno' ? 'lona' : 'jeans'), estampa: cf.estCalca ? est : null, escEst: cf.escEst || 5, arte: arte && cf.arteCalca !== false ? arte : null }),
      4: () => matTecido(p, 4, roupa.gravata || cf.gravata || 0x20222c, { rug: 0.45 }),
      5: () => matTecido(p, 5, cf.gola === undefined ? 0xe2dccb : cf.gola, { rug: 0.95, claro: 0.9 })
    }, calca: () => matTecido('calca', 2, calca, { rug: cf.rugCalca || 0.9, det: cf.detCalca || (calca === cor ? 'malha' : 'jeans'), relevo: 1.1, claro: calca === cor ? 1 : 1.25, estampa: cf.estCalca ? est : null, escEst: cf.escEst || 5, arte: arte && cf.arteCalca !== false ? arte : null }) };
  }

  // ---------- pecas baixadas so quando alguem veste ----------
  function pedir(nome) { // 'moletom', 'terno', 'cabelo_bob01'...
    if (st.partes[nome]) return Promise.resolve(true);
    if (!st.pedidos[nome]) { const niv = nivel(), arq = nome + '_' + niv; st.pedidos[nome] = baixar('pessoa/' + arq + '.bin', st.man.bytes[arq]).then(b => { ler(b, niv); return true; }).catch(e => { console.warn('pessoa:', nome, e && e.message); delete st.pedidos[nome]; return false; }); }
    return st.pedidos[nome];
  }

  function pedirCrianca() {
    const arq = CRI + '_' + nivel(); if (st.esqC) return Promise.resolve(true); if (!st.man || !st.man.bytes[arq]) return Promise.resolve(false);
    if (!st.pedidos[CRI]) st.pedidos[CRI] = Promise.all([baixar('pessoa/' + arq + '.bin', st.man.bytes[arq]), pedir('moletom'), pedir('cabelo_curto')]).then(([b]) => { st.esqC = lerForma(b, '@c'); return true; }).catch(e => { console.warn('pessoa: crianca', e && e.message); delete st.pedidos[CRI]; return false; });
    return st.pedidos[CRI];
  }
  function pedirRosto() { // as expressoes do adulto
    const arq = EXPR + '_' + nivel(); if (st.partes['pele@e']) return Promise.resolve(true); if (!st.man || !st.man.bytes[arq]) return Promise.resolve(false);
    if (!st.pedidos[EXPR]) st.pedidos[EXPR] = baixar('pessoa/' + arq + '.bin', st.man.bytes[arq]).then(b => { lerForma(b, '@e'); return true; }).catch(e => { console.warn('pessoa: expressoes', e && e.message); delete st.pedidos[EXPR]; return false; });
    return st.pedidos[EXPR];
  }
  // o Davi e as expressoes das cenas: baixados por ultimo, com calma, para ja estarem prontos quando a historia precisar
  async function adiantar() { if (!st.pronto) return; await pedirRosto(); if (await pedirCrianca()) await Promise.all([['moletom_cor', true], ['moletom_nor', false], ['davi_rosto', false]].map(([n, c]) => st.man.tex[n] ? tex(n, c).pronta : null)); }

  // (quem recebe o boneco liga castShadow em tudo: cilios, sobrancelha e raiz do cabelo nunca fazem sombra)
  const semSombra = m => { Object.defineProperty(m, 'castShadow', { get: () => false, set() {}, configurable: true }); return m; };

  // ---------- vestir o boneco ----------
  // o: { grupo, corpo, tronco, cab, pernas, bracos, pele, roupa, chapeu, cabelo (nome), corCabelo, escondeCabelo ([y, z] corte por baixo do chapeu), forma (20_forma.js) }
  function vestir(o) {
    const { por, esq } = ossos(o), E = st.esq, malhas = [], id = new THREE.Matrix4(); o.cab.userData.cz = E.cz; o.cab.position.z = E.cz;
    let cri = false, exprOn = false, FM = null, forma = J.forma && !o.crianca && !o.semCabeca ? J.forma.limpa(o.forma) : null; const mf = [0, 0, 0, 0], qual = n => { if (cri && st.partes[n + '@c']) return n + '@c'; if (exprOn && st.partes[n + '@e']) n += '@e'; return FM ? J.forma.peca(n, FM) : n; }; // (crianca: a peca com a forma dela, quando existe; FM: o corpo montado pela pessoa; mf: quanto de cada expressao)
    if (forma && J.forma.pronta(forma, pecaDe(o.roupa))) FM = J.forma.preparar(forma);
    const por1 = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); if (geo.morphTargetsRelative) { m.morphTargetInfluences = mf; if (!mat.morphTargets) { mat.morphTargets = mat.morphNormals = true; mat.needsUpdate = true; } } m.castShadow = true; m.receiveShadow = true; m.userData.hdPersonagem = true; m.frustumCulled = true; o.grupo.add(m); m.bind(esq, id); malhas.push(m); return m; };
    const mPele = matPele(o.pele, false, o.monstro, o.crianca), bit = p => 1 << E.roupas.indexOf(p); let daRoupa = [], api = {};
    function vestirRoupa() {
      const T = tecidosDe(o.roupa), p = st.partes[T.peca] ? T.peca : 'jaqueta', TT = p === T.peca ? T : tecidosDe(Object.assign({}, o.roupa, { peca: 'jaqueta', estampa: null }));
      daRoupa.forEach(m => { o.grupo.remove(m); malhas.splice(malhas.indexOf(m), 1); }); daRoupa = [];
      { const gp = fatia(qual('pele'), b => b & bit(p), p); daRoupa.push(por1(o.semCabeca ? semCabeca(gp, p) : gp, mPele)); }
      for (const [r] of st.partes[p].grupos) { let g = fatia(qual(p), x => x === r, r); const mt = TT.regioes[r] ? TT.regioes[r]() : TT.regioes[0](); if ((r === 0 || r === 2) && p === T.peca) g = comEstampa(g, qual(p)); daRoupa.push(por1(g, mt)); }
      api.peca = p;
      if (TT.calcaSeparada) daRoupa.push(por1(comEstampa(st.partes[qual('calca')].geo, qual('calca')), TT.calca()));
    }
    vestirRoupa(); const alvo = pecaDe(o.roupa); if (!st.partes[alvo]) pedir(alvo).then(ok => { if (ok && !(forma && !J.forma.pronta(forma, alvo))) { vestirRoupa(); api.mudou(); } });
    /* couro marrom escuro: a foto do couro puxa para o vermelho */ const botaCor = new THREE.Color(0.225, 0.265, 0.275); let botas = null; if (!(J.vestuario && (J.vestuario.ROUPAS[o.roupa.id] || {}).sapato)) botas = por1(st.partes[qual('bota')].geo, remendo(padrao({ map: tex('bota_cor', true), normalMap: tex('bota_nor'), color: botaCor, roughness: 0.62 }), {}));
    // cabelo preso na cabeca; sobrancelha, cilios, dentes e lingua
    let corCab = o.corCabelo === undefined ? o.pele.cabelo : o.corCabelo; const bal = { value: new THREE.Vector3() }; let mCab = [], cabAgora = 'curto';
    function porCabelo(nome) {
      cabAgora = nome; mCab.forEach(m => { m.parent.remove(m); m.material.dispose(); const i = malhas.indexOf(m); if (i >= 0) malhas.splice(i, 1); }); mCab = []; if (nome === 'nada') return;
      for (const r of [0, 1]) { const q = st.partes[qual((r ? 'touca_' : 'cabelo_') + nome)]; if (!q) continue; const mt = matFio(corCab, { touca: r === 1, raspado: !!RASPADOS[nome], corte: o.escondeCabelo, seco: nome === 'repicado2' ? 1 : 0, dentro: cri && o.dentro ? { c: o.dentro.c, r: o.dentro.r.map(x => x * 0.985), borda: [o.dentro.borda[0] - 0.016, o.dentro.borda[1]] } : o.dentro && nome === 'dread' && o.dentro.borda[0] > 1.6 ? /* dreads: grossos, o chapeu aperta mais embaixo */ { c: o.dentro.c, r: o.dentro.r.map(x => x * 0.965), borda: [o.dentro.borda[0] - 0.030, o.dentro.borda[1]] } : o.dentro && nome === 'repicado2' ? /* volumoso (o capuz ja aperta tudo) */ (o.dentro.borda[0] < 1.6 ? o.dentro : { c: o.dentro.c, r: o.dentro.r.map(x => x * 0.98), borda: [o.dentro.borda[0] - 0.019, o.dentro.borda[1]] }) : !o.dentro && nome === 'repicado2' && o.chapeu && o.chapeu.tipo === 'bandana' ? /* a faixa aperta o cabelo na altura dela; em cima continua cheio */ { c: [0, 1.628, 0.032], r: [0.0880, 0.1220, 0.1100], borda: [1.650, 0.16] } : o.dentro, balanco: bal });
        if (r) { mt.skinning = true; const m = por1(q.geo, mt); semSombra(m); m.renderOrder = 1; mCab.push(m); continue; } // (a touca dobra com a pele: nao abre falha na nuca quando a cabeca vira)
        const m = new THREE.Mesh(q.geo, mt); m.position.set(0, -1.6, -E.cz); m.castShadow = true; m.receiveShadow = true; m.userData.hdPersonagem = true; m.frustumCulled = false; o.cab.add(m); mCab.push(m); }
    }
    const cab = o.semCabeca ? 'nada' : o.cabelo || 'curto'; if (cab === 'nada' || st.partes['touca_' + cab]) porCabelo(cab); else { porCabelo('curto'); pedir('cabelo_' + cab).then(ok => { if (ok) { porCabelo(cab); api.mudou(); } }); }
    let mB = null; const miudos = {}; if (!o.semCabeca) { const mFio = remendo(padrao({ map: tex('pelos', false), color: lin(corCab).lerp(new THREE.Color(0.02, 0.013, 0.01), 0.35), roughness: 0.8, transparent: true, opacity: 0.88, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -2 }), { puxa: true }); // (um milimetro mais perto da camera: nunca some dentro da pele, seja qual for o rosto)
    const mCil = remendo(padrao({ map: tex('pelos', false), color: 0x060403, roughness: 0.6, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }), {});
    const sob = por1(st.partes[qual('sobr')].geo, mFio), cil = por1(st.partes[qual('cilios')].geo, mCil); semSombra(sob); semSombra(cil); sob.renderOrder = 1; cil.renderOrder = 2; miudos.sobr = sob; miudos.cilios = cil;
    mB = remendo(padrao({ map: tex('boca', true), color: 0xb0a8a0, roughness: 0.28 }), {}); miudos.dentes = por1(st.partes[qual('dentes')].geo, mB); miudos.lingua = por1(st.partes[qual('lingua')].geo, mB); semSombra(miudos.dentes); semSombra(miudos.lingua); }
    // a sobrancelha pode ser a da malha (pelos) ou a de pelo desenhado (20_sobrancelha.js): a peca, a imagem, a forca e a cor
    const corSob = new THREE.Color(0.02, 0.013, 0.01), corClara = new THREE.Color(0.46, 0.31, 0.17); function porSobr() {
      const m = miudos.sobr; if (!m) return; let g = st.partes[qual('sobr')].geo, q = FM && J.sobrancelha ? J.sobrancelha.tinta(FM.f) : null; const im = q ? tex('sobrancelha', false) : null; if (im && !im.image) { im.pronta.then(() => { if (im.image) porSobr(); }); g = st.partes.sobr.geo; q = null; } /* (o desenho dos pelos ainda esta chegando: por enquanto fica a sobrancelha de sempre) */ m.geometry = g; if (g.morphTargetsRelative) { m.morphTargetInfluences = mf; if (!m.material.morphTargets) { m.material.morphTargets = m.material.morphNormals = true; m.material.needsUpdate = true; } }
      m.material.map = tex(q ? 'sobrancelha' : 'pelos', false); m.material.opacity = q ? q.opacidade : 0.88; const c = m.material.color.copy(lin(corCab)).lerp(corSob, 0.35); if (q && q.tom > 0) c.multiplyScalar(1 - 0.82 * q.tom); else if (q && q.tom < 0) c.lerp(corClara, -q.tom * 0.75);
    }
    porSobr();
    // olhos: globo do jogo dentro das palpebras; piscar gira as palpebras de verdade
    const maos = [controleMao(por, 0), controleMao(por, 1)], exp = { medo: 0, boca: 0 };
    const olhos = o.semCabeca ? [] : E.olhos.map((p, i) => {
      const e = criarOlho(o.cab, p[0], p[1], p[2] - 0.0008, E.raioOlho * 0.985, o.pele.olho, (i ? 1 : -1) * 0.03);
      const s = por['palpS' + i], b = por['palpI' + i]; let pk = 0, dy = 0;
      const poe = () => { const a = pk * 0.62 - exp.medo * 0.16 * (1 - pk) + dy * -0.35; dobrar(s, a); dobrar(b, -pk * 0.13 + exp.medo * 0.05); };
      return { grupo: e.grupo, globo: e.globo, tamanho: e.tamanho, piscar(k) { pk = k; poe(); }, olhar(x, y) { dy = y; e.olhar(x, y); poe(); } };
    });
    api = Object.assign(api, {
      malhas, por, esq, maos, olhos, mPele, mBoca: mB, cz: E.cz, novo: true, aoMudar: null, mudou() { if (api.aoMudar) api.aoMudar(); },
      fechar(i, v, pol) { maos[i].fechar(v, pol); },
      ponta(i, a) { dobrar(por['ponta' + i], a); },
      boca(v) { exp.boca = v; dobrar(por.maxilar, v * 0.32); }, balanco: bal.value,
      medo(v, soOlhos) { exp.medo = v * (exprOn || cri ? 0.6 : 1); mf[2] = soOlhos ? 0 : Math.min(1, Math.max(0, v)) * 0.85; }, choro(v) { mf[0] = v; }, alivio(v) { mf[1] = v; }, esforco(v) { mf[3] = v; }, expr: mf, ehCrianca: () => cri, comRosto,
      // primeira pessoa com o corpo inteiro (dirigindo): a cabeca some, o resto fica
      soCorpo(on) {
        const m = malhas.find(x => x.material === mPele), t = m && m.geometry.userData.toco; if (m && on && !t) m.geometry = toco(m.geometry); else if (m && !on && t) m.geometry = t;
        if (!!api._soCorpo === !!on) return; api._soCorpo = !!on; o.cab.visible = !on; mCab.forEach(q => { q.visible = !on; }); for (const n in miudos) miudos[n].visible = !on;
      },
      // o rosto do Davi: sujeira, vermelhidao e lagrimas (0 a 1 cada)
      rosto(suj, verm, lag) { const u = mPele.userData.uni.rosK; if (!u || !cri) return; if (suj !== undefined) u.value.x = suj; if (verm !== undefined) u.value.y = verm; if (lag !== undefined) u.value.z = lag; }
    });
    // liga as expressoes do rosto do adulto (para as cenas)
    function comRosto() {
      if (cri || exprOn || o.semCabeca) return; if (!st.partes['pele@e']) { pedirRosto().then(ok => { if (ok) comRosto(); }); return; } exprOn = true;
      const p = api.peca, liga = (m, g) => { if (!m) return; m.geometry = g; m.morphTargetInfluences = mf; m.material.morphTargets = m.material.morphNormals = true; m.material.needsUpdate = true; }; liga(malhas.find(m => m.material === mPele), fatia(qual('pele'), b => b & bit(p), p)); liga(miudos.sobr, st.partes[qual('sobr')].geo); porSobr(); liga(miudos.cilios, st.partes[qual('cilios')].geo);
    }
    // o corpo montado pela pessoa: olhos, palpebras e queixo no lugar novo (as malhas ja vem prontas de J.forma.peca)
    const mover = (n, p) => { por[n].position.fromArray(p); esq.boneInverses[E.ossos.indexOf(n)].makeTranslation(-p[0], -p[1] - 1.6, -p[2] - E.cz); };
    function lugares(f) {
      const q = J.forma.olhos(f); E.olhos.forEach((p0, i) => { const p = p0.map((x, e) => x + q.o[i][e]); olhos[i].tamanho(q.k[i][0], q.k[i][1]); mover('palpS' + i, p); mover('palpI' + i, p); olhos[i].grupo.position.set(p[0], p[1], p[2] - 0.0008); olhos[i].grupo.scale.setScalar((E.raioOlho + q.r[i]) / E.raioOlho); }); mover('maxilar', E.zero.maxilar.slice(0, 3).map((x, e) => x + q.m[e]));
      const U = mPele.userData.uni; if (U.pmA) ['pmA', 'pmB', 'pmC', 'pmD', 'pmE'].forEach((n, i) => U[n].value.fromArray(J.forma.ponto(PONTOS[i], FM)));
    }
    function refazer() { vestirRoupa(); if (botas) botas.geometry = st.partes[qual('bota')].geo; for (const n in miudos) miudos[n].geometry = st.partes[qual(n)].geo; porSobr(); porCabelo(cabAgora); lugares(FM ? FM.f : null); if (api._soCorpo) { api._soCorpo = false; api.soCorpo(true); } }
    if (FM && !o.semCabeca) lugares(FM.f); else if (forma) { const p = pecaDe(o.roupa); pedir(p).then(() => J.forma.pedir(forma, p)).then(ok => { if (!ok || cri || FM) return; FM = J.forma.preparar(forma); refazer(); api.mudou(); }); }
    api.formaAgora = () => FM; api.cabelo = nome => { porCabelo(nome); }; api.corCabelo = c => { corCab = c; porCabelo(cabAgora); porSobr(); };
    // o editor da loja: muda o corpo na hora, no lugar. Devolve true quando deu (os arquivos ja chegaram)
    api.formar = f => { if (cri || o.semCabeca || !J.forma || !J.forma.pronta({ xm: 1, xg: 1 }, api.peca)) return false; forma = J.forma.limpa(f); if (!FM || !FM.viva) { FM = J.forma.viva(f); refazer(); } else { J.forma.mudar(FM, f); porSobr(); lugares(FM.f); } return true; };
    // o adulto vira a crianca: troca a forma de cada peca, o lugar dos olhos, das palpebras e do queixo, e o cabelo
    function virarCrianca() {
      const C = st.esqC, move = (n, p) => { por[n].position.fromArray(p); esq.boneInverses[E.ossos.indexOf(n)].makeTranslation(-p[0], -p[1] - 1.6, -p[2] - E.cz); }; cri = true;
      C.olhos.forEach((p, i) => { move('palpS' + i, p); move('palpI' + i, p); olhos[i].grupo.position.set(p[0], p[1], p[2] - 0.0008); olhos[i].grupo.scale.setScalar(C.raioOlho / E.raioOlho); }); move('maxilar', C.maxilar);
      const U = mPele.userData.uni; if (U.rosR && C.rosto) { U.rosR.value.fromArray(C.rosto); U.rosK.value.set(0.80, 0.85, 0.30); } mPele.normalScale.set(0.42, 0.42); if (U.pmA && C.pontos) ['pmA', 'pmB', 'pmC', 'pmD', 'pmE'].forEach((n, i) => U[n].value.fromArray(C.pontos[i]));
      vestirRoupa(); const poe = (m, n) => { if (!m) return; m.geometry = st.partes[n + '@c'].geo; if (m.geometry.morphTargetsRelative) { m.morphTargetInfluences = mf; m.material.morphTargets = m.material.morphNormals = true; m.material.needsUpdate = true; } };
      poe(botas, 'bota'); for (const n in miudos) poe(miudos[n], n); if (cab === 'curto') porCabelo(cab); api.mudou();
    }
    if (o.crianca && !o.semCabeca) { if (st.esqC) virarCrianca(); else pedirCrianca().then(ok => { if (ok) virarCrianca(); }); }
    return api;
  }

  async function carregar(bx) {
    if (bx) baixar = bx; const u = (J.RAIZ || '') + 'assets/pessoa/pessoa.json', r = await fetch(u, { cache: 'no-cache' }).catch(() => fetch(u)); if (!r.ok) throw new Error('sem assets/pessoa'); st.man = await r.json(); return st.man;
  }
  async function baixarCorpo() {
    const niv = nivel(); ler(await baixar('pessoa/corpo_' + niv + '.bin', st.man.bytes['corpo_' + niv]), niv);
    await Promise.all(['pele_cor', 'jaqueta_cor', 'calca_cor', 'bota_cor', 'boca'].map(n => tex(n, true).pronta).concat(['pele_nor', 'pele_rug', 'jaqueta_nor', 'calca_nor', 'bota_nor', 'pelos', 'fios'].map(n => tex(n, false).pronta), [pedir('cabelo_curto')]));
    st.pronto = true; st.ouvintes.splice(0).forEach(f => { try { f(); } catch (e) { console.error(e); } });
  }
  const bytesCorpo = () => (st.man.bytes['corpo_' + nivel()] || 0) + (st.man.bytes['cabelo_curto_' + nivel()] || 0) + ['pele_cor', 'jaqueta_cor', 'calca_cor', 'bota_cor', 'fios', 'boca', 'pele_nor', 'pele_rug', 'jaqueta_nor', 'calca_nor', 'bota_nor', 'pelos'].reduce((s, n) => s + ((st.man.tex[n] || {})[nTex(n)] || 0), 0);
  // o corte que aparece: o chapeu pode trazer o seu (trancas, espetado); depois vale o da loja ('cab3') ou o nome direto ('cacheado')
  const nomeCabelo = b => { const cc = J.vestuario.cabeloDe(J.peca('chapeu', b.chapeu)), it = J.CATALOGO.cabelo.find(c => c.id === b.cabelo); return cc.forma || (it ? it.forma : CABELOS.includes(b.cabelo) ? b.cabelo : 'curto'); };
  // espera a roupa e o cabelo de um boneco chegarem (a loja usa antes de mostrar)
  const preparar = b => { if (!st.pronto) return Promise.resolve(false); const p = [], r = pecaDe(b.roupaObj || J.peca('roupa', b.roupa)); p.push(pedir(r)); const nc = nomeCabelo(b); if (nc !== 'nada') p.push(pedir('cabelo_' + nc)); if (b.crianca) p.push(pedirCrianca()); else if (b.forma && J.forma) p.push(pedir(r).then(() => J.forma.pedir(J.forma.limpa(b.forma), r))); return Promise.all(p).then(() => Promise.all(['_cor', '_nor'].map(k => st.man.tex[r + k] ? tex(r + k, k === '_cor').pronta : null))); };
  return { carregar, baixarCorpo, bytesCorpo, vestir, preparar, nomeCabelo, pedir, pedirCrianca, pedirRosto, adiantar, pecaDe, CABELOS, ossos, controleMao, matPele, matFio, matTecido, criarOlho, tecidoCor, lin, tecidosDe, corEstampa, fatia, comEstampa, reta, baixar: (u, b) => baixar(u, b), tex, remendo, get pronto() { return st.pronto && !(J.cfg.d.bonecoSimples || J.cfg.d.semPessoa); }, estado: st, quando(f) { if (st.pronto) f(); else st.ouvintes.push(f); } };
})();
