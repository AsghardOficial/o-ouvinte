// placa.js — o nome dos amigos em cima da cabeca: foto (ou inicial) e nome, sem caixa, com sombra suave. O tamanho na
// tela quase nao muda com a distancia: de perto nao tampa a visao e de longe ainda da para ler.
// O disfarce da criatura usa a mesma placa (senao dava para descobrir so de olhar o nome).
J.placa = (() => {
  const W = 512, H = 96, FONTE = '600 58px "Barlow Condensed", Arial, sans-serif', p = new THREE.Vector3(), sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  // altura (fracao da tela a 3 m), largura/altura da imagem e ate que distancia aparece
  function fixa(s, alto, prop, longe) {
    s.renderOrder = 20; s.frustumCulled = false;
    s.onBeforeRender = (r, c, cam) => {
      const e = s.matrixWorld.elements; p.set(e[12], e[13], e[14]).applyMatrix4(cam.matrixWorldInverse); const d = Math.max(0.25, -p.z), k = s.userData.pulso || 1;
      const h = alto * (J.mobile ? 1.22 : 1) * Math.pow(Math.max(d, 1) / 3, -0.35) * 2 * d / cam.projectionMatrix.elements[5] * k;
      e[0] = h * prop; e[1] = e[2] = 0; e[4] = 0; e[5] = h; e[6] = 0; s.material.opacity = sm(0.45, 0.95, d) * (1 - sm(longe - 2, longe, d));
    };
    return s;
  }
  function nome(txt, info, o) {
    o = o || {}; txt = String(txt || 'Jogador').trim().slice(0, 18) || 'Jogador'; info = info || {}; let foto = null;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.anisotropy = 2; tx.generateMipmaps = true;
    function pinta() {
      const R = 33, vao = 17, cy = H / 2; g.clearRect(0, 0, W, H); g.font = FONTE; g.textBaseline = 'middle'; g.textAlign = 'left';
      let n = txt; const cabe = W - 2 * R - vao - 34; while (n.length > 2 && g.measureText(n).width > cabe) n = n.replace(/…$/, '').slice(0, -1).trim() + '…';
      const lt = g.measureText(n).width, x = (W - (2 * R + vao + lt)) / 2, cx = x + R;
      // escurece de leve o fundo (sem borda nenhuma): da para ler ate em cima de parede clara
      g.save(); g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 20; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(cx, cy, R + 1, 0, 7); g.fill(); g.shadowBlur = 9; g.shadowOffsetY = 2; g.fillStyle = '#f3efe9'; for (let i = 0; i < 3; i++) g.fillText(n, x + 2 * R + vao, cy + 3); g.restore();
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); const cor = (J.avatarCor && J.avatarCor(info.av | 0)) || '#5a3a30'; g.fillStyle = cor; g.fillRect(cx - R, cy - R, 2 * R, 2 * R);
      if (foto) g.drawImage(foto, cx - R, cy - R, 2 * R, 2 * R);
      else { const gr = g.createLinearGradient(0, cy - R, 0, cy + R); gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.30)'); g.fillStyle = gr; g.fillRect(cx - R, cy - R, 2 * R, 2 * R); g.fillStyle = '#fff'; g.font = '600 42px "Barlow Condensed", Arial, sans-serif'; g.textAlign = 'center'; g.fillText(txt.charAt(0).toUpperCase(), cx, cy + 2); }
      g.restore(); g.lineWidth = 3; g.strokeStyle = 'rgba(243,239,233,.85)'; g.beginPath(); g.arc(cx, cy, R - 1, 0, 7); g.stroke(); tx.needsUpdate = true;
    }
    pinta(); try { if (document.fonts && document.fonts.load) document.fonts.load(FONTE, txt).then(pinta, () => { }); } catch (e) { }
    const f = info.foto && J.okFoto ? J.okFoto(info.foto) : info.foto; if (f) { const im = new Image(); im.onload = () => { foto = im; pinta(); }; im.src = f; }
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, depthTest: !!o.tapa, depthWrite: false, transparent: true, fog: false, color: 0xe6e6e6 })); s.center.set(0.5, 0); s.position.y = 1.98; return fixa(s, 0.052, W / H, o.longe || 12);
  }
  // microfone de quem esta falando: fica em cima do nome e pulsa (userData.pulso)
  let txMic = null;
  function mic(o) {
    if (!txMic) txMic = J.textura(160, 128, (g, w, h) => {
      const x = w / 2, y = h / 2; g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 12; g.lineCap = 'round'; g.strokeStyle = g.fillStyle = '#7dff9a';
      g.beginPath(); g.moveTo(x - 13, y - 26); g.arc(x, y - 26, 13, Math.PI, 0); g.lineTo(x + 13, y); g.arc(x, y, 13, 0, Math.PI); g.closePath(); g.fill();
      g.lineWidth = 6; g.beginPath(); g.arc(x, y - 2, 24, 0.1, Math.PI - 0.1); g.stroke(); g.beginPath(); g.moveTo(x, y + 24); g.lineTo(x, y + 36); g.moveTo(x - 13, y + 37); g.lineTo(x + 13, y + 37); g.stroke();
      g.lineWidth = 5; for (const [r, a] of [[40, 1], [56, 0.55]]) { g.globalAlpha = a; g.beginPath(); g.arc(x, y - 8, r, -0.62, 0.62); g.stroke(); g.beginPath(); g.arc(x, y - 8, r, Math.PI - 0.62, Math.PI + 0.62); g.stroke(); }
    });
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: txMic, depthTest: false, depthWrite: false, transparent: true, fog: false })); s.center.set(0.5, -1.08); s.position.y = 1.98; s.visible = false; return fixa(s, 0.048, 160 / 128, (o && o.longe) || 16);
  }
  return { nome, mic };
})();
