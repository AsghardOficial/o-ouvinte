// carro_modelo.js — o carro velho do quintal (modelo em tools/carro, malha em 25_carro_dados.js): lataria com ferrugem, barro e
// gotas de chuva, vidros sujos, cabine completa, portas, porta-luvas, volante e radio que mexem. Usado no quintal e no shopping.
// Eixos do carro: +z frente, +x lado do motorista, y = 0 no chao.
J.carro = (() => {
  const V = (x, y, z) => new THREE.Vector3(x, y, z), lim = (x, a, c) => Math.max(a, Math.min(c, x)), pronto = m => { m.userData.lin = m.userData.corLin = m.userData.hdFeito = m.userData.semRelevo = true; m.userData.relevoAuto = false; return m; };
  const leve = () => J.cfg.d.qualidade === 'baixa' || (J.mobile && !J.celForte);

  // ---------- leitura: descomprime (deflate) e monta as geometrias ----------
  function inflar(src, tam) {
    const out = new Uint8Array(tam); let op = 0, ip = 0, bb = 0, bn = 0;
    const bits = n => { while (bn < n) { bb |= src[ip++] << bn; bn += 8; } const v = bb & ((1 << n) - 1); bb >>>= n; bn -= n; return v; };
    const tab = L => { const c = new Uint16Array(16), o = new Uint16Array(17), s = new Uint16Array(L.length); for (let i = 0; i < L.length; i++) c[L[i]]++; c[0] = 0; for (let i = 1; i < 16; i++) o[i + 1] = o[i] + c[i]; for (let i = 0; i < L.length; i++) if (L[i]) s[o[L[i]]++] = i; return { c, s }; };
    const sim = h => { let co = 0, pr = 0, ix = 0; for (let l = 1; l < 16; l++) { if (!bn) { bb = src[ip++]; bn = 8; } co |= bb & 1; bb >>>= 1; bn--; const k = h.c[l]; if (co - k < pr) return h.s[ix + co - pr]; ix += k; pr = (pr + k) << 1; co <<= 1; } throw new Error('carro: dados'); };
    const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258], LE = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0], DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577], ORD = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
    let fim = 0; while (!fim) {
      fim = bits(1); const tipo = bits(2); let hl, hd;
      if (!tipo) { bn = 0; bb = 0; const n = src[ip] | src[ip + 1] << 8; ip += 4; out.set(src.subarray(ip, ip + n), op); ip += n; op += n; continue; }
      if (tipo === 1) { const L = new Uint8Array(288); L.fill(8, 0, 144); L.fill(9, 144, 256); L.fill(7, 256, 280); L.fill(8, 280); hl = tab(L); hd = tab(new Uint8Array(30).fill(5)); }
      else { const nl = bits(5) + 257, nd = bits(5) + 1, nc = bits(4) + 4, C = new Uint8Array(19); for (let i = 0; i < nc; i++) C[ORD[i]] = bits(3); const hc = tab(C), L = new Uint8Array(nl + nd); let i = 0; while (i < nl + nd) { const s = sim(hc); if (s < 16) L[i++] = s; else { let v = 0, r; if (s === 16) { v = L[i - 1]; r = 3 + bits(2); } else r = s === 17 ? 3 + bits(3) : 11 + bits(7); while (r--) L[i++] = v; } } hl = tab(L.subarray(0, nl)); hd = tab(L.subarray(nl)); }
      for (;;) { const s = sim(hl); if (s < 256) out[op++] = s; else if (s === 256) break; else { const n = LB[s - 257] + bits(LE[s - 257]), d = sim(hd), dist = DB[d] + bits(d < 4 ? 0 : (d >> 1) - 1); for (let k = 0; k < n; k++, op++) out[op] = out[op - dist]; } }
    }
    return out;
  }
  J.inflar = inflar; // (os moveis da casa tambem usam)
  let malhas = null, info = null;
  function ler() {
    if (malhas) return malhas; const [tam, b64] = J.CARRO_DADOS, bin = atob(b64), src = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) src[i] = bin.charCodeAt(i); const D = inflar(src, tam);
    const nh = D[0] | D[1] << 8 | D[2] << 16, h = JSON.parse(new TextDecoder().decode(D.subarray(4, 4 + nh))); info = h; let o = 4 + nh; malhas = {};
    const plano = (n, by, sinal) => { const r = new Int32Array(n); for (let b = 0; b < by; b++) { for (let i = 0; i < n; i++) r[i] |= D[o + i] << (8 * b); o += n; } let a = 0; for (let i = 0; i < n; i++) { if (by === 1) a = (a + r[i]) & 255; else { const z = r[i]; a += z & 1 ? -((z + 1) >> 1) : z >> 1; if (by === 2) a = a << 16 >> 16; } r[i] = a; } return r; }; // (zigue-zague: impar = negativo)
    for (const p of h.p) {
      const n = p.v, X = [0, 1, 2].map(() => plano(n, 2)), O = [0, 1].map(() => plano(n, 1)), A = plano(n, 1), Mt = /vidro|rot|mostrador|dial|farol/.test(p.c) ? null : plano(n, 1), U = p.u ? [0, 1].map(() => plano(n, 3)) : null, nf = p.f * 3, I = new Uint16Array(nf * (p.p ? 2 : 1));
      { let alto = 0; for (let i = 0; i < nf; i++) { const v = alto - (D[o + i] | D[o + nf + i] << 8); I[i] = v; if (v >= alto) alto = v + 1; } o += nf * 2; }
      const nt = n * (p.p ? 2 : 1), pos = new Int16Array(nt * 4), nor = new Int8Array(nt * 4), dado = new Uint8Array(nt * 4), cor = p.c === 'tinta' ? null : new Uint8Array(nt * 4), uv = U ? new Float32Array(nt * 2) : null;
      for (let i = 0; i < n; i++) {
        pos[i * 4] = X[0][i]; pos[i * 4 + 1] = X[1][i]; pos[i * 4 + 2] = X[2][i]; let ox = (O[0][i] << 24 >> 24) / 127, oy = (O[1][i] << 24 >> 24) / 127, oz = 1 - Math.abs(ox) - Math.abs(oy); if (oz < 0) { const a = ox; ox = (1 - Math.abs(oy)) * (a >= 0 ? 1 : -1); oy = (1 - Math.abs(a)) * (oy >= 0 ? 1 : -1); } const l = 127 / Math.hypot(ox, oy, oz); nor[i * 4] = ox * l; nor[i * 4 + 1] = oy * l; nor[i * 4 + 2] = oz * l;
        const m = Mt ? Mt[i] : 0, k = i * 4; dado[k + 3] = A[i]; if (p.c === 'tinta') dado[k] = m; else if (Mt) { const q = MAT[h.m[m]] || MAT.preto; cor[k] = q[0] >> 16; cor[k + 1] = q[0] >> 8 & 255; cor[k + 2] = q[0] & 255; dado[k] = q[1] * 255; dado[k + 1] = q[2] * 255; dado[k + 2] = (q[3] || 0) * 32; }
        if (uv) { uv[i * 2] = U[0][i] / 65535; uv[i * 2 + 1] = U[1][i] / 65535; }
      }
      if (p.p) { for (let i = 0; i < n; i++) { const a = i * 4, b = (i + n) * 4; pos[b] = -pos[a]; pos[b + 1] = pos[a + 1]; pos[b + 2] = pos[a + 2]; nor[b] = -nor[a]; nor[b + 1] = nor[a + 1]; nor[b + 2] = nor[a + 2]; for (let k = 0; k < 4; k++) { dado[b + k] = dado[a + k]; if (cor) cor[b + k] = cor[a + k]; } if (uv) { uv[(i + n) * 2] = uv[i * 2]; uv[(i + n) * 2 + 1] = uv[i * 2 + 1]; } } for (let i = 0; i < nf; i += 3) { I[nf + i] = I[i] + n; I[nf + i + 1] = I[i + 2] + n; I[nf + i + 2] = I[i + 1] + n; } }
      const g = new THREE.BufferGeometry(), F = new Float32Array(nt * 3), e = h.e / 32767; for (let i = 0; i < nt; i++) { F[i * 3] = pos[i * 4] * e; F[i * 3 + 1] = pos[i * 4 + 1] * e; F[i * 3 + 2] = pos[i * 4 + 2] * e; }
      g.setAttribute('position', new THREE.BufferAttribute(F, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true)); g.setAttribute('aMat', new THREE.BufferAttribute(dado, 4, true)); if (cor) g.setAttribute('aCor', new THREE.BufferAttribute(cor, 4, true)); if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.computeBoundingBox();
      (malhas[p.g] = malhas[p.g] || []).push({ c: p.c, g });
    }
    return malhas;
  }

  // ---------- cor, aspereza, metal e relevo (1 couro, 2 tecido, 3 carpete) de cada material ----------
  const MAT = {
    plastico: [0x26231f, 0.52, 0, 1], preto: [0x0b0b0b, 0.8, 0], cromo: [0xa9acae, 0.26, 1], refletor: [0xd8dadb, 0.12, 1], bulbo: [0xf0e6c8, 0.3, 0], borracha: [0x161514, 0.82, 0], chassi: [0x1d1b19, 0.85, 0.2], vinil: [0x5b4433, 0.50, 0, 1], vinilPreto: [0x24201d, 0.50, 0, 1], autofalante: [0x1a1917, 0.8, 0.2, 2], espelho: [0xe6e8ea, 0.03, 1], couro: [0x1f1c1a, 0.60, 0, 1], painel: [0x2c2723, 0.56, 0, 1], madeira: [0x55341e, 0.30, 0], papelao: [0x4a3a28, 0.95, 0, 2], volante: [0x181615, 0.40, 0, 1], carpete: [0x3a2c22, 1, 0, 3], forro: [0x9c927e, 0.95, 0, 2], cheirinho: [0x1a3422, 0.85, 0], tecido: [0x7a6c54, 0.95, 0, 4], pneu: [0x1c1b1a, 0.88, 0], roda: [0x9a9a98, 0.45, 0.8],
    lampVerm: [0x8c1410, 0.18, 0], lampAmbar: [0xb8560c, 0.18, 0], lampRe: [0xc8c4b8, 0.20, 0], agulha: [0xe04a14, 0.4, 0], capAzul: [0x1f3570, 0.4, 0], capPreto: [0x151515, 0.4, 0], bobina: [0x9a8a20, 0.5, 0], resistor: [0xb48a5a, 0.5, 0], fioVerm: [0xa01c14, 0.45, 0], fioAmar: [0xc8a020, 0.45, 0], batV: [0x3a3028, 0.55, 0.4], batN: [0x20242c, 0.35, 0.5], zinabre: [0xb8d0c2, 1, 0, 3], papel: [0xcfc4a4, 0.95, 0], fitaK7: [0x2a2a2c, 0.35, 0], caboVerm: [0xa31c12, 0.25, 0], moeda: [0xb09a60, 0.35, 1]
  };

  // ---------- texturas pintadas ----------
  const T = {}, R = s => { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function campo(n, oitavas, sem) { // ruido suave que se repete nas bordas
    const f = new Float32Array(n * n), r = R(sem); let tot = 0; for (const [q, w] of oitavas) { const L = new Float32Array(q * q); for (let i = 0; i < q * q; i++) L[i] = r(); tot += w; for (let y = 0; y < n; y++) { const fy = y / n * q, y0 = fy | 0, y1 = (y0 + 1) % q; let v = fy - y0; v = v * v * (3 - 2 * v); for (let x = 0; x < n; x++) { const fx = x / n * q, x0 = fx | 0, x1 = (x0 + 1) % q; let u = fx - x0; u = u * u * (3 - 2 * u); f[y * n + x] += w * ((L[y0 * q + x0] * (1 - u) + L[y0 * q + x1] * u) * (1 - v) + (L[y1 * q + x0] * (1 - u) + L[y1 * q + x1] * u) * v); } } } for (let i = 0; i < f.length; i++) f[i] /= tot; return f;
  }
  function dados(n, fn) { const a = new Uint8Array(n * n * 4); for (let i = 0; i < n * n; i++) { const c = fn(i % n, (i / n) | 0, i); a[i * 4] = lim(c[0], 0, 1) * 255; a[i * 4 + 1] = lim(c[1], 0, 1) * 255; a[i * 4 + 2] = lim(c[2], 0, 1) * 255; a[i * 4 + 3] = 255; } const t = new THREE.DataTexture(a, n, n, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = J.aniso || 4; t.needsUpdate = true; return t; }
  // R: manchas grandes; G: manchas medias; B: riscos em pe (escorridos)
  T.ruido = () => T._r || (T._r = (() => { const n = 256, a = campo(n, [[4, 1], [8, 0.6], [16, 0.35], [32, 0.18]], 11), b = campo(n, [[12, 1], [24, 0.7], [48, 0.45], [96, 0.3]], 23), c = campo(n, [[64, 1], [128, 0.6]], 37), es = v => (v - 0.5) * 2.0 + 0.5; return dados(n, (x, y, i) => [es(a[i]), es(b[i]), es(c[i])]); })());
  // alturas: R couro (poros e rugas), G trama do tecido, B felpa do carpete
  T.grao = () => T._g || (T._g = (() => {
    const n = 256, r = R(5), N = 170, P = []; for (let i = 0; i < N; i++) P.push([r() * n, r() * n]); const cel = new Float32Array(n * n), cg = 16, gr = Array.from({ length: cg * cg }, () => []); P.forEach(p => gr[((p[1] / n * cg) | 0) * cg + ((p[0] / n * cg) | 0)].push(p));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let d1 = 1e9, d2 = 1e9; const cx = (x / n * cg) | 0, cy = (y / n * cg) | 0; for (let j = -2; j <= 2; j++) for (let k = -2; k <= 2; k++) for (const p of gr[((cy + j + cg) % cg) * cg + (cx + k + cg) % cg]) { let dx = Math.abs(p[0] - x), dy = Math.abs(p[1] - y); if (dx > n / 2) dx = n - dx; if (dy > n / 2) dy = n - dy; const d = dx * dx + dy * dy; if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } cel[y * n + x] = lim((Math.sqrt(d2) - Math.sqrt(d1)) / 9, 0, 1); }
    const f = campo(n, [[64, 1], [128, 1]], 61); return dados(n, (x, y, i) => { const a = x / n * 16 * Math.PI * 2, b = y / n * 16 * Math.PI * 2, tr = ((x * 16 / n | 0) + (y * 16 / n | 0)) % 2 ? Math.abs(Math.sin(a / 2)) : Math.abs(Math.sin(b / 2)); return [Math.pow(cel[i], 0.6) * 0.9 + f[i] * 0.1, tr * 0.8 + f[i] * 0.2, f[i] * 1.6 - 0.3]; });
  })());
  // gotas de chuva paradas: altura (R) e mascara (G)
  T.gotas = () => T._go || (T._go = (() => { const n = 256, h = new Float32Array(n * n), r = R(91); for (let i = 0; i < 420; i++) { const x = r() * n, y = r() * n, a = 1.2 + Math.pow(r(), 3) * 5.5, e = 1 + r() * 0.35, m = Math.ceil(a * e) + 1; for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) { const d = Math.hypot(k / a, j / (a * e)); if (d < 1) { const q = ((y + j + n) % n | 0) * n + ((x + k + n) % n | 0), v = Math.sqrt(1 - d * d) * Math.min(1, a / 4); if (v > h[q]) h[q] = v; } } } return dados(n, (x, y, i) => [h[i], h[i] > 0.02 ? 1 : 0, 0]); })());
  // vidro temperado trincado: R linhas brilhantes, G brilho de cada caquinho
  T.trinca = () => T._t || (T._t = (() => {
    const n = 512, r = R(77), P = []; for (let k = 0; k < 900; k++) { const d = Math.pow(r(), 1.55) * n * 0.72, a = r() * 6.283; P.push([n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, r()]); }
    const cg = 32, gr = Array.from({ length: cg * cg }, () => []); P.forEach(p => { const a = (p[0] / n * cg) | 0, b = (p[1] / n * cg) | 0; if (a >= 0 && b >= 0 && a < cg && b < cg) gr[b * cg + a].push(p); });
    return dados(n, (x, y) => { let d1 = 1e9, d2 = 1e9, v = 0; const cx = (x / n * cg) | 0, cy = (y / n * cg) | 0; for (let R0 = 1; R0 < 9; R0 += 3) { for (let j = -R0; j <= R0; j++) for (let k = -R0; k <= R0; k++) { const a = cx + k, b = cy + j; if (a < 0 || b < 0 || a >= cg || b >= cg) continue; if (R0 > 1 && Math.max(Math.abs(j), Math.abs(k)) <= R0 - 3) continue; for (const p of gr[b * cg + a]) { const d = (p[0] - x) * (p[0] - x) + (p[1] - y) * (p[1] - y); if (d < d1) { d2 = d1; d1 = d; v = p[2]; } else if (d < d2) d2 = d; } } if (d2 < 1e8 && Math.sqrt(d2) < R0 * n / cg) break; } const e = Math.sqrt(d2) - Math.sqrt(d1); return [Math.exp(-e * e / 1.6), v, 0]; });
  })());
  // folha de rotulos: placa, emblemas, papeis do porta-luvas, baterias (mesmas posicoes do tools/carro/miudos.py)
  T.rotulos = () => T._ro || (T._ro = J.textura(1024, 1024, (g, W, H) => {
    const r = R(3), cx = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, tx = (s, x, y, f, c, al) => { g.font = f; g.fillStyle = c; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }, suja = (x, y, w, h, n, c) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + r() * h, q = 4 + r() * r() * w * 0.3, gr = g.createRadialGradient(a, b, 0, a, b, q); gr.addColorStop(0, c); gr.addColorStop(1, c.replace(/[\d.]+\)$/, '0)')); g.fillStyle = gr; g.fillRect(a - q, b - q, q * 2, q * 2); } g.restore(); };
    g.clearRect(0, 0, W, H);
    // placa amarela antiga
    cx(0, 0, 400, 130, '#c79a22'); g.strokeStyle = '#1c1608'; g.lineWidth = 5; g.strokeRect(6, 6, 388, 118); tx('MR·4791', 200, 74, 'bold 92px "Arial Narrow",Arial,sans-serif', '#17130a'); [[24, 24], [376, 24], [24, 106], [376, 106]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#5a4a28'; g.fill(); }); suja(0, 0, 400, 130, 26, 'rgba(70,40,12,.42)'); suja(0, 90, 400, 40, 14, 'rgba(40,28,14,.6)');
    // emblema e letreiro
    cx(400, 0, 160, 64, '#7a1410'); g.strokeStyle = '#d8c890'; g.lineWidth = 3; g.strokeRect(405, 5, 150, 54); g.strokeStyle = '#e8dcae'; g.lineWidth = 4; g.beginPath(); g.moveTo(416, 48); g.lineTo(438, 20); g.lineTo(450, 34); g.lineTo(464, 14); g.lineTo(484, 48); g.stroke(); tx('S', 522, 34, 'bold italic 46px Georgia,serif', '#efe2b4');
    g.save(); g.shadowColor = 'rgba(0,0,0,1)'; g.shadowBlur = 0; g.lineJoin = 'round'; g.font = 'italic bold 52px "Brush Script MT","Snell Roundhand",Georgia,serif'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.strokeStyle = '#8c8e90'; g.lineWidth = 5; g.strokeText('Serrana Luxo', 580, 34); g.fillStyle = '#e4e6e8'; g.fillText('Serrana Luxo', 580, 34); g.restore();
    // manual
    cx(0, 140, 300, 420, '#17445a'); cx(0, 140, 300, 96, '#d9cda6'); tx('SERRANA', 150, 178, 'bold 48px Georgia,serif', '#7a1410'); tx('Luxo 2.5', 150, 216, 'italic 24px Georgia,serif', '#3a2c18'); g.strokeStyle = '#d9cda6'; g.lineWidth = 5; g.beginPath(); g.moveTo(36, 420); g.lineTo(46, 384); g.lineTo(96, 376); g.lineTo(128, 344); g.lineTo(196, 344); g.lineTo(232, 380); g.lineTo(264, 388); g.lineTo(266, 420); g.closePath(); g.stroke(); [88, 216].forEach(x => { g.beginPath(); g.arc(x, 420, 22, 0, 7); g.fillStyle = '#17445a'; g.fill(); g.stroke(); }); tx('MANUAL DO', 150, 486, 'bold 28px Arial,sans-serif', '#d9cda6'); tx('PROPRIETÁRIO', 150, 518, 'bold 28px Arial,sans-serif', '#d9cda6'); suja(0, 140, 300, 420, 22, 'rgba(60,44,20,.35)'); g.strokeStyle = 'rgba(230,220,190,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 330); g.lineTo(300, 316); g.moveTo(222, 140); g.lineTo(240, 560); g.stroke();
    // mapa dobrado
    cx(310, 140, 250, 420, '#c9c096'); g.save(); g.beginPath(); g.rect(310, 140, 250, 420); g.clip(); for (let k = 0; k < 9; k++) { g.fillStyle = 'rgba(110,140,80,.35)'; g.beginPath(); g.ellipse(310 + r() * 250, 140 + r() * 420, 20 + r() * 60, 14 + r() * 40, r() * 3, 0, 7); g.fill(); } g.strokeStyle = '#8a2a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(310, 250); g.bezierCurveTo(400, 220, 420, 380, 560, 350); g.stroke(); g.strokeStyle = '#5a5a48'; g.lineWidth = 2; for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(310 + r() * 250, 140 + r() * 420); g.bezierCurveTo(310 + r() * 250, 140 + r() * 420, 310 + r() * 250, 140 + r() * 420, 310 + r() * 250, 140 + r() * 420); g.stroke(); } g.strokeStyle = '#2f5f8a'; g.lineWidth = 4; g.beginPath(); g.moveTo(350, 140); g.bezierCurveTo(330, 300, 480, 380, 430, 560); g.stroke(); tx('MORRO DA ESCUTA', 445, 300, 'bold 17px Arial,sans-serif', '#2a2414'); g.beginPath(); g.arc(452, 330, 17, 0, 7); g.strokeStyle = '#a01810'; g.lineWidth = 4; g.stroke(); g.restore(); [280, 420].forEach(y => { cx(310, y, 250, 2, 'rgba(60,50,30,.6)'); }); cx(434, 140, 2, 420, 'rgba(60,50,30,.6)'); suja(310, 140, 250, 420, 16, 'rgba(90,66,30,.35)');
    // fitas cassete
    [[140, '#c7b98e', 'GRAVAÇÃO 3 — NÃO APAGAR', '#7a1c14'], [310, '#b9c0b0', 'Música p/ viagem', '#1c3a6a']].forEach(([y, c, s, c2], n) => { cx(570, y, 260, 165, '#1c1c1e'); cx(584, y + 12, 232, 108, c); cx(584, y + 12, 232, 9, c2); cx(584, y + 104, 232, 16, c2); g.strokeStyle = 'rgba(40,40,60,.35)'; g.lineWidth = 1; [38, 52].forEach(d => { g.beginPath(); g.moveTo(592, y + d); g.lineTo(808, y + d); g.stroke(); }); tx(s, 700, y + 34, 'italic bold 17px "Comic Sans MS","Segoe Print",cursive', '#20242e'); cx(634, y + 58, 132, 34, '#101012'); [660, 740].forEach(x => { g.beginPath(); g.arc(x, y + 75, 13, 0, 7); g.fillStyle = '#d8d4c4'; g.fill(); g.beginPath(); g.arc(x, y + 75, 7, 0, 7); g.fillStyle = '#101012'; g.fill(); }); suja(570, y, 260, 165, 8, 'rgba(50,40,24,.35)'); });
    // foto da familia em frente a casa
    cx(840, 140, 180, 130, '#cfc6ac'); { const gr = g.createLinearGradient(0, 148, 0, 262); gr.addColorStop(0, '#a08a62'); gr.addColorStop(0.6, '#c0a878'); gr.addColorStop(1, '#5a4a30'); g.fillStyle = gr; g.fillRect(848, 148, 164, 114); } g.fillStyle = '#4a3a26'; g.beginPath(); g.moveTo(870, 226); g.lineTo(870, 184); g.lineTo(930, 156); g.lineTo(990, 184); g.lineTo(990, 226); g.fill(); cx(922, 198, 16, 28, '#241a10'); [886, 960].forEach(x => cx(x, 194, 14, 14, '#c8a860')); [[902, 40, 6], [922, 36, 5.5], [944, 26, 5], [958, 22, 4.5]].forEach(([x, h, q]) => { g.fillStyle = '#1c140c'; g.beginPath(); g.arc(x, 252 - h, q, 0, 7); g.fill(); g.beginPath(); g.moveTo(x - q * 1.4, 254); g.lineTo(x - q, 252 - h + q); g.lineTo(x + q, 252 - h + q); g.lineTo(x + q * 1.4, 254); g.fill(); }); suja(840, 140, 180, 130, 9, 'rgba(90,60,20,.35)');
    // fosforos
    cx(840, 280, 160, 120, '#a8231a'); cx(848, 288, 144, 104, '#d8b040'); g.fillStyle = '#a8231a'; g.beginPath(); g.moveTo(920, 296); g.bezierCurveTo(945, 326, 936, 346, 920, 352); g.bezierCurveTo(904, 346, 897, 326, 920, 296); g.fill(); tx('FAROL', 920, 370, 'bold 26px Arial,sans-serif', '#7a1410'); suja(840, 280, 160, 120, 8, 'rgba(60,40,10,.4)');
    // baterias: a velha (desbotada, manchada) e a nova
    cx(0, 570, 360, 120, '#6a5f50'); cx(0, 570, 120, 120, '#4a2a22'); tx('RAIO', 230, 616, 'bold 54px Arial,sans-serif', '#2a241c'); tx('9 VOLTS', 230, 662, 'bold 26px Arial,sans-serif', '#3a3228'); suja(0, 570, 360, 120, 40, 'rgba(120,92,50,.55)'); suja(200, 570, 160, 120, 22, 'rgba(188,214,196,.75)'); suja(0, 570, 360, 120, 16, 'rgba(24,16,8,.6)');
    cx(370, 570, 360, 120, '#15181e'); cx(370, 570, 126, 120, '#d2701a'); g.fillStyle = '#f6e6b0'; g.beginPath(); g.moveTo(446, 578); g.lineTo(408, 636); g.lineTo(434, 636); g.lineTo(418, 684); g.lineTo(462, 620); g.lineTo(436, 620); g.closePath(); g.fill(); tx('RAIO', 612, 612, 'bold 56px Arial,sans-serif', '#f0ede4'); tx('SUPER · 9V', 612, 660, 'bold 27px Arial,sans-serif', '#d2701a'); suja(370, 570, 360, 120, 6, 'rgba(90,80,60,.25)');
    // placa do radio
    cx(0, 700, 400, 120, '#6e4a1e'); g.strokeStyle = '#a8743a'; g.lineWidth = 4; for (let k = 0; k < 26; k++) { let x = r() * 400, y = 700 + r() * 120; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { if (r() < 0.5) x += (r() - 0.5) * 120; else y += (r() - 0.5) * 60; x = lim(x, 4, 396); y = lim(y, 704, 816); g.lineTo(x, y); } g.stroke(); } for (let k = 0; k < 70; k++) { g.beginPath(); g.arc(r() * 396 + 2, 702 + r() * 116, 3.2, 0, 7); g.fillStyle = '#c8c4b8'; g.fill(); } suja(0, 700, 400, 120, 14, 'rgba(20,12,4,.6)');
    // bilhete antigo
    cx(740, 570, 280, 200, '#d2c6a0'); g.save(); g.beginPath(); g.rect(740, 570, 280, 200); g.clip(); ['O rádio é a única coisa', 'que ele não aguenta.', 'Deixe ligado e corra', 'para o outro lado.', '— H. Moura'].forEach((s, i) => tx(s, i === 4 ? 960 : 756, 602 + i * 34, 'italic 22px "Segoe Print","Comic Sans MS",cursive', '#2a2c3c', i === 4 ? 'center' : 'left')); g.restore(); suja(740, 570, 280, 200, 12, 'rgba(110,78,34,.4)');
  }));
  // relogios do painel (acesos por tras) e escala do radio
  T.mostrador = () => T._m || (T._m = J.textura(1024, 430, (g, W, H) => {
    g.fillStyle = '#07080a'; g.fillRect(0, 0, W, H); const cy = H * (1 - 0.5286), rr = W * 0.166, tx = (s, x, y, f, c) => { g.font = f; g.fillStyle = c; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); };
    const mostr = (cx, n, rot, a0, a1, sub, tit) => { g.fillStyle = '#0c0e10'; g.beginPath(); g.arc(cx, cy, rr, 0, 7); g.fill(); for (let i = 0; i <= n * sub; i++) { const a = a0 + (a1 - a0) * i / (n * sub), m = i % sub === 0, r0 = rr * (m ? 0.80 : 0.87); g.strokeStyle = m ? '#d8e6c8' : '#8a9a80'; g.lineWidth = m ? 5 : 2.5; g.beginPath(); g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); g.lineTo(cx + Math.cos(a) * rr * 0.95, cy + Math.sin(a) * rr * 0.95); g.stroke(); if (m) tx(rot[i / sub], cx + Math.cos(a) * rr * 0.63, cy + Math.sin(a) * rr * 0.63, 'bold 27px Arial,sans-serif', '#d8e6c8'); } tx(tit, cx, cy + rr * 0.32, 'bold 20px Arial,sans-serif', '#9aa890'); };
    mostr(W * 0.2515, 9, ['0', '20', '40', '60', '80', '100', '120', '140', '160', '180'], Math.PI * 0.80, Math.PI * 2.20, 2, 'km/h'); g.fillStyle = '#d8d4c4'; g.fillRect(W * 0.2515 - 62, cy + rr * 0.50, 124, 26); tx('086 413', W * 0.2515, cy + rr * 0.50 + 14, 'bold 22px "Courier New",monospace', '#14120e');
    mostr(W * 0.7485, 4, ['V', '¼', '½', '¾', 'C'], Math.PI * 0.95, Math.PI * 2.05, 2, 'GASOLINA'); tx('SERRANA', W * 0.7485, cy + rr * 0.58, 'italic bold 20px Georgia,serif', '#9aa890');
    [['#b01810', 'ÓLEO'], ['#b01810', 'BAT'], ['#186a2a', 'FAROL']].forEach(([c, s], i) => { const y = H * 0.34 + i * 52; g.fillStyle = c; g.beginPath(); g.arc(W / 2, y, 11, 0, 7); g.fill(); tx(s, W / 2, y + 23, 'bold 13px Arial,sans-serif', '#8a9a80'); });
  }));
  T.dial = () => T._d || (T._d = J.textura(1024, 218, (g, W, H) => {
    g.fillStyle = '#0a0806'; g.fillRect(0, 0, W, H); const tx = (s, x, y, f, c, al) => { g.font = f; g.fillStyle = c; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }, x = u => 120 + u * (W - 220); tx('FM', 50, 62, 'bold 40px Arial,sans-serif', '#ffd9a0'); tx('AM', 50, 160, 'bold 40px Arial,sans-serif', '#ff9a5a');
    ['88', '92', '96', '100', '104', '108'].forEach((s, i, a) => tx(s, x(i / (a.length - 1)), 58, 'bold 46px Arial,sans-serif', '#ffe6bc')); ['54', '60', '70', '90', '120', '160'].forEach((s, i, a) => tx(s, x(i / (a.length - 1)), 164, 'bold 46px Arial,sans-serif', '#ffb070')); g.fillStyle = '#c89a60'; g.fillRect(110, 108, W - 200, 4); for (let i = 0; i <= 50; i++) g.fillRect(x(i / 50) - 1.5, i % 5 ? 100 : 92, 3, i % 5 ? 20 : 36); tx('MHz', W - 36, 58, 'bold 22px Arial,sans-serif', '#c89a60'); tx('kHz', W - 36, 164, 'bold 22px Arial,sans-serif', '#c89a60');
  }));

  // ---------- materiais ----------
  const U = { tRuido: { value: null }, tGrao: { value: null }, tGotas: { value: null }, molha: { value: 1 } };
  const VP = 'attribute vec4 aMat; varying vec4 vMat; varying vec3 vPo; varying vec3 vNo;\n#ifdef COM_COR\n attribute vec4 aCor; varying vec3 vCorp;\n#endif\n', VB = '#include <begin_vertex>\n vPo = position; vNo = normal; vMat = aMat;\n#ifdef COM_COR\n vCorp = pow( aCor.rgb, vec3( 2.2 ) );\n#endif\n';
  const FP = 'uniform sampler2D tRuido; uniform sampler2D tGrao; uniform sampler2D tGotas; uniform float molha; varying vec4 vMat; varying vec3 vPo; varying vec3 vNo;\n#ifdef COM_COR\n varying vec3 vCorp;\n#endif\n' +
    'vec3 relevoC( vec3 p, vec3 n, vec2 dH ) { vec3 sx = dFdx( p ), sy = dFdy( p ), ra1 = cross( sy, n ), ra2 = cross( n, sx ); float det = dot( sx, ra1 ); return normalize( abs( det ) * n - sign( det ) * ( dH.x * ra1 + dH.y * ra2 ) ); }\n';
  const LADO = 'vec3 an = abs( vNo ); vec2 qO = an.y > max( an.x, an.z ) ? vPo.xz : ( an.x > an.z ? vPo.zy : vPo.xy ); vec4 ru = texture2D( tRuido, qO * 1.3 );\n';
  const AO = 'reflectedLight.indirectDiffuse *= vMat.w; reflectedLight.indirectSpecular *= vMat.w * vMat.w; reflectedLight.directDiffuse *= mix( 1.0, vMat.w, 0.40 ); reflectedLight.directSpecular *= mix( 1.0, vMat.w, 0.55 );\n';
  const GOTAS = 'vec2 gg = qO * 5.5, gx = dFdx( gg ), gy = dFdy( gg ); vec4 g0 = texture2D( tGotas, gg ); float gm = molha * MOLHA; vec2 dG = vec2( texture2D( tGotas, gg + gx ).r - g0.r, texture2D( tGotas, gg + gy ).r - g0.r ) * 0.0016 * gm;\n';
  function remenda(m, chave, trocas, uni, defs) {
    m.defines = Object.assign(m.defines || {}, defs || {}); pronto(m); m.userData.uni = uni || {};
    m.onBeforeCompile = sh => { Object.assign(sh.uniforms, U, m.userData.uni); sh.vertexShader = VP + sh.vertexShader.replace('#include <begin_vertex>', VB); let f = FP + (trocas.pars || '') + sh.fragmentShader; for (const [a, b] of trocas.f) { if (f.indexOf(a) < 0) console.warn('carro: trecho', a); f = f.replace(a, b); } sh.fragmentShader = f; };
    m.customProgramCacheKey = () => 'carro|' + chave; return m;
  }
  function luzTex() { U.tRuido.value = T.ruido(); U.tGrao.value = T.grao(); U.tGotas.value = T.gotas(); }
  const amb = (m, k) => { if (J.ambiente3D) { m.envMap = J.ambiente3D; m.envMapIntensity = k; } return m; };
  function mTinta(op) { // lataria: tinta desbotada, ferrugem que come as beiradas, escorridos, barro embaixo e gotas em cima
    const L = h => new THREE.Color(h).convertSRGBToLinear(), det = leve() ? 0 : 1;
    return amb(remenda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0, side: THREE.DoubleSide }), 'tinta' + det, {
      pars: 'uniform vec3 uCor; uniform vec3 uDes; uniform float uFer; float feC; float roC; float meC; float hC;\n', f: [
        ['#include <map_fragment>', LADO + `vec4 rA = texture2D( tRuido, qO * 0.62 + 0.13 ), rB = texture2D( tRuido, qO * 3.3 + 0.37 ), rE = texture2D( tRuido, vec2( qO.x * 2.4, qO.y * 0.17 ) );
          float cima = smoothstep( 0.45, 0.95, vNo.y ), lado = 1.0 - smoothstep( 0.35, 0.75, an.y ), baixo = vPo.y + ( rA.r - 0.5 ) * 0.22;
          vec3 c = mix( uCor, uDes, clamp( cima * 0.50 + ( rA.r - 0.42 ) * 0.75, 0.0, 1.0 ) ) * mix( 0.86, 1.10, rB.r );
          float mF = vMat.x * 1.20 + ( rA.g - 0.5 ) * 0.62 + ( rB.g - 0.5 ) * 0.46 - 0.70 + uFer; feC = smoothstep( 0.0, 0.09, mF ); float beira = smoothstep( -0.11, -0.02, mF ) * ( 1.0 - feC );
          vec3 cf = mix( vec3( 0.050, 0.019, 0.009 ), vec3( 0.21, 0.080, 0.026 ), rB.g ); cf = mix( cf, vec3( 0.016, 0.011, 0.009 ), smoothstep( 0.55, 0.85, rB.r ) * 0.75 );
          c = mix( c, vec3( 0.085, 0.075, 0.062 ), beira * 0.55 ); c = mix( c, cf, feC );
          float esc = smoothstep( 0.52, 0.86, rE.b * 0.55 + rA.g * 0.5 ) * lado; c = mix( c, mix( vec3( 0.055, 0.026, 0.012 ), vec3( 0.035, 0.032, 0.026 ), rA.r ), esc * 0.42 * ( 1.0 - feC ) );
          float lama = smoothstep( 0.60, 0.20, baixo ) * ( 0.35 + 0.65 * smoothstep( 0.30, 0.62, rB.g + ( 0.40 - baixo ) ) ); c = mix( c, vec3( 0.050, 0.037, 0.024 ) * mix( 0.7, 1.3, rB.r ), lama * 0.82 );
          float po = cima * smoothstep( 0.42, 0.78, rA.g ); c = mix( c, vec3( 0.060, 0.056, 0.040 ), po * 0.38 );
          roC = mix( 0.30 + 0.22 * rA.r + po * 0.12, 0.93, max( feC, lama * 0.9 ) ); meC = 0.0; hC = ( rB.g * 0.0011 + rB.r * 0.0006 ) * feC + lama * rB.g * 0.0009 + beira * 0.0005; diffuseColor.rgb = c;`],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = roC;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = 0.0;'],
        ['#include <normal_fragment_maps>', det ? '#define MOLHA ( cima * 0.95 + lado * 0.35 )\n' + GOTAS + 'roughnessFactor = mix( roughnessFactor, 0.06, g0.g * gm * 0.9 ); roughnessFactor = mix( roughnessFactor, roughnessFactor * 0.55, molha * cima * ( 1.0 - feC ) ); normal = relevoC( -vViewPosition, normal, vec2( dFdx( hC ), dFdy( hC ) ) + dG );' : 'normal = relevoC( -vViewPosition, normal, vec2( dFdx( hC ), dFdy( hC ) ) );'],
        ['#include <aomap_fragment>', AO]]
    }, { uCor: { value: L(op.cor === undefined ? 0x23494c : op.cor) }, uDes: { value: L(op.desbotada === undefined ? 0x5b7a74 : op.desbotada) }, uFer: { value: op.ferrugem === undefined ? 0 : op.ferrugem } }), 0.9);
  }
  function mVario(tipo, dentro) { // todas as pecas sem desenho: cor, aspereza, metal e relevo vem dos vertices
    const det = leve() ? 0 : 1, lamp = tipo === 'lamp';
    return amb(remenda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 1, side: THREE.DoubleSide }), 'vario' + det + tipo + (dentro ? 'd' : 'f'), {
      pars: lamp ? 'uniform float aceso; float roC;\n' : 'float roC;\n', f: [
        ['#include <map_fragment>', LADO + `vec4 rB = texture2D( tRuido, qO * 4.7 + 0.21 ); float me = vMat.y; vec3 c = vCorp * mix( 0.74, 1.20, ru.r * 0.6 + rB.g * 0.4 ); roC = clamp( vMat.x + ( ru.g - 0.5 ) * 0.22 + ( rB.g - 0.5 ) * 0.12, 0.04, 1.0 );
          vec4 rP = texture2D( tRuido, qO * 17.0 ); float pit = me * smoothstep( 0.55, 1.05, rP.g * 0.62 + ru.r * 0.36 + rB.g * 0.22 ) * ${dentro ? '0.22' : '0.75'} * step( 0.05, vMat.x ); c = mix( c, vec3( 0.12, 0.060, 0.030 ), pit * 0.8 ); roC = mix( roC + me * 0.10 * rB.r, 0.8, pit ); me *= 1.0 - pit * 0.75;
          float po = smoothstep( 0.35, 0.95, vNo.y ) * smoothstep( 0.05, 1.0, ru.g * 0.7 + rB.r * 0.3 ) * ${dentro ? '0.42' : '0.22'}; c = mix( c, vec3( 0.075, 0.066, 0.050 ), po * ( 1.0 - step( 0.95, vMat.x ) * 0.6 ) ); roC = mix( roC, 0.95, po * 0.8 );
          ${dentro ? '' : 'float lama = smoothstep( 0.55, 0.16, vPo.y + ( ru.r - 0.5 ) * 0.2 ) * smoothstep( 0.25, 0.6, rB.g + 0.1 ); c = mix( c, vec3( 0.036, 0.027, 0.018 ), lama * 0.62 ); roC = mix( roC, 0.95, lama ); me *= 1.0 - lama * 0.8;'}
          diffuseColor.rgb = c;`],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = roC;'], ['#include <metalnessmap_fragment>', 'float metalnessFactor = me;'],
        ['#include <normal_fragment_maps>', det ? `float tg = floor( vMat.z * 255.0 / 32.0 + 0.5 ); vec3 pe = tg < 0.5 ? vec3( 0.0 ) : tg < 1.5 ? vec3( 0.00034, 0.0, 0.0 ) : tg < 2.5 || tg > 3.5 ? vec3( 0.0, 0.00050, 0.0 ) : vec3( 0.0, 0.0, 0.0030 ); vec2 q1 = qO * ( tg < 1.5 ? 11.0 : tg < 2.5 || tg > 3.5 ? 15.0 : 13.0 ), qx = dFdx( q1 ), qy = dFdy( q1 ); vec3 gr0 = texture2D( tGrao, q1 ).rgb; float h0 = dot( gr0, pe ); vec2 dH = vec2( dot( texture2D( tGrao, q1 + qx ).rgb, pe ) - h0, dot( texture2D( tGrao, q1 + qy ).rgb, pe ) - h0 );
          if ( tg > 3.5 ) { float gx = ( abs( vPo.x ) - 0.360 ) / 0.052, go = pow( abs( cos( gx * 3.14159 ) ), 0.45 ); dH += vec2( dFdx( go ), dFdy( go ) ) * 0.0052; diffuseColor.rgb *= 0.45 + 0.55 * smoothstep( 0.0, 0.55, go ); }
          diffuseColor.rgb *= tg > 2.5 && tg < 3.5 ? 0.45 + 0.9 * gr0.b : tg > 1.5 ? 0.62 + 0.5 * gr0.g : 1.0; normal = relevoC( -vViewPosition, normal, dH );` : ''],
        ['#include <aomap_fragment>', AO]].concat(lamp ? [['#include <emissivemap_fragment>', 'totalEmissiveRadiance += vCorp * vCorp * aceso * 6.0;']] : [])
    }, lamp ? { aceso: { value: 0 } } : null, { COM_COR: 1 }), dentro ? 0.55 : 1.0);
  }
  function mVidro(op) { // vidro sujo: poeira que so aparece na luz, gotas por fora, reflexo por cima; e o vidro temperado trincado
    const det = leve() ? 0 : 1, tr = op.trinca ? 1 : 0, m = amb(remenda(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.06, metalness: 0, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'vidro' + det + tr + (op.farol ? 'f' : ''), {
      pars: 'uniform float sujo; ' + (tr ? 'uniform sampler2D tTrinca; uniform float trinca; uniform vec2 impacto; ' : '') + (op.farol ? 'uniform float aceso; ' : '') + 'float roC;\n', f: [
        ['#include <map_fragment>', LADO + `vec4 rA = texture2D( tRuido, qO * 0.9 + 0.4 ), rE = texture2D( tRuido, vec2( qO.x * 3.0, qO.y * 0.35 ) ); float su = sujo * clamp( 0.10 + smoothstep( 0.42, 0.82, rA.g ) * 0.42 + smoothstep( 0.55, 0.85, rE.b * 0.6 + rA.r * 0.45 ) * 0.40, 0.0, 1.0 ); diffuseColor.rgb = mix( vec3( 0.20, 0.23, 0.21 ), vec3( 0.23, 0.205, 0.155 ), su ); diffuseColor.a = 0.05 + su * 0.42; roC = mix( 0.05, 0.75, su * 0.6 );
          ${tr ? 'vec4 tq = texture2D( tTrinca, ( vPo.zy - impacto ) / 0.62 + 0.5 ); float dI = distance( vPo.zy, impacto ), al = smoothstep( trinca * 1.25 + 0.001, trinca * 1.25 - 0.10, dI ); float li = tq.r * al; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.62, 0.70, 0.66 ), clamp( li + al * 0.25, 0.0, 1.0 ) ); diffuseColor.a = clamp( diffuseColor.a + li * 0.72 + al * ( 0.10 + 0.30 * tq.g * tq.g ) + al * smoothstep( 0.10, 0.0, dI ) * 0.45, 0.0, 0.96 );' : ''}`],
        ['#include <roughnessmap_fragment>', 'float roughnessFactor = roC;'],
        ['#include <normal_fragment_maps>', (det && !op.farol ? '#define MOLHA 0.8\n' + GOTAS + 'normal = relevoC( -vViewPosition, normal, dG ); diffuseColor.a = min( 1.0, diffuseColor.a + g0.g * gm * 0.10 );' : '') + (tr ? ' normal = normalize( normal + al * ( vec3( tq.g, fract( tq.g * 7.31 ), fract( tq.g * 13.7 ) ) - 0.5 ) * 0.55 );' : '') + (op.farol ? 'float ne = sin( vPo.x * 640.0 ) * 0.00035 + sin( vPo.y * 210.0 ) * 0.0003; normal = relevoC( -vViewPosition, normal, vec2( dFdx( ne ), dFdy( ne ) ) ); totalEmissiveRadiance += vec3( 1.0, 0.72, 0.38 ) * aceso * 7.0 * ( 0.35 + 0.65 * smoothstep( 0.075, 0.0, distance( vec2( abs( vPo.x ), vPo.y ), vec2( 0.580, 0.712 ) ) ) );' : '')],
        ['#include <aomap_fragment>', 'reflectedLight.directDiffuse *= diffuseColor.a; reflectedLight.indirectDiffuse *= diffuseColor.a;\n'], ['#include <premultiplied_alpha_fragment>', '']]
    }, Object.assign({ sujo: { value: op.sujo === undefined ? 0.8 : op.sujo } }, tr ? { tTrinca: { value: T.trinca() }, trinca: { value: 0 }, impacto: { value: new THREE.Vector2(0, 1.15) } } : {}, op.farol ? { aceso: { value: 0 } } : {})), op.farol ? 1.2 : 0.8);
    m.premultipliedAlpha = true; return m;
  }

  // ---------- o carro montado ----------
  const FILHOS = { vidroE: 'portaE', pinoE: 'portaE', retrovisor: 'portaE', agulha: 'radioFrente', botaoVol: 'radioFrente', botaoSin: 'radioFrente' }, MIUDOS = ['manual', 'mapa', 'foto', 'carta', 'fita1', 'fita2', 'fosforo', 'chaveFenda', 'recibo1', 'recibo2', 'recibo3', 'batNova'];
  function criar(op) {
    op = op || {}; luzTex(); const L = ler(), g = new THREE.Group(), P = info.piv, partes = {}, dentro = [], sombra = [];
    const MT = { tinta: mTinta(op), mE: mVario('fora', false), mI: mVario('dentro', true), vidro: mVidro({ sujo: op.sujo }), lamp: mVario('lamp', false), farol: mVidro({ farol: true, sujo: 0.7 }) }, mVq = mVidro({ trinca: true, sujo: op.sujo });
    MT.rot = amb(pronto(new THREE.MeshStandardMaterial({ map: T.rotulos(), roughness: 0.55, alphaTest: 0.5, side: THREE.DoubleSide })), 0.4); MT.mostrador = amb(pronto(new THREE.MeshStandardMaterial({ map: T.mostrador(), emissiveMap: T.mostrador(), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.12 })), 0.5); MT.dial = amb(pronto(new THREE.MeshStandardMaterial({ map: T.dial(), emissiveMap: T.dial(), emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.10 })), 0.5);
    const pv = n => P[n] || [0, 0, 0], grupo = n => {
      if (n === 'corpo') return g; if (partes[n]) return partes[n]; const q = new THREE.Group(), pai = FILHOS[n] ? grupo(FILHOS[n]) : g, a = n === 'vidroE' ? pv('portaE') : pv(n), b = FILHOS[n] ? pv(FILHOS[n]) : [0, 0, 0]; q.position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); q.userData.p0 = q.position.clone(); q.userData.piv = V(...a); q.name = n; pai.add(q); return partes[n] = q;
    };
    const poe = (pai, geo, c, a, n) => { const m = new THREE.Mesh(geo, n === 'vidroE' ? mVq : MT[c]); m.position.set(-a[0], -a[1], -a[2]); m.receiveShadow = !/vidro|farol|dial|mostrador/.test(c); m.castShadow = (c === 'tinta' || c === 'mE') && op.sombra !== false; if (c === 'vidro' || c === 'farol') m.renderOrder = 3; if (m.castShadow) sombra.push(m); if (/^(mI|dial|mostrador)$/.test(c) || (c === 'rot' && MIUDOS.indexOf(n) >= 0)) dentro.push(m); m.userData.dinamico = true; pai.add(m); return m; };
    for (const n in L) { if (n === 'roda' || n === 'rodaMurcha' || n === 'cheirinho') continue; const q = grupo(n), a = n === 'corpo' ? [0, 0, 0] : n === 'vidroE' ? pv('portaE') : pv(n); L[n].forEach(({ c, g: geo }) => poe(q, geo, c, a, n)); }
    // porta do carona: a mesma, espelhada
    { const q = new THREE.Group(); q.position.set(...pv('portaD')); q.scale.x = -1; g.add(q); partes.portaD = q; ['portaE', 'vidroE'].forEach(n => L[n].forEach(({ c, g: geo }) => poe(q, geo, c, pv('portaE'), 'portaD'))); }
    // rodas (a de tras do carona esta murcha)
    const rodas = [['roda', 1, 0.305, 1.36], ['roda', -1, 0.305, 1.36], ['roda', 1, 0.305, -1.22], ['rodaMurcha', -1, 0.240, -1.22]].map(([n, l, y, z]) => { const q = new THREE.Group(); q.position.set(l * 0.69, y, z); if (l < 0) q.rotation.y = Math.PI; if (n === 'roda') { q.rotation.order = 'YXZ'; q.rotation.x = z * 7; } g.add(q); L[op.pneuBom && n === 'rodaMurcha' ? 'roda' : n].forEach(({ c, g: geo }) => poe(q, geo, c, [0, 0, 0], n)); return q; });
    // pinheirinho pendurado no espelho
    const ch = new THREE.Group(); ch.position.set(...pv('cheirinho')); g.add(ch); L.cheirinho.forEach(({ c, g: geo }) => poe(ch, geo, c, pv('cheirinho'), 'cheirinho')); partes.cheirinho = ch;
    // ponteiros dos relogios
    const mPt = pronto(new THREE.MeshStandardMaterial({ color: 0xc23a10, emissive: 0xff4a10, emissiveIntensity: 0, roughness: 0.4 })), pts = [-1, 1].map(s => { const q = new THREE.Group(); q.position.set(pv('mostrador')[0] - s * 0.083, pv('mostrador')[1] + 0.004, pv('mostrador')[2] - 0.0035); q.rotation.set(0, Math.PI, 0); q.rotation.order = 'YXZ'; q.rotation.x = 0.06; const e = new THREE.Group(); q.add(e); const m = new THREE.Mesh(new THREE.BoxGeometry(0.040, 0.0014, 0.0008).translate(0.014, 0, 0), mPt), c = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.003, 16).rotateX(Math.PI / 2), MT.dial); c.material = pronto(new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.4 })); e.add(m, c); [m, c].forEach(k => { k.userData.dinamico = true; dentro.push(k); }); g.add(q); return e; });
    const VEL0 = -Math.PI * 0.80, GAS0 = -Math.PI * 0.95; pts[0].rotation.z = VEL0; pts[1].rotation.z = GAS0;
    // retrovisor e espelho nao refletem a cena: ficam com o reflexo do ambiente
    const est = { porta: 0, portaD: 0, luvas: 0, volante: 0, painel: 0, farol: 0, dial: 0, perto: true, cacos: null }, eixoV = V(0, 0.42, -0.9077).normalize(), nF = V(0, 0.1750, -0.9846).normalize(), uF = V(0, 0.9846, 0.1750);
    const o = {
      grupo: g, partes, piv: P, mats: MT, vidroMat: mVq, est, rodas, pontos: pts, nF, uF, eixoV,
      porta(a, lado) { const n = lado === -1 ? 'portaD' : 'portaE'; partes[n].rotation.y = lado === -1 ? a : -a; est[lado === -1 ? 'portaD' : 'porta'] = a; },
      luvas(a) { partes.tampaLuvas.rotation.x = -a; est.luvas = a; }, direcao(a) { partes.volante.quaternion.setFromAxisAngle(eixoV, a); est.volante = a; }, pino(k) { partes.pinoE.position.y = partes.pinoE.userData.p0.y + 0.022 * k; },
      sintonia(k) { partes.agulha.position.copy(partes.agulha.userData.p0); partes.agulha.position.x += 0.043 - 0.086 * k; partes.botaoSin.quaternion.setFromAxisAngle(nF, -k * 9); }, volume(a) { partes.botaoVol.quaternion.setFromAxisAngle(nF, -a); },
      luz(k) { if (k.painel !== undefined) { MT.mostrador.emissiveIntensity = k.painel * 1.5; mPt.emissiveIntensity = k.painel * 1.6; est.painel = k.painel; } if (k.dial !== undefined) { MT.dial.emissiveIntensity = k.dial * 2.4; est.dial = k.dial; } if (k.farol !== undefined) { MT.farol.userData.uni.aceso.value = k.farol; est.farol = k.farol; halo(k.farol); } if (k.lanterna !== undefined) MT.lamp.userData.uni.aceso.value = k.lanterna; },
      ponteiros(v, gas) { pts[0].rotation.z = VEL0 - Math.PI * 1.40 * lim(v, 0, 1); pts[1].rotation.z = GAS0 - Math.PI * 1.10 * lim(gas, 0, 1); },
      trincar(p, k) { mVq.userData.uni.impacto.value.set(p.z, p.y); mVq.userData.uni.trinca.value = k; }, quebrar, cacos: null, inteiro() { partes.vidroE.visible = true; mVq.userData.uni.trinca.value = 0; if (o.cacos) { g.remove(o.cacos.im); o.cacos = null; } if (o.restos) o.restos.visible = false; },
      ver(cam) { const d = g.getWorldPosition(vT).distanceTo(cam.position), perto = d < (leve() ? 9 : 15) || !!o.sempre; if (perto !== est.perto) { est.perto = perto; dentro.forEach(m => { m.visible = perto; }); } },
      sombraDentro(v) { dentro.forEach(m => { if (m.material === MT.mI) m.castShadow = v; }); }, vento(t) { ch.rotation.set(0.05 * Math.sin(t * 1.3), t * 0.12 % 6.28, 0.06 * Math.sin(t * 1.7 + 1)); },
      descartar() { Object.values(MT).forEach(m => m.dispose()); mVq.dispose(); mPt.dispose(); }
    }, vT = V();
    // brilho dos farois
    let hs = null; function halo(k) { if (!hs) { if (k <= 0) return; const t = T.halo || (T.halo = J.textura(128, 128, (c, w) => { const gr = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); gr.addColorStop(0, 'rgba(255,226,170,1)'); gr.addColorStop(0.18, 'rgba(255,196,120,.55)'); gr.addColorStop(0.5, 'rgba(255,170,90,.12)'); gr.addColorStop(1, 'rgba(255,150,70,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, w); })); hs = [-1, 1].map(s => { const m = new THREE.Sprite(pronto(new THREE.SpriteMaterial({ map: t, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }))); m.position.set(s * 0.58, 0.712, 2.02); g.add(m); return m; }); } hs.forEach(m => { m.visible = k > 0.01; m.material.opacity = Math.min(1, k * 0.9); m.scale.setScalar(0.5 + 0.9 * k); }); }

    // o vidro do motorista estoura: cubinhos de vidro temperado voam para dentro e ficam no banco e no chao; sobram cacos na moldura
    function quebrar(p, forca) {
      partes.vidroE.visible = false; const N = leve() ? 220 : 520, r = R(19), im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), amb(pronto(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.50, 0.62, 0.58), roughness: 0.05, transparent: true, opacity: 0.62 })), 2.2), N), q = [], m4 = new THREE.Matrix4(), qt = new THREE.Quaternion(), eu = new THREE.Euler(), s = V(); im.frustumCulled = false; im.userData.dinamico = true; g.add(im);
      for (let i = 0; i < N; i++) { let z, y; do { z = -0.28 + r() * 0.77; y = 0.965 + r() * 0.375; } while (z > 0.34 && y > 1.337 - (z - 0.34) * 0.70); const x = 0.737 - 0.36 * (y - 0.955), dz = z - p.z, dy = y - p.y, d = Math.hypot(dz, dy), f = (forca || 1) * (1.9 + r() * 1.6) * Math.exp(-d * 2.4); q.push({ p: V(x, y, z), v: V(-f * (0.75 + r() * 0.6) + (r() - 0.5) * 0.4 + (r() < 0.22 ? 0.9 : 0), f * dy * 1.6 + (r() - 0.35) * 0.7, f * dz * 2.0 + (r() - 0.5) * 0.7), a: [r() * 6, r() * 6, r() * 6], w: [(r() - 0.5) * 26, (r() - 0.5) * 26, (r() - 0.5) * 26], e: 0.0040 + r() * r() * 0.0075, t: d * 0.10 + r() * 0.03, fim: false }); }
      const chao = (x, z) => x > 0.70 ? (x < 0.83 ? 0.33 : 0.012) : (Math.abs(x - 0.36) < 0.245 && z < 0.20 && z > -0.33) ? 0.462 : (Math.abs(x + 0.36) < 0.245 && z < 0.20 && z > -0.33) ? 0.462 : 0.281; let t = 0, vivo = true;
      const poeC = () => { for (let i = 0; i < N; i++) { const c = q[i]; im.setMatrixAt(i, m4.compose(c.p, qt.setFromEuler(eu.set(c.a[0], c.a[1], c.a[2])), s.set(c.e, c.e * 0.9, Math.min(c.e, 0.0045)))); } im.instanceMatrix.needsUpdate = true; }; poeC();
      o.cacos = { im, anda(dt) { if (!vivo) return; t += dt; vivo = false; for (const c of q) { if (c.fim) continue; vivo = true; if (t < c.t) continue; c.v.y -= 9.0 * dt; c.p.addScaledVector(c.v, dt); for (let k = 0; k < 3; k++) c.a[k] += c.w[k] * dt; const y0 = chao(c.p.x, c.p.z) + c.e * 0.4; if (c.p.y < y0) { c.p.y = y0; if (Math.abs(c.v.y) < 0.5) { c.fim = true; c.a[0] = 1.5708; c.a[2] = 0; } else { c.v.y *= -0.28; c.v.x *= 0.45; c.v.z *= 0.45; c.w = c.w.map(k => k * 0.4); } } } poeC(); }, assentar() { for (let i = 0; i < 260 && vivo; i++) this.anda(0.016); } };
      if (!o.restos) { // dentes de vidro presos na borracha de baixo e dos lados
        const pos = [], idx = [], rr = R(44), dente = (a, b, h) => { const n = pos.length / 3, mz = a[0] + (b[0] - a[0]) * (0.2 + rr() * 0.6), my = (a[1] + b[1]) / 2; [[a[0], a[1]], [b[0], b[1]], [mz + h[0], my + h[1]]].forEach(([z, y]) => pos.push(0.737 - 0.36 * (y - 0.955) + 0.001, y, z)); idx.push(n, n + 1, n + 2); };
        for (let z = -0.285; z < 0.485;) { const w = 0.012 + rr() * 0.040; dente([z, 0.958], [Math.min(0.49, z + w), 0.958], [(rr() - 0.5) * 0.02, 0.006 + rr() * rr() * 0.045]); z += w * (0.8 + rr() * 0.6); } for (let y = 0.965; y < 1.33;) { const w = 0.012 + rr() * 0.034; dente([-0.292, y], [-0.290, y + w], [0.004 + rr() * rr() * 0.030, 0]); if (y < 1.20 && rr() < 0.7) dente([0.492, y], [0.492, y + w], [-0.004 - rr() * rr() * 0.024, 0]); y += w * (1 + rr()); }
        const ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); ge.setIndex(idx); ge.computeVertexNormals(); const a = pv('portaE'); o.restos = new THREE.Mesh(ge, amb(pronto(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.35, 0.48, 0.44), roughness: 0.06, transparent: true, opacity: 0.5, side: THREE.DoubleSide, depthWrite: false })), 1.8)); o.restos.position.set(-a[0], -a[1], -a[2]); o.restos.userData.dinamico = true; partes.portaE.add(o.restos);
      } o.restos.visible = true; return o.cacos;
    }
    g.children.forEach(m => { if (m.isMesh && m.material === MT.tinta) m.onBeforeRender = (r, sc, cam) => { if (cam.isPerspectiveCamera) o.ver(cam); }; }); // (longe, a cabine nao e desenhada)
    o.sintonia(0.22); return o;
  }
  // ---------- carro largado (visto so por fora): tudo junto em poucas malhas. De perto, a lataria inteira e um miolo simples
  // atras do vidro sujo; de longe (e no aparelho fraco), uma versao com um sexto dos triangulos e os vidros escuros. ----------
  function junta(lista) { // lista: [[geometria, matriz ou null]] com os mesmos atributos
    const g0 = lista[0][0], g = new THREE.BufferGeometry(), v = V(), nm = new THREE.Matrix3(); let nv = 0, ni = 0; for (const [q] of lista) { nv += q.attributes.position.count; ni += q.index.count; }
    const I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    for (const k in g0.attributes) { const a0 = g0.attributes[k], s = a0.itemSize, A = new a0.array.constructor(nv * s); let o = 0; for (const [q, m] of lista) { const at = q.attributes[k]; A.set(at.array.length === at.count * s ? at.array : at.array.subarray(0, at.count * s), o * s); if (m && (k === 'position' || k === 'normal')) { if (k === 'normal') nm.getNormalMatrix(m); for (let i = 0; i < at.count; i++) { const j = (o + i) * s; v.set(A[j], A[j + 1], A[j + 2]); if (k === 'normal') { v.applyMatrix3(nm).normalize().multiplyScalar(127); A[j] = Math.round(v.x); A[j + 1] = Math.round(v.y); A[j + 2] = Math.round(v.z); } else { v.applyMatrix4(m); A[j] = v.x; A[j + 1] = v.y; A[j + 2] = v.z; } } } o += at.count; } g.setAttribute(k, new THREE.BufferAttribute(A, s, a0.normalized)); }
    let o = 0, b = 0; for (const [q, m] of lista) { const x = q.index.array, vira = m && m.determinant() < 0; for (let i = 0; i < x.length; i += 3) { I[o++] = x[i] + b; I[o++] = x[i + (vira ? 2 : 1)] + b; I[o++] = x[i + (vira ? 1 : 2)] + b; } b += q.attributes.position.count; }
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
  }
  function simplifica(geo, h) { // junta os vertices que caem no mesmo cubinho e olham para o mesmo lado; some o triangulo que virou linha
    const P = geo.attributes.position, N = geo.attributes.normal, n = P.count, mapa = new Map(), novo = new Int32Array(n), soma = [], repr = []; let m = 0;
    for (let i = 0; i < n; i++) { const nx = N.array[i * 4], ny = N.array[i * 4 + 1], nz = N.array[i * 4 + 2], ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), f = ax > ay && ax > az ? (nx > 0 ? 0 : 1) : ay > az ? (ny > 0 ? 2 : 3) : (nz > 0 ? 4 : 5), k = ((Math.round(P.getX(i) / h) + 200) * 401 + Math.round(P.getY(i) / h) + 200) * 401 + Math.round(P.getZ(i) / h) + 200, c = k * 6 + f; let j = mapa.get(c); if (j === undefined) { j = m++; mapa.set(c, j); soma.push([0, 0, 0, 0, 0, 0, 0, k]); repr.push(i); } const s = soma[j]; s[0] += P.getX(i); s[1] += P.getY(i); s[2] += P.getZ(i); s[3] += nx; s[4] += ny; s[5] += nz; s[6]++; novo[i] = j; }
    const I = [], x = geo.index.array, ja = new Set(); for (let i = 0; i < x.length; i += 3) { const a = novo[x[i]], b = novo[x[i + 1]], c = novo[x[i + 2]], ka = soma[a][7], kb = soma[b][7], kc = soma[c][7]; if (ka === kb || kb === kc || ka === kc) continue; const q = [a, b, c].sort((p, r) => p - r), t = q[0] * 4e9 + q[1] * 65536 + q[2]; if (ja.has(t)) continue; ja.add(t); I.push(a, b, c); }
    const g = new THREE.BufferGeometry(); for (const k in geo.attributes) { const a0 = geo.attributes[k], s = a0.itemSize, A = new a0.array.constructor(m * s); for (let j = 0; j < m; j++) for (let q = 0; q < s; q++) A[j * s + q] = a0.array[repr[j] * s + q]; if (k === 'position') for (let j = 0; j < m; j++) for (let q = 0; q < 3; q++) A[j * s + q] = soma[j][q] / soma[j][6]; if (k === 'normal') for (let j = 0; j < m; j++) { const l = 127 / Math.max(1, Math.hypot(soma[j][3], soma[j][4], soma[j][5])); for (let q = 0; q < 3; q++) A[j * s + q] = Math.round(soma[j][3 + q] * l); } g.setAttribute(k, new THREE.BufferAttribute(A, s, a0.normalized)); }
    g.setIndex(new THREE.BufferAttribute(m > 65535 ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); return g;
  }
  let pecasP = null; const longeP = {};
  function pecasParado() {
    if (pecasP) return pecasP; const L = ler(), P = info.piv, por = {}, pv = n => P[n] || [0, 0, 0], poe = (c, g, m) => (por[c] = por[c] || []).push([g, m || null]), M4 = () => new THREE.Matrix4();
    for (const n in L) { if (/^(roda|rodaMurcha|cheirinho)$/.test(n) || MIUDOS.indexOf(n) >= 0) continue; L[n].forEach(({ c, g }) => { if (!/^(rot|dial|mostrador)$/.test(c)) poe(c, g); }); }
    { const a = pv('portaD'), b = pv('portaE'), m = M4().makeTranslation(...a).multiply(M4().makeScale(-1, 1, 1)).multiply(M4().makeTranslation(-b[0], -b[1], -b[2])); ['portaE', 'vidroE'].forEach(n => L[n].forEach(({ c, g }) => { if (!/^(rot|dial|mostrador)$/.test(c)) poe(c, g, m); })); }
    [['roda', 1, 0.305, 1.36], ['roda', -1, 0.305, 1.36], ['roda', 1, 0.305, -1.22], ['rodaMurcha', -1, 0.240, -1.22]].forEach(([n, l, y, z]) => { const m = M4().makeTranslation(l * 0.69, y, z); if (l < 0) m.multiply(M4().makeRotationY(Math.PI)); L[n].forEach(({ c, g }) => poe(c, g, m)); });
    pecasP = {}; for (const c in por) { const at = Object.keys(por[c][0][0].attributes).filter(k => por[c].every(([g]) => g.attributes[k])); pecasP[c] = junta(por[c].map(([g, m]) => { const q = new THREE.BufferGeometry(); at.forEach(k => q.setAttribute(k, g.attributes[k])); q.setIndex(g.index); return [q, m]; })); }
    pecasP.miolo = simplifica(pecasP.mI, 0.055); return pecasP;
  }
  const pecaLonge = c => longeP[c] || (longeP[c] = simplifica(pecasParado()[c], c === 'mE' ? 0.050 : 0.042));
  let vidroP = null;
  function parado(op) { // o mesmo carro de criar(), sem nada que mexe: { grupo, mats, descartar }
    op = op || {}; luzTex(); const G = pecasParado(), g = new THREE.Group(), fraco = leve(), det = new THREE.Group(), longe = new THREE.Group();
    const MT = { tinta: mTinta(op), mE: mVario('fora', false), lamp: mVario('lamp', false) }; if (!vidroP) vidroP = amb(pronto(new THREE.MeshStandardMaterial({ color: new THREE.Color(0.006, 0.008, 0.010), roughness: 0.16, metalness: 0, side: THREE.DoubleSide })), 1.0);
    const m = (pai, geo, mat, som, ord) => { const q = new THREE.Mesh(geo, mat); q.castShadow = !!som && op.sombra !== false; q.receiveShadow = !!som; q.userData.dinamico = true; if (ord) q.renderOrder = ord; pai.add(q); return q; };
    m(longe, pecaLonge('tinta'), MT.tinta, true); m(longe, pecaLonge('mE'), MT.mE, true); m(longe, G.vidro, vidroP); m(longe, G.farol, vidroP); m(longe, G.lamp, MT.lamp);
    if (fraco) { g.add(longe); } else {
      MT.vidro = mVidro({ sujo: op.sujo === undefined ? 1.0 : op.sujo }); MT.farol = mVidro({ farol: true, sujo: 0.8 }); MT.dentro = mVario('dentro', true);
      m(det, G.tinta, MT.tinta, true); m(det, G.mE, MT.mE, true); m(det, G.miolo, MT.dentro); m(det, G.lamp, MT.lamp); m(det, G.vidro, MT.vidro, false, 3); m(det, G.farol, MT.farol, false, 3);
      const lod = new THREE.LOD(); lod.addLevel(det, 0); lod.addLevel(longe, op.troca || 14); g.add(lod);
    }
    return { grupo: g, mats: MT, descartar() { Object.values(MT).forEach(x => x.dispose()); } };
  }
  return { criar, parado, pecasParado, pecaLonge, ler, T, R, campo, dados, get info() { ler(); return info; }, MIUDOS, remenda, U, pronto, amb };
})();
