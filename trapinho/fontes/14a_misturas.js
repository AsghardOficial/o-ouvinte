/* ============================================================================
   14a_misturas: a sala das misturas. Copos, frasco, tigela, panela no fogao e
   forma gelada, todos vazios, esperando os ingredientes. O botao lava tudo.
   ========================================================================== */
mapaLab('misturas', {
  num: 3, mini: { boneco: [38, 34], frente(q, c) { q.r(6, c - 11, 10, 11, '#a9dcd6').r(8, c - 11, 6, 9, '#2f86ee').r(8, c - 6, 6, 4, '#3fc06a'); q.r(21, c - 9, 9, 9, '#a9dcd6').r(23, c - 9, 5, 7, '#ff6ab8'); q.r(47, c - 8, 12, 6, '#9dafba').r(49, c - 8, 8, 4, '#8d5940').r(47, c - 2, 12, 2, '#e8501a'); q.r(63, c - 7, 9, 5, '#9dafba').r(65, c - 7, 5, 3, '#ffc05a').r(63, c - 2, 9, 2, '#74a0c0'); } },
  nome: 'Misturas', dica: 'Toque 2 vezes no fogão para acender. Com a Mão, pegue a tigela e segure em cima da panela para derramar.', musica: 'lab', nasce: [192],
  monta() {
    sala(); bloco(18, 168, 166, 193, PAREDE); bloco(218, 168, 366, 193, PAREDE); const t0 = tamanho; tamanho = 3; fazPote(35, 120, v => 10 + v * 3, 34, VIDRO); fazPote(138, 120, () => 24, 42, VIDRO); tamanho = 2; ITEM.v_tigela.toca(81, 120); tamanho = 3; ITEM.v_balao.toca(246, 120); ITEM.v_forma.toca(341, 120); ITEM.v_fogao.toca(298, 120); tamanho = t0;
    maquina({ bot: [[192, 92]], toca(x, y) { if (!noBotao(x, y, 192, 92)) return false; for (let i = 0; i < N; i++) { const t = TIPO[mat[i]], m = mat[i]; if (m && m !== PAREDE && ![VIDRO, LOUCA, METAL, FOGAO, FREEZER].includes(m) && t !== T_VAZIO) { tira(i); tem[i] = clima.temp; } } limpaManchas(); som('agua', x, .8); som('tecla', x, .8); return true; }, desenha() { botaoLuz(192, 92, '#5cb8ff'); } });
  },
  fundo(q) {
    paredeLab(q, {}); for (const x of [66, 192, 318]) lampadaLab(q, x); painelLab(q, 192, 92, true); relogioLab(q, 192, 52);
    const pote = (x, y, w, h, c) => { caixaP(q, x, y - h, w, h, '#2a3a52'); caixaP(q, x + 1, y - h + 3, w - 2, h - 4, c); caixaP(q, x + 1, y - h + 3, 1, h - 4, vezes(hex(c), 1.3)); caixaP(q, x + 1, y - h - 2, w - 2, 2, '#8a6a48'); };
    for (const [x, y, w] of [[24, 74, 118], [24, 104, 118], [244, 74, 118], [244, 104, 118]]) { caixaP(q, x, y, w, 3, '#5a4636'); caixaP(q, x, y, w, 1, '#7d644c'); caixaP(q, x + 8, y + 3, 2, 4, '#3a2e26'); caixaP(q, x + w - 10, y + 3, 2, 4, '#3a2e26'); }
    const C = ['#a83a44', '#b88a2c', '#2f62a8', '#3a8a50', '#a8508a', '#6a4496', '#b06a2c', '#c8c4bc', '#5a3a28', '#3a8a90']; let k = 0; for (const [x0, y] of [[28, 74], [28, 104], [248, 74], [248, 104]]) for (let x = x0; x < x0 + 104;) { const w = 8 + (k * 5) % 6, h = 12 + (k * 7) % 9; pote(x, y, w, h, C[(k * 3) % 10]); x += w + 3 + k % 3; k++; }
    concretoLab(q); for (const x0 of [18, 218]) { for (let x = x0 + 5; x < x0 + 140; x += 48) { caixaP(q, x, 176, 43, 17, '#4a4f58'); caixaP(q, x + 1, 177, 41, 15, '#5f656f'); caixaP(q, x + 1, 177, 41, 1, '#7c838e'); caixaP(q, x + 17, 181, 9, 2, '#2e3238'); } caixaP(q, x0, 168, 149, 2, '#c9ccd2'); caixaP(q, x0, 170, 149, 2, '#3c4048'); }
  },
});
