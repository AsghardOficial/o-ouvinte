// forma.js — o personagem do jeito de cada um ("Construa personagem", na loja): rosto, corpo, bracos, pernas, maos e pes.
// b.forma = { chave: numero } (de -100 a 100; o que nao aparece e zero). Tres tipos de ajuste:
//  - do arquivo assets/pessoa/formas1*.bin (feito por tools/pessoa/formas.py): quanto cada ponto da pele e da roupa anda no rosto, na mulher, no magro, no cheio e nos musculos;
//  - contas feitas aqui (braco, coxa, cintura, pescoco... mais finos ou mais largos): a MESMA conta vale para a pele e para a roupa, entao uma nunca atravessa a outra;
//  - ossos (tamanho da cabeca, das maos e dos pes, largura dos ombros, comprimento do pescoco).
// O editor de rosto soma os arquivos assets/pessoa/rosto2_<parte>*.bin (tools/pessoa/rosto2.py), um por parte do rosto, baixado so quando a pessoa usa aquela parte.
// Cada ajuste do rosto vale nos dois lados; 'chave + e' (n13e) e quanto o lado ESQUERDO dela sai do direito. A sobrancelha de pelo desenhado mora em 20_sobrancelha.js.
// As juntas do braco e da perna nunca saem do lugar: todas as animacoes, cenas e o calculo do braco (21_braco.js) continuam valendo.
// Cada forma vira uma copia das pecas chamada 'pele#chave', 'jaqueta#chave'... (so posicao e normal; o resto e emprestado da peca original).
J.forma = (() => {
  const ARQ = 'formas1', PI = Math.PI, lim = (x, a, c) => x < a ? a : x > c ? c : x, sv = (a, b, x) => { const t = lim((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, sino = (a, m, b, x) => x < m ? sv(a, m, x) : 1 - sv(m, b, x), P = () => J.pessoa, S = () => J.pessoa.estado;
  // ---------- as chaves ----------
  const G = {}; const poe = (l, o) => l.split(' ').forEach(k => { G[k] = Object.assign({ min: -100, max: 100, f: [1, 1] }, o); }); // f: quanto pesa o lado de menos e o de mais
  poe('rc ri bm bv ql qa qf qm sa si sg sd ot oa od oy oi op ob oc nl nc np nx nt nn no nk nb bl bs bi ba bc bf et ea el ey', { dado: true, rosto: true }); // rosto, dos dois lados (menos e mais)
  poe('f1 f2 f3 f4 f5 f6 f7 qc e1 e2 e3 e4', { dado: true, rosto: true, min: 0 }); // formato do rosto, furinho do queixo, formato da orelha
  poe('xm', { dado: true, min: 0, corpo: true }); poe('xg', { dado: true, corpo: true, f: [1.35, 1.45] }); poe('xf', { dado: true, corpo: true, min: 0, f: [1, 1.8] }); // mulher; magro ou cheio; musculos
  poe('u0 u1 v0 v1', { corpo: true }); // musculos de cada braco e de cada perna (o mesmo arquivo, so naquela parte)
  poe('a0 a1 b0 b1 c0 c1 g0 g1 pl tp tc tb tq', { corpo: true }); // braco, antebraco, coxa, panturrilha, pescoco, torax, cintura, barriga, quadril
  poe('ct cl ca pc to m0 m1 pt pw', { osso: true }); // cabeca (tamanho, largura, altura), pescoco comprido, ombros, maos, pes
  poe('tn', { osso: true, cor: true }); // tom da pele: mais claro ou mais escuro (so muda a cor)
  const NOVO = 'rosto2', ate = (l, a, b, sem) => { const r = []; for (let i = a; i <= b; i++) if (!(sem || []).includes(i)) r.push(l + i); return r.join(' '); };
  const NOVAS = { rosto: ate('r', 10, 19), testa: ate('t', 10, 24), olhos: ate('o', 10, 14), nariz: ate('n', 10, 15), boca: ate('b', 10, 18), bochechas: ate('c', 10, 22), queixo: ate('q', 10, 20), maxilar: ate('m', 10, 25, [16, 19]), orelhas: ate('e', 10, 20) }; for (const p in NOVAS) poe(NOVAS[p], { dado: true, rosto: true, arq: p });
  for (const k of ['t24', 'c21']) G[k].min = 0; // rugas da testa e covinhas: so aparecem
  poe('o15 o16', { rosto: true, olho: true }); poe(ate('s', 10, 20), { rosto: true, sobr: true }); poe('sx', { rosto: true, sobr: true, min: 0, max: 24 }); // tamanho da iris e da pupila; sobrancelha (sx: qual desenho de pelo)
  for (const k of 'rc ri f1 f2 f3 f4 f5 f6 f7 qc s18 s19 s20 n15 b17 q20 m22 m23 q14 q15'.split(' ').concat(NOVAS.rosto.split(' '))) G[k].centro = true; // (sem lado)
  for (const k of ['r10', 'r11', 'r12', 'r13', 'r15', 'r17', 't10', 't11', 't12', 't13', 't14', 't15', 't16', 't18', 't19']) G[k].cranio = true;
  const CRANIO = ['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'rc', 'ri', 'xm'], VESTE = ['xm', 'xg', 'xf', 'u0', 'u1', 'tp', 'pl']; // o que mexe onde o cabelo nasce / nos ombros, onde o cabelo comprido encosta
  for (const [k, a, b] of [['f1', 1, 1.25], ['f2', 1, 1.8], ['f3', 1, 1.35], ['f4', 1, 1.6], ['f5', 1, 1.15], ['f6', 1, 1.25], ['f7', 1, 1.7], ['ri', 1.5, 1.35], ['ql', 1.4, 1.1], ['qa', 1.2, 1.15], ['qf', 1.35, 1.3], ['qm', 1.7, 1.7], ['ot', 1.15, 1.35], ['oi', 1.4, 1.35], ['nx', 0.62, 1.15], ['nc', 0.85, 1], ['nk', 1.2, 0.85], ['no', 1.4, 1.35], ['nb', 1.4, 1.4], ['nt', 1.2, 1.25], ['bs', 1.1, 0.95], ['el', 1.2, 1.3]]) G[k].f = [a, b];
  for (const k of CRANIO) G[k].cranio = true; for (const k of Object.keys(G)) if (G[k].rosto && !G[k].centro) G[k + 'e'] = Object.assign({}, G[k], { lado: k, min: G[k].min - G[k].max, max: G[k].max - G[k].min }); // o lado esquerdo diferente do direito
  const noLado = (f, k, esq) => (f[k] || 0) + (esq ? f[k + 'e'] || 0 : 0), daBase = k => G[k].lado || k; // (o valor de um ajuste em cada lado)
  // so passa o que existe, inteiro e dentro do limite (a ficha pode ter vindo pela rede)
  function limpa(o) { if (!o || typeof o !== 'object') return null; const r = {}; let n = 0; for (const k in G) { if (!o[k]) continue; const g = G[k]; let v = +o[k] || 0; if (g.lado) { const b = G[g.lado], d = r[g.lado] || 0; v = lim(d + v, b.min, b.max) - d; } v = Math.round(lim(v, g.min, g.max)); if (v) { r[k] = v; n++; } } return n ? r : null; }
  const chave = (f, so) => f ? Object.keys(f).filter(k => f[k] && (!so || so(k))).sort().map(k => k + '.' + f[k]).join('') : '';
  const igual = (a, b) => chave(limpa(a)) === chave(limpa(b));
  // a cor da pele com o tom da pessoa: escurece como a melanina (azul some antes do vermelho); clareando, nunca vira branco de papel
  const MEL = [0.62, 0.92, 1.16], CLA = [0.26, 0.40, 0.52]; function tom(cor, f) { const v = f && f.tn ? lim(+f.tn || 0, -100, 100) / 100 : 0; if (!v) return cor; const c = new THREE.Color(cor).convertSRGBToLinear(); ['r', 'g', 'b'].forEach((k, i) => { c[k] = v > 0 ? c[k] * Math.exp(-MEL[i] * v) : c[k] + (Math.min(0.93 - i * 0.12, c[k] * Math.exp(CLA[i])) - c[k]) * -v; }); return c.convertLinearToSRGB().getHex(); }

  // ---------- arquivo (FOR1) ----------
  const D = {}, lidos = {}; let INFO = null, nLidos = 0;
  function ler(buf, arq) {
    const dv = new DataView(buf); if (dv.getUint32(0, true) !== 0x31524f46) throw new Error('forma: formato desconhecido'); const n = dv.getUint32(4, true), cab = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 8, n))), base = 8 + n;
    for (const m of cab.malhas) { const p = S().partes[m.nome]; if (p && p.geo.attributes.position.count !== m.vertices) throw new Error('forma: ' + m.nome + ' nao bate com o corpo'); D[m.nome] = (D[m.nome] || []).filter(q => q.arq !== arq).concat(m.formas.map(f => Object.assign({ arq, id: cab.alvos[f.a], b: cab.alvos[f.a].replace(/[+-]$/, ''), mais: !cab.alvos[f.a].endsWith('-') }, f.af ? { af: f.af } : { n: f.n, i: f.i ? new Uint16Array(buf, base + f.i[0], f.n) : null, k: f.k / (f.d16 ? 32767 : 127), d: f.d16 ? new Int16Array(buf, base + f.d16[0], f.n * 3) : new Int8Array(buf, base + f.d8[0], f.n * 3) }))); }
    if (cab.info) INFO = Object.assign(INFO || {}, cab.info); lidos[arq] = ++nLidos;
  }
  const pedidos = {}; const SEPARADAS = ['moletom', 'camiseta', 'camisa', 'terno'];
  function um(arq, de) { const st = S(), a = arq + '_' + ((st.partes[de] || {}).nivel || 'baixa'); if (!st.man || !st.man.bytes[a]) return Promise.resolve(false); if (!pedidos[a]) pedidos[a] = P().baixar('pessoa/' + a + '.bin', st.man.bytes[a]).then(b => { ler(b, arq); return true; }).catch(e => { console.warn('forma:', arq, e && e.message); delete pedidos[a]; return false; }); return pedidos[a]; }
  // baixa o que falta para esta forma (e para a roupa, que tem o arquivo dela). Resolve true quando ha o que usar
  const usaDado = f => arquivos(f).length > 0, doCorpo = f => !!f && Object.keys(f).some(k => /^(x[mgf]|[uv]\d)$/.test(k));
  const arquivos = f => { const l = []; for (const k in f || {}) { const g = G[k]; if (!g || !(g.dado || /^[uv]\d$/.test(k))) continue; const a = g.arq ? NOVO + '_' + g.arq : ARQ; if (!l.includes(a)) l.push(a); } return l; }, temSobr = f => !!f && Object.keys(f).some(k => G[k] && G[k].sobr);
  const pronta = (f, roupa) => arquivos(f).every(a => lidos[a]) && (!SEPARADAS.includes(roupa) || !doCorpo(f) || !!D[roupa]);
  // (resolve true se a base chegou: uma parte do rosto que falhou fica no natural, o resto vale)
  function pedir(f, roupa) { const n = arquivos(f), l = n.map(a => um(a, 'pele')); if (SEPARADAS.includes(roupa) && doCorpo(f)) l.push(um(ARQ + '_' + roupa, roupa)); /* (com o mesmo detalhe da peca que ja esta carregada) */ if (temSobr(f) && S().man && S().man.tex.sobrancelha) l.push(P().tex('sobrancelha', false).pronta.then(() => true)); return Promise.all(l).then(r => r.every((ok, i) => ok || (i < n.length && n[i] !== ARQ))); }
  // o arquivo de uma parte do rosto (o editor pede quando a pessoa abre a parte)
  const pedirParte = p => NOVAS[p] ? um(NOVO + '_' + p, 'pele') : Promise.resolve(true), temParte = p => !NOVAS[p] || !!lidos[NOVO + '_' + p];

  // ---------- de que parte do corpo e cada ponto (pelos pesos dos ossos) ----------
  // por ponto: braco direito de cima, antebraco direito, esquerdo de cima, antebraco esquerdo, coxa direita, canela direita, coxa esquerda, canela esquerda
  const mapas = {};
  function regioes(nome) {
    if (mapas[nome]) return mapas[nome]; const st = S(), g = st.partes[nome].geo, os = st.esq.ossos, nv = g.attributes.position.count, R = new Float32Array(nv * 8), ix = g.attributes.skinIndex && g.attributes.skinIndex.array, w = ix && g.attributes.skinWeight.array;
    if (ix) { const T = os.map(n => { let m = /^(ombro|ombroS|ombroH|cot|cotS|cotM|cotH|pulso|mao)([01])$/.exec(n) || /^([dp])([01])\d/.exec(n); if (m) { const i = +m[2] * 2; return m[1] === 'ombroH' ? [[i, 0.5]] : m[1] === 'ombro' || m[1] === 'ombroS' ? [[i, 1]] : m[1] === 'cotH' ? [[i, 0.5], [i + 1, 0.5]] : [[i + 1, 1]]; } m = /^(quadril|joelho|tornoz|ponta)([01])$/.exec(n); if (m) return [[4 + +m[2] * 2 + (m[1] === 'quadril' ? 0 : 1), 1]]; return []; });
      for (let v = 0; v < nv; v++) for (let k = 0; k < 4; k++) { const pw = w[v * 4 + k]; if (pw) for (const [c, f] of T[ix[v * 4 + k]]) R[v * 8 + c] += pw / 255 * f; } }
    return mapas[nome] = R;
  }
  // eixos do braco e da perna na pose da malha
  let EX = null; function eixos() { if (EX) return EX; const r = S().esq.repouso, v = (n, m) => { const a = r[n], b = r[m], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d); return { a: a.slice(0, 3), d: d.map(x => x / l), l }; }; EX = [0, 1].map(i => ({ bu: v('ombro' + i, 'cot' + i), bf: v('cot' + i, 'pulso' + i), pu: v('quadril' + i, 'joelho' + i), pf: v('joelho' + i, 'tornoz' + i) })); return EX; }

  // ---------- as contas ----------
  const K = (f, k) => (f[k] || 0) / 100, dois = (x, menos, mais) => x < 0 ? x * menos : x * mais;
  // soma o que veio do arquivo em X (metros). f: a forma; nome: a peca original
  function somar(X, nome, f) {
    const L = D[nome]; if (!L) return; const P0 = S().partes[nome].geo.attributes.position.array, nv = X.length / 3, partes = K(f, 'xf') || K(f, 'u0') || K(f, 'u1') || K(f, 'v0') || K(f, 'v1'), pele = puro(nome) === 'pele';
    for (const q of L) {
      const k = q.b, mais = q.mais; if (k === 'xf') { if (!partes) continue; // musculos: o geral e o de cada braco e perna. No peito e no ombro, sempre cobertos, a pele cresce menos que a roupa (nunca aparece por cima dela); perto do pulso quase nao cresce (o punho da camisa e justo)
        const R = regioes(nome), E = eixos(), ao = (e, o) => ((P0[o] - e.a[0]) * e.d[0] + (P0[o + 1] - e.a[1]) * e.d[1] + (P0[o + 2] - e.a[2]) * e.d[2]) / e.l, quanto = i => { const r = i * 8, o = i * 3, y = P0[o + 1], an = R[r + 1] + R[r + 3], br = R[r] + R[r + 2], m = G.xf.f[1]; if (an > 0.3) return m - (m - (pele ? 0.3 : 0.8)) * sv(0.45, 0.90, ao(E[R[r + 3] > R[r + 1] ? 1 : 0].bf, o)); if (!pele || y < 0.92 || y > 1.47) return m; return m * (1 - 0.45 * (br > 0.02 ? 1 - br * sv(0.36, 0.58, ao(E[R[r + 2] > R[r] ? 1 : 0].bu, o)) : 1) * (1 - sv(1.38, 1.47, y) * (1 - br))); }, g = K(f, 'xf'), u = [K(f, 'u0'), K(f, 'u1'), K(f, 'v0'), K(f, 'v1')].map(x => dois(x, 0.55, 1.05)); for (let j = 0, n = q.i ? q.n : nv; j < n; j++) { const i = q.i ? q.i[j] : j, r = i * 8, w = lim(g + u[0] * (R[r] + R[r + 1]) + u[1] * (R[r + 2] + R[r + 3]) + u[2] * (R[r + 4] + R[r + 5]) + u[3] * (R[r + 6] + R[r + 7]), -0.6, 1.35) * q.k * quanto(i); if (w) for (let e = 0; e < 3; e++) X[i * 3 + e] += q.d[j * 3 + e] * w; } continue; }
      const pes = v => v && (v > 0) === mais ? Math.abs(v) / 100 * G[k].f[mais ? 1 : 0] : 0, w0 = pes(f[k] || 0), w1 = pes(noLado(f, k, true)); if (!w0 && !w1) continue; const w = q.af ? (w0 + w1) / 2 : w0; // (w0: lado direito; w1: esquerdo; dentes e lingua: o meio dos dois)
      if (q.af) { const a = q.af; for (let i = 0; i < nv; i++) { const x = P0[i * 3], y = P0[i * 3 + 1] - 1.55, z = P0[i * 3 + 2] - 0.09; for (let e = 0; e < 3; e++) X[i * 3 + e] += w * (x * a[e] + y * a[3 + e] + z * a[6 + e] + a[9 + e]); } continue; }
      const d = q.d, s = w * q.k; if (w0 !== w1) { for (let j = 0, n = q.i ? q.n : nv; j < n; j++) { const o = (q.i ? q.i[j] : j) * 3, e = j * 3, z = (w0 + (w1 - w0) * sv(-0.006, 0.006, P0[o])) * q.k; X[o] += d[e] * z; X[o + 1] += d[e + 1] * z; X[o + 2] += d[e + 2] * z; } } else if (q.i) { const I = q.i; for (let j = 0, n = q.n; j < n; j++) { const o = I[j] * 3, e = j * 3; X[o] += d[e] * s; X[o + 1] += d[e + 1] * s; X[o + 2] += d[e + 2] * s; } } else for (let j = 0, n = nv * 3; j < n; j++) X[j] += d[j] * s;
    }
  }
  // mais fino / mais largo: cada parte engorda em volta do proprio osso (braco, perna) ou da coluna (tronco, pescoco)
  function engrossar(X, nome, f) {
    const xg = K(f, 'xg'), J2 = (k, menos, mais, g) => dois(lim(K(f, k) + xg * g, -1.25, 1.35), menos, mais), A = [J2('a0', 0.20, 0.30, 0.35), J2('a1', 0.20, 0.30, 0.35)], B = [J2('b0', 0.19, 0.28, 0.30), J2('b1', 0.19, 0.28, 0.30)], C = [J2('c0', 0.16, 0.21, 0.40), J2('c1', 0.16, 0.21, 0.40)], H = [J2('g0', 0.17, 0.24, 0.35), J2('g1', 0.17, 0.24, 0.35)]; // (magro e cheio mexem um pouco em cada parte)
    const tp = J2('tp', 0.075, 0.095, 0.40), tc = J2('tc', 0.10, 0.15, 0.55), tb = J2('tb', 0.012, 0.050, 0.45), tq = J2('tq', 0.075, 0.11, 0.35), pl = J2('pl', 0.13, 0.15, 0.30), nv = X.length / 3; if (!(A[0] || A[1] || B[0] || B[1] || C[0] || C[1] || H[0] || H[1] || tp || tc || tb || tq || pl)) return;
    const R = regioes(nome), E = eixos(), membro = (o, e, w, pt, dentro) => { // raio em volta do eixo e, cresce w x o perfil pt(t)
      const a = e.a, d = e.d, x = X[o] - a[0], y = X[o + 1] - a[1], z = X[o + 2] - a[2], t = x * d[0] + y * d[1] + z * d[2], k = w * pt(t / e.l); if (!k) return; let rx = x - d[0] * t; if (dentro && rx * a[0] < 0) rx *= 0.30; dx += rx * k; dy += (y - d[1] * t) * k; dz += (z - d[2] * t) * k; }; let dx = 0, dy = 0, dz = 0;
    const pbu = t => sv(-0.25, 0.30, t) * (1 - 0.35 * sv(0.65, 1.05, t)), pbf = t => (0.65 + 0.35 * sv(0, 0.18, t)) * (1 - 0.78 * sv(0.35, 0.95, t)) * (1 - sv(1.0, 1.16, t)), ppu = t => sv(-0.12, 0.22, t) * (1 - 0.45 * sv(0.60, 1.0, t)), ppf = t => (0.55 + 0.45 * sv(0, 0.22, t)) * (1 - 0.80 * sv(0.42, 0.98, t));
    for (let i = 0; i < nv; i++) {
      const r = i * 8, o = i * 3, alto = X[o + 1] > 0.66 ? sv(0.66, 0.74, X[o + 1]) : 0, naBarra = alto ? (1 - sv(0.80, 0.95, X[o + 1])) * sv(0, 0.05, Math.abs(X[o])) * (1 - Math.min(1, R[r] + R[r + 1] + R[r + 2] + R[r + 3])) : 0; dx = dy = dz = 0; // (perto do quadril a coxa e pelo lugar, nao pelo osso: a barra do paleto alarga junto com a calca)
      for (let s = 0; s < 2; s++) { const u = R[r + s * 2], a = R[r + s * 2 + 1], h = R[r + 5 + s * 2]; let c = R[r + 4 + s * 2]; if (alto) c = c * (1 - alto) + ((s ? X[o] > 0 : X[o] < 0) ? naBarra : 0) * alto; if (u && A[s]) membro(o, E[s].bu, A[s] * u, pbu); if (a && B[s]) membro(o, E[s].bf, B[s] * a, pbf); if (c && C[s]) membro(o, E[s].pu, C[s] * c, ppu, true); if (h && H[s]) membro(o, E[s].pf, H[s] * h, ppf); }
      const x = X[o], y = X[o + 1], z = X[o + 2], fora = 1 - Math.min(1, R[r] + R[r + 1] + R[r + 2] + R[r + 3]); if (fora > 0 && y > 0.74 && y < 1.60) {
        let kx = 0, kz = 0; if (tp) { const q = tp * sino(1.08, 1.25, 1.44, y); kx += q; kz += q * 0.85; } if (tc) { const q = tc * sino(0.96, 1.09, 1.23, y); kx += q; kz += q * 0.75; } if (tq) { const q = tq * sino(0.76, 0.93, 1.05, y); kx += q; kz += q * 0.80; }
        if (tb && z > -0.02) { const q = sino(0.90, 1.045, 1.31, y), rr = Math.hypot(x, z) || 1, fr = Math.pow(Math.max(0, z / rr), 1.25); dz += tb * q * fr * fora; kx += tb * 1.1 * q * Math.max(0, z / rr + 0.35); }
        dx += x * kx * fora; dz += (z + 0.002) * kz * fora;
        if (pl && y > 1.39 && y < 1.57) { const zz = z - 0.010 + 0.10 * (1.47 - y) * (y < 1.47 ? 0.5 : 0), rr = Math.hypot(x, zz), a = 0.066 + 0.045 * (1 - sv(1.455, 1.495, y)), q = pl * sv(1.39, 1.445, y) * (1 - sv(1.505, 1.565, y)) * (1 - sv(a, a + 0.026, rr)); dx += x * q; dz += zz * q; }
      }
      X[o] += dx; X[o + 1] += dy; X[o + 2] += dz;
    }
  }

  // a pele que a roupa sempre cobre (tronco, ombro ate o meio do braco e o pulso dentro do punho) entra uns milimetros nos corpos que saem do natural: assim nunca aparece por cima do pano
  const cobre = {}; function encolher(X, nome, f) {
    const s = lim(K(f, 'xf') * 0.9 + Math.max(0, K(f, 'u0'), K(f, 'u1')) * 0.4 + K(f, 'xm') * 0.35 + Math.abs(K(f, 'xg')) * 0.3, 0, 1); if (!s) return; const g = S().partes[nome].geo, P0 = g.attributes.position.array, N = g.attributes.normal.array;
    const C = cobre[nome] || (cobre[nome] = (() => { const R = regioes(nome), E = eixos(), n = P0.length / 3, c = new Float32Array(n), ao = (e, o) => ((P0[o] - e.a[0]) * e.d[0] + (P0[o + 1] - e.a[1]) * e.d[1] + (P0[o + 2] - e.a[2]) * e.d[2]) / e.l; for (let i = 0; i < n; i++) { const r = i * 8, o = i * 3, y = P0[o + 1], an = R[r + 1] + R[r + 3], br = R[r] + R[r + 2]; let q = 0; if (y > 0.86 && y < 1.44) q = lim(1 - an - br, 0, 1) * sv(0.86, 0.94, y) * (1 - sv(1.36, 1.43, y)); if (br > 0.02) { const d = P0[o] * N[i * 4] < 0 ? 0.14 : 0; q += br * (1 + d * 3) * (1 - sv(0.20 + d, 0.42 + d, ao(E[R[r + 2] > R[r] ? 1 : 0].bu, o))); } /* (por dentro, na axila, um pouco mais) */ if (an > 0.3) { const t = ao(E[R[r + 3] > R[r + 1] ? 1 : 0].bf, o); q += an * 0.45 * sv(0.60, 0.78, t) * (1 - sv(0.98, 1.07, t)); } c[i] = q; } return c; })());
    const d = 0.0095 * s / 127; for (let i = 0; i < C.length; i++) { const k = C[i] * d; if (k) { X[i * 3] -= N[i * 4] * k; X[i * 3 + 1] -= N[i * 4 + 1] * k; X[i * 3 + 2] -= N[i * 4 + 2] * k; } }
  }

  // ---------- normais ----------
  // a normal nova e a original mais a diferenca entre a calculada antes e a calculada depois (guarda o detalhe fino da malha feita no gerador)
  const base = {}; function basicos(nome) { // (pontos repetidos na costura do uv contam como um so)
    if (base[nome]) return base[nome]; const p = S().partes[nome], X = p.geo.attributes.position.array, nv = X.length / 3, m = new Map(), solda = new Uint32Array(nv); for (let i = 0; i < nv; i++) { const k = Math.round((X[i * 3] + 2) * 40000) + Math.round((X[i * 3 + 1] + 2) * 40000) * 262144 + Math.round((X[i * 3 + 2] + 2) * 40000) * 68719476736; const j = m.get(k); if (j === undefined) { m.set(k, i); solda[i] = i; } else solda[i] = j; }
    const b = base[nome] = { solda, N0: null }; b.N0 = calcular(X, p.geo.index.array, solda); return b;
  }
  function calcular(X, I, solda) {
    const N = new Float32Array(X.length); for (let t = 0; t < I.length; t += 3) { const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, ux = X[b] - X[a], uy = X[b + 1] - X[a + 1], uz = X[b + 2] - X[a + 2], vx = X[c] - X[a], vy = X[c + 1] - X[a + 1], vz = X[c + 2] - X[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, b, c]) { const o = solda[q / 3] * 3; N[o] += nx; N[o + 1] += ny; N[o + 2] += nz; } }
    for (let i = 0, n = X.length / 3; i < n; i++) { const o = solda[i] * 3; if (o === i * 3) { const h = Math.sqrt(N[o] * N[o] + N[o + 1] * N[o + 1] + N[o + 2] * N[o + 2]) || 1; N[o] /= h; N[o + 1] /= h; N[o + 2] /= h; } } return N;
  }
  function normais(X, nome, sai) {
    const p = S().partes[nome], b = basicos(nome), N = calcular(X, p.geo.index.array, b.solda), A = p.geo.attributes.normal.array, n = X.length / 3; for (let i = 0; i < n; i++) { const o = b.solda[i] * 3; let x = A[i * 4] / 127 + N[o] - b.N0[o], y = A[i * 4 + 1] / 127 + N[o + 1] - b.N0[o + 1], z = A[i * 4 + 2] / 127 + N[o + 2] - b.N0[o + 2]; const h = 127 / (Math.sqrt(x * x + y * y + z * z) || 1); sai[i * 4] = Math.round(x * h); sai[i * 4 + 1] = Math.round(y * h); sai[i * 4 + 2] = Math.round(z * h); }
  }

  // ---------- o cabelo acompanha a cabeca ----------
  // quanto a pele (e a roupa, no ombro) andou, num cubo de casas de 1,5 cm em volta da cabeca, espalhado e alisado
  const CB = { x: -0.255, y: 1.08, z: -0.255, c: 0.015, nx: 35, ny: 50, nz: 36 };
  function campo(F) {
    if (F.campo) return F.campo; const { nx, ny, nz, c } = CB, N = nx * ny * nz; let A = new Float32Array(N * 4), Q = new Float32Array(N * 4); const joga = (nome, y0) => { const p = S().partes[nome]; if (!p) return; const P0 = p.geo.attributes.position.array, X = posicoes(nome, F); for (let i = 0; i < P0.length; i += 3) { if (P0[i + 1] < y0) continue; const x = Math.round((P0[i] - CB.x) / c), y = Math.round((P0[i + 1] - CB.y) / c), z = Math.round((P0[i + 2] - CB.z) / c); if (x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz) continue; const o = (z * ny * nx + y * nx + x) * 4; A[o] += X[i] - P0[i]; A[o + 1] += X[i + 1] - P0[i + 1]; A[o + 2] += X[i + 2] - P0[i + 2]; A[o + 3] += 1; } };
    joga('pele', 1.44); joga('jaqueta', 1.12); for (let i = 3; i < A.length; i += 4) if (A[i] > 1) { const k = 1 / A[i]; A[i - 3] *= k; A[i - 2] *= k; A[i - 1] *= k; A[i] = 1; }
    const passa = (de, para, d, n, u) => { for (let i = 0; i < N; i++) { const p = Math.floor(i / d) % n, a = p ? (i - d) * 4 : i * 4, b = p < n - 1 ? (i + d) * 4 : i * 4, o = i * 4; for (let e = 0; e < 4; e++) para[o + e] = de[a + e] * 0.25 + de[o + e] * 0.5 + de[b + e] * 0.25; } void u; };
    for (let v = 0; v < 9; v++) { passa(A, Q, 1, nx); passa(Q, A, nx, ny); passa(A, Q, nx * ny, nz); const t = A; A = Q; Q = t; }
    for (let i = 0; i < A.length; i += 4) { const w = A[i + 3]; const k = w > 1e-9 ? 1 / w : 0; A[i] *= k; A[i + 1] *= k; A[i + 2] *= k; } return F.campo = A;
  }
  function seguir(X, P0, F) { // (soma em X o quanto a casa de cada ponto andou)
    const A = campo(F), { nx, ny, nz, c } = CB; for (let i = 0; i < P0.length; i += 3) { const x = lim((P0[i] - CB.x) / c, 0, nx - 1.001), y = lim((P0[i + 1] - CB.y) / c, 0, ny - 1.001), z = lim((P0[i + 2] - CB.z) / c, 0, nz - 1.001), a = x | 0, b = y | 0, d = z | 0, u = x - a, v = y - b, w = z - d; for (let q = 0; q < 8; q++) { const k = (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v) * (q & 4 ? w : 1 - w), o = ((d + (q >> 2)) * ny * nx + (b + (q >> 1 & 1)) * nx + a + (q & 1)) * 4; X[i] += A[o] * k; X[i + 1] += A[o + 1] * k; X[i + 2] += A[o + 2] * k; } }
  }
  // a touca (raiz do cabelo) fica colada na pele: cada ponto dela anda igual aos pontos da pele mais perto
  const vizinhos = {}; function perto(nome) {
    if (vizinhos[nome]) return vizinhos[nome]; const Pq = S().partes[nome].geo.attributes.position.array, X = S().partes.pele.geo.attributes.position.array, c = 0.012, m = new Map(), ch = (x, y, z) => (Math.floor(x / c) + 64) + (Math.floor(y / c)) * 128 + (Math.floor(z / c) + 64) * 32768; for (let i = 0; i < X.length; i += 3) if (X[i + 1] > 1.42) { const k = ch(X[i], X[i + 1], X[i + 2]); if (!m.has(k)) m.set(k, []); m.get(k).push(i); }
    const n = Pq.length / 3, V = new Uint32Array(n * 3), W = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const x = Pq[i * 3], y = Pq[i * 3 + 1], z = Pq[i * 3 + 2], l = [[9, 0], [9, 0], [9, 0]]; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let e = -1; e < 2; e++) for (const j of m.get(ch(x + a * c, y + b * c, z + e * c)) || []) { const d = (X[j] - x) ** 2 + (X[j + 1] - y) ** 2 + (X[j + 2] - z) ** 2; if (d < l[2][0]) { l[2] = [d, j]; l.sort((p, q) => p[0] - q[0]); } } let s = 0; for (let k = 0; k < 3; k++) { const w = l[k][0] < 9 ? 1 / (Math.sqrt(l[k][0]) + 2e-4) : 0; V[i * 3 + k] = l[k][1]; W[i * 3 + k] = w; s += w; } if (s) for (let k = 0; k < 3; k++) W[i * 3 + k] /= s; }
    return vizinhos[nome] = { V, W };
  }

  // ---------- as pecas de cada forma ----------
  const deFio = /^(cabelo|touca)_/, SEMN = /^(sobr|cilios|dentes|lingua)$/, puro = n => n.replace(/[@#].*$/, '');
  const mexe = { cabeca: f => { for (const k in f) if (f[k] && G[k] && G[k].cranio) return true; return false; }, veste: f => VESTE.some(k => f[k]) };
  // esta peca muda com esta forma?
  function afeta(nome, f) { if (deFio.test(nome)) return mexe.cabeca(f) || mexe.veste(f); for (const k in f) { const g = G[k]; if (!g || g.osso || g.olho) continue; if (g.sobr) { if (nome === 'sobr') return true; continue; } if (g.rosto ? nome === 'pele' || SEMN.test(nome) : !SEMN.test(nome) || k === 'xm') return true; } return false; }
  function posicoes(nome, F) { // (guardadas enquanto a forma esta em uso)
    if (F.pos[nome]) return F.pos[nome]; const p = S().partes[nome], P0 = p.geo.attributes.position.array, X = F.vivas && F.vivas[nome] || new Float32Array(P0.length); X.set(P0); if (F.vivas) F.vivas[nome] = X;
    if (deFio.test(nome)) { if (nome.startsWith('touca_')) { const { V, W } = perto(nome), Z = S().partes.pele.geo.attributes.position.array, Y = posicoes('pele', F); for (let i = 0; i < X.length; i++) { const v = i - i % 3, e = i % 3; for (let k = 0; k < 3; k++) { const o = V[v + k] + e; X[i] += (Y[o] - Z[o]) * W[v + k]; } } } else seguir(X, P0, F); }
    else { somar(X, nome, F.f); if (!SEMN.test(nome)) engrossar(X, nome, F.f); if (puro(nome) === 'pele') encolher(X, nome, F.f); }
    return F.pos[nome] = X;
  }
  const usadas = []; // (as ultimas formas vestidas; as mais antigas saem da memoria)
  function preparar(f) { // a forma pronta para vestir: { f, k }
    f = limpa(f); if (!f) return null; const k = '#' + chave(f, q => !G[q].osso); let F = usadas.find(u => u.k === k); if (F) { usadas.splice(usadas.indexOf(F), 1); if (F.faltou.some(a => lidos[a])) { solta(F); F.faltou = []; } } else F = { f, k, pos: {}, nomes: [], faltou: arquivos(f).filter(a => !lidos[a]) }; /* (uma parte que nao tinha chegado e chegou: refaz) */ usadas.push(F); while (usadas.length > 10) solta(usadas.shift()); return F;
  }
  function solta(F) { const st = S(), fora = g => { if (g && g.dispose) g.dispose(); }; for (const n of F.nomes) { fora((st.partes[n] || {}).geo); delete st.partes[n]; /* (devolve a memoria da placa; quem ainda estiver usando sobe de novo sozinho) */ for (const k in st.idx) if (k.startsWith(n + '|') || k.startsWith('toco|')) { if (k.startsWith('toco|') && !(st.idx[k].userData.toco && st.idx[k].userData.toco.userData.forma === F.k)) continue; fora(st.idx[k]); delete st.idx[k]; } } F.nomes = []; F.pos = {}; F.campo = null; }
  // devolve o nome da peca com a forma (criando se precisar). nome pode ser 'pele' ou 'pele@e' (com as expressoes)
  function peca(nome, F) {
    const st = S(), b = puro(nome), p = st.partes[nome]; if (!F || !p || !st.partes[b] || nome.includes('@c')) return nome; if (b === 'sobr' && J.sobrancelha && J.sobrancelha.usa(F.f)) return J.sobrancelha.peca(nome, F); if (!F.viva && !afeta(b, F.f)) return nome; const n = nome + F.k; if (st.partes[n]) return n;
    if (F.viva && deFio.test(b)) { const t = b.slice(0, 6); F.nomes = F.nomes.filter(v => { if (!v.startsWith(t)) return true; const g = (st.partes[v] || {}).geo; if (g) g.dispose(); delete st.partes[v]; delete F.pos[puro(v)]; delete F.vivas[puro(v)]; return false; }); } // (no editor so o cabelo que esta na cabeca)
    const X = posicoes(b, F), g = new THREE.BufferGeometry(), A = p.geo.attributes; for (const a in A) if (a !== 'posT' && a !== 'norT') g.setAttribute(a, A[a]); const irma = nome !== b && st.partes[b + F.k]; // (com e sem expressoes: as mesmas posicoes)
    if (irma) { g.setAttribute('position', irma.geo.attributes.position); g.setAttribute('normal', irma.geo.attributes.normal); } else { g.setAttribute('position', new THREE.BufferAttribute(X, 3)); if (!SEMN.test(b) && !deFio.test(b)) { const N = new Int8Array(X.length / 3 * 4); normais(X, b, N); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); } }
    if (p.geo.morphTargetsRelative) { g.morphTargetsRelative = true; g.morphAttributes = p.geo.morphAttributes; } g.setIndex(p.geo.index); g.boundingSphere = p.geo.boundingSphere; g.boundingBox = p.geo.boundingBox; g.userData.forma = F.k; st.partes[n] = { geo: g, grupos: p.grupos, info: p.info, de: nome }; F.nomes.push(n); return n;
  }

  // ---------- editor: uma forma so dele, que muda no lugar enquanto a pessoa arrasta ----------
  let serie = 0; function viva(f) { return { f: limpa(f) || {}, k: '#viva' + (++serie), pos: {}, nomes: [], vivas: {}, viva: true, viu: nLidos }; }
  // troca os numeros e refaz so as pecas que mudaram. devolve as pecas refeitas
  function mudar(F, f) {
    const st = S(), novo = limpa(f) || {}, dif = {}; for (const k in G) if ((novo[k] || 0) !== (F.f[k] || 0) || (F.viu < nLidos && novo[k] && G[k].arq && lidos[NOVO + '_' + G[k].arq] > F.viu)) dif[k] = 1; F.f = novo; F.viu = nLidos; /* (o arquivo de uma parte acabou de chegar: os ajustes dela passam a valer) */ if (!Object.keys(dif).length) return []; if (mexe.cabeca(dif) || mexe.veste(dif)) F.campo = null;
    const ant = F.pos; F.pos = {}; const muda = n => afeta(n, dif); for (const n in ant) if (!muda(n)) F.pos[n] = ant[n]; const feitas = [];
    for (const n of F.nomes) { const b = puro(n), p = st.partes[n]; if (p && p.pelos) { if (muda('sobr') || muda('pele')) J.sobrancelha.refazer(p, F); continue; } if (!muda(b) || n.includes('@')) continue; const X = posicoes(b, F), g = p.geo; g.attributes.position.needsUpdate = true; if (X !== g.attributes.position.array) g.attributes.position.array.set(X); if (!SEMN.test(b) && !deFio.test(b)) { normais(X, b, g.attributes.normal.array); g.attributes.normal.needsUpdate = true; } p.posT = p.norT = null; feitas.push(b); } return feitas;
  }

  // ---------- ossos e olhos ----------
  // um ponto do rosto (na pose da malha) levado para o lugar novo
  function ponto(q, F) { if (!F || !S().partes.pele) return q; const X = S().partes.pele.geo.attributes.position.array, Y = posicoes('pele', F); let m = 1, j = 0; for (let i = 0; i < X.length; i += 3) { if (X[i + 1] < 1.44) continue; const d = (X[i] - q[0]) ** 2 + (X[i + 1] - q[1]) ** 2 + (X[i + 2] - q[2]) ** 2; if (d < m) { m = d; j = i; } } return [q[0] + Y[j] - X[j], q[1] + Y[j + 1] - X[j + 1], q[2] + Y[j + 2] - X[j + 2]]; }
  // escalas e lugares que nao estao na malha. devolve tudo pronto para quem monta o boneco (22_boneco.js)
  function ossos(f) {
    f = f || {}; const c = dois(K(f, 'ct'), 0.075, 0.095), l = dois(K(f, 'cl'), 0.075, 0.09), a = dois(K(f, 'ca'), 0.065, 0.075), mulher = K(f, 'xm'), mao = i => 1 + dois(K(f, 'm' + i), 0.09, 0.12) - 0.05 * mulher, pt = dois(K(f, 'pt'), 0.09, 0.13), pw = dois(K(f, 'pw'), 0.09, 0.14);
    const largo = Math.max(0, K(f, 'xg')) * 0.030 + Math.max(0, K(f, 'xf')) * 0.012 + Math.max(0, K(f, 'tc')) * 0.018 + Math.max(0, K(f, 'tq')) * 0.018 + Math.max(0, K(f, 'tp')) * 0.012 + mulher * 0.012;
    return { cab: [(1 + c) * (1 + l), (1 + c) * (1 + a), 1 + c], mao: [mao(0), mao(1)], pe: [1 + pw + pt * 0.5, 1 + pt], ombro: 1 + dois(K(f, 'to'), 0.075, 0.075) - 0.085 * mulher + 0.02 * Math.max(0, K(f, 'xf')), pescoco: dois(K(f, 'pc'), 0.012, 0.020), abre: [0, 1].map(i => largo * 2.6 + Math.max(0, K(f, 'a' + i)) * 0.03 + Math.max(0, K(f, 'u' + i)) * 0.03), folga: largo };
  }
  // quanto andam o olho direito [0] e o esquerdo [1], o raio de cada um, o tamanho da iris e da pupila e o queixo
  function olhos(f) {
    const r = { o: [[0, 0, 0], [0, 0, 0]], r: [0, 0], k: [[1, 1], [1, 1]], m: [0, 0, 0] }; if (!f) return r; for (const l of [0, 1]) { const v = noLado(f, 'o15', l) / 100, p = noLado(f, 'o16', l) / 100; r.k[l] = [1 + dois(v, 0.24, 0.28), 1 + dois(p, 0.52, 0.75)]; } if (!INFO) return r;
    for (const k of new Set(Object.keys(f).filter(k => G[k] && G[k].dado).map(daBase))) for (const l of [0, 1]) { const v = noLado(f, k, l); if (!v) continue; const e = INFO[k + (v < 0 ? '-' : '+')] || (v > 0 ? INFO[k] : null); if (!e || !e.o) continue; const w = Math.abs(v) / 100 * G[k].f[v < 0 ? 0 : 1], o = l ? e.o : e.d || [-e.o[0], e.o[1], e.o[2], e.o[3]]; for (let i = 0; i < 3; i++) { r.o[l][i] += o[i] * w; if (e.m) r.m[i] += e.m[i] * w / 2; } r.r[l] += o[3] * w; } return r;
  }

  return { CHAVES: G, NOVAS, noLado, pedirParte, temParte, limpa, chave, igual, tom, pedir, pronta, usaDado, preparar, peca, viva, mudar, solta, ossos, olhos, ponto, posicoes, afeta, get info() { return INFO; }, dados: D };
})();
