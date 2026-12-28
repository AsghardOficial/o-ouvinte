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

// ---------- luz de desenho: a passagem da luz para a sombra fica marcada em tudo o que e 3D
for (const k of ['lights_lambert_pars_fragment', 'lights_phong_pars_fragment']) THREE.ShaderChunk[k] = THREE.ShaderChunk[k].replace('float dotNL = saturate( dot( geometryNormal, directLight.direction ) );', 'float nl0 = saturate( dot( geometryNormal, directLight.direction ) );\n\tfloat dotNL = mix( nl0, smoothstep( .10, .24, nl0 ) * ( .52 + .48 * nl0 ), .80 );');

// ---------- renderizador
export const R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
R.setPixelRatio(1); R.setSize(W, H); R.setClearColor(0x000000, 1); R.autoClear = true;
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
export let ESC = 1;
const alvo = (w, h, o = {}) => new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o }), B8 = { type: THREE.UnsignedByteType }, PONTO = { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
let rtCena, rtJunta, rtTraco, rtAO, rtAO2, rtVel, rtLad, rtLad2, rtMov, rtBuraco, rtLuz, rtLuz2, rtB = [];
export function escala(e) {
  ESC = e; const w = Math.round(W * e), h = Math.round(H * e); for (const r of [rtCena, rtJunta, rtTraco, rtAO, rtAO2, rtVel, rtLad, rtLad2, rtMov, rtBuraco, rtLuz, rtLuz2, ...rtB.flat()]) r?.dispose(); R.setSize(w, h);
  rtCena = alvo(w, h, { samples: 4, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); rtJunta = alvo(w, h); rtTraco = alvo(w, h, B8); rtBuraco = alvo(w, h);
  rtAO = alvo(w >> 1, h >> 1, B8); rtAO2 = alvo(w >> 1, h >> 1, B8); rtVel = alvo(w >> 1, h >> 1); rtMov = alvo(w >> 1, h >> 1); rtLad = alvo(w >> 5, h >> 5, PONTO); rtLad2 = alvo(w >> 5, h >> 5, PONTO); rtLuz = alvo(w >> 3, h >> 3); rtLuz2 = alvo(w >> 3, h >> 3);
  rtB = []; for (let i = 0; i < 5; i++) rtB.push([alvo(w >> (i + 1), h >> (i + 1)), alvo(w >> (i + 1), h >> (i + 1))]);
}
escala(1);

const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quadCena = new THREE.Scene();
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; quadCena.add(quad);
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const passe = (fs, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), depthTest: false, depthWrite: false, ...o });
const roda = (m, rt, limpa = true) => { quad.material = m; R.setRenderTarget(rt); R.autoClear = limpa; R.render(quadCena, quadCam); R.autoClear = true; };
const V2 = (a = 0, b = 0) => new THREE.Vector2(a, b), V4 = (a = 0, b = 0, c = 0, d = 0) => new THREE.Vector4(a, b, c, d), vet = (n, f) => Array.from({ length: n }, f), M4 = () => new THREE.Matrix4();
const RND = `float h(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}`;

