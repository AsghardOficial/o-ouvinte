// Nucleo do motor de animacao: renderizador, pos-processamento, camera e tempo.
// Tudo e funcao do tempo: o mesmo instante sempre gera o mesmo quadro (da para renderizar em pedacos).
import * as THREE from 'three';
export { THREE };
export const W = 1080, H = 1920, FPS = 30;

// ---------- contas
export const PI = Math.PI, TAU = PI * 2;
export const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, k) => a + (b - a) * k;
export const passo = (a, b, x) => { const k = lim((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const faixa = (a, b, x) => lim((x - a) / (b - a));
export const sai = (k, p = 3) => 1 - Math.pow(1 - lim(k), p);
export const entra = (k, p = 3) => Math.pow(lim(k), p);
export const molaSai = (k, s = 1.7) => { k = lim(k) - 1; return k * k * ((s + 1) * k + s) + 1; };
export const elastico = k => { k = lim(k); return k === 0 || k === 1 ? k : Math.pow(2, -10 * k) * Math.sin((k * 10 - .75) * TAU / 3) + 1; };
export const quica = k => { k = lim(k); const n = 7.5625, d = 2.75; if (k < 1 / d) return n * k * k; if (k < 2 / d) return n * (k -= 1.5 / d) * k + .75; if (k < 2.5 / d) return n * (k -= 2.25 / d) * k + .9375; return n * (k -= 2.625 / d) * k + .984375; };
export const sorteio = s => { let a = (s * 2654435761) >>> 0 || 1; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const acaso = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const onda1 = (t, s = 0) => (Math.sin(t * 1.7 + s * 3.1) + Math.sin(t * 2.9 + s * 1.7) * .6 + Math.sin(t * 4.7 + s * 5.3) * .3) / 1.9;
/** valores por instante: chaves(t, [[t0, v0], [t1, v1, suave]]) — aceita numeros, listas e objetos (poses) */
export function chaves(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) {
    const [t0, a] = ks[i - 1], [t1, b, f] = ks[i];
    return mistura(a, b, (f || (k => k * k * (3 - 2 * k)))((t - t0) / (t1 - t0)));
  }
  return ks[ks.length - 1][1];
}
export function mistura(a, b, k) {
  if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
  if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => mistura(v, b[i], k));
  if (a && b && typeof a === 'object' && typeof b === 'object') { const o = { ...a }; for (const c in b) o[c] = c in a ? mistura(a[c], b[c], k) : b[c]; return o; }
  return k < .5 ? a : b;
}
export const cor = c => new THREE.Color(c);

// ---------- renderizador
export const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(W, H);
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
export let ESC = 1;
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
let rtCena, rtAO, rtAO2, rtB = [], rtD;
export function escala(e) {
  ESC = e; const w = Math.round(W * e), h = Math.round(H * e);
  R.setSize(w, h);
  rtCena = alvo(w, h, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) });
  rtAO = alvo(w >> 1, h >> 1, { type: THREE.UnsignedByteType }); rtAO2 = alvo(w >> 1, h >> 1, { type: THREE.UnsignedByteType });
  rtB = []; for (let i = 0; i < 4; i++) rtB.push([alvo(w >> (i + 1), h >> (i + 1)), alvo(w >> (i + 1), h >> (i + 1))]);
}
escala(1);

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadCena = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadCena.add(quad);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (fs, un) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false });
const roda = (m, rt) => { quad.material = m; R.setRenderTarget(rt); R.render(quadCena, quadCam); };

