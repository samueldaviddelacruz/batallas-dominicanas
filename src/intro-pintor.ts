/* El pintor de la intro: mueve pinturas quietas con WebGL. No sabe de tiempos ni de textos. */
import type { Pintura } from './intro-guion';
export const ANCHO = 1456, ALTO = 816; // todas las pinturas miden lo mismo
const VS = 'attribute vec2 a;varying vec2 p;void main(){p=vec2(a.x+1.,1.-a.y)*.5;gl_Position=vec4(a,0.,1.);}';
/* `cara` elige la escena: 0 la puerta, 1 las caras, 2 el valle, 3 las manos, 4 el juramento, 5 1822, 6 la loma, 7 el camino, 8 la firma. */
const FS = `precision highp float;varying vec2 p;
uniform sampler2D foto,mapa,tela;uniform vec2 centro,ve,desl,ant;uniform float t,alfa,cara,prende,destello,todos,sol,niebla,sube,bloque;
float az(vec2 q){return fract(sin(dot(q,vec2(41.3,289.1)))*43758.5);}
float ru(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(az(i),az(i+vec2(1,0)),f.x),mix(az(i+vec2(0,1)),az(i+1.),f.x),f.y);}
float cerca(vec2 u,vec2 c,float r){vec2 d=(u-c)*vec2(1456./816.,1.);return exp(-dot(d,d)/(r*r));}
float tit(float k){return .82+.36*ru(vec2(t*5.+k*17.,k))-.18*ru(vec2(t*13.,k*9.));}
// Bandera de marzo de 1844 (docs/bandera-1844.md): tela movida en Blender (bandera.py), 197 cuadros en una rejilla de 14 x 15, a 12 por segundo.
vec4 trozo(vec2 l,float n){return texture2D(tela,(vec2(mod(n,14.),floor(n/14.))+clamp(l,.004,.996))/vec2(14.,15.));}
vec4 bandera(vec2 q){
  float y0=mix(575.,372.,sube),px=q.y<520.?mix(379.,376.,(q.y-365.)/155.):mix(376.,365.,(q.y-520.)/94.);
  vec2 l=vec2((q.x-px)/50.+1.85,(q.y-y0)/50.+.2)/2.;
  if(l.x<0.||l.x>1.||l.y<0.||l.y>1.)return vec4(0.);
  float n=clamp((t-8.)*12.,0.,195.9);return mix(trozo(l,floor(n)),trozo(l,floor(n)+1.),fract(n)); // color ya multiplicado por alfa
}
void main(){
  vec2 pp=p;if(bloque>0.){vec2 n=vec2(bloque*ve.x/ve.y*1456./816.,bloque);pp=(floor(p*n)+.5)/n;} // el cuadro se vuelve píxeles
  vec2 u0=centro+(pp-.5)*ve,u=u0;
  for(int i=0;i<3;i++)u=u0-(texture2D(mapa,u).r-.35)*desl;
  u=clamp(u,.002,.998);
  if(cara<.5){ // las llamas se retuercen
    float f=cerca(u,vec2(.529,.53),.045)+cerca(u,vec2(.254,.585),.03);
    u.x+=f*(ru(vec2(u.y*38.+t*5.,t*1.5))-.5)*.014;u.y+=f*(ru(vec2(u.x*50.,t*6.))-.5)*.010;
  }
  vec2 quieto=u;
  if(cara>5.5&&cara<6.5){ // la gente respira y las lanzas se mecen
    u.x+=.0022*sin(t*.95+u.x*8.)*smoothstep(.80,.25,u.y);u.y+=.0012*sin(t*1.3+u.x*11.)*smoothstep(.5,.8,texture2D(mapa,u).r);
  }else if(cara>7.5){ // la mano escribe
    float m=texture2D(mapa,u).b,s8=smoothstep(-.4,.3,sin(t*1.7))*todos;
    u-=m*vec2(.0024*sin(t*13.)*s8+.0012*sin(t*21.+1.)*s8+mix(-.003,.004,niebla),.0026*sin(t*17.+.6)*s8);
  }else if(cara>4.5&&cara<5.5){ // la columna marcha: cada fila sube y baja con el tambor, y todas vienen hacia acá
    float m=texture2D(mapa,u).b,lejos=smoothstep(.30,.78,u.y),paso=t*5.236; // 100 pasos por minuto
    u=mix(u,vec2(.512,.33)+(u-vec2(.512,.33))/(1.+.10*sube),m);
    float fila=floor(u.y*9.)*.5;
    u.y+=m*lejos*.0085*abs(sin(paso+fila));u.x+=m*lejos*.0030*sin(paso+fila);
  }else if(cara>3.5){ // la llama tiembla, y con ella las sombras de la pared
    float f=cerca(u,vec2(.514,.662),.03);u.x+=f*(ru(vec2(u.y*30.+t*4.,t*1.3))-.5)*.010;
    float pared=smoothstep(.24,.16,texture2D(mapa,u).r)*smoothstep(.52,.30,u.y);
    u+=pared*(u-vec2(.514,.662))*((ru(vec2(t*2.2,1.))-.5)*.030+(ru(vec2(t*6.,5.))-.5)*.010);
  }
  vec3 c=texture2D(foto,u).rgb;float zona=texture2D(mapa,u).g;
  if(cara<.5){
    float l=cerca(u,vec2(.529,.56),.30)*tit(1.)+cerca(u,vec2(.355,.57),.20)*tit(2.)+cerca(u,vec2(.25,.60),.16)*tit(3.)+cerca(u,vec2(.675,.60),.16)*tit(4.)+cerca(u,vec2(.80,.60),.17)*tit(5.);
    float fuerte=dot(c,vec3(.3,.6,.1));c*=mix(.10,.42+l*mix(1.05,.45,smoothstep(.25,.75,fuerte)),prende);
    float h=ru(u*vec2(5.,7.)+vec2(t*.16,t*.32))*ru(u*vec2(11.,13.)+vec2(-t*.2,t*.5));
    c+=vec3(.34,.16,.05)*h*l*prende*.42*smoothstep(.78,.45,u.y);
    c+=texture2D(foto,u).rgb*vec3(1.5,1.65,2.)*destello+vec3(.05,.06,.09)*destello*(1.-u.y);
  }else if(cara>7.5){ // la firma, 1861: baja la nuestra y sube la de España. destello = segundos de la bandera; prende = cuál (-1, ninguna)
    vec2 q=u*vec2(1456.,816.);float ventana=step(478.,q.x)*step(q.x,786.)*step(76.,q.y)*step(q.y,566.);
    if(prende>-.5&&ventana>.5){
      float viaje=prende<.5?smoothstep(.4,8.,destello):1.-smoothstep(.3,5.7,destello),y0=mix(90.,412.,viaje);
      vec2 l=vec2((q.x-568.)/62.+.15,(q.y-y0)/62.+.2)/2.;
      if(l.x>0.&&l.x<1.&&l.y>0.&&l.y<1.){
        float n=clamp(destello*12.,0.,96.9),b8=prende*98.;vec4 b=mix(trozo(l,b8+floor(n)),trozo(l,b8+floor(n)+1.),fract(n));
        vec3 pb=mix(b.rgb,vec3(dot(b.rgb,vec3(.3,.6,.1))),.20)*vec3(.98,.88,.78)+vec3(.022,.021,.024)*b.a; // el aire de la plaza
        c=c*(1.-b.a)+pb;
      }
    }
    float polvo8=ru(u*vec2(34.,26.)+vec2(t*.22,-t*.13))*ru(u*vec2(71.,52.)-vec2(t*.15,t*.21));
    float rayo=smoothstep(.10,0.,abs(u.y-.34-(u.x-.30)*.95)-.06)*smoothstep(.30,.42,u.x)*smoothstep(.90,.55,u.x)*(1.-ventana);
    c+=vec3(.34,.22,.11)*rayo*(.10+.55*pow(polvo8,2.))*sol;
    c*=mix(mix(vec3(.34,.36,.44),vec3(1.12),sol),mix(vec3(.72,.70,.72),vec3(1.08),sol),ventana);
  }else if(cara>6.5){ // el camino: la misma vista con más cruces cada vez; sube = la tormenta que pasa
    c=mix(c,texture2D(tela,u).rgb,prende);
    vec2 v=(u-vec2(.598,.18))*vec2(1.784,1.);float lum=dot(c,vec3(.3,.6,.1));
    float an7=atan(v.x,max(v.y,.001)),haz=ru(vec2(an7*7.+3.,t*.10))*ru(vec2(an7*15.-t*.07,4.));
    c+=vec3(.95,.68,.36)*haz*exp(-length(v)*2.6)*smoothstep(.02,.16,v.y)*(.10+.42*sol);
    float charco=smoothstep(.60,.70,u.y)*smoothstep(.40,.62,lum)*smoothstep(.36,.46,u.x)*smoothstep(.84,.74,u.x);
    c*=1.+charco*(ru(u*vec2(150.,60.)+vec2(0.,t*2.4))-.5)*1.1;
    vec3 gris=vec3(dot(c,vec3(.3,.6,.1)))*vec3(.80,.92,1.10);
    c=mix(c,gris,.22*(1.-sol)+.45*sube)*mix(mix(.80,1.10,sol),.13,sube);
    float ll=0.;
    for(int i=0;i<3;i++){float k=float(i),n7=mix(95.,230.,k*.5);vec2 g7=vec2((u.x*1.784+u.y*.10)*n7,0.);float col=floor(g7.x),az7=az(vec2(col,k*7.+1.)),fy=fract(u.y*(1.6+k*.7)-t*(2.6-k*.45)+az7*9.);
      ll+=smoothstep(.5,.15,abs(fract(g7.x)-.5))*smoothstep(0.,.10,fy)*smoothstep(.20,.10,fy)*step(.45,az(vec2(col,k+20.)))*(1.-k*.25);}
    c+=vec3(.42,.46,.50)*ll*(.11*(1.-sol*.75)+.20*sube)*mix(1.25,.65,smoothstep(.2,.8,u.x));
  }else if(cara>5.5){ // la loma: el polvo crece por detrás y se come el sol
    vec2 m=texture2D(mapa,u).rg;
    // La nube del cuadro avanza hacia la izquierda y sube; el cielo de atrás se queda quieto
    float an=.56+.24*sube,al=1.+.42*sube;
    vec2 s=vec2(1.-(1.-u.x)*.56/an,.497-max(0.,.497-u.y)/al);
    float rev=smoothstep(.36,.60,s.x)*smoothstep(.497,.42,s.y);
    s+=rev*.013*vec2(ru(s*vec2(9.,11.)+vec2(t*.16,t*.10))-.5,ru(s*vec2(10.,9.)+vec2(5.-t*.12,t*.20))-.5);
    float bor=ru(vec2(s.x*9.+t*.10,s.y*13.+t*.16))*.6+ru(vec2(s.x*24.,s.y*30.+t*.2))*.4;
    float hay=smoothstep(.41,.50,s.x+(bor-.5)*.13)*smoothstep(0.,.10,sube)*smoothstep(.503,.494,u.y);
    vec3 polvo=texture2D(tela,s).rgb*mix(1.,1.18,sube)+vec3(.07,.032,.010)*sube*rev*ru(s*vec2(7.,8.)+t*.08);
    vec3 cielo=mix(c*mix(1.,.80,sube),polvo,hay);
    float luzloma=mix(1.05,.86,sube*sube);vec3 frente=c*mix(vec3(1.),vec3(1.,.90,.80),sube)*luzloma;
    float llano=smoothstep(.49,.53,u.y)*smoothstep(.74,.52,u.y)*(1.-smoothstep(.16,.34,m.r)); // el polvo baja al llano
    float h6=ru(vec2(u.x*6.+t*.12,u.y*16.))*.6+ru(vec2(u.x*15.+t*.2,u.y*30.-t*.1))*.4;
    frente=mix(frente,vec3(.30,.18,.10),clamp(llano*h6*sube*.95,0.,.65));
    c=mix(cielo,frente,m.g);
    vec2 k6=(u-vec2(.8716,.773))*vec2(1456./816.,1.);float viva=.75+.5*ru(vec2(t*3.,2.)); // la mecha y su humo
    c+=vec3(1.,.42,.10)*exp(-dot(k6,k6)/.000022)*viva*(.7+1.3*prende)+vec3(.50,.20,.05)*exp(-dot(k6,k6)/.0022)*viva*(.12+.55*prende);
    float sy=-k6.y,sx=k6.x-.018*sin(sy*26.-t*1.7)*smoothstep(0.,.12,sy);
    c+=vec3(.34,.33,.32)*smoothstep(0.,.02,sy)*smoothstep(.20,.04,sy)*exp(-sx*sx/(.00003+sy*sy*.030))*ru(vec2(sx*60.,sy*24.-t*1.9))*.55*luzloma;
  }else if(cara>4.5){ // 1822
    vec3 m=texture2D(mapa,u).rgb;float gente=smoothstep(.45,.75,m.r);
    float brillo=dot(c,vec3(.3,.6,.1));
    vec3 L=vec3(.3,.6,.1);float fino=brillo-.5*(dot(texture2D(foto,u+vec2(.0028,0.)).rgb,L)+dot(texture2D(foto,u-vec2(.0028,0.)).rgb,L));
    c+=vec3(1.,.86,.62)*m.b*smoothstep(.54,.44,u.y)*smoothstep(.015,.07,fino)*smoothstep(.62,.88,ru(vec2(u.x*60.-t*1.3,u.y*3.+t*.4)))*smoothstep(.505,.470,u.x)*.34*sol; // el sol en el filo de las bayonetas
    float polvo=(ru(vec2(u.x*5.-t*.10,u.y*6.+t*.05))*.6+ru(vec2(u.x*13.+t*.16,u.y*15.+t*.09))*.4)*smoothstep(.22,.45,u.y)*smoothstep(.88,.60,u.y)*(1.-smoothstep(.12,.36,m.r));
    c+=vec3(.42,.31,.18)*polvo*.36*mix(.25,1.,sol);
    float w=(u.x+u.y*.22)*7.5-t*1.15,n=floor(w),q=fract(w)-.5+(az(vec2(n,3.))-.5)*.5; // sombras de bayonetas sobre las caras
    float raya=smoothstep(.115,.055,abs(q))*step(.22,az(vec2(n,8.)));c*=1.-raya*gente*destello*.62;
    float luzdia=smoothstep(-.22,.22,sol*1.45-.24-u.y+.10*(u.x-.5)); // la sombra sube desde la calle
    c=mix(c*vec3(.16,.17,.22),c*(1.04+.05*ru(vec2(t*.6,2.))),luzdia);
  }else if(cara>3.5){ // el juramento: una sola vela
    vec2 vela=vec2(.514,.662);float tv=.90+.20*ru(vec2(t*2.2,1.))-.12*ru(vec2(t*9.,4.)),d=length((u-vela)*vec2(1456./816.,1.));
    float l=smoothstep(prende*1.55,prende*.25,d)*smoothstep(0.,.12,prende);
    c=c*l*tv*mix(1.18,1.08,smoothstep(.0,.6,d))+c*c*vec3(.28,.14,.04)*l;
    c+=vec3(.26,.13,.04)*exp(-d*d/.012)*l*tv;
    c+=vec3(1.,.30,.05)*exp(-d*d/.000012)*destello; // la mecha, un momento después de apagarse
  }else if(cara>2.5){ // las manos
    float g0=cerca(u,vec2(.41,.26),.42)*(.92+.10*ru(vec2(t*.5,3.)));
    c*=.62+.75*mix(.35,1.,sol)*g0+.30*sol;c+=vec3(.30,.17,.05)*g0*.22*sol;
  }else if(cara>1.5){ // el valle
    vec2 q=u*vec2(1456.,816.);
    float cielo=smoothstep(.36,.20,u.y);c=mix(c,texture2D(foto,u+vec2(t*.0009,0.)).rgb,cielo*.999);
    float astro=cerca(u,vec2(.598,.33),.30),l0=dot(c,vec3(.3,.6,.1));
    float agua=smoothstep(.62,.66,u.y)*smoothstep(.42,.46,u.x)*smoothstep(.69,.66,u.x)*smoothstep(.30,.60,l0);
    vec3 noche=pow(vec3(l0)*.55+c*.45,vec3(1.25))*vec3(.30,.41,.68)*(1.-.72*astro)*mix(1.,.55,cielo);
    vec3 dia=c*(.72+.42*sol)+vec3(.42,.22,.07)*astro*.30*sol*(.94+.10*ru(vec2(t*.7,1.)));
    float rayo=clamp(sol*1.7-length((u-vec2(.598,.32))*vec2(1.4,1.))*.75,0.,1.);c=mix(noche,dia,rayo); // la luz sale del sol y avanza por el valle
    c+=vec3(1.,.72,.36)*agua*pow(ru(vec2(u.x*150.,u.y*330.-t*1.6)+t*.8),5.)*rayo*.9;
    float h=ru(vec2(u.x*3.5-t*.05,u.y*9.+t*.02))*.65+ru(vec2(u.x*8.+t*.07,u.y*20.))*.35,b0=smoothstep(.44,.60,u.y)*smoothstep(1.02,.74,u.y);
    c=mix(c,mix(vec3(.09,.12,.19),vec3(.62,.46,.30),rayo),clamp(b0*h*niebla,0.,.8));
    if(sube<0.){float w=cerca(u,vec2(.383,.845),.008),w2=cerca(u,vec2(.383,.845),.055);c+=(vec3(1.,.62,.22)*w*1.5+vec3(.55,.26,.06)*w2*.55)*tit(6.);} // una casa despierta
    else{vec4 b=bandera(q);vec3 k=b.rgb*(.90+.20*ru(q*vec2(.9,2.2)));k=mix(vec3(dot(k,vec3(.3,.6,.1))),k,mix(.62,.86,rayo)); // en la sombra, menos color
      k=k*mix(vec3(.40,.45,.60),vec3(1.10,1.,.86),smoothstep(.1,.9,rayo))+vec3(.075,.055,.036)*b.a*rayo;c=c*(1.-b.a)+k;}
  }else{
    float d=cerca(u,ant,.36),ya=smoothstep(.05,-.30,u.x-ant.x)*.62; // la luz que ya pasó no se pierde del todo
    float l=max(d,ya)*tit(1.);l=mix(l,max(l,.86*tit(1.)),todos);
    float falta=1.-smoothstep(.06,.30,zona); // a las zonas oscuras, más luz: que todas las caras se vean
    vec3 alza=pow(c,vec3(.88))*mix(1.,1.85,falta);
    c=c*vec3(.13,.15,.20)+alza*vec3(1.08,.98,.86)*l;
    c+=vec3(.10,.045,.012)*d*.35;
  }
  vec2 o=p-.5;c*=1.-dot(o,o)*.75;
  gl_FragColor=vec4(c*alfa,alfa);
}`;
export interface Vista { readonly x: number; readonly y: number; readonly w: number; readonly h: number }
type Par = readonly [number, number];
const NUMEROS = ['t', 'alfa', 'cara', 'prende', 'destello', 'todos', 'sol', 'niebla', 'sube', 'bloque'] as const;
export type Trazo = Partial<Record<(typeof NUMEROS)[number], number>> & { readonly desl: Par; readonly ant?: Par; readonly tela?: Pintura };