// ---------- passes
const mBrilho = passe(`varying vec2 u;uniform sampler2D t,bn;uniform vec2 px;uniform float lim,kb;
vec3 q(vec2 p){vec3 c=texture2D(t,p).rgb;if(kb>0.){vec4 B=texture2D(bn,p*kb);c=c*(1.-B.a)+B.rgb;}c=min(c,vec3(12.));float l=max(c.r,max(c.g,c.b));return c*smoothstep(lim,lim+.8,l);}
void main(){gl_FragColor=vec4((q(u+px*vec2(-2.,-2.))+q(u+px*vec2(2.,-2.))+q(u+px*vec2(-2.,2.))+q(u+px*vec2(2.,2.)))*.25,1.);}`, { t: null, bn: null, px: V2(), lim: 1.0, kb: 0 });
const mCopia = passe('varying vec2 u;uniform sampler2D t;void main(){gl_FragColor=texture2D(t,u);}', { t: null });
const mBorra = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 d;
void main(){vec3 c=texture2D(t,u).rgb*.2270;c+=(texture2D(t,u+d*1.3846).rgb+texture2D(t,u-d*1.3846).rgb)*.3162;c+=(texture2D(t,u+d*3.2308).rgb+texture2D(t,u-d*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}`, { t: null, d: V2() });
const mAO = passe(`varying vec2 u;uniform sampler2D z;uniform mat4 pi;uniform vec2 px;uniform float raio;uniform float asp;uniform float foc;
vec3 P(vec2 p){float d=texture2D(z,p).x;vec4 q=pi*vec4(p*2.-1.,d*2.-1.,1.);return q.xyz/q.w;}
float h(vec2 p){return fract(sin(dot(floor(p),vec2(12.9898,78.233)))*43758.5453);}
void main(){vec3 p=P(u);if(-p.z>60.){gl_FragColor=vec4(1.);return;}
vec3 dx=P(u+vec2(px.x,0.))-p,dx2=p-P(u-vec2(px.x,0.));vec3 dy=P(u+vec2(0.,px.y))-p,dy2=p-P(u-vec2(0.,px.y));
if(abs(dx2.z)<abs(dx.z))dx=dx2;if(abs(dy2.z)<abs(dy.z))dy=dy2;
vec3 n=normalize(cross(dx,dy));float a0=h(mod(gl_FragCoord.xy,4.))*6.283,o=0.;float rr=clamp(raio*foc/-p.z,.004,.16);
for(int i=0;i<8;i++){float f=(float(i)+.5)/8.;float a=a0+float(i)*2.4;vec2 q=u+vec2(cos(a),sin(a)*asp)*rr*f;vec3 v=P(q)-p;float d=length(v);o+=max(0.,dot(n,v)/(d+.001)-.12)*smoothstep(raio*1.6,raio*.2,d);}
gl_FragColor=vec4(vec3(clamp(1.-o/8.*2.1,0.,1.)),1.);}`, { z: null, pi: M4(), px: V2(), raio: .45, asp: W / H, foc: 1 });
const mAOb = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){float s=0.;for(int i=0;i<2;i++)for(int j=0;j<2;j++)s+=texture2D(t,u+(vec2(float(i),float(j))*2.-1.)*px).r;gl_FragColor=vec4(vec3(s/4.),1.);}`, { t: null, px: V2() });
// traco de tinta: onde a profundidade "quebra" (quina ou beirada) entra uma linha. 1/z e reta em superficie plana, entao plano nunca risca
const mTraco = passe(`varying vec2 u;uniform sampler2D z;uniform vec2 px;uniform float n,f,foc,esp,longe;
float w(vec2 p){return 1./n+texture2D(z,p).x*(1./f-1./n);}
void main(){float a=w(u),Z=1./a;float s=clamp(6.5/Z,1.15,2.7)*esp;vec2 d=px*s;
float e=max(abs(w(u-vec2(d.x,0.))+w(u+vec2(d.x,0.))-2.*a),abs(w(u-vec2(0.,d.y))+w(u+vec2(0.,d.y))-2.*a));
vec2 q=d*.7071;e=max(e,max(abs(w(u+q)+w(u-q)-2.*a),abs(w(u+vec2(q.x,-q.y))+w(u+vec2(-q.x,q.y))-2.*a)));
float m=e*Z*foc/s;float g=smoothstep(.55,1.10,m)*mix(1.,.30,smoothstep(longe*.35,longe,Z))*(1.-smoothstep(longe*2.,longe*4.,Z)*.7);gl_FragColor=vec4(g,0.,0.,1.);}`, { z: null, px: V2(), n: .05, f: 400, foc: 1, esp: 1, longe: 40 });
// junta cena + oclusao + tinta. o alfa da cena vale 1 no cenario e 0 onde ha personagem, fumaca ou fogo por cima
const mJunta = passe(`varying vec2 u;uniform sampler2D t,ao,k;uniform vec2 px;uniform float aoF,tr;uniform vec3 cT;
void main(){vec4 c=texture2D(t,u);float m=clamp(c.a,0.,1.);if(aoF>0.)c.rgb*=mix(vec3(1.),mix(vec3(.26,.15,.40),vec3(1.),texture2D(ao,u).r),aoF*m);
if(tr>0.){float i=texture2D(k,u).r*.4+(texture2D(k,u+vec2(px.x,0.)).r+texture2D(k,u-vec2(px.x,0.)).r+texture2D(k,u+vec2(0.,px.y)).r+texture2D(k,u-vec2(0.,px.y)).r)*.15;
if(i>.02){vec2 q=px*2.2;float m2=min(min(texture2D(t,u+vec2(q.x,0.)).a,texture2D(t,u-vec2(q.x,0.)).a),min(texture2D(t,u+vec2(0.,q.y)).a,texture2D(t,u-vec2(0.,q.y)).a));i=smoothstep(.12,.80,i)*tr*min(m,m2);c.rgb=mix(c.rgb,c.rgb*.10+cT,i);}}
gl_FragColor=vec4(c.rgb,m);}`, { t: null, ao: null, k: null, px: V2(), aoF: .85, tr: 1, cT: new THREE.Color('#1a0f2e').multiplyScalar(.75) });
// borrao de movimento: velocidade de cada ponto (camera + ator), maior velocidade por ladrilho e media ao longo dela
const mVel = passe(`varying vec2 u;uniform sampler2D z,t;uniform mat4 pi,cw,vp0;uniform float kk,teto;uniform vec4 cx[6];uniform vec4 an[6];
void main(){float d=texture2D(z,u).x;vec4 q=pi*vec4(u*2.-1.,d*2.-1.,1.);vec3 v=q.xyz/q.w,D=vec3(0.);
if(texture2D(t,u).a<.5){float b=1e8;for(int i=0;i<6;i++){vec2 e=abs(u-cx[i].xy)/max(cx[i].zw,vec2(1e-5));if(max(e.x,e.y)<1.&&an[i].w<b){b=an[i].w;D=an[i].xyz;}}if(b<1e7)v*=b/-v.z;}
vec4 w=cw*vec4(v,1.);w.xyz-=D;vec4 c=vp0*w;vec2 ve=(u-(c.xy/max(c.w,1e-4)*.5+.5))*kk*.5;float l=length(ve);if(l>teto)ve*=teto/l;gl_FragColor=vec4(ve,0.,1.);}`, { z: null, t: null, pi: M4(), cw: M4(), vp0: M4(), kk: .8, teto: .12, cx: vet(6, () => V4()), an: vet(6, () => V4()) });
const mLad = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 px;void main(){vec2 m=vec2(0.);float b=-1.;for(int i=0;i<5;i++)for(int j=0;j<5;j++){vec2 v=texture2D(t,u+(vec2(float(i),float(j))/4.-.5)*px).xy;float l=dot(v,v);if(l>b){b=l;m=v;}}gl_FragColor=vec4(m,0.,1.);}`, { t: null, px: V2() });
const mMove = passe(`varying vec2 u;uniform sampler2D t,ve,la,z;uniform vec2 res;uniform float n,f;${RND}
float Z(vec2 p){return 1./(1./n+texture2D(z,p).x*(1./f-1./n));}
void main(){vec2 v=texture2D(la,u).xy;float L=length(v*res);if(L<.4){gl_FragColor=vec4(0.);return;}
vec2 v0=texture2D(ve,u).xy;float l0=length(v0*res),z0=Z(u),j=h(gl_FragCoord.xy)-.5,w=1./max(l0,1.);vec4 s=vec4(texture2D(t,u).rgb,1.)*w;
for(int i=0;i<15;i++){float k=mix(-1.,1.,(float(i)+j+1.)/16.);vec2 p=clamp(u+v*k,0.,1.);float d=abs(k)*L,li=length(texture2D(ve,p).xy*res),zi=Z(p);float fr=clamp(1.-(zi-z0)/(z0*.06),0.,1.),tr=clamp(1.-(z0-zi)/(z0*.06),0.,1.);
float q=fr*clamp(1.-d/max(li,.01),0.,1.)+tr*clamp(1.-d/max(l0,.01),0.,1.)+(1.-smoothstep(.95*li,1.05*li,d))*(1.-smoothstep(.95*l0,1.05*l0,d))*2.;s+=vec4(texture2D(t,p).rgb,1.)*q;}
gl_FragColor=vec4(s.rgb/s.a,smoothstep(.4,1.6,L));}`, { t: null, ve: null, la: null, z: null, res: V2(), n: .05, f: 400 });
// buraco negro: cada raio de luz e curvado de verdade em volta da massa e atravessa um disco de gas em aneis de desenho
const mBuraco = passe(`varying vec2 u;uniform vec4 L;uniform vec4 N;uniform vec4 D;uniform float asp,tempo,pxl;${RND}
void main(){vec2 d=u-L.xy;d.y/=asp;d/=L.z;float r0=length(d);const float RM=6.4;if(r0>RM){gl_FragColor=vec4(0.);return;}
float ci=cos(D.x),si=sin(D.x),cr=cos(D.y),sr=sin(D.y);vec3 n=vec3(-sr*si,cr*si,-ci),e1=vec3(cr,sr,0.),e2=cross(n,e1);
vec3 x=vec3(d,-sqrt(max(RM*RM-r0*r0,0.))),v=vec3(0.,0.,1.),E=vec3(0.);float h2=r0*r0,T=1.,s0=dot(x,n),RO=D.w;bool cap=false;
for(int i=0;i<56;i++){float r2=dot(x,x),r=sqrt(r2);if(r<.40){cap=true;break;}if(r>RM*1.02&&dot(x,v)>0.)break;float ds=clamp(r*.17,.045,.7);v-=.577*h2*x/(r2*r2*r)*ds;vec3 y=x+v*ds;float s1=dot(y,n);
if(s0*s1<0.){vec3 q=mix(x,y,s0/(s0-s1));float R=length(q);if(R>1.12&&R<RO){float a=atan(dot(q,e2),dot(q,e1)),b=floor(R*7.),om=3.4/pow(b/7.+.6,1.5),A=a-tempo*om;
float g=ns(vec2(cos(A),sin(A))*(1.5+b*.16)+b*11.3)*.62+ns(vec2(cos(A),sin(A))*(3.4+b*.30)+b*3.7)*.38;float bd=fract(R*7.);float fio=smoothstep(.28,.64,g-abs(bd-.5)*.44+.11);fio*=smoothstep(0.,.16,bd)*smoothstep(1.,.80,bd)*.55+.45;
vec3 tg=normalize(cross(n,q));float be=.52/sqrt(R/1.12),dl=1./(1.+be*tg.z*si);float I=pow(1.30/R,1.9)*dl*dl*dl*(.30+fio*1.25)*smoothstep(RO,RO*.62,R)*smoothstep(1.12,1.24,R);
float q4=I*3.2,f4=q4*3.+.5;q4=mix(q4,(floor(f4)+smoothstep(.62,1.,fract(f4)))/3.,.55);vec3 k=mix(N.rgb*.30,N.rgb*1.05+.03,clamp(q4,0.,1.));k=mix(k,mix(N.rgb,vec3(1.),.62)*1.12,smoothstep(1.15,3.2,q4));float al=clamp(q4*1.5,0.,.94)*D.z;E+=T*k*(.42+min(q4,2.2)*.30)*al;T*=1.-al;}}
x=y;s0=s1;if(T<.03)break;}
T*=smoothstep(.992-pxl,.992+pxl,r0);float an=exp(-pow((r0-1.035)*24.,2.))*1.15+exp(-pow((r0-1.13)*9.,2.))*.22;E+=mix(N.rgb,vec3(1.),.62)*an*N.a;gl_FragColor=vec4(E*N.a,(1.-T)*N.a);}`, { L: V4(), N: V4(), D: V4(1.36, .3, 1, 4), asp: W / H, tempo: 0, pxl: .01 }, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor });
// raios de luz que saem de um ponto da tela
const mLuz = passe(`varying vec2 u;uniform sampler2D t;uniform vec2 c;uniform float dec;${RND}void main(){vec2 d=(u-c)/30.;vec2 p=u-d*h(gl_FragCoord.xy);vec3 s=vec3(0.);float k=1.;for(int i=0;i<28;i++){s+=texture2D(t,p).rgb*k;p-=d;k*=dec;}gl_FragColor=vec4(s/12.,1.);}`, { t: null, c: V2(), dec: .95 });

// composicao final
export const POS = {
  t: null, b0: null, b1: null, b2: null, b3: null, b4: null, z: null, bm: null, bn: null, br: null, pi: M4(), tempo: 0, move: 0, kb: 0, raiosF: 0, raiosC: new THREE.Color(1, 1, 1),
  brilho: .9, foco: 6, foca: 0, vin: .55, cinza: 0, clarao: V4(1, 1, 1, 0), escuro: 0, contraste: .42, sat: 1.12, expo: 1, sombra: new THREE.Color('#20123a'), luz: new THREE.Color('#ffe9c4'), tinta: .35, grao: .022, aberra: 0, radial: 0, anam: .22,
  lente: vet(4, () => V4()), onda: vet(4, () => V4()), ondaF: V4(), calor: vet(2, () => V4()), cx: vet(6, () => V4()), cz: vet(6, () => 0), rad: V2(.5, .5), asp: W / H, px: V2(1 / W, 1 / H),
  imp: V4(), impC: new THREE.Color('#ff8a2a'), impP: V2(.5, .5), lin: V4(), linC: V4(1, 1, 1, 0), linP: V2(.5, .5), borda: V4(), pb: V4(), pbC: V4(),
};
const mFinal = passe(`varying vec2 u;uniform sampler2D t,b0,b1,b2,b3,b4,z,bm,bn,br;uniform mat4 pi;uniform float tempo,move,kb,raiosF,brilho,foco,foca,vin,cinza,escuro,contraste,sat,expo,tinta,grao,aberra,radial,asp,anam;
uniform vec4 clarao;uniform vec3 sombra,luz,raiosC,impC;uniform vec4 lente[4],onda[4],calor[2],cx[6];uniform float cz[6];uniform vec4 ondaF,imp,lin,linC,borda,pb,pbC;uniform vec2 rad,px,impP,linP;${RND}
float vz(vec2 p,float m){if(m<.5){float b=1e8;for(int i=0;i<6;i++){vec2 e=abs(p-cx[i].xy)/max(cx[i].zw,vec2(1e-5));if(max(e.x,e.y)<1.)b=min(b,cz[i]);}if(b<1e7)return b;}float d=texture2D(z,p).x;vec4 q=pi*vec4(p*2.-1.,d*2.-1.,1.);return -q.z/q.w;}
float cunha(vec2 d,float N,float s,float r0,float dens){float a=(atan(d.y,d.x)/6.2831853+.5)*N,r=length(d),i=floor(a),f=fract(a);if(h(vec2(i,s))>dens)return 0.;float q=h(vec2(i+31.,s+7.)),l=clamp((r-r0*(.70+q*1.1))*(.45+q*.9),0.,.48);return l<=0.?0.:smoothstep(l,l*.72,abs(f-.5));}
void main(){vec2 p=u;float brilha=0.,ab=aberra,fura=1.;
for(int i=0;i<2;i++){vec4 K=calor[i];if(K.w<=0.)continue;vec2 d=p-K.xy;d.y/=asp;float k=K.w*smoothstep(K.z,K.z*.2,length(d));if(k>.001)p+=k*.013*vec2(ns(vec2(p.x*46.,p.y*70.-tempo*7.))-.5,(ns(vec2(p.x*52.+9.,p.y*64.-tempo*8.))-.5)*.8);}
for(int i=0;i<4;i++){float F=ondaF[i];if(F==0.)continue;vec4 K=onda[i];vec2 d=p-K.xy;d.y/=asp;float r=length(d)+1e-5,q=(r-K.z)/max(K.w,1e-4);float k=exp(-q*q*2.6)*F;vec2 e=d/r;e.y*=asp;p-=e*k*(q*.55+.45)*.055;brilha+=exp(-pow((q-.75)*3.2,2.))*F*.42;ab+=k*.010;}
vec2 q0=p;for(int i=0;i<4;i++){vec4 L=lente[i];if(L.z<=0.)continue;vec2 d=(p-L.xy);d.y/=asp;float r=length(d)+1e-5,R=L.z;
 float f=L.w*smoothstep(R*4.8,R*.9,r);float gira=f*.9*exp(-r/R*.9);float s=sin(gira),c=cos(gira);vec2 d2=mat2(c,-s,s,c)*d;d2*=1.-f*min(R*R/(r*r),3.2);d2.y*=asp;p=L.xy+d2;}
vec4 c4=texture2D(t,p);vec3 c=c4.rgb;if(ab>.0002){vec2 k=(p-.5)*ab*1.6;c=vec3(texture2D(t,p+k).r,c.g,texture2D(t,p-k).b);}
if(move>0.){vec4 M=texture2D(bm,p);c=mix(c,M.rgb,M.a*move);}
if(foca>0.){float d=vz(p,c4.a);float k=clamp(abs(1./foco-1./max(d,.05))*foca*3.,0.,1.);vec3 bl=mix(texture2D(b0,p).rgb,texture2D(b1,p).rgb,smoothstep(.35,1.,k));c=mix(c,bl,smoothstep(.04,.35,k));}
if(radial>0.){vec3 s=c;float j=h(gl_FragCoord.xy)-.5;for(int i=1;i<10;i++)s+=texture2D(t,mix(p,rad,radial*(float(i)+j)/10.)).rgb;c=s/10.;}
if(kb>0.){vec4 B=texture2D(bn,q0*kb);c=c*(1.-B.a)+B.rgb;fura=1.-.86*B.a*(1.-min(1.,max(B.r,max(B.g,B.b))*1.6));}
c+=fura*(texture2D(b2,p).rgb*.55+texture2D(b3,p).rgb*.50+texture2D(b4,p).rgb*.42)*brilho;
if(anam>0.){vec3 s=vec3(0.);for(int i=-5;i<6;i++){float f=float(i);s+=texture2D(b3,vec2(p.x+f*.050,p.y)).rgb*exp(-f*f*.07);}c+=s*anam*.10*vec3(.80,.72,1.25);}
if(raiosF>0.)c+=texture2D(br,q0).rgb*raiosF*raiosC;c+=brilha*(c*.9+.10);
c*=expo;float l=dot(c,vec3(.3,.55,.15));c=max(mix(vec3(l),c,sat),0.);{float m=max(c.r,max(c.g,c.b));vec3 pc=c/(1.+max(vec3(0.),c-.66)*.66);float mm=m<.68?m:.68+.44*(1.-exp(-(m-.68)*1.35));vec3 hp=c*(mm/max(m,1e-4));hp=mix(hp,vec3(mm),smoothstep(1.5,5.5,m)*.80);c=mix(pc,hp,.72);}c=pow(c,vec3(1./2.2));l=dot(c,vec3(.3,.55,.15));
c=mix(c,c*mix(vec3(1.),luz,.55)+luz*.035,smoothstep(.35,1.,l)*tinta*1.6);c=mix(c,c*.80+sombra*.36,(1.-smoothstep(.0,.55,l))*tinta*1.25);
c=clamp(c,0.,1.);c=mix(c,c*c*(3.-2.*c),contraste);vec2 v=u-.5;v.x*=.86;float vi=smoothstep(.30,.90,length(v)*1.12);c=mix(c,c*vec3(.40,.30,.48),vi*vin*1.2);l=dot(c,vec3(.3,.55,.15));c=mix(c,vec3(l*.92),cinza);
if(pb.w!=0.){vec2 d=u-pb.xy;d.y/=asp;float r=length(d)+(ns(u*vec2(9.,16.)*1.6+3.)-.5)*.10,m=smoothstep(pb.z+.03,pb.z-.03,r);if(pb.w<0.)m=1.-m;float G=m*abs(pb.w);if(pbC.w>0.){vec2 e=u-pbC.xy;e.y/=asp;float q=length(e)+(ns(u*vec2(11.,19.)*1.7+7.)-.5)*.07;G*=1.-pbC.w*smoothstep(pbC.z+.03,pbC.z-.03,q);}
 if(G>.002){vec2 w=vec2(u.x,u.y/asp)*(1.+.004*floor(mod(tempo*6.,3.)));float tl=pow(clamp(l*1.12,0.,1.),.72),g1=abs(fract((w.x+w.y)*74.+(ns(w*26.)-.5)*.9)-.5)*2.,g2=abs(fract((w.x-w.y)*70.+(ns(w*23.+5.)-.5)*.9)-.5)*2.;vec3 pa=vec3(.945,.930,.885)*mix(.40,1.,smoothstep(.0,.78,tl));pa*=1.-.30*smoothstep(.45,.10,g1)*smoothstep(.72,.40,tl);pa*=1.-.32*smoothstep(.45,.10,g2)*smoothstep(.44,.18,tl);pa*=.955+.09*ns(gl_FragCoord.xy*.42);float bo=exp(-pow((r-pb.z)*26.,2.))*.6;c=mix(c,pa*(1.-bo*.35),G);}}
if(borda.a>0.){vec2 e=min(u,1.-u);e.x*=1.35;float k=smoothstep(.20,0.,min(e.x,e.y)+(ns(u*vec2(9.,16.)+tempo*1.4)-.5)*.08);c=mix(c,c*.35+borda.rgb,k*borda.a);}
if(lin.x>0.){vec2 d=u-linP;d.y/=asp;float k=cunha(d,lin.z,floor(tempo*15.),lin.y,lin.w);c=mix(c,linC.rgb,k*lin.x);}
if(imp.x>0.){vec2 d=u-impP;d.y/=asp;float L=dot(c,vec3(.3,.55,.15)),r=length(d);float ra=cunha(d,110.,imp.z,imp.w,.62),rb=cunha(d,70.,imp.z+3.,imp.w*1.15,.40);L+=(ns(d*vec2(38.,38.)+imp.z*9.)-.5)*.05;
 float som=smoothstep(imp.y+.012,imp.y-.012,L),me=smoothstep(imp.y+.20,imp.y+.18,L)*(1.-som);vec3 k=mix(vec3(.985,.96,.90),impC,me);k=mix(k,impC,rb*(1.-som));vec3 vinho=vec3(.085,.0,.06);k=mix(k,vinho,som);k=mix(k,som>.5?impC:vinho,ra);c=mix(c,k,imp.x);}
c=mix(c,clarao.rgb,clarao.a);c*=1.-escuro;c+=(h(gl_FragCoord.xy+fract(tempo*7.13)*931.)-.5)*grao;gl_FragColor=vec4(c,1.);}`, POS);
const U = mFinal.uniforms;

/** padrao da imagem. traco = tinta do cenario; borrao = borrao de movimento; os outros sao ajustes de cor */
const ZERO = { aoF: .7, brilho: .9, foco: 6, foca: 0, vin: .55, cinza: 0, escuro: 0, contraste: .42, sat: 1.12, expo: 1, tinta: .35, grao: .022, aberra: 0, radial: 0, anam: .22, sombra: '#2a1650', luz: '#ffeccb', traco: 1, tracoEsp: 1, tracoLonge: 40, corTraco: '#1a0f2e', borrao: .85, limBrilho: 1.12 };
let A = ZERO;
/** ajustes de um quadro: comeca sempre do padrao.
 *  lentes [{x,y,r,f,nucleo,cor,inc,rola,disco,raioDisco}] · ondas [{x,y,r,l,f}] · calor [{x,y,r,f}] · raios {x,y,f,cor,dec}
 *  impacto {f,limiar,cor,centro,semente,r0} · linhas {f,r0,n,dens,cor,centro} · borda [r,g,b,a] · clarao [r,g,b,a]
 *  semCor {x,y,r,f} = o mundo vira desenho a lapis dentro do circulo (f negativo: fora dele) · ilha {x,y,r,f} = pedaco que continua colorido */
export function pos(o = {}) {
  const f = A = { ...ZERO, ...o }; for (const k in f) if (k in U && typeof f[k] === 'number') U[k].value = f[k];
  U.sombra.value.set(f.sombra).convertLinearToSRGB(); U.luz.value.set(f.luz).convertLinearToSRGB(); U.clarao.value.set(...(f.clarao || [1, 1, 1, 0])); U.borda.value.set(...(f.borda || [0, 0, 0, 0]));
  for (let i = 0; i < 4; i++) { const L = f.lentes?.[i], O = f.ondas?.[i]; U.lente.value[i].set(L?.x ?? 0, L?.y ?? 0, L?.r ?? 0, L?.f ?? 1); U.onda.value[i].set(O?.x ?? 0, O?.y ?? 0, O?.r ?? 0, O?.l ?? .05); U.ondaF.value.setComponent(i, O ? O.f ?? 1 : 0); if (i < 2) { const K = f.calor?.[i]; U.calor.value[i].set(K?.x ?? 0, K?.y ?? 0, K?.r ?? 0, K ? K.f ?? 1 : 0); } }
  { const p = f.semCor, q = f.ilha; U.pb.value.set(p?.x ?? .5, p?.y ?? .5, p?.r ?? 9, p ? (p.f ?? 1) : 0); U.pbC.value.set(q?.x ?? .5, q?.y ?? .5, q?.r ?? .2, q ? (q.f ?? 1) : 0); }
  U.rad.value.set(...(f.centro || [.5, .5])); const I = f.impacto; U.imp.value.set(I ? I.f ?? 1 : 0, I?.limiar ?? .40, I?.semente ?? 1, I?.r0 ?? .22); if (I) { U.impC.value.set(I.cor || '#ff8a2a').convertLinearToSRGB(); U.impP.value.set(...(I.centro || [.5, .5])); }
  const G = f.linhas; U.lin.value.set(G ? G.f ?? 1 : 0, G?.r0 ?? .34, G?.n ?? 90, G?.dens ?? .5); if (G) { const k = new THREE.Color(G.cor || '#ffffff').convertLinearToSRGB(); U.linC.value.set(k.r, k.g, k.b, 1); U.linP.value.set(...(G.centro || [.5, .5])); }
  U.raiosF.value = f.raios ? f.raios.f ?? 1 : 0; if (f.raios) U.raiosC.value.set(f.raios.cor || '#ffffff');
}

// ---------- atores, transparencias e movimento
const feitos = new WeakSet();
/** tudo o que e transparente cobre a tinta do cenario de tras (canal alfa) */
function protege(m) { if (feitos.has(m)) return; feitos.add(m); if (!m.transparent) return; const N = THREE; if (m.blending === N.NormalBlending) { m.blendSrc = m.premultipliedAlpha ? N.OneFactor : N.SrcAlphaFactor; m.blendDst = N.OneMinusSrcAlphaFactor; } else if (m.blending === N.AdditiveBlending) { m.blendSrc = N.SrcAlphaFactor; m.blendDst = N.OneFactor; } else if (m.blending !== N.CustomBlending) return; const ad = m.blending === N.AdditiveBlending; m.blending = N.CustomBlending; m.blendEquation = N.AddEquation; m.blendSrcAlpha = N.ZeroFactor; m.blendDstAlpha = ad && !m.userData.cobre ? N.OneFactor : N.OneMinusSrcAlphaFactor; m.needsUpdate = true; }
const vA = new THREE.Vector3(), vB = new THREE.Vector3();
/** avisa os atores (cabelo, dedos, resolucao) e guarda de onde a camera veio. seco = so para saber o passado, sem desenhar */
export function prepara(cena, cam, T, seco = true) {
  cena.updateMatrixWorld(); cam.updateMatrixWorld(); const M = cena.userData.mov || (cena.userData.mov = { vp: M4(), vp0: M4(), T: -99, T0: -99 }), ats = []; cena.traverse(o => { if (o.userData.antes) ats.push(o); if (!seco) for (const m of [].concat(o.material || [])) protege(m); });
  for (const o of ats) o.userData.antes(cam, seco); if (Math.abs(T - M.T) > 1e-6) { M.vp0.copy(M.vp); M.T0 = M.T; } M.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); M.T = T; M.ats = ats; M.liga = T - M.T0 > 1e-5 && T - M.T0 < .1; return M;
}
function mede(M, cam) { // caixa na tela, distancia e deslocamento de cada ator; devolve o maior movimento em pixels
  const ls = []; for (const o of M.ats) { const m = o.userData.malha; if (!m || !o.visible || !m.visible) continue; m.geometry.boundingBox || m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z = 0, fora = 0; for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) { vA.set(x, y, 0).applyMatrix4(m.matrixWorld); vB.copy(vA).applyMatrix4(cam.matrixWorldInverse); if (vB.z > -.06) { fora++; continue; } z += -vB.z / 4; vA.project(cam); x0 = Math.min(x0, vA.x); x1 = Math.max(x1, vA.x); y0 = Math.min(y0, vA.y); y1 = Math.max(y1, vA.y); } if (fora || x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) continue; ls.push([z, (x0 + x1) / 4 + .5, (y0 + y1) / 4 + .5, (x1 - x0) / 4, (y1 - y0) / 4, o.userData.anda]); }
  ls.sort((a, b) => a[0] - b[0]); const cx = mVel.uniforms.cx.value, an = mVel.uniforms.an.value; let q = 0; const px = (p, d) => { vA.copy(p).project(cam); vB.copy(p); if (d) vB.sub(d); const e = M.vp0.elements, x = vB.x, y = vB.y, z = vB.z, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < .05) return 0; return Math.hypot((vA.x - (e[0] * x + e[4] * y + e[8] * z + e[12]) / w) * W / 2, (vA.y - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w) * H / 2); };
  for (let i = 0; i < 6; i++) { const l = ls[i]; U.cx.value[i].set(l?.[1] ?? 0, l?.[2] ?? 0, l?.[3] ?? 0, l?.[4] ?? 0); cx[i].copy(U.cx.value[i]); U.cz.value[i] = l ? l[0] : 0; an[i].set(l?.[5]?.x ?? 0, l?.[5]?.y ?? 0, l?.[5]?.z ?? 0, l ? l[0] : 1e9); if (l && M.liga) q = Math.max(q, px(new THREE.Vector3(l[1] * 2 - 1, l[2] * 2 - 1, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(l[0]).add(cam.position), l[5])); }
  if (M.liga) for (const z of [2.2, 7, 30]) for (const x of [-.8, 0, .8]) for (const y of [-.8, 0, .8]) q = Math.max(q, px(new THREE.Vector3(x, y, .5).unproject(cam).sub(cam.position).normalize().multiplyScalar(z).add(cam.position))); return q;
}
export function renderiza(cena, cam, t, alvoFim = null) {
  const w = rtCena.width, h = rtCena.height, M = prepara(cena, cam, t, false); R.setRenderTarget(rtCena); R.render(cena, cam); const pi = cam.projectionMatrixInverse, z = rtCena.depthTexture, foc = h * cam.projectionMatrix.elements[5] / 2, movido = mede(M, cam);
  if (A.aoF > 0) { const u = mAO.uniforms; u.z.value = z; u.pi.value.copy(pi); u.px.value.set(1 / w, 1 / h); u.foc.value = cam.projectionMatrix.elements[0] / 2; roda(mAO, rtAO); mAOb.uniforms.t.value = rtAO.texture; mAOb.uniforms.px.value.set(2 / w, 2 / h); roda(mAOb, rtAO2); }
  if (A.traco > 0) { const u = mTraco.uniforms; u.z.value = z; u.px.value.set(1 / w, 1 / h); u.n.value = cam.near; u.f.value = cam.far; u.foc.value = foc; u.esp.value = A.tracoEsp * Math.max(ESC, .45); u.longe.value = A.tracoLonge; roda(mTraco, rtTraco); }
  { const u = mJunta.uniforms; u.t.value = rtCena.texture; u.ao.value = rtAO2.texture; u.k.value = rtTraco.texture; u.px.value.set(1 / w, 1 / h); u.aoF.value = A.aoF; u.tr.value = A.traco; u.cT.value.set(A.corTraco).multiplyScalar(.75); roda(mJunta, rtJunta); }
  // buraco negro
  const bs = (A.lentes || []).filter(l => l && l.r > .0004 && (l.nucleo ?? 1) > .01).slice(0, 3); let kb = 0; if (bs.length) { kb = bs.some(l => l.r > .30) ? .75 : 1; rtBuraco.viewport.set(0, 0, w * kb, h * kb); rtBuraco.scissorTest = false; R.setRenderTarget(rtBuraco); R.setClearAlpha(0); R.clear(); R.setClearAlpha(1); rtBuraco.scissorTest = true; const u = mBuraco.uniforms;
    for (const l of bs) { const rx = l.r * 6.5, ry = rx * W / H, x0 = lim(l.x - rx), x1 = lim(l.x + rx), y0 = lim(l.y - ry), y1 = lim(l.y + ry); if (x1 <= x0 || y1 <= y0) continue; rtBuraco.scissor.set(Math.floor(x0 * w * kb), Math.floor(y0 * h * kb), Math.ceil((x1 - x0) * w * kb) + 1, Math.ceil((y1 - y0) * h * kb) + 1); const c = typeof l.cor === 'string' ? new THREE.Color(l.cor).toArray() : l.cor ?? [.42, .2, 1]; u.L.value.set(l.x, l.y, l.r, 1); u.N.value.set(c[0], c[1], c[2], l.nucleo ?? 1); u.D.value.set(l.inc ?? 1.34, l.rola ?? .32, l.disco ?? 1, l.raioDisco ?? 3.9); u.tempo.value = t; u.pxl.value = 1.4 / (w * kb * l.r); roda(mBuraco, rtBuraco, false); } }
  // borrao de movimento
  let mv = 0; if (A.borrao > 0 && M.liga && movido > 2.2) { const u = mVel.uniforms; u.z.value = z; u.t.value = rtJunta.texture; u.pi.value.copy(pi); u.cw.value.copy(cam.matrixWorld); u.vp0.value.copy(M.vp0); u.kk.value = A.borrao * (1 / 30) / (M.T - M.T0); roda(mVel, rtVel); mLad.uniforms.t.value = rtVel.texture; mLad.uniforms.px.value.set(1 / rtLad.width, 1 / rtLad.height); roda(mLad, rtLad); mLad.uniforms.t.value = rtLad.texture; mLad.uniforms.px.value.set(2 / rtLad.width, 2 / rtLad.height); roda(mLad, rtLad2);
    const m = mMove.uniforms; m.t.value = rtJunta.texture; m.ve.value = rtVel.texture; m.la.value = rtLad2.texture; m.z.value = z; m.res.value.set(rtMov.width, rtMov.height); m.n.value = cam.near; m.f.value = cam.far; roda(mMove, rtMov); mv = 1; }
  const borra = (i, n = 1) => { const [a, b] = rtB[i]; for (let k = 0; k < n; k++) { mBorra.uniforms.t.value = a.texture; mBorra.uniforms.d.value.set(1 / a.width, 0); roda(mBorra, b); mBorra.uniforms.t.value = b.texture; mBorra.uniforms.d.value.set(0, 1 / a.height); roda(mBorra, a); } }, copia = (de, para) => { mCopia.uniforms.t.value = de.texture; roda(mCopia, para); };
  if (A.foca > 0) { copia(rtJunta, rtB[0][0]); borra(0); copia(rtB[0][0], rtB[1][0]); borra(1, 2); U.b0.value = rtB[0][0].texture; U.b1.value = rtB[1][0].texture; }
  { const u = mBrilho.uniforms; u.t.value = rtJunta.texture; u.bn.value = rtBuraco.texture; u.kb.value = kb; u.px.value.set(1 / w, 1 / h); u.lim.value = A.limBrilho; roda(mBrilho, rtB[2][0]); }
  if (A.raios) { const u = mLuz.uniforms; u.t.value = rtB[2][0].texture; u.c.value.set(A.raios.x, A.raios.y); u.dec.value = A.raios.dec ?? .95; roda(mLuz, rtLuz); mBorra.uniforms.t.value = rtLuz.texture; mBorra.uniforms.d.value.set(1 / rtLuz.width, 0); roda(mBorra, rtLuz2); mBorra.uniforms.t.value = rtLuz2.texture; mBorra.uniforms.d.value.set(0, 1 / rtLuz.height); roda(mBorra, rtLuz); }
  borra(2, 2); copia(rtB[2][0], rtB[3][0]); borra(3, 3); copia(rtB[3][0], rtB[4][0]); borra(4, 3);
  U.t.value = rtJunta.texture; U.b2.value = rtB[2][0].texture; U.b3.value = rtB[3][0].texture; U.b4.value = rtB[4][0].texture; U.z.value = z; U.bm.value = rtMov.texture; U.move.value = mv; U.bn.value = rtBuraco.texture; U.kb.value = kb; U.br.value = rtLuz.texture; U.pi.value.copy(pi); U.tempo.value = t; roda(mFinal, alvoFim); return { movido };
}
/** ponto do mundo -> tela em uv (0..1, y para cima) */
const _v = new THREE.Vector3();
export function naTela(p, cam) { cam.updateMatrixWorld(); _v.set(...(Array.isArray(p) ? p : [p.x, p.y, p.z])).project(cam); return [_v.x * .5 + .5, _v.y * .5 + .5, _v.z]; }
/** camera com inclinacao, leve respiro de mao e tremor */
export function camera(cam, { p, a, fov = 40, rola = 0, mao = 1, treme = 0, t = 0, gira = 0, sobe = 0 }) {
  const m = .012 * mao;
  cam.position.set(p[0] + onda1(t * .7, 1) * m, p[1] + onda1(t * .6, 2) * m, p[2]);
  cam.up.set(Math.sin(rola), Math.cos(rola), 0);
  cam.lookAt(a[0] + onda1(t * .5, 3) * m, a[1] + onda1(t * .55, 4) * m, a[2]);
  if (gira) cam.rotateY(gira); if (sobe) cam.rotateX(sobe);
  if (treme) { const q = Math.round(t * 30); cam.position.x += (acaso(q) - .5) * treme; cam.position.y += (acaso(q + 77) - .5) * treme; cam.rotateZ((acaso(q + 33) - .5) * treme * .12); }
  cam.fov = fov; cam.near = .05; cam.far = 400; cam.aspect = W / H; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
}
