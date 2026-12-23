// TEMPORADA 2 — base: texturas do shopping abandonado, materiais e o "lote" que junta a geometria parada em poucas malhas.
// O shopping usa o motor da Temporada 1 (jogador, criatura, missoes, rede); aqui ficam so as pecas novas.
window.J = window.J || {};
J.T2 = J.T2 || {};

(() => {
  const T2 = J.T2;
  const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
  const R = J.rng(90210); // sempre o mesmo desenho (todo mundo ve igual)
  const MOB = () => J.mobile || (J.cfg && J.cfg.d.qualidade === 'baixa');
  const tam = n => MOB() ? Math.max(64, n >> 1) : n;
  const tex = (w, h, f, linear) => { const t = J.textura(tam(w), tam(h), f); if (linear) t.encoding = THREE.LinearEncoding; t.anisotropy = J.ehUltra() ? (J.aniso || 8) : 4; return t; };
  const grao = (g, w, h, f) => { const im = g.getImageData(0, 0, w, h), d = im.data; for (let i = 0; i < d.length; i += 4) { const v = (R() - 0.5) * f; d[i] += v; d[i + 1] += v; d[i + 2] += v; } g.putImageData(im, 0, 0); };
  const mancha = (g, x, y, r, cor) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const manchas = (g, w, h, n, cor, r0, r1) => { for (let i = 0; i < n; i++) mancha(g, R() * w, R() * h, r0 + R() * (r1 - r0), cor); };
  const riscos = (g, w, h, n, cor, l0, l1) => { g.strokeStyle = cor; g.lineWidth = 1; for (let i = 0; i < n; i++) { const x = R() * w, y = R() * h, a = R() * 7, l = l0 + R() * (l1 - l0); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  // escorrido de agua/sujeira descendo da parede (de cima para baixo)
  const escorridos = (g, w, h, n, cor) => { for (let i = 0; i < n; i++) { const x = R() * w, l = h * (0.2 + R() * 0.6), lg = 2 + R() * 10, gr = g.createLinearGradient(0, 0, 0, l); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x, 0, lg, l); } };
  T2.util = { grao, mancha, manchas, riscos, escorridos, R, MOB };

  const TX = T2.tex = {
    // porcelanato polido do corredor: placas de 60 cm (a textura cobre 2,4 m), veios suaves, rejunte escuro, riscos e poeira
    piso: () => memo('piso', () => tex(1024, 1024, (g, w, h) => {
      const n = 4, s = w / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const v = 128 + (R() - 0.5) * 16, x = i * s, y = j * s;
        g.fillStyle = `rgb(${v + 14},${v + 8},${v - 4})`; g.fillRect(x, y, s, s);
        g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip();
        for (let k = 0; k < 5; k++) { g.strokeStyle = `rgba(${R() < 0.5 ? '255,250,240' : '70,62,52'},${0.05 + R() * 0.08})`; g.lineWidth = 1 + R() * 2.5; g.beginPath(); let px = x + R() * s, py = y; g.moveTo(px, py); for (let q = 0; q < 8; q++) { px += (R() - 0.5) * s * 0.35; py += s / 7; g.lineTo(px, py); } g.stroke(); }
        mancha(g, x + R() * s, y + R() * s, s * (0.3 + R() * 0.4), `rgba(60,52,40,${0.05 + R() * 0.1})`);
        g.restore();
      }
      g.fillStyle = '#2d2924'; for (let k = 0; k <= n; k++) { g.fillRect(k * s - 1.5, 0, 3, h); g.fillRect(0, k * s - 1.5, w, 3); }
      manchas(g, w, h, 30, 'rgba(40,34,26,.18)', 30, 140); riscos(g, w, h, 90, 'rgba(255,255,255,.08)', 8, 60); riscos(g, w, h, 60, 'rgba(20,16,12,.16)', 6, 40);
      grao(g, w, h, 12);
    })),
    // aspereza do piso: polido (escuro = brilha) com poeira e marcas de passos (claro = fosco)
    pisoRug: () => memo('pisoRug', () => tex(512, 512, (g, w, h) => {
      g.fillStyle = 'rgb(70,70,70)'; g.fillRect(0, 0, w, h);
      manchas(g, w, h, 40, 'rgba(230,230,230,.35)', 30, 120); riscos(g, w, h, 80, 'rgba(255,255,255,.25)', 10, 50);
      const s = w / 4; g.fillStyle = 'rgba(255,255,255,.9)'; for (let k = 0; k <= 4; k++) { g.fillRect(k * s - 2, 0, 4, h); g.fillRect(0, k * s - 2, w, 4); }
      grao(g, w, h, 30);
    }, true)),
    // piso laminado de madeira (loja de roupas, livraria)
    laminado: (cor) => memo('lam' + cor, () => tex(512, 512, (g, w, h) => {
      const n = 6, a = h / n;
      for (let j = 0; j < n; j++) { const off = R() * w; for (let i = -1; i < 3; i++) { const x = off + i * w / 2 - (j % 2) * w / 4, v = (R() - 0.5) * 26; g.fillStyle = cor; g.fillRect(x, j * a, w / 2, a); g.fillStyle = `rgba(${v > 0 ? '255,240,220' : '0,0,0'},${Math.abs(v) / 200})`; g.fillRect(x, j * a, w / 2, a); for (let k = 0; k < 10; k++) { g.strokeStyle = `rgba(40,24,10,${0.05 + R() * 0.1})`; g.lineWidth = 1; g.beginPath(); const yy = j * a + R() * a; g.moveTo(x, yy); g.bezierCurveTo(x + w * 0.15, yy + (R() - 0.5) * 6, x + w * 0.3, yy + (R() - 0.5) * 6, x + w / 2, yy); g.stroke(); } g.fillStyle = 'rgba(15,10,6,.55)'; g.fillRect(x - 1, j * a, 2, a); } g.fillStyle = 'rgba(15,10,6,.6)'; g.fillRect(0, j * a - 1, w, 2); }
      manchas(g, w, h, 18, 'rgba(30,24,18,.25)', 20, 90); riscos(g, w, h, 50, 'rgba(255,240,220,.12)', 10, 40); grao(g, w, h, 14);
    })),
    // ceramica branca 30 cm (farmacia, banheiros): a textura cobre 1,2 m
    ceramica: (cor) => memo('cer' + cor, () => tex(512, 512, (g, w, h) => {
      const n = 4, s = w / n; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { g.fillStyle = cor; g.fillRect(i * s, j * s, s, s); mancha(g, i * s + R() * s, j * s + R() * s, s * 0.6, `rgba(${R() < 0.5 ? '255,255,255' : '90,80,60'},${0.05 + R() * 0.08})`); }
      g.fillStyle = 'rgba(60,56,50,.85)'; for (let k = 0; k <= n; k++) { g.fillRect(k * s - 2, 0, 4, h); g.fillRect(0, k * s - 2, w, 4); }
      manchas(g, w, h, 16, 'rgba(70,58,40,.22)', 20, 80); grao(g, w, h, 10);
    })),
    // carpete (livraria/eletronicos): textura de fio + manchas
    carpete: (cor) => memo('car' + cor, () => tex(256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); grao(g, w, h, 46); manchas(g, w, h, 12, 'rgba(0,0,0,.25)', 10, 60); for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},.05)`; g.fillRect(R() * w, R() * h, 2, 2); } })),
    // marmore polido (a textura de alta qualidade entra por cima, com a mesma cor media)
    marmore: (cor) => memo('mar' + cor, () => tex(256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); manchas(g, w, h, 16, 'rgba(255,250,240,.07)', 20, 70); manchas(g, w, h, 14, 'rgba(0,0,0,.10)', 20, 70); for (let i = 0; i < 9; i++) { g.strokeStyle = `rgba(${R() < 0.5 ? '255,250,240' : '20,16,12'},.16)`; g.lineWidth = 1; g.beginPath(); let x = R() * w, y = 0; g.moveTo(x, y); for (let q = 0; q < 9; q++) { x += (R() - 0.5) * 50; y += h / 8; g.lineTo(x, y); } g.stroke(); } grao(g, w, h, 8); })),
    // reboco pintado com sujeira: escorrido de agua, mofo no rodape e marcas de mao (a textura cobre 3 m)
    parede: (cor) => memo('par' + cor, () => tex(512, 512, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h); manchas(g, w, h, 26, 'rgba(255,255,255,.05)', 30, 120); manchas(g, w, h, 30, 'rgba(40,36,28,.10)', 20, 110);
      escorridos(g, w, h, 14, 'rgba(60,50,30,.16)'); grao(g, w, h, 16);
    })),
    // forro de placas 60 cm (a textura cobre 2,4 m): furinhos e manchas de infiltracao (as placas que faltam: 14_paredes.js)
    forro: () => memo('forro', () => tex(512, 512, (g, w, h) => {
      const n = 4, s = w / n;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
        const v = 168 + (R() - 0.5) * 18, x = i * s, y = j * s; g.fillStyle = `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x, y, s, s);
        g.fillStyle = 'rgba(80,76,70,.28)'; for (let k = 0; k < 140; k++) g.fillRect(x + R() * s, y + R() * s, 1.6, 1.6);
        if (R() < 0.35) { mancha(g, x + R() * s, y + R() * s, s * (0.2 + R() * 0.35), 'rgba(140,100,40,.35)'); g.strokeStyle = 'rgba(110,70,20,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.28, 0, 7); g.stroke(); }
      }
      g.fillStyle = '#9c968c'; for (let k = 0; k <= n; k++) { g.fillRect(k * s - 2, 0, 4, h); g.fillRect(0, k * s - 2, w, 4); }
      grao(g, w, h, 10);
    })),
    // grade de enrolar (porta de aco das lojas): laminas horizontais, ferrugem escorrendo, pichacao
    grade: () => memo('grade', () => tex(256, 512, (g, w, h) => {
      const n = 22, a = h / n;
      for (let j = 0; j < n; j++) { const gr = g.createLinearGradient(0, j * a, 0, (j + 1) * a); gr.addColorStop(0, '#9a9a96'); gr.addColorStop(0.45, '#6c6c69'); gr.addColorStop(0.55, '#5a5a57'); gr.addColorStop(1, '#2a2a28'); g.fillStyle = gr; g.fillRect(0, j * a, w, a); }
      escorridos(g, w, h, 18, 'rgba(110,52,20,.35)'); manchas(g, w, h, 20, 'rgba(90,40,14,.25)', 6, 40); grao(g, w, h, 22);
    })),
    // grade de enrolar VAZADA (tubos deitados + elos em tijolinho; o resto e transparente: da para ver atraves)
    gradeVazada: () => memo('gradeVazada', () => {
      const t = tex(256, 256, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        const n = 16, a = h / n, esp = w / 8, el = Math.max(2, w / 64), tb = Math.max(2, a * 0.36); // (medidas proporcionais: a textura muda de tamanho com a qualidade)
        for (let j = 0; j < n; j++) {
          const y = j * a + a / 2, off = (j % 2) * esp / 2;
          for (let x = off; x < w + esp; x += esp) { const gl = g.createLinearGradient(x - el / 2, 0, x + el / 2, 0); gl.addColorStop(0, '#3e3e3a'); gl.addColorStop(0.5, '#aeaea8'); gl.addColorStop(1, '#34342f'); g.fillStyle = gl; g.fillRect(x - el / 2, y, el, a); }
          const gr = g.createLinearGradient(0, y - tb / 2, 0, y + tb / 2); gr.addColorStop(0, '#30302d'); gr.addColorStop(0.45, '#bcbcb5'); gr.addColorStop(1, '#2a2a27'); g.fillStyle = gr; g.fillRect(0, y - tb / 2, w, tb);
        }
        g.globalCompositeOperation = 'source-atop'; escorridos(g, w, h, 14, 'rgba(110,52,20,.5)'); manchas(g, w, h, 16, 'rgba(90,40,14,.4)', 5, 30); g.globalCompositeOperation = 'source-over';
      });
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3.2, 2.25); return t;
    }),
    // aco escovado (corrimao, molduras, escada rolante)
    aco: () => memo('aco', () => tex(256, 256, (g, w, h) => { g.fillStyle = '#8d9094'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = `rgba(${R() < 0.5 ? '255,255,255' : '0,0,0'},${R() * 0.07})`; g.fillRect(0, y, w, 1); } manchas(g, w, h, 10, 'rgba(30,30,30,.2)', 10, 60); })),
    // degrau da escada rolante: ranhuras de aluminio + faixa amarela nas bordas
    degrau: () => memo('degrau', () => tex(256, 128, (g, w, h) => {
      g.fillStyle = '#3c3e40'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = '#7b7f84'; g.fillRect(x, 0, 3, h); }
      g.fillStyle = '#d1a51c'; g.fillRect(0, 0, w, 10); g.fillRect(0, 0, 12, h); g.fillRect(w - 12, 0, 12, h); manchas(g, w, h, 10, 'rgba(10,10,10,.35)', 6, 30); grao(g, w, h, 16);
    })),
    // asfalto do estacionamento e da estrada (a textura cobre 6 m): rachaduras, remendos e mato nas trincas
    asfalto: () => memo('asf', () => tex(512, 512, (g, w, h) => {
      g.fillStyle = '#26272a'; g.fillRect(0, 0, w, h); grao(g, w, h, 40); manchas(g, w, h, 30, 'rgba(10,10,12,.35)', 20, 90); manchas(g, w, h, 10, 'rgba(70,70,74,.25)', 20, 70);
      for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(8,8,8,.75)'; g.lineWidth = 1 + R() * 2; g.beginPath(); let x = R() * w, y = R() * h; g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (R() - 0.5) * 60; y += (R() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
    })),
    // painel de fachada (cimento com juntas e manchas de chuva) — cobre 6 m
    fachada: () => memo('fach', () => tex(512, 512, (g, w, h) => {
      g.fillStyle = '#6d6a64'; g.fillRect(0, 0, w, h); manchas(g, w, h, 30, 'rgba(30,28,24,.2)', 30, 120); escorridos(g, w, h, 30, 'rgba(25,22,18,.3)');
      g.fillStyle = 'rgba(20,18,16,.7)'; for (let k = 0; k <= 3; k++) { g.fillRect(k * w / 3 - 2, 0, 4, h); g.fillRect(0, k * h / 3 - 2, w, 4); } grao(g, w, h, 18);
    })),
    // decalque de sujeira no chao (preto com transparencia)
    sujeira: () => memo('suj', () => { const t = tex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 26; i++) mancha(g, w / 2 + (R() - 0.5) * w * 0.5, h / 2 + (R() - 0.5) * h * 0.5, 14 + R() * 60, `rgba(14,10,6,${0.12 + R() * 0.2})`); }); return t; }),
    // poca de agua (reflete a lanterna: fica com pouca aspereza)
    poca: () => memo('poca', () => tex(256, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(8,10,12,.85)'; g.beginPath(); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI * 2, r = w * (0.3 + R() * 0.15); k ? g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r * 0.8) : g.moveTo(w / 2 + r, h / 2); } g.closePath(); g.fill(); })),
    // papeis no chao: folhetos, embalagens e copos amassados (atlas 4 x 4)
    papeis: () => memo('pap', () => tex(512, 512, (g, w, h) => {
      g.clearRect(0, 0, w, h); const s = w / 4, cores = ['#d8d2c0', '#e8e2cf', '#b03a2e', '#e0c03a', '#3a6ea8', '#f2efe6', '#7a5a3a', '#2a8a4a'];
      for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
        const x = i * s + s / 2, y = j * s + s / 2; g.save(); g.translate(x, y); g.rotate(R() * 6); g.fillStyle = cores[(i + j * 3) % cores.length];
        g.beginPath(); const n = 7, r = s * 0.32; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2, rr = r * (0.7 + R() * 0.3); k ? g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : g.moveTo(rr, 0); } g.closePath(); g.fill();
        g.fillStyle = 'rgba(0,0,0,.25)'; for (let k = 0; k < 6; k++) g.fillRect(-r * 0.6, -r * 0.5 + k * r * 0.18, r * (0.6 + R() * 0.6), 3); g.restore();
      }
    })),
    // cedulas (atlas 2 x 2): valores grandes e cores diferentes; ficam espalhadas pelo chao
    notas: () => memo('notas', () => tex(512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); const cores = [['#3f7a52', '100'], ['#6a5aa0', '50'], ['#b86a3a', '20'], ['#3a6a9a', '10']];
      cores.forEach(([c, v], k) => {
        const x = (k % 2) * w / 2, y = Math.floor(k / 2) * h / 2, bw = w / 2 - 8, bh = h / 2 - 8; g.fillStyle = c; g.fillRect(x + 4, y + 4, bw, bh);
        g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 3; g.strokeRect(x + 12, y + 12, bw - 16, bh - 16);
        g.fillStyle = 'rgba(255,255,255,.75)'; g.font = 'bold 44px Georgia, serif'; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText(v, x + 20, y + 18);
        g.font = '20px Georgia, serif'; g.fillText('REAIS', x + bw - 80, y + bh - 34);
        mancha(g, x + bw * 0.62, y + bh * 0.45, bh * 0.36, 'rgba(255,255,255,.28)'); grao(g, w, h, 0);
      });
    })),
    // lombadas de livros (atlas)
    livros: () => memo('livros', () => tex(512, 256, (g, w, h) => {
      let x = 0; while (x < w) { const lw = 8 + R() * 18, c = `hsl(${R() * 360},${25 + R() * 35}%,${18 + R() * 30}%)`; g.fillStyle = c; g.fillRect(x, 0, lw, h); g.fillStyle = 'rgba(255,230,180,.35)'; g.fillRect(x + 2, h * 0.15, lw - 4, 3); g.fillRect(x + 2, h * 0.8, lw - 4, 3); g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + lw - 2, 0, 2, h); x += lw; }
      manchas(g, w, h, 10, 'rgba(0,0,0,.3)', 20, 80); grao(g, w, h, 14);
    })),
    // caixas de produto coloridas (brinquedos, eletronicos, remedios)
    caixas: (k) => memo('cx' + k, () => tex(256, 256, (g, w, h) => {
      const s = w / 4; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const hue = k === 'remedio' ? (R() < 0.6 ? 0 : 200 + R() * 60) : R() * 360, sat = k === 'remedio' ? 10 + R() * 50 : 55 + R() * 35, lum = k === 'remedio' ? 70 + R() * 20 : 35 + R() * 25; g.fillStyle = `hsl(${hue},${sat}%,${lum}%)`; g.fillRect(i * s, j * s, s, s); g.fillStyle = `hsla(${(hue + 180) % 360},70%,${k === 'remedio' ? 40 : 75}%,.8)`; g.fillRect(i * s + s * 0.12, j * s + s * 0.15, s * 0.76, s * 0.18); g.fillStyle = 'rgba(255,255,255,.4)'; g.fillRect(i * s + s * 0.15, j * s + s * 0.5, s * 0.5, 4); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(i * s, j * s, 2, s); g.fillRect(i * s, j * s, s, 2); }
      grao(g, w, h, 12);
    })),
    // tela de TV desligada (preto com reflexo) e com chiado (quando a energia volta)
    tvChiado: () => memo('tvch', () => { const t = tex(128, 96, (g, w, h) => { const im = g.createImageData(w, h); for (let i = 0; i < im.data.length; i += 4) { const v = R() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }); t.magFilter = THREE.NearestFilter; return t; }),
    // pichacao vermelha nas grades e paredes: recados de quem passou por aqui
    picho: (txt) => memo('pic' + txt, () => tex(512, 256, (g, w, h) => {
      g.clearRect(0, 0, w, h); g.save(); g.translate(w / 2, h / 2); g.rotate((R() - 0.5) * 0.16);
      g.font = 'bold ' + Math.min(96, Math.floor(w * 1.5 / Math.max(5, txt.length))) + 'px "Special Elite", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = 'rgba(150,12,10,.92)'; g.fillText(txt, 0, 0);
      for (let i = 0; i < 26; i++) { const x = (R() - 0.5) * w * 0.8, l = 10 + R() * 50; g.fillRect(x, 10 + R() * 30, 2 + R() * 2, l); } // escorrido da tinta
      g.restore();
    })),
    // placa de saida (verde, acende sozinha: bateria de emergencia)
    saida: () => memo('saida', () => tex(256, 96, (g, w, h) => { g.fillStyle = '#0d5a2a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e8fff0'; g.font = 'bold 44px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SAÍDA', w * 0.58, h / 2 + 2); g.beginPath(); g.moveTo(30, h / 2); g.lineTo(60, h / 2 - 20); g.lineTo(60, h / 2 + 20); g.fill(); g.fillRect(56, h / 2 - 6, 26, 12); })),
    // letreiro de loja: nome em letras grandes sobre caixa escura (estilo varia por loja)
    placa: (nome, fundo, cor, fonte) => memo('pl' + nome + fundo + cor, () => tex(1024, 192, (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h); manchas(g, w, h, 12, 'rgba(0,0,0,.25)', 20, 120);
      g.fillStyle = cor; g.font = (fonte || 'bold 96px Georgia, serif'); g.textAlign = 'center'; g.textBaseline = 'middle';
      // letras faltando ou tortas (abandonado)
      const letras = nome.split(''), larg = letras.map(c => g.measureText(c).width), total = larg.reduce((a, b) => a + b, 0); let x = w / 2 - total / 2;
      letras.forEach((c, i) => { if (c !== ' ' && R() < 0.08) { x += larg[i]; return; } g.save(); g.translate(x + larg[i] / 2, h / 2 + 4); if (R() < 0.08) g.rotate((R() - 0.5) * 0.5); g.fillText(c, 0, 0); g.restore(); x += larg[i]; });
      escorridos(g, w, h, 10, 'rgba(20,16,10,.35)'); grao(g, w, h, 14);
    })),
    // cartaz de vitrine
    cartaz: (txt, sub, fundo, cor) => memo('ct' + txt + sub, () => tex(256, 320, (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 54px Impact, Arial, sans-serif'; String(txt).split('\n').forEach((l, i, a) => g.fillText(l, w / 2, h * 0.4 + (i - (a.length - 1) / 2) * 58));
      if (sub) { g.font = 'bold 26px Arial, sans-serif'; g.fillText(sub, w / 2, h * 0.82); }
      manchas(g, w, h, 8, 'rgba(60,40,10,.25)', 20, 80); escorridos(g, w, h, 6, 'rgba(40,30,10,.25)'); grao(g, w, h, 12);
    })),
    // mapa do shopping ("Voce esta aqui") — desenhado pela planta de verdade (ajuda a se achar)
    mapa: (planta) => memo('mapa', () => tex(512, 640, (g, w, h) => {
      g.fillStyle = '#e9e4d6'; g.fillRect(0, 0, w, h); g.fillStyle = '#20302a'; g.fillRect(0, 0, w, 70); g.fillStyle = '#f2efe4'; g.font = 'bold 30px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('SOLAR DAS ACÁCIAS', w / 2, 34); g.font = '18px Arial, sans-serif'; g.fillText('Piso Térreo', w / 2, 58);
      const ox = 30, oy = 90, ew = w - 60, eh = h - 130, sx = ew / 52, sz = eh / 62, X = x => ox + (x + 26) * sx, Z = z => oy + (z + 31) * sz;
      g.fillStyle = '#cfc8b4'; g.fillRect(X(-26), Z(-31), 52 * sx, 62 * sz);
      for (const r of planta) { g.fillStyle = r.cor; g.fillRect(X(r.x0) + 1, Z(r.z0) + 1, (r.x1 - r.x0) * sx - 2, (r.z1 - r.z0) * sz - 2); if (r.rotulo) { g.fillStyle = '#1a1a1a'; g.font = 'bold 12px Arial, sans-serif'; const linhas = r.rotulo.split('\n'); linhas.forEach((l, i) => g.fillText(l, X((r.x0 + r.x1) / 2), Z((r.z0 + r.z1) / 2) + (i - (linhas.length - 1) / 2) * 14 + 4)); } }
      g.fillStyle = '#c0281e'; g.beginPath(); g.arc(X(0), Z(16), 9, 0, 7); g.fill(); g.font = 'bold 14px Arial, sans-serif'; g.fillText('VOCÊ ESTÁ AQUI', X(0), Z(16) + 24);
      manchas(g, w, h, 14, 'rgba(90,70,30,.2)', 20, 90); riscos(g, w, h, 30, 'rgba(40,30,20,.25)', 10, 50); grao(g, w, h, 10);
    })),
    // plaquinhas das portas: 2 colunas x 10 linhas (nome grande + 'somente funcionarios')
    plaquinhas: (nomes) => memo('plaquinhas', () => tex(1024, 1024, (g, w, h) => {
      const cw = w / 2, ch = h / 10; nomes.forEach((n, k) => {
        const x = (k % 2) * cw, y = Math.floor(k / 2) * ch, alerta = /^SA/.test(n); g.fillStyle = alerta ? '#1f6a3a' : '#c9c4b4'; g.fillRect(x, y, cw, ch); g.strokeStyle = alerta ? '#e8efe6' : '#22262a'; g.lineWidth = w / 256; g.strokeRect(x + w / 128, y + w / 128, cw - w / 64, ch - w / 64);
        g.fillStyle = alerta ? '#e8efe6' : '#1c2024'; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = Math.round(ch * 0.44); do { g.font = `bold ${f}px Arial, sans-serif`; f--; } while (g.measureText(n).width > cw * 0.88 && f > 8); g.fillText(n, x + cw / 2, y + ch * (alerta ? 0.52 : 0.40));
        if (!alerta) { g.fillStyle = '#8a1c14'; g.font = `bold ${Math.round(ch * 0.19)}px Arial, sans-serif`; g.fillText('SOMENTE FUNCIONÁRIOS', x + cw / 2, y + ch * 0.76); }
      });
      manchas(g, w, h, 40, 'rgba(70,50,20,.22)', w / 60, w / 14); riscos(g, w, h, 60, 'rgba(30,24,16,.3)', 8, 50); grao(g, w, h, 10);
    })),
    // ceu noturno da claraboia (azul escuro com nuvens e a lua)
    ceu: () => memo('ceu', () => tex(512, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0c1424'); gr.addColorStop(1, '#05080e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); manchas(g, w, h, 20, 'rgba(70,84,110,.18)', 30, 120); mancha(g, w * 0.7, h * 0.3, 60, 'rgba(210,220,240,.55)'); mancha(g, w * 0.7, h * 0.3, 20, 'rgba(240,245,255,.9)'); for (let i = 0; i < 80; i++) { g.fillStyle = `rgba(255,255,255,${R() * 0.6})`; g.fillRect(R() * w, R() * h, 1.5, 1.5); } }))
  };

  // nome da textura de alta qualidade (assets/tex) que substitui cada uma quando os arquivos extras carregam; fica com a mesma cor media
  [['laminado', 'tabuas'], ['ceramica', 'azulejo'], ['parede', 'gesso'], ['carpete', 'tecido'], ['marmore', 'marmore']].forEach(([k, n]) => { const f = TX[k]; TX[k] = cor => { const t = f(cor); t.userData = t.userData || {}; t.userData.hd = n; t.userData.escuro = true; return t; }; });

  // ---------- LOTE: geometria parada vai para cá; no fim vira uma malha por material (por pedaco do mapa e por andar) ----------
  // Toda geometria chega ja na posicao do mundo. UV em metros alinhado ao mundo: paredes vizinhas continuam a textura sem emenda.
  T2.uvMundo = function (geo, tile, gira) {
    const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, t = tile || 1;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
      if (ny > 0.6) uv.setXY(i, x / t, -z / t); else if (nx > 0.6) uv.setXY(i, (n.getX(i) > 0 ? -z : z) / t, y / t); else uv.setXY(i, (n.getZ(i) > 0 ? x : -x) / t, y / t);
      if (gira) { const u = uv.getX(i), v = uv.getY(i); uv.setXY(i, v, u); }
    }
    uv.needsUpdate = true; return geo;
  };
  T2.lote = function () {
    const porMat = new Map();
    function add(geo, mat, o) {
      o = o || {};
      let g = geo.index ? geo.toNonIndexed() : geo; if (g !== geo) geo.dispose();
      if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
      if (o.tile) T2.uvMundo(g, o.tile, o.gira);
      let lst = porMat.get(mat); if (!lst) porMat.set(mat, lst = { geos: [], sombra: false }); lst.geos.push(g); if (o.sombra) lst.sombra = true;
      return g;
    }
    // junta tudo: um pedaco por material em cada "quadra" (tam x tam metros) e em cada andar, ou em cada regiao(caixa) quando ela vem
    function fechar(grupo, tamQ, alturaAndar, regiao) {
      const out = [];
      for (const [mat, { geos, sombra }] of porMat) {
        const pedacos = new Map();
        for (const g of geos) {
          g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), andar = Math.max(-1, Math.floor((c.y + 0.6) / alturaAndar)), q = andar >= 2 ? tamQ * 3 : tamQ; // la em cima ninguem anda: pedacos maiores (menos desenhos)
          const k = regiao ? '0|0|' + andar + '|' + regiao(g.boundingBox) : Math.floor(c.x / q) + '|' + Math.floor(c.z / q) + '|' + andar;
          if (!pedacos.has(k)) pedacos.set(k, []); pedacos.get(k).push(g);
        }
        for (const [k, lista] of pedacos) {
          let n = 0; lista.forEach(g => n += g.attributes.position.count);
          const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let a3 = 0, a2 = 0;
          for (const g of lista) { const c = g.attributes.position.count; pos.set(g.attributes.position.array, a3); nor.set(g.attributes.normal.array, a3); uv.set(g.attributes.uv.array, a2); a3 += c * 3; a2 += c * 2; g.dispose(); }
          const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); bg.computeBoundingSphere(); bg.computeBoundingBox();
          const me = new THREE.Mesh(bg, mat); me.castShadow = sombra; me.receiveShadow = !mat.transparent; me.userData.fundido = true; me.userData.andar = +k.split('|')[2]; if (regiao) me.userData.regiao = k.split('|')[3]; me.matrixAutoUpdate = false; me.updateMatrix(); grupo.add(me); out.push(me);
        }
      }
      porMat.clear(); return out;
    }
    return { add, fechar, get n() { let n = 0; porMat.forEach(v => n += v.geos.length); return n; } };
  };
  // pecas de geometria ja posicionadas (y = base, nao o centro)
  T2.geo = {
    caixa(w, h, d, x, y, z, ry) { const g = new THREE.BoxGeometry(w, h, d); if (ry) g.rotateY(ry); g.translate(x, y + h / 2, z); return g; },
    cil(r0, r1, h, x, y, z, seg, aberto) { const g = new THREE.CylinderGeometry(r0, r1, h, seg || 12, 1, !!aberto); g.translate(x, y + h / 2, z); return g; },
    // plano horizontal (chao virado para cima; teto: para baixo)
    chao(x0, z0, x1, z1, y, teto) { const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0); g.rotateX(teto ? Math.PI / 2 : -Math.PI / 2); g.translate((x0 + x1) / 2, y, (z0 + z1) / 2); return g; },
    // plano vertical virado para a direcao (nx, nz)
    painel(w, h, x, y, z, nx, nz) { const g = new THREE.PlaneGeometry(w, h); g.rotateY(Math.atan2(nx, nz)); g.translate(x, y + h / 2, z); return g; }
  };
})();