const mBrilho = passe(`varying vec2 u;uniform sampler2D t;uniform float lim;
void main(){vec3 c=min(texture2D(t,u).rgb,vec3(14.));float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(lim,lim+.7,l),1.);}`, { t: null, lim: 1.05 });
const mCopia = passe('varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}', { t: null });
const mBorra = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 d;
void main(){vec3 c=texture2D(t,u).rgb*.2270;c+=(texture2D(t,u+d*1.3846).rgb+texture2D(t,u-d*1.3846).rgb)*.3162;c+=(texture2D(t,u+d*3.2308).rgb+texture2D(t,u-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, { t: null, d: new THREE.Vector2() });
const mAO = passe(`varying vec2 u;uniform sampler2D z;uniform mat4 pi;uniform vec2 px;uniform float raio;uniform float asp;uniform float foc;
vec3 P(vec2 p){float d=texture2D(z,p).x;vec4 q=pi*vec4(p*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
float h(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 p=P(u);if(-p.z>90.){gl_FragColor=vec4(1.);return;}
vec3 dx=P(u+vec2(px.x,0.))-p,dx2=p-P(u-vec2(px.x,0.));vec3 dy=P(u+vec2(0.,px.y))-p,dy2=p-P(u-vec2(0.,px.y));
if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;
vec3 n=normalize(cross(dx,dy));float a0=h(mod(gl_FragCoord.xy,4.))*6.283,o=0.;float rr=clamp(raio*foc/-p.z,.004,.16);
for(int i=0;i<10;i++){float f=(float(i)+.5)/10.;float a=a0+float(i)*2.4;vec2 q=u+vec2(cos(a),sin(a)*asp)*rr*f;vec3 v=P(q)-p;float d=length(v);o+=max(0.,dot(n,v)/(d+.001)-.12)*smoothstep(raio*1.6,raio*.2,d);}
gl_FragColor=vec4(vec3(clamp(1.-o/10.*2.1,0.,1.)),1.);}`, { z: null, pi: new THREE.Matrix4(), px: new THREE.Vector2(), raio: .45, asp: W / H, foc: 1 });
const mAOb = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int i=0;i<4;i++)for(int j=0;j<4;j++)s+=texture2D(t,u+(vec2(float(i),float(j))-1.5)*px).r;gl_FragColor=vec4(vec3(s/16.),1.);}`, { t: null, px: new THREE.Vector2() });

// composicao final: lente gravitacional, buraco negro, foco, brilho, cor, vinheta e grao
export const POS = {
  t: null, ao: null, b0: null, b1: null, b2: null, b3: null, z: null, pi: new THREE.Matrix4(), tempo: 0,
  aoF: .85, brilho: .9, foco: 6, foca: 0, vin: .55, cinza: 0, clarao: new THREE.Vector4(1, 1, 1, 0), escuro: 0, contraste: 1.06, sat: 1.06, expo: 1,
  sombra: new THREE.Color('#20123a'), luz: new THREE.Color('#ffe9c4'), tinta: .35, grao: .035, aberra: 0, radial: 0,
  lente: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 0)), nuc: [0, 1, 2, 3].map(() => new THREE.Vector4(.45, .2, 1, 0)), rad: new THREE.Vector2(.5, .5), asp: W / H, px: new THREE.Vector2(1 / W, 1 / H),
};
const mFinal = passe(`varying vec2 u;uniform sampler2D t,ao,b0,b1,b2,b3,z;uniform mat4 pi;uniform float tempo,aoF,brilho,foco,foca,vin,cinza,escuro,contraste,sat,expo,tinta,grao,aberra,radial,asp;
uniform vec4 clarao;uniform vec3 sombra,luz;uniform vec4 lente[4];uniform vec4 nuc[4];uniform vec2 rad,px;
float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vz(vec2 p){float d=texture2D(z,p).x;vec4 q=pi*vec4(p*2.-1.,d*2.-1.,1.);return -q.z/q.w;}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=u;vec3 extra=vec3(0.);float apaga=1.;
for(int i=0;i<4;i++){vec4 L=lente[i];if(L.z<=0.)continue;vec2 d=(p-L.xy);d.y/=asp;float r=length(d)+1e-5,R=L.z;
 float f=L.w*smoothstep(R*4.5,R*.9,r);float gira=f*.9*exp(-r/R*.9);float s=sin(gira),c=cos(gira);vec2 d2=mat2(c,-s,s,c)*d;
 d2*=1.-f*min(R*R/(r*r),3.2);d2.y*=asp;p=L.xy+d2;
 vec4 N=nuc[i];if(N.a>0.){vec2 e=u-L.xy;e.y/=asp;float q=length(e)/R,a=atan(e.y,e.x);
  float br=ns(vec2(a*2.6+q*5.-tempo*5.,q*6.-tempo*1.5))*.6+ns(vec2(a*7.+q*9.-tempo*9.,q*11.))*.5;
  float anel=exp(-pow((q-1.12)*7.,2.))*2.2+exp(-pow((q-1.5)*3.2,2.))*br*1.1+exp(-max(q-1.,0.)*1.5)*.34*smoothstep(.7,1.1,q);
  float arco=smoothstep(.93,1.,fract((a+q*2.4-tempo*3.)/6.283*3.))*exp(-pow((q-2.)*1.1,2.))*.8;
  extra+=N.rgb*(anel+arco)*N.a*1.25+vec3(1.)*exp(-pow((q-1.07)*17.,2.))*N.a*.9;apaga*=1.-smoothstep(1.06,.94,q)*N.a;}}
