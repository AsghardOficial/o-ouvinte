// O cinema: carrega o filme, toca, pausa, pula, mostra os capitulos e ajusta a qualidade sozinho.
import { Filme, QUALIDADES, DEGRAUS } from './filme.js';
import { CENARIOS, ATOS, CAPA } from './roteiros.js';
import { Som } from './som.js';
import { Letreiro } from './letreiro.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)], corpo = document.body, tela = $('#tela');
const guarda = {      // o que o aparelho lembra (se o navegador deixar)
  ler(k, d) { try { const v = localStorage.getItem('duelo.' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  gravar(k, v) { try { localStorage.setItem('duelo.' + k, JSON.stringify(v)); } catch (e) { } },
};
const CAPS = [
  ['prologo', 'Prólogo', 'A noite e o sino'], ['primeiro', 'I. Primeiro toque', 'O lago das estacas'], ['bambuzal', 'II. Bambuzal', 'A caçada em silêncio'],
  ['papel', 'III. Página em branco', 'O mundo de nanquim'], ['torre', 'IV. A torre dos mil sinos', 'Cada golpe é música'], ['tempestade', 'V. Tempestade', 'Dentro da nuvem'],
  ['mare', 'VI. Maré preta', 'A noite inteira'], ['final', 'VII. Ponto final', 'Só mais um golpe'], ['epilogo', 'Epílogo', 'O amanhecer'],
];
const prende = (x, a, b) => Math.max(a, Math.min(b, x));
const hora = (x) => { const s = Math.floor(x + .02); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const celular = matchMedia('(pointer: coarse)').matches || Math.min(screen.width, screen.height) < 700;
const FIXO = { alta: DEGRAUS[0], media: DEGRAUS[2], leve: DEGRAUS[4] };

const prefs = { q: guarda.ler('q', 'auto'), volume: guarda.ler('volume', 90), narra: guarda.ler('narra', true), textos: guarda.ler('textos', true) }; if (prefs.q !== 'auto' && !FIXO[prefs.q]) prefs.q = 'auto';
const som = new Som(); som.volume = prefs.volume / 100; som.narra = prefs.narra;
const letreiro = new Letreiro($('#letreiro')); letreiro.ligado = prefs.textos;
let filme = null, pronto = false, estado = 'capa', tocando = false, T = 0, tCapa = 1.6, antes = 0, redesenhar = false, irA = null, escondeEm = 0, sobreControles = false;
const giro = { az: 0, el: 0, zoom: 1 };

/* ---------- tamanho e qualidade ---------- */
let degrau = celular ? 4 : 2, media = 17, lentos = 0, rapidos = 0, quer = -1, querDesde = 0; const falhou = {};      // falhou: degraus que este aparelho nao aguentou, e quando
function ajustar() {
  const W = innerWidth, H = innerHeight, w = Math.min(W, H * 16 / 9); document.documentElement.style.setProperty('--w', w + 'px'); if (!pronto) return;
  const naCapa = estado === 'capa', l = naCapa ? W : w, a = naCapa ? H : w * 9 / 16, dpr = Math.min(2, devicePixelRatio || 1);
  filme.capa.enquadra(l / a); filme.degrau(prefs.q === 'auto' ? DEGRAUS[degrau] : FIXO[prefs.q], l * dpr, a * dpr); redesenhar = true;
}
addEventListener('resize', ajustar);
// se o aparelho engasga, desce um degrau; se sobra folga por um bom tempo, tenta subir. A troca acontece num corte de camera
function medir(dt, agora) {
  media += (dt * 1000 - media) * .05; if (prefs.q !== 'auto') return;
  if (quer >= 0) { if (estado === 'capa' || filme.camera.cortou || agora - querDesde > 1500) { degrau = quer; quer = -1; media = 18; lentos = rapidos = 0; ajustar(); } return; }
  if (media > 24) { lentos += dt; rapidos = 0; } else if (media < 17.6) { rapidos += dt; lentos = 0; } else lentos = rapidos = 0;
  if (lentos > 1.2 && degrau < DEGRAUS.length - 1) { falhou[degrau] = agora; quer = Math.min(DEGRAUS.length - 1, degrau + (media > 45 ? 2 : 1)); querDesde = agora; }
  else if (rapidos > 10 && degrau > 0 && agora - (falhou[degrau - 1] ?? -1e9) > 120000) { quer = degrau - 1; querDesde = agora; }
}

/* ---------- quadro a quadro ---------- */
function desenhar(forca) {
  if (estado === 'capa') { filme.giro = null; filme.quadro(filme.capa.T0 + tCapa, forca); return; }
  filme.giro = tocando ? null : giro; filme.quadro(T, forca); const a = filme.ato; letreiro.quadro(a, T - a.T0, filme.v.papel > .5); atualizarBarra();
}
function laco(agora) {
  requestAnimationFrame(laco); const passou = (agora - antes) / 1000; if (passou < .0108) return;      // telas de 120 Hz ou mais: nao passa de uns 75 quadros por segundo
  antes = agora; if (!pronto || document.hidden) return; const dt = Math.min(.1, passou); filme.dtR = dt;
  if (irA !== null) { const t = irA; irA = null; pular(t); }
  if (estado === 'capa') { tCapa = (tCapa + dt) % 230; desenhar(); medir(dt, agora); return; }
  if (!tocando) { if (redesenhar) { redesenhar = false; desenhar(); } return; }
  relogio(dt); if (T >= filme.dur - .05) { terminar(); return; }
  som.quadro(T); desenhar(); medir(dt, agora);
  if (agora > escondeEm && !sobreControles && !$('.painel:not([hidden])')) { corpo.classList.remove('mostra'); $('#quadro').classList.add('escondido'); }
}
// a trilha manda no tempo; entre uma leitura e outra o filme anda pelo relogio do aparelho, para nao tremer
function relogio(dt) {
  const s = som.tempo; if (s === null) { T += dt; return; } if (!som.andando) return;
  T += dt; const e = s - T; if (Math.abs(e) > .2) T = s; else T += e * Math.min(1, dt * 3);
}

/* ---------- tocar, pausar, pular ---------- */
function mostrar() { escondeEm = performance.now() + 2800; corpo.classList.add('mostra'); $('#quadro').classList.remove('escondido'); }
function parado(sim) { corpo.classList.toggle('pausado', sim); $('#tocar').setAttribute('aria-label', sim ? 'Tocar' : 'Pausar'); if (sim) mostrar(); }
let avisouMudo = false;
async function tocar() {
  if (estado !== 'filme' || tocando) return; giro.az = giro.el = 0; giro.zoom = 1; $('#dica').hidden = true; tocando = true; parado(false); mostrar(); segurarTela(true);
  const r = await som.tocar(T);
  if (r === 'bloqueado') { tocando = false; parado(true); avisar('O navegador segurou o som. Clique em Tocar para continuar.'); }
  else if (r === 'mudo' && !avisouMudo) { avisouMudo = true; avisar('A trilha não abriu neste navegador. O filme segue sem som.'); }
}
function pausar(dica = true) { if (!tocando) return; tocando = false; som.parar(); parado(true); segurarTela(false); redesenhar = true; guarda.gravar('posicao', T); if (dica) { $('#dica').hidden = false; clearTimeout(pausar.t); pausar.t = setTimeout(() => { $('#dica').hidden = true; }, 4500); } }
const alternar = () => tocando ? pausar() : tocar();
function pular(t) { T = prende(t, 0, filme.dur - .1); giro.az = giro.el = 0; giro.zoom = 1; letreiro.limpar(); som.pular(T); desenhar(true); mostrar(); guarda.gravar('posicao', T); }
async function comecar(t = 0) {
  if (!pronto) return; som.ligar(); estado = 'filme'; corpo.classList.remove('capa'); fecharPaineis(); avisar(''); ajustar(); pular(t); await tocar();
}
function voltarCapa(txt = 'Começar') {
  tocando = false; som.parar(); segurarTela(false); letreiro.limpar(); fecharPaineis(); estado = 'capa'; tCapa = 0; corpo.classList.add('capa'); corpo.classList.remove('mostra', 'pausado'); $('#dica').hidden = true; $('#quadro').classList.remove('escondido'); $('#comecarTxt').textContent = txt; lembrar(); ajustar();
}
function terminar() { guarda.gravar('posicao', 0); voltarCapa('Assistir de novo'); $('#comecar').focus({ preventScroll: true }); }
function lembrar() { const p = guarda.ler('posicao', 0), b = $('#continuar'); b.hidden = !(p > 15 && p < 590); if (!b.hidden) { b.textContent = 'Continuar de ' + hora(p); b.onclick = () => comecar(p); } }
function avisar(txt, botao, acao) {
  const a = $('#aviso'); clearTimeout(avisar.t); a.textContent = txt; if (botao) { const b = document.createElement('button'); b.type = 'button'; b.textContent = botao; b.onclick = acao; a.append(' ', b); } else if (txt) avisar.t = setTimeout(() => { a.textContent = ''; }, 6000);
}
som.aoPararSozinho = () => { if (!tocando) return; if (T > filme.dur - 1) terminar(); else pausar(false); };      // fone desconectado, tecla de midia do teclado, ligacao...
let trava = null; async function segurarTela(sim) { try { if (sim) trava ||= await navigator.wakeLock?.request('screen'); else { await trava?.release(); trava = null; } } catch (e) { trava = null; } }      // a tela do celular nao apaga no meio do filme

/* ---------- barra de tempo ---------- */
let ultimoS = -1, gravou = 0;
function atualizarBarra() {
  $('#cabeca').style.setProperty('--t', T / filme.dur); const k = filme.achar(T);
  $$('#trilho i').forEach((i, n) => { const a = filme.atos[n]; i.style.setProperty('--c', prende((T - a.T0) / a.dur, 0, 1)); i.classList.toggle('aqui', n === k); });
  const s = Math.floor(T); if (s === ultimoS) return; ultimoS = s;
  $('#tempo').innerHTML = `${hora(T)} <small>de ${hora(filme.dur)}</small>`; $('#onde').textContent = CAPS[k][1]; const l = $('#linha'); l.setAttribute('aria-valuenow', s); l.setAttribute('aria-valuetext', `${hora(T)}, ${CAPS[k][1]}`);
  if (tocando && Math.abs(s - gravou) >= 5) { gravou = s; guarda.gravar('posicao', T); }
}
function montarCapitulos() {
  $('#trilho').replaceChildren(...CAPS.map((c, k) => { const i = document.createElement('i'); i.style.setProperty('--f', filme.atos[k].dur); return i; }));
  $('#listaCap').replaceChildren(...CAPS.map(([id, nome, sub], k) => {
    const a = filme.atos[k], li = document.createElement('li'), b = document.createElement('button'); b.type = 'button'; b.innerHTML = `<span class="mini" style="background-image:url(img/cap-${id}.jpg)"></span><span><b>${nome}</b><small>${sub}</small></span><time>${hora(a.T0)}</time>`;
    b.onclick = () => irCapitulo(k); li.append(b); return li;
  }));
}
function irCapitulo(k) { const t = filme.atos[k].T0 + (k ? .02 : 0); fecharPaineis(); if (estado === 'capa') comecar(t); else { const ia = tocando; if (ia) { tocando = false; som.parar(); } pular(t); tocar(); } }
const linha = $('#linha'); let arrastando = false, tocava = false;
const tempoDe = (e) => { const r = linha.getBoundingClientRect(); return prende((e.clientX - r.left) / r.width, 0, 1) * filme.dur; };
function espiar(e) {
  const t = tempoDe(e), esp = $('#espia'), r = linha.getBoundingClientRect(), n = Math.min(99, Math.floor(t / filme.dur * 100)); esp.hidden = false; esp.style.left = prende(e.clientX - r.left, 88, r.width - 88) + 'px';
  const i = $('#espiaImg').style; i.backgroundImage = 'url(img/espia.jpg)'; i.backgroundPosition = `${n % 10 / 9 * 100}% ${Math.floor(n / 10) / 9 * 100}%`; $('#espiaCap').textContent = CAPS[filme.achar(t)][1]; $('#espiaT').textContent = hora(t);
}
linha.addEventListener('pointerdown', e => { if (!pronto) return; arrastando = true; tocava = tocando; if (tocando) { tocando = false; som.parar(); } try { linha.setPointerCapture(e.pointerId); } catch (x) { } irA = tempoDe(e); espiar(e); });
linha.addEventListener('pointermove', e => { if (!pronto) return; if (arrastando) { irA = tempoDe(e); mostrar(); } if (arrastando || e.pointerType !== 'touch') espiar(e); });
function soltar() { $('#espia').hidden = true; if (!arrastando) return; arrastando = false; if (irA !== null) { const t = irA; irA = null; pular(t); } if (tocava) tocar(); }
linha.addEventListener('pointerup', soltar); linha.addEventListener('pointercancel', soltar); linha.addEventListener('pointerleave', () => { if (!arrastando) $('#espia').hidden = true; });
function saltar(d) { const ia = tocando; if (ia) { tocando = false; som.parar(); } pular(T + d); if (ia) tocar(); }

/* ---------- pausado: arrastar para olhar em volta ---------- */
const dedos = new Map(); let moveu = 0, pinca = 0;
tela.addEventListener('pointerdown', e => { dedos.set(e.pointerId, [e.clientX, e.clientY]); try { tela.setPointerCapture(e.pointerId); } catch (x) { } moveu = 0; pinca = 0; });
tela.addEventListener('pointermove', e => {
  const d = dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d[0], dy = e.clientY - d[1]; dedos.set(e.pointerId, [e.clientX, e.clientY]); moveu += Math.abs(dx) + Math.abs(dy); if (estado !== 'filme' || tocando) return;
  if (dedos.size === 2) { const [a, b] = [...dedos.values()], n = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinca) giro.zoom = prende(giro.zoom * pinca / n, .4, 2.6); pinca = n; } else { giro.az -= dx * .006; giro.el = prende(giro.el + dy * .004, -1, 1.2); }
  redesenhar = true;
});
tela.addEventListener('pointerup', e => {
  dedos.delete(e.pointerId); if (estado !== 'filme' || moveu >= 8) return; if ($('.painel:not([hidden])')) return fecharPaineis();
  if (e.pointerType === 'touch' && tocando && !corpo.classList.contains('mostra')) mostrar(); else alternar();      // no celular, o primeiro toque so mostra os botoes
});
tela.addEventListener('pointercancel', e => dedos.delete(e.pointerId));
tela.addEventListener('wheel', e => { if (estado === 'filme' && !tocando) { e.preventDefault(); giro.zoom = prende(giro.zoom * (1 + Math.sign(e.deltaY) * .08), .4, 2.6); redesenhar = true; } }, { passive: false });

/* ---------- paineis, botoes e teclado ---------- */
let voltaFoco = null;
function fecharPaineis() { const tinha = $('.painel:not([hidden])'); $$('.painel').forEach(p => { p.hidden = true; }); for (const id of ['#abreCapitulos', '#abreAjustes']) $(id).setAttribute('aria-expanded', 'false'); if (tinha && tinha.contains(document.activeElement)) voltaFoco?.focus?.(); if (estado === 'filme' && pronto) mostrar(); }
function abrir(id, botao) {
  const p = $(id), abrindo = p.hidden; fecharPaineis(); if (!abrindo) return; voltaFoco = botao; p.hidden = false; if (botao.hasAttribute('aria-expanded')) botao.setAttribute('aria-expanded', 'true');
  if (id === '#capitulos' && pronto) { const k = estado === 'filme' ? filme.achar(T) : -1; $$('#listaCap button').forEach((b, i) => b.setAttribute('aria-current', i === k)); } p.querySelector('.fechar').focus({ preventScroll: true });
}
$('#comecar').onclick = () => comecar(0); $('#tocar').onclick = alternar; $('#abreCapitulos').onclick = e => abrir('#capitulos', e.currentTarget); $('#abreCapitulos0').onclick = e => abrir('#capitulos', e.currentTarget); $('#abreAjustes').onclick = e => abrir('#ajustes', e.currentTarget);
$$('[data-fecha]').forEach(b => { b.onclick = fecharPaineis; }); $('#aoInicio').onclick = () => { guarda.gravar('posicao', T); voltarCapa(); };
$('#cheia').onclick = async () => {
  const d = document; try { if (d.fullscreenElement || d.webkitFullscreenElement) await (d.exitFullscreen || d.webkitExitFullscreen).call(d); else { const p = $('#palco'), f = p.requestFullscreen || p.webkitRequestFullscreen; if (!f) throw 0; await f.call(p); screen.orientation?.lock?.('landscape').catch(() => { }); } } catch (e) { avisar(celular ? 'Vire o aparelho de lado para ver maior.' : 'Este navegador não liberou a tela cheia aqui.'); }
};
for (const ev of ['fullscreenchange', 'webkitfullscreenchange']) document.addEventListener(ev, () => { const c = !!(document.fullscreenElement || document.webkitFullscreenElement); corpo.classList.toggle('cheio', c); $('#cheia').setAttribute('aria-label', c ? 'Sair da tela cheia' : 'Tela cheia'); ajustar(); });
$('#quadro').addEventListener('pointermove', e => { if (estado === 'filme' && e.pointerType !== 'touch') mostrar(); });
for (const [ev, v] of [['pointerenter', true], ['pointerleave', false]]) $('#controles').addEventListener(ev, e => { if (e.pointerType !== 'touch') sobreControles = v; });
$('#controles').addEventListener('focusin', mostrar); $('#controles').addEventListener('pointerdown', mostrar);
$('#volume').value = prefs.volume; $('#volume').oninput = e => { prefs.volume = +e.target.value; som.mudarVolume(prefs.volume / 100); guarda.gravar('volume', prefs.volume); };
$('#narra').checked = prefs.narra; $('#narra').onchange = e => { som.narra = prefs.narra = e.target.checked; guarda.gravar('narra', prefs.narra); if (!som.narra) som.calar(); };
$('#textos').checked = prefs.textos; $('#textos').onchange = e => { letreiro.ligado = prefs.textos = e.target.checked; guarda.gravar('textos', prefs.textos); redesenhar = true; };
$$('input[name=q]').forEach(r => { r.checked = r.value === prefs.q; r.onchange = () => { prefs.q = r.value; guarda.gravar('q', r.value); media = 18; ajustar(); }; });
setInterval(() => { if (pronto && !$('#ajustes').hidden) $('#medida').textContent = `Agora: ${filme.motor.h} linhas de imagem` + (tocando || estado === 'capa' ? `, ${Math.round(1000 / media)} quadros por segundo.` : '.'); }, 500);
addEventListener('keydown', e => {
  if (e.key === 'Escape') return fecharPaineis(); if (estado !== 'filme' || !pronto || e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.('input')) return; const k = e.key.toLowerCase();
  if ((k === ' ' && !e.target.matches?.('button')) || k === 'k') { e.preventDefault(); alternar(); } else if (k === 'arrowleft') { e.preventDefault(); saltar(-5); } else if (k === 'arrowright') { e.preventDefault(); saltar(5); } else if (k === 'f') $('#cheia').click(); else if (k === 'n') $('#narra').click(); else if (/^[1-9]$/.test(k)) irCapitulo(+k - 1);
});
document.addEventListener('visibilitychange', () => { if (document.hidden) pausar(false); });
tela.addEventListener('webglcontextlost', e => { e.preventDefault(); pausar(false); pronto = false; avisar('A placa de vídeo parou o desenho.', 'Recarregar', () => location.reload()); });
if ('mediaSession' in navigator) try { navigator.mediaSession.metadata = new MediaMetadata({ title: 'O Silêncio e o Sino', artist: 'Breu contra Bronze' }); navigator.mediaSession.setActionHandler('play', () => tocar()); navigator.mediaSession.setActionHandler('pause', () => pausar()); } catch (e) { }

/* ---------- abertura ---------- */
ajustar();
// se a pagina for atualizada com alguem assistindo, o filme volta parado no mesmo ponto
const volta = new Promise(r => { const h = window.claude?.hot; if (!h) return r({}); h.snapshot?.(() => ({ T, estado })); if (h.ready) { h.ready(d => r(d || {})); setTimeout(() => r({}), 3000); } else r(h.data || {}); });
(async () => {
  const passo = $('#passo'); let pf = 0, ps = 0; const barra = () => $('#comecar').style.setProperty('--p', (pf * .7 + ps * .3).toFixed(3));
  try { filme = new Filme(tela, { ...QUALIDADES[celular || prefs.q === 'leve' ? 'leve' : 'alta'] }); } catch (e) { console.error(e); $('#comecarTxt').textContent = 'Sem 3D'; passo.textContent = 'Este navegador não conseguiu ligar o 3D (WebGL 2). Tente no Chrome, no Edge ou no Safari atualizados.'; return; }
  try {
    const trilha = som.carregar('som/', p => { ps = p; barra(); }); await filme.carregar({ CENARIOS, ATOS, CAPA }, (p, txt) => { pf = p; barra(); passo.textContent = txt; }); if (ps < 1) passo.textContent = 'Trazendo a trilha sonora'; await trilha;
    pronto = true; montarCapitulos(); lembrar(); ajustar(); desenhar(true); requestAnimationFrame(laco); $('#comecar').disabled = false; $('#comecarTxt').textContent = 'Começar'; passo.textContent = ''; corpo.classList.remove('carregando');
    const v = await volta; if (v.estado === 'filme' && v.T > 1 && estado === 'capa') { som.ligar(); estado = 'filme'; corpo.classList.remove('capa'); ajustar(); pular(v.T); parado(true); avisar('O filme foi atualizado. Clique em Tocar para continuar.'); }
  } catch (e) { console.error(e); $('#comecarTxt').textContent = 'Não abriu'; passo.textContent = 'O filme não terminou de carregar. Confira a internet e recarregue a página.'; }
})();
window.cinema = { get filme() { return filme; }, som, comecar, tocar, pausar, pular, irCapitulo, get T() { return T; }, get estado() { return estado; }, get degrau() { return degrau; } };
