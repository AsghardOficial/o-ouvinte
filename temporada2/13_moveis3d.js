// TEMPORADA 2 — os moveis modelados do shopping (assets/moveis/shopping*.bin). Cada movel antigo continua cuidando da colisao, dos
// lugares de item, dos esconderijos e do sorteio (tudo igual para quem joga junto); aqui so entra a APARENCIA nova, sala por sala.
// Se o pacote ainda nao chegou (ou o aparelho e fraco), a sala fica com os moveis simples e e trocada assim que ele chega.
(() => {
  const T2 = J.T2, MV = T2.moveis, PI = Math.PI, M3 = () => J.moveis3D, tem = n => !!(J.moveis3D && J.moveis3D.tem(n));
  const pronto3D = () => tem('balcaoR') && tem('escRol'), MIUDO = ['papel', 'papel2', 'papel3', 'laca', 'laca2', 'laca3', 'atlas', 'atlas2', 'atlas3', 'quadro', 'olhos', 'tinta', 'preto'];
  // materiais que o pacote pede emprestado (madeira clara de carvalho: os moveis foram pintados em cima dela)
  const mats = () => T2._h3 || (T2._h3 = (() => {
    let md = null; const S = o => new THREE.MeshStandardMaterial(o);
    return { K: 1, mats3D: {}, latao: () => S({ color: 0x7a5a2a, metalness: 0.8, roughness: 0.4 }), m: {
      madeira: () => { if (!md) { const t = J.tex.madeira('#b08a62').clone(); t.needsUpdate = true; t.userData = { hd: 'carvalho' }; md = S({ map: t, roughness: 0.6 }); } return md; },
      tecido: c => S({ map: J.tex.tecido(c || '#6a2a2a'), roughness: 0.95 }), lata: () => S({ color: 0x5a4a3a, roughness: 0.8 }) } };
  })());

  // ---------- a obra: cada sala guarda o que foi pedido e troca o antigo pelo novo ----------
  T2.obra = function (grupo, op) {
    const salas = [], donos = { banhoM: 'banhoM', piaM: 'banhoM', banhoF: 'banhoF', piaF: 'banhoF', manut: 'manut', dep: 'dep', seg: 'seg', painel: 'painel' }, vivos = [];
    const salaDe = nome => {
      const id = /^[WENS]\d$/.test(nome) ? nome : donos[nome] || (nome === 'servico' ? 'servico' : 'praca'); let s = salas.find(q => q.id === id);
      if (!s) { s = { id, raiz: new THREE.Group(), lote: T2.lote(), fixos: T2.lote(), velhas: [], pedidos: [], caixa: null, nova: false }; s.raiz.name = 'sala ' + id; grupo.add(s.raiz); salas.push(s); } return s;
    };
    const O = {
      salas, vivos, novo: pronto3D(), mistos: new Map(), energia: op.energia,
      antigo(K, g, m, o) { if (O.novo) g.dispose(); else salaDe(K.nome).lote.add(g, m, Object.assign({ sombra: true }, o || {})); },
      pedir(K, f) { salaDe(K.nome).pedidos.push([K, f]); },
      fixo(K, g, m, o) { salaDe(K.nome).fixos.add(g, m, o); }, // acabamento da sala (paredes, forro): nao e trocado
      // fim da montagem do mapa: monta o que ja da para montar
      fechar() { salas.forEach(s => s.fixos.fechar(s.raiz, s.id === 'praca' || s.id === 'servico' ? 16 : 400, op.andar)); if (O.novo) salas.forEach(construir); else salas.forEach(s => { s.velhas = s.lote.fechar(s.raiz, 16, op.andar); medir(s); }); },
      // uma sala por quadro, para nao travar o jogo
      quadro(cam) {
        if (O.novo || !pronto3D()) return; const s = salas.find(q => !q.nova); if (!s) { O.novo = true; return; } construir(s); if (op.mudou) op.mudou(s);
      },
      // sala longe (ou escondida atras das paredes) nao e desenhada
      ver(p, tudo, perto) { // (de dentro de uma loja nao se ve as vizinhas do mesmo lado; as salas dos cantos so de perto)
        const L = p.y < 4 && op.lojas.find(l => p.x > l.x0 && p.x < l.x1 && p.z > l.z0 && p.z < l.z1), lado = L && L.id[0];
        for (const s of salas) { const c = s.caixa; if (!c) continue; const loja = /^[WENS]\d$/.test(s.id), dx = Math.max(c.min.x - p.x, 0, p.x - c.max.x), dz = Math.max(c.min.z - p.z, 0, p.z - c.max.z), v = !!tudo || !(lado && loja && s.id[0] === lado && s.id !== L.id) && Math.hypot(dx, dz) < (s.id === 'praca' ? 44 : perto || !loja ? 8.5 : 27); if (s.raiz.visible !== v) s.raiz.visible = v; }
      },
      atualizar(t, dt, cam) { for (const f of vivos) f(t, dt, cam); }
    };
    function medir(s) { s.raiz.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(s.raiz); s.caixa = b.isEmpty() ? null : b; }
    function construir(s) {
      if (s.nova) return; s.nova = true; const h = mats(), usados = new Set(), bases = new Map(), grande = s.id === 'praca' || s.id === 'servico', poupa = !J.ehUltra(); // poupa: produtos e miudezas nao fazem sombra (a sombra de contato deles ja vem pintada)
      const baseDe = K => { let b = bases.get(K.fr); if (!b) { b = new THREE.Group(); const [x, z] = K.fr.P(0, 0); b.position.set(x, 0, z); b.rotation.y = K.fr.a; s.raiz.add(b); bases.set(K.fr, b); } return b; };
      for (const [K, f] of s.pedidos) {
        const P = (nome, x, y, z, ry, o) => {
          if (!tem(nome)) return null; o = o || {}; const q = new THREE.Group(); q.position.set(x, y, z); q.rotation.set(o.rx || 0, ry || 0, o.rz || 0, 'YXZ'); if (o.s) q.scale.set(o.s[0], o.s[1], o.s[2]); if (o.vivo) q.userData.dinamico = true; (o.em || baseDe(K)).add(q); if (o.em) (s.soltos = s.soltos || []).push(q);
          const r = M3().por(q, nome, h, o.troca); r._ = q; usados.add(nome); if (poupa) q.traverse(m => { if (m.isMesh && MIUDO.some(k => h.mats3D[k] === m.material)) m.castShadow = false; }); return r;
        };
        P.K = K; P.O = O; P.s = s; try { f(P); } catch (e) { console.error('sala ' + s.id, e); }
      }
      s.velhas.forEach(m => { s.raiz.remove(m); m.geometry.dispose(); }); s.velhas = []; s.pedidos = [];
      const raizes = [s.raiz, ...(s.soltos || [])], cores = () => { for (const q of raizes) { if (J.corrigirCores) J.corrigirCores(q); if (J.hd) J.hd.aplicar(q); } }; s.soltos = null;
      if (J.fundirMisto && J.hd && J.hd.estado.texPronto) { cores(); J.fundirMisto(s.raiz, { guarda: O.mistos, lim: 30000 }); } else { J.fundirEstaticos(s.raiz, grande ? 14 : 400); cores(); }
      const vazios = []; s.raiz.traverse(o => { if (o !== s.raiz && !o.isMesh && !o.userData.dinamico) { let n = 0; o.traverse(q => { if (q.isMesh) n++; }); if (!n) vazios.push(o); } }); vazios.forEach(o => o.parent && o.parent.remove(o));
      s.raiz.traverse(o => { if (o.isMesh) o.userData.fundido = true; });
      medir(s); M3().soltar(usados);
    }
    return O;
  };

  // ---------- cada movel: roda o antigo (colisao, itens, sorteio) e anota como desenhar o novo ----------
  // f(P, r, e, ...os mesmos argumentos): r = numeros sorteados pelo antigo, na ordem; e = esconderijos que ele criou
  function troca(nome, f) {
    const v = MV[nome];
    MV[nome] = function (K, ...a) {
      const O = K.obra; if (!O) return v(K, ...a); const r = [], e = [], K2 = Object.create(K);
      K2.R = () => { const x = K.R(); r.push(x); return x; }; K2.add = (g, m, o) => O.antigo(K, g, m, o); K2.esc = o => { const q = K.esc(o); e.push(q); return q; };
      const q = v(K2, ...a); O.pedir(K, P => f(P, r, e, ...a)); return q;
    };
  }
  const vira = ry => Math.abs(Math.sin(ry || 0)) > 0.5, ac = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };

  troca('arara', (P, r, e, x, z, comp, ry) => { P(P.K.nome === 'S1' ? 'araraE' : comp > 2.9 ? 'araraB' : comp > 2.6 ? 'araraA' : 'araraC', x, 0, z, ry ? (x > 0 ? -PI / 2 : PI / 2) : 0); });
  troca('araraRedonda', (P, r, e, x, z) => { P(P.K.nome === 'S1' ? 'araraS' : 'araraR', x, 0, z, ac(x, z) * 6); });
  troca('manequim', (P, r, e, x, z, ry, o) => {
    if (o && o.escuro) return olheiro(P, x, z, ry); const n = P.s.mq = (P.s.mq || 0) + 1; P(['maneqA', 'maneqC', 'maneqB', 'maneqA'][(n - 1) % 4], x, 0, z, ry, n === 4 ? { s: [-1, 1, 1] } : null);
  });
  // o manequim de sobretudo: quando ninguem esta olhando para ele, ele se vira um pouco mais para voce (so na sua tela)
  function olheiro(P, x, z, ry) {
    const q = P('maneqD', x, 0, z, ry, { vivo: true }); if (!q) return; const g = q._, p = new THREE.Vector3(), d = new THREE.Vector3(); let some = 0;
    P.O.vivos.push((t, dt, cam) => {
      if (!cam || !P.s.raiz.visible) return; g.getWorldPosition(p); p.y += 1.3; d.subVectors(p, cam.position); const l = d.length(); if (l > 16) { some = 0; return; } d.divideScalar(l);
      const f = cam.getWorldDirection(new THREE.Vector3()), fora = f.dot(d) < 0.42; some = fora ? some + dt : 0; if (some < 0.7) return;
      let a = Math.atan2(cam.position.x - p.x, cam.position.z - p.z) - P.K.fr.a - g.rotation.y; while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; g.rotation.y += a * Math.min(1, dt * 3); g.updateMatrixWorld(true);
    });
  }
  // nome da estante de cada conteudo e as medidas em que foi modelada
  const EST = { estRoupa: [1, 2.1, 0.45], estEletro: [3, 2, 0.45], estBrinq: [2.6, 2.2, 0.45], estFarm: [3.2, 2, 0.4], estFarmF: [3.6, 2.2, 0.4], estSapatoA: [4, 2.3, 0.4], estSapatoB: [3.4, 2.3, 0.4], estLivroA: [5, 2.4, 0.35], estLivroB: [4, 2.4, 0.35], estCafe: [3.6, 2, 0.35], estOculos: [3, 2, 0.35], estFitas: [3, 2, 0.45], estDeposito: [3, 2.4, 0.5], estFerr: [3, 2.2, 0.5], estEstoque: [2.4, 2.1, 0.45] };
  troca('estante', (P, r, e, x, z, larg, alt, prof, ry, cont) => {
    const n = P.K.nome, k = cont === 'roupa' ? 'estRoupa' : cont === 'eletro' ? 'estEletro' : cont === 'brinquedo' ? 'estBrinq' : cont === 'remedio' ? (larg > 3.4 ? 'estFarmF' : 'estFarm') : cont === 'sapato' ? (larg > 3.7 ? 'estSapatoA' : 'estSapatoB') : cont === 'livro' ? (larg > 4.5 ? 'estLivroA' : 'estLivroB') : cont === 'ferramenta' ? 'estFerr'
      : n === 'N2' && larg > 3 ? 'estCafe' : n === 'W3' && larg > 2.9 ? 'estOculos' : n === 'seg' ? 'estFitas' : n === 'dep' || n === 'manut' ? 'estDeposito' : 'estEstoque', m = EST[k]; P(k, x, 0, z, ry || 0, { s: [larg / m[0], alt / m[1], prof / m[2]] });
  });
  const GON = { brinquedo: ['gondBrinqA', 'gondBrinqB', 3], remedio: ['gondFarmA', 'gondFarmB', 3.2], eletro: ['gondEletro', 'gondEletro', 2.4], livro: ['gondLivro', 'gondLivro', 2.6], caixa: ['gondEsporte', 'gondEsporte', 2] };
  troca('gondola', (P, r, e, x, z, comp, ry, cont, nome) => { const g = GON[cont] || GON.caixa; P(g[/_g2$/.test(nome || '') ? 1 : 0], x, 0, z, vira(ry) ? PI / 2 : 0, { s: [comp / g[2], 1, 1] }); if (cont !== 'livro' && vira(ry)) P('discoPromo', x + 0.02, 1.04, z + comp / 2 + 0.035, 0, { rz: (ac(x, z) - 0.5) * 0.5 }); });
  const BAL = { W1: ['balcaoR', 2], W2: ['balcaoP', 1.8], W3: ['balcaoO', 2.3], E1: ['balcaoB', 2.2], E2: ['balcaoF', 3.4], E3: ['balcaoS', 2], N1: ['balcaoL', 1.8], N2: ['balcaoC', 3.6], N3: ['balcaoO', 2.3], S1: ['balcaoP', 1.8], info: ['balcaoI', 3] };
  troca('balcao', (P, r, e, x, z, comp, ry) => { const b = BAL[P.K.nome]; if (!b) return; P(b[0], x, 0, z, ry || 0, { s: [comp / b[1], 1, 1] }); if (P.K.nome !== 'info') P('placaCaixa', x + Math.sin(ry || 0) * 0.1 + ({ N2: 1.45, E1: 1.5 }[P.K.nome] || 0), 2.62, z + Math.cos(ry || 0) * 0.1, ry || 0, { rz: (ac(x, z) - 0.5) * 0.10 }); }); // (a placa CAIXA pende torta do teto)
  troca('provadores', (P, r, e, x, z, n) => {
    const w = 1.15; for (let i = 0; i <= n; i++) P('provP', x + i * w, 0, z, 0);
    for (let i = 0; i < n; i++) { const c = x + w / 2 + i * w; P('provF', c, 0, z, 0); const q = P('provC', c, 0, z, 0, { vivo: true }); if (!q || !q.pano) continue; const aberta = r[i] < 0.4 ? 1.72 : 0, g = q.pano, abre = v => { g.scale.x = 1 - 0.62 * Math.min(1, Math.max(0, v / 1.72)); }; porta3D(P, e[i], abre, aberta, [c, 1.55, z + 0.62], 'pano'); }
    P('provL', x + n * w / 2, 2.44, z + 0.66, 0, { rz: -0.012 });
  });
  // liga a porta/cortina do modelo ao esconderijo (motor/47_esconde.js anima quem entra e quem sai)
  function porta3D(P, e, abre, ini, meio, tipo) { abre(ini || 0); if (!e) return; const [x, z] = P.K.fr.P(meio[0], meio[2]); e._ang = ini || 0; e.abre = abre; e.meio = new THREE.Vector3(x, meio[1], z); e.porta = tipo; }
  // cadeira tombada: de costas no chao ou de lado
  const cadeira = (P, x, z, ry, caida) => { if (!caida) return P('cadeiraC', x, 0, z, ry); const g = P('cadeiraC', x, 0, z, 0); if (!g) return; const q = g._, m = q.children.slice(), r = new THREE.Group(); m.forEach(o => r.add(o)); q.add(r); q.rotation.set(0, ry, 0, 'YXZ'); r.rotation.x = -PI / 2 - 0.115; r.position.set(0, 0.226, 0.42); return g; };
  troca('mesaCafe', (P, r, e, x, z) => { P('mesaC', x, 0, z, ac(x, z) * 6); let i = 0; for (let k = 0; k < 3; k++) { const a = k / 3 * PI * 2 + r[i++], caiu = r[i++] < 0.3; cadeira(P, x + Math.cos(a) * 0.62, z + Math.sin(a) * 0.62, Math.atan2(-Math.cos(a), -Math.sin(a)) + (caiu ? 0.5 : (ac(x + k, z) - 0.5) * 0.5), caiu); } });
  troca('paredeTVs', (P, r, e, x, z, cols, lins, ry) => { let i = 0; for (let j = 0; j < lins; j++) for (let c = 0; c < cols; c++) P(r[i++] < 0.12 ? 'tvB' : 'tvM', x + (c - (cols - 1) / 2) * 1.13, 0.9 + j * 0.72 + 0.31, z, 0); });
  troca('mesaExpo', (P, r, e, x, z, w, d) => { const n = P.K.nome, k = n === 'W3' ? ['expoO', 1.6, 0.7] : n === 'N3' ? ['expoJ', 1.8, 0.6] : n === 'N1' ? ['expoL', 2, 1] : w > 2.1 ? ['expoGB', 2.4, 0.9] : ['expoG', 1.8, 0.9]; P(k[0], x, 0, z, ac(x, z) > 0.5 ? PI : 0, { s: [w / k[1], 1, d / k[2]] }); });
  troca('urso', (P, r, e, x, z, ry, esc) => { P('ursoG', x, 0, z, ry, { s: [esc, esc, esc] }); });
  // caixas: a mesma pilha sorteada pelo antigo, com caixas impressas; a de cima pode estar aberta quando nao segura item
  const pilha = (P, r, i0, x, z, n, nome, chao) => { let y = 0; for (let i = 0; i < n; i++) { const [w, h, d, dx, dz, m, g] = r.slice(i0 + i * 7, i0 + i * 7 + 7), W = 0.45 + w * 0.35, H = 0.3 + h * 0.3, D = 0.4 + d * 0.3, b = i ? 0 : chao || 0, k = m < 0.5 ? (g < 0.5 ? 0 : 1) : g < 0.5 ? 2 : 3; P(!nome && i === n - 1 && g > 0.35 ? 'cxKA' : 'cxK' + k, x + (dx - 0.5) * 0.15, y + b, z + (dz - 0.5) * 0.15, (g - 0.5) * 0.4, { s: [W / 0.62, (H - b) / 0.45, D / 0.55] }); y += H; } };
  troca('pilhaCaixas', (P, r, e, x, z, n, nome) => pilha(P, r, 0, x, z, n, nome, 0));
  troca('palete', (P, r, e, x, z, ry, nome) => { P('paleteP', x, 0, z, ry || 0); pilha(P, r, 1, x, z, 2 + Math.floor(r[0] * 3), nome, 0.14); });
  troca('quadroEletrico', (P, r, e, x, z, ry) => { P('quadroEl', x, 0, z, ry || 0); [-0.36, 0, 0.36].forEach(o => { const g = new THREE.SphereGeometry(0.021, 10, 8); g.scale(1, 1, 0.6); g.translate(o, 1.445, 0.200); g.rotateY(ry || 0); g.translate(x, 0, z); P.K.fr.geo(g); const m = new THREE.Mesh(g, P.K.M.luzVerm); m.userData.fundido = true; P.s.raiz.add(m); }); });
  troca('armarioAco', (P, r, e, x, z, ry) => { const q = P('armAco', x, 0, z, ry || 0); if (!q || !q.porta) return; const g = q.porta; if (e[0]) { e[0].vista = 'armario3d'; } porta3D(P, e[0], v => { g.rotation.y = -v; }, 0, [x + Math.sin(ry) * 0.62, 1.58, z + Math.cos(ry) * 0.62], 'aco'); });
  troca('mesaMonitores', (P, r, e, x, z, ry) => { P('mesaSeg', x, 0, z, ry || 0); });
  troca('cabines', (P, r, e, x, z, n) => {
    for (let i = 0; i <= n; i++) P('wcLado', x + i, 0, z, 0);
    for (let i = 0; i < n; i++) { const c = x + 0.5 + i; P('wcFrente', c, 0, z, 0); P('wcVaso', c, 0, z, 0); const q = P('wcPorta', c - 0.45, 0, z + 0.71, 0, { vivo: true }); if (!q) continue; const g = q._; porta3D(P, e[i], v => { g.rotation.y = v * 0.92; }, r[i] < 0.5 ? 1.5 : 0.05 + ac(c, z) * 0.10, [c, 1.5, z + 0.55], 'cabine'); }
  });
  troca('pias', (P, r, e, x, z, n) => { for (let i = 0; i < n; i++) P('piaU', x - n * 0.4 + 0.4 + i * 0.8, 0, z, 0); });
  troca('reforma', (P, r, e, x, z) => { P('reformaP', x, 0, z, 0); });
  troca('bancada', (P, r, e, x, z, ry) => { P('bancadaP', x, 0, z, ry || 0); });
  troca('bancoSapato', (P, r, e, x, z) => { P('bancoSap', x, 0, z, ac(x, z) > 0.5 ? PI : 0); });
  troca('espelhoPe', (P, r, e, x, z) => { P('espelhoPe', x, 0.02, z, 0); });
  troca('maqCafe', () => {}); // (ja vem em cima do balcao do cafe)
  troca('bolas', (P, r, e, x, z) => { P('bolasChao', x + 0.625, 0, z + 0.1, 0); });
  troca('quiosque', (P, r, e, placa) => { P(placa === 13 ? 'quiosqueP' : 'quiosqueD', 0, 0, 0, 0); });
  troca('canteiro', P => { P('canteiroP', 0, 0, 0, P.K.fr.P(0, 0)[1] < 0 ? 0 : PI, P.K.fr.P(0, 0)[0] < 0 ? { s: [1, 1, 1] } : { s: [-1, 1, 1] }); });
  troca('banco', P => { const [x, z] = P.K.fr.P(0, 0), a = ac(x, z); P('bancoP', 0, 0, 0, 0, { s: [a > 0.5 ? 1 : -1, 1, 1], troca: a > 0.3 && a < 0.72 ? null : { papel3: false } }); });
  troca('lixeira', P => { const [x, z] = P.K.fr.P(0, 0); P('lixeiraP', 0, 0, 0, ac(x, z) * 6); });
  troca('barricada', P => { // uma estante deitada (as costas viradas para a praca), cadeiras por cima e uma mesa tombada atras
    P('estRoupa', -1.02, 0.5, 0.06, PI, { rz: PI / 2, s: [1, 0.78, 1] }); P('mesaC', -0.35, 0.28, -0.98, -PI / 2 + 0.2, { rz: -PI / 2 + 0.134 });
    P('cadeiraC', -0.62, 1.445, 0.04, 0.5, { rx: PI }); P('cadeiraC', 0.10, 1.235, 0.16, -0.35, { rx: -PI / 2 - 0.115 }); P('cadeiraC', -1.36, 0.226, 0.62, 2.3, { rx: -PI / 2 - 0.115 });
  });
  troca('totem', P => { P('totemP', 0, 0, 0, 0); });
  troca('coluna', (P, r, e, x, z) => { P('colunaP', x, 0, z, 0); P('colunaP', x, 5, z, 1); });

  // ---------- coisas novas do shopping: [peca, x, z, para onde olha, largura, altura, fundo (colisao; 0 = sem), centro da colisao em z] ----------
  const SOLTOS = [
    ['refriP', -3.48, 21.6, PI / 2, 0.92, 1.85, 0.76], ['foneP', 3.79, 21.2, -PI / 2, 0], ['fogueteP', 10.75, -12.9, -PI / 2, 0.66, 1.1, 1.3], ['bebedouroP', 17.8, -16.71, 0, 0.44, 0.95, 0.38], ['baldeP', 12.55, -20.1, 0.6, 0.4, 0.6, 0.5], ['pisoP', 16.6, -15.9, 0.35, 0],
    ['cadeiraE', 16.2, 21.2, 0.9, 0.5, 0.9, 0.5], ['extintorP', -16.6, -16.79, 0, 0], ['extintorP', 18.6, 16.79, PI, 0], ['extintorP', -2.2, -28.71, PI, 0], ['extintorP', -23.71, 1.2, -PI / 2, 0], ['hidranteP', -17.2, 14.71, 0, 0], ['hidranteP', 18.4, -14.71, PI, 0], ['hidranteP', 23.71, 12.5, PI / 2, 0], ['hidranteP', 6.2, -28.71, PI, 0],
    // banheiros
    ['mictorioP', 17.66, -22.2, -PI / 2, 2.85, 1.4, 0.46], ['secadorP', 13.35, -17.112, PI, 0, 0, 0, { y: 1.28 }], ['secadorP', 22.35, -17.112, PI, 0, 0, 0, { y: 1.28 }], ['trocadorP', 23.385, -20.6, -PI / 2, 0.9, 1.4, 0.6],
    // manutencao
    ['caldeira', -22.7, -23.4, PI / 2, 1.05, 2.2, 1.0], ['arcondP', -21.0, -17.72, PI, 2.3, 1.7, 1.0], ['canosP', -17.4, -17.27, PI, 2.4, 2, 0.3], ['tamborP', -12.62, -17.62, 0.7, 0.58, 0.88, 0.58], ['tamborP', -12.58, -18.36, 2.4, 0.58, 0.88, 0.58], ['tamborP', -15.3, -19.2, 0.5, 0.88, 0.58, 0.58, { y: 0.3, rz: PI / 2 }], ['escadaP', -16.9, -20.2, 0.4, 0.56, 1.9, 0.9],
    // deposito
    ['letrasP', -23.08, 19.35, PI / 2, 3.5, 1, 0.5], ['natalP', -22.85, 27.85, 0.3, 0.8, 1.9, 0.8], ['lencolC', -17.2, 27.85, PI, 2.25, 0.85, 1], ['tapetesP', -12.42, 22.3, -PI / 2, 1.6, 2.2, 0.5], ['cavalinho', -15.95, 18.0, 0.6, 0.3, 0.95, 0.9], ['paleteiraP', -17.9, 22.5, 0.5, 0.55, 0.8, 1.5],
    // seguranca
    ['sofa', 19.3, 27.92, PI, 2.15, 0.9, 0.85], ['camaD', 22.93, 21.4, 0, 0.8, 0.6, 1.95], ['cofreP', 22.98, 17.55, -PI / 2, 0.7, 1.15, 0.66], ['chaveiroP', 16.2, 17.105, 0, 0, 0, 0, { y: 1.6 }]
  ];
  // cartazes: [peca, x, y, z, para onde olha, torto]
  const CARTAZES = [
    ['cartModa0', -3.895, 1.78, 18.6, PI / 2, 0], ['cartTec', -3.895, 1.78, 24.6, PI / 2, 0.02], ['cartEsp0', 3.895, 1.78, 18.6, -PI / 2, 0], ['cartModa1', 3.895, 1.78, 24.4, -PI / 2, -0.05],
    ['cartDesap', -3.893, 1.62, 20.1, PI / 2, 0.03], ['cartDesap', 3.893, 1.60, 22.6, -PI / 2, -0.04], ['cartDesap', 3.893, 1.66, 23.1, -PI / 2, 0.05],
    ['cartDesap', 16.2, 1.62, -16.893, 0, 0.02], ['cartDesap', 16.68, 1.57, -16.893, 0, -0.06], ['cartDesap', 19.1, 1.64, -16.893, 0, 0.04], ['cartDesap', 22.2, 1.6, -14.607, PI, 0.03], ['cartEsp1', 15.9, 1.75, -14.605, PI, 0], ['cartPerf', 21.0, 1.75, -14.605, PI, 0.01],
    ['cartLivro', -19.8, 1.75, 14.605, 0, 0], ['cartDoce', -14.6, 1.75, 14.605, 0, -0.03], ['cartModa1', -20.8, 1.75, -16.895, 0, 0], ['cartDesap', -18.6, 1.6, -16.893, 0, 0.05], ['cartTec', -18.4, 1.75, -14.605, PI, 0.02],
    ['cartAvisos', 16.4, 1.62, 16.895, PI, 0], ['cartAvisos', 12.112, 1.62, 22.2, PI / 2, 0.02], ['cartSapato', 20.3, 1.75, 14.605, 0, 0], ['cartEsp0', 17.0, 1.75, 14.605, 0, 0], ['cartPerigo', -23.607, 1.7, 9.0, -PI / 2, 0.03], ['cartPerigo', 23.607, 1.7, -6.0, PI / 2, 0], ['cartPerigo', 12.0, 1.7, -28.607, PI, -0.02], ['cartDesap', -23.607, 1.6, -4.2, -PI / 2, 0.04], ['cartDesap', 23.607, 1.6, 4.4, PI / 2, -0.05], ['cartDesap', -12.4, 1.6, -28.607, PI, 0.02],
    ['faixaP', -4.45, 4.34, 2.62, 0, 0], ['faixaP', 4.45, 4.34, 2.62, 0, 0]
  ];
  // dentro das lojas (coordenadas da loja): [peca, x, y, z, para onde olha, torto]; W = largura, D = fundo, zE = parede do estoque
  const NALOJA = {
    W1: (W, D, zE) => [['cartModa0', -W / 2 + 0.112, 2.45, 1.4, PI / 2, 0], ['cartModa1', W / 2 - 0.112, 2.45, 0.9, -PI / 2, 0.03], ['cartModa1', 0.9, 2.05, zE + 0.092, 0, 0]],
    W2: (W, D, zE) => [['cartTec', W / 2 - 0.112, 1.85, 0.4, -PI / 2, 0], ['cartTec', W / 2 - 0.112, 1.85, 1.5, -PI / 2, -0.02], ['cartTec', -W / 2 + 0.112, 1.9, -0.9, PI / 2, 0]],
    E1: (W, D, zE) => [['cartMural', -W / 2 + 0.112, 1.85, 2.0, PI / 2, 0], ['cartMural', -0.4, 2.2, zE + 0.092, 0, 0]],
    E3: (W, D, zE) => [['cartSapato', 0.3, 2.0, zE + 0.092, 0, 0], ['cartSapato', 1.5, 2.0, zE + 0.092, 0, 0.02]],
    N1: (W, D, zE) => [['cartLivro', -0.1, 2.1, zE + 0.092, 0, 0], ['cartLivro', -3.1, 2.1, zE + 0.092, 0, -0.02]],
    N2: (W, D, zE) => [['cartMenu', -0.6, 2.62, zE + 0.092, 0, 0.012]],
    S1: (W, D, zE) => [['cartEsp0', W / 2 - 0.112, 1.85, -0.6, -PI / 2, 0], ['cartEsp1', W / 2 - 0.112, 1.85, 0.6, -PI / 2, 0], ['cartEsp0', -0.3, 1.95, zE + 0.092, 0, 0], ['cartEsp1', -W / 2 + 0.112, 2.4, 0.9, PI / 2, 0.02]],
    S2: (W, D, zE) => [['cartAluga', 2.4, 1.75, D / 2 - 0.12, 0, 0.05], ['cartAluga', -2.4, 1.75, D / 2 - 0.12, 0, -0.02], ['cartDesap', 0.4, 1.6, zE + 0.092, 0, 0.05], ['cartDesap', 0.9, 1.55, zE + 0.092, 0, -0.04], ['cartDesap', 1.36, 1.62, zE + 0.092, 0, 0.02]]
  };
  T2.enfeitar = function (kit, quadro, LOJAS) {
    const poe = (K, l) => l.forEach(([n, x, y, z, ry, torto]) => K.obra.pedir(K, P => P(n, x, y, z, ry, { rz: torto || 0 })));
    const K0 = kit(quadro(0, 0, 0), 'praca'), KS = kit(quadro(0, 0, 0), 'servico');
    const salaEm = (x, z) => Math.abs(x) > 23.5 || z < -28.5 ? 'servico' : Math.abs(x) < 12 || Math.abs(z) < 17 ? 'praca' : x < 0 ? (z < 0 ? 'manut' : 'dep') : z > 0 ? 'seg' : x < 17.75 ? 'banhoM' : 'banhoF', kits = { praca: K0, servico: KS };
    SOLTOS.forEach(([n, x, z, ry, w, a, d, o]) => {
      const sl = salaEm(x, z), K = kits[sl] || (kits[sl] = kit(quadro(0, 0, 0), sl)), g = vira(ry), M = K.M; if (w) { K.col(x - (g ? d : w) / 2, z - (g ? w : d) / 2, x + (g ? d : w) / 2, z + (g ? w : d) / 2, 0, a); T2.pecas.cx(Object.assign(Object.create(K), { add: (q, m, k) => K.obra.antigo(K, q, m, k) }), w, a, d, x, 0, z, n === 'refriP' || n === 'letrasP' ? M.mdfVerm : /^(balde|escada)/.test(n) ? M.amarelo : M.metalEsc, { ry }); }
      K.obra.pedir(K, P => { const q = P(n, x, o && o.y || 0, z, ry, o); if (q && q.helice) { let v = 0; P.O.vivos.push((t, dt) => { v += ((P.O.energia() ? 8 : 0) - v) * Math.min(1, dt * 0.35); if (v > 0.01) q.helice.rotation.z += v * dt; }); } });
    });
    // o deposito guarda os manequins das lojas que fecharam: todos de frente para a porta
    [[-12.75, 27.7, 3.0], [-13.45, 28.05, 3.1], [-14.2, 27.75, 3.3], [-13.1, 26.85, 3.05], [-13.95, 26.75, 2.2]].forEach(([x, z, ry]) => MV.manequim(kits.dep, x, z, ry));
    CARTAZES.forEach(c => { const sl = salaEm(c[1], c[3]); poe(kits[sl] || (kits[sl] = kit(quadro(0, 0, 0), sl)), [c]); });
    LOJAS.forEach(L => { const f = NALOJA[L.id]; if (f) { const K = kit(L.fr, L.id); poe(K, f(L.W, L.D, -L.D / 2 + 2.6)); } });
  };
})();
