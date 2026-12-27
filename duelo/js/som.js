// Som do filme. A trilha (musica, golpes e ambiente) toca num <audio> e serve de relogio; cada fala do narrador entra pelo WebAudio no segundo certo.
export class Som {
  constructor() { this.volume = .9; this.narra = true; this.falas = []; this.audio = null; this.ctx = null; this.fonte = null; this.andando = false; this.erro = null; }

  // baixa tudo antes (para poder pular para qualquer ponto) e avisa o progresso de 0 a 1
  async carregar(base, prog = () => { }) {
    const url = base + 'trilha.mp3'; let feito = 0;
    const falas = (async () => {
      try { const l = await (await fetch(base + 'voz/voz.json')).json(); this.falas = await Promise.all(l.map(async f => ({ ...f, dados: await (await fetch(base + 'voz/' + f.arq)).arrayBuffer() }))); } catch (e) { this.semNarracao = true; }
    })();
    let fonte = url;
    try {
      const r = await fetch(url); if (!r.ok) throw new Error('trilha ' + r.status); const total = +r.headers.get('content-length') || 12.0e6, partes = [];
      if (r.body?.getReader) { const l = r.body.getReader(); for (; ;) { const { done, value } = await l.read(); if (done) break; partes.push(value); feito += value.length; prog(Math.min(.99, feito / total)); } } else partes.push(await r.arrayBuffer());
      fonte = URL.createObjectURL(new Blob(partes, { type: 'audio/mpeg' }));
    } catch (e) { fonte = url; }                       // nao deu para baixar inteira: toca direto do endereco
    await falas; const a = this.audio = new Audio(); a.preload = 'auto'; a.src = fonte; a.volume = this.volume; a.addEventListener('error', () => { this.erro = 'A trilha não abriu.'; });
    a.addEventListener('playing', () => { this.andando = true; }); for (const e of ['waiting', 'ended', 'seeking']) a.addEventListener(e, () => { this.andando = false; }); a.addEventListener('pause', () => { if (!a.paused) return; this.andando = false; if (!this.euParei) this.aoPararSozinho?.(); });      // o aviso chega atrasado: se ja voltou a tocar, ignora a.addEventListener('seeked', () => { if (!a.paused) this.andando = true; });
    prog(1);
  }

  // chamar dentro de um clique: e o que os navegadores exigem para liberar o som
  async ligar() {
    if (!this.ctx) try {
      const C = window.AudioContext || window.webkitAudioContext; this.ctx = new C(); this.saida = this.ctx.createGain(); this.saida.gain.value = this.volume; this.saida.connect(this.ctx.destination);
      for (const f of this.falas) this.ctx.decodeAudioData(f.dados.slice(0)).then(b => { f.som = b; f.dados = null; }, () => { });
    } catch (e) { this.semNarracao = true; }
    this.ctx?.resume?.().catch(() => { });
  }
  // devolve 'ok', 'bloqueado' (o navegador quer outro clique) ou 'mudo' (a trilha nao abriu)
  async tocar(T) {
    this.ctx?.resume?.().catch(() => { }); const a = this.audio; if (!a || this.erro) return 'mudo'; this.euParei = false;
    try { if (Math.abs(a.currentTime - T) > .12) a.currentTime = T; await a.play(); this.andando = true; return 'ok'; } catch (e) { return e.name === 'AbortError' ? 'ok' : e.name === 'NotAllowedError' ? 'bloqueado' : (this.erro = e.name, 'mudo'); }
  }
  parar() { this.euParei = true; this.audio?.pause(); this.andando = false; this.calar(); }
  pular(T) { this.calar(); if (this.audio) try { this.audio.currentTime = T; } catch (e) { } }
  get tempo() { return this.audio && !this.erro ? this.audio.currentTime : null; }
  mudarVolume(v) { this.volume = v; if (this.audio) this.audio.volume = v; if (this.saida) this.saida.gain.setTargetAtTime(v, this.ctx.currentTime, .03); }
  calar() { const f = this.fonte; if (!f) return; this.fonte = null; try { f.g.gain.setTargetAtTime(0, this.ctx.currentTime, .025); f.s.stop(this.ctx.currentTime + .15); } catch (e) { } }

  // a cada quadro: comeca a fala que cabe neste instante (inclusive no meio dela, depois de um pulo)
  quadro(T) {
    if (!this.narra || !this.ctx) { if (this.fonte) this.calar(); return; }
    if (this.fonte && (T < this.fonte.f.T - .05 || T > this.fonte.f.T + this.fonte.f.dur + .1)) this.calar();
    for (const f of this.falas) {
      const d = T - f.T; if (d < 0 || d > f.dur - .25 || !f.som || this.fonte?.f === f) continue; this.calar();
      const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); s.buffer = f.som; g.gain.value = f.g ?? 1; s.connect(g).connect(this.saida); s.start(0, d < .06 ? 0 : d); this.fonte = { s, g, f }; break;
    }
  }
}
