// Motor de imagem: desenha a cena em HDR e aplica o acabamento de cinema (brilho, foco, raios de luz, desfoque de
// movimento, ondas de choque, quadros de impacto) e os dois mundos especiais: PAPEL (nanquim) e SONAR (som que revela).
import * as THREE from './lib/three.js';
import { G } from './ruido.js';

const VERT = `out vec2 vUv; in vec3 position; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;
const CAB = `precision highp float; precision highp sampler2D; in vec2 vUv; out vec4 cor;`;
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 9);
const camT = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), cenaT = new THREE.Scene(), quadro = new THREE.Mesh(tri); quadro.frustumCulled = false; cenaT.add(quadro);

class Passe {
  constructor(frag, u, defines = {}) {
    this.u = u;
    this.m = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: CAB + frag, uniforms: u, defines, depthTest: false, depthWrite: false, blending: THREE.NoBlending });
  }
  vai(r, alvo) { quadro.material = this.m; r.setRenderTarget(alvo); r.render(cenaT, camT); }
}
const T = (v = null) => ({ value: v });

// todos os ajustes de imagem que o roteiro pode mexer, com o valor de repouso
export const VISUAL = () => ({
  exposicao: 1, brilho: .9, limiar: 1.05, contraste: 1.06, satura: 1.08, quente: 0, sombras: [0, 0, 0], luzes: [1, 1, 1],
  vinheta: .40, grao: .035, aberr: .0012, barra: 0, fade: 0, fadeCor: [0, 0, 0], flash: 0, flashCor: [1, .95, .85],
  papel: 0, papelOuro: 1, sonar: 0, impacto: 0, linhas: 0, linhasC: [.5, .5], linhasCor: [1, 1, 1], raios: 0, raiosCor: [1, .8, .5], foco: 6, abertura: 0, rolagem: 0,
  corR: 0, corP: [0, 1, 0], cortina: 0, cortinaTipo: 0, agua: 0, rasgo: 0, desfoque: 1, tinta: 0,
});

export class Motor {
  constructor(canvas, q) {
    this.q = q;
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!q.guarda });
    r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.autoClear = true;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.info.autoReset = false;
    this.v = VISUAL();
    this.vpAnt = new THREE.Matrix4(); this.vp = new THREE.Matrix4(); this.inv = new THREE.Matrix4(); this.corte = true;
    this.choques = Array.from({ length: 4 }, () => new THREE.Vector4(0, 0, 0, 0)); this.sons = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, -1)); this.sonsF = new Float32Array(6);
    this.solTela = new THREE.Vector3(.5, .8, 0);
    this._passes();
  }
  _passes() {
    this.baixa = new Passe(`uniform sampler2D t; uniform vec2 px; uniform float limiar; uniform bool prim;
      vec3 a(vec2 o){ return texture(t, vUv + o * px).rgb; }
      float k(vec3 c){ return 1. / (1. + max(c.r, max(c.g, c.b))); }
      void main(){
        vec3 A=a(vec2(-2,-2)),B=a(vec2(0,-2)),C=a(vec2(2,-2)),D=a(vec2(-2,0)),E=a(vec2(0)),F=a(vec2(2,0)),Gg=a(vec2(-2,2)),H=a(vec2(0,2)),I=a(vec2(2,2)),J=a(vec2(-1,-1)),K=a(vec2(1,-1)),L=a(vec2(-1,1)),M=a(vec2(1,1));
        vec3 g0=(J+K+L+M)*.25,g1=(A+B+D+E)*.25,g2=(B+C+E+F)*.25,g3=(D+E+Gg+H)*.25,g4=(E+F+H+I)*.25; vec3 c;
        if (prim) { float w0=k(g0)*.5,w1=k(g1)*.125,w2=k(g2)*.125,w3=k(g3)*.125,w4=k(g4)*.125; c=(g0*w0+g1*w1+g2*w2+g3*w3+g4*w4)/(w0+w1+w2+w3+w4);
          float l=max(c.r,max(c.g,c.b)), s=clamp(l-limiar+.4,0.,.8); s=s*s/1.6; c*=max(s,l-limiar)/max(l,1e-4); c=min(c,vec3(24.)); }
        else c=g0*.5+(g1+g2+g3+g4)*.125;
        cor=vec4(max(c,vec3(0.)),1.); }`, { t: T(), px: T(new THREE.Vector2()), limiar: T(1), prim: T(false) });
    this.sobe = new Passe(`uniform sampler2D t, u; uniform vec2 px; uniform float f;
      void main(){ vec3 c=vec3(0.); for(int j=-1;j<2;j++) for(int i=-1;i<2;i++){ float w=float((2-abs(i))*(2-abs(j)))/16.; c+=texture(t,vUv+vec2(i,j)*px).rgb*w; }
        cor=vec4(texture(u,vUv).rgb+c*f,1.); }`, { t: T(), u: T(), px: T(new THREE.Vector2()), f: T(1) });
    const PROF = `uniform sampler2D tz; uniform vec2 pl; float zl(vec2 p){ float d=texture(tz,p).r*2.-1.; return 2.*pl.x*pl.y/(pl.y+pl.x-d*(pl.y-pl.x)); }`;
    this.mov = new Passe(`uniform sampler2D t, tz; uniform mat4 re; uniform float f; uniform vec2 lim;
      void main(){ vec4 c0=texture(t,vUv); float d=texture(tz,vUv).r; vec4 p=re*vec4(vUv*2.-1.,d*2.-1.,1.); vec2 v=(vUv-(p.xy/p.w*.5+.5))*f*c0.a; float l=length(v*lim); v*=min(1.,.045/max(l,1e-5));
        if(l<.0012){ cor=c0; return; } float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; vec4 s=vec4(c0.rgb,1.);
        for(int i=0;i<9;i++){ float q=(float(i)+j)/8.-.5; vec4 a=texture(t,vUv+v*q); float w=mix(.12,1.,a.a); s+=vec4(a.rgb*w,w); } cor=vec4(s.rgb/s.a,c0.a); }`,
      { t: T(), tz: T(), re: T(new THREE.Matrix4()), f: T(.5), lim: T(new THREE.Vector2(1, .56)) });
    this.dofA = new Passe(PROF + `uniform sampler2D t; uniform float foco, ab, zona; uniform vec2 px;
      void main(){ vec3 c=vec3(0.); for(int j=0;j<2;j++) for(int i=0;i<2;i++) c+=min(texture(t,vUv+(vec2(i,j)*2.-1.)*px).rgb,vec3(14.)); float z=zl(vUv), dz=z-foco; dz=sign(dz)*max(0.,abs(dz)-zona); cor=vec4(c*.25,clamp(dz/z*ab,-1.,1.)); }`,
      { t: T(), tz: T(), pl: T(new THREE.Vector2()), foco: T(5), ab: T(1), zona: T(.5), px: T(new THREE.Vector2()) });
    this.dofB = new Passe(`uniform sampler2D t; uniform vec2 raio;
      void main(){ vec4 c0=texture(t,vUv); float a0=abs(c0.a); vec4 s=vec4(c0.rgb,1.)*.35; float cob=0.; float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;
        for(int i=1;i<30;i++){ float r=sqrt(float(i)/29.), a=float(i)*2.39996+j; vec4 q=texture(t,vUv+vec2(cos(a),sin(a))*r*raio); float k=q.a<0.?abs(q.a):min(abs(q.a),a0*1.1+ (q.a<c0.a?0.:0.)); float w=smoothstep(r-.16,r+.06,k);
          s+=vec4(q.rgb,1.)*w*(1.+.35*max(0.,dot(q.rgb,vec3(.3))-.8)); if(q.a<0.) cob+=w; }
        cor=vec4(s.rgb/s.a,max(a0,clamp(cob/14.,0.,1.))); }`, { t: T(), raio: T(new THREE.Vector2()) });
    this.dofC = new Passe(`uniform sampler2D t,b; void main(){ vec4 c=texture(t,vUv), d=texture(b,vUv); cor=vec4(mix(c.rgb,d.rgb,smoothstep(.04,.26,d.a)),c.a); }`, { t: T(), b: T() });
    this.raio = new Passe(`uniform sampler2D t, tz; uniform vec3 sol; uniform vec2 asp; uniform float lim;
      void main(){ vec2 d=(sol.xy-vUv); float n=length(d*asp); vec3 s=vec3(0.); float w=1., j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453); vec2 p=vUv+d/30.*j;
        for(int i=0;i<30;i++){ vec2 q=clamp(p,vec2(.001),vec2(.999)); float ceu=step(.99999,texture(tz,q).r); vec3 c=texture(t,q).rgb; float l=dot(c,vec3(.3,.5,.2)); float r=length((q-sol.xy)*asp); s+=min(c,vec3(6.))*ceu*smoothstep(lim,lim+.7,l)*w*smoothstep(.75,.0,r); w*=.955; p+=d/30.; }
        cor=vec4(s/30.*smoothstep(1.6,.2,n)*sol.z,1.); }`, { t: T(), tz: T(), sol: T(new THREE.Vector3()), asp: T(new THREE.Vector2(1.77, 1)), lim: T(.5) });
    const v = this.v, U = this.uf = { t: T(), tz: T(), tb: T(), tr: T(), uR2: G.uR2, pl: T(new THREE.Vector2()), inv: T(this.inv), cam: T(new THREE.Vector3()), res: T(new THREE.Vector2()), tempo: T(0), relogio: T(0), choque: T(this.choques), son: T(this.sons), sonF: T(this.sonsF), rasgoN: T(0) };
    for (const k in v) U['v_' + k] = T(Array.isArray(v[k]) ? (v[k].length === 2 ? new THREE.Vector2(...v[k]) : new THREE.Vector3(...v[k])) : v[k]);
    const decl = Object.keys(v).map(k => `uniform ${Array.isArray(v[k]) ? (v[k].length === 2 ? 'vec2' : 'vec3') : 'float'} v_${k};`).join('\n');
    this.fim = new Passe(PROF + decl + `
      uniform sampler2D t, tb, tr, uR2; uniform mat4 inv; uniform vec3 cam; uniform vec2 res; uniform float tempo, relogio; uniform vec4 choque[4]; uniform vec4 son[6]; uniform float sonF[6];
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233))) * 43758.5453); }
      vec3 aces(vec3 x){ x*=.80; return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
      float lum(vec3 c){ return dot(c, vec3(.2126,.7152,.0722)); }
      vec3 mundo(vec2 p){ vec4 q=inv*vec4(p*2.-1.,texture(tz,p).r*2.-1.,1.); return q.xyz/q.w; }
      float borda(vec2 p, float w, float s){ vec2 e=vec2(w)/res; float c=1./zl(p); float l=1./zl(p-vec2(e.x,0.)),r=1./zl(p+vec2(e.x,0.)),b=1./zl(p-vec2(0.,e.y)),a=1./zl(p+vec2(0.,e.y)); return smoothstep(s,s*4.,(abs(l+r-2.*c)+abs(a+b-2.*c))/c); }
      void main(){
        float A=res.x/res.y; vec2 uv=vUv, ce=uv-.5;
        // onda de choque e agua entortam a imagem
        for(int i=0;i<4;i++){ vec4 q=choque[i]; if(q.w<=0.) continue; vec2 d=(uv-q.xy)*vec2(A,1.); float r=length(d), k=(r-q.z)/(.045+q.z*.22); if(abs(k)<1.) uv-=normalize(d+1e-5)/vec2(A,1.)*(1.-k*k)*(1.-k*k)*k*q.w*.11; }
        if(v_agua>0.) uv+=vec2(texture(uR2,uv*1.3+tempo*.05).r-.5,texture(uR2,uv.yx*1.6-tempo*.04).r-.5)*.03*v_agua;
        if(v_rasgo>0.){ float l=(uv.x-.5)*A*.35+(uv.y-.5)+ (texture(uR2,vec2(uv.x*1.2,.3)).r-.5)*.30+(texture(uR2,vec2(uv.x*5.,.7)).r-.5)*.05; float ab=v_rasgo*v_rasgo*1.1; uv+=vec2(-.12,.5)*sign(l)*-min(ab,abs(l)+.5)*step(ab,abs(l))*.6; }
        vec3 c; float ab=v_aberr*(1.+dot(ce,ce)*6.);
        if(ab>.0004){ vec2 o=ce*ab*2.; c=vec3(texture(t,uv-o).r,texture(t,uv).g,texture(t,uv+o).b); } else c=texture(t,uv).rgb;
        float masc=1.-texture(t,uv).a; vec3 bl=texture(tb,uv).rgb;
        c+=bl*v_brilho+texture(tr,uv).rgb*v_raios*v_raiosCor;
        float z=zl(uv);
        if(v_sonar>0.){                                   // so o som mostra as coisas
          vec3 P=mundo(uv); float e=borda(uv,1.35,.0022)+borda(uv,2.6,.006)*.35; float ne=0., re=0.;
          for(int i=0;i<6;i++){ if(son[i].w<0.) continue; float d=distance(P,son[i].xyz), k=son[i].w-d; float cr=exp(-abs(k)*3.2), ras=smoothstep(0.,.25,k)*exp(-max(k,0.)*.30); ne+=(cr*1.4+ras)*sonF[i]; re+=(exp(-abs(k)*7.)*.55 + ras*.05*(.5+.5*sin(k*22.)))*sonF[i]; }
          vec3 ou=vec3(1.,.60,.18), vi=vec3(.62,.25,1.); vec3 tom=mix(ou,mix(vi,vec3(1.,.5,.1),smoothstep(.0,.10,c.r-c.b)),masc);
          vec3 s=tom*e*(ne*2.2+masc*.10)+tom*re*(.35+.4*masc)*smoothstep(60.,10.,z)+vec3(.004,.007,.014)+tom*lum(min(c,vec3(1.)))*.10*ne; s+=max(c-1.4,0.)*.8+bl*.35;
          c=mix(c,s,v_sonar);
        }
        c*=v_exposicao; float pap_=v_papel, anc=0.; if(v_corR>0.){ vec3 P=mundo(uv); float d=distance(P,v_corP)+(texture(uR2,P.xz*.11+P.y*.07).r-.5)*2.4; pap_*=smoothstep(v_corR-.15,v_corR+.15,d); anc=exp(-abs(d-v_corR)*2.2)*step(.01,v_papel); }
        if(pap_<1.){
          c=mix(c,c*vec3(1.12,1.,.86),v_quente); c=aces(c); c=pow(c,vec3(1./2.2));
          float l=lum(c); c=mix(vec3(l),c,v_satura); c=(c-.5)*v_contraste+.5; c=c*v_luzes+v_sombras*(1.-l);
        }
        if(pap_>0.){                                   // mundo de nanquim: papel, agua e tinta
          vec3 b=min(texture(t,uv).rgb*v_exposicao,vec3(4.)); float l=pow(clamp(lum(b)*1.25,0.,1.),.52); float mx=max(b.r,max(b.g,b.b)),mn=min(b.r,min(b.g,b.b)); float sat=(mx-mn)/(mx+.02);
          vec2 pp=uv*vec2(A,1.); float gr=texture(uR2,pp*1.9).a, fi=texture(uR2,pp*vec2(.9,3.1)+.3).a, nu=texture(uR2,pp*.55+.2).r;
          vec3 pap=vec3(.925,.895,.835)*(.90+.13*gr+.06*fi)*(.94+.10*nu);
          float far=smoothstep(170.,300.,z); float tom=1.-l; tom=smoothstep(.10,.92,tom+(nu-.5)*.22+(gr-.5)*.16); float deg=floor(tom*4.+.5+(gr-.5)*.9)/4.; tom=mix(tom,deg,.55);
          tom*=mix(1.,.0,far);
          float e=borda(uv,1.4+1.8*nu,.0035); e=max(e,borda(uv,2.6,.02)*.8)*smoothstep(.18,.5,texture(uR2,pp*vec2(1.7,2.3)).g+.30); e*=1.-smoothstep(30.,75.,z);
          vec3 tin=vec3(.055,.050,.070); vec3 r=mix(pap,tin,clamp(tom*.93,0.,1.)); r=mix(r,tin,clamp(e,0.,1.)*.92);
          float verm=smoothstep(.55,.85,sat)*smoothstep(.10,.30,b.r)*smoothstep(.45,.20,b.g/(b.r+.001)); float ouro=smoothstep(.45,.75,sat)*smoothstep(.12,.40,b.r)*smoothstep(.36,.50,b.g/(b.r+.001))*step(b.b,b.g*.9)*v_papelOuro;
          r=mix(r,vec3(.80,.13,.07)*(.55+.6*l+.2*gr),verm*.95); r=mix(r,vec3(.93,.60,.13)*(.35+.95*l+.2*gr),ouro*.92*(1.-verm)); r+=bl*.25*vec3(1.,.8,.4)*v_papelOuro;
          c=mix(c,r,pap_);
        }
        c+=vec3(1.,.68,.26)*anc*.9;
        if(v_linhas>0.){                                  // linhas de velocidade
          vec2 d=(vUv-v_linhasC)*vec2(A,1.); float a=atan(d.y,d.x), r=length(d); float q=floor(relogio*24.); float n=texture(uR2,vec2(a*1.9+q*.37,q*.173)).r*.55+texture(uR2,vec2(a*7.3-q*.21,q*.31)).r*.45; float k=smoothstep(.60-.10*v_linhas,.70,n)*smoothstep(.30,.85,r+.25*n)*v_linhas; c=mix(c,v_linhasCor,k*.85);
        }
        if(v_impacto>0.){                                 // quadro de impacto, dois tons
          float l=lum(c), e=borda(vUv,2.2,.004); vec2 d=(vUv-v_linhasC)*vec2(A,1.); float a=atan(d.y,d.x); float n=texture(uR2,vec2(a*2.3+floor(relogio*24.)*.41,.2)).r*.6+texture(uR2,vec2(a*8.,.6)).r*.4; float k=smoothstep(.46,.50,l+(n-.5)*.5*smoothstep(.1,.6,length(d))+masc*.10);
          vec3 cl=v_impacto<1.5?vec3(.98,.95,.88):v_impacto<2.5?vec3(1.,.74,.22):vec3(.80,.55,1.), es=vec3(.03,.02,.05); if(fract(v_impacto)>.4) k=1.-k; c=mix(es,cl,k); c=mix(c,mix(cl,es,k),e*.9*(1.-masc*.2));
        }
        if(v_tinta>0.){ float n=texture(uR2,uv*vec2(A,1.)*.8+.1).r*.7+texture(uR2,uv*3.).r*.3; float r=length(ce*vec2(A,1.)); float k=smoothstep(.02,-.02,(n*.8+(.95-r)*.55)-v_tinta*1.35); c=mix(c,vec3(.018,.012,.030),k); }
        float gr=h(vUv*res+fract(relogio)*61.7)-.5; float l=lum(c); c+=gr*v_grao*(1.-l*.55);
        c*=1.-v_vinheta*smoothstep(.28,1.05,length(ce*vec2(mix(1.,A,.35),1.))*1.35)*(1.-pap_*.6);
        c=mix(c,v_flashCor,clamp(v_flash,0.,1.)); 
        if(v_cortina>0.){                                 // passagem de cena com pincelada
          float n=texture(uR2,vec2(vUv.x*.35,vUv.y*2.2)).g, m=texture(uR2,vec2(vUv.x*.8+.3,vUv.y*5.)).g; float p=vUv.x*.82+vUv.y*.10+(n-.5)*.42+(m-.5)*.10; float k=v_cortina<1.?smoothstep(p-.015,p+.015,v_cortina*1.5-.28):1.-smoothstep(p-.015,p+.015,(v_cortina-1.)*1.5-.28); vec3 cc=v_cortinaTipo<.5?vec3(.022,.016,.034)*(.8+.5*m):v_cortinaTipo<1.5?vec3(.925,.895,.835)*(.92+.1*m):vec3(1.,.80,.42)*(.9+.2*m); c=mix(c,cc,k);
        }
        c=mix(c,v_fadeCor,clamp(v_fade,0.,1.));
        if(v_barra>0.){ float b=v_barra*.5; c*=step(b,vUv.y)*step(vUv.y,1.-b); }
        cor=vec4(max(c,0.),1.); }`, U);
  }
  tamanho(w, h, forca) {
    w = Math.max(16, Math.round(w)); h = Math.max(16, Math.round(h)); if (!forca && this.w === w && this.h === h) return; this.w = w; this.h = h;
    this.r.setPixelRatio(1); this.r.setSize(w, h, false);
    for (const a of this.alvos || []) { a.depthTexture?.dispose(); a.dispose(); }
    const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }, novo = (a, b, e) => new THREE.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), { ...o, ...e });
    const dt = new THREE.DepthTexture(w, h, THREE.UnsignedIntType); dt.format = THREE.DepthFormat;
    this.base = novo(w, h, { depthBuffer: true, samples: this.q.msaa || 0, depthTexture: dt });
    this.p1 = novo(w, h); this.p2 = novo(w, h); this.m1 = novo(w / 2, h / 2); this.m2 = novo(w / 2, h / 2); this.rr = novo(w / 4, h / 4);
    this.bd = []; this.bu = []; const n = this.q.niveis || 6; for (let i = 0, a = w / 2, b = h / 2; i < n; i++, a /= 2, b /= 2) { this.bd.push(novo(a, b)); this.bu.push(novo(a, b)); }
    this.alvos = [this.base, this.p1, this.p2, this.m1, this.m2, this.rr, ...this.bd, ...this.bu];
    const z = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); z.needsUpdate = true; this.preto = z;
  }
  // desenha: antes() pode renderizar reflexos; v = ajustes de imagem
  desenhar(cena, cam, v, relogio, antes, alvo = null) {
    const r = this.r, q = this.q; r.info.reset(); r.shadowMap.autoUpdate = true;       // a sombra e calculada uma vez por quadro, no primeiro passe
    if (antes) antes(r, cam);
    cam.updateMatrixWorld(); this.vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.inv.copy(this.vp).invert();
    r.setRenderTarget(this.base); r.clear(); r.render(cena, cam); r.shadowMap.autoUpdate = true;
    let at = this.base.texture; const tz = this.base.depthTexture;
    if (q.mov !== false && !this.corte && v.desfoque > 0) {
      const u = this.mov.u; u.t.value = at; u.tz.value = tz; u.re.value.multiplyMatrices(this.vpAnt, this.inv); u.f.value = .55 * v.desfoque * (this.fatorMov ?? 1); this.mov.vai(r, this.p1); at = this.p1.texture;
    }
    this.vpAnt.copy(this.vp); this.corte = false;
    if (q.dof !== false && v.abertura > .002) {
      let u = this.dofA.u; u.t.value = at; u.tz.value = tz; u.pl.value.set(cam.near, cam.far); u.foco.value = v.foco; u.ab.value = v.abertura * 6; u.zona.value = this.zona ?? .5; u.px.value.set(.5 / this.w, .5 / this.h); this.dofA.vai(r, this.m1);
      u = this.dofB.u; u.t.value = this.m1.texture; const R = .020; u.raio.value.set(R * this.h / this.w, R); this.dofB.vai(r, this.m2);
      u = this.dofC.u; u.t.value = at; u.b.value = this.m2.texture; const d = at === this.p1.texture ? this.p2 : this.p1; this.dofC.vai(r, d); at = d.texture;
    }
    let ant = at, pw = this.w, ph = this.h; const N = this.bd.length;
    for (let i = 0; i < N; i++) { const u = this.baixa.u; u.t.value = ant; u.px.value.set(1 / pw, 1 / ph); u.prim.value = i === 0; u.limiar.value = v.limiar; this.baixa.vai(r, this.bd[i]); ant = this.bd[i].texture; pw = this.bd[i].width; ph = this.bd[i].height; }
    for (let i = N - 2; i >= 0; i--) { const u = this.sobe.u; u.t.value = i === N - 2 ? this.bd[N - 1].texture : this.bu[i + 1].texture; u.u.value = this.bd[i].texture; u.px.value.set(1 / this.bd[i + 1].width, 1 / this.bd[i + 1].height); u.f.value = .82; this.sobe.vai(r, this.bu[i]); }
    const U = this.uf;
    if (v.raios > .001 && this.solTela.z > 0) { const u = this.raio.u; u.t.value = at; u.tz.value = tz; u.sol.value.copy(this.solTela); u.asp.value.set(this.w / this.h, 1); u.lim.value = v.raiosLim ?? .5; this.raio.vai(r, this.rr); U.tr.value = this.rr.texture; } else U.tr.value = this.preto;
    U.t.value = at; U.tz.value = tz; U.tb.value = this.bu[0].texture; U.pl.value.set(cam.near, cam.far); U.cam.value.setFromMatrixPosition(cam.matrixWorld); U.res.value.set(this.w, this.h); U.tempo.value = G.uTempo.value; U.relogio.value = relogio % 512;
    for (const k in this.v) { const a = v[k], b = U['v_' + k]; if (Array.isArray(a)) b.value.fromArray(a); else b.value = a; }
    U.v_brilho.value = v.brilho * .16;
    this.fim.vai(r, alvo); r.setRenderTarget(null);
  }
}
