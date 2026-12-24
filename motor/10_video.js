// motor/10_video.js — VIDEO: a imagem do jogo passa por aqui antes de ir para a tela.
//   1. a cena e desenhada numa imagem HDR (a luz pode passar de "branco") com antisserrilhado de verdade
//   2. sombra de contato (cantos e embaixo dos moveis) e o feixe da lanterna no ar empoeirado, com as sombras dos objetos
//   3. a mao entra por cima, sem ser escurecida pelo que esta atras dela
//   4. brilho das luzes, olho que se acostuma com o escuro, cor de cinema de cada lugar, vinheta, granulado e medo
// Ao ligar, um TESTE desenha uma cor conhecida e le de volta: se a placa nao aguentar algum passo, o jogo usa o modo
// simples no lugar (nunca fica com a tela preta).
window.J = window.J || {};
(function () {
  if (!window.THREE) return;

  // ------------------------------------------------------------------ a luz da lanterna (igual na superficie e no ar)
  // q: 0 no centro do facho, 1 na borda do cone. Ponto forte no meio, facho com a borda marcada, aneis fracos do
  // refletor e um derrame de luz bem fraco em volta: e assim que uma lanterna de verdade desenha na parede.
  const PERFIL = `
  float lanternaPerfil( float q ) {
    float foco = exp( - q * q * 42.0 );
    float feixe = 1.0 - smoothstep( 0.30, 0.49, q );
    float anel = 0.12 * exp( - pow( ( q - 0.385 ) * 24.0, 2.0 ) ) - 0.05 * exp( - pow( ( q - 0.27 ) * 18.0, 2.0 ) );
    float derrame = 0.095 * pow( 1.0 - smoothstep( 0.34, 1.0, q ), 1.6 );
    return foco * 1.15 + feixe * ( 0.60 + 0.02 * sin( q * 78.0 ) ) + anel * feixe + derrame;
  }
  float lanternaAlcance( float d, float corte ) {
    float j = clamp( 1.0 - pow( d / max( corte, 0.01 ), 4.0 ), 0.0, 1.0 );
    return j * j / ( 1.0 + d * d * 0.045 );
  }`;
  // toda SpotLight com penumbra = 1 vira lanterna (as outras continuam como eram)
  // GENTE: o quanto a luz forte da lanterna e segurada, como uma camera de verdade que fecha a lente. Em pessoa e na
  // criatura (claras e perto) segura bem mais: o miolo do facho nao vira mais uma mancha branca sem detalhe
  J.gente = (g, v) => { g.traverse(o => { if (!o.isMesh || !o.material) return; [].concat(o.material).forEach(m => { if (m.isMeshStandardMaterial && m.defines && !m.defines.GENTE) { m.defines.GENTE = v || '0.35'; m.needsUpdate = true; } }); }); };
  J.perfilLanterna = !!J.leve; // (no Modo desempenho a luz da lanterna ja vem pronta de motor/02_leve.js)
  (function trocarLuz() {
    if (J.leve) return;
    const C = THREE.ShaderChunk, k = 'lights_pars_begin', s = C[k];
    const re = /float\s+spotEffect\s*=\s*smoothstep\(\s*spotLight\.coneCos\s*,\s*spotLight\.penumbraCos\s*,\s*angleCos\s*\)\s*;/;
    const re2 = /directLight\.color\s*\*=\s*spotEffect\s*\*\s*punctualLightIntensityToIrradianceFactor\(\s*lightDistance\s*,\s*spotLight\.distance\s*,\s*spotLight\.decay\s*\)\s*;/;
    const re3 = /void\s+getSpotDirectLightIrradiance\s*\(/;
    if (!s || !re.test(s) || !re2.test(s) || !re3.test(s)) return;
    C[k] = s.replace(re3, m => PERFIL + '\n  ' + m)
      .replace(re, `bool ehLanterna = spotLight.penumbraCos > 0.999999;
      float spotEffect = ehLanterna ? lanternaPerfil( acos( min( angleCos, 1.0 ) ) / max( acos( spotLight.coneCos ), 0.001 ) ) : smoothstep( spotLight.coneCos, spotLight.penumbraCos, angleCos );`)
      .replace(re2, 'directLight.color *= spotEffect * ( ehLanterna ? lanternaAlcance( lightDistance, spotLight.distance ) : punctualLightIntensityToIrradianceFactor( lightDistance, spotLight.distance, spotLight.decay ) );\n      #ifndef GENTE\n      #define GENTE 0.05\n      #endif\n      if ( ehLanterna ) directLight.color /= 1.0 + GENTE * max( directLight.color.r, max( directLight.color.g, directLight.color.b ) );');
    J.perfilLanterna = true;
  })();

  // ------------------------------------------------------------------ pecas dos shaders
  const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }';
  const RUIDO = 'float ign( vec2 p ){ return fract( 52.9829189 * fract( dot( p, vec2( 0.06711056, 0.00583715 ) ) ) ); }';
  const LUMA = 'float luma( vec3 c ){ return dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ); }';
  // desce de tamanho: 5 leituras (kawase duplo). O primeiro passo separa o que brilha e guarda a claridade media no alfa
  const FS_DESCE = `
    uniform highp sampler2D tex; uniform vec2 px; uniform float corte, exposicao; varying vec2 vUv; ${LUMA}
    vec4 le( vec2 o ) {
      vec4 c = texture2D( tex, vUv + o * px );
      #ifdef PRIMEIRO
        c.rgb = max( vec3( 0.0 ), min( c.rgb, vec3( 400.0 ) ) );                 // (zero primeiro: um valor quebrado vira zero)
        vec3 e = min( c.rgb * exposicao, vec3( 60.0 ) ); float l = max( e.r, max( e.g, e.b ) );
        float k = max( l - corte, 0.0 ); k = k * k / ( k + 0.6 );                // so o que passa do corte (com joelho macio)
        vec3 b = e * ( k / max( l, 0.0001 ) + 0.012 ) / ( 1.0 + luma( e ) * 0.12 ); // e um veu fraquinho de tudo
        return vec4( b, log2( luma( c.rgb ) + 0.0004 ) * 0.05 + 0.6 );
      #else
        return c;
      #endif
    }
    void main(){ gl_FragColor = ( le( vec2( 0.0 ) ) * 4.0 + le( vec2( -1.0, -1.0 ) ) + le( vec2( 1.0, -1.0 ) ) + le( vec2( -1.0, 1.0 ) ) + le( vec2( 1.0, 1.0 ) ) ) / 8.0; }`;
  const FS_SOBE = `
    uniform highp sampler2D tex; uniform vec2 px; uniform float peso; varying vec2 vUv;
    void main(){
      vec3 s = texture2D( tex, vUv + vec2( -2.0, 0.0 ) * px ).rgb + texture2D( tex, vUv + vec2( 2.0, 0.0 ) * px ).rgb + texture2D( tex, vUv + vec2( 0.0, -2.0 ) * px ).rgb + texture2D( tex, vUv + vec2( 0.0, 2.0 ) * px ).rgb;
      s += 2.0 * ( texture2D( tex, vUv + vec2( -1.0, 1.0 ) * px ).rgb + texture2D( tex, vUv + vec2( 1.0, 1.0 ) * px ).rgb + texture2D( tex, vUv + vec2( -1.0, -1.0 ) * px ).rgb + texture2D( tex, vUv + vec2( 1.0, -1.0 ) * px ).rgb );
      gl_FragColor = vec4( s / 12.0 * peso, 0.0 );
    }`;
  // olho: a claridade media da cena, acompanhando devagar (rapido para o claro, devagar para o escuro)
  const FS_OLHO = `
    uniform highp sampler2D tex, antes; uniform float dt; varying vec2 vUv;
    void main(){
      float s = 0.0; for ( int y = 0; y < 3; y ++ ) for ( int x = 0; x < 4; x ++ ) s += texture2D( tex, vec2( ( float( x ) + 0.5 ) / 4.0, ( float( y ) + 0.5 ) / 3.0 ) ).a;
      float n = max( 0.0, s / 12.0 ), a = max( 0.0, min( texture2D( antes, vec2( 0.5 ) ).r, 4.0 ) );
      float v = n > a ? 3.2 : 0.9; gl_FragColor = vec4( a <= 0.0 ? n : mix( a, n, 1.0 - exp( - dt * v ) ), 0.0, 0.0, 1.0 );
    }`;
  const POSV = `
    uniform highp sampler2D tProf; uniform mat4 invProj;
    vec3 posV( vec2 uv ){ float d = texture2D( tProf, uv ).x; vec4 v = invProj * vec4( uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0 ); return v.xyz / v.w; }`;
  // SOMBRA DE CONTATO (cantos, embaixo dos moveis, onde uma coisa encosta na outra)
  const FS_CONTATO = `
    ${POSV} ${RUIDO} uniform vec2 px; uniform float raio, escalaP, forca; varying vec2 vUv;
    void main(){
      vec3 P = posV( vUv ); if ( P.z < -22.0 ) { gl_FragColor = vec4( 1.0 ); return; }
      vec3 r = posV( vUv + vec2( px.x, 0.0 ) ) - P, l = P - posV( vUv - vec2( px.x, 0.0 ) ), c = posV( vUv + vec2( 0.0, px.y ) ) - P, b = P - posV( vUv - vec2( 0.0, px.y ) );
      vec3 N = cross( abs( r.z ) < abs( l.z ) ? r : l, abs( c.z ) < abs( b.z ) ? c : b ); float nl = length( N ); N = nl > 1e-12 ? N / nl : vec3( 0.0, 0.0, 1.0 );
      float R = clamp( raio * escalaP / - P.z, 6.0 * px.y, 0.16 ), giro = ign( gl_FragCoord.xy ) * 6.2831853, soma = 0.0, r2 = raio * raio;
      for ( int i = 0; i < AMOSTRAS; i ++ ) {
        float k = ( float( i ) + 0.5 ) / float( AMOSTRAS ), a = float( i ) * 2.3999632 + giro;
        vec3 V = posV( vUv + vec2( cos( a ) * px.x / px.y, sin( a ) ) * k * R ) - P; float vv = dot( V, V ), f = max( r2 - vv, 0.0 );
        soma += f * f * f * max( ( dot( V, N ) - 0.014 - 0.003 * - P.z ) / ( vv + 0.010 ), 0.0 );
      }
      float ao = max( 0.0, 1.0 - soma * raio * forca * 5.0 / ( r2 * r2 * r2 * float( AMOSTRAS ) ) ); ao = 0.16 + 0.84 * ao;
      gl_FragColor = vec4( mix( ao, 1.0, smoothstep( 12.0, 22.0, - P.z ) ), clamp( - P.z / 25.0, 0.0, 1.0 ), 0.0, 1.0 );
    }`;
  const FS_ALISA = `
    uniform highp sampler2D tex; uniform vec2 px; varying vec2 vUv;
    void main(){
      vec2 c = texture2D( tex, vUv ).rg; float s = 0.0, w = 0.0;
      for ( int y = -2; y < 2; y ++ ) for ( int x = -2; x < 2; x ++ ) { vec2 v = texture2D( tex, vUv + ( vec2( float( x ), float( y ) ) + 0.5 ) * px ).rg; float k = max( 0.0, 1.0 - abs( v.g - c.g ) * 90.0 ) + 0.001; s += v.r * k; w += k; }
      gl_FragColor = vec4( s / w, c.g, 0.0, 1.0 );
    }`;
  // FEIXE NO AR: caminha pela linha de visao somando a luz da lanterna que bate na poeira (e respeita as sombras)
  const FS_FEIXE = `
    #include <packing>
    ${POSV} ${RUIDO} ${PERFIL}
    uniform highp sampler2D tSombra; uniform mat4 camMundo, matSombra; uniform float temSombra;
    uniform vec3 lPos[ LUZES ], lDir[ LUZES ], lCor[ LUZES ]; uniform float lCone[ LUZES ], lForca[ LUZES ];
    uniform float dens, tempo, longe, nevoa, altNevoa, longeN; uniform vec3 corNevoa; varying vec2 vUv;
    float h3( vec3 p ){ p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
    float nuvem( vec3 x ){ vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
      return mix( mix( mix( h3( i ), h3( i + vec3( 1, 0, 0 ) ), f.x ), mix( h3( i + vec3( 0, 1, 0 ) ), h3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( h3( i + vec3( 0, 0, 1 ) ), h3( i + vec3( 1, 0, 1 ) ), f.x ), mix( h3( i + vec3( 0, 1, 1 ) ), h3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
    float claro( vec3 p ){ if ( temSombra < 0.5 ) return 1.0; vec4 s = matSombra * vec4( p, 1.0 ); vec3 c = s.xyz / s.w; if ( s.w <= 0.0 || c.x < 0.0 || c.y < 0.0 || c.x > 1.0 || c.y > 1.0 ) return 1.0; return step( c.z - 0.0012, unpackRGBAToDepth( texture2D( tSombra, c.xy ) ) ); }
    void main(){
      vec3 v = posV( vUv ); float comp = length( v ); vec3 dir = normalize( mat3( camMundo ) * v ), org = camMundo[ 3 ].xyz;
      float fim = min( comp, longe ), j = ign( gl_FragCoord.xy ); vec3 soma = vec3( 0.0 );
      for ( int i = 0; i < PASSOS; i ++ ) {
        float k = ( float( i ) + j ) / float( PASSOS ), s = fim * k * k, ds = 2.0 * k * fim / float( PASSOS ); vec3 p = org + dir * s;
        float po = 0.45 + 1.1 * nuvem( p * 1.35 + vec3( tempo * 0.05, - tempo * 0.03, tempo * 0.04 ) );
        for ( int n = 0; n < LUZES; n ++ ) {
          if ( lForca[ n ] <= 0.0 ) continue;
          vec3 L = p - lPos[ n ]; float d = length( L ), q = acos( clamp( dot( L, lDir[ n ] ) / max( d, 0.001 ), -1.0, 1.0 ) ) / lCone[ n ]; if ( q >= 1.0 ) continue;
          float I = lForca[ n ] * lanternaPerfil( q ) / ( 0.30 + d * d * 0.16 ); if ( n == 0 ) I *= claro( p );
          soma += lCor[ n ] * I * po * ds;
        }
      }
      soma *= dens; float passa = 1.0;
      if ( nevoa > 0.0 ) { // nevoa baixa: densa perto do chao, em farrapos que andam com o vento
        float fn = min( comp, longeN ), ac = 0.0;
        for ( int i = 0; i < 7; i ++ ) {
          float k = ( float( i ) + j ) / 7.0, s = fn * k * k, ds = 2.0 * k * fn / 7.0; vec3 p = org + dir * s;
          float a = nuvem( vec3( p.x * 0.23 + tempo * 0.045, p.y * 0.9 - tempo * 0.02, p.z * 0.23 ) ), b = nuvem( vec3( p.x * 0.71 - tempo * 0.03, p.y * 1.7, p.z * 0.71 + tempo * 0.05 ) );
          float n = nevoa * exp( - max( p.y, 0.0 ) / altNevoa ) * smoothstep( 0.22, 0.95, a * 0.72 + b * 0.38 ) * smoothstep( 0.6, 4.0, s ); ac += n * ds;
          for ( int q = 0; q < LUZES; q ++ ) { if ( lForca[ q ] <= 0.0 ) continue; vec3 L = p - lPos[ q ]; float d = length( L ), c = acos( clamp( dot( L, lDir[ q ] ) / max( d, 0.001 ), -1.0, 1.0 ) ) / lCone[ q ]; if ( c < 1.0 ) soma += lCor[ q ] * lForca[ q ] * lanternaPerfil( c ) / ( 0.30 + d * d * 0.16 ) * n * ds * passa * 0.05; }
          passa = exp( - ac );
        }
        soma += corNevoa * ( 1.0 - passa );
      }
      gl_FragColor = vec4( max( vec3( 0.0 ), min( soma, vec3( 40.0 ) ) ), passa );
    }`;
  const FS_JUNTA = `
    uniform highp sampler2D tAO, tFeixe; uniform float temAO, temFeixe; uniform vec2 px; varying vec2 vUv;
    void main(){
      float ao = temAO > 0.5 ? texture2D( tAO, vUv ).r : 1.0; vec3 f = vec3( 0.0 );
      if ( temFeixe > 0.5 ) { vec4 q = ( texture2D( tFeixe, vUv + vec2( -0.75, -0.75 ) * px ) + texture2D( tFeixe, vUv + vec2( 0.75, -0.75 ) * px ) + texture2D( tFeixe, vUv + vec2( -0.75, 0.75 ) * px ) + texture2D( tFeixe, vUv + vec2( 0.75, 0.75 ) * px ) ) * 0.25; f = q.rgb; ao *= q.a; }
      gl_FragColor = vec4( f, ao );
    }`;
  // A IMAGEM FINAL
  const FS_FINAL = `
    uniform highp sampler2D tCor, tBrilho, tOlho; uniform vec2 px; uniform float exposicao, brilho, tempo, grao, tamGrao, vinheta, aberra, nitidez, satur, contraste, gama, olhoK, olhoAlvo, olhoMin, olhoMax;
    uniform vec3 sombra, luzAlta; uniform float medo, caca, dano, escuro, asp; varying vec2 vUv; ${LUMA}
    vec3 aces( vec3 c ) {
      const mat3 A = mat3( vec3( 0.59719, 0.07600, 0.02840 ), vec3( 0.35458, 0.90834, 0.13383 ), vec3( 0.04823, 0.01566, 0.83777 ) );
      const mat3 B = mat3( vec3( 1.60475, -0.10208, -0.00327 ), vec3( -0.53108, 1.10813, -0.07276 ), vec3( -0.07367, -0.00605, 1.07602 ) );
      c = A * c; c = ( c * ( c + 0.0245786 ) - 0.000090537 ) / ( c * ( 0.983729 * c + 0.4329510 ) + 0.238081 ); return clamp( B * c, 0.0, 1.0 );
    }
    vec3 paraTela( vec3 c ){ return mix( 1.055 * pow( c, vec3( 0.41666 ) ) - 0.055, c * 12.92, vec3( lessThanEqual( c, vec3( 0.0031308 ) ) ) ); }
    vec3 paraLinear( vec3 c ){ return pow( c, vec3( 2.2 ) ); }
    float h2( vec2 p ){ vec3 q = fract( vec3( p.xyx ) * 0.1031 ); q += dot( q, q.yzx + 33.33 ); return fract( ( q.x + q.y ) * q.z ); }
    float rap( vec3 c ){ float l = luma( c ); return l / ( 1.0 + l ); }
    void main(){
      vec2 c = vUv - 0.5; float r2 = dot( c, c );
      vec2 uv = vUv - c * ( medo * 0.018 + caca * 0.012 ) * ( 1.0 - r2 * 2.2 ) - c * dano * 0.03 * sin( tempo * 31.0 );
      vec2 ca = c * r2 * ( aberra + medo * 0.010 + dano * 0.03 );
      vec3 col = vec3( texture2D( tCor, uv + ca ).r, texture2D( tCor, uv ).g, texture2D( tCor, uv - ca ).b );
      #ifdef NITIDEZ
        vec3 n1 = texture2D( tCor, uv + vec2( px.x, 0.0 ) ).rgb, n2 = texture2D( tCor, uv - vec2( px.x, 0.0 ) ).rgb, n3 = texture2D( tCor, uv + vec2( 0.0, px.y ) ).rgb, n4 = texture2D( tCor, uv - vec2( 0.0, px.y ) ).rgb;
        float lc = rap( col * exposicao ), lm = ( rap( n1 * exposicao ) + rap( n2 * exposicao ) + rap( n3 * exposicao ) + rap( n4 * exposicao ) ) * 0.25;
        col *= clamp( 1.0 + nitidez * ( lc - lm ) / max( lc, 0.04 ), 0.6, 1.6 );
      #endif
      col = max( vec3( 0.0 ), min( col, vec3( 400.0 ) ) ); vec3 br = max( vec3( 0.0 ), min( texture2D( tBrilho, uv ).rgb, vec3( 200.0 ) ) );
      #ifdef HDR
        float ev = 1.0, quase = 0.0;
        if ( olhoK > 0.0 ) { float l = exp2( ( texture2D( tOlho, vec2( 0.5 ) ).r - 0.6 ) * 20.0 ); ev = clamp( pow( olhoAlvo / max( l, 0.00005 ), olhoK ), olhoMin, olhoMax ); quase = smoothstep( 1.35, 2.6, ev ); }
        col = aces( ( col * exposicao + br * brilho ) * ev / 0.6 );
        col = mix( col, vec3( luma( col ) ) * vec3( 0.86, 0.98, 1.10 ), quase * 0.45 );   // no escuro o olho quase nao ve cor
        col = paraTela( col );
      #else
        col = clamp( col + br * brilho * 0.35, 0.0, 1.0 );
      #endif
      // cor de cinema do lugar: tom nas sombras, tom nas luzes, contraste em S e saturacao
      float l = luma( col );
      col += sombra * pow( 1.0 - l, 6.0 );
      col *= mix( vec3( 1.0 ), luzAlta, smoothstep( 0.12, 0.75, l ) );
      vec3 s = clamp( col, 0.0, 1.0 ); col = mix( col, s * s * ( 3.0 - 2.0 * s ), contraste );
      float sat = satur * ( 1.0 - medo * 0.42 - caca * 0.15 ); col = mix( vec3( luma( col ) ), col, sat );
      // vinheta: fecha com o medo; caçado, as bordas pulsam em vermelho escuro
      vec2 cv = c * vec2( mix( 1.0, asp, 0.35 ), 1.0 ); float dv = length( cv ), fecha = vinheta + medo * 0.30;
      float v = 1.0 - smoothstep( 0.74 - fecha * 0.34, 1.02 - fecha * 0.26, dv ) * min( 1.0, 0.55 + fecha * 0.5 );
      float bord = smoothstep( 0.30, 0.78, dv );
      col = mix( col, col * vec3( 0.95, 0.30, 0.28 ) + vec3( 0.055, 0.0, 0.0 ), bord * clamp( caca * 0.75 + dano, 0.0, 1.0 ) );
      col *= v; col *= 1.0 - escuro;
      col = pow( clamp( col, 0.0, 1.0 ), vec3( gama ) );
      vec2 g = floor( gl_FragCoord.xy / tamGrao ); float n = h2( g + fract( tempo * 7.13 ) * 517.0 ) + h2( g + 91.7 + fract( tempo * 5.71 ) * 431.0 ) - 1.0;
      col += n * grao * ( 0.35 + 0.65 * smoothstep( 0.0, 0.16, l ) ) * ( 1.0 - 0.6 * l ) * ( 1.0 + medo * 0.6 );
      col += ( h2( gl_FragCoord.xy + fract( tempo ) * 311.0 ) - 0.5 ) / 255.0;                 // sem degraus no escuro
      gl_FragColor = vec4( col, 1.0 );
    }`;
  const FS_TESTE1 = 'varying vec2 vUv; void main(){ gl_FragColor = vec4( 3.0, 0.5, 0.25, 1.0 ); }';
  const FS_TESTE2 = 'uniform highp sampler2D a, b; varying vec2 vUv; void main(){ vec4 c = texture2D( a, vec2( 0.5 ) ); gl_FragColor = vec4( c.r * 0.25, c.g, texture2D( b, vec2( 0.5 ) ).x, 1.0 ); }';

  // ------------------------------------------------------------------ o clima de cada lugar
  const CLIMAS = {
    casa: { ao: 1.25, sombra: [0.012, 0.011, 0.016], luzAlta: [1.045, 1.0, 0.93], satur: 0.94, contraste: 0.24, vinheta: 0.40, poeira: 0.00042, nevoa: 0, altNevoa: 0.55, corNevoa: [0.0085, 0.0135, 0.0230] },
    quintal: { ao: 1.0, sombra: [0.006, 0.013, 0.026], luzAlta: [0.96, 1.0, 1.05], satur: 0.90, contraste: 0.20, vinheta: 0.36, poeira: 0.0008, nevoa: 0.16, altNevoa: 0.62, corNevoa: [0.0125, 0.0200, 0.0350] },
    shopping: { ao: 1.25, sombra: [0.006, 0.015, 0.018], luzAlta: [0.98, 1.02, 0.99], satur: 0.88, contraste: 0.24, vinheta: 0.38, poeira: 0.00055, nevoa: 0, altNevoa: 0.55, corNevoa: [0.0085, 0.0135, 0.0230] },
    estrada: { ao: 1.0, sombra: [0.006, 0.012, 0.024], luzAlta: [1.0, 1.0, 1.0], satur: 0.90, contraste: 0.20, vinheta: 0.36, poeira: 0.0008, nevoa: 0.17, altNevoa: 0.65, corNevoa: [0.0125, 0.0195, 0.0335] },
    torre: { ao: 0.62, sombra: [0.006, 0.011, 0.020], luzAlta: [1.02, 1.0, 0.97], satur: 0.92, contraste: 0.16, vinheta: 0.27, poeira: 0.00026, nevoa: 0, altNevoa: 0.55, corNevoa: [0.0085, 0.0135, 0.0230] },
    loja: { ao: 0.8, sombra: [0.012, 0.009, 0.010], luzAlta: [1.04, 1.0, 0.94], satur: 1.0, contraste: 0.16, vinheta: 0.24, poeira: 0, nevoa: 0, altNevoa: 0.55, corNevoa: [0.0085, 0.0135, 0.0230] },
    menu: { ao: 1.0, sombra: [0.005, 0.012, 0.026], luzAlta: [0.97, 1.0, 1.04], satur: 0.92, contraste: 0.22, vinheta: 0.34, poeira: 0, nevoa: 0.19, altNevoa: 0.70, corNevoa: [0.0140, 0.0225, 0.0395] }
  };

  const geoTela = new THREE.BufferGeometry();
  geoTela.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  geoTela.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2));

  // ------------------------------------------------------------------ cria o video para um renderer
  function criar(renderer, op) {
    op = op || {};
    if (!renderer.capabilities.isWebGL2 || !THREE.WebGLMultisampleRenderTarget) return null;
    const gl = renderer.getContext();
    try { gl.getExtension('EXT_color_buffer_float'); gl.getExtension('EXT_color_buffer_half_float'); } catch (e) { return null; }
    // a copia "varias amostras -> uma" do three copia sempre cor e profundidade: aqui da para escolher (economiza no celular)
    let copia = 3; // 1 cor, 2 profundidade
    const blit = gl.blitFramebuffer.bind(gl);
    gl.blitFramebuffer = (a, b, c, d, e, f, g, h, m, fil) => { let k = m; if (!(copia & 1)) k &= ~gl.COLOR_BUFFER_BIT; if (!(copia & 2)) k &= ~gl.DEPTH_BUFFER_BIT; if (k) blit(a, b, c, d, e, f, g, h, k, fil); };

    const cenaQ = new THREE.Scene(), camQ = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new THREE.Mesh(geoTela); quad.frustumCulled = false; cenaQ.add(quad);
    const mats = [];
    const mat = (fs, uniforms, o) => { const u = {}; for (const k in uniforms) u[k] = { value: uniforms[k] }; const m = new THREE.ShaderMaterial(Object.assign({ uniforms: u, vertexShader: VS, fragmentShader: fs, depthTest: false, depthWrite: false, toneMapped: false }, o || {})); mats.push(m); return m; };
    function passe(m, rt) { quad.material = m; renderer.setRenderTarget(rt); renderer.render(cenaQ, camQ); }
    const alvo = (w, h, o) => {
      o = o || {}; const p = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: o.tipo, depthBuffer: !!o.prof, stencilBuffer: false, generateMipmaps: false };
      const rt = o.ms ? new THREE.WebGLMultisampleRenderTarget(w, h, p) : new THREE.WebGLRenderTarget(w, h, p); if (o.ms) rt.samples = o.ms;
      if (o.prof) { const d = new THREE.DepthTexture(w, h); d.type = THREE.UnsignedIntType; d.format = THREE.DepthFormat; d.minFilter = d.magFilter = THREE.NearestFilter; rt.depthTexture = d; }
      return rt;
    };

    // ---------- teste da placa ----------
    const vazia = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1, THREE.RGBAFormat); vazia.needsUpdate = true;
    function testar(tipo, ms) {
      const A = alvo(8, 8, { tipo, ms, prof: true }), B = alvo(8, 8, { tipo: THREE.UnsignedByteType }), px = new Uint8Array(4);
      const m1 = new THREE.ShaderMaterial({ vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4( position.xy, 0.2, 1.0 ); }', fragmentShader: FS_TESTE1, depthTest: true, depthWrite: true, depthFunc: THREE.AlwaysDepth, toneMapped: false });
      const m2 = new THREE.ShaderMaterial({ uniforms: { a: { value: A.texture }, b: { value: A.depthTexture } }, vertexShader: VS, fragmentShader: FS_TESTE2, depthTest: false, depthWrite: false, toneMapped: false });
      let r = { cor: false, prof: false };
      try {
        copia = 3; renderer.setRenderTarget(A); renderer.clear(); passe(m1, A); passe(m2, B); renderer.readRenderTargetPixels(B, 4, 4, 1, 1, px);
        const alto = tipo === THREE.UnsignedByteType ? 0.25 : 0.75;
        r = { cor: Math.abs(px[0] / 255 - alto) < 0.03 && Math.abs(px[1] / 255 - 0.5) < 0.03, prof: Math.abs(px[2] / 255 - 0.6) < 0.03, px: Array.from(px) };
      } catch (e) { r.erro = String(e); }
      A.depthTexture.dispose(); A.dispose(); B.dispose(); m1.dispose(); m2.dispose(); renderer.setRenderTarget(null);
      return r;
    }
    const autoAntes = renderer.autoClear, sombraAntes = renderer.shadowMap.autoUpdate; renderer.autoClear = false;
    const tmAntes = renderer.toneMapping, corAntes = renderer.getClearColor(new THREE.Color()), alfaAntes = renderer.getClearAlpha();
    renderer.setClearColor(0x000000, 1);
    let cfg = null; const provas = [];
    for (const [nome, tipo, ms] of [['hdr', THREE.HalfFloatType, 4], ['hdr', THREE.HalfFloatType, 0], ['ldr', THREE.UnsignedByteType, 4], ['ldr', THREE.UnsignedByteType, 0]]) {
      if (op.forcar && op.forcar !== nome) continue;
      const r = testar(tipo, ms); provas.push([nome, ms, r]); if (r.cor) { cfg = { nome, tipo, ms, prof: r.prof }; break; }
    }
    renderer.setClearColor(corAntes, alfaAntes); renderer.autoClear = autoAntes; renderer.shadowMap.autoUpdate = sombraAntes; renderer.toneMapping = tmAntes;
    while (gl.getError() !== gl.NO_ERROR) { /* limpa avisos do teste */ }
    if (!cfg) { gl.blitFramebuffer = blit; return null; }
    const HDR = cfg.nome === 'hdr';

    // ---------- materiais ----------
    const UM = THREE.OneFactor;
    const mDesce1 = mat(FS_DESCE, { tex: null, px: new THREE.Vector2(), corte: 0.9, exposicao: 1 }, { defines: { PRIMEIRO: 1 } }), mDesce = mat(FS_DESCE, { tex: null, px: new THREE.Vector2(), corte: 0, exposicao: 1 });
    const mSobe = mat(FS_SOBE, { tex: null, px: new THREE.Vector2(), peso: 1 }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: UM, blendDst: UM });
    const mOlho = mat(FS_OLHO, { tex: null, antes: null, dt: 0 });
    const mContato = mat(FS_CONTATO, { tProf: null, invProj: new THREE.Matrix4(), px: new THREE.Vector2(), raio: 0.42, escalaP: 1, forca: 1 }, { defines: { AMOSTRAS: op.cel ? 7 : 12 } });
    const mAlisa = mat(FS_ALISA, { tex: null, px: new THREE.Vector2() });
    const NL = 3, mFeixe = mat(FS_FEIXE, { tProf: null, invProj: new THREE.Matrix4(), camMundo: new THREE.Matrix4(), matSombra: new THREE.Matrix4(), temSombra: 0, tSombra: vazia, dens: 0.02, tempo: 0, longe: 14, nevoa: 0, altNevoa: 0.6, longeN: 46, corNevoa: new THREE.Vector3(),
      lPos: Array.from({ length: NL }, () => new THREE.Vector3()), lDir: Array.from({ length: NL }, () => new THREE.Vector3(0, 0, -1)), lCor: Array.from({ length: NL }, () => new THREE.Vector3()), lCone: [1, 1, 1], lForca: [0, 0, 0] }, { defines: { LUZES: NL, PASSOS: op.cel ? 11 : 18 } });
    const mJunta = mat(FS_JUNTA, { tAO: vazia, tFeixe: vazia, temAO: 0, temFeixe: 0, px: new THREE.Vector2() }, { transparent: true, blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: UM, blendDst: THREE.SrcAlphaFactor });
    const mFinal = mat(FS_FINAL, { tCor: null, tBrilho: null, tOlho: null, px: new THREE.Vector2(), exposicao: 1, brilho: 0.9, tempo: 0, grao: 0.05, tamGrao: 1, vinheta: 0.4, aberra: 0.012, nitidez: 0.45, satur: 1, contraste: 0.2, gama: 1, olhoK: 0, olhoAlvo: 0.03, olhoMin: 0.8, olhoMax: 2.2,
      sombra: new THREE.Vector3(), luzAlta: new THREE.Vector3(1, 1, 1), medo: 0, caca: 0, dano: 0, escuro: 0, asp: 1.7 }, { defines: Object.assign({ NITIDEZ: 1 }, HDR ? { HDR: 1 } : {}) });

    // ---------- imagens de trabalho ----------
    let R = null, chave = '';
    const olho = HDR ? [alvo(1, 1, { tipo: cfg.tipo }), alvo(1, 1, { tipo: cfg.tipo })] : null; let iOlho = 0, olhoNovo = true;
    function soltar() { if (!R) return; for (const k of ['cena', 'ao1', 'ao2', 'feixe']) if (R[k]) { if (R[k].depthTexture) R[k].depthTexture.dispose(); R[k].dispose(); } R.niv.forEach(n => n.dispose()); R = null; }
    function preparar(w, h) {
      const ms = V.msaa ? cfg.ms : 0, k = w + 'x' + h + '|' + ms + '|' + (V.contato ? 1 : 0) + (V.feixe ? 1 : 0); if (k === chave && R) return;
      soltar(); chave = k; const d = (n, m) => Math.max(1, Math.round(n / m));
      R = { w, h, niv: [] };
      R.cena = alvo(w, h, { tipo: cfg.tipo, ms, prof: true }); if (!HDR) R.cena.texture.encoding = THREE.sRGBEncoding;
      let a = d(w, 2), b = d(h, 2); for (let i = 0; i < 6 && Math.min(a, b) >= 6; i++) { R.niv.push(alvo(a, b, { tipo: cfg.tipo })); a = d(a, 2); b = d(b, 2); }
      if (V.contato) { R.ao1 = alvo(d(w, 2), d(h, 2), { tipo: THREE.UnsignedByteType }); R.ao2 = alvo(d(w, 2), d(h, 2), { tipo: THREE.UnsignedByteType }); }
      if (V.feixe) { const q = op.cel ? 4 : 3; R.feixe = alvo(d(w, q), d(h, q), { tipo: cfg.tipo }); }
    }

    // ---------- um quadro ----------
    const tam = new THREE.Vector2(), v3 = new THREE.Vector3(), clima = JSON.parse(JSON.stringify(CLIMAS.menu)); let climaNome = '';
    function misturarClima(nome, dt) {
      const c = CLIMAS[nome] || CLIMAS.casa, k = climaNome === '' ? 1 : Math.min(1, dt * 2.5); climaNome = nome;
      for (const q in c) if (Array.isArray(c[q])) for (let i = 0; i < 3; i++) clima[q][i] += (c[q][i] - clima[q][i]) * k; else clima[q] += (c[q] - clima[q]) * k;
    }
    // o: { cena, camera, mao, camMao, rect {x,y,w,h} (px da pagina, y de baixo para cima), exposicao, clima, luzes [SpotLight], dt, t, olho (0..1) }
    function quadro(o) {
      const auto = renderer.autoClear, dt = o.dt || 0.016, pr = renderer.getPixelRatio(); renderer.getSize(tam); renderer.autoClear = false;
      const rc = o.rect || { x: 0, y: 0, w: tam.x, h: tam.y }, w = Math.max(8, Math.floor(rc.w * pr * V.escala)), h = Math.max(8, Math.floor(rc.h * pr * V.escala));
      preparar(w, h); misturarClima(o.clima || 'casa', dt);
      const cam = o.camera, fundo = o.cena.background; if (fundo && fundo.isColor && !o.cena.userData.fundoLin) { o.cena.userData.fundoLin = true; if (HDR) fundo.convertSRGBToLinear(); }
      const luzes = V.feixe && cfg.prof && o.luzes ? o.luzes.filter(l => l && l.intensity > 0.01 && l.visible !== false) : [], comNevoa = V.feixe && cfg.prof && clima.nevoa > 0.0005 && o.nevoa !== 0, comFeixe = luzes.length > 0 && clima.poeira > 0.00002 || comNevoa, comAO = V.contato && cfg.prof && o.contato !== false;
      renderer.setScissorTest(false);
      // 1. a cena
      copia = comFeixe || comAO ? 2 : 0; if (!o.mao && copia === 0) copia = 1; if (!R.cena.isWebGLMultisampleRenderTarget) copia = 3;
      renderer.setRenderTarget(R.cena); renderer.clear(true, true, false); renderer.render(o.cena, cam);
      // 2. sombra de contato e feixe (em imagens menores), somados na cena antes da mao
      if (comAO) {
        const u = mContato.uniforms; u.tProf.value = R.cena.depthTexture; u.invProj.value.copy(cam.projectionMatrixInverse); u.px.value.set(1 / R.ao1.width, 1 / R.ao1.height); u.escalaP.value = cam.projectionMatrix.elements[5] * 0.5; u.forca.value = clima.ao; passe(mContato, R.ao1);
        mAlisa.uniforms.tex.value = R.ao1.texture; mAlisa.uniforms.px.value.set(1 / R.ao1.width, 1 / R.ao1.height); passe(mAlisa, R.ao2);
      }
      if (comFeixe) {
        const u = mFeixe.uniforms; u.tProf.value = R.cena.depthTexture; u.invProj.value.copy(cam.projectionMatrixInverse); u.camMundo.value.copy(cam.matrixWorld); u.dens.value = clima.poeira * (o.poeira === undefined ? 1 : o.poeira); u.tempo.value = o.t % 1000;
        u.nevoa.value = comNevoa ? clima.nevoa * (o.nevoa || 1) : 0; u.altNevoa.value = clima.altNevoa; { const c = clima.corNevoa, k = 1 + 6 * (J.claraoCeu || 0); u.corNevoa.value.set(c[0] * k, c[1] * k, c[2] * k); }
        for (let i = 0; i < NL; i++) {
          const l = luzes[i]; u.lForca.value[i] = l ? l.intensity : 0; if (!l) continue;
          u.lPos.value[i].setFromMatrixPosition(l.matrixWorld); v3.setFromMatrixPosition(l.target.matrixWorld); u.lDir.value[i].subVectors(v3, u.lPos.value[i]).normalize(); u.lCor.value[i].set(l.color.r, l.color.g, l.color.b); u.lCone.value[i] = l.angle / (l.penumbra === 1 ? 1 : 0.62);
        }
        const l0 = luzes[0], sm = l0 && l0.castShadow && renderer.shadowMap.enabled && l0.shadow && l0.shadow.map; u.temSombra.value = sm ? 1 : 0; u.tSombra.value = sm ? l0.shadow.map.texture : vazia; if (sm) u.matSombra.value.copy(l0.shadow.matrix);
        passe(mFeixe, R.feixe);
      }
      if (comAO || comFeixe) {
        const u = mJunta.uniforms; u.temAO.value = comAO ? 1 : 0; u.temFeixe.value = comFeixe ? 1 : 0; u.tAO.value = comAO ? R.ao2.texture : vazia; u.tFeixe.value = comFeixe ? R.feixe.texture : vazia; if (comFeixe) u.px.value.set(1 / R.feixe.width, 1 / R.feixe.height);
        copia = o.mao ? 0 : 1; if (!R.cena.isWebGLMultisampleRenderTarget) copia = 3; passe(mJunta, R.cena);
      }
      // 3. a mao por cima
      if (o.mao) { copia = 1; renderer.setRenderTarget(R.cena); renderer.clearDepth(); renderer.render(o.mao, o.camMao || cam); }
      copia = 3;
      // 4. brilho das luzes: desce de tamanho e volta somando
      const niv = R.niv, exp = (o.exposicao === undefined ? 1 : o.exposicao) * (olho ? 1 : 1 + 0.9 * V.fx.breu), n = niv.length;
      mDesce1.uniforms.tex.value = R.cena.texture; mDesce1.uniforms.px.value.set(1 / w, 1 / h); mDesce1.uniforms.exposicao.value = HDR ? exp : 1; mDesce1.uniforms.corte.value = HDR ? 0.95 : 0.72; passe(mDesce1, niv[0]);
      for (let i = 1; i < n; i++) { mDesce.uniforms.tex.value = niv[i - 1].texture; mDesce.uniforms.px.value.set(1 / niv[i - 1].width, 1 / niv[i - 1].height); passe(mDesce, niv[i]); }
      if (olho) { const de = olho[iOlho], para = olho[1 - iOlho]; mOlho.uniforms.tex.value = niv[n - 1].texture; mOlho.uniforms.antes.value = de.texture; mOlho.uniforms.dt.value = olhoNovo ? 99 : dt; olhoNovo = false; passe(mOlho, para); iOlho = 1 - iOlho; }
      for (let i = n - 1; i > 0; i--) { mSobe.uniforms.tex.value = niv[i].texture; mSobe.uniforms.px.value.set(0.5 / niv[i].width, 0.5 / niv[i].height); mSobe.uniforms.peso.value = 0.86; passe(mSobe, niv[i - 1]); }
      // 5. a imagem final na tela
      const u = mFinal.uniforms, fx = V.fx, cf = J.cfg.d;
      u.tCor.value = R.cena.texture; u.tBrilho.value = niv[0].texture; u.tOlho.value = olho ? olho[iOlho].texture : null; u.px.value.set(1 / w, 1 / h); u.exposicao.value = exp; u.brilho.value = V.brilho * (o.brilho === undefined ? 1 : o.brilho); u.tempo.value = o.t % 100;
      u.grao.value = cf.granulado ? 0.055 * (o.grao === undefined ? 1 : o.grao) : 0; u.tamGrao.value = Math.max(1, pr * 0.75); u.vinheta.value = clima.vinheta; u.aberra.value = V.simples ? 0 : 0.010; u.nitidez.value = 0.42 + (1 - V.escala) * 0.6; u.satur.value = clima.satur; u.contraste.value = clima.contraste;
      u.gama.value = 1 / Math.max(0.5, V.gama); u.sombra.value.fromArray(clima.sombra); u.luzAlta.value.fromArray(clima.luzAlta); u.asp.value = rc.w / rc.h;
      u.olhoK.value = olho ? (o.olho === undefined ? 0.34 : o.olho) + 0.24 * fx.breu : 0; u.olhoMax.value = 2.2 + 3.0 * fx.breu; u.olhoAlvo.value = o.olhoAlvo || 0.012;
      u.medo.value = fx.medo; u.caca.value = fx.caca; u.dano.value = fx.dano; u.escuro.value = fx.escuro;
      quad.material = mFinal; renderer.setRenderTarget(null);
      if (o.rect) { renderer.setViewport(rc.x, rc.y, rc.w, rc.h); renderer.setScissor(rc.x, rc.y, rc.w, rc.h); renderer.setScissorTest(true); }
      renderer.render(cenaQ, camQ);
      if (o.rect) { renderer.setScissorTest(false); renderer.setViewport(0, 0, tam.x, tam.y); }
      renderer.autoClear = auto;
    }

    const V = {
      modo: cfg.nome, cfg, provas, quadro, soltar, HDR,
      escala: 1, msaa: true, contato: true, feixe: true, simples: false, brilho: 0.5, gama: 1,
      fx: { medo: 0, caca: 0, dano: 0, escuro: 0, breu: 0 }, // (breu: escondido, parado no escuro, o olho acaba enxergando)
      novaCena() { olhoNovo = true; climaNome = ''; }, // troca de lugar: o olho e a cor nao vem "arrastando" do lugar antigo
      // claridade media (so para os testes)
      medirOlho() { if (!olho) return null; const b = alvo(1, 1, { tipo: THREE.UnsignedByteType }), p = new Uint8Array(4); mDesce.uniforms.tex.value = olho[iOlho].texture; mDesce.uniforms.px.value.set(0, 0); passe(mDesce, b); renderer.readRenderTargetPixels(b, 0, 0, 1, 1, p); renderer.setRenderTarget(null); b.dispose(); return Math.pow(2, (p[0] / 255 - 0.6) * 20); },
      get alvos() { return R; },
      destruir() { soltar(); if (olho) olho.forEach(r => r.dispose()); mats.forEach(m => m.dispose()); gl.blitFramebuffer = blit; }
    };
    return V;
  }
  J.video = { criar, CLIMAS, PERFIL };
  // lanternas que aparecem como feixe no ar: a sua (com sombra) e as duas mais perto (amigos, Davi ou o disfarce)
  const pL = new THREE.Vector3(), lista = [];
  J.luzesFeixe = function (S) {
    lista.length = 0; if (!S || !S.jog) return lista; const eu = S.jog.luz, cam = S.camera;
    if (eu && (!(J.cinema && J.cinema.ativa) || J.feixeCena)) lista.push(eu);
    const outras = []; const por = l => { if (!l || l === eu || !(l.intensity > 0.02)) return; pL.setFromMatrixPosition(l.matrixWorld); const d = pL.distanceTo(cam.position); if (d < 22) outras.push([d, l]); };
    if (S.remotos) for (const r of S.remotos.values()) por(r.luz); if (S.luzesExtra) S.luzesExtra.forEach(por);
    outras.sort((a, b) => a[0] - b[0]).slice(0, 2).forEach(o => lista.push(o[1])); return lista;
  };
})();
