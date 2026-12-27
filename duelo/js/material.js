// Material unico dos lutadores: um so desenho por personagem, com varios tipos de superficie (pelo, la, bronze,
// pano, corda, olho, pele molhada, faixa, osso, laca, vidro, guelra, couro). O detalhe fino e calculado por pixel.
import * as THREE from './lib/three.js';
import { G } from './ruido.js';

export const uniformesLutador = () => ({
  uEnergia: { value: 0 },                      // poder aceso
  uCorEnergia: { value: new THREE.Color(1, .56, .14) },
  uTinta: { value: 0 },                        // vira tinta (clones, teleporte)
  uDissolver: { value: 0 },                    // some em pingos
  uFlash: { value: 0 },
  uDano: { value: 0 },                         // poeira, riscos e manchas de tinta acumuladas
  uOlhar: { value: new THREE.Vector2() },
  uCorte: { value: 9 },                        // chifre quebrado: mostra so ate esse ponto
  uCorteDe: { value: -9 },
  uRim: { value: 1 },
  uMascara: { value: 0 },                      // 1 = faixa do rosto caiu
  uRachado: { value: 0 },
  uCor: { value: new THREE.Color(1, 1, 1) },
});

export function materialLutador(u = uniformesLutador(), opc = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: .8, metalness: 0, ...opc });
  if (opc.side === THREE.DoubleSide) m.defines = { ...m.defines, COM_REP: '' };
  m.userData.u = u;
  m.customProgramCacheKey = () => 'lutador';
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, G);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aCor; attribute vec4 aMat; attribute vec2 aUv;
      #ifdef COM_REP
      attribute vec3 aRep;
      #endif
      varying vec3 vRep, vTx, vTy; varying vec4 vCorA; varying vec3 vMt; varying vec2 vUvP; flat varying float vTipo;`)
      .replace('#include <skinnormal_vertex>', `#include <skinnormal_vertex>
      #ifdef USE_SKINNING
        vTx = normalMatrix * (skinMatrix * vec4(1., 0., 0., 0.)).xyz; vTy = normalMatrix * (skinMatrix * vec4(0., 1., 0., 0.)).xyz;
      #else
        vTx = normalMatrix[0]; vTy = normalMatrix[1];
      #endif`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vRep = position;
      #ifdef COM_REP
      vRep = aRep;
      #endif
      vCorA = aCor; vTipo = aMat.x; vMt = aMat.yzw / 255.; vUvP = aUv;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler3D;
      uniform sampler3D uR3, uG3, uC3; uniform sampler2D uR2;
      uniform float uTempo, uEnergia, uTinta, uDissolver, uFlash, uDano, uCorte, uCorteDe, uRim, uMascara, uRachado;
      uniform vec3 uCorEnergia, uRimCor, uRimDir, uCor; uniform vec2 uOlhar;
      varying vec3 vRep, vTx, vTy; varying vec4 vCorA; varying vec3 vMt; varying vec2 vUvP; flat varying float vTipo;
      float gAO; vec3 gBrilho, gInc; float gRim, gS, gDh;
      float linha(float x, float w){ float f = fwidth(x) + 1e-5; return 1. - smoothstep(w - f, w + f, abs(x)); }
      vec3 gr(vec3 p){ return texture(uG3, p).rgb * 2. - 1.; }
      vec3 ce(vec3 p){ return texture(uC3, p).rgb * 2. - 1.; }`)
      .replace('#include <color_fragment>', `
      int tp = int(vTipo + .5);
      if (tp == 13 && vRep.x > 0. && (vUvP.y > uCorte || vUvP.y < uCorteDe)) discard;
      if (tp == 15 && uMascara > .5) discard;
      vec3 q = vRep;
      vec4 n1 = texture(uR3, q * 2.1), n2 = texture(uR3, q * 7.3 + .37);
      vec3 base = pow(vCorA.rgb, vec3(2.2)) * uCor;
      gAO = vCorA.a; gBrilho = vec3(0.); gRim = 1.; gInc = vec3(0.); gS = 0.; gDh = 0.;
      float asp = vMt.x, met = vMt.y;
      float perto = 1. - smoothstep(3., 16., vViewPosition.z);
      if (tp == 0 || tp == 19) {                          // pelo curto
        vec3 e1 = vec3(9., 1.5, 9.), e2 = vec3(23., 3.2, 23.);
        if (tp == 19) { e1 = vec3(9., 7., 2.4); e2 = vec3(24., 20., 6.); }
        vec4 f = texture(uR3, q * e1), g = texture(uR3, q * e2 + .5);
        float fio = f.b * .5 + g.b * .5;
        base *= .70 + .60 * fio; base *= .9 + .25 * n1.r;
        gInc = (gr(q * e1) * vec3(1., .16, 1.) * .55 + gr(q * e2 + .5) * vec3(1., .16, 1.) * .45) * .42 * perto;
        asp = mix(asp, .60, g.b * .4); gRim = 1.35;
        if (tp == 19) {                                   // pintura de guerra: ouro na testa e no focinho
          vec2 p = vec2(q.x, q.y - 1.893 + (q.z - .10) * .25);
          float r = length(p * vec2(1., .8));
          float t = (linha(r - .0165, .0018) + 1. - smoothstep(.0050, .0064, r)) * step(1.86, q.y) * step(.04, q.z);
          t += linha(abs(q.x) - .0085, .0019) * smoothstep(1.872, 1.862, q.y) * smoothstep(.224, .214, q.z) * step(1.79, q.y) * step(.10, q.z);
          float dl = abs(q.x) - .070 - (1.80 - q.y) * .1;
          t += linha(dl - .0, .0022) * smoothstep(1.812, 1.806, q.y) * step(1.768, q.y) * step(.06, q.z);
          t = clamp(t, 0., 1.) * (.75 + .4 * n2.r);
          base = mix(base, vec3(.62, .30, .055), t); gBrilho += uCorEnergia * t * uEnergia * 2.2; asp = mix(asp, .42, t);
        }
      } else if (tp == 1) {                               // la
        float g = texture(uR3, q * 15.).b;
        base *= .80 + .26 * n2.a + .16 * g;
        base = mix(base * vec3(.74, .50, .38), base, smoothstep(.22, .86, gAO));
        gInc = (gr(q * 9.) * .34 + gr(q * 22.) * .22) * perto; gRim = 1.25;
      } else if (tp == 2 || tp == 12 || tp == 13 || tp == 14) {   // bronze
        float cel = texture(uR3, q * 5.2).g, fino = texture(uR3, q * 21.).b;
        gInc = (ce(q * 5.2) * .16 + gr(q * 24.) * .05) * perto;
        float vel = smoothstep(.62, .95, n1.r * .55 + (1. - gAO) * .75 + n2.a * .12);
        float marca = 0.;
        if (tp == 12) {                                   // manopla: faixas gravadas
          float v = vUvP.y, a = vUvP.x;
          float f1 = linha(v - .150, .0045) + linha(v - .185, .0045) + linha(v - .435, .004) + linha(v - .465, .004) + linha(v - .60, .006);
          vec2 p = vec2(fract(a * 10.) - .5, (v - .31) * 11.);
          float r = length(p * vec2(1.25, 1.));
          float des = linha(r - .44, .035) + linha(r - .27, .03) + (1. - smoothstep(.07, .11, r));
          des *= step(abs(v - .31), .085);
          marca = clamp(f1 + des, 0., 1.) * step(v, .66);
        } else if (tp == 13) {                            // chifre: sulcos acendem
          float f = fract(vUvP.y * 26. + .06 * sin(vUvP.x * 12.566));
          marca = smoothstep(.80, .87, f) * smoothstep(1., .94, f) * step(vUvP.y, .93);
          vel = max(vel * .6, marca * .5); base *= .62 + .45 * smoothstep(0., .5, vUvP.y);
        } else if (tp == 14) {
          float v = vUvP.y; marca = linha(v - .16, .012) + linha(v - .36, .008) + linha(v - .40, .008);
        }
        marca = clamp(marca, 0., 1.);
        base = mix(base * (.86 + .3 * fino), vec3(.085, .30, .255), vel * .62);
        base *= 1. - marca * .62;
        asp = mix(asp + .10 * fino + cel * .10, .74, vel * .85); met *= 1. - vel * .75;
        if (uRachado > 0.) {
          float t = abs(texture(uR3, q * 3.1 + .2).r - .5) + abs(n2.r - .5) * .35;
          float rr = 1. - smoothstep(.004, .020 * uRachado + .006, t);
          base *= 1. - rr * .9; marca = max(marca, rr * .9);
        }
        float pulso = .75 + .25 * sin(uTempo * 5. - vUvP.y * 14.);
        gBrilho = (uCorEnergia * 2.6 * marca * pulso + uCorEnergia * .07) * uEnergia;
      } else if (tp == 3 || tp == 18) {                   // pano
        base *= .84 + .30 * n1.r;
        gInc = (gr(q * 7.) * .16 + gr(q * vec3(40., 26., 40.)) * .10) * perto; gRim = .8;
        if (tp == 18) {                                   // calca: faixa lateral com aneis de som e barra
          float a = vUvP.x, v = vUvP.y;
          float fx = step(a, .135);
          vec2 p = vec2(a / .135, fract(v * 9.) * 2. - 1.); float r = length(p);
          float des = linha(r - .78, .06) + linha(r - .48, .05) + (1. - smoothstep(.16, .22, r));
          float bor = linha(a - .150, .010);
          float barra = linha(v - .862, .006) + linha(v - .845, .004);
          float ouro = clamp(des * fx * step(v, .83) * step(.10, v) + bor * step(v, .845) + barra, 0., 1.);
          if (v > .868) { float x = fract((v + n1.r * .02 + a * .012) * 46.); base = vec3(.80, .26, .035) * (.42 + .62 * smoothstep(0., .35, x)) * (.8 + .4 * n2.b); fx = 0.; }
          vec3 escuro = base * mix(1., .50, fx);
          base = mix(escuro, vec3(.70, .36, .075) * (.75 + .4 * n2.b), ouro); asp = mix(asp, .48, ouro); met = ouro * .4;
          gBrilho += uCorEnergia * ouro * uEnergia * .55;
        }
      } else if (tp == 4) {                               // corda
        float f = texture(uR3, q * vec3(6., 22., 6.)).b; base *= .7 + .55 * f; gInc = gr(q * vec3(8., 30., 8.)) * .3 * perto;
      } else if (tp == 5) {                               // olho dourado do Bronze
        vec2 a = (vUvP - .5) * vec2(200., 160.) - uOlhar * 57.3;
        float r = length(a);
        float iris = 1. - smoothstep(27., 30., r), borda = smoothstep(16., 29., r);
        float raio = texture(uR2, vec2(atan(a.y, a.x) * .32, r * .004)).g;
        vec2 p = abs(a) - vec2(9., 2.4); float pup = 1. - smoothstep(2.0, 4.0, length(max(p, 0.)));
        vec3 ci = mix(vec3(1., .36, .02), vec3(1., .62, .10), raio) * mix(1.1, .25, borda);
        base = mix(vec3(.022, .012, .016), ci, iris) * (1. - pup);
        gBrilho = ci * iris * (1. - pup) * (.30 + 2.2 * uEnergia); asp = .07; gRim = .15; gAO = .9;
      } else if (tp == 6) {                               // pele molhada
        gInc = gr(q * 30.) * .12 * perto; asp = .32;
      } else if (tp == 7 || tp == 15) {                   // faixas de pano enroladas
        gS = vUvP.x * 32. + (n1.r - .5) * .55 + (n2.r - .5) * .12;
        float x = fract(gS), f = texture(uR3, q * vec3(20., 8., 20.)).b, w = fwidth(gS);
        float vis = 1. - smoothstep(.25, .8, w);
        float som = smoothstep(0., .30, x) * (1. - smoothstep(.955, .995, x) * .8);
        base *= mix(.80, .46 + .62 * som, vis) * (.72 + .5 * f) * (.86 + .3 * n1.r);
        gDh = (x < .93 ? .30 : -3.) * vis * .0042; gInc = gr(q * vec3(24., 40., 24.)) * .15 * perto; gRim = .9;
      } else if (tp == 20) {                              // ombreira de laca com friso dourado
        vec2 e = min(vUvP, 1. - vUvP) * vec2(1.6, .55);
        float fr = 1. - smoothstep(.040, .052, min(e.x, 1. - vUvP.y < .5 ? (1. - vUvP.y) * .55 : 1.));
        base = mix(base * (.8 + .4 * n1.r), vec3(.60, .29, .075), fr); met = fr; asp = mix(.14 + n2.b * .10, .30, fr); gInc = gr(q * 20.) * .05 * perto;
      } else if (tp == 21) {                              // calcao com barra
        base *= .80 + .35 * n1.r; gInc = (gr(q * 8.) * .16 + gr(q * vec3(40., 26., 40.)) * .10) * perto; gRim = .9;
        float v = vUvP.y, ba = smoothstep(.756, .760, v) + linha(v - .742, .0035);
        base = mix(base, vec3(.62, .045, .025) * (.7 + .5 * n2.b), clamp(ba, 0., 1.));
      } else if (tp == 8) { base *= .8 + .35 * n2.r; gInc = gr(q * 14.) * .1 * perto; }
      else if (tp == 9) { asp = .16; }                    // laca
      else if (tp == 10) {                                // vidro com tinta
        gBrilho = uCorEnergia * (.25 + 2.2 * uEnergia) * (.5 + n2.r); asp = .06;
      } else if (tp == 11) {                              // guelras
        gBrilho = uCorEnergia * (.16 + 3.4 * uEnergia) * (.7 + .3 * sin(uTempo * 4. + q.y * 40.)); base *= .6;
      } else if (tp == 16) {                              // couro de arraia: escuro em cima, pintas que acendem
        float den = texture(uR3, q * 13.).g, d2 = texture(uR3, q * 30.).b;
        gInc = (ce(q * 12.) * .13 + gr(q * 34.) * .07) * perto;
        base *= .75 + .4 * n1.r + .18 * d2;
        float pinta = smoothstep(.80, .86, texture(uR3, q * 3.4 + .11).g) * smoothstep(.5, .75, n1.g);
        base = mix(base, base * 2.6 + vec3(.05, .035, .08), pinta * .55);
        gBrilho = uCorEnergia * pinta * uEnergia * 1.7;
        asp = mix(.46, .30, den); gRim = 1.5;
        float ax = abs(q.x);
        if (q.z > .02 && q.y > 1.13 && q.y < 1.36) {      // guelras: cinco fendas em V que acendem
          float k = (1.312 - q.y + (ax - .02) * .42 - (ax - .02) * (ax - .02) * 1.6) / .0285;
          float i = floor(k), d = fract(k) - .5;
          float vive = step(0., k) * step(k, 5.) * smoothstep(.022, .030, ax) * smoothstep(.108 - i * .004, .094 - i * .004, ax);
          float larg = .17 * smoothstep(.022, .050, ax) * smoothstep(.108 - i * .004, .070, ax) + .015;
          float g = (1. - smoothstep(larg - .05, larg + .02, abs(d))) * vive, bo = (1. - smoothstep(larg + .02, larg + .20, abs(d))) * vive;
          base = mix(base * (1. - bo * .45), vec3(.16, .012, .10), g); asp = mix(asp, .25, g);
          gBrilho += uCorEnergia * g * (.10 + 3.6 * uEnergia * (.75 + .25 * sin(uTempo * 5. - i)));
          gInc += vec3(0., 1., 0.) * d * bo * 1.6 * perto;
        }
        if (q.y > 1.70) {                                 // circulo de pincel no capuz
          vec2 p = vec2(q.x, q.z - .052); float r = length(p), an = atan(p.x, -p.y) / 6.2832 + .5;
          float seco = texture(uR2, vec2(an * 1.2, r * 9.)).g, w = mix(.0088, .0022, an);
          float t = (1. - smoothstep(w * .8, w * 1.25, abs(r - .037 - .003 * sin(an * 9.)))) * smoothstep(.0, .03, an) * smoothstep(1., .93, an);
          t *= smoothstep(.18 + an * .42, .30 + an * .42, seco + .25);
          base = mix(base, vec3(.66, .040, .020), t); asp = mix(asp, .5, t); gBrilho += vec3(1., .10, .05) * t * (.06 + uEnergia * 1.6);
        }
      } else if (tp == 17) {                              // olho aceso do Breu
        vec2 a = (vUvP - .5) * vec2(200., 160.) - uOlhar * 57.3; float r = length(a * vec2(1., 1.1));
        float mi = 1. - smoothstep(10., 40., r);
        base = vec3(0.); gBrilho = mix(uCorEnergia * 1.4, vec3(1., .96, 1.) * 2.4, mi) * (.85 + .8 * uEnergia); asp = .1; gRim = 0.; gAO = 1.;
      }
      else if (tp == 22) {                                // capa: couro por fora, claro e pintado por dentro
        float bor = smoothstep(.0, .07, vUvP.x) * smoothstep(1., .93, vUvP.x) * smoothstep(1., .95, vUvP.y);
        float ner = abs(fract(vUvP.x * 5. + (n1.r - .5) * .3) - .5) * 2.; ner = smoothstep(.86, .98, ner) * smoothstep(0., .25, vUvP.y);
        float pt = smoothstep(.80, .87, texture(uR3, q * 2.6 + .31).g) * smoothstep(.45, .7, n1.g + n2.r * .2);
        if (gl_FrontFacing) {
          base *= .72 + .5 * n1.r; base = mix(base, base * 2.4 + vec3(.05, .03, .08), pt * .7); base = mix(base * 1.5 + vec3(.012, .006, .03), base, bor);
          gBrilho = uCorEnergia * (pt * 1.4 + ner * .35 + (1. - bor) * .8) * uEnergia;
        } else {
          base = mix(vec3(.17, .11, .27), vec3(.44, .33, .58), smoothstep(.30, .62, n1.r) * smoothstep(1., .55, vUvP.y)); base *= 1. - ner * .35;
          base = mix(base, vec3(.05, .03, .10), smoothstep(.66, .80, texture(uR3, q * 5. + .1).g) * .6); base = mix(vec3(.05, .025, .10), base, bor);
          gBrilho = uCorEnergia * ((1. - bor) * .9 + ner * .5) * uEnergia;
        }
        asp = .48; gInc = (ce(q * 9.) * .10 + gr(q * 26.) * .06) * perto; gRim = 1.6;
      } else if (tp == 23) {                              // lamina de tinta: miolo preto, fio que arde
        float e = abs(vUvP.x - .5) * 2.; float v = vUvP.y;
        float fl = texture(uR2, vec2(v * .55 - uTempo * .55, vUvP.x * .5 + v * .1)).g;
        float fio = smoothstep(.30, .02, abs(fract(vUvP.x * 2.) - .0)) + smoothstep(.70, .98, fract(vUvP.x * 2.));
        base = vec3(.006, .004, .012); asp = .10; gRim = 2.4;
        gBrilho = uCorEnergia * (fio * (1.3 + 1.6 * uEnergia) + smoothstep(.52, .72, fl) * .9) * smoothstep(0., .10, v) + vec3(1., .85, 1.) * fio * fio * .5 * smoothstep(.1, .4, v);
      } else if (tp == 24) {                              // avental: laranja com o emblema do diapasao
        vec2 p = (vUvP - vec2(.5, .60)) * vec2(1., 2.5); float r = length(p - vec2(0., -.16));
        float em = linha(r - .20, .022) * step(p.y, .02 + step(.13, abs(p.x)) * .02) + (1. - smoothstep(.060, .075, r));
        em += linha(abs(p.x) - .105, .021) * step(.0, p.y) * step(p.y, .62);
        vec2 b = min(vUvP, 1. - vUvP); float ba = linha(b.x - .07, .018) + linha(1. - vUvP.y - .05, .010) + linha(1. - vUvP.y - .09, .005);
        float ouro = clamp(em + ba, 0., 1.);
        base *= .80 + .35 * n1.r; base = mix(base, gl_FrontFacing ? vec3(.055, .16, .18) : base * .5, em * .95); base = mix(base, vec3(.70, .37, .08), clamp(ba, 0., 1.) * .9);
        gInc = gr(q * vec3(40., 26., 40.)) * .10 * perto; gBrilho = uCorEnergia * em * uEnergia * 1.6; gRim = .9;
      } else if (tp == 25 || tp == 26) {                  // tiras soltas
        float f = texture(uR2, vUvP * vec2(.6, 3.)).a; base *= .62 + .6 * f; base *= mix(.75, 1., smoothstep(0., .12, min(vUvP.x, 1. - vUvP.x)));
        if (vUvP.y > .93 && fract(vUvP.x * 11.) > .55) discard; gRim = .9;
      }
      // desgaste da luta: poeira, riscos e respingos de tinta
      if (uDano > 0. && tp != 5 && tp != 17) {
        float s = n1.r * .6 + n2.r * .4, resp = smoothstep(.70 - uDano * .24, .74 - uDano * .24, texture(uR3, q * 1.35 + .71).r * .75 + n2.g * .28);
        base = mix(base, base * vec3(.62, .56, .54), uDano * smoothstep(.45, .7, s) * .7);
        resp *= step(.02, uDano) * (tp >= 16 && tp < 18 || tp == 11 || tp == 10 ? 0. : .92);
        base = mix(base, vec3(.010, .007, .018), resp); asp = mix(asp, .25, resp * .8); met *= 1. - resp;
      }
      if (uTinta > 0.) {                                  // corpo de tinta viva
        vec3 qt = q * 1.7 + vec3(0., -uTempo * .22, uTempo * .05);
        float o = texture(uR3, qt).r;
        base = mix(base, vec3(.006, .004, .012), uTinta); asp = mix(asp, .10, uTinta); met *= 1. - uTinta;
        gBrilho = mix(gBrilho, uCorEnergia * smoothstep(.56, .74, o) * .5, uTinta);
        gInc = mix(gInc, gr(qt * 2.) * .5, uTinta); gRim = mix(gRim, 2.2, uTinta); gAO = mix(gAO, 1., uTinta);
      }
      if (uDissolver > 0.) {
        float o = texture(uR3, q * 1.9 + vec3(0., uTempo * .1, 0.)).r * .7 + n2.g * .3 + (q.y - 1.) * .12;
        float lim = mix(.12, .92, uDissolver);
        if (o < lim) discard;
        gBrilho += uCorEnergia * 2.5 * (1. - smoothstep(0., .045, o - lim)); base *= smoothstep(0., .08, o - lim);
      }
      diffuseColor.rgb = base; diffuseColor.a = 1.;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(asp, .06, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = met;')
      .replace('#include <normal_fragment_maps>', `
      vec3 tx = normalize(vTx), ty = normalize(vTy - tx * dot(vTy, tx));
      vec3 gi = mat3(tx, ty, cross(tx, ty)) * gInc;
      normal = normalize(normal - (gi - normal * dot(gi, normal)));
      if (gDh != 0.) {                                    // degrau das faixas: derivada exata da coordenada
        vec3 px = dFdx(-vViewPosition), py = dFdy(-vViewPosition), a1 = cross(py, normal), a2 = cross(normal, px);
        float dt = dot(px, a1);
        normal = normalize(abs(dt) * normal - sign(dt) * (dFdx(gS) * gDh * a1 + dFdy(gS) * gDh * a2));
      }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance = gBrilho;')
      .replace('#include <aomap_fragment>', `
      reflectedLight.indirectDiffuse *= gAO; reflectedLight.indirectSpecular *= gAO * gAO;
      reflectedLight.directDiffuse *= mix(.45, 1., gAO); reflectedLight.directSpecular *= mix(.2, 1., gAO);`)
      .replace('#include <opaque_fragment>', `
      vec3 Vd = normalize(vViewPosition);
      float fr = pow(1. - saturate(dot(nonPerturbedNormal, Vd) * .75 + dot(normal, Vd) * .25), 3.2);
      vec3 Nw = normalize(inverseTransformDirection(normal, viewMatrix));
      float lado = smoothstep(-.15, .75, dot(Nw, normalize(uRimDir)));
      outgoingLight += uRimCor * fr * lado * gRim * uRim * mix(.25, 1., gAO) * (.30 + diffuseColor.rgb * 1.6 + metalnessFactor * .5);
      outgoingLight += uCorEnergia * fr * min(uEnergia, 1.6) * .36 * gRim;
      outgoingLight = mix(outgoingLight, vec3(2.6, 2.4, 2.2), clamp(uFlash * (.22 + 1.2 * fr), 0., 1.));
      #include <opaque_fragment>`);
    m.userData.shader = s;
  };
  return m;
}