/** Devuelve null si el navegador no tiene WebGL: entonces no hay intro, y el juego sigue. */
export function crearPintor(lienzo: HTMLCanvasElement) {
  const gl = lienzo.getContext('webgl', { alpha: false, antialias: false, depth: false });
  if (!gl) return null;
  const prog = gl.createProgram();
  for (const [tipo, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]] as const) {
    const s = gl.createShader(tipo); if (!s) return null;
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn('intro:', gl.getShaderInfoLog(s)); return null; }
    gl.attachShader(prog, s);
  }
  gl.bindAttribLocation(prog, 0, 'a'); gl.linkProgram(prog); gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const sitio = (n: string): WebGLUniformLocation | null => gl.getUniformLocation(prog, n);
  const numeros = NUMEROS.map(n => [n, sitio(n)] as const), [centro, ve, desl, ant] = [sitio('centro'), sitio('ve'), sitio('desl'), sitio('ant')];
  ['foto', 'mapa', 'tela'].forEach((n, i) => gl.uniform1i(sitio(n), i));
  const telas = new Map<Pintura, WebGLTexture>();
  const sube = (que: TexImageSource | null): WebGLTexture => {
    const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x);
    if (que) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, que); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR]] as const) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return x;
  };
  const nada = sube(null);
  return {
    tiene: (n: Pintura): boolean => telas.has(n),
    cuelga(n: Pintura, img: TexImageSource): void { if (!telas.has(n)) telas.set(n, sube(img)); },
    /** Suelta la memoria de todas menos estas. */
    deja(estas: ReadonlySet<Pintura>): void { for (const [n, x] of telas) if (!estas.has(n)) { gl.deleteTexture(x); telas.delete(n); } },
    limpia(w: number, h: number): void { gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); },
    pinta(foto: Pintura, mapa: Pintura | null, v: Vista, o: Trazo): void {
      [foto, mapa, o.tela].forEach((n, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, (n && telas.get(n)) ?? nada); });
      gl.uniform2f(centro, v.x, v.y); gl.uniform2f(ve, v.w, v.h); gl.uniform2f(desl, ...o.desl); gl.uniform2f(ant, ...(o.ant ?? [0, 0] as const));
      for (const [n, s] of numeros) gl.uniform1f(s, o[n] ?? 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    cierra(): void { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
export type Pintor = NonNullable<ReturnType<typeof crearPintor>>;