vec3 c;if(aberra>0.){vec2 k=(p-.5)*aberra;c=vec3(texture2D(t,p+k).r,texture2D(t,p).g,texture2D(t,p-k).b);}else c=texture2D(t,p).rgb;
if(radial>0.){vec3 s=c;for(int i=1;i<9;i++)s+=texture2D(t,mix(p,rad,radial*float(i)/9.)).rgb;c=s/9.;}
c*=mix(vec3(1.),mix(vec3(.30,.20,.42),vec3(1.),texture2D(ao,p).r),aoF);
if(foca>0.){float d=vz(p);float k=clamp(abs(1./foco-1./max(d,.05))*foca*3.,0.,1.);vec3 bl=mix(texture2D(b0,p).rgb,texture2D(b1,p).rgb,smoothstep(.35,1.,k));c=mix(c,bl,smoothstep(.04,.35,k));}
c*=apaga;c+=(texture2D(b2,p).rgb*.7+texture2D(b3,p).rgb*.6)*brilho*apaga;c+=extra;
c*=expo*vec3(.955,.985,1.10);vec2 v=u-.5;v.x*=.86;float vi=smoothstep(.28,.86,length(v)*1.12);
float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,sat);
c=c/(1.+max(vec3(0.),c-.62)*.72);
c=pow(max(c,0.),vec3(1./2.2));l=dot(c,vec3(.3,.55,.15));
c=mix(c,c*mix(vec3(1.),luz,.55)+luz*.035,smoothstep(.35,1.,l)*tinta*1.6);c=mix(c,c*.86+sombra*.42,(1.-smoothstep(.0,.62,l))*tinta*1.25);
c=(c-.5)*contraste+.5;c=mix(c,c*vec3(.44,.35,.50),vi*vin*1.25);
c=mix(c,vec3(l*.92),cinza);c=mix(c,clarao.rgb,clarao.a);c*=1.-escuro;
c+=(h(gl_FragCoord.xy+fract(tempo*7.13)*931.)-.5)*grao;gl_FragColor=vec4(c,1.);}`, POS);
const U = mFinal.uniforms;

const ZERO = { aoF: .85, brilho: .9, foco: 6, foca: 0, vin: .55, cinza: 0, escuro: 0, contraste: 1.06, sat: .86, expo: 1.12, tinta: .35, grao: .032, aberra: 0, radial: 0, sombra: '#2a1a52', luz: '#fff2dc' };
/** ajustes de um quadro: comeca sempre do padrao */
export function pos(o = {}) {
  const f = { ...ZERO, ...o };
  for (const k in f) if (k in U && typeof f[k] === 'number') U[k].value = f[k];
  U.sombra.value.set(f.sombra).convertLinearToSRGB(); U.luz.value.set(f.luz).convertLinearToSRGB();
  const c = f.clarao || [1, 1, 1, 0]; U.clarao.value.set(...c);
  for (let i = 0; i < 4; i++) {
    const L = f.lentes?.[i];
    U.lente.value[i].set(L?.x ?? 0, L?.y ?? 0, L?.r ?? 0, L?.f ?? 1);
    const n = L?.cor ?? [.42, .2, 1]; U.nuc.value[i].set(n[0], n[1], n[2], L?.nucleo ?? 1);
  }
  if (f.centro) U.rad.value.set(...f.centro); else U.rad.value.set(.5, .5);
}
export function renderiza(cena, cam, t) {
  const w = rtCena.width, h = rtCena.height;
  R.setRenderTarget(rtCena); R.clear(); R.render(cena, cam);
  const pi = cam.projectionMatrixInverse;
  if (U.aoF.value > 0) {
    mAO.uniforms.z.value = rtCena.depthTexture; mAO.uniforms.pi.value.copy(pi); mAO.uniforms.px.value.set(1 / w, 1 / h); mAO.uniforms.foc.value = cam.projectionMatrix.elements[0] / 2;
    roda(mAO, rtAO); mAOb.uniforms.t.value = rtAO.texture; mAOb.uniforms.px.value.set(2 / w, 2 / h); roda(mAOb, rtAO2);
  }
  mBrilho.uniforms.t.value = rtCena.texture;
  const borra = (i, n = 1) => { const [a, b] = rtB[i]; for (let k = 0; k < n; k++) { mBorra.uniforms.t.value = a.texture; mBorra.uniforms.d.value.set(1 / a.width, 0); roda(mBorra, b); mBorra.uniforms.t.value = b.texture; mBorra.uniforms.d.value.set(0, 1 / a.height); roda(mBorra, a); } };
  if (U.foca.value > 0) { mCopia.uniforms.t.value = rtCena.texture; roda(mCopia, rtB[0][0]); borra(0); mCopia.uniforms.t.value = rtB[0][0].texture; roda(mCopia, rtB[1][0]); borra(1, 2); U.b0.value = rtB[0][0].texture; U.b1.value = rtB[1][0].texture; }
  roda(mBrilho, rtB[2][0]); borra(2, 2); mCopia.uniforms.t.value = rtB[2][0].texture; roda(mCopia, rtB[3][0]); borra(3, 3);
  U.t.value = rtCena.texture; U.ao.value = rtAO2.texture; U.b2.value = rtB[2][0].texture; U.b3.value = rtB[3][0].texture; U.z.value = rtCena.depthTexture; U.pi.value.copy(pi); U.tempo.value = t;
  roda(mFinal, null);
}
/** ponto do mundo -> tela em uv (0..1, y para cima) */
const _v = new THREE.Vector3();
export function naTela(p, cam) { cam.updateMatrixWorld(); _v.set(...(Array.isArray(p) ? p : [p.x, p.y, p.z])).project(cam); return [_v.x * .5 + .5, _v.y * .5 + .5, _v.z]; }
/** camera com inclinacao, leve respiro de mao e tremor */
export function camera(cam, { p, a, fov = 40, rola = 0, mao = 1, treme = 0, t = 0 }) {
  const m = .012 * mao;
  cam.position.set(p[0] + onda1(t * .7, 1) * m, p[1] + onda1(t * .6, 2) * m, p[2]);
  cam.up.set(Math.sin(rola), Math.cos(rola), 0);
  cam.lookAt(a[0] + onda1(t * .5, 3) * m, a[1] + onda1(t * .55, 4) * m, a[2]);
  if (treme) { const q = Math.floor(t * 30); cam.position.x += (acaso(q) - .5) * treme; cam.position.y += (acaso(q + 77) - .5) * treme; cam.rotateZ((acaso(q + 33) - .5) * treme * .12); }
  cam.fov = fov; cam.near = .05; cam.far = 400; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
