// esconde.js — entrar e sair dos esconderijos. O armario abre as portas, voce entra com a lanterna acesa, vira, apaga a luz e
// elas se fecham; embaixo da cama voce se deita e escorrega de costas. O estado do jogo (escondido ou nao) muda na hora, como
// sempre foi: aqui so andam a camera, as portas e a luz. As portas tambem se mexem quando quem se esconde e um amigo.
window.J = window.J || {};
J.esconde = (() => {
  const PI = Math.PI, V = () => new THREE.Vector3(), lim = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, x) => { x = lim((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, volta = a => { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; };
  const p0 = V(), pm = V(), pf = V(), tirada = V(), andando = [], $ = id => document.getElementById(id);
  // [comeca, termina, angulo, som]: abre, espera voce passar e fecha
  const ENTRA = [[0.16, 0.46, 1.78, 'range'], [0.80, 1.14, 0, 'range2'], [1.14, 1.16, 0, 'fecha']], SAI = [[0, 0.24, 1.72, 'range'], [0.62, 1.02, 0, 'range2'], [1.02, 1.04, 0, 'fecha']], ARROMBA = [[0, 0.10, 2.05, 'bate']];
  let A = null, tTirada = 9, tFresta = 0, lugar = null;
  function som(e, q) {
    const a = J.audio; if (!a || !a.som) return; const p = { x: e.entrada.x, y: e.entrada.y + 1.2, z: e.entrada.z };
    if (q === 'range') a.som('rangido', p, 0.30); else if (q === 'range2') a.som('rangido', p, 0.16); else if (q === 'fecha') a.som('gaveta', p, 0.22); else if (q === 'bate') a.som('batida', p, 1);
  }
  function mexe(e, passos) { if (!e || !e.abre) return; const i = andando.findIndex(q => q.e === e); if (i >= 0) andando.splice(i, 1); andando.push({ e, passos, t: 0, k: 0, de: e._ang || 0, tocou: false }); }
  function fresta(v) { const f = $('frestas'); if (f) f.style.opacity = v; }
  // o jogo ja mudou o estado; 'cam' ainda esta onde estava
  function comeca(tipo, e, cam, P) {
    if (e.dentro) e.dentro(tipo === 'entra'); // (arbusto: as folhas em volta do rosto)
    const nada = e.tipo === 'armario' && !e.abre; tFresta = 0; if (tTirada < 0.05) { A = null; fresta(''); return; } // (arrancada do esconderijo: a cena da captura cuida da camera)
    A = nada ? null : { tipo, e, t: 0, y0: cam.rotation.y, x0: cam.rotation.x, luz: tipo === 'entra' && !!P.lanternaAntes, calmo: !(J.cfg && J.cfg.d.tremor), dur: tipo === 'entra' ? (e.abre ? 1.16 : e.tipo === 'cama' ? 0.98 : 0.62) : e.abre ? 0.66 : e.tipo === 'cama' ? 0.80 : 0.45 };
    p0.copy(cam.position); mexe(e, tipo === 'entra' ? ENTRA : SAI); fresta(tipo === 'entra' && A ? 0 : ''); if (tipo === 'sai' && $('frestas')) { $('frestas').className = ''; }
    if (e.tipo === 'cama' && J.audio && J.audio.som) J.audio.som('deslize', null, 0.35);
  }
  // depois que o jogo poe a camera no lugar final: traz ela de onde estava ate la
  function camera(dt, cam) {
    if (!A) return; A.t += dt; const t = A.t, e = A.e, d = A.dur; if (t >= d) { if (A.tipo === 'entra') fresta(''); A = null; return; }
    pf.copy(cam.position); const yf = cam.rotation.y, xf = cam.rotation.x, zf = cam.rotation.z; let y, x = xf, z = zf;
    if (A.tipo === 'entra') {
      if (e.abre && !A.calmo) { // de frente para o armario; entra; vira passando pelas roupas penduradas; a porta fecha
        pm.set(e.meio.x, e.meio.y, e.meio.z); const a = sm(0.14, 0.54, t), b = sm(0.46, 0.94, t), ya = e.yaw + PI, g = sm(0, 0.30, t), v = sm(0.50, 1.06, t), y1 = A.y0 + volta(ya - A.y0) * g;
        cam.position.lerpVectors(p0, pm, a).lerp(pf, b); cam.position.y -= 0.055 * Math.sin(PI * sm(0.30, 0.86, t)) + 0.012 * Math.sin(t * 13) * a * (1 - b);
        y = y1 + (ya - PI + volta(yf - (ya - PI)) - ya) * v; if (g < 1) y = y1; x = A.x0 + (-0.10 - A.x0) * g; x += (xf - x) * v; z = zf - 0.07 * Math.sin(PI * v);
      } else if (e.tipo === 'cama' && !A.calmo) { // ajoelha, deita olhando para fora e escorrega de costas
        pm.set(e.entrada.x, e.entrada.y + 0.40, e.entrada.z); const a = sm(0, 0.46, t), b = sm(0.38, 0.94, t), v = sm(0.04, 0.56, t); cam.position.lerpVectors(p0, pm, a).lerp(pf, b);
        y = A.y0 + volta(yf - A.y0) * v; x = A.x0 + (xf - A.x0) * v - 0.42 * Math.sin(PI * sm(0, 0.62, t)); z = zf + 0.20 * Math.sin(PI * sm(0.12, 0.90, t));
      } else { const v = sm(0, d * 0.9, t); cam.position.lerpVectors(p0, pf, v); if (!A.calmo) cam.position.y -= 0.10 * Math.sin(PI * v); y = A.y0 + volta(yf - A.y0) * v; x = A.x0 + (xf - A.x0) * v; }
      fresta(sm(d - 0.36, d, t).toFixed(2));
    } else {
      const v = e.abre ? sm(0.12, d, t) : sm(0, d, t);
      if (e.tipo === 'cama' && !A.calmo) { pm.set(e.saida.x, e.saida.y + 0.32, e.saida.z); cam.position.lerpVectors(p0, pm, sm(0, 0.46, t)).lerp(pf, sm(0.34, d, t)); z = zf - 0.16 * Math.sin(PI * sm(0, 0.7, t)); } else cam.position.lerpVectors(p0, pf, v);
      y = A.y0 + volta(yf - A.y0) * v; x = A.x0 + (xf - A.x0) * v;
    }
    cam.rotation.set(x, y, z, 'YXZ');
  }
  return {
    entrar(e, cam, P) { comeca('entra', e, cam, P); }, sair(e, cam, P) { comeca('sai', e, cam, P); }, camera,
    // a lanterna so apaga depois que voce entrou
    luz() { if (!A || !A.luz) return false; if (A.t < (A.e.abre ? 0.82 : A.dur * 0.55)) return true; A.luz = false; if (J.audio && J.audio.clique) J.audio.clique(); return false; },
    // ela te achou la dentro: as portas voam e a camera sai do lugar onde estava (motor/37_captura.js)
    arromba(e, cam) { tirada.copy(cam.position); tTirada = 0; lugar = e; A = null; mexe(e, ARROMBA); },
    get tirada() { return tTirada < 0.5 ? tirada : null; }, get lugar() { return tTirada < 0.5 ? lugar : null; },
    outro(r, casa) { if (r.h === r._hh) return; const de = r._hh; r._hh = r.h; if (de === undefined) return; if (r.h >= 0) mexe(casa.esconderijos[r.h], ENTRA); else if (de >= 0) mexe(casa.esconderijos[de], SAI); },
    quadro(dt, parado) { // todo quadro, mesmo nas cenas
      if (parado && A) { A = null; fresta(''); } tTirada += dt;
      for (let i = andando.length - 1; i >= 0; i--) {
        const b = andando[i]; b.t += dt; let [t0, t1, alvo, s] = b.passos[b.k]; if (!b.tocou && b.t >= t0) { b.tocou = true; som(b.e, s); }
        const v = b.de + (alvo - b.de) * sm(t0, t1, b.t); if (v !== b.e._ang) b.e.abre(b.e._ang = v);
        if (b.t >= t1) { b.de = alvo; b.tocou = false; if (++b.k >= b.passos.length) andando.splice(i, 1); }
      }
    },
    limpar() { A = null; andando.length = 0; tTirada = 9; fresta(''); }, get ativo() { return !!A; }, _: { mexe, ENTRA, SAI, ARROMBA }
  };
})();
