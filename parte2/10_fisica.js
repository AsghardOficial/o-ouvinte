// parte2/fisica.js — chao, rampas (escadas) e paredes da Parte 2. Tudo em caixas alinhadas aos eixos:
// simples, leve e previsivel. O jogador e os atores usam a mesma funcao de altura do chao.
(function (P) {
  const F = P.fis = { pisos: [], rampas: [], paredes: [], terreno: () => 0 };
  const PASSO = 0.5; // degrau maximo que se sobe sem pular
  // piso horizontal no retangulo (x0,z0)-(x1,z1) na altura y
  F.piso = (x0, z0, x1, z1, y, tag) => { const p = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), y, tag }; F.pisos.push(p); return p; };
  // rampa (escada): a altura vai de ya (no inicio) a yb (no fim) ao longo do eixo; 'de' e 'ate' sao as coordenadas no eixo
  F.rampa = (eixo, de, ate, l0, l1, ya, yb, tag) => {
    const r = { eixo, de, ate, l0: Math.min(l0, l1), l1: Math.max(l0, l1), ya, yb, tag };
    F.rampas.push(r);
    // paredes invisiveis por baixo da rampa (nao da para entrar embaixo da escada)
    const n = Math.ceil(Math.abs(ate - de) / 0.4), base = Math.min(ya, yb);
    for (let i = 0; i < n; i++) {
      const a = de + (ate - de) * i / n, b = de + (ate - de) * (i + 1) / n, hMin = Math.min(alturaRampa(r, a), alturaRampa(r, b)) - 0.04;
      if (hMin - base < 0.55) continue;
      if (eixo === 'z') F.parede(r.l0, base - 3, Math.min(a, b), r.l1, hMin, Math.max(a, b), 'sob');
      else F.parede(Math.min(a, b), base - 3, r.l0, Math.max(a, b), hMin, r.l1, 'sob');
    }
    return r;
  };
  function alturaRampa(r, c) { const t = (c - r.de) / (r.ate - r.de); return r.ya + (r.yb - r.ya) * P.clamp(t, 0, 1); }
  F.parede = (x0, y0, z0, x1, y1, z1, tag) => { const w = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), y0: Math.min(y0, y1), y1: Math.max(y0, y1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), tag, ativo: true }; F.paredes.push(w); return w; };

  // altura do chao embaixo de (x,z) para quem esta com os pes em yRef
  F.altura = (x, z, yRef) => {
    let melhor = -Infinity;
    const lim = yRef + PASSO;
    for (const p of F.pisos) if (x >= p.x0 && x <= p.x1 && z >= p.z0 && z <= p.z1 && p.y <= lim && p.y > melhor) melhor = p.y;
    for (const r of F.rampas) {
      const c = r.eixo === 'z' ? z : x, l = r.eixo === 'z' ? x : z;
      if (l < r.l0 || l > r.l1 || c < Math.min(r.de, r.ate) - 0.05 || c > Math.max(r.de, r.ate) + 0.05) continue;
      const h = alturaRampa(r, c); if (h <= lim && h > melhor) melhor = h;
    }
    const t = F.terreno(x, z); if (t <= lim + 0.3 && t > melhor) melhor = t;
    return melhor === -Infinity ? F.terreno(x, z) : melhor;
  };
  // empurra o circulo (pos.x, pos.z, raio) para fora das paredes que cruzam a altura do corpo
  F.colidir = (pos, raio, pes, alturaCorpo) => {
    const a0 = pes + 0.35, a1 = pes + (alturaCorpo || 1.75);
    for (let it = 0; it < 2; it++) for (const w of F.paredes) {
      if (!w.ativo || w.y1 < a0 || w.y0 > a1) continue;
      if (pos.x < w.x0 - raio || pos.x > w.x1 + raio || pos.z < w.z0 - raio || pos.z > w.z1 + raio) continue;
      const cx = P.clamp(pos.x, w.x0, w.x1), cz = P.clamp(pos.z, w.z0, w.z1);
      let dx = pos.x - cx, dz = pos.z - cz; const d2 = dx * dx + dz * dz;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); if (d < raio) { pos.x += dx / d * (raio - d); pos.z += dz / d * (raio - d); } }
      else { // centro dentro da caixa: sai pelo lado mais perto
        const e = [pos.x - w.x0, w.x1 - pos.x, pos.z - w.z0, w.z1 - pos.z], m = Math.min(...e), k = e.indexOf(m);
        if (k === 0) pos.x = w.x0 - raio; else if (k === 1) pos.x = w.x1 + raio; else if (k === 2) pos.z = w.z0 - raio; else pos.z = w.z1 + raio;
      }
    }
  };
  // ha teto logo acima? (para nao atravessar a laje subindo escada)
  F.livre = (x, z, y0, y1) => { for (const w of F.paredes) if (w.ativo && x >= w.x0 && x <= w.x1 && z >= w.z0 && z <= w.z1 && w.y1 > y0 && w.y0 < y1) return false; return true; };
})(J.p2);
